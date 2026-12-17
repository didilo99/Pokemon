// ==========================================================================
// [SECCIÓN: MÓDULO BATTLE-ITEMS]
// Lógica JavaScript para 'battle-items' (datos, eventos y renderizado en el DOM).
// ==========================================================================

/**
 * Battle Items Module
 * Handles consumable bag item effects, inventory tracking,
 * and held item conditions.
 */

(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    const BattleData = require("./battle-data.js");
    module.exports = factory(BattleData);
  } else {
    root.BattleItems = factory(root.BattleData);
  }
})(typeof self !== "undefined" ? self : this, function (BattleData) {
  "use strict";

// [SECCIÓN: CARGA DE DATOS Y API]
  function getBattleData() {
    if (typeof BattleData !== "undefined" && BattleData) return BattleData;
    if (typeof window !== "undefined" && window.BattleData) return window.BattleData;
    if (typeof globalThis !== "undefined" && globalThis.BattleData) return globalThis.BattleData;
    return {};
  }

  function canUseItem(itemId, targetPokemon) {
    const data = getBattleData();
    const bagItems = data.BAG_ITEMS || {};
    const item = bagItems[itemId];
    if (!item || !targetPokemon) return { canUse: false, reason: "Objeto no válido." };

    // Revive items can ONLY be used on fainted pokemon
    if (item.revivePercent) {
      if (!targetPokemon.isFainted) {
        return { canUse: false, reason: "El Pokémon no está debilitado." };
      }
      return { canUse: true };
    }

    // Healing / Status items CANNOT be used on fainted pokemon
    if (targetPokemon.isFainted) {
      return { canUse: false, reason: "No se puede usar en un Pokémon debilitado." };
    }

    // HP heal check
    if (item.healAmount || item.fullHeal) {
      if (targetPokemon.currentHp >= targetPokemon.maxHp && !item.cureStatus) {
        return { canUse: false, reason: "El Pokémon ya tiene los PS al máximo." };
      }
    }

    // Status cure check
    if (item.cureStatus && !item.healAmount && !item.fullHeal) {
      if (!targetPokemon.status) {
        return { canUse: false, reason: "El Pokémon no sufre ningún problema de estado." };
      }
    }

    return { canUse: true };
  }

  function getAvailableItemsList(inventory) {
    const list = [];
    const data = getBattleData();
    const bagItems = data.BAG_ITEMS || {};
    for (const [key, qty] of Object.entries(inventory || {})) {
      if (qty > 0 && bagItems[key]) {
        list.push({
          ...bagItems[key],
          quantity: qty
        });
      }
    }
    return list;
  }

  return {
    canUseItem,
    getAvailableItemsList,
    get BAG_ITEMS() {
      return getBattleData().BAG_ITEMS || {};
    },
    get HELD_ITEMS() {
      return getBattleData().HELD_ITEMS || {};
    }
  };
});

