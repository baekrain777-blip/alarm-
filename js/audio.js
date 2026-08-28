/**
 * Audio Engine: Web Audio API Melodies, Custom Audio & Speech Synthesis (TTS)
 */
class AudioManager {
  constructor() {
    this.audioCtx = null;
    this.masterGain = null;
    this.volume = 0.8;
    this.soundType = 'school_bell'; // 'school_bell', 'chime', 'digital', 'custom'
    this.customAudioUrl = null;
    this.customAudioElement = null;
    this.ttsEnabled = true;
    this.warningSoundEnabled = true;

    this.initAudioContext();
  }

  initAudioContext() {
    try {
      const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
      if (AudioCtxClass) {
        this.audioCtx = new AudioCtxClass();
        this.masterGain = this.audioCtx.createGain();
        this.masterGain.gain.setValueAtTime(this.volume, this.audioCtx.currentTime);
        this.masterGain.connect(this.audioCtx.destination);
      }
    } catch (err) {
      console.warn('Web Audio API not supported:', err);
    }
  }

  ensureContextActive() {
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.audioCtx) {
      this.masterGain.gain.setValueAtTime(this.volume, this.audioCtx.currentTime);
    }
    if (this.customAudioElement) {
      this.customAudioElement.volume = this.volume;
    }
  }

  setSoundType(type) {
    this.soundType = type;
  }

  setTtsEnabled(enabled) {
    this.ttsEnabled = enabled;
  }

  setWarningSoundEnabled(enabled) {
    this.warningSoundEnabled = enabled;
  }

  // Load User Custom Audio File
  loadCustomAudioFile(file) {
    return new Promise((resolve, reject) => {
      if (!file) return reject(new Error('No file provided'));
      const reader = new FileReader();
      reader.onload = (e) => {
        this.customAudioUrl = e.target.result;
        this.customAudioElement = new Audio(this.customAudioUrl);
        this.customAudioElement.volume = this.volume;
        resolve(this.customAudioUrl);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // Play Bell Tone with Harmonic Overtones
  playBellNote(freq, startTime, duration = 1.4) {
    if (!this.audioCtx) return;

    // Fundamental + 2 Overtones for realistic tubular bell / chime tone
    const partials = [
      { ratio: 1.0, gain: 0.7 },
      { ratio: 2.0, gain: 0.3 },
      { ratio: 3.01, gain: 0.15 }
    ];

    partials.forEach(p => {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * p.ratio, startTime);

      // Natural Exponential Decay Envelope
      gain.gain.setValueAtTime(p.gain, startTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(startTime);
      osc.stop(startTime + duration);
    });
  }

  // 1. Westminster School Bell (Mi - Do - Re - Sol / Sol - Re - Mi - Do)
  playSchoolBell() {
    this.ensureContextActive();
    if (!this.audioCtx) return;

    const now = this.audioCtx.currentTime + 0.05;
    // Frequencies for E4, C4, D4, G3
    const notes = [
      { freq: 659.25, time: 0.0, dur: 1.1 }, // E5
      { freq: 523.25, time: 0.8, dur: 1.1 }, // C5
      { freq: 587.33, time: 1.6, dur: 1.1 }, // D5
      { freq: 392.00, time: 2.4, dur: 1.6 }, // G4

      { freq: 392.00, time: 3.6, dur: 1.1 }, // G4
      { freq: 587.33, time: 4.4, dur: 1.1 }, // D5
      { freq: 659.25, time: 5.2, dur: 1.1 }, // E5
      { freq: 523.25, time: 6.0, dur: 2.2 }  // C5 (Final long ring)
    ];

    notes.forEach(n => {
      this.playBellNote(n.freq, now + n.time, n.dur);
    });
  }

  // 2. Crystal Ding-Dong Chime
  playDingDong() {
    this.ensureContextActive();
    if (!this.audioCtx) return;

    const now = this.audioCtx.currentTime + 0.05;
    const notes = [
      { freq: 523.25, time: 0.0, dur: 1.0 }, // C5
      { freq: 659.25, time: 0.4, dur: 1.0 }, // E5
      { freq: 783.99, time: 0.8, dur: 1.6 }  // G5
    ];

    notes.forEach(n => {
      this.playBellNote(n.freq, now + n.time, n.dur);
    });
  }

  // 3. Digital Multi-Beep
  playDigitalBeep() {
    this.ensureContextActive();
    if (!this.audioCtx) return;

    const now = this.audioCtx.currentTime + 0.05;
    const beeps = [0.0, 0.25, 0.5, 0.75];

    beeps.forEach(t => {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(880, now + t); // A5

      gain.gain.setValueAtTime(0.3, now + t);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.15);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now + t);
      osc.stop(now + t + 0.16);
    });
  }

  // 4. Pre-Warning Soft Chime (For 1min / 30sec warning)
  playWarningChime() {
    if (!this.warningSoundEnabled) return;
    this.ensureContextActive();
    if (!this.audioCtx) return;

    const now = this.audioCtx.currentTime + 0.05;
    this.playBellNote(659.25, now, 0.6); // E5
    this.playBellNote(880.00, now + 0.25, 0.8); // A5
  }

  // Master Alarm Trigger (Plays selected sound + TTS)
  triggerMainAlarm(subjectName = '수업') {
    this.ensureContextActive();

    // 1. Play Alarm Audio
    let alarmDurationMs = 7000;

    if (this.soundType === 'custom' && this.customAudioElement) {
      this.customAudioElement.currentTime = 0;
      this.customAudioElement.play().catch(e => console.warn('Custom audio playback error:', e));
      alarmDurationMs = (this.customAudioElement.duration || 5) * 1000;
    } else if (this.soundType === 'chime') {
      this.playDingDong();
      alarmDurationMs = 2800;
    } else if (this.soundType === 'digital') {
      this.playDigitalBeep();
      alarmDurationMs = 1500;
    } else {
      // Default: Westminster School Bell
      this.playSchoolBell();
      alarmDurationMs = 8200;
    }

    // 2. Play TTS Voice Announcement after bell melody
    if (this.ttsEnabled) {
      setTimeout(() => {
        this.speakClassStart(subjectName);
      }, Math.min(alarmDurationMs, 4000));
    }
  }

  // TTS Speech Synthesis Announcement
  speakClassStart(subjectName = '') {
    if (!('speechSynthesis' in window)) return;

    // Cancel any previous speech
    window.speechSynthesis.cancel();

    const text = subjectName 
      ? `쉬는 시간이 종료되었습니다. ${subjectName} 수업을 위해 자리에 착석해 주세요.`
      : `쉬는 시간이 종료되었습니다. 수업 준비를 위해 자리에 착석해 주세요.`;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ko-KR';
    utterance.rate = 0.95;
    utterance.pitch = 1.0;
    utterance.volume = this.volume;

    // Pick Korean voice if available
    const voices = window.speechSynthesis.getVoices();
    const koreanVoice = voices.find(v => v.lang.startsWith('ko'));
    if (koreanVoice) utterance.voice = koreanVoice;

    window.speechSynthesis.speak(utterance);
  }

  // Preview / Test Sound in Settings Modal
  previewSound(type) {
    this.ensureContextActive();
    if (type === 'custom' && this.customAudioElement) {
      this.customAudioElement.currentTime = 0;
      this.customAudioElement.play().catch(e => console.warn(e));
    } else if (type === 'chime') {
      this.playDingDong();
    } else if (type === 'digital') {
      this.playDigitalBeep();
    } else if (type === 'warning') {
      this.playWarningChime();
    } else {
      this.playSchoolBell();
    }
  }
}

// Global Singleton
window.audioManager = new AudioManager();
