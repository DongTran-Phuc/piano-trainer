import { isBlackKey, midiToName } from './music.js';

const PC_KEY_TO_OFFSET = {
  a: 0,
  w: 1,
  s: 2,
  e: 3,
  d: 4,
  f: 5,
  t: 6,
  g: 7,
  y: 8,
  h: 9,
  u: 10,
  j: 11,
  k: 12,
  o: 13,
  l: 14,
  p: 15,
  ';': 16
};

const PC_LOW_KEY_TO_MIDI = {
  ',': 43, // G2
  '.': 45, // A2
  '/': 47, // B2
  z: 48,   // C3
  x: 50,   // D3
  c: 52,   // E3
  v: 53,   // F3
  b: 55,   // G3
  n: 57,   // A3
  m: 59    // B3
};

const FULL_WHITE_MIDIS = [];
for (let m = 36; m <= 84; m++) {
  if (!isBlackKey(m)) FULL_WHITE_MIDIS.push(m);
}

export class PianoKeyboard {
  constructor(container, { onNoteOn, onNoteOff, onRangeChange } = {}) {
    this.container = container;
    this.onNoteOn = onNoteOn || (() => {});
    this.onNoteOff = onNoteOff || (() => {});
    this.onRangeChange = onRangeChange || (() => {});

    this.startMidi = 60;
    this.endMidi = 79;
    this.labelStyle = 'intl';
    this.fingerMap = new Map(); // midi -> { finger, hand }
    this.targetMidis = new Set();
    this.hintMidis = new Set();

    this.keyElements = new Map(); // midi -> HTMLElement
    this.activePointers = new Map(); // pointerId -> midi
    this.activePcKeys = new Map(); // keyChar -> midi
    this.midiRefCount = new Map(); // midi -> count

    this._bindEvents();
    this.render();
  }

  setRange(startMidi, endMidi) {
    if (this.startMidi === startMidi && this.endMidi === endMidi) return;
    this.releaseAll();
    this.startMidi = startMidi;
    this.endMidi = endMidi;
    this.render();
    this.onRangeChange(this.startMidi, this.endMidi);
  }

  getVisibleWhiteCount() {
    let count = 0;
    for (let m = this.startMidi; m <= this.endMidi; m++) {
      if (!isBlackKey(m)) count += 1;
    }
    return Math.max(1, count);
  }

  getPanMetrics() {
    const visibleWhite = Math.min(this.getVisibleWhiteCount(), FULL_WHITE_MIDIS.length);
    let startWhiteIdx = FULL_WHITE_MIDIS.findIndex((m) => m >= this.startMidi);
    if (startWhiteIdx < 0) startWhiteIdx = 0;
    const maxStart = Math.max(0, FULL_WHITE_MIDIS.length - visibleWhite);
    startWhiteIdx = Math.min(startWhiteIdx, maxStart);
    return {
      totalWhite: FULL_WHITE_MIDIS.length,
      startWhiteIdx,
      visibleWhite,
      startMidi: this.startMidi,
      endMidi: this.endMidi,
      fullMinMidi: FULL_WHITE_MIDIS[0],
      fullMaxMidi: FULL_WHITE_MIDIS[FULL_WHITE_MIDIS.length - 1]
    };
  }

