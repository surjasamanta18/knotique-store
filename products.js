/**
 * Knotique — Product Catalog & Sizing Module (Vanilla JS)
 * Handles JSON fetching, rendering redesigned product cards, variant swatches,
 * desktop Quick Add + affordances, mobile persistent buttons, and URL query parameter filtering.
 */

const LOCAL_PRODUCTS_FALLBACK = [
  {
    "id": "knot-001",
    "name": "The Heirloom Velvet Crochet Bow",
    "descriptor": "Handmade to order with organic cotton & velvet ribbon trim",
    "price": 28.00,
    "category": "Bows",
    "subCategory": "bows",
    "type": "single",
    "image": "assets/images/heirloom-bow.svg",
    "description": "A classic handmade crochet bow featuring delicate scalloped edging and a soft velvet center tie.",
    "variants": { "color": ["Blush Pink", "Cream Ivory", "Sage Green"], "size": ["Standard", "Large"] },
    "inStock": true,
    "featured": true,
    "dateAdded": "2026-08-25",
    "isBestseller": true,
    "mood": ["For Her", "For Everyday", "For Gifting"]
  },
  {
    "id": "knot-002",
    "name": "Mini Daisy Bloom Crochet Keychain",
    "descriptor": "Hand-stitched cotton bloom with vintage brass ring",
    "price": 18.00,
    "category": "Keychains",
    "subCategory": "keychains",
    "type": "single",
    "image": "assets/images/daisy-keychain.svg",
    "description": "Charming hand-crocheted daisy keychain crafted with durable organic cotton yarn and a sturdy brass keyring.",
    "variants": { "color": ["Sunflower Yellow", "Blush Pink", "Lavender"] },
    "inStock": true,
    "featured": true,
    "dateAdded": "2026-08-20",
    "isBestseller": true,
    "mood": ["For Everyday", "For Gifting"]
  },
  {
    "id": "knot-003",
    "name": "Forever Wildflower & Lavender Bouquet",
    "descriptor": "6-stem everlasting handcrafted crochet floral bundle",
    "price": 65.00,
    "category": "Bouquets",
    "subCategory": "bouquets",
    "type": "single",
    "image": "assets/images/wildflower-bouquet.svg",
    "description": "An everlasting bouquet of 6 hand-stitched stems including lavender sprigs and chamomile daisies.",
    "variants": { "style": ["Wildflower Mix", "Pastel Rose Mix", "Warm Terracotta Mix"] },
    "inStock": true,
    "featured": true,
    "dateAdded": "2026-08-28",
    "isBestseller": true,
    "mood": ["For Her", "For Gifting", "Made-to-Order"]
  },
  {
    "id": "knot-004",
    "name": "Pastel Blossom Nursery & Room Garland",
    "descriptor": "6-foot soft cotton thread garland with 12 crocheted flowers",
    "price": 48.00,
    "category": "Garlands",
    "subCategory": "garlands",
    "type": "single",
    "image": "assets/images/blossom-garland.svg",
    "description": "A dreamy 6-foot garland featuring 12 individually crocheted blossoms and wooden spacer beads.",
    "variants": { "length": ["6 Feet (12 flowers)", "9 Feet (18 flowers)"] },
    "inStock": true,
    "featured": false,
    "dateAdded": "2026-08-10",
    "isBestseller": false,
    "mood": ["For Everyday", "Made-to-Order"]
  }
];

let catalogProducts = [];
const activeCardSelections = {};

document.addEventListener('DOMContentLoaded', () => {
  fetchCatalog();
});

/**
 * Fetch product data with fallback & parse URL query filters
 */
