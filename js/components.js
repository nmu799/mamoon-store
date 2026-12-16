import { formatPrice, escapeHtml } from './utils.js';
import { CONFIG } from './config.js';

export function productCardHtml(product) {
  const images = product.product_images || [];
  const imageUrl = images[0]?.url || CONFIG.PLACEHOLDER_IMAGE;
  const hasDiscount = product.old_price && Number(product.old_price) > Number(product.price);

  return `
    <a href="/product.html?id=${encodeURIComponent(product.id)}" class="product-card">
      <div class="product-card-image">
        <img src="${escapeHtml(imageUrl)}"
             alt="${escapeHtml(product.name)}"
             loading="lazy"
             onerror="this.src='${CONFIG.PLACEHOLDER_IMAGE}'" />
        ${hasDiscount ? '<span class="discount-badge">تخفيض</span>' : ''}
      </div>
      <div class="product-card-body">
        <h3 class="product-card-name">${escapeHtml(product.name)}</h3>
        <div class="product-card-price">
          ${hasDiscount
            ? `<span class="price-current price-discount">${formatPrice(product.price)}</span>
               <span class="price-old">${formatPrice(product.old_price)}</span>`
            : `<span class="price-current">${formatPrice(product.price)}</span>`
          }
        </div>
        ${product.warranty ? '<span class="warranty-badge">ضمان</span>' : ''}
      </div>
    </a>
  `;
}

export function productsGridHtml(products, emptyMessage = 'لا توجد منتجات حالياً') {
  if (!products || products.length === 0) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon">📦</div>
        <p class="empty-state-text">${escapeHtml(emptyMessage)}</p>
      </div>
    `;
  }
  return `<div class="products-grid">${products.map(productCardHtml).join('')}</div>`;
}

export function loadingHtml(text = 'جاري التحميل...') {
  return `
    <div class="loading-state">
      <div class="spinner"></div>
      <p>${escapeHtml(text)}</p>
    </div>
  `;
}
