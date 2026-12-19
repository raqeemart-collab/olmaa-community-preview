# مجتمع علماء ومبدعون معاصرون

الموقع متعدد الصفحات بهوية كحلية وذهبية، واتجاه عربي RTL. واجهات العضوية والإرسال والإدارة موصولة برمجيًا بمشروع Firebase:

- Project ID: `olmaa-community`
- Authentication: Email/Password
- مجموعات Firestore: `users`, `articles`, `applications`, `scientists`, `initiatives`, `events`, `partners`, `socialAccounts`, `ads`, `siteSettings`, `visionContent`, `supportRequests`.

## خريطة الربط

| الصفحة | مجموعة Firestore |
|---|---|
| العلماء والمبدعون | `scientists` |
| المقالات | `articles` |
| التطبيقات | `applications` |
| المبادرات | `initiatives` |
| الفعاليات | `events` |
| شركاء المعرفة | `partners` |
| التواصل الاجتماعي | `socialAccounts` |
| الإعلانات | `ads` |
| الرؤية والرسالة | `visionContent` |
| إعدادات الموقع والإمساكية | `siteSettings` |
| طلبات الدعم والرعاية | `supportRequests` |
| العضويات والأدوار | `users` |

هذه مجموعات مستقلة داخل قاعدة Firestore واحدة، وليست قواعد بيانات منفصلة لكل صفحة. تنشأ المجموعة عند إضافة أول سجل إليها.

## ما يفعله الموقع

1. تسجيل العضو يستخدم Firebase Authentication، ثم ينشئ ملفًا في `users/{uid}` بدور `member`.
2. المقالات تحفظ في `articles` بحالة `pending`.
3. التطبيقات تحفظ في `applications` بحالة `pending`.
4. صفحات المقالات والتطبيقات والعلماء تستعلم عن السجلات المنشورة فقط.
5. طلبات الرعاية تحفظ في `supportRequests` ولا يقرأها إلا المدير.
6. لوحة التحكم تتحقق من `users/{uid}.role == admin`.
7. صفحة الرؤية لا تعرض المسودات؛ تعرض السجلات المنشورة فقط.

## متطلبات تفعيل Firebase الفعلي

يحتوي `js/firebase-live.js` على إعداد Firebase Web العام للمشروع. هذا الإعداد ليس مفتاح Service Account ولا يمنح صلاحية إدارة.

قبل اعتبار التسجيل والحفظ اختبارات حية ناجحة، تحقق من Firebase Console للمشروع `olmaa-community` من:
1. إنشاء قاعدة Cloud Firestore الافتراضية.
2. تفعيل Authentication provider: Email/Password.
3. نشر قواعد `firestore.rules`.
4. إنشاء حساب مدير من صفحة العضوية، ثم تعديل وثيقته يدويًا في `users/{uid}` وجعل `role` مساويًا `admin`. لا توجد كلمة مرور إدارية داخل الواجهة.
5. اختبار تسجيل عضو، إرسال مقال، إرسال تطبيق، ثم مراجعة المقال والتطبيق من لوحة التحكم.

المستودع يحتوي كود الربط والقواعد المقترحة؛ وجود الكود لا يثبت وحده أن خدمات Firestore وAuthentication فُعّلت في Firebase Console.

## النشر إلى Firebase Hosting

بعد توفر صلاحية Firebase CLI وتأكيد إعداد الخدمات:

```bash
npm install
npx firebase login
npx firebase deploy --only hosting,firestore:rules --project olmaa-community
```

رابط GitHub Pages الحالي هو معاينة مستقلة، ولا يربط الدومين `olmaa.org`. يُربط الدومين بعد اختبار Firebase Hosting واعتماد النسخة.

## الأمان

- لا تضع Service Account JSON أو مفاتيح خاصة في ملفات الواجهة.
- دور الإدارة يُمنح من Firebase Console، ولا يُتاح من نموذج العضوية العام.
- المقالات والتطبيقات لا تظهر للعامة قبل اعتمادها.
- لا تنشر كلمة المؤسس أو اسمًا وصفةً منسوبة لشخصية قبل موافقة أصحاب الشأن.
