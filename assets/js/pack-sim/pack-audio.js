// ==========================================================================
// [SECCIÓN: MÓDULO PACK-AUDIO]
// Lógica JavaScript para 'pack-audio' (síntesis realista con Tone.js y fallback Web Audio).
// ==========================================================================

/**
 * Pack Simulator - Realistic Audio Effects (Tone.js + Web Audio fallback)
 */
window.PackAudio = (() => {
  let muted = false;
  let toneInitialized = false;
  let toneLoadPromise = null;
  let fallbackCtx = null;

  function loadToneScript() {
    if (hasTone()) return Promise.resolve(true);
    if (toneLoadPromise) return toneLoadPromise;

    toneLoadPromise = new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/tone@14.8.49/build/Tone.js";
      script.crossOrigin = "anonymous";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    });
    return toneLoadPromise;
  }

  // Cargar y desbloquear Tone.js tras el primer gesto del usuario (evita warnings de AudioContext)
  function unlockAudio() {
    loadToneScript().then((loaded) => {
      if (loaded && hasTone() && window.Tone.context.state !== "running") {
        window.Tone.start().catch(() => {});
      }
    });
    window.removeEventListener("pointerdown", unlockAudio);
    window.removeEventListener("keydown", unlockAudio);
  }
  window.addEventListener("pointerdown", unlockAudio, { once: true, passive: true });
  window.addEventListener("keydown", unlockAudio, { once: true, passive: true });

  // Nodos reutilizables de Tone.js
  let masterReverb = null;
  let tearNoise = null;
  let tearFilter = null;
  let cardFlickNoise = null;
  let cardFlickFilter = null;
  let thumpSynth = null;
  let chimeSynth = null;

  function hasTone() {
    return typeof window.Tone !== "undefined";
  }

  function ensureToneNodes() {
    if (!hasTone() || toneInitialized) return;
    const Tone = window.Tone;

    masterReverb = new Tone.Reverb({
      decay: 1.6,
      wet: 0.28,
    }).toDestination();

    // Ruido para rasgado de sobre (envoltorio metálico/plástico)
    tearFilter = new Tone.Filter({
      type: "bandpass",
      frequency: 1400,
      Q: 1.8,
    }).toDestination();

    tearNoise = new Tone.Noise({
      type: "pink",
      volume: -14,
    }).connect(tearFilter);

    // Ruido corto para fricción de carta al voltear
    cardFlickFilter = new Tone.Filter({
      type: "bandpass",
      frequency: 2600,
      Q: 2.2,
    }).toDestination();

    cardFlickNoise = new Tone.Noise({
      type: "white",
      volume: -22,
    }).connect(cardFlickFilter);

    // Golpe suave de cartón / pop de aire
    thumpSynth = new Tone.MembraneSynth({
      pitchDecay: 0.03,
      octaves: 3,
      oscillator: { type: "sine" },
      envelope: { attack: 0.002, decay: 0.08, sustain: 0, release: 0.04 },
      volume: -16,
    }).toDestination();

    // Sintetizador polifónico para brillos y fanfarrias de rareza
    chimeSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "triangle" },
      envelope: {
        attack: 0.01,
        decay: 0.25,
        sustain: 0.15,
        release: 0.6,
      },
      volume: -14,
    }).connect(masterReverb);

    toneInitialized = true;
  }

  async function readyTone() {
    if (muted) return false;
    const loaded = await loadToneScript();
    if (!loaded || !hasTone()) return false;
    try {
      if (window.Tone.context.state !== "running") {
        await window.Tone.start();
      }
      ensureToneNodes();
      window.Tone.Destination.mute = muted;
      return true;
    } catch {
      return false;
    }
  }

  // Fallback Web Audio nativo por si Tone.js no carga
  function getFallbackContext() {
    if (muted) return null;
    if (!fallbackCtx && (window.AudioContext || window.webkitAudioContext)) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      fallbackCtx = new AudioCtx();
    }
    if (fallbackCtx && fallbackCtx.state === "suspended") {
      fallbackCtx.resume().catch(() => {});
    }
    return fallbackCtx;
  }

  function playFallbackTone(freq, duration, type = "sine", volume = 0.1, delay = 0) {
    const audio = getFallbackContext();
    if (!audio) return;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audio.currentTime + delay);
    gain.gain.setValueAtTime(volume, audio.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + delay + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(audio.currentTime + delay);
    osc.stop(audio.currentTime + delay + duration);
  }

  async function playPackTear() {
    if (muted) return;
    const ok = await readyTone();
    if (!ok) {
      playFallbackTone(180, 0.12, "sawtooth", 0.08, 0);
      playFallbackTone(320, 0.14, "triangle", 0.09, 0.06);
      playFallbackTone(540, 0.18, "sine", 0.1, 0.12);
      return;
    }

    const Tone = window.Tone;
    const now = Tone.now();

    // Barrido de filtro simulando el rasgado del sobre
    tearFilter.frequency.setValueAtTime(900, now);
    tearFilter.frequency.exponentialRampToValueAtTime(3400, now + 0.18);
    tearNoise.start(now);
    tearNoise.stop(now + 0.22);

    // Segundo micro-rasgado + pop de apertura
    thumpSynth.triggerAttackRelease("G2", "16n", now + 0.16);
  }

  async function playCardFlip(rarityTier = 1) {
    if (muted) return;
    const ok = await readyTone();
    if (!ok) {
      playFallbackTone(420, 0.06, "triangle", 0.06, 0);
      if (rarityTier >= 4) {
        playFallbackTone(660, 0.18, "sine", 0.1, 0.05);
      }
      return;
    }

    const Tone = window.Tone;
    const now = Tone.now();

    // Fricción de carta + toque suave de cartón
    cardFlickFilter.frequency.setValueAtTime(2200, now);
    cardFlickFilter.frequency.exponentialRampToValueAtTime(4200, now + 0.05);
    cardFlickNoise.start(now);
    cardFlickNoise.stop(now + 0.055);
    thumpSynth.triggerAttackRelease("C3", "32n", now + 0.01);

    // Efectos según rareza
    if (rarityTier >= 4 && rarityTier < 6) {
      // Holo / Rare: destello limpio
      chimeSynth.triggerAttackRelease(["E5", "B5"], "8n", now + 0.04);
    } else if (rarityTier >= 6 && rarityTier < 7) {
      // Ultra Rare / Full Art: arpegio brillante
      chimeSynth.triggerAttackRelease("C5", "16n", now + 0.03);
      chimeSynth.triggerAttackRelease("E5", "16n", now + 0.09);
      chimeSynth.triggerAttackRelease("G5", "8n", now + 0.15);
      chimeSynth.triggerAttackRelease("C6", "4n", now + 0.22);
    } else if (rarityTier >= 7) {
      // Extraordinary / SIR / Hyper Rare: fanfarria épica
      chimeSynth.triggerAttackRelease(["C5", "G5"], "16n", now + 0.02);
      chimeSynth.triggerAttackRelease("E5", "16n", now + 0.09);
      chimeSynth.triggerAttackRelease("G5", "16n", now + 0.16);
      chimeSynth.triggerAttackRelease(["C6", "E6", "G6"], "2n", now + 0.24);
    }
  }

  function setMuted(isMuted) {
    muted = Boolean(isMuted);
    if (hasTone()) {
      window.Tone.Destination.mute = muted;
    }
  }

  function isMuted() {
    return muted;
  }

  return {
    playPackTear,
    playCardFlip,
    setMuted,
    isMuted,
  };
})();
