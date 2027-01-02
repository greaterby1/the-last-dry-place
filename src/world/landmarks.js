// The big open spaces are laid out in pieces, and no one piece knows how large the whole of it is. So what stands in them belongs to the building and not to the piece:
// points about a dozen metres apart, each in some piece or other, and at each of them one thing you can see from a long way off, with its own light.
// Between them the lamps swell and fail over the length of the place, so there is always somewhere dark to cross and something lit on the far side of it
import { rng, hash, noise } from '../core/rng.js';
import { M, ghost, tube } from './props.js';
import { B, struct, along } from './hang.js';
import { DARK, STEEL, WHITE } from './style.js';

const P = Math.PI,
  OAK = [0.36, 0.25, 0.16],
  BRASS = [0.42, 0.32, 0.15],
  CREAM = [0.66, 0.64, 0.57],
  AMBER = [0.95, 0.68, 0.36],
  two = [-1, 1];
// metres from one to the next, and how many of the points have anything at them
const SITE = {
  classic: [15, 0.8],
  office: [13, 0.85],
  hotel: [11, 0.9],
  home: [11, 0.85],
  archive: [12, 0.9],
  warren: [11, 0.85],
  shaft: [12, 0.9],
  blank: [13, 0.85],
  basement: [9, 0.9],
  hood: [11, 0.95],
  market: [14, 0.9],
};
function sitesIn(R) {
  // those that fall in this piece: none or one, unless it is a very big one
  const S = SITE[R.D],
    out = [];
  if (!S) return out;
  const [g, often] = S,
    k = 2900 + (R.lev || 0) * 13 + R.D.charCodeAt(0);
  for (let i = Math.floor(R.x0 / g); i <= Math.floor(R.x1 / g); i++)
    for (let j = Math.floor(R.z0 / g); j <= Math.floor(R.z1 / g); j++) {
      const r = rng(hash(i, j, k)),
        x = (i + r.r(0.2, 0.8)) * g,
        z = (j + r.r(0.2, 0.8)) * g;
      if (r.p(often) && R.edges.every(e => (x - e.ax) * e.nx + (z - e.az) * e.nz >= 0))
        out.push({ x, z, h: hash(i, j, k + 1), turn: i + 2 * j + (hash(k, 1) % 7) });
    }
  return out;
}
// Is there room for something this wide. Unlike furniture it may stand near the side of a piece that is open from end to end: there is only more floor there
function room(R, kept, x, z, rad) {
  for (const e of R.edges) if ((x - e.ax) * e.nx + (z - e.az) * e.nz < rad + (e.t === 0 ? 0.3 : 0.95)) return false;
  if (kept(x, z, rad + 0.75)) return false;
  for (const f of R.foot)
    if (
      Math.abs((x - f.x) * f.ux + (z - f.z) * f.uz) < f.hx + rad + 0.75 &&
      Math.abs(-(x - f.x) * f.uz + (z - f.z) * f.ux) < f.hz + rad + 0.75
    )
      return false;
  for (const o of R.opens) {
    if (!o.pass) continue;
    const t = Math.max(-o.hw, Math.min(o.hw, (x - o.x) * o.ux + (z - o.z) * o.uz)),
      d = Math.hypot(o.x + o.ux * t - x, o.z + o.uz * t - z);
    if (d < rad + (o.hw > 1.3 && !o.leaf ? 0.3 : 1.2)) return false;
  }
  return R.props.every(p => p.hang || Math.hypot(p.x - x, p.z - z) >= rad + (p.rad || 0.5) + 0.2);
}

