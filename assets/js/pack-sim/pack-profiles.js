// ==========================================================================
// [SECCIÓN: MÓDULO PACK-PROFILES]
// Lógica JavaScript para 'pack-profiles' (datos, eventos y renderizado en el DOM).
// ==========================================================================

/**
 * Pack Simulator - Centralized Probability Profiles per Expansion & Era
 *
 * Reliability levels:
 * - Oficial: Confirmed by official manufacturer data.
 * - Estadística: Estimated from large-scale real pack opening data (TCGplayer / community studies).
 * - Documentada: Documented by specialized Pokémon TCG sources (Bulbapedia, PokéBeach).
 * - Desconocida: Insufficient data; allows experimental user configuration.
 */
window.PackProfiles = (() => {
  const experimentalOverrides = new Map();
  let PACKS_MANIFEST = {};

  // Load local packshots manifest (downloaded from 1niceroli/ptcg-assets)
  fetch("../assets/img/packs/packs-manifest.json")
    .then((r) => (r.ok ? r.json() : {}))
    .then((data) => {
      if (data && typeof data === "object") PACKS_MANIFEST = data;
    })
    .catch(() => {});

  // Era / Set-specific base profiles
  const PROFILES = {
    sv_base: {
      id: "sv_base",
      name: "Scarlet & Violet (Estándar)",
      packSize: 10,
      packPrice: 7.0,
      reliability: "Estadística",
      source: "Datos TCGplayer (Scarlet & Violet)",
      lastUpdated: "2026-12-05",
      notes: "10 cartas de juego (4 Comunes, 3 Infrecuentes, 2 Reverse Holo y 1 Rara Holo o superior garantizada) + 1 Energía Básica (11 cartas físicas). IR y SIR ocupan la segunda ranura Reverse Holo.",
      slots: [
        { name: "Common", count: 4, weights: { Common: 100 } },
        { name: "Uncommon", count: 3, weights: { Uncommon: 100 } },
        { name: "Reverse Holo 1", count: 1, isReverse: true, weights: { Common: 60, Uncommon: 30, Rare: 10 } },
        {
          name: "Reverse Holo 2 / Special",
          count: 1,
          isReverse: true,
          weights: {
            Common: 50.0,
            Uncommon: 29.2,
            Rare: 10.0,
            "Illustration Rare": 7.7,
            "Special Illustration Rare": 3.1,
          },
        },
        {
          name: "Rare / Hit Slot",
          count: 1,
          weights: {
            Rare: 77.5,
            "Double Rare": 14.0,
            "Ultra Rare": 6.7,
            "Hyper Rare": 1.8,
          },
        },
      ],
    },
    sv_151: {
      id: "sv_151",
      name: "Scarlet & Violet — 151 (Especial)",
      packSize: 10,
      packPrice: 28.0,
      reliability: "Estadística",
      source: "Datos TCGplayer (Scarlet & Violet 151)",
      lastUpdated: "2026-12-05",
      notes: "10 cartas de juego (+1 Energía). Double Rare: ~14 % · IR: ~8,3 % (1/12) · Ultra Rare: ~6,3 % · SIR: ~3,1 % (1/32) · Hyper: ~1,9 %.",
      slots: [
        { name: "Common", count: 4, weights: { Common: 100 } },
        { name: "Uncommon", count: 3, weights: { Uncommon: 100 } },
        { name: "Reverse Holo 1", count: 1, isReverse: true, weights: { Common: 60, Uncommon: 30, Rare: 10 } },
        {
          name: "Reverse Holo 2 / Special",
          count: 1,
          isReverse: true,
          weights: {
            Common: 49.6,
            Uncommon: 29.0,
            Rare: 10.0,
            "Illustration Rare": 8.3,
            "Special Illustration Rare": 3.1,
          },
        },
        {
          name: "Rare / Hit Slot",
          count: 1,
          weights: {
            Rare: 77.8,
            "Double Rare": 14.0,
            "Ultra Rare": 6.3,
            "Hyper Rare": 1.9,
          },
        },
      ],
    },
    sv_prismatic: {
      id: "sv_prismatic",
      name: "Scarlet & Violet — Prismatic Evolutions (Especial)",
      packSize: 10,
      packPrice: 12.0,
      reliability: "Estadística",
      source: "Datos TCGplayer (Prismatic Evolutions)",
      lastUpdated: "2026-12-05",
      notes: "10 cartas de juego (+1 Energía). Poké Ball Holo: ~33 % (1/3) · Master Ball Holo: ~5 % (1/20) · Double Rare: ~15 % · SIR: ~2,2 % (1/45) · Hyper: ~0,55 %.",
      slots: [
        { name: "Common", count: 4, weights: { Common: 100 } },
        { name: "Uncommon", count: 3, weights: { Uncommon: 100 } },
        { name: "Reverse Holo 1", count: 1, isReverse: true, weights: { Common: 62, Uncommon: 28, Rare: 10 } },
        {
          name: "Reverse Holo 2 / Special",
          count: 1,
          isReverse: true,
          weights: {
            Common: 52.0,
            Uncommon: 33.0,
            Rare: 12.8,
            "Special Illustration Rare": 2.2,
          },
        },
        {
          name: "Rare / Hit Slot",
          count: 1,
          weights: {
            Rare: 84.45,
            "Double Rare": 15.0,
            "Hyper Rare": 0.55,
          },
        },
      ],
    },
    swsh_standard: {
      id: "swsh_standard",
      name: "Sword & Shield (Estándar)",
      packSize: 10,
      packPrice: 12.0,
      reliability: "Estadística",
      source: "Datos estadísticos Sword & Shield",
      lastUpdated: "2026-12-05",
      notes: "10 cartas de juego + 1 Energía Básica (11 cartas físicas). Rara: ~59 % · Holo: ~22 % · V: ~12,5 % · VMAX / Full Art / Rainbow / Dorada: ~6,5 %.",
      slots: [
        { name: "Common", count: 5, weights: { Common: 100 } },
        { name: "Uncommon", count: 3, weights: { Uncommon: 100 } },
        {
          name: "Reverse Holo / TG",
          count: 1,
          isReverse: true,
          weights: { Common: 55.0, Uncommon: 30.0, Rare: 15.0 },
        },
        {
          name: "Rare / Hit Slot",
          count: 1,
          weights: {
            Rare: 59.0,
            "Rare Holo": 22.0,
            "Rare Holo V": 12.5,
            "Rare Holo VMAX": 3.5,
            "Rare Ultra": 1.5,
            "Rare Rainbow": 0.9,
            "Rare Secret": 0.6,
          },
        },
      ],
    },
    sm_standard: {
      id: "sm_standard",
      name: "Sun & Moon (Estándar)",
      packSize: 10,
      packPrice: 20.0,
      reliability: "Documentada",
      source: "Documentación de distribución de sobres Sun & Moon",
      lastUpdated: "2026-12-05",
      notes: "10 cartas de juego (5 Comunes, 3 Infrecuentes, 1 Reverse Holo, 1 Rara+) + 1 Energía Básica. Rara: ~60 % · Holo: ~22 % · GX: ~12,5 % · Full Art / Rainbow / Dorada: ~5,5 %.",
      slots: [
        { name: "Common", count: 5, weights: { Common: 100 } },
        { name: "Uncommon", count: 3, weights: { Uncommon: 100 } },
        { name: "Reverse Holo", count: 1, isReverse: true, weights: { Common: 58, Uncommon: 30, Rare: 12 } },
        {
          name: "Rare / Hit Slot",
          count: 1,
          weights: {
            Rare: 60.0,
            "Rare Holo": 22.0,
            "Rare Holo GX": 12.5,
            "Rare Ultra": 2.5,
            "Rare Rainbow": 1.5,
            "Rare Secret": 1.5,
          },
        },
      ],
    },
    xy_bw_standard: {
      id: "xy_bw_standard",
      name: "XY / Black & White",
      packSize: 10,
      packPrice: 55.0,
      reliability: "Documentada",
      source: "Documentación histórica de sobres XY y BW",
      lastUpdated: "2026-12-05",
      notes: "10 cartas (5 Comunes, 3 Infrecuentes, 1 Reverse Holo, 1 Rara o superior). Rara: ~60 % · Holo: ~23 % · EX / Mega / Full Art / Secreta: ~16,6 %.",
      slots: [
        { name: "Common", count: 5, weights: { Common: 100 } },
        { name: "Uncommon", count: 3, weights: { Uncommon: 100 } },
        { name: "Reverse Holo", count: 1, isReverse: true, weights: { Common: 58, Uncommon: 30, Rare: 12 } },
        {
          name: "Rare / Hit Slot",
          count: 1,
          weights: {
            Rare: 60.0,
            "Rare Holo": 23.0,
            "Rare Holo EX": 12.0,
            "Rare Ultra": 3.5,
            "Rare Secret": 1.5,
          },
        },
      ],
    },
    wotc_classic: {
      id: "wotc_classic",
      name: "WOTC Clásico (Base / Jungle / Fossil / Neo)",
      packSize: 11,
      packPrice: 450.0,
      reliability: "Documentada",
      source: "Distribución oficial de cajas WOTC (36 sobres, 12 holos por caja = 1:3)",
      lastUpdated: "2026-12-05",
      notes: "Sobre clásico de 11 cartas: 7 Comunes, 3 Infrecuentes, 1 Rara (aprox. 67 % Rara no-Holo, 33 % Rara Holo).",
      slots: [
        { name: "Common", count: 7, weights: { Common: 100 } },
        { name: "Uncommon", count: 3, weights: { Uncommon: 100 } },
        {
          name: "Rare / Holo Slot",
          count: 1,
          weights: {
            Rare: 67.0,
            "Rare Holo": 33.0,
          },
        },
      ],
    },
    unknown_experimental: {
      id: "unknown_experimental",
      name: "Perfil Desconocido / Experimental",
      packSize: 10,
      packPrice: null,
      reliability: "Desconocida",
      source: "Sin datos fiables documentados para esta colección",
      lastUpdated: "2026-01-01",
      experimental: true,
      notes: "No existen datos estadísticos fiables para esta colección. Se aplica una distribución experimental configurable.",
      slots: [
        { name: "Common", count: 5, weights: { Common: 100 } },
        { name: "Uncommon", count: 3, weights: { Uncommon: 100 } },
        { name: "Special / Reverse", count: 1, isReverse: true, weights: { Common: 55, Uncommon: 30, Rare: 15 } },
        { name: "Rare / Hit Slot", count: 1, weights: { Rare: 70, "Rare Holo": 20, "Ultra Rare": 8, "Secret Rare": 2 } },
      ],
    },
  };

  // Helper to build a set-specific profile from a base profile or custom slots
  function buildSetProfile(setId, baseProfile, cfg) {
    const profile = {
      ...baseProfile,
      id: setId || baseProfile.id,
      setId,
      name: cfg.name || baseProfile.name,
      packSize: cfg.packSize ?? baseProfile.packSize,
      packPrice: cfg.packPrice ?? baseProfile.packPrice,
      notes: cfg.notes || baseProfile.notes,
      slots: cfg.slots || baseProfile.slots,
    };
    return profile;
  }

  // Exact per-expansion data (price in EUR, packSize, and exact slot probabilities)
  const SET_CONFIGS = {
    // 1. Era Original / Wizards of the Coast (1999-2000)
    base1: { base: "wotc_classic", name: "Base Set", packPrice: 450, packSize: 11 },
    base2: { base: "wotc_classic", name: "Jungle", packPrice: 260, packSize: 11 },
    base3: { base: "wotc_classic", name: "Fossil", packPrice: 240, packSize: 11 },
    base4: { base: "wotc_classic", name: "Base Set 2", packPrice: 300, packSize: 11 },
    base5: {
      base: "wotc_classic",
      name: "Team Rocket",
      packPrice: 310,
      packSize: 11,
      slots: [
        { name: "Common", count: 7, weights: { Common: 100 } },
        { name: "Uncommon", count: 3, weights: { Uncommon: 100 } },
        { name: "Rare / Holo Slot", count: 1, weights: { Rare: 67, "Rare Holo": 31.6, "Rare Secret": 1.4 } },
      ],
    },
    gym1: { base: "wotc_classic", name: "Gym Heroes", packPrice: 290, packSize: 11 },
    gym2: { base: "wotc_classic", name: "Gym Challenge", packPrice: 330, packSize: 11 },

    // 2. Era Neo, Legendary Collection y e-Card (2000-2003)
    neo1: { base: "wotc_classic", name: "Neo Genesis", packPrice: 390, packSize: 11 },
    neo2: { base: "wotc_classic", name: "Neo Discovery", packPrice: 360, packSize: 11 },
    neo3: {
      base: "wotc_classic",
      name: "Neo Revelation",
      packPrice: 450,
      packSize: 11,
      slots: [
        { name: "Common", count: 7, weights: { Common: 100 } },
        { name: "Uncommon", count: 3, weights: { Uncommon: 100 } },
        { name: "Rare / Holo Slot", count: 1, weights: { Rare: 64, "Rare Holo": 29, "Rare Shining": 7 } },
      ],
    },
    neo4: {
      base: "wotc_classic",
      name: "Neo Destiny",
      packPrice: 780,
      packSize: 11,
      slots: [
        { name: "Common", count: 7, weights: { Common: 100 } },
        { name: "Uncommon", count: 3, weights: { Uncommon: 100 } },
        { name: "Rare / Holo Slot", count: 1, weights: { Rare: 64, "Rare Holo": 29, "Rare Shining": 7 } },
      ],
    },
    lc: {
      base: "wotc_classic",
      name: "Legendary Collection",
      packPrice: 3200,
      packSize: 11,
      slots: [
        { name: "Common", count: 6, weights: { Common: 100 } },
        { name: "Uncommon", count: 3, weights: { Uncommon: 100 } },
        { name: "Reverse Holo", count: 1, isReverse: true, weights: { Common: 58, Uncommon: 30, Rare: 12 } },
        { name: "Rare / Holo Slot", count: 1, weights: { Rare: 67, "Rare Holo": 33 } },
      ],
    },
    ecard1: {
      base: "wotc_classic",
      name: "Expedition Base Set",
      packPrice: 620,
      packSize: 9,
      slots: [
        { name: "Common", count: 5, weights: { Common: 100 } },
        { name: "Uncommon", count: 2, weights: { Uncommon: 100 } },
        { name: "Reverse Holo", count: 1, isReverse: true, weights: { Common: 58, Uncommon: 30, Rare: 12 } },
        { name: "Rare / Holo Slot", count: 1, weights: { Rare: 67, "Rare Holo": 33 } },
      ],
    },
    ecard2: {
      base: "wotc_classic",
      name: "Aquapolis",
      packPrice: 1150,
      packSize: 9,
      slots: [
        { name: "Common", count: 5, weights: { Common: 100 } },
        { name: "Uncommon", count: 2, weights: { Uncommon: 100 } },
        { name: "Reverse Holo", count: 1, isReverse: true, weights: { Common: 58, Uncommon: 30, Rare: 12 } },
        { name: "Rare / Holo Slot", count: 1, weights: { Rare: 67, "Rare Holo": 30.2, "Rare Secret": 2.8 } },
      ],
    },
    ecard3: {
      base: "wotc_classic",
      name: "Skyridge",
      packPrice: 2400,
      packSize: 9,
      slots: [
        { name: "Common", count: 5, weights: { Common: 100 } },
        { name: "Uncommon", count: 2, weights: { Uncommon: 100 } },
        { name: "Reverse Holo", count: 1, isReverse: true, weights: { Common: 58, Uncommon: 30, Rare: 12 } },
        { name: "Rare / Holo Slot", count: 1, weights: { Rare: 67, "Rare Holo": 30.2, "Rare Secret": 2.8 } },
      ],
    },

    // 3. Era EX (2003-2007)
    ex1: { base: "wotc_classic", name: "EX Ruby & Sapphire", packPrice: 310, packSize: 9, slots: [
      { name: "Common", count: 5, weights: { Common: 100 } },
      { name: "Uncommon", count: 2, weights: { Uncommon: 100 } },
      { name: "Reverse Holo", count: 1, isReverse: true, weights: { Common: 58, Uncommon: 30, Rare: 12 } },
      { name: "Rare / Hit Slot", count: 1, weights: { Rare: 64, "Rare Holo": 28, "Rare Holo EX": 7, "Rare Secret": 1 } },
    ]},
    ex2: { base: "wotc_classic", name: "EX Sandstorm", packPrice: 290, packSize: 9 },
    ex3: { base: "wotc_classic", name: "EX Dragon", packPrice: 420, packSize: 9 },
    ex4: { base: "wotc_classic", name: "EX Team Magma vs Team Aqua", packPrice: 460, packSize: 9 },
    ex5: { base: "wotc_classic", name: "EX Hidden Legends", packPrice: 340, packSize: 9 },
    ex6: { base: "wotc_classic", name: "EX FireRed & LeafGreen", packPrice: 540, packSize: 9 },
    ex7: { base: "wotc_classic", name: "EX Team Rocket Returns", packPrice: 1150, packSize: 9, slots: [
      { name: "Common", count: 5, weights: { Common: 100 } },
      { name: "Uncommon", count: 2, weights: { Uncommon: 100 } },
      { name: "Reverse Holo", count: 1, isReverse: true, weights: { Common: 58, Uncommon: 30, Rare: 12 } },
      { name: "Rare / Hit Slot", count: 1, weights: { Rare: 63, "Rare Holo": 26, "Rare Holo EX": 8.5, "Rare Holo Star": 1.4, "Rare Secret": 1.1 } },
    ]},
    ex8: { base: "wotc_classic", name: "EX Deoxys", packPrice: 1200, packSize: 9 },
    ex9: { base: "wotc_classic", name: "EX Emerald", packPrice: 620, packSize: 9 },
    ex10: { base: "wotc_classic", name: "EX Unseen Forces", packPrice: 780, packSize: 9 },
    ex11: { base: "wotc_classic", name: "EX Delta Species", packPrice: 540, packSize: 9 },
    ex12: { base: "wotc_classic", name: "EX Legend Maker", packPrice: 480, packSize: 9 },
    ex13: { base: "wotc_classic", name: "EX Holon Phantoms", packPrice: 620, packSize: 9 },
    ex14: { base: "wotc_classic", name: "EX Crystal Guardians", packPrice: 580, packSize: 9 },
    ex15: { base: "wotc_classic", name: "EX Dragon Frontiers", packPrice: 780, packSize: 9 },
    ex16: { base: "wotc_classic", name: "EX Power Keepers", packPrice: 460, packSize: 9 },

    // 4. Era Diamond & Pearl y Platinum (2007-2009)
    dp1: { base: "xy_bw_standard", name: "Diamond & Pearl", packPrice: 135, packSize: 10, slots: [
      { name: "Common", count: 5, weights: { Common: 100 } },
      { name: "Uncommon", count: 3, weights: { Uncommon: 100 } },
      { name: "Reverse Holo", count: 1, isReverse: true, weights: { Common: 58, Uncommon: 30, Rare: 12 } },
      { name: "Rare / Hit Slot", count: 1, weights: { Rare: 65, "Rare Holo": 25, "Rare Holo LV.X": 8.3, "Rare Secret": 1.7 } },
    ]},
    dp2: { base: "xy_bw_standard", name: "Mysterious Treasures", packPrice: 135, packSize: 10 },
    dp3: { base: "xy_bw_standard", name: "Secret Wonders", packPrice: 145, packSize: 10 },
    dp4: { base: "xy_bw_standard", name: "Great Encounters", packPrice: 160, packSize: 10 },
    dp5: { base: "xy_bw_standard", name: "Majestic Dawn", packPrice: 185, packSize: 10 },
    dp6: { base: "xy_bw_standard", name: "Legends Awakened", packPrice: 195, packSize: 10 },
    dp7: { base: "xy_bw_standard", name: "Stormfront", packPrice: 270, packSize: 10, slots: [
      { name: "Common", count: 5, weights: { Common: 100 } },
      { name: "Uncommon", count: 3, weights: { Uncommon: 100 } },
      { name: "Reverse Holo", count: 1, isReverse: true, weights: { Common: 58, Uncommon: 30, Rare: 12 } },
      { name: "Rare / Hit Slot", count: 1, weights: { Rare: 63, "Rare Holo": 24, "Rare Holo LV.X": 8.3, "Rare Secret": 4.7 } },
    ]},
    pl1: { base: "xy_bw_standard", name: "Platinum", packPrice: 185, packSize: 10 },
    pl2: { base: "xy_bw_standard", name: "Rising Rivals", packPrice: 200, packSize: 10 },
    pl3: { base: "xy_bw_standard", name: "Supreme Victors", packPrice: 250, packSize: 10 },
    pl4: { base: "xy_bw_standard", name: "Arceus", packPrice: 210, packSize: 10 },

    // 5. Era HeartGold & SoulSilver y Call of Legends (2010-2011)
    hgss1: { base: "xy_bw_standard", name: "HeartGold & SoulSilver", packPrice: 200, packSize: 10, slots: [
      { name: "Common", count: 5, weights: { Common: 100 } },
      { name: "Uncommon", count: 3, weights: { Uncommon: 100 } },
      { name: "Reverse Holo", count: 1, isReverse: true, weights: { Common: 58, Uncommon: 30, Rare: 12 } },
      { name: "Rare / Hit Slot", count: 1, weights: { Rare: 62, "Rare Holo": 25, "Rare Prime": 8, LEGEND: 3, "Rare Secret": 2 } },
    ]},
    hgss2: { base: "xy_bw_standard", name: "HS – Unleashed", packPrice: 185, packSize: 10 },
    hgss3: { base: "xy_bw_standard", name: "HS – Undaunted", packPrice: 210, packSize: 10 },
    hgss4: { base: "xy_bw_standard", name: "HS – Triumphant", packPrice: 310, packSize: 10 },
    col1: { base: "xy_bw_standard", name: "Call of Legends", packPrice: 430, packSize: 10, slots: [
      { name: "Common", count: 5, weights: { Common: 100 } },
      { name: "Uncommon", count: 3, weights: { Uncommon: 100 } },
      { name: "Reverse Holo", count: 1, isReverse: true, weights: { Common: 58, Uncommon: 30, Rare: 12 } },
      { name: "Rare / Hit Slot", count: 1, weights: { Rare: 67, "Rare Holo": 27.5, "Rare Secret": 5.5 } },
    ]},

    // 6. Era Black & White (2011-2013)
    bw1: { base: "xy_bw_standard", name: "Black & White", packPrice: 90, packSize: 10, slots: [
      { name: "Common", count: 5, weights: { Common: 100 } },
      { name: "Uncommon", count: 3, weights: { Uncommon: 100 } },
      { name: "Reverse Holo", count: 1, isReverse: true, weights: { Common: 58, Uncommon: 30, Rare: 12 } },
      { name: "Rare / Hit Slot", count: 1, weights: { Rare: 67, "Rare Holo": 27.5, "Rare Ultra": 4.0, "Rare Secret": 1.5 } },
    ]},
    bw2: { base: "xy_bw_standard", name: "Emerging Powers", packPrice: 68, packSize: 10 },
    bw3: { base: "xy_bw_standard", name: "Noble Victories", packPrice: 115, packSize: 10 },
    bw4: { base: "xy_bw_standard", name: "Next Destinies", packPrice: 160, packSize: 10 },
    bw5: { base: "xy_bw_standard", name: "Dark Explorers", packPrice: 220, packSize: 10 },
    bw6: { base: "xy_bw_standard", name: "Dragons Exalted", packPrice: 200, packSize: 10 },
    dv1: { base: "xy_bw_standard", name: "Dragon Vault (Especial)", packPrice: 115, packSize: 5, slots: [
      { name: "Holo Regular", count: 4, weights: { "Rare Holo": 100 } },
      { name: "Rare Holo / Secret", count: 1, weights: { "Rare Holo": 90, "Rare Secret": 10 } },
    ]},
    bw7: { base: "xy_bw_standard", name: "Boundaries Crossed", packPrice: 200, packSize: 10 },
    bw8: { base: "xy_bw_standard", name: "Plasma Storm", packPrice: 270, packSize: 10 },
    bw9: { base: "xy_bw_standard", name: "Plasma Freeze", packPrice: 300, packSize: 10 },
    bw10: { base: "xy_bw_standard", name: "Plasma Blast", packPrice: 195, packSize: 10 },
    bw11: { base: "xy_bw_standard", name: "Legendary Treasures", packPrice: 240, packSize: 10, slots: [
      { name: "Common", count: 5, weights: { Common: 100 } },
      { name: "Uncommon", count: 3, weights: { Uncommon: 100 } },
      { name: "Radiant Collection", count: 1, isReverse: true, weights: { Uncommon: 50, Rare: 30, "Rare Ultra": 20 } },
      { name: "Rare / Hit Slot", count: 1, weights: { Rare: 45, "Rare Holo": 20, "Rare Holo EX": 25, "Rare Ultra": 10 } },
    ]},

    // 7. Era XY (2013-2016)
    xy0: { base: "xy_bw_standard", name: "Kalos Starter Set (Mini)", packPrice: 32, packSize: 5, slots: [
      { name: "Common / Uncommon", count: 4, weights: { Common: 65, Uncommon: 35 } },
      { name: "Rare", count: 1, weights: { Rare: 100 } },
    ]},
    xy1: { base: "xy_bw_standard", name: "XY", packPrice: 55, packSize: 10 },
    xy2: { base: "xy_bw_standard", name: "Flashfire", packPrice: 150, packSize: 10 },
    xy3: { base: "xy_bw_standard", name: "Furious Fists", packPrice: 68, packSize: 10 },
    xy4: { base: "xy_bw_standard", name: "Phantom Forces", packPrice: 135, packSize: 10 },
    xy5: { base: "xy_bw_standard", name: "Primal Clash", packPrice: 55, packSize: 10 },
    dc1: { base: "xy_bw_standard", name: "Double Crisis (Especial)", packPrice: 175, packSize: 7, slots: [
      { name: "Reverse / Holo", count: 4, isReverse: true, weights: { Common: 50, Uncommon: 30, "Rare Holo": 20 } },
      { name: "Rare Holo / EX", count: 3, weights: { "Rare Holo": 75, "Rare Holo EX": 25 } },
    ]},
    xy6: { base: "xy_bw_standard", name: "Roaring Skies", packPrice: 62, packSize: 10 },
    xy7: { base: "xy_bw_standard", name: "Ancient Origins", packPrice: 88, packSize: 10 },
    xy8: { base: "xy_bw_standard", name: "BREAKthrough", packPrice: 40, packSize: 10, slots: [
      { name: "Common", count: 5, weights: { Common: 100 } },
      { name: "Uncommon", count: 3, weights: { Uncommon: 100 } },
      { name: "Reverse / BREAK", count: 1, isReverse: true, weights: { Common: 53, Uncommon: 26, Rare: 10, "Rare BREAK": 11 } },
      { name: "Rare / Hit Slot", count: 1, weights: { Rare: 60, "Rare Holo": 23.4, "Rare Holo EX": 12, "Rare Ultra": 4.6 } },
    ]},
    xy9: { base: "xy_bw_standard", name: "BREAKpoint", packPrice: 40, packSize: 10 },
    g1: { base: "xy_bw_standard", name: "Generations (Especial)", packPrice: 85, packSize: 10 },
    xy10: { base: "xy_bw_standard", name: "Fates Collide", packPrice: 35, packSize: 10 },
    xy11: { base: "xy_bw_standard", name: "Steam Siege", packPrice: 22, packSize: 10 },
    xy12: { base: "xy_bw_standard", name: "Evolutions", packPrice: 75, packSize: 10 },

    // 8. Era Sun & Moon (2017-2019)
    sm1: { base: "sm_standard", name: "Sun & Moon", packPrice: 20, packSize: 10 },
    sm2: { base: "sm_standard", name: "Guardians Rising", packPrice: 22, packSize: 10 },
    sm3: { base: "sm_standard", name: "Burning Shadows", packPrice: 27, packSize: 10 },
    "sm3.5": { base: "sm_standard", name: "Shining Legends (Especial)", packPrice: 55, packSize: 10 },
    sm4: { base: "sm_standard", name: "Crimson Invasion", packPrice: 20, packSize: 10 },
    sm5: { base: "sm_standard", name: "Ultra Prism", packPrice: 42, packSize: 10 },
    sm6: { base: "sm_standard", name: "Forbidden Light", packPrice: 27, packSize: 10 },
    sm7: { base: "sm_standard", name: "Celestial Storm", packPrice: 46, packSize: 10 },
    "sm7.5": { base: "sm_standard", name: "Dragon Majesty (Especial)", packPrice: 68, packSize: 10 },
    sm8: { base: "sm_standard", name: "Lost Thunder", packPrice: 39, packSize: 10 },
    sm9: { base: "sm_standard", name: "Team Up", packPrice: 175, packSize: 10 },
    det1: { base: "sm_standard", name: "Detective Pikachu (Especial)", packPrice: 23, packSize: 4, slots: [
      { name: "Common / Uncommon Holo", count: 3, weights: { Common: 60, Uncommon: 40 } },
      { name: "Rare Holo", count: 1, weights: { "Rare Holo": 100 } },
    ]},
    sm10: { base: "sm_standard", name: "Unbroken Bonds", packPrice: 68, packSize: 10 },
    sm11: { base: "sm_standard", name: "Unified Minds", packPrice: 55, packSize: 10 },
    sm115: { base: "sm_standard", name: "Hidden Fates (Especial)", packPrice: 42, packSize: 10 },
    sm12: { base: "sm_standard", name: "Cosmic Eclipse", packPrice: 80, packSize: 10 },

    // 9. Era Sword & Shield (2020-2023)
    swsh1: { base: "swsh_standard", name: "Sword & Shield", packPrice: 12, packSize: 10 },
    swsh2: { base: "swsh_standard", name: "Rebel Clash", packPrice: 10, packSize: 10 },
    swsh3: { base: "swsh_standard", name: "Darkness Ablaze", packPrice: 10, packSize: 10 },
    "swsh3.5": { base: "swsh_standard", name: "Champion's Path (Especial)", packPrice: 20, packSize: 10 },
    swsh4: { base: "swsh_standard", name: "Vivid Voltage", packPrice: 10, packSize: 10 },
    "swsh4.5": { base: "swsh_standard", name: "Shining Fates (Especial)", packPrice: 12, packSize: 10 },
    swsh5: { base: "swsh_standard", name: "Battle Styles", packPrice: 10, packSize: 10 },
    swsh6: { base: "swsh_standard", name: "Chilling Reign", packPrice: 15, packSize: 10 },
    swsh7: { base: "swsh_standard", name: "Evolving Skies", packPrice: 42, packSize: 10 },
    cel25: { base: "swsh_standard", name: "Celebrations (Especial)", packPrice: 18, packSize: 4, slots: [
      { name: "Holo / Classic", count: 3, weights: { "Rare Holo": 65, "Classic Collection": 35 } },
      { name: "Rare / Hit Slot", count: 1, weights: { "Rare Holo": 80, "Rare Holo V": 12, "Rare Holo VMAX": 5, "Rare Secret": 3 } },
    ]},
    swsh8: { base: "swsh_standard", name: "Fusion Strike", packPrice: 22, packSize: 10 },
    swsh9: { base: "swsh_standard", name: "Brilliant Stars", packPrice: 13, packSize: 10 },
    swsh10: { base: "swsh_standard", name: "Astral Radiance", packPrice: 11, packSize: 10 },
    pgo: { base: "swsh_standard", name: "Pokémon GO (Especial)", packPrice: 10, packSize: 10 },
    swsh11: { base: "swsh_standard", name: "Lost Origin", packPrice: 18, packSize: 10 },
    swsh12: { base: "swsh_standard", name: "Silver Tempest", packPrice: 12, packSize: 10 },
    "swsh12.5": { base: "swsh_standard", name: "Crown Zenith (Especial)", packPrice: 15, packSize: 10 },

    // 10. Era Scarlet & Violet (2023-2025)
    sv01: { base: "sv_base", name: "Scarlet & Violet", packPrice: 7, packSize: 10 },
    sv02: { base: "sv_base", name: "Paldea Evolved", packPrice: 12, packSize: 10 },
    sv03: { base: "sv_base", name: "Obsidian Flames", packPrice: 8, packSize: 10 },
    "sv03.5": { base: "sv_151", name: "151 (Especial)", packPrice: 28, packSize: 10 },
    sv04: { base: "sv_base", name: "Paradox Rift", packPrice: 7, packSize: 10 },
    "sv04.5": { base: "sv_base", name: "Paldean Fates (Especial)", packPrice: 14, packSize: 10 },
    sv05: { base: "sv_base", name: "Temporal Forces", packPrice: 8, packSize: 10 },
    sv06: { base: "sv_base", name: "Twilight Masquerade", packPrice: 8, packSize: 10 },
    "sv06.5": { base: "sv_base", name: "Shrouded Fable (Especial)", packPrice: 7, packSize: 10 },
    sv07: { base: "sv_base", name: "Stellar Crown", packPrice: 8, packSize: 10 },
    sv08: { base: "sv_base", name: "Surging Sparks", packPrice: 8, packSize: 10 },
    "sv08.5": { base: "sv_prismatic", name: "Prismatic Evolutions (Especial)", packPrice: 12, packSize: 10 },
    sv09: { base: "sv_base", name: "Journey Together", packPrice: 6, packSize: 10 },
    sv10: { base: "sv_base", name: "Destined Rivals", packPrice: 9, packSize: 10 },
    "sv10.5b": { base: "sv_base", name: "Black Bolt (Especial)", packPrice: 8, packSize: 10 },
    "sv10.5w": { base: "sv_base", name: "White Flare (Especial)", packPrice: 8, packSize: 10 },

    // 11. Era Mega Evolution (2025-2026)
    me01: { base: "sv_base", name: "Mega Evolution", packPrice: 8, packSize: 10 },
    me02: { base: "sv_base", name: "Phantasmal Flames", packPrice: 9, packSize: 10 },
    "me02.5": { base: "sv_base", name: "Ascended Heroes (Especial)", packPrice: 12, packSize: 10 },
    me03: { base: "sv_base", name: "Perfect Order", packPrice: 7, packSize: 10 },
    me04: { base: "sv_base", name: "Chaos Rising", packPrice: 6, packSize: 10 },
    me05: { base: "sv_base", name: "Pitch Black", packPrice: 6, packSize: 10 },
    me30: { base: "sv_base", name: "30th Celebration (Especial)", packPrice: 11, packSize: 6, slots: [
      { name: "Holo / Classic Vault", count: 5, weights: { "Rare Holo": 65, "Classic Collection": 35 } },
      { name: "Mega ex / SIR / MHR", count: 1, weights: { "Rare Holo": 75, "Double Rare": 18, "Special Illustration Rare": 5, "Hyper Rare": 2 } },
    ]},
    me06: { base: "sv_base", name: "Delta Reign", packPrice: 6, packSize: 10 },

    // Promocionales y especiales fuera de colección
    pop5: { base: "wotc_classic", name: "POP Series 5", packPrice: 750, packSize: 2, slots: [
      { name: "Common / Uncommon", count: 1, weights: { Common: 60, Uncommon: 40 } },
      { name: "Rare / Hit Slot", count: 1, weights: { Common: 85, Rare: 10, "Rare Holo EX": 2.5, "Rare Holo Star": 2.5 } },
    ]},
    pop: { base: "wotc_classic", name: "POP Series 1-4 y 6-9", packPrice: 65, packSize: 2, slots: [
      { name: "Common / Uncommon", count: 1, weights: { Common: 60, Uncommon: 40 } },
      { name: "Rare / Hit Slot", count: 1, weights: { Common: 85, Rare: 10, "Rare Holo EX": 5 } },
    ]},
    mcd: { base: "sv_base", name: "McDonald's Collection", packPrice: 15, packSize: 4, slots: [
      { name: "No-Holo", count: 3, weights: { Common: 70, Uncommon: 30 } },
      { name: "Confetti Holo", count: 1, weights: { "Rare Holo": 100 } },
    ]},
    prize: { base: "sv_base", name: "Play! Pokémon Prize Packs", packPrice: 12, packSize: 6, slots: [
      { name: "Common / Uncommon", count: 4, weights: { Common: 60, Uncommon: 40 } },
      { name: "Rare / Holo", count: 1, weights: { Rare: 60, "Rare Holo": 40 } },
      { name: "Playable Hit", count: 1, weights: { Rare: 80, "Double Rare": 12, "Ultra Rare": 8 } },
    ]},
    trick: { base: "sv_base", name: "Trick or Trade", packPrice: 1, packSize: 3, slots: [
      { name: "Common / Uncommon", count: 2, weights: { Common: 60, Uncommon: 40 } },
      { name: "Rare Holo", count: 1, weights: { "Rare Holo": 100 } },
    ]},
  };

  // Name-based fallback lookup for sets whose API ID differs
  const NAME_TO_KEY = [
    ["base set 2", "base4"], ["base set", "base1"], ["jungle", "base2"], ["fossil", "base3"],
    ["team rocket returns", "ex7"], ["team rocket", "base5"], ["gym heroes", "gym1"], ["gym challenge", "gym2"],
    ["neo genesis", "neo1"], ["neo discovery", "neo2"], ["neo revelation", "neo3"], ["neo destiny", "neo4"],
    ["legendary collection", "lc"], ["expedition", "ecard1"], ["aquapolis", "ecard2"], ["skyridge", "ecard3"],
    ["ruby & sapphire", "ex1"], ["sandstorm", "ex2"], ["team magma vs team aqua", "ex4"],
    ["hidden legends", "ex5"], ["firered & leafgreen", "ex6"], ["deoxys", "ex8"], ["emerald", "ex9"],
    ["unseen forces", "ex10"], ["delta species", "ex11"], ["legend maker", "ex12"], ["holon phantoms", "ex13"],
    ["crystal guardians", "ex14"], ["dragon frontiers", "ex15"], ["power keepers", "ex16"], ["ex dragon", "ex3"],
    ["mysterious treasures", "dp2"], ["secret wonders", "dp3"], ["great encounters", "dp4"],
    ["majestic dawn", "dp5"], ["legends awakened", "dp6"], ["stormfront", "dp7"], ["diamond & pearl", "dp1"],
    ["rising rivals", "pl2"], ["supreme victors", "pl3"], ["arceus", "pl4"], ["platinum", "pl1"],
    ["unleashed", "hgss2"], ["undaunted", "hgss3"], ["triumphant", "hgss4"], ["heartgold & soulsilver", "hgss1"],
    ["call of legends", "col1"], ["emerging powers", "bw2"], ["noble victories", "bw3"],
    ["next destinies", "bw4"], ["dark explorers", "bw5"], ["dragons exalted", "bw6"], ["dragon vault", "dv1"],
    ["boundaries crossed", "bw7"], ["plasma storm", "bw8"], ["plasma freeze", "bw9"], ["plasma blast", "bw10"],
    ["legendary treasures", "bw11"], ["black & white", "bw1"],
    ["kalos starter", "xy0"], ["flashfire", "xy2"], ["furious fists", "xy3"], ["phantom forces", "xy4"],
    ["primal clash", "xy5"], ["double crisis", "dc1"], ["roaring skies", "xy6"], ["ancient origins", "xy7"],
    ["breakthrough", "xy8"], ["breakpoint", "xy9"], ["generations", "g1"], ["fates collide", "xy10"],
    ["steam siege", "xy11"], ["evolutions", "xy12"],
    ["guardians rising", "sm2"], ["burning shadows", "sm3"], ["shining legends", "sm3.5"],
    ["crimson invasion", "sm4"], ["ultra prism", "sm5"], ["forbidden light", "sm6"], ["celestial storm", "sm7"],
    ["dragon majesty", "sm7.5"], ["lost thunder", "sm8"], ["team up", "sm9"], ["detective pikachu", "det1"],
    ["unbroken bonds", "sm10"], ["unified minds", "sm11"], ["hidden fates", "sm115"], ["cosmic eclipse", "sm12"],
    ["sun & moon", "sm1"],
    ["rebel clash", "swsh2"], ["darkness ablaze", "swsh3"], ["champion's path", "swsh3.5"],
    ["vivid voltage", "swsh4"], ["shining fates", "swsh4.5"], ["battle styles", "swsh5"],
    ["chilling reign", "swsh6"], ["evolving skies", "swsh7"], ["celebrations", "cel25"],
    ["fusion strike", "swsh8"], ["brilliant stars", "swsh9"], ["astral radiance", "swsh10"],
    ["pokémon go", "pgo"], ["lost origin", "swsh11"], ["silver tempest", "swsh12"], ["crown zenith", "swsh12.5"],
    ["sword & shield", "swsh1"],
    ["paldea evolved", "sv02"], ["obsidian flames", "sv03"], ["151", "sv03.5"], ["paradox rift", "sv04"],
    ["paldean fates", "sv04.5"], ["temporal forces", "sv05"], ["twilight masquerade", "sv06"],
    ["shrouded fable", "sv06.5"], ["stellar crown", "sv07"], ["surging sparks", "sv08"],
    ["prismatic evolutions", "sv08.5"], ["journey together", "sv09"], ["destined rivals", "sv10"],
    ["black bolt", "sv10.5b"], ["white flare", "sv10.5w"], ["scarlet & violet", "sv01"],
    ["phantasmal flames", "me02"], ["ascended heroes", "me02.5"], ["perfect order", "me03"],
    ["chaos rising", "me04"], ["pitch black", "me05"], ["30th celebration", "me30"],
    ["delta reign", "me06"], ["mega evolution", "me01"],
    ["pop series 5", "pop5"], ["pop series", "pop"], ["mcdonald", "mcd"],
    ["prize pack", "prize"], ["trick or trade", "trick"],
  ];

// [SECCIÓN: CARGA DE DATOS Y API]
  function getProfileForSet(set) {
    if (!set) return PROFILES.unknown_experimental;
    const id = (set.id || "").toLowerCase();
    const name = (set.name || "").toLowerCase();
    const serieId = (set.serie?.id || "").toLowerCase();

    if (experimentalOverrides.has(id)) {
      return experimentalOverrides.get(id);
    }

    if (SET_CONFIGS[id]) {
      const cfg = SET_CONFIGS[id];
      return buildSetProfile(set.id, PROFILES[cfg.base], cfg);
    }

    for (const [needle, key] of NAME_TO_KEY) {
      if (name.includes(needle) && SET_CONFIGS[key]) {
        const cfg = SET_CONFIGS[key];
        return buildSetProfile(set.id, PROFILES[cfg.base], cfg);
      }
    }

    if (id.startsWith("sv") || serieId === "sv") return { ...PROFILES.sv_base, setId: set.id };
    if (id.startsWith("swsh") || serieId === "swsh") return { ...PROFILES.swsh_standard, setId: set.id };
    if (id.startsWith("sm") || serieId === "sm") return { ...PROFILES.sm_standard, setId: set.id };
    if (id.startsWith("xy") || id.startsWith("bw") || id.startsWith("dp") || id.startsWith("pl") || id.startsWith("hgss") || serieId === "xy" || serieId === "bw" || serieId === "dp" || serieId === "pl" || serieId === "hgss") {
      return { ...PROFILES.xy_bw_standard, setId: set.id };
    }
    if (
      id.startsWith("base") ||
      id.startsWith("neo") ||
      id.startsWith("gym") ||
      id.startsWith("ecard") ||
      id.startsWith("ex") ||
      serieId === "base" ||
      serieId === "neo" ||
      serieId === "gym" ||
      serieId === "ecard" ||
      serieId === "ex"
    ) {
      return { ...PROFILES.wotc_classic, setId: set.id };
    }

    return { ...PROFILES.unknown_experimental, setId: set.id };
  }

  function setExperimentalOverride(setId, customWeights) {
    const base = JSON.parse(JSON.stringify(PROFILES.unknown_experimental));
    base.setId = setId;
    base.notes = "Distribución experimental personalizada por el usuario.";
    if (customWeights && base.slots[3]) {
      base.slots[3].weights = { ...customWeights };
    }
    experimentalOverrides.set(setId.toLowerCase(), base);
    return base;
  }

  function getPackDesignsForSet(set) {
    const id = (set?.id || "").toLowerCase();
    const name = set?.name || "Pokémon TCG";

    // Normalize TCGdex ID (e.g. sv01 -> sv1, sv03.5 -> sv3pt5, me05 -> me5)
    const normId = id.replace(/\./g, "pt").replace(/([a-z]+)0+(\d)/g, "$1$2");
    const manifestFiles = PACKS_MANIFEST[id] || PACKS_MANIFEST[normId];
    if (Array.isArray(manifestFiles) && manifestFiles.length > 0) {
      return manifestFiles.map((relPath, i) => {
        const rawFile = (relPath.split("/").pop() || "").replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
        const label = rawFile && !/^[a-z0-9+]+$/i.test(rawFile) ? rawFile : `${name} #${i + 1}`;
        return {
          id: `pack-${i + 1}`,
          label,
          theme: "theme-primary",
          artworkFront: `../assets/img/packs/${relPath}`,
        };
      });
    }

    if (Array.isArray(set?.boosters) && set.boosters.length > 0) {
      return set.boosters.map((b, i) => ({
        id: b.id || `booster-${i + 1}`,
        label: b.name || name,
        theme: "theme-primary",
        artworkFront: b.artwork_front ? `${b.artwork_front}.png` : "",
      }));
    }

    if (id === "base1") {
      return [
        { id: "wotc-1", label: `${name} — Charizard`, theme: "theme-crimson" },
        { id: "wotc-2", label: `${name} — Blastoise`, theme: "theme-primary" },
        { id: "wotc-3", label: `${name} — Venusaur`, theme: "theme-emerald" },
      ];
    }
    if (id === "base2") {
      return [
        { id: "jungle-1", label: `${name} — Scyther`, theme: "theme-emerald" },
        { id: "jungle-2", label: `${name} — Flareon`, theme: "theme-crimson" },
        { id: "jungle-3", label: `${name} — Wigglytuff`, theme: "theme-primary" },
      ];
    }
    if (id === "base3") {
      return [
        { id: "fossil-1", label: `${name} — Lapras`, theme: "theme-primary" },
        { id: "fossil-2", label: `${name} — Aerodactyl`, theme: "theme-crimson" },
        { id: "fossil-3", label: `${name} — Zapdos`, theme: "theme-gold" },
      ];
    }

    return [{ id: "art-1", label: name, theme: "theme-primary" }];
  }

  return {
    PROFILES,
    getProfileForSet,
    setExperimentalOverride,
    getPackDesignsForSet,
  };
})();
