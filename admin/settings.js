import { requireAdmin, bindLogout } from './auth.js';
import { supabase } from '../supabase.js';
import { getSettings, clearSettingsCache } from '../services/settings.js';
import { qs } from '../utils.js';

(async () => {
  const user = await requireAdmin();
  if (!user) return;
  bindLogout();

  const form = qs('#settings-form');
  const submitBtn = qs('#submit-btn');
  const errorBox = qs('#error-box');
  const successBox = qs('#success-box');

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

  // تحميل القيم الحالية
  const settings = await getSettings(true);
  qs('#store_name').value = settings.store_name || '';
  qs('#whatsapp_number').value = settings.whatsapp_number || '';
  qs('#facebook_url').value = settings.facebook_url || '';
  qs('#instagram_url').value = settings.instagram_url || '';

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const storeName = qs('#store_name').value.trim();
    const whatsapp = qs('#whatsapp_number').value.trim();
    const facebook = qs('#facebook_url').value.trim();
    const instagram = qs('#instagram_url').value.trim();

    if (!storeName) { showError('اسم المتجر مطلوب'); return; }
    if (whatsapp && !/^\d{10,15}$/.test(whatsapp)) {
      showError('رقم واتساب يجب أن يكون 10-15 رقماً بدون + أو مسافات');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'جاري الحفظ...';

    const { error } = await supabase
      .from('store_settings')
      .update({
        store_name: storeName,
        whatsapp_number: whatsapp || null,
        facebook_url: facebook || null,
        instagram_url: instagram || null
      })
      .eq('id', 1);

    submitBtn.disabled = false;
    submitBtn.textContent = 'حفظ';

    if (error) {
      showError('فشل الحفظ: ' + error.message);
      return;
    }

    clearSettingsCache();
    showSuccess('تم الحفظ بنجاح');
  });
})();
