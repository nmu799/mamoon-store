import { requireAdmin, bindLogout } from './auth.js';
import { supabase } from '../supabase.js';
import { getSettings, clearSettingsCache } from '../services/settings.js';
import { qs } from '../utils.js';

(async () => {
  const user = await requireAdmin();
  if (!user) return;
  bindLogout();

  const form = qs('#offer-form');
  const offerText = qs('#offer_text');
  const offerActive = qs('#offer_active');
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
  offerText.value = settings.offer_text || '';
  offerActive.checked = !!settings.offer_active;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = offerText.value.trim();
    const active = offerActive.checked;

    if (active && text.length === 0) {
      showError('لا يمكن تفعيل العرض بدون نص');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'جاري الحفظ...';

    const { error } = await supabase
      .from('store_settings')
      .update({ offer_text: text || null, offer_active: active })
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
