import { formatPrice, escapeHtml } from './utils.js';
import { CONFIG } from './config.js';

export function productCardHtml(product) {
  const images = product.product_images || [];
  const imageUrl = images[0]?.url || CONFIG.PLACEHOLDER_IMAGE;
  const imagesCount = images.length || 1;
  const hasDiscount = product.old_price && Number(product.old_price) > Number(product.price);

  return `
    <a href="/product.html?id=${encodeURIComponent(product.id)}" class="product-card">
      <div class="product-card-image">
        <img src="${escapeHtml(imageUrl)}"
             alt="${escapeHtml(product.name)}"
             loading="lazy"
             onerror="this.src='${CONFIG.PLACEHOLDER_IMAGE}'" />
        ${hasDiscount ? '<span class="discount-badge">مميز</span>' : ''}
        <span class="card-image-count">${imagesCount} 🖼️</span>
      </div>
      <div class="product-card-body">
        <div class="product-card-top">
          <div class="product-card-price">
            ${hasDiscount
              ? `<span class="price-current price-discount">${formatPrice(product.price)}</span>
                 <span class="price-old">${formatPrice(product.old_price)}</span>`
              : `<span class="price-current">${formatPrice(product.price)}</span>`
            }
          </div>
          <span class="card-heart-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
          </span>
        </div>

        <h3 class="product-card-name">${escapeHtml(product.name)}</h3>

        ${product.description
          ? `<p class="product-card-desc">${escapeHtml(product.description)}</p>`
          : ''
        }

        <div class="product-card-footer">
          ${product.categories?.name
            ? `<span class="warranty-badge">${escapeHtml(product.categories.name)}</span>`
            : ''
          }
          ${product.warranty
            ? '<span class="warranty-badge">ضمان ✓</span>'
            : ''
          }
        </div>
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
