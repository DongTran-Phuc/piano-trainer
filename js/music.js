const INTL_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const VI_NAMES = ['Đô', 'Đô#', 'Rê', 'Rê#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];

const CHROMATIC_TO_DIATONIC = [
  { step: 0, sharp: false }, // C
  { step: 0, sharp: true },  // C#
  { step: 1, sharp: false }, // D
  { step: 1, sharp: true },  // D#
  { step: 2, sharp: false }, // E
  { step: 3, sharp: false }, // F
  { step: 3, sharp: true },  // F#
  { step: 4, sharp: false }, // G
  { step: 4, sharp: true },  // G#
  { step: 5, sharp: false }, // A
  { step: 5, sharp: true },  // A#
  { step: 6, sharp: false }  // B
];

export function isBlackKey(midi) {
  return CHROMATIC_TO_DIATONIC[((midi % 12) + 12) % 12].sharp;
}

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function midiToName(midi, style = 'intl', withOctave = true) {
  if (style === 'off') return '';
  const pitch = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  if (style === 'vi') {
    const base = VI_NAMES[pitch];
    return withOctave ? `${base} ${octave}` : base;
  }
  const base = INTL_NAMES[pitch];
  return withOctave ? `${base}${octave}` : base;
}

/**
 * Computes staff step where 0 = bottom line of the given 5-line staff
 * (E4 for treble, G2 for bass), +2 per line, +8 = top line.
 */
export function getStaffPosition(midi, clef = 'treble') {
  const pitch = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  const info = CHROMATIC_TO_DIATONIC[pitch];
  const diatonic = octave * 7 + info.step;
  const ref = clef === 'bass' ? 18 : 30; // G2 = 2*7+4 = 18; E4 = 4*7+2 = 30
  const step = diatonic - ref;

  const ledgerLines = [];
  if (step <= -2) {
    for (let s = -2; s >= step; s -= 2) ledgerLines.push(s);
  } else if (step >= 10) {
    for (let s = 10; s <= step; s += 2) ledgerLines.push(s);
  }

  return {
    step,
    isSharp: info.sharp,
    ledgerLines
  };
}

export const FINGER_HAND_MAP = {
  rh: {
    label: 'Tay phải (C4–G4)',
    clef: 'treble',
    notes: [
      { midi: 60, finger: 1, hand: 'rh' }, // C4
      { midi: 62, finger: 2, hand: 'rh' }, // D4
      { midi: 64, finger: 3, hand: 'rh' }, // E4
      { midi: 65, finger: 4, hand: 'rh' }, // F4
      { midi: 67, finger: 5, hand: 'rh' }  // G4
    ]
  },
  lh: {
    label: 'Tay trái (C3–G3)',
    clef: 'bass',
    notes: [
      { midi: 48, finger: 5, hand: 'lh' }, // C3
      { midi: 50, finger: 4, hand: 'lh' }, // D3
      { midi: 52, finger: 3, hand: 'lh' }, // E3
      { midi: 53, finger: 2, hand: 'lh' }, // F3
      { midi: 55, finger: 1, hand: 'lh' }  // G3
    ]
  },
  both: {
    label: 'Hai tay (C3–G3 & C4–G4)',
    clef: 'grand',
    notes: [
      { midi: 48, finger: 5, hand: 'lh' },
      { midi: 50, finger: 4, hand: 'lh' },
      { midi: 52, finger: 3, hand: 'lh' },
      { midi: 53, finger: 2, hand: 'lh' },
      { midi: 55, finger: 1, hand: 'lh' },
      { midi: 60, finger: 1, hand: 'rh' },
      { midi: 62, finger: 2, hand: 'rh' },
      { midi: 64, finger: 3, hand: 'rh' },
      { midi: 65, finger: 4, hand: 'rh' },
      { midi: 67, finger: 5, hand: 'rh' }
    ]
  }
};

export const FINGER_PATTERNS = {
  warmup: { id: 'warmup', label: 'Đi lên (1-2-3-4-5)' },
  updown: { id: 'updown', label: 'Lên xuống (1-2-3-4-5-4-3-2-1)' },
  skips: { id: 'skips', label: 'Nhảy bậc (1-3-5-3-2-4)' },
  ode: { id: 'ode', label: 'Ode to Joy (5 ngón)' },
  random: { id: 'random', label: 'Ngẫu nhiên 5 ngón' }
};

function mapFingerStep(hand, finger) {
  const rhMidis = [60, 62, 64, 65, 67];
  const lhMidis = [55, 53, 52, 50, 48]; // 1=G3, 2=F3, 3=E3, 4=D3, 5=C3
  const midi = hand === 'lh' ? lhMidis[finger - 1] : rhMidis[finger - 1];
  return {
    midi,
    finger,
    hand,
    clef: hand === 'lh' ? 'bass' : 'treble'
  };
}

export function buildFingerQueue(handMode, patternId, count = 8) {
  if (patternId === 'ode') {
    // E E F G G F E D C C D E E D D (fingers in C position: 3 3 4 5 5 4 3 2 1 1 2 3 3 2 2 for RH)
    const odeNotes = [64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 64, 62, 62];
    const items = [];
    for (const rhMidi of odeNotes) {
      if (handMode === 'lh') {
        const lhMidi = rhMidi - 12;
        const lhEntry = FINGER_HAND_MAP.lh.notes.find((n) => n.midi === lhMidi);
        items.push({ midi: lhMidi, finger: lhEntry.finger, hand: 'lh', clef: 'bass' });
      } else {
        const rhEntry = FINGER_HAND_MAP.rh.notes.find((n) => n.midi === rhMidi);
        items.push({ midi: rhMidi, finger: rhEntry.finger, hand: 'rh', clef: 'treble' });
      }
    }
    return items;
  }

  if (patternId === 'random') {
    const pool = FINGER_HAND_MAP[handMode].notes;
    const items = [];
    for (let i = 0; i < count; i++) {
      let pick = pool[Math.floor(Math.random() * pool.length)];
      if (items.length > 0 && pool.length > 1 && pick.midi === items[items.length - 1].midi) {
        pick = pool[(pool.indexOf(pick) + 1) % pool.length];
      }
      items.push({
        midi: pick.midi,
        finger: pick.finger,
        hand: pick.hand,
        clef: pick.hand === 'lh' ? 'bass' : 'treble'
      });
    }
    return items;
  }

  const sequences = {
    warmup: [1, 2, 3, 4, 5],
    updown: [1, 2, 3, 4, 5, 4, 3, 2, 1],
    skips: [1, 3, 5, 3, 2, 4, 5, 4, 3, 1]
  };
  const seq = sequences[patternId] || sequences.warmup;

  if (handMode === 'both') {
    const combined = [];
    seq.forEach((f) => combined.push(mapFingerStep('rh', f)));
    seq.forEach((f) => combined.push(mapFingerStep('lh', f)));
    return combined;
  }

  return seq.map((f) => mapFingerStep(handMode, f));
}

const WHITE_TREBLE_5 = [60, 62, 64, 65, 67]; // C4..G4
const WHITE_TREBLE_OCT = [60, 62, 64, 65, 67, 69, 71, 72]; // C4..C5
const CHROMATIC_TREBLE_OCT = [60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72];

const WHITE_BASS_5 = [48, 50, 52, 53, 55]; // C3..G3
const WHITE_BASS_OCT = [48, 50, 52, 53, 55, 57, 59, 60]; // C3..C4
const CHROMATIC_BASS_OCT = [48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60];

export function getSightNotePool(clefMode, level) {
  const result = [];
  const addItems = (midis, clef) => {
    for (const midi of midis) {
      result.push({ midi, clef });
    }
  };

  if (clefMode === 'treble' || clefMode === 'grand') {
    if (level === 'basic') addItems(WHITE_TREBLE_5, 'treble');
    else if (level === 'octave') addItems(WHITE_TREBLE_OCT, 'treble');
    else addItems(CHROMATIC_TREBLE_OCT, 'treble');
  }

  if (clefMode === 'bass' || clefMode === 'grand') {
    if (level === 'basic') addItems(WHITE_BASS_5, 'bass');
    else if (level === 'octave') addItems(WHITE_BASS_OCT, 'bass');
    else addItems(CHROMATIC_BASS_OCT, 'bass');
  }

  return result;
}
