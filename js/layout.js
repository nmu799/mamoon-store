import { escapeHtml, qs } from './utils.js';
import { renderWhatsAppFab } from './whatsapp.js';

// =====================================================================
//  شاشة التحميل المتحركة — النسخة المُصلحة
//  - الزيارة الأولى: أنميشن كامل (رسم + تعبئة + نقطة) = 2.4s
//  - التنقلات التالية: شعار ثابت مكتمل فوراً = 600ms (بلا أنميشن)
//    السبب: الأنميشن السريع كان يُقطع عند التنقل ثم يعاد → "يرسم ثم يتوقف ثم يعيد"
// =====================================================================

const LOADER_ID = 'app-loader';
const LOADER_SEEN_KEY = 'loaderSeen';
let loaderStart = Date.now();
const firstVisit = !sessionStorage.getItem(LOADER_SEEN_KEY);
const loaderMin = (fast) => (fast ? 600 : 2400);

function injectLoader(forceFast = false) {
  const fast = forceFast || !firstVisit;
  try { sessionStorage.setItem(LOADER_SEEN_KEY, '1'); } catch {}

  if (document.getElementById(LOADER_ID)) return;

  // ---------- الأنماط ----------
  if (!document.getElementById('app-loader-styles')) {
    const style = document.createElement('style');
    style.id = 'app-loader-styles';
    style.textContent = `
      #${LOADER_ID} {
        position: fixed;
        inset: 0;
        background: var(--bg, #F6F8FB);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 16px;
        z-index: 99999;
        opacity: 1;
        transition: opacity 400ms ease;
        direction: rtl;
      }
      #${LOADER_ID}.app-loader-hide {
        opacity: 0;
        pointer-events: none;
      }
      #${LOADER_ID} svg {
        width: min(70vw, 360px);
        height: auto;
        overflow: visible;
      }
      #${LOADER_ID} #loader-shape {
        fill: var(--primary, #0870DC);
        fill-opacity: 0;
        stroke: var(--primary, #0870DC);
        stroke-width: 6;
        stroke-dasharray: 1;
        stroke-dashoffset: 1;
      }
      #${LOADER_ID} #loader-dot {
        fill: var(--primary, #0870DC);
        transform-box: fill-box;
        transform-origin: center;
        opacity: 0;
      }
      /* الوضع الكامل — الزيارة الأولى فقط (بدون fast) */
      #${LOADER_ID}.go:not(.fast) #loader-shape {
        animation: loader-draw 1.8s cubic-bezier(.6,0,.3,1) .2s forwards,
                   loader-fillin .8s ease 1.6s forwards;
      }
      #${LOADER_ID}.go:not(.fast) #loader-dot {
        animation: loader-drop .7s cubic-bezier(.3,1.6,.5,1) 1.9s forwards;
      }
      /* الوضع السريع — شعار ثابت مكتمل فوراً (بلا أنميشن) */
      #${LOADER_ID}.fast #loader-shape {
        animation: none;
        fill-opacity: 1;
        stroke-dashoffset: 0;
      }
      #${LOADER_ID}.fast #loader-dot {
        animation: none;
        opacity: 1;
      }
      #${LOADER_ID}.fast #loader-text {
        display: none;
      }
      @keyframes loader-draw { to { stroke-dashoffset: 0; } }
      @keyframes loader-fillin { to { fill-opacity: 1; } }
      @keyframes loader-drop {
        from { transform: translateY(-120px) scale(.2); opacity: 0; }
        to { transform: none; opacity: 1; }
      }
      #loader-text {
        color: var(--text-muted, #6B7280);
        font-size: 14px;
        font-weight: 600;
        letter-spacing: 0.3px;
        opacity: 0;
        animation: loader-text-in 400ms ease 3s forwards;
      }
      @keyframes loader-text-in { to { opacity: 1; } }
      @media (prefers-reduced-motion: reduce) {
        #${LOADER_ID} #loader-shape,
        #${LOADER_ID} #loader-dot {
          animation: none !important;
          fill-opacity: 1;
          stroke-dashoffset: 0;
          opacity: 1;
        }
        #loader-text { animation: none; opacity: 1; }
      }
    `;
    document.head.appendChild(style);
  }

  // ---------- الهيكل ----------
  const loader = document.createElement('div');
  loader.id = LOADER_ID;
  loader.setAttribute('role', 'status');
  loader.setAttribute('aria-label', 'جاري تحميل المتجر');
  loader.innerHTML = `
    <svg viewBox="0 0 1050 1050" aria-hidden="true">
      <g transform="translate(0 274)">
        <path id="loader-shape" pathLength="1" d="M1049 283 L1046 275 L1037 267 L1028 264 L1009 265 L995 271 L968 293 L946 306 L918 316 L890 320 L876 320 L849 316 L831 310 L811 300 L793 287 L775 269 L753 238 L741 214 L729 185 L697 93 L681 61 L674 52 L662 41 L651 37 L640 36 L629 39 L624 42 L616 51 L611 62 L607 86 L607 101 L603 144 L594 192 L583 224 L572 246 L559 266 L538 289 L527 298 L509 309 L490 316 L467 320 L452 320 L432 317 L417 312 L394 299 L378 285 L360 263 L343 232 L330 196 L321 158 L314 105 L308 83 L301 71 L291 63 L285 61 L271 61 L258 67 L249 76 L244 84 L238 97 L225 136 L202 192 L183 230 L156 275 L137 302 L105 342 L75 375 L24 426 L15 437 L3 458 L0 471 L0 478 L5 491 L11 497 L17 500 L33 500 L42 496 L52 489 L129 411 L156 381 L192 337 L236 273 L253 243 L264 219 L268 215 L272 216 L274 219 L288 264 L304 299 L319 323 L334 341 L353 358 L368 368 L382 375 L410 384 L438 388 L474 386 L506 378 L536 365 L568 344 L594 320 L615 294 L633 265 L645 240 L656 210 L659 208 L664 211 L676 239 L701 286 L722 315 L743 337 L763 353 L792 370 L819 380 L840 385 L866 388 L895 387 L909 385 L938 378 L975 363 L1005 345 L1029 325 L1040 312 L1046 302 L1049 293 Z"/>
        <circle id="loader-dot" cx="460" cy="58" r="58"/>
      </g>
    </svg>
    <div id="loader-text">جاري التحميل...</div>
  `;

  if (fast) loader.classList.add('fast');
  loader.dataset.fast = fast ? '1' : '';

  const insert = () => {
    document.body.insertBefore(loader, document.body.firstChild);
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(() => {
      requestAnimationFrame(() => loader.classList.add('go'));
    });
  };

  if (document.body) insert();
  else document.addEventListener('DOMContentLoaded', insert);
}

