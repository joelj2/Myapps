(() => {
  const STORAGE_KEYS = {
    THEME: "joapps_theme",
    PINS: "joapps_pins",
    VIEW: "joapps_view"
  };

  const CATEGORY_ACCENTS = {
    Productivity: "#6366f1",
    Developer: "#0ea5e9",
    Design: "#ec4899",
    Utilities: "#10b981",
    AI: "#a855f7",
    Media: "#f59e0b",
    Games: "#8b5cf6",
    Social: "#06b6d4"
  };

  const FALLBACK_ACCENTS = ["#6366f1", "#ec4899", "#0ea5e9", "#10b981", "#f59e0b", "#a855f7"];

  const state = {
    query: "",
    category: "All",
    view: localStorage.getItem(STORAGE_KEYS.VIEW) || "grid",
    pins: new Set(JSON.parse(localStorage.getItem(STORAGE_KEYS.PINS) || "[]"))
  };

  // Elements
  const container = document.getElementById("apps-container");
  const emptyState = document.getElementById("empty-state");
  const appCount = document.getElementById("app-count");
  const searchInput = document.getElementById("search-input");
  const searchKbd = document.getElementById("search-kbd");
  const categoryFilters = document.getElementById("category-filters");
  const resetFiltersBtn = document.getElementById("reset-filters-btn");

  const themeToggleBtn = document.getElementById("theme-toggle-btn");
  const sunIcon = document.getElementById("theme-icon-sun");
  const moonIcon = document.getElementById("theme-icon-moon");

  const viewToggleBtn = document.getElementById("view-toggle-btn");
  const gridIcon = document.getElementById("view-icon-grid");
  const listIcon = document.getElementById("view-icon-list");

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Helpers
  function getAllApps() {
    return Array.isArray(window.JO_APPS) ? window.JO_APPS : [];
  }

  function getAccent(app, idx) {
    if (app.accent) return app.accent;
    if (app.category && CATEGORY_ACCENTS[app.category]) return CATEGORY_ACCENTS[app.category];
    return FALLBACK_ACCENTS[idx % FALLBACK_ACCENTS.length];
  }

  function savePins() {
    localStorage.setItem(STORAGE_KEYS.PINS, JSON.stringify([...state.pins]));
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Theme
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const isDark = theme === "dark";
    sunIcon.classList.toggle("hidden", !isDark);
    moonIcon.classList.toggle("hidden", isDark);
  }

  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(saved || (prefersDark ? "dark" : "light"));
  }

  themeToggleBtn.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    localStorage.setItem(STORAGE_KEYS.THEME, next);
    applyTheme(next);
  });

  // View Mode
  function applyView() {
    const isList = state.view === "list";
    container.className = isList ? "apps-list" : "apps-grid";
    gridIcon.classList.toggle("hidden", !isList);
    listIcon.classList.toggle("hidden", isList);
  }

  viewToggleBtn.addEventListener("click", () => {
    state.view = state.view === "grid" ? "list" : "grid";
    localStorage.setItem(STORAGE_KEYS.VIEW, state.view);
    applyView();
    renderApps();
  });

  // Categories with Sliding Pill Indicator
  function updateCategoryIndicator() {
    const indicator = document.getElementById("cat-indicator");
    const activeBtn = categoryFilters.querySelector(".cat-pill.active");
    if (!indicator || !activeBtn) return;

    indicator.style.width = `${activeBtn.offsetWidth}px`;
    indicator.style.height = `${activeBtn.offsetHeight}px`;
    indicator.style.transform = `translate(${activeBtn.offsetLeft - 4}px, ${activeBtn.offsetTop - 4}px)`;
    indicator.style.opacity = "1";
  }

  function renderCategories() {
    const apps = getAllApps();
    const categories = ["All"];
    if (state.pins.size > 0) {
      categories.push("Pinned");
    }
    const uniqueCats = [...new Set(apps.map((a) => a.category).filter(Boolean))];
    categories.push(...uniqueCats);

    if (!categories.includes(state.category)) {
      state.category = "All";
    }

    const pillsHtml = categories
      .map(
        (cat) =>
          `<button class="cat-pill ${cat === state.category ? "active" : ""}" data-category="${escapeHtml(cat)}" type="button">${escapeHtml(cat)}</button>`
      )
      .join("");

    categoryFilters.innerHTML = `<div class="cat-indicator" id="cat-indicator" aria-hidden="true"></div>${pillsHtml}`;
    requestAnimationFrame(updateCategoryIndicator);
  }

  window.addEventListener("resize", () => requestAnimationFrame(updateCategoryIndicator));

  categoryFilters.addEventListener("click", (e) => {
    const btn = e.target.closest(".cat-pill");
    if (!btn || btn.dataset.category === state.category) return;
    state.category = btn.dataset.category;
    categoryFilters.querySelectorAll(".cat-pill").forEach((el) => {
      el.classList.toggle("active", el === btn);
    });
    updateCategoryIndicator();
    renderApps();
  });

  // Apps Rendering
  function renderApps() {
    const apps = getAllApps();
    const q = state.query.trim().toLowerCase();

    const filtered = apps
      .filter((app) => {
        if (state.category === "Pinned" && !state.pins.has(app.id)) return false;
        if (state.category !== "All" && state.category !== "Pinned" && app.category !== state.category) {
          return false;
        }
        if (!q) return true;
        const haystack = [
          app.name,
          app.description,
          app.category,
          ...(app.tags || [])
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => {
        const aPinned = state.pins.has(a.id) ? 1 : 0;
        const bPinned = state.pins.has(b.id) ? 1 : 0;
        return bPinned - aPinned;
      });

    appCount.textContent = `${filtered.length} ${filtered.length === 1 ? "app" : "apps"}`;

    if (filtered.length === 0) {
      container.innerHTML = "";
      emptyState.classList.remove("hidden");
      return;
    }

    emptyState.classList.add("hidden");
    container.innerHTML = filtered
      .map((app, index) => {
        const isPinned = state.pins.has(app.id);
        const status = app.status || "live";
        const accent = getAccent(app, index);
        const tagsHtml = (app.tags || [])
          .slice(0, 3)
          .map((t) => `<span class="tag">${escapeHtml(t)}</span>`)
          .join("");

        const repoBtn = app.repo
          ? `<a class="action-link" href="${escapeHtml(app.repo)}" target="_blank" rel="noopener noreferrer" title="View source on GitHub" aria-label="Source code for ${escapeHtml(app.name)}">
               <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                 <path d="M8 0C3.58 0 0 3.58 0 8a8 8 0 0 0 5.47 7.59c.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/>
               </svg>
             </a>`
          : "";

        return `
          <article class="app-card" data-id="${escapeHtml(app.id)}" style="--stagger: ${Math.min(index, 12)}; --card-accent: ${escapeHtml(accent)};">
            <div class="card-top">
              <div class="app-identity">
                <div class="app-icon" aria-hidden="true">${escapeHtml(app.icon || app.name.slice(0, 2).toUpperCase())}</div>
                <div class="app-title-group">
                  <div class="app-title-line">
                    <h2 class="app-name">${escapeHtml(app.name)}</h2>
                    <span class="status-dot status-${escapeHtml(status)}" title="Status: ${escapeHtml(status)}"></span>
                  </div>
                  <span class="app-category">${escapeHtml(app.category || "App")}</span>
                </div>
              </div>
              <button class="pin-btn ${isPinned ? "pinned" : ""}" data-pin-id="${escapeHtml(app.id)}" type="button" title="${isPinned ? "Unpin" : "Pin to top"}" aria-label="${isPinned ? "Unpin" : "Pin"} ${escapeHtml(app.name)}">
                <svg width="15" height="15" viewBox="0 0 16 16" fill="${isPinned ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
                  <path d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6L8 1.8Z"/>
                </svg>
              </button>
            </div>

            <p class="app-desc">${escapeHtml(app.description)}</p>

            <div class="card-bottom">
              <div class="app-tags">${tagsHtml}</div>
              <div class="card-actions">
                ${repoBtn}
                <button class="action-link copy-url-btn" data-url="${escapeHtml(app.url)}" type="button" title="Copy URL">Copy</button>
                <a class="action-link primary" href="${escapeHtml(app.url)}" target="_blank" rel="noopener noreferrer">
                  Open
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M5 11 11 5M6 5h5v5" />
                  </svg>
                </a>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  // Spotlight & Subtle 3D Tilt on Cards
  if (!prefersReducedMotion) {
    container.addEventListener("pointermove", (e) => {
      const card = e.target.closest(".app-card");
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      card.style.setProperty("--mouse-x", `${x}px`);
      card.style.setProperty("--mouse-y", `${y}px`);

      if (state.view === "grid") {
        const rotateY = ((x / rect.width) - 0.5) * 4.5;
        const rotateX = ((y / rect.height) - 0.5) * -4.5;
        card.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-2px)`;
      }
    });

    container.addEventListener("pointerout", (e) => {
      const card = e.target.closest(".app-card");
      if (!card || card.contains(e.relatedTarget)) return;
      card.style.transform = "";
    });
  }

  // Card Interactions
  container.addEventListener("click", (e) => {
    const pinBtn = e.target.closest("[data-pin-id]");
    if (pinBtn) {
      const id = pinBtn.dataset.pinId;
      if (state.pins.has(id)) {
        state.pins.delete(id);
      } else {
        state.pins.add(id);
      }
      savePins();
      renderCategories();
      renderApps();
      return;
    }

    const copyBtn = e.target.closest(".copy-url-btn");
    if (copyBtn) {
      const url = copyBtn.dataset.url;
      navigator.clipboard?.writeText(url).then(() => {
        const original = copyBtn.textContent;
        copyBtn.textContent = "Copied ✓";
        setTimeout(() => {
          copyBtn.textContent = original;
        }, 1200);
      });
    }
  });

  // Search & Shortcuts
  searchInput.addEventListener("input", (e) => {
    state.query = e.target.value;
    searchKbd.classList.toggle("hidden", state.query.length > 0);
    renderApps();
  });

  resetFiltersBtn.addEventListener("click", () => {
    state.query = "";
    state.category = "All";
    searchInput.value = "";
    searchKbd.classList.remove("hidden");
    renderCategories();
    renderApps();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (document.activeElement === searchInput || state.query) {
        state.query = "";
        searchInput.value = "";
        searchInput.blur();
        searchKbd.classList.remove("hidden");
        renderApps();
      }
      return;
    }

    const tag = document.activeElement?.tagName;
    if ((e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) {
      e.preventDefault();
      searchInput.focus();
    }
  });

  // Init
  initTheme();
  applyView();
  renderCategories();
  renderApps();
})();
