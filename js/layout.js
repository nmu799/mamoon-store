import { escapeHtml, qs } from './utils.js';
import { renderWhatsAppFab } from './whatsapp.js';

export function renderOfferBar(container, settings) {
  if (!container) return;
  if (!settings?.offer_active || !settings?.offer_text?.trim()) {
    container.innerHTML = '';
    return;
  }
  container.innerHTML = `
    <div class="offer-bar">
      <div class="container offer-bar-inner">
        <span class="offer-bar-text">${escapeHtml(settings.offer_text)}</span>
      </div>
    </div>
  `;
}

export function renderHeader(container, categories, settings) {
  if (!container) return;
  const storeName = settings?.store_name || 'المتجر';
  const categoriesHtml = (categories || []).map(c =>
    `<a href="/category.html?id=${encodeURIComponent(c.id)}" class="nav-link">${escapeHtml(c.name)}</a>`
  ).join('');

  container.innerHTML = `
    <header class="site-header">
      <div class="container header-inner">
        <a href="/" class="header-brand">
          <img src="/images/logo.svg" alt="${escapeHtml(storeName)}"
               class="header-logo" onerror="this.style.display='none'" />
          <span class="header-brand-name">${escapeHtml(storeName)}</span>
        </a>
        <form class="header-search" id="header-search-form" role="search">
          <input type="search" id="header-search-input" class="search-input"
                 placeholder="ابحث عن منتج..." autocomplete="off" />
          <button type="submit" class="search-btn" aria-label="بحث">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          </button>
        </form>
      </div>
      <nav class="nav-categories" aria-label="الفئات">
        <div class="container nav-categories-inner">
          <a href="/" class="nav-link nav-link-home">الرئيسية</a>
          ${categoriesHtml || '<span class="nav-empty">لا توجد فئات</span>'}
        </div>
      </nav>
    </header>
  `;

  const form = qs('#header-search-form', container);
  const input = qs('#header-search-input', container);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (q) window.location.href = `/search.html?q=${encodeURIComponent(q)}`;
  });
}

export function renderFooter(container, settings) {
  if (!container) return;
  const storeName = settings?.store_name || 'المتجر';
  const year = new Date().getFullYear();

  const social = [];
  if (settings?.facebook_url) {
    social.push(`
      <a href="${escapeHtml(settings.facebook_url)}" target="_blank" rel="noopener"
         class="social-link" aria-label="Facebook" title="Facebook">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
          <path d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.4h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0 0 22 12Z"/>
        </svg>
      </a>
    `);
  }
  if (settings?.instagram_url) {
    social.push(`
      <a href="${escapeHtml(settings.instagram_url)}" target="_blank" rel="noopener"
         class="social-link" aria-label="Instagram" title="Instagram">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" ry="5"></rect>
          <circle cx="12" cy="12" r="4"></circle>
          <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor"></circle>
        </svg>
      </a>
    `);
  }

  container.innerHTML = `
    <footer class="site-footer">
      <div class="container footer-inner">
        <div class="footer-brand">
          <p class="footer-name">${escapeHtml(storeName)}</p>
          <p class="footer-copy">© ${year} جميع الحقوق محفوظة</p>
        </div>
        ${social.length ? `<div class="footer-social">${social.join('')}</div>` : ''}
      </div>
    </footer>
  `;
}

export function renderWhatsAppFabInto(settings) {
  const existing = document.querySelector('.whatsapp-fab');
  if (existing) existing.remove();
  const phone = settings?.whatsapp_number;
  if (!phone) return;
  const html = renderWhatsAppFab(phone);
  if (!html) return;
  const wrapper = document.createElement('div');
  wrapper.innerHTML = html;
  document.body.appendChild(wrapper.firstElementChild);
}

export function renderLayout({ categories, settings }) {
  renderOfferBar(document.getElementById('offer-bar-slot'), settings);
  renderHeader(document.getElementById('header-slot'), categories, settings);
  renderFooter(document.getElementById('footer-slot'), settings);
  renderWhatsAppFabInto(settings);
}
