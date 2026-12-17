// ==========================================================================
// [SECCIÓN: MÓDULO APP]
// Lógica JavaScript para 'app' (datos, eventos y renderizado en el DOM).
// ==========================================================================

/**
 * Pokedex App
 * Refactored for performance, accessibility, and code quality.
 */

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const fmtId = (i) => "#" + String(i).padStart(4, "0");
const toTitle = (s) =>
  s.replace(/[-_]/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());

document.addEventListener("error", function(e) {
  if (e.target && e.target.tagName && e.target.tagName.toLowerCase() === "img") {
    if (e.target.classList.contains("item-icon-small") || e.target.classList.contains("ts-icon")) {
      e.target.style.display = "none";
    }
  }
}, true);

// --- Constants ---
/* 
  =============================================================================
  CONFIGURACIÓN PRINCIPAL DE JAVASCRIPT
  - API_URL: Cambia esta URL si tienes tu propio servidor de PokeAPI local 
             o quieres apuntar a una versión diferente de la API.
  - FALLBACK_IMAGE: Imagen mostrada por defecto si un Pokémon no tiene sprite.
  =============================================================================
*/
const CONSTANTS = {
  API_URL: "https://pokeapi.co/api/v2",
  STORAGE_KEY: "pokedex_ui_v3",
  FALLBACK_LANG: "en",
  FALLBACK_IMAGE:
    (window.I18n ? I18n.getBasePath() : "") +
    "assets/img/fallback/fallback.png",
};

const API_URL = CONSTANTS.API_URL; // Kept for compatibility
// Default TYPE_LIST (fallback) — dynamically updated at init via discoverDynamicLists()
let TYPE_LIST = [
  "normal",
  "fire",
  "water",
  "electric",
  "grass",
  "ice",
  "fighting",
  "poison",
  "ground",
  "flying",
  "psychic",
  "bug",
  "rock",
  "ghost",
  "dragon",
  "dark",
  "steel",
  "fairy",
];
// Default REGION_KEYS (fallback) — dynamically updated at init
let REGION_KEYS = [
  "kanto",
  "johto",
  "hoenn",
  "sinnoh",
  "unova",
  "kalos",
  "alola",
  "galar",
  "hisui",
  "paldea",
];

const ALLOWED_ITEM_CATEGORIES = [
  "held-items",
  "choice",
  "effort-training",
  "bad-held-items",
  "training",
  "plates",
  "species-specific",
  "type-enhancement",
  "jewels",
  "mega-stones",
  "memories",
  "z-crystals",
  "in-a-pinch",
  "picky-healing",
  "type-protection",
  "stat-boosts",
  "healing",
  "status-cures",
  "revival",
  "pp-recovery",
  "nature-mints",
  "vitamins",
  "special-balls",
  "standard-balls",
  "apricorn-balls",
  "evolution",
];

// Form change requirements for special forms
// Note: Requirements moved to i18n/*.json under "forms.requirements_data"
const FORM_REQUIREMENTS = {}; // Deprecated, mapping now in JSON

// [SECCIÓN: CARGA DE DATOS Y API]
function getFormRequirement(formName, speciesName = "") {
  if (!formName) return "";

  // 1. Check exact key in I18n
  const key = `forms.requirements_data.${formName}`;
  const translated = I18n.t(key);
  if (translated && translated !== key) {
    return translated;
  }

  const sName = (speciesName || "").toLowerCase();
  const fName = formName.toLowerCase();
  const lang = I18n.currentLang || "es";

  // 2. Mega Evolution fallback heuristic
  if (fName.includes("mega")) {
    if (sName === "rayquaza" || fName.includes("rayquaza")) {
      return lang === "es" ? "Ascenso Draco (Ataque)" : "Dragon Ascent";
    }

    let variant = "";
    const parts = fName.split("mega");
    if (parts.length > 1) {
      const after = parts[1].replace(/^-/, "").replace(/_/g, " ").trim();
      if (after) variant = after.toUpperCase();
    }

    const baseName = toTitle(sName || fName.replace(/-?mega.*$/, ""));
    const stoneSuffix = lang === "es" ? "ita" : (lang === "de" ? "nit" : "ite");
    let stoneName = `${baseName}${stoneSuffix}`;

    if (lang === "es") {
      const specialSpanishStones = {
        lucario: "Lucarita",
        alakazam: "Alakazamita",
        blastoise: "Blastoisita",
        altaria: "Altarita",
        diancie: "Diancita",
        glalie: "Glalita",
        lopunny: "Lopunnita",
        mawile: "Mawilita",
        sableye: "Sableyita",
        sharpedo: "Sharpedita",
        slowbro: "Slowbronita",
        mewtwo: "Mewtwonita"
      };
      if (specialSpanishStones[sName]) {
        stoneName = specialSpanishStones[sName];
      }
    }

    return variant ? `${stoneName} ${variant}` : stoneName;
  }

  // 3. Gigantamax
  if (fName.includes("gmax") || fName.includes("gigantamax")) {
    const gmaxVal = I18n.t("forms.requirements_data.gmax");
    return (gmaxVal && gmaxVal !== "forms.requirements_data.gmax")
      ? gmaxVal
      : (lang === "es" ? "Maxisopa" : "Max Soup");
  }

  // 4. Primal Reversion
  if (fName.includes("primal")) {
    if (sName === "kyogre" || fName.includes("kyogre")) {
      return lang === "es" ? "Prisma Azul" : "Blue Orb";
    }
    if (sName === "groudon" || fName.includes("groudon")) {
      return lang === "es" ? "Prisma Rojo" : "Red Orb";
    }
  }

  // 5. Crowned (Zacian / Zamazenta)
  if (fName.includes("crowned")) {
    if (sName === "zacian" || fName.includes("zacian")) {
      return lang === "es" ? "Espada Oxidada" : "Rusted Sword";
    }
    if (sName === "zamazenta" || fName.includes("zamazenta")) {
      return lang === "es" ? "Escudo Oxidado" : "Rusted Shield";
    }
  }

  // 6. Origin Formes (Dialga, Palkia, Giratina)
  if (fName.includes("origin")) {
    if (sName === "dialga" || fName.includes("dialga")) {
      return lang === "es" ? "Gran Diamansfera" : "Adamant Crystal";
    }
    if (sName === "palkia" || fName.includes("palkia")) {
      return lang === "es" ? "Gran Lustresfera" : "Lustrous Globe";
    }
    if (sName === "giratina" || fName.includes("giratina")) {
      return lang === "es" ? "Gran Orbe Gríseo" : "Griseous Orb";
    }
  }

  // 7. Therian Formes
  if (fName.includes("therian")) {
    return lang === "es" ? "Espejo Revelador" : "Reveal Glass";
  }

  // 8. Ogerpon Masks
  if (fName.includes("mask")) {
    if (fName.includes("wellspring")) return lang === "es" ? "Máscara Fuente" : "Wellspring Mask";
    if (fName.includes("hearthflame")) return lang === "es" ? "Máscara Horno" : "Hearthflame Mask";
    if (fName.includes("cornerstone")) return lang === "es" ? "Máscara Cimiento" : "Cornerstone Mask";
    if (fName.includes("teal")) return lang === "es" ? "Máscara Turquesa" : "Teal Mask";
  }

  // 9. Deoxys
  if (fName.includes("deoxys")) {
    return lang === "es" ? "Meteorito" : "Meteorite";
  }

  return "";
}

// --- State Management ---
const state = {
  index: [],
  includeForms: false,
  gridShiny: false,
  showTeams: true,
  selectedTypes: new Set(),
  typeMode: "or",
  region: "all",
  search: "",
  perPage: 60,
  page: 1,
  filteredNames: [],
  details: new Map(),
  species: new Map(),
  typeSets: new Map(),
  regionSets: new Map(),
  typeInfo: new Map(),
  sort: "id-asc",
  bst: new Map(),
  lastOpenedName: null,
  evoChains: new Map(),
  favorites: new Set(),
  team: [],
  rivalTeam: [], // Rival team support
  activeTeam: "user", // 'user' or 'rival'
  showOnlyFavorites: false,
  minBST: 0,
  minSpeed: 0,
  generation: "all",
  genSets: new Map(),
  indexData: [], // Initialized
};

// Default GEN_KEYS (fallback) — dynamically updated at init
let GEN_KEYS = [
  "generation-i",
  "generation-ii",
  "generation-iii",
  "generation-iv",
  "generation-v",
  "generation-vi",
  "generation-vii",
  "generation-viii",
  "generation-ix",
];

/**
 * Discovers types, regions, and generations dynamically from the API.
 * Updates TYPE_LIST, REGION_KEYS, GEN_KEYS and the HTML select options.
 * This ensures future additions (e.g. Gen X, Stellar type) are auto-detected.
 */
async function discoverDynamicLists() {
  try {
    // --- Types ---
    const typesRes = await window.fetchCached(`${API_URL}/type?limit=100`);
    if (typesRes?.results) {
      // Filter out dummy/shadow/unknown types (id > 10000 or name contains 'unknown'/'shadow')
      const validTypes = typesRes.results
        .map(t => t.name)
        .filter(name => name !== 'unknown' && name !== 'shadow' && !name.startsWith('???'));
      if (validTypes.length >= TYPE_LIST.length) {
        TYPE_LIST = validTypes;
      }
    }

    // --- Regions ---
    const regionsRes = await window.fetchCached(`${API_URL}/region?limit=100`);
    if (regionsRes?.results) {
      const apiRegions = regionsRes.results.map(r => r.name);
      if (apiRegions.length >= REGION_KEYS.length) {
        REGION_KEYS = apiRegions;
        // Update region <select> if it exists
        const regionSelect = document.getElementById('region');
        if (regionSelect) {
          const currentValue = regionSelect.value;
          // Keep "all" option, rebuild the rest
          const allOption = regionSelect.querySelector('option[value="all"]');
          regionSelect.innerHTML = '';
          if (allOption) regionSelect.appendChild(allOption);
          for (const rk of REGION_KEYS) {
            const opt = document.createElement('option');
            opt.value = rk;
            const key = `regions.names.${rk}`;
            const translated = I18n.t(key);
            opt.textContent = (translated && translated !== key) ? translated : toTitle(rk);
            opt.setAttribute('data-i18n', key);
            regionSelect.appendChild(opt);
          }
          regionSelect.value = currentValue;
        }
      }
    }

    // --- Generations ---
    const gensRes = await window.fetchCached(`${API_URL}/generation?limit=100`);
    if (gensRes?.results) {
      const apiGens = gensRes.results.map(g => g.name);
      if (apiGens.length >= GEN_KEYS.length) {
        GEN_KEYS = apiGens;
        // Update generation <select> if it exists
        const genSelect = document.getElementById('generation');
        if (genSelect) {
          const currentValue = genSelect.value;
          const allOption = genSelect.querySelector('option[value="all"]');
          genSelect.innerHTML = '';
          if (allOption) genSelect.appendChild(allOption);
          for (let i = 0; i < GEN_KEYS.length; i++) {
            const gk = GEN_KEYS[i];
            const opt = document.createElement('option');
            opt.value = gk;
            const label = I18n.t(`regions.gen_names.gen${i + 1}`);
            opt.textContent = label && !label.startsWith('regions.') ? label : `Gen ${i + 1}`;
            genSelect.appendChild(opt);
          }
          genSelect.value = currentValue;
        }
      }
    }
  } catch (e) {
    console.warn('discoverDynamicLists: Using fallback constants', e);
  }
}

// Map specific items to species (for both Recommendation and Visibility)
const SIGNATURE_ITEM_MAP = {
  "light-ball": ["pikachu"],
  "thick-club": ["cubone", "marowak"],
  "lucky-punch": ["chansey"],
  stick: ["farfetchd", "sirfetchd"],
  leek: ["farfetchd", "sirfetchd"],
  "metal-powder": ["ditto"],
  "quick-powder": ["ditto"],
  "deep-sea-scale": ["clamperl"],
  "deep-sea-tooth": ["clamperl"],
  "adamant-orb": ["dialga"],
  "lustrous-orb": ["palkia"],
  "griseous-orb": ["giratina"],
  "soul-dew": ["latios", "latias"],
  "rusted-sword": ["zacian"],
  "rusted-shield": ["zamazenta"],
  "vile-vial": ["pecharunt"],
  "pikanium-z": ["pikachu"],
  "pikashunium-z": ["pikachu"],
  "aloraichium-z": ["raichu-alola"],
  "decidium-z": ["decidueye"],
  "incinium-z": ["incineroar"],
  "primarium-z": ["primarina"],
  "tapunium-z": ["tapu-koko", "tapu-lele", "tapu-bulu", "tapu-fini"],
  "mimikium-z": ["mimikyu"],
  "lycanium-z": ["lycanroc"],
  "kommonium-z": ["kommo-o"],
  "solganium-z": ["solgaleo"],
  "lunalium-z": ["lunala"],
  "ultranecrozium-z": ["necrozma"],
  "marshadium-z": ["marshadow"],
  "mewnium-z": ["mew"],
  "snorlium-z": ["snorlax"],
  "eeevium-z": ["eevee"],
};

const STORAGE_KEY = "pokedex_ui_v3";

function saveSettings() {
  const data = {
    includeForms: state.includeForms,
    gridShiny: state.gridShiny,
    showTeams: state.showTeams,
    selectedTypes: [...state.selectedTypes],
    typeMode: state.typeMode,
    region: state.region,
    sort: state.sort,
    perPage: state.perPage,
    favorites: [...state.favorites],
    team: state.team,
    rivalTeam: state.rivalTeam, // Added
    activeTeam: state.activeTeam, // Added
    showOnlyFavorites: state.showOnlyFavorites,
    minBST: state.minBST,
    minSpeed: state.minSpeed,
    generation: state.generation,
    page: state.page,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    state.includeForms = !!s.includeForms;
    state.gridShiny = !!s.gridShiny;
    state.showTeams = s.showTeams !== undefined ? !!s.showTeams : true;
    state.selectedTypes = new Set(s.selectedTypes || []);
    state.typeMode = s.typeMode || state.typeMode;
    state.region = s.region || state.region;
    state.sort = s.sort || state.sort;
    state.perPage = Number(s.perPage) || state.perPage;
    state.favorites = new Set(s.favorites || []);
    const loadTeamData = (teamSource) => {
      if (!Array.isArray(teamSource)) return [];
      return teamSource.map((t) => {
        if (typeof t === "string") {
          return {
            name: t,
            moves: [null, null, null, null],
            item: null,
            nature: "hardy",
            level: 50,
            ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
            evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
            id: Date.now() + Math.random(),
          };
        }
        return t;
      });
    };
    state.team = loadTeamData(s.team);
    state.rivalTeam = loadTeamData(s.rivalTeam);
    state.activeTeam = s.activeTeam || "user";
    state.showOnlyFavorites = !!s.showOnlyFavorites;
    state.minBST = Number(s.minBST || 0);
    state.minSpeed = Number(s.minSpeed || 0);
    state.generation = s.generation || "all";
    state.page = Number(s.page) || 1;
  } catch (e) {}
}

// --- API Layer ---

// Simple Request Queue to prevent rate limiting on actual network calls
const MAX_CONCURRENT_REQUESTS = 10;
let activeRequests = 0;
const requestQueue = [];

function processQueue() {
  if (requestQueue.length === 0 || activeRequests >= MAX_CONCURRENT_REQUESTS)
    return;

  const { task, resolve, reject } = requestQueue.shift();
  activeRequests++;

  task()
    .then(resolve)
    .catch(reject)
    .finally(() => {
      activeRequests--;
      processQueue();
    });
}

function enqueueRequest(task) {
  return new Promise((resolve, reject) => {
    requestQueue.push({ task, resolve, reject });
    processQueue();
  });
}

async function fetchJSON(url, tries = 3, delay = 500) {
  // FAST PATH: If data is already in L1/L2 cache, return instantly without waiting in queue!
  if (window.cacheManager) {
    try {
      const cached = await window.cacheManager.get(url);
      if (cached) return cached;
    } catch (e) {}
  }

  // Network queue for uncached remote requests
  return enqueueRequest(async () => {
    for (let i = 0; i < tries; i++) {
      try {
        return await window.fetchCached(url);
      } catch (e) {
        if (i === tries - 1) throw e;
        await new Promise((r) => setTimeout(r, delay * Math.pow(2, i)));
      }
    }
  });
}

async function loadIndex() {
  const [res, formRes] = await Promise.all([
    window.fetchCached(`${API_URL}/pokemon?limit=10000&offset=0`),
    window.fetchCached(`${API_URL}/pokemon-form?limit=10000&offset=0`).catch(() => ({ results: [] })),
  ]);

  const indexData = res.results.map((p) => {
    const parts = p.url.split("/").filter(Boolean);
    return {
      name: p.name,
      id: parseInt(parts[parts.length - 1], 10),
      isForm: false,
    };
  });

  // Add morphological forms intelligently to avoid duplicates with varieties
  // Exclude purely redundant forms whose sprites are identical across all patterns
  const identicalSpriteFormPrefixes = ["scatterbug-", "spewpa-", "mothim-"];
  if (formRes && formRes.results) {
    formRes.results.forEach((f) => {
      const parts = f.url.split("/").filter(Boolean);
      const id = parseInt(parts[parts.length - 1], 10);

      if (identicalSpriteFormPrefixes.some((prefix) => f.name.startsWith(prefix))) {
        return;
      }
      
      // Heuristic: If we already have a variety with this name, or a variety with this ID 
      // whose name is a prefix of this form (e.g. variety "cherrim" and form "cherrim-overcast"),
      // skip the form as it's likely a redundant "default" visual.
      const isDuplicate = indexData.some(p => p.name === f.name) || 
                          indexData.some(p => p.id === id && (f.name === p.name || f.name.startsWith(p.name + "-")));
      
      if (!isDuplicate) {
        indexData.push({
          name: f.name,
          id: id,
          isForm: true,
        });
      }
    });
  }

  state.indexData = indexData;
  state.index = indexData.map((p) => p.name);
}

async function loadTypeSets() {
  await Promise.all(
    TYPE_LIST.map(async (t) => {
      const d = await fetchJSON(`${API_URL}/type/${t}`);
      state.typeSets.set(t, new Set(d.pokemon.map((p) => p.pokemon.name)));
      state.typeInfo.set(t, d);
    }),
  );
}

async function loadRegions() {
  await Promise.all(
    REGION_KEYS.map(async (key) => {
      try {
        const region = await fetchJSON(`${API_URL}/region/${key}`);
        const species = new Set();
        if (region && region.pokedexes) {
          await Promise.all(
            region.pokedexes.map(async (pdx) => {
              const url = pdx.url || `${API_URL}/pokedex/${pdx.name}`;
              try {
                const pd = await fetchJSON(url);
                if (pd && pd.pokemon_entries) {
                  for (const e of pd.pokemon_entries) {
                    species.add(e.pokemon_species.name);
                  }
                }
              } catch {}
            })
          );
        }
        state.regionSets.set(key, species);
      } catch {}
    })
  );
}

async function loadGenerations() {
  await Promise.all(
    GEN_KEYS.map(async (key) => {
      try {
        const genData = await fetchJSON(`${API_URL}/generation/${key}`);
        const species = new Set();
        if (genData && genData.pokemon_species) {
          for (const s of genData.pokemon_species) {
            species.add(s.name);
          }
        }
        state.genSets.set(key, species);
      } catch (e) {}
    })
  );
}
async function getPokemon(name) {
  if (state.details.has(name)) return state.details.get(name);
  
  // If numeric ID, let it proceed to fetchJSON directly
  const isNumeric = !isNaN(name) && !isNaN(parseFloat(name));

  // If the index tells us this is a form, go to fallback (pokemon-form endpoint)
  const entry = state.indexData?.find(p => p.name === name);
  if (entry && entry.isForm) {
     return _getPokemonFallback(name);
  }

  // If the index is loaded and the name is NOT a valid variety,
  // skip directly to the species/form fallback to avoid 404 network logs
  if (!isNumeric && state.index.length > 0 && !state.index.includes(name)) {
    return _getPokemonFallback(name);
  }

  try {
    const d = await fetchJSON(`${API_URL}/pokemon/${name}`);
    state.details.set(name, d);
    return d;
  } catch (e) {
    // If it's a numeric ID but failed, it might be a form ID
    return _getPokemonFallback(name, e);
  }
}

async function _getPokemonFallback(name, originalError = new Error('Not found')) {
  try {
    // 0. If name is numeric but errored in getPokemon, it's NOT a pokemon variety ID.
    // However, it could be a pokemon-form ID.
    if (!isNaN(name) && !isNaN(parseFloat(name))) {
       // Search for this form ID
       const formRes = await fetchJSON(`${API_URL}/pokemon-form/${name}`).catch(() => null);
       if (formRes) {
         const basePoke = await getPokemon(formRes.pokemon.name);
         const formPoke = JSON.parse(JSON.stringify(basePoke));
         formPoke.name = formRes.name || name;
         formPoke.form_id = formRes.id;
         formPoke.is_morphological = true;
         // Inject form sprites without inheriting base animated sprites
         if (formRes.sprites) {
           formPoke.sprites = {
             ...formRes.sprites,
             other: { ...(formRes.sprites.other || {}) },
             versions: { ...(formRes.sprites.versions || {}) },
           };
         }
         if (formRes.types && formRes.types.length > 0) {
           formPoke.types = formRes.types;
         }
         if (formRes.names && formRes.names.length > 0) {
           formPoke.form_specific_names = formRes.names;
         }
         state.details.set(name, formPoke);
         return formPoke;
       }
    }

    // 1. Try species endpoint directly ONLY if it's a known non-hyphenated species
    // Skip for names with hyphens unless they are special cases (Mr. Mime, etc)
    const knownHyphenatedSpecies = ["mr-mime", "ho-oh", "type-null", "mime-jr", "mr-rime", "porygon-z", "wo-chien", "chien-pao", "ting-lu", "chi-yu", "jangmo-o", "hakamo-o", "kommo-o", "tapu-koko", "tapu-lele", "tapu-bulu", "tapu-fini", "great-tusk", "scream-tail", "brute-bonnet", "flutter-mane", "slither-wing", "sandy-shocks", "roaring-moon", "iron-treads", "iron-bundle", "iron-hands", "iron-jugulis", "iron-moth", "iron-thorns", "iron-valiant", "walking-wake", "gouging-fire", "raging-bolt", "iron-leaves", "iron-boulder", "iron-crown"];
    
    if (!name.includes("-") || knownHyphenatedSpecies.includes(name)) {
      const spResult = await fetchJSON(`${API_URL}/pokemon-species/${name}`).catch(() => null);
      if (spResult) {
        const defaultVariety = spResult.varieties?.find(v => v.is_default)?.pokemon?.name;
        if (defaultVariety && defaultVariety !== name) {
          const d = await fetchJSON(`${API_URL}/pokemon/${defaultVariety}`);
          state.details.set(name, d);
          return d;
        }
      }
    }

    // 2. Morphological Form Logic (Burmy, Gastrodon, Deerling, etc.)
    if (name.includes("-")) {
      const parts = name.split("-");
      let sp = null;
      let baseNameUsed = "";
      
      // OPTIMIZATION: Do not try to fetch species for common suffixes that are 100% varieties
      // NOTE: Color suffixes (white, orange, yellow, blue) are intentionally excluded because
      // they are used for morphological forms (Flabébé/Floette/Florges, Minior) that need
      // species lookups. True varieties with these suffixes (e.g. Kyurem-White) resolve at
      // the main pokemon endpoint and never reach this fallback.
      const varietyOnlySuffixes = ["female", "male", "mega", "gmax", "gigantamax", "alola", "galar", "hisui", "paldea", "starter", "totem", "primal", "ash", "eternamax", "ultra", "origin", "therian", "dawn", "dusk", "resolute", "pirouette", "aria", "zen", "unbound", "complete", "10%", "50%", "school", "midnight", "blade", "average", "small", "large", "super", "antique", "artisan", "masterpiece", "three-segment", "family-of-three"];

      for (let i = 1; i <= parts.length; i++) {
        const candidate = parts.slice(0, i).join("-");
        const lastPart = parts[i - 1]; // Check if the candidate's last part is a variety suffix
        
        if (varietyOnlySuffixes.includes(lastPart)) continue;

        // Quick check against state.index if available
        if (state.index.length > 0 && !state.index.includes(candidate) && !knownHyphenatedSpecies.includes(candidate)) continue;
        
        try {
          const tempSp = await fetchJSON(`${API_URL}/pokemon-species/${candidate}`);
          if (tempSp) {
            sp = tempSp;
            baseNameUsed = candidate;
            break;
          }
        } catch(e) {}
      }

      if (sp) {
        const defaultVar = sp.varieties?.find(v => v.is_default)?.pokemon?.name || baseNameUsed;
        const d = await fetchJSON(`${API_URL}/pokemon/${defaultVar}`);
        
        // 3. Find if requested 'name' exists as a variety OR a form of this pokemon
        const varietyMatch = sp.varieties?.find(v => v.pokemon.name === name);
        if (varietyMatch && name !== defaultVar) {
            // Avoid infinite loop: only fetch if variety is different from default and we were searching for it
            return fetchJSON(`${API_URL}/pokemon/${name}`).then(res => {
               state.details.set(name, res);
               return res;
            });
        }

        // Clone base data so we do NOT destructively mutate the shared cached default variety
        let resultObj = JSON.parse(JSON.stringify(d));

        const formMatch = d.forms?.find(f => f.name === name) || d.forms?.find(f => f.name.startsWith(name + "-") || name.startsWith(f.name + "-"));
        if (formMatch) {
          try {
            const formData = await fetchJSON(formMatch.url);
            if (formData) {
              resultObj.name = name;
              resultObj.form_id = formData.id;
              resultObj.is_morphological = true;

              if (formData.sprites) {
                // Form-specific sprites: do NOT inherit base variety's animated showdown / versions / artwork
                // which depict the base form (e.g. Unown A) instead of this specific form
                resultObj.sprites = {
                  ...formData.sprites,
                  other: {
                    ...(formData.sprites.other || {}),
                  },
                  versions: {
                    ...(formData.sprites.versions || {}),
                  },
                };
              }
              if (formData.types && formData.types.length > 0) {
                resultObj.types = formData.types;
              }
              if (formData.names && formData.names.length > 0) {
                resultObj.form_specific_names = formData.names;
              }
            }
          } catch (e) {
            console.warn("Could not fetch extra form data for", name, e);
          }
        }
        
        // 4. Sprite-Based Validation for Ghost Forms (e.g., Mothim Trash has no sprites in PokeAPI)
        const hasSprite = resultObj.sprites && (
          resultObj.sprites.front_default || 
          resultObj.sprites.other?.home?.front_default || 
          resultObj.sprites.other?.['official-artwork']?.front_default
        );
        
        if (!hasSprite && name.includes('-')) {
          const baseVariety = sp.varieties?.find(v => v.is_default)?.pokemon?.name || baseNameUsed;
          if (baseVariety !== name) {
            return getPokemon(baseVariety);
          }
        }

        if (resultObj.name !== name && name.includes('-')) {
          resultObj.name = name;
        }

        state.details.set(name, resultObj);
        return resultObj;
      }
    }
  } catch (e2) {}
  throw originalError;
}

async function getSpecies(name) {
  if (state.species.has(name)) return state.species.get(name);
  // Guard against numeric IDs that might 404 in species
  if (!isNaN(name) && !state.index.includes(name)) {
     // If we have a cached variety with this ID, use its species name
     for (let [k, v] of state.details) {
        if (String(v.id) === String(name)) {
           return getSpecies(v.species.name);
        }
     }
  }
  const d = await fetchJSON(`${API_URL}/pokemon-species/${name}`);
  state.species.set(name, d);
  return d;
}

async function getEvoChainByUrl(url) {
  if (state.evoChains.has(url)) return state.evoChains.get(url);
  const d = await fetchJSON(url);
  state.evoChains.set(url, d);
  return d;
}

// --- Local Dictionary Caching ---
const dictPromises = {
  item: null,
  move: null,
  ability: null,
};
let localDicts = {
  item: null,
  move: null,
  ability: null,
};

async function fetchI18nDict(type) {
  if (localDicts[type]) return localDicts[type];
  if (dictPromises[type]) return dictPromises[type];

  dictPromises[type] = (async () => {
    try {
      const bp = window.I18n ? I18n.getBasePath() : "";
      const res = await fetch(`${bp}assets/i18n/${type}_names.json`);
      if (res.ok) {
        const data = await res.json();
        localDicts[type] = data;
        return data;
      }
    } catch (e) {
      console.warn(`Failed to load ${type} dictionary:`, e);
    } finally {
      dictPromises[type] = null;
    }
    return null;
  })();

  return dictPromises[type];
}

/**
 * Get localized name from PokeAPI resource
 * @param {string} urlOrResource - URL to the resource or the resource object itself
 * @param {string} resourceType - Type of resource ('ability', 'item', 'move', etc.)
 * @returns {Promise<string>} - Localized name or fallback
 */
async function getLocalizedName(urlOrResource, resourceType = "ability") {
  try {
    // Determine the resource name
    let resourceName = "";
    if (typeof urlOrResource === "string") {
      const parts = urlOrResource.split("/").filter(Boolean);
      resourceName = parts[parts.length - 1];
    } else if (urlOrResource && urlOrResource.name) {
      resourceName = urlOrResource.name;
    }

    // Try dictionary lookup first for item, move, and ability
    if (
      resourceName &&
      (resourceType === "item" ||
        resourceType === "move" ||
        resourceType === "ability")
    ) {
      const dict = localDicts[resourceType] || (await fetchI18nDict(resourceType));
      if (dict && dict[resourceName]) {
        const langCode = I18n.currentLang || "es";
        if (dict[resourceName][langCode]) {
          return dict[resourceName][langCode];
        }
        if (dict[resourceName]["en"]) {
          return dict[resourceName]["en"];
        }
      }
    }

    // If it's a URL string, fetch the resource
    const resource =
      typeof urlOrResource === "string"
        ? await fetchJSON(urlOrResource)
        : urlOrResource;

    if (!resource || (!resource.names && !resource.name)) {
      // Fallback: extract name from URL or use resource.name
      if (typeof urlOrResource === "string") {
        const parts = urlOrResource.split("/");
        return toTitle(parts[parts.length - 2] || "unknown");
      }
      return toTitle(resource?.name || "unknown");
    }

    // NEW: If it's a pokemon or form, just use the API name as requested by user
    if (
      resourceType === "pokemon" ||
      resourceType === "pokemon-form" ||
      resourceType === "species"
    ) {
      return toTitle(resource.name);
    }

    // Try to find translation in current language
    const langCode = I18n.currentLang || "es";

    // Check form_names first if available (specific to forms)
    if (resource.form_names) {
      const localFormName = resource.form_names.find(
        (n) => n.language.name === langCode,
      );
      if (localFormName) return localFormName.name;
    }

    // Check names
    if (resource.names) {
      const localName = resource.names.find(
        (n) => n.language.name === langCode,
      );
      if (localName) return localName.name;
    }

    // Fallback to English
    if (resource.form_names) {
      const enFormName = resource.form_names.find(
        (n) => n.language.name === "en",
      );
      if (enFormName) return enFormName.name;
    }

    if (resource.names) {
      const enName = resource.names.find((n) => n.language.name === "en");
      if (enName) return enName.name;
    }

    // Ultimate fallback to resource name
    return toTitle(resource.name || "unknown");
  } catch (error) {
    // Extract name from URL as last resort
    if (typeof urlOrResource === "string") {
      const parts = urlOrResource.split("/");
      return toTitle(parts[parts.length - 2] || "unknown");
    }
    return "Unknown";
  }
}

