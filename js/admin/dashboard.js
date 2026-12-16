import { requireAdmin, bindLogout } from './auth.js';
import { supabase } from '../supabase.js';
import { qs } from '../utils.js';

(async () => {
  const user = await requireAdmin();
  if (!user) return;
  bindLogout();

  try {
    const [prodCount, pubCount, catCount] = await Promise.all([
      supabase.from('products').select('*', { count: 'exact', head: true }),
      supabase.from('products').select('*', { count: 'exact', head: true }).eq('is_published', true),
      supabase.from('categories').select('*', { count: 'exact', head: true })
    ]);

    qs('#stat-products').textContent = prodCount.count ?? 0;
    qs('#stat-published').textContent = pubCount.count ?? 0;
    qs('#stat-categories').textContent = catCount.count ?? 0;
  } catch (err) {
    console.error(err);
  }
})();
