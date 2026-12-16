import { renderLayout, hideLoader } from './layout.js';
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

    if (!products || products.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📦</div>
          <p class="empty-state-text">لم تتم إضافة منتجات بعد</p>
          <p style="margin-top:12px; color:var(--text-muted); font-size:14px;">
            إذا كنت مالك المتجر، ادخل إلى 
            <a href="/admin/login.html" style="color:var(--primary); font-weight:700; text-decoration:underline;">لوحة التحكم</a>
            وأضف أول منتج.
          </p>
        </div>
      `;
    } else {
      container.innerHTML = productsGridHtml(products);
    }
  } catch (err) {
    console.error('Home init error:', err);
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">⚠️</div>
        <p class="empty-state-text">تعذّر تحميل المنتجات</p>
        <p style="margin-top:12px; color:var(--text-muted); font-size:14px;">
          افتح <a href="/diagnostic.html" style="color:var(--primary); font-weight:700; text-decoration:underline;">صفحة التشخيص</a> لمعرفة المشكلة.
        </p>
      </div>
    `;
  } finally {
    hideLoader();
  }
})();