// Expose globally
window.getLocalizedName = getLocalizedName;
window.getPokemon = getPokemon;

// --- Filtering & Sorting ---

/**
 * Filters the master index based on current state (search, region, types, etc.)
 * and updates the pagination and grid.
 */
async function buildFilteredList() {
  const {
    includeForms,
    region,
    search,
    selectedTypes,
    typeMode,
    showOnlyFavorites,
    minBST,
    minSpeed,
    generation,
  } = state;
  const q = search.toLowerCase();
  const types = [...selectedTypes];

  let names = state.indexData
    ? state.indexData
        .filter((p) => (includeForms || (!p.isForm && p.id < 10000)) && !/-female\b/.test(p.name))
        .map((p) => p.name)
    : state.index.filter(
        (n) =>
          (includeForms ||
          !/(?:-(mega|gmax|gigantamax|alola|galar|hisui|paldea|totem|primal|ash|starter|cosplay))\b/.test(
            n,
          )) && !/-female\b/.test(n),
      );

  if (q) {
    names = I18n.smartSearch(names, q, (n) => [n]);
  }

  if (region !== "all") {
    const rset = state.regionSets.get(region) || new Set();
    names = names.filter((n) => rset.has(n.split("-")[0]));
  }

  if (generation !== "all") {
    const gset = state.genSets.get(generation) || new Set();
    names = names.filter((n) => gset.has(n.split("-")[0]));
  }

  if (types.length) {
    const sets = types.map((t) => state.typeSets.get(t) || new Set());
    if (typeMode === "or") {
      const u = new Set();
      sets.forEach((s) => s.forEach((x) => u.add(x)));
      names = names.filter((n) => u.has(n));
    } else if (typeMode === "and") {
      names = names.filter((n) => sets.every((s) => s.has(n)));
    } else if (typeMode === "exact") {
      // 1. Must have ALL selected types
      names = names.filter((n) => sets.every((s) => s.has(n)));
      // 2. Must NOT have any unselected type
      const unselectedSets = TYPE_LIST.filter(
        (t) => !state.selectedTypes.has(t),
      ).map((t) => state.typeSets.get(t));

      names = names.filter((n) => !unselectedSets.some((s) => s.has(n)));
    }
  }

  if (showOnlyFavorites) {
    names = names.filter((n) => state.favorites.has(n));
  }

  if (minBST || minSpeed) {
    // For BST/Speed filtering, we MUST fetch details.
    // This is unavoidable if we want to filter by stats.
    // We'll limit this to the first 500 matches to avoid freezing?
    // Or just let it run (it might be slow).
    const details = await Promise.all(
      names.map(async (n) => ({ n, d: await getPokemon(n) })),
    );
    names = details
      .filter(({ d }) => {
        const bst = bstOf(d);
        const spd =
          d.stats?.find((s) => s.stat?.name === "speed")?.base_stat || 0;
        return bst >= (minBST || 0) && spd >= (minSpeed || 0);
      })
      .map((x) => x.n);
  }

  state.filteredNames = names;
  state.page = 1;

  const grid = $("#grid");
  if (grid) grid.classList.add("pager-transitioning");

  await applySort();
  updatePager();
  
  setTimeout(() => {
    renderPage();
    if (grid) grid.classList.remove("pager-transitioning");
  }, 200);

  syncModalIndex();
  updateFiltersCount();
  saveSettings();
}

async function applySort() {
  const mode = state.sort;
  if (mode.startsWith("name")) {
    const dir = mode.endsWith("asc") ? 1 : -1;
    state.filteredNames.sort(
      (a, b) =>
        a.localeCompare(b, I18n.currentLang, { sensitivity: "base" }) * dir,
    );
    return;
  }

  if (mode.startsWith("id")) {
    const dir = mode.endsWith("asc") ? 1 : -1;
    // Optimization: state.index is already sorted by ID.
    // If we haven't shuffled it too much, we can just rely on index order.
    // To be robust, we map names to their original index.
    const idxMap = new Map(state.index.map((n, i) => [n, i]));
    state.filteredNames.sort((a, b) => (idxMap.get(a) - idxMap.get(b)) * dir);
    return;
  }

  // For BST, stat, weight, or height sorting, we need details.
  // Show visual loading spinner in grid if there are uncached items
  const grid = $("#grid");
  let progressIndicator = null;
  const uncachedNames = state.filteredNames.filter((n) => !state.details.has(n));

  if (uncachedNames.length > 0 && grid) {
    grid.innerHTML = `
      <div class="grid-loading-container" style="grid-column: 1 / -1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 4rem 2rem; color: var(--c-text-muted); width: 100%;">
        <div class="modal-spinner" style="border: 4px solid var(--c-white-20); border-top: 4px solid var(--c-accent); border-radius: 50%; width: 45px; height: 45px; animation: spin 1s linear infinite; margin-bottom: 1.5rem;"></div>
        <div class="grid-loading-text" style="font-weight: 700; font-size: 1.1rem; color: var(--c-text); text-align: center;" data-i18n="filters.loading_sort_data">Cargando datos para ordenar...</div>
        <div class="grid-loading-progress" style="font-size: 0.9rem; margin-top: 0.5rem; opacity: 0.8; font-family: monospace;">0%</div>
      </div>
    `;
    progressIndicator = grid.querySelector(".grid-loading-progress");
    if (window.I18n && typeof I18n.translateElement === "function") {
      I18n.translateElement(grid);
    }
  }

  const details = new Array(state.filteredNames.length);
  const CONCURRENCY = 15;
  let completed = 0;
  let nextTaskIndex = 0;

  const worker = async () => {
    while (nextTaskIndex < state.filteredNames.length) {
      const currentIdx = nextTaskIndex++;
      const name = state.filteredNames[currentIdx];
      try {
        const data = await getPokemon(name);
        details[currentIdx] = { name, data };
      } catch (e) {
        console.warn(`Failed to fetch ${name} for sorting:`, e);
        details[currentIdx] = { name, data: null };
      }
      completed++;
      if (progressIndicator) {
        const pct = Math.round((completed / state.filteredNames.length) * 100);
        progressIndicator.textContent = `${pct}% (${completed}/${state.filteredNames.length})`;
      }
    }
  };

  const workers = Array.from(
    { length: Math.min(CONCURRENCY, state.filteredNames.length) },
    () => worker()
  );
  await Promise.all(workers);

  if (mode.startsWith("bst")) {
    const dir = mode.endsWith("asc") ? 1 : -1;
    details.sort((a, b) => (bstOf(b.data) - bstOf(a.data)) * dir * -1);
  }

  // Individual stat sorting: hp, atk, def, spa, spd, spe
  const statSortMap = {
    "hp": "hp",
    "atk": "attack",
    "def": "defense",
    "spa": "special-attack",
    "spd": "special-defense",
    "spe": "speed",
  };

  const sortKey = mode.replace(/-(?:asc|desc)$/, "");
  if (statSortMap[sortKey]) {
    const statName = statSortMap[sortKey];
    const dir = mode.endsWith("asc") ? 1 : -1;
    details.sort((a, b) => {
      const aVal = a.data?.stats?.find(s => s.stat?.name === statName)?.base_stat || 0;
      const bVal = b.data?.stats?.find(s => s.stat?.name === statName)?.base_stat || 0;
      return (aVal - bVal) * dir;
    });
  }

  // Weight sorting
  if (sortKey === "weight") {
    const dir = mode.endsWith("asc") ? 1 : -1;
    details.sort((a, b) => {
      const aVal = a.data?.weight || 0;
      const bVal = b.data?.weight || 0;
      return (aVal - bVal) * dir;
    });
  }

  // Height sorting
  if (sortKey === "height") {
    const dir = mode.endsWith("asc") ? 1 : -1;
    details.sort((a, b) => {
      const aVal = a.data?.height || 0;
      const bVal = b.data?.height || 0;
      return (aVal - bVal) * dir;
    });
  }

  state.filteredNames = details.map((x) => x.name);
}

function bstOf(d) {
  if (!d) return 0;
  if (state.bst.has(d.name)) return state.bst.get(d.name);
  const v = (d.stats || []).reduce((s, x) => s + (x.base_stat || 0), 0);
  state.bst.set(d.name, v);
  return v;
}

// --- Grid Columns ---
// Layout is 6 columns on desktop and adapts via CSS media queries,
// independent of how many items are per page.
function updateGridColumns() {
  const grid = document.getElementById("pokedexGrid");
  if (grid) {
    grid.style.removeProperty("--grid-cols");
  }
}

// --- UI Rendering ---

function updatePager() {
  const total = state.filteredNames.length,
    pages = Math.max(1, Math.ceil(total / state.perPage));
  $("#pageInfo").textContent = I18n.t("common.paginator", state.page, pages);
  $("#pageJump").max = pages;
  $("#pageJump").value = state.page;
  $("#prevBtn").disabled = state.page <= 1;
  $("#nextBtn").disabled = state.page >= pages;

  const perPageSel = $("#perPage");
  if (perPageSel) perPageSel.value = String(state.perPage);
}

function renderPage() {
  const grid = $("#grid");
  grid.innerHTML = "";
  const start = (state.page - 1) * state.perPage;
  const list = state.filteredNames.slice(start, start + state.perPage);
  const frag = document.createDocumentFragment();

  list.forEach((name, idx) => {
    frag.appendChild(createCard(name, idx < 8));
  });
  grid.appendChild(frag);
  if (typeof lucide !== "undefined") {
    lucide.createIcons({ root: grid });
  }
  updateFavTeamBadges();
  updateTeamPanel();
  saveSettings();
}

const SPRITE_CDN_BASE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/";

function toFastSpriteUrl(url) {
  if (!url || typeof url !== "string") return url;
  return url.replace("https://raw.githubusercontent.com/PokeAPI/sprites/master/", SPRITE_CDN_BASE);
}

function getDirectSpriteUrl(id, shiny) {
  return shiny
    ? `${SPRITE_CDN_BASE}sprites/pokemon/shiny/${id}.png`
    : `${SPRITE_CDN_BASE}sprites/pokemon/${id}.png`;
}

const cardObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      const node = entry.target;
      const name = node.dataset.name;
      if (name) {
        loadCardData(node, name);
        observer.unobserve(node);
      }
    }
  });
}, { rootMargin: "250px" });

function createCard(name, isPriority = false) {
  const tpl = document.getElementById("card-tpl");
  const node = tpl.content.firstElementChild.cloneNode(true);
  const img = node.querySelector("img.sprite");
  const idEl = node.querySelector(".id");
  const nameEl = node.querySelector(".name");
  const badges = node.querySelector(".badges");
  const controls = node.querySelector(".card-controls");

  img.decoding = "async";
  if (isPriority) {
    img.loading = "eager";
    img.setAttribute("fetchpriority", "high");
  }

  nameEl.textContent = toTitle(name);
  idEl.textContent = "…";
  img.alt = `${I18n.t("modal.sprite")} ${name}`;
  img.classList.add("skeleton");

  const removeSkel = () => img.classList.remove("skeleton");
  img.addEventListener("load", removeSkel, { once: true });
  img.addEventListener("error", () => {
    removeSkel();
    if (!img.src.includes("fallback.png")) {
      img.src = CONSTANTS.FALLBACK_IMAGE;
    }
  }, { once: true });

  // Pre-assign deterministic sprite URL immediately without waiting for PokeAPI JSON
  const entry = state.indexData?.find((p) => p.name === name);
  if (entry && !entry.isForm && entry.id) {
    img.src = getDirectSpriteUrl(entry.id, state.gridShiny);
    if (img.complete && img.naturalWidth > 0) {
      removeSkel();
    }
  }

  const favBtn = createControlBtn(name, "fav");
  const teamBtn = createControlBtn(name, "team");
  controls.appendChild(teamBtn);
  controls.appendChild(favBtn);

  node.dataset.name = name;
  node.classList.add("grid-item-enter");
  cardObserver.observe(node);

  node.addEventListener("click", () => openModal(name, "", state.gridShiny));
  node.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openModal(name, "", state.gridShiny);
    }
  });

  return node;
}

function loadCardData(node, name) {
  const img = node.querySelector("img.sprite");
  const idEl = node.querySelector(".id");
  const nameEl = node.querySelector(".name");
  const badges = node.querySelector(".badges");

  getPokemon(name)
    .then((d) => {
      const tps = d.types
        .sort((a, b) => a.slot - b.slot)
        .map((x) => x.type.name);
      node.classList.add(tps.length > 1 ? "bg-2" : "bg-1", `type-${tps[0]}`);
      idEl.textContent = fmtId(d.id);

      // Always set primary color var
      node.style.setProperty("--tc1", `var(--tc-${tps[0]}, var(--c-surface))`);

      if (tps.length === 2) {
        const [t1, t2] = tps;
        node.classList.add("dual");
        node.style.setProperty("--tc2", `var(--tc-${t2}, var(--c-surface))`);
      } else {
        node.classList.remove("dual");
        node.style.removeProperty("--tc2");
      }

      badges.innerHTML = tps.map(typeBadge).join("");

      const shiny = state.gridShiny;
      const rawSpriteUrl = getGridSprite(d, shiny) || fallbackArt(d) || CONSTANTS.FALLBACK_IMAGE;
      const spriteUrl = toFastSpriteUrl(rawSpriteUrl);
      if (img.src !== spriteUrl) {
        img.src = spriteUrl;
      }
      if (img.complete && img.naturalWidth > 0) {
        img.classList.remove("skeleton");
      }

      // Fetch Species for Localized Name and correct ID
      getSpecies(d.species.name)
        .then(async (sp) => {
          let displayName = d.name;
          
          // If includeForms is active and this is a base variety with morphological forms,
          // prefer the default form's name for consistency (e.g. "Unown" -> "Unown A")
          if (state.includeForms && d.forms && d.forms.length > 1 && d.name === d.species.name) {
             const firstForm = d.forms[0].name;
             if (firstForm !== d.name && firstForm.startsWith(d.name + "-")) {
                 displayName = firstForm;
             }
          }

          // Strip species name if it's a form suffix to match user request for clean labels
          let label = toTitle(displayName);
          
          // Custom Gender Cleaning: Remove " Male" or " Female" from the end
          label = label.replace(/\s+(Male|Female)$/i, "");

          if (displayName !== sp.name && label.toLowerCase().includes(sp.name.toLowerCase())) {
             const baseName = sp.name;
             const cleaned = label
               .replace(new RegExp(`^${baseName}\\s*|\\s*${baseName}$`, "gi"), "")
               .replace(/^-+|-+$/g, "")
               .trim();
             if (cleaned) label = `${toTitle(baseName)} ${toTitle(cleaned)}`;
          }

          nameEl.textContent = label;

          // If it's a special form (> 10000), show species ID
          if (d.id >= 10000) {
            idEl.textContent = fmtId(sp.id);
          }
        })
        .catch((e) => {});
    })
    .catch((e) => {
      idEl.textContent = "ERR";
      img.src = CONSTANTS.FALLBACK_IMAGE;
      img.classList.remove("skeleton");
      node.style.opacity = "0.5";
      node.style.pointerEvents = "none"; // Disable interaction on error
    });
}

function createControlBtn(name, type) {
  const btn = document.createElement("button");
  const isFav = type === "fav";
  const isActive = isFav
    ? state.favorites.has(name)
    : state.team.some((t) => t.name === name);

  btn.className =
    "small-btn" + (isActive ? (isFav ? " fav-on" : " team-on") : "");
  btn.type = "button";
  btn.title = isFav ? I18n.t("team.fav") : I18n.t("team.add_remove");
  btn.innerHTML = isFav
    ? isActive
      ? '<i data-lucide="star" class="lucide-star-filled" style="width:16px;height:16px;"></i>'
      : '<i data-lucide="star" style="width:16px;height:16px;"></i>'
    : isActive
      ? '<i data-lucide="check" style="width:16px;height:16px;"></i>'
      : '<i data-lucide="plus" style="width:16px;height:16px;"></i>';

  btn.onclick = (e) => {
    e.stopPropagation();
    if (isFav) {
      toggleFavorite(name);
      const nowActive = state.favorites.has(name);
      btn.innerHTML = nowActive
        ? '<i data-lucide="star" class="lucide-star-filled" style="width:16px;height:16px;"></i>'
        : '<i data-lucide="star" style="width:16px;height:16px;"></i>';
      btn.classList.toggle("fav-on", nowActive);
      if (typeof lucide !== "undefined") lucide.createIcons({ root: btn });
    } else {
      const wasIn = state.team.some((t) => t.name === name);
      toggleTeam(name).then(() => {
        const nowIn = state.team.some((t) => t.name === name);
        btn.innerHTML = nowIn
          ? '<i data-lucide="check" style="width:16px;height:16px;"></i>'
          : '<i data-lucide="plus" style="width:16px;height:16px;"></i>';
        btn.classList.toggle("team-on", nowIn);
        if (typeof lucide !== "undefined") lucide.createIcons({ root: btn });
        if (!wasIn && state.team.length > 6) alert(I18n.t("team.full_alert"));
      });
    }
  };
  return btn;
}

// --- Asset Helpers (Bulbapedia official type icons) ---
function getPokespriteTypeIcon(name) {
  // Normalize type names
  const n = name.toLowerCase();
  const bp = window.I18n ? I18n.getBasePath() : '';
  return `${bp}assets/img/types/${n}.png`;
}

function getPokespritePokemon(name) {
  // Using msikma/pokesprite for static grid sprites.
  // Path: pokemon-gen8/regular/{name}.png
  // Note: pokesprite uses specific naming. We might need to handle special cases if they break.
  // But standard names usually work.
  return `https://raw.githubusercontent.com/msikma/pokesprite/master/pokemon-gen8/regular/${name}.png`;
}

function svgType(name) {
  if (!name) return "";
  const url = getPokespriteTypeIcon(name);
  return `<img src="${url}" alt="${name}" class="type-icon" width="24" height="24" onerror="this.style.display='none'">`;
}

function typeBadge(t) {
  const nm = typeof t === "string" ? t : t.type.name;
  const label = I18n.t(`types.${nm}`) || toTitle(nm);
  // Vertical layout for cards/modal (Square style)
  return `<span class="type-badge type-${nm}" title="${label}">
            ${svgType(nm)}
            <span>${label}</span>
          </span>`;
}

function updateTypeChipsUI() {
  const container = $("#typeChips");
  if (!container) return;
  container.querySelectorAll(".type-chip").forEach((btn) => {
    const type = btn.className
      .split(" ")
      .find((c) => c.startsWith("type-") && c !== "type-chip")
      ?.replace("type-", "");
    if (type && state.selectedTypes.has(type)) {
      btn.classList.add("active");
    } else {
      btn.classList.remove("active");
    }
  });
}

function createTypeFilters() {
  const container = $("#typeChips");
  if (!container) return;
  container.innerHTML = "";

  TYPE_LIST.forEach((t) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `type-chip type-${t}`;
    if (state.selectedTypes.has(t)) btn.classList.add("active");

    const typeSet = state.typeSets.get(t);
    const count = typeSet ? state.index.filter(n => typeSet.has(n)).length : 0;

    btn.innerHTML = `${svgType(t)}<span>${
      I18n.t(`types.${t}`) || toTitle(t)
    }</span><span class="type-chip-count">${count}</span>`;

    btn.onclick = () => {
      if (state.selectedTypes.has(t)) {
        state.selectedTypes.delete(t);
      } else {
        if (state.selectedTypes.size >= 2) {
          // Remove oldest (first) element
          const first = state.selectedTypes.values().next().value;
          state.selectedTypes.delete(first);
        }
        state.selectedTypes.add(t);
      }
      updateTypeChipsUI();
      buildFilteredList();
      updateFiltersCount();
      saveSettings();
    };

    container.appendChild(btn);
  });
}

function effBadge(t, mult) {
  const label = I18n.t(`types.${t}`) || toTitle(t);
  return `<div class="eff-badge type-${t}" title="${label} ×${mult}">
            ${svgType(t)}
            <span class="eff-name">${label}</span>
            <span class="eff-mult">×${mult}</span>
          </div>`;
}

/**
 * Checks if a form name represents a gender-specific variety.
 * @param {string} formName
 * @returns {boolean}
 */
function isGenderForm(formName) {
  return (
    formName.endsWith("-male") ||
    formName.endsWith("-female") ||
    formName.includes("-male-") ||
    formName.includes("-female-")
  );
}


// --- Modal & Interaction ---
async function openModal(name, preferredSuffix = "", keepShiny = false) {
  state.lastOpenedName = name;
  const currentLang = I18n.currentLang;

  const modal = $("#modal");
  if (!modal) return;
  
  // Show modal instantly with loading skeleton overlay
  let overlay = modal.querySelector(".modal-loading-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.className = "modal-loading-overlay active";
    overlay.innerHTML = `<div class="modal-spinner"></div><div class="modal-loading-text">${I18n.t("common.loading") || "Cargando..."}</div>`;
    modal.querySelector(".poke-modal").appendChild(overlay);
  } else {
    overlay.classList.add("active");
  }
  
  if (!modal.open) {
    modal.showModal();
    modal.scrollTop = 0;
    // Reset scroll of inner scrollable containers so a new modal
    // doesn't retain the scroll position from a previously closed one
    const mainPanel = modal.querySelector(".poke-modal-main");
    const headPanel = modal.querySelector(".poke-modal-head");
    if (mainPanel) mainPanel.scrollTop = 0;
    if (headPanel) headPanel.scrollTop = 0;
  }

  try {
    // Initial fetch to get strict data
    let data = await getPokemon(name);
    state.lastOpenedName = data.name;
    const sp = await getSpecies(data.species.name);

  // Smart Form Switching:
  // If we have a preferred suffix (e.g. "-mega", "-alola") and the target species
  // has a variety with that exact suffix, switch to it automatically.
  if (preferredSuffix) {
    const targetForm = sp.name + preferredSuffix;
    const hasForm = sp.varieties?.some((v) => v.pokemon.name === targetForm);
    if (hasForm && targetForm !== data.name) {
      try {
        const formData = await getPokemon(targetForm);
        data = formData;
        name = targetForm;
        state.lastOpenedName = name;
      } catch (e) {}
    }
  }

  history.replaceState(null, "", `#pokemon/${data.id}`);
  syncModalIndex(data.species.name);

  const tps = data.types
    .sort((a, b) => a.slot - b.slot)
    .map((t) => t.type.name);

  // Apply gradient background to modal card
  const modalCard = $(".poke-modal");
  modalCard.className = "poke-modal"; // Reset classes
  modalCard.classList.add(tps.length > 1 ? "bg-2" : "bg-1", `type-${tps[0]}`);

  // Set Type Colors for Gradient
  const [t1, t2] = tps;
  modalCard.style.setProperty("--tc1", `var(--tc-${t1}, var(--c-surface))`);

  if (tps.length === 2) {
    modalCard.classList.add("dual");
    modalCard.style.setProperty("--tc2", `var(--tc-${t2}, var(--c-surface))`);
  } else {
    modalCard.style.removeProperty("--tc2");
  }

  // Use API name as requested, but synced with default form if includeForms is true
  let displayName = data.name;
  if (state.includeForms && data.forms && data.forms.length > 1 && data.name === data.species.name) {
     const firstForm = data.forms[0].name;
     if (firstForm !== data.name && firstForm.startsWith(data.name + "-")) {
         displayName = firstForm;
     }
  }
  
  // Apply title formatting/cleaning (Sync with loadCardData logic)
  let displayLabel = toTitle(displayName);

  // Custom Gender Cleaning: Remove " Male" or " Female" from the end
  displayLabel = displayLabel.replace(/\s+(Male|Female)$/i, "");

  if (displayName !== sp.name && displayLabel.toLowerCase().includes(sp.name.toLowerCase())) {
     const baseName = sp.name;
     const cleaned = displayLabel
       .replace(new RegExp(`^${baseName}\\s*|\\s*${baseName}$`, "gi"), "")
       .replace(/^-+|-+$/g, "")
       .trim();
     if (cleaned) displayLabel = `${toTitle(baseName)} ${toTitle(cleaned)}`;
  }
  displayName = displayLabel;

  const displayId = data.id >= 10000 ? sp.id : data.id;

  $("#modalTitle").textContent = `${displayName} ${fmtId(displayId)}`;
  I18n.setModalTitle(displayName);

  // Cry support
  const playCryBtn = $("#playCryBtn");
  if (playCryBtn) {
    if (data.cries && (data.cries.latest || data.cries.legacy)) {
      playCryBtn.style.display = "flex";
      playCryBtn.onclick = (e) => {
        e.preventDefault();
        const audio = new Audio(data.cries.latest || data.cries.legacy);
        audio.play().catch((err) => console.warn("Error playing cry:", err));
      };
    } else {
      playCryBtn.style.display = "none";
    }
  }

  // Genera (Category)
  const genusEntry =
    (sp.genera || []).find((g) => g.language.name === currentLang) ||
    (sp.genera || []).find((g) => g.language.name === "en");
  $("#genera").textContent = genusEntry ? genusEntry.genus : "";

  $("#modalTypes").innerHTML = tps.map(typeBadge).join("");

  $("#kvHeight").textContent = (data.height / 10).toFixed(1) + " m";
  $("#kvWeight").textContent = (data.weight / 10).toFixed(1) + " kg";
  $("#kvBaseExp").textContent = data.base_experience ?? "-";

  // Render abilities with translations
  const abilityPromises = data.abilities.map(async (a) => {
    const localizedName = await getLocalizedName(a.ability.url, "ability");
    return `<span class="badge bg-secondary">${localizedName}${
      a.is_hidden ? " " + I18n.t("modal.hidden_ability") : ""
    }</span>`;
  });
  $("#kvAbilities").innerHTML = (await Promise.all(abilityPromises)).join(" ");

  $("#kvEgg").textContent =
    sp.egg_groups
      ?.map((g) => I18n.t("biology.egg_groups." + g.name))
      .join(", ") || "-";
  $("#kvGrowth").textContent = I18n.t(
    "biology.growth_rates." + (sp.growth_rate?.name || "-"),
  );
  if (sp.habitat) {
    const habName = sp.habitat.name;
    const habTrans = I18n.t("biology.habitats." + habName);
    $("#kvHabitat").innerHTML =
      `<a href="habitats.html#habitat/${habName}" class="modal-link" target="_blank">${habTrans}</a>`;
  } else {
    $("#kvHabitat").textContent = "—";
  }

  if (sp.shape) {
    const shpName = sp.shape.name;
    const shpTrans = I18n.t("biology.shapes." + shpName);
    $("#kvShape").innerHTML =
      `<a href="shapes.html#shape/${shpName}" class="modal-link" target="_blank">${shpTrans}</a>`;
  } else {
    $("#kvShape").textContent = "—";
  }
  $("#kvColor").textContent = I18n.t(
    "biology.colors." + (sp.color?.name || "—"),
  );
  $("#kvGen").textContent = I18n.t(
    "biology.generations." + (sp.generation?.name || "—"),
  );
  $("#kvCapture").textContent = sp.capture_rate ?? "—";
  $("#kvHappiness").textContent = sp.base_happiness ?? "—";
  const femaleRate = sp.gender_rate;
  $("#kvGender").textContent =
    femaleRate === -1
      ? I18n.t("modal.genderless")
      : (femaleRate * 12.5).toFixed(1) + "%";

  // Items that appear on the Pokemon in the wild (held_items)
  const itemContainer = $("#kvItems");
  itemContainer.innerHTML = "";

  const displayItems = new Set();
  const itemInfos = [];

  // Wild Held Items only (no special/mega items)
  if (data.held_items && data.held_items.length > 0) {
    for (const h of data.held_items) {
      if (!h || !h.item || !h.item.name) continue;
      if (!displayItems.has(h.item.name)) {
        displayItems.add(h.item.name);

        let rarityText = "";
        if (h.version_details && h.version_details.length > 0) {
          const rarities = [...new Set(h.version_details.map((v) => v.rarity).filter((r) => r != null))];
          if (rarities.length === 1) {
            rarityText = `${rarities[0]}%`;
          } else if (rarities.length > 1) {
            const min = Math.min(...rarities);
            const max = Math.max(...rarities);
            rarityText = min === max ? `${min}%` : `${min}%-${max}%`;
          }
        }

        itemInfos.push({
          name: h.item.name,
          url: h.item.url,
          rarity: rarityText,
        });
      }
    }
  }

  if (itemInfos.length > 0) {
    for (const info of itemInfos) {
      const itemName = info.name;
      const localizedItemName = await getLocalizedName(info.url, "item");
      const displayName = localizedItemName || toTitle(itemName);
      const raritySuffix = info.rarity ? ` (${info.rarity})` : "";

      const itemSpan = document.createElement("span");
      itemSpan.className = "item-badge";
      itemSpan.title = `${displayName}${raritySuffix}`;

      const icon = document.createElement("img");
      const apiIcon = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${itemName}.png`;
      const fallbackIcon = getPokeSpriteUrl("item", itemName);

      icon.src = apiIcon;
      icon.alt = itemName;
      icon.className = "item-icon-small";
      icon.onerror = () => {
        if (icon.src !== fallbackIcon) {
          icon.src = fallbackIcon;
        } else {
          icon.style.display = "none";
        }
      };

      itemSpan.appendChild(icon);
      const nameSpan = document.createElement("span");
      nameSpan.textContent = `${displayName}${raritySuffix}`;
      itemSpan.appendChild(nameSpan);
      itemContainer.appendChild(itemSpan);
    }
  } else {
    itemContainer.textContent = "—";
  }

  const entry =
    (sp.flavor_text_entries || []).find(
      (e) => e.language.name === currentLang,
    ) || (sp.flavor_text_entries || []).find((e) => e.language.name === "en");
  $("#flavor").textContent = entry ? entry.flavor_text.replace(/\f/g, " ") : "";

  const table = $("#statsTable");
  table.innerHTML = "";
  for (const st of data.stats) {
    const row = document.createElement("tr");
    const statLabel = I18n.t("stats." + st.stat.name) || toTitle(st.stat.name);
    row.innerHTML = `<td class="stat-name">${statLabel}</td>
      <td class="stat-val">${st.base_stat}</td>
      <td><div class="bar"><i style="width:${Math.min(
        100,
        st.base_stat / 2,
      )}%"></i></div></td>`;
    table.appendChild(row);
  }

  $("#shinyToggle").checked = keepShiny;
  $("#genderSelect").value = "auto";
  const spriteOptions = collectSpriteOptions(data);
  initSpriteDropdown(spriteOptions);

  // Combine Varieties and Forms for the selector intelligently
  let allFormOptions = [];
  const defaultVarName = (sp.varieties || []).find(v => v.is_default)?.pokemon?.name || sp.name;
  const varietyNames = (sp.varieties || []).map((v) => v.pokemon.name);
  
  if (data.forms && data.forms.length > 1) {
    const formNames = data.forms.map(f => f.name);
    varietyNames.forEach(vn => {
       if (formNames.some(fn => fn === vn || fn.startsWith(vn + "-"))) {
          data.forms.forEach(f => {
            if (!allFormOptions.includes(f.name)) allFormOptions.push(f.name);
          });
       } else {
          if (!allFormOptions.includes(vn)) allFormOptions.push(vn);
       }
    });
  } else {
    allFormOptions = varietyNames;
  }

  // Final Filter: Remove gendered forms that aren't the species' default
  allFormOptions = allFormOptions.filter(vn => {
     if (vn === defaultVarName) return true;
     return !vn.includes("-male") && !vn.includes("-female");
  });

  // Hide the whole pill if there is only 1 option
  const formPill = $("#formSelect").closest(".pill");
  if (formPill) {
     formPill.style.display = allFormOptions.length > 1 ? "flex" : "none";
  }

  $("#formSelect").innerHTML = allFormOptions
    .map((v) => {
      let formLabel = "";
      // Force "Base" label for the species' default variety
      if (v === defaultVarName) {
        formLabel = I18n.t("modal.form_base") || "Base";
      }

      // If this is the currently loaded form (or variety name) and we have its localized names, use it
      if (!formLabel && (v === name || v === data.name) && data.form_specific_names) {
        const localName =
          data.form_specific_names.find((n) => n.language.name === currentLang) ||
          data.form_specific_names.find((n) => n.language.name === "en");
        if (localName) formLabel = localName.name;
      }

      if (!formLabel || formLabel.toLowerCase().includes(data.species.name.toLowerCase())) {
        // Fallback to suffix removal or clean the existing label
        const baseName = data.species.name;
        const currentLabel = formLabel || toTitle(v);
        
        // Remove species name from start or end, and handle hyphens
        let cleaned = currentLabel
          .replace(new RegExp(`^${baseName}[-\\s]*|[-\\s]*${baseName}$`, "gi"), "")
          .replace(/^-+|-+$/g, "")
          .trim();
          
        if (!cleaned) {
           // If cleaning emptied it, it might be the base form
           const isBase = sp.varieties?.find(vari => vari.is_default)?.pokemon.name === v || 
                          (v.startsWith(data.species.name + "-") && data.is_default);
           formLabel = isBase ? (I18n.t("modal.form_base") || "Base") : currentLabel;
        } else {
           formLabel = toTitle(cleaned);
        }
      }
      
      const requirement = getFormRequirement(v, data.species?.name || data.name);
      const label =
        requirement
          ? `${formLabel} ◆ ${requirement}`
          : formLabel;
      return `<option value="${v}">${label || "—"}</option>`;
    })
    .join("");

  // Ensure the value matches one of the options (handles variety name vs default form name mismatch)
  let bestValue = name;
  if (!allFormOptions.includes(name)) {
      bestValue = allFormOptions.find(o => o === data.name || o.startsWith(name + "-")) || allFormOptions[0];
  }
  $("#formSelect").value = bestValue;

  // Coordina género y forma para especies con formas de género (Basculegion, Meowstic, etc.)
  const syncGenderWithForm = (formName) => {
    if (formName.includes("-male")) {
      $("#genderSelect").value = "male";
    } else if (formName.includes("-female")) {
      $("#genderSelect").value = "female";
    } else {
      // If base form and a female variety exists, it's likely the male one (e.g. Pyroar)
      const hasFemaleVariety = sp.varieties?.some(v => v.pokemon.name.includes("-female"));
      if (hasFemaleVariety) $("#genderSelect").value = "male";
    }
  };

  const syncFormWithGender = async (newGender) => {
    if (newGender === "auto") return;
    const speciesName = data.species.name;
    let targetFormName = `${speciesName}-${newGender}`;
    let hasVariety = sp.varieties?.some((v) => v.pokemon.name === targetFormName);
    
    // Fallback: If female suffix doesn't exist, it might be the base form (or vice versa for male)
    if (!hasVariety && newGender === "male") {
        targetFormName = speciesName;
        hasVariety = sp.varieties?.some((v) => v.pokemon.name === targetFormName);
    }

    if (hasVariety && targetFormName !== data.name) {
      await openModal(targetFormName, "", $("#shinyToggle").checked);
    }
  };

  const isShinySpriteKey = (key) => Boolean(key && key !== "auto" && key.includes("shiny"));

  const getCounterpartSpriteKey = (key, toShiny) => {
    if (!key || key === "auto") return key;

    const pairs = [
      ["front_default", "front_shiny"],
      ["back_default", "back_shiny"],
      ["front_female", "front_shiny_female"],
      ["back_female", "back_shiny_female"],
      ["official", "other.official-artwork.front_shiny"],
      ["home_default", "home_shiny"],
      ["other.home.front_female", "other.home.front_shiny_female"],
      ["showdown", "showdown_shiny"],
      ["other.showdown.back_default", "other.showdown.back_shiny"],
      ["other.showdown.front_female", "other.showdown.front_shiny_female"],
      ["other.showdown.back_female", "other.showdown.back_shiny_female"],
    ];

    for (const [normalKey, shinyKey] of pairs) {
      if (toShiny && key === normalKey) return shinyKey;
      if (!toShiny && key === shinyKey) return normalKey;
    }

    if (toShiny && !key.includes("shiny")) {
      if (key.endsWith("_default")) return key.replace(/_default$/, "_shiny");
      if (key.endsWith("_female")) return key.replace(/_female$/, "_shiny_female");
    } else if (!toShiny && key.includes("shiny")) {
      if (key.endsWith("_shiny_female")) return key.replace(/_shiny_female$/, "_female");
      if (key.endsWith("_shiny")) return key.replace(/_shiny$/, "_default");
    }

    return key;
  };

  // Attach listeners for sprite updates
  const updateFn = async () => {
    updateSpriteDisplay(data);
    await buildEvolutionUI(data.name);
  };

  $("#shinyToggle").onchange = async (e) => {
    const isShiny = e.target.checked;
    const currentKey = $("#spriteSelect").value;
    if (currentKey && currentKey !== "auto" && currentKey !== "3d") {
      const targetKey = getCounterpartSpriteKey(currentKey, isShiny);
      const targetOpt = spriteOptions.find((o) => o.key === targetKey);
      if (targetOpt) {
        $("#spriteSelect").value = targetOpt.key;
        const btnLabel = $("#spriteDropdownBtn")?.querySelector(".sprite-dropdown-label");
        if (btnLabel) btnLabel.textContent = targetOpt.label;
      }
    }
    await updateFn();
  };
  $("#genderSelect").onchange = async (e) => {
    await syncFormWithGender(e.target.value);
    updateFn();
  };
  $("#spriteSelect").onchange = async () => {
    const currentKey = $("#spriteSelect").value;
    if (currentKey && currentKey !== "auto" && currentKey !== "3d") {
      $("#shinyToggle").checked = isShinySpriteKey(currentKey);
    }
    await updateFn();
  };
  $("#formSelect").onchange = async (e) => {
    const newForm = e.target.value;
    if (newForm !== data.name) {
      syncGenderWithForm(newForm);
      await openModal(newForm, "", $("#shinyToggle").checked);
    }
  };

  syncGenderWithForm(data.name);
  updateSpriteDisplay(data);

  renderEffectiveness(tps);
  renderPastTypes(data);
  renderPokedexNumbers(sp);
  await renderPokemonLearnset(data);

  renderTcgCarousel(data.name);
  if (typeof Bulbapedia !== "undefined") {
    Bulbapedia.renderSection('bulbapediaSection', data.name, 'pokemon');
  }
  await buildEvolutionUI(data.name);

  if (typeof lucide !== "undefined") lucide.createIcons({ root: modal });

  // Hide loading overlay once all content is assembled
  if (overlay) overlay.classList.remove("active");

  // Accessibility: Focus Trap
  const focusableElements = modal.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
  );
  if (focusableElements.length > 0) {
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    const trapFocus = (e) => {
      if (e.key === "Tab") {
        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement.focus();
          }
        }
      }
      if (e.key === "Escape") {
        modal.close();
      }
    };

    if (modal._trapFocus) {
      modal.removeEventListener("keydown", modal._trapFocus);
    }
    modal._trapFocus = trapFocus;
    modal.addEventListener("keydown", trapFocus);

    // Restore focus on close
    modal.addEventListener(
      "close",
      () => {
        if (modal._trapFocus) {
          modal.removeEventListener("keydown", modal._trapFocus);
          modal._trapFocus = null;
        }
        history.replaceState(null, "", " "); // Clear hash without reloading
        I18n.clearModalTitle();
      },
      { once: true },
    );
  }
  
  } catch(e) {
      console.error("Error loading modal data", e);
      if (overlay) overlay.classList.remove("active");
      modal.close();
  }
}

