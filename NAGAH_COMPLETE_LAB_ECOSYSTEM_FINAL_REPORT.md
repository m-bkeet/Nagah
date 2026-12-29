# التقرير الهندسي النهائي لمنظومة معامل منصة النجاح الكاملة (Nagah Complete Lab Ecosystem)

**المشروع:** منصة النجاح للتدريب والاستشارات (Nagah Platform)  
**تاريخ التقرير:** 2026-12-25  
**نطاق التنفيذ:** توسيع البنية الحالية للمنصة دون إعادة بناء أو حذف وظائف قائمة، ودون المساس بسجلات الطلاب أو البيانات المالية التاريخية.

---

## 1. نظرة عامة تنفيذية على المنظومة المكتملة

تم تطوير المنظومة فوق المستودع الحالي لتجمع بين:
1. بوابة ويب وخادم Express/WebSocket/LAN محلي وسحابي موحّد (`server/`).
2. 4 تطبيقات سطح مكتب مستقلة لنظام Windows بـ Electron (`student`، `teacher`، `admin`، `accountant` — **تطبيق المحاسب** معزولاً تماماً عن أدوات المعمل وبمسمى **«محاسب»** في جميع واجهات المنظومة الجديدة).
3. تخزين محلي أولاً داخل مجلد `Nagah/` المتزامن فعلياً مع مسارات ودورات الطالب، ومحرك مزامنة آمن يرفض الكتابة فوق السجلات المالية/الدرجات المتعارضة (`409 Conflict`).
4. محرك تحديث تلقائي قابل للاستكمال (`HTTP Range` مع ملفات `.part` والتحقق من `SHA-256` والتراجع الآمن Rollback) مع مؤشر حلقي حول شعار المنصة.

---

## 2. خريطة المستودع والملفات المُضافة والمُعدّلة

### الخادم والمنطق الخلفي (`server/`)
- `/server/branchGatewayAndTestStore.ts` *(جديد)*: ملفات الأمان الديناميكية للفروع وتدوير المفاتيح، بوابة الأدمن البعيدة، حسابات الاختبار المؤقتة `TEST-*`، محرك فض التعارضات (`409`)، وأرشيف تسليمات المعمل.
- `/server/labAgentHub.ts` *(مُعدّل)*: عزل الفروع عبر `branchApiKey`، إدارة التطبيقات الأربعة `DesktopAppRole`، تتبع مراحل ونسب التحديث، وإصلاح التسلسل العودي لـ HMAC-SHA256 (`canonicalizeValue`) ليغطي جميع الحقول المتداخلة في `payload`.
- `/server/platformExtensionsRoutes.ts` *(مُعدّل)*: مسارات `/api/branches/provision`، `/api/branches/:id/rotate-key`، `/api/remote-gateway/session`، `/api/test-access`، `/api/sync/reconcile`، `/api/sync/conflicts`، `/api/lab/submissions`، و`/api/desktop/role-check`.
- `/server/routes.ts` *(مُعدّل)*: دعم دخول `TEST-*` المعزول في `/api/agent/student-login` دون تعديل قاعدة المتدربين الحقيقية.
- `/server/labWs.ts` *(مُعدّل)*: استعادة جولة الطالب عند إعادة الاتصال في NagahHoot، رصد النشاط المشبوه للمدرب فقط دون حذف نقاط، وتحليل الدروس الموثّق فقط بوسوم `lessonLabel`/`unitLabel`/`sourceLabel`.

### تطبيقات سطح المكتب وخطوط البناء (`windows-lab-agent/` و`.github/`)
- `/windows-lab-agent/package.json`
- `/windows-lab-agent/src/{main.cjs,preload.cjs,student-shell.html,commandExecutor.cjs,serviceWorker.cjs,updateManager.cjs,localWorkspaceManager.cjs,interactiveHelper.cjs}`
- `/windows-lab-agent/scripts/build-role-apps.mjs`
- `/.github/workflows/build-windows-apps.yml` و`/.github/workflows/build-lab-agent.yml`