// ---- the things. Each is [how wide, how high a ceiling it wants, build]. K: everything needed to put it up
const frame = (w, h, d, m, c, z = 0, y = 0) => [
  B(-w / 2 - 0.07, y, z, 0.14, h, d, m, c),
  B(w / 2 + 0.07, y, z, 0.14, h, d, m, c),
  B(0, y + h, z, w + 0.28, 0.16, d, m, c),
];
const BUILD = {
  // ---- yellow: the paper goes on over things that should not have any
  arches(K) {
    // doorways one behind another, each smaller than the last, so that it looks longer than it is
    const n = 4,
      h = Math.min(2.5, K.top - 0.1),
      p = [];
    for (let i = 0; i < n; i++) p.push(...frame(1.5 - i * 0.14, h - i * 0.13, 0.16, K.wm, K.wall, 1.2 - i * 0.8));
    K.put(p, { rad: 1.45, both: 1 });
    K.lamp(0, -0.8, 1.2, [34, 27, 13]);
    K.add('chair', 0, -1.85, K.q.p(0.5) ? 0 : P);
  },
  stairs(K) {
    // up to the ceiling, and no further
    const n = 12,
      h = K.top - 0.02,
      w = [0.4, 0.3, 0.19],
      p = [],
      y = i => (h * (i + 1)) / (n + 0.6),
      z = i => 1.35 - i * 0.24;
    for (let i = 0; i < n; i++)
      p.push(
        B(0, -0.02, z(i), 1.1, y(i) - 0.02, 0.25, K.wm, K.wall, { big: 1 }),
        B(0, y(i) - 0.04, z(i) + 0.02, 1.2, 0.045, 0.28, M.wood, w),
      );
    for (const s of two) {
      p.push(
        B(s * 0.57, 0, 1.44, 0.09, 1.25, 0.09, M.wood, w),
        tube(
          [
            [s * 0.57, y(0) + 0.85, 1.44],
            [s * 0.57, h - 0.02, z(n - 1) + 0.95],
          ],
          0.03,
          M.wood,
          w,
          6,
        ),
      );
      for (let i = 1; i < 8; i++)
        p.push(B(s * 0.57, y(i), z(i), 0.025, Math.max(0.1, Math.min(0.87, h - y(i) - 0.02)), 0.025, M.wood, w));
    }
    K.put(p, { rad: 1.45 });
    K.solid(0.62, 1.48);
    K.quiet(0.6);
    K.lamp(0, 1.9, Math.min(2.2, K.top - 0.35), [44, 36, 18]);
  },
  pillars(K) {
    // too many of them, and no two as thick as each other
    const p = [];
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        d = i ? 0.55 + i * 0.13 : 0,
        w = K.q.r(0.16, 0.44);
      p.push(
        B(Math.sin(a) * d, -0.02, Math.cos(a) * d, w, K.top + 0.03, w, K.wm, K.wall, { yaw: K.q.r(-0.3, 0.3), big: 1 }),
      );
    }
    K.put(p, { rad: 1.5 });
    K.quiet(0.55);
  },
  window(K) {
    // a piece of wall with a window in it, and morning on the other side. There is no other side
    const c = K.q.pick([
        [0.62, 0.78, 0.95],
        [1, 0.78, 0.48],
        [0.95, 0.9, 0.78],
      ]),
      h = Math.min(2.5, K.top - 0.02);
    K.put(
      [
        B(0, -0.02, 0, 2.5, 0.92, 0.2, K.wm, K.wall, { big: 1 }),
        B(0, 2.02, 0, 2.5, h - 2.02, 0.2, K.wm, K.wall, { big: 1 }),
        ...two.map(s => B(s * 0.97, 0.9, 0, 0.56, 1.12, 0.2, K.wm, K.wall, { big: 1 })),
        B(
          0,
          0.9,
          0,
          1.38,
          1.12,
          0.05,
          M.glow,
          c.map(v => v * 0.55),
        ),
        ...two.flatMap(s => [
          B(0, 0.9, s * 0.05, 0.045, 1.12, 0.05, M.paint, WHITE),
          B(0, 1.5, s * 0.05, 1.38, 0.045, 0.05, M.paint, WHITE),
          B(0, 0.86, s * 0.14, 1.54, 0.05, 0.14, M.paint, WHITE),
        ]),
      ],
      { rad: 1.3, both: 1 },
    );
    K.quiet(0.45);
    for (const s of two)
      K.lamp(
        0,
        s * 0.45,
        1.45,
        c.map(v => v * 20),
        0.3,
      );
    K.add('chair', K.q.r(-0.3, 0.3), 1.75, P);
  },
  // ---- offices
  cubicles(K) {
    // four desks back to back behind screens. You cannot see who is sitting there until you are round the end of it
    const c = K.q.pick([
        [0.27, 0.32, 0.34],
        [0.36, 0.33, 0.28],
        [0.25, 0.31, 0.27],
      ]),
      on = K.q.i(0, 3),
      p = [B(0, 0, 0, 3.1, 1.42, 0.06, M.fabric, c), B(0, 1.42, 0, 3.14, 0.03, 0.09, M.metal, STEEL)];
    for (const u of [-1.55, 0, 1.55])
      p.push(B(u, 0, 0, 0.06, 1.42, 2.3, M.fabric, c), B(u, 1.42, 0, 0.09, 0.03, 2.34, M.metal, STEEL));
    for (let i = 0; i < 4; i++) {
      const x = (i & 1 ? 1 : -1) * 0.78,
        s = i & 2 ? 1 : -1;
      p.push(
        B(x, 0.7, s * 0.36, 1.44, 0.035, 0.62, M.ply, [0.6, 0.59, 0.55]),
        B(x, 0.735, s * 0.2, 0.2, 0.1, 0.12, M.plastic, DARK),
        B(x, 0.82, s * 0.18, 0.52, 0.34, 0.04, M.plastic, DARK),
        B(x, 0.84, s * 0.203, 0.47, 0.29, 0.006, M.led, i === on ? [0.5, 0.66, 0.74] : [0.015, 0.017, 0.02]),
      );
      if (K.q.p(0.7)) K.add('chair', x + K.q.r(-0.2, 0.2), s * K.q.r(0.95, 1.2), s > 0 ? P : 0, { rad: 0.25 });
    }
    K.put(p, { rad: 1.7 });
    K.lamp((on & 1 ? 1 : -1) * 0.78, (on & 2 ? 1 : -1) * 0.55, 1.05, [6, 10, 13], 0.2);
  },
  fallen(K) {
    // part of the ceiling has come down, and the lamp that was in it is still on
    const q = K.q,
      y = K.top,
      p = [
        B(0, y - 0.03, 0, 2.5, 0.035, 1.9, M.metal, [0.045, 0.045, 0.05]),
        ...[-0.62, 0, 0.62].map(x => B(x, y - 0.05, 0, 0.03, 0.03, 1.9, M.metal, STEEL)),
        ...[-0.32, 0.32].map(z => B(0, y - 0.05, z, 2.5, 0.03, 0.03, M.metal, STEEL)),
        B(0.1, y - 1.15, 0.05, 1.25, 0.07, 0.32, M.metal, [0.55, 0.55, 0.53], { sh: 0.62 }),
        B(0.1, y - 1.19, 0.05, 1.2, 0.045, 0.24, M.glow, [0.85, 0.95, 0.9], { sh: 0.62 }),
        tube(
          [
            [0.7, y, 0.05],
            [0.74, y - 0.4, 0.07],
            [0.7, y - 0.72, 0.05],
          ],
          0.012,
          M.plastic,
          DARK,
          4,
        ),
      ];
    for (let i = 0; i < 5; i++) {
      const x = q.r(-1.1, 1.1),
        z = q.r(-0.85, 0.85),
        l = q.r(0.4, 1.1);
      p.push(
        tube(
          [
            [x, y, z],
            [x + q.r(-0.1, 0.1), y - l * 0.6, z + 0.05],
            [x + q.r(-0.2, 0.2), y - l, z],
          ],
          0.011,
          M.plastic,
          DARK,
          3,
        ),
      );
    }
    K.put(p, { hang: 1, air: 1 });
    const d = [];
    for (let i = 0; i < 7; i++)
      d.push(
        B(
          q.r(-1, 1),
          0.004 + i * 0.006,
          q.r(-0.8, 0.8),
          q.r(0.25, 0.6),
          0.016,
          q.r(0.25, 0.6),
          M.tile,
          [0.58, 0.58, 0.55],
          {
            yaw: q.r(0, 3),
          },
        ),
      );
    K.put(d, { rad: 0.9 });
    K.quiet(0.25);
    K.lamp(-0.1, 0.05, y - 1.3, [32, 37, 34], 0.25);
  },
  servers(K) {
    // three cupboards, humming
    const p = [];
    for (const x of [-0.72, 0, 0.72]) {
      p.push(B(x, 0, 0, 0.68, 2.02, 0.9, M.metal, [0.075, 0.08, 0.085]));
      for (const s of two)
        for (let i = 0; i < 9; i++) {
          const g = K.q.i(0, 9);
          p.push(
            B(x - 0.05, 0.24 + i * 0.19, s * 0.453, 0.5, 0.13, 0.008, M.metal, [0.15, 0.155, 0.16]),
            B(
              x + 0.25,
              0.28 + i * 0.19,
              s * 0.456,
              0.05,
              0.03,
              0.01,
              M.glow,
              g < 6 ? [0.1, 0.9, 0.42] : g < 8 ? [0.15, 0.45, 1] : [1, 0.2, 0.06],
            ),
          );
        }
    }
    K.put(p, { rad: 1.2 });
    K.quiet(0.3);
    for (const s of two) K.lamp(0, s * 0.75, 1.1, [2.6, 10, 8], 0.35);
  },
  paper(K) {
    // somebody was going to file it
    const q = K.q,
      p = [];
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        d = 0.12 + i * 0.1,
        h = Math.max(0.12, (1.7 - d * 1.5) * q.r(0.7, 1.15));
      for (let y = 0; y < h;) {
        // each pile is a few reams, none of them quite on top of the one below
        const t = q.r(0.07, 0.24),
          v = q.r(0.82, 1);
        p.push(
          B(
            Math.sin(a) * d + q.r(-0.025, 0.025),
            y,
            Math.cos(a) * d + q.r(-0.025, 0.025),
            0.3,
            t - 0.004,
            0.22,
            M.plaster,
            [0.66 * v, 0.63 * v, 0.54 * v],
            {
              yaw: a + q.r(-0.16, 0.16),
            },
          ),
        );
        y += t;
      }
    }
    for (let i = 0; i < 16; i++) {
      const a = q.r(0, 6.28),
        d = q.r(0.7, 1.9);
      p.push(
        B(Math.sin(a) * d, 0.003 + i * 0.0012, Math.cos(a) * d, 0.21, 0.002, 0.3, M.plaster, [0.68, 0.67, 0.61], {
          yaw: q.r(0, 3),
        }),
      );
    }
    K.put(p, { rad: 1.1 });
    K.quiet(0.45);
    K.pendant(Math.min(2.3, K.top - 0.3), DARK, [38, 33, 23]);
  },
  // ---- hotels
  settee(K) {
    // the round seat in the middle of a lobby, with a palm growing out of the back of it
    const c = K.q.pick([
      [0.34, 0.07, 0.07],
      [0.08, 0.2, 0.16],
      [0.36, 0.25, 0.1],
    ]);
    const p = [
      B(
        0,
        0,
        0,
        3,
        0.014,
        3,
        M.fabric,
        c.map(v => v * 0.55),
        { cyl: 1 },
      ),
      B(
        0,
        0.014,
        0,
        2.7,
        0.006,
        2.7,
        M.fabric,
        c.map(v => v * 0.9 + 0.05),
        { cyl: 1 },
      ),
      B(0, 0.02, 0, 1.9, 0.1, 1.9, M.wood, [0.16, 0.1, 0.07], { cyl: 1 }),
      B(0, 0.12, 0, 2.05, 0.32, 2.05, M.fabric, c, { cyl: 1 }),
      B(
        0,
        0.44,
        0,
        0.95,
        0.55,
        0.95,
        M.fabric,
        c.map(v => v * 0.85),
        { cyl: 1 },
      ),
      B(0, 0.99, 0, 1.02, 0.05, 1.02, M.wood, [0.2, 0.12, 0.08], { cyl: 1 }),
      B(0, 1.04, 0, 0.42, 0.28, 0.42, M.metal, BRASS, { cyl: 1 }),
    ];
    const up = Math.min(0.95, K.top - 1.6);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698 + 0.2,
        l = K.q.r(0.5, 0.85);
      p.push(
        tube(
          [
            [0, 1.3, 0],
            [Math.sin(a) * l * 0.45, 1.3 + up * K.q.r(0.75, 1), Math.cos(a) * l * 0.45],
            [Math.sin(a) * l, 1.25 + up * K.q.r(0.35, 0.7), Math.cos(a) * l],
          ],
          [0.014, 0.034, 0.004],
          M.leaf,
          [0.09, 0.15, 0.07],
          4,
        ),
      );
    }
    K.put(p, { rad: 1.15 });
    if (K.top > 2.3) {
      // and the ceiling let up over it, with a light round the edge
      K.put(
        [
          B(0, K.top - 0.09, 0, 2.5, 0.1, 2.5, M.plaster, [0.6, 0.54, 0.44], { cyl: 1 }),
          B(0, K.top - 0.06, 0, 2.62, 0.03, 2.62, M.glow, [1, 0.7, 0.36], { cyl: 1 }),
        ],
        { hang: 1, air: 1 },
      );
      for (const [a, b] of [
        [1.45, 0],
        [-0.8, 1.2],
        [-0.8, -1.2],
      ])
        K.lamp(a, b, K.top - 0.2, [17, 11, 5]);
    }
    K.quiet(0.7);
  },
  chandelier(K) {
    // it came down, and nobody switched it off
    const p = [
      B(0, 0.05, 0, 0.13, 0.85, 0.13, M.metal, BRASS, { cyl: 1 }),
      B(0, 0.5, 0, 0.36, 0.1, 0.36, M.metal, BRASS, { cyl: 1 }),
    ];
    for (let i = 0; i < 10; i++) {
      const a = i * 0.6283,
        x = Math.sin(a),
        z = Math.cos(a),
        r = 0.92,
        y = 0.28 + x * 0.16;
      p.push(
        tube(
          [
            [0, 0.5, 0],
            [x * r * 0.5, 0.3 + x * 0.1, z * r * 0.5],
            [x * r, y, z * r],
          ],
          0.018,
          M.metal,
          BRASS,
          4,
        ),
        B(x * r, y, z * r, 0.05, 0.12, 0.05, M.paint, CREAM, { cyl: 1 }),
        B(x * r, y + 0.12, z * r, 0.045, 0.09, 0.045, i % 3 ? M.glow : M.plastic, i % 3 ? [1, 0.72, 0.38] : DARK, {
          cyl: 1,
        }),
      );
    }
    for (let i = 0; i < 12; i++)
      p.push(B(K.q.r(-1.1, 1.1), 0.002, K.q.r(-1.1, 1.1), 0.05, 0.02, 0.03, M.tile, [0.8, 0.82, 0.84], { yaw: i }));
    K.put(p, { rad: 1.1 });
    K.quiet(0.28);
    K.lamp(0, 0, 0.95, [46, 27, 11], 0.25);
  },
  piano(K) {
    const k = [0.035, 0.03, 0.03];
    K.put(
      [
        B(0, 0.62, 0.35, 1.5, 0.3, 0.7, M.wood, k),
        B(-0.18, 0.62, -0.35, 1.14, 0.3, 0.75, M.wood, k),
        B(-0.4, 0.62, -0.88, 0.7, 0.3, 0.35, M.wood, k),
        B(0, 0.6, 0.82, 1.5, 0.12, 0.26, M.wood, k),
        B(0, 0.72, 0.82, 1.3, 0.022, 0.16, M.plastic, [0.7, 0.68, 0.6]),
        ...Array.from({ length: 12 }, (_, i) => B(-0.56 + i * 0.1, 0.742, 0.78, 0.045, 0.014, 0.09, M.plastic, k)),
        B(0, 0.92, 0.55, 0.6, 0.26, 0.03, M.wood, k),
        ...[
          [-0.62, 0.6],
          [0.62, 0.6],
          [-0.4, -0.85],
        ].map(([x, z]) => B(x, 0, z, 0.1, 0.62, 0.1, M.wood, k)),
        B(-0.12, 0.92, -0.25, 1.2, 0.035, 1.1, M.wood, k, { sh: 0.5 }),
      ],
      { rad: 1.2 },
    );
    K.add('stool', 0, 1.35, P);
    K.quiet(0.4);
    K.pendant(Math.min(2, K.top - 0.4), BRASS, [30, 19, 9]);
  },
  reception(K) {
    const w = [0.2, 0.12, 0.08],
      p = [
        B(0, 0, 0.5, 2.5, 1.02, 0.5, M.wood, w),
        B(0, 1.02, 0.5, 2.62, 0.05, 0.6, M.tile, [0.16, 0.17, 0.16]),
        B(0, 0, -0.9, 2.3, 2.05, 0.22, M.wood, w),
        B(0, 2.05, -0.9, 2.42, 0.07, 0.3, M.wood, w),
        B(0.7, 1.07, 0.5, 0.11, 0.05, 0.11, M.metal, BRASS, { cyl: 1 }),
        B(-0.8, 1.07, 0.5, 0.16, 0.03, 0.16, M.metal, BRASS, { cyl: 1 }),
        B(-0.8, 1.1, 0.5, 0.025, 0.26, 0.025, M.metal, BRASS),
        B(-0.8, 1.36, 0.5, 0.32, 0.1, 0.16, M.glow, [0.25, 0.6, 0.3]),
      ];
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) {
        p.push(B(-0.9 + i * 0.36, 0.95 + j * 0.26, -0.785, 0.3, 0.2, 0.012, M.wood, DARK));
        if (K.q.p(0.45)) p.push(B(-0.9 + i * 0.36, 0.99 + j * 0.26, -0.772, 0.03, 0.09, 0.012, M.metal, BRASS));
      }
    K.put(p, { rad: 1.45 });
    K.quiet(0.6);
    K.lamp(-0.5, -0.1, 1.5, [27, 21, 9]);
  },
  // ---- homes
  hearth(K) {
    // a chimney in the middle of the floor, the fire in it almost out, and two chairs
    const b = [0.27, 0.15, 0.11];
    K.put(
      [
        B(0, 0, -0.1, 1.7, 0.1, 1.15, M.tile, [0.23, 0.22, 0.21]),
        ...two.map(s => B(s * 0.6, 0.1, -0.2, 0.36, 1.05, 0.62, M.concrete, b)),
        B(0, 0.1, -0.44, 0.9, 1.05, 0.14, M.concrete, [0.06, 0.05, 0.05]),
        B(0, 0.95, -0.2, 0.9, 0.2, 0.62, M.concrete, b),
        B(0, 1.15, -0.16, 1.75, 0.08, 0.76, M.wood, OAK),
        B(0, 1.23, -0.25, 1.15, K.top - 1.21, 0.5, M.concrete, b),
        ...[-0.2, 0.02, 0.2].map((x, i) =>
          B(x, 0.12 + (i & 1) * 0.07, -0.18, 0.12, 0.1, 0.36, M.wood, [0.07, 0.05, 0.04], { yaw: 0.5 - i * 0.4 }),
        ),
        ...[-0.15, 0, 0.14].map(x => B(x, 0.105, -0.16, 0.13, 0.05, 0.2, M.glow, [1, 0.32, 0.07])),
        B(-0.5, 1.23, -0.0, 0.16, 0.22, 0.05, M.wood, BRASS),
        B(0.45, 1.23, -0.0, 0.1, 0.16, 0.1, M.tile, [0.5, 0.52, 0.5], { cyl: 1 }),
      ],
      { rad: 1.0 },
    );
    K.quiet(0.25);
    K.lamp(0, 0.28, 0.42, [30, 12, 3.2], 0.16);
    for (const s of two) K.add('chair', s * 0.75, 1.5, P + s * 0.45);
  },
  tree(K) {
    // still up, and still lit. The boxes under it have nobody's name on them
    const h = Math.min(2.3, K.top - 0.1),
      p = [
        B(0, 0, 0, 0.5, 0.22, 0.5, M.fabric, [0.3, 0.07, 0.06], { cyl: 1 }),
        B(0, 0.2, 0, 0.08, 0.3, 0.08, M.wood, OAK),
      ];
    for (let i = 0; i < 6; i++) {
      const t = i / 6,
        w = 1.25 * (1 - t) + 0.12;
      p.push(
        B(0, 0.38 + t * (h - 0.45), 0, w, (h / 6) * 0.62, w, M.carpet, [0.045, 0.085, 0.05], { cyl: 1 }),
        B(
          0,
          0.38 + t * (h - 0.45) + (h / 6) * 0.62,
          0,
          w * 0.72,
          (h / 6) * 0.38,
          w * 0.72,
          M.carpet,
          [0.04, 0.075, 0.045],
          { cyl: 1 },
        ),
      );
      for (let j = 0; j < 6 - i; j++) {
        const a = j * (6.283 / (6 - i)) + i;
        p.push(
          B(
            Math.sin(a) * w * 0.49,
            0.42 + t * (h - 0.45),
            Math.cos(a) * w * 0.49,
            0.045,
            0.05,
            0.045,
            M.glow,
            [
              [1, 0.16, 0.08],
              [1, 0.66, 0.2],
              [0.15, 0.6, 1],
              [0.2, 0.9, 0.3],
            ][(i + j) % 4],
          ),
        );
      }
    }
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + 0.4,
        s = K.q.r(0.2, 0.36),
        y = s * K.q.r(0.5, 0.9),
        c = K.q.pick([
          [0.33, 0.09, 0.08],
          [0.1, 0.2, 0.15],
          [0.4, 0.34, 0.2],
        ]);
      p.push(
        B(Math.sin(a) * 0.72, 0, Math.cos(a) * 0.72, s, y, s, M.plaster, c, { yaw: a }),
        B(Math.sin(a) * 0.72, 0, Math.cos(a) * 0.72, s + 0.008, y + 0.006, 0.04, M.fabric, CREAM, { yaw: a }),
      );
    }
    K.put(p, { rad: 0.95 });
    K.quiet(0.22);
    K.lamp(0.5, 0.75, 0.9, [24, 11, 6], 0.3);
    K.lamp(-0.5, -0.75, 1.2, [13, 11, 12], 0.3);
  },
  bed(K) {
    // one bed, in the middle, made, with the light left on for whoever it is
    K.add('bed', 0, 0, 0, { rad: 1.05 });
    K.put(
      [
        B(0, 0, 0, 0.42, 0.46, 0.38, M.wood, OAK),
        B(0, 0.46, 0, 0.12, 0.22, 0.12, M.metal, BRASS, { cyl: 1 }),
        B(0, 0.64, 0, 0.26, 0.2, 0.26, M.glow, AMBER, { cyl: 1 }),
      ],
      { rad: 0.3 },
      0.85,
      -0.75,
    );
    K.quiet(0.25);
    K.lamp(0.85, -0.45, 0.95, [25, 15, 6.5]);
  },
  // ---- archives
  stacks(K) {
    // boxes up to the ceiling, with a way through the middle
    const p = [],
      q = K.q;
    for (const s of two)
      for (let i = 0; i < 3; i++) {
        let y = 0;
        while (y < K.top - 0.34) {
          const h = q.r(0.26, 0.34);
          p.push(
            B(
              s * 0.98 + q.r(-0.05, 0.05),
              y,
              (i - 1) * 0.62,
              0.48,
              h - 0.01,
              0.56,
              M.ply,
              q.pick([
                [0.44, 0.34, 0.23],
                [0.5, 0.4, 0.27],
                [0.38, 0.31, 0.22],
              ]),
              { yaw: q.r(-0.07, 0.07) },
            ),
          );
          y += h;
          if (y > 1.5 && q.p(0.16)) break;
        }
      }
    K.put(p, { rad: 1.4 });
    K.quiet(0.4);
    K.pendant(Math.min(2.4, K.top - 0.3), DARK, [40, 34, 20]);
  },
  domino(K) {
    // one went over and the rest went with it
    const c = [0.36, 0.37, 0.34],
      card = [0.44, 0.34, 0.23],
      a = 0.9,
      u = [Math.sin(a), Math.cos(a)],
      p = [
        B(1.38, 0, 0, 0.5, 1.28, 1.05, M.metal, [0.3, 0.32, 0.3]),
        ...[0.3, 0.72].map(y => B(1.12, y, 0, 0.02, 0.38, 0.95, M.metal, [0.38, 0.4, 0.37])),
      ];
    for (let i = 0; i < 3; i++) {
      const x = -1.5 + i * 0.7;
      // each leans the same way: along u, with its shelves square to that
      for (const g of two)
        for (const d of [0, 0.42])
          p.push(
            tube(
              [
                [x - u[1] * d, u[0] * d, g * 0.5],
                [x - u[1] * d + u[0] * 2, u[0] * d + u[1] * 2, g * 0.5],
              ],
              0.02,
              M.metal,
              c,
              4,
            ),
          );
      for (const t of [0.15, 0.72, 1.28, 1.84]) {
        const X = x + u[0] * t - u[1] * 0.21,
          Y = u[1] * t + u[0] * 0.21;
        p.push(B(X, Y, 0, 0.42 * u[1], 0.025, 1, M.metal, c, { sh: -u[0] / u[1] }));
        if (K.q.p(0.5)) p.push(B(X + 0.1, Y - 0.08, K.q.r(-0.25, 0.25), 0.28, 0.2, 0.36, M.ply, card, { sh: -0.5 }));
      }
    }
    p.push(ghost(-0.1, 0, 0, 2.5, 1, 1));
    for (const g of two)
      for (let i = 0; i < 3; i++)
        p.push(
          B(K.q.r(-1.3, 1), 0, g * K.q.r(0.75, 1.1), 0.34, K.q.r(0.16, 0.26), 0.28, M.ply, card, { yaw: K.q.r(0, 3) }),
        );
    for (let i = 0; i < 18; i++)
      p.push(
        B(K.q.r(-1.6, 1.6), 0.003 + i * 0.001, K.q.r(-1.3, 1.3), 0.21, 0.002, 0.3, M.plaster, [0.68, 0.67, 0.61], {
          yaw: K.q.r(0, 3),
        }),
      );
    K.put(p, { rad: 1.6 });
    K.quiet(0.45);
    K.lamp(0.3, 1.2, Math.min(2.2, K.top - 0.3), [44, 38, 23]);
  },
  index(K) {
    // a tower of small drawers, and a few of them open
    const w = [0.33, 0.22, 0.13],
      h = Math.min(2.3, K.top - 0.25),
      n = Math.floor((h - 0.3) / 0.19),
      p = [
        B(0, 0, 0, 1.3, 0.16, 1.3, M.wood, DARK),
        B(0, 0.16, 0, 1.2, h - 0.16, 1.2, M.wood, w),
        B(0, h, 0, 1.34, 0.06, 1.34, M.wood, w),
      ];
    for (let s = 0; s < 4; s++) {
      const a = (s * P) / 2,
        c = Math.cos(a),
        v = Math.sin(a);
      for (let j = 0; j < n; j += 2)
        for (let i = 0; i < 4; i++) {
          const o = K.q.p(0.1) ? K.q.r(0.15, 0.4) : 0.02,
            u = -0.42 + i * 0.28,
            d = 0.6 + o / 2;
          p.push(
            B(u * c + d * v, 0.28 + j * 0.19, -u * v + d * c, 0.24, 0.3, o, M.wood, [0.42, 0.29, 0.17], { yaw: a }),
          );
          p.push(
            B(
              u * c + (d + o / 2 + 0.01) * v,
              0.38 + j * 0.19,
              -u * v + (d + o / 2 + 0.01) * c,
              0.07,
              0.04,
              0.02,
              M.metal,
              BRASS,
              { yaw: a },
            ),
          );
        }
    }
    K.put(p, { rad: 0.95 });
    K.quiet(0.45);
    K.lamp(1.05, 1.05, Math.min(2.3, K.top - 0.3), [34, 29, 17]);
  },
  // ---- the warren: something between a school and a ward
  ward(K) {
    // a curtain drawn round a bed, lit from inside
    const c = K.q.pick([
        [0.4, 0.52, 0.47],
        [0.5, 0.52, 0.45],
        [0.38, 0.47, 0.52],
      ]),
      h = Math.min(1.95, K.top - 0.15),
      p = [];
    for (let i = 0; i < 9; i++) {
      const x = -1.12 + i * 0.28;
      p.push(B(x, 0.28, -0.72 + (i & 1) * 0.05, 0.285, h - 0.3, 0.02, M.fabric, c, { yaw: (i & 1 ? 1 : -1) * 0.22 }));
      if (i < 6)
        p.push(B(x, 0.28, 0.72 - (i & 1) * 0.05, 0.285, h - 0.3, 0.02, M.fabric, c, { yaw: (i & 1 ? 1 : -1) * 0.22 }));
    }
    for (const s of two)
      p.push(
        B(0, h, s * 0.72, 2.5, 0.025, 0.025, M.metal, STEEL),
        B(s * 1.24, h, 0, 0.025, 0.025, 1.46, M.metal, STEEL),
      );
    for (const a of two) for (const b of two) p.push(B(a * 1.24, 0, b * 0.72, 0.03, h, 0.03, M.metal, STEEL));
    p.push(
      B(-0.1, 0.5, 0, 1.85, 0.14, 0.7, M.fabric, [0.66, 0.66, 0.62]),
      B(-0.1, 0.42, 0, 1.9, 0.06, 0.74, M.metal, STEEL),
      ...two.flatMap(a => two.map(b => B(-0.1 + a * 0.85, 0, b * 0.3, 0.04, 0.44, 0.04, M.metal, STEEL))),
      B(-0.8, 0.64, 0, 0.36, 0.09, 0.5, M.fabric, [0.74, 0.74, 0.7]),
    );
    K.put(p, { rad: 1.4 });
    K.quiet(0.3);
    K.lamp(-0.3, 0.1, 1.5, [26, 33, 27], 0.18);
  },
  projector(K) {
    // the film ran out. The light did not
    const y = 0.95;
    K.put(
      [
        B(0, 0, 1.1, 0.5, 0.05, 0.5, M.metal, DARK),
        B(0, 0.05, 1.1, 0.06, 0.75, 0.06, M.metal, STEEL),
        B(0, 0.8, 1.1, 0.42, 0.04, 0.5, M.metal, STEEL),
        B(0, 0.84, 1.1, 0.24, 0.22, 0.36, M.metal, [0.2, 0.22, 0.2]),
        B(0, y - 0.04, 0.9, 0.09, 0.09, 0.05, M.glow, [1, 0.96, 0.85], { cyl: 0 }),
        B(0, 0.62, -1.2, 1.7, 1.25, 0.03, M.plaster, [0.3, 0.3, 0.29]),
        B(0, 0.68, -1.182, 1.5, 1.1, 0.008, M.glow, [0.5, 0.49, 0.42]),
        ...two.map(s => B(s * 0.6, 0, -1.22, 0.04, 0.64, 0.5, M.metal, DARK)),
      ],
      { rad: 1.4 },
    );
    K.quiet(0.2);
    K.lamp(0, -0.9, 1.25, [20, 19, 15], 0.4);
    for (const s of two) if (K.q.p(0.8)) K.add('stool', s * 0.65, 0.25, P, { rad: 0.25 });
  },
  lockers(K) {
    // two rows back to back. Something stands behind every one of these, in your head
    const c = K.q.pick([
        [0.2, 0.3, 0.28],
        [0.34, 0.33, 0.25],
        [0.24, 0.27, 0.33],
      ]),
      p = [B(0, 0, 0, 2.5, 0.1, 0.84, M.metal, DARK), B(0, 0.1, 0, 2.5, 1.75, 0.8, M.metal, c)];
    for (const s of two)
      for (let i = 0; i < 6; i++) {
        const x = -1.04 + i * 0.415,
          o = K.q.p(0.14);
        if (o)
          p.push(
            B(x, 0.14, s * 0.402, 0.37, 1.66, 0.012, M.metal, DARK),
            B(x - 0.19, 0.14, s * 0.58, 0.02, 1.66, 0.36, M.metal, c),
          );
        else {
          p.push(
            B(
              x,
              0.14,
              s * 0.41,
              0.385,
              1.66,
              0.02,
              M.metal,
              c.map(v => v * 1.2),
            ),
          );
          for (let j = 0; j < 3; j++) p.push(B(x, 1.5 + j * 0.06, s * 0.422, 0.2, 0.018, 0.006, M.metal, DARK));
        }
      }
    K.put(p, { rad: 1.4 });
  },
  // ---- shafts
  hook(K) {
    // whatever it held, it has let go of it
    const y = K.top;
    K.put(
      [
        B(0, y - 0.24, 0, 2.6, 0.24, 0.3, M.metal, [0.3, 0.2, 0.06]),
        ...two.map(s => B(s * 0.09, y - 0.98, 0, 0.018, 0.76, 0.018, M.metal, DARK)),
        B(0, y - 1.22, 0, 0.3, 0.3, 0.16, M.metal, [0.42, 0.29, 0.07]),
        tube(
          [
            [0, y - 1.2, 0],
            [0, y - 1.34, 0],
            [0.11, y - 1.45, 0],
            [0.02, y - 1.58, 0],
            [-0.1, y - 1.48, 0],
          ],
          0.03,
          M.metal,
          STEEL,
          6,
        ),
      ],
      { hang: 1, air: 1 },
    );
    K.put(
      [
        B(0, 0, 0, 2, 0.014, 2, M.paint, [0.42, 0.31, 0.06]),
        B(0, 0.001, 0, 1.76, 0.014, 1.76, M.concrete, [0.05, 0.05, 0.05]),
      ],
      { rad: 0.6 },
    );
    K.quiet(0.35);
    K.lamp(0, 0, y - 0.5, [40, 50, 56], 0.3);
  },
  core(K) {
    // a pipe as thick as a room, straight through, and a ring of lamps round it
    const r = 0.85,
      p = [
        B(0, -0.02, 0, r * 2, K.top + 0.03, r * 2, M.metal, [0.2, 0.21, 0.21], { cyl: 1 }),
        B(0, -0.01, 0, r * 2.5, 0.22, r * 2.5, M.concrete, [0.28, 0.28, 0.27], { cyl: 1 }),
      ];
    for (let y = 0.8; y < K.top - 0.1; y += 0.9)
      p.push(B(0, y, 0, r * 2.12, 0.1, r * 2.12, M.metal, [0.3, 0.17, 0.1], { cyl: 1 }));
    p.push(B(0, 2.0, 0, r * 2.16, 0.07, r * 2.16, M.glow, [0.5, 0.8, 1], { cyl: 1 }));
    K.put(p, { rad: 1.15 });
    K.quiet(0.35);
    for (const a of [0.6, 2.7, 4.8]) K.lamp(Math.sin(a) * 1.25, Math.cos(a) * 1.25, 2.05, [14, 24, 32], 0.25);
  },
  slot(K) {
    // light from a long way up, through a cut in the roof, and what it falls on
    const y = K.top;
    K.put(
      [
        B(0, y - 0.32, -0.3, 3, 0.33, 0.1, M.concrete, [0.3, 0.3, 0.29]),
        B(0, y - 0.32, 0.3, 3, 0.33, 0.1, M.concrete, [0.3, 0.3, 0.29]),
        B(0, y - 0.05, 0, 3, 0.04, 0.5, M.glow, [0.78, 0.9, 1]),
      ],
      { hang: 1, air: 1 },
    );
    const p = [
      B(0, 0, 0, 1.5, 0.5, 1.5, M.concrete, [0.34, 0.34, 0.33]),
      B(0, 0.5, 0, 1.1, 0.5, 1.1, M.concrete, [0.36, 0.36, 0.35]),
    ];
    if (y > 2.6) p.push(B(0, 1, 0, 0.34, Math.min(1.3, y - 1.75), 0.34, M.concrete, [0.4, 0.4, 0.39], { yaw: 0.5 }));
    K.put(p, { rad: 1.05 });
    K.quiet(0.25);
    for (const x of [-0.9, 0.9]) K.lamp(x, 0, y - 0.25, [42, 50, 58], 0.25);
  },
  // ---- blank
  monolith(K) {
    K.put([B(0, -0.02, 0, 1.15, Math.min(2.7, K.top - 0.25), 0.3, M.plastic, [0.018, 0.018, 0.02])], { rad: 0.75 });
    K.quiet(0.45);
    K.lamp(0, -0.55, 1.3, [50, 54, 58], 0.3);
  },
  grove(K) {
    // a real tree, or it was, growing out of a real hole, under a lamp
    const h = K.top - 0.35,
      C = [0.2, 0.17, 0.14],
      p = [
        B(0, 0, 0, 1.9, 0.3, 1.9, M.plaster, [0.74, 0.73, 0.69], { cyl: 1 }),
        B(0, 0.29, 0, 1.7, 0.03, 1.7, M.carpet, [0.1, 0.08, 0.06], { cyl: 1 }),
        tube(
          [
            [0, 0.25, 0],
            [0.06, h * 0.35, 0.03],
            [-0.05, h * 0.62, 0],
          ],
          [0.1, 0.075, 0.055],
          M.wood,
          C,
          6,
        ),
      ];
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        l = K.q.r(0.5, 0.95),
        y = h * (0.45 + i * 0.03);
      p.push(
        tube(
          [
            [-0.02, y, 0],
            [Math.sin(a) * l * 0.5, y + (h - y) * 0.5, Math.cos(a) * l * 0.5],
            [Math.sin(a) * l, h - K.q.r(0, 0.4), Math.cos(a) * l],
          ],
          [0.04, 0.024, 0.008],
          M.wood,
          C,
          4,
        ),
      );
    }
    for (let i = 0; i < 9; i++)
      p.push(B(K.q.r(-1.1, 1.1), 0.003, K.q.r(-1.1, 1.1), 0.07, 0.005, 0.05, M.leaf, [0.2, 0.13, 0.05], { yaw: i }));
    K.put(p, { rad: 1.05 });
    K.quiet(0.4);
    K.lamp(0.3, 0.95, K.top - 0.3, [48, 46, 38], 0.25);
  },
  cube(K) {
    // a box of light with no door in it
    const c = K.q.pick([
      [0.9, 0.95, 1],
      [1, 0.82, 0.55],
      [1, 0.3, 0.22],
    ]);
    K.put(
      [
        B(
          0,
          0.14,
          0,
          1.3,
          1.3,
          1.3,
          M.glow,
          c.map(v => v * 0.8),
        ),
        ghost(0, 0.14, 0, 1.3, 1.3, 1.3),
        B(0, 0, 0, 1.1, 0.14, 1.1, M.metal, DARK),
        ...two.flatMap(a => two.map(b => B(a * 0.66, 0.12, b * 0.66, 0.05, 1.36, 0.05, M.metal, DARK))),
        ...two.flatMap(a => [
          B(0, 1.43, a * 0.66, 1.37, 0.05, 0.05, M.metal, DARK),
          B(a * 0.66, 1.43, 0, 0.05, 0.05, 1.37, M.metal, DARK),
        ]),
      ],
      { rad: 1.0 },
    );
    K.quiet(0.25);
    for (const [a, b] of [
      [0, 1],
      [0.9, -0.6],
      [-0.9, -0.6],
    ])
      K.lamp(
        a,
        b,
        0.8,
        c.map(v => v * 22),
        0.35,
      );
  },
  // ---- shops
  vending(K) {
    // still cold, still on, and it still wants a coin
    const C = [
        [0.5, 0.06, 0.05],
        [0.05, 0.16, 0.42],
        [0.06, 0.3, 0.16],
      ],
      p = [];
    for (const s of two)
      for (const x of [-0.95, 0, 0.95]) {
        const c = K.q.pick(C);
        p.push(
          B(x, 0, s * 0.4, 0.9, 1.9, 0.76, M.metal, c),
          B(x - 0.1, 0.55, s * 0.782, 0.6, 1.1, 0.008, M.glow, [0.62, 0.72, 0.78]),
          B(
            x,
            1.7,
            s * 0.782,
            0.84,
            0.16,
            0.008,
            M.glow,
            c.map(v => Math.min(1, v * 2.2)),
          ),
          B(x + 0.32, 1.0, s * 0.784, 0.14, 0.34, 0.01, M.plastic, DARK),
          B(x - 0.1, 0.22, s * 0.784, 0.6, 0.2, 0.01, M.plastic, DARK),
        );
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < 5; i++)
            if (K.q.p(0.4))
              p.push(B(x - 0.33 + i * 0.115, 0.58 + j * 0.27, s * 0.79, 0.07, 0.17, 0.006, M.plastic, K.q.pick(C)));
      }
    K.put(p, { rad: 1.55 });
    K.quiet(0.55);
    for (const s of two) K.lamp(0, s * 1.15, 1.15, [22, 27, 30]);
  },
  ride(K) {
    // a round thing with lamps on it, for children. It has stopped with one of them still on
    const c = K.q.pick([
        [0.46, 0.1, 0.08],
        [0.1, 0.22, 0.4],
      ]),
      h = Math.min(2.5, K.top - 0.2),
      p = [
        B(0, 0, 0, 3.1, 0.22, 3.1, M.wood, c, { cyl: 1 }),
        B(0, 0.22, 0, 2.9, 0.03, 2.9, M.ply, [0.5, 0.42, 0.28], { cyl: 1 }),
        B(0, 0.22, 0, 0.6, h - 0.4, 0.6, M.plastic, CREAM, { cyl: 1 }),
        B(0, h - 0.3, 0, 3.2, 0.16, 3.2, M.wood, c, { cyl: 1 }),
        B(0, h - 0.14, 0, 2.2, 0.14, 2.2, M.wood, CREAM, { cyl: 1 }),
      ];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283;
      p.push(
        B(
          Math.sin(a) * 1.58,
          h - 0.25,
          Math.cos(a) * 1.58,
          0.07,
          0.07,
          0.07,
          K.q.p(0.75) ? M.glow : M.plastic,
          [1, 0.74, 0.36],
        ),
      );
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283 + 0.3,
        x = Math.sin(a) * 1.08,
        z = Math.cos(a) * 1.08,
        y = 0.62 + (i % 3) * 0.14,
        t = a + P / 2,
        k = K.q.pick([CREAM, [0.14, 0.12, 0.11], [0.42, 0.3, 0.2]]),
        f = [Math.sin(t), Math.cos(t)];
      p.push(
        B(x, 0.25, z, 0.035, h - 0.55, 0.035, M.metal, BRASS, { cyl: 1 }),
        ...[
          // body, neck and head, tail, and four legs at a gallop
          [
            [
              [-0.3, 0.12],
              [0, 0.1],
              [0.28, 0.14],
            ],
            [0.1, 0.12, 0.1],
            7,
          ],
          [
            [
              [0.24, 0.16],
              [0.38, 0.4],
              [0.43, 0.5],
              [0.58, 0.42],
            ],
            [0.085, 0.055, 0.06, 0.035],
            6,
          ],
          [
            [
              [-0.32, 0.17],
              [-0.46, 0.1],
              [-0.5, -0.12],
            ],
            [0.03, 0.035, 0.01],
            4,
          ],
          ...two.flatMap(g => [
            [
              [
                [0.24, 0.08, g * 0.06],
                [0.42, -0.05, g * 0.07],
                [0.34, -0.22, g * 0.07],
              ],
              [0.045, 0.03, 0.022],
              4,
            ],
            [
              [
                [-0.26, 0.08, g * 0.06],
                [-0.36, -0.1, g * 0.07],
                [-0.52, -0.16, g * 0.07],
              ],
              [0.05, 0.03, 0.022],
              4,
            ],
          ]),
        ].map(([L, r, m]) =>
          tube(
            L.map(([u, v, w = 0]) => [x + f[0] * u + f[1] * w, y + v, z + f[1] * u - f[0] * w]),
            r,
            M.plastic,
            k,
            m,
          ),
        ),
        B(x, y + 0.2, z, 0.2, 0.05, 0.24, M.plastic, c, { yaw: t }),
      );
    }
    K.put(p, { rad: 1.65 });
    K.quiet(0.4);
    for (const [a, b] of [
      [0, 1.8],
      [1.56, -0.9],
      [-1.56, -0.9],
    ])
      K.lamp(a, b, h - 0.3, [30, 19, 8]);
  },
  skylight(K) {
    // the one part of the roof that lets in something like a day, and what was planted under it
    const y = K.top,
      p = [
        B(0, 0, 0, 2.5, 0.42, 2.5, M.tile, [0.5, 0.48, 0.42], { cyl: 1 }),
        B(0, 0.4, 0, 2.25, 0.05, 2.25, M.carpet, [0.09, 0.075, 0.05], { cyl: 1 }),
      ];
    for (let j = 0; j < 3; j++) {
      const a0 = j * 2.1,
        x = Math.sin(a0) * 0.5,
        z = Math.cos(a0) * 0.5,
        h = (y - 0.9) * (1 - j * 0.17);
      p.push(
        tube(
          [
            [x, 0.4, z],
            [x * 1.1, h * 0.55, z * 1.2],
            [x * 1.5, h, z * 1.5],
          ],
          [0.085, 0.065, 0.05],
          M.wood,
          [0.27, 0.2, 0.14],
          6,
        ),
      );
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + j,
          l = K.q.r(0.6, 0.95);
        p.push(
          tube(
            [
              [x * 1.5, h, z * 1.5],
              [x * 1.5 + Math.sin(a) * l * 0.55, h + 0.24, z * 1.5 + Math.cos(a) * l * 0.55],
              [x * 1.5 + Math.sin(a) * l, h - K.q.r(0.1, 0.5), z * 1.5 + Math.cos(a) * l],
            ],
            [0.02, 0.05, 0.005],
            M.leaf,
            K.q.p(0.6) ? [0.1, 0.16, 0.06] : [0.24, 0.18, 0.08],
            4,
          ),
        );
      }
    }
    K.put(p, { rad: 1.35 });
    K.put(
      [
        B(0, y - 0.05, 0, 2.9, 0.04, 2.9, M.glow, [0.7, 0.84, 1]),
        ...[-1.45, -0.72, 0, 0.72, 1.45].flatMap(u => [
          B(u, y - 0.16, 0, 0.06, 0.16, 2.96, M.metal, DARK),
          B(0, y - 0.16, u, 2.96, 0.16, 0.06, M.metal, DARK),
        ]),
      ],
      { hang: 1, air: 1 },
    );
    K.quiet(0.4);
    for (const [a, b] of [
      [1.5, 1.5],
      [-1.5, 1.5],
      [0, -1.6],
    ])
      K.lamp(a, b, y - 0.3, [34, 42, 50]);
  },
  // ---- the street
  car(K) {
    // under a sheet, and whoever covered it left the lights on
    const c = [0.3, 0.3, 0.28];
    K.put(
      [
        B(0, 0.3, 0, 1.66, 0.5, 3.7, M.fabric, c),
        B(0, 0.8, -0.15, 1.5, 0.28, 2.2, M.fabric, c),
        B(0, 1.06, -0.2, 1.34, 0.22, 1.6, M.fabric, c),
        B(
          0,
          0.17,
          0,
          1.72,
          0.16,
          3.76,
          M.fabric,
          c.map(v => v * 0.8),
        ),
        ...two.flatMap(a => two.map(b => B(a * 0.72, 0, b * 1.2, 0.2, 0.56, 0.56, M.plastic, DARK))),
        ...two.map(a => B(a * 0.56, 0.46, 1.856, 0.3, 0.13, 0.02, M.glow, [1, 0.86, 0.56])),
        ...two.map(a => B(a * 0.6, 0.5, -1.856, 0.24, 0.1, 0.02, M.glow, [1, 0.07, 0.04])),
      ],
      { rad: 1.7 },
    );
    K.lamp(0, 2.3, 0.55, [60, 48, 28]);
    K.lamp(0, -2.15, 0.55, [38, 3.5, 2]);
  },
  phonebox(K) {
    const c = [0.3, 0.04, 0.035],
      p = [
        B(0, 0, 0, 0.96, 0.1, 0.96, M.metal, c),
        B(0, 2.12, 0, 1, 0.26, 1, M.metal, c),
        B(0, 2.38, 0, 0.8, 0.08, 0.8, M.metal, c),
      ];
    for (const a of two) for (const b of two) p.push(B(a * 0.43, 0.1, b * 0.43, 0.09, 2.02, 0.09, M.metal, c));
    for (let i = 0; i < 6; i++)
      for (const s of two) p.push(B(s * 0.44, 0.35 + i * 0.3, 0, 0.03, 0.03, 0.8, M.metal, c));
    for (let i = 0; i < 6; i++) p.push(B(0, 0.35 + i * 0.3, -0.44, 0.8, 0.03, 0.03, M.metal, c));
    for (let i = 0; i < 4; i++) p.push(B(i & 1 ? 0.502 : -0.502, 2.18, 0, 0.008, 0.14, 0.7, M.glow, [0.95, 0.9, 0.7]));
    p.push(
      B(0, 2.06, 0, 0.5, 0.05, 0.5, M.glow, [1, 0.92, 0.7]),
      B(0, 1.0, -0.36, 0.34, 0.5, 0.14, M.plastic, DARK),
      tube(
        [
          [-0.1, 1.15, -0.27],
          [-0.16, 0.8, -0.2],
          [-0.08, 0.5, -0.12],
        ],
        0.014,
        M.metal,
        STEEL,
        5,
      ),
      B(-0.08, 0.34, -0.12, 0.06, 0.2, 0.06, M.plastic, DARK),
    );
    K.put(p, { rad: 0.65 });
    K.lamp(0, 0.1, 1.95, [70, 62, 42], 0.16);
  },
  swings(K) {
    // two seats, and one of them is not hanging straight down
    const c = [0.3, 0.13, 0.09],
      p = [
        tube(
          [
            [-1.5, 2.15, 0],
            [1.5, 2.15, 0],
          ],
          0.045,
          M.metal,
          c,
          6,
        ),
      ];
    for (const s of two)
      for (const b of two)
        p.push(
          tube(
            [
              [s * 1.5, 2.15, 0],
              [s * 1.62, 0, b * 0.85],
            ],
            0.04,
            M.metal,
            c,
            6,
          ),
        );
    for (const [x, f] of [
      [-0.6, 0],
      [0.6, 0.62],
    ]) {
      const y = 0.48 + f * 0.14;
      for (const s of two)
        p.push(
          tube(
            [
              [x + s * 0.21, 2.12, 0],
              [x + s * 0.21, y, f],
            ],
            0.009,
            M.metal,
            STEEL,
            3,
          ),
        );
      p.push(B(x, y - 0.03, f, 0.46, 0.035, 0.2, M.ply, [0.28, 0.2, 0.13]));
    }
    for (const x of [-0.6, 0.6]) p.push(B(x, -0.005, 0, 0.6, 0.012, 1.1, M.concrete, [0.13, 0.1, 0.07]));
    K.put(p, { rad: 1.5 });
  },
  tent(K) {
    // put up on the grass by somebody small, with a torch left on in it
    K.put(
      [
        B(-0.36, 0.0, 0, 0.72, 0.04, 1.7, M.fabric, [0.5, 0.26, 0.08], { sh: 1.35 }),
        B(0.36, 0.0, 0, 0.72, 0.04, 1.7, M.fabric, [0.5, 0.26, 0.08], { sh: -1.35 }),
      ].map(t => ({ ...t, y: 0.48 })),
      { rad: 1.0 },
    );
    K.put([ghost(0, 0, 0, 0.5, 0.6, 1.5), B(0, 0.02, 0.2, 0.12, 0.1, 0.12, M.glow, [1, 0.8, 0.5])], { rad: 0.9 });
    for (const g of two) K.lamp(0, g * 1.1, 0.35, [44, 28, 12]);
  },
  shelter(K) {
    // where you would wait for a bus
    K.put(
      [
        ...two.flatMap(s => two.map(g => B(s * 1.15, 0, g * 0.45, 0.07, 2.2, 0.07, M.metal, DARK))),
        B(0, 2.2, 0, 2.5, 0.08, 1.15, M.metal, [0.16, 0.18, 0.18]),
        B(0, 2.16, 0, 2.1, 0.04, 0.16, M.glow, [0.85, 0.95, 0.9]),
        B(0, 0.46, -0.26, 1.6, 0.05, 0.3, M.ply, [0.3, 0.2, 0.13]),
        ...two.map(s => B(s * 0.6, 0, -0.26, 0.05, 0.46, 0.24, M.metal, DARK)),
        B(1.15, 0.45, 0, 0.05, 1.4, 0.8, M.metal, DARK),
        B(1.118, 0.5, 0, 0.012, 1.3, 0.7, M.glow, [0.62, 0.5, 0.34]),
        B(0, 1.05, -0.45, 2.2, 0.04, 0.03, M.metal, DARK),
      ],
      { rad: 1.2 },
    );
    K.lamp(0, 0, 2.05, [62, 70, 62]);
    K.lamp(0.85, 0, 1.15, [13, 10, 6]);
  },
  picnic(K) {
    // laid for four, a while ago, with a lantern on it
    const w = [0.3, 0.21, 0.14],
      p = [
        B(0, 0.72, 0, 1.8, 0.05, 0.8, M.wood, w),
        ...two.map(s => B(0, 0.42, s * 0.72, 1.8, 0.05, 0.28, M.wood, w)),
        ...two.map(s => B(s * 0.65, 0, 0, 0.09, 0.72, 0.1, M.wood, w)),
        ...two.map(s => B(s * 0.65, 0.34, 0, 0.09, 0.08, 1.6, M.wood, w)),
        ...two.flatMap(a => two.map(b => B(a * 0.65, 0, b * 0.7, 0.09, 0.36, 0.09, M.wood, w))),
        B(0.1, 0.77, 0, 0.13, 0.03, 0.13, M.metal, DARK, { cyl: 1 }),
        B(0.1, 0.8, 0, 0.1, 0.16, 0.1, M.glow, AMBER, { cyl: 1 }),
        B(0.1, 0.96, 0, 0.14, 0.04, 0.14, M.metal, DARK, { cyl: 1 }),
      ];
    for (const a of two)
      for (const b of two)
        p.push(
          B(a * 0.5, 0.77, b * 0.24, 0.22, 0.014, 0.22, M.tile, [0.7, 0.7, 0.66], { cyl: 1 }),
          B(a * 0.5 + 0.17, 0.77, b * 0.2, 0.06, 0.1, 0.06, M.plastic, [0.4, 0.1, 0.08], { cyl: 1 }),
        );
    K.put(p, { rad: 1.1 });
    K.lamp(0.1, 0, 1.12, [46, 29, 12]);
  },
  pool(K) {
    // blown up, filled, and nobody has let it down
    const ring = y =>
        Array.from({ length: 15 }, (_, i) => [Math.sin(i * 0.4488) * 1.05, y, Math.cos(i * 0.4488) * 1.05]),
      duck = [0.62, 0.5, 0.1];
    K.put(
      [
        B(0, 0, 0, 2, 0.28, 2, M.lino, [0.03, 0.06, 0.08], { cyl: 1 }),
        tube(ring(0.1), 0.11, M.plastic, [0.1, 0.28, 0.44], 6),
        tube(ring(0.29), 0.11, M.plastic, [0.5, 0.42, 0.12], 6),
        B(0.35, 0.28, 0.2, 0.16, 0.09, 0.22, M.plastic, duck, { yaw: 0.6 }),
        B(0.4, 0.36, 0.27, 0.1, 0.1, 0.1, M.plastic, duck, { yaw: 0.6 }),
      ],
      { rad: 1.2 },
    );
  },
  slide(K) {
    const c = [0.44, 0.09, 0.07],
      way = [
        [1.5, -0.25],
        [0.38, 1.05],
        [0.29, 1.5],
      ];
    K.put(
      [
        ...two.flatMap(s => [
          tube(
            [
              [s * 0.27, 0, -1.25],
              [s * 0.27, 1.5, -0.72],
              [s * 0.27, 2.15, -0.66],
              [s * 0.27, 2.05, -0.35],
              [s * 0.27, 1.5, -0.2],
            ],
            0.026,
            M.metal,
            STEEL,
            5,
          ),
          tube(
            [
              [s * 0.27, 1.5, -0.25],
              [s * 0.27, 0, -0.25],
            ],
            0.03,
            M.metal,
            STEEL,
            5,
          ),
          tube(
            [
              [s * 0.2, 0.3, 1.4],
              [s * 0.2, 0, 1.4],
            ],
            0.025,
            M.metal,
            STEEL,
            4,
          ),
          tube(
            way.map(([y, z]) => [s * 0.25, y + 0.09, z]),
            0.035,
            M.metal,
            c,
            5,
          ),
        ]),
        ...[0.3, 0.6, 0.9, 1.2].map(y => B(0, y, -1.25 + y * 0.353, 0.54, 0.03, 0.09, M.metal, STEEL)),
        B(0, 1.5, -0.48, 0.56, 0.03, 0.5, M.metal, STEEL),
        ...[0, 1].map(i => {
          const [a, b] = [way[i], way[i + 1]];
          // the long way of the part is turned to run down the slide
          return B(0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, b[1] - a[1], 0.025, 0.5, M.metal, c, {
            yaw: -P / 2,
            sh: (b[0] - a[0]) / (b[1] - a[1]),
          });
        }),
        ghost(0, 0, 0.1, 0.5, 0.9, 1.9),
      ],
      { rad: 1.5 },
    );
  },
  // ---- under everything
  boiler(K) {
    const y = Math.min(1.9, K.top - 0.35),
      c = K.q.pick([
        [0.25, 0.12, 0.08],
        [0.16, 0.22, 0.2],
      ]),
      p = [
        B(0, 0, 0, 1.5, 0.14, 1.5, M.concrete, [0.27, 0.27, 0.26]),
        B(0, 0.14, 0, 1.15, y - 0.14, 1.15, M.metal, c, { cyl: 1 }),
        ...[0.4, 1.0, 1.6].map(h => B(0, h, 0, 1.2, 0.06, 1.2, M.metal, DARK, { cyl: 1 })),
        B(0, y, 0, 0.3, K.top - y + 0.01, 0.3, M.metal, c, { cyl: 1 }),
        B(0, 0.55, 0.57, 0.5, 0.36, 0.08, M.metal, DARK),
        ...[0, 1, 2].map(i => B(0, 0.6 + i * 0.1, 0.614, 0.38, 0.035, 0.01, M.glow, [1, 0.4, 0.1])),
        tube(
          [
            [0.55, 1.3, 0],
            [0.95, 1.3, 0],
            [0.95, 1.5, 0],
            [0.95, K.top, 0],
          ],
          0.06,
          M.metal,
          [0.34, 0.2, 0.12],
          7,
        ),
        tube(
          [
            [-0.55, 0.9, 0.1],
            [-0.9, 0.9, 0.1],
            [-0.9, K.top, 0.1],
          ],
          0.045,
          M.metal,
          STEEL,
          6,
        ),
      ];
    K.put(p, { rad: 0.95 });
    K.quiet(0.4);
    K.lamp(0, 0.95, 0.75, [46, 18, 5], 0.2);
  },
};
// what there is in each, in the order they come round. Twice in the list is twice as often
const WHAT = {
  classic: ['arches', 'window', 'stairs', 'pillars', 'fallen'],
  office: ['cubicles', 'fallen', 'paper', 'cubicles', 'servers'],
  hotel: ['settee', 'chandelier', 'reception', 'settee', 'piano'],
  home: ['hearth', 'bed', 'tree', 'hearth', 'window'],
  archive: ['stacks', 'index', 'domino'],
  warren: ['ward', 'lockers', 'projector'],
  shaft: ['hook', 'core', 'slot'],
  blank: ['monolith', 'grove', 'cube', 'arches', 'window', 'stairs', 'bed'],
  basement: ['boiler', 'core', 'lockers'],
  market: ['skylight', 'vending', 'ride'],
  road: ['car', 'phonebox', 'shelter'],
  yard: ['swings', 'tent', 'picnic', 'pool', 'slide'],
};
const WIDE = {
  arches: 1.45,
  stairs: 1.45,
  pillars: 1.3,
  window: 1.3,
  cubicles: 1.85,
  fallen: 1,
  servers: 1.15,
  paper: 1,
  settee: 1.15,
  chandelier: 1,
  piano: 1.15,
  reception: 1.4,
  hearth: 1,
  tree: 0.85,
  bed: 1.1,
  stacks: 1.35,
  domino: 1.65,
  index: 0.9,
  ward: 1.45,
  projector: 1.45,
  lockers: 1.3,
  hook: 0.8,
  core: 1.1,
  slot: 1,
  monolith: 0.7,
  grove: 1,
  cube: 0.95,
  boiler: 0.95,
  vending: 1.45,
  ride: 1.65,
  skylight: 1.3,
  car: 0.95,
  phonebox: 0.65,
  swings: 1.65,
  tent: 1,
  shelter: 1.2,
  picnic: 1.15,
  pool: 1.2,
  slide: 1.5,
}; // how much floor it takes