function updateSpriteDisplay(d) {
  const shiny = $("#shinyToggle").checked,
    gender = $("#genderSelect").value,
    key = $("#spriteSelect").value;

  const url =
    lookupSpriteByKey(d, key, { shiny, gender }) ||
    chooseSprite(d, { shiny, gender }) ||
    fallbackArt(d) ||
    CONSTANTS.FALLBACK_IMAGE;

  const img = $("#modalSprite");
  const spinner = $("#modalSpriteSpinner");
  const container3d = $("#modalSprite3dContainer");

  const show2dSprite = () => {
    if (container3d) container3d.classList.add("d-none");
    window.Pokemon3DViewer?.clear();
    if (!img) return;
    const fastUrl = toFastSpriteUrl(url);
    img.classList.remove("d-none", "skeleton");
    img.decoding = "async";
    img.setAttribute("fetchpriority", "high");
    img.style.opacity = "0";
    if (spinner) spinner.classList.remove("d-none");
    const showSprite = () => {
      img.style.opacity = "1";
      if (spinner) spinner.classList.add("d-none");
    };
    img.onload = showSprite;
    img.onerror = () => {
      showSprite();
      const staticFallback = toFastSpriteUrl(
        (shiny ? d.sprites?.front_shiny : d.sprites?.front_default) || d.sprites?.front_default
      );
      if (staticFallback && img.src !== staticFallback) {
        img.src = staticFallback;
        return;
      }
      if (!img.src.includes("fallback.png")) {
        img.src = CONSTANTS.FALLBACK_IMAGE;
      }
    };
    img.src = fastUrl;
    img.alt = `${I18n.t("modal.sprite")} ${toTitle(d.name)}`;
    if (img.complete && img.naturalWidth > 0) {
      showSprite();
    }
  };

  if (key === "3d" && container3d && window.Pokemon3DViewer) {
    const variant = shiny ? "shiny" : "regular";
    const glbUrl = `https://raw.githubusercontent.com/Pokemon-3D-api/assets/main/models/opt/${variant}/${d.id}.glb`;
    if (img) img.classList.add("d-none");
    container3d.classList.remove("d-none");
    if (spinner) spinner.classList.remove("d-none");
    window.Pokemon3DViewer.load(
      glbUrl,
      () => {
        if (spinner) spinner.classList.add("d-none");
        window.Pokemon3DViewer.resize();
      },
      () => {
        show2dSprite();
      }
    );
  } else {
    show2dSprite();
  }

  // Sync with team edit if relevant
  const teamSprite = $("#teamEditSprite");
  if (teamSprite && teamSprite.dataset.id === d.name) {
    teamSprite.src = toFastSpriteUrl(url);
  }
}

/**
 * Renders TCG cards for the current Pokemon in the modal
 * @param {string} pokemonName
 */
async function renderTcgCarousel(pokemonName) {
  const container = $("#tcgCarousel");
  const title = $("#tcgCarouselTitle");
  if (!container) {
    return;
  }

  container.innerHTML = `<div class="tcg-loading">${
    I18n.t("common.loading") || "Cargando..."
  }</div>`;

  // Localize title
  if (title) {
    title.textContent = `${
      I18n.t("modal.tcg_cards_prefix") || "Cartas de"
    } ${toTitle(pokemonName)}`;
  }

  try {
    // Wait for CardStorage availability with timeout
    let retries = 0;
    while (retries < 20) {
      if (window.CardStorage && window.CardStorage.getCards) break;
      await new Promise((r) => setTimeout(r, 100));
      retries++;
    }

    if (!window.CardStorage || !window.CardStorage.getCards) {
      container.innerHTML = `<div class="tcg-error">CardStorage unavailable</div>`;
      return;
    }

    // Determine query for TCG API based on form
    const searchQuery = getTcgSearchQuery(pokemonName);
    const { cards: allCards } = await CardStorage.getCards(
      { name: searchQuery, sort: "set_newest" },
      "en",
      1,
      30,
    );

    let cards = (allCards || []).slice(0, 24);

    // Client-side Strict Filtering for forms
    const lowerName = pokemonName.toLowerCase();

    // Detect which form is being requested
    const isMega = lowerName.includes("-mega");
    const isAlola = lowerName.includes("-alola");
    const isGalar = lowerName.includes("-galar");
    const isHisui = lowerName.includes("-hisui");
    const isPaldea = lowerName.includes("-paldea");
    const isOrigin = lowerName.includes("-origin");
    const isTherian = lowerName.includes("-therian");
    const isBlack = lowerName.includes("-black");
    const isWhite = lowerName.includes("-white");
    const isDawn = lowerName.includes("-dawn");
    const isDusk = lowerName.includes("-dusk");
    const isUltra = lowerName.includes("-ultra");
    const isPrimal = lowerName.includes("-primal");
    const isShadowRider = lowerName.includes("-shadow");
    const isIceRider = lowerName.includes("-ice");
    const isCrowned = lowerName.includes("-crowned");
    const isEternal = lowerName.includes("-eternamax");
    const isAsh = lowerName.includes("-ash");
    const isResolute = lowerName.includes("-resolute");
    const isComplete = lowerName.includes("-complete");
    const isSchool = lowerName.includes("-school");
    const isMidnight = lowerName.includes("-midnight");
    const isDusk2 =
      lowerName.includes("-dusk") && lowerName.includes("lycanroc");
    const isBlade = lowerName.includes("-blade");
    const isPirouette = lowerName.includes("-pirouette");
    const isAria = lowerName.includes("-aria");
    const isUnbound = lowerName.includes("-unbound");
    const isZen = lowerName.includes("-zen");

    cards = cards.filter((c) => {
      const n = c.name.toLowerCase();

      // Helper to check if card name contains form indicator
      const cardIsMega =
        n.includes("mega ") ||
        n.includes(" m ") ||
        (n.includes("-m") && !n.includes("-metal"));
      const cardIsAlolan = n.includes("alolan");
      const cardIsGalarian = n.includes("galarian");
      const cardIsHisuian = n.includes("hisuian");
      const cardIsPaldean = n.includes("paldean");
      const cardIsOrigin =
        n.includes("origin forme") || n.includes("origin form");
      const cardIsTherian = n.includes("therian");
      const cardIsBlack = n.includes("black kyurem");
      const cardIsWhite = n.includes("white kyurem");
      const cardIsDawn = n.includes("dawn wings");
      const cardIsDusk = n.includes("dusk mane");
      const cardIsUltra = n.includes("ultra necrozma") || n.includes("ultra ");
      const cardIsPrimal = n.includes("primal ");
      const cardIsShadowRider = n.includes("shadow rider");
      const cardIsIceRider = n.includes("ice rider");
      const cardIsCrowned = n.includes("crowned ");
      const cardIsEternal = n.includes("eternamax");
      const cardIsAsh = n.includes("ash-");
      const cardIsResolute = n.includes("resolute");
      const cardIsComplete =
        n.includes("complete forme") || n.includes("10%") || n.includes("50%");
      const cardIsSchool = n.includes("school form");
      const cardIsMidnight = n.includes("midnight");
      const cardIsBlade = n.includes("blade forme");
      const cardIsPirouette = n.includes("pirouette");
      const cardIsAria = n.includes("aria forme");
      const cardIsUnbound = n.includes("unbound");
      const cardIsZen = n.includes("zen mode");
      const cardIsRadiant = n.includes("radiant ");
      const cardIsVStar = n.includes(" vstar");
      const cardIsTag = n.includes(" & "); // Tag Team cards like "Pikachu & Zekrom"

      // If viewing a SPECIFIC FORM, only show cards matching that form
      if (isMega) return cardIsMega;
      if (isAlola) return cardIsAlolan;
      if (isGalar) return cardIsGalarian;
      if (isHisui) return cardIsHisuian;
      if (isPaldea) return cardIsPaldean;
      if (isOrigin) return cardIsOrigin;
      if (isTherian) return cardIsTherian;
      if (isBlack) return cardIsBlack;
      if (isWhite) return cardIsWhite;
      if (isDawn) return cardIsDawn;
      if (isDusk) return cardIsDusk;
      if (isUltra) return cardIsUltra;
      if (isPrimal) return cardIsPrimal;
      if (isShadowRider) return cardIsShadowRider;
      if (isIceRider) return cardIsIceRider;
      if (isCrowned) return cardIsCrowned;
      if (isEternal) return cardIsEternal;
      if (isAsh) return cardIsAsh;
      if (isResolute) return cardIsResolute;
      if (isComplete) return cardIsComplete;
      if (isSchool) return cardIsSchool;
      if (isMidnight) return cardIsMidnight;
      if (isDusk2) return n.includes("dusk");
      if (isBlade) return cardIsBlade;
      if (isPirouette) return cardIsPirouette;
      if (isAria) return cardIsAria;
      if (isUnbound) return cardIsUnbound;
      if (isZen) return cardIsZen;

      // If viewing BASE FORM, exclude all special forms
      if (
        cardIsMega ||
        cardIsAlolan ||
        cardIsGalarian ||
        cardIsHisuian ||
        cardIsPaldean ||
        cardIsOrigin ||
        cardIsTherian ||
        cardIsBlack ||
        cardIsWhite ||
        cardIsDawn ||
        cardIsDusk ||
        cardIsUltra ||
        cardIsPrimal ||
        cardIsShadowRider ||
        cardIsIceRider ||
        cardIsCrowned ||
        cardIsEternal ||
        cardIsAsh ||
        cardIsResolute ||
        cardIsComplete ||
        cardIsSchool ||
        cardIsMidnight ||
        cardIsBlade ||
        cardIsPirouette ||
        cardIsAria ||
        cardIsUnbound ||
        cardIsZen ||
        cardIsTag
      ) {
        return false;
      }

      return true;
    });

    if (cards.length === 0) {
      container.innerHTML = `<div class="tcg-empty">${
        I18n.t("tcg.no_cards") || "No se encontraron cartas"
      }</div>`;
      return;
    }

    // Build Carousel
    container.innerHTML = "";

    // 1. Safe duplication (4 copies so user never hits boundaries unexpectedly)
    const isSmallSet = cards.length < 6;
    const copies = isSmallSet ? 1 : 4;
    let infiniteList = [];
    for (let i = 0; i < copies; i++) {
      infiniteList = infiniteList.concat(cards);
    }

    // 2. Create Outer Wrapper with Arrows
    container.innerHTML = "";
    const outerWrapper = document.createElement("div");
    outerWrapper.className = "tcg-carousel-wrapper-outer";

    const btnPrev = document.createElement("button");
    btnPrev.className = "tcg-nav-btn prev";
    btnPrev.innerHTML = '<i data-lucide="chevron-left"></i>';
    btnPrev.ariaLabel = "Previous cards";

    const btnNext = document.createElement("button");
    btnNext.className = "tcg-nav-btn next";
    btnNext.innerHTML = '<i data-lucide="chevron-right"></i>';
    btnNext.ariaLabel = "Next cards";

    const scrollContainer = document.createElement("div");
    scrollContainer.className = "tcg-carousel-container";
    // Important: No ID collision, use class or unique ID if needed.

    // 3. Render Cards
    const createCardNode = (card) => {
      const cardWrap = document.createElement("div");
      cardWrap.className = "tcg-card-wrapper";

      const img = document.createElement("img");
      img.className = "tcg-card-img loading";
      img.alt = card.name;
      img.loading = "lazy";
      img.decoding = "async";

      let src = "assets/img/fallback/fallback.png";
      if (card.images && card.images.small) {
        src = card.images.small;
      } else if (card.image) {
        if (card.image.endsWith(".png") || card.image.endsWith(".jpg")) {
          src = card.image;
        } else {
          src = `${card.image}/low.png`;
        }
      }
      if (!src) src = "assets/img/fallback/fallback.png";

      img.src = src;

      img.onload = () => img.classList.remove("loading");
      img.onerror = () => {
        if (img.src !== "assets/img/fallback/fallback.png") {
          img.src = "assets/img/fallback/fallback.png";
        }
        img.classList.remove("loading");
      };

      const setName = document.createElement("div");
      setName.className = "tcg-set-name";
      let setNameText = "";
      if (card.set && typeof card.set === "object" && card.set.name) {
        setNameText = card.set.name;
      } else if (card.set && typeof card.set === "string") {
        setNameText = card.set;
      } else {
        setNameText = "Set ???";
      }
      setName.textContent = setNameText;
      setName.title = setNameText;

      cardWrap.onclick = () => {
        window.open(
          `pages/cards.html?card=${encodeURIComponent(card.id)}`,
          "_blank",
        );
      };

      cardWrap.appendChild(img);
      cardWrap.appendChild(setName);
      return cardWrap;
    };

    const fragment = document.createDocumentFragment();
    infiniteList.forEach((card) => {
      fragment.appendChild(createCardNode(card));
    });

    scrollContainer.appendChild(fragment);

    // Create Bottom Controls Container
    const controlsBottom = document.createElement("div");
    controlsBottom.className = "tcg-controls-bottom";
    if (isSmallSet) controlsBottom.style.display = "none";
    controlsBottom.appendChild(btnPrev);
    controlsBottom.appendChild(btnNext);

    outerWrapper.appendChild(scrollContainer);
    outerWrapper.appendChild(controlsBottom);
    container.appendChild(outerWrapper);
    if (typeof lucide !== "undefined") {
      lucide.createIcons({ root: container });
    }

    // 4. Infinite Scroll & Button Logic
    // Wait for render to calculate widths
    requestAnimationFrame(() => {
      if (cards.length > 0) {
        const approximateCardWidth = 140 + 16; // width + gap
        const singleSetWidth = cards.length * approximateCardWidth;

        const startScroll = isSmallSet ? 0 : singleSetWidth;
        scrollContainer.scrollLeft = startScroll;

        if (isSmallSet) {
          scrollContainer.style.overflowX = "hidden";
          scrollContainer.style.justifyContent = "center";
        }

        // Stable Infinite Loop Handler (prevents oscillating rAF scroll events)
        const handleScroll = () => {
          if (isSmallSet) return;
          const scrollLeft = scrollContainer.scrollLeft;
          if (scrollLeft < 100) {
            scrollContainer.scrollLeft = scrollLeft + singleSetWidth * 2;
          } else if (scrollLeft > singleSetWidth * 3) {
            scrollContainer.scrollLeft = scrollLeft - singleSetWidth * 2;
          }
        };

        scrollContainer.addEventListener("scroll", handleScroll, { passive: true });

        // Button Click Handlers
        btnPrev.onclick = () => {
          scrollContainer.scrollBy({ left: -300, behavior: "smooth" });
        };
        btnNext.onclick = () => {
          scrollContainer.scrollBy({ left: 300, behavior: "smooth" });
        };

        // Drag-to-scroll logic
        let isDown = false;
        let startX;
        let scrollLeft;

        scrollContainer.addEventListener("mousedown", (e) => {
          if (isSmallSet) return;
          isDown = true;
          scrollContainer.style.cursor = "grabbing";
          scrollContainer.style.userSelect = "none";
          startX = e.pageX - scrollContainer.offsetLeft;
          scrollLeft = scrollContainer.scrollLeft;
        });
        scrollContainer.addEventListener("mouseleave", () => {
          isDown = false;
          scrollContainer.style.cursor = "grab";
        });
        scrollContainer.addEventListener("mouseup", () => {
          isDown = false;
          scrollContainer.style.cursor = "grab";
          scrollContainer.style.removeProperty("user-select");
        });
        scrollContainer.addEventListener("mousemove", (e) => {
          if (!isDown || isSmallSet) return;
          e.preventDefault();
          const x = e.pageX - scrollContainer.offsetLeft;
          const walk = (x - startX) * 2; // scroll-fast
          scrollContainer.scrollLeft = scrollLeft - walk;
        });

        // Initialize cursor
        if (!isSmallSet) scrollContainer.style.cursor = "grab";
      }
    });
  } catch (err) {
    container.innerHTML = `<div class="tcg-error">Error al cargar cartas</div>`;
  }
}

/**
 * Maps PokéAPI names to TCG search queries
 */
function getTcgSearchQuery(pokemonName) {
  const lower = pokemonName.toLowerCase();

  // Mega
  if (lower.includes("-mega")) {
    // "charizard-mega-x" -> "Mega Charizard" (or M Charizard)
    // Usually "Mega [Name]" works
    const base = lower.split("-")[0];
    return `Mega ${toTitle(base)}`;
  }

  // Primal
  if (lower.includes("-primal")) {
    const base = lower.split("-")[0];
    return `Primal ${toTitle(base)}`;
  }

  // Regional Forms
  if (lower.includes("-alola")) {
    const base = lower.split("-")[0];
    return `Alolan ${toTitle(base)}`;
  }
  if (lower.includes("-galar")) {
    const base = lower.split("-")[0];
    return `Galarian ${toTitle(base)}`;
  }
  if (lower.includes("-hisui")) {
    const base = lower.split("-")[0];
    return `Hisuian ${toTitle(base)}`;
  }
  if (lower.includes("-paldea")) {
    const base = lower.split("-")[0];
    return `Paldean ${toTitle(base)}`;
  }

  // Origin Forme (Giratina, Dialga, Palkia)
  if (lower.includes("-origin")) {
    const base = lower.split("-")[0];
    return `${toTitle(base)} Origin`;
  }

  // Therian Forme (Tornadus, Thundurus, Landorus, Enamorus)
  if (lower.includes("-therian")) {
    const base = lower.split("-")[0];
    return `${toTitle(base)} Therian`;
  }

  // Black/White Kyurem
  if (lower.includes("-black")) {
    const base = lower.split("-")[0];
    return `Black ${toTitle(base)}`;
  }
  if (lower.includes("-white")) {
    const base = lower.split("-")[0];
    return `White ${toTitle(base)}`;
  }

  // Dawn Wings / Dusk Mane Necrozma
  if (lower.includes("-dawn")) {
    return "Dawn Wings Necrozma";
  }
  if (lower.includes("-dusk")) {
    return "Dusk Mane Necrozma";
  }

  // Ultra Necrozma
  if (lower.includes("-ultra")) {
    return "Ultra Necrozma";
  }

  // Shadow Rider / Ice Rider Calyrex
  if (lower.includes("-shadow")) {
    const base = lower.split("-")[0];
    return `Shadow Rider ${toTitle(base)}`;
  }
  if (lower.includes("-ice")) {
    const base = lower.split("-")[0];
    return `Ice Rider ${toTitle(base)}`;
  }

  // Crowned forms (Zacian, Zamazenta)
  if (lower.includes("-crowned")) {
    const base = lower.split("-")[0];
    return `${toTitle(base)} Crowned`;
  }

  // Ash-Greninja
  if (lower.includes("-ash")) {
    return "Ash-Greninja";
  }

  // Resolute Forme (Keldeo)
  if (lower.includes("-resolute")) {
    const base = lower.split("-")[0];
    return `${toTitle(base)} Resolute`;
  }

  // Complete Forme (Zygarde)
  if (lower.includes("-complete")) {
    return "Zygarde Complete";
  }

  // Midnight Lycanroc
  if (lower.includes("-midnight")) {
    return "Lycanroc Midnight";
  }

  // Blade Forme (Aegislash)
  if (lower.includes("-blade")) {
    const base = lower.split("-")[0];
    return `${toTitle(base)} Blade`;
  }

  // Pirouette Forme (Meloetta)
  if (lower.includes("-pirouette")) {
    return "Meloetta Pirouette";
  }

  // Unbound (Hoopa)
  if (lower.includes("-unbound")) {
    return "Hoopa Unbound";
  }

  // Zen Mode (Darmanitan)
  if (lower.includes("-zen")) {
    const base = lower.split("-")[0];
    return `${toTitle(base)} Zen`;
  }

  // Special Cases
  if (lower === "mime-jr") return "Mime Jr.";
  if (lower === "mr-mime") return "Mr. Mime";
  if (lower === "mr-rime") return "Mr. Rime";
  if (lower === "type-null") return "Type: Null";
  if (lower === "ho-oh") return "Ho-Oh";
  if (lower === "porygon-z") return "Porygon-Z";
  
  // Treasures of Ruin
  if (lower === "wo-chien") return "Wo-Chien";
  if (lower === "chien-pao") return "Chien-Pao";
  if (lower === "ting-lu") return "Ting-Lu";
  if (lower === "chi-yu") return "Chi-Yu";

  // Jangmo-o line
  if (lower === "jangmo-o") return "Jangmo-o";
  if (lower === "hakamo-o") return "Hakamo-o";
  if (lower === "kommo-o") return "Kommo-o";

  // Paradox Pokemon & Tapus that use SPACE instead of hyphen in TCG
  const spaceNames = [
    "tapu-koko", "tapu-lele", "tapu-bulu", "tapu-fini",
    "great-tusk", "scream-tail", "brute-bonnet", "flutter-mane", 
    "slither-wing", "sandy-shocks", "roaring-moon", 
    "iron-treads", "iron-bundle", "iron-hands", "iron-jugulis", 
    "iron-moth", "iron-thorns", "iron-valiant",
    "walking-wake", "gouging-fire", "raging-bolt",
    "iron-leaves", "iron-boulder", "iron-crown"
  ];
  if (spaceNames.includes(lower)) {
    return lower.split("-").map(toTitle).join(" ");
  }

  // Base Pokemon (ignore other suffixes like -totem for broad matching)
  return toTitle(lower.split("-")[0]);
}