### واجهات الويب والمكونات (`src/`)
- `/src/services/nagahLocalWorkspace.ts` و`/src/services/offlineSyncQueue.ts`
- `/src/components/LogoUpdateProgressRing.tsx`
- `/src/components/lab/{StudentFloatingButton.tsx,StudentPortfolioModal.tsx,TeacherLabCommandHubModal.tsx,LabAgentInstallerModal.tsx}`
- `/src/components/branches/BranchLabManagementPanel.tsx`
- `/src/components/{Header.tsx,FloatingTeachingToolsOverlay.tsx}`
- `/src/views/{LoginView.tsx,StudentKioskView.tsx}` و`/src/App.tsx`
- `/src/components/kahoot/{NagahHootSummaryCard.tsx,KahootStudio.tsx,NagahHootPlayerArena.tsx}`

---

## 3. نظام عزل الفروع الديناميكي ومفاتيح الربط (Branch Isolation & Pairing Key Rotation)

- يتيح مسار `POST /api/branches/provision` للأدمن تهيئة فرع جديد ديناميكياً وتوليد `branchId` و`branchApiKey` وهيكل مجلدات `Nagah/` دون تعديل كود مصدري.
- عند تفعيل `strictBranchKeyRequired` يتم رفض تسجيل أي جهاز معمل بمفتاح فرع خاطئ برمز `403`.
- تتيح `POST /api/branches/:id/rotate-key` تدوير مفتاح الفرع فوراً، كما يمنع `GET /api/lab-agents/overview` أي مدرب أو مستخدم فرعي من قراءة بيانات فرع آخر (`403 Forbidden`).

---

## 4. بوابة الإدارة عن بُعد المحصورة بالأدمن (Admin-Only Remote Branch Gateway)

- تقتصر مسارات `/api/remote-gateway/session` على دوري `super_admin` و`admin` فقط.
- أي محاولة من `trainer` أو `accountant` أو `student` تُرفض فوراً (`403 Forbidden`) وتُسجّل محاولة الوصول المرفوضة داخل سجل التدقيق `appendLabAudit`، بينما تُفتح الجلسات المعتمدة مع معرف نفق وتوقيت بدء وانتهاء.

---

## 5. أوضاع الاتصال الثلاثة للمعمل (Local Lab Only / Cloud Only / Dual Mode)

- تدعم سياسة الاتصال الموقّعة (`PUT /api/lab-agents/policy`) الأوضاع الثلاثة:
  - `local`: الاعتماد الكلي على الخادم المحلي داخل المعمل LAN.
  - `cloud`: الاتصال المباشر بالسحابة للأجهزة خارج شبكة المعمل.
  - `dual`: أولوية للشبكة المحلية LAN مع التحول التلقائي الآمن للسحابة عند الحاجة.

---

## 6. حسابات الاختبار المؤقتة المعزولة (`TEST-*` Sandbox Access)

- يصدر الأدمن أكواداً تبدأ بـ `TEST-` بصلاحية زمنية محددة من لوحة الفروع (`POST /api/test-access`).
- يقبل مسار `/api/agent/student-login` دخول كود `TEST-*` مع إرجاع `isSandboxTest: true` وتخطي تسجيل الحضور/النقاط في جداول الإنتاج، وعند الإلغاء (`DELETE /api/test-access/:idOrCode`) يُرفض الدخول فوراً (`403`).

---

## 7. ضبط الصلاحيات والأدوار الأربعة وتسمية «محاسب» المعزولة (Strict 4-Role RBAC)

- يتحقق الخادم عبر `GET /api/desktop/role-check?appRole=...` وتطبيقات Electron عبر `--role=student|teacher|admin|accountant` + `?appRole=` من عزل الجلسة حسب التطبيق:
  - **تطبيق المحاسب (`accountant`)**: معزول ضمن شاشات المالية والمقبوضات والمصروفات والتقارير، ولا يفتح أي أداة معمل أو تحكم أجهزة (`403` على `/api/lab-agents/:deviceId/commands`)، ومسمى **«محاسب»** صراحةً في الواجهات الجديدة والتنفيذيّة.
  - **تطبيق المدرب (`teacher`)**: أدوات التدريس، السبورة، والـ Teacher Lab Hub فقط.
  - **تطبيق الطالب (`student`)**: بيئة الكيوسك والتعلم وتسليم الأعمال فقط.
  - **تطبيق الإدارة (`admin`)**: التحكم الكامل، تهيئة الفروع، التحديثات، البوابة البعيدة، وحل التعارضات.

