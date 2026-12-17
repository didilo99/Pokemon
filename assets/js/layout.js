// ==========================================================================
// [SECCIÓN: MÓDULO LAYOUT]
// Lógica JavaScript para 'layout' (datos, eventos y renderizado en el DOM).
// ==========================================================================

/**
 * Shared Header & Footer Layout Component
 * Automatically renders the top bar, navigation menu, and footer across all pages
 * so menu/header/footer updates only need to be made in this single file.
 */
(function () {
  const isSubpage = window.location.pathname
    .replace(/\\/g, "/")
    .includes("/pages/");
  const base = isSubpage ? "../" : "";
  const pathParts = window.location.pathname.replace(/\\/g, "/").split("/");
  const currentPage = pathParts[pathParts.length - 1] || "index.html";

  const NAV_GROUPS = [
    {
      id: "mundoDropdown",
      i18n: "footer.nav_world",
      label: "Mundo Pokémon",
      items: [
        { href: "index.html", i18n: "nav.pokemon", label: "Pokémon" },
        { href: "pages/regions.html", i18n: "nav.regions", label: "Regiones" },
        {
          href: "pages/generations.html",
          i18n: "nav.generations",
          label: "Generaciones",
        },
        {
          href: "pages/locations.html",
          i18n: "nav.locations",
          label: "Localizaciones",
        },
        { href: "pages/breeding.html", i18n: "nav.breeding", label: "Crianza" },
        {
          href: "pages/habitats.html",
          i18n: "nav.habitats",
          label: "Hábitats",
        },
        { href: "pages/shapes.html", i18n: "nav.shapes", label: "Formas" },
        {
          href: "pages/capture-calculator.html",
          i18n: "nav.capture_calc",
          label: "Calculadora de Captura",
        },
      ],
    },
    {
      id: "combateDropdown",
      i18n: "footer.nav_combat",
      label: "Combate",
      items: [
        {
          href: "pages/battle.html",
          i18n: "nav.battle",
          label: "Simulador de Combate",
        },
        { href: "pages/moves.html", i18n: "nav.moves", label: "Movimientos" },
        {
          href: "pages/abilities.html",
          i18n: "nav.abilities",
          label: "Habilidades",
        },
        {
          href: "pages/types.html",
          i18n: "nav.types",
          label: "Tabla de Tipos",
        },
        {
          href: "pages/natures.html",
          i18n: "nav.natures",
          label: "Naturalezas",
        },
        {
          href: "pages/machines.html",
          i18n: "nav.machines",
          label: "Máquinas",
        },
        {
          href: "pages/contests.html",
          i18n: "nav.contests",
          label: "Concursos",
        },
      ],
    },
    {
      id: "coleccionDropdown",
      i18n: "footer.nav_collection",
      label: "Colección",
      items: [
        { href: "pages/items.html", i18n: "nav.items", label: "Objetos" },
        { href: "pages/berries.html", i18n: "nav.berries", label: "Bayas" },
        { href: "pages/games.html", i18n: "nav.games", label: "Juegos" },
        { href: "pages/cards.html", i18n: "nav.cards", label: "Cartas TCG" },
        {
          href: "pages/tcg-sets.html",
          i18n: "nav.tcg_sets",
          label: "Sets TCG",
        },
        {
          href: "pages/pack-simulator.html",
          i18n: "nav.pack_simulator",
          label: "Abrir sobres Pokémon",
        },
        {
          href: "pages/my-album.html",
          i18n: "nav.my_album",
          label: "Mi Álbum",
        },
      ],
    },
  ];

  const LANGUAGES = [
    { code: "es", flag: "espana.png", label: "Español" },
    { code: "en", flag: "reino-unido.png", label: "English" },
    { code: "fr", flag: "francia.png", label: "Français" },
    { code: "de", flag: "alemania.png", label: "Deutsch" },
    { code: "it", flag: "italia.png", label: "Italiano" },
    { code: "pt", flag: "portugal.png", label: "Português" },
    { code: "ja", flag: "japon.png", label: "日本語" },
    { code: "zh-tw", flag: "china.png", label: "中文" },
  ];

  function buildTopBar(titleText, titleI18n) {
    const titleAttr = titleI18n ? ` data-i18n="${titleI18n}"` : "";
    const langItems = LANGUAGES.map(
      (l) =>
        `<li><a class="dropdown-item d-flex align-items-center gap-2" href="#" data-lang="${l.code}"><img src="${base}assets/img/flags/${l.flag}" width="20" height="20"> ${l.label}</a></li>`,
    ).join("\n");

    const breadcrumbHtml = isSubpage
      ? `<nav class="dex-breadcrumb" aria-label="Ruta de navegación" data-i18n-aria-label="nav.breadcrumb"><a href="../index.html"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg><span data-i18n="nav.home">Inicio</span></a><span class="dex-breadcrumb-sep" aria-hidden="true"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg></span><span class="dex-breadcrumb-current" aria-current="page"${titleAttr}>${titleText}</span></nav>`
      : "";

    return `
      <div class="dex-top">
        <div class="inner container-fluid">
          <div class="d-flex align-items-center justify-content-between">
            <a href="${base}index.html" class="brand">
              <img src="${base}assets/icon/logo.webp" alt="Logo" class="title-logo" width="60" height="60" />
              <h1 class="title mb-0"${titleAttr}>${titleText}</h1>
            </a>
            <div class="d-flex align-items-center gap-3 flex-shrink-0">
              ${breadcrumbHtml}
              <div class="d-flex align-items-center gap-2">
                <div class="dropdown d-inline-block flex-shrink-0">
                  <button class="btn btn-sm dropdown-toggle dex-select d-flex align-items-center gap-2" type="button" id="langDropdown" data-bs-toggle="dropdown" aria-expanded="false">
                    <img id="currentFlag" src="${base}assets/img/flags/espana.png" alt="ES" width="20" height="20" />
                    <span id="currentLangLabel">ES</span>
                  </button>
                  <ul class="dropdown-menu dropdown-menu-end dex-dropdown-menu" aria-labelledby="langDropdown">
                    ${langItems}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>`;
  }

  function buildNav() {
    return NAV_GROUPS.map((group) => {
      const hasActive = group.items.some(
        (item) =>
          item.href.endsWith("/" + currentPage) || item.href === currentPage,
      );
      const itemsHtml = group.items
        .map((item) => {
          const isActive =
            item.href.endsWith("/" + currentPage) || item.href === currentPage;
          return `<li><a class="dropdown-item${isActive ? " active" : ""}" href="${base}${item.href}" data-i18n="${item.i18n}">${item.label}</a></li>`;
        })
        .join("\n");

      return `
        <li class="nav-item dropdown d-inline-block">
          <a class="nav-link dropdown-toggle${hasActive ? " active" : ""}" href="#" id="${group.id}" role="button" data-bs-toggle="dropdown" aria-expanded="false" data-i18n="${group.i18n}">
            ${group.label}
          </a>
          <ul class="dropdown-menu dex-dropdown-menu" aria-labelledby="${group.id}">
            ${itemsHtml}
          </ul>
        </li>`;
    }).join("\n");
  }

  function buildFooterInner() {
    return `
  <div class="inner container-fluid">
    <div class="footer-grid">
      <!-- Links Column -->
      <div class="footer-nav-group">
        <div class="footer-nav-col">
          <h4>
            <i data-lucide="globe" class="title-icon"></i>
            <span data-i18n="footer.nav_world">Mundo Pokémon</span>
          </h4>
          <ul class="footer-nav-list">
            <li><a href="${base}index.html" class="footer-link" data-i18n="footer.pokemon">Pokémon</a></li>
            <li><a href="${base}pages/regions.html" class="footer-link" data-i18n="footer.regions">Regiones</a></li>
            <li><a href="${base}pages/generations.html" class="footer-link" data-i18n="footer.generations">Generaciones</a></li>
            <li><a href="${base}pages/locations.html" class="footer-link" data-i18n="nav.locations">Localizaciones</a></li>
            <li><a href="${base}pages/breeding.html" class="footer-link" data-i18n="nav.breeding">Crianza</a></li>
            <li><a href="${base}pages/habitats.html" class="footer-link" data-i18n="nav.habitats">Hábitats</a></li>
            <li><a href="${base}pages/shapes.html" class="footer-link" data-i18n="nav.shapes">Formas</a></li>
            <li><a href="${base}pages/capture-calculator.html" class="footer-link" data-i18n="nav.capture_calc">Calculadora de Captura</a></li>
          </ul>
        </div>
        <div class="footer-nav-col">
          <h4>
            <i data-lucide="swords" class="title-icon"></i>
            <span data-i18n="footer.nav_combat">Combate</span>
          </h4>
          <ul class="footer-nav-list">
            <li><a href="${base}pages/battle.html" class="footer-link" data-i18n="nav.battle">Simulador de Combate</a></li>
            <li><a href="${base}pages/moves.html" class="footer-link" data-i18n="footer.moves">Movimientos</a></li>
            <li><a href="${base}pages/abilities.html" class="footer-link" data-i18n="footer.abilities">Habilidades</a></li>
            <li><a href="${base}pages/types.html" class="footer-link" data-i18n="nav.types">Tabla de Tipos</a></li>
            <li><a href="${base}pages/natures.html" class="footer-link" data-i18n="footer.natures">Naturalezas</a></li>
            <li><a href="${base}pages/machines.html" class="footer-link" data-i18n="nav.machines">Máquinas</a></li>
            <li><a href="${base}pages/contests.html" class="footer-link" data-i18n="nav.contests">Concursos</a></li>
          </ul>
        </div>
        <div class="footer-nav-col">
          <h4>
            <i data-lucide="layers" class="title-icon"></i>
            <span data-i18n="footer.nav_collection">Colección</span>
          </h4>
          <ul class="footer-nav-list">
            <li><a href="${base}pages/items.html" class="footer-link" data-i18n="footer.items">Objetos</a></li>
            <li><a href="${base}pages/berries.html" class="footer-link" data-i18n="nav.berries">Bayas</a></li>
            <li><a href="${base}pages/games.html" class="footer-link" data-i18n="footer.games">Juegos</a></li>
            <li><a href="${base}pages/cards.html" class="footer-link" data-i18n="nav.cards">Cartas TCG</a></li>
            <li><a href="${base}pages/tcg-sets.html" class="footer-link" data-i18n="nav.tcg_sets">Sets TCG</a></li>
            <li><a href="${base}pages/pack-simulator.html" class="footer-link" data-i18n="nav.pack_simulator">Abrir sobres Pokémon</a></li>
            <li><a href="${base}pages/my-album.html" class="footer-link" data-i18n="nav.my_album">Mi Álbum</a></li>
          </ul>
        </div>
        <div class="footer-nav-col">
          <h4>
            <i data-lucide="shield-check" class="title-icon"></i>
            <span data-i18n="footer.legal_and_system">Legal y Sistema</span>
          </h4>
          <ul class="footer-nav-list">
            <li><a href="${base}pages/tutorials.html" class="footer-link" data-i18n="footer.tutorials">Tutoriales de Herramientas</a></li>
            <li><a href="${base}pages/api_info.html" class="footer-link" data-i18n="footer.api_info">Estado de APIs</a></li>
            <li><a href="${base}pages/aviso-legal.html" class="footer-link" data-i18n="footer.legal_notice">Aviso Legal</a></li>
            <li><a href="${base}pages/politica-privacidad.html" class="footer-link" data-i18n="footer.privacy_policy">Política de Privacidad</a></li>
            <li><a href="${base}pages/politica-cookies.html" class="footer-link" data-i18n="footer.cookies_policy">Política de Cookies</a></li>
            <li><a href="${base}pages/faq.html" class="footer-link" data-i18n="footer.faq">Preguntas Frecuentes</a></li>
          </ul>
        </div>
      </div>

      <!-- Cache Status Column -->
      <div class="footer-stats">
        <h4>
          <i data-lucide="database" class="title-icon"></i>
          <span data-i18n="footer.status_title">Estado de la Base de Datos</span>
        </h4>
        <div class="stat-item">
          <span class="stat-icon"><i data-lucide="refresh-cw"></i></span>
          <div class="stat-info">
            <span class="stat-label" data-i18n="footer.last_sync">Última sincronización</span>
            <span class="stat-value" id="cacheLastSync">...</span>
          </div>
        </div>
        <div class="stat-item">
          <span class="stat-icon"><i data-lucide="package"></i></span>
          <div class="stat-info">
            <span class="stat-label" data-i18n="footer.cached_data">Datos en caché</span>
            <span class="stat-value" id="cacheTotalCount">...</span>
          </div>
        </div>

        <div class="sync-btn-container">
          <button id="deepSyncPokeApiBtn" class="dex-btn-deep-sync">
            <span><i data-lucide="rocket"></i></span>
            <span data-i18n="footer.deep_sync_btn">Sincronización Profunda</span>
          </button>
          <p class="sync-warning" data-i18n="footer.deep_sync_warning">
            Esto descargará miles de registros. Tardará varios minutos.
          </p>

          <button id="syncPokeApiBtn" class="dex-btn-sync">
            <span><i data-lucide="zap"></i></span>
            <span data-i18n="footer.sync_btn">Actualizar Todo</span>
          </button>

          <button id="clearCacheBtn" class="dex-btn-clear">
            <span data-i18n="footer.clear_cache">Borrar Caché</span>
          </button>
        </div>

        <div id="syncProgressRow" class="sync-progress-row" hidden>
          <div class="sync-progress-header">
            <span id="syncProgressText" class="sync-progress-text">Sincronizando...</span>
            <button id="stopSyncBtn" class="dex-btn-stop" type="button" title="Detener sincronización" style="display: none">
              <i data-lucide="square"></i>
              <span data-i18n="footer.stop_sync">Detener</span>
            </button>
          </div>
          <div class="sync-progress-bar-container">
            <div id="syncProgressBar" class="sync-progress-bar" role="progressbar" style="width: 0%" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100"></div>
          </div>
        </div>
      </div>
    </div>

    <div class="footer-bottom">
      <div class="copyright">
        <span data-i18n="footer.copyright" data-i18n-html="footer.copyright"><a href="https://example.com" target="_blank" rel="noopener noreferrer">Poke App</a> © 2026 by <a href="https://example.com" target="_blank" rel="noopener noreferrer">Diego Diaz</a> is licensed under <a href="https://creativecommons.org/licenses/by-nc-nd/4.0/" target="_blank" rel="license noopener noreferrer">CC BY-NC-ND 4.0</a><img src="https://mirrors.creativecommons.org/presskit/icons/cc.svg" alt="" style="max-width: 1em;max-height:1em;margin-left: .2em;"><img src="https://mirrors.creativecommons.org/presskit/icons/by.svg" alt="" style="max-width: 1em;max-height:1em;margin-left: .2em;"><img src="https://mirrors.creativecommons.org/presskit/icons/nc.svg" alt="" style="max-width: 1em;max-height:1em;margin-left: .2em;"><img src="https://mirrors.creativecommons.org/presskit/icons/nd.svg" alt="" style="max-width: 1em;max-height:1em;margin-left: .2em;"></span>
      </div>
      <div class="footer-legal-links">
        <a href="${base}pages/aviso-legal.html" class="footer-legal-link" data-i18n="footer.legal_notice">Aviso Legal</a>
        <span class="footer-legal-sep" aria-hidden="true">•</span>
        <a href="${base}pages/politica-privacidad.html" class="footer-legal-link" data-i18n="footer.privacy_policy">Política de Privacidad</a>
        <span class="footer-legal-sep" aria-hidden="true">•</span>
        <a href="${base}pages/politica-cookies.html" class="footer-legal-link" data-i18n="footer.cookies_policy">Política de Cookies</a>
        <span class="footer-legal-sep" aria-hidden="true">•</span>
        <button type="button" class="footer-cookie-settings-btn" id="openCookieSettingsBtn">
          <i data-lucide="cookie"></i>
          <span data-i18n="footer.cookie_settings">Configurar Cookies</span>
        </button>
      </div>
    </div>
  </div>`;
  }

  function renderLayout() {
    if (!document.querySelector(".skip-link")) {
      const skipLink = document.createElement("a");
      skipLink.href = "#main-content";
      skipLink.className = "skip-link";
      skipLink.textContent = "Saltar al contenido principal";
      document.body.insertAdjacentElement("afterbegin", skipLink);
    }

    const mainEl = document.querySelector("main");
    if (mainEl && !mainEl.id) {
      mainEl.id = "main-content";
    }

    const header = document.querySelector("header");
    if (header) {
      const existingH1 = header.querySelector("h1.title");
      const titleText = existingH1 ? existingH1.textContent.trim() : "Pokédex";
      const titleI18n = existingH1 ? existingH1.getAttribute("data-i18n") : "";

      const existingTop = header.querySelector(".dex-top");
      if (existingTop) {
        existingTop.outerHTML = buildTopBar(titleText, titleI18n);
      } else {
        header.insertAdjacentHTML(
          "afterbegin",
          buildTopBar(titleText, titleI18n),
        );
      }

      const existingNav = header.querySelector("nav.dex-nav");
      if (existingNav) {
        existingNav.innerHTML = buildNav();
      }

      const topEl = header.querySelector(".dex-top");
      if ((topEl || existingNav) && header.parentNode) {
        const stickyWrap = document.createElement("div");
        stickyWrap.className = "dex-sticky-header";
        header.parentNode.insertBefore(stickyWrap, header);
        if (topEl) stickyWrap.appendChild(topEl);
        if (existingNav) stickyWrap.appendChild(existingNav);
      }
    }

    const footer = document.querySelector("footer.dex-footer");
    if (footer) {
      footer.innerHTML = buildFooterInner();
    }

    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }

    initMobileFiltersToggle();
  }

  function initMobileFiltersToggle() {
    const targets = [];
    const filtersCollapse = document.getElementById("filtersCollapse");
    if (filtersCollapse) {
      targets.push(filtersCollapse);
    } else {
      document
        .querySelectorAll(".filters, .filters-bar, .filter-bar, .controls-bar")
        .forEach((el) => {
          if (el.children.length >= 3 && !el.closest("#filtersCollapse")) {
            targets.push(el);
          }
        });
    }

    targets.forEach((container, idx) => {
      if (container.previousElementSibling?.classList.contains("dex-filters-toggle")) {
        return;
      }
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dex-filters-toggle";
      btn.setAttribute("aria-expanded", "false");
      if (container.id) {
        btn.setAttribute("aria-controls", container.id);
      } else {
        const autoId = `dexFiltersPanel-${idx}`;
        container.id = autoId;
        btn.setAttribute("aria-controls", autoId);
      }

      const updateLabel = (expanded) => {
        btn.textContent = expanded ? "▲ Ocultar filtros" : "▼ Mostrar filtros";
      };

      container.classList.add("dex-filters-collapsible", "is-collapsed");
      updateLabel(false);

      btn.addEventListener("click", () => {
        const isCollapsed = container.classList.toggle("is-collapsed");
        const expanded = !isCollapsed;
        btn.setAttribute("aria-expanded", String(expanded));
        updateLabel(expanded);
      });

      container.parentNode.insertBefore(btn, container);
    });
  }

  if (document.readyState === "loading") {
    // [SECCIÓN: INICIALIZACIÓN AL CARGAR EL DOM]
    document.addEventListener("DOMContentLoaded", renderLayout);
  } else {
    renderLayout();
  }
})();
