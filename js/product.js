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

function renderGallery(images, name) {
  if (images.length === 0) {
    return `<div class="gallery-main"><img src="${escapeHtml(CONFIG.PLACEHOLDER_IMAGE)}" alt="${escapeHtml(name)}" /></div>`;
  }

  return `
    <div class="gallery-main" id="gallery-main">
      <img id="gallery-main-img" src="${escapeHtml(images[0].url)}" alt="${escapeHtml(name)}" />
      ${images.length > 1 ? `
        <button type="button" class="gallery-arrow prev" id="gallery-prev" aria-label="السابق">‹</button>
        <button type="button" class="gallery-arrow next" id="gallery-next" aria-label="التالي">›</button>
      ` : ''}
    </div>
    <div class="gallery-thumbs" id="gallery-thumbs">
      ${images.map((img, idx) => `
        <button type="button" class="gallery-thumb ${idx === 0 ? 'active' : ''}" data-index="${idx}" aria-label="صورة ${idx + 1}">
          <img src="${escapeHtml(img.url)}" alt="" />
        </button>
      `).join('')}
    </div>
  `;
}

function setupGallery(images) {
  if (images.length < 2) return;

  let currentIndex = 0;
  const mainImg = qs('#gallery-main-img');
  const thumbs = qs('#gallery-thumbs');
  if (!mainImg || !thumbs) return;

  const setImage = (idx) => {
    currentIndex = (idx + images.length) % images.length;
    mainImg.src = images[currentIndex].url;
    thumbs.querySelectorAll('.gallery-thumb').forEach((t, i) => {
      t.classList.toggle('active', i === currentIndex);
    });
  };

  qs('#gallery-prev')?.addEventListener('click', () => setImage(currentIndex - 1));
  qs('#gallery-next')?.addEventListener('click', () => setImage(currentIndex + 1));
  thumbs.addEventListener('click', (e) => {
    const thumb = e.target.closest('.gallery-thumb');
    if (!thumb) return;
    const idx = parseInt(thumb.dataset.index, 10);
    if (!Number.isNaN(idx)) setImage(idx);
  });
}

function setupDescriptionToggle() {
  const desc = qs('#product-description');
  const toggleBtn = qs('#desc-toggle-btn');
  if (!desc || !toggleBtn) return;

  if (desc.textContent.trim().length <= 240) {
    toggleBtn.remove();
    return;
  }

  desc.classList.add('is-collapsed');
  toggleBtn.addEventListener('click', () => {
    const collapsed = desc.classList.toggle('is-collapsed');
    toggleBtn.textContent = collapsed ? 'قراءة المزيد' : 'عرض أقل';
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

  container.innerHTML = `
    <div class="product-details-page">
      <div>${renderGallery(images, product.name)}</div>

      <div class="product-info">
        <div class="price-box">
          <span class="price-current ${hasDiscount ? 'price-discount' : ''}">${formatPrice(product.price)}</span>
          ${hasDiscount ? `<span class="price-old">${formatPrice(product.old_price)}</span>` : ''}
        </div>

        <h1>${escapeHtml(product.name)}</h1>

        ${(product.categories?.name || product.warranty) ? `
          <div class="meta">
            ${product.categories?.name ? `<span class="meta-tag">${escapeHtml(product.categories.name)}</span>` : ''}
            ${product.warranty ? '<span class="meta-tag warranty">✓ يوجد ضمان</span>' : ''}
          </div>
        ` : ''}

        ${product.description ? `
          <div class="description-block">
            <h2 class="description-heading">التفاصيل</h2>
            <div class="description" id="product-description">${escapeHtml(product.description)}</div>
            <button type="button" class="desc-toggle-btn" id="desc-toggle-btn">قراءة المزيد</button>
          </div>
        ` : ''}
      </div>

      <div class="product-bottom-bar">
        <button type="button" class="btn btn-whatsapp-ask" id="inquire-btn">💬 استفسار</button>
        <button type="button" class="btn btn-buy-main" id="buy-btn">🛒 شراء</button>
      </div>
    </div>
  `;

  setupGallery(images);
  setupDescriptionToggle();
  setupOrderModal(product, settings, images);
}

init();
