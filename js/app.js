import {
  getSightNotePool,
  midiToName
} from './music.js';
import {
  ROSE_CHAPTERS,
  ROSE_LESSONS,
  getLessonById,
  compileLesson
} from './rose-curriculum.js';
import { PianoAudio } from './audio.js';
import { StaffRenderer } from './staff.js';
import { PianoKeyboard } from './keyboard.js';

const WEAK_NOTES_KEY = 'piano_trainer_weak_notes_v1';
const ROSE_PROGRESS_KEY = 'methode_rose_progress_v1';

class PianoTrainerApp {
  constructor() {
    this.audio = new PianoAudio();
    this.staff = new StaffRenderer(document.getElementById('staff-container'));

    const savedRose = this._loadRoseProgress();

    this.state = {
      mode: 'rose', // 'rose' | 'sight' | 'free'
      labelStyle: 'intl', // 'off' | 'intl' | 'vi'
      span: '1.5', // '1' | '1.5' | '2'
      manualSpan: false,
      userPanned: false,
      showPanBar: false,
      showPracticeSettings: false,
      muted: false,

      // Rose curriculum mode
      roseLessonId: savedRose.lastLessonId || ROSE_LESSONS[0].id,
      roseCompletedIds: new Set(savedRose.completedIds || []),
      roseHand: null, // null -> use lesson.defaultHand
      roseCompiled: null,
      roseIdx: 0,
      roseSatisfiedMidis: new Set(),
      roseLessonDone: false,
      roseShowTip: false,
      roseShowKeyHint: true,
      roseMetronome: false,
      roseBpm: 80,
      demoPlaying: false,
      demoTimerId: null,
      metronomeTimerId: null,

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
      speedTimerId: null
    };

    this.weakNotes = this._loadWeakNotes();

    this.keyboard = new PianoKeyboard(document.getElementById('keyboard-container'), {
      onNoteOn: (midi) => this._handleNoteOn(midi),
      onNoteOff: (midi) => this._handleNoteOff(midi),
      onRangeChange: () => this._syncPanBar()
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
      btnFullscreen: document.getElementById('btn-fullscreen'),
      btnLabelCycle: document.getElementById('btn-label-cycle'),
      btnSpanCycle: document.getElementById('btn-span-cycle'),
      btnTogglePan: document.getElementById('btn-toggle-pan'),

      // Keyboard pan bar
      keyboardPanBar: document.getElementById('keyboard-pan-bar'),
      btnKbLeft: document.getElementById('btn-kb-left'),
      btnKbRight: document.getElementById('btn-kb-right'),
      kbPanTrack: document.getElementById('kb-pan-track'),
      kbPanThumb: document.getElementById('kb-pan-thumb'),
      kbPanActiveZone: document.getElementById('kb-pan-active-zone'),

      // Rose meta & modal elements
      lessonMetaBar: document.getElementById('lesson-meta-bar'),
      lessonPageBadge: document.getElementById('lesson-page-badge'),
      lessonTitle: document.getElementById('lesson-title'),
      lessonSubtitle: document.getElementById('lesson-subtitle'),
      btnNextLessonInline: document.getElementById('btn-next-lesson-inline'),
      btnToggleTip: document.getElementById('btn-toggle-tip'),
      lessonTipBox: document.getElementById('lesson-tip-box'),
      curriculumModal: document.getElementById('curriculum-modal'),
      curriculumProgressText: document.getElementById('curriculum-progress-text'),
      curriculumList: document.getElementById('curriculum-list'),
      btnCloseCurriculum: document.getElementById('btn-close-curriculum')
    };

    this._bindGlobalControls();
    this._registerServiceWorker();
    this._enterMode('rose');
  }

  _loadRoseProgress() {
    try {
      const raw = localStorage.getItem(ROSE_PROGRESS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  _saveRoseProgress() {
    try {
      localStorage.setItem(
        ROSE_PROGRESS_KEY,
        JSON.stringify({
          lastLessonId: this.state.roseLessonId,
          completedIds: [...this.state.roseCompletedIds]
        })
      );
    } catch {
      // ignore storage errors
    }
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

    const labelOrder = ['intl', 'vi', 'off'];
    const labelNames = { intl: 'C D E', vi: 'Đô Rê', off: 'Tắt chữ' };
    this.els.btnLabelCycle.addEventListener('click', () => {
      const nextIdx = (labelOrder.indexOf(this.state.labelStyle) + 1) % labelOrder.length;
      this.state.labelStyle = labelOrder[nextIdx];
      this.els.btnLabelCycle.textContent = labelNames[this.state.labelStyle];
      this.keyboard.setLabelStyle(this.state.labelStyle);
      this._renderStage();
    });

    const spanOrder = ['1', '1.5', '2'];
    this.els.btnSpanCycle.addEventListener('click', () => {
      const nextIdx = (spanOrder.indexOf(this.state.span) + 1) % spanOrder.length;
      this.state.span = spanOrder[nextIdx];
      this.state.manualSpan = true;
      this.state.userPanned = false;
      this._syncSpanPills();
      this._applyKeyboardRange();
    });

    this.els.btnTogglePan.addEventListener('click', () => {
      this.state.showPanBar = !this.state.showPanBar;
      this.els.keyboardPanBar.classList.toggle('hidden', !this.state.showPanBar);
      this.els.btnTogglePan.classList.toggle('active', this.state.showPanBar);
      this.els.btnTogglePan.setAttribute('aria-expanded', String(this.state.showPanBar));
      if (this.state.showPanBar) this._syncPanBar();
    });

    document.addEventListener('click', (e) => {
      if (this.state.showPracticeSettings && !e.target.closest('.settings-anchor')) {
        this.state.showPracticeSettings = false;
        this._renderModeControls();
      }
    });

    this._bindPanControls();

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

    this.els.btnToggleTip.addEventListener('click', () => {
      this.state.roseShowTip = !this.state.roseShowTip;
      this._syncLessonMeta();
    });

    this.els.btnNextLessonInline.addEventListener('click', () => {
      this._stepLesson(1);
    });

    this.els.btnCloseCurriculum.addEventListener('click', () => {
      this._closeCurriculumModal();
    });

    this.els.curriculumModal.addEventListener('click', (e) => {
      if (e.target === this.els.curriculumModal) {
        this._closeCurriculumModal();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!this.els.curriculumModal.classList.contains('hidden')) {
          this._closeCurriculumModal();
        }
        if (this.state.showPracticeSettings) {
          this.state.showPracticeSettings = false;
          this._renderModeControls();
        }
      }
    });
  }

  _bindPanControls() {
    this.els.btnKbLeft.addEventListener('click', () => {
      this.state.userPanned = true;
      this.keyboard.shiftByWhiteKeys(-1);
    });

    this.els.btnKbRight.addEventListener('click', () => {
      this.state.userPanned = true;
      this.keyboard.shiftByWhiteKeys(1);
    });

    const track = this.els.kbPanTrack;
    const thumb = this.els.kbPanThumb;
    let draggingPointerId = null;
    let grabOffsetPx = 0;

    const updateFromClientX = (clientX) => {
      const rect = track.getBoundingClientRect();
      if (rect.width <= 0) return;
      const { totalWhite, visibleWhite } = this.keyboard.getPanMetrics();
      const thumbWidthPx = (visibleWhite / totalWhite) * rect.width;
      const maxLeftPx = Math.max(1, rect.width - thumbWidthPx);
      const rawLeftPx = clientX - rect.left - grabOffsetPx;
      const clampedLeftPx = Math.max(0, Math.min(maxLeftPx, rawLeftPx));
      const maxStartIdx = Math.max(0, totalWhite - visibleWhite);
      const startIdx = Math.round((clampedLeftPx / maxLeftPx) * maxStartIdx);
      this.state.userPanned = true;
      this.keyboard.setWindowByStartWhiteIndex(startIdx);
    };

    track.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      draggingPointerId = e.pointerId;
      track.setPointerCapture(e.pointerId);
      thumb.classList.add('dragging');

      const thumbRect = thumb.getBoundingClientRect();
      if (e.target === thumb || thumb.contains(e.target)) {
        grabOffsetPx = e.clientX - thumbRect.left;
      } else {
        grabOffsetPx = thumbRect.width / 2;
      }
      updateFromClientX(e.clientX);
    });

    track.addEventListener('pointermove', (e) => {
      if (draggingPointerId !== e.pointerId) return;
      updateFromClientX(e.clientX);
    });

    const endDrag = (e) => {
      if (draggingPointerId !== e.pointerId) return;
      draggingPointerId = null;
      thumb.classList.remove('dragging');
      try {
        track.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
    };

    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
  }

  _syncPanBar() {
    if (!this.els?.kbPanThumb) return;
    const { totalWhite, startWhiteIdx, visibleWhite, startMidi, endMidi } = this.keyboard.getPanMetrics();
    const leftPct = (startWhiteIdx / totalWhite) * 100;
    const widthPct = (visibleWhite / totalWhite) * 100;

    this.els.kbPanThumb.style.left = `${leftPct}%`;
    this.els.kbPanThumb.style.width = `${widthPct}%`;
    this.els.kbPanThumb.textContent = `${midiToName(startMidi, 'intl', true)} – ${midiToName(endMidi, 'intl', true)}`;

    this.els.btnKbLeft.disabled = startWhiteIdx <= 0;
    this.els.btnKbRight.disabled = startWhiteIdx + visibleWhite >= totalWhite;

    // Highlight current lesson's actual note span on the 4-octave pan track
    const activeZone = this.els.kbPanActiveZone;
    if (this.state.mode === 'rose' && this.state.roseCompiled?.events?.length) {
      let minNote = Infinity;
      let maxNote = -Infinity;
      for (const evItem of this.state.roseCompiled.events) {
        for (const note of evItem.notes) {
          if (note.midi < minNote) minNote = note.midi;
          if (note.midi > maxNote) maxNote = note.midi;
        }
      }
      if (Number.isFinite(minNote)) {
        const minIdx = this.keyboard.getWhiteIndexForMidi(minNote);
        const maxIdx = this.keyboard.getWhiteIndexForMidi(maxNote);
        const zLeft = (minIdx / totalWhite) * 100;
        const zWidth = ((maxIdx - minIdx + 1) / totalWhite) * 100;
        activeZone.style.left = `${zLeft}%`;
        activeZone.style.width = `${zWidth}%`;
        activeZone.classList.remove('hidden');
        return;
      }
    }
    activeZone.classList.add('hidden');
  }

  _syncSpanPills() {
    if (this.els.btnSpanCycle) {
      this.els.btnSpanCycle.textContent = `${this.state.span} quãng`;
    }
  }

  _autoSelectSpanIfNeeded() {
    if (this.state.manualSpan) return;
    let desired = '1.5';
    if (this.state.mode === 'rose') {
      const range = this.state.roseCompiled?.keyboardRange || [60, 72];
      const semitones = range[1] - range[0];
      desired = semitones <= 13 ? '1' : semitones <= 20 ? '1.5' : '2';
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

    if (this.state.mode === 'rose' && this.state.roseCompiled) {
      const [minRange, maxRange] = this.state.roseCompiled.keyboardRange;

      // Preserve user's custom horizontal keyboard position if all lesson notes fit
      if (
        this.state.userPanned &&
        minRange >= this.keyboard.startMidi &&
        maxRange <= this.keyboard.endMidi
      ) {
        this.keyboard.setLabelStyle(this.state.labelStyle);
        this._syncPanBar();
        return;
      }

      if (!this.state.manualSpan) {
        this.keyboard.setRange(minRange, maxRange);
        this.keyboard.setLabelStyle(this.state.labelStyle);
        this._syncPanBar();
        return;
      }

      // Manual span selected while in Rose mode: honor span width while ensuring
      // every note required by the active lesson remains playable on screen.
      const spanSemis = span === '1' ? 12 : span === '1.5' ? 19 : 24;
      let startMidi = minRange;
      let endMidi = Math.max(maxRange, startMidi + spanSemis);
      if (endMidi - startMidi > spanSemis && maxRange - minRange <= spanSemis) {
        endMidi = startMidi + spanSemis;
      }
      this.keyboard.setRange(startMidi, endMidi);
      this.keyboard.setLabelStyle(this.state.labelStyle);
      this._syncPanBar();
      return;
    }

    const isBass = this.state.mode === 'sight' && this.state.sightClef === 'bass';
    let startMidi = 60;
    let endMidi = 72;

    if (span === '1') {
      if (isBass) {
        startMidi = 48;
        endMidi = 60;
      } else {
        startMidi = 60;
        endMidi = 72;
      }
    } else if (span === '1.5') {
      if (isBass) {
        startMidi = 48;
        endMidi = 67;
      } else {
        startMidi = 60;
        endMidi = 79;
      }
    } else {
      startMidi = 48;
      endMidi = 72;
    }

    this.keyboard.setRange(startMidi, endMidi);
    this.keyboard.setLabelStyle(this.state.labelStyle);
    this._syncPanBar();
  }

  _enterMode(mode) {
    this._stopSpeedTimer();
    this._stopDemoPlayback();
    if (mode !== 'rose') {
      this._stopMetronome();
      this.state.roseMetronome = false;
    }
    this.state.mode = mode;
    this.state.manualSpan = false;
    this.state.userPanned = false;
    this.state.showPracticeSettings = false;
    this.state.streak = 0;
    this.state.hits = 0;
    this.state.attempts = 0;
    this.state.wrongFlash = false;

    document.querySelectorAll('.tab-btn[data-mode]').forEach((b) => {
      const active = b.dataset.mode === mode;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });

    if (mode === 'rose') {
      this._startRoseLesson(this.state.roseLessonId, false);
    } else if (mode === 'sight') {
      this.els.lessonMetaBar.classList.add('hidden');
      this.els.lessonTipBox.classList.add('hidden');
      this._autoSelectSpanIfNeeded();
      this._applyKeyboardRange();
      this._renderModeControls();
      this._startSightDrill();
    } else {
      this.els.lessonMetaBar.classList.add('hidden');
      this.els.lessonTipBox.classList.add('hidden');
      this._autoSelectSpanIfNeeded();
      this._applyKeyboardRange();
      this._renderModeControls();
      this._startFreeMode();
    }
  }

  _startRoseLesson(lessonId, keepHand = false) {
    this._stopDemoPlayback();
    const lesson = getLessonById(lessonId);
    this.state.roseLessonId = lesson.id;
    this._saveRoseProgress();

    if (!keepHand || !lesson.supportsHandFilter) {
      this.state.roseHand = lesson.defaultHand;
    }
    this.state.roseBpm = lesson.defaultBpm || 80;

    const compiled = compileLesson(lesson, this.state.roseHand);
    this.state.roseCompiled = compiled;
    this.state.roseHand = compiled.handMode;
    this.state.roseIdx = 0;
    this.state.roseSatisfiedMidis = new Set();
    this.state.roseLessonDone = false;
    this.state.wrongFlash = false;
    this.state.streak = 0;
    this.state.hits = 0;
    this.state.attempts = 0;

    this.keyboard.setHintKeys([]);
    this.keyboard.setFingerBadges(compiled.fingerMap);

    this._autoSelectSpanIfNeeded();
    this._applyKeyboardRange();
    this._renderModeControls();
    this._syncLessonMeta();

    if (this.state.roseMetronome) {
      this._startMetronome(0);
    }

    const firstEv = compiled.events[0];
    if (firstEv && firstEv.notes.length > 1) {
      this._setFeedback('Hai tay cùng bấm các phím sáng xanh trên bàn phím', 'neutral');
    } else {
      this._setFeedback('Đặt ngón tay đúng số màu rồi nhấn nốt đang đánh dấu', 'neutral');
    }
    this._renderStage();
  }

  _stepLesson(delta) {
    const idx = ROSE_LESSONS.findIndex((l) => l.id === this.state.roseLessonId);
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= ROSE_LESSONS.length) return;
    this._startRoseLesson(ROSE_LESSONS[nextIdx].id, false);
  }

  _syncLessonMeta() {
    if (this.state.mode !== 'rose' || !this.state.roseCompiled) {
      this.els.lessonMetaBar.classList.add('hidden');
      this.els.lessonTipBox.classList.add('hidden');
      return;
    }

    const { lesson } = this.state.roseCompiled;
    this.els.lessonMetaBar.classList.remove('hidden');
    this.els.lessonPageBadge.textContent = `Trang ${lesson.page}`;
    this.els.lessonTitle.textContent = `${lesson.isPiece ? '★ ' : ''}${lesson.title}`;
    this.els.lessonSubtitle.textContent = lesson.subtitle;

    const hasNext = ROSE_LESSONS.findIndex((l) => l.id === lesson.id) < ROSE_LESSONS.length - 1;
    this.els.btnNextLessonInline.classList.toggle('hidden', !(this.state.roseLessonDone && hasNext));

    this.els.btnToggleTip.classList.toggle('active', this.state.roseShowTip);
    this.els.btnToggleTip.setAttribute('aria-expanded', String(this.state.roseShowTip));
    if (this.state.roseShowTip) {
      this.els.lessonTipBox.textContent = lesson.tip;
      this.els.lessonTipBox.classList.remove('hidden');
    } else {
      this.els.lessonTipBox.classList.add('hidden');
    }
  }

  _openCurriculumModal() {
    this._renderCurriculumModal();
    this.els.curriculumModal.classList.remove('hidden');
  }

  _closeCurriculumModal() {
    this.els.curriculumModal.classList.add('hidden');
  }

  _renderCurriculumModal() {
    const completed = this.state.roseCompletedIds;
    this.els.curriculumProgressText.textContent = `Đã hoàn thành ${completed.size}/${ROSE_LESSONS.length} bài`;

    const list = this.els.curriculumList;
    list.replaceChildren();

    for (const ch of ROSE_CHAPTERS) {
      const section = document.createElement('div');
      section.className = 'chapter-section';

      const head = document.createElement('div');
      head.className = 'chapter-head';
      const h3 = document.createElement('h3');
      h3.textContent = ch.title;
      const sub = document.createElement('span');
      sub.textContent = ch.subtitle;
      head.append(h3, sub);
      section.appendChild(head);

      const grid = document.createElement('div');
      grid.className = 'chapter-grid';

      const lessons = ROSE_LESSONS.filter((l) => l.chapterId === ch.id);
      for (const l of lessons) {
        const isDone = completed.has(l.id);
        const isActive = l.id === this.state.roseLessonId;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `lesson-item${isActive ? ' active' : ''}${isDone ? ' done' : ''}`;

        const top = document.createElement('div');
        top.className = 'lesson-item-top';
        const pg = document.createElement('span');
        pg.className = 'lesson-item-page';
        pg.textContent = `Bài ${l.number} · Tr. ${l.page}`;
        const st = document.createElement('span');
        st.className = 'lesson-item-status';
        st.textContent = isDone ? '✓ Đã xong' : l.isPiece ? '★ Bản nhạc' : 'Bài tập';
        top.append(pg, st);

        const title = document.createElement('div');
        title.className = 'lesson-item-title';
        title.textContent = l.title;

        const desc = document.createElement('div');
        desc.className = 'lesson-item-sub';
        desc.textContent = l.subtitle;

        btn.append(top, title, desc);
        btn.addEventListener('click', () => {
          this._closeCurriculumModal();
          this._startRoseLesson(l.id, false);
        });
        grid.appendChild(btn);
      }

      section.appendChild(grid);
      list.appendChild(section);
    }
  }

  _renderModeControls() {
    const mc = this.els.modeControls;
    mc.replaceChildren();

    if (this.state.mode === 'rose' && this.state.roseCompiled) {
      const { lesson, handMode } = this.state.roseCompiled;
      const lessonIdx = ROSE_LESSONS.findIndex((l) => l.id === lesson.id);

      // Lesson picker + prev/next
      const navGroup = document.createElement('div');
      navGroup.className = 'control-group';

      const btnPrev = document.createElement('button');
      btnPrev.type = 'button';
      btnPrev.className = 'ctrl-btn';
      btnPrev.textContent = '‹';
      btnPrev.title = 'Bài trước';
      btnPrev.disabled = lessonIdx <= 0;
      btnPrev.addEventListener('click', () => this._stepLesson(-1));

      const btnPick = document.createElement('button');
      btnPick.type = 'button';
      btnPick.className = 'ctrl-btn rose-primary';
      btnPick.textContent = `📚 ${lesson.number}/${ROSE_LESSONS.length}`;
      btnPick.title = 'Chọn bài trong giáo trình';
      btnPick.addEventListener('click', () => this._openCurriculumModal());

      const btnNext = document.createElement('button');
      btnNext.type = 'button';
      btnNext.className = 'ctrl-btn';
      btnNext.textContent = '›';
      btnNext.title = 'Bài kế tiếp';
      btnNext.disabled = lessonIdx >= ROSE_LESSONS.length - 1;
      btnNext.addEventListener('click', () => this._stepLesson(1));

      navGroup.append(btnPrev, btnPick, btnNext);
      mc.appendChild(navGroup);

      // Hand selector if supported
      if (lesson.supportsHandFilter) {
        mc.appendChild(
          this._makeControlGroup('', [
            { label: 'Phải', active: handMode === 'rh', onClick: () => this._setRoseHand('rh') },
            { label: 'Trái', active: handMode === 'lh', onClick: () => this._setRoseHand('lh') },
            { label: 'Hai tay', active: handMode === 'both', onClick: () => this._setRoseHand('both') }
          ])
        );
      }

      // Compact playback group + settings popover (BPM, Metronome, Key Hint)
      const playGroup = document.createElement('div');
      playGroup.className = 'control-group settings-anchor';

      const btnDemo = document.createElement('button');
      btnDemo.type = 'button';
      btnDemo.className = `ctrl-btn${this.state.demoPlaying ? ' demo-playing' : ''}`;
      btnDemo.textContent = this.state.demoPlaying ? '⏹ Dừng' : '▶ Mẫu';
      btnDemo.title = 'Nghe đàn mẫu theo đúng nhịp';
      btnDemo.addEventListener('click', () => this._toggleDemoPlayback());

      const btnRestart = document.createElement('button');
      btnRestart.type = 'button';
      btnRestart.className = 'ctrl-btn';
      btnRestart.textContent = '↺';
      btnRestart.title = 'Tập lại từ đầu bài';
      btnRestart.addEventListener('click', () => this._startRoseLesson(this.state.roseLessonId, true));

      const btnSettings = document.createElement('button');
      btnSettings.type = 'button';
      btnSettings.id = 'btn-practice-settings';
      btnSettings.className = `ctrl-btn${this.state.showPracticeSettings ? ' active' : ''}${this.state.roseMetronome ? ' metro-on' : ''}`;
      btnSettings.textContent = this.state.roseMetronome ? '⚙⏱' : '⚙';
      btnSettings.title = 'Tùy chọn tốc độ BPM, máy gõ nhịp & gợi ý phím';
      btnSettings.addEventListener('click', (e) => {
        e.stopPropagation();
        this.state.showPracticeSettings = !this.state.showPracticeSettings;
        this._renderModeControls();
      });

      playGroup.append(btnDemo, btnRestart, btnSettings);

      if (this.state.showPracticeSettings) {
        const popover = document.createElement('div');
        popover.id = 'practice-settings-popover';
        popover.className = 'settings-popover';
        popover.addEventListener('click', (e) => e.stopPropagation());

        // Row 1: Tempo BPM
        const rowTempo = document.createElement('div');
        rowTempo.className = 'settings-row';
        const lblTempo = document.createElement('span');
        lblTempo.textContent = 'Tốc độ mẫu';
        const tempoSel = document.createElement('select');
        tempoSel.className = 'ctrl-select';
        const presets = [65, 80, 95, 110];
        if (!presets.includes(this.state.roseBpm)) presets.push(this.state.roseBpm);
        presets.sort((a, b) => a - b);
        for (const bpm of presets) {
          const opt = document.createElement('option');
          opt.value = String(bpm);
          opt.textContent = `${bpm} BPM`;
          opt.selected = this.state.roseBpm === bpm;
          tempoSel.appendChild(opt);
        }
        tempoSel.addEventListener('change', () => {
          this.state.roseBpm = Number(tempoSel.value) || 80;
          if (this.state.demoPlaying) {
            this._stopDemoPlayback();
            this._startDemoPlayback();
          } else if (this.state.roseMetronome) {
            this._startMetronome(0);
          }
        });
        rowTempo.append(lblTempo, tempoSel);

        // Row 2: Metronome
        const rowMetro = document.createElement('div');
        rowMetro.className = 'settings-row';
        const lblMetro = document.createElement('span');
        lblMetro.textContent = 'Máy gõ nhịp';
        const btnMetro = document.createElement('button');
        btnMetro.type = 'button';
        btnMetro.className = `ctrl-btn${this.state.roseMetronome ? ' active' : ''}`;
        btnMetro.textContent = this.state.roseMetronome ? '⏱ Đang bật' : '⏱ Đang tắt';
        btnMetro.addEventListener('click', () => {
          this.state.roseMetronome = !this.state.roseMetronome;
          if (this.state.roseMetronome) {
            const startBeat = this.state.demoPlaying
              ? (this.state.roseCompiled?.events?.[this.state.roseIdx]?.beat || 0)
              : 0;
            this._startMetronome(startBeat);
          } else {
            this._stopMetronome();
          }
          this._renderModeControls();
        });
        rowMetro.append(lblMetro, btnMetro);

        // Row 3: Key hint
        const rowHint = document.createElement('div');
        rowHint.className = 'settings-row';
        const lblHint = document.createElement('span');
        lblHint.textContent = 'Sáng phím cần bấm';
        const btnHint = document.createElement('button');
        btnHint.type = 'button';
        btnHint.className = `ctrl-btn${this.state.roseShowKeyHint ? ' active' : ''}`;
        btnHint.textContent = this.state.roseShowKeyHint ? '💡 Đang bật' : '💡 Đang tắt';
        btnHint.addEventListener('click', () => {
          this.state.roseShowKeyHint = !this.state.roseShowKeyHint;
          this._renderModeControls();
          this._renderStage();
        });
        rowHint.append(lblHint, btnHint);

        popover.append(rowTempo, rowMetro, rowHint);
        playGroup.appendChild(popover);
      }

      mc.appendChild(playGroup);
    } else if (this.state.mode === 'sight') {
      mc.appendChild(
        this._makeControlGroup('', [
          { label: 'Khóa Sol', active: this.state.sightClef === 'treble', onClick: () => this._setSightOption('sightClef', 'treble') },
          { label: 'Khóa Fa', active: this.state.sightClef === 'bass', onClick: () => this._setSightOption('sightClef', 'bass') },
          { label: '2 khóa', active: this.state.sightClef === 'grand', onClick: () => this._setSightOption('sightClef', 'grand') }
        ])
      );

      mc.appendChild(
        this._makeControlGroup('', [
          { label: '5 nốt', active: this.state.sightLevel === 'basic', onClick: () => this._setSightOption('sightLevel', 'basic') },
          { label: '1 quãng', active: this.state.sightLevel === 'octave', onClick: () => this._setSightOption('sightLevel', 'octave') },
          { label: 'Dấu #', active: this.state.sightLevel === 'sharps', onClick: () => this._setSightOption('sightLevel', 'sharps') }
        ])
      );

      mc.appendChild(
        this._makeControlGroup('', [
          { label: 'Chờ', active: this.state.sightTiming === 'wait', onClick: () => this._setSightOption('sightTiming', 'wait') },
          { label: '60s', active: this.state.sightTiming === 'speed', onClick: () => this._setSightOption('sightTiming', 'speed') }
        ])
      );
    } else {
      const info = document.createElement('div');
      info.className = 'control-group';
      const span = document.createElement('span');
      span.className = 'control-label';
      span.textContent = 'Chạm nhiều phím để nghe hợp âm & xem 2 khóa';
      info.appendChild(span);
      mc.appendChild(info);
    }
  }

  _makeControlGroup(title, buttons) {
    const group = document.createElement('div');
    group.className = 'control-group';
    if (title) {
      const lbl = document.createElement('span');
      lbl.className = 'control-label';
      lbl.textContent = title;
      group.appendChild(lbl);
    }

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

  _setRoseHand(hand) {
    this.state.roseHand = hand;
    this.state.manualSpan = false;
    this._startRoseLesson(this.state.roseLessonId, true);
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

  _toggleDemoPlayback() {
    if (this.state.demoPlaying) {
      this._stopDemoPlayback();
      this._renderModeControls();
      this._setFeedback('Đã dừng phát mẫu — đến lượt bạn đàn theo khuông nhạc nhé', 'neutral');
      this._renderStage();
    } else {
      this._startDemoPlayback();
    }
  }

  _startMetronome(startBeat = 0) {
    this._stopMetronome();
    const beatMs = 60000 / (this.state.roseBpm || 80);
    let beatCount = startBeat;
    const getBeatsPerBar = () => this.state.roseCompiled?.timeSig?.[0] || 4;

    this.audio.playMetronomeTick(beatCount % getBeatsPerBar() === 0);
    this.state.metronomeTimerId = setInterval(() => {
      beatCount += 1;
      this.audio.playMetronomeTick(beatCount % getBeatsPerBar() === 0);
    }, beatMs);
  }

  _stopMetronome() {
    if (this.state.metronomeTimerId) {
      clearInterval(this.state.metronomeTimerId);
      this.state.metronomeTimerId = null;
    }
  }

  _startDemoPlayback() {
    if (this.state.mode !== 'rose' || !this.state.roseCompiled) return;
    this._stopDemoPlayback();

    const { events } = this.state.roseCompiled;
    if (!events.length) return;

    if (this.state.roseIdx >= events.length) {
      this.state.roseIdx = 0;
      this.state.roseLessonDone = false;
      this.state.roseSatisfiedMidis = new Set();
    }

    this.state.demoPlaying = true;
    this._renderModeControls();
    this._setFeedback('Đang phát mẫu theo đúng trường độ & nhịp...', 'info');

    const beatMs = 60000 / (this.state.roseBpm || 80);

    // Sync beat metronome with demo if enabled
    if (this.state.roseMetronome) {
      this._startMetronome(events[this.state.roseIdx]?.beat || 0);
    }

    const stepNext = () => {
      if (!this.state.demoPlaying) return;
      if (this.state.roseIdx >= events.length) {
        this._stopDemoPlayback();
        this.state.roseIdx = 0;
        this.state.roseSatisfiedMidis = new Set();
        this._renderModeControls();
        this._setFeedback('Nghe mẫu xong! Bây giờ đến lượt bạn đàn theo khuông nhạc nhé.', 'neutral');
        this._renderStage();
        return;
      }

      const evItem = events[this.state.roseIdx];
      const durSec = (evItem.dur * beatMs) / 1000;
      for (const note of evItem.notes) {
        this.audio.playNoteWithDuration(note.midi, durSec, 0.75);
        this.keyboard.flashKey(note.midi, 'correct', Math.min(400, Math.round(durSec * 800)));
      }
      this._renderStage();

      this.state.demoTimerId = setTimeout(() => {
        this.state.roseIdx += 1;
        stepNext();
      }, Math.max(180, Math.round(evItem.dur * beatMs)));
    };

    stepNext();
  }

  _stopDemoPlayback() {
    if (this.state.demoTimerId) {
      clearTimeout(this.state.demoTimerId);
      this.state.demoTimerId = null;
    }
    if (!this.state.roseMetronome) {
      this._stopMetronome();
    }
    this.audio.stopAllDemoNotes();
    this.state.demoPlaying = false;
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

    if (this.state.mode === 'rose') {
      if (this.state.demoPlaying) {
        this._stopDemoPlayback();
        this._renderModeControls();
      }
      this._handleRoseAttempt(midi);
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

  _handleRoseAttempt(midi) {
    const compiled = this.state.roseCompiled;
    if (!compiled || this.state.roseLessonDone) return;

    const currentEv = compiled.events[this.state.roseIdx];
    if (!currentEv) return;

    const match = currentEv.notes.find((n) => n.midi === midi);
    this.state.attempts += 1;

    if (match) {
      this.state.roseSatisfiedMidis.add(midi);
      this.state.hits += 1;
      this.state.streak += 1;
      this.state.wrongFlash = false;
      this.keyboard.setHintKeys([]);
      this.keyboard.flashKey(midi, 'correct', 240);

      const allSatisfied = currentEv.notes.every((n) => this.state.roseSatisfiedMidis.has(n.midi));
      if (!allSatisfied) {
        const remaining = currentEv.notes.filter((n) => !this.state.roseSatisfiedMidis.has(n.midi));
        const remTxt = remaining
          .map((n) => `${n.hand === 'lh' ? 'tay trái' : 'tay phải'} ngón ${n.finger}`)
          .join(' & ');
        this._setFeedback(`Tốt! Giữ/bấm thêm ${remTxt}`, 'info');
        this._renderStage();
        return;
      }

      // Advance to next event
      this.state.roseIdx += 1;
      this.state.roseSatisfiedMidis = new Set();

      if (this.state.roseIdx >= compiled.events.length) {
        this.state.roseLessonDone = true;
        this.state.roseCompletedIds.add(compiled.lesson.id);
        this._saveRoseProgress();
        this._syncLessonMeta();
        this._setFeedback(
          `Xuất sắc! Bạn đã hoàn thành "${compiled.lesson.title}". Bấm "Bài tiếp theo →" hoặc ↺ để tập lại.`,
          'correct'
        );
      } else {
        const style = this.state.labelStyle === 'off' ? 'intl' : this.state.labelStyle;
        const label = midiToName(midi, style, true);
        this._setFeedback(`Chuẩn rồi! Ngón ${match.finger} — ${label}`, 'correct');
      }
      this._renderStage();
    } else {
      this.state.streak = 0;
      this.state.wrongFlash = true;
      this.audio.playWrongTick();
      this.keyboard.flashKey(midi, 'wrong', 300);

      const remaining = currentEv.notes.filter((n) => !this.state.roseSatisfiedMidis.has(n.midi));
      this.keyboard.setHintKeys(remaining.map((n) => n.midi));

      const style = this.state.labelStyle === 'off' ? 'intl' : this.state.labelStyle;
      const guide = remaining
        .map((n) => `${n.hand === 'lh' ? 'tay trái' : 'tay phải'} ngón ${n.finger} (${midiToName(n.midi, style, true)})`)
        .join(' & ');
      this._setFeedback(`Chưa đúng — hãy bấm ${guide} ở phím vàng`, 'wrong');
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

    if (this.state.mode === 'rose' && this.state.roseCompiled) {
      const total = this.state.roseCompiled.events.length;
      const shown = Math.min(this.state.roseIdx + (this.state.roseLessonDone ? 0 : 1), total);
      this.els.statExtraLabel.textContent = 'Tiến độ';
      this.els.statExtraValue.textContent = `${this.state.roseLessonDone ? total : shown}/${total}`;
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
    if (this.state.mode !== 'rose' || !this.state.roseCompiled) {
      strip.classList.add('hidden');
      return;
    }

    strip.classList.remove('hidden');
    const style = this.state.labelStyle === 'off' ? 'intl' : this.state.labelStyle;
    const notes = this.state.roseCompiled.fingerMap;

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

    if (this.state.mode === 'rose' && this.state.roseCompiled) {
      const compiled = this.state.roseCompiled;
      const currentEv = this.state.roseLessonDone ? null : compiled.events[this.state.roseIdx];

      if (this.state.roseShowKeyHint && currentEv && !this.state.demoPlaying) {
        const remaining = currentEv.notes
          .filter((n) => !this.state.roseSatisfiedMidis.has(n.midi))
          .map((n) => n.midi);
        this.keyboard.setTargetKeys(remaining);
      } else {
        this.keyboard.setTargetKeys([]);
      }

      this.staff.renderLesson({
        clefMode: compiled.clefMode,
        timeSig: compiled.timeSig,
        events: compiled.events,
        currentIndex: this.state.roseIdx,
        satisfiedMidis: this.state.roseSatisfiedMidis,
        showFinger: true,
        showNoteName: compiled.lesson.chapterId === 'ch0' && this.state.labelStyle !== 'off',
        showCounts: true,
        labelStyle: this.state.labelStyle === 'off' ? 'intl' : this.state.labelStyle,
        wrongFlash: this.state.wrongFlash
      });
    } else if (this.state.mode === 'sight') {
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
    if (!('serviceWorker' in navigator)) return;
    const isLocal = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
    if (isLocal) {
      navigator.serviceWorker.getRegistrations().then((regs) => {
        regs.forEach((r) => r.unregister());
      }).catch(() => {});
      return;
    }
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new PianoTrainerApp();
});
