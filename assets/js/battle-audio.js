// ==========================================================================
// [SECCIÓN: MÓDULO BATTLE-AUDIO]
// Sistema de audio para el Simulador de Combate:
// - UI clicks
// - Lanzamiento de cápsula y gritos reales de PokéAPI
// - Efectos de ataque por tipo de movimiento
// - Impactos por eficacia (poco eficaz, normal, supereficaz)
// - Bajada de barra de vida y debilitamiento
// - Música de batalla en bucle y música de victoria
// ==========================================================================

window.BattleAudio = (() => {
  let muted = false;
  let audioCtx = null;
  let bgmAudio = null;
  let victoryAudio = null;
  let activeCryAudio = null;

  const MUSIC_VOLUME = 0.22;
  const CRY_VOLUME = 0.55;
  const SFX_VOLUME = 0.45;

  // URLs reales de música de Pokémon Showdown
  const BATTLE_MUSIC_URLS = [
    "https://play.pokemonshowdown.com/audio/bw-rival.mp3",
    "https://play.pokemonshowdown.com/audio/dpp-rival.ogg",
  ];
  const VICTORY_MUSIC_URLS = [
    "https://play.pokemonshowdown.com/audio/bw-victory.mp3",
    "https://play.pokemonshowdown.com/audio/xy-victory.mp3",
  ];

  function getCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        audioCtx = new Ctx();
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function unlock() {
    getCtx();
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  }
  window.addEventListener("pointerdown", unlock, { once: true, passive: true });
  window.addEventListener("keydown", unlock, { once: true, passive: true });

  function isMuted() {
    return muted;
  }

  function setMuted(val) {
    muted = Boolean(val);
    if (bgmAudio) bgmAudio.muted = muted;
    if (victoryAudio) victoryAudio.muted = muted;
    if (activeCryAudio) activeCryAudio.muted = muted;
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  // Helper: crear ruido blanco
  function createNoiseBuffer(ctx, duration) {
    const sampleRate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  // ------------------------------------------------------------------------
  // 1. INTERFAZ (UI)
  // ------------------------------------------------------------------------
  function playUiClick() {
    if (muted) return;
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);

    gain.gain.setValueAtTime(0.14 * SFX_VOLUME, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  function playMoveSelect() {
    if (muted) return;
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.06);

    gain.gain.setValueAtTime(0.22 * SFX_VOLUME, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  // ------------------------------------------------------------------------
  // 2. ENTRADA AL COMBATE (Cápsula + Grito real de PokéAPI)
  // ------------------------------------------------------------------------
  function playPokeballThrow() {
    if (muted) return;
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Whoosh de lanzamiento
    const noise = ctx.createBufferSource();
    noise.buffer = createNoiseBuffer(ctx, 0.25);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(500, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.18);
    filter.Q.value = 1.8;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.01, now);
    nGain.gain.linearRampToValueAtTime(0.25 * SFX_VOLUME, now + 0.06);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.25);

    // Pop de apertura de cápsula
    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(280, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.28);

    oGain.gain.setValueAtTime(0.001, now + 0.18);
    oGain.gain.linearRampToValueAtTime(0.32 * SFX_VOLUME, now + 0.2);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    osc.connect(oGain);
    oGain.connect(ctx.destination);
    osc.start(now + 0.18);
    osc.stop(now + 0.35);
  }

  function playPokemonCry(pokemon) {
    if (muted || !pokemon) return;
    const id = typeof pokemon === "object" ? pokemon.id : pokemon;
    if (!id) return;

    const url = `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${id}.ogg`;
    try {
      if (activeCryAudio) {
        activeCryAudio.pause();
        activeCryAudio = null;
      }
      const audio = new Audio(url);
      audio.volume = CRY_VOLUME;
      audio.muted = muted;
      activeCryAudio = audio;
      audio.play().catch(() => {});
    } catch {
      // Silenciar si el navegador bloquea reproducción
    }
  }

  // ------------------------------------------------------------------------
  // 3. ATAQUES SEGÚN TIPO DE MOVIMIENTO
  // ------------------------------------------------------------------------
  function playAttackSound(moveType, category) {
    if (muted) return;
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const type = String(moveType || "normal").toLowerCase();

    if (type === "fire") {
      // Llamarada: ruido filtrado grave-medio + rugido
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(ctx, 0.45);
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(320, now + 0.42);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.45 * SFX_VOLUME, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.45);
    } else if (type === "water") {
      // Agua: chorro + burbujeo rápido
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(ctx, 0.38);
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.exponentialRampToValueAtTime(2400, now + 0.2);
      filter.frequency.exponentialRampToValueAtTime(600, now + 0.36);
      filter.Q.value = 2.5;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.38 * SFX_VOLUME, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.37);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.38);
    } else if (type === "electric") {
      // Rayo: sierra modulada rápida
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(1600, now);
      osc.frequency.setValueAtTime(950, now + 0.05);
      osc.frequency.setValueAtTime(1900, now + 0.1);
      osc.frequency.exponentialRampToValueAtTime(350, now + 0.28);

      gain.gain.setValueAtTime(0.32 * SFX_VOLUME, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.29);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === "psychic" || type === "ghost" || type === "fairy" || type === "dragon") {
      // Energía / sonido místico
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc2.type = "triangle";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.25);
      osc2.frequency.setValueAtTime(660, now);
      osc2.frequency.exponentialRampToValueAtTime(1320, now + 0.25);

      gain.gain.setValueAtTime(0.28 * SFX_VOLUME, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.36);
      osc2.stop(now + 0.36);
    } else if (category === "physical" || type === "fighting" || type === "normal" || type === "steel" || type === "rock") {
      // Corte / golpe físico
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(ctx, 0.16);
      const filter = ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(1200, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.42 * SFX_VOLUME, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.16);
    } else {
      // Viento / planta / hielo / veneno / otros
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.24);

      gain.gain.setValueAtTime(0.28 * SFX_VOLUME, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    }
  }

  // ------------------------------------------------------------------------
  // 4. IMPACTO Y EFICACIA (Poco eficaz, Normal, Supereficaz)
  // ------------------------------------------------------------------------
  function playImpact(effectiveness = 1) {
    if (muted) return;
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (effectiveness > 1) {
      // Supereficaz: impacto potente + destello agudo
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.26);
      gain.gain.setValueAtTime(0.55 * SFX_VOLUME, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      const ping = ctx.createOscillator();
      const pGain = ctx.createGain();
      ping.type = "square";
      ping.frequency.setValueAtTime(980, now);
      ping.frequency.exponentialRampToValueAtTime(1480, now + 0.12);
      pGain.gain.setValueAtTime(0.25 * SFX_VOLUME, now);
      pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      ping.connect(pGain);
      pGain.connect(ctx.destination);
      ping.start(now);
      ping.stop(now + 0.17);
    } else if (effectiveness < 1) {
      // Poco eficaz: golpe sordo y apagado
      osc.type = "sine";
      osc.frequency.setValueAtTime(130, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.12);
      gain.gain.setValueAtTime(0.26 * SFX_VOLUME, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    } else {
      // Golpe normal
      osc.type = "triangle";
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.18);
      gain.gain.setValueAtTime(0.42 * SFX_VOLUME, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  // ------------------------------------------------------------------------
  // 5. ESTADO Y DEBILITAMIENTO (Bajada de vida y caída)
  // ------------------------------------------------------------------------
  function playHpDrop() {
    if (muted) return;
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.linearRampToValueAtTime(300, now + 0.14);

    gain.gain.setValueAtTime(0.16 * SFX_VOLUME, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  function playFaint() {
    if (muted) return;
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.55);

    gain.gain.setValueAtTime(0.36 * SFX_VOLUME, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  // ------------------------------------------------------------------------
  // 6. MÚSICA DE FONDO (Bucle de batalla + Victoria)
  // ------------------------------------------------------------------------
  function stopMusic() {
    if (bgmAudio) {
      bgmAudio.pause();
      bgmAudio.currentTime = 0;
      bgmAudio = null;
    }
    if (victoryAudio) {
      victoryAudio.pause();
      victoryAudio.currentTime = 0;
      victoryAudio = null;
    }
  }

  function startBattleMusic() {
    stopMusic();
    try {
      const audio = new Audio(BATTLE_MUSIC_URLS[0]);
      audio.loop = true;
      audio.volume = MUSIC_VOLUME;
      audio.muted = muted;
      audio.onerror = () => {
        if (audio.src !== BATTLE_MUSIC_URLS[1]) {
          audio.src = BATTLE_MUSIC_URLS[1];
          audio.play().catch(() => {});
        }
      };
      bgmAudio = audio;
      audio.play().catch(() => {});
    } catch {
      // Ignorar si está bloqueado
    }
  }

  function playSynthesizedVictoryFanfare() {
    if (muted) return;
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const t = now + idx * 0.14;
      const dur = idx === notes.length - 1 ? 0.55 : 0.13;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.24 * SFX_VOLUME, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    });
  }

  function playVictoryMusic() {
    stopMusic();
    try {
      const audio = new Audio(VICTORY_MUSIC_URLS[0]);
      audio.loop = false;
      audio.volume = MUSIC_VOLUME;
      audio.muted = muted;
      audio.onerror = () => {
        if (audio.src !== VICTORY_MUSIC_URLS[1]) {
          audio.src = VICTORY_MUSIC_URLS[1];
          audio.onerror = () => playSynthesizedVictoryFanfare();
          audio.play().catch(() => playSynthesizedVictoryFanfare());
        } else {
          playSynthesizedVictoryFanfare();
        }
      };
      victoryAudio = audio;
      audio.play().catch(() => playSynthesizedVictoryFanfare());
    } catch {
      playSynthesizedVictoryFanfare();
    }
  }

  return {
    isMuted,
    setMuted,
    toggleMute,
    playUiClick,
    playMoveSelect,
    playPokeballThrow,
    playPokemonCry,
    playAttackSound,
    playImpact,
    playHpDrop,
    playFaint,
    startBattleMusic,
    playVictoryMusic,
    stopMusic,
  };
})();
