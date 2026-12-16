import { renderLayout, hideLoader } from './layout.js';
import { listCategories, getCategory } from './services/categories.js';
import { getSettings } from './services/settings.js';
import { listPublishedProducts } from './services/products.js';
import { productsGridHtml, loadingHtml } from './components.js';
import { getQueryParam, qs } from './utils.js';

const emptyStateHtml = (icon, text) => `
  <div class="empty-state">
    <div class="empty-state-icon">${icon}</div>
    <p class="empty-state-text">${text}</p>
  </div>
`;

async function init() {
  const container = qs('#products-container');
  const title = qs('#category-title');
  const categoryId = (getQueryParam('id') || '').trim();

  if (!container) {
    console.error('Category page error: #products-container not found');
    hideLoader();
    return;
  }

  const setTitle = (text) => {
    if (title) title.textContent = text;
  };

  container.innerHTML = loadingHtml();

  try {
    // الهيكل (التصنيفات والإعدادات) مستقل عن الفئة المطلوبة
    const layoutPromise = Promise.allSettled([listCategories(), getSettings()]);

    if (!categoryId) {
      const [catsRes, settingsRes] = await layoutPromise;
      const settings = settingsRes.status === 'fulfilled' ? settingsRes.value || {} : {};
      renderLayout({
        categories: catsRes.status === 'fulfilled' ? catsRes.value || [] : [],
        settings
      });
      setTitle('الفئة');
      container.innerHTML = emptyStateHtml('🗂️', 'الفئة غير محددة');
      return;
    }

    const [[catsRes, settingsRes], category] = await Promise.all([
      layoutPromise,
      getCategory(categoryId)
    ]);

    const categories = catsRes.status === 'fulfilled' ? catsRes.value || [] : [];
    const settings = settingsRes.status === 'fulfilled' ? settingsRes.value || {} : {};
    renderLayout({ categories, settings });

    // إزالة أي تحديد افتراضي عن الرئيسية وتحديد الفئة المفتوحة حالياً
    qs('.nav-categories .nav-link-home')?.classList.remove('active');
    document.querySelectorAll('.nav-categories .nav-link').forEach((link) => {
      const href = link.getAttribute('href') || '';
      if (href.includes(`id=${categoryId}`) || href.includes(`id=${encodeURIComponent(categoryId)}`)) {
        link.classList.add('active');
      }
    });

    if (!category) {
      setTitle('الفئة');
      container.innerHTML = emptyStateHtml('🗂️', 'الفئة غير موجودة');
      return;
    }

    setTitle(category.name);
    document.title = `${category.name} — ${settings.store_name || 'المتجر'}`;

    // المنتجات تُجلب فقط بعد التأكد من وجود الفئة
    const products = await listPublishedProducts({ categoryId });
    container.innerHTML = productsGridHtml(
      products || [],
      'لا توجد منتجات في هذه الفئة'
    );
  } catch (err) {
    console.error('Category page error:', err);
    container.innerHTML = emptyStateHtml('⚠️', 'تعذّر تحميل الفئة');
  } finally {
    hideLoader();
  }
}

init();
