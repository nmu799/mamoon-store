import { renderLayout, hideLoader } from './layout.js';
import { listCategories, getCategory } from './services/categories.js';
import { getSettings } from './services/settings.js';
import { listPublishedProducts } from './services/products.js';
import { productsGridHtml, loadingHtml } from './components.js';
import { getQueryParam, qs } from './utils.js';

(async () => {
  const categoryId = getQueryParam('id');
  const container = qs('#products-container');
  const title = qs('#category-title');

  if (!categoryId) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🗂️</div>
        <p class="empty-state-text">الفئة غير محددة</p>
      </div>
    `;
    hideLoader();
    return;
  }

  container.innerHTML = loadingHtml();

  try {
    const [categories, settings, category, products] = await Promise.all([
      listCategories(),
      getSettings(),
      getCategory(categoryId),
      listPublishedProducts({ categoryId })
    ]);

    renderLayout({ categories, settings });

    if (!category) {
      title.textContent = 'الفئة';
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🗂️</div>
          <p class="empty-state-text">الفئة غير موجودة</p>
        </div>
      `;
      return;
    }

    title.textContent = category.name;
    document.title = `${category.name} — ${settings?.store_name || 'المتجر'}`;
    container.innerHTML = productsGridHtml(products, 'لا توجد منتجات في هذه الفئة');
  } catch (err) {
    console.error('Category page error:', err);
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">⚠️</div>
        <p class="empty-state-text">تعذّر تحميل الفئة</p>
      </div>
    `;
  } finally {
    hideLoader();
  }
})();
