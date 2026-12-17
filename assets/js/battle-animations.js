// ==========================================================================
// [SECCIÓN: MÓDULO BATTLE-ANIMATIONS]
// Lógica JavaScript para 'battle-animations' (datos, eventos y renderizado en el DOM).
// ==========================================================================

/**
 * Battle Animations & Event Player Module (Cinematic Remastered)
 * High-fidelity PokÃ©mon animations, ballistics, weather effects,
 * ability announcements, sprite staging, and event sequencing.
 */

(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.BattleAnimations = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  class CinematicAnimationPlayer {
    constructor() {
      this.speed = 1.0; // 1.0 = normal, 1.5 = fast, 2.0 = fast+, 0 = turbo/instant
      this.isPlaying = false;
      this.cancelRequested = false;
      this.currentWeather = null;
      this.currentTerrain = null;
      this.weatherInterval = null;
    }

    setSpeed(speedVal) {
      this.speed = parseFloat(speedVal);
      if (isNaN(this.speed)) this.speed = 1.0;
    }

    async delay(ms) {
      if (this.speed === 0) return Promise.resolve();
      return new Promise((resolve) => setTimeout(resolve, Math.max(8, ms / this.speed)));
    }

    /**
     * Sequential execution of battle event queue with UI callbacks.
     */
    async playEvents(events, uiCallbacks) {
      this.isPlaying = true;
      this.cancelRequested = false;

      let currentAttackerSide = "player";

      for (const ev of events) {
        if (this.cancelRequested) break;

        switch (ev.type) {
          case "text":
          case "dialogue":
            if (uiCallbacks && uiCallbacks.onMessage) {
              await uiCallbacks.onMessage(ev.message);
              await this.delay(420);
            }
            break;

          case "move_start":
            currentAttackerSide = ev.side || "player";
            if (uiCallbacks && uiCallbacks.onMoveStart) {
              await uiCallbacks.onMoveStart(ev.side, ev.moveDisplayName, ev.moveType, ev.category);
            }
            // Anticipation & physical lunging
            await this.playAnticipation(ev.side);
            if (ev.category === "physical") {
              // Lunging is coordinated with the attack strike
              await this.playPhysicalLunge(ev.side);
            }
            break;

          case "vfx": {
            const targetSide = ev.targetSide || (currentAttackerSide === "player" ? "rival" : "player");
            await this.playMoveVfx(ev.moveType, ev.category, ev.moveName, targetSide, currentAttackerSide);
            break;
          }

          case "damage":
            if (window.BattleAudio) {
              window.BattleAudio.playImpact(ev.effectiveness ?? 1);
            }
            if (typeof ev.damage === "number" && ev.damage > 0) {
              this.showDamageCallout(ev.targetSide, ev.damage, {
                isCrit: !!ev.isCrit,
                effectiveness: ev.effectiveness ?? 1,
              });
            }
            await this.playHitAnimation(ev.targetSide, ev.isCrit);
            if (uiCallbacks && uiCallbacks.onHpUpdate) {
              if (window.BattleAudio) {
                window.BattleAudio.playHpDrop();
              }
              await uiCallbacks.onHpUpdate(ev.targetSide, ev.currentHp, ev.maxHp);
            }
            await this.delay(380);
            break;

          case "heal":
            this.showHealCallout(ev.side, ev.amount || ev.heal);
            await this.playHealVfx(ev.side);
            if (uiCallbacks && uiCallbacks.onHpUpdate) {
              await uiCallbacks.onHpUpdate(ev.side, ev.currentHp, ev.maxHp);
            }
            await this.delay(380);
            break;

          case "status_change":
            if (uiCallbacks && uiCallbacks.onStatusUpdate) {
              await uiCallbacks.onStatusUpdate(ev.side, ev.status);
            }
            this.updateStatusAura(ev.side, ev.status);
            if (ev.status) {
              await this.playStatusVfx(ev.side, ev.status);
            }
            await this.delay(300);
            break;

          case "stat_change":
            await this.playStatChangeVfx(ev.side, ev.stages > 0 ? "up" : "down");
            await this.delay(350);
            break;

          case "switch":
            if (uiCallbacks && uiCallbacks.onSwitch) {
              await this.playSwitchAnimation(ev.side, ev.toPokemon, uiCallbacks.onSwitch);
            }
            break;

          case "faint":
            await this.playFaintAnimation(ev.targetSide);
            if (uiCallbacks && uiCallbacks.onFaint) {
              uiCallbacks.onFaint(ev.targetSide);
            }
            await this.delay(550);
            break;

          case "miss":
            await this.playMissVfx(ev.side || (currentAttackerSide === "player" ? "rival" : "player"));
            await this.delay(400);
            break;

          case "immune":
            await this.playImmuneVfx(ev.targetSide || (currentAttackerSide === "player" ? "rival" : "player"));
            await this.delay(400);
            break;

          case "blocked":
            await this.playBlockedAnimation(ev.side || ev.targetSide);
            break;

          case "max_guard":
            await this.playMaxGuardAnimation(ev.side);
            break;

          case "ability_trigger":
            await this.playAbilityTrigger(ev.side, ev.ability, ev.abilityName);
            break;

          case "weather_change":
            await this.setWeather(ev.weather);
            break;

          case "weather_end":
            await this.clearWeather();
            break;

          case "terrain_change":
            await this.setTerrain(ev.terrain);
            break;

          case "terrain_end":
            await this.clearTerrain();
            break;

          case "item_trigger":
            await this.playItemTriggerVfx(ev.side, ev.item);
            await this.delay(400);
            break;

          case "mega_evolution":
            await this.playMegaEvolutionAnimation(
              ev.side,
              ev.name,
              ev.newTypes,
              ev.newAbility,
              ev.spriteFront,
              ev.spriteBack,
              uiCallbacks,
              ev.showdownFront,
              ev.showdownBack
            );
            break;

          case "terastallize":
            await this.playTerastallizeAnimation(
              ev.side,
              ev.name,
              ev.teraType,
              ev.newTypes,
              uiCallbacks
            );
            break;

          case "dynamax_start":
            await this.playDynamaxStartAnimation(
              ev.side,
              ev.isGigantamax,
              ev.name,
              ev.spriteFront,
              ev.spriteBack,
              ev.currentHp,
              ev.maxHp,
              ev.dynamaxTurnsLeft,
              uiCallbacks,
              ev.showdownFront,
              ev.showdownBack
            );
            break;

          case "dynamax_end":
            await this.playDynamaxEndAnimation(
              ev.side,
              ev.currentHp,
              ev.maxHp,
              ev.spriteFront,
              ev.spriteBack,
              uiCallbacks,
              ev.showdownFront,
              ev.showdownBack
            );
            break;

          case "protect":
            await this.playProtectAnimation(ev.side);
            break;

          default:
            break;
        }
      }

      this.isPlaying = false;
    }

    // --- GEOMETRIC COORDINATES & TRAJECTORIES ---

    getSpriteAnchor(side) {
      const vfxLayer = document.getElementById("battleVfxLayer");
      const spriteEl = document.getElementById(side === "player" ? "playerPokemonSprite" : "rivalPokemonSprite");
      const platformEl = document.getElementById(side === "player" ? "playerPlatform" : "rivalPlatform");

      if (!vfxLayer) return { x: 0, y: 0 };
      const vfxRect = vfxLayer.getBoundingClientRect();

      if (spriteEl) {
        const sRect = spriteEl.getBoundingClientRect();
        if (sRect.width > 0 && sRect.height > 0) {
          return {
            x: sRect.left + sRect.width / 2 - vfxRect.left,
            y: sRect.top + sRect.height * 0.55 - vfxRect.top,
          };
        }
      }

      if (platformEl) {
        const pRect = platformEl.getBoundingClientRect();
        return {
          x: pRect.left + pRect.width / 2 - vfxRect.left,
          y: pRect.top + pRect.height * 0.45 - vfxRect.top,
        };
      }

      // Default relative coordinates
      return side === "player"
        ? { x: vfxRect.width * 0.28, y: vfxRect.height * 0.68 }
        : { x: vfxRect.width * 0.72, y: vfxRect.height * 0.32 };
    }

    getTrajectory(attackerSide, targetSide) {
      const start = this.getSpriteAnchor(attackerSide);
      const end = this.getSpriteAnchor(targetSide);
      const deltaX = end.x - start.x;
      const deltaY = end.y - start.y;
      const distance = Math.hypot(deltaX, deltaY);
      const angleRad = Math.atan2(deltaY, deltaX);
      const angleDeg = (angleRad * 180) / Math.PI;

      return {
        startX: start.x,
        startY: start.y,
        endX: end.x,
        endY: end.y,
        deltaX,
        deltaY,
        distance,
        angleDeg,
      };
    }

    // --- SPRITE REACTIONS & PHYSICAL DYNAMICS ---

    async playAnticipation(side) {
      const spriteEl = document.getElementById(side === "player" ? "playerPokemonSprite" : "rivalPokemonSprite");
      if (!spriteEl) return;
      spriteEl.classList.add("anim-anticipate");
      await this.delay(120);
      spriteEl.classList.remove("anim-anticipate");
    }

    async playPhysicalLunge(side) {
      const spriteEl = document.getElementById(side === "player" ? "playerPokemonSprite" : "rivalPokemonSprite");
      if (!spriteEl) return;
      const animClass = side === "player" ? "anim-lunge-player" : "anim-lunge-rival";
      spriteEl.classList.add(animClass);
      await this.delay(360);
      spriteEl.classList.remove(animClass);
    }

    async playHitAnimation(targetSide, isCrit) {
      const spriteEl = document.getElementById(targetSide === "player" ? "playerPokemonSprite" : "rivalPokemonSprite");
      if (!spriteEl) return;

      const animClass = isCrit ? "anim-crit-shake" : "anim-hit-recoil";
      spriteEl.classList.add(animClass);

      if (isCrit) {
        document.body.classList.add("screen-flash-crit");
      }

      await this.delay(420);
      spriteEl.classList.remove(animClass);
      document.body.classList.remove("screen-flash-crit");
    }

    async playMissVfx(targetSide) {
      const spriteEl = document.getElementById(targetSide === "player" ? "playerPokemonSprite" : "rivalPokemonSprite");
      const dodgeClass = targetSide === "player" ? "anim-dodge-player" : "anim-dodge-rival";

      if (spriteEl) {
        spriteEl.classList.add(dodgeClass);
      }

      const vfxContainer = document.getElementById("battleVfxLayer");
      if (vfxContainer) {
        const anchor = this.getSpriteAnchor(targetSide);
        const missEl = document.createElement("div");
        missEl.className = "vfx-miss-text";
        missEl.style.left = `${anchor.x}px`;
        missEl.style.top = `${anchor.y - 45}px`;
        missEl.textContent = (window.I18n && typeof window.I18n.t === "function")
          ? window.I18n.t("battle_sim.vfx_miss")
          : "Â¡FALLÃ“!";
        vfxContainer.appendChild(missEl);
        setTimeout(() => missEl.remove(), 1000);
      }

      await this.delay(450);
      if (spriteEl) spriteEl.classList.remove(dodgeClass);
    }

    showDamageCallout(targetSide, damage, { isCrit = false, effectiveness = 1 } = {}) {
      const vfxContainer =
        document.getElementById("battleVfxLayer") || document.getElementById("vfxLayer");
      const anchor = this.getSpriteAnchor(targetSide);
      if (!vfxContainer || !anchor) return;

      const el = document.createElement("div");
      const effClass =
        effectiveness > 1 ? "is-super" : effectiveness > 0 && effectiveness < 1 ? "is-resisted" : "";
      el.className = `vfx-damage-callout ${isCrit ? "is-crit" : ""} ${effClass}`.trim();
      el.style.left = `${anchor.x}px`;
      el.style.top = `${anchor.y - 35}px`;

      const amountEl = document.createElement("span");
      amountEl.className = "vfx-damage-amount";
      amountEl.textContent = `-${damage}`;
      el.appendChild(amountEl);

      const tags = [];
      if (isCrit) tags.push("¡CRÍTICO!");
      if (effectiveness > 1) tags.push("¡Súper eficaz!");
      else if (effectiveness > 0 && effectiveness < 1) tags.push("No muy eficaz");

      if (tags.length > 0) {
        const tagEl = document.createElement("span");
        tagEl.className = "vfx-damage-tag";
        tagEl.textContent = tags.join(" · ");
        el.appendChild(tagEl);
      }

      vfxContainer.appendChild(el);
      setTimeout(() => el.remove(), 1100);
    }

    showHealCallout(side, amount) {
      const vfxContainer =
        document.getElementById("battleVfxLayer") || document.getElementById("vfxLayer");
      const anchor = this.getSpriteAnchor(side);
      if (!vfxContainer || !anchor) return;

      const el = document.createElement("div");
      el.className = "vfx-damage-callout is-heal";
      el.style.left = `${anchor.x}px`;
      el.style.top = `${anchor.y - 35}px`;

      const amountEl = document.createElement("span");
      amountEl.className = "vfx-damage-amount";
      amountEl.textContent = typeof amount === "number" && amount > 0 ? `+${amount}` : "+HP";
      el.appendChild(amountEl);

      vfxContainer.appendChild(el);
      setTimeout(() => el.remove(), 1100);
    }

    async playImmuneVfx(targetSide) {
      const vfxContainer = document.getElementById("battleVfxLayer");
      if (vfxContainer) {
        const anchor = this.getSpriteAnchor(targetSide);
        const immEl = document.createElement("div");
        immEl.className = "vfx-blocked-text";
        immEl.style.left = `${anchor.x}px`;
        immEl.style.top = `${anchor.y - 45}px`;
        immEl.textContent = (window.I18n && typeof window.I18n.t === "function")
          ? window.I18n.t("battle_sim.vfx_immune")
          : "Â¡NO AFECTA!";
        vfxContainer.appendChild(immEl);
        setTimeout(() => immEl.remove(), 700);
      }
      await this.delay(400);
    }

    async playFaintAnimation(side) {
      if (window.BattleAudio) {
        window.BattleAudio.playFaint();
      }
      const spriteEl = document.getElementById(side === "player" ? "playerPokemonSprite" : "rivalPokemonSprite");
      const shadowEl = document.getElementById(side === "player" ? "playerShadow" : "rivalShadow");
      const cloudsEl = document.getElementById(side === "player" ? "playerDynamaxClouds" : "rivalDynamaxClouds");

      // Hide Dynamax clouds and remove aura/scales immediately upon fainting
      if (cloudsEl) {
        cloudsEl.style.display = "none";
      }
      if (spriteEl) {
        spriteEl.classList.remove(
          "dynamax-scaled",
          "dynamax-aura",
          "gigantamax-aura",
          "mega-evolved-glow",
          "terastallized-glow",
          "anim-dynamax-grow",
          "anim-dynamax-shrink",
          "anim-terastallize",
          "anim-hit-recoil",
          "anim-crit-shake"
        );
        spriteEl.classList.add("anim-faint-sink");
      }
      if (shadowEl) shadowEl.style.opacity = "0";

      await this.delay(750);
      if (spriteEl) {
        spriteEl.classList.remove("anim-faint-sink");
        spriteEl.style.opacity = "0";
      }
      this.updateStatusAura(side, null);
    }

    async playSwitchAnimation(side, toPokemon, callback) {
      if (window.BattleAudio) {
        window.BattleAudio.playPokeballThrow();
        setTimeout(() => window.BattleAudio.playPokemonCry(toPokemon), 260);
      }
      const spriteEl = document.getElementById(side === "player" ? "playerPokemonSprite" : "rivalPokemonSprite");
      const shadowEl = document.getElementById(side === "player" ? "playerShadow" : "rivalShadow");
      const cloudsEl = document.getElementById(side === "player" ? "playerDynamaxClouds" : "rivalDynamaxClouds");

      // Clean up transformation decorations when switching out
      if (cloudsEl) {
        cloudsEl.style.display = "none";
      }
      if (spriteEl) {
        spriteEl.classList.remove(
          "dynamax-scaled",
          "dynamax-aura",
          "gigantamax-aura",
          "mega-evolved-glow",
          "terastallized-glow",
          "anim-dynamax-grow",
          "anim-dynamax-shrink",
          "anim-terastallize",
          "anim-faint-sink",
          "anim-hit-recoil",
          "anim-crit-shake"
        );
      }

      // 1. Switch out (red return beam)
      if (spriteEl && spriteEl.style.opacity !== "0") {
        spriteEl.classList.add("anim-switch-out");
        await this.delay(380);
        spriteEl.classList.remove("anim-switch-out");
      }

      // 2. Callback to update state & UI
      if (callback) callback(side, toPokemon);

      // 3. Switch in with Pokéball burst
      if (spriteEl) {
        spriteEl.style.opacity = "1";
        if (shadowEl) shadowEl.style.opacity = "1";
        spriteEl.classList.add("anim-switch-in");
        this.playPokeballBurst(side);
        if (toPokemon && toPokemon.shiny) {
          setTimeout(() => this.playShinyEntrance(side), 160);
        }
        await this.delay(480);
        spriteEl.classList.remove("anim-switch-in");
      }
    }

    playPokeballBurst(side) {
      const vfxContainer = document.getElementById("battleVfxLayer");
      if (!vfxContainer) return;
      const anchor = this.getSpriteAnchor(side);

      const burst = document.createElement("div");
      burst.className = "pokeball-burst-ring";
      burst.style.left = `${anchor.x}px`;
      burst.style.top = `${anchor.y}px`;

      vfxContainer.appendChild(burst);
      setTimeout(() => burst.remove(), 600);
    }

    playShinyEntrance(side) {
      const vfxContainer = document.getElementById("battleVfxLayer");
      if (!vfxContainer) return;
      const anchor = this.getSpriteAnchor(side);
      const spriteEl = document.getElementById(
        side === "player" ? "playerPokemonSprite" : "rivalPokemonSprite"
      );

      if (spriteEl) {
        spriteEl.classList.add("anim-shiny-flash");
        setTimeout(() => spriteEl.classList.remove("anim-shiny-flash"), 950);
      }

      // Golden/white radial aura ring
      const ring = document.createElement("div");
      ring.className = "shiny-entrance-ring";
      ring.style.left = `${anchor.x}px`;
      ring.style.top = `${anchor.y}px`;
      vfxContainer.appendChild(ring);
      setTimeout(() => ring.remove(), 900);

      // Classic shiny star burst (12 stars radiating outward + twinkling)
      const starCount = 12;
      for (let i = 0; i < starCount; i++) {
        const star = document.createElement("div");
        star.className = "shiny-sparkle-star";
        const angle = (i / starCount) * Math.PI * 2 + (Math.random() * 0.25 - 0.125);
        const dist = 48 + Math.random() * 46;
        const tx = Math.cos(angle) * dist;
        const ty = Math.sin(angle) * dist - 10;
        const delay = Math.floor(Math.random() * 140);
        const scale = 0.75 + Math.random() * 0.65;

        star.style.left = `${anchor.x}px`;
        star.style.top = `${anchor.y}px`;
        star.style.setProperty("--tx", `${tx.toFixed(1)}px`);
        star.style.setProperty("--ty", `${ty.toFixed(1)}px`);
        star.style.setProperty("--s", scale.toFixed(2));
        star.style.animationDelay = `${delay}ms`;
        star.textContent = "✦";

        vfxContainer.appendChild(star);
        setTimeout(() => star.remove(), 1100 + delay);
      }
    }

    // --- MODULAR MOVE VFX FAMILIES WITH TRAJECTORIES ---

    async playMoveVfx(moveType, category, moveName, targetSide, attackerSide) {
      if (window.BattleAudio) {
        window.BattleAudio.playAttackSound(moveType, category);
      }
      const vfxContainer = document.getElementById("battleVfxLayer");
      if (!vfxContainer) return;

      const traj = this.getTrajectory(attackerSide, targetSide);
      const typeKey = (moveType || "normal").toLowerCase();
      const moveSlug = (moveName || "").toLowerCase();

      if (window.BattleVfxEngine) {
        await window.BattleVfxEngine.play(vfxContainer, traj, typeKey, category, moveName, this.speed);
        return;
      }

      // Special handling for Earthquake / Ground arena-wide quakes
      if (typeKey === "ground" && (moveSlug.includes("earthquake") || moveSlug.includes("terremoto") || moveSlug.includes("magnitude"))) {
        const stadiumEl = document.getElementById("battleStadium");
        if (stadiumEl) {
          stadiumEl.classList.add("stadium-screen-quake");
          setTimeout(() => stadiumEl.classList.remove("stadium-screen-quake"), 700);
        }
        await this.delay(500);
        return;
      }

      // Status moves: elemental aura ring instead of physical slash
      if (category === "status") {
        await this.renderStatusAura(vfxContainer, traj.endX, traj.endY, typeKey);
        return;
      }

      // Special handling for Beam attacks (Thunderbolt, Ice Beam, Hyper Beam, Dragon Pulse)
      const isBeam = moveSlug.includes("beam") || moveSlug.includes("rayo") || moveSlug.includes("pulse") || moveSlug.includes("pulso") || moveSlug.includes("hyper");
      if (isBeam && traj.distance > 0) {
        await this.renderEnergyBeam(vfxContainer, traj, typeKey);
        await this.playHitBurst(vfxContainer, traj.endX, traj.endY, typeKey);
        return;
      }

      // Special handling for Projectiles (Flamethrower, Shadow Ball, Energy Ball, Hydro Pump)
      const isProjectile = category === "special" || moveSlug.includes("ball") || moveSlug.includes("bomba") || moveSlug.includes("lanzallamas") || moveSlug.includes("rock");
      if (isProjectile) {
        await this.renderBallisticProjectile(vfxContainer, traj, typeKey);
        await this.playHitBurst(vfxContainer, traj.endX, traj.endY, typeKey);
        return;
      }

      // Physical Slashing / Claws / Punches: directional dash from attacker to target + angled slash
      if (traj.distance > 0) {
        await this.renderDashStreak(vfxContainer, traj, typeKey);
      }
      await this.renderPhysicalSlash(vfxContainer, traj.endX, traj.endY, typeKey, traj.angleDeg);
      await this.playHitBurst(vfxContainer, traj.endX, traj.endY, typeKey);
    }

    getTypeVfxPalette(typeKey) {
      const palettes = {
        fire: { color: "#ff6b35", glow: "rgba(255, 107, 53, 0.85)" },
        water: { color: "#38bdf8", glow: "rgba(56, 189, 248, 0.85)" },
        electric: { color: "#facc15", glow: "rgba(250, 204, 21, 0.9)" },
        grass: { color: "#4ade80", glow: "rgba(74, 222, 128, 0.85)" },
        ice: { color: "#67e8f9", glow: "rgba(103, 232, 249, 0.9)" },
        fighting: { color: "#ef4444", glow: "rgba(239, 68, 68, 0.85)" },
        poison: { color: "#c084fc", glow: "rgba(192, 132, 252, 0.85)" },
        ground: { color: "#d97706", glow: "rgba(217, 119, 6, 0.85)" },
        flying: { color: "#93c5fd", glow: "rgba(147, 197, 253, 0.85)" },
        psychic: { color: "#f472b6", glow: "rgba(244, 114, 182, 0.9)" },
        bug: { color: "#a3e635", glow: "rgba(163, 230, 53, 0.85)" },
        rock: { color: "#ca8a04", glow: "rgba(202, 138, 4, 0.85)" },
        ghost: { color: "#818cf8", glow: "rgba(129, 140, 248, 0.85)" },
        dragon: { color: "#6366f1", glow: "rgba(99, 102, 241, 0.9)" },
        dark: { color: "#64748b", glow: "rgba(100, 116, 139, 0.85)" },
        steel: { color: "#cbd5e1", glow: "rgba(203, 213, 225, 0.9)" },
        fairy: { color: "#f9a8d4", glow: "rgba(249, 168, 212, 0.9)" },
        normal: { color: "#e2e8f0", glow: "rgba(226, 232, 240, 0.85)" },
      };
      return palettes[typeKey] || palettes.normal;
    }

    getTypeEffectVariant(typeKey) {
      switch (typeKey) {
        case "fire":
          return "fire";
        case "water":
          return "water";
        case "electric":
          return "electric";
        case "ice":
          return "ice";
        case "grass":
        case "bug":
          return "leaf";
        case "psychic":
        case "fairy":
        case "dragon":
          return "mystic";
        case "poison":
        case "ghost":
        case "dark":
          return "bubble";
        case "rock":
        case "ground":
        case "steel":
          return "shard";
        default:
          return "spark";
      }
    }

    applyTypePalette(el, typeKey) {
      const pal = this.getTypeVfxPalette(typeKey);
      el.style.setProperty("--vfx-color", pal.color);
      el.style.setProperty("--vfx-glow", pal.glow);
    }

    async renderDashStreak(container, traj, typeKey) {
      const streak = document.createElement("div");
      streak.className = "vfx-dash-streak";
      this.applyTypePalette(streak, typeKey);
      streak.style.left = `${traj.startX}px`;
      streak.style.top = `${traj.startY}px`;
      streak.style.width = `${traj.distance}px`;
      streak.style.transform = `rotate(${traj.angleDeg}deg)`;
      container.appendChild(streak);
      await this.delay(160);
      streak.remove();
    }

    async renderStatusAura(container, x, y, typeKey) {
      const aura = document.createElement("div");
      aura.className = "vfx-status-aura";
      this.applyTypePalette(aura, typeKey);
      aura.style.left = `${x}px`;
      aura.style.top = `${y}px`;
      container.appendChild(aura);
      await this.delay(380);
      aura.remove();
    }

    async renderBallisticProjectile(container, traj, typeKey) {
      const proj = document.createElement("div");
      proj.className = `vfx-ballistic-projectile projectile-${this.getProjectileClass(typeKey)}`;
      this.applyTypePalette(proj, typeKey);
      proj.style.left = `${traj.startX}px`;
      proj.style.top = `${traj.startY}px`;
      container.appendChild(proj);

      const durationMs = Math.max(180, Math.min(380, traj.distance / 1.4));
      const startTime = performance.now();
      let lastTrailTime = 0;

      await new Promise((resolve) => {
        const step = (now) => {
          const progress = Math.min(1, (now - startTime) / durationMs);
          const curX = traj.startX + traj.deltaX * progress;
          // Arc trajectory for realism
          const arcOffset = Math.sin(progress * Math.PI) * -35;
          const curY = traj.startY + traj.deltaY * progress + arcOffset;

          proj.style.left = `${curX}px`;
          proj.style.top = `${curY}px`;

          if (now - lastTrailTime > 28 && progress < 0.95) {
            lastTrailTime = now;
            const trail = document.createElement("div");
            trail.className = "vfx-trail-particle";
            this.applyTypePalette(trail, typeKey);
            trail.style.left = `${curX}px`;
            trail.style.top = `${curY}px`;
            container.appendChild(trail);
            setTimeout(() => trail.remove(), 220);
          }

          if (progress < 1) {
            requestAnimationFrame(step);
          } else {
            proj.remove();
            resolve();
          }
        };
        requestAnimationFrame(step);
      });
    }

    getProjectileClass(typeKey) {
      switch (typeKey) {
        case "fire": return "fire";
        case "water": return "water";
        case "electric": return "electric";
        case "ghost":
        case "dark": return "shadow";
        case "grass":
        case "bug": return "grass";
        case "ice": return "ice";
        case "psychic": return "psychic";
        case "fairy": return "fairy";
        case "dragon": return "dragon";
        case "rock":
        case "ground": return "rock";
        case "steel": return "steel";
        case "poison": return "poison";
        case "flying": return "flying";
        case "fighting": return "fighting";
        case "normal":
        default: return "normal";
      }
    }

    async renderEnergyBeam(container, traj, typeKey) {
      const origin = document.createElement("div");
      origin.className = "vfx-beam-origin";
      this.applyTypePalette(origin, typeKey);
      origin.style.left = `${traj.startX}px`;
      origin.style.top = `${traj.startY}px`;
      container.appendChild(origin);

      const beam = document.createElement("div");
      beam.className = `vfx-energy-beam beam-${this.getBeamClass(typeKey)}`;
      this.applyTypePalette(beam, typeKey);
      beam.style.left = `${traj.startX}px`;
      beam.style.top = `${traj.startY}px`;
      beam.style.width = `${traj.distance}px`;
      beam.style.transform = `rotate(${traj.angleDeg}deg)`;

      container.appendChild(beam);
      await this.delay(380);
      origin.remove();
      beam.remove();
    }

    getBeamClass(typeKey) {
      switch (typeKey) {
        case "electric": return "electric";
        case "ice": return "ice";
        case "dragon": return "dragon";
        case "fire": return "fire";
        case "water": return "water";
        case "grass":
        case "bug": return "grass";
        case "psychic": return "psychic";
        case "fairy": return "fairy";
        case "ghost":
        case "dark": return "dark";
        case "poison": return "poison";
        case "steel": return "steel";
        case "ground":
        case "rock": return "rock";
        case "fighting": return "fighting";
        case "flying": return "flying";
        case "normal":
        default: return "hyper";
      }
    }

    async renderPhysicalSlash(container, x, y, typeKey, angleDeg = 0) {
      const slash = document.createElement("div");
      slash.className = `vfx-slash-arc slash-${typeKey}`;
      this.applyTypePalette(slash, typeKey);
      slash.style.left = `${x}px`;
      slash.style.top = `${y}px`;
      slash.style.transform = `translate(-50%, -50%) rotate(${angleDeg}deg)`;

      container.appendChild(slash);
      await this.delay(300);
      slash.remove();
    }

    async playHitBurst(container, x, y, typeKey) {
      const variant = this.getTypeEffectVariant(typeKey);
      const burst = document.createElement("div");
      burst.className = `vfx-elemental-burst burst-${this.getBurstClass(typeKey)} vfx-variant-${variant}`;
      this.applyTypePalette(burst, typeKey);
      burst.style.left = `${x}px`;
      burst.style.top = `${y}px`;
      container.appendChild(burst);

      // Water / Mystic types also emit an expanding shockwave ring
      if (variant === "water" || variant === "mystic") {
        const ring = document.createElement("div");
        ring.className = `vfx-type-ring vfx-variant-${variant}`;
        this.applyTypePalette(ring, typeKey);
        ring.style.left = `${x}px`;
        ring.style.top = `${y}px`;
        container.appendChild(ring);
        setTimeout(() => ring.remove(), 420);
      }

      const particleCount = variant === "electric" ? 10 : 8;
      for (let i = 0; i < particleCount; i++) {
        const angle = (Math.PI * 2 * i) / particleCount + (Math.random() * 0.4 - 0.2);
        const dist = 36 + Math.random() * 28;
        const p = document.createElement("div");
        p.className = `vfx-burst-particle vfx-variant-${variant}`;
        this.applyTypePalette(p, typeKey);
        p.style.left = `${x}px`;
        p.style.top = `${y}px`;
        let tx = Math.cos(angle) * dist;
        let ty = Math.sin(angle) * dist;
        // Fire embers & toxic/shadow bubbles drift upward
        if (variant === "fire" || variant === "bubble") {
          ty -= 24;
        }
        p.style.setProperty("--tx", `${tx}px`);
        p.style.setProperty("--ty", `${ty}px`);
        p.style.setProperty("--rot", `${Math.round((angle * 180) / Math.PI)}deg`);
        container.appendChild(p);
        setTimeout(() => p.remove(), 400);
      }

      await this.delay(400);
      burst.remove();
    }

    getBurstClass(typeKey) {
      switch (typeKey) {
        case "fire": return "fire";
        case "water": return "water";
        case "electric": return "electric";
        case "grass":
        case "bug": return "grass";
        case "ice": return "ice";
        case "ghost":
        case "dark": return "shadow";
        case "psychic": return "psychic";
        case "fairy": return "fairy";
        case "dragon": return "dragon";
        case "steel": return "steel";
        case "poison": return "poison";
        case "ground":
        case "rock": return "rock";
        case "fighting": return "fighting";
        case "flying": return "flying";
        case "normal":
        default: return "normal";
      }
    }

    // --- DEFENSIVE BARRIERS & HEALING ---

    async playMaxGuardAnimation(side) {
      const vfxContainer = document.getElementById("battleVfxLayer");
      if (!vfxContainer) return;
      const anchor = this.getSpriteAnchor(side);

      const barrier = document.createElement("div");
      barrier.className = "vfx-shield-barrier";
      barrier.style.left = `${anchor.x}px`;
      barrier.style.top = `${anchor.y}px`;

      vfxContainer.appendChild(barrier);
      await this.delay(650);
      barrier.remove();
    }

    async playBlockedAnimation(targetSide) {
      const vfxContainer = document.getElementById("battleVfxLayer");
      if (!vfxContainer) return;
      const anchor = this.getSpriteAnchor(targetSide);

      const blockEl = document.createElement("div");
      blockEl.className = "vfx-blocked-text";
      blockEl.style.left = `${anchor.x}px`;
      blockEl.style.top = `${anchor.y - 35}px`;
      blockEl.textContent = (window.I18n && typeof window.I18n.t === "function")
        ? window.I18n.t("battle_sim.vfx_protected")
        : "Â¡PROTEGIDO!";

      vfxContainer.appendChild(blockEl);
      await this.delay(500);
      blockEl.remove();
    }

    async playHealVfx(side) {
      const vfxContainer = document.getElementById("battleVfxLayer");
      if (!vfxContainer) return;
      const anchor = this.getSpriteAnchor(side);

      const healEl = document.createElement("div");
      healEl.className = "vfx-heal-pillar";
      healEl.style.left = `${anchor.x}px`;
      healEl.style.top = `${anchor.y}px`;
      healEl.innerHTML = "<span>âœ¨ ðŸ’š âœ¨</span>";

      vfxContainer.appendChild(healEl);
      await this.delay(600);
      healEl.remove();
    }

    async playStatChangeVfx(side, direction) {
      const vfxContainer = document.getElementById("battleVfxLayer");
      if (!vfxContainer) return;
      const anchor = this.getSpriteAnchor(side);

      const arrow = document.createElement("div");
      arrow.className = `vfx-stat-arrow vfx-stat-${direction}`;
      arrow.style.left = `${anchor.x}px`;
      arrow.style.top = `${anchor.y}px`;
      arrow.textContent = direction === "up" ? "â–²â–²" : "â–¼â–¼";

      vfxContainer.appendChild(arrow);
      await this.delay(500);
      arrow.remove();
    }

    async playItemTriggerVfx(side, itemKey) {
      const vfxContainer = document.getElementById("battleVfxLayer");
      if (!vfxContainer) return;
      const anchor = this.getSpriteAnchor(side);

      const itemEl = document.createElement("div");
      itemEl.className = "vfx-item-popup";
      itemEl.style.left = `${anchor.x}px`;
      itemEl.style.top = `${anchor.y - 45}px`;
      itemEl.innerHTML = `<span class="badge bg-warning text-dark font-weight-bold">ðŸ›¡ï¸ ${(itemKey || "").toUpperCase()}</span>`;

      vfxContainer.appendChild(itemEl);
      await this.delay(550);
      itemEl.remove();
    }

    // --- ANNOUNCEMENT BANNERS (ABILITY, WEATHER, TERRAIN) ---

    showAnnouncementBanner(options) {
      const banner = document.getElementById("abilityBanner");
      if (!banner) return;

      if (this._bannerTimeout) {
        clearTimeout(this._bannerTimeout);
        this._bannerTimeout = null;
      }

      const { side = "field", categoryLabel = "", title = "", icon = "⚡" } = options;

      // Force restart of CSS animation
      banner.style.display = "none";
      banner.offsetHeight; // trigger reflow

      banner.className = `ability-announcement-banner ${side === "player" ? "player-side" : side === "rival" ? "rival-side" : "field-side"}`;
      banner.innerHTML = `
        <span class="ability-banner-icon">${icon}</span>
        <div>
          <span style="font-size: 0.72rem; color: #94a3b8; display: block; text-transform: uppercase; letter-spacing: 0.5px;">${categoryLabel}</span>
          <span class="ability-banner-name">${title}</span>
        </div>
      `;
      banner.style.display = "flex";

      this._bannerTimeout = setTimeout(() => {
        banner.style.display = "none";
      }, 2700);
    }

    async playAbilityTrigger(side, abilityKey, abilityName) {
      const displayName = abilityName || abilityKey || "Habilidad";
      const abilityLabel = (window.I18n && typeof window.I18n.t === "function")
        ? window.I18n.t("battle_sim.ability_label_banner")
        : "HABILIDAD";

      this.showAnnouncementBanner({
        side,
        categoryLabel: abilityLabel,
        title: displayName,
        icon: "⚡"
      });

      await this.delay(1200);
    }

    // --- PERSISTENT WEATHER & TERRAIN MANAGEMENT ---

    async setWeather(weatherKey) {
      this.currentWeather = weatherKey;
      const sky = document.getElementById("battleSky");
      const weatherLayer = document.getElementById("battleWeatherLayer");
      if (!sky || !weatherLayer) return;

      // Clean old weather classes
      sky.classList.remove("weather-sun", "weather-rain", "weather-sandstorm", "weather-hail", "weather-snow");
      weatherLayer.classList.remove("weather-sun", "weather-rain", "weather-sandstorm", "weather-hail", "weather-snow", "active");
      weatherLayer.innerHTML = "";
      if (this.weatherInterval) clearInterval(this.weatherInterval);

      if (!weatherKey) return;

      const weatherNames = {
        sun: { name: "Sol Abrasador", icon: "☀️" },
        rain: { name: "Lluvia Intensa", icon: "🌧️" },
        sandstorm: { name: "Tormenta de Arena", icon: "🌪️" },
        hail: { name: "Granizo", icon: "🌨️" },
        snow: { name: "Nevada Intensa", icon: "❄️" }
      };

      const wInfo = weatherNames[weatherKey] || { name: weatherKey.toUpperCase(), icon: "🌤️" };
      this.showAnnouncementBanner({
        side: "field",
        categoryLabel: "CLIMA",
        title: wInfo.name,
        icon: wInfo.icon
      });

      const wClass = `weather-${weatherKey === "snow" ? "hail" : weatherKey}`;
      sky.classList.add(wClass);
      weatherLayer.classList.add(wClass, "active");

      // Spawn weather particle systems
      if (weatherKey === "rain") {
        for (let i = 0; i < 45; i++) {
          const drop = document.createElement("div");
          drop.className = "weather-rain-drop";
          drop.style.left = `${Math.random() * 115}%`;
          drop.style.animationDelay = `${Math.random() * 0.55}s`;
          drop.style.animationDuration = `${0.38 + Math.random() * 0.18}s`;
          weatherLayer.appendChild(drop);
        }
        for (let i = 0; i < 12; i++) {
          const splash = document.createElement("div");
          splash.className = "weather-rain-splash";
          splash.style.left = `${5 + Math.random() * 90}%`;
          splash.style.bottom = `${4 + Math.random() * 24}%`;
          splash.style.animationDelay = `${Math.random() * 0.8}s`;
          weatherLayer.appendChild(splash);
        }
      } else if (weatherKey === "sun") {
        const orb = document.createElement("div");
        orb.className = "weather-sun-orb";
        weatherLayer.appendChild(orb);

        const shimmer = document.createElement("div");
        shimmer.className = "sun-heat-shimmer";
        weatherLayer.appendChild(shimmer);

        [22, 42, 65].forEach((pos, idx) => {
          const ray = document.createElement("div");
          ray.className = "weather-sun-ray";
          ray.style.left = `${pos}%`;
          ray.style.animationDelay = `${idx * 0.6}s`;
          weatherLayer.appendChild(ray);
        });
      } else if (weatherKey === "sandstorm") {
        const haze = document.createElement("div");
        haze.className = "weather-sand-haze";
        weatherLayer.appendChild(haze);

        for (let i = 0; i < 36; i++) {
          const sand = document.createElement("div");
          sand.className = "sand-particle";
          const size = 3 + Math.random() * 5;
          sand.style.width = `${size}px`;
          sand.style.height = `${size}px`;
          sand.style.right = `${-20 + Math.random() * 100}%`;
          sand.style.top = `${Math.random() * 95}%`;
          sand.style.animationDelay = `${Math.random() * 0.7}s`;
          sand.style.animationDuration = `${0.4 + Math.random() * 0.25}s`;
          weatherLayer.appendChild(sand);
        }
      } else if (weatherKey === "hail" || weatherKey === "snow") {
        const isHail = weatherKey === "hail";
        for (let i = 0; i < (isHail ? 30 : 26); i++) {
          const flake = document.createElement("div");
          flake.className = isHail ? "snow-flake weather-hail-chunk" : "snow-flake";
          const size = isHail ? 5 + Math.random() * 5 : 4 + Math.random() * 6;
          flake.style.width = `${size}px`;
          flake.style.height = `${size}px`;
          flake.style.left = `${Math.random() * 100}%`;
          flake.style.animationDelay = `${Math.random() * (isHail ? 0.9 : 2)}s`;
          flake.style.animationDuration = `${(isHail ? 0.65 : 1.8) + Math.random() * 0.6}s`;
          weatherLayer.appendChild(flake);
        }
      }

      await this.delay(500);
    }

    async clearWeather() {
      await this.setWeather(null);
    }

    async setTerrain(terrainKey) {
      this.currentTerrain = terrainKey;
      const terrainLayer = document.getElementById("battleTerrainLayer");
      if (!terrainLayer) return;

      terrainLayer.classList.remove("terrain-electric", "terrain-grassy", "terrain-psychic", "terrain-misty", "active");
      terrainLayer.innerHTML = "";
      if (!terrainKey) return;

      terrainLayer.classList.add(`terrain-${terrainKey}`, "active");

      const count = 14;
      for (let i = 0; i < count; i++) {
        const mote = document.createElement("div");
        mote.className = `terrain-mote terrain-mote-${terrainKey}`;
        mote.style.left = `${8 + Math.random() * 84}%`;
        mote.style.bottom = `${5 + Math.random() * 30}%`;
        mote.style.animationDelay = `${Math.random() * 1.6}s`;
        mote.style.animationDuration = `${1.4 + Math.random() * 1.2}s`;
        terrainLayer.appendChild(mote);
      }

      await this.delay(450);
    }

    async clearTerrain() {
      await this.setTerrain(null);
    }

    // --- PERSISTENT STATUS AURAS ---

    updateStatusAura(side, status) {
      const auraEl = document.getElementById(side === "player" ? "playerStatusAura" : "rivalStatusAura");
      if (!auraEl) return;

      auraEl.className = "pokemon-status-aura";
      if (!status) return;

      auraEl.classList.add(`status-aura-${status}`, "active");
    }

    async playStatusVfx(side, status) {
      const vfxContainer = document.getElementById("battleVfxLayer");
      if (!vfxContainer) return;
      const anchor = this.getSpriteAnchor(side);

      const elem = document.createElement("div");
      elem.className = `vfx-status-badge vfx-status-${status}`;
      elem.style.left = `${anchor.x}px`;
      elem.style.top = `${anchor.y - 45}px`;

      const icons = { par: "âš¡", brn: "ðŸ”¥", psn: "â˜ ï¸", tox: "â˜£ï¸", slp: "ðŸ’¤", frz: "â„ï¸" };
      elem.textContent = icons[status] || "âš ï¸";

      vfxContainer.appendChild(elem);
      await this.delay(420);
      elem.remove();
    }

    // --- MEGA EVOLUTION & DYNAMAX CINEMATICS ---

    async playMegaEvolutionAnimation(side, name, newTypes, newAbility, spriteFront, spriteBack, uiCallbacks, showdownFront, showdownBack) {
      const vfxContainer = document.getElementById("battleVfxLayer");
      const spriteEl = document.getElementById(side === "player" ? "playerPokemonSprite" : "rivalPokemonSprite");
      const anchor = this.getSpriteAnchor(side);

      if (vfxContainer) {
        const megaBurst = document.createElement("div");
        megaBurst.className = "vfx-mega-burst";
        megaBurst.style.left = `${anchor.x}px`;
        megaBurst.style.top = `${anchor.y}px`;
        megaBurst.innerHTML = `
          <div class="mega-symbol-ring"></div>
          <div class="mega-crystal-glow"></div>
        `;
        vfxContainer.appendChild(megaBurst);
        setTimeout(() => megaBurst.remove(), 1100);
      }

      if (spriteEl) {
        spriteEl.classList.add("anim-mega-evolve");
      }

      await this.delay(550);

      if (spriteEl && typeof window._setBattleSpriteBySide === "function") {
        window._setBattleSpriteBySide(side);
      }

      if (uiCallbacks && uiCallbacks.onMegaEvolution) {
        uiCallbacks.onMegaEvolution(side, name, newTypes, newAbility, spriteFront, spriteBack);
      }

      await this.delay(550);
      if (spriteEl) {
        spriteEl.classList.remove("anim-mega-evolve");
        spriteEl.classList.add("mega-evolved-glow");
        spriteEl.style.opacity = "1";
      }
    }

    async playTerastallizeAnimation(side, name, teraType, newTypes, uiCallbacks) {
      const vfxContainer = document.getElementById("battleVfxLayer");
      const spriteEl = document.getElementById(side === "player" ? "playerPokemonSprite" : "rivalPokemonSprite");
      const anchor = this.getSpriteAnchor(side);
      const typeKey = (teraType || "normal").toLowerCase();

      if (vfxContainer) {
        const teraBurst = document.createElement("div");
        teraBurst.className = "vfx-tera-burst";
        teraBurst.style.left = `${anchor.x}px`;
        teraBurst.style.top = `${anchor.y}px`;
        teraBurst.innerHTML = `
          <div class="tera-gem-crown tera-crown-${typeKey}"></div>
          <div class="tera-crystal-aura"></div>
        `;
        vfxContainer.appendChild(teraBurst);
        setTimeout(() => teraBurst.remove(), 1200);
      }

      if (spriteEl) {
        spriteEl.classList.add("anim-terastallize");
        spriteEl.style.opacity = "1";
      }

      await this.delay(550);

      if (uiCallbacks && uiCallbacks.onTerastallize) {
        uiCallbacks.onTerastallize(side, teraType);
      }

      await this.delay(550);

      if (spriteEl) {
        spriteEl.classList.remove("anim-terastallize");
        spriteEl.classList.add("terastallized-glow", `tera-glow-${typeKey}`);
        spriteEl.style.opacity = "1";
      }
    }

    async playDynamaxStartAnimation(
      side,
      isGigantamax,
      name,
      spriteFront,
      spriteBack,
      currentHp,
      maxHp,
      dynamaxTurnsLeft,
      uiCallbacks,
      showdownFront,
      showdownBack
    ) {
      const vfxContainer = document.getElementById("battleVfxLayer");
      const spriteEl = document.getElementById(side === "player" ? "playerPokemonSprite" : "rivalPokemonSprite");
      const cloudsEl = document.getElementById(side === "player" ? "playerDynamaxClouds" : "rivalDynamaxClouds");
      const anchor = this.getSpriteAnchor(side);

      if (vfxContainer) {
        const dmaxStorm = document.createElement("div");
        dmaxStorm.className = "vfx-dynamax-storm";
        dmaxStorm.style.left = `${anchor.x}px`;
        dmaxStorm.style.top = `${anchor.y}px`;
        dmaxStorm.innerHTML = `
          <div class="dynamax-crimson-pillar"></div>
        `;
        vfxContainer.appendChild(dmaxStorm);
        setTimeout(() => dmaxStorm.remove(), 1200);
      }

      if (spriteEl) {
        spriteEl.classList.add("anim-dynamax-grow");
      }

      await this.delay(650);

      // If Gigantamax, swap sprite smoothly using unified Gen IX -> I resolver
      if (isGigantamax && spriteEl && typeof window._setBattleSpriteBySide === "function") {
        window._setBattleSpriteBySide(side);
      }

      if (spriteEl) {
        spriteEl.classList.remove("anim-dynamax-grow");
        spriteEl.classList.add("dynamax-scaled");
        spriteEl.classList.add(isGigantamax ? "gigantamax-aura" : "dynamax-aura");
      }

      if (cloudsEl) {
        cloudsEl.style.display = "block";
      }

      if (uiCallbacks && uiCallbacks.onHpUpdate) {
        await uiCallbacks.onHpUpdate(side, currentHp, maxHp);
      }

      if (uiCallbacks && uiCallbacks.onDynamaxStart) {
        uiCallbacks.onDynamaxStart(side, isGigantamax, name, currentHp, maxHp, dynamaxTurnsLeft);
      }

      await this.delay(450);
    }

    async playDynamaxEndAnimation(side, currentHp, maxHp, spriteFront, spriteBack, uiCallbacks, showdownFront, showdownBack) {
      const spriteEl = document.getElementById(side === "player" ? "playerPokemonSprite" : "rivalPokemonSprite");
      const cloudsEl = document.getElementById(side === "player" ? "playerDynamaxClouds" : "rivalDynamaxClouds");

      if (cloudsEl) {
        cloudsEl.style.display = "none";
      }

      if (spriteEl) {
        spriteEl.classList.remove("dynamax-scaled", "dynamax-aura", "gigantamax-aura");
        spriteEl.classList.add("anim-dynamax-shrink");
      }

      await this.delay(550);

      if (spriteEl) {
        if (typeof window._setBattleSpriteBySide === "function") {
          window._setBattleSpriteBySide(side);
        }
        spriteEl.classList.remove("anim-dynamax-shrink");
      }

      if (uiCallbacks && uiCallbacks.onHpUpdate) {
        await uiCallbacks.onHpUpdate(side, currentHp, maxHp);
      }

      if (uiCallbacks && uiCallbacks.onDynamaxEnd) {
        uiCallbacks.onDynamaxEnd(side, currentHp, maxHp);
      }

      await this.delay(400);
    }
  }

  return new CinematicAnimationPlayer();
});
