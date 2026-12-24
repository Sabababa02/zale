(() => {
  // A short, pre-trimmed mobile intro. No network seek or playback-time cutoff.
  const campaign = document.querySelector('.mobile-campaign');
  const campaignVideo = campaign?.querySelector('.mobile-campaign-video');
  if (campaignVideo && document.documentElement.classList.contains('mobile-intro-eligible')) {
    let done = false;
    let requested = false;
    let started = false;
    let stallTimer;
    let startTimer;
    let retryTimer;
    const clearTimers = () => {
      clearTimeout(startTimer);
      clearTimeout(retryTimer);
      clearTimeout(stallTimer);
    };
    const fallback = () => {
      if (done) return;
      done = true;
      clearTimers();
      campaignVideo.pause();
      campaign.classList.add('intro-fallback');
      // Keep the current picture behind a gentle dissolve, rather than jumping.
      setTimeout(() => {
        campaign.classList.remove('intro-playing');
        campaignVideo.removeAttribute('src');
        campaignVideo.load();
      }, 350);
    };
    const play = () => {
      if (done || requested) return;
      requested = true;
      campaignVideo.play().catch(fallback);
    };
    campaignVideo.muted = true;
    campaignVideo.preload = 'auto';
    campaignVideo.addEventListener('canplaythrough', play, { once: true });
    campaignVideo.addEventListener('error', fallback, { once: true });
    campaignVideo.addEventListener('ended', () => {
      if (done) return;
      done = true;
      clearTimers();
      // The decoded last frame stays visible. No replacement-image flash.
      campaign.classList.add('intro-finished');
    }, { once: true });
    campaignVideo.addEventListener('playing', () => {
      if (done) return;
      started = true;
      clearTimeout(startTimer);
      clearTimeout(retryTimer);
      clearTimeout(stallTimer);
      campaign.classList.add('intro-playing');
    });
    campaignVideo.addEventListener('waiting', () => {
      if (done || !started) return;
      clearTimeout(stallTimer);
      stallTimer = setTimeout(fallback, 3000);
    });
    window.zaleIntroChoice.then(quality => {
      if (done || quality === 'static') return;
      // iOS can defer preload until play() is requested.
      startTimer = setTimeout(fallback, 4500);
      retryTimer = setTimeout(play, 1200);
      if (!campaignVideo.getAttribute('src')) campaignVideo.src = quality === 'hd' ? campaignVideo.dataset.srcHd : campaignVideo.dataset.src;
      if (campaignVideo.error) fallback();
      else if (campaignVideo.readyState >= 4) play();
    });
  }

  const localPreview = (location.protocol === 'file:' || ['localhost','127.0.0.1','::1'].includes(location.hostname)) && new URLSearchParams(location.search).get('real') !== '1';
  const products = localPreview ? (window.ZALE_PREVIEW_PRODUCTS || []) : (window.ZALE_PRODUCTS || []);
  if (localPreview) document.documentElement.classList.add('catalog-preview');
  const mobileViewport = window.matchMedia('(max-width: 820px)');
  const localThumbnailNames = new Set(['backpack', 'flask', 'headphones', 'jacket', 'kettle', 'keyboard', 'lantern', 'watch']);
  function cardImage(product) {
    const match = /^assets\/prod-([a-z]+)\.jpg$/.exec(product.image);
    return mobileViewport.matches && match && localThumbnailNames.has(match[1])
      ? `assets/prod-${match[1]}-thumb.webp` : product.image;
  }

  const formatMoney = value => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(value);
  const hasDiscount = p => Number.isFinite(p.price) && Number.isFinite(p.originalPrice) && p.originalPrice > p.price && p.discountPercent > 0;
  const priceLabel = p => Number.isFinite(p.price) ? `<span class="price-current">${formatMoney(p.price)}</span>${hasDiscount(p) ? `<span class="price-original">${formatMoney(p.originalPrice)}</span>` : ''}` : '<span class="check-price-label">Check price on Amazon</span>';
  const dealBadge = (p,cls='product-badge sale') => hasDiscount(p) ? `<span class="${cls}">-${p.discountPercent}%</span>` : '';
  const retailerAction = (p,cls) => p.preview ? `<button class="${cls} preview-cta" type="button" disabled title="Sample product only">Buy on Amazon &#8599;</button>` : `<a href="${p.amazonUrl}" target="_blank" rel="noopener noreferrer sponsored" class="${cls}">Buy on Amazon &#8599;</a>`;
  const productVisual = p => p.image ? `<img src="${cardImage(p)}" alt="" loading="lazy" decoding="async"/>` : `<div class="product-photo-placeholder"><strong>${p.preview ? p.name : p.brand}</strong><span>${p.productType}</span><small>${p.preview ? 'Sample product' : 'Photo on Amazon'}</small></div>`;
  const categories = { 'mens-fashion': 'For Men', 'womens-fashion': 'For Women', accessories: 'Accessories', 'home-living': 'Home & Living', 'fitness-gym': 'Fitness & Gym', tech: 'Tech', 'All': 'All Deals', 'Under $50': 'Under $50' };
  const requestedCategory = new URLSearchParams(location.search).get('category');
  const hasCategory = Object.hasOwn(categories, requestedCategory);
  const editorialHeadlines = {
    'mens-fashion': ['STYLISH', 'EXPENSIVE'],
    'womens-fashion': ['KEEP YOUR HEAD UP', 'QUEEN'],
    accessories: ['DETAILS HAVE THE', 'SPARK'],
    'home-living': ['UPGRADE YOUR HOME.', 'SPEND LESS.'],
    'fitness-gym': ['TRAIN HARD.', 'SAVE BIG.'],
    tech: ['SMART TECH.', 'SMARTER PRICES.']
  };
  const hasEditorial = Object.hasOwn(editorialHeadlines, requestedCategory);
  const productTypes = {
    'mens-fashion': ['Jackets & coats', 'Sweaters & pullovers', 'Hoodies & sweatshirts', 'T-shirts & polos', 'Shirts', 'Pants & trousers', 'Jeans', 'Shorts', 'Shoes'],
    'womens-fashion': ['Jackets & coats', 'Sweaters & cardigans', 'Hoodies & sweatshirts', 'Tops & blouses', 'Dresses', 'Pants & trousers', 'Jeans', 'Skirts & shorts', 'Shoes'],
    accessories: ['Watches', 'Bags & backpacks', 'Sunglasses', 'Jewelry', 'Wallets & belts', 'Hats & scarves', 'Bottles & flasks'],
    'home-living': ['Kitchen appliances', 'Lighting', 'Home decor', 'Storage & organization', 'Cleaning gadgets', 'Bedding & bath', 'Furniture'],
    'fitness-gym': ['Weights & dumbbells', 'Resistance bands', 'Cardio equipment', 'Training accessories', 'Gym clothing', 'Recovery & mobility'],
    tech: ['Headphones & audio', 'Keyboards & mice', 'Phones & tablets', 'Computers & laptops', 'Wearables', 'Chargers & cables', 'Smart home', 'Gaming accessories']
  };
  const categoryName = p => p.categorySlug || ({'zale-02':'accessories','zale-03':'mens-fashion','zale-06':'accessories','zale-07':'accessories'}[p.id] || ({Tech:'tech',Home:'home-living'}[p.category]) || Object.keys(categories).find(key => categories[key] === p.category) || p.category);
  const state = {
    category: hasCategory ? requestedCategory : "All",
    search: "",
    sort: localPreview ? "discount" : "featured",
    productType: "all",
    savedIds: loadSavedIds().filter(id => products.some(p => p.id === id))
  };

  // DOM references
  const productCatalog = document.getElementById("productCatalog");
  const categoryGridSection = document.getElementById("categoryGridSection");
  const catalogHeading = document.getElementById("catalogHeading");
  const productGrid = document.getElementById("productGrid");
  const emptyState = document.getElementById("emptyState");
  const resultsCount = document.getElementById("resultsCount");
  const searchInput = document.getElementById("searchInput");
  const sortSelect = document.getElementById("sortSelect");
  const categorySelect = document.getElementById("categorySelect");
  const resetFiltersBtn = document.getElementById("resetFiltersBtn");

  const filterPills = document.querySelectorAll(".filter-tab");
  const navFilterTriggers = document.querySelectorAll("[data-nav-filter]");
  const mainNavLinks = document.querySelectorAll(".main-nav .nav-link[data-nav-filter]");

  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mobileNav = document.getElementById("mobileNav");
  const closeMobileNavButton = document.getElementById("closeMobileNav");
  let menuCloseTimer;
  let menuPreviousOverflow = "";

  function openMobileMenu() {
    if (mobileNav.open) return;
    clearTimeout(menuCloseTimer);
    mobileNav.classList.remove("is-closing");
    menuPreviousOverflow = document.body.style.overflow;
    mobileNav.showModal();
    document.body.style.overflow = "hidden";
    mobileMenuBtn.setAttribute("aria-expanded", "true");
    closeMobileNavButton.focus({ preventScroll: true });
  }

  function closeMobileMenu(immediate = false) {
    if (!mobileNav.open) return;
    clearTimeout(menuCloseTimer);
    const finish = () => {
      mobileNav.classList.remove("is-closing");
      mobileNav.close();
      document.body.style.overflow = menuPreviousOverflow;
      mobileMenuBtn.setAttribute("aria-expanded", "false");
    };
    if (immediate || matchMedia('(prefers-reduced-motion: reduce)').matches) finish();
    else {
      mobileNav.classList.add("is-closing");
      menuCloseTimer = setTimeout(finish, 200);
    }
  }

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
      const raw = localStorage.getItem(localPreview ? "zale_preview_saved_ids" : "zale_saved_ids");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function persistSavedIds() {
    try {
      localStorage.setItem(localPreview ? "zale_preview_saved_ids" : "zale_saved_ids", JSON.stringify(state.savedIds));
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
    const categorySave = document.querySelector(`#categoryDealsTrack [data-save-id="${id}"]`);
    if (categorySave) {
      const saved = isSaved(id);
      categorySave.classList.toggle('saved', saved);
      categorySave.setAttribute('aria-pressed', String(saved));
      categorySave.setAttribute('aria-label', saved ? 'Remove from saved' : 'Save deal');
      categorySave.innerHTML = heartSvg(saved);
    }
  }

  function getFilteredProducts() {
    const query = state.search.trim().toLowerCase();

    let list = products.filter((p) => {
      const matchesCategory =
        state.category === "All" ||
        (state.category === "Under $50" ? Number.isFinite(p.price) && p.price < 50 : categoryName(p) === state.category);

      const matchesSearch =
        !query ||
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query) ||
        p.tagline.toLowerCase().includes(query);

      const matchesType = state.productType === 'all' || p.productType === state.productType;
      return matchesCategory && matchesSearch && matchesType;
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
    const showingProducts = hasCategory || !!state.search.trim();
    productCatalog.hidden = !showingProducts;
    categoryGridSection.hidden = showingProducts;
    if (!showingProducts) return;
    catalogHeading.textContent = state.search.trim() ? 'Search results' : (hasEditorial ? (state.productType === 'all' ? 'All deals' : state.productType) : categories[state.category]);
    const filtered = getFilteredProducts();
    resultsCount.textContent = `${filtered.length} ${filtered.length === 1 ? "deal" : "deals"}`;

    if (filtered.length === 0) {
      document.getElementById('emptyTitle').textContent = state.search.trim() || state.productType !== 'all' ? 'No matching finds' : 'No deals in this category yet';
      document.getElementById('emptyCopy').textContent = state.search.trim() || state.productType !== 'all' ? 'Try another search or browse all deals.' : 'Check back for new deals.';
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
                ${productVisual(p)}
              </button>
              <button
                class="card-save-btn ${saved ? "saved" : ""}"
                data-save-id="${p.id}"
                aria-label="${saved ? "Remove from saved" : "Save deal"}"
                aria-pressed="${saved}"
              >
                ${heartSvg(saved)}
              </button>
              ${dealBadge(p)}
            </div>

            <div class="product-body">
              <span class="product-cat">${p.category}</span>
              <button class="product-title-btn" data-quick-view="${p.id}">${p.name}</button>

              <div class="product-price-row">
                ${priceLabel(p)}
              </div>

              ${retailerAction(p, "amazon-cta")}
            </div>
          </article>
        `;
      })
      .join("");
  }

  // Match the glow to the rendered image, including responsive cover cropping.
  function initCategoryAccentGlow(section, category) {
    const eyePositions = {
      'mens-fashion': [[221,146,8,5],[289,150,7,5]],
      'womens-fashion': [[166,125,7,4],[226,126,9,4]]
    };
    const eyes = eyePositions[category];
    const productAccents = ['accessories', 'home-living', 'fitness-gym', 'tech'];
    if (!eyes && !productAccents.includes(category)) return;
    const hero = section.querySelector('.category-editorial-hero');
    const image = hero.querySelector('#categoryHeroImage');
    const glow = document.createElement('div');
    glow.className = 'category-eye-glow';
    glow.setAttribute('aria-hidden', 'true');
    // Portraits use a localized iris bloom; product covers use a glow
    // mapped to the actual crimson shapes in their original images.
    if (eyes) {
      const gradients = eyes.flatMap(([x,y,rx,ry]) => [
      `radial-gradient(ellipse ${rx*1.15/480*100}% ${ry*1.25/480*100}% at ${x/480*100}% ${y/480*100}%, rgba(255,140,160,1) 0%, rgba(255,20,65,1) 28%, rgba(243,0,45,.75) 65%, transparent 100%)`,
      `radial-gradient(ellipse ${rx*2.9/480*100}% ${ry*3.3/480*100}% at ${x/480*100}% ${y/480*100}%, rgba(255,0,48,.78) 0%, rgba(230,0,40,.52) 28%, rgba(219,0,40,.20) 58%, transparent 100%)`
      ]);
      glow.style.backgroundImage = gradients.join(', ');
    } else {
      glow.style.backgroundImage = `url("assets/category-hero-glow-${category}.webp")`;
      glow.style.backgroundSize = '100% 100%';
      glow.style.backgroundRepeat = 'no-repeat';
    }
    hero.insertBefore(glow, hero.querySelector('.category-hero-copy'));
    const positionGlow = () => {
      const bounds = image.getBoundingClientRect();
      const heroBounds = hero.getBoundingClientRect();
      const ratio = image.naturalWidth && image.naturalHeight ? image.naturalWidth / image.naturalHeight : (eyes ? 1 : 16/9);
      const contain = getComputedStyle(image).objectFit === 'contain';
      const width = (contain ? Math.min : Math.max)(bounds.width, bounds.height*ratio);
      const height = width/ratio;
      if (!width || !height) return;
      const position = getComputedStyle(image).objectPosition.split(' ');
      const axis = (v, fallback) => v?.endsWith('%') ? parseFloat(v)/100 : fallback;
      glow.style.width = `${width}px`;
      glow.style.height = `${height}px`;
      glow.style.left = `${bounds.left-heroBounds.left+(bounds.width-width)*axis(position[0],.5)}px`;
      glow.style.top = `${bounds.top-heroBounds.top+(bounds.height-height)*axis(position[1],.3)}px`;
    };
    positionGlow();
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(positionGlow);
      observer.observe(hero);
      observer.observe(image);
    }
    image.addEventListener('load', positionGlow);
    window.addEventListener('resize', positionGlow, {passive:true});
  }

  function initCategoryEditorial() {
    if (!hasEditorial) return;
    const section = document.getElementById('categoryEditorial');
    section.dataset.category = requestedCategory;
    const [line, accent] = editorialHeadlines[requestedCategory];
    document.getElementById('categoryHeroKicker').textContent = categories[requestedCategory];
    document.getElementById('categoryHeroLine').textContent = line;
    document.getElementById('categoryHeroAccent').textContent = accent;
    if (requestedCategory === 'mens-fashion') {
      const heading = document.getElementById('categoryHeroHeading');
      heading.classList.add('style-equation');
      section.classList.add('category-equation-layout');
      const symbol = document.createElement('b');
      symbol.className = 'style-equation-symbol';
      symbol.textContent = '\u2260';
      document.getElementById('categoryHeroAccent').before(symbol);
    }
    if (requestedCategory === 'womens-fashion') {
      section.classList.add('category-queen-layout');
      const heading = document.getElementById('categoryHeroHeading');
      const lines = ['KEEP', 'YOUR', 'HEAD', 'UP', 'QUEEN'];
      heading.replaceChildren(...lines.map((word, i) => {
        const line = document.createElement(i === lines.length - 1 ? 'strong' : 'span');
        line.textContent = word;
        return line;
      }));
      heading.setAttribute('aria-label', 'Keep your head up, queen');
    }
    const wideCover = ['accessories', 'home-living', 'fitness-gym', 'tech'].includes(requestedCategory);
    if (requestedCategory === 'accessories') {
      const heading = document.getElementById('categoryHeroHeading');
      heading.replaceChildren(...['DETAILS', 'HAVE', 'THE', 'SPARK'].map((word, i) => {
        const line = document.createElement(i === 3 ? 'strong' : 'span');
        if (i === 3) {
          const sparkWord = document.createElement('span');
          sparkWord.className = 'accessory-spark-word';
          sparkWord.textContent = word;
          line.append(sparkWord);
        } else {
          line.textContent = word;
        }
        return line;
      }));
      heading.setAttribute('aria-label', 'Details have the spark');
    }
    section.classList.toggle('category-wide-layout', wideCover);
    section.classList.toggle('category-wide-reverse', ['accessories', 'fitness-gym'].includes(requestedCategory));
    document.getElementById('categoryHeroImage').src = `assets/category-${wideCover ? 'hero-' : ''}${requestedCategory}.webp`;
    section.hidden = false;
    initCategoryAccentGlow(section, requestedCategory);
    const track = document.getElementById('categoryDealsTrack');
    const prev = document.getElementById('categoryDealsPrev');
    const next = document.getElementById('categoryDealsNext');
    const deals = products.filter(p => categoryName(p) === requestedCategory)
      .sort((a,b) => b.discountPercent - a.discountPercent).slice(0,8);
    const money = new Intl.NumberFormat('en-US', {style:'currency',currency:'USD'});
    track.innerHTML = deals.map(p => `<article class="category-deal-tile">
      <button type="button" class="daily-deal-card" data-quick-view="${p.id}">
        <div class="daily-deal-media">${productVisual(p)}${dealBadge(p, "daily-deal-discount")}</div>
        <span class="daily-deal-name">${p.name}</span>
        <span class="daily-deal-prices">${priceLabel(p)}</span>
      </button>
      <button type="button" class="card-save-btn ${isSaved(p.id) ? 'saved' : ''}" data-save-id="${p.id}" aria-label="${isSaved(p.id) ? 'Remove from saved' : 'Save deal'}" aria-pressed="${isSaved(p.id)}">${heartSvg(isSaved(p.id))}</button>
    </article>`).join('');
    track.hidden = !deals.length;
    document.getElementById('categoryDealsEmpty').hidden = !!deals.length;
    const updateArrows = () => {
      prev.disabled = !deals.length || track.scrollLeft < 2;
      next.disabled = !deals.length || track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    };
    const move = direction => {
      const tile = track.firstElementChild;
      if (tile) track.scrollBy({left: direction * (tile.offsetWidth + 12), behavior: 'smooth'});
    };
    prev.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    track.addEventListener('scroll', updateArrows, {passive:true});
    window.addEventListener('resize', updateArrows);
    track.addEventListener('click', e => {
      const save = e.target.closest('[data-save-id]');
      if (save) return toggleSaved(save.dataset.saveId);
      const quick = e.target.closest('[data-quick-view]');
      if (quick) openQuickView(quick.dataset.quickView);
    });
    updateArrows();
  }

  function initDailyDeals() {
    const track = document.getElementById('dailyDealsTrack');
    const prev = document.getElementById('dailyDealsPrev');
    const next = document.getElementById('dailyDealsNext');
    if (!track || !prev || !next) return;
    const deals = products.filter(p => p.featured)
      .sort((a, b) => b.discountPercent - a.discountPercent).slice(0, 8);
    if (!deals.length) {
      document.getElementById('daily-deals').hidden = true;
      return;
    }
    const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
    track.innerHTML = deals.map(p => `
      <button type="button" class="daily-deal-card" data-quick-view="${p.id}" aria-label="${p.name}">
        <div class="daily-deal-media">
          ${productVisual(p)}
          ${dealBadge(p, "daily-deal-discount")}
        </div>
        <span class="daily-deal-name">${p.name}</span>
        <span class="daily-deal-prices">${priceLabel(p)}</span>
      </button>`).join('');
    const updateArrows = () => {
      prev.disabled = track.scrollLeft < 2;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    };
    const move = direction => {
      const card = track.querySelector('.daily-deal-card');
      track.scrollBy({ left: direction * (card.offsetWidth + 10), behavior: 'smooth' });
    };
    prev.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    track.addEventListener('scroll', updateArrows, { passive: true });
    window.addEventListener('resize', updateArrows);
    track.addEventListener('click', e => {
      const card = e.target.closest('[data-quick-view]');
      if (card) openQuickView(card.dataset.quickView);
    });
    updateArrows();
  }

  function setCategory(category) {
    const url = new URL(location.href);
    url.search = localPreview ? "" : new URLSearchParams(location.search).get("real") === "1" ? "?real=1" : "";
    url.searchParams.set('category', category);
    url.hash = '';
    location.href = url.href;
  }

  function openQuickView(productId) {
    const p = products.find((item) => item.id === productId);
    if (!p) return;

    const saved = isSaved(p.id);
    const savings = p.originalPrice - p.price;

    modalContent.innerHTML = `
      <div class="modal-media">
        ${productVisual(p)}
        ${dealBadge(p)}
      </div>

      <div class="modal-info">
        <div class="modal-kicker">${p.brand} · ${p.category}</div>
        <h3 id="modalTitle" class="modal-title">${p.name}</h3>
        

        <div class="modal-price-row">
          ${priceLabel(p)}
        </div>

        <p class="modal-take">${p.preview ? "Illustrative product and fictional price for layout testing." : "Visit Amazon to see the product photos, available variants, and current price."}</p>

        <div class="modal-actions">
          ${retailerAction(p, "btn btn-dark")}
          <button class="btn btn-outline-dark" data-modal-save="${p.id}">
            ${saved ? "Saved ✓" : "Save"}
          </button>
        </div>

        <p class="modal-affiliate-note">
          ${p.preview ? "Preview only. No purchase link is active." : 'Clicking "Buy on Amazon" opens Amazon.com in a new tab to complete your purchase.'}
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
            ${productVisual(p)}
            <div>
              <h4 class="saved-item-title">${p.name}</h4>
              <div class="saved-item-price">${priceLabel(p)}</div>
              <div class="saved-item-actions">
                ${retailerAction(p, "saved-buy-link")}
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
  categorySelect?.addEventListener("change", e => {
    if (!hasEditorial) return setCategory(e.target.value, false);
    state.productType = e.target.value;
    renderProducts();
  });

  navFilterTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      if (mobileNav.open) closeMobileMenu(true);
      setCategory(trigger.dataset.navFilter, true);
    });
  });

  searchInput.addEventListener('keydown', e => { if (e.key === 'Enter' && state.search.trim()) document.getElementById('catalog').scrollIntoView({behavior:'smooth'}); });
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
    if (hasEditorial) {
      state.productType = 'all';
      categorySelect.value = 'all';
      return renderProducts();
    }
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
    if (mobileNav.open) closeMobileMenu();
    else openMobileMenu();
  });
  closeMobileNavButton.addEventListener("click", () => closeMobileMenu());
  mobileNav.addEventListener("cancel", e => { e.preventDefault(); closeMobileMenu(); });
  mobileNav.addEventListener("click", e => {
    if (e.target === mobileNav && e.clientX < mobileNav.getBoundingClientRect().left) closeMobileMenu();
  });
  document.getElementById("mobileDailyDeals").addEventListener("click", () => closeMobileMenu(true));
  document.getElementById("mobileNavSaved").addEventListener("click", () => {
    closeMobileMenu(true);
    openSavedDrawer();
  });
  matchMedia('(max-width: 1280px)').addEventListener('change', e => {
    if (!e.matches && mobileNav.open) closeMobileMenu(true);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (mobileNav.open) return; // Native dialog cancel handles Escape.
      if (!quickViewModal.hidden) closeQuickView();
      if (!savedDrawer.hidden) closeSavedDrawer();
    }
  });

  if (newsletterForm) {
    newsletterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = newsletterEmail.value.trim();
      if (!email) return;
      newsletterMsg.textContent = 'Newsletter sign-ups are not available yet.';
      newsletterEmail.value = "";
    });
  }

  function initHeroCarousel() {
    const carousel = document.getElementById("heroCarousel");
    if (!carousel) return;

    const preferredIds = ["preview-mens-fashion-1","preview-tech-1","preview-accessories-1","preview-home-living-2"];
    const activeDeals = products.filter((p) => p.featured);
    const orderedDeals = preferredIds.map((id) => activeDeals.find((p) => p.id === id)).filter(Boolean);
    const featured = [...orderedDeals, ...activeDeals.filter((p) => !orderedDeals.includes(p))].slice(0, 4);
    const viewDeal = document.getElementById("heroViewDeal");
    if (!featured.length) {
      viewDeal.hidden = true;
      return;
    }

    const slides = document.getElementById("heroSlides");
    const controls = document.getElementById("heroControls");
    const dots = document.getElementById("heroDots");
    const pauseButton = document.getElementById("heroPause");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobileViewport = window.matchMedia("(max-width: 820px)");
    const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 2 });
    let index = 0;
    let timer = null;
    let paused = reducedMotion.matches;
    let hovering = false;
    let focused = false;

    slides.replaceChildren();
    const images = featured.map((p, i) => {
      const img = document.createElement("img");
      img.className = "hero-right-img";
      img.src = p.image || `assets/category-${p.categorySlug}.webp`;
      img.alt = p.image ? p.name : `Category artwork: ${p.category}`;
      img.setAttribute("aria-hidden", i === 0 ? "false" : "true");
      img.decoding = "async";
      slides.append(img);
      return img;
    });
    const dotButtons = featured.map((p, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "hero-dot";
      dot.setAttribute("aria-label", `Show ${p.name}`);
      dot.addEventListener("click", () => select(i, true));
      dots.append(dot);
      return dot;
    });

    function schedule() {
      clearTimeout(timer);
      if (featured.length > 1 && !mobileViewport.matches && !paused && !hovering && !focused && !document.hidden && quickViewModal.hidden && savedDrawer.hidden) {
        timer = setTimeout(() => select(index + 1, false), 6500);
      }
    }

    function select(next, announce) {
      index = (next + featured.length) % featured.length;
      const p = featured[index];
      const percent = Math.round((p.originalPrice - p.price) / p.originalPrice * 100);
      images.forEach((img, i) => {
        img.classList.toggle("is-active", i === index);
        img.setAttribute("aria-hidden", String(i !== index));
      });
      dotButtons.forEach((dot, i) => dot.setAttribute("aria-pressed", String(i === index)));
      document.getElementById("heroCategory").textContent = p.category;
      document.getElementById("heroName").textContent = p.name;
      document.getElementById("heroSale").textContent = Number.isFinite(p.price) ? money.format(p.price) : "Check price on Amazon";
      document.getElementById("heroOriginal").textContent = hasDiscount(p) ? money.format(p.originalPrice) : "";
      document.getElementById("heroDiscount").textContent = hasDiscount(p) ? `${p.discountPercent}% OFF` : "Category artwork";
      document.getElementById("heroPrice").setAttribute("aria-label", p.preview ? `Sample price ${money.format(p.price)}, ${p.discountPercent}% off` : "Check price on Amazon");
      viewDeal.setAttribute("aria-label", `View deal for ${p.name}`);
      if (announce) document.getElementById("heroStatus").textContent = `${p.name}. ${index + 1} of ${featured.length}.`;
      schedule();
    }

    function updatePause() {
      pauseButton.textContent = paused ? "▶" : "Ⅱ";
      pauseButton.setAttribute("aria-label", paused ? "Play automatic carousel" : "Pause automatic carousel");
      schedule();
    }

    viewDeal.addEventListener("click", () => {
      paused = true;
      updatePause();
      openQuickView(featured[index].id);
    });
    document.getElementById("heroPrev").addEventListener("click", () => select(index - 1, true));
    document.getElementById("heroNext").addEventListener("click", () => select(index + 1, true));
    pauseButton.addEventListener("click", () => { paused = !paused; updatePause(); });
    carousel.addEventListener("mouseenter", () => { hovering = true; schedule(); });
    carousel.addEventListener("mouseleave", () => { hovering = false; schedule(); });
    carousel.addEventListener("focusin", () => { focused = true; schedule(); });
    carousel.addEventListener("focusout", (e) => { focused = carousel.contains(e.relatedTarget); schedule(); });
    document.addEventListener("visibilitychange", schedule);
    mobileViewport.addEventListener("change", schedule);
    reducedMotion.addEventListener("change", (e) => { if (e.matches) { paused = true; updatePause(); } });

    controls.hidden = featured.length < 2;
    select(0, false);
    updatePause();
  }

  // Local feedback preview. A shared backend is not connected yet.
  function initFeedback() {
    const form = document.getElementById('feedbackForm');
    if (!form) return;
    const status = document.getElementById('feedbackStatus');
    form.addEventListener('submit', event => {
      event.preventDefault();
      const data = new FormData(form);
      const feedback = String(data.get('feedback') || '').trim();
      if (!feedback) {
        status.textContent = 'Please enter your feedback.';
        status.hidden = false;
        return;
      }
      try {
        const entries = JSON.parse(localStorage.getItem('zale_feedback_preview') || '[]');
        entries.push({ feedback, videoConsent: data.has('videoConsent'), createdAt: new Date().toISOString() });
        localStorage.setItem('zale_feedback_preview', JSON.stringify(entries));
        form.reset();
        status.textContent = 'Thanks! Your feedback was saved on this device for the preview.';
      } catch {
        status.textContent = 'Feedback could not be saved on this device. Please try again.';
      }
      status.hidden = false;
    });
  }

  // Initial Render
  if (localPreview) {
    const note = document.createElement('div');
    note.className = 'preview-mode-note';
    note.textContent = 'DESIGN PREVIEW — sample products and prices';
    document.body.prepend(note);
    document.querySelectorAll('.category-preview-note').forEach(el => el.textContent = 'Sample products and prices for layout testing.');
    document.querySelectorAll('#dailyDealsHeading, .category-section-heading h2').forEach(el => el.innerHTML = "Today's biggest <span>DEALS</span>");
    document.querySelectorAll('#sortSelect option').forEach(el => el.disabled = false);
    sortSelect.querySelector('[value="discount"]').textContent = 'Biggest discount';
    sortSelect.value = state.sort;
  }
  initFeedback();
  if (hasEditorial) {
    categorySelect.closest('label').querySelector('.sr-only').textContent = 'Filter by product type';
    categorySelect.replaceChildren(new Option('All types', 'all'), ...productTypes[requestedCategory].map(type => new Option(type, type)));
    categorySelect.value = 'all';
  } else categorySelect.value = state.category;
  mainNavLinks.forEach(link => link.classList.toggle("active", hasCategory && link.dataset.navFilter === state.category));
  if (hasCategory) document.title = `${categories[state.category]} | ZALE`;
  updateSavedUI();
  initCategoryEditorial();
  renderProducts();
  if (!hasCategory) initDailyDeals();
  if (hasCategory) return;
  if (!mobileViewport.matches) {
    initHeroCarousel();
  } else {
    const initOnDesktop = (event) => {
      if (!event.matches) {
        mobileViewport.removeEventListener('change', initOnDesktop);
        initHeroCarousel();
      }
    };
    mobileViewport.addEventListener('change', initOnDesktop);
  }
})();

