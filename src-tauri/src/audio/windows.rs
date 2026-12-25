use std::thread;
use std::time::Duration;
use tauri::{AppHandle, Emitter};
use windows::core::GUID;
use windows::Win32::Media::Audio::{
    eConsole, eRender, IAudioCaptureClient, IAudioClient, IMMDeviceEnumerator, MMDeviceEnumerator,
    AUDCLNT_BUFFERFLAGS_SILENT, AUDCLNT_SHAREMODE_SHARED, AUDCLNT_STREAMFLAGS_LOOPBACK,
    WAVEFORMATEX, WAVE_FORMAT_PCM,
};
use windows::Win32::System::Com::{
    CoCreateInstance, CoInitializeEx, CoTaskMemFree, CLSCTX_ALL, COINIT_MULTITHREADED,
};

const WAVE_FORMAT_IEEE_FLOAT: u16 = 0x0003;
const WAVE_FORMAT_EXTENSIBLE: u16 = 0xFFFE;
const KSDATAFORMAT_SUBTYPE_IEEE_FLOAT: GUID =
    GUID::from_u128(0x00000003_0000_0010_8000_00aa00389b71);
const KSDATAFORMAT_SUBTYPE_PCM: GUID = GUID::from_u128(0x00000001_0000_0010_8000_00aa00389b71);

const BUFFER_DURATION_HNS: i64 = 10_000_000 / 20; // 50 ms
const POLL_INTERVAL: Duration = Duration::from_millis(24);
const RETRY_DELAY: Duration = Duration::from_secs(1);
const EMIT_EPSILON: f32 = 0.008;

#[derive(Clone, Copy)]
enum SampleKind {
    Float32,
    Int16,
    Unsupported,
}

unsafe fn detect_sample_kind(fmt: *const WAVEFORMATEX) -> SampleKind {
    let wf = &*fmt;
    let tag = wf.wFormatTag;
    let bits = wf.wBitsPerSample;

    if tag == WAVE_FORMAT_IEEE_FLOAT && bits == 32 {
        return SampleKind::Float32;
    }
    if tag == WAVE_FORMAT_PCM as u16 && bits == 16 {
        return SampleKind::Int16;
    }
    if tag == WAVE_FORMAT_EXTENSIBLE && wf.cbSize >= 22 {
        // WAVEFORMATEXTENSIBLE stores SubFormat GUID at byte offset 24.
        let base = fmt as *const u8;
        let subformat_ptr = base.add(24) as *const GUID;
        let subformat = subformat_ptr.read_unaligned();
        if subformat == KSDATAFORMAT_SUBTYPE_IEEE_FLOAT && bits == 32 {
            return SampleKind::Float32;
        }
        if subformat == KSDATAFORMAT_SUBTYPE_PCM && bits == 16 {
            return SampleKind::Int16;
        }
    }
    SampleKind::Unsupported
}

/// Simple 1-pole low-pass filter tracking sub-bass / bass energy (~140 Hz cutoff).
struct BassTracker {
    alpha: f32,
    lp: f32,
    envelope: f32,
}

impl BassTracker {
    fn new(sample_rate: u32) -> Self {
        let sr = (sample_rate.max(8_000)) as f32;
        let cutoff_hz = 140.0_f32;
        let dt = 1.0 / sr;
        let rc = 1.0 / (2.0 * std::f32::consts::PI * cutoff_hz);
        let alpha = dt / (rc + dt);
        Self {
            alpha,
            lp: 0.0,
            envelope: 0.0,
        }
    }

    fn process_block(&mut self, samples_mono: impl Iterator<Item = f32>) -> f32 {
        let mut sum_sq = 0.0_f32;
        let mut count = 0_u32;

        for s in samples_mono {
            self.lp += self.alpha * (s - self.lp);
            sum_sq += self.lp * self.lp;
            count += 1;
        }

        if count == 0 {
            return self.envelope;
        }

        let rms = (sum_sq / count as f32).sqrt();
        // Perceptual curve so quiet tracks still register subtle movement while loud drops hit ~1.0.
        let target = (rms * 4.8).powf(0.75).clamp(0.0, 1.0);
        let coeff = if target > self.envelope { 0.44 } else { 0.14 };
        self.envelope += (target - self.envelope) * coeff;
        if self.envelope < 0.005 {
            self.envelope = 0.0;
        }
        self.envelope
    }

    fn decay_silence(&mut self) -> f32 {
        self.envelope *= 0.80;
        if self.envelope < 0.005 {
            self.envelope = 0.0;
        }
        self.envelope
    }
}

