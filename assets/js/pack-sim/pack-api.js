// ==========================================================================
// [SECCIÓN: MÓDULO PACK-API]
// Lógica JavaScript para 'pack-api' (datos, eventos y renderizado en el DOM).
// ==========================================================================

/**
 * Pack Simulator - API Integration Module
 * Reuses proxy.php, window.fetchCached, and window.CardStorage.
 */
window.PackAPI = (() => {
  const PROXY_URL = (window.I18n ? I18n.getBasePath() : "") + "proxy.php";
  const setDetailCache = new Map();
  const cardDetailCache = new Map();

// [SECCIÓN: CARGA DE DATOS Y API]
  function getLang() {
    return window.I18n && window.I18n.currentLang ? window.I18n.currentLang : "en";
  }

  /**
   * Fetch all sets with English metadata fallback for releaseDate, logo, symbol, serie.
   */
  async function getAllSets() {
    const lang = getLang();
    let enSets = [];
    if (window.CardStorage) {
      enSets = await CardStorage.getAllSets("en");
    }
    if (!enSets || enSets.length === 0) {
      try {
        enSets = await window.fetchCached(`${PROXY_URL}?endpoint=sets&lang=en`);
      } catch (e) {
        enSets = [];
      }
    }
    const enMap = new Map((enSets || []).map((s) => [s.id, s]));

    let sets = [];
    if (window.CardStorage) {
      sets = await CardStorage.getAllSets(lang);
    }
    if (!sets || sets.length === 0) {
      sets = await window.fetchCached(`${PROXY_URL}?endpoint=sets&lang=${lang}`);
    }

    return (sets || []).map((s) => {
      const base = enMap.get(s.id);
      if (!base) return s;
      return {
        ...base,
        ...s,
        releaseDate: s.releaseDate || base.releaseDate || "",
        logo: s.logo || base.logo || "",
        symbol: s.symbol || base.symbol || "",
        serie: s.serie || base.serie || null,
      };
    });
  }

  /**
   * Fetch full set details including its cards list.
   */
  async function getSetDetail(setId) {
    const lang = getLang();
    const cacheKey = `${lang}:${setId}`;
    if (setDetailCache.has(cacheKey)) {
      return setDetailCache.get(cacheKey);
    }

    let data = null;
    try {
      data = await window.fetchCached(`${PROXY_URL}?endpoint=set&id=${encodeURIComponent(setId)}&lang=${lang}`);
    } catch (e) {
      data = null;
    }

    // Fallback to English if localized set has no cards
    if ((!data || !data.cards || data.cards.length === 0) && lang !== "en") {
      try {
        const enData = await window.fetchCached(`${PROXY_URL}?endpoint=set&id=${encodeURIComponent(setId)}&lang=en`);
        if (enData && enData.cards && enData.cards.length > 0) {
          data = { ...enData, ...(data || {}), cards: enData.cards };
        }
      } catch (e) {
        // ignore
      }
    }

    if (data) {
      setDetailCache.set(cacheKey, data);
    }
    return data;
  }

  /**
   * Fetch full card details (including rarity, pricing, variants) for a list of card IDs.
   * Uses concurrency limit to avoid overwhelming the proxy.
   */
  async function getCardDetailsBatch(cardIds, concurrency = 6) {
    const lang = getLang();
    const results = new Map();
    const toFetch = [];

    for (const id of cardIds) {
      const key = `${lang}:${id}`;
      if (cardDetailCache.has(key)) {
        results.set(id, cardDetailCache.get(key));
      } else {
        toFetch.push(id);
      }
    }

    let idx = 0;
    async function worker() {
      while (idx < toFetch.length) {
        const currentIdx = idx++;
        const id = toFetch[currentIdx];
        const key = `${lang}:${id}`;
        try {
          let card = await window.fetchCached(`${PROXY_URL}?endpoint=cardDetail&id=${encodeURIComponent(id)}&lang=${lang}`, 3600000);
          if (lang !== "en" && (!card || !card.image || !card.pricing || (!card.pricing.cardmarket && !card.pricing.tcgplayer))) {
            const enCard = await window.fetchCached(`${PROXY_URL}?endpoint=cardDetail&id=${encodeURIComponent(id)}&lang=en`, 3600000).catch(() => null);
            if (enCard) {
              if (!card) {
                card = enCard;
              } else {
                if (!card.image && enCard.image) {
                  card.image = enCard.image;
                }
                if ((!card.pricing || (!card.pricing.cardmarket && !card.pricing.tcgplayer)) && enCard.pricing) {
                  card.pricing = enCard.pricing;
                }
              }
            }
          }
          if (card) {
            cardDetailCache.set(key, card);
            results.set(id, card);
          }
        } catch (e) {
          // Leave missing if failed
        }
      }
    }

    const workers = Array.from({ length: Math.min(concurrency, toFetch.length) }, () => worker());
    await Promise.all(workers);
    return results;
  }

  function getCardImageUrl(card, quality = "high") {
    if (!card) return "";
    if (card.image) {
      const url = String(card.image).replace(
        /(assets\.tcgdex\.net\/)[a-z]{2}(?:-[a-z]{2,4})?(\/)/i,
        "$1en$2",
      );
      return `${url}/${quality}.webp`;
    }
    return "";
  }

  function getSetLogoUrl(set) {
    if (!set || !set.logo) return "";
    let logoUrl = `${set.logo}.webp`;
    if (
      logoUrl.includes("assets.tcgdex.net/es/me/me05/") ||
      logoUrl.includes("assets.tcgdex.net/es/sv/sv08.5/") ||
      logoUrl.includes("assets.tcgdex.net/es/swsh/swsh12/")
    ) {
      logoUrl = logoUrl.replace("/es/", "/en/");
    }
    return logoUrl;
  }

  function getSetSymbolUrl(set) {
    if (!set || !set.symbol) return "";
    return `${set.symbol}.webp`;
  }

  return {
    getAllSets,
    getSetDetail,
    getCardDetailsBatch,
    getCardImageUrl,
    getSetLogoUrl,
    getSetSymbolUrl,
  };
})();
