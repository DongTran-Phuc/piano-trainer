import { getStaffPosition, midiToName } from './music.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  for (const child of children) {
    if (typeof child === 'string') {
      node.textContent = child;
    } else if (child) {
      node.appendChild(child);
    }
  }
  return node;
}

export class StaffRenderer {
  constructor(container) {
    this.container = container;
    this.lineGap = 14;
    this.stepGap = 7;
  }

  _drawFiveLines(parent, xStart, xEnd, yBottom) {
    for (let i = 0; i < 5; i++) {
      const y = yBottom - i * this.lineGap;
      parent.appendChild(
        el('line', {
          x1: xStart,
          y1: y,
          x2: xEnd,
          y2: y,
          stroke: '#2d3340',
          'stroke-width': 1.5
        })
      );
    }
  }

  _drawTrebleClef(parent, x, yBottom) {
    // Anchor around G4 line (step 2 -> yBottom - 14)
    const yG4 = yBottom - this.lineGap;
    const g = el('g', {
      transform: `translate(${x}, ${yG4})`,
      fill: 'none',
      stroke: '#1a1d24',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    });

    // Stylized vector G clef
    g.appendChild(
      el('path', {
        d: 'M 2 5 C -8 5 -11 -4 -5 -10 C 2 -16 12 -11 12 -2 C 12 10 -2 15 -10 8 C -17 1 -15 -13 -3 -24 C 7 -33 11 -42 8 -50 C 5 -56 -2 -53 -2 -44 L -2 24 C -2 32 -7 36 -12 34 C -16 32 -16 26 -11 25',
        'stroke-width': 3.1
      })
    );
    g.appendChild(
      el('circle', {
        cx: -11,
        cy: 26,
        r: 2.8,
        fill: '#1a1d24',
        stroke: 'none'
      })
    );
    parent.appendChild(g);
  }

  _drawBassClef(parent, x, yBottom) {
    // Anchor around F3 line (step 6 -> yBottom - 42)
    const yF3 = yBottom - 3 * this.lineGap;
    const g = el('g', {
      transform: `translate(${x}, ${yF3})`
    });

    g.appendChild(
      el('circle', {
        cx: -8,
        cy: 0,
        r: 4.5,
        fill: '#1a1d24'
      })
    );
    g.appendChild(
      el('path', {
        d: 'M -9 -2 C -9 -14 8 -16 11 -4 C 14 9 3 22 -12 30',
        fill: 'none',
        stroke: '#1a1d24',
        'stroke-width': 3.4,
        'stroke-linecap': 'round'
      })
    );
    g.appendChild(el('circle', { cx: 18, cy: -7, r: 2.6, fill: '#1a1d24' }));
    g.appendChild(el('circle', { cx: 18, cy: 7, r: 2.6, fill: '#1a1d24' }));
    parent.appendChild(g);
  }

  _drawSharp(parent, x, y, color) {
    const g = el('g', {
      transform: `translate(${x}, ${y})`,
      stroke: color,
      'stroke-linecap': 'round'
    });
    g.appendChild(el('line', { x1: -3.5, y1: -10, x2: -3.5, y2: 11, 'stroke-width': 2 }));
    g.appendChild(el('line', { x1: 3.5, y1: -11, x2: 3.5, y2: 10, 'stroke-width': 2 }));
    g.appendChild(el('line', { x1: -7.5, y1: -2.5, x2: 7.5, y2: -5.5, 'stroke-width': 2.8 }));
    g.appendChild(el('line', { x1: -7.5, y1: 5.5, x2: 7.5, y2: 2.5, 'stroke-width': 2.8 }));
    parent.appendChild(g);
  }

  _drawTimeSignature(parent, x, yBottom, timeSig = [4, 4]) {
    const [num, den] = timeSig;
    const attrs = {
      x,
      'text-anchor': 'middle',
      'font-size': '25',
      'font-weight': '800',
      fill: '#1a1d24',
      'font-family': 'Georgia, "Times New Roman", serif'
    };
    parent.appendChild(el('text', { ...attrs, y: yBottom - 2 * this.lineGap - 3 }, [String(num)]));
    parent.appendChild(el('text', { ...attrs, y: yBottom - 1 }, [String(den)]));
  }

