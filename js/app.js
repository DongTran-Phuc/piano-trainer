import {
  FINGER_HAND_MAP,
  FINGER_PATTERNS,
  buildFingerQueue,
  getSightNotePool,
  midiToName
} from './music.js';
import { PianoAudio } from './audio.js';
import { StaffRenderer } from './staff.js';
import { PianoKeyboard } from './keyboard.js';

const WEAK_NOTES_KEY = 'piano_trainer_weak_notes_v1';

class PianoTrainerApp {
  constructor() {
    this.audio = new PianoAudio();
    this.staff = new StaffRenderer(document.getElementById('staff-container'));

    this.state = {
      mode: 'finger', // 'finger' | 'sight' | 'free'
      labelStyle: 'intl', // 'off' | 'intl' | 'vi'
      span: '1.5', // '1' | '1.5' | '2'
      manualSpan: false,
      muted: false,

      // Finger mode
      fingerHand: 'rh', // 'rh' | 'lh' | 'both'
      fingerPattern: 'warmup',
      fingerQueue: [],
      fingerIdx: 0,

      // Sight mode
      sightClef: 'treble', // 'treble' | 'bass' | 'grand'
      sightLevel: 'basic', // 'basic' | 'octave' | 'sharps'
      sightTiming: 'wait', // 'wait' | 'speed'
      sightQueue: [],
      sightIdx: 0,
      speedRemaining: 60,
      speedActive: false,
      speedDone: false,

      // Stats
      streak: 0,
      hits: 0,
      attempts: 0,
      wrongFlash: false,
      wrongTimer: null,
      speedTimerId: null
    };

    this.weakNotes = this._loadWeakNotes();

    this.keyboard = new PianoKeyboard(document.getElementById('keyboard-container'), {
      onNoteOn: (midi) => this._handleNoteOn(midi),
      onNoteOff: (midi) => this._handleNoteOff(midi)
    });

    this.els = {
      modeControls: document.getElementById('mode-controls'),
      statStreak: document.getElementById('stat-streak'),
      statAccuracy: document.getElementById('stat-accuracy'),
      statExtraLabel: document.getElementById('stat-extra-label'),
      statExtraValue: document.getElementById('stat-extra-value'),
      btnResetWeak: document.getElementById('btn-reset-weak'),
      feedbackBanner: document.getElementById('feedback-banner'),
      weakBadge: document.getElementById('weak-notes-badge'),
      fingerGuide: document.getElementById('finger-guide-strip'),
      btnSound: document.getElementById('btn-sound'),
      btnFullscreen: document.getElementById('btn-fullscreen')
    };

    this._bindGlobalControls();
    this._registerServiceWorker();
    this._enterMode('finger');
  }

