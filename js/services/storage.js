import { supabase } from '../supabase.js';
import { CONFIG } from '../config.js';

async function compressImage(file, maxDim = 1200, quality = 0.82) {
  if (!file || !file.type.startsWith('image/')) return file;
  if (file.size < 300 * 1024) return file;

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round(height * (maxDim / width));
          width = maxDim;
        } else {
          width = Math.round(width * (maxDim / height));
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob((blob) => {
        if (!blob) return resolve(file);
        const newName = (file.name || 'image').replace(/\.(png|webp|jpg|jpeg)$/i, '.jpg');
        try {
          resolve(new File([blob], newName, { type: 'image/jpeg' }));
        } catch {
          resolve(file);
        }
      }, 'image/jpeg', quality);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

export async function uploadProductImage(file, productId) {
  if (!file) throw new Error('لا يوجد ملف');
  if (!file.type.startsWith('image/')) throw new Error('الملف ليس صورة');

  const processed = await compressImage(file);

  if (processed.size > CONFIG.MAX_IMAGE_SIZE_BYTES) {
    throw new Error('حجم الصورة أكبر من 5MB');
  }

  const ext = (processed.name.split('.').pop() || 'jpg').toLowerCase();
  const allowed = ['jpg', 'jpeg', 'png', 'webp'];
  if (!allowed.includes(ext)) {
    throw new Error('نوع الصورة غير مسموح (jpg, png, webp فقط)');
  }

  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
  const path = `products/${productId}/${filename}`;

  const { error } = await supabase.storage
    .from(CONFIG.STORAGE_BUCKET)
    .upload(path, processed, { cacheControl: '3600', upsert: false });

  if (error) throw error;

  const { data } = supabase.storage
    .from(CONFIG.STORAGE_BUCKET)
    .getPublicUrl(path);

  return { path, url: data.publicUrl };
}

export async function deleteStorageFile(path) {
  if (!path) return;
  try {
    await supabase.storage.from(CONFIG.STORAGE_BUCKET).remove([path]);
  } catch (e) {
    console.warn('deleteStorageFile failed:', path, e);
  }
}