  _drawNote(parent, {
    x,
    yBottom,
    midi,
    clef,
    color,
    noteDur = 1,
    showStem = true,
    isCurrent = false,
    badgeText = '',
    badgeSide = 'auto',
    subText = '',
    subTextY = null
  }) {
    const pos = getStaffPosition(midi, clef);
    const y = yBottom - pos.step * this.stepGap;
    const isHollow = noteDur >= 2;
    const hasStem = showStem && noteDur < 4;
    const hasDot = noteDur === 3;

    // Ledger lines
    for (const ledgerStep of pos.ledgerLines) {
      const ly = yBottom - ledgerStep * this.stepGap;
      parent.appendChild(
        el('line', {
          x1: x - 16,
          y1: ly,
          x2: x + 16,
          y2: ly,
          stroke: '#2d3340',
          'stroke-width': 1.8
        })
      );
    }

    // Active highlight halo
    if (isCurrent) {
      parent.appendChild(
        el('circle', {
          cx: x,
          cy: y,
          r: 19,
          fill: 'rgba(59, 130, 246, 0.14)',
          stroke: 'rgba(59, 130, 246, 0.45)',
          'stroke-width': 1.5
        })
      );
    }

    // Sharp accidental
    if (pos.isSharp) {
      this._drawSharp(parent, x - 20, y, color);
    }

    // Stem (up if below middle line step 4, down if >= step 4)
    if (hasStem) {
      const stemDown = pos.step >= 4;
      const sx = stemDown ? x - 8.5 : x + 8.5;
      const sy2 = stemDown ? y + 36 : y - 36;
      parent.appendChild(
        el('line', {
          x1: sx,
          y1: y,
          x2: sx,
          y2: sy2,
          stroke: color,
          'stroke-width': 2.2,
          'stroke-linecap': 'round'
        })
      );
    }

    // Notehead (tilted oval; hollow for half/dotted-half/whole)
    parent.appendChild(
      el('ellipse', {
        cx: x,
        cy: y,
        rx: noteDur === 4 ? 10.5 : 9.5,
        ry: 6.8,
        transform: noteDur === 4 ? '' : `rotate(-18 ${x} ${y})`,
        fill: isHollow ? '#fcfaf4' : color,
        stroke: color,
        'stroke-width': isHollow ? 2.8 : 0
      })
    );

    // Augmentation dot (for dotted half noteDur === 3)
    if (hasDot) {
      const dotY = pos.step % 2 === 0 ? y - 3 : y;
      parent.appendChild(
        el('circle', {
          cx: x + 15,
          cy: dotY,
          r: 3,
          fill: color
        })
      );
    }

    // Optional finger badge above/below note
    if (badgeText) {
      let placeAbove;
      if (badgeSide === 'above') placeAbove = true;
      else if (badgeSide === 'below') placeAbove = false;
      else placeAbove = pos.step >= 4;

      const by = placeAbove ? y - 22 : y + 23;
      parent.appendChild(
        el('circle', {
          cx: x,
          cy: by,
          r: 10,
          fill: color
        })
      );
      parent.appendChild(
        el(
          'text',
          {
            x,
            y: by + 4,
            'text-anchor': 'middle',
            'font-size': '11.5',
            'font-weight': '800',
            fill: '#ffffff',
            'font-family': 'system-ui, sans-serif'
          },
          [badgeText]
        )
      );
    }

    // Optional note name label below staff
    if (subText) {
      const labelY = subTextY !== null ? subTextY : (badgeText ? yBottom + 64 : yBottom + 36);
      parent.appendChild(
        el(
          'text',
          {
            x,
            y: labelY,
            'text-anchor': 'middle',
            'font-size': '12.5',
            'font-weight': '700',
            fill: color,
            'font-family': 'system-ui, sans-serif'
          },
          [subText]
        )
      );
    }
  }

