// ==========================================================================
// [SECCIÓN: MÓDULO PACK-PRICING]
// Lógica JavaScript para 'pack-pricing' (datos, eventos y renderizado en el DOM).
// ==========================================================================

/**
 * Pack Simulator - Pricing & Economic Valuation Module
 * Uses TCGDex pricing (cardmarket / tcgplayer) without inventing prices.
 */
window.PackPricing = (() => {
  /**
   * Extract reference market price in EUR (or USD converted/labeled) from TCGDex card object.
   * Returns { marketPrice: number|null, currency: string, source: string, realSalePrice: number|null }
   */
  function extractCardPrice(card) {
    if (!card || !card.pricing) {
      return { marketPrice: null, currency: "€", source: "Sin datos", realSalePrice: null };
    }

    const cm = card.pricing.cardmarket;
    if (cm) {
      const market = cm.trend ?? cm.avg ?? cm.low ?? null;
      const realSale = cm.avg1 ?? cm.avg7 ?? null;
      if (typeof market === "number" && market > 0) {
        return {
          marketPrice: market,
          currency: "€",
          source: "Cardmarket",
          realSalePrice: typeof realSale === "number" ? realSale : null,
        };
      }
    }

    const tcg = card.pricing.tcgplayer;
    if (tcg) {
      const variants = ["normal", "holofoil", "reverseHolofoil", "1stEditionHolofoil", "unlimitedHolofoil"];
      for (const v of variants) {
        if (tcg[v] && typeof tcg[v].marketPrice === "number" && tcg[v].marketPrice > 0) {
          return {
            marketPrice: tcg[v].marketPrice,
            currency: "$",
            source: "TCGplayer",
            realSalePrice: typeof tcg[v].midPrice === "number" ? tcg[v].midPrice : null,
          };
        }
      }
    }

    return { marketPrice: null, currency: "€", source: "Sin datos", realSalePrice: null };
  }

  function calculateAdjustedPrice(marketPrice, condition) {
    if (typeof marketPrice !== "number" || !condition) return null;
    return Number((marketPrice * condition.multiplier).toFixed(2));
  }

  function formatMoney(amount, currency = "€") {
    if (typeof amount !== "number" || Number.isNaN(amount)) return "N/D";
    return `${amount.toFixed(2)} ${currency}`;
  }

  function calculateROI(obtainedValue, packCost) {
    if (typeof packCost !== "number" || packCost <= 0) return null;
    return ((obtainedValue - packCost) / packCost) * 100;
  }

  return {
    extractCardPrice,
    calculateAdjustedPrice,
    formatMoney,
    calculateROI,
  };
})();
