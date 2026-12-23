# سوق التشطيب

واجهة سوق لمواد التشطيب والأثاث ببغداد. موقع ثابت، بدون خطوة بناء.

الموقع: https://xhhh55.github.io/souq-tashteeb/

## وضعين
- `js/config.js` فارغ: نسخة عرض، والطلبات تبقى على جهاز الزائر.
- `js/config.js` بيه إعدادات Firebase: موقع حي بطلبات حقيقية ودخول بحساب Google.

## التشغيل الحي
1. مشروع Firebase بيه Firestore، ومن Authentication مفعّل Google و Anonymous.
2. من Authentication ثم Settings ثم Authorized domains ينضاف دومين الموقع.
3. تنشر `firestore.rules` بعد تبديل `OWNER_EMAIL` بإيميل صاحب السوق. لا ترفع الإيميل للمستودع.
4. تنحط إعدادات تطبيق الويب بـ `js/config.js`.

## تشغيل محلي

```bash
python3 -m http.server 8000
```
