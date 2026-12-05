export const ROSE_CHAPTERS = [
  {
    id: 'ch0',
    title: 'Nhập môn (Trang 4–6)',
    subtitle: 'Nhận biết phím đàn, thang ngũ cung và tư thế 5 ngón tay'
  },
  {
    id: 'ch1',
    title: 'Trình độ I — Khóa Sol, Nhịp & Khóa Fa (Trang 11–17)',
    subtitle: 'Đọc nốt khóa Sol, quãng, nhịp 2/4–3/4–4/4, vị trí Sol và khóa Fa'
  },
  {
    id: 'ch2',
    title: 'Trình độ II — Kết hợp Hai tay (Trang 18–25)',
    subtitle: 'Đọc song song khóa Sol & khóa Fa, hai tay độc lập và chuyển vị trí'
  }
];

function ev(beat, dur, notes) {
  return { beat, dur, notes };
}

function uni(midi, rhFinger, lhFinger, noteDur = 1) {
  return { midi, rhFinger, lhFinger, noteDur };
}

function n(midi, hand, finger, noteDur = 1) {
  return {
    midi,
    hand,
    clef: hand === 'lh' ? 'bass' : 'treble',
    finger,
    noteDur
  };
}

/**
 * Helper to create two-hand measures cleanly when each hand has its own
 * rhythm stream within a measure of `beatsPerMeasure`.
 */
function mergeHandMeasure(rhItems, lhItems) {
  // Each item: { beat, midi, finger, noteDur }
  const byBeat = new Map();

  for (const item of rhItems) {
    if (!byBeat.has(item.beat)) byBeat.set(item.beat, []);
    byBeat.get(item.beat).push(n(item.midi, 'rh', item.finger, item.noteDur));
  }
  for (const item of lhItems) {
    if (!byBeat.has(item.beat)) byBeat.set(item.beat, []);
    byBeat.get(item.beat).push(n(item.midi, 'lh', item.finger, item.noteDur));
  }

  const beats = [...byBeat.keys()].sort((a, b) => a - b);
  const events = [];
  for (let i = 0; i < beats.length; i++) {
    const beat = beats[i];
    const notes = byBeat.get(beat);
    const nextBeat = i + 1 < beats.length ? beats[i + 1] : null;
    const minNoteDur = Math.min(...notes.map((x) => x.noteDur));
    const dur = nextBeat !== null ? nextBeat - beat : minNoteDur;
    events.push(ev(beat, dur, notes));
  }
  return events;
}

function r(beat, midi, finger, noteDur = 1) {
  return { beat, midi, finger, noteDur };
}

function l(beat, midi, finger, noteDur = 1) {
  return { beat, midi, finger, noteDur };
}