// ---------- الدوال المُصدَّرة ----------

export function showLoader() {
  loaderStart = Date.now();
  injectLoader(true);
  setTimeout(() => hideLoader(), 15000);
}

export function hideLoader() {
  const el0 = document.getElementById(LOADER_ID);
  const fast = el0?.dataset.fast === '1';
  const wait = Math.max(0, loaderMin(fast) - (Date.now() - loaderStart));
  setTimeout(() => {
    const el = document.getElementById(LOADER_ID);
    if (!el) return;
    el.classList.add('app-loader-hide');
    document.documentElement.style.overflow = '';
    setTimeout(() => el.remove(), 500);
  }, wait);
}

// عند الضغط على أي رابط داخلي: يظهر الشعار فوراً (ثابت، بلا أنميشن)
document.addEventListener('click', (e) => {
  if (e.defaultPrevented) return;
  const a = e.target.closest('a[href]');
  if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  const u = new URL(a.href, location.href);
  if (u.origin !== location.origin) return;
  if (u.pathname === location.pathname && u.search === location.search) return;
  showLoader();
});

// عند الرجوع بزر Back من bfcache: إزالة الشعار العالق
window.addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  document.getElementById(LOADER_ID)?.remove();
  document.documentElement.style.overflow = '';
});

// تشغيل تلقائي عند تحميل أي صفحة متجر
injectLoader();
setTimeout(() => hideLoader(), 15000);


// =====================================================================
//  باقي دوال التخطيط
// =====================================================================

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
    if (q) {
      showLoader();
      window.location.href = `/search.html?q=${encodeURIComponent(q)}`;
    }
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
  // hideLoader() لم يعد يُستدعى هنا — كل صفحة تستدعيه بعد عرض المحتوى
}
