# متجر الأجهزة المنزلية

متجر إلكتروني عربي (RTL) مبني بـ **HTML + CSS + JavaScript خالص** — بدون build، بدون npm.

- الواجهة: ملفات ثابتة ترفع مباشرة
- البيانات: Supabase (PostgreSQL + Auth + Storage)
- الاستضافة: Netlify (دومين مجاني)

---

## 🚀 الإعداد الكامل (خطوة بخطوة)

### 1) إعداد Supabase

1. أنشئ مشروعاً على https://supabase.com (اختر منطقة قريبة — Frankfurt أو Singapore)
2. انتظر دقيقة حتى يجهز المشروع
3. افتح **SQL Editor** → **New query** → الصق **كامل** محتوى `supabase/schema.sql` → اضغط **Run**
   - يجب أن ترى "Success. No rows returned"
4. افتح **Storage** → تأكد من وجود bucket باسم `product-images` (Public)
5. أنشئ أول أدمن:
   - **Authentication → Users → Add user → Create new user**
   - البريد: بريدك الإلكتروني، كلمة المرور: كلمة قوية
   - ✅ **Auto Confirm User** (إن وُجد الخيار) — أو اضغط **Confirm email** يدوياً
   - انسخ **User UID** من العمود
   - ارجع لـ **SQL Editor** وشغّل:
     ```sql
     insert into public.admin_users (user_id) values ('ضع-UID-هنا');
     ```

### 2) ضع المفاتيح في `js/config.js`

من **Project Settings → API**، انسخ:
- `Project URL` → ضعه في `SUPABASE_URL`
- `anon public` → ضعه في `SUPABASE_ANON_KEY`

⚠️ **لا تستخدم** `service_role` في أي مكان في الواجهة.

### 3) ارفع المشروع إلى GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/USERNAME/REPO.git
git push -u origin main