  getWhiteIndexForMidi(midi) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < FULL_WHITE_MIDIS.length; i++) {
      const dist = Math.abs(FULL_WHITE_MIDIS[i] - midi);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  setWindowByStartWhiteIndex(whiteIdx) {
    const visibleWhite = Math.min(this.getVisibleWhiteCount(), FULL_WHITE_MIDIS.length);
    const maxStart = Math.max(0, FULL_WHITE_MIDIS.length - visibleWhite);
    const clampedStart = Math.max(0, Math.min(maxStart, Math.round(whiteIdx)));
    const newStart = FULL_WHITE_MIDIS[clampedStart];
    const newEnd = FULL_WHITE_MIDIS[clampedStart + visibleWhite - 1];
    this.setRange(newStart, newEnd);
  }

  shiftByWhiteKeys(deltaWhite) {
    const { startWhiteIdx } = this.getPanMetrics();
    this.setWindowByStartWhiteIndex(startWhiteIdx + deltaWhite);
  }

  setLabelStyle(style) {
    this.labelStyle = style;
    this._refreshLabels();
  }

  setFingerBadges(entries = []) {
    this.fingerMap.clear();
    for (const item of entries) {
      this.fingerMap.set(item.midi, { finger: item.finger, hand: item.hand });
    }
    this._refreshBadges();
  }

  setTargetKeys(midis = []) {
    this.targetMidis = new Set(midis);
    this._refreshHighlights();
  }

  setHintKeys(midis = []) {
    this.hintMidis = new Set(midis);
    this._refreshHighlights();
  }

  flashKey(midi, type = 'correct', durationMs = 260) {
    const el = this.keyElements.get(midi);
    if (!el) return;
    const cls = type === 'wrong' ? 'flash-wrong' : 'flash-correct';
    el.classList.remove('flash-wrong', 'flash-correct');
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(() => {
      el.classList.remove(cls);
    }, durationMs);
  }

  getPressedMidis() {
    const out = [];
    for (const [midi, count] of this.midiRefCount.entries()) {
      if (count > 0) out.push(midi);
    }
    return out;
  }

  releaseAll() {
    for (const midi of this.getPressedMidis()) {
      this.midiRefCount.set(midi, 0);
      const el = this.keyElements.get(midi);
      if (el) el.classList.remove('pressed');
      this.onNoteOff(midi);
    }
    this.activePointers.clear();
    this.activePcKeys.clear();
  }

  render() {
    this.keyElements.clear();

    const whiteLayer = document.createElement('div');
    whiteLayer.className = 'piano-white-layer';
    const blackLayer = document.createElement('div');
    blackLayer.className = 'piano-black-layer';

    const whiteMidis = [];
    for (let m = this.startMidi; m <= this.endMidi; m++) {
      if (!isBlackKey(m)) whiteMidis.push(m);
    }

    const totalWhite = whiteMidis.length;
    const whiteIndexByMidi = new Map();
    whiteMidis.forEach((m, idx) => whiteIndexByMidi.set(m, idx));

    // Render white keys
    for (const m of whiteMidis) {
      const key = document.createElement('div');
      key.className = 'key key-white';
      key.dataset.midi = String(m);

      if (m === 60) {
        const dot = document.createElement('span');
        dot.className = 'key-middle-c-dot';
        dot.title = 'Đô trung tâm (C4)';
        key.appendChild(dot);
      }

      const badgeSlot = document.createElement('span');
      badgeSlot.className = 'key-finger-badge hidden';
      key.appendChild(badgeSlot);

      const label = document.createElement('span');
      label.className = 'key-label';
      key.appendChild(label);

      whiteLayer.appendChild(key);
      this.keyElements.set(m, key);
    }

    // Render black keys positioned between adjacent white keys
    const blackWidthPct = (0.62 / totalWhite) * 100;
    for (let m = this.startMidi; m <= this.endMidi; m++) {
      if (!isBlackKey(m)) continue;
      const leftWhiteIdx = whiteIndexByMidi.get(m - 1);
      if (leftWhiteIdx === undefined) continue;
      // Only draw black key if its right white neighbor is inside range or near boundary
      const centerPct = ((leftWhiteIdx + 1) / totalWhite) * 100;
      const leftPct = centerPct - blackWidthPct / 2;

      const key = document.createElement('div');
      key.className = 'key key-black';
      key.dataset.midi = String(m);
      key.style.left = `${leftPct}%`;
      key.style.width = `${blackWidthPct}%`;

      const badgeSlot = document.createElement('span');
      badgeSlot.className = 'key-finger-badge hidden';
      key.appendChild(badgeSlot);

      const label = document.createElement('span');
      label.className = 'key-label';
      key.appendChild(label);

      blackLayer.appendChild(key);
      this.keyElements.set(m, key);
    }

    this.container.replaceChildren(whiteLayer, blackLayer);
    this._refreshLabels();
    this._refreshBadges();
    this._refreshHighlights();
  }

  _refreshLabels() {
    for (const [midi, el] of this.keyElements.entries()) {
      const labelEl = el.querySelector('.key-label');
      if (!labelEl) continue;
      if (this.labelStyle === 'off') {
        labelEl.textContent = '';
      } else {
        const showOctave = midi % 12 === 0; // show octave number on C keys
        labelEl.textContent = midiToName(midi, this.labelStyle, showOctave);
      }
    }
  }

  _refreshBadges() {
    for (const [midi, el] of this.keyElements.entries()) {
      const badgeEl = el.querySelector('.key-finger-badge');
      if (!badgeEl) continue;
      const info = this.fingerMap.get(midi);
      if (info) {
        badgeEl.textContent = String(info.finger);
        badgeEl.className = `key-finger-badge ${info.hand}`;
      } else {
        badgeEl.textContent = '';
        badgeEl.className = 'key-finger-badge hidden';
      }
    }
  }

  _refreshHighlights() {
    for (const [midi, el] of this.keyElements.entries()) {
      el.classList.toggle('target', this.targetMidis.has(midi));
      el.classList.toggle('hint', this.hintMidis.has(midi));
    }
  }

  _pressMidi(midi) {
    const prev = this.midiRefCount.get(midi) || 0;
    this.midiRefCount.set(midi, prev + 1);
    if (prev === 0) {
      const el = this.keyElements.get(midi);
      if (el) el.classList.add('pressed');
      this.onNoteOn(midi);
    }
  }

  _releaseMidi(midi) {
    const prev = this.midiRefCount.get(midi) || 0;
    if (prev <= 1) {
      this.midiRefCount.set(midi, 0);
      const el = this.keyElements.get(midi);
      if (el) el.classList.remove('pressed');
      if (prev === 1) {
        this.onNoteOff(midi);
      }
    } else {
      this.midiRefCount.set(midi, prev - 1);
    }
  }

  _midiAtPoint(clientX, clientY) {
    const target = document.elementFromPoint(clientX, clientY);
    const keyEl = target?.closest?.('.key[data-midi]');
    if (!keyEl || !this.container.contains(keyEl)) return null;
    const midi = Number(keyEl.dataset.midi);
    return Number.isFinite(midi) ? midi : null;
  }

  _bindEvents() {
    this.container.addEventListener('contextmenu', (e) => e.preventDefault());

    this.container.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const midi = this._midiAtPoint(e.clientX, e.clientY);
      if (midi === null) return;
      this.activePointers.set(e.pointerId, midi);
      this._pressMidi(midi);
    });

    this.container.addEventListener('pointermove', (e) => {
      if (!this.activePointers.has(e.pointerId)) return;
      const prevMidi = this.activePointers.get(e.pointerId);
      const nextMidi = this._midiAtPoint(e.clientX, e.clientY);
      if (nextMidi === prevMidi) return;

      if (prevMidi !== null && prevMidi !== undefined) {
        this._releaseMidi(prevMidi);
      }
      if (nextMidi !== null) {
        this.activePointers.set(e.pointerId, nextMidi);
        this._pressMidi(nextMidi);
      } else {
        this.activePointers.delete(e.pointerId);
      }
    });

    const handlePointerEnd = (e) => {
      const midi = this.activePointers.get(e.pointerId);
      if (midi === undefined) return;
      this.activePointers.delete(e.pointerId);
      this._releaseMidi(midi);
    };

    this.container.addEventListener('pointerup', handlePointerEnd);
    this.container.addEventListener('pointercancel', handlePointerEnd);
    window.addEventListener('pointerup', handlePointerEnd);
    window.addEventListener('pointercancel', handlePointerEnd);

    // Optional PC keyboard shortcuts for easy desktop testing
    window.addEventListener('keydown', (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      let midi = null;
      if (k in PC_KEY_TO_OFFSET) {
        midi = 60 + PC_KEY_TO_OFFSET[k];
      } else if (k in PC_LOW_KEY_TO_MIDI) {
        midi = PC_LOW_KEY_TO_MIDI[k];
      } else {
        return;
      }
      if (midi < this.startMidi || midi > this.endMidi) return;
      this.activePcKeys.set(k, midi);
      this._pressMidi(midi);
    });

    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      const midi = this.activePcKeys.get(k);
      if (midi === undefined) return;
      this.activePcKeys.delete(k);
      this._releaseMidi(midi);
    });
  }
}
