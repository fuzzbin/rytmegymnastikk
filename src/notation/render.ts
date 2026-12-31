import { countLabel } from '../model/counting';
import { noteSpans } from '../model/spans';
import { METERS } from '../model/meters';
import type { Exercise, RhythmEvent } from '../model/types';
import { f, flagSVG, headSVG, restSVG } from './glyphs';
import { layoutSheet, tickToX, type Layout, type SheetOptions } from './layout';

export interface Sheet { layout: Layout; /** One `<svg>` per row, concatenated. */ html: string }

const beamable = (e: RhythmEvent) => !e.rest && (e.base === '8' || e.base === '16');

export function renderSheet(ex: Exercise, containerWidth: number, o: SheetOptions = {}): Sheet {
  const meter = ex.meter, m = METERS[meter];
  const layout = layoutSheet(ex, containerWidth, o);
  const { width: W, height: h, cy, countsY, feedbackY: fbY, timeSigWidth: tsW, leftPad: lp, xs } = layout;

  const tapByRow: number[][] = layout.rows.map(() => []);
  if (o.feedback && o.feedback.tapTicks) {
    o.feedback.tapTicks.forEach((tk) => {
      const t = Math.max(0, Math.min(ex.totalTicks - 0.01, tk));
      const p = tickToX(layout, ex, t);
      if (p) tapByRow[p.row].push(p.x);
    });
  }

  let html = '';
  layout.rows.forEach((R, ri) => {
    let g = '';
    g += `<line x1="${R.x0}" y1="${cy}" x2="${f(R.x1)}" y2="${cy}" stroke="currentColor" stroke-width="1.2" opacity=".8"/>`;
    if (ri === 0) {
      const tx = lp + tsW / 2 - 4;
      if (m.cut) {
        g += `<text x="${tx}" y="${cy + 11}" font-family="Young Serif, Georgia, serif" font-size="32" text-anchor="middle" fill="currentColor">C</text>`;
        g += `<line x1="${tx + 1}" y1="${cy - 19}" x2="${tx + 1}" y2="${cy + 19}" stroke="currentColor" stroke-width="1.8"/>`;
      } else {
        g += `<text x="${tx}" y="${cy - 2}" font-family="Young Serif, Georgia, serif" font-size="${o.compact ? 19 : 22}" text-anchor="middle" fill="currentColor">${m.top}</text>`;
        g += `<text x="${tx}" y="${cy + (o.compact ? 17 : 20)}" font-family="Young Serif, Georgia, serif" font-size="${o.compact ? 19 : 22}" text-anchor="middle" fill="currentColor">${m.bottom}</text>`;
      }
    }
    R.bars.forEach((bi) => {
      const evs = ex.barEvents[bi], B = layout.bars[bi];
      const x = (e: RhythmEvent) => xs[e.idx];
      const top = cy - 32;
      // heads, rests, stems
      evs.forEach((e) => {
        if (e.rest) { g += restSVG(e, x(e), cy); return; }
        g += headSVG(e, x(e), cy);
        if (e.base !== '1') g += `<line x1="${f(x(e) + 5.7)}" y1="${cy - 1}" x2="${f(x(e) + 5.7)}" y2="${top}" stroke="currentColor" stroke-width="1.4"/>`;
      });
      // beams and flags
      let i = 0;
      while (i < evs.length) {
        const e = evs[i];
        if (!beamable(e)) { i++; continue; }
        let j = i;
        while (j + 1 < evs.length && beamable(evs[j + 1]) && evs[j + 1].group === e.group) j++;
        const run = evs.slice(i, j + 1);
        if (run.length === 1) {
          g += flagSVG(f(x(e) + 5.7), top, e.base === '16' ? 2 : 1);
        } else {
          const xa = x(run[0]) + 5.7, xb = x(run[run.length - 1]) + 5.7;
          g += `<rect x="${f(xa - 0.7)}" y="${top}" width="${f(xb - xa + 1.4)}" height="4.6" fill="currentColor"/>`;
          // secondary beams and stubs
          let k = 0;
          while (k < run.length) {
            if (run[k].base !== '16') { k++; continue; }
            let l = k;
            while (l + 1 < run.length && run[l + 1].base === '16') l++;
            if (l > k) {
              const s1 = x(run[k]) + 5.7, s2 = x(run[l]) + 5.7;
              g += `<rect x="${f(s1 - 0.7)}" y="${top + 7}" width="${f(s2 - s1 + 1.4)}" height="4.6" fill="currentColor"/>`;
            } else {
              const n = run[k], sx = x(n) + 5.7;
              const left = k === run.length - 1 || (k > 0 && run[k - 1].dot);
              const len = Math.min(9, Math.abs(x(left ? run[k - 1] : run[k + 1]) - x(n)) * 0.45);
              g += `<rect x="${f(left ? sx - len : sx - 0.7)}" y="${top + 7}" width="${f(len + 0.7)}" height="4.6" fill="currentColor"/>`;
            }
            k = l + 1;
          }
          if (run.every((r) => r.tup)) {
            const mid = (xa + xb) / 2;
            g += `<text x="${f(mid)}" y="${top - 6}" font-family="Young Serif, Georgia, serif" font-style="italic" font-size="13" text-anchor="middle" fill="currentColor">3</text>`;
          }
        }
        i = j + 1;
      }
      // quarter triplets have no beam, so they get a bracket
      for (let k = 0; k + 2 < evs.length; k++) {
        if (!evs[k].tup || evs[k].base !== '4') continue;
        const a = x(evs[k]) + 5.7, b = x(evs[k + 2]) + 5.7, mid = (a + b) / 2, y = top - 9;
        g += `<path class="tuplet" d="M${f(a)} ${y + 5}V${y}H${f(mid - 8)}M${f(mid + 8)} ${y}H${f(b)}V${y + 5}" fill="none" stroke="currentColor" stroke-width="1.1"/>`;
        g += `<text x="${f(mid)}" y="${y + 4}" font-family="Young Serif, Georgia, serif" font-style="italic" font-size="13" text-anchor="middle" fill="currentColor">3</text>`;
        k += 2;
      }
      // ties
      evs.forEach((e, idx) => {
        const n = evs[idx + 1];
        if (e.tie && n) {
          const a = x(e) + 4, b = x(n) - 4, mid = (a + b) / 2;
          g += `<path d="M${f(a)} ${cy + 6} Q${f(mid)} ${cy + 15} ${f(b)} ${cy + 6} Q${f(mid)} ${cy + 11.5} ${f(a)} ${cy + 6} Z" fill="currentColor"/>`;
        }
      });
      // counting
      if (o.counts) {
        evs.forEach((e) => {
          const lb = countLabel(meter, e.pos, e.tup ? e.d : undefined);
          if (!lb) return;
          const quiet = e.rest || e.tiedFrom;
          g += `<text x="${f(x(e))}" y="${countsY}" font-size="12.5" text-anchor="middle" fill="${quiet ? 'var(--muted)' : 'currentColor'}" font-family="Atkinson Hyperlegible, sans-serif">${quiet ? '(' + lb + ')' : lb}</text>`;
        });
      }
      // barline
      const isLast = bi === ex.barEvents.length - 1;
      if (isLast) {
        g += `<line x1="${f(B.x1 - 6)}" y1="${cy - 15}" x2="${f(B.x1 - 6)}" y2="${cy + 15}" stroke="currentColor" stroke-width="1.2"/>`;
        g += `<rect x="${f(B.x1 - 3.5)}" y="${cy - 15}" width="3.5" height="30" fill="currentColor"/>`;
      } else {
        g += `<line x1="${f(B.x1)}" y1="${cy - 15}" x2="${f(B.x1)}" y2="${cy + 15}" stroke="currentColor" stroke-width="1.3"/>`;
      }
      // feedback per note
      if (o.feedback) {
        const notes = o.feedback.notes;
        evs.forEach((e) => {
          if (!e.onset) return;
          const r = notes[e.idx];
          if (!r) return;
          const col = r.grade === 'miss' ? 'var(--bad)' : r.grade === 'ok' ? 'var(--ok)' : 'var(--good)';
          g += `<circle cx="${f(x(e))}" cy="${fbY}" r="5" fill="${col}"/>`;
          const txt = r.grade === 'miss' ? '×' : (r.dt > 0 ? '+' : r.dt < 0 ? '−' : '') + Math.abs(Math.round(r.dt * 1000));
          g += `<text x="${f(x(e))}" y="${fbY + 21}" font-size="10.5" text-anchor="middle" fill="${col}" font-family="Atkinson Hyperlegible, sans-serif">${txt}</text>`;
        });
      }
    });
    if (o.feedback) {
      g = `<line x1="${R.x0}" y1="${fbY}" x2="${f(R.x1)}" y2="${fbY}" stroke="var(--rule)" stroke-width="1.5"/>` + g;
      tapByRow[ri].forEach((tx) => { g += `<line x1="${f(tx)}" y1="${fbY - 9}" x2="${f(tx)}" y2="${fbY + 9}" stroke="var(--brass)" stroke-width="2.2" stroke-linecap="round"/>`; });
    }
    if (o.hold && o.feedback) {
      // Written length above, held length below. A span never leaves its line.
      const endX = (tick: number) => {
        const p = tickToX(layout, ex, Math.max(0, Math.min(ex.totalTicks - 0.01, tick)))!;
        return p.row === ri ? p.x : p.row < ri ? R.x0 : R.x1;
      };
      for (const s of noteSpans(ex)) {
        if (tickToX(layout, ex, s.tick)!.row !== ri) continue;
        g += `<line class="written" x1="${f(endX(s.tick))}" y1="${fbY + 30}" x2="${f(Math.max(endX(s.tick) + 2, endX(s.end - 0.01) - 3))}" y2="${fbY + 30}" stroke="var(--muted)" stroke-width="3"/>`;
        const held = o.feedback.hold?.notes[s.idx];
        if (!held) continue;
        const col = held.points === 1 ? 'var(--good)' : held.points ? 'var(--ok)' : 'var(--bad)';
        g += `<line class="held" x1="${f(endX(held.from))}" y1="${fbY + 37}" x2="${f(Math.max(endX(held.from) + 2, endX(held.to)))}" y2="${fbY + 37}" stroke="${col}" stroke-width="5"/>`;
      }
    }
    g += `<line class="ph" x1="0" y1="6" x2="0" y2="${h - 4}" stroke="var(--brass)" stroke-width="2.5" visibility="hidden"/>`;
    html += `<svg viewBox="0 0 ${W} ${h}" width="${W}" height="${h}" role="img" aria-label="Noter, linje ${ri + 1}">${g}</svg>`;
  });
  return { layout, html };
}
