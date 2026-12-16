// Target positions for the particle cloud, one Float32Array (x, y, z per point) per shape.
// Every shape has the same point count, so point i simply travels from shape to shape.

const TAU = Math.PI * 2;

// Standard normal sample (Box-Muller).
function gauss() {
  let u = 0;
  while (u === 0) u = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * Math.random());
}

// 0. Hero: an even sphere, the "embedding space".
function sphere(out, n) {
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = i * golden;
    const R = 2.7 + (Math.random() - 0.5) * 0.12;
    out.set([Math.cos(a) * r * R, y * R, Math.sin(a) * r * R], i * 3);
  }
}

// 1. AI Focus: three clusters, one per focus area (RAG, NLP & RecSys, Computer Vision).
function clusters(out, n) {
  const centers = [[-3.4, 0.2, 0], [0, -0.3, -0.6], [3.4, 0.2, 0]];
  for (let i = 0; i < n; i++) {
    const c = centers[i % 3];
    const s = 0.62;
    out.set([c[0] + gauss() * s, c[1] + gauss() * s, c[2] + gauss() * s], i * 3);
  }
}

// 2. Skills: a double helix lying across the screen, with rungs between the strands.
function helix(out, n) {
  const len = 9;
  const turns = 2.5;
  const R = 1.25;
  for (let i = 0; i < n; i++) {
    const kind = i % 10; // 0-3 strand A, 4-7 strand B, 8-9 rung
    const u = Math.random();
    const x = (u - 0.5) * len;
    const a = u * turns * TAU;
    const jitter = () => (Math.random() - 0.5) * 0.12;
    if (kind < 8) {
      const off = kind < 4 ? 0 : Math.PI;
      out.set([x + jitter(), Math.cos(a + off) * R + jitter(), Math.sin(a + off) * R + jitter()], i * 3);
    } else {
      // Rungs only at regular steps along the helix.
      const step = Math.round(u * 28) / 28;
      const sa = step * turns * TAU;
      const t = Math.random() * 2 - 1;
      out.set([(step - 0.5) * len, Math.cos(sa) * R * t, Math.sin(sa) * R * t], i * 3);
    }
  }
}

// 3. Projects: a three-armed spiral galaxy, tilted toward the viewer.
function galaxy(out, n) {
  const arms = 3;
  const tilt = 1.05;
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  for (let i = 0; i < n; i++) {
    const r = Math.pow(Math.random(), 0.7) * 4.6;
    const arm = ((i % arms) / arms) * TAU;
    const a = arm + r * 0.95;
    const spread = 0.12 + r * 0.09;
    const x = Math.cos(a) * r + gauss() * spread;
    const z = Math.sin(a) * r + gauss() * spread;
    const y = gauss() * (0.08 + 0.25 * Math.exp(-r));
    // Rotate around the x axis by `tilt`.
    out.set([x, y * ct - z * st, y * st + z * ct], i * 3);
  }
}

// 4. Contact: a glowing ring (a portal) around a dense core.
function portal(out, n) {
  for (let i = 0; i < n; i++) {
    if (i % 10 < 7) {
      const a = Math.random() * TAU;
      const R = 2.4 + gauss() * 0.07;
      out.set([Math.cos(a) * R, Math.sin(a) * R, gauss() * 0.07], i * 3);
    } else {
      const s = 0.35;
      out.set([gauss() * s, gauss() * s, gauss() * s], i * 3);
    }
  }
}

export function buildShapes(n) {
  return [sphere, clusters, helix, galaxy, portal].map((fn) => {
    const out = new Float32Array(n * 3);
    fn(out, n);
    return out;
  });
}
