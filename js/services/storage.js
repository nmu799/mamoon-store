import { supabase } from '../supabase.js';
import { CONFIG } from '../config.js';

export async function uploadProductImage(file, productId) {
  if (!file) throw new Error('لا يوجد ملف');
  if (file.size > CONFIG.MAX_IMAGE_SIZE_BYTES) {
    throw new Error('حجم الصورة أكبر من 5MB');
  }
  if (!file.type.startsWith('image/')) {
    throw new Error('الملف ليس صورة');
  }

  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const allowed = ['jpg', 'jpeg', 'png', 'webp'];
  if (!allowed.includes(ext)) {
    throw new Error('نوع الصورة غير مسموح (jpg, png, webp فقط)');
  }

  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
  const path = `products/${productId}/${filename}`;

  const { error } = await supabase.storage
    .from(CONFIG.STORAGE_BUCKET)
    .upload(path, file, { cacheControl: '3600', upsert: false });
  if (error) throw error;

  const { data } = supabase.storage
    .from(CONFIG.STORAGE_BUCKET)
    .getPublicUrl(path);

  return { path, url: data.publicUrl };
}

export async function deleteStorageFile(path) {
  if (!path) return;
  const { error } = await supabase.storage
    .from(CONFIG.STORAGE_BUCKET)
    .remove([path]);
  if (error) {
    console.warn('deleteStorageFile failed:', path, error);
  }
}
