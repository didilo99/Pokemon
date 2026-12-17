// ==========================================================================
// [SECCIÓN: MÓDULO PACK-CONDITION]
// Lógica JavaScript para 'pack-condition' (datos, eventos y renderizado en el DOM).
// ==========================================================================

/**
 * Pack Simulator - Physical Condition System
 * Independent of card rarity. Deterministic seeded procedural physical wear.
 */
window.PackCondition = (() => {
  const CONDITIONS = [
    {
      id: "mint",
      label: "Mint / Perfecta",
      shortLabel: "MT",
      multiplier: 1.0,
      probability: 0.1,
      cssClass: "cond-mint",
      badgeClass: "bg-success",
      description: "Sin imperfecciones visibles, esquinas y bordes impecables.",
    },
    {
      id: "near_mint",
      label: "Near Mint",
      shortLabel: "NM",
      multiplier: 0.95,
      probability: 0.395,
      cssClass: "cond-nm",
      badgeClass: "bg-primary",
      description: "Desgaste mínimo casi imperceptible en algún borde.",
    },
    {
      id: "excellent",
      label: "Excellent",
      shortLabel: "EX",
      multiplier: 0.85,
      probability: 0.2,
      cssClass: "cond-ex",
      badgeClass: "bg-info text-dark",
      description:
        "Ligeros arañazos superficiales o leve blanqueamiento en esquinas.",
    },
    {
      id: "good",
      label: "Good",
      shortLabel: "GD",
      multiplier: 0.7,
      probability: 0.11,
      cssClass: "cond-good",
      badgeClass: "bg-warning text-dark",
      description: "Bordes desgastados y marcas visibles en la superficie.",
    },
    {
      id: "light_played",
      label: "Light Played",
      shortLabel: "LP",
      multiplier: 0.6,
      probability: 0.07,
      cssClass: "cond-lp",
      badgeClass: "bg-warning text-dark",
      description:
        "Desgaste moderado en bordes, marcas de uso y leve pérdida de brillo.",
    },
    {
      id: "played",
      label: "Played",
      shortLabel: "PL",
      multiplier: 0.45,
      probability: 0.05,
      cssClass: "cond-played",
      badgeClass: "bg-orange",
      description: "Desgaste notable, arañazos y dobleces leves por uso.",
    },
    {
      id: "heavy_played",
      label: "Heavy Played",
      shortLabel: "HP",
      multiplier: 0.3,
      probability: 0.035,
      cssClass: "cond-hp",
      badgeClass: "bg-orange",
      description:
        "Muy jugada: pliegues marcados, manchas oscuras y esquinas peladas.",
    },
    {
      id: "poor",
      label: "Poor / Dañada",
      shortLabel: "PO",
      multiplier: 0.18,
      probability: 0.02,
      cssClass: "cond-poor",
      badgeClass: "bg-danger",
      description:
        "Daños severos, esquinas dobladas, humedad y superficie muy deteriorada.",
    },
    {
      id: "destroyed",
      label: "Destrozada",
      shortLabel: "DMG",
      multiplier: 0.05,
      probability: 0.012,
      cssClass: "cond-destroyed",
      badgeClass: "bg-dark text-danger border border-danger",
      description:
        "Carta destrozada: le faltan trozos, tiene rasgaduras, pliegues y manchas graves.",
    },
    {
      id: "worthless",
      label: "Inservible (0%)",
      shortLabel: "0%",
      multiplier: 0.0,
      probability: 0.008,
      cssClass: "cond-worthless",
      badgeClass: "bg-black text-danger border border-danger",
      description:
        "Carta completamente inservible: partida, quemada o irreconocible. Valor 0%.",
    },
  ];

  // Base intensities per condition across 10 physical axes
  const WEAR_PROFILES = {
    mint: {
      corners: 0,
      edges: 0,
      scratches: 0,
      creases: 0,
      stains: 0,
      rounding: 0,
      peel: 0,
      glossLoss: 0,
      tears: 0,
      warp: 0,
    },
    near_mint: {
      corners: 0.14,
      edges: 0.08,
      scratches: 0.08,
      creases: 0,
      stains: 0,
      rounding: 0.05,
      peel: 0,
      glossLoss: 0.04,
      tears: 0,
      warp: 0,
    },
    excellent: {
      corners: 0.28,
      edges: 0.22,
      scratches: 0.24,
      creases: 0.05,
      stains: 0.04,
      rounding: 0.12,
      peel: 0,
      glossLoss: 0.12,
      tears: 0,
      warp: 0,
    },
    good: {
      corners: 0.44,
      edges: 0.4,
      scratches: 0.4,
      creases: 0.16,
      stains: 0.16,
      rounding: 0.24,
      peel: 0.08,
      glossLoss: 0.22,
      tears: 0,
      warp: 0,
    },
    light_played: {
      corners: 0.58,
      edges: 0.54,
      scratches: 0.56,
      creases: 0.3,
      stains: 0.26,
      rounding: 0.38,
      peel: 0.18,
      glossLoss: 0.36,
      tears: 0.04,
      warp: 0.05,
    },
    played: {
      corners: 0.72,
      edges: 0.68,
      scratches: 0.7,
      creases: 0.5,
      stains: 0.42,
      rounding: 0.52,
      peel: 0.32,
      glossLoss: 0.5,
      tears: 0.12,
      warp: 0.15,
    },
    heavy_played: {
      corners: 0.85,
      edges: 0.84,
      scratches: 0.84,
      creases: 0.72,
      stains: 0.64,
      rounding: 0.7,
      peel: 0.55,
      glossLoss: 0.68,
      tears: 0.3,
      warp: 0.35,
    },
    poor: {
      corners: 0.94,
      edges: 0.92,
      scratches: 0.92,
      creases: 0.88,
      stains: 0.82,
      rounding: 0.86,
      peel: 0.78,
      glossLoss: 0.84,
      tears: 0.58,
      warp: 0.6,
    },
    destroyed: {
      corners: 1.0,
      edges: 1.0,
      scratches: 0.96,
      creases: 0.96,
      stains: 0.9,
      rounding: 0.94,
      peel: 0.94,
      glossLoss: 0.94,
      tears: 0.9,
      warp: 0.85,
    },
    worthless: {
      corners: 1.0,
      edges: 1.0,
      scratches: 1.0,
      creases: 1.0,
      stains: 1.0,
      rounding: 1.0,
      peel: 1.0,
      glossLoss: 1.0,
      tears: 1.0,
      warp: 1.0,
    },
  };

  // Procedural archetypes for natural asymmetric combinations
  const ARCHETYPES = [
    { name: "balanced", mods: {} },
    { name: "corner_wreck", mods: { corners: 1.3, rounding: 1.25, scratches: 0.75 } },
    { name: "surface_scratched", mods: { scratches: 1.35, glossLoss: 1.3, edges: 0.7 } },
    { name: "water_damaged", mods: { stains: 1.35, warp: 1.3, scratches: 0.75 } },
    { name: "creased_bent", mods: { creases: 1.35, warp: 1.25, stains: 0.7 } },
    { name: "edge_chewed", mods: { edges: 1.35, peel: 1.25, creases: 0.75 } },
    { name: "torn_impact", mods: { tears: 1.35, peel: 1.25, stains: 0.8 } },
  ];

  // Deterministic PRNG (Mulberry32)
  function createRng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const f = (n) => Number(n).toFixed(2);

  function encodeSvgDataUri(svg) {
    return `url('data:image/svg+xml,${encodeURIComponent(svg.replace(/\s+/g, " ").trim())}')`;
  }

  /**
   * Generates organic jagged tears and interior holes for destroyed / worthless cards.
   */
  function generateTearClip(conditionId, rng) {
    if (conditionId !== "destroyed" && conditionId !== "worthless") {
      return "";
    }
    const rand = (min, max) => rng() * (max - min) + min;
    const randInt = (min, max) => Math.floor(rand(min, max + 1));
    const isWorthless = conditionId === "worthless";
    const pts = [];

    const all = ["top", "right", "bottom", "left"];
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [all[i], all[j]] = [all[j], all[i]];
    }
    const tornSides = new Set(all.slice(0, isWorthless ? randInt(3, 4) : randInt(2, 3)));

    // Top edge
    pts.push([0, 0]);
    if (tornSides.has("top")) {
      const startX = rand(8, 48);
      const span = isWorthless ? rand(30, 48) : rand(20, 34);
      const depth = isWorthless ? rand(16, 32) : rand(10, 22);
      const steps = randInt(9, 14);
      pts.push([startX, 0]);
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const env = Math.sin(t * Math.PI);
        pts.push([
          startX + span * t + rand(-1.5, 1.5),
          depth * env * rand(0.45, 1.2),
        ]);
      }
      pts.push([Math.min(96, startX + span), 0]);
    }
    pts.push([100, 0]);

    // Right edge
    if (tornSides.has("right")) {
      const startY = rand(10, 52);
      const span = isWorthless ? rand(28, 44) : rand(18, 32);
      const depth = isWorthless ? rand(14, 28) : rand(9, 18);
      const steps = randInt(12, 18);
      pts.push([100, startY]);
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const env = Math.sin(t * Math.PI);
        pts.push([
          100 - depth * env * rand(0.45, 1.15),
          startY + span * t + rand(-1.2, 1.2),
        ]);
      }
      pts.push([100, Math.min(96, startY + span)]);
    }
    pts.push([100, 100]);

    // Bottom edge
    if (tornSides.has("bottom")) {
      const startX = rand(48, 92);
      const span = isWorthless ? rand(28, 44) : rand(18, 32);
      const depth = isWorthless ? rand(14, 28) : rand(9, 18);
      const steps = randInt(12, 18);
      pts.push([startX, 100]);
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const env = Math.sin(t * Math.PI);
        pts.push([
          startX - span * t + rand(-1.2, 1.2),
          100 - depth * env * rand(0.45, 1.15),
        ]);
      }
      pts.push([Math.max(4, startX - span), 100]);
    }
    pts.push([0, 100]);

    // Left edge
    if (tornSides.has("left")) {
      const startY = rand(48, 92);
      const span = isWorthless ? rand(28, 44) : rand(18, 32);
      const depth = isWorthless ? rand(14, 28) : rand(9, 18);
      const steps = randInt(12, 18);
      pts.push([0, startY]);
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const env = Math.sin(t * Math.PI);
        pts.push([
          depth * env * rand(0.45, 1.15),
          startY - span * t + rand(-1.2, 1.2),
        ]);
      }
      pts.push([0, Math.max(4, startY - span)]);
    }

    // Interior holes
    const holeCount = isWorthless ? randInt(2, 4) : randInt(1, 2);
    for (let h = 0; h < holeCount; h++) {
      const cx = rand(24, 76);
      const cy = rand(22, 78);
      const rx = isWorthless ? rand(8, 15) : rand(6, 11);
      const ry = isWorthless ? rand(6, 13) : rand(4.5, 9);
      const rot = rand(0, Math.PI);
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);
      const vertices = randInt(11, 16);
      const holePts = [];
      for (let v = vertices - 1; v >= 0; v--) {
        const angle = (Math.PI * 2 * v) / vertices + rand(-0.18, 0.18);
        const rFactor = rand(0.5, 1.2);
        const lx = Math.cos(angle) * rx * rFactor;
        const ly = Math.sin(angle) * ry * rFactor;
        holePts.push([
          cx + lx * cosR - ly * sinR,
          cy + lx * sinR + ly * cosR,
        ]);
      }
      pts.push([0, 0]);
      for (const hp of holePts) pts.push(hp);
      pts.push(holePts[0]);
      pts.push([0, 0]);
    }

    const poly = pts
      .map(([x, y]) => `${x.toFixed(1)}% ${y.toFixed(1)}%`)
      .join(", ");
    return `--w-clip:polygon(${poly})`;
  }

  /**
   * Builds a rich procedural SVG overlay (viewBox 0 0 200 280) with physical depth.
   */
  function buildWearSvg(conditionId, factors, rng) {
    const W = 200;
    const H = 280;
    const rand = (min, max) => rng() * (max - min) + min;
    const randInt = (min, max) => Math.floor(rand(min, max + 1));
    const parts = [];

    // 1. CORNERS: whitening, exposed cardboard, peeling layers, bent tips & corner dirt
    const cornerDefs = [
      { x: 0, y: 0, dx: 1, dy: 1 },
      { x: W, y: 0, dx: -1, dy: 1 },
      { x: W, y: H, dx: -1, dy: -1 },
      { x: 0, y: H, dx: 1, dy: -1 },
    ];

    cornerDefs.forEach((c) => {
      const hitChance = clamp(factors.corners * 1.15, 0, 0.98);
      if (rng() > hitChance) return;

      const severity = clamp(factors.corners * rand(0.65, 1.25), 0.15, 1.0);
      const size = rand(14, 28) * (0.55 + severity * 0.95);
      const ox = c.x;
      const oy = c.y;

      // Irregular whitening / ink loss
      const p1x = ox + c.dx * size * rand(0.75, 1.25);
      const p2x = ox + c.dx * size * rand(0.35, 0.75);
      const p2y = oy + c.dy * size * rand(0.35, 0.75);
      const p3y = oy + c.dy * size * rand(0.75, 1.25);
      const alpha = f(0.5 + severity * 0.45);
      parts.push(
        `<path d="M${ox},${oy} L${f(p1x)},${oy} Q${f(p2x)},${f(p2y)} ${ox},${f(p3y)} Z" fill="rgba(244,238,224,${alpha})"/>`,
      );

      // Exposed inner cardboard core + paper fibers
      if (severity > 0.28 && rng() < Math.min(0.95, severity + 0.15)) {
        const coreSize = size * rand(0.55, 0.82);
        const c1x = ox + c.dx * coreSize * rand(0.75, 1.15);
        const c2x = ox + c.dx * coreSize * 0.45;
        const c2y = oy + c.dy * coreSize * 0.45;
        const c3y = oy + c.dy * coreSize * rand(0.75, 1.15);
        parts.push(
          `<path d="M${ox},${oy} L${f(c1x)},${oy} Q${f(c2x)},${f(c2y)} ${ox},${f(c3y)} Z" fill="rgba(188,162,126,${f(0.68 + severity * 0.3)})" stroke="rgba(75,54,32,0.58)" stroke-width="1.0"/>`,
        );
      }

      // Corner folded forward/backward with contact shadow
      if (factors.creases > 0.15 && rng() < factors.creases * 0.75) {
        const bLen = rand(16, 34) * (0.55 + severity * 0.65);
        const bx1 = ox + c.dx * bLen;
        const by2 = oy + c.dy * bLen;
        parts.push(
          `<line x1="${f(bx1)}" y1="${oy}" x2="${ox}" y2="${f(by2)}" stroke="rgba(255,252,245,0.82)" stroke-width="2.0"/>`,
          `<line x1="${f(bx1 - c.dx * 1.8)}" y1="${oy + c.dy * 1.8}" x2="${ox + c.dx * 1.8}" y2="${f(by2 - c.dy * 1.8)}" stroke="rgba(24,15,6,0.68)" stroke-width="2.2"/>`,
        );
      }
    });

    // 2. LOCALIZED EDGE WEAR: chips, nicks, exposed cardboard & dirt
    if (factors.edges > 0.05) {
      const edgeCount = randInt(
        factors.edges > 0.45 ? 4 : 2,
        factors.edges > 0.65 ? 10 : 6,
      );
      for (let i = 0; i < edgeCount; i++) {
        const side = randInt(0, 3);
        const segLen = rand(22, 62) * (0.55 + factors.edges * 0.75);
        const depth = rand(2.8, 7.2) * (0.5 + factors.edges * 0.9);
        let d = "";
        if (side === 0 || side === 2) {
          const y0 = side === 0 ? 0 : H;
          const dir = side === 0 ? 1 : -1;
          const sx = rand(12, W - 12 - segLen);
          const mx = sx + segLen * rand(0.35, 0.65);
          d = `M${f(sx)},${y0} Q${f(mx)},${f(y0 + dir * depth)} ${f(sx + segLen)},${y0}`;
        } else {
          const x0 = side === 3 ? 0 : W;
          const dir = side === 3 ? 1 : -1;
          const sy = rand(14, H - 14 - segLen);
          const my = sy + segLen * rand(0.35, 0.65);
          d = `M${x0},${f(sy)} Q${f(x0 + dir * depth)},${f(my)} ${x0},${f(sy + segLen)}`;
        }
        const isCore = factors.edges > 0.35 && rng() < 0.55;
        const fill = isCore
          ? `rgba(192,166,130,${f(0.62 + factors.edges * 0.35)})`
          : `rgba(246,240,228,${f(0.55 + factors.edges * 0.4)})`;
        parts.push(`<path d="${d}" fill="${fill}"/>`);
      }
    }

    const buildOrganicBlobPath = (cx, cy, r, ptsCount, irregularity, stretchX, stretchY, rotRad) => {
      const pts = [];
      const step = (Math.PI * 2) / ptsCount;
      const cosR = Math.cos(rotRad);
      const sinR = Math.sin(rotRad);
      for (let i = 0; i < ptsCount; i++) {
        const angle = i * step + rand(-step * 0.25, step * 0.25);
        const rad = r * rand(1 - irregularity, 1 + irregularity);
        const lx = Math.cos(angle) * rad * stretchX;
        const ly = Math.sin(angle) * rad * stretchY;
        pts.push({
          x: cx + lx * cosR - ly * sinR,
          y: cy + lx * sinR + ly * cosR,
        });
      }
      const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      const start = mid(pts[pts.length - 1], pts[0]);
      let d = `M ${f(start.x)} ${f(start.y)}`;
      for (let i = 0; i < pts.length; i++) {
        const curr = pts[i];
        const next = pts[(i + 1) % pts.length];
        const m = mid(curr, next);
        d += ` Q ${f(curr.x)} ${f(curr.y)} ${f(m.x)} ${f(m.y)}`;
      }
      return `${d} Z`;
    };

    // 3. SURFACE SCRATCHES, PARALLEL CONTACT MARKS & GLOSS LOSS
    if (factors.scratches > 0.04) {
      const scratchCount = Math.round(
        factors.scratches * rand(8, 22) + (factors.scratches > 0.55 ? 8 : 0),
      );
      for (let i = 0; i < scratchCount; i++) {
        const x1 = rand(8, W - 8);
        const y1 = rand(10, H - 10);
        const angle = rand(0, Math.PI * 2);
        const len = rand(16, 72) * (0.45 + factors.scratches * 0.8);
        const x2 = clamp(x1 + Math.cos(angle) * len, 4, W - 4);
        const y2 = clamp(y1 + Math.sin(angle) * len, 4, H - 4);
        const mx = (x1 + x2) / 2 + rand(-5, 5);
        const my = (y1 + y2) / 2 + rand(-5, 5);
        const sw = f(rand(0.85, 2.0));
        const op = f(rand(0.36, 0.72) * (0.55 + factors.scratches * 0.55));

        parts.push(
          `<path d="M${f(x1)},${f(y1)} Q${f(mx)},${f(my)} ${f(x2)},${f(y2)}" fill="none" stroke="rgba(255,255,255,${op})" stroke-width="${sw}" stroke-linecap="round"/>`,
        );
        if (factors.scratches > 0.25 && rng() < 0.65) {
          parts.push(
            `<path d="M${f(x1 + 1.0)},${f(y1 + 1.0)} Q${f(mx + 1.0)},${f(my + 1.0)} ${f(x2 + 1.0)},${f(y2 + 1.0)}" fill="none" stroke="rgba(25,18,10,${f(Number(op) * 0.68)})" stroke-width="${sw}" stroke-linecap="round"/>`,
          );
        }
      }

      // Localized matte / gloss-loss patches
      if (factors.glossLoss > 0.12) {
        const scuffCount = randInt(1, factors.glossLoss > 0.55 ? 5 : 3);
        for (let i = 0; i < scuffCount; i++) {
          const cx = rand(28, W - 28);
          const cy = rand(32, H - 32);
          const r = rand(14, 32);
          const d = buildOrganicBlobPath(
            cx,
            cy,
            r,
            randInt(9, 14),
            rand(0.28, 0.48),
            rand(0.7, 1.45),
            rand(0.55, 1.15),
            rand(0, Math.PI * 2),
          );
          parts.push(
            `<path d="${d}" fill="rgba(245,240,230,${f(0.12 + factors.glossLoss * 0.18)})"/>`,
          );
        }
      }
    }

    // 4. STRUCTURAL CREASES, PRESSURE LINES & INK CRACKS
    if (factors.creases > 0.08) {
      const creaseCount =
        factors.creases > 0.7
          ? randInt(3, 5)
          : factors.creases > 0.3
            ? randInt(1, 3)
            : 1;
      for (let i = 0; i < creaseCount; i++) {
        const horizontal = rng() < 0.45;
        let x1, y1, x2, y2;
        if (horizontal) {
          x1 = rand(0, 30);
          y1 = rand(25, H - 25);
          x2 = rand(W - 30, W);
          y2 = clamp(y1 + rand(-55, 55), 15, H - 15);
        } else {
          x1 = rand(18, W - 18);
          y1 = rand(0, 40);
          x2 = clamp(x1 + rand(-65, 65), 15, W - 15);
          y2 = rand(H - 40, H);
        }
        const cx = (x1 + x2) / 2 + rand(-18, 18);
        const cy = (y1 + y2) / 2 + rand(-18, 18);
        const cOp = f(0.28 + factors.creases * 0.32);
        const sOp = f(0.22 + factors.creases * 0.3);

        parts.push(
          `<path d="M${f(x1)},${f(y1)} Q${f(cx)},${f(cy)} ${f(x2)},${f(y2)}" fill="none" stroke="rgba(255,250,240,${cOp})" stroke-width="${f(0.8 + factors.creases * 0.7)}"/>`,
          `<path d="M${f(x1 + 1.0)},${f(y1 + 1.2)} Q${f(cx + 1.0)},${f(cy + 1.2)} ${f(x2 + 1.0)},${f(y2 + 1.2)}" fill="none" stroke="rgba(20,12,5,${sOp})" stroke-width="${f(0.9 + factors.creases * 0.8)}"/>`,
        );
      }
    }

    // 5. ENVIRONMENTAL STAINS & HUMIDITY RINGS (organic, irregular shapes)
    if (factors.stains > 0.15) {
      const stainCount = randInt(1, factors.stains > 0.65 ? 3 : 2);
      for (let i = 0; i < stainCount; i++) {
        const cx = rand(22, W - 22);
        const cy = rand(25, H - 25);
        const r = rand(18, 40) * (0.65 + factors.stains * 0.6);
        const isHumidity = rng() < 0.55;
        const ptsCount = randInt(9, 14);
        const stretchX = rand(0.7, 1.35);
        const stretchY = rand(0.65, 1.3);
        const rotRad = rand(0, Math.PI * 2);
        const d = buildOrganicBlobPath(
          cx,
          cy,
          r,
          ptsCount,
          isHumidity ? rand(0.22, 0.38) : rand(0.28, 0.48),
          stretchX,
          stretchY,
          rotRad,
        );
        if (isHumidity) {
          parts.push(
            `<path d="${d}" fill="rgba(105,76,42,${f(0.06 + factors.stains * 0.1)})" stroke="rgba(65,42,20,${f(0.14 + factors.stains * 0.2)})" stroke-width="1.2"/>`,
          );
        } else {
          parts.push(
            `<path d="${d}" fill="rgba(58,38,18,${f(0.08 + factors.stains * 0.14)})"/>`,
          );
        }
      }
    }

    if (conditionId === "worthless" && rng() < 0.75) {
      const bx = rand(20, W - 20);
      const by = rng() < 0.5 ? rand(0, 40) : rand(H - 40, H);
      const br = rand(24, 46);
      const bd = buildOrganicBlobPath(
        bx,
        by,
        br,
        randInt(10, 15),
        rand(0.3, 0.5),
        rand(0.75, 1.35),
        rand(0.7, 1.25),
        rand(0, Math.PI * 2),
      );
      parts.push(
        `<path d="${bd}" fill="rgba(16,8,4,0.45)"/>`,
      );
    }

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${parts.join("")}</svg>`;
    return encodeSvgDataUri(svg);
  }

  function generateWearStyle(conditionId, seed) {
    const rng = createRng(seed || Math.floor(Math.random() * 0xffffffff));
    const rand = (min, max) => rng() * (max - min) + min;
    const randInt = (min, max) => Math.floor(rand(min, max + 1));

    const base = WEAR_PROFILES[conditionId] || WEAR_PROFILES.near_mint;
    const arch = ARCHETYPES[Math.floor(rng() * ARCHETYPES.length)];

    const mod = (key) => {
      const v = base[key] || 0;
      if (v <= 0) return 0;
      const archMult = arch.mods[key] || 1;
      return clamp(v * archMult * rand(0.85, 1.15), 0, 1);
    };

    const factors = {
      corners: mod("corners"),
      edges: mod("edges"),
      scratches: mod("scratches"),
      creases: mod("creases"),
      stains: mod("stains"),
      rounding: mod("rounding"),
      peel: mod("peel"),
      glossLoss: mod("glossLoss"),
      tears: mod("tears"),
      warp: mod("warp"),
    };

    const r = () => `${(10 + factors.rounding * rand(1.5, 8.5)).toFixed(1)}px`;
    const borderRadius =
      conditionId === "mint" ? "10px" : `${r()} ${r()} ${r()} ${r()}`;

    const corners = [
      ["4%", "4%"],
      ["96%", "4%"],
      ["4%", "96%"],
      ["96%", "96%"],
    ];
    const c1 = corners[Math.floor(rng() * corners.length)];
    let c2 = corners[Math.floor(rng() * corners.length)];
    if (c2[0] === c1[0] && c2[1] === c1[1]) {
      c2 = corners[(corners.indexOf(c1) + 2) % corners.length];
    }

    const styles = [
      `--w-br:${borderRadius}`,
      `--w-c1x:${c1[0]}`,
      `--w-c1y:${c1[1]}`,
      `--w-c2x:${c2[0]}`,
      `--w-c2y:${c2[1]}`,
      `--w-s1x:${randInt(14, 86)}%`,
      `--w-s1y:${randInt(14, 86)}%`,
      `--w-s2x:${randInt(14, 86)}%`,
      `--w-s2y:${randInt(14, 86)}%`,
      `--w-s3x:${randInt(18, 82)}%`,
      `--w-s3y:${randInt(18, 82)}%`,
      `--w-a1:${randInt(20, 160)}deg`,
      `--w-a2:${randInt(20, 160)}deg`,
      `--w-a3:${randInt(15, 165)}deg`,
      `--w-p1:${randInt(22, 78)}%`,
      `--w-p2:${randInt(25, 75)}%`,
    ];

    if (conditionId !== "mint") {
      styles.push(`--w-wear-svg:${buildWearSvg(conditionId, factors, rng)}`);
    }

    const tearClip = generateTearClip(conditionId, rng);
    if (tearClip) styles.push(tearClip);

    return styles.join(";");
  }

  function getAgeFactor(set) {
    const raw = set?.releaseDate;
    if (!raw) return 0;
    const year = parseInt(String(raw).slice(0, 4), 10);
    if (!Number.isFinite(year)) return 0;
    const ageYears = Math.max(0, new Date().getFullYear() - year);
    return Math.min(1, ageYears / 25);
  }

  function getConditionWeight(cond, idx, ageFactor) {
    if (ageFactor <= 0) return cond.probability;
    if (idx <= 1) return cond.probability * (1 - 0.55 * ageFactor);
    if (idx <= 3) return cond.probability * (1 + 0.1 * ageFactor);
    return cond.probability * (1 + ageFactor * (0.6 + (idx - 4) * 0.45));
  }

  function rollCondition(set) {
    const ageFactor = getAgeFactor(set);
    const weights = CONDITIONS.map((c, idx) =>
      getConditionWeight(c, idx, ageFactor),
    );
    const total = weights.reduce((acc, w) => acc + w, 0);
    let r = Math.random() * total;
    for (let i = 0; i < CONDITIONS.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        const wearSeed = Math.floor(Math.random() * 0xffffffff);
        return {
          ...CONDITIONS[i],
          wearSeed,
          wearStyle: generateWearStyle(CONDITIONS[i].id, wearSeed),
        };
      }
    }
    const wearSeed = Math.floor(Math.random() * 0xffffffff);
    return {
      ...CONDITIONS[1],
      wearSeed,
      wearStyle: generateWearStyle(CONDITIONS[1].id, wearSeed),
    };
  }

  function isDamaged(condition) {
    return (
      condition &&
      (condition.id === "played" ||
        condition.id === "heavy_played" ||
        condition.id === "poor" ||
        condition.id === "destroyed" ||
        condition.id === "worthless")
    );
  }

  function ensureWearStyle(condition) {
    if (!condition) return "";
    if (!condition.wearSeed) {
      condition.wearSeed = Math.floor(Math.random() * 0xffffffff);
    }
    const style = condition.wearStyle || "";
    if (condition.id !== "mint" && !style.includes("--w-wear-svg:")) {
      condition.wearStyle = generateWearStyle(condition.id, condition.wearSeed);
    } else if (
      (condition.id === "destroyed" || condition.id === "worthless") &&
      !style.includes("--w-clip:")
    ) {
      const tearClip = generateTearClip(
        condition.id,
        createRng(condition.wearSeed),
      );
      condition.wearStyle = style ? `${style};${tearClip}` : tearClip;
    }
    return condition.wearStyle || "";
  }

  return {
    CONDITIONS,
    rollCondition,
    isDamaged,
    ensureWearStyle,
  };
})();