  renderQueue({
    clefMode = 'treble',
    queue = [],
    currentIndex = 0,
    showFinger = false,
    showNoteName = false,
    labelStyle = 'intl',
    wrongFlash = false
  }) {
    const isGrand = clefMode === 'grand';
    const width = 880;
    const height = isGrand ? 326 : 210;
    const svg = el('svg', {
      viewBox: `0 0 ${width} ${height}`,
      preserveAspectRatio: 'xMidYMid meet',
      role: 'img',
      'aria-label': 'Khuông nhạc tập luyện'
    });

    const xLeft = 40;
    const xRight = width - 24;
    const yTreble = isGrand ? 104 : 130;
    const yBass = 250;

    // Staff lines
    if (clefMode === 'treble' || isGrand) {
      this._drawFiveLines(svg, xLeft, xRight, yTreble);
      this._drawTrebleClef(svg, xLeft + 34, yTreble);
    }
    if (clefMode === 'bass' || isGrand) {
      const yB = isGrand ? yBass : yTreble;
      this._drawFiveLines(svg, xLeft, xRight, yB);
      this._drawBassClef(svg, xLeft + 34, yB);
    }

    // Left barline + grand brace
    if (isGrand) {
      svg.appendChild(
        el('line', {
          x1: xLeft,
          y1: yTreble - 4 * this.lineGap,
          x2: xLeft,
          y2: yBass,
          stroke: '#1a1d24',
          'stroke-width': 2.5
        })
      );
      const yMid = (yTreble - 4 * this.lineGap + yBass) / 2;
      svg.appendChild(
        el('path', {
          d: `M ${xLeft - 5} ${yTreble - 4 * this.lineGap} C ${xLeft - 18} ${yTreble - 12} ${xLeft - 10} ${yMid - 12} ${xLeft - 22} ${yMid} C ${xLeft - 10} ${yMid + 12} ${xLeft - 18} ${yBass - 44} ${xLeft - 5} ${yBass}`,
          fill: 'none',
          stroke: '#1a1d24',
          'stroke-width': 2.6,
          'stroke-linecap': 'round'
        })
      );
    } else {
      svg.appendChild(
        el('line', {
          x1: xLeft,
          y1: yTreble - 4 * this.lineGap,
          x2: xLeft,
          y2: yTreble,
          stroke: '#1a1d24',
          'stroke-width': 2.2
        })
      );
    }

    // End double barline
    const yTopEnd = yTreble - 4 * this.lineGap;
    const yBotEnd = isGrand ? yBass : yTreble;
    svg.appendChild(
      el('line', { x1: xRight - 6, y1: yTopEnd, x2: xRight - 6, y2: yBotEnd, stroke: '#1a1d24', 'stroke-width': 1.5 })
    );
    svg.appendChild(
      el('line', { x1: xRight, y1: yTopEnd, x2: xRight, y2: yBotEnd, stroke: '#1a1d24', 'stroke-width': 3.5 })
    );

    // Window around currentIndex so up to 8 notes fit cleanly
    const windowSize = 8;
    const windowStart = Math.max(0, Math.min(currentIndex - 2, Math.max(0, queue.length - windowSize)));
    const visible = queue.slice(windowStart, windowStart + windowSize);

    const noteStartX = 148;
    const noteEndX = xRight - 44;
    const spacing = visible.length > 1 ? (noteEndX - noteStartX) / Math.max(visible.length - 1, 1) : 0;

    visible.forEach((item, idx) => {
      const globalIdx = windowStart + idx;
      const x = visible.length === 1 ? (noteStartX + noteEndX) / 2 : noteStartX + idx * spacing;

      let color = '#1a1d24';
      let isCurrent = false;
      if (globalIdx < currentIndex) {
        color = '#16a34a';
      } else if (globalIdx === currentIndex) {
        isCurrent = true;
        color = wrongFlash ? '#dc2626' : '#2563eb';
      } else {
        color = '#64748b';
      }

      const itemClef = item.clef || (clefMode === 'bass' ? 'bass' : 'treble');
      const yBottom = isGrand ? (itemClef === 'bass' ? yBass : yTreble) : yTreble;

      const subText =
        showNoteName && labelStyle !== 'off'
          ? midiToName(item.midi, labelStyle, false)
          : '';

      this._drawNote(svg, {
        x,
        yBottom,
        midi: item.midi,
        clef: itemClef,
        color,
        isCurrent,
        badgeText: showFinger && item.finger ? String(item.finger) : '',
        subText
      });
    });

    this.container.replaceChildren(svg);
  }

