import { renderLayout, hideLoader } from './layout.js';
import { listCategories } from './services/categories.js';
import { getSettings } from './services/settings.js';
import { getProduct } from './services/products.js';
import { buildWhatsAppUrl } from './whatsapp.js';
import { formatPrice, escapeHtml, getQueryParam, qs } from './utils.js';
import { CONFIG } from './config.js';

(async () => {
  const container = qs('#product-container');
  const productId = getQueryParam('id');

  if (!productId) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🔍</div>
        <p class="empty-state-text">المنتج غير محدد</p>
      </div>
    `;
    hideLoader();
    return;
  }

  container.innerHTML = `<div class="loading-state"><div class="spinner"></div></div>`;

  try {
    const [categories, settings, product] = await Promise.all([
      listCategories(),
      getSettings(),
      getProduct(productId)
    ]);

    renderLayout({ categories, settings });

    if (!product || !product.is_published) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🔍</div>
          <p class="empty-state-text">المنتج غير متوفر</p>
        </div>
      `;
      return;
    }

    document.title = `${product.name} — ${settings?.store_name || 'المتجر'}`;
    renderProduct(product, settings);
  } catch (err) {
    console.error('Product page error:', err);
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">⚠️</div>
        <p class="empty-state-text">تعذّر تحميل المنتج</p>
      </div>
    `;
  } finally {
    hideLoader();
  }
})();

function renderProduct(product, settings) {
  const container = qs('#product-container');
  const images = product.product_images || [];
  const hasDiscount = product.old_price && Number(product.old_price) > Number(product.price);

  const galleryHtml = images.length > 0
    ? `
      <div class="gallery-main" id="gallery-main">
        <img id="gallery-main-img" src="${escapeHtml(images[0].url)}" alt="${escapeHtml(product.name)}" />
        ${images.length > 1 ? `
          <button class="gallery-arrow prev" id="gallery-prev" aria-label="السابق">‹</button>
          <button class="gallery-arrow next" id="gallery-next" aria-label="التالي">›</button>
        ` : ''}
      </div>
      <div class="gallery-thumbs" id="gallery-thumbs">
        ${images.map((img, idx) => `
          <button type="button" class="gallery-thumb ${idx === 0 ? 'active' : ''}" data-index="${idx}">
            <img src="${escapeHtml(img.url)}" alt="صورة ${idx + 1}" />
          </button>
        `).join('')}
      </div>
    `
    : `<div class="gallery-main"><img src="${CONFIG.PLACEHOLDER_IMAGE}" alt="" /></div>`;

  container.innerHTML = `
    <div class="product-details">
      <div>${galleryHtml}</div>
      <div class="product-info">
        <h1>${escapeHtml(product.name)}</h1>
        <div class="price-box">
          <span class="price-current ${hasDiscount ? 'price-discount' : ''}">${formatPrice(product.price)}</span>
          ${hasDiscount ? `<span class="price-old">${formatPrice(product.old_price)}</span>` : ''}
        </div>
        <div class="meta">
          ${product.categories ? `<span class="meta-tag">${escapeHtml(product.categories.name)}</span>` : ''}
          ${product.warranty ? '<span class="meta-tag warranty">✓ يوجد ضمان</span>' : ''}
        </div>
        ${product.description ? `<div class="description">${escapeHtml(product.description)}</div>` : ''}
        <div class="actions">
          <button class="btn btn-accent" id="buy-btn">🛒 شراء</button>
          <button class="btn btn-outline" id="inquire-btn">💬 استفسار</button>
        </div>
      </div>
    </div>
  `;

  if (images.length > 1) {
    let currentIndex = 0;
    const mainImg = qs('#gallery-main-img');
    const thumbs = qs('#gallery-thumbs');

    function setImage(idx) {
      currentIndex = (idx + images.length) % images.length;
      mainImg.src = images[currentIndex].url;
      thumbs.querySelectorAll('.gallery-thumb').forEach((t, i) => {
        t.classList.toggle('active', i === currentIndex);
      });
    }

    qs('#gallery-prev').addEventListener('click', () => setImage(currentIndex - 1));
    qs('#gallery-next').addEventListener('click', () => setImage(currentIndex + 1));
    thumbs.addEventListener('click', (e) => {
      const thumb = e.target.closest('.gallery-thumb');
      if (thumb) setImage(parseInt(thumb.dataset.index, 10));
    });
  }

  const modal = qs('#order-modal');
  let orderType = 'buy';

  function openModal(type) {
    orderType = type;
    qs('#modal-title').textContent = type === 'buy' ? 'طلب شراء' : 'استفسار';
    qs('#modal-product-img').src = images[0]?.url || CONFIG.PLACEHOLDER_IMAGE;
    qs('#modal-product-name').textContent = product.name;
    qs('#modal-product-price').textContent = formatPrice(product.price);
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
  }

  qs('#buy-btn').addEventListener('click', () => openModal('buy'));
  qs('#inquire-btn').addEventListener('click', () => openModal('inquire'));
  qs('#modal-close').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  qs('#order-form').addEventListener('submit', (e) => {
    e.preventDefault();

    if (!settings?.whatsapp_number) {
      alert('لم يتم إعداد رقم واتساب المتجر بعد');
      return;
    }

    const customer = {
      name: qs('#order-name').value,
      phone: qs('#order-phone').value,
      notes: qs('#order-notes').value
    };

    const productUrl = `${window.location.origin}/product.html?id=${product.id}`;
    const waUrl = buildWhatsAppUrl({
      phone: settings.whatsapp_number,
      product,
      type: orderType,
      customer,
      productUrl
    });

    if (!waUrl) {
      alert('رقم واتساب غير صالح');
      return;
    }

    window.open(waUrl, '_blank', 'noopener');
    closeModal();
  });
}
