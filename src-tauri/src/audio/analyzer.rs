use rustfft::{num_complex::Complex, Fft, FftPlanner};
use serde::Serialize;
use std::sync::Arc;

pub const FFT_SIZE: usize = 1024;

/// Normalized, AGC-smoothed frequency bands (`0.0..=1.0`).
#[derive(Debug, Clone, Copy, Serialize, Default, PartialEq)]
pub struct AudioBands {
    pub bass: f32,
    pub mid: f32,
    pub high: f32,
    pub level: f32,
}

impl AudioBands {
    pub fn max_delta(&self, other: &Self) -> f32 {
        (self.bass - other.bass)
            .abs()
            .max((self.mid - other.mid).abs())
            .max((self.high - other.high).abs())
            .max((self.level - other.level).abs())
    }

    pub fn is_zero(&self) -> bool {
        self.bass == 0.0 && self.mid == 0.0 && self.high == 0.0 && self.level == 0.0
    }
}

/// Per-band auto-gain control (rolling peak), transient punch, and asymmetric ballistics.
struct BandState {
    peak: f32,
    prev_raw: f32,
    value: f32,
    noise_floor: f32,
    min_peak: f32,
    peak_decay: f32,
    attack: f32,
    decay: f32,
    transient_gain: f32,
}

impl BandState {
    fn new(noise_floor: f32, min_peak: f32, attack: f32, decay: f32, transient_gain: f32) -> Self {
        Self {
            peak: min_peak,
            prev_raw: 0.0,
            value: 0.0,
            noise_floor,
            min_peak,
            peak_decay: 0.994,
            attack,
            decay,
            transient_gain,
        }
    }

    fn update(&mut self, raw_energy: f32) -> f32 {
        let gated = (raw_energy - self.noise_floor).max(0.0);

        // Rolling peak auto-gain keeps both quiet lo-fi and loud mastered tracks expressive.
        if gated > self.peak {
            self.peak = gated;
        } else {
            self.peak = (self.peak * self.peak_decay).max(self.min_peak);
        }

        let normalized = (gated / self.peak).clamp(0.0, 1.0);

        // Positive frame-to-frame jump highlights sudden kicks, snares, and vocal attacks.
        let transient = (normalized - self.prev_raw).max(0.0) * self.transient_gain;
        self.prev_raw = normalized;

        let target = (normalized + transient).clamp(0.0, 1.0).powf(0.85);
        let coeff = if target > self.value {
            self.attack
        } else {
            self.decay
        };

        self.value += (target - self.value) * coeff;
        if self.value < 0.008 {
            self.value = 0.0;
        }
        self.value
    }

    fn decay_silence(&mut self) -> f32 {
        self.prev_raw *= 0.7;
        self.peak = (self.peak * 0.998).max(self.min_peak);
        self.value *= 0.80;
        if self.value < 0.008 {
            self.value = 0.0;
        }
        self.value
    }
}

/// Real-time Hann-windowed FFT analyzer extracting bass, vocal/mid, and high bands.
pub struct SpectrumAnalyzer {
    fft: Arc<dyn Fft<f32>>,
    window: [f32; FFT_SIZE],
    ring: [f32; FFT_SIZE],
    write_pos: usize,
    scratch: Vec<Complex<f32>>,
    bin_hz: f32,
    bass: BandState,
    mid: BandState,
    high: BandState,
}

impl SpectrumAnalyzer {
    pub fn new(sample_rate: u32) -> Self {
        let mut planner = FftPlanner::<f32>::new();
        let fft = planner.plan_fft_forward(FFT_SIZE);

        let mut window = [0.0_f32; FFT_SIZE];
        let denom = (FFT_SIZE - 1) as f32;
        for (i, w) in window.iter_mut().enumerate() {
            *w = 0.5 * (1.0 - (2.0 * std::f32::consts::PI * i as f32 / denom).cos());
        }

        let sr = sample_rate.max(8_000) as f32;
        Self {
            fft,
            window,
            ring: [0.0; FFT_SIZE],
            write_pos: 0,
            scratch: vec![Complex { re: 0.0, im: 0.0 }; FFT_SIZE],
            bin_hz: sr / FFT_SIZE as f32,
            bass: BandState::new(0.015, 0.25, 0.62, 0.14, 0.55),
            mid: BandState::new(0.012, 0.20, 0.52, 0.17, 0.40),
            high: BandState::new(0.008, 0.14, 0.65, 0.22, 0.35),
        }
    }

    pub fn push_samples(&mut self, samples: impl Iterator<Item = f32>) {
        for s in samples {
            self.ring[self.write_pos] = s;
            self.write_pos = (self.write_pos + 1) % FFT_SIZE;
        }
    }

    fn band_rms(&self, lo_hz: f32, hi_hz: f32) -> f32 {
        let nyquist_bin = FFT_SIZE / 2;
        let lo = ((lo_hz / self.bin_hz).floor() as usize).clamp(1, nyquist_bin - 1);
        let hi = ((hi_hz / self.bin_hz).ceil() as usize).clamp(lo + 1, nyquist_bin);

        let scale = 1.0 / (FFT_SIZE as f32 * 0.25);
        let mut sum_sq = 0.0_f32;
        for bin in &self.scratch[lo..hi] {
            let mag = (bin.re * bin.re + bin.im * bin.im).sqrt() * scale;
            sum_sq += mag * mag;
        }
        (sum_sq / (hi - lo) as f32).sqrt()
    }

    pub fn analyze(&mut self) -> AudioBands {
        for i in 0..FFT_SIZE {
            let idx = (self.write_pos + i) % FFT_SIZE;
            self.scratch[i] = Complex {
                re: self.ring[idx] * self.window[i],
                im: 0.0,
            };
        }

        self.fft.process(&mut self.scratch);

        let bass_raw = self.band_rms(40.0, 220.0);
        let mid_raw = self.band_rms(250.0, 2500.0);
        let high_raw = self.band_rms(2600.0, 10000.0);

        let bass = self.bass.update(bass_raw);
        let mid = self.mid.update(mid_raw);
        let high = self.high.update(high_raw);
        let level = (bass * 0.62 + mid * 0.30 + high * 0.08).clamp(0.0, 1.0);

        AudioBands {
            bass,
            mid,
            high,
            level,
        }
    }

    pub fn decay_silence(&mut self) -> AudioBands {
        let bass = self.bass.decay_silence();
        let mid = self.mid.decay_silence();
        let high = self.high.decay_silence();
        let level = (bass * 0.62 + mid * 0.30 + high * 0.08).clamp(0.0, 1.0);

        AudioBands {
            bass,
            mid,
            high,
            level,
        }
    }
}
