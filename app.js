(() => {
  const products = window.ZALE_PRODUCTS || [];

  const state = {
    category: "All",
    search: "",
    sort: "featured",
    savedIds: loadSavedIds()
  };

  // DOM references
  const productGrid = document.getElementById("productGrid");
  const emptyState = document.getElementById("emptyState");
  const resultsCount = document.getElementById("resultsCount");
  const searchInput = document.getElementById("searchInput");
  const sortSelect = document.getElementById("sortSelect");
  const resetFiltersBtn = document.getElementById("resetFiltersBtn");

  const filterPills = document.querySelectorAll(".filter-tab");
  const navFilterTriggers = document.querySelectorAll("[data-nav-filter]");
  const mainNavLinks = document.querySelectorAll(".main-nav .nav-link[data-nav-filter]");

  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mobileNav = document.getElementById("mobileNav");

  const quickViewModal = document.getElementById("quickViewModal");
  const modalContent = document.getElementById("modalContent");
  const closeModalBtn = document.getElementById("closeModalBtn");

  const savedDrawer = document.getElementById("savedDrawer");
  const savedList = document.getElementById("savedList");
  const savedCount = document.getElementById("savedCount");
  const openSavedBtn = document.getElementById("openSavedBtn");
  const footerSavedBtn = document.getElementById("footerSavedBtn");
  const closeDrawerBtn = document.getElementById("closeDrawerBtn");

  const newsletterForm = document.getElementById("newsletterForm");
  const newsletterEmail = document.getElementById("newsletterEmail");
  const newsletterMsg = document.getElementById("newsletterMsg");
  const yearSpan = document.getElementById("yearSpan");

  if (yearSpan) {
    yearSpan.textContent = new Date().getFullYear();
  }

  function loadSavedIds() {
    try {
      const raw = localStorage.getItem("zale_saved_ids");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function persistSavedIds() {
    try {
      localStorage.setItem("zale_saved_ids", JSON.stringify(state.savedIds));
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  function isSaved(id) {
    return state.savedIds.includes(id);
  }

  function toggleSaved(id) {
    if (isSaved(id)) {
      state.savedIds = state.savedIds.filter((item) => item !== id);
    } else {
      state.savedIds = [...state.savedIds, id];
    }
    persistSavedIds();
    updateSavedUI();
    renderProducts();
  }

  function getFilteredProducts() {
    const query = state.search.trim().toLowerCase();

    let list = products.filter((p) => {
      const matchesCategory =
        state.category === "All" ||
        (state.category === "Under $50" ? p.price < 50 : p.category === state.category);

      const matchesSearch =
        !query ||
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query) ||
        p.tagline.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });

    switch (state.sort) {
      case "discount":
        list.sort((a, b) => b.discountPercent - a.discountPercent);
        break;
      case "price-asc":
        list.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        list.sort((a, b) => b.price - a.price);
        break;
      default:
        list.sort((a, b) => Number(b.featured) - Number(a.featured));
    }

    return list;
  }

  function heartSvg(filled) {
    return `
      <svg viewBox="0 0 24 24" fill="${filled ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
      </svg>
    `;
  }

  function renderProducts() {
    const filtered = getFilteredProducts();
    resultsCount.textContent = `${filtered.length} ${filtered.length === 1 ? "product" : "products"}`;

    if (filtered.length === 0) {
      productGrid.innerHTML = "";
      emptyState.hidden = false;
      return;
    }

    emptyState.hidden = true;
    productGrid.innerHTML = filtered
      .map((p) => {
        const saved = isSaved(p.id);
        const savings = p.originalPrice - p.price;
        return `
          <article class="product-card" data-id="${p.id}">
            <div class="product-media">
              <button class="product-img-btn" data-quick-view="${p.id}" aria-label="View presentation for ${p.name}">
                <img src="${p.image}" alt="${p.name}" loading="lazy" />
              </button>
              <button
                class="card-save-btn ${saved ? "saved" : ""}"
                data-save-id="${p.id}"
                aria-label="${saved ? "Remove from saved" : "Save deal"}"
                aria-pressed="${saved}"
              >
                ${heartSvg(saved)}
              </button>
              <span class="product-badge ${p.badgeType === "sale" ? "sale" : "editorial"}">${p.badge}</span>
            </div>

            <div class="product-body">
              <span class="product-cat">${p.category} · ★ ${p.rating}</span>
              <button class="product-title-btn" data-quick-view="${p.id}">${p.name}</button>

              <div class="product-price-row">
                <span class="price-current">$${p.price}.00</span>
                <span class="price-original">$${p.originalPrice}.00</span>
              </div>

              <a
                href="${p.amazonUrl}"
                target="_blank"
                rel="noopener noreferrer sponsored"
                class="amazon-cta"
              >
                Buy on Amazon ↗
              </a>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function setCategory(category, shouldScroll = false) {
    state.category = category;

    filterPills.forEach((pill) => {
      const active = pill.dataset.filter === category;
      pill.classList.toggle("active", active);
      pill.setAttribute("aria-selected", String(active));
    });

    mainNavLinks.forEach((link) => {
      link.classList.toggle("active", link.dataset.navFilter === category);
    });

    renderProducts();

    if (shouldScroll) {
      const catalog = document.getElementById("catalog");
      if (catalog) {
        catalog.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }

  function openQuickView(productId) {
    const p = products.find((item) => item.id === productId);
    if (!p) return;

    const saved = isSaved(p.id);
    const savings = p.originalPrice - p.price;

    modalContent.innerHTML = `
      <div class="modal-media">
        <img src="${p.image}" alt="${p.name}" />
        <span class="product-badge ${p.badgeType}">${p.badge}</span>
      </div>

      <div class="modal-info">
        <div class="modal-kicker">${p.brand} · ${p.category}</div>
        <h3 id="modalTitle" class="modal-title">${p.name}</h3>
        <div class="modal-rating">★ ${p.rating} average · ${p.reviews} ratings on Amazon</div>

        <div class="modal-price-row">
          <span class="price-current">$${p.price}.00</span>
          <span class="price-original">$${p.originalPrice}.00</span>
        </div>

        <p class="modal-take"><strong>Zale's Take:</strong> ${p.zaleTake}</p>

        <ul class="modal-highlights">
          ${p.highlights.map((h) => `<li>${h}</li>`).join("")}
        </ul>

        <div class="modal-actions">
          <a
            href="${p.amazonUrl}"
            target="_blank"
            rel="noopener noreferrer sponsored"
            class="btn btn-dark"
          >
            Buy on Amazon ↗
          </a>
          <button class="btn btn-outline-dark" data-modal-save="${p.id}">
            ${saved ? "Saved ✓" : "Save"}
          </button>
        </div>

        <p class="modal-affiliate-note">
          Clicking "Buy on Amazon" opens Amazon.com in a new tab to complete your purchase.
        </p>
      </div>
    `;

    quickViewModal.hidden = false;
    quickViewModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeQuickView() {
    quickViewModal.hidden = true;
    quickViewModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function updateSavedUI() {
    savedCount.textContent = String(state.savedIds.length);
    const savedProducts = products.filter((p) => state.savedIds.includes(p.id));

    if (savedProducts.length === 0) {
      savedList.innerHTML = `
        <div class="saved-empty">
          <p>No saved deals yet.</p>
          <p>Tap the heart icon on any product to bookmark it here.</p>
        </div>
      `;
      return;
    }

    savedList.innerHTML = savedProducts
      .map(
        (p) => `
          <div class="saved-item">
            <img src="${p.image}" alt="${p.name}" />
            <div>
              <h4 class="saved-item-title">${p.name}</h4>
              <div class="saved-item-price">$${p.price} <span class="price-original">$${p.originalPrice}</span></div>
              <div class="saved-item-actions">
                <a
                  href="${p.amazonUrl}"
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  class="saved-buy-link"
                >
                  Buy on Amazon ↗
                </a>
                <button class="saved-remove-btn" data-remove-saved="${p.id}">Remove</button>
              </div>
            </div>
          </div>
        `
      )
      .join("");
  }

  function openSavedDrawer() {
    updateSavedUI();
    savedDrawer.hidden = false;
    savedDrawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeSavedDrawer() {
    savedDrawer.hidden = true;
    savedDrawer.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  // Event Listeners
  filterPills.forEach((pill) => {
    pill.addEventListener("click", () => setCategory(pill.dataset.filter, false));
  });

  navFilterTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      setCategory(trigger.dataset.navFilter, true);
      if (mobileNav && !mobileNav.hidden) {
        mobileNav.hidden = true;
        mobileMenuBtn.setAttribute("aria-expanded", "false");
      }
    });
  });

  searchInput.addEventListener("input", (e) => {
    state.search = e.target.value;
    renderProducts();
  });

  sortSelect.addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderProducts();
  });

  resetFiltersBtn.addEventListener("click", () => {
    state.search = "";
    searchInput.value = "";
    setCategory("All", false);
  });

  productGrid.addEventListener("click", (e) => {
    const saveBtn = e.target.closest("[data-save-id]");
    if (saveBtn) {
      toggleSaved(saveBtn.dataset.saveId);
      return;
    }

    const quickViewBtn = e.target.closest("[data-quick-view]");
    if (quickViewBtn) {
      openQuickView(quickViewBtn.dataset.quickView);
    }
  });

  modalContent.addEventListener("click", (e) => {
    const modalSaveBtn = e.target.closest("[data-modal-save]");
    if (modalSaveBtn) {
      const id = modalSaveBtn.dataset.modalSave;
      toggleSaved(id);
      modalSaveBtn.textContent = isSaved(id) ? "Saved ✓" : "Save";
    }
  });

  closeModalBtn.addEventListener("click", closeQuickView);
  quickViewModal.addEventListener("click", (e) => {
    if (e.target === quickViewModal) closeQuickView();
  });

  openSavedBtn.addEventListener("click", openSavedDrawer);
  if (footerSavedBtn) footerSavedBtn.addEventListener("click", openSavedDrawer);
  closeDrawerBtn.addEventListener("click", closeSavedDrawer);
  savedDrawer.addEventListener("click", (e) => {
    if (e.target === savedDrawer) closeSavedDrawer();
  });

  savedList.addEventListener("click", (e) => {
    const removeBtn = e.target.closest("[data-remove-saved]");
    if (removeBtn) {
      toggleSaved(removeBtn.dataset.removeSaved);
    }
  });

  mobileMenuBtn.addEventListener("click", () => {
    const willOpen = mobileNav.hidden;
    mobileNav.hidden = !willOpen;
    mobileMenuBtn.setAttribute("aria-expanded", String(willOpen));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!quickViewModal.hidden) closeQuickView();
      if (!savedDrawer.hidden) closeSavedDrawer();
    }
  });

  if (newsletterForm) {
    newsletterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = newsletterEmail.value.trim();
      if (!email) return;
      newsletterMsg.textContent = `You're in! Weekly Zale drops will be sent to ${email}.`;
      newsletterEmail.value = "";
    });
  }

  // Initial Render
  updateSavedUI();
  renderProducts();
})();
