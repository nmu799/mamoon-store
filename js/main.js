import { renderLayout } from './layout.js';
import { listCategories } from './services/categories.js';
import { getSettings } from './services/settings.js';
import { listPublishedProducts } from './services/products.js';
import { productsGridHtml, loadingHtml } from './components.js';
import { qs } from './utils.js';

(async () => {
  const container = qs('#products-container');
  container.innerHTML = loadingHtml();

  try {
    const [categories, settings, products] = await Promise.all([
      listCategories(),
      getSettings(),
      listPublishedProducts()
    ]);

    renderLayout({ categories, settings });
    document.title = settings?.store_name || 'المتجر';
    container.innerHTML = productsGridHtml(products, 'لا توجد منتجات منشورة حالياً');
  } catch (err) {
    console.error('Home init error:', err);
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">⚠️</div>
        <p class="empty-state-text">تعذّر تحميل المنتجات — تأكد من إعدادات الاتصال</p>
      </div>
    `;
  }
})();