const plain = R =>
  !(R.camp || R.lab || R.way || R.air || R.pit || R.fp || R.cx || R.cz || R.wrong === 'up' || R.odd === 'low');
export function landmark(R, { add, kept, keep }) {
  if (!plain(R) || R.h < 2.3 || R.wid < 2.9 || R.panes) return;
  const L = WHAT[R.D === 'hood' ? R.role : R.D];
  if (!L) return;
  const first = sitesIn(R),
    q = rng(hash(R.rs, 2990)),
    wide = R.area > 70 && R.D !== 'market' && R.D !== 'hood';
  for (const s of first) place(R, L, s, 24, add, kept, keep);
  // a really big one always has something in it, if there is anywhere at all for it to stand
  for (let t = 0; wide && !R.show && t < 40; t++)
    place(
      R,
      L,
      {
        x: q.r(R.x0, R.x1),
        z: q.r(R.z0, R.z1),
        h: hash(R.rs, 2991, t),
        turn: Math.floor(R.x / 11) + 2 * Math.floor(R.z / 11),
      },
      1,
      add,
      kept,
      keep,
    );
}
function place(R, L, s, tries, add, kept, keep) {
  // they take turns, so the next one along is never the same again. If the first has no room, another might
  const q = rng(s.h),
    n = L.length;
  for (let i = 0; i < Math.min(3, n); i++) {
    const k = L[(((s.turn + i * 2) % n) + n) % n],
      rad = WIDE[k],
      far = k === 'car' ? [-1.05, 0, 1.05] : [0]; // a car is a good deal longer than it is wide, and is left along the road
    for (let t = 0; t < tries; t++) {
      const f = Math.min(1, t / 12) * (R.area > 90 ? 0.4 : 1),
        x = s.x + (R.x - s.x) * f + (t > 12 ? q.r(-1.2, 1.2) : 0),
        z = s.z + (R.z - s.z) * f + (t > 12 ? q.r(-1.2, 1.2) : 0);
      if (!far.every(d => room(R, kept, x + R.ux * d, z + R.uz * d, rad))) continue;
      stand(R, k, x, z, q, add);
      keep?.push({ x, z, c: 1, s: 0, hx: rad * 0.8, hz: rad * 0.8 });
      return;
    }
  }
}
function stand(R, k, x, z, q, add) {
  // it faces the way the place is longest, squared up with the walls, because somebody did put it there
  const yaw =
      Math.atan2(R.ux, R.uz) +
      (q.p(0.5) ? P : 0) +
      (['monolith', 'cube', 'piano', 'chandelier'].includes(k) ? q.r(-0.5, 0.5) : 0),
    c = Math.cos(yaw),
    s = Math.sin(yaw),
    W = (a, b) => [x + a * c + b * s, z - a * s + b * c],
    inR = (a, b, m) => R.edges.every(e => (a - e.ax) * e.nx + (b - e.az) * e.nz > m),
    lamp = (a, b, h, L, hl = 0.16) => {
      const [i, j] = W(a, b);
      if (inR(i, j, 0.1))
        R.lights.push({
          x: i,
          y: R.lo + h,
          z: j,
          pt: 1,
          ux: 1,
          uz: 0,
          hl,
          hw: hl,
          v: 1,
          L: L.map(v => (v * 0.0256) / (hl * hl)),
        });
    },
    put = (p, o = {}, a = 0, b = 0) => {
      const [i, j] = W(a, b);
      return struct(R, i, R.lo, j, yaw, p, o);
    };
  R.show = k;
  R.site = [x, z];
  BUILD[k]({
    R,
    q,
    wm: R.wm,
    wall: R.wall,
    trim: R.D === 'classic' ? [0.7, 0.65, 0.46] : CREAM,
    top: R.h,
    put,
    lamp,
    add: (n, a, b, t, o = {}) => {
      const [i, j] = W(a, b);
      if (inR(i, j, 0.45) && R.opens.every(o => !o.pass || Math.hypot(o.x - i, o.z - j) > 1 + (o.leaf ? 0.3 : 0)))
        add(n, i, j, yaw + t, { rad: 0.3, v: q.i(0, 97), ...o });
    },
    // nothing walks up it or into it, whatever shape it looks
    solid: (hx, hz) => R.block.push([x, z, c, s, hx, hz, R.lo, R.lo + R.h, 0]),
    quiet: k => {
      // only the lamps near it: in a big place the rest of them carry on
      for (const l of R.lights)
        if (!l.pt && Math.hypot(l.x - x, l.z - z) < 7) {
          l.L = l.L.map(v => v * k);
          l.q = (l.q ?? 1) * k;
        }
    },
    pendant: (h, c, L) => {
      put(
        [
          B(0, h + 0.16, 0, 0.02, Math.max(0.05, R.h - h - 0.16), 0.02, M.metal, DARK),
          B(0, h, 0, 0.46, 0.16, 0.46, M.metal, c, { cyl: 1 }),
          B(0, h - 0.03, 0, 0.2, 0.05, 0.2, M.glow, [0.95, 0.78, 0.5], { cyl: 1 }),
        ],
        { hang: 1, air: 1 },
      );
      lamp(0, 0, h - 0.1, L);
    },
  });
}