// --- Initialization ---
// --- Initialization ---
async function init() {
  try {
    // Wait for I18n to be ready before doing ANYTHING
    if (!I18n.translations[I18n.currentLang]) {
      await new Promise((resolve) =>
        window.addEventListener("languageChanged", resolve, { once: true }),
      );
    }

    loadSettings();

    const searchEl = $("#search");
    if (searchEl) {
      searchEl.addEventListener("input", debounce(() => {
        state.search = searchEl.value;
        buildFilteredList();
      }, 300));
    }

    const regionEl = $("#region");
    if (regionEl) {
      regionEl.addEventListener("change", (e) => {
        state.region = e.target.value;
        buildFilteredList();
      });
    }

    const generationEl = $("#generation");
    if (generationEl) {
      generationEl.addEventListener("change", (e) => {
        state.generation = e.target.value;
        buildFilteredList();
      });
    }

    const typeModeEl = $("#typeMode");
    if (typeModeEl) {
      typeModeEl.addEventListener("change", (e) => {
        state.typeMode = e.target.value;
        buildFilteredList();
      });
    }

    const sortEl = $("#sort");
    if (sortEl) {
      sortEl.addEventListener("change", (e) => {
        state.sort = e.target.value;
        applySort().then(() => {
          updatePager();
          renderPage();
          saveSettings();
        });
      });
    }

    const perPageEl = $("#perPage");
    if (perPageEl) {
      perPageEl.addEventListener("change", (e) => {
        state.perPage = Number(e.target.value);
        state.page = 1;
        updateGridColumns();
        updatePager();
        renderPage();
        saveSettings();
      });
    }

    const filterFavsBtn = $("#filterFavs");
    if (filterFavsBtn) {
      filterFavsBtn.addEventListener("click", () => {
        state.showOnlyFavorites = !state.showOnlyFavorites;
        filterFavsBtn.classList.toggle("active", state.showOnlyFavorites);
        buildFilteredList();
        saveSettings();
      });
    }

    const includeFormsEl = $("#includeForms");
    if (includeFormsEl) {
      includeFormsEl.addEventListener("change", (e) => {
        state.includeForms = e.target.checked;
        buildFilteredList();
      });
    }

    const gridShinyEl = $("#gridShiny");
    if (gridShinyEl) {
      gridShinyEl.addEventListener("change", (e) => {
        state.gridShiny = e.target.checked;
        renderPage();
        saveSettings();
      });
    }

    const showTeamsEl = $("#showTeams");
    if (showTeamsEl) {
      showTeamsEl.addEventListener("change", (e) => {
        const show = e.target.checked;
        state.showTeams = show;

        // Toggle visibility of toggle row / favorites
        const favCountSection = $(".d-flex.flex-wrap.gap-2.mb-2");
        if (favCountSection) favCountSection.style.display = show ? "" : "none";

        // Refresh Team Panels
        updateTeamPanel();
        if (show) {
          calculateWinRate();
          if (window.calculateWinProbability) calculateWinProbability();
        } else {
          const winProbModule = $("#winProbModule");
          const teamPanel = $(".team-panel");
          const teamStats = $("#teamStats");
          if (winProbModule) winProbModule.style.display = "none";
          if (teamPanel) teamPanel.style.display = "none";
          if (teamStats) teamStats.style.display = "none";
        }

        saveSettings();
      });
    }

    const prevBtn = $("#prevBtn");
    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        if (state.page > 1) {
          state.page--;
          updatePager();
          renderPage();
          saveSettings();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
    }

    const nextBtn = $("#nextBtn");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        const max = Math.ceil(state.filteredNames.length / state.perPage);
        if (state.page < max) {
          state.page++;
          updatePager();
          renderPage();
          saveSettings();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
    }

    const goBtn = $("#goBtn");
    const pageJumpInput = $("#pageJump");

    const performPageJump = () => {
      const p = Number(pageJumpInput.value);
      const max = Math.ceil(state.filteredNames.length / state.perPage);
      if (p >= 1) {
        state.page = Math.min(p, max); // Clamp to max
        updatePager();
        renderPage();
        saveSettings();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    };

    if (goBtn) {
      goBtn.addEventListener("click", performPageJump);
    }
    if (pageJumpInput) {
      pageJumpInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          performPageJump();
        }
      });
    }

    // Modal Closure Logic
    const modal = $("#modal");
    if (modal) {
      // Click outside to close (backdrop)
      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.close();
      });

      const closeBtn = $("#closeDetailBtn");
      if (closeBtn) closeBtn.onclick = () => modal.close();
    }

    // Priority deep-link: If opening directly to a Pokemon from another page, trigger modal IMMEDIATELY!
    if (location.hash.startsWith("#pokemon/")) {
      const name = location.hash.split("/")[1];
      if (name) openModal(name);
    }

    // Listen to hash changes (back/forward navigation, external links)
    window.addEventListener("hashchange", () => {
      if (location.hash.startsWith("#pokemon/")) {
        const name = location.hash.split("/")[1];
        if (name && name !== state.lastOpenedName) {
          openModal(name);
        }
      } else if (!location.hash || location.hash === "#") {
        const m = $("#modal");
        if (m && m.open) m.close();
      }
    });

    // Cleanup: Remove duplicate load calls and consolidate languageChanged listener
    if (document.getElementById("pokedexGrid")) {
      // Discover dynamic lists and main Pokemon index in parallel
      await Promise.all([
        discoverDynamicLists(),
        loadIndex()
      ]);

      // Load type sets, regions, and generations in parallel
      await Promise.all([
        loadTypeSets(),
        loadRegions(),
        loadGenerations()
      ]);

      createTypeFilters();
      
      // Pre-load dictionaries and other data for UI speed
      fetchI18nDict("item");
      fetchI18nDict("move");
      fetchI18nDict("ability");
      loadItems(); // Pre-load items list
      ensureNaturesLoaded();
      preloadMoveMetadata(); // Pre-warm move types and categories
      buildFilteredList();
      updateGridColumns();

      window.addEventListener("languageChanged", () => {
        // Update Type Chips
        const chips = $("#typeChips");
        if (chips) {
          TYPE_LIST.forEach((t, i) => {
            const btn = chips.children[i];
            if (btn)
              btn.querySelector("span").textContent =
                I18n.t(`types.${t}`) || toTitle(t);
          });
        }

        // Re-render grid and team
        if (state.sort.startsWith("name")) {
          applySort().then(() => {
            renderPage();
            updateTeamPanel();
          });
        } else {
          renderPage();
          updateTeamPanel();
        }

        // Re-render modal learnset if modal is currently open
        if (modal && modal.open && currentModalLearnset.pokemonData) {
          renderPokemonLearnset(currentModalLearnset.pokemonData);
        }
      });
    }

    const includeFormsEL = $("#includeForms");
    const gridShinyEL = $("#gridShiny");
    const showTeamsEL = $("#showTeams");
    if (includeFormsEL) includeFormsEL.checked = state.includeForms;
    if (gridShinyEL) gridShinyEL.checked = state.gridShiny;
    if (showTeamsEL) showTeamsEL.checked = state.showTeams;

    // Apply initial team sections visibility
    const showTeams = state.showTeams;
    const winProbModule = $("#winProbModule");
    const teamPanel = $(".team-panel");
    const teamStats = $("#teamStats");
    const favCountSection = $(".d-flex.flex-wrap.gap-2.mb-2");

    if (winProbModule) winProbModule.style.display = showTeams ? "" : "none";
    if (teamPanel) teamPanel.style.display = showTeams ? "" : "none";
    if (teamStats) teamStats.style.display = showTeams ? "" : "none";
    if (favCountSection)
      favCountSection.style.display = showTeams ? "" : "none";

    const searchInput = $("#search");
    const generationSelect = $("#generation");
    const perPageSelect = $("#perPage");
    const regionSelect = $("#region");
    const typeModeSelect = $("#typeMode");
    const sortSelect = $("#sort");
    const filterFavsBtn_ = $("#filterFavs");

    if (searchInput) searchInput.value = state.search;
    if (generationSelect) generationSelect.value = state.generation;
    if (perPageSelect) perPageSelect.value = state.perPage;
    if (regionSelect) regionSelect.value = state.region;
    if (typeModeSelect) typeModeSelect.value = state.typeMode;
    if (sortSelect) sortSelect.value = state.sort;
    if (filterFavsBtn_)
      filterFavsBtn_.classList.toggle("active", state.showOnlyFavorites);

    // Team Switcher Listeners
    const tabs = $$(".team-tab");
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        state.activeTeam = tab.dataset.team;
        tabs.forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");

        const teamColor =
          state.activeTeam === "user" ? "var(--c-primary)" : "#fb7185";
        $(".team-panel").style.borderTopColor = teamColor;

        updateTeamPanel();
        saveSettings();
      });
    });

    // Activate existing tab on load
    const activeTab = $(`.team-tab[data-team="${state.activeTeam}"]`);
    if (activeTab) activeTab.click();

    // Global Keyboard Navigation
    document.addEventListener("keydown", (e) => {
      if (e.repeat) return;
      const active = document.activeElement;
      if (active && (active.tagName === 'INPUT' || active.tagName === 'SELECT' || active.tagName === 'TEXTAREA')) {
        return;
      }
      const modal = document.getElementById("modal");
      if (modal && modal.open) {
        if (e.key === "ArrowLeft") {
          const prev = document.getElementById("prevMon");
          if (prev && !prev.disabled) {
            e.preventDefault();
            prev.click();
          }
        } else if (e.key === "ArrowRight") {
          const next = document.getElementById("nextMon");
          if (next && !next.disabled) {
            e.preventDefault();
            next.click();
          }
        }
      }
    });

    // Swipe Navigation
    if (window.SwipeDetector) {
      // Modal Swipe
      const modalEl = document.getElementById("modal");
      if (modalEl) {
        new SwipeDetector(modalEl, {
          left: () => {
            const next = document.getElementById("nextMon");
            if (next && !next.disabled) next.click();
          },
          right: () => {
            const prev = document.getElementById("prevMon");
            if (prev && !prev.disabled) prev.click();
          },
        });
      }
    }
  } catch (err) {}
}

function debounce(fn, ms) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

/**
 * PokeSprite Helper
 * Generates URLs for high-quality icons from the PokeSprite repository.
 */
function getPokeSpriteUrl(type, rawName, { shiny = false, form = "" } = {}) {
  const baseUrl =
    "https://raw.githubusercontent.com/msikma/pokesprite/master/icons/";
  const name = rawName.toLowerCase();

  if (type === "pokemon") {
    let fileName = name;
    if (form && form !== name) {
      // PokeSprite uses double hyphen for forms: name--form
      const formSuffix = form.replace(name + "-", "");
      if (formSuffix) fileName = `${name}--${formSuffix}`;
    }
    const path = shiny
      ? `pokemon/shiny/${fileName}.png`
      : `pokemon/${fileName}.png`;
    return baseUrl + path;
  }

  if (type === "item") {
    let category = "hold-item";
    let fileName = name;

    // PokeSprite Item Structure: icons/{category}/{filename}.png
    // Categories: berry, ball, choice-item, held-item, key-item, medicine, tm, etc.

    if (name.includes("berry")) {
      category = "berry";
      fileName = name.replace("-berry", "");
    } else if (name.includes("ball")) {
      category = "ball";
    } else if (name.startsWith("choice-")) {
      category = "choice-item";
    } else if (name.includes("plate")) {
      category = "hold-item"; // Plates are usually in hold-item or similar, check...
      // Actually hold-item is the catch-all.
    } else if (
      [
        "potion",
        "antidote",
        "revive",
        "ether",
        "elixir",
        "herb",
        "heal",
        "candy",
        "zinc",
        "calcium",
        "protein",
        "iron",
        "carbos",
        "hp-up",
      ].some((k) => name.includes(k))
    ) {
      category = "medicine";
    } else if (
      name.includes("tm") ||
      name.includes("hm") ||
      name.includes("tr")
    ) {
      category = "tm";
    } else if (
      name.includes("letter") ||
      name.includes("pass") ||
      name.includes("ticket") ||
      name.startsWith("exp-")
    ) {
      category = "key-item";
    } else if (name.includes("fossil")) {
      category = "fossil";
    } else if (
      ["stone", "shard", "gem", "fossil", "nugget", "pearl", "star-piece"].some(
        (k) => name.includes(k),
      )
    ) {
      // Gems/Shards etc might be in other folders or hold-item.
      // In Pokesprite, gems are in "hold-item" but stones like fire-stone are in "evo-item"
      if (name.includes("stone")) category = "evo-item";
      else category = "hold-item";
    }

    return baseUrl + `${category}/${fileName}.png`;
  }

  return "";
}

function chooseSprite(d, { shiny = false, gender = "auto" } = {}) {
  if (!d || !d.sprites) return "";
  const s = d.sprites;

  // 1. Prioritize High-Resolution Artwork (Official Artwork, then HOME)
  const pickFrom = (node) => {
    if (!node) return null;

    // Determine the absolute best base fallback within this node
    const fallback = node.front_default || node.front_female;
    const shinyFallback = node.front_shiny || node.front_shiny_female;

    // STRICT SHINY CHECK: If shiny requested but no shiny sprite in this source,
    // return null to allow falling back to next source (e.g. static).
    if (shiny && !shinyFallback) return null;

    const base = shiny ? shinyFallback : fallback;

    if (gender === "female") {
      const female = shiny ? node.front_shiny_female : node.front_female;
      return female || base;
    }
    if (gender === "male") {
      const male = shiny ? node.front_shiny : node.front_default;
      return male || base;
    }
    return base;
  };

  // 1. Prioritize frontal sprites from Generation IX backwards to Generation I
  const genOrder = [
    "generation-ix",
    "generation-viii",
    "generation-vii",
    "generation-vi",
    "generation-v",
    "generation-iv",
    "generation-iii",
    "generation-ii",
    "generation-i",
  ];
  const versions = s.versions || {};
  for (const genKey of genOrder) {
    const gamesObj = versions[genKey];
    if (!gamesObj || typeof gamesObj !== "object") continue;
    for (const gameSprites of Object.values(gamesObj)) {
      const picked = pickFrom(gameSprites);
      if (picked) return picked;
    }
  }

  // 2. Fallback to High-Resolution Artwork (Official Artwork, then HOME)
  const officialArt = pickFrom(s.other?.["official-artwork"]);
  if (officialArt) return officialArt;

  const homeArt = pickFrom(s.other?.home);
  if (homeArt) return homeArt;

  // 2. Fallback to Gen V Animated

  const bw = s.versions?.["generation-v"]?.["black-white"]?.animated;
  const anim2d = pickFrom(bw);
  if (anim2d) return anim2d;

  // 3. Fallback to static sprites (standard)
  // For static, we can be less strict because if we are here, we have no better option.
  // But wait, if shiny is requested and we have NO shiny static, maybe we should still return null?
  // Current logic: prioritize shiny versions if available.

  const reg = pickFrom(s);
  // If we are strictly looking for shiny and found nothing so far...
  if (shiny && !reg) {
    // Check if we have a Home Shiny or Official Shiny
    if (s.other?.home?.front_shiny) return s.other.home.front_shiny;
    if (s.other?.["official-artwork"]?.front_shiny)
      return s.other["official-artwork"].front_shiny;

    // Fallback to static default (non-shiny) ONLY if absolutely nothing else found?
    // User said "si el sprite no existe que aparezca el fallback".
    // So if NO shiny exists anywhere, show non-shiny.
    // But we should prioritize *any* shiny over *any* non-shiny.
  }

  if (reg) return reg;
  if (shiny && s.other?.home?.front_shiny) return s.other.home.front_shiny;
  if (s.other?.home?.front_default) return s.other.home.front_default;
  if (s.other?.["official-artwork"]?.front_default)
    return s.other["official-artwork"].front_default;

  // Last resort fallback: PokeSprite
  return getPokeSpriteUrl("pokemon", d.species.name, { shiny, form: d.name });
}

function fallbackArt(d) {
  if (!d) return CONSTANTS.FALLBACK_IMAGE;
  return (
    d.sprites?.other?.["official-artwork"]?.front_default ||
    d.sprites?.other?.home?.front_default ||
    d.sprites?.front_default ||
    CONSTANTS.FALLBACK_IMAGE
  );
}

function formatSpriteVariantLabel(prop) {
  const map = {
    front_default: "Frontal",
    back_default: "Trasero",
    front_shiny: "Frontal Shiny",
    back_shiny: "Trasero Shiny",
    front_female: "Frontal ♀",
    back_female: "Trasero ♀",
    front_shiny_female: "Frontal Shiny ♀",
    back_shiny_female: "Trasero Shiny ♀",
    front_gray: "Frontal (Gris)",
    back_gray: "Trasero (Gris)",
    front_transparent: "Frontal (Transparente)",
    back_transparent: "Trasero (Transparente)",
    front_shiny_transparent: "Frontal Shiny (Transparente)",
    back_shiny_transparent: "Trasero Shiny (Transparente)",
  };
  return map[prop] || toTitle(prop.replace(/_/g, " "));
}

function formatGenerationLabel(genKey) {
  const genMap = {
    "generation-i": "Gen I",
    "generation-ii": "Gen II",
    "generation-iii": "Gen III",
    "generation-iv": "Gen IV",
    "generation-v": "Gen V",
    "generation-vi": "Gen VI",
    "generation-vii": "Gen VII",
    "generation-viii": "Gen VIII",
    "generation-ix": "Gen IX",
  };
  return genMap[genKey] || toTitle(genKey.replace(/-/g, " "));
}

function formatGameLabel(gameKey) {
  const gameMap = {
    "red-blue": "Red / Blue",
    yellow: "Yellow",
    crystal: "Crystal",
    gold: "Gold",
    silver: "Silver",
    emerald: "Emerald",
    "firered-leafgreen": "FireRed / LeafGreen",
    "ruby-sapphire": "Ruby / Sapphire",
    "diamond-pearl": "Diamond / Pearl",
    "heartgold-soulsilver": "HeartGold / SoulSilver",
    platinum: "Platinum",
    "black-white": "Black / White",
    "omegaruby-alphasapphire": "Omega Ruby / Alpha Sapphire",
    "x-y": "X / Y",
    icons: "Iconos",
    "ultra-sun-ultra-moon": "Ultra Sun / Ultra Moon",
    "scarlet-violet": "Scarlet / Violet",
  };
  return gameMap[gameKey] || toTitle(gameKey.replace(/-/g, " "));
}

function initSpriteDropdown(options) {
  const hiddenInput = $("#spriteSelect");
  const dropdown = $("#spriteDropdown");
  const btn = $("#spriteDropdownBtn");
  const btnLabel = btn?.querySelector(".sprite-dropdown-label");
  const panel = $("#spriteDropdownPanel");
  const searchInput = $("#spriteSearchInput");
  const list = $("#spriteDropdownList");

  if (!hiddenInput || !dropdown || !btn || !panel || !searchInput || !list) return;

  hiddenInput.value = "auto";
  const autoOpt = options.find((o) => o.key === "auto") || options[0];
  if (btnLabel && autoOpt) btnLabel.textContent = autoOpt.label;
  panel.hidden = true;
  btn.setAttribute("aria-expanded", "false");
  searchInput.value = "";

  const escHtml = (str) =>
    String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const normalize = (str) =>
    String(str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  const renderList = (query = "") => {
    const q = normalize(query.trim());
    const filtered = q
      ? options.filter(
          (o) => normalize(o.label).includes(q) || normalize(o.group).includes(q),
        )
      : options;

    if (!filtered.length) {
      list.innerHTML = `<div class="sprite-dropdown-empty">Sin resultados</div>`;
      return;
    }

    // Group options preserving order
    const groups = new Map();
    filtered.forEach((opt) => {
      const g = opt.group || "Otros";
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(opt);
    });

    const currentVal = hiddenInput.value;
    let html = "";
    groups.forEach((items, groupName) => {
      html += `<div class="sprite-group">`;
      html += `<div class="sprite-group-header">${escHtml(groupName)}</div>`;
      items.forEach((item) => {
        const isSelected = item.key === currentVal;
        html += `<button type="button" class="sprite-option${isSelected ? " is-selected" : ""}" data-key="${escHtml(item.key)}" role="option" aria-selected="${isSelected}">${escHtml(item.label)}</button>`;
      });
      html += `</div>`;
    });
    list.innerHTML = html;
  };

  renderList("");

  const closePanel = () => {
    panel.hidden = true;
    btn.setAttribute("aria-expanded", "false");
  };

  const openPanel = () => {
    panel.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    renderList(searchInput.value);
    requestAnimationFrame(() => searchInput.focus());
  };

  btn.onclick = (e) => {
    e.stopPropagation();
    if (panel.hidden) openPanel();
    else closePanel();
  };

  searchInput.oninput = () => {
    renderList(searchInput.value);
  };

  searchInput.onclick = (e) => e.stopPropagation();

  list.onclick = (e) => {
    const optBtn = e.target.closest(".sprite-option");
    if (!optBtn) return;
    const key = optBtn.dataset.key;
    const selected = options.find((o) => o.key === key);
    if (!selected) return;

    hiddenInput.value = selected.key;
    if (btnLabel) btnLabel.textContent = selected.label;
    closePanel();
    if (typeof hiddenInput.onchange === "function") {
      hiddenInput.onchange();
    }
  };

  // Close on outside click or Escape
  if (window._spriteDropdownDocClick) {
    document.removeEventListener("click", window._spriteDropdownDocClick);
  }
  window._spriteDropdownDocClick = (e) => {
    if (!dropdown.contains(e.target)) closePanel();
  };
  document.addEventListener("click", window._spriteDropdownDocClick);

  dropdown.onkeydown = (e) => {
    if (e.key === "Escape") {
      closePanel();
      btn.focus();
    }
  };
}

function collectSpriteOptions(d) {
  const o = [
    { key: "3d", label: "Modelo 3D", group: "General" },
    { key: "auto", label: I18n.t("modal.sprite_auto") || "Auto", group: "General" },
  ];
  const s = d?.sprites || {};
  const add = (k, l, u, group) => {
    if (u && typeof u === "string") {
      o.push({ key: k, label: l, group, url: u });
    }
  };

  // 1. Base / Standard sprites
  const baseGroup = "Estándar";
  add("front_default", I18n.t("modal.sprite_front") || "Frontal", s.front_default, baseGroup);
  add("back_default", I18n.t("modal.sprite_back") || "Trasero", s.back_default, baseGroup);
  add("front_shiny", I18n.t("modal.sprite_front_shiny") || "Frontal Shiny", s.front_shiny, baseGroup);
  add("back_shiny", I18n.t("modal.sprite_back_shiny") || "Trasero Shiny", s.back_shiny, baseGroup);
  add("front_female", "Frontal ♀", s.front_female, baseGroup);
  add("back_female", "Trasero ♀", s.back_female, baseGroup);
  add("front_shiny_female", "Frontal Shiny ♀", s.front_shiny_female, baseGroup);
  add("back_shiny_female", "Trasero Shiny ♀", s.back_shiny_female, baseGroup);

  // 2. Other sprites (Official Artwork, HOME, Showdown, Dream World, etc.)
  const other = s.other || {};
  if (other["official-artwork"]) {
    const g = "Official Artwork";
    add("official", I18n.t("modal.sprite_official") || "Official Artwork", other["official-artwork"].front_default, g);
    add("other.official-artwork.front_shiny", "Official Artwork Shiny", other["official-artwork"].front_shiny, g);
  }
  if (other.home) {
    const g = "Pokémon HOME";
    add("home_default", I18n.t("modal.sprite_home") || "HOME", other.home.front_default, g);
    add("home_shiny", I18n.t("modal.sprite_home_shiny") || "HOME Shiny", other.home.front_shiny, g);
    add("other.home.front_female", "HOME ♀", other.home.front_female, g);
    add("other.home.front_shiny_female", "HOME Shiny ♀", other.home.front_shiny_female, g);
  }
  if (other.dream_world) {
    const g = "Dream World";
    add("other.dream_world.front_default", "Dream World", other.dream_world.front_default, g);
    add("other.dream_world.front_female", "Dream World ♀", other.dream_world.front_female, g);
  }

  // Any other unknown keys in `other`
  const knownOther = new Set(["official-artwork", "home", "showdown", "dream_world"]);
  Object.entries(other).forEach(([otherKey, otherObj]) => {
    if (knownOther.has(otherKey) || !otherObj || typeof otherObj !== "object") return;
    const g = toTitle(otherKey.replace(/-/g, " "));
    Object.entries(otherObj).forEach(([prop, val]) => {
      if (typeof val === "string" && val) {
        add(`other.${otherKey}.${prop}`, `${g} - ${formatSpriteVariantLabel(prop)}`, val, g);
      }
    });
  });

  // 3. Version sprites (Generations I - IX)
  const versions = s.versions || {};
  const romanOrder = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 };
  const getGenNum = (genKey) => {
    const part = String(genKey || "").toLowerCase().replace(/^generation-/, "");
    return romanOrder[part] || 999;
  };

  Object.entries(versions)
    .sort(([a], [b]) => getGenNum(a) - getGenNum(b))
    .forEach(([genKey, gamesObj]) => {
    if (!gamesObj || typeof gamesObj !== "object") return;
    const genLabel = formatGenerationLabel(genKey);
    Object.entries(gamesObj).forEach(([gameKey, gameSprites]) => {
      if (!gameSprites || typeof gameSprites !== "object") return;
      const gameLabel = formatGameLabel(gameKey);
      const groupName = `${genLabel} · ${gameLabel}`;
      Object.entries(gameSprites).forEach(([prop, val]) => {
        if (prop === "animated" && val && typeof val === "object") {
          Object.entries(val).forEach(([animProp, animVal]) => {
            if (typeof animVal === "string" && animVal) {
              add(
                `versions.${genKey}.${gameKey}.animated.${animProp}`,
                `${formatSpriteVariantLabel(animProp)} (Animado)`,
                animVal,
                groupName,
              );
            }
          });
        } else if (typeof val === "string" && val) {
          add(
            `versions.${genKey}.${gameKey}.${prop}`,
            formatSpriteVariantLabel(prop),
            val,
            groupName,
          );
        }
      });
    });
  });

  return o;
}

function lookupSpriteByKey(d, key, { shiny, gender }) {
  const s = d?.sprites;
  if (!s || !key || key === "auto") return null;

  switch (key) {
    case "front_default":
      return gender === "female"
        ? s.front_female || s.front_default
        : s.front_default;
    case "back_default":
      return gender === "female"
        ? s.back_female || s.back_default
        : s.back_default;
    case "front_shiny":
      return s.front_shiny;
    case "back_shiny":
      return s.back_shiny;
    case "official":
      return s.other?.["official-artwork"]?.front_default;
    case "home_default":
      return s.other?.home?.front_default;
    case "home_shiny":
      return s.other?.home?.front_shiny;
    case "showdown":
      return gender === "female"
        ? s.other?.showdown?.front_female || s.other?.showdown?.front_default
        : s.other?.showdown?.front_default;
    case "showdown_shiny":
      return gender === "female"
        ? s.other?.showdown?.front_shiny_female ||
            s.other?.showdown?.front_shiny
        : s.other?.showdown?.front_shiny;
    default: {
      // Resolve dot-path keys like "versions.generation-v.black-white.animated.front_default"
      const parts = key.split(".");
      let cur = s;
      for (const p of parts) {
        if (cur && typeof cur === "object" && p in cur) {
          cur = cur[p];
        } else {
          return null;
        }
      }
      return typeof cur === "string" ? cur : null;
    }
  }
}

function getGridSprite(d, shiny) {
  const s = d?.sprites;
  if (!s) return "";

  if (shiny) {
    if (s.front_shiny) return s.front_shiny;
    if (s.other?.home?.front_shiny) return s.other.home.front_shiny;
    if (s.other?.["official-artwork"]?.front_shiny) return s.other["official-artwork"].front_shiny;
    if (s.other?.showdown?.front_shiny) return s.other.showdown.front_shiny;
    // Fallback to non-shiny if shiny is unavailable
    if (s.front_default) return s.front_default;
    if (s.other?.home?.front_default) return s.other.home.front_default;
    if (s.other?.["official-artwork"]?.front_default) return s.other["official-artwork"].front_default;
    if (s.other?.showdown?.front_default) return s.other.showdown.front_default;
  } else {
    if (s.front_default) return s.front_default;
    if (s.other?.home?.front_default) return s.other.home.front_default;
    if (s.other?.["official-artwork"]?.front_default) return s.other["official-artwork"].front_default;
    if (s.other?.showdown?.front_default) return s.other.showdown.front_default;
    if (s.front_shiny) return s.front_shiny;
  }

  return "";
}