---

## 8. نظام التخزين المحلي أولاً ومجلد `Nagah/` («حفظ وتسليم إلى النجاح»)

- ينشئ كل من `localWorkspaceManager.cjs` (على نظام الملفات المحلي لتطبيق Windows) و`nagahLocalWorkspace.ts` (مع File System Access API وIndexedDB/localStorage بالمتصفح) هيكل المجلد الفعلي `Nagah/` مستنداً إلى بيانات الطالب والدورات والمجموعات الحقيقية من قاعدة البيانات:
  - `Courses/`, `Homeworks/`, `Materials/`, `Projects/`, `Submissions/`, `OfflineCache/`.
- يربط إجراء «حفظ وتسليم إلى النجاح» الملف بمساره المحلي وبصمة `SHA-256` ويرسله عبر `/api/lab/submissions`.

---

## 9. محرك المزامنة الآمن ومنع الكتابة فوق البيانات (Conflict-Safe Sync Engine)

- تعتمد `POST /api/sync/reconcile` على `idempotencyKey` وعلى مقارنة الحقول الحساسة لنفس `entityId`:
  - السجلات المالية (`payment` / `expense` / `payment_receipt`) والدرجات (`grade` / `exam`) والتسليمات (`submission` / `homework`) لا يُكتب فوقها صامتاً؛ بل تُعيد الحالة `409 Conflict` مع حفظ لقطتي السجل الأصلي والوارد.
- تتوفر واجهة وتفويض إداري صريح (`POST /api/sync/conflicts/:operationId/resolve`) للاختيار بين `keep_existing` أو `accept_incoming` أو `keep_both`.

---

## 10. إدارة الكوتة الموحدة واستثناء معامل LAN

- يسجل مسار `POST /api/lab/submissions` التسليمات الصادرة من المعمل (`origin: 'LAB' | 'LOCAL'`) محلياً دون استهلاك كوتة الرفع السحابي (`quota-usage.json`), بينما تقتصر متابعة الكوتة على العمليات السحابية الفعلية.

---

## 11. تطبيقات سطح المكتب الأربعة المعزولة لنظام Windows

- يدعم `windows-lab-agent/scripts/build-role-apps.mjs` بناء 4 حزم NSIS مستقلة بمعرفات `AppId` واختصارات ومخرجات متمايزة:
  1. `Nagah-Student-Companion-Setup-1.3.0.exe` (`com.nagah.student.companion`)
  2. `Nagah-Teacher-Companion-Setup-1.3.0.exe` (`com.nagah.teacher.companion`)
  3. `Nagah-Admin-Desktop-Setup-1.3.0.exe` (`com.nagah.admin.desktop`)
  4. `Nagah-Accountant-Desktop-Setup-1.3.0.exe` (`com.nagah.accountant.desktop`)

---

## 12. مُنفّذ الأوامر الموقّع بـ HMAC-SHA256 ومساعد الجلسة التفاعلية

- يتحقق `SignedCommandExecutor` في `commandExecutor.cjs` من صلاحية انتهاء الأمر (`expiresAt`)، ومن عدم تكرار الـ `nonce` (`used-nonces.json` لمكافحة Replay Attack)، ومن توقيع `HMAC-SHA256` باستخدام تسلسل JSON متكرر الترتيب (`canonicalizeValue`) يغطي الحمولة المتداخلة بالكامل.
- يوفّر `interactiveHelper.cjs` جسر أوامر الجلسة التفاعلية لسطح المكتب (إطلاق التطبيقات المعتمدة، توزيع الملفات، وإحداثيات التحكم عن بُعد على Windows).

---

## 13. محرك التحديث التلقائي القابل للاستكمال (Resumable HTTP Range + Rollback)

