import { renderLayout, hideLoader } from './layout.js';
import { listCategories } from './services/categories.js';
import { getSettings } from './services/settings.js';
import { getProduct } from './services/products.js';
import { buildWhatsAppUrl } from './whatsapp.js';
import { formatPrice, escapeHtml, getQueryParam, qs } from './utils.js';
import { CONFIG } from './config.js';

const emptyStateHtml = (icon, text) => `
  <div class="empty-state">
    <div class="empty-state-icon">${icon}</div>
    <p class="empty-state-text">${text}</p>
  </div>
`;

async function init() {
  const container = qs('#product-container');
  const productId = (getQueryParam('id') || '').trim();

  if (!container) {
    console.error('Product page error: #product-container not found');
    hideLoader();
    return;
  }

  container.innerHTML = `<div class="loading-state"><div class="spinner"></div></div>`;

  let product = null;
  let settings = {};

  try {
    const layoutPromise = Promise.allSettled([listCategories(), getSettings()]);

    if (!productId) {
      const [catsRes, settingsRes] = await layoutPromise;
      settings = settingsRes.status === 'fulfilled' ? settingsRes.value || {} : {};
      renderLayout({
        categories: catsRes.status === 'fulfilled' ? catsRes.value || [] : [],
        settings
      });
      container.innerHTML = emptyStateHtml('🔍', 'المنتج غير محدد');
      return;
    }

    const [[catsRes, settingsRes], fetched] = await Promise.all([
      layoutPromise,
      getProduct(productId)
    ]);

    settings = settingsRes.status === 'fulfilled' ? settingsRes.value || {} : {};
    renderLayout({
      categories: catsRes.status === 'fulfilled' ? catsRes.value || [] : [],
      settings
    });

    product = fetched;

    if (!product || !product.is_published) {
      container.innerHTML = emptyStateHtml('🔍', 'المنتج غير متوفر');
      return;
    }
  } catch (err) {
    console.error('Product page error (load):', err);
    container.innerHTML = emptyStateHtml('⚠️', 'تعذّر تحميل المنتج');
    return;
  } finally {
    hideLoader();
  }

  try {
    document.title = `${product.name} — ${settings.store_name || 'المتجر'}`;
    renderProduct(product, settings);
  } catch (err) {
    console.error('Product page error (render):', err);
    container.innerHTML = emptyStateHtml('⚠️', 'تعذّر عرض المنتج');
  }
}

function renderGallery(images, name, hasDiscount) {
  const count = images.length;

  if (count === 0) {
    return `
      <div class="gallery-main">
        <img src="${escapeHtml(CONFIG.PLACEHOLDER_IMAGE)}" alt="${escapeHtml(name)}" />
        <span class="gallery-counter">1 / 1 🖼️</span>
        ${hasDiscount ? '<span class="gallery-badge">مميز</span>' : ''}
      </div>
    `;
  }

  return `
    <div class="gallery-main" id="gallery-main">
      <img id="gallery-main-img" src="${escapeHtml(images[0].url)}" alt="${escapeHtml(name)}" />
      ${count > 1 ? `
        <button type="button" class="gallery-arrow prev" id="gallery-prev" aria-label="السابق">‹</button>
        <button type="button" class="gallery-arrow next" id="gallery-next" aria-label="التالي">›</button>
      ` : ''}
      <span class="gallery-counter" id="gallery-counter">1 / ${count} 🖼️</span>
      ${hasDiscount ? '<span class="gallery-badge">مميز</span>' : ''}
      ${count > 1 ? `
        <div class="gallery-dots" id="gallery-dots">
          ${images.map((_, idx) => `<span class="gallery-dot ${idx === 0 ? 'active' : ''}"></span>`).join('')}
        </div>
      ` : ''}
    </div>
    ${count > 1 ? `
      <div class="gallery-thumbs" id="gallery-thumbs">
        ${images.map((img, idx) => `
          <button type="button" class="gallery-thumb ${idx === 0 ? 'active' : ''}" data-index="${idx}" aria-label="صورة ${idx + 1}">
            <img src="${escapeHtml(img.url)}" alt="" />
          </button>
        `).join('')}
      </div>
    ` : ''}
  `;
}

function setupGallery(images) {
  if (images.length < 2) return;

  let currentIndex = 0;
  const mainImg = qs('#gallery-main-img');
  const thumbs = qs('#gallery-thumbs');
  const counter = qs('#gallery-counter');
  const dots = qs('#gallery-dots');
  if (!mainImg) return;

  const setImage = (idx) => {
    currentIndex = (idx + images.length) % images.length;
    mainImg.src = images[currentIndex].url;

    if (counter) {
      counter.textContent = `${currentIndex + 1} / ${images.length} 🖼️`;
    }
    if (thumbs) {
      thumbs.querySelectorAll('.gallery-thumb').forEach((t, i) => {
        t.classList.toggle('active', i === currentIndex);
      });
    }
    if (dots) {
      dots.querySelectorAll('.gallery-dot').forEach((d, i) => {
        d.classList.toggle('active', i === currentIndex);
      });
    }
  };

  qs('#gallery-prev')?.addEventListener('click', () => setImage(currentIndex - 1));
  qs('#gallery-next')?.addEventListener('click', () => setImage(currentIndex + 1));
  thumbs?.addEventListener('click', (e) => {
    const thumb = e.target.closest('.gallery-thumb');
    if (!thumb) return;
    const idx = parseInt(thumb.dataset.index, 10);
    if (!Number.isNaN(idx)) setImage(idx);
  });
}

