/**
 * Knotique — Product Catalog & Sizing Module (Vanilla JS)
 * Handles JSON fetching, rendering redesigned product cards, variant swatches,
 * desktop Quick Add + affordances, mobile persistent buttons, and URL query parameter filtering.
 */

let catalogProducts = [];
const activeCardSelections = {};
const productScriptUrl = new URL(document.currentScript.src, document.baseURI);
const productRootUrl = new URL('../', productScriptUrl);
const productDataUrl = new URL('data/products.json', productRootUrl);

document.addEventListener('DOMContentLoaded', () => {
  fetchCatalog();
});

/**
 * Fetch product data and parse URL query filters
 */
async function fetchCatalog() {
  try {
    const response = await fetch(productDataUrl);
    if (!response.ok) {
      throw new Error(`Product data request failed with HTTP ${response.status}`);
    }

    const products = await response.json();
    if (!Array.isArray(products)) {
      throw new Error('Product data must be a JSON array');
    }

    catalogProducts = products.map(product => ({
      ...product,
      image: new URL(product.image, productRootUrl).href
    }));

    // Seller listings are added to the existing static catalog; the original products remain unchanged.
    const sellerProducts = await fetchPublishedSellerProducts();
    catalogProducts = catalogProducts.concat(sellerProducts);
  } catch (error) {
    console.error('Unable to load the Knotique product catalog:', error);
    document.querySelectorAll('.products-grid').forEach(grid => {
      grid.innerHTML = `
        <p style="grid-column: 1/-1; text-align: center; color: var(--text-muted);">
          The product catalog could not be loaded. Please try again later.
        </p>
      `;
    });
    return;
  }

  initCatalogRender();
  initCategoryTabs();
  applyURLQueryFilters();
}

/**
 * Load public seller listings from Supabase. A temporary backend failure must
 * never prevent the original products.json catalog from rendering.
 */
async function fetchPublishedSellerProducts() {
  const db = window.knotiqueSupabase;
  if (!db) return [];

  try {
    const { data, error } = await db
      .from('seller_products')
      .select('id,name,price,description,category,image_path,created_at,variants')
      .eq('is_published', true)
      .order('created_at', { ascending: false });

    if (error) throw error;

    const labels = {
      bows: 'Bows',
      keychains: 'Keychains',
      bouquets: 'Bouquets',
      garlands: 'Garlands',
      other: 'Other handmade'
    };

    return (data || []).map(item => ({
      id: item.id,
      name: item.name,
      descriptor: item.description || 'Handmade by a Knotique seller',
      description: item.description || '',
      price: Number(item.price),
      category: labels[item.category] || 'Other handmade',
      subCategory: item.category,
      image: db.storage.from('product-images').getPublicUrl(item.image_path).data.publicUrl,
      variants: item.variants && typeof item.variants === 'object' ? item.variants : null,
      inStock: true,
      featured: false,
      isBestseller: false,
      dateAdded: item.created_at || new Date().toISOString(),
      mood: []
    }));
  } catch (error) {
    console.warn('Seller listings could not be loaded; showing the original catalog:', error);
    return [];
  }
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
      const defaults = {};
      Object.entries(product.variants || {}).forEach(([group, options]) => {
        if (Array.isArray(options) && options.length) defaults[group] = options[0];
      });
      activeCardSelections[product.id] = { options: defaults, size: Object.values(defaults)[0] || 'Standard', selectedVariant: Object.entries(defaults).map(([k,v]) => k + ': ' + v).join(' · ') || 'Standard' };
    }

    const card = document.createElement('article');
    card.className = 'product-card';
    card.id = `card-${product.id}`;

    // Build Swatches HTML if variants exist
    let swatchHTML = '';
    if (product.variants && Object.keys(product.variants).length) {
      swatchHTML = Object.entries(product.variants).map(([groupKey, options]) => {
        if (!Array.isArray(options) || !options.length) return '';
        const selected = activeCardSelections[product.id].options[groupKey] || options[0];
        return `
          <div class="seller-variant-group">
            <div class="swatch-group-label">
              <span>${escapeHTML(groupKey)}</span>
              <span class="selected-value">${escapeHTML(selected)}</span>
            </div>
            <div class="swatches-row">
              ${options.map(opt => `
                <button type="button" class="swatch-btn ${opt === selected ? 'selected' : ''}"
                        data-prod="${product.id}" data-group="${escapeHTML(groupKey)}"
                        data-size="${escapeHTML(opt)}">${escapeHTML(opt)}</button>
              `).join('')}
            </div>
          </div>
        `;
      }).join('');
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
        <div class="card-price">₹${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(product.price)}</div>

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
      const group = btn.getAttribute('data-group');
      const parentRow = btn.closest('.swatches-row');
      parentRow.querySelectorAll('.swatch-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      if (activeCardSelections[prodId]) {
        activeCardSelections[prodId].options[group] = sizeVal;
        const entries = Object.entries(activeCardSelections[prodId].options);
        activeCardSelections[prodId].selectedVariant = entries.map(([k,v]) => k + ': ' + v).join(' · ') || sizeVal;
        activeCardSelections[prodId].size = sizeVal;
      }
      const valueEl = btn.closest('.seller-variant-group')?.querySelector('.selected-value');
      if (valueEl) valueEl.textContent = sizeVal;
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
      setActiveCategoryTab(category);

      const catalogGrid = document.getElementById('catalogProductsGrid');
      if (!catalogGrid) return;

      filterCatalog(category);
    });
  });
}

function setActiveCategoryTab(category) {
  document.querySelectorAll('.filter-tab-btn').forEach(tab => {
    const isActive = tab.getAttribute('data-category') === category;
    tab.classList.toggle('active', isActive);
    tab.setAttribute('aria-selected', String(isActive));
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
    const tabs = document.querySelectorAll('.filter-tab-btn');
    const normalizedCategory = categoryParam.toLowerCase();
    const hasCategory = [...tabs].some(tab => tab.getAttribute('data-category') === normalizedCategory);
    if (hasCategory) {
      setActiveCategoryTab(normalizedCategory);
      filterCatalog(normalizedCategory);
    } else {
      setActiveCategoryTab('all');
      filterCatalog('all');
    }
  } else if (moodParam) {
    setActiveCategoryTab(null);
    const formattedMood = moodParam.replace(/-/g, ' ').toLowerCase();
    const filtered = catalogProducts.filter(p => 
      p.mood && p.mood.some(m => m.toLowerCase() === formattedMood)
    );
    renderProducts(filtered, catalogGrid);
  }
}
