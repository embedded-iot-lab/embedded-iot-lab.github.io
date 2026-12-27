# قناتا التحديث | Update channels

1. كل تعديل يُجرى داخل `beta/` ويُنشر هناك أولاً. تصل النسخة التجريبية إلى حساب المطوّر الذي اختارها من صفحة «الإصدار والتحديثات».
2. جذر المستودع هو النسخة المستقرة التي يفتحها جميع المستخدمين. لا يُعدَّل مباشرة.
3. عندما يوافق صاحب المنصة: `python3 tools/promote.py` ينقل `beta/` إلى الجذر، ثم يُنشر.
4. قبل كل نشر: `python3 tools/check.py`، ويرفض النشر إذا عُدّلت النسخة المستقرة مباشرة.

Rules for changes in `beta/`:
- Both copies share one browser storage (localStorage, IndexedDB, the `hall-engine` cache). Never raise the version of an existing IndexedDB database or change the shape of stored data in a way the stable copy cannot read: use a new name instead.
- A retrained `.bin` of the same size needs a new file name, because the engine cache knows files by name and size.
- Google sign-in is registered for `/account.html` only: `redirect_uri` is always that address, in both copies. The answer is finished there and the account is shared.
- The sw.js cache name keeps the form `hallsite-…` in both copies; the file renames it by itself under `beta/`.
- `boot.js` keeps the records of each account apart: IndexedDB names starting with `hall-` and the localStorage keys listed in `D` get a suffix for every account but the first. A new localStorage key that holds personal data must match that list; keys for settings must not. Never open a personal store from a worker.
- `vault.js` encrypts the student records when the user turns it on: the databases in `DBS` and the localStorage keys in `KEYS`. Values there must be plain data (no Blob, no CryptoKey). It never deletes an original before the encrypted copy was read back and compared.