// ---- the light over the whole length of a place: pools and the dark between them, and here and there a wing where the tubes have gone another colour
const DEEP = {
  classic: 0.5,
  office: 0.5,
  hotel: 0.35,
  home: 0.3,
  archive: 0.6,
  warren: 0.6,
  shaft: 0.6,
  blank: 0.5,
  basement: 0.5,
  market: 0.35,
};
const TINT = {
  classic: [
    [1, 0.8, 0.52],
    [0.8, 1, 0.72],
  ],
  office: [
    [1, 0.74, 0.45],
    [0.66, 0.9, 1.12],
  ],
  archive: [
    [1, 0.72, 0.42],
    [0.8, 1, 0.84],
  ],
  warren: [
    [1, 0.86, 0.62],
    [0.7, 1, 1.1],
  ],
  shaft: [
    [1.1, 0.6, 0.28],
    [0.7, 0.95, 1.15],
  ],
  blank: [
    [1, 0.8, 0.66],
    [0.72, 0.9, 1.15],
  ],
  basement: [
    [1, 0.62, 0.32],
    [0.72, 1, 0.8],
  ],
};
export function swell(R) {
  const d = DEEP[R.D];
  if (!d || R.camp || R.lab || R.way || R.panes) return;
  const k = 2950 + (R.lev || 0) * 7,
    t = noise(R.x / 34, R.z / 34, k + 1),
    T = TINT[R.D]?.[t < 0.5 ? 0 : 1],
    far = T ? Math.max(0, Math.min(1, (Math.abs(t - 0.5) - 0.17) * 7)) : 0; // most of it stays the colour it was
  const each = l => {
    if (l.pt || !l.v) return l;
    const n = noise(l.x / 6.5, l.z / 6.5, k),
      s = Math.max(0, Math.min(1, (n - 0.28) / 0.44)),
      g = 1 - d + s * s * (3 - 2 * s) * d * 1.95;
    return { ...l, q: g, L: l.L.map((v, i) => v * g * (T ? 1 + (T[i] - 1) * far : 1)) };
  };
  R.lights = R.lights.map(each);
  if (R.sup) R.sup = R.sup.map(each);
}