function renderEffectiveness(types) {
  // Incoming Damage (Recibe más daño de)
  const multFrom = {};
  TYPE_LIST.forEach((t) => (multFrom[t] = 1));

  types.forEach((t) => {
    const info = state.typeInfo.get(t);
    if (!info) return;
    info.damage_relations.double_damage_from.forEach(
      (x) => (multFrom[x.name] *= 2),
    );
    info.damage_relations.half_damage_from.forEach(
      (x) => (multFrom[x.name] *= 0.5),
    );
    info.damage_relations.no_damage_from.forEach(
      (x) => (multFrom[x.name] *= 0),
    );
  });

  const fromDiv = $("#effFrom");
  fromDiv.innerHTML = "";
  Object.entries(multFrom).forEach(([t, m]) => {
    if (m !== 1) fromDiv.innerHTML += effBadge(t, m);
  });

  // Outgoing Damage (Hace más daño a)
  // Logic: For each of the pokemon's types, find what it deals damage to.
  // Note: A pokemon can have 2 types. We should probably show the BEST multiplier it can deal?
  // Or just list the types it hits super effectively (x2 or x4)?
  // The user asked for "poner los multiplicadores".
  // Usually "Deals more damage to" implies types that this pokemon is good against.
  // So we check `double_damage_to` for each of its types.

  const dealsTo = new Map(); // Type -> Max Multiplier

  types.forEach((t) => {
    const info = state.typeInfo.get(t);
    if (!info) return;

    // We only care about > 1x for "Hace más daño a" usually.
    info.damage_relations.double_damage_to.forEach((x) => {
      const current = dealsTo.get(x.name) || 1;
      dealsTo.set(x.name, Math.max(current, 2));
    });
    // Note: We don't usually combine dual types for OUTGOING damage because you use one move at a time.
    // So if I am Fire/Flying, I deal x2 to Grass (Fire) and x2 to Grass (Flying). It's just x2.
    // But if I am Fire/Ground, I deal x2 to Bug (Fire) and x0.5 to Bug (Ground).
    // But I would use the Fire move. So I deal x2.
    // So we just collect all types where at least one of my types deals > 1x.
  });

  const toDiv = $("#effTo");
  toDiv.innerHTML = "";
  if (dealsTo.size === 0) {
    toDiv.textContent = "—";
  } else {
    [...dealsTo.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .forEach(([t, m]) => {
        toDiv.innerHTML += effBadge(t, m);
      });
  }
}

/**
 * Phase 1.4: Renders past_types section if the Pokémon had different types in earlier generations.
 * Example: Clefairy was Normal in Gen I-V, became Fairy in Gen VI.
 */
function renderPastTypes(data) {
  const section = $("#pastTypes");
  if (!section) return;

  const pastTypes = data.past_types;
  if (!pastTypes || pastTypes.length === 0) {
    section.style.display = "none";
    return;
  }

  section.style.display = "block";
  const label = section.querySelector(".past-types-label");
  const list = section.querySelector(".past-types-list");

  label.textContent = I18n.t("modal.past_types") || "Tipos en generaciones anteriores:";
  list.innerHTML = "";

  pastTypes.forEach((pt) => {
    const genName = pt.generation?.name || "?";
    const genLabel = I18n.t("biology.generations." + genName) || toTitle(genName);
    const typeNames = (pt.types || [])
      .sort((a, b) => a.slot - b.slot)
      .map((t) => t.type.name);

    const row = document.createElement("div");
    row.className = "past-type-row";
    row.innerHTML = `
      <span class="past-type-gen">${genLabel}:</span>
      <span class="past-type-badges">${typeNames.map(typeBadge).join("")}</span>
    `;
    list.appendChild(row);
  });
}

// --- LEARNABLE MOVES SECTION ---
const currentModalLearnset = {
  pokemonData: null,
  moves: [],
  activeMethod: "all",
  searchQuery: "",
  sortBy: null,
  sortDir: "asc",
  abortController: null,
};

function updateMovesSortHeaders() {
  const thead = $("#modalMovesTable thead");
  if (!thead) return;
  thead.querySelectorAll("th[data-sort]").forEach((th) => {
    if (th.dataset.sort === currentModalLearnset.sortBy) {
      th.setAttribute("data-sort-dir", currentModalLearnset.sortDir);
    } else {
      th.removeAttribute("data-sort-dir");
    }
  });
}

async function renderPokemonLearnset(pokemonData) {
  const section = $("#modalMovesSection");
  if (!section) return;

  currentModalLearnset.pokemonData = pokemonData;
  currentModalLearnset.activeMethod = "all";
  currentModalLearnset.searchQuery = "";
  currentModalLearnset.sortBy = null;
  currentModalLearnset.sortDir = "asc";
  updateMovesSortHeaders();

  if (currentModalLearnset.abortController) {
    currentModalLearnset.abortController.abort();
  }
  currentModalLearnset.abortController = new AbortController();
  const currentAbortSignal = currentModalLearnset.abortController.signal;

  const searchInput = $("#modalMovesSearch");
  const clearBtn = $("#modalMovesClearSearch");
  const tabsContainer = $("#movesMethodTabs");
  const countBadge = $("#movesCountBadge");

  if (searchInput) searchInput.value = "";
  if (clearBtn) clearBtn.style.display = "none";
  if (tabsContainer) {
    tabsContainer.querySelectorAll(".moves-tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.method === "all");
    });
  }

  if (!pokemonData || !pokemonData.moves || pokemonData.moves.length === 0) {
    const tbody = $("#modalMovesBody");
    if (tbody) tbody.innerHTML = "";
    const emptyEl = $("#modalMovesEmpty");
    if (emptyEl) emptyEl.style.display = "flex";
    if (countBadge) countBadge.textContent = "0";
    ["All", "Level", "Machine", "Egg", "Tutor"].forEach((id) => {
      const el = $(`#tabCount${id}`);
      if (el) el.textContent = "0";
    });
    return;
  }

  if (!window.moveMetaMap) window.moveMetaMap = {};
  const moveDict = localDicts["move"] || (await fetchI18nDict("move")) || {};
  const currentLang = I18n.currentLang || "es";

  // Parse moves list
  const parsedMoves = pokemonData.moves.map((m) => {
    const moveName = m.move.name;
    const moveUrl = m.move.url;
    const vgd = m.version_group_details || [];

    // Level-up entries
    const levelEntries = vgd.filter(
      (v) => v.move_learn_method?.name === "level-up"
    );
    const hasLevel = levelEntries.length > 0;
    const lastLevelEntry = hasLevel ? levelEntries[levelEntries.length - 1] : null;
    const levelLearnedAt = lastLevelEntry ? lastLevelEntry.level_learned_at : null;

    // Methods
    const hasMachine = vgd.some((v) => v.move_learn_method?.name === "machine");
    const hasEgg = vgd.some((v) => v.move_learn_method?.name === "egg");
    const hasTutor = vgd.some((v) => v.move_learn_method?.name === "tutor");
    const hasEvo =
      (hasLevel && levelLearnedAt === 0) ||
      vgd.some((v) => v.move_learn_method?.name === "evolution");
    const otherMethods = vgd
      .map((v) => v.move_learn_method?.name)
      .filter((n) => !["level-up", "machine", "egg", "tutor", "evolution"].includes(n));
    const hasOther = otherMethods.length > 0;

    // Localized & English names
    const localNames = moveDict[moveName] || {};
    const displayName = localNames[currentLang] || localNames["en"] || toTitle(moveName);
    const enName = localNames["en"] || toTitle(moveName);

    // Cached metadata if available
    const meta = window.moveMetaMap[moveName] || {};

    return {
      name: moveName,
      url: moveUrl,
      displayName,
      enName,
      hasLevel,
      levelLearnedAt,
      hasMachine,
      hasEgg,
      hasTutor,
      hasEvo,
      hasOther,
      type: meta.type || null,
      hasType: !!meta.type,
      category: meta.class || meta.damage_class || null,
      power: meta.power ?? null,
      accuracy: meta.accuracy ?? null,
      pp: meta.pp ?? null,
    };
  });

  currentModalLearnset.moves = parsedMoves;

  // Counts for tabs
  const totalCount = parsedMoves.length;
  const levelCount = parsedMoves.filter((m) => m.hasLevel).length;
  const machineCount = parsedMoves.filter((m) => m.hasMachine).length;
  const eggCount = parsedMoves.filter((m) => m.hasEgg).length;
  const tutorCount = parsedMoves.filter((m) => m.hasTutor).length;

  if ($("#tabCountAll")) $("#tabCountAll").textContent = totalCount;
  if ($("#tabCountLevel")) $("#tabCountLevel").textContent = levelCount;
  if ($("#tabCountMachine")) $("#tabCountMachine").textContent = machineCount;
  if ($("#tabCountEgg")) $("#tabCountEgg").textContent = eggCount;
  if ($("#tabCountTutor")) $("#tabCountTutor").textContent = tutorCount;
  if (countBadge) countBadge.textContent = totalCount;

  // Render initial table
  applyModalLearnsetFilter();

  // Tab click listener (once)
  if (tabsContainer && !tabsContainer.dataset.initialized) {
    tabsContainer.dataset.initialized = "true";
    tabsContainer.addEventListener("click", (e) => {
      const btn = e.target.closest(".moves-tab-btn");
      if (!btn) return;
      tabsContainer.querySelectorAll(".moves-tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentModalLearnset.activeMethod = btn.dataset.method || "all";
      applyModalLearnsetFilter();
    });
  }

  // Search input listener (once)
  if (searchInput && !searchInput.dataset.initialized) {
    searchInput.dataset.initialized = "true";
    searchInput.addEventListener("input", (e) => {
      currentModalLearnset.searchQuery = e.target.value.trim().toLowerCase();
      if (clearBtn) {
        clearBtn.style.display = currentModalLearnset.searchQuery ? "flex" : "none";
      }
      applyModalLearnsetFilter();
    });
  }

  // Clear button listener (once)
  if (clearBtn && !clearBtn.dataset.initialized) {
    clearBtn.dataset.initialized = "true";
    clearBtn.addEventListener("click", () => {
      if (searchInput) searchInput.value = "";
      currentModalLearnset.searchQuery = "";
      clearBtn.style.display = "none";
      applyModalLearnsetFilter();
      if (searchInput) searchInput.focus();
    });
  }

  // Column sort listener (once)
  const movesThead = $("#modalMovesTable thead");
  if (movesThead && !movesThead.dataset.initialized) {
    movesThead.dataset.initialized = "true";
    movesThead.addEventListener("click", (e) => {
      const th = e.target.closest("th[data-sort]");
      if (!th) return;
      const col = th.dataset.sort;
      if (currentModalLearnset.sortBy === col) {
        if (currentModalLearnset.sortDir === "asc") {
          currentModalLearnset.sortDir = "desc";
        } else {
          currentModalLearnset.sortBy = null;
          currentModalLearnset.sortDir = "asc";
        }
      } else {
        currentModalLearnset.sortBy = col;
        currentModalLearnset.sortDir = "asc";
      }
      updateMovesSortHeaders();
      applyModalLearnsetFilter();
    });
  }

  // Background fetch for missing moves
  fetchMissingMoveMetadata(parsedMoves, currentAbortSignal);
}

function applyModalLearnsetFilter() {
  const tbody = $("#modalMovesBody");
  const emptyState = $("#modalMovesEmpty");
  const countBadge = $("#movesCountBadge");
  if (!tbody) return;

  const { moves, activeMethod, searchQuery } = currentModalLearnset;

  // Accent-insensitive helper
  const cleanStr = (s) =>
    (s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  const cleanQuery = cleanStr(searchQuery);

  let filtered = moves.filter((m) => {
    // 1. Method filter
    if (activeMethod === "level-up" && !m.hasLevel) return false;
    if (activeMethod === "machine" && !m.hasMachine) return false;
    if (activeMethod === "egg" && !m.hasEgg) return false;
    if (activeMethod === "tutor" && !m.hasTutor) return false;

    // 2. Search query filter
    if (cleanQuery) {
      const q = cleanQuery;
      const typeLabel = cleanStr(I18n.t(`types.${m.type}`) || m.type);
      const catLabel = cleanStr(I18n.t(`modal.${m.category}`) || m.category);
      const matchName =
        cleanStr(m.displayName).includes(q) ||
        cleanStr(m.name).includes(q) ||
        cleanStr(m.enName).includes(q);
      const matchType = typeLabel.includes(q) || cleanStr(m.type).includes(q);
      const matchCat = catLabel.includes(q);
      const matchMethod =
        (m.hasLevel && (q.startsWith("niv") || q.startsWith("lev") || (m.levelLearnedAt !== null && String(m.levelLearnedAt) === q))) ||
        (m.hasMachine && (q === "mt" || q === "mo" || q === "tm" || q === "hm")) ||
        (m.hasEgg && (q.startsWith("hue") || q.startsWith("egg") || q.startsWith("ovo"))) ||
        (m.hasTutor && q.startsWith("tut"));

      if (!matchName && !matchType && !matchCat && !matchMethod) return false;
    }

    return true;
  });

  // Sorting
  const { sortBy, sortDir } = currentModalLearnset;
  const dir = sortDir === "desc" ? -1 : 1;

  const getMethodPriority = (m) => {
    if (m.hasLevel && m.levelLearnedAt > 0) return 1;
    if (m.hasEvo || m.levelLearnedAt === 0) return 2;
    if (m.hasMachine) return 3;
    if (m.hasEgg) return 4;
    if (m.hasTutor) return 5;
    return 6;
  };

  filtered.sort((a, b) => {
    if (sortBy) {
      if (sortBy === "method") {
        const prioA = getMethodPriority(a);
        const prioB = getMethodPriority(b);
        if (prioA !== prioB) return (prioA - prioB) * dir;
        if (prioA === 1) {
          const lvlDiff = (a.levelLearnedAt || 0) - (b.levelLearnedAt || 0);
          if (lvlDiff !== 0) return lvlDiff * dir;
        }
        return a.displayName.localeCompare(b.displayName);
      }
      if (sortBy === "name") {
        return a.displayName.localeCompare(b.displayName) * dir;
      }
      if (sortBy === "type") {
        if (!a.type && !b.type) return a.displayName.localeCompare(b.displayName);
        if (!a.type) return 1;
        if (!b.type) return -1;
        const typeA = I18n.t(`types.${a.type}`) || a.type;
        const typeB = I18n.t(`types.${b.type}`) || b.type;
        const cmp = typeA.localeCompare(typeB);
        return cmp !== 0 ? cmp * dir : a.displayName.localeCompare(b.displayName);
      }
      if (sortBy === "category") {
        if (!a.category && !b.category) return a.displayName.localeCompare(b.displayName);
        if (!a.category) return 1;
        if (!b.category) return -1;
        const catA = I18n.t(`modal.${a.category}`) || a.category;
        const catB = I18n.t(`modal.${b.category}`) || b.category;
        const cmp = catA.localeCompare(catB);
        return cmp !== 0 ? cmp * dir : a.displayName.localeCompare(b.displayName);
      }
      if (sortBy === "power") {
        if (a.power === null && b.power === null) return a.displayName.localeCompare(b.displayName);
        if (a.power === null) return 1;
        if (b.power === null) return -1;
        const diff = a.power - b.power;
        return diff !== 0 ? diff * dir : a.displayName.localeCompare(b.displayName);
      }
      if (sortBy === "accuracy") {
        if (a.accuracy === null && b.accuracy === null) return a.displayName.localeCompare(b.displayName);
        if (a.accuracy === null) return 1;
        if (b.accuracy === null) return -1;
        const diff = a.accuracy - b.accuracy;
        return diff !== 0 ? diff * dir : a.displayName.localeCompare(b.displayName);
      }
    }

    if (activeMethod === "level-up") {
      const lvlA = a.levelLearnedAt === 0 ? 999 : a.levelLearnedAt ?? 998;
      const lvlB = b.levelLearnedAt === 0 ? 999 : b.levelLearnedAt ?? 998;
      if (lvlA !== lvlB) return lvlA - lvlB;
      return a.displayName.localeCompare(b.displayName);
    }

    if (activeMethod === "all") {
      const prioA = getMethodPriority(a);
      const prioB = getMethodPriority(b);
      if (prioA !== prioB) return prioA - prioB;
      if (prioA === 1) {
        return (a.levelLearnedAt || 0) - (b.levelLearnedAt || 0);
      }
      return a.displayName.localeCompare(b.displayName);
    }

    return a.displayName.localeCompare(b.displayName);
  });

  if (countBadge) countBadge.textContent = filtered.length;

  if (filtered.length === 0) {
    tbody.innerHTML = "";
    if (emptyState) emptyState.style.display = "flex";
    return;
  }

  if (emptyState) emptyState.style.display = "none";

  tbody.innerHTML = filtered
    .map((m) => {
      // Method badges
      const badges = [];
      if (m.hasLevel && m.levelLearnedAt > 0) {
        badges.push(
          `<span class="move-method-badge method-level" title="${I18n.t("modal.method_level")} ${m.levelLearnedAt}"><i data-lucide="chevrons-up"></i> Nv. ${m.levelLearnedAt}</span>`
        );
      } else if (m.hasEvo || m.levelLearnedAt === 0) {
        badges.push(
          `<span class="move-method-badge method-evo" title="${I18n.t("modal.method_evolution")}"><i data-lucide="sparkles"></i> Evol.</span>`
        );
      }
      if (m.hasMachine) {
        badges.push(
          `<span class="move-method-badge method-machine" title="${I18n.t("modal.method_machine")}"><i data-lucide="disc"></i> MT</span>`
        );
      }
      if (m.hasEgg) {
        badges.push(
          `<span class="move-method-badge method-egg" title="${I18n.t("modal.method_egg")}"><i data-lucide="egg"></i> Huevo</span>`
        );
      }
      if (m.hasTutor) {
        badges.push(
          `<span class="move-method-badge method-tutor" title="${I18n.t("modal.method_tutor")}"><i data-lucide="graduation-cap"></i> Tutor</span>`
        );
      }
      if (badges.length === 0 && m.hasOther) {
        badges.push(
          `<span class="move-method-badge method-other" title="${I18n.t("modal.method_other")}">${I18n.t("modal.method_other") || "Especial"}</span>`
        );
      }

      // Type Badge
      const typeLabel = I18n.t(`types.${m.type}`) || toTitle(m.type || "normal");
      const typeIconUrl = getPokespriteTypeIcon(m.type || "normal");
      const typeBadgeHtml = m.hasType
        ? `<span class="move-mini-type type-${m.type}" title="${typeLabel}"><img src="${typeIconUrl}" alt="${m.type}" onerror="this.style.display='none'"><span>${typeLabel}</span></span>`
        : `<span class="text-muted">—</span>`;

      // Category Badge
      let catIcon = "🛡️";
      if (m.category === "physical") catIcon = "⚔️";
      if (m.category === "special") catIcon = "✨";
      const catLabel = I18n.t(`modal.${m.category}`) || toTitle(m.category || "status");
      const catBadgeHtml = m.hasType
        ? `<span class="move-mini-cat ${m.category || 'status'}" title="${catLabel}"><span>${catIcon}</span> <span>${catLabel}</span></span>`
        : `<span class="text-muted">—</span>`;

      // Power / Accuracy
      const powerDisplay = m.power !== null && m.power !== undefined ? m.power : "—";
      const accDisplay = m.accuracy !== null && m.accuracy !== undefined ? `${m.accuracy}%` : "—";

      // English secondary name if different from localized
      const subName =
        m.displayName.toLowerCase() !== m.enName.toLowerCase()
          ? `<span class="move-subname">(${m.enName})</span>`
          : "";

      return `
        <tr data-move-row="${m.name}">
          <td><div class="move-methods-cell">${badges.join("")}</div></td>
          <td class="move-name-cell"><span title="${m.enName}">${m.displayName}</span>${subName}</td>
          <td class="move-type-cell">${typeBadgeHtml}</td>
          <td class="move-cat-cell">${catBadgeHtml}</td>
          <td class="move-stat-val move-pwr-cell">${powerDisplay}</td>
          <td class="move-stat-val move-acc-cell">${accDisplay}</td>
        </tr>
      `;
    })
    .join("");

  if (typeof lucide !== "undefined") {
    lucide.createIcons({ root: tbody });
  }
}

async function fetchMissingMoveMetadata(moves, abortSignal) {
  const missing = moves.filter(
    (m) =>
      !window.moveMetaMap[m.name] ||
      window.moveMetaMap[m.name].power === undefined
  );
  if (missing.length === 0) return;

  const batchSize = 15;
  for (let i = 0; i < missing.length; i += batchSize) {
    if (abortSignal.aborted) break;
    const batch = missing.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (m) => {
        if (abortSignal.aborted) return;
        try {
          const d = await window.fetchCached(m.url);
          if (!d) return;
          const meta = {
            type: d.type?.name || "normal",
            class: d.damage_class?.name || "status",
            power: d.power,
            accuracy: d.accuracy,
            pp: d.pp,
          };
          window.moveMetaMap[m.name] = meta;
          m.type = meta.type;
          m.hasType = true;
          m.category = meta.class;
          m.power = meta.power;
          m.accuracy = meta.accuracy;
          m.pp = meta.pp;

          const row = document.querySelector(`tr[data-move-row="${m.name}"]`);
          if (row) {
            const typeCell = row.querySelector(".move-type-cell");
            const catCell = row.querySelector(".move-cat-cell");
            const pwrCell = row.querySelector(".move-pwr-cell");
            const accCell = row.querySelector(".move-acc-cell");

            if (typeCell) {
              const typeLabel = I18n.t(`types.${meta.type}`) || toTitle(meta.type);
              const typeIconUrl = getPokespriteTypeIcon(meta.type);
              typeCell.innerHTML = `<span class="move-mini-type type-${meta.type}" title="${typeLabel}"><img src="${typeIconUrl}" alt="${meta.type}" onerror="this.style.display='none'"><span>${typeLabel}</span></span>`;
            }
            if (catCell) {
              let catIcon = "🛡️";
              if (meta.class === "physical") catIcon = "⚔️";
              if (meta.class === "special") catIcon = "✨";
              const catLabel = I18n.t(`modal.${meta.class}`) || toTitle(meta.class);
              catCell.innerHTML = `<span class="move-mini-cat ${meta.class}" title="${catLabel}"><span>${catIcon}</span> <span>${catLabel}</span></span>`;
            }
            if (pwrCell) {
              pwrCell.textContent = meta.power !== null && meta.power !== undefined ? meta.power : "—";
            }
            if (accCell) {
              accCell.textContent = meta.accuracy !== null && meta.accuracy !== undefined ? `${meta.accuracy}%` : "—";
            }
          }
        } catch (e) {
          // Ignore individual fetch failure
        }
      })
    );
  }
}

/**
 * Phase 1.2: Renders encounter locations for a Pokémon.
 * Uses the pokemon.location_area_encounters endpoint.
 */
async function renderEncounterLocations(pokemonId) {
  const section = document.getElementById("encounterSection");
  const container = document.getElementById("encounterLocations");
  if (!section || !container) return;

  container.innerHTML = `<div class="spinner-small"></div>`;
  section.style.display = "block";

  try {
    const encounters = await fetchJSON(`${API_URL}/pokemon/${pokemonId}/encounters`);

    if (!encounters || encounters.length === 0) {
      section.style.display = "none";
      return;
    }

    container.innerHTML = "";

    // Apply grid layout inline on the container
    container.style.cssText = "display:grid; grid-template-columns:repeat(2,1fr); gap:20px; margin-top:20px; max-height:550px; overflow-y:auto; padding:10px;";

    // Group encounters by Location Area
    const byLocation = new Map();
    encounters.forEach((enc) => {
      const locArea = enc.location_area?.name || "unknown";
      if (!byLocation.has(locArea)) byLocation.set(locArea, []);
      enc.version_details.forEach(vd => {
        byLocation.get(locArea).push(vd.version.name);
      });
    });

    // Sort locations by name
    const sortedLocations = [...byLocation.keys()].sort();

    sortedLocations.forEach((locKey) => {
      const uniqueVersions = [...new Set(byLocation.get(locKey))];
      const locName = toTitle(locKey.replace(/-/g, " "));

      // === CARD ===
      const card = document.createElement("div");
      card.style.cssText = "background:rgba(255,255,255,0.06); border:2px solid rgba(255,255,255,0.25); border-left:5px solid #6366f1; border-radius:10px; padding:15px; display:flex; flex-direction:column; gap:12px; box-shadow:0 4px 15px rgba(0,0,0,0.3); transition:transform 0.2s;";

      // === LOCATION NAME ===
      const nameEl = document.createElement("div");
      nameEl.textContent = locName;
      nameEl.style.cssText = "font-weight:800; font-size:0.95rem; color:#fff; text-transform:uppercase; letter-spacing:0.5px; padding-bottom:8px; border-bottom:1px solid rgba(255,255,255,0.1);";
      card.appendChild(nameEl);

      // === VERSIONS CONTAINER ===
      const versionsContainer = document.createElement("div");
      versionsContainer.style.cssText = "display:flex; flex-wrap:wrap; gap:8px; align-items:center;";

      uniqueVersions.forEach(v => {
        const tag = document.createElement("span");
        const label = I18n.t("versions." + v) || toTitle(v.replace(/-/g, " "));
        tag.textContent = label;
        tag.style.cssText = "display:inline-block; background:rgba(255,255,255,0.12); color:#fff; padding:4px 12px; border-radius:50px; border:1px solid rgba(255,255,255,0.35); font-size:0.75rem; font-weight:700; text-transform:uppercase; letter-spacing:0.5px; white-space:nowrap;";
        versionsContainer.appendChild(tag);
      });

      card.appendChild(versionsContainer);

      // Hover effect
      card.addEventListener("mouseenter", () => { card.style.transform = "translateY(-3px)"; card.style.borderColor = "rgba(255,255,255,0.5)"; });
      card.addEventListener("mouseleave", () => { card.style.transform = "translateY(0)"; card.style.borderColor = "rgba(255,255,255,0.25)"; });

      container.appendChild(card);
    });

  } catch (e) {
    console.error("Error rendering encounters:", e);
    section.style.display = "none";
  }
}

/**
 * Phase 2.1: Renders regional Pokédex numbers from species.pokedex_numbers.
 */
function renderPokedexNumbers(species) {
  const section = $("#pokedexNumbersSection");
  const grid = $("#pokedexNumbersGrid");
  if (!section || !grid) return;

  const numbers = species.pokedex_numbers;
  if (!numbers || numbers.length <= 1) {
    // Only national dex = not interesting
    section.style.display = "none";
    return;
  }

  section.style.display = "block";
  grid.innerHTML = "";

  numbers.forEach((pn) => {
    const dexName = pn.pokedex?.name || "unknown";
    const num = pn.entry_number;
    const label = I18n.t("pokedex." + dexName) || toTitle(dexName.replace(/-/g, " "));

    const badge = document.createElement("div");
    badge.className = "pokedex-num-badge";
    badge.innerHTML = `<span class="pdx-name">${label}</span><span class="pdx-num">#${num}</span>`;
    grid.appendChild(badge);
  });
}

function toggleFavorite(name) {
  if (state.favorites.has(name)) state.favorites.delete(name);
  else state.favorites.add(name);
  updateFavTeamBadges();
  saveSettings();
}

async function toggleTeam(name) {
  const currentTeam =
    state.activeTeam === "user" ? state.team : state.rivalTeam;
  const idx = currentTeam.findIndex((t) => t.name === name);

  if (idx !== -1) {
    currentTeam.splice(idx, 1);
  } else {
    if (currentTeam.length < 6) {
      let defaultEvs = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
      try {
        const d = await getPokemon(name);
        d.stats.forEach((s) => {
          const statName = s.stat.name;
          const effort = s.effort;
          if (effort > 0) {
            if (statName === "hp") defaultEvs.hp = effort;
            else if (statName === "attack") defaultEvs.atk = effort;
            else if (statName === "defense") defaultEvs.def = effort;
            else if (statName === "special-attack") defaultEvs.spa = effort;
            else if (statName === "special-defense") defaultEvs.spd = effort;
            else if (statName === "speed") defaultEvs.spe = effort;
          }
        });
      } catch (e) {}

      currentTeam.push({
        name,
        moves: [null, null, null, null],
        item: null,
        level: 50,
        nature: null,
        ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
        evs: defaultEvs,
        id: Date.now(),
      });
    } else {
      alert(I18n.t("team.full_alert"));
    }
  }
  updateTeamPanel();
  updateFavTeamBadges();
  saveSettings();
  if (window.calculateWinProbability) calculateWinProbability();
}

function updateFavTeamBadges() {
  $("#favCount").textContent = state.favorites.size;
  $("#userTeamCountBadge").textContent = state.team.length;
  $("#rivalTeamCountBadge").textContent = state.rivalTeam.length;
  $("#teamCount").textContent =
    state.activeTeam === "user" ? state.team.length : state.rivalTeam.length;
}

// Ensure Natures are loaded for stat calc
let teamRenderingLock = false;
async function ensureNaturesLoaded() {
  if (window.allNatures) return;
  try {
    const res = await window.fetchCached(
      `${CONSTANTS.API_URL}/nature?limit=100`,
    );
    const details = await Promise.all(
      res.results.map((n) => window.fetchCached(n.url)),
    );
    window.allNatures = details;
  } catch (e) {
    window.allNatures = [];
  }
}

