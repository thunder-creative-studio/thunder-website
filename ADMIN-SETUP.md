# لوحة الأدمن — الحالة

- مشروع Supabase اتعمل واتربط (`config.js` متظبط).
- الجداول وقواعد الحماية والـ Concepts الحالية اتضافوا.
- **الباقي عليك:** اعمل User من Authentication > Users > Add user (Auto Confirm)، واقفل "Allow new users to sign up".
- بعدين اتأكد إن إيميلك متضاف لجدول admins، وادخل على `/admin.html`.

لإضافة أدمن تاني: اعمله User وبعدين في SQL Editor:
`insert into public.admins (email) values ('email@example.com');`