- يستخدم `LabUpdateManager` في `updateManager.cjs` ترويسة `Range: bytes=<offset>-` لاستكمال التنزيل إلى ملف `.part` المسنود بـ `download-progress.json`.
- يرفض التحديث تلقائياً عند غياب بصمة `SHA-256` أو عدم تطابقها (مع حذف الملف التالف)، ويُؤجّل التثبيت الصامت (`/S`) أثناء جلسة الطالب النشطة، ويحفظ نقطة تراجع `update-state.json` دون مساس بمجلد `Nagah/`.

---

## 14. حلقة تقدم التحديث الدائرية حول شعار المنصة (`LogoUpdateProgressRing`)

- مكون SVG دائري متجاوب حول الشعار في `Header.tsx`، `StudentKioskView.tsx`، كرة `FloatingTeachingToolsOverlay.tsx`، وكروت الأجهزة في `BranchLabManagementPanel.tsx` يعرض نسبة التنزيل ومراحل `downloading` / `verifying` / `installing` / `installed` / `failed`.

---

## 15. الزر العائم التفاعلي للطالب ومحفظة أعماله

- `StudentFloatingButton.tsx`: يبدأ دائماً عند فتح جلسة جديدة في الموضع الأصلي أعلى يمين الشاشة، قابل للسحب لتغيير الموضع مع تلميح واضح: **«اسحب الزر لتغيير مكانه — اضغط خمس مرات لإعادته لمكانه الأصلي»**، ويحوي إجراءات سريعة (فتح مجلد `Nagah/`، «حفظ وتسليم إلى النجاح»، رفع يد/مساعدة، العودة للمنصة، ومعرض الأعمال).
- `StudentPortfolioModal.tsx`: يعرض تسليمات الطالب ومحفظته وحالة المزامنة.

---

## 16. وضع قفل التركيز غير المدمر (`Focus Lock`) وعبارات التحفيز الدوارة

- يُظهر وضع التركيز في `StudentKioskView.tsx` طبقة **«انتظر وتابع الشرح»** بهوية الطالب ونجومه مع الحفاظ على بقاء ملفات وبرامج الطالب مفتوحة دون إغلاقها قسراً.
- تتبدل 4 عبارات تحفيزية عند شاشة دخول الطالب تلقائياً.

---

## 17. دمج مركز تحكم المدرب في أدوات التدريس العائمة الحالية

- أُضيف `TeacherLabCommandHubModal.tsx` كأداة (`lab_hub`: **المعمل 🖥️**) داخل `TOOLS_REGISTRY` في `FloatingTeachingToolsOverlay.tsx` مع **الحفاظ الكامل على جميع الأدوات السابقة** (القلم، السبورة، المؤقت، العجلة، الخ).
- يوفر بثاً حياً لشاشات الطلاب، قفل التركيز الفردي/الجماعي، وضع الامتحان، مسودة خطة الدرس، قائمة الأيدي المرفوعة، دفع الروابط والملفات، إطلاق البرامج، والتحكم التفاعلي عبر أوامر السيرفر الموقّعة.

---

## 18. لوحة إدارة معامل الفروع وحزم التثبيت للأدمن

- `LabAgentInstallerModal.tsx`: بوابة تنزيل بأربعة تبويبات للأدوار الأربعة مع عرض بصمة `SHA-256` وملاحظات SmartScreen الصريحة عند غياب شهادة EV.
- `BranchLabManagementPanel.tsx`: يشمل تهيئة فرع جديد ديناميكياً، تدوير المفاتيح، تبويب **بوابة الإدارة عن بُعد**، تبويب **حسابات الاختبار `TEST-*`**، تبويب **تعارضات المزامنة**، ومراقبة الأجهزة وحلقات التحديث.

---

## 19. تحسينات نجاح هوت: استعادة الجولة، مكافحة الغش، وتحليل الدروس

- **استعادة الجولة**: يحتفظ `handleNagahHootPlayerJoin` بسجل اللاعب ونقاطه وإجابته الحالية عند إعادة الاتصال مع شارة تأكيد في `NagahHootPlayerArena.tsx`.
- **مكافحة الغش غير المدمرة**: يرصد الخادم (`server/labWs.ts`) الإجابات الأقل من `350ms`، وتكرار تبديل الإجابة `>= 3` مرات، والسلاسل السريعة `< 500ms` ويرسلها **للمدرب فقط** للمراجعة (`nagahhoot:review_anomaly`) دون خصم نقاط تلقائي.
- **تحليل الدروس الموثّق فقط**: يجمع `computeLessonAnalytics` النتائج حصراً من الأسئلة التي تحمل وسوم `lessonLabel` أو `unitLabel` أو `sourceLabel` ويفصل الأسئلة غير الموسومة (`unlinkedQuestionCount`) دون تخمين أسماء دروس.

