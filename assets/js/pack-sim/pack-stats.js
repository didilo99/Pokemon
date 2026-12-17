// ==========================================================================
// [SECCIÓN: MÓDULO PACK-STATS]
// Lógica JavaScript para 'pack-stats' (datos, eventos y renderizado en el DOM).
// ==========================================================================

/**
 * Pack Simulator - Session-Only Statistics & Luck Comparator
 */
window.PackStats = (() => {
  const state = {
    packsOpened: 0,
    cardsObtained: 0,
    moneySpent: 0,
    totalValue: 0,
    damagedCards: 0,
    bestCard: null, // by rarityTier
    mostExpensiveCard: null, // by adjustedPrice
    rarityCounts: {},
    valueHistory: [], // { packIndex, totalValue, moneySpent }
    history: [], // { id, timestamp, setId, setName, packCount, cardCount, totalValue, bestCard }
  };

  function recordPack(cards, packPrice) {
    state.packsOpened += 1;
    if (typeof packPrice === "number" && packPrice > 0) {
      state.moneySpent += packPrice;
    }

    for (const card of cards) {
      state.cardsObtained += 1;
      const r = card.rarity || "Common";
      state.rarityCounts[r] = (state.rarityCounts[r] || 0) + 1;

      if (window.PackCondition.isDamaged(card.condition)) {
        state.damagedCards += 1;
      }

      const val = typeof card.adjustedPrice === "number" ? card.adjustedPrice : 0;
      state.totalValue += val;

      if (!state.bestCard || (card.rarityTier || 0) > (state.bestCard.rarityTier || 0)) {
        state.bestCard = card;
      }

      const prevMax = state.mostExpensiveCard?.adjustedPrice || 0;
      if (val > prevMax) {
        state.mostExpensiveCard = card;
      }
    }

    state.valueHistory.push({
      packIndex: state.packsOpened,
      totalValue: Number(state.totalValue.toFixed(2)),
      moneySpent: Number(state.moneySpent.toFixed(2)),
    });
  }

  function recordOpening(setInfo, packs) {
    const allCards = packs.flat();
    const totalValue = allCards.reduce((sum, c) => sum + (c.adjustedPrice || 0), 0);
    const bestCard = allCards.reduce(
      (best, c) => ((c.adjustedPrice || 0) > (best?.adjustedPrice || 0) ? c : best),
      allCards[0] || null
    );
    state.history.unshift({
      id: Date.now(),
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      setId: setInfo?.id || "",
      setName: setInfo?.name || "Pokémon TCG",
      packCount: packs.length,
      cardCount: allCards.length,
      totalValue: Number(totalValue.toFixed(2)),
      bestCard: bestCard
        ? {
            name: bestCard.name,
            rarity: bestCard.rarity || "Common",
            adjustedPrice: bestCard.adjustedPrice || 0,
            currency: bestCard.currency || "EUR",
          }
        : null,
    });
  }

// [SECCIÓN: CARGA DE DATOS Y API]
  function getStats() {
    const profit = state.totalValue - state.moneySpent;
    const roi = state.moneySpent > 0 ? (profit / state.moneySpent) * 100 : null;
    return {
      ...state,
      profit: Number(profit.toFixed(2)),
      roi: roi !== null ? Number(roi.toFixed(1)) : null,
    };
  }

  function reset() {
    state.packsOpened = 0;
    state.cardsObtained = 0;
    state.moneySpent = 0;
    state.totalValue = 0;
    state.damagedCards = 0;
    state.bestCard = null;
    state.mostExpensiveCard = null;
    state.rarityCounts = {};
    state.valueHistory = [];
    state.history = [];
  }

  return {
    recordPack,
    recordOpening,
    getStats,
    reset,
  };
})();
