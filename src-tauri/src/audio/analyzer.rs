use serde::Serialize;

/// Normalized, AGC-smoothed audio amplitude payload (`0.0..=1.0`).
#[derive(Debug, Clone, Copy, Serialize, Default, PartialEq)]
pub struct AudioBands {
    pub bass: f32,
    pub mid: f32,
    pub high: f32,
    pub level: f32,
}

impl AudioBands {
    pub fn from_level(level: f32) -> Self {
        let v = level.clamp(0.0, 1.0);
        Self {
            bass: v,
            mid: v,
            high: v,
            level: v,
        }
    }

    pub fn max_delta(&self, other: &Self) -> f32 {
        (self.level - other.level).abs()
    }

    pub fn is_zero(&self) -> bool {
        self.level == 0.0
    }
}

/// Simple, universal waveform loudness analyzer:
/// - RMS loudness catches vocals, speech, guitars, piano, bass, and drums equally
/// - Peak amplitude captures instant drum/consonant transients
/// - Rolling-peak Auto-Gain Control balances quiet tracks and loud masters
/// - Asymmetric attack/decay envelope produces smooth liquid motion
pub struct LevelAnalyzer {
    sum_sq: f32,
    peak: f32,
    count: u32,
    agc_peak: f32,
    envelope: f32,
}

const NOISE_FLOOR: f32 = 0.008;
const MIN_AGC_PEAK: f32 = 0.08;
const AGC_DECAY: f32 = 0.994;
const ATTACK: f32 = 0.55;
const DECAY: f32 = 0.14;

impl LevelAnalyzer {
    pub fn new() -> Self {
        Self {
            sum_sq: 0.0,
            peak: 0.0,
            count: 0,
            agc_peak: MIN_AGC_PEAK,
            envelope: 0.0,
        }
    }

    pub fn push_samples(&mut self, samples: impl Iterator<Item = f32>) {
        for s in samples {
            let abs = s.abs();
            self.sum_sq += s * s;
            if abs > self.peak {
                self.peak = abs;
            }
            self.count += 1;
        }
    }

    pub fn analyze(&mut self) -> AudioBands {
        if self.count == 0 {
            return self.decay_silence();
        }

        let rms = (self.sum_sq / self.count as f32).sqrt();
        let raw = 0.65 * rms + 0.35 * self.peak;

        // Reset accumulators for the next audio slice.
        self.sum_sq = 0.0;
        self.peak = 0.0;
        self.count = 0;

        let gated = (raw - NOISE_FLOOR).max(0.0);

        if gated > self.agc_peak {
            self.agc_peak = gated;
        } else {
            self.agc_peak = (self.agc_peak * AGC_DECAY).max(MIN_AGC_PEAK);
        }

        let target = (gated / self.agc_peak).clamp(0.0, 1.0).powf(0.85);
        let coeff = if target > self.envelope { ATTACK } else { DECAY };
        self.envelope += (target - self.envelope) * coeff;

        if self.envelope < 0.008 {
            self.envelope = 0.0;
        }

        AudioBands::from_level(self.envelope)
    }

    pub fn decay_silence(&mut self) -> AudioBands {
        self.sum_sq = 0.0;
        self.peak = 0.0;
        self.count = 0;
        self.agc_peak = (self.agc_peak * 0.998).max(MIN_AGC_PEAK);
        self.envelope *= 0.80;

        if self.envelope < 0.008 {
            self.envelope = 0.0;
        }

        AudioBands::from_level(self.envelope)
    }
}
