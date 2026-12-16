import { requireAdmin, bindLogout } from './auth.js';
import { supabase } from '../supabase.js';
import { listCategories } from '../services/categories.js';
import { escapeHtml, qs, formatDate } from '../utils.js';

(async () => {
  const user = await requireAdmin();
  if (!user) return;
  bindLogout();

  const form = qs('#add-form');
  const nameInput = qs('#new-name');
  const errorBox = qs('#error-box');
  const successBox = qs('#success-box');
  const container = qs('#categories-container');

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.hidden = false;
    successBox.hidden = true;
    setTimeout(() => errorBox.hidden = true, 5000);
  }

  function showSuccess(msg) {
    successBox.textContent = msg;
    successBox.hidden = false;
    errorBox.hidden = true;
    setTimeout(() => successBox.hidden = true, 3000);
  }

  async function loadAndRender() {
    container.innerHTML = `<div class="spinner"></div>`;
    const [categories, productsResult] = await Promise.all([
      listCategories(),
      supabase.from('products').select('category_id')
    ]);

    const counts = {};
    (productsResult.data || []).forEach(p => {
      if (p.category_id) counts[p.category_id] = (counts[p.category_id] || 0) + 1;
    });

    if (categories.length === 0) {
      container.innerHTML = `
        <div class="admin-empty">
          <div class="icon">🗂️</div>
          <p>لا توجد فئات بعد</p>
        </div>
      `;
      return;
    }

    const rows = categories.map(c => `
      <tr>
        <td>${escapeHtml(c.name)}</td>
        <td>${counts[c.id] || 0}</td>
        <td>${formatDate(c.created_at)}</td>
        <td>
          <div class="action-buttons">
            <button class="btn btn-sm btn-outline" data-rename="${c.id}" data-current="${escapeHtml(c.name)}">تعديل</button>
            <button class="btn btn-sm btn-danger" data-delete="${c.id}" data-name="${escapeHtml(c.name)}" data-count="${counts[c.id] || 0}">حذف</button>
          </div>
        </td>
      </tr>
    `).join('');

    container.innerHTML = `
      <div class="table-wrapper">
        <table class="table">
          <thead>
            <tr>
              <th>الاسم</th>
              <th>عدد المنتجات</th>
              <th>تاريخ الإنشاء</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;

    container.addEventListener('click', handleAction);
  }

  async function handleAction(e) {
    const renameBtn = e.target.closest('[data-rename]');
    if (renameBtn) {
      const id = renameBtn.dataset.rename;
      const current = renameBtn.dataset.current;
      const newName = prompt('اسم الفئة الجديد:', current);
      if (!newName || newName.trim() === '' || newName === current) return;
      if (newName.length > 100) { showError('الاسم طويل جداً'); return; }
      const { error } = await supabase
        .from('categories')
        .update({ name: newName.trim() })
        .eq('id', id);
      if (error) {
        showError(error.message.includes('duplicate') ? 'هذا الاسم موجود بالفعل' : 'فشل التعديل: ' + error.message);
        return;
      }
      showSuccess('تم التعديل');
      await loadAndRender();
      return;
    }

    const delBtn = e.target.closest('[data-delete]');
    if (delBtn) {
      const id = delBtn.dataset.delete;
      const name = delBtn.dataset.name;
      const count = parseInt(delBtn.dataset.count, 10) || 0;

      let msg;
      if (count > 0) {
        msg = `الفئة "${name}" تحتوي على ${count} منتج.\nسيتم حذف الفئة وستبقى المنتجات لكن بدون فئة.\n\nهل تريد المتابعة؟`;
      } else {
        msg = `حذف الفئة "${name}"؟`;
      }

      if (!confirm(msg)) return;

      const { error } = await supabase.from('categories').delete().eq('id', id);
      if (error) {
        showError('فشل الحذف: ' + error.message);
        return;
      }
      showSuccess('تم الحذف');
      await loadAndRender();
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    if (!name) return;
    if (name.length > 100) { showError('الاسم طويل جداً'); return; }

    const { error } = await supabase.from('categories').insert({ name });
    if (error) {
      showError(error.message.includes('duplicate') ? 'هذا الاسم موجود بالفعل' : 'فشل الإضافة: ' + error.message);
      return;
    }
    nameInput.value = '';
    showSuccess('تمت الإضافة');
    await loadAndRender();
  });

  await loadAndRender();
})();