fn emit_if_changed(app: &AppHandle, last_emitted: &mut f32, value: f32) {
    let clamped = value.clamp(0.0, 1.0);
    if (clamped - *last_emitted).abs() > EMIT_EPSILON
        || (clamped == 0.0 && *last_emitted != 0.0)
    {
        *last_emitted = clamped;
        let _ = app.emit("audio-level", clamped);
    }
}

unsafe fn run_capture_session(app: &AppHandle) -> windows::core::Result<()> {
    let enumerator: IMMDeviceEnumerator =
        CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)?;
    let device = enumerator.GetDefaultAudioEndpoint(eRender, eConsole)?;
    let audio_client: IAudioClient = device.Activate(CLSCTX_ALL, None)?;

    let mix_fmt = audio_client.GetMixFormat()?;
    let sample_rate = (*mix_fmt).nSamplesPerSec;
    let channels = (*mix_fmt).nChannels.max(1) as usize;
    let block_align = (*mix_fmt).nBlockAlign as usize;
    let sample_kind = detect_sample_kind(mix_fmt);

    let init_res = audio_client.Initialize(
        AUDCLNT_SHAREMODE_SHARED,
        AUDCLNT_STREAMFLAGS_LOOPBACK,
        BUFFER_DURATION_HNS,
        0,
        mix_fmt,
        None,
    );
    CoTaskMemFree(Some(mix_fmt as *const _));
    init_res?;

    let capture_client: IAudioCaptureClient = audio_client.GetService()?;
    audio_client.Start()?;

    let mut tracker = BassTracker::new(sample_rate);
    let mut last_emitted = -1.0_f32;

    loop {
        let mut saw_audio = false;
        let mut packet_size = capture_client.GetNextPacketSize()?;

        while packet_size > 0 {
            let mut data_ptr = std::ptr::null_mut();
            let mut frames = 0_u32;
            let mut flags = 0_u32;

            capture_client.GetBuffer(&mut data_ptr, &mut frames, &mut flags, None, None)?;

            if frames > 0 {
                let silent = (flags & AUDCLNT_BUFFERFLAGS_SILENT.0 as u32) != 0;
                if !silent && !data_ptr.is_null() && block_align > 0 {
                    let frame_count = frames as usize;
                    let level = match sample_kind {
                        SampleKind::Float32 => {
                            let bytes = std::slice::from_raw_parts(
                                data_ptr,
                                frame_count * block_align,
                            );
                            tracker.process_block((0..frame_count).map(|f| {
                                let base = f * block_align;
                                let mut acc = 0.0_f32;
                                for ch in 0..channels {
                                    let off = base + ch * 4;
                                    if off + 4 <= bytes.len() {
                                        acc += f32::from_le_bytes([
                                            bytes[off],
                                            bytes[off + 1],
                                            bytes[off + 2],
                                            bytes[off + 3],
                                        ]);
                                    }
                                }
                                acc / channels as f32
                            }))
                        }
                        SampleKind::Int16 => {
                            let bytes = std::slice::from_raw_parts(
                                data_ptr,
                                frame_count * block_align,
                            );
                            tracker.process_block((0..frame_count).map(|f| {
                                let base = f * block_align;
                                let mut acc = 0.0_f32;
                                for ch in 0..channels {
                                    let off = base + ch * 2;
                                    if off + 2 <= bytes.len() {
                                        let sample =
                                            i16::from_le_bytes([bytes[off], bytes[off + 1]]);
                                        acc += sample as f32 / 32768.0;
                                    }
                                }
                                acc / channels as f32
                            }))
                        }
                        SampleKind::Unsupported => 0.0,
                    };
                    emit_if_changed(app, &mut last_emitted, level);
                    saw_audio = true;
                }
            }

            capture_client.ReleaseBuffer(frames)?;
            packet_size = capture_client.GetNextPacketSize()?;
        }

        if !saw_audio {
            let decayed = tracker.decay_silence();
            emit_if_changed(app, &mut last_emitted, decayed);
        }

        thread::sleep(POLL_INTERVAL);
    }
}

pub fn start_emitter(app: AppHandle) {
    thread::Builder::new()
        .name("nowbar-wasapi-loopback".to_string())
        .spawn(move || unsafe {
            let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
            loop {
                let _ = run_capture_session(&app);
                let _ = app.emit("audio-level", 0.0_f32);
                thread::sleep(RETRY_DELAY);
            }
        })
        .ok();
}
