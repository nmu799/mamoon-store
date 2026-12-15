import { supabase } from '../supabase.js';

const CACHE_TTL_MS = 60 * 1000;
let cachedSettings = null;
let cachedAt = 0;

export async function getSettings(forceRefresh = false) {
  if (!forceRefresh && cachedSettings && (Date.now() - cachedAt) < CACHE_TTL_MS) {
    return cachedSettings;
  }
  const { data, error } = await supabase
    .from('store_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();
  if (error) {
    console.error('getSettings:', error);
    return {
      store_name: 'المتجر',
      whatsapp_number: null,
      facebook_url: null,
      instagram_url: null,
      offer_text: null,
      offer_active: false
    };
  }
  cachedSettings = data || {
    store_name: 'المتجر',
    whatsapp_number: null,
    facebook_url: null,
    instagram_url: null,
    offer_text: null,
    offer_active: false
  };
  cachedAt = Date.now();
  return cachedSettings;
}

export function clearSettingsCache() {
  cachedSettings = null;
  cachedAt = 0;
}