  renderLesson({
    clefMode = 'treble',
    timeSig = [4, 4],
    events = [],
    currentIndex = 0,
    satisfiedMidis = new Set(),
    showFinger = true,
    showNoteName = false,
    showCounts = true,
    labelStyle = 'intl',
    wrongFlash = false
  }) {
    const isGrand = clefMode === 'grand';
    const width = 900;
    const height = isGrand ? 352 : 240;
    const svg = el('svg', {
      viewBox: `0 0 ${width} ${height}`,
      preserveAspectRatio: 'xMidYMid meet',
      role: 'img',
      'aria-label': 'Khuông nhạc bài học Méthode Rose'
    });

    const xLeft = 40;
    const xRight = width - 22;
    const yTreble = isGrand ? 104 : 122;
    const yBass = 250;

    // Staff lines + clefs + time signature
    if (clefMode === 'treble' || isGrand) {
      this._drawFiveLines(svg, xLeft, xRight, yTreble);
      this._drawTrebleClef(svg, xLeft + 32, yTreble);
      this._drawTimeSignature(svg, xLeft + 76, yTreble, timeSig);
    }
    if (clefMode === 'bass' || isGrand) {
      const yB = isGrand ? yBass : yTreble;
      this._drawFiveLines(svg, xLeft, xRight, yB);
      this._drawBassClef(svg, xLeft + 32, yB);
      this._drawTimeSignature(svg, xLeft + 76, yB, timeSig);
    }

    // Left barline + grand brace
    const yTopEnd = yTreble - 4 * this.lineGap;
    const yBotEnd = isGrand ? yBass : yTreble;
    svg.appendChild(
      el('line', {
        x1: xLeft,
        y1: yTopEnd,
        x2: xLeft,
        y2: yBotEnd,
        stroke: '#1a1d24',
        'stroke-width': isGrand ? 2.5 : 2.2
      })
    );

    if (isGrand) {
      const yMid = (yTopEnd + yBass) / 2;
      svg.appendChild(
        el('path', {
          d: `M ${xLeft - 5} ${yTopEnd} C ${xLeft - 18} ${yTreble - 12} ${xLeft - 10} ${yMid - 12} ${xLeft - 22} ${yMid} C ${xLeft - 10} ${yMid + 12} ${xLeft - 18} ${yBass - 44} ${xLeft - 5} ${yBass}`,
          fill: 'none',
          stroke: '#1a1d24',
          'stroke-width': 2.6,
          'stroke-linecap': 'round'
        })
      );
    }

    // Determine a clean measure-aligned window up to 10 events
    const maxWindow = 10;
    let windowStart = 0;
    if (events.length > maxWindow) {
      const clampedCurrent = Math.min(currentIndex, events.length - 1);
      const currentMeasure = events[clampedCurrent]?.measureIndex ?? 0;

      // Group event indices by measure
      const measureStarts = [];
      let lastM = -1;
      events.forEach((evItem, idx) => {
        if (evItem.measureIndex !== lastM) {
          measureStarts.push({ measureIndex: evItem.measureIndex, idx });
          lastM = evItem.measureIndex;
        }
      });

      // Pick the measure start up to 1 measure before currentMeasure so user sees context
      const curMIdx = measureStarts.findIndex((m) => m.measureIndex === currentMeasure);
      const targetMIdx = Math.max(0, curMIdx - 1);
      windowStart = measureStarts[targetMIdx]?.idx ?? 0;

      // Ensure currentIndex is inside [windowStart, windowStart + maxWindow - 1]
      if (clampedCurrent >= windowStart + maxWindow - 1) {
        windowStart = Math.max(0, clampedCurrent - 2);
      }
      if (windowStart + maxWindow > events.length) {
        windowStart = Math.max(0, events.length - maxWindow);
      }
    }

    const visible = events.slice(windowStart, windowStart + maxWindow);
    const hasFinalEvent = windowStart + visible.length >= events.length;

    // End barline (double barline if at end of piece, single if more follows)
    if (hasFinalEvent) {
      svg.appendChild(
        el('line', { x1: xRight - 6, y1: yTopEnd, x2: xRight - 6, y2: yBotEnd, stroke: '#1a1d24', 'stroke-width': 1.5 })
      );
      svg.appendChild(
        el('line', { x1: xRight, y1: yTopEnd, x2: xRight, y2: yBotEnd, stroke: '#1a1d24', 'stroke-width': 3.5 })
      );
    } else {
      svg.appendChild(
        el('line', { x1: xRight, y1: yTopEnd, x2: xRight, y2: yBotEnd, stroke: '#1a1d24', 'stroke-width': 1.8 })
      );
    }

    const noteStartX = xLeft + 118;
    const noteEndX = xRight - 42;
    const spacing = visible.length > 1 ? (noteEndX - noteStartX) / (visible.length - 1) : 0;

    visible.forEach((evItem, idx) => {
      const globalIdx = windowStart + idx;
      const x = visible.length === 1 ? (noteStartX + noteEndX) / 2 : noteStartX + idx * spacing;

      // Draw measure barline before this event when measureIndex changes
      if (idx > 0 && evItem.measureIndex !== visible[idx - 1].measureIndex) {
        const barX = x - spacing / 2;
        svg.appendChild(
          el('line', {
            x1: barX,
            y1: yTopEnd,
            x2: barX,
            y2: yBotEnd,
            stroke: '#475569',
            'stroke-width': 1.6
          })
        );
      }

      const isCurrentEv = globalIdx === currentIndex;
      const isPastEv = globalIdx < currentIndex;

      // Beat count text below bottom staff
      if (showCounts) {
        const countStr = evItem.dur > 1
          ? `${evItem.beat + 1}–${evItem.beat + evItem.dur}`
          : String(evItem.beat + 1);
        svg.appendChild(
          el(
            'text',
            {
              x,
              y: yBotEnd + 66,
              'text-anchor': 'middle',
              'font-size': '11.5',
              'font-weight': isCurrentEv ? '800' : '600',
              fill: isCurrentEv ? '#1d4ed8' : '#64748b',
              'font-family': 'system-ui, sans-serif'
            },
            [countStr]
          )
        );
      }

      for (const note of evItem.notes) {
        let color = '#475569';
        let isNoteCurrent = false;
        if (isPastEv) {
          color = '#16a34a';
        } else if (isCurrentEv) {
          if (satisfiedMidis.has(note.midi)) {
            color = '#16a34a';
          } else {
            isNoteCurrent = true;
            color = wrongFlash ? '#dc2626' : '#2563eb';
          }
        }

        const itemClef = note.clef || (clefMode === 'bass' ? 'bass' : 'treble');
        const yBottom = isGrand ? (itemClef === 'bass' ? yBass : yTreble) : yTreble;
        const badgeSide = isGrand ? (itemClef === 'treble' ? 'above' : 'below') : 'auto';
        const subText =
          showNoteName && labelStyle !== 'off'
            ? midiToName(note.midi, labelStyle, false)
            : '';

        this._drawNote(svg, {
          x,
          yBottom,
          midi: note.midi,
          clef: itemClef,
          color,
          noteDur: note.noteDur || 1,
          isCurrent: isNoteCurrent,
          badgeText: showFinger && note.finger ? String(note.finger) : '',
          badgeSide,
          subText: isGrand && itemClef === 'treble' ? '' : subText,
          subTextY: yBotEnd + 86
        });
      }
    });

    this.container.replaceChildren(svg);
  }

