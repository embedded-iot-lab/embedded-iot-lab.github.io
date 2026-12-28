/* التطبيق والإصدار: التثبيت، والتحديث، ورمز QR */
window.AppInfo = (() => {
const VERSION = '2.4.0', SITE = 'https://embedded-iot-lab.github.io/drone-lab/', LINK = SITE + 'index.html', NEWS = ['محاكي ضوضاء الجايروسكوب والمرشحات الرقمية: خريطة الاهتزاز مع الخانق، وقياس التأخير، وتدريب على تشخيص الأعطال من الطيف', 'محرر مضامير السباق: صمّم مضمارك فوق بغداد القديمة، واختبره بالطيار الآلي، وتسابق عليه، وأرسله رابطًا يحمل زمن التحدي', 'سجل الطيران والبطاريات والصيانة: عمر كل بطارية ومقاومتها، ومواعيد الصيانة، وتقييم المخاطر، مع نسخة احتياطية وتقرير للطباعة', 'مخطط المهمة الجوية: ارسم مسارك على الخريطة، مع فحص المباني والبطارية والإشارة والسياج الجغرافي، وتصدير إلى QGroundControl', 'الصندوق الأسود في محاكي FPV: قياس استجابة الطائرة وضبط PID ومقارنة رحلتين', 'الحلقة الدوامية عند الهبوط السريع، مع درس للخروج منها', 'منحنى زمن الطيران والمدى مع السرعة، وفيه أفضل سرعة لتصميمك', 'جودة عرض تلقائية: تخفف الدقة والظلال على الأجهزة البطيئة، مع اختيار يدوي في محاكي الطيران ومحاكي FPV', 'سرعة الخانق في لوحة المفاتيح صارت ثابتة على كل الشاشات', 'منطقة طيران من بغداد القديمة بمخططها الحقيقي: القشلة وشارع المتنبي وجسر الشهداء والمستنصرية', 'الريح تؤثر فعلًا: ميل وتيار وحرارة وانجراف عند تجاوز قدرة الطائرة', 'محاكي المؤثرات: الريح والحرارة والتشويش على الاتصال وGPS والبوصلة والرؤية وتلف الشفرات، وكيف تتجاوزها', 'بناء طائرة FPV خطوة بخطوة، وتسعة دروس تدريب، وأربعة سباقات', 'محاكي كود متحكم الطيران: ثمانية دروس، ثم طيران بكودك'];
const $ = s => document.querySelector(s), here = location.href.startsWith(SITE), ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const isApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let ask = null, apk = null, fresh = '';
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; bind(); }); addEventListener('appinstalled', () => { ask = null; bind(); });
const ol = a => `<ol class="ins">${a.map(x => `<li>${x}</li>`).join('')}</ol>`;
const html = () => `<section class="band sky"><h1>التطبيق والإصدار</h1><p style="margin-top:12px">ثبّت المختبر على هاتفك أو حاسوبك. يعمل بملء الشاشة ودون إنترنت، ويتحدّث تلقائيًا مع كل تحديث للموقع.</p></section><section class="band"><div class="kp" id="aVer"></div><p class="cap" id="aMsg" role="status"></p><div class="row" id="aBtn"></div>
<div class="theory" style="margin-top:32px"><div><h2>هاتف أندرويد</h2>${ol(['افتح رابط الموقع في متصفح Chrome.', 'اضغط زر «تثبيت التطبيق» أعلاه، أو قائمة Chrome ثم «إضافة إلى الشاشة الرئيسية».', 'اختر «تثبيت»، فتظهر أيقونة المختبر مع بقية التطبيقات.'])}</div><div><h2>آيفون وآيباد</h2>${ol(['افتح رابط الموقع في متصفح Safari.', 'اضغط زر المشاركة.', 'اختر «إضافة إلى الشاشة الرئيسية» ثم «إضافة».'])}</div><div><h2>الحاسوب</h2>${ol(['افتح رابط الموقع في Chrome أو Edge.', 'اضغط أيقونة التثبيت في شريط العنوان.'])}</div></div>
<div class="theory" style="margin-top:32px"><div><h2>رمز QR لفتح المختبر</h2><img src="qr.svg" alt="رمز QR يفتح موقع مختبر الطائرات المسيّرة" width="220" height="220" style="background:#fff;border:1px solid var(--line);border-radius:10px;padding:10px;margin-top:12px;max-width:100%"><p class="cap"><a href="${LINK}"><bdi>embedded-iot-lab.github.io/drone-lab/index.html</bdi></a></p></div><div><h2>الأذونات المستعملة</h2><p style="margin-top:8px">الموقع الجغرافي فقط، وعند ضغطك «تشغيل GPS» في صفحة وحدة تحديد الموقع. لا يستعمل التطبيق الكاميرا أو الميكروفون، ولا ينشئ حسابًا، ولا يرسل إحداثياتك.</p></div><div><h2>جديد الإصدار ${VERSION}</h2><ol class="ins">${NEWS.map(x => `<li>${x}</li>`).join('')}</ol></div></div><p class="cap" style="margin-top:28px">© 2026 محمد حمزة خضر. جميع الحقوق محفوظة.</p></section>`;
function bind() {
  if (!$('#aVer')) return; const a = isApp();
  $('#aVer').innerHTML = Sims.kp([[VERSION, '', 'إصدار المختبر على هذا الجهاز'], [a ? 'مثبّت' : 'من المتصفح', '', 'طريقة الاستعمال'], [navigator.serviceWorker?.controller ? 'جاهز' : 'غير جاهز', '', 'العمل دون إنترنت']]).replace(/^<div class="kp">|<\/div>$/g, '');
  const b = []; if (ask) b.push('<button class="btn go" id="aIns">تثبيت التطبيق</button>'); if (apk?.code && !ios) b.push(`<a class="btn ${ask ? '' : 'go'}" href="${apk.file}" download>تنزيل ملف أندرويد APK ${apk.name}</a>`); if (!here && !a) b.push(`<a class="btn go" href="${LINK}#guide-app">فتح الموقع للتثبيت</a>`); if (here) b.push('<button class="btn" id="aUp">البحث عن تحديث</button><a class="btn" href="qr.svg" download="drone-lab-qr.svg">تنزيل رمز QR</a>');
  $('#aBtn').innerHTML = b.join(''); $('#aMsg').textContent = fresh || (a ? 'التطبيق مثبّت على هذا الجهاز.' : here ? '' : 'هذه نسخة المعاينة داخل Claude. التثبيت يتم من رابط الموقع.');
  if ($('#aIns')) $('#aIns').onclick = async () => { ask.prompt(); await ask.userChoice; ask = null; bind(); };
  if ($('#aUp')) $('#aUp').onclick = () => check(1);
}
const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
async function check(said) {
  if (!here) return;
  try { const j = await (await fetch('app.json?t=' + Date.now(), { cache: 'no-store' })).json(); apk = j.apk?.code ? j.apk : null; if (newer(j.version, VERSION)) { fresh = `يوجد إصدار أحدث: ${j.version}`; banner(j.version); } else fresh = said ? 'أنت تستعمل آخر إصدار.' : ''; } catch { fresh = said ? 'لا يوجد اتصال الآن. المختبر يعمل بالنسخة المحفوظة.' : ''; }
  bind();
}
function banner(v) {
  if ($('#upd')) return; const d = document.createElement('div'); d.id = 'upd'; d.setAttribute('role', 'status'); d.innerHTML = '<b></b><button class="btn go">تحديث الآن</button><button class="btn">لاحقًا</button>'; d.querySelector('b').textContent = `صدر تحديث ${v} للمختبر`; const q = d.querySelectorAll('button'); q[0].onclick = async () => { try { await (await navigator.serviceWorker.getRegistration())?.update(); } catch {} location.reload(); }; q[1].onclick = () => d.remove(); document.body.append(d);
}
if (here) { setTimeout(check, 2500); document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); }); }
return { html, bind, VERSION };
})();
