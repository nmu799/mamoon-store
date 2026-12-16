import { renderLayout, hideLoader } from './layout.js';
import { listCategories } from './services/categories.js';
import { getSettings } from './services/settings.js';
import { searchProducts } from './services/products.js';
import { productsGridHtml, loadingHtml } from './components.js';
import { getQueryParam, qs } from './utils.js';

(async () => {
  const q = getQueryParam('q') || '';
  const container = qs('#products-container');
  const title = qs('#search-title');

  if (!q.trim()) {
    title.textContent = 'نتائج البحث';
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🔍</div>
        <p class="empty-state-text">اكتب شيئاً للبحث</p>
      </div>
    `;
    const [categories, settings] = await Promise.all([listCategories(), getSettings()]);
    renderLayout({ categories, settings });
    hideLoader();
    return;
  }

  title.textContent = `نتائج البحث عن: "${q}"`;
  container.innerHTML = loadingHtml();

  try {
    const [categories, settings, products] = await Promise.all([
      listCategories(),
      getSettings(),
      searchProducts(q)
    ]);

    renderLayout({ categories, settings });
    document.title = `بحث: ${q} — ${settings?.store_name || 'المتجر'}`;

    const input = qs('#header-search-input');
    if (input) input.value = q;

    container.innerHTML = productsGridHtml(
      products,
      `لا توجد نتائج مطابقة لـ "${q}"`
    );
  } catch (err) {
    console.error('Search page error:', err);
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">⚠️</div>
        <p class="empty-state-text">تعذّر البحث</p>
      </div>
    `;
  } finally {
    hideLoader();
  }
})();