  renderLiveNotes({ pressedMidis = [], labelStyle = 'intl' }) {
    const width = 880;
    const height = 276;
    const svg = el('svg', {
      viewBox: `0 0 ${width} ${height}`,
      preserveAspectRatio: 'xMidYMid meet',
      role: 'img',
      'aria-label': 'Khuông nhạc hiển thị nốt đang bấm'
    });

    const xLeft = 40;
    const xRight = width - 24;
    const yTreble = 102;
    const yBass = 216;

    this._drawFiveLines(svg, xLeft, xRight, yTreble);
    this._drawFiveLines(svg, xLeft, xRight, yBass);
    this._drawTrebleClef(svg, xLeft + 34, yTreble);
    this._drawBassClef(svg, xLeft + 34, yBass);

    svg.appendChild(
      el('line', {
        x1: xLeft,
        y1: yTreble - 4 * this.lineGap,
        x2: xLeft,
        y2: yBass,
        stroke: '#1a1d24',
        'stroke-width': 2.5
      })
    );

    const yMid = (yTreble - 4 * this.lineGap + yBass) / 2;
    svg.appendChild(
      el('path', {
        d: `M ${xLeft - 5} ${yTreble - 4 * this.lineGap} C ${xLeft - 18} ${yTreble - 12} ${xLeft - 10} ${yMid - 12} ${xLeft - 22} ${yMid} C ${xLeft - 10} ${yMid + 12} ${xLeft - 18} ${yBass - 44} ${xLeft - 5} ${yBass}`,
        fill: 'none',
        stroke: '#1a1d24',
        'stroke-width': 2.6,
        'stroke-linecap': 'round'
      })
    );

    const sorted = [...pressedMidis].sort((a, b) => a - b);
    const effectiveLabel = labelStyle === 'off' ? 'intl' : labelStyle;

    if (sorted.length === 0) {
      svg.appendChild(
        el(
          'text',
          {
            x: 470,
            y: yMid + 5,
            'text-anchor': 'middle',
            'font-size': '16',
            'font-weight': '600',
            fill: '#64748b',
            'font-family': 'system-ui, sans-serif'
          },
          ['Chạm bất kỳ phím đàn nào bên dưới để xem nốt hiện trên khuông nhạc']
        )
      );
    } else {
      const startX = 240;
      const stepX = sorted.length > 1 ? Math.min(72, 540 / sorted.length) : 0;

      sorted.forEach((midi, idx) => {
        const clef = midi < 60 ? 'bass' : 'treble';
        const yBottom = clef === 'bass' ? yBass : yTreble;
        // Slight horizontal offset for simultaneous close notes or spread gently
        const x = sorted.length === 1 ? 440 : startX + idx * stepX;

        this._drawNote(svg, {
          x,
          yBottom,
          midi,
          clef,
          color: clef === 'bass' ? '#7c3aed' : '#2563eb',
          isCurrent: true,
          subText: midiToName(midi, effectiveLabel, true)
        });
      });
    }

    this.container.replaceChildren(svg);
  }
}
