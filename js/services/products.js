import { supabase } from '../supabase.js';
import { CONFIG } from '../config.js';

const SELECT_WITH_IMAGES = `
  id, name, description, price, old_price,
  category_id, warranty, is_published, created_at,
  product_images ( id, url, storage_path, position ),
  categories ( id, name )
`;

function normalizeProduct(row) {
  const images = (row.product_images || [])
    .slice()
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  return { ...row, product_images: images, categories: row.categories || null };
}

export async function listPublishedProducts({ categoryId = null, limit = 200 } = {}) {
  let query = supabase
    .from('products')
    .select(SELECT_WITH_IMAGES)
    .eq('is_published', true)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (categoryId) query = query.eq('category_id', categoryId);
  const { data, error } = await query;
  if (error) {
    console.error('listPublishedProducts:', error);
    return [];
  }
  return (data || []).map(normalizeProduct);
}

export async function getProduct(id) {
  const { data, error } = await supabase
    .from('products')
    .select(SELECT_WITH_IMAGES)
    .eq('id', id)
    .maybeSingle();
  if (error) {
    console.error('getProduct:', error);
    return null;
  }
  return data ? normalizeProduct(data) : null;
}

export async function searchProducts(rawQuery) {
  const q = String(rawQuery || '').trim();
  if (!q) return [];

  // بحث بكلمات متعددة: كل كلمة يجب أن تظهر في الاسم
  const terms = q.split(/\s+/).filter(Boolean);
  let query = supabase
    .from('products')
    .select(SELECT_WITH_IMAGES)
    .eq('is_published', true)
    .order('created_at', { ascending: false })
    .limit(100);

  for (const term of terms) {
    query = query.ilike('name', `%${term}%`);
  }

  const { data, error } = await query;
  if (error) {
    console.error('searchProducts:', error);
    return [];
  }
  return (data || []).map(normalizeProduct);
}

export async function deleteProduct(productId) {
  // 1) احذف الصور من Storage أولاً
  const { data: images } = await supabase
    .from('product_images')
    .select('storage_path')
    .eq('product_id', productId);

  if (images && images.length > 0) {
    const paths = images.map(i => i.storage_path).filter(Boolean);
    if (paths.length > 0) {
      const { error: storageError } = await supabase.storage
        .from(CONFIG.STORAGE_BUCKET)
        .remove(paths);
      if (storageError) {
        console.warn('فشل حذف بعض الصور من Storage:', storageError);
      }
    }
  }

  // 2) احذف المنتج (cascade يحذف product_images)
  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', productId);
  if (error) throw error;
}
