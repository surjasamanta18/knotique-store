/**
 * Knotique — Main JavaScript (Vanilla JS)
 * Handles mobile navigation drawer toggle, header scroll effects, placeholder search/account modals, copyright year update.
 */

document.addEventListener('DOMContentLoaded', () => {
  initMobileNav();
  initHeaderScroll();
  initPlaceholderNavActions();
  updateYear();
});

/**
 * Mobile Navigation Menu Toggle
 */
function initMobileNav() {
  const menuBtn = document.getElementById('mobileMenuBtn');
  const navLinks = document.getElementById('navLinks');

  if (!menuBtn || !navLinks) return;

  menuBtn.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('is-open');
    menuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });

  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      if (navLinks.classList.contains('is-open')) {
        navLinks.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
      }
    });
  });
}

/**
 * Header Background opacity on scroll
 */
function initHeaderScroll() {
  const navbar = document.querySelector('.navbar');
  if (!navbar) return;

  window.addEventListener('scroll', () => {
    if (window.scrollY > 30) {
      navbar.style.backgroundColor = 'rgba(250, 247, 242, 0.98)';
      navbar.style.boxShadow = '0 4px 20px rgba(44, 37, 35, 0.06)';
    } else {
      navbar.style.backgroundColor = 'rgba(250, 247, 242, 0.96)';
      navbar.style.boxShadow = 'none';
    }
  });
}

/**
 * Search & Account placeholder triggers
 */
function initPlaceholderNavActions() {
  const searchBtn = document.getElementById('searchBtn');
  const accountBtn = document.getElementById('accountBtn');

  if (searchBtn) {
    searchBtn.addEventListener('click', () => {
      alert('[Search Placeholder]\nSearch functionality is ready for backend API integration. Try clicking category filter tabs on the Shop page!');
    });
  }

  if (accountBtn) {
    accountBtn.addEventListener('click', () => {
      alert('[Account Placeholder]\nCustomer account portal is ready for authentication integration (e.g. Firebase Auth or Shopify Login).');
    });
  }
}

function updateYear() {
  const yearEl = document.getElementById('currentYear');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
}
