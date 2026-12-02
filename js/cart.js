/**
 * Knotique — Cart Drawer Module (Vanilla JS)
 * State Management, localStorage persistence, Slide-Out Drawer DOM updates,
 * Variant line-item labeling, Checkout CTA hooks.
 */

const STORAGE_KEY = 'knotique_cart_v1';
let cartState = [];

document.addEventListener('DOMContentLoaded', () => {
  loadCartState();
  initCartDrawerUI();
  renderCartDrawer();
});

/**
 * Load persisted cart state from localStorage
 */
function loadCartState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      cartState = JSON.parse(saved);
    }
  } catch (e) {
    console.warn('Unable to parse cart from localStorage:', e);
    cartState = [];
  }
}

/**
 * Save current cart state to localStorage
 */
function saveCartState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cartState));
  } catch (e) {
    console.error('Failed saving cart state:', e);
  }
}

/**
 * Add product to cart with chosen size/variant
 */
function addToCart(product, selections) {
  const selectedVal = selections.size || selections.selectedVariant || 'Standard';
  const itemKey = `${product.id}_V-${selectedVal}`;

  const existingIndex = cartState.findIndex(item => item.key === itemKey);

  if (existingIndex > -1) {
    cartState[existingIndex].quantity += 1;
  } else {
    cartState.push({
      key: itemKey,
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      variantLabel: selectedVal,
      quantity: 1
    });
  }

  saveCartState();
  renderCartDrawer();
  openCartDrawer();
}

/**
 * Update line item quantity
 */
function updateItemQuantity(itemKey, delta) {
  const item = cartState.find(i => i.key === itemKey);
  if (!item) return;

  item.quantity += delta;
  if (item.quantity <= 0) {
    removeFromCart(itemKey);
    return;
  }

  saveCartState();
  renderCartDrawer();
}

/**
 * Remove line item from cart
 */
function removeFromCart(itemKey) {
  cartState = cartState.filter(i => i.key !== itemKey);
  saveCartState();
  renderCartDrawer();
}

/**
 * Render Cart Drawer DOM & Line Items
 */
function renderCartDrawer() {
  const container = document.getElementById('cartDrawerItems');
  const subtotalEl = document.getElementById('cartSubtotalAmount');
  const badgeEl = document.getElementById('cartHeaderBadge');
  const checkoutBtn = document.getElementById('checkoutCtaBtn');

  const totalItemCount = cartState.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartState.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  if (badgeEl) {
    badgeEl.textContent = totalItemCount;
  }

  if (subtotalEl) {
    subtotalEl.textContent = `₹${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(subtotal)}`;
  }

  if (!container) return;

  if (cartState.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 4rem 1rem; color: var(--text-muted);">
        <p style="font-family: var(--font-serif); font-size: 1.4rem; margin-bottom: 0.5rem; color: var(--text-main);">Your Bag is Empty</p>
        <p style="font-size: 0.9rem; margin-bottom: 1.5rem;">Discover our handcrafted crochet bows, keychains, bouquets, and garlands.</p>
        <button class="btn btn-outline btn-sm" onclick="closeCartDrawer()">Explore Catalog</button>
      </div>
    `;
    if (checkoutBtn) checkoutBtn.classList.add('disabled');
    return;
  }

  if (checkoutBtn) checkoutBtn.classList.remove('disabled');

  const skuList = cartState.map(i => `${i.id}_V:${i.variantLabel}:${i.quantity}`).join(',');
  if (checkoutBtn) {
    checkoutBtn.setAttribute('data-checkout-skus', skuList);
    checkoutBtn.setAttribute('data-checkout-provider', 'stripe-payment-link');
  }

  container.innerHTML = cartState.map(item => {
    return `
      <div class="cart-item">
        <img src="${item.image}" alt="${escapeHTML(item.name)}" class="cart-item-img">
        <div class="cart-item-info">
          <h4>${escapeHTML(item.name)}</h4>
          <div class="cart-item-sizes">Option: <strong>${escapeHTML(item.variantLabel)}</strong></div>
          <div class="cart-item-price">₹${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(item.price)}</div>
        </div>
        <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 0.5rem;">
          <div class="cart-item-quantity">
            <button class="qty-btn" onclick="updateItemQuantity('${item.key}', -1)" aria-label="Decrease quantity">-</button>
            <span class="qty-val">${item.quantity}</span>
            <button class="qty-btn" onclick="updateItemQuantity('${item.key}', 1)" aria-label="Increase quantity">+</button>
          </div>
          <button class="cart-item-remove" onclick="removeFromCart('${item.key}')">Remove</button>
        </div>
      </div>
    `;
  }).join('');
}

/**
 * Initialize Cart Drawer UI Handlers & Keyboard Trap
 */
function initCartDrawerUI() {
  const triggerBtn = document.getElementById('cartTriggerBtn');
  const backdrop = document.getElementById('cartDrawerBackdrop');
  const closeBtn = document.getElementById('cartDrawerCloseBtn');

  if (triggerBtn) {
    triggerBtn.addEventListener('click', openCartDrawer);
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', closeCartDrawer);
  }

  if (backdrop) {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeCartDrawer();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && backdrop && backdrop.classList.contains('is-open')) {
      closeCartDrawer();
    }
  });

  const checkoutBtn = document.getElementById('checkoutCtaBtn');
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (cartState.length === 0) return;

      const provider = checkoutBtn.getAttribute('data-checkout-provider');
      const skus = checkoutBtn.getAttribute('data-checkout-skus');
      
      alert(`[Knotique Checkout Hook]\nProvider: ${provider}\nSelected Line Item SKUs: ${skus}\n\nSee README.md for drop-in Stripe / Snipcart integration instructions!`);
    });
  }
}

function openCartDrawer() {
  const backdrop = document.getElementById('cartDrawerBackdrop');
  if (backdrop) {
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
}

function closeCartDrawer() {
  const backdrop = document.getElementById('cartDrawerBackdrop');
  if (backdrop) {
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
}

function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}