async function fetchCatalog() {
  try {
    const res = await fetch('../data/products.json').catch(() => fetch('data/products.json'));
    if (!res.ok) throw new Error('HTTP Error');
    catalogProducts = await res.json();
  } catch (e) {
    console.warn('Using local fallback dataset:', e);
    catalogProducts = LOCAL_PRODUCTS_FALLBACK;
  }

  // Adjust relative image paths if inside /pages/
  const isInsidePagesFolder = window.location.pathname.includes('/pages/');
  if (isInsidePagesFolder) {
    catalogProducts = catalogProducts.map(p => ({
      ...p,
      image: p.image.startsWith('../') ? p.image : `../${p.image}`
    }));
  }

  initCatalogRender();
  initCategoryTabs();
  applyURLQueryFilters();
}

/**
 * Render catalog sections:
 * - New Arrivals grid (sorted by dateAdded)
 * - Bestsellers grid (isBestseller: true)
 * - Featured grid (featured: true)
 * - Catalog grid on shop.html
 */
function initCatalogRender() {
  const newArrivalsGrid = document.getElementById('newArrivalsGrid');
  const bestsellersGrid = document.getElementById('bestsellersGrid');
  const featuredGrid = document.getElementById('featuredProductsGrid');
  const catalogGrid = document.getElementById('catalogProductsGrid');

  if (newArrivalsGrid) {
    const sorted = [...catalogProducts].sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded));
    renderProducts(sorted.slice(0, 4), newArrivalsGrid);
  }

  if (bestsellersGrid) {
    const bestsellers = catalogProducts.filter(p => p.isBestseller);
    renderProducts(bestsellers.slice(0, 4), bestsellersGrid);
  }

  if (featuredGrid) {
    const featuredItems = catalogProducts.filter(p => p.featured);
    renderProducts(featuredItems, featuredGrid);
  }

  if (catalogGrid) {
    renderProducts(catalogProducts, catalogGrid);
  }
}

/**
 * Render Product Cards with Redesigned Markup & Quick Add Affordance
 */
