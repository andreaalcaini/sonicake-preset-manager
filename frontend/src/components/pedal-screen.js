/**
 * Display of the drawn pedal, in the look of its firmware (stock or CherryPi): 160 x 128 pixels painted on a canvas with a 5 x 7 bitmap font.
 * drawScreen() returns the areas that can be tapped.
 */
import { FOCUS_COLORS, GRADIENTS } from '../core/cherrypi.js';

export const SCREEN_W = 160;
export const SCREEN_H = 128;

// Classic 5 x 7 column font, characters 0x20-0x7E (Adafruit GFX glcdfont, BSD: THIRD_PARTY_NOTICES.md)
const FONT = ('0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0008070300 001C224100 0041221C00 2A1C7F1C2A '
  + '08083E0808 0080703000 0808080808 0000606000 2010080402 3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 '
  + '3C4A494931 4121110907 3649494936 464949291E 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 3E415D594E '
  + '7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 '
  + '7F40404040 7F021C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F '
  + '3F4038403F 6314081463 0304780403 6159494D43 007F414141 0204081020 004141417F 0402010204 4040404040 0003070800 2054547840 '
  + '7F28444438 3844444428 384444287F 3854545418 00087E0902 18A4A49C78 7F08040478 00447D4000 2040403D00 7F10284400 00417F4000 '
  + '7C04780478 7C08040478 3844444438 FC18242418 18242418FC 7C08040408 4854545424 04043F4424 3C4040207C 1C2040201C 3C4030403C '
  + '4428102844 4C9090907C 4464544C44 0008364100 0000770000 0041360800 0201020402')
  .split(' ').map(g => g.match(/../g).map(h => parseInt(h, 16)));

// One colour per block on CherryPi
const BLOCK_COLORS = ['#e8eaee', '#4d7dff', '#ff4d43', '#ff7f32', '#ffd23e', '#43e06a', '#27c79a', '#35c3f0', '#b061ff'];
const BLOCK_TAGS = ['NR', 'F1', 'DR', 'AM', 'IR', 'EQ', 'F2', 'DL', 'RV'];
const shade = (hex, f) => `#${[1, 3, 5].map(o => Math.round(parseInt(hex.slice(o, o + 2), 16) * f).toString(16).padStart(2, '0')).join('')}`;

const ORANGE = '#ff9a1f';
const WHITE = '#f4f6f8';
const DIM = '#7d838c';
const PANEL = '#1b1c1f';

const ascii = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const fit = (s, max) => { const t = ascii(s); return t.length > max ? `${t.slice(0, max - 1)}.` : t; };

