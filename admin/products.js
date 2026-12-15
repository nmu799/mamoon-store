import { requireAdmin, bindLogout } from './auth.js';
import { supabase } from '../supabase.js';
import { deleteProduct } from '../services/products.js';
import { formatPrice, escapeHtml, qs } from '../utils.js';
import { CONFIG } from '../config.js';

(async () => {
  const user = await requireAdmin();
  if (!user) return;
  bindLogout();
  await loadProducts();
})();

async function loadProducts() {
  const container = qs('#products-container');
  container.innerHTML = `<div class="spinner"></div>`;

  const { data, error } = await supabase
    .from('products')
    .select(`
      id, name, price, old_price, is_published, warranty, created_at,
      categories ( name ),
      product_images ( url, position )
    `)
    .order('created_at', { ascending: false });

  if (error) {
    container.innerHTML = `<div class="alert alert-error">فشل تحميل المنتجات: ${escapeHtml(error.message)}</div>`;
    return;
  }

  if (!data || data.length === 0) {
    container.innerHTML = `
      <div class="admin-empty">
        <div class="icon">📦</div>
        <p>لا توجد منتجات بعد</p>
        <a href="/admin/product-form.html" class="btn btn-primary">+ إضافة أول منتج</a>
      </div>
    `;
    return;
  }

  const rows = data.map(p => {
    const firstImg = (p.product_images || [])
      .slice()
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))[0];
    const imgUrl = firstImg?.url || CONFIG.PLACEHOLDER_IMAGE;
    const catName = p.categories?.name || '—';

    return `
      <tr>
        <td><img class="img-cell" src="${escapeHtml(imgUrl)}" alt="" onerror="this.src='${CONFIG.PLACEHOLDER_IMAGE}'" /></td>
        <td>${escapeHtml(p.name)}</td>
        <td>${formatPrice(p.price)}</td>
        <td>${escapeHtml(catName)}</td>
        <td>${p.is_published ? '<span style="color:var(--success);font-weight:700;">منشور</span>' : '<span style="color:var(--text-muted);">مخفي</span>'}</td>
        <td>
          <div class="action-buttons">
            <a href="/admin/product-form.html?id=${p.id}" class="btn btn-sm btn-outline">تعديل</a>
            <button class="btn btn-sm btn-outline" data-toggle-publish="${p.id}" data-current="${p.is_published}">
              ${p.is_published ? 'إخفاء' : 'نشر'}
            </button>
            <button class="btn btn-sm btn-danger" data-delete="${p.id}" data-name="${escapeHtml(p.name)}">حذف</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  container.innerHTML = `
    <div class="table-wrapper">
      <table class="table">
        <thead>
          <tr>
            <th>صورة</th>
            <th>الاسم</th>
            <th>السعر</th>
            <th>الفئة</th>
            <th>الحالة</th>
            <th>إجراءات</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;

  // زر التبديل (نشر/إخفاء)
  container.addEventListener('click', async (e) => {
    const toggleBtn = e.target.closest('[data-toggle-publish]');
    if (toggleBtn) {
      const id = toggleBtn.dataset.togglePublish;
      const current = toggleBtn.dataset.current === 'true';
      toggleBtn.disabled = true;
      const { error } = await supabase
        .from('products')
        .update({ is_published: !current })
        .eq('id', id);
      if (error) {
        alert('فشل التحديث: ' + error.message);
        toggleBtn.disabled = false;
        return;
      }
      await loadProducts();
      return;
    }

    const delBtn = e.target.closest('[data-delete]');
    if (delBtn) {
      const id = delBtn.dataset.delete;
      const name = delBtn.dataset.name;
      if (!confirm(`حذف المنتج "${name}" نهائياً؟\nسيتم حذف صوره أيضاً ولا يمكن التراجع.`)) return;

      delBtn.disabled = true;
      delBtn.textContent = '...';
      try {
        await deleteProduct(id);
        await loadProducts();
      } catch (err) {
        alert('فشل الحذف: ' + (err.message || 'خطأ غير معروف'));
        delBtn.disabled = false;
        delBtn.textContent = 'حذف';
      }
    }
  });
}