async function updateTeamPanel() {
  if (teamRenderingLock) return;
  teamRenderingLock = true;
  try {
    const container = $("#teamSlots");
    const teamPanel = $(".team-panel");
    if (!container) return;

    if (!state.showTeams) {
      if (teamPanel) teamPanel.style.display = "none";
      return;
    }
    if (teamPanel) teamPanel.style.display = "";

    container.innerHTML = "";

    const currentTeam =
      state.activeTeam === "user" ? state.team : state.rivalTeam;
    $("#teamCount").textContent = currentTeam.length;
    $("#userTeamCountBadge").textContent = state.team.length;
    $("#rivalTeamCountBadge").textContent = state.rivalTeam.length;

    for (let i = 0; i < 6; i++) {
      const member = currentTeam[i];
      const div = document.createElement("div");
      div.className =
        "slot interactive-card" +
        (state.activeTeam === "rival" ? " rival-slot" : "");

      if (member) {
        div.onclick = () => openTeamEditModal(i);
        const d = await getPokemon(member.name);
        const spriteUrl = getGridSprite(d, state.gridShiny);
        div.classList.add("pixelated");

        const tps = d.types
          .sort((a, b) => a.slot - b.slot)
          .map((x) => x.type.name);
        div.classList.add(tps.length > 1 ? "bg-2" : "bg-1", `type-${tps[0]}`);
        div.style.setProperty("--tc1", `var(--tc-${tps[0]})`);
        if (tps.length === 2) {
          div.classList.add("dual");
          div.style.setProperty("--tc2", `var(--tc-${tps[1]})`);
        }

        let itemHtml = "";
        if (member.item) {
          const apiIcon = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${member.item}.png`;
          const fallbackIcon = getPokeSpriteUrl("item", member.item);
          itemHtml = `<div class="slot-item-container" title="${toTitle(member.item)}">
                <img src="${apiIcon}" class="slot-item-sprite" alt="${member.item}">
              </div>`;
        }

        // Fix: Handle localized names for alternate forms (>10000)
        let displayName = toTitle(d.name);

        div.innerHTML = `
              <div class="slot-header">
                 <div class="slot-types">${tps
                   .map((t) => {
                     const label = I18n.t(`types.${t}`) || toTitle(t);
                     const iconUrl = new URL(
                       getPokespriteTypeIcon(t),
                       document.baseURI,
                     ).href;
                     return `<span class="slot-type-icon type-${t}" style="--icon-url: url('${iconUrl}')" title="${label}" aria-label="${label}"></span>`;
                   })
                   .join("")}</div>
                 <button class="small-btn delete-btn" onclick="event.stopPropagation(); toggleTeam('${member.name}')" title="${I18n.t("team.add_remove")}">
                    <i data-lucide="x" style="width:16px;height:16px;"></i>
                 </button>
              </div>
              <div class="slot-body">
                <img src="${spriteUrl}" alt="${member.name}" class="slot-main-sprite" width="96" height="96">
                ${itemHtml}
              </div>
              <div class="slot-footer">
                <div class="slot-name">${displayName}</div>
                <div class="slot-level">Lv. ${member.level}</div>
              </div>
            `;
        container.appendChild(div);
      } else {
        div.classList.add("empty");
        div.innerHTML = `<div class="slot-body"><span class="opacity-25">+</span></div>`;
        div.onclick = () => showQuickAddInput(div, i);
        container.appendChild(div);
      }
    }

    calculateWinRate();
    if (window.calculateWinProbability) calculateWinProbability();
    if (typeof lucide !== "undefined") lucide.createIcons({ root: container });
  } catch (e) {
  } finally {
    teamRenderingLock = false;
  }
}

/**
 * Shows an inline search input in a team slot for quick adding.
 */
function showQuickAddInput(slotEl, index) {
  if (slotEl.querySelector(".quick-add-container")) return;

  slotEl.classList.add("slot-open");

  const container = document.createElement("div");
  container.className = "quick-add-container";
  container.onclick = (e) => e.stopPropagation();

  const input = document.createElement("input");
  input.type = "text";
  input.className = "quick-add-input";
  input.placeholder = I18n.t("filters.search_placeholder") || "Nombre...";
  input.autocomplete = "off";

  const resultsList = document.createElement("ul");
  resultsList.className = "quick-add-results";
  resultsList.style.display = "none";

  // APPEND TO BODY to bypass ANY possible CSS overflow/clipping bugs
  document.body.appendChild(resultsList);

  container.appendChild(input);
  slotEl.appendChild(container);

  input.focus();

  let selectedIndex = -1;
  let currentMatches = [];

  const updatePosition = () => {
    const rect = input.getBoundingClientRect();
    resultsList.style.position = "absolute";
    resultsList.style.top = `${rect.bottom + window.scrollY}px`;
    resultsList.style.left = `${rect.left + window.scrollX}px`;
    resultsList.style.width = `${rect.width}px`;
    resultsList.style.zIndex = "99999";
  };

  const updateMatches = () => {
    updatePosition(); // Ensure it stays attached to the input visually
    const q = input.value.toLowerCase().trim();
    if (q.length < 1) {
      resultsList.style.display = "none";
      resultsList.innerHTML = "";
      return;
    }

    resultsList.style.display = "block";
    resultsList.innerHTML = `<li class="quick-add-info">${I18n.t("common.searching") || "Buscando..."}</li>`;

    // Fallback logic: Try indexData first, then state.index
    let matches = [];
    if (state.indexData && state.indexData.length > 0) {
      matches = state.indexData
        .filter(p => p.name.toLowerCase().includes(q))
        .slice(0, 10);
    } else if (state.index && state.index.length > 0) {
      matches = state.index
        .filter(n => n.toLowerCase().includes(q))
        .slice(0, 10)
        .map(n => ({ name: n, id: null })); // Minimal object
    }

    if (matches.length === 0) {
      resultsList.innerHTML = `<li class="quick-add-info">${I18n.t("filters.no_results") || "No hay resultados"}</li>`;
      return;
    }

    resultsList.innerHTML = matches
      .map((m, idx) => {
        const idHtml = m.id ? `<span class="mon-id">${fmtId(m.id)}</span>` : "";
        const spriteUrl = m.id ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${m.id}.png` : "";
        const iconHtml = spriteUrl ? `<img src="${spriteUrl}" class="mon-icon" alt="" />` : "";
        return `
          <li class="quick-add-result-item" data-name="${m.name}" data-index="${idx}">
            ${iconHtml}
            ${idHtml}
            <span class="mon-name">${toTitle(m.name)}</span>
          </li>
        `;
      })
      .join("");
    selectedIndex = -1;
  };

  const cleanup = () => {
    slotEl.classList.remove("slot-open");
    container.remove();
    if (resultsList.parentNode) resultsList.parentNode.removeChild(resultsList);
    document.removeEventListener("mousedown", clickHandler);
    window.removeEventListener("resize", updatePosition);
  };

  const selectPokemon = (name) => {
    cleanup();
    toggleTeam(name).then(() => {
      updateTeamPanel();
    });
  };

  input.oninput = () => {
    selectedIndex = -1;
    updateMatches();
  };

  input.onkeydown = (e) => {
    const items = resultsList.querySelectorAll(".quick-add-result-item");
    if (e.key === "ArrowDown") {
      e.preventDefault();
      selectedIndex = Math.min(selectedIndex + 1, items.length - 1);
      items.forEach((item, idx) => item.classList.toggle("selected", idx === selectedIndex));
      if (selectedIndex !== -1) items[selectedIndex].scrollIntoView({ block: "nearest" });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      selectedIndex = Math.max(selectedIndex - 1, 0);
      items.forEach((item, idx) => item.classList.toggle("selected", idx === selectedIndex));
      if (selectedIndex !== -1) items[selectedIndex].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (selectedIndex !== -1) {
        selectPokemon(items[selectedIndex].dataset.name);
      } else if (items.length > 0) {
        selectPokemon(items[0].dataset.name);
      }
    } else if (e.key === "Escape") {
      cleanup();
    }
  };

  // Ensure position updates if window resizes while open
  window.addEventListener("resize", updatePosition);

  // Close when clicking outside
  const clickHandler = (e) => {
    if (!container.contains(e.target) && !resultsList.contains(e.target)) {
      cleanup();
    }
  };
  setTimeout(() => document.addEventListener("mousedown", clickHandler), 10);

  resultsList.onclick = (e) => {
    const item = e.target.closest(".quick-add-result-item");
    if (item) {
      selectPokemon(item.dataset.name);
    }
  };
}

async function openTeamEditModal(index) {
  const currentTeam =
    state.activeTeam === "user" ? state.team : state.rivalTeam;
  const member = currentTeam[index];
  if (!member) return;

  // Initial Data Migration (if needed)
  if (!member.ivs)
    member.ivs = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
  if (!member.evs)
    member.evs = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };

  // Migrate moves to objects if they are strings
  member.moves = member.moves.map((m) => {
    if (typeof m === "string")
      return { name: m, power: null, type: null, acc: null, cat: null };
    if (!m) return null;
    return m;
  });

  const modal = $("#teamEditModal");
  const modalContainer = modal.querySelector(".poke-modal");
  const title = $("#teamEditTitle");
  const sprite = $("#teamEditSprite");
  const formSel = $("#teamForm");
  const closeBtn = $("#closeTeamEdit");
  const saveBtn = $("#saveTeamMember");

  // Show modal instantly with loading skeleton overlay
  let overlay = modal.querySelector(".modal-loading-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.className = "modal-loading-overlay active";
    overlay.innerHTML = `<div class="modal-spinner"></div><div class="modal-loading-text">${I18n.t("common.loading") || "Cargando..."}</div>`;
    modalContainer.appendChild(overlay);
  } else {
    overlay.classList.add("active");
  }

  if (!modal.open) {
    modal.showModal();
  }
  
  // Force translation of modal content to ensure labels are correct
  if (window.I18n) I18n.translateElement(modalContainer);

  try {
    // 1. Fetch Basic Data in parallel
    const pokemonData = await getPokemon(member.name);
    const speciesData = await getSpecies(pokemonData.species.name);
    let d = pokemonData;
    const sp = speciesData;

  // Store references to our dropdown instances to get values later
  const dropdowns = {
    item: null,
    moves: [],
    ability: null,
    nature: null,
  };

  const statsOrder = ["hp", "atk", "def", "spa", "spd", "spe"];

  // Helper to apply styles
  const applyTypeStyles = (data) => {
    const tps = data.types
      .sort((a, b) => a.slot - b.slot)
      .map((t) => t.type.name);
    modalContainer.className = "poke-modal team-edit-modal";
    modalContainer.classList.add(
      tps.length > 1 ? "bg-2" : "bg-1",
      `type-${tps[0]}`,
    );
    const [t1, t2] = tps;
    modalContainer.style.setProperty(
      "--tc1",
      `var(--tc-${t1}, var(--c-surface))`,
    );
    if (tps.length === 2) {
      modalContainer.classList.add("dual");
      modalContainer.style.setProperty(
        "--tc2",
        `var(--tc-${t2}, var(--c-surface))`,
      );
    } else {
      modalContainer.classList.remove("dual");
      modalContainer.style.removeProperty("--tc2");
    }
  };

  // Helper to re-render summary (Left Panel)
  const updateSummary = async () => {
    const summaryBox = $("#teamEditSummary");
    if (!summaryBox) return;

    const level = $("#teamLevel").value;
    const itemVal = $("#teamItemControl input")?.getAttribute("data-value");
    const abilityVal = $("#teamAbilityControl input")?.getAttribute(
      "data-value",
    );
    const natureVal = $("#teamNatureControl input")?.getAttribute("data-value");

    // Get moves from inputs
    const currentMoves = [1, 2, 3, 4]
      .map((i) => {
        const val = $(`#teamMove${i}Control input`)?.getAttribute("data-value");
        return val ? { name: val } : null;
      })
      .filter(Boolean);

    // Fetch PP and type for moves from the API/cache
    const moveDetails = await Promise.all(
      currentMoves.map(async (m) => {
        try {
          let pp = "--";
          let type = "normal";

          // Check moveMetaMap cache first
          if (window.moveMetaMap && window.moveMetaMap[m.name]) {
            pp = window.moveMetaMap[m.name].pp || "--";
            type = window.moveMetaMap[m.name].type || "normal";
          }

          // If we still need PP or type, fetch from API
          if (pp === "--" || type === "normal") {
            try {
              const data = await window.fetchCached(
                `${CONSTANTS.API_URL}/move/${m.name}`,
              );
              pp = data.pp || pp;
              type = (data.type && data.type.name) || type;
              // Update cache
              if (!window.moveMetaMap[m.name]) window.moveMetaMap[m.name] = {};
              window.moveMetaMap[m.name].pp = pp;
              window.moveMetaMap[m.name].type = type;
            } catch (e) {}
          }

          return { name: m.name, pp, type };
        } catch {
          return { name: m.name, pp: "--", type: "normal" };
        }
      }),
    );

    let html = `
        <div class="team-summary-box">
           <div class="ts-row"><strong>Lv. ${level}</strong></div>
           <div class="ts-row">
              ${
                itemVal
                  ? `<img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${itemVal}.png" class="ts-icon" onerror="this.style.display='none'"> <span>${toTitle(
                      itemVal,
                    )}</span>`
                  : `<span class="text-muted">${I18n.t("common.no_item")}</span>`
              }
           </div>
           
           <div class="ts-row" style="margin-top:4px;">
              ${
                abilityVal
                  ? `<span><small>${I18n.t(
                      "modal.ability",
                    )}:</small> <strong>${toTitle(abilityVal)}</strong></span>`
                  : ""
              }
           </div>
           <div class="ts-row">
              ${(() => {
                if (!natureVal) return "";
                let label = toTitle(natureVal);
                // Find nature details
                if (window.allNatures) {
                  const n = window.allNatures.find((x) => x.name === natureVal);
                  if (n) {
                    // Localized name
                    const loc = n.names.find(
                      (x) => x.language.name === I18n.currentLang,
                    );
                    if (loc) label = loc.name;

                    // Stats
                    if (
                      n.increased_stat &&
                      n.decreased_stat &&
                      n.increased_stat.name !== n.decreased_stat.name
                    ) {
                      const up = I18n.t("stats." + n.increased_stat.name);
                      const down = I18n.t("stats." + n.decreased_stat.name);
                      const upShort = up.substring(0, 3);
                      const downShort = down.substring(0, 3);
                      label += ` <span style="font-size:0.75rem; opacity:0.8">(+${upShort} -${downShort})</span>`;
                    }
                  }
                }
                return `<span><small>${I18n.t(
                  "modal.nature",
                )}:</small> <strong>${label}</strong></span>`;
              })()}
           </div>

           <div class="ts-moves">
      `;

    if (moveDetails.length === 0) {
      html += `<div class="ts-move-empty">${I18n.t("common.no_moves")}</div>`;
    } else {
      moveDetails.forEach((m) => {
        html += `
                <div class="ts-move-row">
                    <div class="d-flex align-items-center gap-1">
                        ${svgType(m.type)} <span>${toTitle(m.name)}</span>
                    </div>
                    <span class="ts-pp">${m.pp}/${m.pp}</span>
                </div>
              `;
      });
    }

    html += `</div></div>`;
    summaryBox.innerHTML = html;
  };

    // Apply initial styles
    applyTypeStyles(d);

    let displayName = toTitle(d.name);
    title.textContent = `${I18n.t("modal.edit_title")} ${displayName}`;
    
    // Hide overlay once basic data is loaded and styles are applied
    if (overlay) overlay.classList.remove("active");

  // 2. Setup UI (Sprite & Form)
  sprite.dataset.id = d.name; // For sync with updateSpriteDisplay
  sprite.src =
    chooseSprite(d, {
      shiny: state.gridShiny,
      gender: member.gender || "auto",
    }) || "";
  setupFormSelect(formSel, sp, member);

  // 3. Helper to enforce form-specific items (e.g. Mega Stones)
  const checkEnforceFormItem = (currentD) => {
    let requiredItem = null;
    let lockItem = false;
    const formName = currentD.name;
    const speciesName = currentD.species.name;

    if (formName.includes("mega")) {
      // Rayquaza doesn't need a mega stone
      if (speciesName === "rayquaza") return false;

      let baseName = speciesName;
      let variant = "";
      const parts = formName.split("mega");
      if (parts.length > 1) {
        const after = parts[1].replace(/^-/, "").replace(/_/g, "");
        if (after) variant = "-" + after;
      }

      const megaStoneMap = {
        blastoise: "blastoisinite",
        alakazam: "alakazite",
        mewtwo: "mewtwonite",
        houndoom: "houndoominite",
        sceptile: "sceptilite",
        sableye: "sablenite",
        mawile: "mawilite",
        manectric: "manectite",
        sharpedo: "sharpedonite",
        altaria: "altarianite",
        banette: "banettite",
        absol: "absolite",
        glalie: "glalitite",
        salamence: "salamencite",
        lopunny: "lopunnite",
        lucario: "lucarionite",
        abomasnow: "abomasite",
        gallade: "galladite",
        audino: "audinite",
        diancie: "diancite",
        pidgeot: "pidgeotite",
        aerodactyl: "aerodactylite",
        kangaskhan: "kangaskhanite",
        ampharos: "ampharosite",
        heracross: "heracrossite",
        camerupt: "cameruptite",
      };

      if (megaStoneMap[speciesName]) {
        requiredItem = megaStoneMap[speciesName] + variant;
      } else {
        requiredItem = `${baseName}ite${variant}`;
      }

      lockItem = true;
    } else if (formName.includes("primal")) {
      if (speciesName === "kyogre") requiredItem = "blue-orb";
      else if (speciesName === "groudon") requiredItem = "red-orb";
      lockItem = true;
    } else if (formName.includes("crowned")) {
      if (speciesName === "zacian") requiredItem = "rusted-sword";
      else if (speciesName === "zamazenta") requiredItem = "rusted-shield";
      lockItem = true;
    } else if (formName.includes("origin")) {
      if (speciesName === "giratina") requiredItem = "griseous-orb";
      else if (speciesName === "dialga") requiredItem = "adamant-crystal";
      else if (speciesName === "palkia") requiredItem = "lustrous-globe";
      lockItem = true;
    } else if (formName.includes("mask")) {
      if (formName.includes("wellspring")) requiredItem = "wellspring-mask";
      else if (formName.includes("hearthflame")) requiredItem = "hearthflame-mask";
      else if (formName.includes("cornerstone")) requiredItem = "cornerstone-mask";
      lockItem = true;
    }

    if (requiredItem) {
      member.item = requiredItem;
    }

    return lockItem;
  };

  // 4. Handle Form Change (Species/Form swap)
  formSel.onchange = async (e) => {
    const newName = e.target.value;
    if (newName !== member.name) {
      try {
        const newD = await getPokemon(newName);
        d = newD; // Update outer variable for stat calculations
        member.name = newName; // Important: update member name immediately so dropdown logic knows the current form
        sprite.dataset.id = d.name;
        sprite.src =
          chooseSprite(d, {
            shiny: state.gridShiny,
            gender: member.gender || "auto",
          }) ||
          d.sprites?.front_default ||
          fallbackArt(d) ||
          CONSTANTS.FALLBACK_IMAGE;

        // Update name in modal title
        title.textContent = `${I18n.t("modal.edit_title")} ${toTitle(d.name)}`;

        applyTypeStyles(d);

        const lockItem = checkEnforceFormItem(d);

        // If not locked (e.g. going back to base form) but we previously held a required item like a mega stone, clear it.
        if (
          !lockItem &&
          member.item &&
          (member.item.endsWith("ite") ||
            member.item.endsWith("ite-x") ||
            member.item.endsWith("ite-y"))
        ) {
          member.item = "";
        }

        await initDropdowns(d); // Re-init moves & items for new form

        // If we locked the item, disable the input. If not, make sure it is enabled.
        const inputEl = $("#teamItemControl input");
        if (inputEl) {
          if (lockItem) {
            if (dropdowns.item && member.item) {
              dropdowns.item.setValue(member.item);
            }
            inputEl.disabled = true;
            inputEl.style.opacity = "0.7";
            inputEl.style.cursor = "not-allowed";
          } else {
            inputEl.disabled = false;
            inputEl.style.opacity = "";
            inputEl.style.cursor = "";
          }
        }

        renderStatRows(d); // Refresh table rows with new base stats
        updateModalStats(); // Recalculate based on new base stats
        updateSummary(); // Refresh left panel summary
      } catch (err) {
        console.error("Error in form change:", err);
      }
    }
  };

  $("#teamLevel").value = member.level;

  // Helper logic for live stat calc in modal
  // We need bidirectional logic.
  // 1. When opening modal (or changing IV/Level/Nature), update Stat Input from current EVs.
  // 2. When user edits Stat Input, reverse calculate EVs and update them.

  $("#teamLevel").oninput = () => {
    updateSummary();
    // updateModalStats(); // Base stats don't change with level
  };

  // --- Initialize Custom Dropdowns ---

  // A. Items
  let itemNames = [];
  try {
    itemNames = await loadItems();
  } catch (e) {
    itemNames = [];
  }
  // Create options
  const recommendedItems = filterItemsForPokemon(d, itemNames);
  const recommendedNames = new Set(recommendedItems.map((i) => i.name));

  // Category Mappings
  const categoryMap = {
    berries: I18n.t("items.cat_berries") || "Bayas",
    healing: I18n.t("items.cat_medicine") || "Medicinas",
    "status-cures": I18n.t("items.cat_medicine") || "Medicinas",
    revival: I18n.t("items.cat_medicine") || "Medicinas",
    "pp-recovery": I18n.t("items.cat_medicine") || "Medicinas",
    vitamins: I18n.t("items.cat_medicine") || "Medicinas",
    "nature-mints": I18n.t("items.cat_medicine") || "Medicinas",
    "stat-boosts": I18n.t("items.cat_medicine") || "Medicinas",
    "standard-balls": I18n.t("items.cat_pokeballs") || "Poké Balls",
    "special-balls": I18n.t("items.cat_pokeballs") || "Poké Balls",
    "apricorn-balls": I18n.t("items.cat_pokeballs") || "Poké Balls",
    evolution: I18n.t("items.cat_evolution") || "Evolución",
    "mega-stones": I18n.t("items.cat_mega_stones") || "Mega Piedras",
    "z-crystals": I18n.t("items.cat_z_crystals") || "Cristales Z",
    plates: I18n.t("items.cat_plates") || "Tablas",
    "species-specific": I18n.t("items.cat_held_items") || "Objetos Equipables",
    "held-items": I18n.t("items.cat_held_items") || "Objetos Equipables",
  };

  const battleItemCats = [
    "choice",
    "effort-training",
    "bad-held-items",
    "training",
    "type-enhancement",
    "jewels",
    "in-a-pinch",
    "picky-healing",
    "type-protection",
  ];
  battleItemCats.forEach(
    (cat) =>
      (categoryMap[cat] = I18n.t("items.cat_battle") || "Objetos de Combate"),
  );

  // Build Grouped Options
  const groupedOptions = [];

  // 1. Recommended Group
  if (recommendedItems.length > 0) {
    const itemDict = localDicts["item"] || (await fetchI18nDict("item"));
    const langCode = I18n.currentLang || "es";

    const locRecommended = recommendedItems.map((i) => {
      let label = toTitle(i.name);
      if (itemDict && itemDict[i.name]) {
        label = itemDict[i.name][langCode] || itemDict[i.name]["en"] || label;
      }
      return { value: i.name, label };
    });
    locRecommended.sort((a, b) => a.label.localeCompare(b.label));

    groupedOptions.push({
      value: "header_rec",
      label: I18n.t("common.recommended") || "Recomendados",
      isHeader: true,
    });
    groupedOptions.push(...locRecommended);
  }

  /**
   * Helper to determine if an item should be visible AT ALL for a pokemon.
   * Prevents Abomasnowite appearing for Charizard.
   */
  function isItemPermitted(item, d) {
    if (!d || !d.species) return true;
    const itemName = item.name.toLowerCase();
    const speciesName = d.species.name.toLowerCase();
    const category = item.category;

    // 0. Manual Signature Map Check (Hard-coded overrides)
    if (SIGNATURE_ITEM_MAP[itemName]) {
      return (
        SIGNATURE_ITEM_MAP[itemName].includes(speciesName) ||
        SIGNATURE_ITEM_MAP[itemName].includes(d.name.toLowerCase())
      );
    }

    // 1. API-driven "wild held" check (Species-specific items from API)
    if (item.heldBy && item.heldBy.length > 0) {
      if (
        item.heldBy.includes(d.name.toLowerCase()) ||
        item.heldBy.includes(speciesName)
      ) {
        return true;
      }
      return false;
    }

    // 2. Strict Category Logic (Mega Stones, Forms)
    if (category === "mega-stones" || itemName.endsWith("-ite")) {
      const normSpecies = speciesName
        .replace("nidoran-m", "nidoran")
        .replace("nidoran-f", "nidoran");

      const megaStoneMap = {
        blastoise: "blastoisinite",
        alakazam: "alakazite",
        mewtwo: "mewtwonite",
        houndoom: "houndoominite",
        sceptile: "sceptilite",
        sableye: "sablenite",
        mawile: "mawilite",
        manectric: "manectite",
        sharpedo: "sharpedonite",
        altaria: "altarianite",
        banette: "banettite",
        absol: "absolite",
        glalie: "glalitite",
        salamence: "salamencite",
        lopunny: "lopunnite",
        lucario: "lucarionite",
        abomasnow: "abomasite",
        gallade: "galladite",
        audino: "audinite",
        diancie: "diancite",
        pidgeot: "pidgeotite",
        aerodactyl: "aerodactylite",
        kangaskhan: "kangaskhanite",
        ampharos: "ampharosite",
        heracross: "heracrossite",
        camerupt: "cameruptite",
      };

      if (
        megaStoneMap[normSpecies] &&
        itemName.startsWith(megaStoneMap[normSpecies])
      ) {
        return true;
      }
      return itemName.includes(normSpecies);
    }

    if (category === "memories" || itemName.endsWith("-memory"))
      return speciesName === "silvally";
    if (category === "drives" || itemName.endsWith("-drive"))
      return speciesName === "genesect";
    if (category === "species-specific" || itemName.endsWith("-mask")) {
      if (itemName.endsWith("-mask")) return speciesName === "ogerpon";

      // Generic check for species-specific category items
      return itemName.includes(speciesName.replace("-m", "").replace("-f", ""));
    }

    // 3. Z-Crystals (Handled via MAP for signature ones, generic ones match any)
    if (category === "z-crystals" || itemName.endsWith("-z")) {
      // Signature ones were already handled by SIGNATURE_ITEM_MAP at the start
      // If it's a generic one like 'firium-z', we allow it.
      return true;
    }

    return true;
  }

  // 2. All Items by Category
  const remainingItems = itemNames.filter(
    (i) => !recommendedNames.has(i.name) && isItemPermitted(i, d),
  );
  const itemsByGroup = {};

  for (const i of remainingItems) {
    const group =
      categoryMap[i.category] || I18n.t("items.cat_others") || "Otros";
    if (!itemsByGroup[group]) itemsByGroup[group] = [];
    itemsByGroup[group].push(i);
  }

  // Define Group Order (Categorized by UI relevance)
  const groupOrder = [
    categoryMap["berries"],
    categoryMap["held-items"],
    I18n.t("items.cat_battle") || "Objetos de Combate",
    categoryMap["mega-stones"],
    categoryMap["z-crystals"],
    categoryMap["plates"],
    categoryMap["healing"],
    categoryMap["standard-balls"],
    categoryMap["evolution"],
    I18n.t("items.cat_others") || "Otros",
  ];

  const itemDict = localDicts["item"] || (await fetchI18nDict("item"));
  const langCode = I18n.currentLang || "es";

  for (const groupLabel of groupOrder) {
    const items = itemsByGroup[groupLabel];
    if (items && items.length > 0) {
      groupedOptions.push({
        value: `header_${groupLabel}`,
        label: groupLabel,
        isHeader: true,
      });

      const localized = items.map((i) => {
        let label = toTitle(i.name);
        if (itemDict && itemDict[i.name]) {
          label = itemDict[i.name][langCode] || itemDict[i.name]["en"] || label;
        }
        return { value: i.name, label };
      });

      localized.sort((a, b) => a.label.localeCompare(b.label));
      groupedOptions.push(...localized);
    }
  }

  dropdowns.item = setupCustomDropdown({
    container: $("#teamItemControl"),
    options: groupedOptions,
    currentValue: member.item,
    placeholder: I18n.t("common.no_item"),
    renderOption: (opt) => {
      if (opt.isHeader)
        return `<div class="dropdown-header">${opt.label}</div>`;
      const apiIcon = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${opt.value}.png`;
      return `<img src="${apiIcon}" class="item-icon-small" onerror="this.style.display='none'">
              <span>${opt.label}</span>`;
    },
    onSelect: updateSummary,
  });

  // C. Abilities
  // Fetch only if needed; PokeAPI includes them in 'd' but names are just references.
  // Using Promise.all here is fine but we must ensure 'd' is the source.
  const abilities = await Promise.all(
    d.abilities.map(async (a) => {
      const locName = await getLocalizedName(a.ability.url, "ability");
      return {
        value: a.ability.name,
        label:
          locName + (a.is_hidden ? ` (${I18n.t("modal.hidden_ability")})` : ""),
      };
    }),
  );

  dropdowns.ability = setupCustomDropdown({
    container: $("#teamAbilityControl"),
    options: abilities,
    currentValue: member.ability, // Might be null
    placeholder: I18n.t("modal.ability"),
    onSelect: updateSummary,
  });

  // D. Natures
  if (!window.allNatures) {
    try {
      const res = await window.fetchCached(
        `${CONSTANTS.API_URL}/nature?limit=100`,
      );
      // Fetch details for all (parallel)
      const details = await Promise.all(
        res.results.map((n) => window.fetchCached(n.url)),
      );
      window.allNatures = details;
    } catch (e) {
      window.allNatures = [];
    }
  }

  const natureOptions = window.allNatures
    .map((n) => {
      const loc = n.names.find((x) => x.language.name === I18n.currentLang);
      return { value: n.name, label: loc ? loc.name : toTitle(n.name) };
    })
    .sort((a, b) => a.label.localeCompare(b.label));

  dropdowns.nature = setupCustomDropdown({
    container: $("#teamNatureControl"),
    options: natureOptions,
    currentValue: member.nature,
    placeholder: I18n.t("modal.nature"),
    onSelect: () => {
      updateSummary();
      updateModalStats();
    },
  });

  // B. Moves
  const initDropdowns = async (pokemonData) => {
    let moves = [];
    try {
      moves = await getPokemonLearnset(pokemonData);
    } catch (e) {
      moves = pokemonData.moves
        .map((m) => ({
          name: m.move.name,
          type: "normal",
          category: "status",
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
    }

    const moveOptions = await Promise.all(
      moves.map(async (m) => {
        const locName = await getLocalizedName(
          `${CONSTANTS.API_URL}/move/${m.name}`,
          "move",
        );
        return {
          value: m.name,
          label: locName,
          type: m.type,
          category: m.category,
        };
      }),
    );

    // Add "No move" option at top
    const fullOptions = [
      { value: "", label: I18n.t("modal.no_move"), type: "normal" },
      ...moveOptions,
    ];

    [1, 2, 3, 4].forEach((i) => {
      const currentMoveStub = member.moves[i - 1]; // This is now an object or null
      const currentMoveName = currentMoveStub ? currentMoveStub.name : null;

      // Update display fields (New badges/boxes)
      const updateMoveStats = (index, m) => {
        const powerEl = $(`#move${index}_power_val`);
        const pwrIcon = $(`#move${index}_power_icon`);
        const typeEl = $(`#move${index}_type_badge`);
        const accEl = $(`#move${index}_acc_val`);
        const accIcon = $(`#move${index}_acc_icon`);
        const catEl = $(`#move${index}_cat_badge`);

        if (powerEl) {
          powerEl.textContent = m ? (m.power || "—") : "—";
          if (pwrIcon) pwrIcon.innerHTML = "💥";
        }
        
        if (accEl) {
          accEl.textContent = m ? (m.accuracy || "—") : "—";
          if (accIcon) accIcon.innerHTML = "🎯";
        }
        
        if (typeEl) {
          const type = m ? (m.type.name || m.type) : "normal";
          typeEl.className = `move-type-badge type-${type}`;
          typeEl.innerHTML = `${svgType(type)}<span data-i18n="types.${type}">${I18n.t(`types.${type}`) || toTitle(type)}</span>`;
        }

        if (catEl) {
          const cat = m ? (m.damage_class?.name || m.category) : "status";
          catEl.className = `move-cat-badge ${cat}`;
          
          let iconHtml = "🛡️";
          if (cat === "physical") iconHtml = "⚔️";
          if (cat === "special") iconHtml = "✨";
          
          const iconSpan = catEl.querySelector(".cat-icon");
          if (iconSpan) {
            iconSpan.innerHTML = iconHtml;
            iconSpan.style.fontStyle = "normal";
          }

          const catSpan = catEl.querySelector(".cat-text");
          if (catSpan) {
            const translationKey = `modal.${cat.toLowerCase()}`;
            catSpan.textContent = I18n.t(translationKey) || toTitle(cat);
          }
        }
      };

      // Fill secondary inputs if data exists
      if (currentMoveStub && currentMoveStub.name) {
        // Always fetch fresh data to ensure accuracy
        window
          .fetchCached(`${CONSTANTS.API_URL}/move/${currentMoveStub.name}`)
          .then((m) => {
             updateMoveStats(i, m);
          })
          .catch((e) => {
            // Fallback to stored data if fetch fails
            updateMoveStats(i, currentMoveStub);
          });
      } else {
        // Clear inputs
        updateMoveStats(i, null);
      }

      dropdowns.moves[i - 1] = setupCustomDropdown({
        container: $(`#teamMove${i}Control`),
        options: fullOptions,
        currentValue: currentMoveName,
        placeholder: I18n.t("common.search_placeholder"),
        filterOption: (opt) => {
          if (!opt.value) return true; // keep empty
          // check if opt.value is selected in any other move slot
          for (let j = 1; j <= 4; j++) {
            if (j === i) continue;
            const otherEl = $(`#teamMove${j}Control input`);
            if (otherEl && otherEl.getAttribute("data-value") === opt.value)
              return false;
          }
          return true;
        },
        renderOption: (opt) => {
          if (!opt.value) return `<span>${opt.label}</span>`;
          return `${svgType(opt.type)} <span>${opt.label}</span>`;
        },
        onSelect: async (val) => {
          // Auto-fill logic
          if (val) {
            try {
              const m = await window.fetchCached(
                `${CONSTANTS.API_URL}/move/${val}`,
              );
              updateMoveStats(i, m);
            } catch (e) {}
          } else {
            updateMoveStats(i, null);
          }
          updateSummary();
        },
      });
    });
  };

  // Run initDropdowns safely
  const initialLock = checkEnforceFormItem(d);
  initDropdowns(d)
    .then(() => {
      const inputEl = $("#teamItemControl input");
      if (inputEl) {
        if (initialLock && dropdowns.item) {
          if (member.item) {
            dropdowns.item.setValue(member.item);
          }
          inputEl.disabled = true;
          inputEl.style.opacity = "0.7";
          inputEl.style.cursor = "not-allowed";
        } else {
          inputEl.disabled = false;
          inputEl.style.opacity = "";
          inputEl.style.cursor = "";
        }
      }
      updateSummary();
    })
    .catch((e) => {});
  modal.showModal();

    saveBtn.onclick = () => {
      // ... (rest of save logic)
      member.name = $("#teamForm").value;
      member.level = Number($("#teamLevel").value);
      const itemVal = $("#teamItemControl input").getAttribute("data-value");
      member.item = itemVal || null;
      const abilityVal = $("#teamAbilityControl input").getAttribute("data-value");
      member.ability = abilityVal || null;
      const natureVal = $("#teamNatureControl input").getAttribute("data-value");
      member.nature = natureVal || null;
      member.moves = [1, 2, 3, 4].map((i) => {
        const val = $(`#teamMove${i}Control input`).getAttribute("data-value");
        if (!val) return null;
        
        // Extract values from the display badges/spans
        const extractNum = (id) => {
          const txt = $(id)?.textContent || "";
          return parseInt(txt.replace(/\D/g, "")) || 0;
        };

        return {
          name: val,
          power: extractNum(`#move${i}_power_val`),
          type: $(`#move${i}_type_badge`).className.split("type-")[1] || "normal",
          accuracy: extractNum(`#move${i}_acc_val`) || 100,
          category: $(`#move${i}_cat_badge`).className.split(" ")[1] || "status",
        };
      });
      ["hp", "atk", "def", "spa", "spd", "spe"].forEach((s) => {
        member.ivs[s] = Number($(`#iv_${s}`).value) || 0;
        member.evs[s] = Number($(`#ev_${s}`).value) || 0;
      });
      updateTeamPanel();
      saveSettings();
      modal.close();
    };

    closeBtn.onclick = () => modal.close();

    // 4. Handle Stats (EVs/IVs)
    const statsBody = $("#editStatsBody");
    const evRemainingEl = $("#evRemaining");

    const updateModalStats = () => {
      if (!d) return;
      const level = Number($("input#teamLevel").value);
      const natureVal = $("#teamNatureControl input").getAttribute("data-value");

      let totalEVs = 0;
      const currentEVs = {};
      const currentIVs = {};

      ["hp", "atk", "def", "spa", "spd", "spe"].forEach((s) => {
        const evVal = Number($(`#ev_${s}`).value) || 0;
        const ivVal = Number($(`#iv_${s}`).value) || 0;
        currentEVs[s] = evVal;
        currentIVs[s] = ivVal;
        totalEVs += evVal;
      });

      if (totalEVs > 510) {
        evRemainingEl.classList.add("warning");
      } else {
        evRemainingEl.classList.remove("warning");
      }
      evRemainingEl.textContent = 510 - totalEVs;

      ["hp", "atk", "def", "spa", "spd", "spe"].forEach((s, idx) => {
        const base = d.stats[idx].base_stat;
        const natureMod = getNatureModifier(natureVal, STAT_MAP_REV[s]);
        const total = calculateStat(
          base,
          currentIVs[s],
          currentEVs[s],
          level,
          natureMod,
          s === "hp",
        );
        $(`#total_${s}`).textContent = total;
        const bar = $(`#bar_${s}`);
        const limit = s === "hp" ? 714 : 526;
        const percent = Math.min(100, (total / limit) * 100);
        bar.style.width = `${percent}%`;
        bar.className = "stat-bar";
        if (percent > 70) bar.classList.add("bg-success");
        else if (percent > 35) bar.classList.add("bg-warning");
        else bar.classList.add("bg-danger");
      });

      updateSummary();
    };

    const renderStatRows = (d) => {
      if (!statsBody) return;
      statsBody.innerHTML = d.stats
        .map((st, idx) => {
          const key = statsOrder[idx];
          const localizedStatName =
            I18n.t(`stats.${st.stat.name}`) || toTitle(st.stat.name);
          return `
          <tr>
            <td><span class="stat-badge">${localizedStatName}</span></td>
            <td class="text-center"><strong>${st.base_stat}</strong></td>
            <td><input type="number" id="iv_${key}" class="stat-input" data-stat="${key}" data-type="iv" value="${member.ivs[key]}" min="0" max="31" autocomplete="off" aria-label="${localizedStatName} IV"></td>
            <td><input type="number" id="ev_${key}" class="stat-input" data-stat="${key}" data-type="ev" value="${member.evs[key]}" min="0" max="252" autocomplete="off" aria-label="${localizedStatName} EV"></td>
            <td class="text-center"><span id="total_${key}" class="stat-total">0</span></td>
          </tr>
          <tr style="border:none;">
            <td colspan="5" style="padding: 0 8px 8px !important;">
              <div class="stat-bar-container">
                <div id="bar_${key}" class="stat-bar" style="width: 0%"></div>
              </div>
            </td>
          </tr>`;
        })
        .join("");

      statsOrder.forEach((s) => {
        const ivIn = $(`#iv_${s}`);
        const evIn = $(`#ev_${s}`);
        if (ivIn) {
          ivIn.oninput = (e) => {
            if (e.target.value > 31) e.target.value = 31;
            if (e.target.value < 0) e.target.value = 0;
            updateModalStats();
          };
        }
        if (evIn) {
          evIn.oninput = (e) => {
            if (e.target.value > 252) e.target.value = 252;
            if (e.target.value < 0) e.target.value = 0;
            let currentTotal = 0;
            statsOrder.forEach((st) => {
              const val = Number($(`#ev_${st}`)?.value) || 0;
              currentTotal += val;
            });
            if (currentTotal > 510) {
              const otherTotal = currentTotal - (Number(e.target.value) || 0);
              e.target.value = Math.max(0, 510 - otherTotal);
            }
            updateModalStats();
          };
        }
      });
    };

    renderStatRows(d);
    updateModalStats();


    modal.onclick = (e) => {
      if (e.target === modal) modal.close();
    };

  } catch (err) {
    console.error("Error opening team edit modal:", err);
    const modal_element = $("#teamEditModal");
    if (modal_element) modal_element.showModal();
  }
}

