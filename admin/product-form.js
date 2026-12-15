import { requireAdmin, bindLogout } from './auth.js';
import { supabase } from '../supabase.js';
import { CONFIG } from '../config.js';
import { uploadProductImage, deleteStorageFile } from '../services/storage.js';
import { getProduct } from '../services/products.js';
import { listCategories } from '../services/categories.js';
import { escapeHtml, getQueryParam, qs } from '../utils.js';

(async () => {
  const user = await requireAdmin();
  if (!user) return;
  bindLogout();

  const editId = getQueryParam('id');
  const isEdit = !!editId;

  // الحالة
  let pendingId = isEdit ? editId : crypto.randomUUID();
  let existingImages = [];
  let newImages = [];
  let removedExistingIds = [];

  const form = qs('#product-form');
  const formTitle = qs('#form-title');
  const errorBox = qs('#form-error');
  const successBox = qs('#form-success');
  const submitBtn = qs('#submit-btn');
  const imagesPreview = qs('#images-preview');
  const imageInput = qs('#image-input');
  const descInput = qs('#description');
  const descCount = qs('#desc-count');
  const categorySelect = qs('#category_id');

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.hidden = false;
    successBox.hidden = true;
    errorBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function showSuccess(msg) {
    successBox.textContent = msg;
    successBox.hidden = false;
    errorBox.hidden = true;
  }

  function updateDescCount() {
    descCount.textContent = descInput.value.length;
  }

  function renderImages() {
    const remainingExisting = existingImages.filter(i => !removedExistingIds.includes(i.id));
    const total = remainingExisting.length + newImages.length;

    const html = [];

    remainingExisting.forEach(img => {
      html.push(`
        <div class="image-preview-item" data-existing-id="${img.id}">
          <img src="${escapeHtml(img.url)}" alt="" />
          <button type="button" class="remove-btn" data-remove-existing="${img.id}">×</button>
        </div>
      `);
    });

    newImages.forEach(img => {
      html.push(`
        <div class="image-preview-item" data-temp-id="${img.tempId}">
          <img src="${escapeHtml(img.url)}" alt="" />
          <button type="button" class="remove-btn" data-remove-new="${img.tempId}">×</button>
        </div>
      `);
    });

    imagesPreview.innerHTML = html.join('');

    // تعطيل زر الإضافة عند بلوغ الحد الأقصى
    const label = imageInput.closest('label');
    if (total >= CONFIG.MAX_IMAGES_PER_PRODUCT) {
      if (label) {
        label.style.opacity = '0.5';
        label.style.pointerEvents = 'none';
      }
      imageInput.disabled = true;
    } else {
      if (label) {
        label.style.opacity = '';
        label.style.pointerEvents = '';
      }
      imageInput.disabled = false;
    }
  }

  descInput.addEventListener('input', updateDescCount);

  // إزالة صور (click على ×)
  imagesPreview.addEventListener('click', async (e) => {
    const existingBtn = e.target.closest('[data-remove-existing]');
    if (existingBtn) {
      const id = existingBtn.dataset.removeExisting;
      removedExistingIds.push(id);
      renderImages();
      return;
    }

    const newBtn = e.target.closest('[data-remove-new]');
    if (newBtn) {
      const tempId = newBtn.dataset.removeNew;
      const img = newImages.find(i => i.tempId === tempId);
      if (!img) return;
      newImages = newImages.filter(i => i.tempId !== tempId);
      renderImages();
      deleteStorageFile(img.storage_path).catch(console.warn);
    }
  });

  // رفع صور جديدة
  imageInput.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remainingExisting = existingImages.filter(i => !removedExistingIds.includes(i.id));
    const currentTotal = remainingExisting.length + newImages.length;
    const available = CONFIG.MAX_IMAGES_PER_PRODUCT - currentTotal;

    if (available <= 0) {
      showError(`الحد الأقصى ${CONFIG.MAX_IMAGES_PER_PRODUCT} صور`);
      imageInput.value = '';
      return;
    }

    const filesToUpload = files.slice(0, available);
    if (files.length > available) {
      showError(`يمكنك إضافة ${available} صور فقط — تم تجاهل ${files.length - available}`);
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'جاري رفع الصور...';

    for (const file of filesToUpload) {
      try {
        if (file.size > CONFIG.MAX_IMAGE_SIZE_BYTES) {
          showError(`"${file.name}" أكبر من 5MB — تم تجاهلها`);
          continue;
        }
        if (!file.type.startsWith('image/')) {
          showError(`"${file.name}" ليس صورة — تم تجاهلها`);
          continue;
        }
        const result = await uploadProductImage(file, pendingId);
        newImages.push({
          tempId: crypto.randomUUID(),
          url: result.url,
          storage_path: result.path
        });
        renderImages();
      } catch (err) {
        console.error('Upload failed:', err);
        showError(`فشل رفع "${file.name}": ${err.message || 'خطأ'}`);
      }
    }

    submitBtn.disabled = false;
    submitBtn.textContent = 'حفظ';
    imageInput.value = '';
  });

  // تحميل الفئات
  async function loadCategories() {
    const categories = await listCategories();
    categorySelect.innerHTML = '<option value="">بدون فئة</option>' +
      categories.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
  }

  // تحميل بيانات المنتج (عند التعديل)
  async function loadProduct() {
    if (!isEdit) return;
    formTitle.textContent = 'تعديل منتج';

    const product = await getProduct(editId);
    if (!product) {
      showError('المنتج غير موجود');
      setTimeout(() => window.location.href = '/admin/products.html', 2000);
      return;
    }

    qs('#name').value = product.name || '';
    descInput.value = product.description || '';
    qs('#price').value = product.price ?? '';
    qs('#old_price').value = product.old_price ?? '';
    qs('#warranty').checked = !!product.warranty;
    qs('#is_published').checked = product.is_published !== false;

    if (product.category_id) {
      categorySelect.value = product.category_id;
    }

    existingImages = (product.product_images || []).map(img => ({
      id: img.id,
      url: img.url,
      storage_path: img.storage_path,
      position: img.position ?? 0
    }));

    updateDescCount();
    renderImages();
  }

  // حفظ
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = qs('#name').value.trim();
    const description = descInput.value.trim();
    const price = parseFloat(qs('#price').value);
    const oldPriceRaw = qs('#old_price').value.trim();
    const oldPrice = oldPriceRaw === '' ? null : parseFloat(oldPriceRaw);
    const categoryId = categorySelect.value || null;
    const warranty = qs('#warranty').checked;
    const isPublished = qs('#is_published').checked;

    if (!name) { showError('اسم المنتج مطلوب'); return; }
    if (name.length > 200) { showError('اسم المنتج أكثر من 200 حرف'); return; }
    if (description.length > CONFIG.MAX_DESCRIPTION_LENGTH) { showError('التفاصيل أكثر من 1000 حرف'); return; }
    if (isNaN(price) || price < 0) { showError('السعر غير صالح'); return; }
    if (oldPrice !== null && (isNaN(oldPrice) || oldPrice < 0)) { showError('السعر السابق غير صالح'); return; }
    if (oldPrice !== null && oldPrice <= price) { showError('السعر السابق يجب أن يكون أكبر من السعر الحالي'); return; }

    submitBtn.disabled = true;
    submitBtn.textContent = 'جاري الحفظ...';

    try {
      const payload = {
        name,
        description: description || null,
        price,
        old_price: oldPrice,
        category_id: categoryId,
        warranty,
        is_published: isPublished
      };

      let savedId;
      if (isEdit) {
        const { error } = await supabase.from('products').update(payload).eq('id', editId);
        if (error) throw error;
        savedId = editId;
      } else {
        const { error } = await supabase.from('products').insert({ id: pendingId, ...payload });
        if (error) throw error;
        savedId = pendingId;
      }

      // حذف الصور القديمة المُزالة
      for (const id of removedExistingIds) {
        const img = existingImages.find(i => i.id === id);
        if (!img) continue;
        await deleteStorageFile(img.storage_path);
        await supabase.from('product_images').delete().eq('id', id);
      }

      // إضافة الصور الجديدة
      if (newImages.length > 0) {
        const remainingExisting = existingImages.filter(i => !removedExistingIds.includes(i.id));
        const basePos = remainingExisting.length;

        const rows = newImages.map((img, idx) => ({
          product_id: savedId,
          url: img.url,
          storage_path: img.storage_path,
          position: basePos + idx
        }));

        const { error } = await supabase.from('product_images').insert(rows);
        if (error) {
          console.warn('Failed to insert new images:', error);
          showError('تم حفظ المنتج، لكن فشل حفظ بيانات بعض الصور');
        }
      }

      showSuccess('تم الحفظ بنجاح — جاري التحويل...');
      setTimeout(() => window.location.href = '/admin/products.html', 800);
    } catch (err) {
      console.error(err);
      showError(err.message || 'فشل الحفظ');
      submitBtn.disabled = false;
      submitBtn.textContent = 'حفظ';
    }
  });

  // التهيئة
  await loadCategories();
  await loadProduct();
  updateDescCount();
  renderImages();
})();
