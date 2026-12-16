import { renderLayout, hideLoader } from './layout.js';
import { listCategories } from './services/categories.js';
import { getSettings } from './services/settings.js';
import { searchProducts } from './services/products.js';
import { productsGridHtml, loadingHtml } from './components.js';
import { getQueryParam, qs } from './utils.js';

const escapeHtml = (str) =>
  String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

const emptyStateHtml = (icon, text) => `
  <div class="empty-state">
    <div class="empty-state-icon">${icon}</div>
    <p class="empty-state-text">${text}</p>
  </div>
`;

async function init() {
  const container = qs('#products-container');
  const title = qs('#search-title');
  const q = (getQueryParam('q') || '').trim();

  if (!container) {
    console.error('Search page error: #products-container not found');
    hideLoader();
    return;
  }

  const safeQ = escapeHtml(q);

  try {
    // المنتجات تُجلب فقط عند وجود نص بحث
    const productsPromise = q ? searchProducts(q) : Promise.resolve([]);

    if (title) {
      title.textContent = q ? `نتائج البحث عن: "${q}"` : 'نتائج البحث';
    }

    if (!q) {
      container.innerHTML = emptyStateHtml('🔍', 'اكتب شيئاً للبحث');
    } else {
      container.innerHTML = loadingHtml();
    }

    const [categoriesRes, settingsRes, productsRes] = await Promise.allSettled([
      listCategories(),
      getSettings(),
      productsPromise
    ]);

    const categories = categoriesRes.status === 'fulfilled' ? categoriesRes.value || [] : [];
    const settings = settingsRes.status === 'fulfilled' ? settingsRes.value || {} : {};

    renderLayout({ categories, settings });

    const storeName = settings.store_name || 'المتجر';
    document.title = q ? `بحث: ${q} — ${storeName}` : `البحث — ${storeName}`;

    const input = qs('#header-search-input');
    if (input) input.value = q;

    if (!q) return; // الرسالة معروضة مسبقاً

    if (productsRes.status === 'rejected') throw productsRes.reason;

    container.innerHTML = productsGridHtml(
      productsRes.value || [],
      `لا توجد نتائج مطابقة لـ "${safeQ}"`
    );
  } catch (err) {
    console.error('Search page error:', err);
    container.innerHTML = emptyStateHtml('⚠️', 'تعذّر البحث');
  } finally {
    hideLoader();
  }
}

init();