// --- Helpers ---

function setupFormSelect(formSel, sp, member) {
  const defaultVarName = (sp.varieties || []).find(v => v.is_default)?.pokemon?.name || sp.name;
  const varieties = (sp.varieties || [])
    .map((v) => v.pokemon.name)
    .filter(vn => {
        if (vn === defaultVarName) return true;
        return !vn.includes("-male") && !vn.includes("-female");
    });

  const getFormLabel = (formName) => {
    if (formName === defaultVarName) return I18n.t("modal.form_base") || "Base";
    const suffix = formName.replace(sp.name, "").replace(/^-/, "");
    if (!suffix) return I18n.t("modal.form_base") || "Base";

    let displayForm = "";
    let displayReq = "";
    let baseName = toTitle(sp.name);

    // 1. MEGA EVOLUTIONS
    // Check for "-mega" OR just "mega" in suffix if it's a custom form like "scraftymegaz"
    if (formName.includes("mega")) {
      displayForm = "Mega";

      // Extract variant logic:
      // If "mega-z" -> variant "Z"
      // If "megaz" -> variant "Z"
      // If "mega-y" -> variant "Y"

      let variant = "";
      const parts = formName.split("mega");
      if (parts.length > 1) {
        // "absol-mega-z" -> ["absol-", "-z"]
        // "absolmegaz" -> ["absol", "z"]
        const after = parts[1].replace(/^-/, "").replace(/_/g, " ");
        if (after) variant = after.toUpperCase();
      }

      if (variant) displayForm += ` ${variant}`;
      displayReq = getFormRequirement(formName, sp.name);
    }
    // 2. GIGANTAMAX
    else if (formName.includes("-gmax") || formName.includes("gmax")) {
      displayForm = "Gigantamax";
      displayReq = getFormRequirement(formName, sp.name);
    }
    // 3. REGIONAL FORMS (Alola, Galar, Hisui, Paldea)
    else if (formName.includes("alola")) {
      displayForm = "Alola";
      displayReq = I18n.t("regions.names.alola") || "Alola";
    } else if (formName.includes("galar")) {
      displayForm = "Galar";
      displayReq = I18n.t("regions.names.galar") || "Galar";
    } else if (formName.includes("hisui")) {
      displayForm = "Hisui";
      displayReq = I18n.t("regions.names.hisui") || "Hisui";
    } else if (formName.includes("paldea")) {
      displayForm = "Paldea";
      displayReq = I18n.t("regions.names.paldea") || "Paldea";
    }
    // 4. GENERIC FALLBACK
    else {
      displayForm = toTitle(suffix.replace(/-/g, " "));
      displayReq = getFormRequirement(formName, sp.name);
    }

    // Combine with Diamond Separator if requirement exists
    if (displayReq) {
      return `${displayForm} ◆ ${displayReq}`;
    }

    return displayForm;
  };

  formSel.innerHTML = varieties
    .map((v) => {
      const isSelected = v === member.name ? "selected" : "";
      const label = getFormLabel(v);
      return `<option value="${v}" ${isSelected}>${label}</option>`;
    })
    .join("");

  formSel.onchange = async (e) => {
    const newName = e.target.value;
    const scrollPos = document.getElementById("modal").scrollTop;
    await openModal(newName, "", $("#shinyToggle").checked);
    document.getElementById("modal").scrollTop = scrollPos;
  };
}

async function createEvoMon(targetName, currentName, options = {}) {
  const { shiny, gender } = options;
  const pd = await getPokemon(targetName);
  const localizedName = toTitle(pd.name);

  const el = document.createElement("div");
  el.className = "evo-mon" + (targetName === currentName ? " active" : "");
  el.onclick = () => openModal(targetName, "", shiny);

  const sprite =
    chooseSprite(pd, { shiny, gender }) ||
    pd.sprites?.other?.["official-artwork"]?.front_default ||
    pd.sprites?.other?.home?.front_default ||
    pd.sprites?.front_default ||
    CONSTANTS.FALLBACK_IMAGE;

  el.innerHTML = `
    <img src="${sprite}" alt="${localizedName}" loading="lazy">
    <div class="evo-mon-name">${localizedName}</div>
  `;

  return el;
}


// --- Logic Helpers ---

async function loadItems() {
  if (state.items && state.items.length > 0) return state.items;

  // Blocklist keywords for non-held items to display
  // We want to exclude purely mechanical items but keep potential held items
  const junkKeywords = [
    "candy",
    "exp-",
    "shard",
    "fragment",
    "tera-",
    "tm-",
    "tr-",
    "hm-",
    "recipe",
    "curry",
    "berry-sweet",
    "clover-sweet",
    "flower-sweet",
    "love-sweet",
    "ribbon-sweet",
    "star-sweet",
    "strawberry-sweet",
    "fossil",
    "mail",
    "dynamax-candy",
    "max-honey",
    "sticker",
    "poster",
    "doll",
  ];

  // Helper filter function
  const isUsefulItem = (name) => {
    if (junkKeywords.some((k) => name.includes(k))) return false;
    if (name.startsWith("item-")) return false;
    // Exclude specific junk categories manually if needed, but name filter is usually enough for "useless" items
    return true;
  };

  try {
    // FETCH ALL ITEMS (Limit 10000 to get everything)
    const res = await window.fetchCached(
      `${CONSTANTS.API_URL}/item?limit=10000`,
    );
    const allItems = res.results || [];

    const itemRefs = [];

    // Process all items
    for (const i of allItems) {
      if (isUsefulItem(i.name)) {
        // We don't have category in the list result, but we can fetch it lazily or just rely on name/id
        // For the modal list, we might need category for grouping.
        // Fetching 1000 items details is too heavy.
        // Strategy: We only fetch details when clicking or for specific recommended items.
        // BUT `filterItemsForPokemon` needs category for some logic.
        // Compromise: We assign a default "unknown" category and rely on name matching for recommendations.
        // The previous logic verified category.
        // Let's rely on name matching primarily for the "Special/held" check.

        itemRefs.push({ name: i.name, url: i.url, category: "misc" });
      }
    }

    // We still want to identify "species-specific" items roughly.
    // We can't fetch details for all of them.
    // We'll trust the name matching in `filterItemsForPokemon`.

    state.items = itemRefs.sort((a, b) => a.name.localeCompare(b.name));
    return state.items;
  } catch (e) {
    console.error("Error loading items:", e);
    return [];
  }
}

function filterItemsForPokemon(d, items) {
  if (!d || !items) return items;

  const pokemonName = d.name.toLowerCase();
  const speciesName = d.species.name.toLowerCase();
  const pokemonTypes = d.types.map((t) => t.type.name);

  // Clean species name for matching (remove suffixes if needed, though usually strict matching is better)
  const cleanSpecies = speciesName.replace("-m", "").replace("-f", "");

  return items.filter((item) => {
    const itemName = item.name.toLowerCase();

    // 0. Manual Signature Map Check (Hard-coded overrides)
    if (SIGNATURE_ITEM_MAP[itemName]) {
      return (
        SIGNATURE_ITEM_MAP[itemName].includes(speciesName) ||
        SIGNATURE_ITEM_MAP[itemName].includes(pokemonName)
      );
    }

    // 0.5 NAME MATCHING (Fuzzy)
    // If item name contains the full species name, it's likely relevant (e.g. "Absolite" contains "Absol", "Blastoisinite" contains "Blastoise"?) -> Wait, "Absolite" does.
    // "Blastoisinite" contains "Blastoise". "Venusaurite" contains "Venusaur".
    // "Mewtwonite" contains "Mewtwo".
    // "Light Ball" does NOT contain "Pikachu".
    // "Thick Club" does NOT contain "Cubone".
    // So this catches mostly Mega Stones, Z-Crystals, and specific held items like "Latiasite".
    // Also "Ditto Quick Powder" (if named like that).

    // We check if item name includes the species name.
    if (itemName.includes(cleanSpecies)) {
      // Filter out "candy" or "doll" etc (already filtered in loadItems)
      return true;
    }

    // 1. General Battle Items (Staple Competitive Items)
    const staples = [
      "choice-band",
      "choice-specs",
      "choice-scarf",
      "life-orb",
      "focus-sash",
      "leftovers",
      "assault-vest",
      "expert-belt",
      "rocky-helmet",
      "eviolite",
      "focus-band",
      "muscle-band",
      "wise-glasses",
      "wide-lens",
      "zoom-lens",
      "air-balloon",
      "red-card",
      "eject-button",
      "destiny-knot",
      "heavy-duty-boots",
      "throat-spray",
      "loaded-dice",
      "utility-umbrella",
      "clear-amulet",
      "covert-cloak",
    ];
    if (staples.includes(itemName)) return true;

    // Special case for Black Sludge (Only for Poisons)
    if (itemName === "black-sludge") return pokemonTypes.includes("poison");

    // 2. Staple Berries
    if (["sitrus-berry", "lum-berry", "enigma-berry"].includes(itemName))
      return true;

    // 3. Mega Stones (Strict - redundant with name check but kept for safety)
    if (itemName.endsWith("-ite")) {
      const normSpecies = speciesName
        .replace("nidoran-m", "nidoran")
        .replace("nidoran-f", "nidoran");
      if (itemName.includes(normSpecies)) return true;
      return false;
    }

    if (itemName.endsWith("-memory")) return speciesName === "silvally";
    if (itemName.endsWith("-drive")) return speciesName === "genesect";
    if (itemName.endsWith("-mask")) return speciesName === "ogerpon";

    // 5. Type-enhancement items
    const typeEnhancers = {
      "black-belt": "fighting",
      "black-glasses": "dark",
      charcoal: "fire",
      "dragon-fang": "dragon",
      "hard-stone": "rock",
      magnet: "electric",
      "miracle-seed": "grass",
      "mystic-water": "water",
      "never-melt-ice": "ice",
      "poison-barb": "poison",
      "sharp-beak": "flying",
      "silk-scarf": "normal",
      "silver-powder": "bug",
      "soft-sand": "ground",
      "spell-tag": "ghost",
      "twisted-spoon": "psychic",
      "metal-coat": "steel",
      "pixie-plate": "fairy",
    };
    if (typeEnhancers[itemName])
      return pokemonTypes.includes(typeEnhancers[itemName]);

    // 6. Plates (Arceus or matching type)
    if (itemName.endsWith("-plate")) {
      if (speciesName === "arceus") return true;
      const plateTypeMap = {
        "flame-plate": "fire",
        "splash-plate": "water",
        "zap-plate": "electric",
        "meadow-plate": "grass",
        "icicle-plate": "ice",
        "fist-plate": "fighting",
        "toxic-plate": "poison",
        "earth-plate": "ground",
        "sky-plate": "flying",
        "mind-plate": "psychic",
        "insect-plate": "bug",
        "stone-plate": "rock",
        "spooky-plate": "ghost",
        "draco-plate": "dragon",
        "dread-plate": "dark",
        "iron-plate": "steel",
        "pixie-plate": "fairy",
      };
      if (plateTypeMap[itemName])
        return pokemonTypes.includes(plateTypeMap[itemName]);
    }

    // Default: NOT recommended
    return false;
  });
}

