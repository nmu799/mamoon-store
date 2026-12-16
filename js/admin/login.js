import { supabase } from '../supabase.js';
import { qs } from '../utils.js';

const form = qs('#login-form');
const errorBox = qs('#login-error');
const submitBtn = qs('#submit-btn');

// إذا كان المستخدم مسجلاً بالفعل وأدمن → اذهب للوحة
(async () => {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return;
  const { data } = await supabase
    .from('admin_users')
    .select('user_id')
    .eq('user_id', session.user.id)
    .maybeSingle();
  if (data) window.location.href = '/admin/index.html';
})();

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.hidden = false;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorBox.hidden = true;

  const email = qs('#email').value.trim();
  const password = qs('#password').value;

  if (!email || !password) {
    showError('يرجى إدخال البريد وكلمة المرور');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'جاري الدخول...';

  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      showError('بيانات الدخول غير صحيحة');
      submitBtn.disabled = false;
      submitBtn.textContent = 'دخول';
      return;
    }

    // تحقق من صلاحية الأدمن
    const { data: adminRow, error: adminError } = await supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', data.user.id)
      .maybeSingle();

    if (adminError || !adminRow) {
      await supabase.auth.signOut();
      showError('ليس لديك صلاحيات الأدمن');
      submitBtn.disabled = false;
      submitBtn.textContent = 'دخول';
      return;
    }

    window.location.href = '/admin/index.html';
  } catch (err) {
    console.error(err);
    showError('حدث خطأ غير متوقع');
    submitBtn.disabled = false;
    submitBtn.textContent = 'دخول';
  }
});
