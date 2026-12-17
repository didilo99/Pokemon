// ==========================================================================
// [SECCIÓN: MÓDULO COLLECTIONSTORAGE]
// Lógica JavaScript para 'collectionStorage' (datos, eventos y renderizado en el DOM).
// ==========================================================================

const CollectionStorage = {
  STORAGE_KEY: "my_tcg_collection",

  _getCollection: function () {
    try {
      const data = localStorage.getItem(this.STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error("Error reading collection from localStorage", e);
      return [];
    }
  },

  _saveCollection: function (collectionArray) {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(collectionArray));
    } catch (e) {
      console.error("Error saving collection to localStorage", e);
    }
  },

  /**
   * Obtiene la colección completa (un array de IDs de cartas).
   */
  getCollection: function () {
    return this._getCollection();
  },

  /**
   * Comprueba si el usuario tiene una carta específica en su colección.
   * @param {string} cardId 
   * @returns {boolean}
   */
  hasCard: function (cardId) {
    const col = this._getCollection();
    return col.includes(cardId);
  },

  /**
   * Añade una carta a la colección si no está presente.
   * @param {string} cardId 
   */
  addCard: function (cardId) {
    const col = this._getCollection();
    if (!col.includes(cardId)) {
      col.push(cardId);
      this._saveCollection(col);
    }
  },

  /**
   * Elimina una carta de la colección si está presente.
   * @param {string} cardId 
   */
  removeCard: function (cardId) {
    let col = this._getCollection();
    if (col.includes(cardId)) {
      col = col.filter((id) => id !== cardId);
      this._saveCollection(col);
    }
  },

  /**
   * Alterna el estado de una carta (la añade si no la tiene, la elimina si ya la tiene).
   * @param {string} cardId 
   * @returns {boolean} true si se añadió, false si se eliminó.
   */
  toggleCard: function (cardId) {
    if (this.hasCard(cardId)) {
      this.removeCard(cardId);
      return false;
    } else {
      this.addCard(cardId);
      return true;
    }
  },

  /**
   * Exporta la colección como un objeto estructurado.
   * @returns {Object}
   */
  exportCollection: function () {
    const col = this._getCollection();
    return {
      version: 1,
      appName: "Pokedex TCG Album",
      exportedAt: new Date().toISOString(),
      cardCount: col.length,
      cards: col
    };
  },

  /**
   * Importa un array o un objeto de colección exportado.
   * @param {Array|Object} data 
   * @param {boolean} merge Si es true, añade las cartas sin borrar las existentes; si es false, reemplaza.
   * @returns {{success: boolean, added: number, total: number, message?: string}}
   */
  importCollection: function (data, merge = false) {
    try {
      let incomingCards = [];
      if (Array.isArray(data)) {
        incomingCards = data;
      } else if (data && Array.isArray(data.cards)) {
        incomingCards = data.cards;
      } else {
        return { success: false, added: 0, total: 0, message: "Formato de archivo inválido." };
      }

      // Filtrar y validar IDs de cartas válidos (strings no vacíos)
      const validCards = incomingCards
        .filter((id) => typeof id === "string" && id.trim().length > 0)
        .map((id) => id.trim());

      const current = this._getCollection();
      let finalCards = [];

      if (merge) {
        const set = new Set([...current, ...validCards]);
        finalCards = Array.from(set);
      } else {
        const set = new Set(validCards);
        finalCards = Array.from(set);
      }

      this._saveCollection(finalCards);

      const addedCount = merge ? finalCards.length - current.length : finalCards.length;
      return {
        success: true,
        added: Math.max(0, addedCount),
        total: finalCards.length
      };
    } catch (e) {
      console.error("Error importing collection", e);
      return { success: false, added: 0, total: 0, message: e.message };
    }
  }
};

window.CollectionStorage = CollectionStorage;