// ---- what the walls of each are like between one door and the next. Flat against the wall, so nobody has to walk round it
export function walls(R) {
  if (!plain(R) || R.h < 2.3 || R.panes) return;
  const q = rng(hash(R.rs, 2961)),
    lane = R.kind === 'corridor' || R.role === 'hall',
    wing = hash(R.dh, 2962),
    E = R.edges.filter(e => e.t !== 0 && e.len > 1.6),
    h = R.h;
  let n = 0;
  const on = (step, w, y0, y1, p, most, fn) => {
    for (const e of E)
      along(
        R,
        e,
        step,
        w,
        y0,
        y1,
        (x, z, yaw) => {
          if (
            n < most &&
            q.p(p) &&
            !R.props.some(o => !o.hang && Math.hypot(o.x - x, o.z - z) < w / 2 + (o.rad || 0.3) + 0.12)
          ) {
            n++;
            fn(x, z, yaw, e);
          }
        },
        0.2,
      );
  };
  const shine = (x, z, yaw, y, L, d = 0.3) =>
    R.lights.push({
      x: x + Math.sin(yaw) * d,
      z: z + Math.cos(yaw) * d,
      y: R.lo + y,
      pt: 1,
      ux: 1,
      uz: 0,
      hl: 0.2,
      hw: 0.2,
      v: 1,
      L,
    });
  const at = (x, z, yaw, y, p) => struct(R, x, R.lo + y, z, yaw, p, { hang: 1 });
  if (R.D === 'shaft' && R.wid > 1.75 && (lane ? wing % 2 : 1)) {
    // ribs, from the floor to the roof
    const c = R.wall.map(v => v * 0.8);
    on(2.6, 0.36, 0, h, 1, 8, (x, z, yaw) =>
      at(x, z, yaw, 0, [
        B(0, -0.02, 0.07, 0.32, h + 0.03, 0.16, M.concrete, c),
        B(0, h - 0.5, 0.13, 0.32, 0.5, 0.28, M.concrete, c),
      ]),
    );
  } else if (R.D === 'hotel' && lane && R.wid > 1.45) {
    // pilasters, so that a long one is measured out and you can see how far it goes
    const w = R.wallB || OAK;
    on(3.1, 0.24, 0, h, 1, 8, (x, z, yaw) =>
      at(x, z, yaw, 0, [
        B(0, 0, 0.035, 0.2, h, 0.07, M.wood, w),
        B(0, h - 0.16, 0.06, 0.28, 0.16, 0.13, M.wood, w),
        B(0, 0, 0.05, 0.25, 0.16, 0.1, M.wood, w),
      ]),
    );
  } else if (R.D === 'classic' && lane && R.wid > 1.45 && wing % 3 === 0) {
    // the same in paper, in the wings where the halls were meant to look like something
    on(2.7, 0.3, 0, h, 1, 8, (x, z, yaw) =>
      at(x, z, yaw, 0, [B(0, -0.02, 0.045, 0.26, h + 0.03, 0.09, R.wm, R.wall, { big: 1 })]),
    );
  } else if ((R.D === 'warren' || R.D === 'office' || R.D === 'archive') && (lane || q.p(0.3))) {
    // small windows up under the ceiling, and the light is on in there
    const c = R.D === 'warren' ? [0.5, 0.72, 0.5] : R.D === 'archive' ? [0.95, 0.72, 0.4] : [0.58, 0.74, 0.8],
      y = Math.min(h - 0.46, 2.12);
    if (y > 1.84 && wing % 3)
      on(3.4, 1.1, y, y + 0.36, 0.34, 2, (x, z, yaw) => {
        at(x, z, yaw, y, [
          B(0, 0, 0.012, 1.02, 0.36, 0.024, M.metal, DARK),
          ...[-0.25, 0.25].map(u => B(u, 0.035, 0.022, 0.46, 0.29, 0.012, M.glow, c)),
        ]);
        shine(
          x,
          z,
          yaw,
          y + 0.15,
          c.map(v => v * 13),
        );
      });
  } else if (R.D === 'home' && !lane && R.area > 11) {
    // curtains, and evening behind them
    const c = q.pick([
        [0.4, 0.2, 0.14],
        [0.24, 0.27, 0.2],
        [0.42, 0.37, 0.27],
      ]),
      s = q.pick([
        [0.26, 0.34, 0.5],
        [0.66, 0.3, 0.13],
        [0.2, 0.26, 0.42],
      ]);
    on(2.8, 1.5, 0.8, 2.1, 0.3, 1, (x, z, yaw) => {
      at(x, z, yaw, 0, [
        B(0, 0.85, 0.02, 1.0, 1.2, 0.04, M.paint, WHITE),
        B(0, 0.91, 0.043, 0.88, 1.08, 0.008, M.glow, s),
        B(0, 0.91, 0.052, 0.035, 1.08, 0.02, M.paint, WHITE),
        B(0, 1.42, 0.052, 0.88, 0.035, 0.02, M.paint, WHITE),
        B(0, 2.1, 0.08, 1.6, 0.03, 0.03, M.metal, BRASS),
        ...two.flatMap(g =>
          [0, 1, 2].map(i => B(g * (0.72 - i * 0.12), 0.25, 0.07 + (i & 1) * 0.03, 0.125, 1.85, 0.05, M.fabric, c)),
        ),
      ]);
      shine(
        x,
        z,
        yaw,
        1.4,
        s.map(v => v * 22),
      );
    });
  } else if (R.D === 'classic' && !lane && q.p(0.16)) {
    // where a door was, and has been papered over
    on(3, 1.15, 0, 2.1, 0.5, 1, (x, z, yaw) =>
      at(x, z, yaw, 0, frame(0.92, 2.04, 0.05, M.paint, [0.7, 0.65, 0.46], 0.02)),
    );
  } else if (R.D === 'basement' && h > 2.3 && E.length > 1 && !R.over?.length) {
    // pipes across the ceiling from one side to the other
    const a = Math.atan2(R.ux, R.uz),
      w = R.wid - 0.3;
    if (q.p(0.6) && R.inner.length === 4)
      for (let i = 0; i < q.i(1, 3); i++) {
        const s = q.r(-0.35, 0.35) * R.len,
          x = R.x + R.ux * s,
          z = R.z + R.uz * s,
          d = q.r(0.07, 0.2);
        if (R.lights.every(l => Math.hypot(l.x - x, l.z - z) > 0.8))
          struct(
            R,
            x,
            R.lo + h - 0.3,
            z,
            a,
            [B(0, 0, 0, w, d, d, M.metal, q.pick([[0.3, 0.2, 0.15], STEEL, [0.2, 0.27, 0.25]]))],
            { hang: 1, air: 1 },
          );
      }
  }
  if ((R.D === 'hotel' || R.D === 'home') && lane && R.wid > 1.3 && R.len > 2.5 && R.inner.length === 4) {
    // a strip of carpet down the middle, as far as the next corner
    if (wing % 4 && !R.lv && !R.holes.length && !R.foot.length && !R.ramps.length) {
      const c = [
          [0.24, 0.06, 0.055],
          [0.07, 0.13, 0.12],
          [0.25, 0.17, 0.07],
        ][wing % 3],
        w = Math.min(1.1, R.wid * 0.5);
      struct(
        R,
        R.x,
        R.lo,
        R.z,
        Math.atan2(R.ux, R.uz),
        [
          B(
            0,
            0,
            0,
            w,
            0.008,
            R.len - 0.06,
            M.fabric,
            c.map(v => v * 1.7 + 0.03),
          ),
          B(0, 0.001, 0, w - 0.14, 0.01, R.len - 0.06, M.fabric, c),
        ],
        { hang: 1 },
      );
    }
  }
}