---

## 20. خطوط بناء GitHub Actions وتنبيه التوقيع الرقمي

- تم إعداد `/.github/workflows/build-windows-apps.yml` لبناء الحزم الأربعة على مشغّل `windows-latest` وتوليد ملفات `SHA-256` وبيان `nagah-apps-manifest.json`.
- نظراً لعدم ربط شهادة توقيع Authenticode EV تجارية مدفوعة بالمستودع، يتم وسم حزم التثبيت صراحةً بـ `unsigned-local-manifest` مع إظهار تنبيه Windows SmartScreen في واجهة الأدمن (`More info ← Run anyway`) والاعتماد على تحقق `SHA-256` الإلزامي.

---

## 21. نتائج الاختبارات الفعلية المنفذة داخل بيئة التشغيل

تم تنفيذ التحقق الفعلي داخل بيئة الخادم الحية (`Linux`, `Node v22`, `http://127.0.0.1:3000`):
1. **`compile_applet` (Vite + TypeScript Build)** و**`lint_applet`**: اجتياز كامل بعد التعديلات النهائية.
2. **`node windows-lab-agent/scripts/build-role-apps.mjs --role=all --dry-run`**: خرج بنجاح مع تأكيد مسارات ومخرجات الحزم الأربعة (`Exit 0`).
3. **اختبار التكامل الشامل (10/10 PASSED)**:
   - Manifest الأدوار الأربعة ومسمى «محاسب» (Pass).
   - عزل الصلاحيات `/api/desktop/role-check` ومنع تداخل الأدوار (Pass).
   - تهيئة فرع جديد، رفض مفتاح الفرع الخاطئ `403`، نجاح التسجيل بالمفتاح الصحيح، تدوير المفتاح، ومنع المحاسب/المدرب الأجنبي (Pass).
   - حصر بوابة الإدارة البعيدة بالأدمن وتوثيق الإغلاق (Pass).
   - إصدار كود `TEST-*`، دخول الكيوسك المعزول `isSandboxTest: true`، والرفض `403` بعد الإبطال الفوري (Pass).
   - محرك فض التعارضات `409 Conflict` على تضارب المبلغ المالي وحله صراحةً دون كتابة صامتة فوق الأصل (Pass).
   - تسجيل تسليمات المعمل LAN (`origin: 'LAB'`) دون زيادة استهلاك كوتة السحابة (Pass).
   - توقيع أوامر الخادم بـ `HMAC-SHA256` والتحقق من `SignedCommandExecutor`، حظر تكرار الـ `nonce`، ورفض التلاعب بالحمولة المتداخلة `payload.message` (Pass — وكشف هذا الاختبار وأصلح خللاً سابقاً في تسلسل الحقول المتداخلة).
   - استكمال تنزيل التحديث عبر خادم HTTP محلي يدعم `206 Partial Content / Range` والتحقق الإيجابي والسلبي من `SHA-256` (Pass).
   - استعادة جولة `NagahHoot`، رصد النشاط المشبوه `< 350ms` للمدرب فقط مع بقاء النقاط، وحساب `lessonAnalytics` من الأسئلة الموسومة فقط (Pass).

---

## 22. مصفوفة الحالة الصادقة لجميع المتطلبات

