import { formatPrice } from './utils.js';

export function buildWhatsAppUrl({ phone, product, type, customer = {}, productUrl }) {
  if (!phone) return null;
  const cleanPhone = String(phone).replace(/[^\d]/g, '');
  if (!cleanPhone) return null;

  const titlePrefix = type === 'buy' ? 'طلب شراء' : 'استفسار عن';
  const title = `${titlePrefix} - ${product.name}`;

  const lines = [];
  lines.push(`*${title}*`);
  lines.push('');
  lines.push(`🛍️ المنتج: ${product.name}`);
  lines.push(`💰 السعر: ${formatPrice(product.price)}`);
  if (product.old_price && Number(product.old_price) > Number(product.price)) {
    lines.push(`🔥 السعر السابق: ${formatPrice(product.old_price)}`);
  }
  if (productUrl) lines.push(`🔗 الرابط: ${productUrl}`);
  lines.push('');
  lines.push(`📋 نوع الطلب: ${type === 'buy' ? 'شراء' : 'استفسار'}`);

  if (customer.name?.trim()) lines.push(`👤 الاسم: ${customer.name.trim()}`);
  if (customer.phone?.trim()) lines.push(`📞 الهاتف: ${customer.phone.trim()}`);
  if (customer.notes?.trim()) lines.push(`📝 ملاحظات: ${customer.notes.trim()}`);

  const message = lines.join('\n');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function renderWhatsAppFab(phone) {
  if (!phone) return '';
  const cleanPhone = String(phone).replace(/[^\d]/g, '');
  if (!cleanPhone) return '';
  return `
    <a href="https://wa.me/${cleanPhone}"
       target="_blank" rel="noopener"
       class="whatsapp-fab"
       aria-label="تواصل عبر واتساب"
       title="تواصل عبر واتساب">
      <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true">
        <path d="M17.6 6.32A7.85 7.85 0 0 0 12.05 4a7.94 7.94 0 0 0-6.9 11.9L4 20l4.2-1.1a7.9 7.9 0 0 0 3.85 1h.01a7.94 7.94 0 0 0 5.54-13.58ZM12.05 18.5h-.01a6.6 6.6 0 0 1-3.36-.92l-.24-.14-2.49.65.66-2.43-.16-.25a6.6 6.6 0 1 1 12.26-3.44 6.6 6.6 0 0 1-6.66 6.53Zm3.62-4.94c-.2-.1-1.17-.58-1.35-.64-.18-.07-.31-.1-.45.1-.13.2-.5.64-.62.78-.11.13-.23.15-.42.05-.2-.1-.84-.31-1.6-.99-.6-.53-1-1.19-1.11-1.39-.12-.2-.01-.3.09-.4.09-.09.2-.23.3-.35.1-.12.13-.2.2-.34.07-.13.03-.25-.02-.35-.05-.1-.45-1.08-.62-1.48-.16-.39-.33-.34-.45-.34l-.38-.01c-.13 0-.35.05-.53.25-.18.2-.69.68-.69 1.65 0 .98.71 1.92.81 2.05.1.13 1.4 2.14 3.4 3 .47.2.84.32 1.13.42.47.15.9.13 1.24.08.38-.06 1.17-.48 1.34-.94.16-.46.16-.86.11-.94-.05-.08-.18-.13-.38-.23Z"/>
      </svg>
    </a>
  `;
}