export const ROSE_LESSONS = [
  // =========================================================================
  // CHƯƠNG 0 — NHẬP MÔN (TRANG 4–6)
  // =========================================================================
  {
    id: 'p04-keys',
    chapterId: 'ch0',
    page: 4,
    number: 1,
    isPiece: false,
    title: 'Nhận biết các phím trắng',
    subtitle: 'C–D–E (cạnh 2 phím đen) & F–G–A–B (cạnh 3 phím đen)',
    clefMode: 'treble',
    timeSig: [4, 4],
    defaultHand: 'rh',
    supportsHandFilter: false,
    unisonTwoHands: false,
    defaultBpm: 72,
    tip: 'Trang 4: Quan sát cụm 2 phím đen và 3 phím đen. Phím trắng sát đầu 2 phím đen là C (Đô), tiếp lên là D (Rê), E (Mi). Phím trắng sát đầu 3 phím đen là F (Fa), tiếp lên là G (Sol), A (La), B (Si).',
    measures: [
      [ev(0, 1, [n(60, 'rh', 1, 1)]), ev(1, 1, [n(62, 'rh', 2, 1)]), ev(2, 2, [n(64, 'rh', 3, 2)])],
      [ev(0, 1, [n(65, 'rh', 1, 1)]), ev(1, 1, [n(67, 'rh', 2, 1)]), ev(2, 1, [n(69, 'rh', 3, 1)]), ev(3, 1, [n(71, 'rh', 4, 1)])],
      [ev(0, 4, [n(72, 'rh', 5, 4)])],
      [ev(0, 1, [n(72, 'rh', 5, 1)]), ev(1, 1, [n(71, 'rh', 4, 1)]), ev(2, 1, [n(69, 'rh', 3, 1)]), ev(3, 1, [n(67, 'rh', 2, 1)])],
      [ev(0, 1, [n(65, 'rh', 1, 1)]), ev(1, 1, [n(64, 'rh', 3, 1)]), ev(2, 1, [n(62, 'rh', 2, 1)]), ev(3, 1, [n(60, 'rh', 1, 1)])],
      [ev(0, 4, [n(60, 'rh', 1, 4)])]
    ]
  },
  {
    id: 'p04-black',
    chapterId: 'ch0',
    page: 4,
    number: 2,
    isPiece: false,
    title: 'Đàn các phím đen (Ngũ cung)',
    subtitle: 'Luyện thẩm âm thang âm 5 âm trên cụm phím đen',
    clefMode: 'treble',
    timeSig: [4, 4],
    defaultHand: 'rh',
    supportsHandFilter: false,
    unisonTwoHands: false,
    defaultBpm: 75,
    tip: 'Trang 4: Năm phím đen liên tiếp tạo thành thang âm "Ngũ cung" (5 âm). Đàn đi lên (dấu thăng #) rồi đi xuống để luyện tai nghe phân biệt khoảng cách âm thanh.',
    measures: [
      [ev(0, 1, [n(61, 'rh', 2, 1)]), ev(1, 1, [n(63, 'rh', 3, 1)]), ev(2, 2, [n(66, 'rh', 2, 2)])],
      [ev(0, 1, [n(68, 'rh', 3, 1)]), ev(1, 1, [n(70, 'rh', 4, 1)]), ev(2, 2, [n(66, 'rh', 2, 2)])],
      [ev(0, 1, [n(70, 'rh', 4, 1)]), ev(1, 1, [n(68, 'rh', 3, 1)]), ev(2, 1, [n(66, 'rh', 2, 1)]), ev(3, 1, [n(63, 'rh', 3, 1)])],
      [ev(0, 4, [n(61, 'rh', 2, 4)])]
    ]
  },
  {
    id: 'p05-posture',
    chapterId: 'ch0',
    page: 5,
    number: 3,
    isPiece: false,
    title: 'Số ngón tay & Tư thế 5 ngón',
    subtitle: 'Ngón cái (1) đến ngón út (5) đặt khum tròn trên C–D–E–F–G',
    clefMode: 'treble',
    timeSig: [4, 4],
    defaultHand: 'rh',
    supportsHandFilter: false,
    unisonTwoHands: false,
    defaultBpm: 72,
    tip: 'Trang 5–6: Ngồi ngay ngắn đối diện C trung tâm. Ngón cái và ngón út nằm trên một đường thẳng; các ngón luôn cong khum. Chỉ nâng từng ngón lên rồi bổ xuống quả quyết, miệng đếm nhịp đều.',
    measures: [
      [ev(0, 1, [n(60, 'rh', 1, 1)]), ev(1, 1, [n(62, 'rh', 2, 1)]), ev(2, 1, [n(64, 'rh', 3, 1)]), ev(3, 1, [n(65, 'rh', 4, 1)])],
      [ev(0, 1, [n(67, 'rh', 5, 1)]), ev(1, 1, [n(65, 'rh', 4, 1)]), ev(2, 1, [n(64, 'rh', 3, 1)]), ev(3, 1, [n(62, 'rh', 2, 1)])],
      [ev(0, 1, [n(60, 'rh', 1, 1)]), ev(1, 1, [n(64, 'rh', 3, 1)]), ev(2, 1, [n(67, 'rh', 5, 1)]), ev(3, 1, [n(64, 'rh', 3, 1)])],
      [ev(0, 4, [n(60, 'rh', 1, 4)])]
    ]
  },

  // =========================================================================
  // CHƯƠNG 1 — TRÌNH ĐỘ I (TRANG 11–17)
  // =========================================================================
  {
    id: 'p11-sol-1',
    chapterId: 'ch1',
    page: 11,
    number: 4,
    isPiece: false,
    title: 'Học khóa Sol — 5 ngón tay',
    subtitle: 'Các quãng liên tiếp nhau từ nốt Đô (Bài số 1)',
    clefMode: 'treble',
    timeSig: [4, 4],
    defaultHand: 'rh',
    supportsHandFilter: true,
    unisonTwoHands: true,
    defaultBpm: 76,
    tip: 'Trang 11: Trước hết tập riêng từng tay, rồi mới đàn hai tay cùng một lúc (tay trái đàn thấp hơn tay phải 1 bát độ). Số trên là ngón tay phải (1-2-3-4-5), số dưới là ngón tay trái (5-4-3-2-1).',
    measures: [
      [ev(0, 1, [uni(60, 1, 5, 1)]), ev(1, 1, [uni(62, 2, 4, 1)]), ev(2, 1, [uni(64, 3, 3, 1)]), ev(3, 1, [uni(65, 4, 2, 1)])],
      [ev(0, 1, [uni(67, 5, 1, 1)]), ev(1, 1, [uni(65, 4, 2, 1)]), ev(2, 1, [uni(64, 3, 3, 1)]), ev(3, 1, [uni(62, 2, 4, 1)])],
      [ev(0, 1, [uni(60, 1, 5, 1)]), ev(1, 1, [uni(62, 2, 4, 1)]), ev(2, 1, [uni(64, 3, 3, 1)]), ev(3, 1, [uni(65, 4, 2, 1)])],
      [ev(0, 1, [uni(67, 5, 1, 1)]), ev(1, 1, [uni(65, 4, 2, 1)]), ev(2, 1, [uni(64, 3, 3, 1)]), ev(3, 1, [uni(62, 2, 4, 1)])],
      [ev(0, 4, [uni(60, 1, 5, 4)])]
    ]
  },
  {
    id: 'p12-five-fingers',
    chapterId: 'ch1',
    page: 12,
    number: 5,
    isPiece: false,
    title: 'Năm ngón tay liền bậc',
    subtitle: 'Luyện lực ngón khởi đầu từ Đô, Mi và Sol',
    clefMode: 'treble',
    timeSig: [4, 4],
    defaultHand: 'rh',
    supportsHandFilter: true,
    unisonTwoHands: true,
    defaultBpm: 72,
    tip: 'Trang 12: Tập đàn chậm chậm và mạnh tay. Các ngón tay bổ thẳng mạnh xuống phím tới sát nấc, không do dự. Chuyển lần lượt khởi đầu từ Đô (1), Mi (3) và Sol (5).',
    measures: [
      // Khởi đầu Đô (Ex 1)
      [ev(0, 1, [uni(60, 1, 5, 1)]), ev(1, 1, [uni(62, 2, 4, 1)]), ev(2, 1, [uni(60, 1, 5, 1)]), ev(3, 1, [uni(62, 2, 4, 1)])],
      [ev(0, 1, [uni(64, 3, 3, 1)]), ev(1, 1, [uni(65, 4, 2, 1)]), ev(2, 1, [uni(64, 3, 3, 1)]), ev(3, 1, [uni(65, 4, 2, 1)])],
      [ev(0, 1, [uni(67, 5, 1, 1)]), ev(1, 1, [uni(65, 4, 2, 1)]), ev(2, 1, [uni(64, 3, 3, 1)]), ev(3, 1, [uni(62, 2, 4, 1)])],
      // Khởi đầu Mi (Ex 5)
      [ev(0, 1, [uni(64, 3, 3, 1)]), ev(1, 1, [uni(65, 4, 2, 1)]), ev(2, 1, [uni(64, 3, 3, 1)]), ev(3, 1, [uni(65, 4, 2, 1)])],
      [ev(0, 1, [uni(64, 3, 3, 1)]), ev(1, 1, [uni(62, 2, 4, 1)]), ev(2, 2, [uni(60, 1, 5, 2)])],
      // Khởi đầu Sol (Ex 9)
      [ev(0, 1, [uni(67, 5, 1, 1)]), ev(1, 1, [uni(65, 4, 2, 1)]), ev(2, 1, [uni(67, 5, 1, 1)]), ev(3, 1, [uni(65, 4, 2, 1)])],
      [ev(0, 1, [uni(64, 3, 3, 1)]), ev(1, 1, [uni(62, 2, 4, 1)]), ev(2, 2, [uni(60, 1, 5, 2)])],
      [ev(0, 4, [uni(60, 1, 5, 4)])]
    ]
  },
  {
    id: 'p13-intervals',
    chapterId: 'ch1',
    page: 13,
    number: 6,
    isPiece: false,
    title: 'Quãng 2, Quãng 3, Quãng 4 & Quãng 5',
    subtitle: 'Các nốt cách xa nhau & Bài tóm tắt cuối trang 13',
    clefMode: 'treble',
    timeSig: [4, 4],
    defaultHand: 'rh',
    supportsHandFilter: true,
    unisonTwoHands: true,
    defaultBpm: 76,
    tip: 'Trang 13: Bạn hãy ngồi thẳng người ngay giữa cây đàn Piano. Chú ý khoảng cách nhảy ngón: Quãng 2 (1–2), Quãng 3 (1–3), Quãng 4 (1–4) và Quãng 5 (1–5).',
    measures: [
      [ev(0, 1, [uni(60, 1, 5, 1)]), ev(1, 1, [uni(62, 2, 4, 1)]), ev(2, 2, [uni(60, 1, 5, 2)])],
      [ev(0, 1, [uni(60, 1, 5, 1)]), ev(1, 1, [uni(64, 3, 3, 1)]), ev(2, 2, [uni(60, 1, 5, 2)])],
      [ev(0, 1, [uni(60, 1, 5, 1)]), ev(1, 1, [uni(65, 4, 2, 1)]), ev(2, 2, [uni(60, 1, 5, 2)])],
      [ev(0, 1, [uni(60, 1, 5, 1)]), ev(1, 1, [uni(67, 5, 1, 1)]), ev(2, 2, [uni(60, 1, 5, 2)])],
      [ev(0, 1, [uni(65, 4, 2, 1)]), ev(1, 1, [uni(67, 5, 1, 1)]), ev(2, 1, [uni(64, 3, 3, 1)]), ev(3, 1, [uni(67, 5, 1, 1)])],
      [ev(0, 1, [uni(62, 2, 4, 1)]), ev(1, 1, [uni(67, 5, 1, 1)]), ev(2, 2, [uni(60, 1, 5, 2)])]
    ]
  },
  {
    id: 'p14-rhythm-24',
    chapterId: 'ch1',
    page: 14,
    number: 7,
    isPiece: false,
    title: 'Học giữ nhịp 2/4',
    subtitle: 'Nốt đen (1 nhịp) và Nốt trắng (2 nhịp)',
    clefMode: 'treble',
    timeSig: [2, 4],
    defaultHand: 'rh',
    supportsHandFilter: true,
    unisonTwoHands: true,
    defaultBpm: 76,
    tip: 'Trang 14: Trong nhịp 2/4, mỗi trường canh có 2 dấu đen hoặc 1 dấu trắng. Đếm lớn tiếng "1 - 2 -" thật đều: 1 nhịp cho nốt đen và 2 nhịp cho nốt trắng.',
    measures: [
      [ev(0, 1, [uni(60, 1, 5, 1)]), ev(1, 1, [uni(60, 1, 5, 1)])],
      [ev(0, 2, [uni(62, 2, 4, 2)])],
      [ev(0, 1, [uni(64, 3, 3, 1)]), ev(1, 1, [uni(64, 3, 3, 1)])],
      [ev(0, 2, [uni(62, 2, 4, 2)])],
      [ev(0, 1, [uni(64, 3, 3, 1)]), ev(1, 1, [uni(64, 3, 3, 1)])],
      [ev(0, 2, [uni(65, 4, 2, 2)])],
      [ev(0, 1, [uni(64, 3, 3, 1)]), ev(1, 1, [uni(62, 2, 4, 1)])],
      [ev(0, 2, [uni(60, 1, 5, 2)])]
    ]
  },
  {
    id: 'p14-rhythm-34',
    chapterId: 'ch1',
    page: 14,
    number: 8,
    isPiece: false,
    title: 'Học giữ nhịp 3/4',
    subtitle: 'Nốt trắng có chấm dôi (tương đương 3 nhịp)',
    clefMode: 'treble',
    timeSig: [3, 4],
    defaultHand: 'rh',
    supportsHandFilter: true,
    unisonTwoHands: true,
    defaultBpm: 80,
    tip: 'Trang 14: Một dấu chấm bên cạnh nốt nào thì tăng trường độ nốt đó lên một nửa. Trong nhịp 3/4, nốt trắng có chấm (d.) giữ đủ 3 nhịp ("1 - 2 - 3 -").',
    measures: [
      [ev(0, 1, [uni(60, 1, 5, 1)]), ev(1, 1, [uni(62, 2, 4, 1)]), ev(2, 1, [uni(64, 3, 3, 1)])],
      [ev(0, 2, [uni(65, 4, 2, 2)]), ev(2, 1, [uni(67, 5, 1, 1)])],
      [ev(0, 3, [uni(65, 4, 2, 3)])],
      [ev(0, 2, [uni(64, 3, 3, 2)]), ev(2, 1, [uni(62, 2, 4, 1)])],
      [ev(0, 3, [uni(60, 1, 5, 3)])],
      [ev(0, 2, [uni(67, 5, 1, 2)]), ev(2, 1, [uni(65, 4, 2, 1)])],
      [ev(0, 2, [uni(64, 3, 3, 2)]), ev(2, 1, [uni(62, 2, 4, 1)])],
      [ev(0, 3, [uni(60, 1, 5, 3)])]
    ]
  },
  {
    id: 'p14-rhythm-44',
    chapterId: 'ch1',
    page: 14,
    number: 9,
    isPiece: false,
    title: 'Học giữ nhịp 4/4',
    subtitle: 'Nốt tròn (4 nhịp) & Đếm 1 - 2 - 3 - 4',
    clefMode: 'treble',
    timeSig: [4, 4],
    defaultHand: 'rh',
    supportsHandFilter: true,
    unisonTwoHands: true,
    defaultBpm: 80,
    tip: 'Trang 14: Trong nhịp 4 thì (4/4), nốt tròn bằng 4 nhịp. Đọc kỹ hoặc xướng âm trước khi đàn và đếm đều "1 - 2 - 3 - 4 -".',
    measures: [
      [ev(0, 2, [uni(64, 3, 3, 2)]), ev(2, 2, [uni(64, 3, 3, 2)])],
      [ev(0, 1, [uni(64, 3, 3, 1)]), ev(1, 1, [uni(64, 3, 3, 1)]), ev(2, 2, [uni(65, 4, 2, 2)])],
      [ev(0, 1, [uni(62, 2, 4, 1)]), ev(1, 1, [uni(62, 2, 4, 1)]), ev(2, 2, [uni(64, 3, 3, 2)])],
      [ev(0, 1, [uni(64, 3, 3, 1)]), ev(1, 1, [uni(65, 4, 2, 1)]), ev(2, 2, [uni(62, 2, 4, 2)])],
      [ev(0, 2, [uni(64, 3, 3, 2)]), ev(2, 2, [uni(64, 3, 3, 2)])],
      [ev(0, 1, [uni(64, 3, 3, 1)]), ev(1, 1, [uni(64, 3, 3, 1)]), ev(2, 2, [uni(65, 4, 2, 2)])],
      [ev(0, 1, [uni(62, 2, 4, 1)]), ev(1, 1, [uni(62, 2, 4, 1)]), ev(2, 1, [uni(64, 3, 3, 1)]), ev(3, 1, [uni(62, 2, 4, 1)])],
      [ev(0, 4, [uni(60, 1, 5, 4)])]
    ]
  },
  {
    id: 'p15-petits-amis',
    chapterId: 'ch1',
    page: 15,
    number: 10,
    isPiece: true,
    title: 'Các bạn nhỏ (Les petits amis)',
    subtitle: 'Bản đàn giải trí đầu tiên — Nhịp 4/4',
    clefMode: 'treble',
    timeSig: [4, 4],
    defaultHand: 'rh',
    supportsHandFilter: true,
    unisonTwoHands: true,
    defaultBpm: 84,
    tip: 'Trang 15: Đàn đều nhịp 1 - 2 - 3 - 4. Đây là bài giải trí viết cho 4 tay (trò đàn phần trên, thầy đệm phần dưới). Bạn có thể bật "Nghe mẫu" để nghe trước giai điệu.',
    measures: [
      [ev(0, 1, [uni(60, 1, 5, 1)]), ev(1, 1, [uni(62, 2, 4, 1)]), ev(2, 1, [uni(64, 3, 3, 1)]), ev(3, 1, [uni(65, 4, 2, 1)])],
      [ev(0, 2, [uni(67, 5, 1, 2)]), ev(2, 1, [uni(64, 3, 3, 1)]), ev(3, 1, [uni(60, 1, 5, 1)])],
      [ev(0, 1, [uni(67, 5, 1, 1)]), ev(1, 1, [uni(65, 4, 2, 1)]), ev(2, 2, [uni(62, 2, 4, 2)])],
      [ev(0, 2, [uni(67, 5, 1, 2)]), ev(2, 1, [uni(64, 3, 3, 1)]), ev(3, 1, [uni(60, 1, 5, 1)])],
      [ev(0, 4, [uni(60, 1, 5, 4)])],
      [ev(0, 2, [uni(67, 5, 1, 2)]), ev(2, 2, [uni(65, 4, 2, 2)])],
      [ev(0, 2, [uni(64, 3, 3, 2)]), ev(2, 2, [uni(62, 2, 4, 2)])],
      [ev(0, 4, [uni(60, 1, 5, 4)])]
    ]
  },
  {
    id: 'p15-valse-rose',
    chapterId: 'ch1',
    page: 15,
    number: 11,
    isPiece: true,
    title: 'Điệu Valse Hồng (La valse rose)',
    subtitle: 'Nhịp 3/4 — Đàn mạnh ở mỗi nhịp đầu tiên',
    clefMode: 'treble',
    timeSig: [3, 4],
    defaultHand: 'rh',
    supportsHandFilter: true,
    unisonTwoHands: true,
    defaultBpm: 88,
    tip: 'Trang 15: "Bien accentuer le 1er temps de chaque mesure" — Đàn nhấn nhẹ ở phách 1 của mỗi ô nhịp 3/4 để tạo cảm giác lắc lư của điệu Valse.',
    measures: [
      [ev(0, 2, [uni(60, 1, 5, 2)]), ev(2, 1, [uni(64, 3, 3, 1)])],
      [ev(0, 2, [uni(60, 1, 5, 2)]), ev(2, 1, [uni(64, 3, 3, 1)])],
      [ev(0, 3, [uni(62, 2, 4, 3)])],
      [ev(0, 3, [uni(60, 1, 5, 3)])],
      [ev(0, 2, [uni(60, 1, 5, 2)]), ev(2, 1, [uni(64, 3, 3, 1)])],
      [ev(0, 2, [uni(60, 1, 5, 2)]), ev(2, 1, [uni(64, 3, 3, 1)])],
      [ev(0, 2, [uni(62, 2, 4, 2)]), ev(2, 1, [uni(64, 3, 3, 1)])],
      [ev(0, 3, [uni(60, 1, 5, 3)])]
    ]
  },
  {
    id: 'p16-pos-sol',
    chapterId: 'ch1',
    page: 16,
    number: 12,
    isPiece: true,
    title: 'Vị trí nốt Sol — Ronde enfantine',
    subtitle: 'Điệu vũ xoay tròn cho trẻ em (Tay phải G4–D5)',
    clefMode: 'treble',
    timeSig: [4, 4],
    defaultHand: 'rh',
    supportsHandFilter: true,
    unisonTwoHands: true,
    defaultBpm: 84,
    tip: 'Trang 16: Chuyển tay lên vị trí nốt SOL! Ngón cái (1) bàn tay phải đặt trên nốt G4 (Sol), ngón út (5) bàn tay trái đặt trên nốt G3. Bắt đầu tập từ G–A–B–C–D.',
    measures: [
      [ev(0, 2, [uni(67, 1, 5, 2)]), ev(2, 2, [uni(71, 3, 3, 2)])],
      [ev(0, 2, [uni(74, 5, 1, 2)]), ev(2, 2, [uni(71, 3, 3, 2)])],
      [ev(0, 2, [uni(72, 4, 2, 2)]), ev(2, 2, [uni(69, 2, 4, 2)])],
      [ev(0, 1, [uni(67, 1, 5, 1)]), ev(1, 1, [uni(69, 2, 4, 1)]), ev(2, 2, [uni(71, 3, 3, 2)])],
      [ev(0, 2, [uni(67, 1, 5, 2)]), ev(2, 2, [uni(71, 3, 3, 2)])],
      [ev(0, 2, [uni(74, 5, 1, 2)]), ev(2, 2, [uni(71, 3, 3, 2)])],
      [ev(0, 2, [uni(72, 4, 2, 2)]), ev(2, 2, [uni(69, 2, 4, 2)])],
      [ev(0, 1, [uni(67, 1, 5, 1)]), ev(1, 1, [uni(71, 3, 3, 1)]), ev(2, 2, [uni(67, 1, 5, 2)])],
      [ev(0, 2, [uni(69, 2, 4, 2)]), ev(2, 2, [uni(72, 4, 2, 2)])],
      [ev(0, 2, [uni(71, 3, 3, 2)]), ev(2, 2, [uni(74, 5, 1, 2)])],
      [ev(0, 1, [uni(72, 4, 2, 1)]), ev(1, 1, [uni(74, 5, 1, 1)]), ev(2, 1, [uni(71, 3, 3, 1)]), ev(3, 1, [uni(67, 1, 5, 1)])],
      [ev(0, 1, [uni(69, 2, 4, 1)]), ev(1, 1, [uni(71, 3, 3, 1)]), ev(2, 2, [uni(69, 2, 4, 2)])],
      [ev(0, 2, [uni(67, 1, 5, 2)]), ev(2, 2, [uni(71, 3, 3, 2)])],
      [ev(0, 2, [uni(74, 5, 1, 2)]), ev(2, 2, [uni(71, 3, 3, 2)])],
      [ev(0, 2, [uni(72, 4, 2, 2)]), ev(2, 2, [uni(69, 2, 4, 2)])],
      [ev(0, 1, [uni(67, 1, 5, 1)]), ev(1, 1, [uni(71, 3, 3, 1)]), ev(2, 2, [uni(67, 1, 5, 2)])]
    ]
  },
  {
    id: 'p17-bass-clef',
    chapterId: 'ch1',
    page: 17,
    number: 13,
    isPiece: false,
    title: 'Học khóa Fa (Clé de Fa)',
    subtitle: 'Đọc nốt trầm cho tay trái (C3–G3)',
    clefMode: 'bass',
    timeSig: [4, 4],
    defaultHand: 'lh',
    supportsHandFilter: true,
    unisonTwoHands: true,
    defaultBpm: 76,
    tip: 'Trang 17: Tay trái đàn đúng vị trí nốt trên khóa Fa (nốt Sol3 ở khe trên cùng / dòng trên cùng). Nốt F3 nằm đúng dòng thứ 4 (giữa hai dấu chấm của khóa Fa). Đàn riêng tay trái trước cho thuộc mặt nốt.',
    measures: [
      [ev(0, 2, [uni(65, 4, 2, 2)]), ev(2, 2, [uni(67, 5, 1, 2)])],
      [ev(0, 2, [uni(65, 4, 2, 2)]), ev(2, 2, [uni(67, 5, 1, 2)])],
      [ev(0, 1, [uni(65, 4, 2, 1)]), ev(1, 1, [uni(67, 5, 1, 1)]), ev(2, 1, [uni(65, 4, 2, 1)]), ev(3, 1, [uni(64, 3, 3, 1)])],
      [ev(0, 2, [uni(62, 2, 4, 2)]), ev(2, 2, [uni(60, 1, 5, 2)])],
      [ev(0, 1, [uni(65, 4, 2, 1)]), ev(1, 1, [uni(64, 3, 3, 1)]), ev(2, 1, [uni(62, 2, 4, 1)]), ev(3, 1, [uni(60, 1, 5, 1)])],
      [ev(0, 2, [uni(65, 4, 2, 2)]), ev(2, 2, [uni(60, 1, 5, 2)])],
      [ev(0, 1, [uni(65, 4, 2, 1)]), ev(1, 1, [uni(64, 3, 3, 1)]), ev(2, 1, [uni(62, 2, 4, 1)]), ev(3, 1, [uni(60, 1, 5, 1)])],
      [ev(0, 4, [uni(60, 1, 5, 4)])]
    ]
  },

  // =========================================================================
  // CHƯƠNG 2 — TRÌNH ĐỘ II: KẾT HỢP HAI TAY (TRANG 18–25)
  // =========================================================================
  {
    id: 'p18-two-hands-c',
    chapterId: 'ch2',
    page: 18,
    number: 14,
    isPiece: false,
    title: 'Vị trí nốt Đô hai tay (Khóa Sol + Fa)',
    subtitle: 'Một tay giữ nốt tròn, tay kia chạy nốt đen',
    clefMode: 'grand',
    timeSig: [4, 4],
    defaultHand: 'both',
    supportsHandFilter: true,
    unisonTwoHands: false,
    defaultBpm: 76,
    tip: 'Trang 18: Từ Trình độ II trở đi, bạn đọc cả 2 khuông nhạc cùng lúc! Khóa Sol đàn tay phải (C4–G4), khóa Fa đàn tay trái (C3–G3). Bốn ô đầu tay trái giữ nốt tròn, bốn ô sau tay phải giữ nốt tròn.',
    measures: [
      mergeHandMeasure([r(0, 60, 1, 1), r(1, 62, 2, 1), r(2, 64, 3, 1), r(3, 65, 4, 1)], [l(0, 48, 5, 4)]),
      mergeHandMeasure([r(0, 67, 5, 1), r(1, 65, 4, 1), r(2, 64, 3, 1), r(3, 62, 2, 1)], [l(0, 55, 1, 4)]),
      mergeHandMeasure([r(0, 60, 1, 1), r(1, 62, 2, 1), r(2, 64, 3, 1), r(3, 65, 4, 1)], [l(0, 48, 5, 4)]),
      mergeHandMeasure([r(0, 67, 5, 4)], [l(0, 55, 1, 4)]),
      mergeHandMeasure([r(0, 60, 1, 4)], [l(0, 48, 5, 1), l(1, 50, 4, 1), l(2, 52, 3, 1), l(3, 53, 2, 1)]),
      mergeHandMeasure([r(0, 67, 5, 4)], [l(0, 55, 1, 1), l(1, 53, 2, 1), l(2, 52, 3, 1), l(3, 50, 4, 1)]),
      mergeHandMeasure([r(0, 64, 3, 4)], [l(0, 48, 5, 1), l(1, 55, 1, 1), l(2, 52, 3, 1), l(3, 55, 1, 1)]),
      mergeHandMeasure([r(0, 60, 1, 4)], [l(0, 48, 5, 4)])
    ]
  },
  {
    id: 'p19-je-commence',
    chapterId: 'ch2',
    page: 19,
    number: 15,
    isPiece: true,
    title: 'Tôi bắt đầu (Je commence)',
    subtitle: 'Bản nhạc hai tay đầu tiên — Vừa phải (Modérément)',
    clefMode: 'grand',
    timeSig: [4, 4],
    defaultHand: 'both',
    supportsHandFilter: true,
    unisonTwoHands: false,
    defaultBpm: 80,
    tip: 'Trang 19: Đàn với nhịp vừa phải. Có thể chọn tập riêng "Tay phải" rồi "Tay trái" trước, sau đó chọn "Hai tay" để ghép lại thật chuẩn.',
    measures: [
      mergeHandMeasure([r(0, 60, 1, 1), r(1, 64, 3, 1), r(2, 67, 5, 1), r(3, 64, 3, 1)], [l(0, 48, 5, 4)]),
      mergeHandMeasure([r(0, 64, 3, 1), r(1, 67, 5, 1), r(2, 64, 3, 1), r(3, 67, 5, 1)], [l(0, 55, 1, 4)]),
      mergeHandMeasure([r(0, 64, 3, 1), r(1, 60, 1, 1), r(2, 67, 5, 1), r(3, 64, 3, 1)], [l(0, 48, 5, 4)]),
      mergeHandMeasure([r(0, 62, 2, 4)], [l(0, 55, 1, 4)]),
      mergeHandMeasure([r(0, 60, 1, 1), r(1, 62, 2, 1), r(2, 64, 3, 1), r(3, 65, 4, 1)], [l(0, 48, 5, 4)]),
      mergeHandMeasure([r(0, 67, 5, 2), r(2, 64, 3, 2)], [l(0, 48, 5, 2), l(2, 55, 1, 2)]),
      mergeHandMeasure([r(0, 65, 4, 1), r(1, 64, 3, 1), r(2, 62, 2, 1), r(3, 60, 1, 1)], [l(0, 55, 1, 2), l(2, 55, 1, 2)]),
      mergeHandMeasure([r(0, 60, 1, 4)], [l(0, 48, 5, 4)])
    ]
  },
  {
    id: 'p19-premiers-pas',
    chapterId: 'ch2',
    page: 19,
    number: 16,
    isPiece: true,
    title: 'Bước đầu tiên (Les premiers pas)',
    subtitle: 'Hết sức đúng nhịp — Đánh phím sâu sát bàn phím',
    clefMode: 'grand',
    timeSig: [4, 4],
    defaultHand: 'both',
    supportsHandFilter: true,
    unisonTwoHands: false,
    defaultBpm: 78,
    tip: 'Trang 19: "Enfoncez bien les touches de près" — Đặt sẵn ngón tay sát mặt phím và nhấn xuống sâu, rõ tiếng ở cả hai tay.',
    measures: [
      mergeHandMeasure([r(0, 64, 3, 1), r(1, 60, 1, 1), r(2, 65, 4, 1), r(3, 62, 2, 1)], [l(0, 48, 5, 2), l(2, 55, 1, 2)]),
      mergeHandMeasure([r(0, 64, 3, 1), r(1, 60, 1, 1), r(2, 62, 2, 2)], [l(0, 48, 5, 2), l(2, 55, 1, 2)]),
      mergeHandMeasure([r(0, 64, 3, 1), r(1, 60, 1, 1), r(2, 65, 4, 1), r(3, 62, 2, 1)], [l(0, 48, 5, 2), l(2, 55, 1, 2)]),
      mergeHandMeasure([r(0, 64, 3, 2), r(2, 60, 1, 2)], [l(0, 48, 5, 1), l(1, 55, 1, 1), l(2, 48, 5, 2)]),
      mergeHandMeasure([r(0, 62, 2, 1), r(1, 65, 4, 1), r(2, 64, 3, 1), r(3, 67, 5, 1)], [l(0, 55, 1, 2), l(2, 48, 5, 2)]),
      mergeHandMeasure([r(0, 65, 4, 1), r(1, 62, 2, 1), r(2, 64, 3, 2)], [l(0, 55, 1, 2), l(2, 48, 5, 2)]),
      mergeHandMeasure([r(0, 64, 3, 1), r(1, 60, 1, 1), r(2, 65, 4, 1), r(3, 62, 2, 1)], [l(0, 48, 5, 2), l(2, 55, 1, 2)]),
      mergeHandMeasure([r(0, 60, 1, 4)], [l(0, 48, 5, 4)])
    ]
  },
  {
    id: 'p20-mains-indep',
    chapterId: 'ch2',
    page: 20,
    number: 17,
    isPiece: false,
    title: 'Dấu nối & Hai tay độc lập',
    subtitle: 'Trả lời (En réponse) — Đàn thật liền lạc (Legato)',
    clefMode: 'grand',
    timeSig: [4, 4],
    defaultHand: 'both',
    supportsHandFilter: true,
    unisonTwoHands: false,
    defaultBpm: 76,
    tip: 'Trang 20: Dấu nối (vòng cung) chỉ thị các âm thanh phát ra phải hết sức liền lạc với nhau: chỉ nâng ngón tay này lên đúng lúc ngón tay kia bổ xuống phím.',
    measures: [
      mergeHandMeasure([r(0, 60, 1, 2), r(2, 64, 3, 2)], [l(0, 48, 5, 4)]),
      mergeHandMeasure([r(0, 67, 5, 4)], [l(0, 55, 1, 1), l(1, 52, 3, 1), l(2, 48, 5, 1), l(3, 52, 3, 1)]),
      mergeHandMeasure([r(0, 62, 2, 2), r(2, 65, 4, 2)], [l(0, 55, 1, 4)]),
      mergeHandMeasure([r(0, 67, 5, 4)], [l(0, 50, 4, 2), l(2, 53, 2, 2)]),
      mergeHandMeasure([r(0, 64, 3, 2), r(2, 60, 1, 2)], [l(0, 55, 1, 4)]),
      mergeHandMeasure([r(0, 67, 5, 4)], [l(0, 52, 3, 2), l(2, 48, 5, 2)]),
      mergeHandMeasure([r(0, 62, 2, 2), r(2, 65, 4, 2)], [l(0, 55, 1, 2), l(2, 50, 4, 2)]),
      mergeHandMeasure([r(0, 64, 3, 4)], [l(0, 48, 5, 1), l(1, 55, 1, 1), l(2, 48, 5, 2)])
    ]
  },
  {
    id: 'p21-danse-villageoise',
    chapterId: 'ch2',
    page: 21,
    number: 18,
    isPiece: true,
    title: 'Vũ khúc làng thôn (Danse villageoise)',
    subtitle: 'Vui tươi (Gaiement) — Nhịp 3/4',
    clefMode: 'grand',
    timeSig: [3, 4],
    defaultHand: 'both',
    supportsHandFilter: true,
    unisonTwoHands: false,
    defaultBpm: 88,
    tip: 'Trang 21: Đàn vui tươi, giữ đều nhịp 3/4 với tay trái giữ nốt trắng chấm dôi (3 phách) làm nền hòa âm vững chắc.',
    measures: [
      mergeHandMeasure([r(0, 64, 3, 1), r(1, 60, 1, 1), r(2, 64, 3, 1)], [l(0, 48, 5, 3)]),
      mergeHandMeasure([r(0, 67, 5, 2), r(2, 64, 3, 1)], [l(0, 55, 1, 3)]),
      mergeHandMeasure([r(0, 67, 5, 2), r(2, 65, 4, 1)], [l(0, 48, 5, 3)]),
      mergeHandMeasure([r(0, 64, 3, 3)], [l(0, 55, 1, 3)]),
      mergeHandMeasure([r(0, 62, 2, 1), r(1, 64, 3, 1), r(2, 65, 4, 1)], [l(0, 55, 1, 3)]),
      mergeHandMeasure([r(0, 67, 5, 2), r(2, 64, 3, 1)], [l(0, 48, 5, 3)]),
      mergeHandMeasure([r(0, 65, 4, 1), r(1, 64, 3, 1), r(2, 62, 2, 1)], [l(0, 55, 1, 3)]),
      mergeHandMeasure([r(0, 60, 1, 3)], [l(0, 48, 5, 3)])
    ]
  },
  {
    id: 'p21-berceuse',
    chapterId: 'ch2',
    page: 21,
    number: 19,
    isPiece: true,
    title: 'Ru em (Berceuse)',
    subtitle: 'Rất êm (Très doux) — Tay trái đung đưa đều đặn',
    clefMode: 'grand',
    timeSig: [4, 4],
    defaultHand: 'both',
    supportsHandFilter: true,
    unisonTwoHands: false,
    defaultBpm: 72,
    tip: 'Trang 21: Đàn rất êm ái, liền tiếng. Tay trái đệm đều nhịp đen như chiếc nôi đung đưa (C–G–E–G / D–F–G–F) dưới giai điệu nốt trắng mượt mà của tay phải.',
    measures: [
      mergeHandMeasure([r(0, 64, 3, 2), r(2, 67, 5, 2)], [l(0, 48, 5, 1), l(1, 55, 1, 1), l(2, 52, 3, 1), l(3, 55, 1, 1)]),
      mergeHandMeasure([r(0, 64, 3, 4)], [l(0, 48, 5, 1), l(1, 55, 1, 1), l(2, 52, 3, 1), l(3, 55, 1, 1)]),
      mergeHandMeasure([r(0, 62, 2, 2), r(2, 65, 4, 2)], [l(0, 50, 4, 1), l(1, 53, 2, 1), l(2, 55, 1, 1), l(3, 53, 2, 1)]),
      mergeHandMeasure([r(0, 64, 3, 4)], [l(0, 48, 5, 1), l(1, 55, 1, 1), l(2, 52, 3, 1), l(3, 55, 1, 1)]),
      mergeHandMeasure([r(0, 64, 3, 2), r(2, 67, 5, 2)], [l(0, 48, 5, 1), l(1, 55, 1, 1), l(2, 52, 3, 1), l(3, 55, 1, 1)]),
      mergeHandMeasure([r(0, 64, 3, 4)], [l(0, 48, 5, 1), l(1, 55, 1, 1), l(2, 52, 3, 1), l(3, 55, 1, 1)]),
      mergeHandMeasure([r(0, 62, 2, 2), r(2, 65, 4, 2)], [l(0, 50, 4, 1), l(1, 53, 2, 1), l(2, 55, 1, 1), l(3, 50, 4, 1)]),
      mergeHandMeasure([r(0, 60, 1, 4)], [l(0, 48, 5, 4)])
    ]
  },
  {
    id: 'p21-contentement',
    chapterId: 'ch2',
    page: 21,
    number: 20,
    isPiece: true,
    title: 'Thỏa thích (Contentement)',
    subtitle: 'Chững chạc (Bien posé) — Để tiến tới nhanh, hãy tập thật chậm',
    clefMode: 'grand',
    timeSig: [4, 4],
    defaultHand: 'both',
    supportsHandFilter: true,
    unisonTwoHands: false,
    defaultBpm: 76,
    tip: 'Trang 21: "Pour arriver à jouer vite, il faut commencer par jouer lentement" — Để tiến tới chỗ đàn nhanh được, ta cần bắt đầu đàn chậm chậm thật chắc tay.',
    measures: [
      mergeHandMeasure([r(0, 60, 1, 2), r(2, 64, 3, 2)], [l(0, 48, 5, 1), l(1, 55, 1, 1), l(2, 52, 3, 1), l(3, 55, 1, 1)]),
      mergeHandMeasure([r(0, 67, 5, 4)], [l(0, 48, 5, 1), l(1, 55, 1, 1), l(2, 52, 3, 1), l(3, 55, 1, 1)]),
      mergeHandMeasure([r(0, 65, 4, 2), r(2, 62, 2, 2)], [l(0, 50, 4, 1), l(1, 55, 1, 1), l(2, 53, 2, 1), l(3, 55, 1, 1)]),
      mergeHandMeasure([r(0, 64, 3, 4)], [l(0, 48, 5, 1), l(1, 55, 1, 1), l(2, 52, 3, 1), l(3, 55, 1, 1)]),
      mergeHandMeasure([r(0, 65, 4, 2), r(2, 62, 2, 2)], [l(0, 50, 4, 2), l(2, 55, 1, 2)]),
      mergeHandMeasure([r(0, 64, 3, 2), r(2, 60, 1, 2)], [l(0, 48, 5, 2), l(2, 52, 3, 2)]),
      mergeHandMeasure([r(0, 62, 2, 1), r(1, 64, 3, 1), r(2, 65, 4, 1), r(3, 62, 2, 1)], [l(0, 55, 1, 2), l(2, 55, 1, 2)]),
      mergeHandMeasure([r(0, 60, 1, 4)], [l(0, 48, 5, 4)])
    ]
  },
  {
    id: 'p22-sol-etude',
    chapterId: 'ch2',
    page: 22,
    number: 21,
    isPiece: false,
    title: 'Vị trí nốt Sol hai tay (Bài học 4–7)',
    subtitle: 'Tay phải G4–D5, Tay trái G2–D3 — Đừng vội!',
    clefMode: 'grand',
    timeSig: [4, 4],
    defaultHand: 'both',
    supportsHandFilter: true,
    unisonTwoHands: false,
    defaultBpm: 76,
    tip: 'Trang 22: Đặt cả hai tay ở vị trí nốt SOL: tay phải ngón 1 trên G4, tay trái ngón 5 trên G2 (dòng kẻ dưới cùng của khóa Fa). Đếm đều "1 - 2 - 3 - 4", đừng vội!',
    measures: [
      mergeHandMeasure([r(0, 67, 1, 1), r(1, 69, 2, 1), r(2, 71, 3, 1), r(3, 72, 4, 1)], [l(0, 43, 5, 4)]),
      mergeHandMeasure([r(0, 74, 5, 4)], [l(0, 50, 1, 4)]),
      mergeHandMeasure([r(0, 67, 1, 4)], [l(0, 43, 5, 1), l(1, 45, 4, 1), l(2, 47, 3, 1), l(3, 48, 2, 1)]),
      mergeHandMeasure([r(0, 74, 5, 4)], [l(0, 50, 1, 4)]),
      mergeHandMeasure([r(0, 67, 1, 1), r(1, 71, 3, 1), r(2, 69, 2, 1), r(3, 72, 4, 1)], [l(0, 43, 5, 2), l(2, 50, 1, 2)]),
      mergeHandMeasure([r(0, 71, 3, 1), r(1, 74, 5, 1), r(2, 72, 4, 2)], [l(0, 43, 5, 2), l(2, 50, 1, 2)]),
      mergeHandMeasure([r(0, 71, 3, 1), r(1, 69, 2, 1), r(2, 67, 1, 2)], [l(0, 50, 1, 2), l(2, 43, 5, 2)]),
      mergeHandMeasure([r(0, 67, 1, 4)], [l(0, 43, 5, 4)])
    ]
  },
  {
    id: 'p23-bourree',
    chapterId: 'ch2',
    page: 23,
    number: 22,
    isPiece: true,
    title: 'Điệu múa miền Overgne (Bourrée)',
    subtitle: 'Nhịp đầu mạnh — Vị trí nốt Sol, nhịp 3/4',
    clefMode: 'grand',
    timeSig: [3, 4],
    defaultHand: 'both',
    supportsHandFilter: true,
    unisonTwoHands: false,
    defaultBpm: 86,
    tip: 'Trang 23: "Bien marquer le 1er temps" — Nhấn rõ phách đầu của mỗi ô nhịp 3/4. Hai tay đều nằm ở vị trí nốt Sol (RH G4–D5, LH G2–D3).',
    measures: [
      mergeHandMeasure([r(0, 67, 1, 2), r(2, 71, 3, 1)], [l(0, 43, 5, 2), l(2, 50, 1, 1)]),
      mergeHandMeasure([r(0, 74, 5, 2), r(2, 71, 3, 1)], [l(0, 43, 5, 2), l(2, 50, 1, 1)]),
      mergeHandMeasure([r(0, 69, 2, 2), r(2, 72, 4, 1)], [l(0, 50, 1, 2), l(2, 45, 4, 1)]),
      mergeHandMeasure([r(0, 71, 3, 2), r(2, 67, 1, 1)], [l(0, 43, 5, 2), l(2, 50, 1, 1)]),
      mergeHandMeasure([r(0, 74, 5, 2), r(2, 71, 3, 1)], [l(0, 43, 5, 2), l(2, 50, 1, 1)]),
      mergeHandMeasure([r(0, 72, 4, 2), r(2, 69, 2, 1)], [l(0, 50, 1, 2), l(2, 45, 4, 1)]),
      mergeHandMeasure([r(0, 71, 3, 1), r(1, 72, 4, 1), r(2, 69, 2, 1)], [l(0, 50, 1, 2), l(2, 50, 1, 1)]),
      mergeHandMeasure([r(0, 67, 1, 3)], [l(0, 43, 5, 3)])
    ]
  },
  {
    id: 'p23-abeille',
    chapterId: 'ch2',
    page: 23,
    number: 23,
    isPiece: true,
    title: 'Nàng ong nhỏ lượn bay',
    subtitle: 'Petite abeille bourdonne — Hết sức liên lạc (Très soutenu)',
    clefMode: 'grand',
    timeSig: [4, 4],
    defaultHand: 'both',
    supportsHandFilter: true,
    unisonTwoHands: false,
    defaultBpm: 76,
    tip: 'Trang 23: Chỉ nâng ngón tay này lên khỏi phím đàn khi ngón tay kia đã đánh tiếp xuống. Tiếng ong bay ở tay trái (nốt đen đều) phải mịn và liên tục.',
    measures: [
      mergeHandMeasure([r(0, 74, 5, 2), r(2, 72, 4, 2)], [l(0, 47, 3, 1), l(1, 50, 1, 1), l(2, 45, 4, 1), l(3, 50, 1, 1)]),
      mergeHandMeasure([r(0, 71, 3, 4)], [l(0, 43, 5, 1), l(1, 50, 1, 1), l(2, 47, 3, 1), l(3, 50, 1, 1)]),
      mergeHandMeasure([r(0, 69, 2, 1), r(1, 71, 3, 1), r(2, 72, 4, 1), r(3, 69, 2, 1)], [l(0, 48, 2, 2), l(2, 50, 1, 2)]),
      mergeHandMeasure([r(0, 67, 1, 4)], [l(0, 47, 3, 1), l(1, 50, 1, 1), l(2, 45, 4, 1), l(3, 48, 2, 1)]),
      mergeHandMeasure([r(0, 71, 3, 4)], [l(0, 43, 5, 4)]),
      mergeHandMeasure([r(0, 69, 2, 1), r(1, 71, 3, 1), r(2, 72, 4, 1), r(3, 69, 2, 1)], [l(0, 50, 1, 4)]),
      mergeHandMeasure([r(0, 74, 5, 2), r(2, 72, 4, 2)], [l(0, 47, 3, 1), l(1, 50, 1, 1), l(2, 45, 4, 1), l(3, 50, 1, 1)]),
      mergeHandMeasure([r(0, 71, 3, 4)], [l(0, 43, 5, 1), l(1, 50, 1, 1), l(2, 47, 3, 1), l(3, 43, 5, 1)])
    ]
  },
  {
    id: 'p24-alternating',
    chapterId: 'ch2',
    page: 24,
    number: 24,
    isPiece: false,
    title: 'Các vị trí xen kẽ nhau (Đô & Sol)',
    subtitle: 'Tay phải vị trí Đô (C4–G4), Tay trái vị trí Sol (G2–D3)',
    clefMode: 'grand',
    timeSig: [4, 4],
    defaultHand: 'both',
    supportsHandFilter: true,
    unisonTwoHands: false,
    defaultBpm: 76,
    tip: 'Trang 24: Hai tay không còn nằm cùng tên nốt nữa! Tay phải giữ vị trí Đô (ngón 1 = C4), còn tay trái giữ vị trí Sol (ngón 5 = G2). Tránh co quắp ngón tay hay chống ngón út lên trời!',
    measures: [
      mergeHandMeasure([r(0, 60, 1, 2), r(2, 62, 2, 2)], [l(0, 48, 2, 1), l(1, 47, 3, 1), l(2, 48, 2, 1), l(3, 47, 3, 1)]),
      mergeHandMeasure([r(0, 64, 3, 4)], [l(0, 45, 4, 1), l(1, 43, 5, 1), l(2, 45, 4, 1), l(3, 47, 3, 1)]),
      mergeHandMeasure([r(0, 67, 5, 2), r(2, 64, 3, 2)], [l(0, 48, 2, 1), l(1, 47, 3, 1), l(2, 48, 2, 1), l(3, 45, 4, 1)]),
      mergeHandMeasure([r(0, 62, 2, 2), r(2, 60, 1, 2)], [l(0, 43, 5, 2), l(2, 48, 2, 2)]),
      mergeHandMeasure([r(0, 60, 1, 1), r(1, 62, 2, 1), r(2, 64, 3, 1), r(3, 65, 4, 1)], [l(0, 48, 2, 4)]),
      mergeHandMeasure([r(0, 67, 5, 2), r(2, 64, 3, 2)], [l(0, 43, 5, 4)]),
      mergeHandMeasure([r(0, 65, 4, 1), r(1, 64, 3, 1), r(2, 62, 2, 1), r(3, 60, 1, 1)], [l(0, 50, 1, 2), l(2, 43, 5, 2)]),
      mergeHandMeasure([r(0, 60, 1, 4)], [l(0, 48, 2, 4)])
    ]
  },
  {
    id: 'p25-boute-en-train',
    chapterId: 'ch2',
    page: 25,
    number: 25,
    isPiece: true,
    title: 'Nhịp đàn vui (Boute-en-train)',
    subtitle: 'Tay phải vị trí Sol (G4–D5), Tay trái vị trí Đô (C3–G3)',
    clefMode: 'grand',
    timeSig: [4, 4],
    defaultHand: 'both',
    supportsHandFilter: true,
    unisonTwoHands: false,
    defaultBpm: 84,
    tip: 'Trang 25: Tay phải đặt ở vị trí SOL (ngón 1 = G4), tay trái đặt ở vị trí ĐÔ (ngón 5 = C3). Kiểm tra lại vị trí hai bàn tay trước khi bấm phím đầu tiên.',
    measures: [
      mergeHandMeasure([r(0, 71, 3, 1), r(1, 74, 5, 1), r(2, 72, 4, 2)], [l(0, 55, 1, 2), l(2, 50, 4, 2)]),
      mergeHandMeasure([r(0, 69, 2, 1), r(1, 72, 4, 1), r(2, 71, 3, 2)], [l(0, 53, 2, 2), l(2, 50, 4, 2)]),
      mergeHandMeasure([r(0, 71, 3, 2), r(2, 69, 2, 1), r(3, 71, 3, 1)], [l(0, 52, 3, 2), l(2, 50, 4, 2)]),
      mergeHandMeasure([r(0, 72, 4, 2), r(2, 71, 3, 2)], [l(0, 48, 5, 2), l(2, 55, 1, 2)]),
      mergeHandMeasure([r(0, 71, 3, 1), r(1, 74, 5, 1), r(2, 72, 4, 2)], [l(0, 55, 1, 2), l(2, 50, 4, 2)]),
      mergeHandMeasure([r(0, 69, 2, 1), r(1, 72, 4, 1), r(2, 71, 3, 2)], [l(0, 53, 2, 2), l(2, 50, 4, 2)]),
      mergeHandMeasure([r(0, 72, 4, 1), r(1, 71, 3, 1), r(2, 69, 2, 1), r(3, 71, 3, 1)], [l(0, 50, 4, 2), l(2, 55, 1, 2)]),
      mergeHandMeasure([r(0, 67, 1, 4)], [l(0, 48, 5, 2), l(2, 48, 5, 2)])
    ]
  },
  {
    id: 'p25-grand-mere',
    chapterId: 'ch2',
    page: 25,
    number: 26,
    isPiece: true,
    title: 'Truyện kể của bà nội (Conte de grand-mère)',
    subtitle: 'Bài kết thúc trang 25 — Tay phải Đô (C4–G4), Tay trái Sol (G2–D3)',
    clefMode: 'grand',
    timeSig: [4, 4],
    defaultHand: 'both',
    supportsHandFilter: true,
    unisonTwoHands: false,
    defaultBpm: 80,
    tip: 'Trang 25: "Ngón tay cái không bao giờ được để ra ngoài bàn phím". Tay phải đặt ở vị trí ĐÔ (1 = C4), tay trái đặt ở vị trí SOL (5 = G2). Hãy giữ đều nhịp như đang kể chuyện.',
    measures: [
      mergeHandMeasure([r(0, 60, 1, 1), r(1, 64, 3, 1), r(2, 62, 2, 2)], [l(0, 48, 2, 2), l(2, 43, 5, 2)]),
      mergeHandMeasure([r(0, 64, 3, 2), r(2, 64, 3, 2)], [l(0, 48, 2, 2), l(2, 43, 5, 2)]),
      mergeHandMeasure([r(0, 60, 1, 2), r(2, 62, 2, 2)], [l(0, 43, 5, 1), l(1, 48, 2, 1), l(2, 47, 3, 1), l(3, 43, 5, 1)]),
      mergeHandMeasure([r(0, 60, 1, 4)], [l(0, 48, 2, 2), l(2, 43, 5, 2)]),
      mergeHandMeasure([r(0, 64, 3, 2), r(2, 65, 4, 2)], [l(0, 48, 2, 2), l(2, 43, 5, 2)]),
      mergeHandMeasure([r(0, 67, 5, 2), r(2, 64, 3, 2)], [l(0, 48, 2, 1), l(1, 50, 1, 1), l(2, 47, 3, 1), l(3, 43, 5, 1)]),
      mergeHandMeasure([r(0, 62, 2, 1), r(1, 65, 4, 1), r(2, 64, 3, 1), r(3, 62, 2, 1)], [l(0, 43, 5, 2), l(2, 43, 5, 2)]),
      mergeHandMeasure([r(0, 60, 1, 4)], [l(0, 48, 2, 4)])
    ]
  }
];

