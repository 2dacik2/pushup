// Считает отжимания по точкам тела (33 точки MediaPipe Pose).
// Повтор = плечи опустились к ладоням и вернулись вверх, а ладони остались на месте.
export const DEPTH = { easy: 120, normal: 105, deep: 90 };
const UP = 145, MOVED = 128, VIS = 0.5;

const angle = (a, b, c) => {
  const v = Math.abs(Math.atan2(a.y - b.y, a.x - b.x) - Math.atan2(c.y - b.y, c.x - b.x));
  return (v > Math.PI ? 2 * Math.PI - v : v) * 180 / Math.PI;
};

export class PushupCounter {
  constructor({ depth = 'normal' } = {}) {
    this.down = DEPTH[depth] || DEPTH.normal;
    this.count = 0;
    this.reset();
  }

  reset() {
    this.state = 'search';   // search -> up -> down -> up
    this.top = 0;            // высота плеч над ладонями на прямых руках
    this.since = null;       // когда поза стала похожа на упор
    this.lastSeen = null;
    this.low = 180;
    this.lowFrames = 0;
    this.s = null;
  }

  // Измерения по одному кадру или null, если человек не в упоре лёжа.
  measure(lm, aspect) {
    if (!lm) return null;
    const p = i => ({ x: lm[i].x * aspect, y: lm[i].y, v: lm[i].visibility ?? 1 });
    const arms = [[11, 13, 15], [12, 14, 16]].map(ids => ids.map(p))
      .map(a => ({ a, v: Math.min(...a.map(q => q.v)) })).filter(o => o.v > VIS);
    if (!arms.length) return null;
    const mean = f => arms.reduce((s, o) => s + f(o.a) * o.v, 0) / arms.reduce((s, o) => s + o.v, 0);
    const h = mean(([s, , w]) => w.y - s.y);
    if (h <= 0.01) return null;
    const ls = p(11), rs = p(12), lh = p(23), rh = p(24);
    if (Math.max(lh.v, rh.v) > VIS) {
      const dy = (lh.y + rh.y) / 2 - (ls.y + rs.y) / 2;
      const dx = Math.abs((lh.x + rh.x) / 2 - (ls.x + rs.x) / 2);
      if (dy > 1.15 * Math.max(Math.abs(ls.x - rs.x), dx)) return null; // человек стоит или сидит
    }
    return { h, ang: mean(a => angle(...a)), wx: mean(a => a[2].x), wy: mean(a => a[2].y) };
  }

  // t в миллисекундах. Возвращает { count, state, event, bend }.
  update(lm, aspect, t) {
    const m = this.measure(lm, aspect);
    if (!m) {
      if (this.lastSeen === null || t - this.lastSeen > 1000) this.reset();
      return this.out(null);
    }
    this.lastSeen = t;
    const k = 0.5;
    if (!this.s) this.s = { ...m };
    else for (const q in m) this.s[q] += k * (m[q] - this.s[q]);
    const s = this.s;

    if (this.state === 'search') {
      if (s.ang < UP) { this.since = null; return this.out(null); }
      this.since ??= t;
      if (t - this.since < 400) return this.out(null);
      this.state = 'up';
      this.top = s.h; this.wx = s.wx; this.wy = s.wy; this.low = 180;
      return this.out('ready');
    }

    // Ладони уехали: это не отжимание, ищем упор заново.
    if (Math.hypot(s.wx - this.wx, s.wy - this.wy) > 0.35 * this.top) {
      this.reset();
      return this.out(null);
    }

    const ratio = Math.min(1, s.h / this.top);
    const byHeight = 2 * Math.asin(ratio) * 180 / Math.PI;
    const bend = ratio < 0.92 ? Math.min(s.ang, byHeight) : 180;
    this.bend = bend;
    this.low = Math.min(this.low, bend);
    const isUp = ratio >= 0.92 && s.ang > UP;

    if (this.state === 'up') {
      if (bend < this.down) {
        if (++this.lowFrames >= 2) { this.state = 'down'; this.downAt = t; this.lowFrames = 0; }
      } else {
        this.lowFrames = 0;
        if (isUp) {
          const shallow = this.low < MOVED;
          this.low = 180;
          this.top += 0.05 * (s.h - this.top);
          this.wx += 0.05 * (s.wx - this.wx); this.wy += 0.05 * (s.wy - this.wy);
          if (shallow) return this.out('shallow');
        }
      }
    } else if (isUp && t - this.downAt > 150) {
      this.state = 'up'; this.low = 180; this.count++;
      return this.out('rep');
    }
    return this.out(null);
  }

  out(event) { return { count: this.count, state: this.state, event, bend: this.bend ?? 180 }; }
}
