import type { BilingualQuestionPair } from '../utils/bilingualExamTranslator';
import { PREBAKED_SEC2_BILINGUAL } from './prebakedSec2Bilingual';

/**
 * Pre-baked MOE Curriculum Bilingual Question Bank covering:
 * - Grade 4, Grade 5, Grade 6, Prep 1, Prep 3 Curriculum Banks
 * - All Stored Final Exams (Grade 5, Grade 6, Prep 1, Pre-course Diagnostic, Homework Scan)
 * - Arabic-track Lobby Curriculum Packs (Arabic -> English translations too!)
 * Zero runtime AI calls required!
 */
export const PREBAKED_CURRICULUM_BILINGUAL: Record<string, Partial<BilingualQuestionPair> & {
  questionTextAr?: string;
  questionTextEn?: string;
  optionsAr?: string[];
  optionsEn?: string[];
  correctAnswerAr?: string;
  correctAnswerEn?: string;
  explanationAr?: string;
  explanationEn?: string;
}> = {
  ...PREBAKED_SEC2_BILINGUAL,

  // =========================================================================
  // STORED DB DIAGNOSTIC & HOMEWORK QUESTIONS (Arabic -> English)
  // =========================================================================
  'q-pre-ict4-01': {
    questionTextAr: 'يستخدم علماء الآثار جهاز ............ للبحث عن المعادن والأجسام المعدنية المدفونة تحت الأرض.',
    questionTextEn: 'Archaeologists use a ............ device to search for metals and metallic objects buried underground.',
    optionsAr: ['مقياس المغناطيسية (Magnetometer)', 'نظام تحديد المواقع العالمي (GPS)', 'الرادار المخترق للأرض (GPR)', 'الطابعة ثلاثية الأبعاد'],
    optionsEn: ['Magnetometer', 'Global Positioning System (GPS)', 'Ground Penetrating Radar (GPR)', '3D Printer'],
    correctAnswerAr: 'مقياس المغناطيسية (Magnetometer)',
    correctAnswerEn: 'Magnetometer',
    explanationAr: 'مقياس المغناطيسية (Magnetometer) يقيس المجال المغناطيسي للكشف عن المعادن والعملات المدفونة تحت سطح الأرض.',
    explanationEn: 'A Magnetometer measures magnetic fields to locate buried metals and coins underground.'
  },
  'q-pre-ict4-02': {
    questionTextAr: 'تعتبر ............ هي بمثابة العقل المتحكم في جهاز الكمبيوتر وتقوم بمعالجة كافة البيانات والتعليمات.',
    questionTextEn: 'The ............ acts as the controlling brain of the computer and processes all data and instructions.',
    optionsAr: ['وحدة المعالجة المركزية (CPU)', 'لوحة المفاتيح (Keyboard)', 'الشاشة (Monitor)', 'السماعات (Speakers)'],
    optionsEn: ['Central Processing Unit (CPU)', 'Keyboard', 'Monitor', 'Speakers'],
    correctAnswerAr: 'وحدة المعالجة المركزية (CPU)',
    correctAnswerEn: 'Central Processing Unit (CPU)',
    explanationAr: 'وحدة المعالجة المركزية (CPU) تعالج البيانات وتنفذ الأوامر داخل جهاز الكمبيوتر.',
    explanationEn: 'The Central Processing Unit (CPU) processes data and executes instructions inside the computer.'
  },
  'q-pre-ict4-03': {
    questionTextAr: 'نظام تحديد المواقع العالمي (GPS) يعتمد على الاتصال المباشر بـ ............ لتحديد الأماكن بدقة فائقة.',
    questionTextEn: 'The Global Positioning System (GPS) relies on direct communication with ............ to pinpoint locations accurately.',
    optionsAr: ['الأقمار الصناعية (Satellites)', 'جهاز الراوتر المنزلي', 'أبراج الكهرباء', 'الماسح الضوئي'],
    optionsEn: ['Satellites', 'Home Router', 'Power Towers', 'Scanner'],
    correctAnswerAr: 'الأقمار الصناعية (Satellites)',
    correctAnswerEn: 'Satellites',
    explanationAr: 'يعتمد نظام GPS على شبكة الأقمار الصناعية لحساب الموقع الجغرافي بدقة.',
    explanationEn: 'GPS relies on a network of satellites to calculate geographic coordinates accurately.'
  },
  'q-pre-ict4-04': {
    questionTextAr: 'أي من البرامج التالية يُستخدم في إعداد وتقديم العروض التقديمية وتصميم الشرائح والمؤثرات البصرية؟',
    questionTextEn: 'Which of the following programs is used to prepare presentations, design slides, and add visual effects?',
    optionsAr: ['Microsoft PowerPoint', 'Microsoft Excel', 'آلة حاسبة Calculator', 'مفكرة النصوص Notepad'],
    optionsEn: ['Microsoft PowerPoint', 'Microsoft Excel', 'Calculator', 'Notepad'],
    correctAnswerAr: 'Microsoft PowerPoint',
    correctAnswerEn: 'Microsoft PowerPoint',
    explanationAr: 'برنامج Microsoft PowerPoint هو الأداة المخصصة لإنشاء الشرائح والعروض التقديمية التفاعلية.',
    explanationEn: 'Microsoft PowerPoint is designed for creating slide decks and visual presentations.'
  },
  'q-pre-ict4-05': {
    questionTextAr: 'أي من الأجهزة التالية يُعتبر من أجهزة الإخراج (Output Unit) في الكمبيوتر؟',
    questionTextEn: 'Which of the following devices is considered an Output Unit in a computer?',
    optionsAr: ['مكبرات الصوت (Speakers)', 'الفأرة (Mouse)', 'لوحة المفاتيح (Keyboard)', 'الماسح الضوئي (Scanner)'],
    optionsEn: ['Speakers', 'Mouse', 'Keyboard', 'Scanner'],
    correctAnswerAr: 'مكبرات الصوت (Speakers)',
    correctAnswerEn: 'Speakers',
    explanationAr: 'مكبرات الصوت (Speakers) وحدة إخراج لأنها تُخرج الصوت من الكمبيوتر إلى المستخدم.',
    explanationEn: 'Speakers are an output unit because they deliver audio output from the computer to the user.'
  },
  'q-pre-ict4-06': {
    questionTextAr: 'تتكون كلمة المرور القوية والآمنة من 8 خانات على الأقل وتجمع بين حروف وأرقام ورموز خاصة.',
    questionTextEn: 'A strong and secure password consists of at least 8 characters and combines letters, numbers, and special symbols.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'صح',
    correctAnswerEn: 'True',
    explanationAr: 'صواب: كلمة المرور القوية لا تقل عن 8 خانات وتضم أحرفاً كبيرة وصغيرة وأرقاماً ورموزاً خاصة.',
    explanationEn: 'True: A strong password has at least 8 characters mixing uppercase/lowercase letters, digits, and symbols.'
  },
  'q-pre-ict4-07': {
    questionTextAr: 'التنمر عبر الإنترنت (Cyberbullying) ونشر الشائعات سلوك مقبول ومسموح به في شبكات التواصل.',
    questionTextEn: 'Cyberbullying and spreading rumors online are acceptable and permitted behaviors on social networks.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'خطأ',
    correctAnswerEn: 'False',
    explanationAr: 'خطأ: التنمر الإلكتروني ونشر الشائعات سلوك مؤذٍ ومرفوض أخلاقياً وقانونياً.',
    explanationEn: 'False: Cyberbullying and spreading rumors are harmful, unethical, and unacceptable online behaviors.'
  },
  'q-pre-ict4-08': {
    questionTextAr: 'عند مواجهة تجمد الشاشة أو عدم استجابة أحد البرامج، يمكن استخدام اختصار (Ctrl + Alt + Delete).',
    questionTextEn: 'When facing a frozen screen or an unresponsive program, you can use the shortcut (Ctrl + Alt + Delete).',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'صح',
    correctAnswerEn: 'True',
    explanationAr: 'صواب: الاختصار (Ctrl + Alt + Delete) يتيح فتح مدير المهام لإغلاق البرنامج المتوقف عن الاستجابة.',
    explanationEn: 'True: Pressing (Ctrl + Alt + Delete) opens Task Manager options to close unresponsive applications.'
  },
  'q-pre-ict4-09': {
    questionTextAr: 'للبحث بدقة عن جملة محددة بالنص في محركات البحث مثل Google، نضع الجملة بين: ............',
    questionTextEn: 'To search accurately for an exact phrase in search engines like Google, we place the phrase inside: ............',
    optionsAr: ['علامتي تنصيص " "', 'أقواس مربعة [ ]', 'علامة النجمة * *', 'إشارة الجمع +'],
    optionsEn: ['Quotation marks " "', 'Square brackets [ ]', 'Asterisks * *', 'Plus sign +'],
    correctAnswerAr: 'علامتي تنصيص " "',
    correctAnswerEn: 'Quotation marks " "',
    explanationAr: 'وضع الجملة بين علامتي تنصيص " " يوجّه محرك البحث للعثور على نفس العبارة بالضبط.',
    explanationEn: 'Enclosing a phrase in quotation marks " " instructs the search engine to match the exact phrase.'
  },
  'q-pre-ict4-10': {
    questionTextAr: 'يجب استئذان صاحب المنشور أو الصورة وتوثيق المصدر قبل استخدامها تقديراً لحقوق الملكية الفكرية.',
    questionTextEn: 'You must ask permission from the owner of a post or image and cite the source before using it to respect intellectual property.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'صح',
    correctAnswerEn: 'True',
    explanationAr: 'صواب: احترام حقوق الملكية الفكرية يتطلب الاستئذان وذكر المصدر أو المالك الأصلي.',
    explanationEn: 'True: Respecting copyright and intellectual property requires asking permission and crediting the author.'
  },
  'q-pre-ict4-fill-1': {
    questionTextAr: 'يعتمد نظام ........... على الأقمار الصناعية لتحديد الأماكن والمواقع بدقة.',
    questionTextEn: 'The ........... system relies on satellites to pinpoint places and locations accurately.',
    optionsAr: ['GPS', 'وحدة المعالجة المركزية', 'الماسح الضوئي', 'بنك المعرفة المصري'],
    optionsEn: ['GPS', 'Central Processing Unit (CPU)', 'Scanner', 'Egyptian Knowledge Bank (EKB)'],
    correctAnswerAr: 'GPS',
    correctAnswerEn: 'GPS',
    explanationAr: 'نظام تحديد المواقع العالمي (GPS) يستخدم الأقمار الصناعية لتحديد الإحداثيات والخرائط بدقة.',
    explanationEn: 'GPS (Global Positioning System) uses satellites to determine exact geographic locations.'
  },
  'q-pre-ict4-fill-2': {
    questionTextAr: 'تقوم ........... بمعالجة البيانات وإخراج المعلومات داخل الكمبيوتر.',
    questionTextEn: 'The ........... processes data and outputs information inside the computer.',
    optionsAr: ['GPS', 'وحدة المعالجة المركزية', 'الماسح الضوئي', 'بنك المعرفة المصري'],
    optionsEn: ['GPS', 'Central Processing Unit (CPU)', 'Scanner', 'Egyptian Knowledge Bank (EKB)'],
    correctAnswerAr: 'وحدة المعالجة المركزية',
    correctAnswerEn: 'Central Processing Unit (CPU)',
    explanationAr: 'وحدة المعالجة المركزية (CPU) هي عقل الكمبيوتر الذي يعالج البيانات ويحوّلها لمعلومات مفيدة.',
    explanationEn: 'The CPU acts as the brain of the computer that processes raw data into useful information.'
  },
  'q-pre-ict4-fill-3': {
    questionTextAr: 'يُستخدم ........... لإدخال الصور والمستندات الورقية إلى الكمبيوتر.',
    questionTextEn: 'A ........... is used to input printed photos and paper documents into the computer.',
    optionsAr: ['GPS', 'وحدة المعالجة المركزية', 'الماسح الضوئي', 'بنك المعرفة المصري'],
    optionsEn: ['GPS', 'Central Processing Unit (CPU)', 'Scanner', 'Egyptian Knowledge Bank (EKB)'],
    correctAnswerAr: 'الماسح الضوئي',
    correctAnswerEn: 'Scanner',
    explanationAr: 'الماسح الضوئي (Scanner) وحدة إدخال تحوّل الورق والصور إلى ملفات رقمية داخل الجهاز.',
    explanationEn: 'A Scanner converts printed images and paper documents into digital files on the computer.'
  },
  'q-pre-ict4-fill-4': {
    questionTextAr: 'يُعتبر ........... من المصادر المصرية الموثوقة والمجانية للطلاب.',
    questionTextEn: 'The ........... is considered one of Egypt’s trusted and free online sources for students.',
    optionsAr: ['GPS', 'وحدة المعالجة المركزية', 'الماسح الضوئي', 'بنك المعرفة المصري'],
    optionsEn: ['GPS', 'Central Processing Unit (CPU)', 'Scanner', 'Egyptian Knowledge Bank (EKB)'],
    correctAnswerAr: 'بنك المعرفة المصري',
    correctAnswerEn: 'Egyptian Knowledge Bank (EKB)',
    explanationAr: 'بنك المعرفة المصري (EKB) مكتبة رقمية وطنية مجانية ومعتمدة توفر مصادر علمية موثوقة.',
    explanationEn: 'The Egyptian Knowledge Bank (EKB) is Egypt’s official free digital library of verified educational resources.'
  },
  'q-1787446743699-0-m40': {
    questionTextAr: 'يتم استخدام حرف ........ داخل دائرة وهو الرمز الدولي لحماية حقوق النشر.',
    questionTextEn: 'The letter ........ inside a circle is used as the international symbol for copyright protection.',
    optionsAr: ['A', 'B', 'C', 'D'],
    optionsEn: ['A', 'B', 'C', 'D'],
    correctAnswerAr: 'C',
    correctAnswerEn: 'C',
    explanationAr: 'رمز حقوق النشر الدولي هو الحرف © (C داخل دائرة) ويشير إلى أن العمل محمي بحقوق الطبع والنشر.',
    explanationEn: 'The international copyright symbol is © (the letter C inside a circle).'
  },
  'q-1787446743699-1-0ij': {
    questionTextAr: '..... هي بوابة تستخدم لتوصيل جهاز الكمبيوتر بالإنترنت.',
    questionTextEn: 'A ..... is a gateway used to connect a computer to the Internet.',
    optionsAr: ['word', 'الراوتر', 'بنك المعرفة المصري', 'لوحة المفاتيح'],
    optionsEn: ['Word', 'Router', 'Egyptian Knowledge Bank', 'Keyboard'],
    correctAnswerAr: 'الراوتر',
    correctAnswerEn: 'Router',
    explanationAr: 'الراوتر (Router) جهاز توجيه يعمل كبوابة لربط أجهزة الكمبيوتر والهواتف بشبكة الإنترنت.',
    explanationEn: 'A Router acts as a gateway that connects computers and devices to the Internet.'
  },
  'q-1787446743699-2-rg3': {
    questionTextAr: '........ وحدة قياس لعدد الدورات التي تنفذها وحدة المعالجة المركزية في الثانية.',
    questionTextEn: '........ is a unit of measurement for the number of cycles executed by the CPU per second.',
    optionsAr: ['ميجابايت في الثانية', 'جيجا هرتز', 'بايت', 'كيلوبايت'],
    optionsEn: ['Megabits per second (Mbps)', 'Gigahertz (GHz)', 'Byte', 'Kilobyte'],
    correctAnswerAr: 'جيجا هرتز',
    correctAnswerEn: 'Gigahertz (GHz)',
    explanationAr: 'تُقاس دورات وسرعة وحدة المعالجة المركزية بالهرتز ومضاعفاته مثل الجيجاهرتز (GHz).',
    explanationEn: 'CPU clock cycles per second are measured in Hertz, typically Gigahertz (GHz).'
  },
  'q-1787446743699-3-van': {
    questionTextAr: 'لحل مشكلة بطء التحميل.............',
    questionTextEn: 'To solve the slow download problem .............',
    optionsAr: ['أعد تشغيل الكمبيوتر والراوتر', 'حذف برنامج word', 'تحديث النظام', 'إيقاف تشغيل الشاشة'],
    optionsEn: ['Restart the computer and the router', 'Delete Word', 'Update the OS', 'Turn off the monitor'],
    correctAnswerAr: 'أعد تشغيل الكمبيوتر والراوتر',
    correctAnswerEn: 'Restart the computer and the router',
    explanationAr: 'أول خطوة عملية لحل بطء التحميل والاتصال هي إعادة تشغيل جهاز الكمبيوتر والراوتر والتحقق من سرعة الإنترنت.',
    explanationEn: 'Restarting the computer and router is the primary troubleshooting step for slow downloads.'
  },
  'q-1787446743699-4-v64': {
    questionTextAr: 'يستخدم ............. لمشاركة المعلومات عبر شبكة مغلقة، وهو أكثر أماناً.',
    questionTextEn: 'An ............. is used to share information over a closed network and is more secure.',
    optionsAr: ['الإنترنت', 'الإنترانت', 'الويب', 'وسائل التواصل الاجتماعي'],
    optionsEn: ['Internet', 'Intranet', 'World Wide Web', 'Social Media'],
    correctAnswerAr: 'الإنترانت',
    correctAnswerEn: 'Intranet',
    explanationAr: 'الإنترانت (Intranet) شبكة خاصة مغلقة تقتصر على مؤسسة أو مدرسة واحدة لذلك فهي أكثر أماناً.',
    explanationEn: 'An Intranet is a private closed network restricted to an organization, making it more secure.'
  },
  'q-1787446743699-5-ppk': {
    questionTextAr: 'WWW هو اختصار لـ world wide web.',
    questionTextEn: 'WWW is the abbreviation for World Wide Web.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'صح',
    correctAnswerEn: 'True',
    explanationAr: 'صواب: WWW اختصار للشبكة العنكبوتية العالمية (World Wide Web).',
    explanationEn: 'True: WWW stands for World Wide Web.'
  },
  'q-1787446743699-6-pyf': {
    questionTextAr: 'مواقع التسوق المزيفة ترسل لك العناصر الصحيحة التي قمت بشرائها.',
    questionTextEn: 'Fake shopping websites send you the real items you purchased.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'خطأ',
    correctAnswerEn: 'False',
    explanationAr: 'خطأ: المواقع المزيفة تهدف للاحتيال وسرقة البيانات أو الأموال ولا ترسل منتجات حقيقية.',
    explanationEn: 'False: Scam shopping sites aim to steal money or data and do not deliver legitimate items.'
  },
  'q-1787446743699-7-22x': {
    questionTextAr: 'واحدة من المشكلات الشائعة التي تواجهها عند استخدام الكمبيوتر والإنترنت هي بطء التحميل.',
    questionTextEn: 'One of the common problems you face when using a computer and the Internet is slow downloads.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'صح',
    correctAnswerEn: 'True',
    explanationAr: 'صواب: بطء التحميل من أكثر أعطال الاتصال شيوعاً عند ضعف الشبكة أو امتلاء الذاكرة المؤقتة.',
    explanationEn: 'True: Slow downloads are a common issue caused by weak connections or network congestion.'
  },
  'q-1787446743699-8-xpd': {
    questionTextAr: 'يمكننا ترتيب المعلومات أبجدياً في برنامج Excel باستخدام خاصية Sort.',
    questionTextEn: 'We can arrange information alphabetically in Excel using the Sort feature.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'صح',
    correctAnswerEn: 'True',
    explanationAr: 'صواب: أداة Sort في Excel ترتب البيانات نصياً أو رقمياً تصاعدياً أو تنازلياً.',
    explanationEn: 'True: The Sort tool in Microsoft Excel orders text or numeric data alphabetically or numerically.'
  },
  'q-1787446743699-9-n8l': {
    questionTextAr: 'مواقع الجوائز والمكافآت تقدم عروضاً مالية كبيرة وجوائز غير حقيقية.',
    questionTextEn: 'Scareware and fake prize websites offer large cash deals and unreal rewards.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'صح',
    correctAnswerEn: 'True',
    explanationAr: 'صواب: مواقع الجوائز الوهمية تستخدم الإغراءات المادية الكاذبة لخداع المستخدمين وسرقة بياناتهم.',
    explanationEn: 'True: Fake reward websites lure users with unreal prizes to steal personal information.'
  },
  'q-1787446743699-10-7gz': {
    questionTextAr: 'البايت هو وحدة قياس مساحة ............ بجهاز الكمبيوتر.',
    questionTextEn: 'The Byte is a unit of measurement for ............ space on a computer.',
    optionsAr: ['التخزين', 'المخترقون', 'Excel', 'Word', 'نظر'],
    optionsEn: ['Storage', 'Hackers', 'Excel', 'Word', 'View'],
    correctAnswerAr: 'التخزين',
    correctAnswerEn: 'Storage',
    explanationAr: 'البايت (Byte) وحدة لقياس سعة التخزين والبيانات الرقمية ويساوي 8 بت.',
    explanationEn: 'A Byte (8 bits) measures digital storage space and file sizes on a computer.'
  },
  'q-1787446743699-11-8lm': {
    questionTextAr: 'يستخدم برنامج ................ لكتابة التقارير.',
    questionTextEn: 'The ................ program is used for writing reports.',
    optionsAr: ['التخزين', 'المخترقون', 'Excel', 'Word', 'نظر'],
    optionsEn: ['Storage', 'Hackers', 'Excel', 'Word', 'View'],
    correctAnswerAr: 'Word',
    correctAnswerEn: 'Word',
    explanationAr: 'برنامج Microsoft Word مخصص لتحرير النصوص وكتابة التقارير والمستندات.',
    explanationEn: 'Microsoft Word is a word processor used for typing reports and documents.'
  },
  'q-1787446743699-12-9c7': {
    questionTextAr: 'يستخدم ................ الإنترنت لاقتحام أنظمة الكمبيوتر وسرقة المعلومات.',
    questionTextEn: '................ use the Internet to break into computer systems and steal information.',
    optionsAr: ['التخزين', 'المخترقون', 'Excel', 'Word', 'نظر'],
    optionsEn: ['Storage', 'Hackers', 'Excel', 'Word', 'View'],
    correctAnswerAr: 'المخترقون',
    correctAnswerEn: 'Hackers',
    explanationAr: 'المخترقون (Hackers) يستغلون ثغرات الشبكة لاقتحام الأجهزة وسرقة البيانات الشخصية.',
    explanationEn: 'Hackers exploit security vulnerabilities over the Internet to steal personal data.'
  },
  'q-1787446743699-13-khg': {
    questionTextAr: 'تستند الآراء إلى وجهة ............ الشخص وخبراته.',
    questionTextEn: 'Opinions are based on a person’s point of ............ and personal experiences.',
    optionsAr: ['التخزين', 'المخترقون', 'Excel', 'Word', 'نظر'],
    optionsEn: ['Storage', 'Hackers', 'Excel', 'Word', 'View'],
    correctAnswerAr: 'نظر',
    correctAnswerEn: 'View',
    explanationAr: 'الرأي يعبر عن وجهة نظر الشخص ومشاعره وتجاربه ولا يُعد بالضرورة حقيقة ثابتة.',
    explanationEn: 'An opinion reflects a personal point of view and experiences rather than proven fact.'
  },
  'q-1787446743699-14-jvs': {
    questionTextAr: 'يستخدم برنامج ................ لعمل الجداول الحسابية.',
    questionTextEn: 'The ................ program is used to create spreadsheets.',
    optionsAr: ['التخزين', 'المخترقون', 'Excel', 'Word', 'نظر'],
    optionsEn: ['Storage', 'Hackers', 'Excel', 'Word', 'View'],
    correctAnswerAr: 'Excel',
    correctAnswerEn: 'Excel',
    explanationAr: 'برنامج Microsoft Excel هو برنامج الجداول الحسابية وإجراء العمليات الرياضية تلقائياً.',
    explanationEn: 'Microsoft Excel is spreadsheet software used for organizing tables and calculations.'
  },
  'q-1787446743699-15-k02': {
    questionTextAr: '1 جيجابايت تساوي:',
    questionTextEn: '1 Gigabyte (GB) equals:',
    optionsAr: ['1024 ميجابايت', '1000 بايت', '1024 كيلوبايت', '8 بت'],
    optionsEn: ['1,024 Megabytes (MB)', '1,000 Bytes', '1,024 Kilobytes (KB)', '8 bits'],
    correctAnswerAr: '1024 ميجابايت',
    correctAnswerEn: '1,024 Megabytes (MB)',
    explanationAr: 'كل وحدة تخزين أكبر تساوي 1024 من الوحدة الأصغر مباشرة؛ لذا 1 جيجابايت = 1024 ميجابايت.',
    explanationEn: '1 Gigabyte equals 1,024 Megabytes (MB).'
  },
  'q-1787446743699-16-2lq': {
    questionTextAr: 'سلك إيثرنت (Ethernet):',
    questionTextEn: 'Ethernet Cable:',
    optionsAr: ['هو سلك يربط جهاز الكمبيوتر بجهاز التوجيه (الراوتر)', 'هي خدمة الإنترنت التي تقدمها الشركات المصرية', 'تساعد المكفوفين على القراءة', 'إدخال الصور والرسوم للكمبيوتر'],
    optionsEn: ['A cable that connects the computer to the router', 'Internet service provided by Egyptian companies', 'Helps blind people read', 'Inputs photos and drawings into the computer'],
    correctAnswerAr: 'هو سلك يربط جهاز الكمبيوتر بجهاز التوجيه (الراوتر)',
    correctAnswerEn: 'A cable that connects the computer to the router',
    explanationAr: 'كابل Ethernet يربط جهاز الكمبيوتر بالراوتر لاتصال شبكي أسرع وأكثر استقراراً من الواي فاي.',
    explanationEn: 'An Ethernet cable physically links a computer to a router for a fast, stable connection.'
  },
  'q-1787446743699-17-1qr': {
    questionTextAr: 'مزود خدمة الإنترنت (ISP):',
    questionTextEn: 'Internet Service Provider (ISP):',
    optionsAr: ['هي خدمة الإنترنت التي تقدمها الشركات للمستخدمين', 'إدخال الصور والرسوم للكمبيوتر', 'تساعد المكفوفين على القراءة', 'وحدة قياس سرعة المعالج'],
    optionsEn: ['Internet service provided by companies to users', 'Inputs photos and drawings into the computer', 'Helps blind people read', 'Unit for measuring CPU speed'],
    correctAnswerAr: 'هي خدمة الإنترنت التي تقدمها الشركات للمستخدمين',
    correctAnswerEn: 'Internet service provided by companies to users',
    explanationAr: 'مزود خدمة الإنترنت (ISP) هي الشركات التي تتيح للمستخدمين الاشتراك والوصول لشبكة الإنترنت.',
    explanationEn: 'An ISP (Internet Service Provider) is a company that supplies Internet access to customers.'
  },
  'q-1787446743699-18-blv': {
    questionTextAr: 'طريقة برايل (Braille):',
    questionTextEn: 'Braille system:',
    optionsAr: ['تساعد المكفوفين على القراءة', 'إدخال الصور والرسوم للكمبيوتر', 'سلك لربط الأجهزة', 'برنامج للجداول الحسابية'],
    optionsEn: ['Helps blind people read', 'Inputs photos and drawings into the computer', 'A cable to link devices', 'Spreadsheet software'],
    correctAnswerAr: 'تساعد المكفوفين على القراءة',
    correctAnswerEn: 'Helps blind people read',
    explanationAr: 'طريقة برايل من التكنولوجيا المساعدة التي تمكّن المكفوفين وضعاف البصر من القراءة عن طريق اللمس.',
    explanationEn: 'Braille is an assistive technology system of raised dots that helps blind people read by touch.'
  },
  'q-1787446743699-19-e3v': {
    questionTextAr: 'الماسح الضوئي (Scanner):',
    questionTextEn: 'Scanner:',
    optionsAr: ['إدخال الصور والرسوم للكمبيوتر', 'تساعد المكفوفين على القراءة', 'خدمة تزويد الإنترنت', 'وحدة تخزين للبيانات'],
    optionsEn: ['Inputs photos and drawings into the computer', 'Helps blind people read', 'Internet service provider', 'Data storage unit'],
    correctAnswerAr: 'إدخال الصور والرسوم للكمبيوتر',
    correctAnswerEn: 'Inputs photos and drawings into the computer',
    explanationAr: 'الماسح الضوئي (Scanner) وحدة إدخال تحوّل الصور والمستندات الورقية إلى ملفات رقمية داخل الكمبيوتر.',
    explanationEn: 'A Scanner is an input device that scans printed photos and drawings into digital files.'
  },
  'q-hw-ict4-01': {
    questionTextAr: 'أي من الأجهزة التالية يُستخدم لمسح المستندات والصور الورقية وإدخالها للكمبيوتر؟',
    questionTextEn: 'Which of the following devices is used to scan paper documents and photos into the computer?',
    optionsAr: ['الماسح الضوئي (Scanner)', 'الطابعة (Printer)', 'الشاشة (Monitor)', 'السماعات'],
    optionsEn: ['Scanner', 'Printer', 'Monitor', 'Speakers'],
    correctAnswerAr: 'الماسح الضوئي (Scanner)',
    correctAnswerEn: 'Scanner',
    explanationAr: 'الماسح الضوئي (Scanner) يحوّل المستندات الورقية والصور إلى ملفات رقمية.',
    explanationEn: 'A Scanner is an input device that digitizes paper documents and printed pictures.'
  },
  'q-hw-ict4-02': {
    questionTextAr: 'يساعد برنامج Microsoft Excel في تنظيم البيانات وإنشاء الجداول الحسابية والرسوم البيانية.',
    questionTextEn: 'Microsoft Excel helps organize data and create spreadsheets and charts.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'صح',
    correctAnswerEn: 'True',
    explanationAr: 'صواب: Microsoft Excel هو البرنامج المخصص للجداول الحسابية والعمليات الرياضية والرسوم البيانية.',
    explanationEn: 'True: Microsoft Excel specializes in spreadsheets, mathematical formulas, and data charts.'
  },
  'q-hw-ict4-03': {
    questionTextAr: 'تُقاس سرعة معالج الحاسوب بوحدة: ............',
    questionTextEn: 'Computer processor speed is measured in: ............',
    optionsAr: ['الجيجاهرتز (GHz)', 'الكيلوجرام', 'المتر', 'اللتر'],
    optionsEn: ['Gigahertz (GHz)', 'Kilogram', 'Meter', 'Liter'],
    correctAnswerAr: 'الجيجاهرتز (GHz)',
    correctAnswerEn: 'Gigahertz (GHz)',
    explanationAr: 'يُقاس تردد وسرعة وحدة المعالجة المركزية بالهرتز ومضاعفاته كالجيجاهرتز (GHz).',
    explanationEn: 'CPU clock speed is measured in Hertz and Gigahertz (GHz).'
  },
  'q-hw-ict4-04': {
    questionTextAr: 'يجب عدم مشاركة كلمة المرور الخاصة بك أو معلوماتك الشخصية مع أي شخص غريب على الإنترنت.',
    questionTextEn: 'You should not share your password or personal information with any stranger on the Internet.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'صح',
    correctAnswerEn: 'True',
    explanationAr: 'صواب: الحفاظ على سرية كلمات المرور والبيانات الشخصية يحمي حساباتك من الاختراق والانتحال.',
    explanationEn: 'True: Keeping passwords and personal details private protects your accounts from hacking.'
  },
  'q-hw-ict4-05': {
    questionTextAr: 'لتحريك المؤشر وتحديد العناصر والنقر على الأيقونات في واجهة الكمبيوتر نستخدم: ............',
    questionTextEn: 'To move the pointer, select items, and click icons on the computer interface, we use the: ............',
    optionsAr: ['الفأرة (Mouse)', 'الطابعة', 'الراوتر', 'الكاميرا'],
    optionsEn: ['Mouse', 'Printer', 'Router', 'Camera'],
    correctAnswerAr: 'الفأرة (Mouse)',
    correctAnswerEn: 'Mouse',
    explanationAr: 'الفأرة (Mouse) هي وحدة الإدخال والإشارة الأساسية للتحكم في العناصر على الشاشة.',
    explanationEn: 'The Mouse is the main pointing input device for clicking and selecting items on screen.'
  },

  // =========================================================================
  // ARABIC CURRICULUM LOBBY PACKS (p6-q*, p45-q*, prep-q*) -> English added
  // =========================================================================
  'p6-q1': {
    questionTextAr: 'أي من أجهزة الشبكة التالية يقوم بإرسال البيانات إلى جهاز محدد فقط داخل الشبكة لتقليل الازدحام؟',
    questionTextEn: 'Which network device sends data only to a specific target device on the network to reduce congestion?',
    optionsAr: ['المحول (Switch)', 'المودم (Modem)', 'الموجّه (Router)', 'كابل الإيثرنت (Ethernet)'],
    optionsEn: ['Switch', 'Modem', 'Router', 'Ethernet Cable'],
    correctAnswerAr: 'المحول (Switch)',
    correctAnswerEn: 'Switch',
    explanationAr: 'المحوّل (Switch) جهاز ذكي يوجّه البيانات للجهاز المستهدف فقط، ما يقلل الازدحام داخل الشبكة.',
    explanationEn: 'A Switch intelligently forwards data frames only to the intended destination device.'
  },
  'p6-q2': {
    questionTextAr: 'يربط جهاز ........... شبكة الكمبيوتر المحلية (LAN) بشبكة الإنترنت العالمية عبر مزود الخدمة (ISP).',
    questionTextEn: 'A ........... connects the local area network (LAN) to the global Internet via the ISP.',
    optionsAr: ['المودم (Modem)', 'الشاشة (Monitor)', 'الطابعة (Printer)', 'الماسح الضوئي (Scanner)'],
    optionsEn: ['Modem', 'Monitor', 'Printer', 'Scanner'],
    correctAnswerAr: 'المودم (Modem)',
    correctAnswerEn: 'Modem',
    explanationAr: 'يحوّل المودم إشارة مزوّد الخدمة (ISP) إلى بيانات رقمية تفهمها أجهزة الشبكة المحلية.',
    explanationEn: 'A Modem converts signals from your ISP into digital data usable by local network devices.'
  },
  'p6-q3': {
    questionTextAr: 'تتطلب المصادقة متعددة العوامل (MFA) طريقتين على الأقل لتأكيد هوية المستخدم وحماية حسابه من الاختراق.',
    questionTextEn: 'Multi-Factor Authentication (MFA) requires at least two ways to verify your identity and protect your account.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'صح',
    correctAnswerEn: 'True',
    explanationAr: 'المصادقة متعددة العوامل تجمع مثلاً بين كلمة المرور ورمز الهاتف أو البصمة لرفع مستوى الأمان.',
    explanationEn: 'True: MFA combines at least two independent factors (like a password plus an OTP or fingerprint).'
  },
  'p6-q4': {
    questionTextAr: 'في لغة ترميز النص التشعبي (HTML)، ما هو الوسم المستخدم لإنشاء أكبر عنوان رئيسي في الصفحة؟',
    questionTextEn: 'In HTML, which tag is used to create the largest main heading on a webpage?',
    optionsAr: ['<h1>', '<p>', '<h6>', '<title>'],
    optionsEn: ['<h1>', '<p>', '<h6>', '<title>'],
    correctAnswerAr: '<h1>',
    correctAnswerEn: '<h1>',
    explanationAr: 'يمثل الوسم <h1> أكبر عنوان رئيسي في صفحة الويب، بينما <h6> هو الأصغر.',
    explanationEn: '<h1> creates the largest top-level heading in HTML, while <h6> creates the smallest.'
  },
  'p6-q5': {
    questionTextAr: 'في برنامج جداول البيانات Microsoft Excel، يجب أن تبدأ أي صيغة حسابية أو دالة بعلامة:',
    questionTextEn: 'In Microsoft Excel, every formula or function must begin with the sign:',
    optionsAr: ['=', '+', '*', '#'],
    optionsEn: ['=', '+', '*', '#'],
    correctAnswerAr: '=',
    correctAnswerEn: '=',
    explanationAr: 'علامة يساوي (=) تنبّه برنامج Excel إلى أن الخلية تحتوي على معادلة حسابية وليست نصاً عادياً.',
    explanationEn: 'Typing the equals sign (=) tells Excel that the cell contains a formula rather than plain text.'
  },
  'p6-q6': {
    questionTextAr: 'تقنية تُسقط مجسمات ومعلومات افتراضية على العالم الحقيقي الذي نراه أمامنا تسمى:',
    questionTextEn: 'Technology that overlays digital 3D objects and information onto the real world we see is called:',
    optionsAr: ['الواقع المعزز (AR)', 'الواقع الافتراضي (VR)', 'الذكاء الاصطناعي (AI)', 'الحوسبة السحابية'],
    optionsEn: ['Augmented Reality (AR)', 'Virtual Reality (VR)', 'Artificial Intelligence (AI)', 'Cloud Computing'],
    correctAnswerAr: 'الواقع المعزز (AR)',
    correctAnswerEn: 'Augmented Reality (AR)',
    explanationAr: 'الواقع المعزز (AR) يدمج العناصر الرقمية ثلاثية الأبعاد مع المشهد الحقيقي عبر الكاميرا.',
    explanationEn: 'Augmented Reality (AR) blends virtual graphics with your real physical surroundings.'
  },
  'p6-q7': {
    questionTextAr: 'تتيح الحوسبة السحابية (Cloud Computing) تخزين الملفات ومشاركتها والوصول إليها من أي مكان عبر الإنترنت.',
    questionTextEn: 'Cloud Computing lets users store, share, and access their files from anywhere over the Internet.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'صح',
    correctAnswerEn: 'True',
    explanationAr: 'تتيح خدمات السحابة مثل OneDrive وGoogle Drive مزامنة الملفات والوصول إليها من أي جهاز متصل.',
    explanationEn: 'True: Cloud services like OneDrive and Google Drive let you save and access files from any device.'
  },
  'p6-q8': {
    questionTextAr: 'ما هو الوسم (Tag) المستخدم في لغة HTML لكتابة فقرة نصية عادية؟',
    questionTextEn: 'Which HTML tag is used to write a regular paragraph of text?',
    correctAnswerAr: '<p>',
    correctAnswerEn: '<p>',
    explanationAr: 'الوسم <p> اختصار لكلمة Paragraph ويُستخدم لكتابة الفقرات النصية في صفحات الويب.',
    explanationEn: '<p> stands for Paragraph and wraps standard text blocks in HTML.'
  },
  'p6-q9': {
    questionTextAr: 'لحماية حسابك وبياناتك الشخصية، يجب أن تتكون كلمة المرور القوية من:',
    questionTextEn: 'To protect your account and personal data, a strong password should consist of:',
    optionsAr: ['8 خانات على الأقل تشمل حروفاً كبيرة وصغيرة وأرقاماً ورموزاً', 'اسمك وسنة ميلادك فقط', 'أرقام متسلسلة مثل 12345678', 'رقم الهاتف المحمول'],
    optionsEn: ['At least 8 characters with uppercase, lowercase, numbers, and symbols', 'Only your name and birth year', 'Sequential digits like 12345678', 'Your mobile phone number'],
    correctAnswerAr: '8 خانات على الأقل تشمل حروفاً كبيرة وصغيرة وأرقاماً ورموزاً',
    correctAnswerEn: 'At least 8 characters with uppercase, lowercase, numbers, and symbols',
    explanationAr: 'كلمة المرور القوية المتنوعة ذات 8 أحرف فأكثر تصعّب التخمين الآلي وتحمي الحساب.',
    explanationEn: 'A diverse password of at least 8 characters prevents guessing and brute-force attacks.'
  },
  'p6-q10': {
    questionTextAr: 'في برنامج Excel، تُستخدم الدالة SUM لحساب:',
    questionTextEn: 'In Microsoft Excel, the SUM function is used to calculate:',
    optionsAr: ['مجموع القيم في نطاق محدد', 'المتوسط الحسابي للقيم', 'أعلى قيمة في الجدول', 'عدد الخلايا الفارغة'],
    optionsEn: ['Total sum of values in a selected range', 'Average value', 'Maximum value in a table', 'Number of empty cells'],
    correctAnswerAr: 'مجموع القيم في نطاق محدد',
    correctAnswerEn: 'Total sum of values in a selected range',
    explanationAr: 'دالة SUM تجمع الأرقام تلقائياً داخل نطاق الخلايا المحدد.',
    explanationEn: 'The SUM function adds together all numeric values inside the specified cell range.'
  },
  'p6-q11': {
    questionTextAr: 'يربط جهاز ........... الشبكة المحلية بالإنترنت عبر مزود الخدمة (ISP).',
    questionTextEn: 'A ........... connects the local network to the Internet through the ISP.',
    optionsAr: ['المودم', 'الراوتر', 'الواقع الافتراضي', 'OneDrive'],
    optionsEn: ['Modem', 'Router', 'Virtual Reality', 'OneDrive'],
    correctAnswerAr: 'المودم',
    correctAnswerEn: 'Modem',
    explanationAr: 'المودم يربط الشبكة بمزوّد خدمة الإنترنت ويحوّل الإشارات لبيانات رقمية.',
    explanationEn: 'A Modem translates ISP signals into digital data for your local network.'
  },
  'p6-q12': {
    questionTextAr: 'يستخدم جهاز ........... لتوجيه البيانات وربط الشبكات المختلفة بالإنترنت.',
    questionTextEn: 'A ........... is used to direct data traffic and connect different networks to the Internet.',
    optionsAr: ['المودم', 'الراوتر', 'الواقع الافتراضي', 'OneDrive'],
    optionsEn: ['Modem', 'Router', 'Virtual Reality', 'OneDrive'],
    correctAnswerAr: 'الراوتر',
    correctAnswerEn: 'Router',
    explanationAr: 'يعمل الراوتر (Router) كبوابة لتوجيه حركة البيانات بين الشبكات المختلفة.',
    explanationEn: 'A Router acts as a gateway routing traffic between your local devices and the Internet.'
  },
  'p6-q13': {
    questionTextAr: 'يضع ........... المستخدم داخل بيئة ثلاثية الأبعاد كاملة عبر نظارة خاصة.',
    questionTextEn: '........... places the user inside a complete 3D virtual environment using a special headset.',
    optionsAr: ['المودم', 'الراوتر', 'الواقع الافتراضي', 'OneDrive'],
    optionsEn: ['Modem', 'Router', 'Virtual Reality', 'OneDrive'],
    correctAnswerAr: 'الواقع الافتراضي',
    correctAnswerEn: 'Virtual Reality',
    explanationAr: 'الواقع الافتراضي (VR) يعزل المستخدم عن العالم الحقيقي ويضعه داخل محاكاة ثلاثية الأبعاد.',
    explanationEn: 'Virtual Reality (VR) blocks out the real world and immerses users in a 3D simulation.'
  },
  'p6-q14': {
    questionTextAr: 'تُعد خدمة ........... من مايكروسوفت أشهر تطبيقات التخزين السحابي لحفظ ومشاركة الملفات.',
    questionTextEn: 'Microsoft ........... is one of the most popular cloud storage apps for saving and sharing files.',
    optionsAr: ['المودم', 'الراوتر', 'الواقع الافتراضي', 'OneDrive'],
    optionsEn: ['Modem', 'Router', 'Virtual Reality', 'OneDrive'],
    correctAnswerAr: 'OneDrive',
    correctAnswerEn: 'OneDrive',
    explanationAr: 'تتيح خدمة OneDrive حفظ الملفات ومشاركتها والوصول إليها من أي مكان عبر السحابة.',
    explanationEn: 'OneDrive is Microsoft’s cloud storage platform included in Microsoft 365.'
  },
  'p45-q1': {
    questionTextAr: 'أي من الأجهزة التالية يُعد من وحدات إدخال البيانات إلى جهاز الكمبيوتر؟',
    questionTextEn: 'Which of the following devices is an input unit for entering data into the computer?',
    optionsAr: ['لوحة المفاتيح (Keyboard)', 'الشاشة (Monitor)', 'الطابعة (Printer)', 'السماعات (Speakers)'],
    optionsEn: ['Keyboard', 'Monitor', 'Printer', 'Speakers'],
    correctAnswerAr: 'لوحة المفاتيح (Keyboard)',
    correctAnswerEn: 'Keyboard',
    explanationAr: 'لوحة المفاتيح تدخل الحروف والأرقام والأوامر للكمبيوتر، أما الشاشة والطابعة والسماعات فإخراج.',
    explanationEn: 'The Keyboard inputs letters and commands, whereas Monitor, Printer, and Speakers are output devices.'
  },
  'p45-q2': {
    questionTextAr: 'الوحدة المسؤولة عن إخراج نتائج معالجة البيانات على الورق هي:',
    questionTextEn: 'The device responsible for outputting processed data onto paper is the:',
    optionsAr: ['الطابعة (Printer)', 'الماسح الضوئي (Scanner)', 'الفأرة (Mouse)', 'الميكروفون (Microphone)'],
    optionsEn: ['Printer', 'Scanner', 'Mouse', 'Microphone'],
    correctAnswerAr: 'الطابعة (Printer)',
    correctAnswerEn: 'Printer',
    explanationAr: 'الطابعة وحدة إخراج تطبع النصوص والصور على الورق، بعكس الماسح الضوئي الذي يدخلها.',
    explanationEn: 'A Printer outputs digital text and images onto physical paper.'
  },
  'p45-q3': {
    questionTextAr: 'يُعتبر بنك المعرفة المصري (EKB) من المصادر الرقمية الموثوقة والآمنة للبحث عن المعلومات العلمية.',
    questionTextEn: 'The Egyptian Knowledge Bank (EKB) is considered a trusted and safe digital source for scientific research.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'صح',
    correctAnswerEn: 'True',
    explanationAr: 'صواب: بنك المعرفة المصري مكتبة رقمية مجانية وموثوقة لجميع طلاب وباحثي مصر.',
    explanationEn: 'True: The EKB provides free, verified scientific references for Egyptian students.'
  },
  'p45-q4': {
    questionTextAr: 'البرنامج المخصص لتصميم وإنشاء العروض التقديمية والشرائح التفاعلية هو:',
    questionTextEn: 'The software designed to create slideshows and interactive presentations is:',
    optionsAr: ['Microsoft PowerPoint', 'Microsoft Excel', 'Notepad', 'Google Chrome'],
    optionsEn: ['Microsoft PowerPoint', 'Microsoft Excel', 'Notepad', 'Google Chrome'],
    correctAnswerAr: 'Microsoft PowerPoint',
    correctAnswerEn: 'Microsoft PowerPoint',
    explanationAr: 'PowerPoint مخصص لتصميم العروض التقديمية والشرائح المدعومة بالصور والحركة.',
    explanationEn: 'Microsoft PowerPoint creates multimedia presentations with slides, images, and animations.'
  },
  'p45-q5': {
    questionTextAr: 'إذا تعرضت للتنمر أو المضايقة عبر الإنترنت، فإن التصرف الصحيح هو:',
    questionTextEn: 'If you experience cyberbullying or online harassment, the right action is to:',
    optionsAr: ['إخبار ولي الأمر أو المعلم وحظر الشخص المتنمر', 'الرد عليه بنفس الأسلوب', 'مشاركة بياناتك الشخصية معه', 'التزام الصمت وعدم إخبار أحد'],
    optionsEn: ['Tell a parent or teacher and block the bully', 'Reply in the same harsh way', 'Share your personal data with them', 'Stay silent and tell nobody'],
    correctAnswerAr: 'إخبار ولي الأمر أو المعلم وحظر الشخص المتنمر',
    correctAnswerEn: 'Tell a parent or teacher and block the bully',
    explanationAr: 'استشارة الكبار الموثوقين وحظر المتنمر تحميك من الأذى الرقمي والنفسي.',
    explanationEn: 'Blocking the bully and informing a trusted adult keeps you safe online.'
  },
  'p45-q6': {
    questionTextAr: 'تُقاس سعة التخزين الأساسية للحرف الواحد بوحدة ........... .',
    questionTextEn: 'The basic storage capacity for a single character is measured in one ........... .',
    optionsAr: ['البايت', 'الإنترانت', 'Word', 'Excel'],
    optionsEn: ['Byte', 'Intranet', 'Word', 'Excel'],
    correctAnswerAr: 'البايت',
    correctAnswerEn: 'Byte',
    explanationAr: 'البايت الواحد يساوي 8 بت ويكفي لتخزين حرف أو رمز واحد.',
    explanationEn: '1 Byte equals 8 Bits and stores a single text character.'
  },
  'p45-q7': {
    questionTextAr: 'تُستخدم شبكة ........... لمشاركة الملفات بأمان داخل مدرسة أو مؤسسة مغلقة.',
    questionTextEn: 'An ........... network is used to share files securely inside a single school or organization.',
    optionsAr: ['البايت', 'الإنترانت', 'Word', 'Excel'],
    optionsEn: ['Byte', 'Intranet', 'Word', 'Excel'],
    correctAnswerAr: 'الإنترانت',
    correctAnswerEn: 'Intranet',
    explanationAr: 'الإنترانت شبكة خاصة مغلقة تقتصر على أعضاء مدرسة أو مؤسسة محددة فقط.',
    explanationEn: 'An Intranet is a private closed network limited to one school or company.'
  },
  'p45-q8': {
    questionTextAr: 'يُستخدم برنامج ........... لكتابة التقارير والأبحاث الرسمية وتنسيق النصوص.',
    questionTextEn: 'Microsoft ........... is used to write formal reports, essays, and format text.',
    optionsAr: ['البايت', 'الإنترانت', 'Word', 'Excel'],
    optionsEn: ['Byte', 'Intranet', 'Word', 'Excel'],
    correctAnswerAr: 'Word',
    correctAnswerEn: 'Word',
    explanationAr: 'Microsoft Word برنامج معالجة النصوص المخصص لكتابة الأبحاث والتقارير.',
    explanationEn: 'Microsoft Word is the word-processing app for reports and formatted documents.'
  },
  'p45-q9': {
    questionTextAr: 'يُستخدم برنامج ........... لإنشاء الجداول الحسابية والرسوم البيانية.',
    questionTextEn: 'Microsoft ........... is used to create spreadsheets and charts.',
    optionsAr: ['البايت', 'الإنترانت', 'Word', 'Excel'],
    optionsEn: ['Byte', 'Intranet', 'Word', 'Excel'],
    correctAnswerAr: 'Excel',
    correctAnswerEn: 'Excel',
    explanationAr: 'Microsoft Excel ينظم الأرقام في جداول ويحسب المعادلات ويرسم المخططات البيانية.',
    explanationEn: 'Microsoft Excel handles spreadsheets, formulas, and visual data charts.'
  },
  'prep-q1': {
    questionTextAr: 'التمثيل التخطيطي الذي يعتمد على أشكال هندسية قياسية لتوضيح خطوات حل مسألة محددة يُسمى:',
    questionTextEn: 'A visual diagram using standard geometric shapes to show step-by-step problem solving is called a:',
    optionsAr: ['خريطة التدفق (Flowchart)', 'قاعدة البيانات (Database)', 'الجدول الحسابي', 'الشفرة المصدرية'],
    optionsEn: ['Flowchart', 'Database', 'Spreadsheet', 'Source Code'],
    correctAnswerAr: 'خريطة التدفق (Flowchart)',
    correctAnswerEn: 'Flowchart',
    explanationAr: 'خريطة التدفق تمثّل خطوات الخوارزمية بيانياً بأشكال هندسية قياسية متفق عليها.',
    explanationEn: 'A Flowchart illustrates algorithm steps visually using standard geometric symbols.'
  },
  'prep-q2': {
    questionTextAr: 'في خرائط التدفق، يُستخدم الشكل البيضاوي (Oval) للتعبير عن نقطة البداية أو النهاية (Start / End).',
    questionTextEn: 'In flowcharts, the Oval (Terminal) shape represents the Start or End point.',
    optionsAr: ['صح', 'خطأ'],
    optionsEn: ['True', 'False'],
    correctAnswerAr: 'صح',
    correctAnswerEn: 'True',
    explanationAr: 'صواب: الشكل البيضاوي يُعرف بالرمز الطرفي ويُستخدم في بداية الخريطة ونهايتها.',
    explanationEn: 'True: The Oval terminal shape marks where a flowchart starts and ends.'
  },
  'prep-q3': {
    questionTextAr: 'أي البرمجيات التالية يُستخدم لإدارة وتنظيم قواعد البيانات العلائقية الضخمة؟',
    questionTextEn: 'Which software is used to organize and manage large relational databases?',
    optionsAr: ['Microsoft Access / SQL', 'Paint الرسام', 'Calculator الآلة الحاسبة', 'VLC Media Player'],
    optionsEn: ['Microsoft Access / SQL', 'Microsoft Paint', 'Calculator', 'VLC Media Player'],
    correctAnswerAr: 'Microsoft Access / SQL',
    correctAnswerEn: 'Microsoft Access / SQL',
    explanationAr: 'أنظمة إدارة قواعد البيانات مثل Access وSQL متخصصة في تخزين الجداول والربط بينها واستعلامها.',
    explanationEn: 'Database management tools such as Microsoft Access and SQL store and query structured records.'
  },

  // =========================================================================
  // STORED DB FINAL EXAMS (Grade 5, Grade 6, Prep 1 — exact IDs & stems)
  // =========================================================================
  // Exam 1 & Exam 2 (Grade 5 Final Exam) — matched cleanly by stem key as well!
  'db-g5-final-bit': {
    questionTextEn: 'A _____ is considered the smallest unit of data.',
    questionTextAr: 'تُعتبر وحدة ........ أصغر وحدة لقياس البيانات.',
    optionsEn: ['byte', 'bit', 'MB', 'KB'],
    optionsAr: ['البايت (Byte)', 'البت (Bit)', 'الميجابايت (MB)', 'الكيلوبايت (KB)'],
    correctAnswerEn: 'bit',
    correctAnswerAr: 'البت (Bit)',
    explanationAr: 'البت (Bit) هو أصغر وحدة بيانات رقمية وقيمته 0 أو 1، وكل 8 بت تساوي 1 بايت.',
    explanationEn: 'A Bit (0 or 1) is the smallest unit of digital data; 8 bits equal 1 Byte.'
  },
  'db-g5-final-hdmi': {
    questionTextEn: '_____ is a cable that transfers audio and video to and from devices.',
    questionTextAr: '........ هو كابل ينقل الصوت والصورة من وإلى الأجهزة.',
    optionsEn: ['Ethernet', 'Router', 'HDMI', 'ISP'],
    optionsAr: ['كابل إيثرنت', 'الراوتر', 'كابل HDMI', 'مزود الخدمة ISP'],
    correctAnswerEn: 'HDMI',
    correctAnswerAr: 'كابل HDMI',
    explanationAr: 'كابل HDMI ينقل إشارتي الصوت والفيديو عالي الدقة معاً في وصلة واحدة.',
    explanationEn: 'HDMI transmits both high-definition audio and video over a single cable.'
  },
  'db-g5-final-smishing': {
    questionTextEn: '_____ is the same as phishing, but it is sent by a text message instead of an email.',
    questionTextAr: '........ يشبه التصيد الاحتيالي، لكنه يُرسل عبر رسالة نصية (SMS) بدلاً من البريد الإلكتروني.',
    optionsEn: ['Smishing', 'Copyright', 'Backup', 'URL'],
    optionsAr: ['التصيد النصي (Smishing)', 'حقوق النشر', 'النسخ الاحتياطي', 'رابط الموقع URL'],
    correctAnswerEn: 'Smishing',
    correctAnswerAr: 'التصيد النصي (Smishing)',
    explanationAr: 'الـ Smishing يدمج كلمتي SMS وPhishing ويشير لمحاولات الاحتيال عبر الرسائل النصية.',
    explanationEn: 'Smishing (SMS + Phishing) targets victims via deceptive text messages.'
  },
  'db-g5-final-pubdom': {
    questionTextEn: 'Creative works that are not covered by copyright law are called _____.',
    questionTextAr: 'تُسمى الأعمال الإبداعية غير الخاضعة لقانون حقوق النشر بـ ........ .',
    optionsEn: ['scareware', 'public domain', 'phishing', 'opinions'],
    optionsAr: ['برمجيات التخويف', 'الملكية العامة (Public Domain)', 'التصيد الاحتيالي', 'الآراء'],
    correctAnswerEn: 'public domain',
    correctAnswerAr: 'الملكية العامة (Public Domain)',
    explanationAr: 'الأعمال في الملكية العامة (Public Domain) متاحة للاستخدام الحر دون إذن أو قيود حقوق نشر.',
    explanationEn: 'Public domain works are free for anyone to use without copyright restrictions.'
  },
  'db-g5-final-eth-tf': {
    questionTextEn: 'Ethernet is more stable and faster than Wi-Fi.',
    questionTextAr: 'الاتصال السلكي بكابل الإيثرنت (Ethernet) أكثر استقراراً وسرعة من الواي فاي (Wi-Fi).',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationAr: 'صواب: الوصلات السلكية لا تتأثر بالتشويش اللاسلكي فتكون أكثر سرعة وثباتاً.',
    explanationEn: 'True: Wired Ethernet avoids wireless interference and delivers steady speeds.'
  },
  'db-g5-final-intranet-tf': {
    questionTextEn: 'The intranet is an open network accessible to everyone around the world.',
    questionTextAr: 'الإنترانت (Intranet) شبكة مفتوحة متاحة للجميع حول العالم.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationAr: 'خطأ: الإنترانت شبكة خاصة مغلقة على مؤسسة أو مدرسة محددة، أما المفتوحة للعالم فهي الإنترنت.',
    explanationEn: 'False: An Intranet is closed to one organization; the Internet is open globally.'
  },
  'db-g5-final-mfa-tf': {
    questionTextEn: 'Multi-factor authentication (MFA) provides at least two ways of identifying yourself.',
    questionTextAr: 'توفر المصادقة متعددة العوامل (MFA) طريقتين على الأقل للتحقق من هويتك.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationAr: 'صواب: تتطلب المصادقة متعددة العوامل عاملين أو أكثر مثل كلمة المرور مع رمز تحقق هاتفي.',
    explanationEn: 'True: MFA verifies identity with at least two independent factors.'
  },
  'db-g5-final-opinions-tf': {
    questionTextEn: 'Opinions can be proven and cannot be debated.',
    questionTextAr: 'الآراء يمكن إثباتها علمياً ولا يمكن الاختلاف أو الجدل حولها.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationAr: 'خطأ: الحقائق هي التي تُثبت ولا جدال فيها، بينما الآراء تعبّر عن وجهات نظر تقبل النقاش.',
    explanationEn: 'False: Facts can be proven; opinions express personal viewpoints and are debatable.'
  },
  'db-g5-final-mbps': {
    questionTextEn: '_____ is the unit used to measure the speed of a network or Internet connection.',
    questionTextAr: '........ هي الوحدة المستخدمة لقياس سرعة الشبكة أو الاتصال بالإنترنت.',
    optionsEn: ['Mbps', '=', 'QR Code', 'URL'],
    optionsAr: ['Mbps (ميجابت/ث)', '=', 'رمز QR', 'رابط الموقع URL'],
    correctAnswerEn: 'Mbps',
    correctAnswerAr: 'Mbps (ميجابت/ث)',
    explanationAr: 'تقاس سرعة نقل البيانات عبر الإنترنت بوحدة ميجابت في الثانية (Mbps).',
    explanationEn: 'Mbps (Megabits per second) measures network and Internet connection speed.'
  },
  'db-g5-final-qr': {
    questionTextEn: 'A _____ helps us access information easily and quickly by scanning it with a phone camera.',
    questionTextAr: 'يساعدنا ........ على الوصول للمعلومات بسهولة وسرعة عبر مسحه بكاميرا الهاتف.',
    optionsEn: ['Mbps', '=', 'QR Code', 'URL'],
    optionsAr: ['Mbps (ميجابت/ث)', '=', 'رمز الاستجابة السريعة (QR Code)', 'رابط الموقع URL'],
    correctAnswerEn: 'QR Code',
    correctAnswerAr: 'رمز الاستجابة السريعة (QR Code)',
    explanationAr: 'رمز الاستجابة السريعة (QR Code) يفتح المواقع والمعلومات فور توجيه كاميرا الهاتف إليه.',
    explanationEn: 'Scanning a QR Code with a phone camera opens links and information immediately.'
  },
  'db-g5-final-eq': {
    questionTextEn: 'To create a simple formula in MS Excel, you must start by typing the _____ sign.',
    questionTextAr: 'لإنشاء صيغة حسابية بسيطة في Excel، يجب أن تبدأ بكتابة علامة ........ .',
    optionsEn: ['Mbps', '=', 'QR Code', 'URL'],
    optionsAr: ['Mbps', '=', 'رمز QR', 'رابط URL'],
    correctAnswerEn: '=',
    correctAnswerAr: '=',
    explanationAr: 'تبدأ جميع الصيغ والدوال في برنامج الجداول الحسابية Excel بعلامة يساوي (=).',
    explanationEn: 'Every formula in Excel must begin with the equals (=) sign.'
  },
  'db-g5-final-url': {
    questionTextEn: 'To avoid fraudulent websites, you should check that the _____ of the website is credible.',
    questionTextAr: 'لتجنب المواقع الاحتيالية، يجب التحقق من أن ........ الموقع موثوق وصحيح.',
    optionsEn: ['Mbps', '=', 'QR Code', 'URL'],
    optionsEnAlt: ['Mbps', '==', 'QR Code', 'URL'],
    optionsAr: ['Mbps', '=', 'رمز QR', 'عنوان الرابط (URL)'],
    correctAnswerEn: 'URL',
    correctAnswerAr: 'عنوان الرابط (URL)',
    explanationAr: 'فحص عنوان الموقع (URL) والتأكد من خلوه من الأخطاء الإملائية يحميك من الروابط المزيفة.',
    explanationEn: 'Inspecting a website’s URL helps spot fake domains and phishing traps.'
  },
  'db-g5-final-s1': {
    questionTextEn: 'What is the first step in solving a computer problem?',
    questionTextAr: 'ما هي الخطوة الأولى عند حل أي مشكلة تواجهك في جهاز الكمبيوتر؟',
    correctAnswerEn: 'Identify the problem.',
    correctAnswerAr: 'تحديد المشكلة بوضوح (Identify the problem).',
    explanationAr: 'تحديد المشكلة بدقة يوجّهك لاختيار الحلول المناسبة وتجربتها خطوة بخطوة.',
    explanationEn: 'Identifying the exact symptom is always the first step in troubleshooting.'
  },
  'db-g5-final-s2': {
    questionTextEn: 'Mention one way to back up your data manually.',
    questionTextAr: 'اذكر طريقة واحدة لعمل نسخة احتياطية لبياناتك يدوياً.',
    correctAnswerEn: 'Copy files to an external hard drive or a flash memory (USB drive).',
    correctAnswerAr: 'نسخ الملفات إلى قرص صلب خارجي أو ذاكرة فلاش (USB).',
    explanationAr: 'النسخ اليدوي على فلاش ميموري أو هارد خارجي يحفظ ملفاتك إذا تعطل الجهاز.',
    explanationEn: 'Copying important files to an external HDD or USB flash drive protects against data loss.'
  },
  'db-g5-final-s3': {
    questionTextEn: 'When citing a YouTube video, who do you use as the author?',
    questionTextAr: 'عند توثيق مصدر فيديو من يوتيوب (YouTube)، من تذكر كمؤلف للمصدر؟',
    correctAnswerEn: 'The person or channel that uploaded the video.',
    correctAnswerAr: 'الشخص أو اسم القناة التي نشرت الفيديو.',
    explanationAr: 'نسب المحتوى لصاحب القناة أو ناشر الفيديو يحقق الأمانة العلمية والتوثيق الصحيح.',
    explanationEn: 'Always credit the creator or channel name that published the video.'
  },

  // Exam 3 (`exam-1798030505076`: Grade 6 Lesson Models 1-6)
  'db-g6-m16-1': {
    questionTextEn: 'Which device converts the signal from the ISP into a digital signal?',
    questionTextAr: 'أي جهاز يحوّل الإشارة القادمة من مزود خدمة الإنترنت (ISP) إلى إشارة رقمية؟',
    optionsEn: ['Modem', 'Router', 'Switch', 'Scanner'],
    optionsAr: ['المودم (Modem)', 'الراوتر (Router)', 'المحوّل (Switch)', 'الماسح الضوئي (Scanner)'],
    correctAnswerEn: 'Modem',
    correctAnswerAr: 'المودم (Modem)',
    explanationAr: 'المودم يستقبل إشارة مزود الخدمة ويحوّلها لإشارة رقمية تفهمها الأجهزة.',
    explanationEn: 'The Modem converts ISP signals into digital data.'
  },
  'db-g6-m16-2': {
    questionTextEn: 'Which technology is a virtual 3D environment that blocks out the real world?',
    questionTextAr: 'أي تقنية توفر بيئة افتراضية ثلاثية الأبعاد تعزل المستخدم عن العالم الحقيقي؟',
    optionsEn: ['VR', 'AR', 'AI', 'LAN'],
    optionsAr: ['الواقع الافتراضي (VR)', 'الواقع المعزز (AR)', 'الذكاء الاصطناعي (AI)', 'الشبكة المحلية (LAN)'],
    correctAnswerEn: 'VR',
    correctAnswerAr: 'الواقع الافتراضي (VR)',
    explanationAr: 'الواقع الافتراضي (VR) يستخدم نظارة خاصة لغمر المستخدم داخل عالم رقمي كامل.',
    explanationEn: 'VR (Virtual Reality) blocks the physical environment and surrounds users in 3D.'
  },
  'db-g6-m16-3': {
    questionTextEn: 'One of the most important goals of assistive technology is to improve .... .',
    questionTextAr: 'من أهم أهداف التكنولوجيا المساعدة (Assistive Technology) تحسين ........ .',
    optionsEn: ['independence', 'high cost', 'complexity', 'viruses'],
    optionsAr: ['الاستقلالية (Independence)', 'ارتفاع التكلفة', 'التعقيد', 'الفيروسات'],
    correctAnswerEn: 'independence',
    correctAnswerAr: 'الاستقلالية (Independence)',
    explanationAr: 'تساعد التكنولوجيا المساعدة ذوي الهمم على الاعتماد على أنفسهم وإنجاز مهامهم باستقلالية.',
    explanationEn: 'Assistive technology empowers people of determination to live and learn independently.'
  },
  'db-g6-m16-4': {
    questionTextEn: 'The Egyptian Knowledge Bank (EKB) is a very large public .... .',
    questionTextAr: 'يُعد بنك المعرفة المصري (EKB) ........ عامة ضخمة ومجانية.',
    optionsEn: ['database', 'game', 'virus', 'cable'],
    optionsAr: ['قاعدة بيانات (Database)', 'لعبة', 'فيروس', 'كابل'],
    correctAnswerEn: 'database',
    correctAnswerAr: 'قاعدة بيانات (Database)',
    explanationAr: 'بنك المعرفة المصري قاعدة بيانات معرفية ضخمة وموثوقة لجميع المصريين.',
    explanationEn: 'The EKB is an enormous public educational database.'
  },
  'db-g6-m16-5': {
    questionTextEn: 'Which main software manages hardware and software on a device?',
    questionTextAr: 'أي برنامج رئيسي يدير مكونات الأجهزة والبرمجيات داخل الجهاز؟',
    optionsEn: ['OS', 'HTML', 'EKB', 'Modem'],
    optionsAr: ['نظام التشغيل (OS)', 'لغة HTML', 'بنك المعرفة EKB', 'المودم'],
    correctAnswerEn: 'OS',
    correctAnswerAr: 'نظام التشغيل (OS)',
    explanationAr: 'نظام التشغيل (OS) هو البرنامج الأساسي الذي يدير عتاد الحاسوب وتشغيل التطبيقات.',
    explanationEn: 'The Operating System (OS) coordinates hardware resources and runs software.'
  },
  'db-g6-m16-6': {
    questionTextEn: 'Computer networks connect devices to communicate and share information.',
    questionTextAr: 'تربط شبكات الكمبيوتر الأجهزة معاً للتواصل وتبادل المعلومات.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationAr: 'صواب: الهدف الرئيسي للشبكات هو تبادل البيانات ومشاركة الموارد بين الأجهزة.',
    explanationEn: 'True: Computer networks connect devices to share information and resources.'
  },
  'db-g6-m16-7': {
    questionTextEn: 'Using VR, you can visit distant museums virtually as if you were there.',
    questionTextAr: 'باستخدام الواقع الافتراضي (VR)، يمكنك زيارة متاحف بعيدة افتراضياً وكأنك موجود هناك.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationAr: 'صواب: تتيح نظارات الواقع الافتراضي القيام بجولات تعليمية وزيارة متاحف عالمية.',
    explanationEn: 'True: VR enables immersive virtual tours of distant museums and historical sites.'
  },
  'db-g6-m16-8': {
    questionTextEn: 'User Experience (UX) is always positive for every product.',
    questionTextAr: 'تكون تجربة المستخدم (UX) إيجابية دائماً لكل منتج.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationAr: 'خطأ: قد تكون تجربة المستخدم إيجابية إذا كان المنتج سهل الاستخدام أو سلبية إذا كان معقداً.',
    explanationEn: 'False: UX can be either positive or negative depending on usability and satisfaction.'
  },
  'db-g6-m16-9': {
    questionTextEn: 'Internet search engines like Google always give 100% reliable information.',
    questionTextAr: 'تعطي محركات البحث مثل جوجل دائماً معلومات موثوقة بنسبة 100%.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationAr: 'خطأ: قد تظهر في محركات البحث نتائج مضللة أو غير دقيقة، لذا يجب فحص المصادر.',
    explanationEn: 'False: Search engines index all kinds of pages, so users must still verify credibility.'
  },
  'db-g6-m16-10': {
    questionTextEn: 'Open-source software means anyone can read and change the programming code.',
    questionTextAr: 'تعني البرمجيات مفتوحة المصدر أنه يمكن لأي شخص قراءة الشفرة البرمجية وتعديلها.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationAr: 'صواب: البرمجيات مفتوحة المصدر مثل Linux تسمح بالاطلاع على الكود وتطويره.',
    explanationEn: 'True: Open-source software makes its source code open for reading and editing.'
  },
  'db-g6-m16-11': {
    questionTextEn: 'The _____ converts the ISP signal into a digital signal.',
    questionTextAr: 'يقوم ........ بتحويل إشارة مزود الخدمة (ISP) إلى إشارة رقمية.',
    optionsEn: ['Modem', 'Router', 'Switches', 'Ports', 'ISP'],
    optionsAr: ['المودم', 'الراوتر', 'المحوّلات', 'المنافذ', 'مزود الخدمة'],
    correctAnswerEn: 'Modem',
    correctAnswerAr: 'المودم',
    explanationAr: 'المودم يترجم إشارات مزود الخدمة لبيانات رقمية صالحة للأجهزة.',
    explanationEn: 'A Modem translates analog/ISP signals into digital computer data.'
  },
  'db-g6-m16-12': {
    questionTextEn: '_____ combines the real world with 3D digital models.',
    questionTextAr: 'يدمج ........ العالم الحقيقي مع نماذج رقمية ثلاثية الأبعاد.',
    optionsEn: ['VR', 'AR', 'AI', 'VR headset', 'Facial recognition'],
    optionsAr: ['الواقع الافتراضي VR', 'الواقع المعزز AR', 'الذكاء الاصطناعي AI', 'نظارة VR', 'التعرف على الوجه'],
    correctAnswerEn: 'AR',
    correctAnswerAr: 'الواقع المعزز AR',
    explanationAr: 'الواقع المعزز (AR) يضيف صوراً ومجسمات رقمية فوق الواقع الحقيقي.',
    explanationEn: 'Augmented Reality (AR) overlays 3D models onto the real environment.'
  },
  'db-g6-m16-13': {
    questionTextEn: 'What is the function of a Modem?',
    questionTextAr: 'ما وظيفة جهاز المودم (Modem)؟',
    correctAnswerEn: 'A modem converts the signal from the Internet Service Provider (ISP) into a digital signal that home devices can use.',
    correctAnswerAr: 'يحوّل المودم الإشارة القادمة من مزوّد خدمة الإنترنت إلى إشارة رقمية تفهمها الأجهزة المنزلية.',
    explanationAr: 'يعمل المودم كمترجم بين خط مزوّد الخدمة والشبكة المنزلية.',
    explanationEn: 'It converts ISP signals into digital packets usable by routers and computers.'
  },
  'db-g6-m16-14': {
    questionTextEn: 'Mention two applications of Virtual Reality (VR).',
    questionTextAr: 'اذكر تطبيقين للواقع الافتراضي (VR).',
    correctAnswerEn: 'Visiting distant museums and playing 3D immersive video games.',
    correctAnswerAr: 'زيارة المتاحف البعيدة افتراضياً ولعب ألعاب الفيديو ثلاثية الأبعاد.',
    explanationAr: 'يُستخدم الواقع الافتراضي في التعليم والجولات الافتراضية والألعاب والتدريب الطبي.',
    explanationEn: 'VR is used for virtual field trips, museum tours, medical training, and 3D games.'
  },
  'db-g6-m16-15': {
    questionTextEn: 'Mention three positive factors used to evaluate a smart home robot.',
    questionTextAr: 'اذكر ثلاثة عوامل إيجابية تُستخدم لتقييم روبوت المنزل الذكي.',
    correctAnswerEn: 'Useful and easy to use, desirable (saves time/effort), and accessible for people with special needs.',
    correctAnswerAr: 'مفيد وسهل الاستخدام، ومرغوب فيه (يوفر الوقت والجهد)، ومتاح وسهل الوصول لذوي الهمم.',
    explanationAr: 'تقييم تجربة المستخدم يراعي الفائدة والجاذبية وإتاحة الوصول لذوي الهمم.',
    explanationEn: 'Positive UX criteria include useful/usable, desirable, and accessible design.'
  },

  // Exam 5 (`exam-1797770328736`: Grade 6 Final Exam)
  'db-g6-final-1': {
    questionTextEn: 'A _____ is a device that connects a local area network (LAN) to the internet.',
    questionTextAr: '........ هو جهاز يربط الشبكة المحلية (LAN) بشبكة الإنترنت.',
    optionsEn: ['switch', 'modem', 'scanner', 'port'],
    optionsAr: ['المحوّل', 'المودم (Modem)', 'الماسح الضوئي', 'المنفذ'],
    correctAnswerEn: 'modem',
    correctAnswerAr: 'المودم (Modem)',
    explanationAr: 'المودم يربط الشبكة المحلية بالإنترنت عبر خط مزوّد الخدمة.',
    explanationEn: 'A modem connects your LAN to your Internet Service Provider.'
  },
  'db-g6-final-2': {
    questionTextEn: '_____ combines the real world with a virtual world by adding images using computers.',
    questionTextAr: 'يدمج ........ العالم الحقيقي بالعالم الافتراضي عبر إضافة صور بواسطة الكمبيوتر.',
    optionsEn: ['Virtual reality (VR)', 'Augmented reality (AR)', 'A router', 'A switch'],
    optionsAr: ['الواقع الافتراضي (VR)', 'الواقع المعزز (AR)', 'الراوتر', 'المحوّل'],
    correctAnswerEn: 'Augmented reality (AR)',
    correctAnswerAr: 'الواقع المعزز (AR)',
    explanationAr: 'الواقع المعزز (AR) يضيف عناصر رقمية على المشهد الحقيقي أمام المستخدم.',
    explanationEn: 'AR overlays computer-generated images onto the real world.'
  },
  'db-g6-final-3': {
    questionTextEn: '_____ is the latest and most advanced version of a service or product.',
    questionTextAr: '........ هي أحدث وأكثر النسخ تطوراً من أي خدمة أو منتج.',
    optionsEn: ['Cutting-edge technology', 'Traditional technology', 'Wired network', 'A port'],
    optionsAr: ['التكنولوجيا المتطورة (Cutting-edge)', 'التكنولوجيا التقليدية', 'الشبكة السلكية', 'المنفذ'],
    correctAnswerEn: 'Cutting-edge technology',
    correctAnswerAr: 'التكنولوجيا المتطورة (Cutting-edge)',
    explanationAr: 'التكنولوجيا المتطورة تمثل أحدث الابتكارات التقنية مثل الذكاء الاصطناعي والواقع المعزز.',
    explanationEn: 'Cutting-edge technology refers to the newest, most advanced stage of a product or service.'
  },
  'db-g6-final-4': {
    questionTextEn: 'In user experience, _____ means the company and its products are trustworthy.',
    questionTextAr: 'في تجربة المستخدم، تعني ........ أن الشركة ومنتجاتها جديرة بالثقة.',
    optionsEn: ['Findable', 'Usable', 'Credible', 'Desirable'],
    optionsAr: ['قابل للاكتشاف', 'سهل الاستخدام', 'ذو مصداقية (Credible)', 'مرغوب فيه'],
    correctAnswerEn: 'Credible',
    correctAnswerAr: 'ذو مصداقية (Credible)',
    explanationAr: 'المصداقية (Credible) تعني موثوقية الشركة وصدق منتجاتها لدى المستخدمين.',
    explanationEn: 'Credible in UX means users can trust the company and its product.'
  },
  'db-g6-final-5': {
    questionTextEn: 'Switches are intelligent devices that send data to a specific device over a network.',
    questionTextAr: 'المحوّلات (Switches) أجهزة ذكية ترسل البيانات إلى جهاز محدد فقط عبر الشبكة.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationAr: 'صواب: يرسل المحوّل البيانات للجهاز المعني فقط مما يسرّع الشبكة ويقلل التصادم.',
    explanationEn: 'True: Switches route packets strictly to the target device.'
  },
  'db-g6-final-6': {
    questionTextEn: 'VR headsets allow users to see the real world while using them.',
    questionTextAr: 'تتيح نظارات الواقع الافتراضي (VR) للمستخدمين رؤية العالم الحقيقي أثناء ارتدائها.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationAr: 'خطأ: تحجب نظارة VR الرؤية الواقعية لتغمر المستخدم بالكامل داخل البيئة الافتراضية.',
    explanationEn: 'False: VR headsets block out the physical world completely.'
  },
  'db-g6-final-7': {
    questionTextEn: 'Artificial intelligence (AI) is used to unlock your phone with facial recognition.',
    questionTextAr: 'يُستخدم الذكاء الاصطناعي (AI) لفتح قفل هاتفك باستخدام ميزة التعرف على الوجه.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationAr: 'صواب: يعتمد التعرف على الوجه في الهواتف الذكية على خوارزميات الرؤية الحاسوبية بالذكاء الاصطناعي.',
    explanationEn: 'True: Smartphone facial recognition uses AI computer vision models.'
  },
  'db-g6-final-8': {
    questionTextEn: 'User experience (UX) is always positive.',
    questionTextAr: 'تكون تجربة المستخدم (UX) إيجابية دائماً.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationAr: 'خطأ: تجربة المستخدم قد تكون إيجابية أو سلبية تبعاً لمدى سهولة وكفاءة التصميم.',
    explanationEn: 'False: Poor design creates a negative user experience.'
  },
  'db-g6-final-9': {
    questionTextEn: 'Wireless networks connect devices without wiring through _____.',
    questionTextAr: 'تربط الشبكات اللاسلكية الأجهزة دون أسلاك من خلال ........ .',
    optionsEn: ['Wi-Fi', 'ports', 'Router', 'Smart gloves'],
    optionsAr: ['الواي فاي (Wi-Fi)', 'المنافذ', 'الراوتر', 'القفازات الذكية'],
    correctAnswerEn: 'Wi-Fi',
    correctAnswerAr: 'الواي فاي (Wi-Fi)',
    explanationAr: 'تتيح تقنية Wi-Fi توصيل الأجهزة لاسلكياً عبر موجات الراديو دون كابلات.',
    explanationEn: 'Wi-Fi connects devices wirelessly without physical cables.'
  },
  'db-g6-final-10': {
    questionTextEn: 'In wired networks, cables and wires are plugged into holes on devices called _____.',
    questionTextAr: 'في الشبكات السلكية، تُوصّل الكابلات والأسلاك بفتحات في الأجهزة تُسمى ........ .',
    optionsEn: ['Wi-Fi', 'ports', 'Router', 'Smart gloves'],
    optionsAr: ['الواي فاي', 'المنافذ (Ports)', 'الراوتر', 'القفازات الذكية'],
    correctAnswerEn: 'ports',
    correctAnswerAr: 'المنافذ (Ports)',
    explanationAr: 'المنافذ (Ports) هي الفتحات المخصصة لتوصيل كابلات الشبكة والأجهزة الطرفية.',
    explanationEn: 'Ports are the physical sockets on devices where cables plug in.'
  },
  'db-g6-final-11': {
    questionTextEn: 'A _____ connects a modem to different networks and works as a gateway.',
    questionTextAr: 'يربط ........ المودم بالشبكات المختلفة ويعمل كبوابة عبور.',
    optionsEn: ['Wi-Fi', 'ports', 'Router', 'Smart gloves'],
    optionsAr: ['الواي فاي', 'المنافذ', 'الراوتر (Router)', 'القفازات الذكية'],
    correctAnswerEn: 'Router',
    correctAnswerAr: 'الراوتر (Router)',
    explanationAr: 'الراوتر يعمل كبوابة توجّه حركة البيانات بين المودم وأجهزة الشبكة.',
    explanationEn: 'A Router connects networks and acts as a traffic gateway.'
  },
  'db-g6-final-12': {
    questionTextEn: '_____ empower deaf people to translate their signs in real time to spoken or text output.',
    questionTextAr: 'تمكّن ........ الأشخاص الصم من ترجمة لغة الإشارة لحظياً إلى كلام منطوق أو نص مكتوب.',
    optionsEn: ['Wi-Fi', 'ports', 'Router', 'Smart gloves'],
    optionsAr: ['الواي فاي', 'المنافذ', 'الراوتر', 'القفازات الذكية (Smart gloves)'],
    correctAnswerEn: 'Smart gloves',
    correctAnswerAr: 'القفازات الذكية (Smart gloves)',
    explanationAr: 'القفازات الذكية تكنولوجيا مساعدة تلتقط حركات اليد وتترجمها لنص أو صوت فوراً.',
    explanationEn: 'Smart gloves translate sign language gestures into speech or text in real time.'
  },
  'db-g6-final-13': {
    questionTextEn: 'What is the function of a modem regarding the signal from the ISP?',
    questionTextAr: 'ما وظيفة المودم (Modem) بالنسبة للإشارة القادمة من مزود خدمة الإنترنت (ISP)؟',
    correctAnswerEn: 'It converts the signal from the ISP into a format that the local network devices can understand and use.',
    correctAnswerAr: 'يحوّل الإشارة القادمة من مزوّد الخدمة إلى صيغة رقمية تفهمها أجهزة الشبكة المحلية وتستخدمها.',
    explanationAr: 'بدون المودم لا تستطيع أجهزة الشبكة المحلية قراءة إشارات خط الإنترنت الخارجي.',
    explanationEn: 'The modem converts external ISP signals into digital data readable by local devices.'
  },
  'db-g6-final-14': {
    questionTextEn: 'Mention one application of Virtual Reality (VR) in education.',
    questionTextAr: 'اذكر تطبيقاً واحداً للواقع الافتراضي (VR) في مجال التعليم.',
    correctAnswerEn: 'Simulating historical environments, virtual field trips, or practicing complex surgical procedures.',
    correctAnswerAr: 'محاكاة البيئات التاريخية أو الرحلات الميدانية الافتراضية أو التدريب على الجراحات المعقدة.',
    explanationAr: 'يمكّن VR الطلاب من استكشاف المعالم والعلوم بتجربة محاكاة آمنة وتفاعلية.',
    explanationEn: 'VR lets students take virtual field trips or practice complex procedures safely.'
  },
  'db-g6-final-15': {
    questionTextEn: 'What is the main goal of cutting-edge assistive technology?',
    questionTextAr: 'ما هو الهدف الرئيسي للتكنولوجيا المساعدة المتطورة؟',
    correctAnswerEn: 'To help people with disabilities live more independently and improve their quality of life by overcoming barriers.',
    correctAnswerAr: 'مساعدة ذوي الهمم على العيش باستقلالية أكبر وتحسين جودة حياتهم وتجاوز العقبات.',
    explanationAr: 'تهدف التكنولوجيا المساعدة لدمج ذوي الهمم في التعليم والعمل والمجتمع باستقلالية.',
    explanationEn: 'Its goal is empowering people with disabilities to overcome barriers independently.'
  },

  // Exam 4 (`exam-1797772916849`: Prep 1 Final Exam)
  'db-p1-final-1': {
    questionTextEn: "_____ uses the Earth's internal heat to generate electricity.",
    questionTextAr: 'تستخدم ........ الحرارة الداخلية للأرض لتوليد الكهرباء.',
    optionsEn: ['Wind power', 'Geothermal energy', 'Solar energy', 'Hydropower'],
    optionsAr: ['طاقة الرياح', 'الطاقة الحرارية الأرضية', 'الطاقة الشمسية', 'الطاقة الكهرومائية'],
    correctAnswerEn: 'Geothermal energy',
    correctAnswerAr: 'الطاقة الحرارية الأرضية',
    explanationAr: 'الطاقة الحرارية الجوفية تستغل حرارة باطن الأرض المتجددة في إنتاج الكهرباء النظيفة.',
    explanationEn: 'Geothermal energy harnesses underground thermal heat cleanly.'
  },
  'db-p1-final-2': {
    questionTextEn: '_____ is an interface between the user, hardware, and software.',
    questionTextAr: '........ هو واجهة الربط بين المستخدم ومكونات الجهاز المادية والبرمجيات.',
    optionsEn: ['A sensor', 'Operating system', 'A database', 'A query'],
    optionsAr: ['المستشعر', 'نظام التشغيل (OS)', 'قاعدة البيانات', 'الاستعلام'],
    correctAnswerEn: 'Operating system',
    correctAnswerAr: 'نظام التشغيل (OS)',
    explanationAr: 'نظام التشغيل ينسّق العمل بين المستخدم والأجهزة والتطبيقات.',
    explanationEn: 'The Operating System bridges the user, hardware devices, and applications.'
  },
  'db-p1-final-3': {
    questionTextEn: '_____ is a model for providing digital services over the Internet.',
    questionTextAr: '........ هي نموذج لتقديم الخدمات الرقمية عبر شبكة الإنترنت.',
    optionsEn: ['Cloud computing', 'Domain name', 'Primary key', 'Data table'],
    optionsAr: ['الحوسبة السحابية', 'اسم النطاق', 'المفتاح الأساسي', 'جدول البيانات'],
    correctAnswerEn: 'Cloud computing',
    correctAnswerAr: 'الحوسبة السحابية',
    explanationAr: 'الحوسبة السحابية تتيح تشغيل التطبيقات وحفظ البيانات على خوادم عبر الإنترنت.',
    explanationEn: 'Cloud computing delivers computing services and storage online on demand.'
  },
  'db-p1-final-4': {
    questionTextEn: 'The _____ is a graphical interface designed specifically to interact with data in a database.',
    questionTextAr: '........ هو واجهة رسومية مصممة خصيصاً للتفاعل مع البيانات في قاعدة البيانات وإدخالها.',
    optionsEn: ['query', 'form', 'driver', 'port'],
    optionsAr: ['الاستعلام (Query)', 'النموذج (Form)', 'برنامج التعريف', 'المنفذ'],
    correctAnswerEn: 'form',
    correctAnswerAr: 'النموذج (Form)',
    explanationAr: 'النموذج (Form) يسهل إدخال وعرض وتعديل سجلات قاعدة البيانات بواجهة منظمة.',
    explanationEn: 'A Form provides a clean graphical interface for entering and viewing database records.'
  },
  'db-p1-final-5': {
    questionTextEn: 'INSTAPAY is a mobile application licensed by the Central Bank of Egypt.',
    questionTextAr: 'تطبيق إنستاباي (INSTAPAY) هو تطبيق هاتف مرخص من البنك المركزي المصري.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationAr: 'صواب: تطبيق إنستاباي مرخص رسمياً من البنك المركزي المصري للتحويلات اللحظية الآمنة.',
    explanationEn: 'True: InstaPay is officially licensed by the Central Bank of Egypt.'
  },
  'db-p1-final-6': {
    questionTextEn: 'If you download a compressed file, you must unzip it first before installing the program.',
    questionTextAr: 'عند تنزيل ملف مضغوط، يجب فك ضغطه أولاً قبل تثبيت البرنامج.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationAr: 'صواب: يجب استخراج الملفات المضغوطة (.zip/.rar) للوصول إلى ملف التثبيت Setup.',
    explanationEn: 'True: Compressed archives must be extracted before running installation files.'
  },
  'db-p1-final-7': {
    questionTextEn: 'During a Google Meet session, you should keep your microphone on while others speak.',
    questionTextAr: 'أثناء جلسة Google Meet، يجب إبقاء الميكروفون مفتوحاً بينما يتحدث الآخرون.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationAr: 'خطأ: من آداب الاجتماعات الرقمية كتم الميكروفون أثناء حديث الآخرين لمنع التشويش.',
    explanationEn: 'False: Mute your microphone while others speak to keep audio clear.'
  },
  'db-p1-final-8': {
    questionTextEn: 'The value of the primary key can be repeated within the same database table.',
    questionTextAr: 'يمكن تكرار قيمة المفتاح الأساسي (Primary Key) داخل نفس جدول قاعدة البيانات.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationAr: 'خطأ: المفتاح الأساسي فريد لكل سجل ولا يتكرر أبداً داخل الجدول نفسه.',
    explanationEn: 'False: A Primary Key uniquely identifies each record and must never repeat.'
  },
  'db-p1-final-9': {
    questionTextEn: 'To communicate with connected hardware, the operating system installs a special program called a _____.',
    questionTextAr: 'للتواصل مع الأجهزة الموصولة، يثبت نظام التشغيل برنامجاً خاصاً يُسمى ........ .',
    optionsEn: ['driver', 'Control Panel', '@', 'Queries'],
    optionsAr: ['برنامج التعريف (Driver)', 'لوحة التحكم', '@', 'الاستعلامات'],
    correctAnswerEn: 'driver',
    correctAnswerAr: 'برنامج التعريف (Driver)',
    explanationAr: 'التعريف (Driver) يترجم أوامر نظام التشغيل لتشغيل الطابعة أو الشاشة أو أي ملحق.',
    explanationEn: 'A Driver enables the OS to control connected hardware peripherals.'
  },
  'db-p1-final-10': {
    questionTextEn: 'You can uninstall an unused program from your computer through the _____.',
    questionTextAr: 'يمكنك إزالة برنامج غير مستخدم من جهاز الكمبيوتر عبر ........ .',
    optionsEn: ['driver', 'Control Panel', '@', 'Queries'],
    optionsAr: ['برنامج التعريف', 'لوحة التحكم (Control Panel)', '@', 'الاستعلامات'],
    correctAnswerEn: 'Control Panel',
    correctAnswerAr: 'لوحة التحكم (Control Panel)',
    explanationAr: 'تُستخدم لوحة التحكم (Control Panel) لإدارة وإلغاء تثبيت البرامج بطريقة آمنة.',
    explanationEn: 'Control Panel lets you safely uninstall unused programs in Windows.'
  },
  'db-p1-final-11': {
    questionTextEn: 'The _____ symbol separates the username from the domain name in an email address.',
    questionTextAr: 'يفصل رمز ........ بين اسم المستخدم واسم النطاق في عنوان البريد الإلكتروني.',
    optionsEn: ['driver', 'Control Panel', '@', 'Queries'],
    optionsAr: ['التعريف', 'لوحة التحكم', '@', 'الاستعلامات'],
    correctAnswerEn: '@',
    correctAnswerAr: '@',
    explanationAr: 'الرمز @ أساسي في كل بريد إلكتروني، قبله اسم المستخدم وبعده اسم النطاق مثل gmail.com.',
    explanationEn: 'Every email address separates the username and domain with the @ symbol.'
  },
  'db-p1-final-12': {
    questionTextEn: '_____ are tools used to obtain data from a database according to specific criteria.',
    questionTextAr: '........ هي أدوات تُستخدم لاستخراج بيانات من قاعدة البيانات وفق شروط ومعايير محددة.',
    optionsEn: ['driver', 'Control Panel', '@', 'Queries'],
    optionsAr: ['برنامج التعريف', 'لوحة التحكم', '@', 'الاستعلامات (Queries)'],
    correctAnswerEn: 'Queries',
    correctAnswerAr: 'الاستعلامات (Queries)',
    explanationAr: 'تبحث الاستعلامات (Queries) داخل الجداول وتصفي السجلات المطابقة لشروطك.',
    explanationEn: 'Queries filter and retrieve database records matching specific criteria.'
  },
  'db-p1-final-13': {
    questionTextEn: 'Mention one benefit of using electric vehicles instead of fuel-powered cars.',
    questionTextAr: 'اذكر فائدة واحدة لاستخدام السيارات الكهربائية بدلاً من السيارات العاملة بالوقود.',
    correctAnswerEn: 'Reducing pollution/emissions, environmental protection, or energy efficiency',
    correctAnswerAr: 'تقليل التلوث وانبعاثات الكربون، وحماية البيئة، وترشيد استهلاك الطاقة.',
    explanationAr: 'السيارات الكهربائية من أهم تطبيقات التكنولوجيا الخضراء للحفاظ على البيئة.',
    explanationEn: 'Electric vehicles cut harmful exhaust emissions and improve energy efficiency.'
  },
  'db-p1-final-14': {
    questionTextEn: 'Mention one advantage of using email.',
    questionTextAr: 'اذكر ميزة واحدة لاستخدام البريد الإلكتروني (Email).',
    correctAnswerEn: 'Speed, Cost-effectiveness (Free), Ease of communication, or sending attachments',
    correctAnswerAr: 'السرعة الفائقة، المجانية وتوفير التكلفة، سهولة التواصل، وإرسال الملفات والمرفقات.',
    explanationAr: 'البريد الإلكتروني وسيلة اتصال رسمية سريعة وموثوقة لتبادل الرسائل والملفات.',
    explanationEn: 'Email enables fast, free communication with file attachments worldwide.'
  },
  'db-p1-final-15': {
    questionTextEn: 'What is the first stage of executing a digital project?',
    questionTextAr: 'ما هي المرحلة الأولى عند تنفيذ أي مشروع رقمي؟',
    correctAnswerEn: 'Initiation (Project Initiation / Start of project)',
    correctAnswerAr: 'مرحلة البدء / التهيئة (Project Initiation) وتحديد الفكرة والأهداف.',
    explanationAr: 'تبدأ دورة المشروع الرقمي بتحديد الفكرة والهدف ونطاق العمل في مرحلة البدء.',
    explanationEn: 'Initiation defines the project goal, scope, and starting plan.'
  }
};