| المجال / المكون | الحالة الفعلية الصادقة | الملاحظة والتبرير الهندسي |
| :--- | :--- | :--- |
| البناء البرمجي (`Vite Build` + `Lint`) | **IMPLEMENTED & VERIFIED** | تم التحقق بالأداتين مع صفر أخطاء ترجمة. |
| عزل الفروع، التهيئة الديناميكية وتدوير المفاتيح | **IMPLEMENTED & VERIFIED** | مختبر عبر HTTP APIs الحية مع التحقق من حالات 200/403. |
| بوابة الإدارة البعيدة وحسابات `TEST-*` | **IMPLEMENTED & VERIFIED** | مختبر عبر HTTP APIs الحية (دخول معزول وإبطال فوري). |
| عزل الأدوار الأربعة ومسمى «محاسب» | **IMPLEMENTED & VERIFIED** | مختبر في `/api/desktop/role-check` وفي واجهات `LoginView` و`App.tsx`. |
| محرك فض التعارضات `409` واستثناء كوتة LAN | **IMPLEMENTED & VERIFIED** | مختبر برمجياً ضد الخادم الحي وملفات الحصص. |
| توقيع الأوامر `HMAC-SHA256` ومكافحة Replay | **IMPLEMENTED & VERIFIED** | مختبر بين `labAgentHub.ts` و`commandExecutor.cjs`. |
| محرك التحديث القابل للاستكمال `.part` و`SHA-256` | **IMPLEMENTED & VERIFIED** | مختبر على خادم HTTP Range محلي في بيئة Linux. |
| تحسينات `NagahHoot` (الاستعادة، مكافحة الغش، الدروس) | **IMPLEMENTED & VERIFIED** | مختبر عبر وحدات `server/labWs.ts` الحية. |
| حزمة بناء التطبيقات الأربعة (`--dry-run`) | **IMPLEMENTED & VERIFIED** | التحقق من إعدادات البناء للمخرجات الأربعة. |
| تطبيقات Electron الأربعة على Windows حقيقي (`.exe` NSIS + Tray + Interactive Win32 + SmartScreen + USB/LAN الفعلي) | **IMPLEMENTED — NOT VERIFIED ON REAL WINDOWS/LAN** | الحاوية تعمل على نظام `Linux` بدون واجهة Windows أو NSIS Compiler؛ يلزم تشغيل GitHub Actions (`windows-latest`) أو جهاز Windows فعلي لاختبار التثبيت والماوس/الكيبورد ومجلد `Nagah/` على نظام ويندوز. |
| التوقيع الرقمي التجاري (EV Code Signing) وبيانات Firestore السحابية الحية من هذا الخادم | **BLOCKED — EXTERNAL REQUIREMENT** | يتطلب شهادة Authenticode EV/OV مدفوعة من المستخدم للـ CI، ومتغيرات خدمة Firebase Admin / GitHub Token في بيئة الإنتاج. |

---

## 23. المتطلبات الخارجية والخطوات التشغيلية قبل النشر بالمعمل الحقيقي

1. تشغيل Workflow **`Build 4 Role-Isolated Windows Desktop Apps`** داخل GitHub Actions على `windows-latest` لإنتاج ملفات `.exe` الفعلية ونشر `nagah-apps-manifest.json` ببصمات `SHA-256` النهائية في GitHub Releases.
2. (اختياري لكنه موصى به) إضافة شهادة توقيع كود Windows (`CSC_LINK` و`CSC_KEY_PASSWORD`) كـ GitHub Secrets لإزالة تحذير Windows SmartScreen.
3. تثبيت حزمة كل دور على الجهاز المخصص له فقط، وإدخال `Device ID` + `Device Token` + `Branch API Key` عبر `Ctrl + Shift + Alt + M` في أجهزة المعمل.
4. ضبط عنوان الخادم المحلي داخل المعمل (`LAN URL`) في تبويب سياسة الاتصال وتحديد الوضع المناسب (`Dual` أو `Local`).

---

## 24. الخلاصة والتوصيات الهندسية

المنظومة الآن جاهزة برمجياً وموثّقة باختبارات تكامل فعلية لجميع مسارات العزل الأمني، والمزامنة غير المدمرة للبيانات المالية والطلابية، والتحكم في المعامل، والتحديث التلقائي، وتحسينات `NagahHoot`. تبقى الخطوة التشغيلية النهائية خارج بيئة Linux هي تشغيل مسار البناء على Windows (`windows-latest`) وتجربة التثبيت والتشغيل الميداني على أجهزة معمل Windows الفعلية مع مراجعة استهلاك Firestore في بيئة الإنتاج عند الربط السحابي الكامل.