  _loadWeakNotes() {
    try {
      const raw = localStorage.getItem(WEAK_NOTES_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  _saveWeakNotes() {
    try {
      localStorage.setItem(WEAK_NOTES_KEY, JSON.stringify(this.weakNotes));
    } catch {
      // ignore storage errors
    }
  }

  _recordWeakNote(midi) {
    const k = String(midi);
    this.weakNotes[k] = (this.weakNotes[k] || 0) + 1;
    this._saveWeakNotes();
    this._renderWeakBadge();
  }

  _decayWeakNote(midi) {
    const k = String(midi);
    if (!this.weakNotes[k]) return;
    if (this.weakNotes[k] <= 1) {
      delete this.weakNotes[k];
    } else {
      this.weakNotes[k] -= 1;
    }
    this._saveWeakNotes();
    this._renderWeakBadge();
  }

  _bindGlobalControls() {
    document.querySelectorAll('.tab-btn[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mode;
        if (mode) this._enterMode(mode);
      });
    });

    document.querySelectorAll('.pill-btn[data-label]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.state.labelStyle = btn.dataset.label;
        document.querySelectorAll('.pill-btn[data-label]').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        this.keyboard.setLabelStyle(this.state.labelStyle);
        this._renderStage();
      });
    });

    document.querySelectorAll('.pill-btn[data-span]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.state.span = btn.dataset.span;
        this.state.manualSpan = true;
        this._syncSpanPills();
        this._applyKeyboardRange();
      });
    });

    this.els.btnSound.addEventListener('click', () => {
      this.state.muted = !this.state.muted;
      this.audio.setMuted(this.state.muted);
      this.els.btnSound.textContent = this.state.muted ? '🔇' : '🔊';
      this.els.btnSound.classList.toggle('muted', this.state.muted);
    });

    this.els.btnFullscreen.addEventListener('click', async () => {
      try {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
        } else {
          await document.exitFullscreen();
        }
      } catch {
        // fullscreen not permitted
      }
    });

    this.els.btnResetWeak.addEventListener('click', () => {
      this.weakNotes = {};
      this._saveWeakNotes();
      this._renderWeakBadge();
    });
  }

  _syncSpanPills() {
    document.querySelectorAll('.pill-btn[data-span]').forEach((b) => {
      b.classList.toggle('active', b.dataset.span === this.state.span);
    });
  }

  _autoSelectSpanIfNeeded() {
    if (this.state.manualSpan) return;
    let desired = '1.5';
    if (this.state.mode === 'finger') {
      desired = this.state.fingerHand === 'both' ? '2' : '1';
    } else if (this.state.mode === 'sight') {
      desired = this.state.sightClef === 'grand' ? '2' : '1';
    } else {
      desired = '2';
    }
    this.state.span = desired;
    this._syncSpanPills();
  }

  _applyKeyboardRange() {
    const span = this.state.span;
    const isBass =
      (this.state.mode === 'finger' && this.state.fingerHand === 'lh') ||
      (this.state.mode === 'sight' && this.state.sightClef === 'bass');

    let startMidi = 60; // C4
    let endMidi = 72;   // C5

    if (span === '1') {
      if (isBass) {
        startMidi = 48; // C3
        endMidi = 60;   // C4
      } else {
        startMidi = 60; // C4
        endMidi = 72;   // C5
      }
    } else if (span === '1.5') {
      if (isBass) {
        startMidi = 48; // C3
        endMidi = 67;   // G4
      } else {
        startMidi = 60; // C4
        endMidi = 79;   // G5
      }
    } else {
      // '2' quãng: C3..C5 covers both hands & grand staff cleanly
      startMidi = 48;
      endMidi = 72;
    }

    this.keyboard.setRange(startMidi, endMidi);
    this.keyboard.setLabelStyle(this.state.labelStyle);
  }

  _enterMode(mode) {
    this._stopSpeedTimer();
    this.state.mode = mode;
    this.state.manualSpan = false;
    this.state.streak = 0;
    this.state.hits = 0;
    this.state.attempts = 0;
    this.state.wrongFlash = false;

    document.querySelectorAll('.tab-btn[data-mode]').forEach((b) => {
      const active = b.dataset.mode === mode;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });

    this._autoSelectSpanIfNeeded();
    this._applyKeyboardRange();
    this._renderModeControls();

    if (mode === 'finger') {
      this._startFingerDrill();
    } else if (mode === 'sight') {
      this._startSightDrill();
    } else {
      this._startFreeMode();
    }
  }

  _renderModeControls() {
    const mc = this.els.modeControls;
    mc.replaceChildren();

    if (this.state.mode === 'finger') {
      // Hand group
      const handGroup = this._makeControlGroup('Tay tập', [
        { label: 'Tay phải', active: this.state.fingerHand === 'rh', onClick: () => this._setFingerHand('rh') },
        { label: 'Tay trái', active: this.state.fingerHand === 'lh', onClick: () => this._setFingerHand('lh') },
        { label: 'Hai tay', active: this.state.fingerHand === 'both', onClick: () => this._setFingerHand('both') }
      ]);
      mc.appendChild(handGroup);

      // Pattern select
      const patternWrap = document.createElement('div');
      patternWrap.className = 'control-group';
      const lbl = document.createElement('span');
      lbl.className = 'control-label';
      lbl.textContent = 'Bài tập';
      const sel = document.createElement('select');
      sel.className = 'ctrl-select';
      for (const p of Object.values(FINGER_PATTERNS)) {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.label;
        opt.selected = this.state.fingerPattern === p.id;
        sel.appendChild(opt);
      }
      sel.addEventListener('change', () => {
        this.state.fingerPattern = sel.value;
        this._startFingerDrill();
      });
      patternWrap.append(lbl, sel);
      mc.appendChild(patternWrap);
    } else if (this.state.mode === 'sight') {
      mc.appendChild(
        this._makeControlGroup('Khóa nhạc', [
          { label: 'Khóa Sol', active: this.state.sightClef === 'treble', onClick: () => this._setSightOption('sightClef', 'treble') },
          { label: 'Khóa Fa', active: this.state.sightClef === 'bass', onClick: () => this._setSightOption('sightClef', 'bass') },
          { label: 'Cả 2 khóa', active: this.state.sightClef === 'grand', onClick: () => this._setSightOption('sightClef', 'grand') }
        ])
      );

      mc.appendChild(
        this._makeControlGroup('Cấp độ', [
          { label: '5 nốt', active: this.state.sightLevel === 'basic', onClick: () => this._setSightOption('sightLevel', 'basic') },
          { label: '1 quãng', active: this.state.sightLevel === 'octave', onClick: () => this._setSightOption('sightLevel', 'octave') },
          { label: 'Có dấu #', active: this.state.sightLevel === 'sharps', onClick: () => this._setSightOption('sightLevel', 'sharps') }
        ])
      );

      mc.appendChild(
        this._makeControlGroup('Nhịp độ', [
          { label: 'Chế độ chờ', active: this.state.sightTiming === 'wait', onClick: () => this._setSightOption('sightTiming', 'wait') },
          { label: 'Đua 60s', active: this.state.sightTiming === 'speed', onClick: () => this._setSightOption('sightTiming', 'speed') }
        ])
      );
    } else {
      const info = document.createElement('div');
      info.className = 'control-group';
      const span = document.createElement('span');
      span.className = 'control-label';
      span.textContent = 'Chạm nhiều phím cùng lúc để nghe hợp âm và xem vị trí trên cả 2 khóa';
      info.appendChild(span);
      mc.appendChild(info);
    }
  }

  _makeControlGroup(title, buttons) {
    const group = document.createElement('div');
    group.className = 'control-group';
    const lbl = document.createElement('span');
    lbl.className = 'control-label';
    lbl.textContent = title;
    group.appendChild(lbl);

    for (const b of buttons) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ctrl-btn${b.active ? ' active' : ''}`;
      btn.textContent = b.label;
      btn.addEventListener('click', b.onClick);
      group.appendChild(btn);
    }
    return group;
  }

  _setFingerHand(hand) {
    this.state.fingerHand = hand;
    this.state.manualSpan = false;
    this._autoSelectSpanIfNeeded();
    this._applyKeyboardRange();
    this._renderModeControls();
    this._startFingerDrill();
  }

  _setSightOption(key, val) {
    this.state[key] = val;
    if (key === 'sightClef') {
      this.state.manualSpan = false;
      this._autoSelectSpanIfNeeded();
      this._applyKeyboardRange();
    }
    this._renderModeControls();
    this._startSightDrill();
  }

  _startFingerDrill() {
    this.state.fingerQueue = buildFingerQueue(this.state.fingerHand, this.state.fingerPattern, 8);
    this.state.fingerIdx = 0;
    this.state.wrongFlash = false;
    this.keyboard.setHintKeys([]);

    const cfg = FINGER_HAND_MAP[this.state.fingerHand];
    this.keyboard.setFingerBadges(cfg.notes);

    this._setFeedback('Đặt sẵn 5 ngón theo số màu trên phím rồi nhấn nốt đang sáng xanh', 'neutral');
    this._renderStage();
  }

  _startSightDrill() {
    this._stopSpeedTimer();
    this.state.streak = 0;
    this.state.hits = 0;
    this.state.attempts = 0;
    this.state.wrongFlash = false;
    this.state.speedRemaining = 60;
    this.state.speedActive = this.state.sightTiming === 'speed';
    this.state.speedDone = false;

    this.keyboard.setFingerBadges([]);
    this.keyboard.setHintKeys([]);

    this.state.sightQueue = this._generateSightNotes(8);
    this.state.sightIdx = 0;

    if (this.state.speedActive) {
      this._setFeedback('Đua tốc độ 60 giây: chạm phím đầu tiên để bắt đầu tính giờ!', 'info');
    } else {
      this._setFeedback('Chế độ chờ: đọc nốt trên khuông nhạc rồi nhấn đúng phím', 'neutral');
    }

    this._renderStage();
  }

  _startFreeMode() {
    this._stopSpeedTimer();
    this.keyboard.setFingerBadges([]);
    this.keyboard.setTargetKeys([]);
    this.keyboard.setHintKeys([]);
    this._setFeedback('Chế độ tự do: thử bấm đơn âm hoặc hợp âm nhiều ngón', 'info');
    this._renderStage();
  }

  _generateSightNotes(count) {
    const pool = getSightNotePool(this.state.sightClef, this.state.sightLevel);
    const items = [];
    for (let i = 0; i < count; i++) {
      const prev = items[items.length - 1];
      items.push(this._pickWeightedSightNote(pool, prev));
    }
    return items;
  }

  _pickWeightedSightNote(pool, avoidItem) {
    const candidates = pool.length > 1 && avoidItem
      ? pool.filter((p) => !(p.midi === avoidItem.midi && p.clef === avoidItem.clef))
      : pool;

    const weights = candidates.map((c) => 1 + (this.weakNotes[String(c.midi)] || 0) * 1.5);
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < candidates.length; i++) {
      r -= weights[i];
      if (r <= 0) return { ...candidates[i] };
    }
    return { ...candidates[0] };
  }

  _beginSpeedClockIfNeeded() {
    if (this.state.sightTiming !== 'speed' || this.state.speedTimerId || this.state.speedDone) return;
    this.state.speedTimerId = setInterval(() => {
      this.state.speedRemaining -= 1;
      if (this.state.speedRemaining <= 0) {
        this.state.speedRemaining = 0;
        this.state.speedDone = true;
        this._stopSpeedTimer();
        this.keyboard.setTargetKeys([]);
        const acc = this.state.attempts > 0 ? Math.round((this.state.hits / this.state.attempts) * 100) : 100;
        this._setFeedback(
          `Hết giờ! Bạn đọc đúng ${this.state.hits} nốt (độ chính xác ${acc}%). Chọn lại "Đua 60s" để chơi ván mới.`,
          'correct'
        );
      }
      this._updateStats();
    }, 1000);
  }

  _stopSpeedTimer() {
    if (this.state.speedTimerId) {
      clearInterval(this.state.speedTimerId);
      this.state.speedTimerId = null;
    }
  }

  _handleNoteOn(midi) {
    this.audio.noteOn(midi);

    if (this.state.mode === 'free') {
      this._renderStage();
      return;
    }

    if (this.state.mode === 'finger') {
      this._handleFingerAttempt(midi);
      return;
    }

    if (this.state.mode === 'sight') {
      this._handleSightAttempt(midi);
    }
  }

  _handleNoteOff(_midi) {
    if (this.state.mode === 'free') {
      this._renderStage();
    }
  }

  _handleFingerAttempt(midi) {
    const current = this.state.fingerQueue[this.state.fingerIdx];
    if (!current) return;

    this.state.attempts += 1;
    if (midi === current.midi) {
      this.state.hits += 1;
      this.state.streak += 1;
      this.state.wrongFlash = false;
      this.keyboard.setHintKeys([]);
      this.keyboard.flashKey(midi, 'correct', 240);

      const noteLabel = midiToName(midi, this.state.labelStyle === 'off' ? 'intl' : this.state.labelStyle, true);
      this._setFeedback(`Chính xác! Ngón ${current.finger} — ${noteLabel}`, 'correct');

      this.state.fingerIdx += 1;
      if (this.state.fingerIdx >= this.state.fingerQueue.length) {
        // Loop or generate fresh batch
        this.state.fingerQueue = buildFingerQueue(this.state.fingerHand, this.state.fingerPattern, 8);
        this.state.fingerIdx = 0;
        this._setFeedback('Hoàn thành 1 lượt! Tiếp tục giữ đều ngón tay nhé.', 'correct');
      }
      this._renderStage();
    } else {
      this.state.streak = 0;
      this.state.wrongFlash = true;
      this.audio.playWrongTick();
      this.keyboard.flashKey(midi, 'wrong', 300);
      this.keyboard.setHintKeys([current.midi]);

      const handTxt = current.hand === 'lh' ? 'tay trái' : 'tay phải';
      this._setFeedback(`Chưa đúng — hãy dùng ngón ${current.finger} (${handTxt}) ở phím vàng`, 'wrong');
      this._renderStage();
    }
  }

  _handleSightAttempt(midi) {
    if (this.state.speedDone) return;
    this._beginSpeedClockIfNeeded();

    const current = this.state.sightQueue[this.state.sightIdx];
    if (!current) return;

    this.state.attempts += 1;
    if (midi === current.midi) {
      this.state.hits += 1;
      this.state.streak += 1;
      this.state.wrongFlash = false;
      this.keyboard.setHintKeys([]);
      this.keyboard.flashKey(midi, 'correct', 220);
      this._decayWeakNote(midi);

      const noteLabel = midiToName(midi, this.state.labelStyle === 'off' ? 'intl' : this.state.labelStyle, true);
      this._setFeedback(`Đúng rồi: ${noteLabel}`, 'correct');

      // Advance queue continuously
      this.state.sightIdx += 1;
      if (this.state.sightIdx >= 3) {
        this.state.sightQueue.shift();
        this.state.sightIdx -= 1;
        const pool = getSightNotePool(this.state.sightClef, this.state.sightLevel);
        const last = this.state.sightQueue[this.state.sightQueue.length - 1];
        this.state.sightQueue.push(this._pickWeightedSightNote(pool, last));
      }

      this._renderStage();
    } else {
      this.state.streak = 0;
      this.state.wrongFlash = true;
      this.audio.playWrongTick();
      this.keyboard.flashKey(midi, 'wrong', 300);
      this.keyboard.setHintKeys([current.midi]);
      this._recordWeakNote(current.midi);

      const expectedLabel = midiToName(current.midi, this.state.labelStyle === 'off' ? 'intl' : this.state.labelStyle, true);
      this._setFeedback(`Nhầm nốt rồi! Đáp án là ${expectedLabel} (phím màu vàng)`, 'wrong');
      this._renderStage();
    }
  }

  _setFeedback(text, kind = 'neutral') {
    this.els.feedbackBanner.textContent = text;
    this.els.feedbackBanner.className = `feedback-banner ${kind}`;
  }

  _renderWeakBadge() {
    const entries = Object.entries(this.weakNotes)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    if (this.state.mode === 'sight' && entries.length > 0) {
      const style = this.state.labelStyle === 'off' ? 'intl' : this.state.labelStyle;
      const names = entries.map(([m]) => midiToName(Number(m), style, true)).join(', ');
      this.els.weakBadge.textContent = `Ôn thêm: ${names}`;
      this.els.weakBadge.classList.remove('hidden');
      this.els.btnResetWeak.classList.remove('hidden');
    } else {
      this.els.weakBadge.classList.add('hidden');
      this.els.btnResetWeak.classList.add('hidden');
    }
  }

  _updateStats() {
    this.els.statStreak.textContent = String(this.state.streak);
    const acc = this.state.attempts > 0 ? Math.round((this.state.hits / this.state.attempts) * 100) : 100;
    this.els.statAccuracy.textContent = `${acc}%`;

    if (this.state.mode === 'finger') {
      this.els.statExtraLabel.textContent = 'Tiến độ';
      this.els.statExtraValue.textContent = `${this.state.fingerIdx + 1}/${this.state.fingerQueue.length}`;
    } else if (this.state.mode === 'sight') {
      if (this.state.sightTiming === 'speed') {
        this.els.statExtraLabel.textContent = 'Thời gian';
        this.els.statExtraValue.textContent = `${this.state.speedRemaining}s`;
      } else {
        this.els.statExtraLabel.textContent = 'Đã đọc';
        this.els.statExtraValue.textContent = String(this.state.hits);
      }
    } else {
      this.els.statExtraLabel.textContent = 'Đang nhấn';
      this.els.statExtraValue.textContent = String(this.keyboard.getPressedMidis().length);
    }
  }

  _renderFingerGuide() {
    const strip = this.els.fingerGuide;
    if (this.state.mode !== 'finger') {
      strip.classList.add('hidden');
      return;
    }

    strip.classList.remove('hidden');
    const style = this.state.labelStyle === 'off' ? 'intl' : this.state.labelStyle;
    const notes = FINGER_HAND_MAP[this.state.fingerHand].notes;

    strip.replaceChildren(
      ...notes.map((n) => {
        const pill = document.createElement('span');
        pill.className = `finger-pill ${n.hand}`;
        const handTag = n.hand === 'lh' ? 'Trái' : 'Phải';
        pill.textContent = `${handTag} · Ngón ${n.finger}: ${midiToName(n.midi, style, true)}`;
        return pill;
      })
    );
  }

  _renderStage() {
    this._updateStats();
    this._renderWeakBadge();
    this._renderFingerGuide();

    if (this.state.mode === 'finger') {
      const current = this.state.fingerQueue[this.state.fingerIdx];
      this.keyboard.setTargetKeys(current ? [current.midi] : []);
      this.staff.renderQueue({
        clefMode: FINGER_HAND_MAP[this.state.fingerHand].clef,
        queue: this.state.fingerQueue,
        currentIndex: this.state.fingerIdx,
        showFinger: true,
        showNoteName: true,
        labelStyle: this.state.labelStyle === 'off' ? 'intl' : this.state.labelStyle,
        wrongFlash: this.state.wrongFlash
      });
    } else if (this.state.mode === 'sight') {
      // Do NOT highlight the target key on the keyboard in sight-reading mode (only hint after mistake)
      this.keyboard.setTargetKeys([]);
      this.staff.renderQueue({
        clefMode: this.state.sightClef,
        queue: this.state.sightQueue,
        currentIndex: this.state.sightIdx,
        showFinger: false,
        showNoteName: false,
        labelStyle: this.state.labelStyle,
        wrongFlash: this.state.wrongFlash
      });
    } else {
      this.keyboard.setTargetKeys([]);
      const pressed = this.keyboard.getPressedMidis();
      this.staff.renderLiveNotes({
        pressedMidis: pressed,
        labelStyle: this.state.labelStyle
      });
    }
  }

  _registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new PianoTrainerApp();
});