function setupOrderModal(product, settings, images) {
  const modal = qs('#order-modal');
  const form = qs('#order-form');
  if (!modal || !form) return;

  let orderType = 'buy';
  let lastFocused = null;

  const onKeydown = (e) => {
    if (e.key === 'Escape') closeModal();
  };

  function showError(msg) {
    let box = qs('#order-error');
    if (!box) {
      box = document.createElement('p');
      box.id = 'order-error';
      box.className = 'form-error';
      box.setAttribute('role', 'alert');
      form.prepend(box);
    }
    box.textContent = msg;
  }

  function clearError() {
    const box = qs('#order-error');
    if (box) box.remove();
  }

  function openModal(type) {
    orderType = type;
    lastFocused = document.activeElement;
    clearError();
    qs('#modal-title').textContent = type === 'buy' ? 'طلب شراء' : 'استفسار';

    const img = qs('#modal-product-img');
    img.src = images[0]?.url || CONFIG.PLACEHOLDER_IMAGE;
    img.onerror = () => { img.onerror = null; img.src = CONFIG.PLACEHOLDER_IMAGE; };

    qs('#modal-product-name').textContent = product.name;
    qs('#modal-product-price').textContent = formatPrice(product.price);
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeydown);
    qs('#order-name')?.focus();
  }

  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
    document.removeEventListener('keydown', onKeydown);
    lastFocused?.focus?.();
  }

  qs('#buy-btn')?.addEventListener('click', () => openModal('buy'));
  qs('#inquire-btn')?.addEventListener('click', () => openModal('inquire'));
  qs('#modal-close')?.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearError();

    if (!settings?.whatsapp_number) {
      showError('لم يتم إعداد رقم واتساب المتجر بعد');
      return;
    }

    const customer = {
      name: qs('#order-name').value.trim(),
      phone: qs('#order-phone').value.trim(),
      notes: qs('#order-notes').value.trim()
    };

    if (!customer.name || !customer.phone) {
      showError('يرجى إدخال الاسم ورقم الهاتف');
      return;
    }

    const productUrl = `${window.location.origin}/product.html?id=${encodeURIComponent(product.id)}`;
    const waUrl = buildWhatsAppUrl({
      phone: settings.whatsapp_number,
      product,
      type: orderType,
      customer,
      productUrl
    });

    if (!waUrl) {
      showError('رقم واتساب غير صالح');
      return;
    }

    window.open(waUrl, '_blank', 'noopener');
    closeModal();
  });
}

function renderProduct(product, settings) {
  const container = qs('#product-container');
  const images = product.product_images || [];
  const hasDiscount = product.old_price && Number(product.old_price) > Number(product.price);

  const detailsRows = [];
  if (product.categories?.name) {
    detailsRows.push({ label: 'القسم', value: escapeHtml(product.categories.name) });
  }
  detailsRows.push({ label: 'الماركة', value: 'متجر مامون' });
  detailsRows.push({
    label: 'الحالة',
    value: product.warranty ? '✓ متوفر مع ضمان' : '✓ متوفر'
  });
  if (product.warranty) {
    detailsRows.push({ label: 'الضمان', value: '✓ يوجد ضمان' });
  }

  container.innerHTML = `
    <div class="product-details-page">
      <div>${renderGallery(images, product.name, hasDiscount)}</div>

      <div class="product-info">
        <div class="product-top-actions">
          <div class="price-box">
            <span class="price-current ${hasDiscount ? 'price-discount' : ''}">${formatPrice(product.price)}</span>
            ${hasDiscount ? `<span class="price-old">${formatPrice(product.old_price)}</span>` : ''}
          </div>
          <div class="product-top-icons" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path>
              <polyline points="16 6 12 2 8 6"></polyline>
              <line x1="12" y1="2" x2="12" y2="15"></line>
            </svg>
          </div>
        </div>

        <h1>${escapeHtml(product.name)}</h1>

        <div class="product-meta-row">
          <span>${product.categories?.name ? escapeHtml(product.categories.name) : 'متجر مامون'}</span>
          <span>${product.warranty ? 'يوجد ضمان' : 'متوفر'}</span>
        </div>

        <h2 class="details-heading">التفاصيل</h2>
        <div class="details-table">
          ${detailsRows.map(row => `
            <div class="details-row">
              <div class="details-label">${row.label}</div>
              <div class="details-value">${row.value}</div>
            </div>
          `).join('')}
        </div>

        ${product.description ? `
          <h2 class="details-heading">الوصف</h2>
          <div class="description">${escapeHtml(product.description)}</div>
        ` : ''}
      </div>

      <div class="product-bottom-bar">
        <button type="button" class="btn btn-whatsapp-ask" id="inquire-btn">
          💬 استفسار واتساب
        </button>
        <button type="button" class="btn btn-buy-main" id="buy-btn">
          🛒 شراء الآن
        </button>
      </div>
    </div>
  `;

  setupGallery(images);
  setupOrderModal(product, settings, images);
}

init();
