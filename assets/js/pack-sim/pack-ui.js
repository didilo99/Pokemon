// ==========================================================================
// [SECCIÓN: MÓDULO PACK-UI]
// Lógica JavaScript para 'pack-ui' (datos, eventos y renderizado en el DOM).
// ==========================================================================

/**
 * Pack Simulator - Main UI Controller
 */
(() => {
  const SESSION_MODE_KEY = "pack_sim_mode";

  // State
  let allSets = [];
  let filteredSets = [];
  let catalogPage = 1;
  const SETS_PER_PAGE = 24;
  let selectedSet = null;
  let selectedProfile = null;
  let selectedPackDesign = null;
  let isOpening = false;
  let skipRequested = false;

  // DOM Elements
  const catalogSection = document.getElementById("catalogSection");
  const packSection = document.getElementById("packSection");
  const setsGrid = document.getElementById("simSetsGrid");
  const searchInput = document.getElementById("simSearchSet");
  const eraSelect = document.getElementById("simFilterEra");
  const yearSelect = document.getElementById("simFilterYear");
  const sortSelect = document.getElementById("simSortSets");
  const simPrevBtn = document.getElementById("simPrevBtn");
  const simNextBtn = document.getElementById("simNextBtn");
  const simPageInfo = document.getElementById("simPageInfo");

  const backToCatalogBtn = document.getElementById("btnBackToCatalog");
  const selectedSetTitle = document.getElementById("selectedSetTitle");
  const selectedSetMeta = document.getElementById("selectedSetMeta");
  const reliabilityBadge = document.getElementById("reliabilityBadge");
  const btnViewProbabilities = document.getElementById("btnViewProbabilities");
  const boosterPacksRow = document.getElementById("boosterPacksRow");

  const modeCinematicBtn = document.getElementById("modeCinematicBtn");
  const modeFastBtn = document.getElementById("modeFastBtn");
  const muteAudioBtn = document.getElementById("muteAudioBtn");

  const openingStage = document.getElementById("openingStage");
  const stageContent = document.getElementById("stageContent");
  const resultsSection = document.getElementById("resultsSection");
  const resultsSummary = document.getElementById("resultsSummary");
  const resultsGrid = document.getElementById("resultsGrid");
  const resultsSearch = document.getElementById("resultsSearch");
  const resultsFilterRarity = document.getElementById("resultsFilterRarity");
  const resultsFilterCondition = document.getElementById(
    "resultsFilterCondition",
  );
  const resultsFilterConditionWrap = document.getElementById(
    "resultsFilterConditionWrap",
  );
  const resultsFilterConditionBtn = document.getElementById(
    "resultsFilterConditionBtn",
  );
  const resultsFilterConditionMenu = document.getElementById(
    "resultsFilterConditionMenu",
  );
  let conditionMetaMap = new Map();
  const resultsSort = document.getElementById("resultsSort");
  let lastOpenedCards = [];

  const statsPanel = document.getElementById("sessionStatsPanel");
  const btnResetStats = document.getElementById("btnResetStats");
  const historyList = document.getElementById("historyList");
  const btnClearHistory = document.getElementById("btnClearHistory");

  // Init
  if (window.I18n && I18n.translations && I18n.translations[I18n.currentLang]) {
    init();
  } else {
    window.addEventListener("languageChanged", () => init(), { once: true });
    setTimeout(() => {
      if (!allSets.length) init();
    }, 600);
  }

  async function init() {
    updateModeButtons();
    bindEvents();
    await loadCatalog();
    renderStats();
  }

  function bindEvents() {
    searchInput?.addEventListener("input", applyCatalogFilters);
    eraSelect?.addEventListener("change", applyCatalogFilters);
    yearSelect?.addEventListener("change", applyCatalogFilters);
    sortSelect?.addEventListener("change", applyCatalogFilters);

    resultsSearch?.addEventListener("input", applyResultsFilters);
    resultsFilterRarity?.addEventListener("change", applyResultsFilters);
    resultsFilterCondition?.addEventListener("change", applyResultsFilters);
    resultsSort?.addEventListener("change", applyResultsFilters);
    window.addEventListener("languageChanged", async () => {
      await loadCatalog();
      if (selectedSet) {
        const updated = allSets.find((s) => s.id === selectedSet.id) || selectedSet;
        selectSet(updated);
      }
      if (lastOpenedCards.length) {
        renderSummary(lastOpenedPacks);
        populateResultsFilters(lastOpenedCards);
        applyResultsFilters();
      }
      renderStats();
      renderHistory();
    });

    simPrevBtn?.addEventListener("click", () => {
      if (catalogPage > 1) {
        catalogPage--;
        renderCatalog();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });

    simNextBtn?.addEventListener("click", () => {
      const totalPages = Math.max(
        1,
        Math.ceil(filteredSets.length / SETS_PER_PAGE),
      );
      if (catalogPage < totalPages) {
        catalogPage++;
        renderCatalog();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });

    backToCatalogBtn?.addEventListener("click", () => {
      packSection.classList.add("d-none");
      catalogSection.classList.remove("d-none");
      openingStage.classList.add("d-none");
      resultsSection.classList.add("d-none");
    });

    modeCinematicBtn?.addEventListener("click", () => setMode("cinematic"));
    modeFastBtn?.addEventListener("click", () => setMode("fast"));

    muteAudioBtn?.addEventListener("click", () => {
      const next = !window.PackAudio.isMuted();
      window.PackAudio.setMuted(next);
      muteAudioBtn.innerHTML = next
        ? '<i data-lucide="volume-x" style="width:16px;height:16px"></i> Silenciado'
        : '<i data-lucide="volume-2" style="width:16px;height:16px"></i> Sonido';
      if (window.lucide) lucide.createIcons();
    });

    document.querySelectorAll(".btn-open-packs").forEach((btn) => {
      btn.addEventListener("click", () => {
        document
          .querySelectorAll(".btn-open-packs")
          .forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const count = parseInt(btn.dataset.count, 10) || 1;
        if (isOpening) {
          skipRequested = true;
          isOpening = false;
        }
        startOpening(count);
      });
    });

    document.getElementById("btnOpenAgain")?.addEventListener("click", () => {
      if (isOpening) {
        skipRequested = true;
        isOpening = false;
      }
      startOpening(lastPackCount);
    });

    btnViewProbabilities?.addEventListener("click", openProbabilitiesModal);

    btnResetStats?.addEventListener("click", () => {
      if (confirm(I18n.t("pack_sim.confirm_reset"))) {
        window.PackStats.reset();
        renderStats();
        renderHistory();
      }
    });

    btnClearHistory?.addEventListener("click", () => {
      window.PackStats.reset();
      renderStats();
      renderHistory();
    });
  }

  function setMode(mode) {
    openingMode = mode;
    sessionStorage.setItem(SESSION_MODE_KEY, mode);
    updateModeButtons();
  }

  function updateModeButtons() {
    if (!modeCinematicBtn || !modeFastBtn) return;
    modeCinematicBtn.classList.toggle("active", openingMode === "cinematic");
    modeFastBtn.classList.toggle("active", openingMode === "fast");
  }

  // [SECCIÓN: CARGA DE DATOS Y API]
  async function loadCatalog() {
    setsGrid.innerHTML =
      '<div class="col-12 text-center py-5 text-muted">Cargando colecciones desde la API...</div>';
    try {
      allSets = await window.PackAPI.getAllSets();
      populateFilterOptions(allSets);
      applyCatalogFilters();
    } catch (e) {
      setsGrid.innerHTML =
        '<div class="col-12 text-center py-5 text-danger">Error al cargar las colecciones de la API.</div>';
    }
  }

  function populateFilterOptions(sets) {
    const eras = new Set();
    const years = new Set();
    sets.forEach((s) => {
      if (s.serie?.name) eras.add(s.serie.name);
      if (s.releaseDate) years.add(s.releaseDate.slice(0, 4));
    });

    if (eraSelect) {
      eraSelect.innerHTML = '<option value="">Todas las generaciones</option>';
      Array.from(eras)
        .sort()
        .forEach((era) => {
          eraSelect.innerHTML += `<option value="${era}">${era}</option>`;
        });
    }

    if (yearSelect) {
      yearSelect.innerHTML = `<option value="">${I18n.t("pack_sim.all_years")}</option>`;
      Array.from(years)
        .sort((a, b) => b.localeCompare(a))
        .forEach((y) => {
          yearSelect.innerHTML += `<option value="${y}">${y}</option>`;
        });
    }
  }

  function applyCatalogFilters() {
    const q = (searchInput?.value || "").trim().toLowerCase();
    const era = eraSelect?.value || "";
    const year = yearSelect?.value || "";
    const sort = sortSelect?.value || "date-desc";

    filteredSets = allSets.filter((s) => {
      if (
        q &&
        !(s.name || "").toLowerCase().includes(q) &&
        !(s.id || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      if (era && s.serie?.name !== era) return false;
      if (year && !(s.releaseDate || "").startsWith(year)) return false;
      return true;
    });

    filteredSets.sort((a, b) => {
      if (sort === "date-desc")
        return (b.releaseDate || "").localeCompare(a.releaseDate || "");
      if (sort === "date-asc")
        return (a.releaseDate || "").localeCompare(b.releaseDate || "");
      if (sort === "name-asc")
        return (a.name || "").localeCompare(b.name || "");
      if (sort === "name-desc")
        return (b.name || "").localeCompare(a.name || "");
      if (sort === "cards-desc") {
        const ca = Number(a.cardCount?.total ?? a.cardCount?.official ?? 0);
        const cb = Number(b.cardCount?.total ?? b.cardCount?.official ?? 0);
        return (
          cb - ca || (b.releaseDate || "").localeCompare(a.releaseDate || "")
        );
      }
      if (sort === "cards-asc") {
        const ca = Number(a.cardCount?.total ?? a.cardCount?.official ?? 0);
        const cb = Number(b.cardCount?.total ?? b.cardCount?.official ?? 0);
        return (
          ca - cb || (b.releaseDate || "").localeCompare(a.releaseDate || "")
        );
      }
      if (sort === "era-asc") {
        const ea = a.serie?.name || "";
        const eb = b.serie?.name || "";
        return (
          ea.localeCompare(eb) ||
          (b.releaseDate || "").localeCompare(a.releaseDate || "")
        );
      }
      return 0;
    });

    catalogPage = 1;
    renderCatalog();
  }

  function renderCatalog() {
    if (!filteredSets.length) {
      setsGrid.innerHTML =
        '<div class="col-12 text-center py-5 text-muted">No se encontraron colecciones con esos filtros.</div>';
      if (simPageInfo) simPageInfo.textContent = I18n.t("pack_sim.page_0");
      if (simPrevBtn) simPrevBtn.disabled = true;
      if (simNextBtn) simNextBtn.disabled = true;
      return;
    }

    const totalPages = Math.max(
      1,
      Math.ceil(filteredSets.length / SETS_PER_PAGE),
    );
    if (catalogPage > totalPages) catalogPage = totalPages;
    const start = (catalogPage - 1) * SETS_PER_PAGE;
    const pageSets = filteredSets.slice(start, start + SETS_PER_PAGE);

    if (simPageInfo)
      simPageInfo.textContent = `Página ${catalogPage} de ${totalPages} (${filteredSets.length} colecciones)`;
    if (simPrevBtn) simPrevBtn.disabled = catalogPage <= 1;
    if (simNextBtn) simNextBtn.disabled = catalogPage >= totalPages;

    setsGrid.innerHTML = pageSets
      .map((s) => {
        const logo = window.PackAPI.getSetLogoUrl(s);
        const count = s.cardCount?.total || s.cardCount?.official || "?";
        const date = s.releaseDate || "Fecha desconocida";
        const serie = s.serie?.name || "Pokémon TCG";
        return `
          <div class="sim-set-card">
            <div class="sim-set-logo-wrap">
              ${logo ? `<img src="${logo}" alt="${s.name}" class="sim-set-logo" width="160" height="54" loading="lazy" decoding="async" onerror="if(!this.dataset.enFallback&&/assets\\.tcgdex\\.net\\/(?!en\\/)[a-z]{2}\\//.test(this.src)){this.dataset.enFallback='1';this.src=this.src.replace(/assets\\.tcgdex\\.net\\/(?!en\\/)[a-z]{2}\\//,'assets.tcgdex.net/en/');}else{this.style.display='none';}">` : `<span class="fw-bold">${s.name}</span>`}
            </div>
            <div>
              <h5 class="mb-1 fw-bold">${s.name}</h5>
              <div class="sim-set-meta">
                <span><strong>${I18n.t("pack_sim.era_label")}</strong> ${serie}</span>
                <span><strong>${I18n.t("pack_sim.release_label")}</strong> ${date}</span>
                <span><strong>${I18n.t("pack_sim.cards_label")}</strong> ${count}</span>
              </div>
            </div>
            <button class="btn btn-primary btn-sm w-100 btn-select-set" data-set-id="${s.id}">
              ${I18n.t("pack_sim.choose_packs")}
            </button>
          </div>
        `;
      })
      .join("");

    setsGrid.querySelectorAll(".btn-select-set").forEach((btn) => {
      btn.addEventListener("click", () => {
        const setObj = allSets.find((x) => x.id === btn.dataset.setId);
        if (setObj) selectSet(setObj);
      });
    });
  }

  function selectSet(set) {
    selectedSet = set;
    selectedProfile = window.PackProfiles.getProfileForSet(set);
    const designs = window.PackProfiles.getPackDesignsForSet(set);
    selectedPackDesign = designs[Math.floor(Math.random() * designs.length)];

    selectedSetTitle.textContent = set.name;
    const count = set.cardCount?.total || set.cardCount?.official || "?";
    selectedSetMeta.textContent = `${set.serie?.name || "Pokémon TCG"} · ${set.releaseDate || ""} · ${count} ${I18n.t("pack_sim.cards_unit")}`;

    updateReliabilityBadge(selectedProfile.reliability);
    renderPackDesigns(designs);

    catalogSection.classList.add("d-none");
    packSection.classList.remove("d-none");
    openingStage.classList.add("d-none");
    resultsSection.classList.add("d-none");

    // Fetch full set details from TCGdex to get boosters[].artwork_front if not already present
    if (!Array.isArray(set.boosters) && window.PackAPI?.getSetWithCards) {
      window.PackAPI.getSetWithCards(set.id)
        .then((fullSet) => {
          if (selectedSet?.id === set.id && Array.isArray(fullSet?.boosters) && fullSet.boosters.length > 0) {
            selectedSet = { ...set, ...fullSet };
            const tcgdexDesigns = window.PackProfiles.getPackDesignsForSet(selectedSet);
            selectedPackDesign = tcgdexDesigns[Math.floor(Math.random() * tcgdexDesigns.length)];
            renderPackDesigns(tcgdexDesigns);
          }
        })
        .catch(() => {});
    }
  }

  function updateReliabilityBadge(rel) {
    const map = {
      Oficial: "bg-success",
      Estadística: "bg-info text-dark",
      Documentada: "bg-primary",
      Desconocida: "bg-warning text-dark",
    };
    reliabilityBadge.className = `badge ${map[rel] || "bg-secondary"}`;
    reliabilityBadge.textContent = `${I18n.t("pack_sim.reliability_label")} ${rel}`;
  }

  function getSetEraClass(set) {
    const serieId = (set?.serie?.id || "").toLowerCase();
    const serieName = (set?.serie?.name || "").toLowerCase();
    if (
      serieId.startsWith("sv") ||
      serieName.includes("scarlet") ||
      serieName.includes("escarlata")
    )
      return "era-sv";
    if (
      serieId.startsWith("swsh") ||
      serieName.includes("sword") ||
      serieName.includes("espada")
    )
      return "era-swsh";
    if (
      serieId.startsWith("sm") ||
      serieName.includes("sun") ||
      serieName.includes("sol")
    )
      return "era-sm";
    if (serieId.startsWith("xy") || serieName.includes("xy")) return "era-xy";
    if (
      ["base", "neo", "ecard", "ex", "dp", "pl", "hgss", "bw"].some((k) =>
        serieId.startsWith(k),
      )
    ) {
      return "era-classic";
    }
    return "era-sv";
  }

  function getSetHue(set) {
    const str = set?.id || set?.name || "pokemon";
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
    }
    return hash % 360;
  }

  function buildBoosterPackHtml(design, isSelected = false) {
    const logo = window.PackAPI.getSetLogoUrl(selectedSet);
    const eraClass = getSetEraClass(selectedSet);
    const serieName = selectedSet?.serie?.name || "Pokémon TCG";
    const baseHue = getSetHue(selectedSet);
    const packImgUrl = design.artworkFront || "";

    if (packImgUrl) {
      return `
        <div class="d-flex flex-column align-items-center gap-2">
          <div class="booster-pack ${design.theme} ${eraClass} ${isSelected ? "selected" : ""}" data-design-id="${design.id}" style="--set-hue: ${baseHue}deg; background: transparent; border: none; box-shadow: none;">
            <img src="${packImgUrl}" alt="${design.label}" class="booster-custom-art" style="width: 100%; height: 100%; object-fit: contain; border-radius: 10px; display: block;">
          </div>
          <div class="text-center small text-light opacity-75">
            <div class="fw-semibold text-warning">${design.label}</div>
            <div>${serieName} · ${selectedSet?.id?.toUpperCase() || ""} · ${selectedProfile.packSize} ${I18n.t("pack_sim.cards_tag")}</div>
          </div>
        </div>
      `;
    }

    return `
      <div class="booster-pack ${design.theme} ${eraClass} ${isSelected ? "selected" : ""}" data-design-id="${design.id}" style="--set-hue: ${baseHue}deg;">
        <div class="booster-crimp top"></div>
        <div class="booster-foil-sweep"></div>
        <div class="booster-body">
          <div class="booster-top-meta">
            <span>${serieName}</span>
            <span>${selectedSet?.id?.toUpperCase() || ""}</span>
          </div>
          ${logo ? `<img src="${logo}" alt="${selectedSet.name}" class="booster-logo" decoding="async">` : `<span class="fw-bold">${selectedSet.name}</span>`}
          <div class="booster-footer">
            <span class="booster-pack-tag">${selectedProfile.packSize} ${I18n.t("pack_sim.cards_tag")}</span>
            <div class="booster-art-label">${design.label}</div>
          </div>
        </div>
        <div class="booster-crimp bottom"></div>
      </div>
    `;
  }

  function renderPackDesigns(designs) {
    boosterPacksRow.innerHTML = designs
      .map((d, i) => buildBoosterPackHtml(d, selectedPackDesign ? d.id === selectedPackDesign.id : i === 0))
      .join("");

    boosterPacksRow.querySelectorAll(".booster-pack").forEach((el) => {
      el.addEventListener("click", () => {
        boosterPacksRow
          .querySelectorAll(".booster-pack")
          .forEach((p) => p.classList.remove("selected"));
        el.classList.add("selected");
        selectedPackDesign =
          designs.find((d) => d.id === el.dataset.designId) || designs[0];
      });
    });
  }

  function openProbabilitiesModal() {
    if (!selectedProfile) return;
    const body = document.getElementById("probModalBody");
    const slotsHtml = selectedProfile.slots
      .map((slot) => {
        const weightsList = Object.entries(slot.weights)
          .map(([r, w]) => `<li><strong>${r}:</strong> ${w}%</li>`)
          .join("");
        return `<div class="mb-2"><strong>${slot.name} (${slot.count}x):</strong><ul class="mb-1">${weightsList}</ul></div>`;
      })
      .join("");

    body.innerHTML = `
      <p><strong>Perfil:</strong> ${selectedProfile.name}</p>
      <p><strong>${I18n.t("pack_sim.reliability_label")}</strong> ${selectedProfile.reliability}</p>
      <p><strong>Fuente:</strong> ${selectedProfile.source}</p>
      <p><strong>${I18n.t("pack_sim.last_updated")}</strong> ${selectedProfile.lastUpdated}</p>
      <p class="text-muted small">${selectedProfile.notes}</p>
      <hr>
      <h6>${I18n.t("pack_sim.pack_composition").replace("{size}", selectedProfile.packSize)}</h6>
      ${slotsHtml}
    `;
    const modal = new bootstrap.Modal(document.getElementById("probModal"));
    modal.show();
  }

  let lastPackCount = 1;

  async function startOpening(packCount) {
    if (isOpening || !selectedSet) return;
    lastPackCount = packCount;
    isOpening = true;
    skipRequested = false;

    openingStage.classList.remove("d-none");
    resultsSection.classList.add("d-none");
    stageContent.innerHTML =
      `<div class="text-center py-5"><div class="spinner-border text-warning mb-3"></div><p>${I18n.t("pack_sim.preparing_packs")}</p></div>`;

    try {
      const setDetail = await window.PackAPI.getSetDetail(selectedSet.id);
      if (!setDetail || !setDetail.cards || setDetail.cards.length === 0) {
        throw new Error(I18n.t("pack_sim.no_cards_api"));
      }

      // Generate packs
      const generatedPacks = [];
      const allCardIds = new Set();
      for (let i = 0; i < packCount; i++) {
        const pack = window.PackGenerator.generateSinglePack(
          selectedSet,
          setDetail.cards,
          selectedProfile,
        );
        generatedPacks.push(pack);
        pack.forEach((c) => allCardIds.add(c.id));
      }

      // Fetch full card details (pricing + rarity)
      const detailsMap = await window.PackAPI.getCardDetailsBatch(
        Array.from(allCardIds),
      );
      const enrichedPacks = generatedPacks.map((pack) =>
        pack.map((c) => {
          const full = detailsMap.get(c.id) || c;
          const priceInfo = window.PackPricing.extractCardPrice(full);
          const adjustedPrice = window.PackPricing.calculateAdjustedPrice(
            priceInfo.marketPrice,
            c.condition,
          );
          return {
            ...c,
            ...full,
            condition: c.condition,
            isReverse: c.isReverse,
            marketPrice: priceInfo.marketPrice,
            currency: priceInfo.currency,
            priceSource: priceInfo.source,
            realSalePrice: priceInfo.realSalePrice,
            adjustedPrice,
          };
        }),
      );

      // Animate pack opening
      await playCinematicSequence(enrichedPacks);

      // Record stats after opening
      enrichedPacks.forEach((pack) => {
        window.PackStats.recordPack(pack, selectedProfile.packPrice);
      });
      window.PackStats.recordOpening(selectedSet, enrichedPacks);
      renderStats();
      renderHistory();

      renderResults(enrichedPacks);
    } catch (err) {
      stageContent.innerHTML = `<div class="alert alert-danger">${err.message || "Error al abrir los sobres."}</div>`;
    } finally {
      isOpening = false;
    }
  }

  async function playCinematicSequence(packs) {
    const logo = window.PackAPI.getSetLogoUrl(selectedSet);
    for (let pIdx = 0; pIdx < packs.length; pIdx++) {
      if (skipRequested) break;
      const pack = packs[pIdx];

      // Phase 1 & 2: Presentation & Modern Rip
      stageContent.innerHTML = `
        <div class="pack-rip-wrapper gap-3">
          <div class="small text-uppercase tracking-wide text-warning">${I18n.t("pack_sim.pack_progress").replace("{current}", pIdx + 1).replace("{total}", packs.length)}</div>
          <div class="pack-stage-ambient">
            <div id="packBurstRing" class="pack-burst-ring"></div>
            <div id="packSparkles" class="pack-sparkles"></div>
            <div id="activeStagePack" class="booster-pack ${selectedPackDesign.theme} ${getSetEraClass(selectedSet)}" style="--set-hue: ${getSetHue(selectedSet)}deg;${selectedPackDesign.artworkFront ? " background: transparent; border: none; box-shadow: none;" : ""}">
              <div class="booster-tear-line"></div>
              ${
                selectedPackDesign.artworkFront
                  ? `<img src="${selectedPackDesign.artworkFront}" alt="${selectedPackDesign.label}" class="booster-custom-art" style="width: 100%; height: 100%; object-fit: contain; border-radius: 10px; display: block;">`
                  : `
                    <div class="booster-crimp top"></div>
                    <div class="booster-foil-sweep"></div>
                    <div class="booster-body">
                      <div class="booster-top-meta">
                        <span>${selectedSet?.serie?.name || "Pokémon TCG"}</span>
                        <span>${selectedSet?.id?.toUpperCase() || ""}</span>
                      </div>
                      ${logo ? `<img src="${logo}" class="booster-logo my-auto" decoding="async">` : `<span class="my-auto fw-bold">${selectedSet.name}</span>`}
                      <div class="booster-footer">
                        <span class="booster-pack-tag">${selectedProfile.packSize} ${I18n.t("pack_sim.cards_tag")}</span>
                        <div class="booster-art-label">${selectedPackDesign.label}</div>
                      </div>
                    </div>
                    <div class="booster-crimp bottom"></div>
                  `
              }
            </div>
          </div>
          <div class="d-flex gap-2">
            <button id="btnTearPack" class="btn dex-btn sm px-3">${I18n.t("pack_sim.open_pack_btn")}</button>
            <button id="btnSkipAnim" class="btn dex-btn alt sm px-3">${I18n.t("pack_sim.reveal_all_btn")}</button>
          </div>
        </div>
      `;

      await new Promise((resolve) => {
        const stagePack = document.getElementById("activeStagePack");
        const tearBtn = document.getElementById("btnTearPack");
        let torn = false;

        // Subtle 3D tilt on hover
        stagePack?.addEventListener("mousemove", (e) => {
          if (torn) return;
          const rect = stagePack.getBoundingClientRect();
          const x = (e.clientX - rect.left) / rect.width - 0.5;
          const y = (e.clientY - rect.top) / rect.height - 0.5;
          stagePack.classList.add("tilting");
          stagePack.style.transform = `rotateY(${x * 22}deg) rotateX(${-y * 16}deg) scale(1.04)`;
        });
        stagePack?.addEventListener("mouseleave", () => {
          if (torn) return;
          stagePack.classList.remove("tilting");
          stagePack.style.transform = "";
        });

        const triggerTear = () => {
          if (torn) return;
          torn = true;
          stagePack?.classList.remove("tilting");
          if (stagePack) stagePack.style.transform = "";
          try {
            window.PackAudio?.playPackTear();
          } catch (_) {}
          stagePack?.classList.add("stage-pack-ripping");
          document.getElementById("packBurstRing")?.classList.add("active");

          // Spawn lightweight golden sparkles
          const sparklesEl = document.getElementById("packSparkles");
          if (sparklesEl) {
            const angles = [-70, -40, -15, 15, 40, 70, 110, 145, -145, -110];
            sparklesEl.innerHTML = angles
              .map((deg, idx) => {
                const rad = (deg * Math.PI) / 180;
                const dist = 75 + (idx % 3) * 35;
                const tx = Math.round(Math.cos(rad) * dist);
                const ty = Math.round(Math.sin(rad) * dist);
                const delay = (0.18 + (idx % 4) * 0.05).toFixed(2);
                return `<span class="pack-sparkle" style="--tx:${tx}px;--ty:${ty}px;--delay:${delay}s"></span>`;
              })
              .join("");
          }

          setTimeout(resolve, 950);
        };

        document
          .getElementById("btnSkipAnim")
          ?.addEventListener("click", () => {
            skipRequested = true;
            resolve();
          });
        tearBtn?.addEventListener("click", triggerTear);
        stagePack?.addEventListener("click", triggerTear);
      });

      if (skipRequested) break;

      // Phase 3 & 4: Card-by-card 3D reveal
      for (let cIdx = 0; cIdx < pack.length; cIdx++) {
        if (skipRequested) break;
        const card = pack[cIdx];
        const imgUrl = window.PackAPI.getCardImageUrl(card, "high");
        const tierClass = `rarity-tier-${card.rarityTier || 3}`;

        // Preload next card image in background to avoid decode stutter
        if (cIdx + 1 < pack.length) {
          const nextImg = new Image();
          nextImg.decoding = "async";
          nextImg.src = window.PackAPI.getCardImageUrl(pack[cIdx + 1], "high");
        }

        const remaining = pack.length - 1 - cIdx;
        stageContent.innerHTML = `
          <div class="d-flex flex-column align-items-center gap-3">
            <div class="small text-light opacity-75">${I18n.t("pack_sim.card_progress").replace("{pack}", pIdx + 1).replace("{totalPacks}", packs.length).replace("{card}", cIdx + 1).replace("{totalCards}", pack.length)}</div>
            <div class="reveal-stack-wrap">
              ${remaining >= 2 ? '<div class="reveal-stack-shadow layer-2"></div>' : ""}
              ${remaining >= 1 ? '<div class="reveal-stack-shadow layer-1"></div>' : ""}
              <div id="revealSlot" class="reveal-card-slot ${tierClass}">
                <div class="reveal-rarity-burst"></div>
                <div class="reveal-card-inner">
                  <div class="reveal-card-face reveal-card-back" style="padding: 0; overflow: hidden;">
                    <img src="../assets/img/packs/cardback.jpg" alt="Pokémon TCG Card Back" style="width: 100%; height: 100%; object-fit: cover; border-radius: inherit; display: block;" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';">
                    <div class="card-back-emblem" style="display: none;"></div>
                  </div>
                  <div class="reveal-card-face reveal-card-front card-img-wrap ${card.condition.cssClass}" style="${window.PackCondition ? window.PackCondition.ensureWearStyle(card.condition) : card.condition.wearStyle || ""}">
                    <img src="${imgUrl}" alt="${card.name}" decoding="async">
                  </div>
                </div>
              </div>
            </div>
            <div id="revealCardInfo" class="reveal-card-info text-center opacity-0">
              <div class="fw-bold fs-5">${card.name}</div>
              <div class="small text-warning">${card.rarity || "Common"} · ${card.condition.label} · ${window.PackPricing.formatMoney(card.adjustedPrice, card.currency)}</div>
            </div>
            <div class="d-flex gap-2">
              <button id="btnNextCard" class="btn dex-btn sm d-none">Siguiente carta</button>
              <button id="btnSkipAnim2" class="btn dex-btn alt sm">Saltar todo</button>
            </div>
          </div>
        `;

        await new Promise((resolve) => {
          const slot = document.getElementById("revealSlot");
          const nextBtn = document.getElementById("btnNextCard");
          const info = document.getElementById("revealCardInfo");

          document
            .getElementById("btnSkipAnim2")
            ?.addEventListener("click", () => {
              skipRequested = true;
              resolve();
            });

          slot?.addEventListener(
            "click",
            () => {
              slot.classList.add("flipped");
              window.PackAudio.playCardFlip(card.rarityTier);
              info.classList.remove("opacity-0");
              info.classList.add("revealed");
              nextBtn.classList.remove("d-none");

              // Enable 3D tilt on revealed card
              const inner = slot.querySelector(".reveal-card-inner");
              slot.addEventListener("mousemove", (e) => {
                if (!inner) return;
                const rect = slot.getBoundingClientRect();
                const x = (e.clientX - rect.left) / rect.width - 0.5;
                const y = (e.clientY - rect.top) / rect.height - 0.5;
                slot.classList.add("tilting");
                inner.style.transform = `rotateY(${180 + x * 20}deg) rotateX(${-y * 16}deg) scale(1.05)`;
              });
              slot.addEventListener("mouseleave", () => {
                if (!inner) return;
                slot.classList.remove("tilting");
                inner.style.transform = "";
              });

              // Allow advancing to next card by clicking the revealed card
              slot.addEventListener("click", () => resolve(), { once: true });
            },
            { once: true },
          );

          nextBtn?.addEventListener("click", resolve);
        });
      }
    }

    openingStage.classList.add("d-none");
  }

  function renderResults(packs) {
    const allCards = packs.flat();
    const totalValue = allCards.reduce(
      (sum, c) => sum + (c.adjustedPrice || 0),
      0,
    );
    const totalCost =
      typeof selectedProfile.packPrice === "number"
        ? selectedProfile.packPrice * packs.length
        : null;
    const roi =
      totalCost !== null
        ? window.PackPricing.calculateROI(totalValue, totalCost)
        : null;

    const bestCard = allCards.reduce(
      (best, c) =>
        (c.adjustedPrice || 0) > (best?.adjustedPrice || 0) ? c : best,
      allCards[0],
    );
    const damagedCount = allCards.filter((c) =>
      window.PackCondition.isDamaged(c.condition),
    ).length;

    resultsSummary.innerHTML = `
      <div class="row g-3 text-center">
        <div class="col-6 col-md-3">
          <div class="sim-stat-box">
            <div class="sim-stat-val">${allCards.length}</div>
            <div class="sim-stat-label">${I18n.t("pack_sim.cards_obtained_packs").replace("{count}", packs.length)}</div>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="sim-stat-box">
            <div class="sim-stat-val text-success">${totalValue.toFixed(2)} €</div>
            <div class="sim-stat-label">${I18n.t("pack_sim.total_adjusted_value")}</div>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="sim-stat-box">
            <div class="sim-stat-val">${roi !== null ? `${roi >= 0 ? "+" : ""}${roi.toFixed(1)}%` : "N/D"}</div>
            <div class="sim-stat-label">${I18n.t("pack_sim.roi_label")}${totalCost ? ` (${I18n.t("pack_sim.cost_label")} ${totalCost.toFixed(2)} €)` : ""}</div>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="sim-stat-box">
            <div class="sim-stat-val text-warning">${bestCard ? bestCard.name : "-"}</div>
            <div class="sim-stat-label">${I18n.t("pack_sim.best_card_damaged").replace("{count}", damagedCount)}</div>
          </div>
        </div>
      </div>
    `;

    lastOpenedCards = allCards;
    populateResultsFilters(allCards);
    if (resultsSearch) resultsSearch.value = "";
    if (resultsFilterRarity) resultsFilterRarity.value = "";
    if (resultsFilterCondition) {
      resultsFilterCondition.value = "";
      syncConditionDropdownUI();
    }
    if (resultsSort) resultsSort.value = "order";

    applyResultsFilters();

    resultsSection.classList.remove("d-none");
  }

  const CONDITION_LABELS = {
    es: {
      mint: "Perfecta (Mint)",
      near_mint: "Casi perfecta (Near Mint)",
      excellent: "Excelente",
      good: "Buena",
      light_played: "Ligeramente jugada",
      played: "Jugada",
      heavy_played: "Muy jugada",
      poor: "Pobre / Dañada",
      destroyed: "Destrozada",
    },
    en: {
      mint: "Mint",
      near_mint: "Near Mint",
      excellent: "Excellent",
      good: "Good",
      light_played: "Light Played",
      played: "Played",
      heavy_played: "Heavy Played",
      poor: "Poor",
      destroyed: "Destroyed",
    },
    fr: {
      mint: "Neuve (Mint)",
      near_mint: "Quasi neuve (Near Mint)",
      excellent: "Excellente",
      good: "Bonne",
      light_played: "Légèrement jouée",
      played: "Jouée",
      heavy_played: "Très jouée",
      poor: "Abîmée",
      destroyed: "Détruite",
    },
    de: {
      mint: "Makellos (Mint)",
      near_mint: "Nahezu makellos (Near Mint)",
      excellent: "Sehr gut",
      good: "Gut",
      light_played: "Leicht gespielt",
      played: "Gespielt",
      heavy_played: "Stark gespielt",
      poor: "Schlecht",
      destroyed: "Zerstört",
    },
    it: {
      mint: "Perfetta (Mint)",
      near_mint: "Quasi perfetta (Near Mint)",
      excellent: "Eccellente",
      good: "Buona",
      light_played: "Leggermente giocata",
      played: "Giocata",
      heavy_played: "Molto giocata",
      poor: "Rovinata",
      destroyed: "Distrutta",
    },
    pt: {
      mint: "Perfeita (Mint)",
      near_mint: "Quase perfeita (Near Mint)",
      excellent: "Excelente",
      good: "Boa",
      light_played: "Levemente jogada",
      played: "Jogada",
      heavy_played: "Muito jogada",
      poor: "Danificada",
      destroyed: "Destruída",
    },
    ja: {
      mint: "完全美品 (Mint)",
      near_mint: "美品 (Near Mint)",
      excellent: "良品 (Excellent)",
      good: "並品 (Good)",
      light_played: "微傷 (Light Played)",
      played: "プレイ用 (Played)",
      heavy_played: "傷多め (Heavy Played)",
      poor: "傷あり (Poor)",
      destroyed: "破損 (Destroyed)",
    },
    zh: {
      mint: "完美品相 (Mint)",
      near_mint: "近完美 (Near Mint)",
      excellent: "极佳 (Excellent)",
      good: "良好 (Good)",
      light_played: "轻微使用 (Light Played)",
      played: "有使用痕迹 (Played)",
      heavy_played: "重度使用 (Heavy Played)",
      poor: "较差 (Poor)",
      destroyed: "损毁 (Destroyed)",
    },
  };

  function getConditionFullLabel(cond) {
    if (!cond) return "";
    const lang = (window.I18n?.currentLang || "es").toLowerCase().split("-")[0];
    return (
      CONDITION_LABELS[lang]?.[cond.id] ||
      CONDITION_LABELS.en?.[cond.id] ||
      cond.label ||
      cond.shortLabel
    );
  }

  function syncConditionDropdownUI() {
    if (!resultsFilterConditionBtn || !resultsFilterCondition) return;
    const val = resultsFilterCondition.value || "";
    const contentEl = resultsFilterConditionBtn.querySelector(
      ".cond-dropdown-btn-content",
    );
    if (!contentEl) return;

    if (!val || !conditionMetaMap.has(val)) {
      contentEl.innerHTML = I18n.t("pack_sim.all_conditions");
    } else {
      const { cond, label } = conditionMetaMap.get(val);
      contentEl.innerHTML = `<span class="badge ${cond.badgeClass}">${cond.shortLabel}</span><span class="cond-dropdown-label">${label}</span>`;
    }

    if (resultsFilterConditionMenu) {
      resultsFilterConditionMenu
        .querySelectorAll(".cond-dropdown-item")
        .forEach((item) => {
          const isSelected = (item.dataset.value || "") === val;
          item.classList.toggle("active", isSelected);
          item.setAttribute("aria-selected", isSelected ? "true" : "false");
        });
    }
  }

  function closeConditionDropdown() {
    if (!resultsFilterConditionWrap || !resultsFilterConditionBtn) return;
    resultsFilterConditionWrap.classList.remove("open");
    resultsFilterConditionBtn.setAttribute("aria-expanded", "false");
  }

  if (resultsFilterConditionBtn && resultsFilterConditionWrap) {
    resultsFilterConditionBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = resultsFilterConditionWrap.classList.toggle("open");
      resultsFilterConditionBtn.setAttribute(
        "aria-expanded",
        isOpen ? "true" : "false",
      );
    });

    document.addEventListener("click", (e) => {
      if (!resultsFilterConditionWrap.contains(e.target)) {
        closeConditionDropdown();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeConditionDropdown();
      }
    });
  }

  function populateResultsFilters(cards) {
    if (resultsFilterRarity) {
      const rarities = [
        ...new Set(cards.map((c) => c.rarity || "Common")),
      ].sort((a, b) => a.localeCompare(b));
      resultsFilterRarity.innerHTML =
        `<option value="">${I18n.t("pack_sim.all_rarities")}</option>`;
      rarities.forEach((r) => {
        resultsFilterRarity.innerHTML += `<option value="${r}">${r}</option>`;
      });
    }
    if (resultsFilterCondition) {
      const CONDITION_ORDER = [
        "mint",
        "near_mint",
        "excellent",
        "good",
        "light_played",
        "played",
        "heavy_played",
        "poor",
        "destroyed",
        "worthless",
      ];
      const seen = new Map();
      cards.forEach((c) => {
        if (c.condition?.id && !seen.has(c.condition.id)) {
          seen.set(c.condition.id, {
            cond: c.condition,
            label: getConditionFullLabel(c.condition),
          });
        }
      });
      conditionMetaMap = seen;

      const currentVal = resultsFilterCondition.value;
      resultsFilterCondition.innerHTML =
        `<option value="">${I18n.t("pack_sim.all_conditions")}</option>`;
      CONDITION_ORDER.forEach((id) => {
        if (seen.has(id)) {
          resultsFilterCondition.innerHTML += `<option value="${id}">${seen.get(id).label}</option>`;
        }
      });
      if (currentVal && seen.has(currentVal)) {
        resultsFilterCondition.value = currentVal;
      }

      if (resultsFilterConditionMenu) {
        let menuHtml = `<li class="cond-dropdown-item" role="option" data-value="" aria-selected="false"><span class="cond-dropdown-label">${I18n.t("pack_sim.all_conditions")}</span></li>`;
        CONDITION_ORDER.forEach((id) => {
          if (seen.has(id)) {
            const { cond, label } = seen.get(id);
            menuHtml += `<li class="cond-dropdown-item" role="option" data-value="${id}" aria-selected="false"><span class="badge ${cond.badgeClass}">${cond.shortLabel}</span><span class="cond-dropdown-label">${label}</span></li>`;
          }
        });
        resultsFilterConditionMenu.innerHTML = menuHtml;

        resultsFilterConditionMenu
          .querySelectorAll(".cond-dropdown-item")
          .forEach((item) => {
            item.addEventListener("click", () => {
              const val = item.dataset.value || "";
              resultsFilterCondition.value = val;
              resultsFilterCondition.dispatchEvent(new Event("change"));
              syncConditionDropdownUI();
              closeConditionDropdown();
            });
          });
      }

      syncConditionDropdownUI();
    }
  }

  function applyResultsFilters() {
    const q = (resultsSearch?.value || "").trim().toLowerCase();
    const rarity = resultsFilterRarity?.value || "";
    const condition = resultsFilterCondition?.value || "";
    const sort = resultsSort?.value || "order";

    let filtered = lastOpenedCards
      .map((card, idx) => ({ card, idx }))
      .filter(({ card }) => {
        if (q && !(card.name || "").toLowerCase().includes(q)) return false;
        if (rarity && (card.rarity || "Common") !== rarity) return false;
        if (condition && card.condition?.id !== condition) return false;
        return true;
      });

    if (sort === "price-desc") {
      filtered.sort(
        (a, b) => (b.card.adjustedPrice || 0) - (a.card.adjustedPrice || 0),
      );
    } else if (sort === "price-asc") {
      filtered.sort(
        (a, b) => (a.card.adjustedPrice || 0) - (b.card.adjustedPrice || 0),
      );
    } else if (sort === "rarity-desc") {
      filtered.sort(
        (a, b) =>
          (b.card.rarityTier || 0) - (a.card.rarityTier || 0) ||
          (b.card.adjustedPrice || 0) - (a.card.adjustedPrice || 0),
      );
    } else if (sort === "rarity-asc") {
      filtered.sort(
        (a, b) =>
          (a.card.rarityTier || 0) - (b.card.rarityTier || 0) ||
          (a.card.adjustedPrice || 0) - (b.card.adjustedPrice || 0),
      );
    } else if (sort === "name-asc") {
      filtered.sort((a, b) =>
        (a.card.name || "").localeCompare(b.card.name || ""),
      );
    } else if (sort === "name-desc") {
      filtered.sort((a, b) =>
        (b.card.name || "").localeCompare(a.card.name || ""),
      );
    }

    if (!filtered.length) {
      resultsGrid.innerHTML =
        `<div class="col-12 text-center py-4 text-muted">${I18n.t("pack_sim.no_cards_match")}</div>`;
      return;
    }

    resultsGrid.innerHTML = filtered
      .map(({ card, idx }) => {
        const imgUrl = window.PackAPI.getCardImageUrl(card, "low");
        return `
          <div class="sim-result-card rarity-tier-${card.rarityTier || 3}" data-card-idx="${idx}">
            <div class="card-img-wrap ${card.condition.cssClass}" style="${window.PackCondition ? window.PackCondition.ensureWearStyle(card.condition) : card.condition.wearStyle || ""}">
              <img src="${imgUrl}" alt="${card.name}" width="245" height="342" loading="lazy" decoding="async">
            </div>
            <div class="fw-bold small text-truncate">${card.name}</div>
            <div class="d-flex justify-content-between align-items-center small">
              <span class="badge bg-secondary">${card.rarity || "Common"}</span>
              <span class="badge ${card.condition.badgeClass}">${card.condition.shortLabel}</span>
            </div>
            <div class="small fw-semibold text-end">${window.PackPricing.formatMoney(card.adjustedPrice, card.currency)}</div>
          </div>
        `;
      })
      .join("");

    resultsGrid.querySelectorAll(".sim-result-card").forEach((el) => {
      el.addEventListener("click", () => {
        const card = lastOpenedCards[parseInt(el.dataset.cardIdx, 10)];
        if (card) openCardModal(card);
      });
    });
  }

  function openCardModal(card) {
    const body = document.getElementById("simCardModalBody");
    const imgUrl = window.PackAPI.getCardImageUrl(card, "high");
    body.innerHTML = `
      <div class="row g-3 align-items-center">
        <div class="col-md-5 text-center">
          <div class="card-img-wrap ${card.condition.cssClass} d-inline-block" style="${window.PackCondition ? window.PackCondition.ensureWearStyle(card.condition) : card.condition.wearStyle || ""}">
            <img src="${imgUrl}" alt="${card.name}" class="img-fluid rounded">
          </div>
        </div>
        <div class="col-md-7">
          <h4>${card.name}</h4>
          <p class="text-muted mb-2">${card.setName} · #${card.localId || card.id}</p>
          <ul class="list-group list-group-flush">
            <li class="list-group-item d-flex justify-content-between"><span>${I18n.t("pack_sim.rarity_label")}</span><strong>${card.rarity || "Common"}</strong></li>
            <li class="list-group-item d-flex justify-content-between"><span>${I18n.t("pack_sim.condition_label")}</span><strong>${card.condition.label} (${Math.round(card.condition.multiplier * 100)}%)</strong></li>
            <li class="list-group-item d-flex justify-content-between"><span>${I18n.t("pack_sim.market_price_label").replace("{source}", card.priceSource)}</span><strong>${window.PackPricing.formatMoney(card.marketPrice, card.currency)}</strong></li>
            <li class="list-group-item d-flex justify-content-between"><span>${I18n.t("pack_sim.adjusted_value_label")}</span><strong class="text-success">${window.PackPricing.formatMoney(card.adjustedPrice, card.currency)}</strong></li>
          </ul>
        </div>
      </div>
    `;
    const modal = new bootstrap.Modal(document.getElementById("simCardModal"));
    modal.show();
  }

  function renderStats() {
    if (!statsPanel) return;
    const s = window.PackStats.getStats();
    const profitClass = s.profit >= 0 ? "text-success" : "text-danger";

    const rarityRows = Object.entries(s.rarityCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([r, count]) => {
        const pct =
          s.cardsObtained > 0
            ? ((count / s.cardsObtained) * 100).toFixed(1)
            : "0.0";
        return `
          <div class="mb-1">
            <div class="d-flex justify-content-between small">
              <span>${r}</span><span>${count} (${pct}%)</span>
            </div>
            <div class="progress" style="height: 6px;">
              <div class="progress-bar" style="width: ${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join("");

    statsPanel.innerHTML = `
      <div class="sim-stats-grid mb-3">
        <div class="sim-stat-box"><div class="sim-stat-val">${s.packsOpened}</div><div class="sim-stat-label">Sobres abiertos</div></div>
        <div class="sim-stat-box"><div class="sim-stat-val">${s.cardsObtained}</div><div class="sim-stat-label">${I18n.t("pack_sim.cards_obtained")}</div></div>
        <div class="sim-stat-box"><div class="sim-stat-val">${s.moneySpent.toFixed(2)} €</div><div class="sim-stat-label">Dinero invertido</div></div>
        <div class="sim-stat-box"><div class="sim-stat-val text-success">${s.totalValue.toFixed(2)} €</div><div class="sim-stat-label">Valor conseguido</div></div>
        <div class="sim-stat-box"><div class="sim-stat-val ${profitClass}">${s.profit >= 0 ? "+" : ""}${s.profit.toFixed(2)} €</div><div class="sim-stat-label">Beneficio / Pérdida</div></div>
        <div class="sim-stat-box"><div class="sim-stat-val">${s.roi !== null ? `${s.roi}%` : "N/D"}</div><div class="sim-stat-label">Rentabilidad</div></div>
        <div class="sim-stat-box"><div class="sim-stat-val">${s.damagedCards}</div><div class="sim-stat-label">${I18n.t("pack_sim.damaged_cards")}</div></div>
        <div class="sim-stat-box"><div class="sim-stat-val text-truncate">${s.mostExpensiveCard ? s.mostExpensiveCard.name : "-"}</div><div class="sim-stat-label">Carta más cara</div></div>
      </div>
      ${rarityRows ? `<div class="mt-2"><h6>${I18n.t("pack_sim.rarity_dist_title")}</h6>${rarityRows}</div>` : ""}
    `;
  }

  function renderHistory() {
    if (!historyList) return;
    const { history } = window.PackStats.getStats();
    if (!history || history.length === 0) {
      historyList.innerHTML =
        '<p class="text-muted small mb-0">Aún no has abierto sobres en esta sesión.</p>';
      return;
    }

    historyList.innerHTML = history
      .map(
        (entry) => `
        <div class="sim-history-item d-flex flex-wrap align-items-center justify-content-between gap-2 p-2 rounded border">
          <div>
            <div class="fw-semibold small">${entry.setName} <span class="text-muted fw-normal">(${I18n.t("pack_sim.history_entry_meta").replace("{packs}", entry.packCount).replace("{cards}", entry.cardCount)})</span></div>
            <div class="small text-muted">${entry.timestamp}${entry.bestCard ? ` · Mejor carta: <strong>${entry.bestCard.name}</strong> (${entry.bestCard.rarity})` : ""}</div>
          </div>
          <div class="fw-bold text-success small">${entry.totalValue.toFixed(2)} €</div>
        </div>
      `,
      )
      .join("");
  }
})();
