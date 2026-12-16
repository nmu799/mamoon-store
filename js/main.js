import { renderLayout, hideLoader } from './layout.js';
import { listCategories } from './services/categories.js';
import { getSettings } from './services/settings.js';
import { listPublishedProducts } from './services/products.js';
import { productsGridHtml, loadingHtml } from './components.js';
import { qs } from './utils.js';

const EMPTY_STATE_HTML = `
  <div class="empty-state">
    <div class="empty-state-icon">📦</div>
    <p class="empty-state-text">لم تتم إضافة منتجات بعد</p>
    <p class="empty-state-hint">
      إذا كنت مالك المتجر، ادخل إلى
      <a href="/admin/login.html" class="empty-state-link">لوحة التحكم</a>
      وأضف أول منتج.
    </p>
  </div>
`;

const ERROR_STATE_HTML = `
  <div class="empty-state">
    <div class="empty-state-icon">⚠️</div>
    <p class="empty-state-text">تعذّر تحميل المنتجات</p>
    <p class="empty-state-hint">
      افتح <a href="/diagnostic.html" class="empty-state-link">صفحة التشخيص</a> لمعرفة المشكلة.
    </p>
  </div>
`;

async function init() {
  const container = qs('#products-container');
  if (!container) {
    console.error('Home init error: #products-container not found');
    hideLoader();
    return;
  }

  container.innerHTML = loadingHtml();

  try {
    const [categoriesRes, settingsRes, productsRes] = await Promise.allSettled([
      listCategories(),
      getSettings(),
      listPublishedProducts()
    ]);

    const categories = categoriesRes.status === 'fulfilled' ? categoriesRes.value || [] : [];
    const settings = settingsRes.status === 'fulfilled' ? settingsRes.value || {} : {};

    // المنتجات هي الأساس: إن فشلت نعرض رسالة الخطأ
    if (productsRes.status === 'rejected') throw productsRes.reason;
    const products = productsRes.value || [];

    renderLayout({ categories, settings });
    document.title = settings.store_name || 'المتجر';

    container.innerHTML = products.length
      ? productsGridHtml(products)
      : EMPTY_STATE_HTML;
  } catch (err) {
    console.error('Home init error:', err);
    container.innerHTML = ERROR_STATE_HTML;
  } finally {
    hideLoader();
  }
}

init();
