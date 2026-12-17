// ==========================================================================
// [SECCIÓN: MÓDULO PACK-GENERATOR]
// Lógica JavaScript para 'pack-generator' (datos, eventos y renderizado en el DOM).
// ==========================================================================

/**
 * Pack Simulator - Weighted Random Pack Generator
 * Respects set-specific slot compositions, valid rarities, and independent openings.
 */
window.PackGenerator = (() => {
  const RARITY_TIER = {
    Common: 1,
    Uncommon: 2,
    Rare: 3,
    "Rare Holo": 4,
    "Double Rare": 4,
    "Rare Holo EX": 4,
    "Rare Holo GX": 4,
    "Rare Holo V": 4,
    "ACE SPEC Rare": 5,
    "Rare BREAK": 5,
    "Trainer Gallery Rare Holo": 5,
    "Illustration Rare": 5,
    "Rare Holo VMAX": 5,
    "Rare Holo VSTAR": 5,
    "Ultra Rare": 6,
    "Rare Ultra": 6,
    "Special Illustration Rare": 7,
    "Hyper Rare": 8,
    "Rare Rainbow": 8,
    "Rare Secret": 8,
  };

// [SECCIÓN: CARGA DE DATOS Y API]
  function getRarityTier(rarity) {
    return RARITY_TIER[rarity] || 3;
  }

  function groupCardsByRarity(cards) {
    const map = new Map();
    for (const card of cards) {
      const r = card.rarity || "Common";
      if (!map.has(r)) map.set(r, []);
      map.get(r).push(card);
    }
    return map;
  }

  function pickWeightedRarity(weights, availableRarities) {
    const validEntries = Object.entries(weights).filter(
      ([rarity, weight]) => weight > 0 && availableRarities.has(rarity) && availableRarities.get(rarity).length > 0
    );

    if (validEntries.length === 0) {
      // Fallback to any available rarity in the set
      const allAvailable = Array.from(availableRarities.keys()).filter((k) => availableRarities.get(k).length > 0);
      if (allAvailable.length === 0) return null;
      return allAvailable[Math.floor(Math.random() * allAvailable.length)];
    }

    const totalWeight = validEntries.reduce((sum, [, w]) => sum + w, 0);
    let r = Math.random() * totalWeight;
    for (const [rarity, weight] of validEntries) {
      r -= weight;
      if (r <= 0) return rarity;
    }
    return validEntries[validEntries.length - 1][0];
  }

  function generateSinglePack(set, setCards, profile) {
    if (!setCards || setCards.length === 0) {
      throw new Error("La colección no contiene cartas válidas.");
    }

    const byRarity = groupCardsByRarity(setCards);
    const packCards = [];
    const usedIds = new Set();

    for (const slot of profile.slots) {
      for (let i = 0; i < slot.count; i++) {
        const chosenRarity = pickWeightedRarity(slot.weights, byRarity);
        if (!chosenRarity) continue;

        const pool = byRarity.get(chosenRarity);
        // Prefer avoiding duplicates within the same pack if pool allows
        const nonDupPool = pool.filter((c) => !usedIds.has(c.id));
        const finalPool = nonDupPool.length > 0 ? nonDupPool : pool;

        const picked = finalPool[Math.floor(Math.random() * finalPool.length)];
        usedIds.add(picked.id);

        const condition = window.PackCondition.rollCondition(set);
        packCards.push({
          ...picked,
          setId: set.id,
          setName: set.name,
          isReverse: Boolean(slot.isReverse),
          condition,
          rarityTier: getRarityTier(picked.rarity || chosenRarity),
        });
      }
    }

    return packCards;
  }

  return {
    generateSinglePack,
    getRarityTier,
  };
})();