function renderProducts(items, container) {
  container.innerHTML = '';

  if (!items || items.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 4rem 1rem; color: var(--text-muted);">
        <p style="font-family: var(--font-serif); font-size: 1.5rem; color: var(--text-main);">No Crochet Pieces Found</p>
        <p>No products match the selected filter criteria.</p>
      </div>
    `;
    return;
  }

  items.forEach(product => {
    // Initialize default selection state
    if (!activeCardSelections[product.id]) {
      const defaultVariantKey = product.variants ? Object.keys(product.variants)[0] : null;
      const defaultVariantVal = defaultVariantKey ? product.variants[defaultVariantKey][0] : 'Standard';
      
      activeCardSelections[product.id] = {
        top: null,
        bottom: null,
        size: defaultVariantVal,
        selectedVariant: defaultVariantVal
      };
    }

    const card = document.createElement('article');
    card.className = 'product-card';
    card.id = `card-${product.id}`;

    // Build Swatches HTML if variants exist
    let swatchHTML = '';
    if (product.variants) {
      const groupKey = Object.keys(product.variants)[0]; // e.g. 'color' or 'size' or 'style'
      const options = product.variants[groupKey] || [];

      swatchHTML = `
        <div>
          <div class="swatch-group-label">
            <span>${escapeHTML(groupKey)}</span>
            <span class="selected-value" id="val-${product.id}">${escapeHTML(activeCardSelections[product.id].selectedVariant)}</span>
          </div>
          <div class="swatches-row">
            ${options.map((opt, idx) => `
              <button class="swatch-btn ${idx === 0 ? 'selected' : ''}" 
                      data-prod="${product.id}" 
                      data-group="${groupKey}" 
                      data-size="${escapeHTML(opt)}">${escapeHTML(opt)}</button>
            `).join('')}
          </div>
        </div>
      `;
    }

    card.innerHTML = `
      <div class="card-image-box">
        <span class="card-category-tag">${escapeHTML(product.category)}</span>
        <img src="${product.image}" alt="${escapeHTML(product.name)} - Knotique Handmade Crochet" loading="lazy">
        
        <!-- Desktop Hover Quick Add Affordance -->
        <div class="card-quick-add-overlay">
          <button class="quick-add-btn" data-id="${product.id}">
            Quick Add +
          </button>
        </div>
      </div>

      <div class="card-content">
        <h3 class="card-title">${escapeHTML(product.name)}</h3>
        <p class="card-descriptor">${escapeHTML(product.descriptor || 'Handmade to order')}</p>
        <div class="card-price">$${product.price.toFixed(2)}</div>

        ${swatchHTML ? `<div class="variant-selection-box">${swatchHTML}</div>` : ''}

        <!-- Mobile Persistent Action Button (no hover required) -->
        <div class="mobile-card-action">
          <button class="btn btn-solid btn-sm btn-add-cart" style="width: 100%;" data-id="${product.id}">
            Add to Bag +
          </button>
        </div>
      </div>
    `;

    container.appendChild(card);
  });

  attachSwatchListeners(container);
  attachQuickAddListeners(container);
}

/**
 * Handle Swatch Clicking
 */
function attachSwatchListeners(container) {
  container.querySelectorAll('.swatch-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const prodId = btn.getAttribute('data-prod');
      const sizeVal = btn.getAttribute('data-size');

      // Unselect siblings
      const parentRow = btn.closest('.swatches-row');
      parentRow.querySelectorAll('.swatch-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');

      // Update active selection state
      if (activeCardSelections[prodId]) {
        activeCardSelections[prodId].size = sizeVal;
        activeCardSelections[prodId].selectedVariant = sizeVal;
      }

      const labelEl = document.getElementById(`val-${prodId}`);
      if (labelEl) labelEl.textContent = sizeVal;
    });
  });
}

/**
 * Attach Quick Add button click listeners
 */
function attachQuickAddListeners(container) {
  const allAddBtns = container.querySelectorAll('.quick-add-btn, .btn-add-cart');

  allAddBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const prodId = btn.getAttribute('data-id');
      const product = catalogProducts.find(p => p.id === prodId);
      const selections = activeCardSelections[prodId] || { size: 'Standard' };

      if (product) {
        addToCart(product, selections);
      }
    });
  });
}

/**
 * Handle Category Tabs on shop.html
 */
function initCategoryTabs() {
  const tabs = document.querySelectorAll('.filter-tab-btn');
  if (!tabs || tabs.length === 0) return;

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const category = tab.getAttribute('data-category');

      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      const catalogGrid = document.getElementById('catalogProductsGrid');
      if (!catalogGrid) return;

      filterCatalog(category);
    });
  });
}

/**
 * Filter catalog by category or subCategory
 */
function filterCatalog(category) {
  const catalogGrid = document.getElementById('catalogProductsGrid');
  if (!catalogGrid) return;

  if (category === 'all') {
    renderProducts(catalogProducts, catalogGrid);
  } else {
    const filtered = catalogProducts.filter(p => 
      p.subCategory === category.toLowerCase() || 
      p.category.toLowerCase() === category.toLowerCase()
    );
    renderProducts(filtered, catalogGrid);
  }
}

/**
 * Read URL Query Parameters (e.g. ?category=bows or ?mood=for-her)
 */
function applyURLQueryFilters() {
  const urlParams = new URLSearchParams(window.location.search);
  const categoryParam = urlParams.get('category');
  const moodParam = urlParams.get('mood');
  const catalogGrid = document.getElementById('catalogProductsGrid');

  if (!catalogGrid) return;

  if (categoryParam) {
    // Highlight category tab
    const tabs = document.querySelectorAll('.filter-tab-btn');
    tabs.forEach(tab => {
      if (tab.getAttribute('data-category') === categoryParam.toLowerCase()) {
        tab.classList.add('active');
      } else {
        tab.classList.remove('active');
      }
    });

    filterCatalog(categoryParam);
  } else if (moodParam) {
    const formattedMood = moodParam.replace(/-/g, ' ').toLowerCase();
    const filtered = catalogProducts.filter(p => 
      p.mood && p.mood.some(m => m.toLowerCase() === formattedMood)
    );
    renderProducts(filtered, catalogGrid);
  }
}
