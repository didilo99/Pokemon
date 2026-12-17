// ==========================================================================
// [SECCIÓN: MÓDULO BATTLE-VFX-ENGINE]
// Motor modular Canvas 2D + SVG/CSS para animaciones de combate de los 18 tipos.
// ==========================================================================

(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.BattleVfxEngine = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Paletas y configuración elemental de los 18 tipos
  const TYPE_CONFIG = {
    fire: {
      primary: "#ff5722",
      secondary: "#ffeb3b",
      core: "#ffffff",
      dark: "#7f1d1d",
      glow: "rgba(255, 107, 53, 0.9)",
      shape: "flame",
    },
    water: {
      primary: "#0ea5e9",
      secondary: "#7dd3fc",
      core: "#f0f9ff",
      dark: "#0369a1",
      glow: "rgba(56, 189, 248, 0.9)",
      shape: "droplet",
    },
    grass: {
      primary: "#22c55e",
      secondary: "#bef264",
      core: "#dcfce7",
      dark: "#14532d",
      glow: "rgba(74, 222, 128, 0.85)",
      shape: "leaf",
    },
    electric: {
      primary: "#facc15",
      secondary: "#fef08a",
      core: "#ffffff",
      dark: "#ca8a04",
      glow: "rgba(250, 204, 21, 0.95)",
      shape: "spark",
    },
    ice: {
      primary: "#22d3ee",
      secondary: "#a5f3fc",
      core: "#ffffff",
      dark: "#0e7490",
      glow: "rgba(103, 232, 249, 0.9)",
      shape: "crystal",
    },
    psychic: {
      primary: "#ec4899",
      secondary: "#f472b6",
      core: "#fdf2f8",
      dark: "#831843",
      glow: "rgba(244, 114, 182, 0.9)",
      shape: "ring",
    },
    ghost: {
      primary: "#8b5cf6",
      secondary: "#c4b5fd",
      core: "#ede9fe",
      dark: "#2e1065",
      glow: "rgba(139, 92, 246, 0.85)",
      shape: "wisp",
    },
    dragon: {
      primary: "#6366f1",
      secondary: "#f43f5e",
      core: "#e0e7ff",
      dark: "#312e81",
      glow: "rgba(99, 102, 241, 0.95)",
      shape: "energy",
    },
    dark: {
      primary: "#334155",
      secondary: "#94a3b8",
      core: "#f8fafc",
      dark: "#020617",
      glow: "rgba(100, 116, 139, 0.85)",
      shape: "crescent",
    },
    steel: {
      primary: "#94a3b8",
      secondary: "#e2e8f0",
      core: "#ffffff",
      dark: "#475569",
      glow: "rgba(203, 213, 225, 0.95)",
      shape: "shard",
    },
    ground: {
      primary: "#d97706",
      secondary: "#fbbf24",
      core: "#fef3c7",
      dark: "#78350f",
      glow: "rgba(217, 119, 6, 0.85)",
      shape: "rock",
    },
    rock: {
      primary: "#a8a29e",
      secondary: "#d6d3d1",
      core: "#f5f5f4",
      dark: "#57534e",
      glow: "rgba(168, 162, 158, 0.85)",
      shape: "rock",
    },
    fighting: {
      primary: "#ef4444",
      secondary: "#fb923c",
      core: "#fff7ed",
      dark: "#991b1b",
      glow: "rgba(239, 68, 68, 0.9)",
      shape: "impact",
    },
    flying: {
      primary: "#60a5fa",
      secondary: "#bae6fd",
      core: "#ffffff",
      dark: "#1d4ed8",
      glow: "rgba(147, 197, 253, 0.85)",
      shape: "feather",
    },
    bug: {
      primary: "#84cc16",
      secondary: "#d9f99d",
      core: "#f7fee7",
      dark: "#3f6212",
      glow: "rgba(163, 230, 53, 0.85)",
      shape: "swarm",
    },
    poison: {
      primary: "#a855f7",
      secondary: "#4ade80",
      core: "#f3e8ff",
      dark: "#581c87",
      glow: "rgba(192, 132, 252, 0.9)",
      shape: "bubble",
    },
    normal: {
      primary: "#cbd5e1",
      secondary: "#f8fafc",
      core: "#ffffff",
      dark: "#64748b",
      glow: "rgba(226, 232, 240, 0.85)",
      shape: "impact",
    },
    fairy: {
      primary: "#f472b6",
      secondary: "#fbcfe8",
      core: "#fff1f2",
      dark: "#be185d",
      glow: "rgba(249, 168, 212, 0.95)",
      shape: "star",
    },
  };

  function getConfig(typeKey) {
    return TYPE_CONFIG[typeKey] || TYPE_CONFIG.normal;
  }

  /**
   * Clasifica el movimiento en un patrón visual específico según nombre, tipo y categoría.
   */
  function resolveMovePattern(typeKey, category, moveName) {
    const slug = (moveName || "").toLowerCase();

    if (category === "status") {
      return "status";
    }

    // Terremotos / fisuras
    if (
      typeKey === "ground" &&
      (slug.includes("earthquake") ||
        slug.includes("terremoto") ||
        slug.includes("magnitude") ||
        slug.includes("earth power") ||
        slug.includes("fissure") ||
        slug.includes("bulldoze"))
    ) {
      return "quake";
    }

    // Ataques desde el cielo / verticales
    if (
      slug.includes("thunder") && !slug.includes("bolt") && !slug.includes("punch") && !slug.includes("wave") ||
      slug.includes("trueno") ||
      slug.includes("blizzard") ||
      slug.includes("ventisca") ||
      slug.includes("hurricane") ||
      slug.includes("vendaval") ||
      slug.includes("draco meteor") ||
      slug.includes("sky attack") ||
      slug.includes("brave bird") ||
      slug.includes("judgment")
    ) {
      return "strike_sky";
    }

    // Olas / ondas expansivas
    if (
      slug.includes("surf") ||
      slug.includes("heat wave") ||
      slug.includes("onda ígnea") ||
      slug.includes("muddy water") ||
      slug.includes("discharge") ||
      slug.includes("shock wave") ||
      slug.includes("air cutter") ||
      slug.includes("psywave") ||
      slug.includes("dark pulse") ||
      slug.includes("pulso umbrío") ||
      slug.includes("sludge wave")
    ) {
      return "wave";
    }

    // Rayos / haces concentrados
    if (
      slug.includes("beam") ||
      slug.includes("rayo") ||
      slug.includes("thunderbolt") ||
      slug.includes("flash cannon") ||
      slug.includes("solar")
    ) {
      return "beam";
    }

    // Corrientes continuas (Lanzallamas, Hidrobomba, Pistola Agua, etc.)
    if (
      slug.includes("flamethrower") ||
      slug.includes("lanzallamas") ||
      slug.includes("hydro pump") ||
      slug.includes("hidrobomba") ||
      slug.includes("water gun") ||
      slug.includes("pistola agua") ||
      slug.includes("dragon breath") ||
      slug.includes("bug buzz") ||
      slug.includes("air slash")
    ) {
      return "stream";
    }

    // Múltiples proyectiles (Ascuas, Hoja Afilada, Pin Misil, Pedrada, etc.)
    if (
      slug.includes("ember") ||
      slug.includes("ascuas") ||
      slug.includes("razor leaf") ||
      slug.includes("hoja afilada") ||
      slug.includes("pin missile") ||
      slug.includes("rock blast") ||
      slug.includes("icicle") ||
      slug.includes("bullet seed") ||
      slug.includes("swift") ||
      slug.includes("meteoro")
    ) {
      return "burst_multi";
    }

    // Grandes explosiones / bolas de energía
    if (
      slug.includes("fire blast") ||
      slug.includes("llamarada") ||
      slug.includes("explosion") ||
      slug.includes("self-destruct") ||
      slug.includes("focus blast") ||
      slug.includes("sludge bomb") ||
      slug.includes("shadow ball") ||
      slug.includes("bola sombra") ||
      slug.includes("energy ball") ||
      slug.includes("moonblast") ||
      slug.includes("fuerza lunar") ||
      slug.includes("aura sphere") ||
      slug.includes("pulse") ||
      slug.includes("pulso")
    ) {
      return "explosion";
    }

    // Por defecto según categoría
    if (category === "special") {
      return "stream";
    }
    return "slash";
  }

  // --- SISTEMA DE PARTÍCULAS Y RENDERIZADO CANVAS 2D ---

  class Particle {
    constructor(opts) {
      this.x = opts.x;
      this.y = opts.y;
      this.vx = opts.vx || 0;
      this.vy = opts.vy || 0;
      this.ax = opts.ax || 0;
      this.ay = opts.ay || 0;
      this.size = opts.size || 6;
      this.endSize = opts.endSize !== undefined ? opts.endSize : this.size * 0.2;
      this.life = 0;
      this.maxLife = opts.maxLife || 0.6;
      this.color = opts.color || "#ffffff";
      this.secondary = opts.secondary || "#ffffff";
      this.shape = opts.shape || "circle";
      this.rotation = opts.rotation || Math.random() * Math.PI * 2;
      this.vRot = opts.vRot || (Math.random() - 0.5) * 8;
      this.alpha = opts.alpha !== undefined ? opts.alpha : 1;
      this.blend = opts.blend || "lighter";
    }

    update(dt) {
      this.life += dt;
      this.vx += this.ax * dt;
      this.vy += this.ay * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.rotation += this.vRot * dt;
      return this.life < this.maxLife;
    }

    draw(ctx) {
      const t = Math.min(1, this.life / this.maxLife);
      const currentAlpha = this.alpha * (1 - t * t);
      const currentSize = this.size + (this.endSize - this.size) * t;
      if (currentAlpha <= 0.01 || currentSize <= 0.2) return;

      ctx.save();
      ctx.globalCompositeOperation = this.blend;
      ctx.globalAlpha = currentAlpha;
      ctx.translate(this.x, this.y);
      ctx.rotate(this.rotation);

      switch (this.shape) {
        case "flame": {
          const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, currentSize);
          grad.addColorStop(0, "#ffffff");
          grad.addColorStop(0.35, this.secondary);
          grad.addColorStop(0.75, this.color);
          grad.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, currentSize, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case "droplet": {
          ctx.fillStyle = this.color;
          ctx.beginPath();
          ctx.moveTo(0, -currentSize * 1.3);
          ctx.quadraticCurveTo(currentSize, 0, 0, currentSize);
          ctx.quadraticCurveTo(-currentSize, 0, 0, -currentSize * 1.3);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.globalAlpha = currentAlpha * 0.6;
          ctx.beginPath();
          ctx.arc(-currentSize * 0.25, -currentSize * 0.2, currentSize * 0.25, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case "leaf": {
          ctx.fillStyle = this.color;
          ctx.beginPath();
          ctx.moveTo(-currentSize * 1.4, 0);
          ctx.quadraticCurveTo(0, -currentSize * 0.85, currentSize * 1.4, 0);
          ctx.quadraticCurveTo(0, currentSize * 0.85, -currentSize * 1.4, 0);
          ctx.fill();
          ctx.strokeStyle = this.secondary;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-currentSize, 0);
          ctx.lineTo(currentSize, 0);
          ctx.stroke();
          break;
        }
        case "crystal": {
          ctx.fillStyle = this.color;
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, -currentSize * 1.4);
          ctx.lineTo(currentSize * 0.75, 0);
          ctx.lineTo(0, currentSize * 1.4);
          ctx.lineTo(-currentSize * 0.75, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          break;
        }
        case "star": {
          ctx.fillStyle = this.color;
          ctx.beginPath();
          for (let i = 0; i < 4; i++) {
            const ang = (i * Math.PI) / 2;
            ctx.lineTo(Math.cos(ang) * currentSize * 1.4, Math.sin(ang) * currentSize * 1.4);
            ctx.lineTo(
              Math.cos(ang + Math.PI / 4) * currentSize * 0.4,
              Math.sin(ang + Math.PI / 4) * currentSize * 0.4
            );
          }
          ctx.closePath();
          ctx.fill();
          break;
        }
        case "shard":
        case "rock": {
          ctx.fillStyle = this.color;
          ctx.strokeStyle = this.secondary;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-currentSize, -currentSize * 0.4);
          ctx.lineTo(currentSize * 0.3, -currentSize);
          ctx.lineTo(currentSize, currentSize * 0.2);
          ctx.lineTo(-currentSize * 0.2, currentSize);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          break;
        }
        case "bubble": {
          ctx.strokeStyle = this.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, currentSize, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = this.secondary;
          ctx.globalAlpha = currentAlpha * 0.25;
          ctx.fill();
          break;
        }
        case "ring": {
          ctx.strokeStyle = this.color;
          ctx.lineWidth = Math.max(1.5, currentSize * 0.15);
          ctx.beginPath();
          ctx.arc(0, 0, currentSize, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        case "crescent": {
          ctx.fillStyle = this.color;
          ctx.beginPath();
          ctx.arc(0, 0, currentSize, 0.3, Math.PI * 1.7);
          ctx.arc(currentSize * 0.35, 0, currentSize * 0.75, Math.PI * 1.7, 0.3, true);
          ctx.closePath();
          ctx.fill();
          break;
        }
        case "feather": {
          ctx.fillStyle = this.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, currentSize * 1.5, currentSize * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        default: {
          const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, currentSize);
          grad.addColorStop(0, "#ffffff");
          grad.addColorStop(0.4, this.secondary);
          grad.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, currentSize, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
      }

      ctx.restore();
    }
  }

  /**
   * Dibuja un rayo eléctrico procedural ramificado entre dos puntos.
   */
  function drawLightningBolt(ctx, x1, y1, x2, y2, color, coreColor, thickness = 3, branches = 2) {
    const segments = 10;
    const points = [{ x: x1, y: y1 }];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = -dy / dist;
    const ny = dx / dist;

    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const jitter = (Math.random() - 0.5) * Math.min(45, dist * 0.16);
      points.push({
        x: x1 + dx * t + nx * jitter,
        y: y1 + dy * t + ny * jitter,
      });
    }
    points.push({ x: x2, y: y2 });

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Resplandor exterior
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness * 3;
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();

    // Núcleo blanco
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = thickness;
    ctx.shadowBlur = 4;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();

    // Ramificaciones
    if (branches > 0) {
      for (let b = 0; b < branches; b++) {
        const idx = 2 + Math.floor(Math.random() * (points.length - 4));
        const p = points[idx];
        const bx = p.x + (Math.random() - 0.5) * 90;
        const by = p.y + (Math.random() - 0.5) * 90;
        drawLightningBolt(ctx, p.x, p.y, bx, by, color, coreColor, thickness * 0.55, 0);
      }
    }
    ctx.restore();
  }

  class VfxEngine {
    constructor() {
      this.particles = [];
      this.customEffects = [];
      this.rafId = null;
      this.canvas = null;
      this.ctx = null;
      this.lastTime = 0;
    }

    ensureCanvas(container) {
      if (this.canvas && this.canvas.parentElement === container) {
        return this.canvas;
      }
      if (this.canvas) {
        this.canvas.remove();
      }
      const canvas = document.createElement("canvas");
      canvas.className = "battle-vfx-canvas";
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 450;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      canvas.style.position = "absolute";
      canvas.style.inset = "0";
      canvas.style.pointerEvents = "none";
      container.appendChild(canvas);

      const ctx = canvas.getContext("2d");
      ctx.scale(dpr, dpr);
      this.canvas = canvas;
      this.ctx = ctx;
      this.width = w;
      this.height = h;
      return canvas;
    }

    startLoop(speedMultiplier = 1) {
      if (this.rafId) return;
      this.lastTime = performance.now();
      const tick = (now) => {
        const rawDt = Math.min(0.05, (now - this.lastTime) / 1000);
        this.lastTime = now;
        const dt = rawDt * Math.max(0.5, speedMultiplier || 1);

        if (!this.ctx || !this.canvas) {
          this.rafId = null;
          return;
        }

        this.ctx.clearRect(0, 0, this.width, this.height);

        // Actualizar y dibujar efectos personalizados (rayos, haces, ondas)
        for (let i = this.customEffects.length - 1; i >= 0; i--) {
          const eff = this.customEffects[i];
          eff.life += dt;
          if (eff.life >= eff.maxLife) {
            this.customEffects.splice(i, 1);
          } else {
            eff.draw(this.ctx, eff.life / eff.maxLife, dt);
          }
        }

        // Actualizar y dibujar partículas
        for (let i = this.particles.length - 1; i >= 0; i--) {
          const p = this.particles[i];
          if (!p.update(dt)) {
            this.particles.splice(i, 1);
          } else {
            p.draw(this.ctx);
          }
        }

        if (this.particles.length > 0 || this.customEffects.length > 0) {
          this.rafId = requestAnimationFrame(tick);
        } else {
          this.rafId = null;
          if (this.canvas) {
            this.ctx.clearRect(0, 0, this.width, this.height);
          }
        }
      };
      this.rafId = requestAnimationFrame(tick);
    }

    spawnBurst(x, y, typeKey, count = 28, speedScale = 1) {
      const cfg = getConfig(typeKey);
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (60 + Math.random() * 240) * speedScale;
        this.particles.push(
          new Particle({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            ay: typeKey === "water" || typeKey === "rock" || typeKey === "ground" ? 260 : -40,
            size: 6 + Math.random() * 12,
            endSize: 1,
            maxLife: 0.35 + Math.random() * 0.35,
            color: i % 3 === 0 ? cfg.secondary : cfg.primary,
            secondary: cfg.core,
            shape: cfg.shape,
            blend: typeKey === "dark" || typeKey === "rock" || typeKey === "ground" ? "source-over" : "lighter",
          })
        );
      }
    }

    /**
     * Punto de entrada principal para reproducir la animación de un movimiento.
     */
    async play(container, traj, typeKey, category, moveName, speed = 1) {
      if (speed === 0) return; // Modo turbo instantáneo
      this.ensureCanvas(container);
      const cfg = getConfig(typeKey);
      const pattern = resolveMovePattern(typeKey, category, moveName);
      const delay = (ms) => new Promise((r) => setTimeout(r, Math.max(8, ms / speed)));

      if (pattern === "quake") {
        const stadium = document.getElementById("battleStadium");
        if (stadium) {
          stadium.classList.add("stadium-screen-quake");
          setTimeout(() => stadium.classList.remove("stadium-screen-quake"), 700 / speed);
        }
        // Fisuras y rocas eruptivas en el objetivo y suelo
        for (let i = 0; i < 36; i++) {
          this.particles.push(
            new Particle({
              x: traj.endX + (Math.random() - 0.5) * 140,
              y: traj.endY + 25 + (Math.random() - 0.5) * 20,
              vx: (Math.random() - 0.5) * 120,
              vy: -180 - Math.random() * 220,
              ay: 520,
              size: 8 + Math.random() * 12,
              endSize: 4,
              maxLife: 0.55 + Math.random() * 0.3,
              color: i % 2 === 0 ? cfg.primary : cfg.dark,
              secondary: cfg.secondary,
              shape: "rock",
              blend: "source-over",
            })
          );
        }
        this.startLoop(speed);
        await delay(550);
        return;
      }

      if (pattern === "status") {
        // Anillos y partículas orbitando alrededor del objetivo
        this.customEffects.push({
          life: 0,
          maxLife: 0.65,
          draw: (ctx, t) => {
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            ctx.strokeStyle = cfg.primary;
            ctx.lineWidth = 3 * (1 - t);
            ctx.globalAlpha = 1 - t;
            ctx.beginPath();
            ctx.ellipse(traj.endX, traj.endY + 15, 20 + t * 65, 10 + t * 22, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          },
        });
        for (let i = 0; i < 20; i++) {
          const ang = (i / 20) * Math.PI * 2;
          this.particles.push(
            new Particle({
              x: traj.endX + Math.cos(ang) * 45,
              y: traj.endY + Math.sin(ang) * 20,
              vx: Math.cos(ang + Math.PI / 2) * 50,
              vy: -60 - Math.random() * 60,
              size: 6 + Math.random() * 6,
              maxLife: 0.55 + Math.random() * 0.25,
              color: cfg.primary,
              secondary: cfg.secondary,
              shape: cfg.shape,
            })
          );
        }
        this.startLoop(speed);
        await delay(520);
        return;
      }

      if (pattern === "strike_sky") {
        const skyX = traj.endX + (Math.random() - 0.5) * 20;
        const skyY = 0;
        if (typeKey === "electric") {
          this.customEffects.push({
            life: 0,
            maxLife: 0.45,
            draw: (ctx, t) => {
              ctx.save();
              ctx.globalAlpha = 1 - t * 0.8;
              drawLightningBolt(ctx, skyX, skyY, traj.endX, traj.endY, cfg.primary, cfg.core, 4.5, 3);
              ctx.restore();
            },
          });
        } else {
          // Ventisca / Huracán / Meteoro desde el cielo
          for (let i = 0; i < 32; i++) {
            this.particles.push(
              new Particle({
                x: traj.endX + (Math.random() - 0.5) * 120,
                y: -20 - Math.random() * 80,
                vx: (Math.random() - 0.5) * 90,
                vy: 420 + Math.random() * 260,
                size: 8 + Math.random() * 10,
                maxLife: 0.45 + Math.random() * 0.25,
                color: i % 2 === 0 ? cfg.primary : cfg.secondary,
                secondary: cfg.core,
                shape: cfg.shape,
              })
            );
          }
        }
        this.startLoop(speed);
        await delay(260);
        this.spawnBurst(traj.endX, traj.endY, typeKey, 34, 1.25);
        this.startLoop(speed);
        await delay(340);
        return;
      }

      if (pattern === "beam") {
        this.customEffects.push({
          life: 0,
          maxLife: 0.52,
          draw: (ctx, t) => {
            if (typeKey === "electric") {
              drawLightningBolt(ctx, traj.startX, traj.startY, traj.endX, traj.endY, cfg.primary, cfg.core, 3.5, 2);
              return;
            }
            const progress = Math.min(1, t * 2.4);
            const curX = traj.startX + traj.deltaX * progress;
            const curY = traj.startY + traj.deltaY * progress;
            const fade = t > 0.6 ? 1 - (t - 0.6) / 0.4 : 1;

            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            ctx.globalAlpha = fade;
            ctx.lineCap = "round";

            // Haz exterior
            ctx.strokeStyle = cfg.primary;
            ctx.lineWidth = 22 * (1 - t * 0.3);
            ctx.shadowColor = cfg.primary;
            ctx.shadowBlur = 20;
            ctx.beginPath();
            ctx.moveTo(traj.startX, traj.startY);
            ctx.lineTo(curX, curY);
            ctx.stroke();

            // Núcleo brillante
            ctx.strokeStyle = cfg.core;
            ctx.lineWidth = 8 * (1 - t * 0.3);
            ctx.beginPath();
            ctx.moveTo(traj.startX, traj.startY);
            ctx.lineTo(curX, curY);
            ctx.stroke();
            ctx.restore();
          },
        });
        this.startLoop(speed);
        await delay(220);
        this.spawnBurst(traj.endX, traj.endY, typeKey, 30, 1.1);
        this.startLoop(speed);
        await delay(320);
        return;
      }

      if (pattern === "wave") {
        this.customEffects.push({
          life: 0,
          maxLife: 0.6,
          draw: (ctx, t) => {
            const cx = traj.startX + traj.deltaX * t;
            const cy = traj.startY + traj.deltaY * t;
            const radius = 30 + t * 110;
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            ctx.globalAlpha = 1 - t;
            ctx.strokeStyle = cfg.primary;
            ctx.lineWidth = 14 * (1 - t * 0.5);
            ctx.beginPath();
            ctx.arc(cx, cy, radius, -Math.PI * 0.4, Math.PI * 0.4);
            ctx.stroke();
            ctx.strokeStyle = cfg.core;
            ctx.lineWidth = 4;
            ctx.stroke();
            ctx.restore();
          },
        });
        for (let i = 0; i < 28; i++) {
          const frac = i / 28;
          this.particles.push(
            new Particle({
              x: traj.startX + traj.deltaX * frac + (Math.random() - 0.5) * 40,
              y: traj.startY + traj.deltaY * frac + (Math.random() - 0.5) * 40,
              vx: traj.deltaX * 0.8 + (Math.random() - 0.5) * 60,
              vy: traj.deltaY * 0.8 + (Math.random() - 0.5) * 60,
              size: 10 + Math.random() * 12,
              maxLife: 0.45 + Math.random() * 0.2,
              color: i % 2 === 0 ? cfg.primary : cfg.secondary,
              secondary: cfg.core,
              shape: cfg.shape,
            })
          );
        }
        this.startLoop(speed);
        await delay(300);
        this.spawnBurst(traj.endX, traj.endY, typeKey, 26, 1.0);
        this.startLoop(speed);
        await delay(280);
        return;
      }

      if (pattern === "stream") {
        // Corriente continua de partículas desde atacante a defensor
        const steps = 12;
        for (let s = 0; s < steps; s++) {
          for (let k = 0; k < 4; k++) {
            const spread = (Math.random() - 0.5) * 28;
            this.particles.push(
              new Particle({
                x: traj.startX + (Math.random() - 0.5) * 14,
                y: traj.startY + (Math.random() - 0.5) * 14,
                vx: traj.deltaX * 2.6 + spread,
                vy: traj.deltaY * 2.6 + spread,
                size: 10 + Math.random() * 12,
                endSize: 4,
                maxLife: 0.42,
                color: k % 2 === 0 ? cfg.primary : cfg.secondary,
                secondary: cfg.core,
                shape: cfg.shape,
              })
            );
          }
          this.startLoop(speed);
          await delay(24);
        }
        this.spawnBurst(traj.endX, traj.endY, typeKey, 30, 1.15);
        this.startLoop(speed);
        await delay(300);
        return;
      }

      if (pattern === "burst_multi") {
        // Múltiples proyectiles en ráfaga
        for (let i = 0; i < 6; i++) {
          const offsetY = (Math.random() - 0.5) * 30;
          this.particles.push(
            new Particle({
              x: traj.startX,
              y: traj.startY + offsetY,
              vx: traj.deltaX * 3.0 + (Math.random() - 0.5) * 40,
              vy: traj.deltaY * 3.0 + (Math.random() - 0.5) * 40,
              size: 12 + Math.random() * 6,
              endSize: 8,
              maxLife: 0.35,
              color: i % 2 === 0 ? cfg.primary : cfg.secondary,
              secondary: cfg.core,
              shape: cfg.shape,
            })
          );
          this.startLoop(speed);
          await delay(48);
        }
        this.spawnBurst(traj.endX, traj.endY, typeKey, 24, 0.95);
        this.startLoop(speed);
        await delay(280);
        return;
      }

      if (pattern === "explosion") {
        // Proyectil + gran explosión elemental
        this.particles.push(
          new Particle({
            x: traj.startX,
            y: traj.startY,
            vx: traj.deltaX * 3.2,
            vy: traj.deltaY * 3.2,
            size: 18,
            endSize: 22,
            maxLife: 0.32,
            color: cfg.primary,
            secondary: cfg.core,
            shape: cfg.shape,
          })
        );
        this.startLoop(speed);
        await delay(280);

        // Onda expansiva de explosión
        this.customEffects.push({
          life: 0,
          maxLife: 0.45,
          draw: (ctx, t) => {
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            ctx.globalAlpha = 1 - t;
            ctx.strokeStyle = cfg.secondary;
            ctx.lineWidth = 10 * (1 - t);
            ctx.beginPath();
            ctx.arc(traj.endX, traj.endY, 15 + t * 95, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          },
        });
        this.spawnBurst(traj.endX, traj.endY, typeKey, 46, 1.45);
        this.startLoop(speed);
        await delay(380);
        return;
      }

      // Patrón "slash" (físico / contacto)
      this.customEffects.push({
        life: 0,
        maxLife: 0.32,
        draw: (ctx, t) => {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = 1 - t;
          ctx.translate(traj.endX, traj.endY);
          ctx.rotate((traj.angleDeg * Math.PI) / 180 + Math.PI / 4);
          ctx.strokeStyle = cfg.core;
          ctx.shadowColor = cfg.primary;
          ctx.shadowBlur = 14;
          ctx.lineWidth = 6 * (1 - t * 0.5);
          ctx.beginPath();
          ctx.moveTo(-45, 0);
          ctx.lineTo(45, 0);
          ctx.stroke();
          ctx.restore();
        },
      });
      this.spawnBurst(traj.endX, traj.endY, typeKey, 24, 1.0);
      this.startLoop(speed);
      await delay(320);
    }
  }

  return new VfxEngine();
});