export function drawScreen(ctx, s) {
  const areas = [];
  const tap = (x, y, w, h, action, arg) => areas.push({ x, y, w, h, action, arg });
  const box = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  /** Rounded by one pixel, like the pedal's own graphics */
  const panel = (x, y, w, h, color) => { box(x + 1, y, w - 2, h, color); box(x, y + 1, w, h - 2, color); };
  const width = (t, sx = 1) => ascii(t).length * 6 * sx - sx;
  const text = (str, x, y, color, sx = 1, sy = sx, gap = 0) => {
    ctx.fillStyle = color;
    [...ascii(str)].forEach((c, i) => {
      const glyph = FONT[c.charCodeAt(0) - 32] || FONT[31];
      glyph.forEach((col, k) => {
        for (let b = 0; b < 8; b++) if (col >> b & 1) ctx.fillRect(x + (i * 6 + k) * sx, y + b * sy, sx - gap, sy - gap);
      });
    });
  };
  const center = (str, y, color, sx = 1, sy = sx, cx = SCREEN_W / 2) => text(str, Math.round(cx - width(str, sx) / 2), y, color, sx, sy);
  const arrow = (cx, cy, dir, color) => { for (let i = 0; i < 7; i++) box(dir < 0 ? cx - 4 + i : cx + 3 - i, cy - i, 1, i * 2 + 1, color); };
  const key = (x, w, action, arg, paint) => {
    panel(x, 106, w, 20, '#6d737b');
    panel(x + 1, 107, w - 2, 17, '#000');
    paint(x + w / 2, 115);
    tap(x, 102, w, 26, action, arg);
  };

  box(0, 0, SCREEN_W, SCREEN_H, '#000');

  if (s.skin === 'cherrypi' && ['home', 'edit', 'global'].includes(s.page)) {
    const focus = FOCUS_COLORS[s.display.focus][1];
    /** Large text made of separate dots; smaller when it does not fit */
    const dots = (str, y, color) => {
      const t = fit(str, 26);
      const n = t.length <= 6 ? 4 : t.length <= 8 ? 3 : t.length <= 13 ? 2 : 1;
      text(t, Math.round(80 - width(t, n) / 2), y + Math.round((28 - n * 7) / 2), color, n, n, n > 2 ? 1 : n > 1 ? 0.5 : 0);
    };
    /** Column or row of dots filled up to `part` (0-1) */
    const meter = (x, y, w, h, part, color, vertical) => {
      const n = Math.floor((vertical ? h : w) / 3);
      for (let i = 0; i < n; i++) {
        const c = i < Math.round(part * n) ? color : shade(color, 0.28);
        if (vertical) box(x, y + h - (i + 1) * 3, w, 2, c); else box(x + i * 3, y, 2, h, c);
      }
    };
    const part = (r) => (r.value === null || r.max <= r.min ? 0 : (r.value - r.min) / (r.max - r.min));

    if (s.page === 'home') {
      const base = shade(GRADIENTS[s.display.gradient][1], (s.display.shade + 1) / 8);
      const g = ctx.createLinearGradient(0, 0, 0, SCREEN_H);
      g.addColorStop(0, '#000000'); g.addColorStop(0.64, shade(base, 0.35)); g.addColorStop(1, base);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
      if (!s.display.battOnly) {
        text(s.link ? s.link.toUpperCase() : 'OFF', 3, 3, s.link ? WHITE : DIM);
        const vol = `VOL ${s.volume ?? '--'}`;
        text(vol, 157 - width(vol), 3, s.macros.some(m => m.selected) ? DIM : WHITE);
      }
      const mode = s.stomp ? 'STOMP' : 'PRESET';
      panel(58, 1, 44, 11, s.stomp ? focus : '#26282c');
      center(mode, 3, s.stomp ? '#000' : WHITE);
      tap(50, 0, 60, 14, 'toggleStomp');
      text(s.code, 46, 17, focus, 4, 4, 1);
      if (s.dirty) text('*', 120, 17, ORANGE, 2);
      if (s.display.arrows && !s.stomp) { arrow(12, 30, -1, WHITE); arrow(148, 30, 1, WHITE); }
      if (s.stomp) { text(s.stomps[0] || '-', 3, 27, WHITE); text(s.stomps[1] || '-', 157 - width(s.stomps[1] || '-'), 27, WHITE); }
      tap(0, 14, 44, 34, 'footswitch', -1);
      tap(116, 14, 44, 34, 'footswitch', 1);
      center(fit(s.name, 25), 50, WHITE);
      [[s.amp, 3], [s.ir, 4]].forEach(([b, id], i) => {
        const y = 62 + i * 11;
        text(b.label, 8, y, b.on ? BLOCK_COLORS[id] : DIM);
        text(fit(b.name, 20), 32, y, b.on ? WHITE : DIM);
        tap(0, y - 2, SCREEN_W, 11, 'editBlock', id);
      });
      s.macros.forEach((m) => {
        const x = 3 + m.index * 39;
        const c = m.selected ? focus : BLOCK_COLORS[m.block];
        if (m.selected) panel(x - 2, 84, 38, 22, 'rgba(255,255,255,0.16)');
        text(fit(m.label, 6), x, 86, c);
        meter(x, 97, 34, 5, part(m), c, false);
        tap(x - 2, 83, 39, 24, 'selectMacro', m.index);
      });
    } else {
      const sel = s.rows.find(r => r.selected);
      const color = s.page === 'edit' ? BLOCK_COLORS[s.blockId] : WHITE;
      center(s.page === 'edit' ? `${s.block}${s.blockOn ? '' : ' OFF'}` : 'GLOBAL', 3, color);
      if (sel.isModel) { const t = `${sel.value + 1}/${sel.max + 1}`; text(t, 157 - width(t), 3, DIM); }
      const pitch = Math.min(26, Math.floor(SCREEN_W / s.rows.length));
      const left = Math.round((SCREEN_W - pitch * s.rows.length) / 2);
      s.rows.forEach((r, i) => {
        const cx = left + pitch * i + pitch / 2;
        const c = r.selected ? focus : color;
        meter(Math.round(cx) - 1, 14, 3, 27, part(r), c, true);
        center(r.isModel ? 'Mod' : ascii(r.label).replace(/^Rec /, '').slice(0, 3), 44, c, 1, 1, cx);
        tap(left + pitch * i, 12, pitch, 42, 'row', i);
      });
      text(fit(sel.label, 25), 5, 58, focus);
      dots(sel.text, 67, focus);
      box(5, 100, 150, 2, shade(focus, 0.3));
      box(5, 100, Math.round(150 * part(sel)), 2, focus);
    }
    // Blocks at the bottom: lit when on, filled when open; tap to open
    BLOCK_TAGS.forEach((t, i) => {
      const x = 3 + i * 17.25;
      const open = s.page === 'edit' && s.blockId === i;
      panel(x, 110, 16, 15, open ? BLOCK_COLORS[i] : '#16171a');
      text(t, x + 2.5, 114, open ? '#000' : s.states[i] ? BLOCK_COLORS[i] : shade(BLOCK_COLORS[i], 0.35));
      tap(x, 107, 17.25, 21, 'editBlock', i);
    });
    return areas;
  }

  // Status bar: link with the app, master volume
  panel(1, 1, 52, 15, PANEL);
  text(s.link ? s.link.toUpperCase() : 'OFF', 5, 5, s.link ? WHITE : DIM);
  panel(30, 4, 19, 9, s.link ? '#2b86ff' : '#3a3d42');
  box(s.link ? 41 : 32, 6, 6, 5, WHITE);
  panel(56, 1, 103, 15, PANEL);
  box(62, 6, 2, 4, WHITE); box(64, 5, 1, 6, WHITE); box(65, 4, 1, 8, WHITE); box(68, 6, 1, 4, WHITE); box(70, 4, 1, 8, WHITE);
  panel(77, 4, 52, 8, '#8a9098');
  box(78, 5, 50, 6, '#000');
  box(78, 5, Math.round((s.volume ?? 0) / 2), 6, WHITE);
  text(s.volume ?? '--', 136, 5, WHITE);

  const rowsPage = (title, color, right) => {
    panel(1, 19, 158, 13, color);
    text(fit(title, 20), 5, 22, '#000');
    if (right) text(right, 155 - width(right), 22, '#000');
    const sel = Math.max(0, s.rows.findIndex(r => r.selected));
    const first = Math.max(0, Math.min(sel - 2, s.rows.length - 5));
    s.rows.slice(first, first + 5).forEach((r, i) => {
      const y = 34 + i * 14;
      const ink = r.selected ? WHITE : '#a9afb7';
      if (r.selected) { panel(1, y, 158, 13, '#3a2a14'); box(1, y + 2, 2, 9, ORANGE); }
      if (r.isModel) {
        text(fit(r.text, 24), 7, y + 3, r.selected ? ORANGE : ink);
      } else {
        text(fit(r.label, 13), 7, y + 3, ink);
        const t = fit(r.text, 9);
        text(t, 155 - width(t), y + 3, r.selected ? ORANGE : ink);
        if (r.isParam && !/[a-z]/i.test(t) && r.label.length < 9) {
          const w = 56;
          box(66, y + 5, w, 3, '#33363b');
          const zero = r.min < 0 ? Math.round(-r.min / (r.max - r.min) * w) : 0;
          const at = Math.round((r.value - r.min) / (r.max - r.min) * w);
          box(66 + Math.min(zero, at), y + 5, Math.max(1, Math.abs(at - zero)), 3, r.selected ? ORANGE : DIM);
        }
      }
      tap(0, y, SCREEN_W, 14, 'row', first + i);
    });
    // Position in a list longer than the display
    if (s.rows.length > 5) box(158, 34 + Math.round(first / s.rows.length * 69), 2, Math.round(5 / s.rows.length * 69), DIM);
    key(1, 77, 'stepRow', -1, (cx, cy) => { for (let i = 0; i < 6; i++) box(cx - i, cy - 3 + i, i * 2 + 1, 1, WHITE); });
    key(82, 77, 'stepRow', 1, (cx, cy) => { for (let i = 0; i < 6; i++) box(cx - i, cy + 3 - i, i * 2 + 1, 1, WHITE); });
  };

  if (s.page === 'home') {
    panel(1, 19, 158, 83, PANEL);
    center(s.code, 24, WHITE, 3);
    if (s.dirty) text('*', 108, 24, ORANGE, 2);
    const name = fit(s.name, 25);
    if (name.length <= 13) center(name, 51, WHITE, 2); else center(name, 51, WHITE, 1, 2);
    box(8, 73, 144, 1, '#34373c');
    [[s.amp, 3], [s.ir, 4]].forEach(([b, id], i) => {
      const y = 78 + i * 12;
      text(b.label, 8, y, b.on ? ORANGE : DIM);
      text(fit(b.name, 20), 32, y, b.on ? WHITE : DIM);
      tap(0, y - 2, SCREEN_W, 12, 'editBlock', id);
    });
    key(1, 77, 'stepPreset', -1, (cx, cy) => arrow(cx, cy, -1, WHITE));
    key(82, 77, 'stepPreset', 1, (cx, cy) => arrow(cx, cy, 1, WHITE));
  } else if (s.page === 'edit') {
    rowsPage(s.block, s.blockOn ? ORANGE : '#8a9098', s.blockOn ? 'ON' : 'OFF');
  } else if (s.page === 'global') {
    rowsPage('GLOBAL', '#e6e9ec');
  } else {
    const tuner = s.page === 'tuner';
    panel(1, 19, 158, 83, PANEL);
    center(tuner ? 'TUNER' : 'LOOPER', 28, ORANGE, 3);
    if (tuner) {
      center('Suona una corda:', 62, WHITE);
      center('la nota appare sul', 74, WHITE);
      center('display vero', 86, WHITE);
      key(1, 158, 'exit', null, (cx, cy) => center('CHIUDI', cy - 3, WHITE, 1, 1, cx));
    } else {
      center('Pedale sinistro: REC', 62, WHITE);
      center('Pedale destro: PLAY/STOP', 74, WHITE);
      center('EXIT per uscire', 86, DIM);
      key(1, 158, 'looper', 'clear', (cx, cy) => center('CANCELLA IL LOOP', cy - 3, WHITE, 1, 1, cx));
    }
  }
  return areas;
}