export function getLessonById(id) {
  return ROSE_LESSONS.find((item) => item.id === id) || ROSE_LESSONS[0];
}

function computeKeyboardRange(events) {
  let minMidi = Infinity;
  let maxMidi = -Infinity;
  for (const evItem of events) {
    for (const note of evItem.notes) {
      if (note.midi < minMidi) minMidi = note.midi;
      if (note.midi > maxMidi) maxMidi = note.midi;
    }
  }
  if (!Number.isFinite(minMidi)) return [60, 72];

  // Expand to full clean white-key boundaries (at least 1 octave)
  let startMidi = minMidi <= 47 ? 43 : minMidi <= 59 ? 48 : 60;
  let endMidi = maxMidi >= 73 ? 76 : maxMidi >= 68 ? 72 : 72;

  if (minMidi < startMidi) startMidi = minMidi - 1;
  if (maxMidi > endMidi) endMidi = maxMidi + 1;

  // Ensure span is at least 12 semitones
  if (endMidi - startMidi < 12) {
    endMidi = startMidi + 12;
  }

  return [startMidi, endMidi];
}

export function compileLesson(lesson, requestedHand) {
  const handMode = lesson.supportsHandFilter
    ? requestedHand || lesson.defaultHand
    : lesson.defaultHand;

  const events = [];
  let clefMode = lesson.clefMode;

  if (lesson.unisonTwoHands) {
    if (handMode === 'both') {
      clefMode = 'grand';
    } else if (handMode === 'lh') {
      clefMode = 'bass';
    } else {
      clefMode = 'treble';
    }

    lesson.measures.forEach((measure, measureIndex) => {
      for (const rawEv of measure) {
        const compiledNotes = [];
        for (const u of rawEv.notes) {
          if (handMode === 'rh' || handMode === 'both') {
            compiledNotes.push({
              midi: u.midi,
              hand: 'rh',
              clef: 'treble',
              finger: u.rhFinger,
              noteDur: u.noteDur
            });
          }
          if (handMode === 'lh' || handMode === 'both') {
            compiledNotes.push({
              midi: u.midi - 12,
              hand: 'lh',
              clef: 'bass',
              finger: u.lhFinger,
              noteDur: u.noteDur
            });
          }
        }
        if (compiledNotes.length > 0) {
          events.push({
            measureIndex,
            beat: rawEv.beat,
            dur: rawEv.dur,
            notes: compiledNotes
          });
        }
      }
    });
  } else {
    if (lesson.clefMode === 'grand') {
      if (handMode === 'rh') clefMode = 'treble';
      else if (handMode === 'lh') clefMode = 'bass';
      else clefMode = 'grand';
    }

    lesson.measures.forEach((measure, measureIndex) => {
      for (const rawEv of measure) {
        const filteredNotes =
          handMode === 'both' || !lesson.supportsHandFilter
            ? rawEv.notes.map((x) => ({ ...x }))
            : rawEv.notes.filter((x) => x.hand === handMode).map((x) => ({ ...x }));

        if (filteredNotes.length > 0) {
          events.push({
            measureIndex,
            beat: rawEv.beat,
            dur: rawEv.dur,
            notes: filteredNotes
          });
        }
      }
    });

    // Recompute event durations per measure when filtered to a single hand so
    // playback timing stays faithful to each hand's own note durations.
    if (handMode !== 'both' && lesson.supportsHandFilter) {
      const byMeasure = new Map();
      for (const item of events) {
        if (!byMeasure.has(item.measureIndex)) byMeasure.set(item.measureIndex, []);
        byMeasure.get(item.measureIndex).push(item);
      }
      for (const mEvents of byMeasure.values()) {
        for (let i = 0; i < mEvents.length; i++) {
          const cur = mEvents[i];
          const next = mEvents[i + 1];
          cur.dur = next ? next.beat - cur.beat : cur.notes[0].noteDur;
        }
      }
    }
  }

  // Build unique finger guide map for active hand(s)
  const fingerMapMap = new Map();
  for (const evItem of events) {
    for (const note of evItem.notes) {
      const key = `${note.hand}:${note.midi}`;
      if (!fingerMapMap.has(key)) {
        fingerMapMap.set(key, {
          midi: note.midi,
          finger: note.finger,
          hand: note.hand
        });
      }
    }
  }

  const fingerMap = [...fingerMapMap.values()].sort((a, b) => a.midi - b.midi);
  const keyboardRange = computeKeyboardRange(events);

  return {
    lesson,
    handMode,
    clefMode,
    timeSig: lesson.timeSig,
    events,
    fingerMap,
    keyboardRange
  };
}
