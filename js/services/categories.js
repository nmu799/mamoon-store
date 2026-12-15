import { supabase } from '../supabase.js';

export async function listCategories() {
  const { data, error } = await supabase
    .from('categories')
    .select('id, name, created_at')
    .order('name', { ascending: true });
  if (error) {
    console.error('listCategories:', error);
    return [];
  }
  return data || [];
}

export async function getCategory(id) {
  const { data, error } = await supabase
    .from('categories')
    .select('id, name')
    .eq('id', id)
    .maybeSingle();
  if (error) {
    console.error('getCategory:', error);
    return null;
  }
  return data;
}