async function getPokemonLearnset(pokemonData) {
  // Enrichment of move data with Types and Categories.
  // We use the moveMetaMap for speed, but for accuracy we ensure the current pokemon's moves are fetched.
  if (!window.moveMetaMap) window.moveMetaMap = {};

  const moveList = pokemonData.moves.map(m => m.move);
  
  // To avoid hundreds of requests, we only fetch what we don't have.
  const unknownMoves = moveList.filter(m => !window.moveMetaMap[m.name]);
  
  if (unknownMoves.length > 0) {
    // Limit parallel fetches to batches to avoid overwhelming the browser/API
    const batchSize = 25;
    for (let i = 0; i < unknownMoves.length; i += batchSize) {
      const batch = unknownMoves.slice(i, i + batchSize);
      await Promise.all(batch.map(async (m) => {
        try {
          const d = await window.fetchCached(m.url);
          window.moveMetaMap[m.name] = {
            type: d.type.name,
            class: d.damage_class?.name || "status"
          };
        } catch (e) {
          window.moveMetaMap[m.name] = { type: "normal", class: "status" };
        }
      }));
    }
  }

  return moveList
    .map((m) => {
      const meta = window.moveMetaMap[m.name] || {};
      return {
        name: m.name,
        type: meta.type || "normal",
        category: meta.class || "status",
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

function setupCustomDropdown({
  container,
  options,
  onSelect,
  placeholder = "Seleccionar...",
  searchPlaceholder = "Buscar...",
  currentValue,
  renderOption,
  onSearch,
  filterOption,
}) {
  if (!container) return;
  container.innerHTML = "";

  // Create UI Structure
  const wrapper = document.createElement("div");
  wrapper.className = "custom-dropdown";

  const input = document.createElement("input");
  input.type = "text";
  input.className = "custom-dropdown-input";
  input.placeholder = placeholder;
  input.autocomplete = "off";
  if (container.id) {
    input.id = container.id.replace("Control", "Input");
  }

  const displayEl = document.createElement("div");
  displayEl.className = "custom-dropdown-display";
  displayEl.style.display = "none";

  const updateDisplay = (val, optObj) => {
    if (val && optObj && renderOption) {
      displayEl.innerHTML = renderOption(optObj);
      displayEl.style.display = "flex";
      input.classList.add("has-display");
    } else {
      displayEl.style.display = "none";
      input.classList.remove("has-display");
    }
  };

  // If we have a current value, set it (formatted)
  if (currentValue) {
    const matchedOpt = options.find((o) => o.value === currentValue);
    input.value =
      matchedOpt && matchedOpt.label ? matchedOpt.label : toTitle(currentValue);
    input.setAttribute("data-value", currentValue);
    updateDisplay(currentValue, matchedOpt);
  }

  const list = document.createElement("ul");
  list.className = "dropdown-options";

  wrapper.appendChild(input);
  wrapper.appendChild(displayEl);
  wrapper.appendChild(list);
  container.appendChild(wrapper);

  // State
  let filteredOptions = [...options];

  // Render List Function
  const renderList = () => {
    list.innerHTML = "";

    const activeOptions = filterOption
      ? filteredOptions.filter(filterOption)
      : filteredOptions;

    if (activeOptions.length === 0) {
      const p = document.createElement("div");
      p.className = "dropdown-no-results";
      p.textContent = "Sin resultados";
      list.appendChild(p);
      return;
    }

    // Limit rendering for performance
    const fragment = document.createDocumentFragment();
    const maxItems = 100;

    activeOptions.slice(0, maxItems).forEach((opt) => {
      const li = document.createElement("li");
      li.className = opt.isHeader ? "dropdown-header-item" : "dropdown-option";
      if (!opt.isHeader && opt.value === currentValue)
        li.classList.add("selected");

      // Use Custom Renderer if provided
      if (renderOption) {
        li.innerHTML = renderOption(opt);
        // Inject type color for hover border if available
        if (opt.type) {
          li.style.setProperty("--type-color", `var(--tc-${opt.type})`);
        }
      } else {
        li.textContent = opt.label;
      }

      if (!opt.isHeader) {
        li.onclick = () => {
          input.value = opt.label || toTitle(opt.value);
          input.setAttribute("data-value", opt.value);
          currentValue = opt.value;

          updateDisplay(opt.value, opt);

          list.classList.remove("show");
          if (onSelect) onSelect(opt.value);
        };
      }

      fragment.appendChild(li);
    });
    list.appendChild(fragment);
  };

  // Event Listeners
  input.onfocus = () => {
    displayEl.style.display = "none";
    input.classList.remove("has-display");
    renderList();
    list.classList.add("show");
  };

  input.onblur = () => {
    // Delay slightly to let selection clicks register before replacing input
    setTimeout(() => {
      const matchedOpt = options.find((o) => o.value === currentValue);
      updateDisplay(currentValue, matchedOpt);
    }, 150);
  };

  // Close on click outside
  const closeHandler = (e) => {
    if (!wrapper.contains(e.target)) {
      list.classList.remove("show");
    }
  };
  document.addEventListener("click", closeHandler);

  // Cleanup on remove (not strictly implemented but good practice)
  wrapper._cleanup = () => document.removeEventListener("click", closeHandler);

  input.oninput = () => {
    const q = input.value.toLowerCase();

    // Filter
    if (onSearch) {
      // If searching needs complex logic (e.g. searching types)
      filteredOptions = onSearch(options, q);
    } else {
      filteredOptions = options.filter((o) =>
        (o.label || o.value).toLowerCase().includes(q),
      );
    }

    list.classList.add("show");
    renderList();
  };

  // Initial Render (to populate list once)
  renderList();

  // Return handle to update value programmatically if needed
  return {
    setValue: (val) => {
      currentValue = val;
      const opt = options.find((o) => o.value === val);
      input.value = opt ? opt.label || toTitle(opt.value) : val;
      input.setAttribute("data-value", val);
      updateDisplay(val, opt);
    },
  };
}

async function preloadMoveMetadata() {
  const types = [
    "normal",
    "fire",
    "water",
    "electric",
    "grass",
    "ice",
    "fighting",
    "poison",
    "ground",
    "flying",
    "psychic",
    "bug",
    "rock",
    "ghost",
    "dragon",
    "dark",
    "steel",
    "fairy",
  ];
  const classes = ["physical", "special", "status"];

  if (!window.moveMetaMap) window.moveMetaMap = {}; // Ensure initialization

  const promises = [
    ...types.map(
      (t) =>
        window
          .fetchCached(`${CONSTANTS.API_URL}/type/${t}`)
          .then((r) => ({ kind: "type", name: t, moves: r.moves }))
          .catch(() => ({ kind: "type", name: t, moves: [] })), // Safe fail
    ),
    ...classes.map(
      (c) =>
        window
          .fetchCached(`${CONSTANTS.API_URL}/move-damage-class/${c}`)
          .then((r) => ({ kind: "class", name: c, moves: r.moves }))
          .catch(() => ({ kind: "class", name: c, moves: [] })), // Safe fail
    ),
  ];

  try {
    const results = await Promise.all(promises);
    results.forEach((res) => {
      res.moves.forEach((m) => {
        if (!window.moveMetaMap[m.name]) window.moveMetaMap[m.name] = {};
        if (res.kind === "type") window.moveMetaMap[m.name].type = res.name;
        if (res.kind === "class") window.moveMetaMap[m.name].class = res.name;
      });
    });
  } catch (e) {}
}

async function calculateWinRate() {
  const currentTeam =
    state.activeTeam === "user" ? state.team : state.rivalTeam;

  if (currentTeam.length === 0 || !state.showTeams) {
    if ($("#teamStats")) $("#teamStats").style.display = "none";
    // Clear the table so it doesn't show stale data when re-enabled
    if ($("#teamMembersBody")) $("#teamMembersBody").innerHTML = "";
    return;
  }
  if ($("#teamStats")) $("#teamStats").style.display = "";

  // Heuristic Calculation
  let totalScore = 0;

  for (const p of currentTeam) {
    let pScore = 0;
    const d = state.details.get(p.name);
    if (!d) return;

    // 1. BST Score (approx 600 is god tier)
    const bst = d.stats.reduce((a, b) => a + b.base_stat, 0);
    pScore += (bst / 600) * 300; // Up to 300 pts

    // 2. Level Score
    pScore += (p.level / 100) * 400; // Up to 400 pts

    // 3. Moves Score (25 pts per move)
    const moveCount = p.moves.filter(Boolean).length;
    pScore += moveCount * 25; // Up to 100 pts

    // 4. Item Score (50 pts if held)
    if (p.item) pScore += 50;

    // 5. Type Coverage (Simplified: Bonus for dual type)
    if (d.types.length > 1) pScore += 50;

    totalScore += pScore;
  }

  // Normalize to 0-100%
  const maxPossible = currentTeam.length * 900;
  const winRate = Math.min(99, Math.round((totalScore / maxPossible) * 100));

  // Also update the table stats (sum/avg)
  updateTeamStatsTable();
}

async function updateTeamStatsTable() {
  const membersBody = $("#teamMembersBody");
  if (!membersBody) return;
  membersBody.innerHTML = "";

  const stats = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0, bst: 0 };
  let count = 0;
  const currentTeam =
    state.activeTeam === "user" ? state.team : state.rivalTeam;
  const teamData = [];

  for (const p of currentTeam) {
    const d = state.details.get(p.name);

    const pStats = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0, bst: 0 };

    if (d) {
      const level = p.level || 50;
      const nature = p.nature || "hardy";

      const statsOrder = ["hp", "atk", "def", "spa", "spd", "spe"];
      statsOrder.forEach((s, idx) => {
        const base = d.stats[idx].base_stat;
        const natureMod = getNatureModifier(nature, STAT_MAP_REV[s]);
        const iv = p.ivs && p.ivs[s] !== undefined ? p.ivs[s] : 31;
        const ev = p.evs && p.evs[s] !== undefined ? p.evs[s] : 0;

        pStats[s] = calculateStat(base, iv, ev, level, natureMod, s === "hp");
      });

      pStats.bst =
        pStats.hp +
        pStats.atk +
        pStats.def +
        pStats.spa +
        pStats.spd +
        pStats.spe;

      // Add to teamData for Analysis
      teamData.push({
        pokemon: d,
        member: p,
        stats: pStats, // Now using Base Stats for any analytical purposes if needed
      });
    }

    stats.hp += pStats.hp;
    stats.atk += pStats.atk;
    stats.def += pStats.def;
    stats.spa += pStats.spa;
    stats.spd += pStats.spd;
    stats.spe += pStats.spe;
    stats.bst += pStats.bst;
    count++;

    // Render Row
    const row = document.createElement("tr");
    let initialName = d ? toTitle(d.name) : toTitle(p.name);
    const sprite = d ? d.sprites?.front_default || "" : "";

    const createStatCell = (val, type) => {
      // User requested absolute maximums for scaling: HP=714, Others=526
      let limit = 526;
      if (type === "hp") limit = 714;
      if (type === "bst") limit = 3344; // 714 + (526 * 5)

      const percent = limit > 0 ? Math.min(100, (val / limit) * 100) : 0;

      return `<td class="stat-cell">
          <div class="d-flex justify-content-between"><span>${val}</span></div>
          <div class="stat-bar-container">
            <div class="stat-bar ${type}-bar" style="width: ${percent}%"></div>
          </div>
        </td>`;
    };

    let html = `
        <td class="text-start">
            <div class="d-flex align-items-center gap-2">
                <img src="${sprite}" style="width:32px; height:32px; object-fit:contain;">
                <span class="fw-bold small team-stat-name">${initialName}</span>
            </div>
        </td>
      `;

    html += createStatCell(pStats.hp, "hp");
    html += createStatCell(pStats.atk, "atk");
    html += createStatCell(pStats.def, "def");
    html += createStatCell(pStats.spa, "spa");
    html += createStatCell(pStats.spd, "spd");
    html += createStatCell(pStats.spe, "spe");
    html += createStatCell(pStats.bst, "bst");

    row.innerHTML = html;
    membersBody.appendChild(row);
  }

  // Update Summary Rows in Footer
  const sumRow = $("#teamSum");
  const avgRow = $("#teamAvg");
  if (sumRow && avgRow) {
    const sumTds = sumRow.querySelectorAll("td");
    const avgTds = avgRow.querySelectorAll("td");
    const statKeys = ["hp", "atk", "def", "spa", "spd", "spe", "bst"];

    statKeys.forEach((key, idx) => {
      if (sumTds[idx]) sumTds[idx].textContent = stats[key];
      if (avgTds[idx] && count > 0) {
        avgTds[idx].textContent = Math.round(stats[key] / count);
      } else if (avgTds[idx]) {
        avgTds[idx].textContent = "-";
      }
    });
  }

  // Trigger Analysis
  renderTeamTypeAnalysis(teamData);
}

async function renderTeamTypeAnalysis(teamData) {
  const defDiv = $("#teamDefense");
  const offDiv = $("#teamOffense");
  if (!defDiv || !offDiv) return;

  // Defensive Analysis
  const defMults = {};
  TYPE_LIST.forEach((t) => (defMults[t] = 0)); // We'll count how many mons are weak/resists

  // Better approach: Calculate combined team vulnerability
  // For each type, how many mons are weak, how many are resistant
  const typeResults = {};
  TYPE_LIST.forEach(
    (t) => (typeResults[t] = { weak: 0, resist: 0, immune: 0 }),
  );

  teamData.forEach((item) => {
    const types = item.pokemon.types.map((t) => t.type.name);
    const multFrom = {};
    TYPE_LIST.forEach((t) => (multFrom[t] = 1));

    types.forEach((t) => {
      const info = state.typeInfo.get(t);
      if (!info) return;
      info.damage_relations.double_damage_from.forEach(
        (x) => (multFrom[x.name] *= 2),
      );
      info.damage_relations.half_damage_from.forEach(
        (x) => (multFrom[x.name] *= 0.5),
      );
      info.damage_relations.no_damage_from.forEach(
        (x) => (multFrom[x.name] *= 0),
      );
    });

    Object.entries(multFrom).forEach(([type, m]) => {
      if (m > 1) typeResults[type].weak++;
      else if (m === 0) typeResults[type].immune++;
      else if (m < 1) typeResults[type].resist++;
    });
  });

  defDiv.innerHTML = "";
  TYPE_LIST.forEach((t) => {
    const res = typeResults[t];
    const score = res.weak - res.resist - res.immune * 2;
    if (score > 0) {
      const label = I18n.t(`types.${t}`) || toTitle(t);
      defDiv.innerHTML += `
        <div class="analysis-badge type-${t}" title="${label} — Débil: ${res.weak}, Resist: ${
          res.resist
        }, Inmune: ${res.immune}">
          ${svgType(t)}
          <span class="analysis-type-name">${label}</span>
          <span class="mult mult-4">-${score}</span>
        </div>
      `;
    }
  });
  if (defDiv.innerHTML === "")
    defDiv.innerHTML =
      '<span class="text-muted small">Sin debilidades críticas</span>';

  // Offensive Analysis
  const coverage = new Set();
  const movePromises = [];

  teamData.forEach((item) => {
    // 1. Add Pokémon types as base coverage (STAB baseline)
    const pTypes = item.pokemon.types.map((t) => t.type.name);
    pTypes.forEach((t) => {
      const info = state.typeInfo.get(t);
      if (info) {
        info.damage_relations.double_damage_to.forEach((x) =>
          coverage.add(x.name),
        );
      }
    });

    // 2. Prepare move metadata fetching
    const moves = item.member.moves.filter(Boolean);
    moves.forEach((moveObj) => {
      const moveName = typeof moveObj === "string" ? moveObj : moveObj.name;

      // Use cached type if available in the object itself
      if (
        typeof moveObj === "object" &&
        moveObj.type &&
        moveObj.type !== "normal"
      ) {
        // If we have manual type override, use it!
        // Note: 'normal' check is heuristic; if user sets Normal, fine.
        // But usually we trust existing data.
        movePromises.push(
          Promise.resolve({ name: moveName, type: moveObj.type }),
        );
        return;
      }

      if (window.moveMetaMap && window.moveMetaMap[moveName]?.type) {
        movePromises.push(
          Promise.resolve({
            name: moveName,
            type: window.moveMetaMap[moveName].type,
          }),
        );
      } else {
        movePromises.push(
          window
            .fetchCached(`${CONSTANTS.API_URL}/move/${moveName}`)
            .then((d) => ({ name: moveName, type: d.type.name }))
            .catch(() => null),
        );
      }
    });
  });

  // 3. Process all moves in parallel
  const moveResults = await Promise.all(movePromises);
  moveResults.forEach((res) => {
    if (res && res.type) {
      const info = state.typeInfo.get(res.type);
      if (info) {
        info.damage_relations.double_damage_to.forEach((x) =>
          coverage.add(x.name),
        );
      }
    }
  });

  offDiv.innerHTML = "";
  TYPE_LIST.forEach((t) => {
    if (coverage.has(t)) {
      const label = I18n.t(`types.${t}`) || toTitle(t);
      offDiv.innerHTML += `
        <div class="analysis-badge type-${t}" title="${label}">
          ${svgType(t)}
          <span class="analysis-type-name">${label}</span>
          <span class="mult mult-0-5"><i data-lucide="check" style="width:14px;height:14px;"></i></span>
        </div>
      `;
    }
  });

  if (offDiv.innerHTML === "") {
    offDiv.innerHTML =
      '<span class="text-muted small">Sin cobertura ofensiva</span>';
  }
}

function syncModalIndex(baseName) {
  const openedName = state.lastOpenedName;
  if (!openedName) {
    $("#prevMon").disabled = true;
    $("#nextMon").disabled = true;
    return;
  }

  // If baseName was not provided (e.g. called from buildFilteredList after filter change),
  // try to extract it from lastOpenedName by looking for a matching base species in the list
  if (!baseName && openedName) {
    // Try to find the base species: look for the name before any form suffix
    const parts = openedName.split("-");
    for (let i = parts.length; i >= 1; i--) {
      const candidate = parts.slice(0, i).join("-");
      if (state.filteredNames.includes(candidate)) {
        baseName = candidate;
        break;
      }
    }
    // If still not found, try using the pokemon details cache to find the base species
    if (!baseName && state.details.has(openedName)) {
      const d = state.details.get(openedName);
      if (d && d.species && d.species.name) baseName = d.species.name;
    }
  }

  let idx = state.filteredNames.indexOf(openedName);
  // Fallback: if current form is not in list, try base species
  if (idx === -1 && baseName) {
    idx = state.filteredNames.indexOf(baseName);
  }

  // Calculate current suffix (form) to preserve it on navigation,
  // but ONLY when includeForms is ON (forms are individual entries in the list).
  // When includeForms is OFF, navigation should move between base species
  // without trying to apply form suffixes to unrelated Pokémon.
  let suffix = "";
  if (state.includeForms && baseName && openedName !== baseName && openedName.startsWith(baseName)) {
    suffix = openedName.slice(baseName.length);
  }

  $("#prevMon").disabled = idx <= 0;
  $("#nextMon").disabled = idx === -1 || idx >= state.filteredNames.length - 1;

  $("#prevMon").onclick = () => navigateModal(-1, baseName, suffix);
  $("#nextMon").onclick = () => navigateModal(1, baseName, suffix);
}
let isNavigating = false;
async function navigateModal(direction, baseName, preferredSuffix) {
  if (isNavigating) return;
  isNavigating = true;
  try {
    let idx = state.filteredNames.indexOf(state.lastOpenedName);

    if (idx === -1 && baseName) {
      idx = state.filteredNames.indexOf(baseName);
    }

    if (idx === -1) return; // Can't navigate if we don't know where we are

    const max = state.filteredNames.length;
    let nextIdx = idx + direction;

    // Preserve shiny state
    const isShiny = $("#shinyToggle").checked;

    // When includeForms is OFF, don't propagate form suffixes to avoid
    // unnecessary API calls for forms that don't exist on other species
    const suffix = state.includeForms ? preferredSuffix : "";

    // Try to find the next valid pokemon (limit attempts to avoid infinite loop)
    const maxAttempts = Math.min(10, max);
    let attempts = 0;
    while (nextIdx >= 0 && nextIdx < max && attempts < maxAttempts) {
      const nextName = state.filteredNames[nextIdx];
      try {
        await openModal(nextName, suffix, isShiny);
        return; // Success!
      } catch (e) {
        nextIdx += direction;
        attempts++;
      }
    }
  } finally {
    isNavigating = false;
  }
}

function updateFiltersCount() {
  const count =
    state.selectedTypes.size +
    (state.search ? 1 : 0) +
    (state.region !== "all" ? 1 : 0) +
    (state.generation !== "all" ? 1 : 0);
  const el = $("#filtersCount");
  if (el) el.textContent = count;
}

async function buildEvolutionUI(name) {
  const stageEl = $("#evoStage"),
    track = $("#evoTrack");
  stageEl.textContent = "";
  track.innerHTML = "Cargando…";

  // Get current modal state
  const isShiny = $("#shinyToggle").checked;
  const gender = $("#genderSelect").value;

  try {
    const pokemonData = await getPokemon(name);
    const sp = await getSpecies(pokemonData.species.name);

    const url = sp.evolution_chain?.url;
    if (!url) {
      track.textContent = "—";
      return;
    }
    const chainData = await getEvoChainByUrl(url);

    // Determine if we are in a morphological form context (Alola, Size, Style, Color)
    const formSuffixes = [
      "-alola", "-galar", "-hisui", "-paldea",
      "-sandy", "-trash", "-plant",
      "-east", "-west",
      "-summer", "-autumn", "-winter",
      "-small", "-large", "-super", "-average",
      "-yellow", "-orange", "-blue", "-white",
      "-antique", "-artisan", "-masterpiece",
      "-droopy", "-stretchy",
      "-family-of-three", "-three-segment",
      "-white-striped", "-own-tempo"
    ];
    let activeSuffix = formSuffixes.find((s) => name.endsWith(s)) || "";

    // If viewing an evolution that requires a specific parent form (e.g. Perrserker requires meowth-galar)
    if (!activeSuffix && EVO_REQUIREMENTS[name]?.requireParent) {
      const reqParent = EVO_REQUIREMENTS[name].requireParent;
      const parentName = Array.isArray(reqParent) ? reqParent[0] : reqParent;
      activeSuffix = formSuffixes.find((s) => parentName.endsWith(s)) || "";
    }

    // Suffix projection is now safe for all species (including Burmy/Mothim) 
    // because renderEvoBranch checks state.index before attempting a fetch.

    // Manual mapping for cross-suffix lines
    if (name === "sinistcha-masterpiece") activeSuffix = "-artisan";

    // Calculate depth for the stage display
    let { depth, totalStages } = calculateEvoDepth(chainData.chain, name);
    const isEvoTrans = /(?:-(mega|gmax|gigantamax|primal|eternamax|ultra))\b/.test(name);
    if (isEvoTrans && depth > 0) {
      depth += 1;
      totalStages = Math.max(totalStages, depth);
    }
    stageEl.textContent = I18n.t("modal.evolution_stage", depth, totalStages);

    track.innerHTML = "";
    const rootNodes = expandEvolutions([chainData.chain], null);
    
    // Create a horizontal container if there are multiple root branches (like Oricorio)
    const rootsContainer = document.createElement("div");
    rootsContainer.style.display = "flex";
    rootsContainer.style.gap = "2rem";
    rootsContainer.style.justifyContent = "center";
    rootsContainer.style.flexWrap = "wrap";
    
    for (const root of rootNodes) {
      const tree = await renderEvoBranch(root, {
        currentName: name,
        activeSuffix: activeSuffix,
        shiny: isShiny,
        gender: root.forcedGender || gender,
      }, null);
      rootsContainer.appendChild(tree);
    }
    track.appendChild(rootsContainer);
  } catch (e) {
    track.textContent = "—";
  }
}
const EVO_FORM_SPLITS = {
  // Regional variants and forms are now grouped by default to keep the chain clean.
  // The evolution UI contextually displays the active form if you are viewing it.
};

const EVO_REQUIREMENTS = {
  persian: { excludeParent: "meowth-galar" },
  perrserker: { requireParent: "meowth-galar" },
  sirfetchd: { requireParent: "farfetchd-galar" },
  cursola: { requireParent: "corsola-galar" },
  obstagoon: { requireParent: "linoone-galar" },
  runerigus: { requireParent: "yamask-galar" },
  cofagrigus: { excludeParent: "yamask-galar" },
  weavile: { excludeParent: "sneasel-hisui" },
  sneasler: { requireParent: "sneasel-hisui" },
  quagsire: { excludeParent: "wooper-paldea" },
  clodsire: { requireParent: "wooper-paldea" },
  overqwil: { requireParent: "qwilfish-hisui" },
  "mr-rime": { requireParent: "mr-mime-galar" },
  "basculegion-male": { requireParent: "basculin-white-striped" },
  "basculegion-female": { requireParent: "basculin-white-striped" },
  "lycanroc-dusk": { requireParent: "rockruff-own-tempo" }
};

function expandEvolutions(evolves_to, parentSpeciesToShow = null) {
  const expanded = [];
  for (const next of evolves_to) {
    if (EVO_REQUIREMENTS[next.species.name]) {
      const req = EVO_REQUIREMENTS[next.species.name];
      if (req.requireParent) {
        const reqList = Array.isArray(req.requireParent) ? req.requireParent : [req.requireParent];
        if (parentSpeciesToShow && !reqList.includes(parentSpeciesToShow)) continue;
      }
      if (req.excludeParent) {
        const exclList = Array.isArray(req.excludeParent) ? req.excludeParent : [req.excludeParent];
        if (parentSpeciesToShow && exclList.includes(parentSpeciesToShow)) continue;
      }
    }

    if (EVO_FORM_SPLITS[next.species.name]) {
      for (const item of EVO_FORM_SPLITS[next.species.name]) {
        const formName = typeof item === 'string' ? item : item.name;
        const forcedGender = typeof item === 'object' ? item.gender : null;

        if (EVO_REQUIREMENTS[formName]) {
          const req = EVO_REQUIREMENTS[formName];
          if (req.requireParent) {
            const reqList = Array.isArray(req.requireParent) ? req.requireParent : [req.requireParent];
            if (parentSpeciesToShow && !reqList.includes(parentSpeciesToShow)) continue;
          }
          if (req.excludeParent) {
            const exclList = Array.isArray(req.excludeParent) ? req.excludeParent : [req.excludeParent];
            if (parentSpeciesToShow && exclList.includes(parentSpeciesToShow)) continue;
          }
        }
        const clonedNode = JSON.parse(JSON.stringify(next));
        clonedNode.species.name = formName;
        clonedNode.isFormSplit = true;
        clonedNode.forcedGender = forcedGender;
        expanded.push(clonedNode);
      }
    } else {
      expanded.push(next);
    }
  }
  return expanded;
}

function calculateEvoDepth(node, targetName, currentDepth = 1) {
  const totalStages =
    1 +
    (node.evolves_to.length > 0
      ? Math.max(...node.evolves_to.map((n) => getTreeMaxDepth(n)))
      : 0);

  // Exact match or form match that cleanly prefixes
  if (
    node.species.name === targetName ||
    targetName.startsWith(node.species.name + "-")
  ) {
    return { depth: currentDepth, found: true, totalStages };
  }

  let targetDepth = 0;
  let found = false;

  for (const next of node.evolves_to) {
    const res = calculateEvoDepth(next, targetName, currentDepth + 1);
    if (res.found) {
      targetDepth = res.depth;
      found = true;
    }
  }

  return {
    depth: found ? targetDepth : 0,
    found,
    totalStages,
  };
}

function getTreeMaxDepth(node) {
  if (!node.evolves_to || node.evolves_to.length === 0) return 1;
  return 1 + Math.max(...node.evolves_to.map((n) => getTreeMaxDepth(n)));
}

async function renderEvoBranch(node, options, parentSpeciesToShow = null) {
  const { currentName, activeSuffix, shiny, gender } = options;
  const nodeContainer = document.createElement("div");
  nodeContainer.className = "evo-node";

  // 1. Base Species logic (includes Regional Forms and active form overrides)
  const baseSpeciesName = node.species.name;
  let speciesToShow = baseSpeciesName;

  const isEvolutionaryTransformation = 
    currentName.startsWith(baseSpeciesName + "-") &&
    currentName !== baseSpeciesName &&
    /(?:-(mega|gmax|gigantamax|primal|eternamax|ultra))\b/.test(currentName);

  if (!node.isFormSplit) {
    // Regional forms REPLACE the base species in the chain across all stages
    if (activeSuffix) {
      const regionalName = baseSpeciesName + activeSuffix;
      // 404 Suppression: Only attempt fetch if the variety is likely to exist (in index)
      // to prevent the browser from logging unnecessary 404 network errors.
      const likelyExists = state.index.length === 0 || state.index.includes(regionalName);

      if (likelyExists) {
        try {
          await getPokemon(regionalName);
          speciesToShow = regionalName;
        } catch {
          speciesToShow = baseSpeciesName;
        }
      } else {
        speciesToShow = baseSpeciesName;
      }
    }

    // Direct Form Replacement: If the user is viewing a non-evolutionary transformation (e.g. Deoxys Attack, Sizes, Styles),
    // REPLACE the node's visually displayed sprite/name with the form itself.
    if (!isEvolutionaryTransformation && currentName.startsWith(baseSpeciesName + "-") && currentName !== speciesToShow) {
      // Ensure we aren't interfering with an active region suffix match
      if (!activeSuffix || !currentName.endsWith(activeSuffix)) {
         speciesToShow = currentName;
      }
    }
  }

  // Render the Species Node
  const speciesWrap = await createEvoMon(speciesToShow, currentName, {
    shiny,
    gender,
  });
  nodeContainer.appendChild(speciesWrap);

  // 2. Extra Form Transformation logic for Mega/Gmax
  if (isEvolutionaryTransformation) {
    const transformationWrap = document.createElement("div");
    transformationWrap.className = "evo-branch form-change-branch";

    // Transformation Arrow
    const arrContainer = document.createElement("div");
    arrContainer.className = "evo-arrow-container";

    const arr = document.createElement("span");
    arr.className = "evo-arrow";
    arr.textContent = "→";
    arrContainer.appendChild(arr);

    // Transformation Requirement
    let requirement = getFormRequirement(currentName, baseSpeciesName);
    if (!requirement) {
      if (currentName.includes("-gmax") || currentName.includes("-gigantamax")) {
        requirement = "Gigamax";
      } else if (currentName.includes("-mega")) {
        requirement = "Mega";
      } else if (currentName.includes("-primal")) {
        requirement = "Primal";
      } else if (currentName.includes("-ultra")) {
        requirement = "Ultra";
      } else if (currentName.includes("-eternamax")) {
        requirement = "Eternamax";
      } else {
        requirement = "";
      }
    }

    if (requirement.trim() !== "") {
      const det = document.createElement("span");
      det.className = "evo-detail";
      det.textContent = requirement;
      arrContainer.appendChild(det);
    }
    transformationWrap.appendChild(arrContainer);

    // Transformation Pokémon Node
    const formWrap = await createEvoMon(currentName, currentName, {
      shiny,
      gender,
    });
    transformationWrap.appendChild(formWrap);

    nodeContainer.appendChild(transformationWrap);
  }

  // 3. Recursive Branches (Standard Evolutions with Expansion)
  if (node.evolves_to && node.evolves_to.length > 0) {
    const branchesContainer = document.createElement("div");
    branchesContainer.className = "evo-branches";

    // Expand evolutions to support intrinsic form branching
    const expandedEvolutions = expandEvolutions(node.evolves_to, speciesToShow);

    for (const next of expandedEvolutions) {
      const branchWrap = document.createElement("div");
      branchWrap.className = "evo-branch";

      // Render Arrow + Details
      const arrContainer = document.createElement("div");
      arrContainer.className = "evo-arrow-container";

      const arr = document.createElement("span");
      arr.className = "evo-arrow";
      arr.textContent = "→";
      arrContainer.appendChild(arr);

      if (next.evolution_details && next.evolution_details.length > 0) {
        const detailText = await formatEvolutionDetails(next.evolution_details);
        if (detailText && detailText.trim() !== "") {
          const det = document.createElement("span");
          det.className = "evo-detail";
          det.innerHTML = detailText;
          arrContainer.appendChild(det);
        }
      }
      branchWrap.appendChild(arrContainer);

      // Render Next node (recursive)
      const nextNode = await renderEvoBranch(next, {
        ...options,
        gender: next.forcedGender || gender
      }, speciesToShow);
      branchWrap.appendChild(nextNode);

      branchesContainer.appendChild(branchWrap);
    }
    if (expandedEvolutions.length > 0) {
      nodeContainer.appendChild(branchesContainer);
    }
  }

  return nodeContainer;
}

async function formatEvolutionDetails(detailsArray) {
  if (!detailsArray || detailsArray.length === 0) return "";

  const d = detailsArray[0];
  const parts = [];

  const t = (key, val) => {
    let str = I18n.t(key);
    if (!str || str === key) return val || key;
    if (val !== undefined && str.includes("{0}")) {
      return str.replace("{0}", val);
    }
    return str;
  };

  // 1. Level
  if (d.min_level) parts.push(`Lvl ${d.min_level}`);

  // 2. Item
  if (d.item) {
    const itemNm = await getLocalizedName(d.item.url, "item");
    parts.push(t("forms.requirements.item", itemNm));
  }

  // 3. Friendship
  if (d.min_happiness) parts.push(I18n.t("forms.requirements.friendship"));

  // 4. Time
  if (d.time_of_day) {
    const timeKey = "forms.requirements." + d.time_of_day.toLowerCase();
    parts.push(I18n.t(timeKey));
  }

  // 5. Trade
  if (d.trigger?.name === "trade") {
    parts.push(I18n.t("forms.requirements.trade"));
  }

  // 6. Held Item
  if (d.held_item) {
    const itemNm = await getLocalizedName(d.held_item.url, "item");
    parts.push(t("forms.requirements.held", itemNm));
  }

  // 7. Known Move
  if (d.known_move) {
    const moveNm = await getLocalizedName(d.known_move.url, "move");
    parts.push(t("forms.requirements.move", moveNm));
  }

  // 8. Known Move Type
  if (d.known_move_type) {
    const typeNm = d.known_move_type.name;
    const typeLabel = I18n.t("types." + typeNm) || toTitle(typeNm);
    parts.push(t("forms.requirements.move", typeLabel));
  }

  // 9. Location
  if (d.location) {
    const locNm = await getLocalizedName(d.location.url, "location");
    parts.push(t("forms.requirements.location", locNm));
  }

  // 10. Stat (e.g. Tyrogue)
  if (
    d.relative_physical_stats !== null &&
    d.relative_physical_stats !== undefined
  ) {
    if (d.relative_physical_stats === 1) parts.push("Atk > Def");
    if (d.relative_physical_stats === -1) parts.push("Def > Atk");
    if (d.relative_physical_stats === 0) parts.push("Atk = Def");
  }

  // 11. Beauty (Feebas)
  if (d.min_beauty) {
    parts.push(t("forms.requirements.beauty", d.min_beauty));
  }

  // 12. Rain
  if (d.needs_overworld_rain) {
    parts.push(I18n.t("forms.requirements.rain"));
  }

  // 13. Upside Down (Inkay)
  if (d.turn_upside_down) {
    parts.push(I18n.t("forms.requirements.upside-down"));
  }

  // 14. Gender
  if (d.gender === 1) parts.push(I18n.t("forms.requirements.gender_female"));
  if (d.gender === 2) parts.push(I18n.t("forms.requirements.gender_male"));

  // 15. Affection
  if (d.min_affection) {
    parts.push(t("forms.requirements.affection", d.min_affection));
  }

  // 16. Party Species
  if (d.party_species) {
    const spNm = toTitle(d.party_species.name); // PokeAPI species names are usually enough
    parts.push(t("forms.requirements.party_species", spNm));
  }

  // 17. Party Type
  if (d.party_type) {
    const typeNm = d.party_type.name;
    const typeLabel = I18n.t("types." + typeNm) || toTitle(typeNm);
    parts.push(t("forms.requirements.party_type", typeLabel));
  }

  // 18. Move Styles (PLA)
  if (d.known_move_type) {
    // Some style evolutions use known_move_type? No, they use specific triggers.
  }

  return parts.join(" + ");
}

function calculateStat(base, iv, ev, level, natureModifier = 1, isHP = false) {
  const inner = Math.floor(2 * base + iv + Math.floor(ev / 4));
  if (isHP) {
    if (base === 1) return 1; // Shedinja
    return Math.floor((inner * level) / 100) + level + 10;
  } else {
    return Math.floor((Math.floor((inner * level) / 100) + 5) * natureModifier);
  }
}

function getNatureModifier(natureName, statName) {
  if (!window.allNatures) return 1;
  const n = window.allNatures.find((x) => x.name === natureName);
  if (!n) return 1;
  if (n.increased_stat?.name === statName) return 1.1;
  if (n.decreased_stat?.name === statName) return 0.9;
  return 1;
}

// Map PokéAPI stat names to our keys and vice-versa
const STAT_MAP = {
  hp: "hp",
  attack: "atk",
  defense: "def",
  "special-attack": "spa",
  "special-defense": "spd",
  speed: "spe",
};
const STAT_MAP_REV = {
  hp: "hp",
  atk: "attack",
  def: "defense",
  spa: "special-attack",
  spd: "special-defense",
  spe: "speed",
};

// Preload items
// --- Combat Engine ---

/**
 * Calculates a Combat Score for a Pokémon based on its stats, types, items, and moves.
 */
async function calculateCombatScore(member) {
  const d = await getPokemon(member.name);
  if (!d) return { score: 0, stats: null };

  let score = 0;

  // 1. Base Stats Contribution
  const finalStats = {};
  const ivs = member.ivs || {};
  const evs = member.evs || {};
  const level = member.level || 50;
  for (const s of d.stats) {
    const key = STAT_MAP[s.stat.name];
    if (!key) continue;
    const mod = getNatureModifier(member.nature, s.stat.name);
    finalStats[key] = calculateStat(
      s.base_stat,
      ivs[key] ?? 31,
      evs[key] ?? 0,
      level,
      mod,
      key === "hp"
    );
  }

  // 1.1 Bulk (HP * Average Defense)
  const bulk = finalStats.hp * ((finalStats.def + finalStats.spd) / 2);
  score += bulk / 100; // Normalized bulk

  // 1.2 Speed
  score += finalStats.spe * 2;
  
  // 1.3 Offense (Highest of Atk or SpA)
  const offense = Math.max(finalStats.atk, finalStats.spa);
  score += offense * 2;

  // 2. Moves Contribution
  let offensivePower = 0;
  for (const moveName of member.moves) {
    if (!moveName) continue;
    // We assume default power/acc if not fully loaded yet, but try to fetch if needed
    // For now we use a heuristic based on move slots
    score += 50;
  }

  // 3. Item & Ability synergy (simplified)
  if (member.item) score += 100;
  if (member.ability) score += 50;

  return { score, stats: finalStats };
}

/**
 * Simulates a simplified 1v1 matchup and returns a "Turns to KO" heuristic.
 * Lower means p1 wins faster.
 */
function simulateMatchup(p1Info, d1, p2Info, d2, p1Level) {
  if (!p1Info || !p1Info.stats || !p2Info || !p2Info.stats) return 10; // Fallback
  
  // Highest offensive stat determines which defense to hit
  const usePhysical = p1Info.stats.atk > p1Info.stats.spa;
  const attackStat = usePhysical ? p1Info.stats.atk : p1Info.stats.spa;
  const defenseStat = usePhysical ? p2Info.stats.def : p2Info.stats.spd;
  
  // Type Effectiveness
  let bestDamageMult = 0.5; // Base fallback in case of no STAB
  const p1Types = d1.types.map((t) => t.type.name);
  const p2Types = d2.types.map((t) => t.type.name);

  // Find the best STAB move type modifier
  p1Types.forEach((t1) => {
    let currentMult = 1.0; // STAB base is handled by assuming a move of that type
    const info = state.typeInfo.get(t1);
    if (info) {
      p2Types.forEach((t2) => {
        if (info.damage_relations.double_damage_to.some((x) => x.name === t2))
          currentMult *= 2.0;
        if (info.damage_relations.half_damage_to.some((x) => x.name === t2))
          currentMult *= 0.5;
        if (info.damage_relations.no_damage_to.some((x) => x.name === t2))
          currentMult *= 0.0;
      });
    }
    // Boost by STAB
    currentMult *= 1.5;
    if (currentMult > bestDamageMult) bestDamageMult = currentMult;
  });

  // Simple Damage Formula calculation (Level affects it roughly like this)
  const damageBase = (((2 * p1Level) / 5 + 2) * 80 * (attackStat / defenseStat)) / 50 + 2; 
  // Assume a generic 80 base power move
  const actualDamage = damageBase * bestDamageMult;
  
  // Prevent zero damage infinite loops, max it out at 100 turns
  if (actualDamage <= 0) return 100;

  // Turns to KO
  return p2Info.stats.hp / actualDamage;
}

/**
 * Phase 1.4: Renders historical types if the Pokemon had different types in past generations.
 * Phase 3.2: Added defensive checks with optional chaining.
 */
function renderPastTypes(data) {
  const section = document.getElementById("pastTypesSection");
  const list = document.getElementById("pastTypesList");
  if (!section || !list) return;

  const pastTypes = data?.past_types || [];
  if (pastTypes.length === 0) {
    section.style.display = "none";
    return;
  }

  section.style.display = "block";
  list.innerHTML = pastTypes
    .map((entry) => {
      const genName = entry.generation?.name || "past";
      const types = entry.types?.map((t) => typeBadge(t.type.name)).join(" ") || "";
      return `<div class="past-type-entry mb-2">
        <div class="text-muted small mb-1">${I18n.t("biology.generations." + genName) || toTitle(genName)}</div>
        <div class="d-flex gap-1">${types}</div>
      </div>`;
    })
    .join("");
}

/**
 * Phase 2.1: Renders Pokédex numbers for different regions.
 * Phase 3.2: Added defensive checks and error handling.
 */
function renderPokedexNumbers(species) {
  const section = document.getElementById("pokedexNumbersSection");
  const list = document.getElementById("pokedexNumbersList");
  if (!section || !list) return;

  const numbers = species?.pokedex_numbers || [];
  if (numbers.length === 0) {
    section.style.display = "none";
    return;
  }

  section.style.display = "block";
  list.innerHTML = numbers
    .map((n) => {
      const pokedexName = n.pokedex?.name || "unknown";
      const regionName = pokedexName.replace(/-/g, " ");
      return `<div class="pokedex-number-chip">
        <span class="pokedex-name">${toTitle(regionName)}</span>
        <span class="pokedex-val">#${n.entry_number}</span>
      </div>`;
    })
    .join("");
}

/**
 * Phase 1.2: Renders locations where the Pokemon can be encountered.
 * Phase 3.2: Added defensive checks and async error handling.
 */
async function renderEncounterLocations(pokemonId) {
  const section = document.getElementById("encounterSection");
  const container = document.getElementById("encounterLocations");
  if (!section || !container) return;

  container.innerHTML = `<div class="spinner-border spinner-border-sm text-accent" role="status"></div>`;
  section.style.display = "block";

  try {
    const encounters = await window.fetchCached(`${CONSTANTS.API_URL}/pokemon/${pokemonId}/encounters`);
    
    if (!encounters || encounters.length === 0) {
      section.style.display = "none";
      return;
    }

    // Group by location
    const locationMap = new Map();
    for (const e of encounters) {
      const locName = e.location_area?.name || "unknown";
      if (!locationMap.has(locName)) locationMap.set(locName, []);
      
      // Extract unique version names
      e.version_details?.forEach(vd => {
        const vName = vd.version?.name;
        if (vName && !locationMap.get(locName).includes(vName)) {
          locationMap.get(locName).push(vName);
        }
      });
    }

    container.innerHTML = Array.from(locationMap.entries())
      .map(([loc, versions]) => {
        const cleanLoc = loc.replace(/-/g, " ");
        const versionBadges = versions
          .map(v => `<span class="version-badge v-${v}">${toTitle(v)}</span>`)
          .join("");
        return `<div class="encounter-entry">
          <div class="location-name">${toTitle(cleanLoc)}</div>
          <div class="version-list">${versionBadges}</div>
        </div>`;
      })
      .join("");

  } catch (e) {
    console.warn("Error rendering encounter locations:", e);
    section.style.display = "none";
  }
}

/**
 * Calculates win probability between state.team and state.rivalTeam.
 */
async function calculateWinProbability() {
  if (
    !state.showTeams ||
    state.team.length === 0 ||
    state.rivalTeam.length === 0
  ) {
    if ($("#winProbModule")) $("#winProbModule").style.display = "none";
    return;
  }
  if ($("#winProbModule")) $("#winProbModule").style.display = "";

  let userTotalCS = 0;
  let rivalTotalCS = 0;
  const userTeamInfo = [];
  const rivalTeamInfo = [];

  const userDetails = await Promise.all(
    state.team.map((m) => getPokemon(m.name))
  );
  const rivalDetails = await Promise.all(
    state.rivalTeam.map((m) => getPokemon(m.name))
  );

  for (let i = 0; i < state.team.length; i++) {
    const info = await calculateCombatScore(state.team[i]);
    userTotalCS += info.score;
    userTeamInfo.push(info);
  }
  for (let i = 0; i < state.rivalTeam.length; i++) {
    const info = await calculateCombatScore(state.rivalTeam[i]);
    rivalTotalCS += info.score;
    rivalTeamInfo.push(info);
  }

  // Matchup simulation multiplier based on Turns to KO
  let matchupWins = 0;
  let matchTotal = 0;

  state.team.forEach((u, i) => {
    state.rivalTeam.forEach((r, j) => {
      const uTurnsToKO = simulateMatchup(userTeamInfo[i], userDetails[i], rivalTeamInfo[j], rivalDetails[j], u.level);
      const rTurnsToKO = simulateMatchup(rivalTeamInfo[j], rivalDetails[j], userTeamInfo[i], userDetails[i], r.level);
      
      // Speed tie-breaker
      const uSpd = userTeamInfo[i].stats?.spe || 0;
      const rSpd = rivalTeamInfo[j].stats?.spe || 0;
      
      let uEffectiveTurns = uTurnsToKO;
      let rEffectiveTurns = rTurnsToKO;
      
      // If speed is much higher, effectively gives a free hit, subtract a half turn from needed
      if (uSpd > rSpd * 1.1) uEffectiveTurns -= 0.5;
      else if (rSpd > uSpd * 1.1) rEffectiveTurns -= 0.5;
      
      if (uEffectiveTurns < rEffectiveTurns) {
        // User wins this matchup
        let margin = (rEffectiveTurns - uEffectiveTurns) / Math.max(uEffectiveTurns, 1);
        matchupWins += 1 + Math.min(margin * 0.5, 0.5); // Win gives +1, crush gives up to +1.5
      } else if (rEffectiveTurns < uEffectiveTurns) {
        // Rival wins this matchup
        let margin = (uEffectiveTurns - rEffectiveTurns) / Math.max(rEffectiveTurns, 1);
        matchupWins -= (1 + Math.min(margin * 0.5, 0.5)); // Loss gives -1, crush gives up to -1.5
      }
      matchTotal += 1.5; // Max possible per matchup
    });
  });

  // Calculate advantage from matchups: range from -1 (total wipeout) to +1
  const matchupAdvantage = matchTotal > 0 ? (matchupWins / matchTotal) : 0;
  
  // Combine base Combat Score with Matchup Advantage
  // We'll treat the matchup advantage as a swing of up to +/- 40% on the theoretical parity
  const baseUserRatio = userTotalCS / (userTotalCS + rivalTotalCS);
  let userProbDecimal = baseUserRatio + (matchupAdvantage * 0.4);

  // Clamp the probability between 1% and 99%
  userProbDecimal = Math.max(0.01, Math.min(0.99, userProbDecimal));

  const userProb = Math.round(userProbDecimal * 100);
  const rivalProb = 100 - userProb;

  // Update UI
  $("#userWinProb").textContent = `${userProb}%`;
  $("#rivalWinProb").textContent = `${rivalProb}%`;
  $("#probBarUser").style.width = `${userProb}%`;
  $("#probBarRival").style.width = `${rivalProb}%`;

  // Color the bar
  $("#probBarUser").className =
    `progress-bar ${userProb > 50 ? "bg-success" : "bg-primary"}`;
  $("#probBarRival").className =
    `progress-bar ${rivalProb > 50 ? "bg-danger" : "bg-warning"}`;
}

loadItems();
init();
