export interface PrebakedBilingualEntry {
  questionTextAr?: string;
  questionTextEn?: string;
  optionsAr?: string[];
  optionsEn?: string[];
  optionsEnAlt?: string[];
  correctAnswerAr?: string;
  correctAnswerEn?: string;
  keywordsAr?: string[];
  keywordsEn?: string[];
  explanationAr?: string;
  explanationEn?: string;
}

/**
 * Complete Pre-Baked Bilingual Entries for:
 * - Grade 4 ICT Languages Term 1 (g4-mcq-*, g4-tf-*, g4-comp-*, g4-ans-*, g4-w*-*)
 * - Grade 6 ICT Languages Term 1 (g6-q1..16)
 * - Prep 1 ICT Languages Term 1 (p1-q1..28)
 * - Prep 3 ICT & AI 2026/2027 (p3-q1..15)
 */
export const PREBAKED_G4_TO_PREP3_BILINGUAL: Record<string, PrebakedBilingualEntry> = {
  // =========================================================================
  // GRADE 4 ICT TERM 1 — MCQ, T/F, COMPLETE, SHORT ANSWER, WEEKS 1–12
  // =========================================================================
  'g4-mcq-1': {
    questionTextEn: 'GPS relies on ........... to determine places and locations.',
    questionTextAr: 'يعتمد نظام تحديد المواقع العالمي (GPS) على ........... لتحديد الأماكن والمواقع.',
    optionsEn: ['Satellite', 'GPR', 'Magnetometer', 'Keyboard'],
    optionsAr: ['الأقمار الصناعية (Satellite)', 'الرادار المخترق للأرض (GPR)', 'مقياس المغناطيسية', 'لوحة المفاتيح'],
    correctAnswerEn: 'Satellite',
    correctAnswerAr: 'الأقمار الصناعية (Satellite)',
    explanationEn: 'GPS (Global Positioning System) uses satellites orbiting Earth to pinpoint exact locations.',
    explanationAr: 'يستخدم نظام GPS الأقمار الصناعية التي تدور حول الأرض لتحديد المواقع والإحداثيات بدقة.'
  },
  'g4-mcq-2': {
    questionTextEn: '........... is considered from the hardware components of the computer.',
    questionTextAr: 'تُعتبر ........... من المكونات المادية (Hardware) لجهاز الكمبيوتر.',
    optionsEn: ['PowerPoint', 'Browser', 'The CPU', 'Windows'],
    optionsAr: ['برنامج PowerPoint', 'المتصفح (Browser)', 'وحدة المعالجة المركزية (CPU)', 'نظام التشغيل Windows'],
    correctAnswerEn: 'The CPU',
    correctAnswerAr: 'وحدة المعالجة المركزية (CPU)',
    explanationEn: 'The CPU (Central Processing Unit) is a physical hardware component; PowerPoint, Browser, and Windows are software.',
    explanationAr: 'وحدة المعالجة المركزية (CPU) جزء مادي ملموس داخل الكمبيوتر، أما البقية فهي برمجيات.'
  },
  'g4-mcq-3': {
    questionTextEn: 'A common graph is a ........... graph.',
    questionTextAr: 'أشهر أنواع الرسوم البيانية المستخدمة لعرض البيانات هو الرسم البياني ........... .',
    optionsEn: ['Bar', 'Table', 'Art', 'Word'],
    optionsAr: ['العمودي (Bar)', 'الجدول (Table)', 'الفن (Art)', 'وورد (Word)'],
    correctAnswerEn: 'Bar',
    correctAnswerAr: 'العمودي (Bar)',
    explanationEn: 'A Bar graph is the most common chart used to display and compare different sets of collected data.',
    explanationAr: 'الرسم البياني العمودي (Bar Graph) هو الأكثر شيوعاً لعرض البيانات ومقارنة الفئات بوضوح.'
  },
  'g4-mcq-4': {
    questionTextEn: '........... helps visually impaired people interact with and enlarge the computer screen.',
    questionTextAr: 'تساعد ........... الأشخاص ضعاف البصر على التفاعل مع شاشة الكمبيوتر وتكبيرها.',
    optionsEn: ['Screen reader', 'Screen magnification', 'GPS', 'Printer'],
    optionsAr: ['قارئ الشاشة', 'برمجيات تكبير الشاشة', 'نظام GPS', 'الطابعة'],
    correctAnswerEn: 'Screen magnification',
    correctAnswerAr: 'برمجيات تكبير الشاشة',
    explanationEn: 'Screen magnification software enlarges everything on a computer screen so people with poor vision can see clearly.',
    explanationAr: 'تعمل برمجيات تكبير الشاشة على تكبير النصوص والصور لتسهيل الرؤية لضعاف البصر.'
  },
  'g4-mcq-5': {
    questionTextEn: 'The ........... device is used to detect metallic coins and minerals buried underground.',
    questionTextAr: 'يُستخدم جهاز ........... لاكتشاف العملات المعدنية والمعادن المدفونة تحت الأرض.',
    optionsEn: ['Magnetometer', 'GPS', 'Printer', 'Microphone'],
    optionsAr: ['مقياس المغناطيسية (Magnetometer)', 'نظام GPS', 'الطابعة', 'الميكروفون'],
    correctAnswerEn: 'Magnetometer',
    correctAnswerAr: 'مقياس المغناطيسية (Magnetometer)',
    explanationEn: 'A Magnetometer measures magnetic fields to find underground metals.',
    explanationAr: 'يقيس جهاز Magnetometer المجال المغناطيسي للكشف عن المعادن والقطع المعدنية تحت الأرض.'
  },
  'g4-mcq-6': {
    questionTextEn: 'Archaeologists use ........... to discover buried non-metallic objects beneath the Earth surface without digging.',
    questionTextAr: 'يستخدم علماء الآثار ........... لاكتشاف الأجسام غير المعدنية المدفونة تحت سطح الأرض دون حفر.',
    optionsEn: ['GPR (Ground Penetrating Radar)', 'Speakers', 'Scanner', 'Pascaline'],
    optionsAr: ['الرادار المخترق للأرض (GPR)', 'السماعات', 'الماسح الضوئي', 'آلة باسكالين'],
    correctAnswerEn: 'GPR (Ground Penetrating Radar)',
    correctAnswerAr: 'الرادار المخترق للأرض (GPR)',
    explanationEn: 'Ground Penetrating Radar (GPR) sends waves underground to locate buried structures and objects.',
    explanationAr: 'يرسل الرادار المخترق للأرض (GPR) موجات تحت التربة لتحديد مواقع الآثار والهياكل المدفونة دون حفر.'
  },
  'g4-mcq-7': {
    questionTextEn: 'The ........... machine was an early mechanical calculator invented during the Mechanical Age.',
    questionTextAr: 'كانت آلة ........... من أوائل الآلات الحاسبة الميكانيكية التي اخترعت في عصر الثورة الميكانيكية.',
    optionsEn: ['Pascaline', 'Abacus', 'Laptop', 'Telegraph'],
    optionsAr: ['باسكالين (Pascaline)', 'العداد الرقمي (Abacus)', 'اللابتوب', 'التلغراف'],
    correctAnswerEn: 'Pascaline',
    correctAnswerAr: 'باسكالين (Pascaline)',
    explanationEn: 'Pascaline is an early mechanical calculator from the Mechanical Age (1450–1840).',
    explanationAr: 'تُعد آلة باسكالين (Pascaline) أقدم آلة حاسبة ميكانيكية ظهرت في العصر الميكانيكي.'
  },
  'g4-mcq-8': {
    questionTextEn: 'Electricity was first used for communication during the ........... Age.',
    questionTextAr: 'تم استخدام الكهرباء لأول مرة في مجال الاتصالات خلال عصر الثورة ........... .',
    optionsEn: ['Pre-Mechanical', 'Mechanical', 'Electro-Mechanical', 'Stone'],
    optionsAr: ['ما قبل الميكانيكية', 'الميكانيكية', 'الكهروميكانيكية', 'الحجري'],
    correctAnswerEn: 'Electro-Mechanical',
    correctAnswerAr: 'الكهروميكانيكية',
    explanationEn: 'The Electro-Mechanical Age (1840–1940) saw the invention of the Telegraph and Telephone using electricity.',
    explanationAr: 'شهد عصر الثورة الكهروميكانيكية (1840–1940) استخدام الكهرباء في اختراع التلغراف والهاتف.'
  },
  'g4-mcq-9': {
    questionTextEn: 'Which of the following is an OUTPUT device?',
    questionTextAr: 'أي مما يلي يُعد من وحدات الإخراج (Output Device)؟',
    optionsEn: ['Keyboard', 'Mouse', 'Printer', 'Microphone'],
    optionsAr: ['لوحة المفاتيح', 'الفأرة', 'الطابعة (Printer)', 'الميكروفون'],
    correctAnswerEn: 'Printer',
    correctAnswerAr: 'الطابعة (Printer)',
    explanationEn: 'A Printer outputs text and images onto paper, while Keyboard, Mouse, and Microphone are input devices.',
    explanationAr: 'الطابعة تُخرج النصوص والصور على الورق، بينما لوحة المفاتيح والفأرة والميكروفون وحدات إدخال.'
  },
  'g4-mcq-10': {
    questionTextEn: 'The ........... manages computer hardware and lets the user run programs like Word and PowerPoint.',
    questionTextAr: 'يدير ........... مكونات الكمبيوتر ويتيح للمستخدم تشغيل برامج مثل Word وPowerPoint.',
    optionsEn: ['Operating System (Windows)', 'Keyboard', 'Scanner', 'Speaker'],
    optionsAr: ['نظام التشغيل (Windows)', 'لوحة المفاتيح', 'الماسح الضوئي', 'السماعات'],
    correctAnswerEn: 'Operating System (Windows)',
    correctAnswerAr: 'نظام التشغيل (Windows)',
    explanationEn: 'The Operating System (OS) acts as the essential bridge between software, CPU, and the user.',
    explanationAr: 'يعمل نظام التشغيل كوسيط أساسي بين المستخدم والبرمجيات والمعالج لإدارة كافة المهام.'
  },
  'g4-mcq-11': {
    questionTextEn: 'Which of the following is a trusted Egyptian digital library for students?',
    questionTextAr: 'أي مما يلي يُعد مكتبة رقمية مصرية موثوقة للطلاب؟',
    optionsEn: ['Egyptian Knowledge Bank (EKB)', 'Unknown Pop-up Ads', 'Spam Emails', 'Random Social Posts'],
    optionsAr: ['بنك المعرفة المصري (EKB)', 'الإعلانات المنبثقة المجهولة', 'رسائل البريد المزعجة', 'منشورات عشوائية'],
    correctAnswerEn: 'Egyptian Knowledge Bank (EKB)',
    correctAnswerAr: 'بنك المعرفة المصري (EKB)',
    explanationEn: 'EKB is an official, reliable source of verified educational knowledge.',
    explanationAr: 'بنك المعرفة المصري (EKB) منصة وطنية مجانية توفر مصادر تعليمية وعلمية موثقة ومجانية.'
  },
  'g4-mcq-12': {
    questionTextEn: 'To search for an exact phrase on the Internet without changing word order, put it inside ........... .',
    questionTextAr: 'للبحث عن جملة محددة تماماً على الإنترنت دون تغيير ترتيب كلماتها، نضعها بين ........... .',
    optionsEn: ['Quotation marks (" ")', 'Minus sign (-)', 'Question mark (?)', 'Brackets [ ]'],
    optionsAr: ['علامتي التنصيص (" ")', 'علامة الطرح (-)', 'علامة الاستفهام (؟)', 'أقواس مربعة [ ]'],
    correctAnswerEn: 'Quotation marks (" ")',
    correctAnswerAr: 'علامتي التنصيص (" ")',
    explanationEn: 'Wrapping keywords in quotation marks (" ") narrows search results to that exact phrase.',
    explanationAr: 'وضع الجملة بين علامتي التنصيص يحصر نتائج البحث في الصفحات التي تطابق نفس العبارة بالترتيب.'
  },
  'g4-mcq-13': {
    questionTextEn: 'To exclude unwanted words from your search engine results, put the ........... symbol before the word.',
    questionTextAr: 'لاستبعاد كلمات غير مرغوب فيها من نتائج محرك البحث، نضع رمز ........... قبل الكلمة.',
    optionsEn: ['-', '+', '*', '@'],
    optionsAr: ['-', '+', '*', '@'],
    correctAnswerEn: '-',
    correctAnswerAr: '-',
    explanationEn: 'Using (-) before a word tells the search engine to ignore pages containing that word.',
    explanationAr: 'وضع علامة الطرح (-) قبل أي كلمة يستبعد الصفحات التي تحتوي عليها من نتائج البحث.'
  },
  'g4-mcq-14': {
    questionTextEn: 'A strong password should contain at least ........... characters including letters, numbers, and symbols.',
    questionTextAr: 'يجب أن تتكون كلمة المرور القوية من ........... أحرف على الأقل تشمل حروفاً وأرقاماً ورموزاً.',
    optionsEn: ['8', '2', '3', '4'],
    optionsAr: ['8', '2', '3', '4'],
    correctAnswerEn: '8',
    correctAnswerAr: '8',
    explanationEn: 'Strong passwords have at least 8 mixed characters and should never include your birthday or name.',
    explanationAr: 'كلمة المرور القوية لا تقل عن 8 خانات متنوعة وتبتعد عن الاسم أو تاريخ الميلاد.'
  },
  'g4-mcq-15': {
    questionTextEn: 'Websites ending with ........... belong to trusted educational institutions such as schools and universities.',
    questionTextAr: 'المواقع الإلكترونية التي تنتهي بالامتداد ........... تنتمي لمؤسسات تعليمية موثوقة كالمدارس والجامعات.',
    optionsEn: ['.edu', '.com', '.game', '.ads'],
    optionsAr: ['.edu', '.com', '.game', '.ads'],
    correctAnswerEn: '.edu',
    correctAnswerAr: '.edu',
    explanationEn: '.edu stands for Education and .gov stands for Government.',
    explanationAr: 'النطاق .edu مخصص للمؤسسات التعليمية (Education) و.gov للجهات الحكومية.'
  },
  'g4-mcq-16': {
    questionTextEn: 'Before tagging your friend in a photo on social media, you must ........... .',
    questionTextAr: 'قبل الإشارة لصديقك (Tag) في صورة على مواقع التواصل الاجتماعي، يجب عليك ........... .',
    optionsEn: ['ask their permission first', 'share their password', 'ignore them', 'post it secretly'],
    optionsAr: ['الاستئذان منه أولاً', 'مشاركة كلمة مروره', 'تجاهله', 'نشرها سراً'],
    correctAnswerEn: 'ask their permission first',
    correctAnswerAr: 'الاستئذان منه أولاً',
    explanationEn: 'Asking permission respects your friends’ privacy and digital rights.',
    explanationAr: 'استئذان الأصدقاء قبل الإشارة إليهم يحترم خصوصيتهم وحقوقهم الرقمية.'
  },
  'g4-tf-1': {
    questionTextEn: 'Software refers to the physical parts of the computer.',
    questionTextAr: 'تشير البرمجيات (Software) إلى الأجزاء المادية الملموسة من جهاز الكمبيوتر.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationEn: 'Hardware refers to the physical parts; Software refers to programs and applications.',
    explanationAr: 'عبارة خاطئة: المكونات المادية (Hardware) هي الأجزاء الملموسة، أما البرمجيات (Software) فهي البرامج والتطبيقات.'
  },
  'g4-tf-2': {
    questionTextEn: 'When the mouse cursor isn’t working, uninstall and reinstall the app.',
    questionTextAr: 'عندما لا يعمل مؤشر الفأرة (Mouse)، يجب عليك إلغاء تثبيت التطبيق وإعادة تثبيته.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationEn: 'Check that the mouse cable is connected to the motherboard (or check batteries) and restart the device.',
    explanationAr: 'عبارة خاطئة: عند تعطل الفأرة نتحقق من توصيل الكابل باللوحة الأم أو سلامة البطاريات ثم نعيد تشغيل الجهاز.'
  },
  'g4-tf-3': {
    questionTextEn: 'The GPR device is used to find objects under the surface of the Earth.',
    questionTextAr: 'يُستخدم جهاز الرادار المخترق للأرض (GPR) للعثور على الأجسام المدفونة تحت سطح الأرض.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'Ground Penetrating Radar scans underground without digging.',
    explanationAr: 'عبارة صحيحة: يقوم الرادار المخترق للأرض (GPR) بمسح الطبقات تحت الأرض دون الحاجة للحفر.'
  },
  'g4-tf-4': {
    questionTextEn: 'The best way to interpret a lot of data is to look for trends in the information.',
    questionTextAr: 'أفضل طريقة لتفسير كمية كبيرة من البيانات هي البحث عن الأنماط والاتجاهات المتكررة فيها.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'Spotting trends helps researchers understand large datasets clearly.',
    explanationAr: 'عبارة صحيحة: اكتشاف الأنماط والاتجاهات (Trends) يساعد الباحثين على استخلاص النتائج بوضوح.'
  },
  'g4-tf-5': {
    questionTextEn: 'Braille terminals allow blind people to read text through touch.',
    questionTextAr: 'تتيح شاشات أو أطراف برايل (Braille Terminals) للمكفوفين قراءة النصوص عن طريق اللمس.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'Braille converts digital text into raised dots that blind users feel with their fingers.',
    explanationAr: 'عبارة صحيحة: تحوّل طريقة برايل النصوص الرقمية إلى نقاط بارزة يقرأها المكفوفون باللمس.'
  },
  'g4-tf-6': {
    questionTextEn: 'Downloaded files from the Internet are usually found inside the Downloads folder.',
    questionTextAr: 'تُحفظ الملفات التي يتم تنزيلها من الإنترنت عادةً داخل مجلد التنزيلات (Downloads).',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'Browsers save downloaded PDFs, images, and installers into Downloads by default.',
    explanationAr: 'عبارة صحيحة: تحفظ المتصفحات الملفات المحمّلة تلقائياً في مجلد Downloads.'
  },
  'g4-tf-7': {
    questionTextEn: 'It is safe to share your home address and password with people you meet online.',
    questionTextAr: 'من الآمن مشاركة عنوان منزلك وكلمة مرورك مع الأشخاص الذين تقابلهم عبر الإنترنت.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationEn: 'Never share personal information or passwords with strangers online.',
    explanationAr: 'عبارة خاطئة: يجب عدم مشاركة بياناتك الشخصية أو كلمات المرور مع الغرباء أبداً.'
  },
  'g4-tf-8': {
    questionTextEn: 'If someone bullies you online, you should block them and tell a trusted adult such as your parent or teacher.',
    questionTextAr: 'إذا تنمّر عليك شخص عبر الإنترنت، يجب عليك حظره وإبلاغ شخص بالغ موثوق كوالديك أو معلمك.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'Never respond angrily; block the bully and inform a parent or teacher immediately.',
    explanationAr: 'عبارة صحيحة: الحظر الفوري وإبلاغ ولي الأمر أو المعلم هما التصرف الصحيح لحماية نفسك.'
  },
  'g4-tf-9': {
    questionTextEn: 'Using the same password for all your online accounts keeps your data safer.',
    questionTextAr: 'استخدام نفس كلمة المرور لجميع حساباتك على الإنترنت يجعل بياناتك أكثر أماناً.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationEn: 'If one account is hacked, all accounts using that same password become vulnerable.',
    explanationAr: 'عبارة خاطئة: توحيد كلمة المرور يعرّض جميع حساباتك للخطر إذا تم اختراق حساب واحد.'
  },
  'g4-tf-10': {
    questionTextEn: 'Articles written with many spelling errors and personal opinions are always reliable sources.',
    questionTextAr: 'المقالات المكتوبة بأخطاء إملائية كثيرة وتعبر عن آراء شخصية هي دائماً مصادر موثوقة.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationEn: 'Reliable scientific sources are accurate, well-written, and based on verified facts.',
    explanationAr: 'عبارة خاطئة: المصادر الموثوقة تتميز بالدقة العلمية وخلوها من الأخطاء الإملائية والتحيز الشخصي.'
  },
  'g4-comp-1': {
    questionTextEn: 'A ........... is a metal detector used to locate buried minerals underground.',
    questionTextAr: 'يُعد ........... جهازاً للكشف عن المعادن يُستخدم لتحديد أماكن المعادن المدفونة تحت الأرض.',
    optionsEn: ['Magnetometer', 'Screen reader', 'Ctrl + Alt + Del', 'Data analysis'],
    optionsAr: ['مقياس المغناطيسية', 'قارئ الشاشة', 'Ctrl + Alt + Del', 'تحليل البيانات'],
    correctAnswerEn: 'Magnetometer',
    correctAnswerAr: 'مقياس المغناطيسية',
    keywordsEn: ['magnetometer', 'gpr'],
    keywordsAr: ['مقياس المغناطيسية', 'ماجنيتوميتر', 'magnetometer'],
    explanationEn: 'A Magnetometer detects metals and minerals underground without digging.',
    explanationAr: 'يقيس مقياس المغناطيسية (Magnetometer) المجال المغناطيسي لاكتشاف المعادن المدفونة دون حفر.'
  },
  'g4-comp-2': {
    questionTextEn: '........... allows blind people to use computers by turning screen text into audio.',
    questionTextAr: 'يتيح ........... للمكفوفين استخدام الكمبيوتر عبر تحويل النصوص المعروضة على الشاشة إلى صوت مسموع.',
    optionsEn: ['Magnetometer', 'Screen reader', 'Ctrl + Alt + Del', 'Data analysis'],
    optionsAr: ['مقياس المغناطيسية', 'قارئ الشاشة', 'Ctrl + Alt + Del', 'تحليل البيانات'],
    correctAnswerEn: 'Screen reader',
    correctAnswerAr: 'قارئ الشاشة',
    keywordsEn: ['screen reader', 'screen readers', 'braille'],
    keywordsAr: ['قارئ الشاشة', 'قارئات الشاشة', 'screen reader'],
    explanationEn: 'Screen readers convert written text on the screen into spoken words for blind users.',
    explanationAr: 'تقوم برامج قارئ الشاشة (Screen Reader) بقراءة النصوص بصوت مسموع لمساعدة المكفوفين.'
  },
  'g4-comp-3': {
    questionTextEn: 'If your screen freezes press ........... + ........... + ........... .',
    questionTextAr: 'إذا توقفت الشاشة عن الاستجابة (تجمدت)، اضغط على مفاتيح ........... .',
    optionsEn: ['Magnetometer', 'Screen reader', 'Ctrl + Alt + Del', 'Data analysis'],
    optionsAr: ['مقياس المغناطيسية', 'قارئ الشاشة', 'Ctrl + Alt + Del', 'تحليل البيانات'],
    correctAnswerEn: 'Ctrl + Alt + Del',
    correctAnswerAr: 'Ctrl + Alt + Del',
    keywordsEn: ['ctrl', 'alt', 'del', 'delete'],
    keywordsAr: ['ctrl', 'alt', 'del'],
    explanationEn: 'Pressing Ctrl + Alt + Del opens system options / Task Manager to unfreeze the computer.',
    explanationAr: 'يفتح الاختصار Ctrl + Alt + Del مدير المهام لإنهاء البرنامج المتوقف وإعادة الاستجابة للشاشة.'
  },
  'g4-comp-4': {
    questionTextEn: '........... includes reviewing and interpreting the collected data.',
    questionTextAr: 'يشمل ........... مراجعة البيانات التي تم جمعها وتفسيرها لاستخلاص النتائج.',
    optionsEn: ['Magnetometer', 'Screen reader', 'Ctrl + Alt + Del', 'Data analysis'],
    optionsAr: ['مقياس المغناطيسية', 'قارئ الشاشة', 'Ctrl + Alt + Del', 'تحليل البيانات'],
    correctAnswerEn: 'Data analysis',
    correctAnswerAr: 'تحليل البيانات',
    keywordsEn: ['analysis', 'analyzing', 'data analysis'],
    keywordsAr: ['تحليل البيانات', 'التحليل', 'analysis'],
    explanationEn: 'Analysis is the step where collected data is reviewed and interpreted to find patterns.',
    explanationAr: 'تحليل البيانات (Data Analysis) هو المرحلة التي تُراجع فيها البيانات لاكتشاف الأنماط والاتجاهات.'
  },
  'g4-comp-5': {
    questionTextEn: 'The ........... is used to enter letters and numbers into the computer.',
    questionTextAr: 'تُستخدم ........... لإدخال الحروف والأرقام إلى جهاز الكمبيوتر.',
    optionsEn: ['Keyboard', 'Cyberbullying', 'Antivirus', 'Egyptian Knowledge Bank (EKB)'],
    optionsAr: ['لوحة المفاتيح', 'التنمر الإلكتروني', 'مكافح الفيروسات', 'بنك المعرفة المصري'],
    correctAnswerEn: 'Keyboard',
    correctAnswerAr: 'لوحة المفاتيح',
    keywordsEn: ['keyboard'],
    keywordsAr: ['لوحة المفاتيح', 'كيبورد', 'keyboard'],
    explanationEn: 'The Keyboard is the primary text input hardware device.',
    explanationAr: 'لوحة المفاتيح (Keyboard) هي وحدة الإدخال الأساسية لكتابة الحروف والأرقام والأوامر.'
  },
  'g4-comp-6': {
    questionTextEn: '........... is repeated unkind behavior toward someone via online posts or messages.',
    questionTextAr: '........... هو تصرف عدائي متكرر تجاه شخص آخر عبر المنشورات أو الرسائل الرقمية.',
    optionsEn: ['Keyboard', 'Cyberbullying', 'Antivirus', 'Egyptian Knowledge Bank (EKB)'],
    optionsAr: ['لوحة المفاتيح', 'التنمر الإلكتروني', 'مكافح الفيروسات', 'بنك المعرفة المصري'],
    correctAnswerEn: 'Cyberbullying',
    correctAnswerAr: 'التنمر الإلكتروني',
    keywordsEn: ['cyberbullying', 'bullying'],
    keywordsAr: ['التنمر الإلكتروني', 'التنمر', 'cyberbullying'],
    explanationEn: 'Cyberbullying means harming or harassing others using digital communication tools.',
    explanationAr: 'التنمر الإلكتروني (Cyberbullying) يعني الإساءة المتكررة للآخرين عبر وسائل التواصل الرقمية.'
  },
  'g4-comp-7': {
    questionTextEn: 'Software that protects your computer from harmful files and viruses is called ........... .',
    questionTextAr: 'تُسمى البرامج التي تحمي جهاز الكمبيوتر من الملفات الضارة والفيروسات ببرامج ........... .',
    optionsEn: ['Keyboard', 'Cyberbullying', 'Antivirus', 'Egyptian Knowledge Bank (EKB)'],
    optionsAr: ['لوحة المفاتيح', 'التنمر الإلكتروني', 'مكافح الفيروسات', 'بنك المعرفة المصري'],
    correctAnswerEn: 'Antivirus',
    correctAnswerAr: 'مكافح الفيروسات',
    keywordsEn: ['antivirus', 'anti-virus'],
    keywordsAr: ['مكافح الفيروسات', 'مضاد الفيروسات', 'antivirus'],
    explanationEn: 'Antivirus programs scan, detect, and remove viruses before they damage your files.',
    explanationAr: 'تفحص برامج مكافحة الفيروسات (Antivirus) الملفات وتكشف الفيروسات وتزيلها لحماية بياناتك.'
  },
  'g4-comp-8': {
    questionTextEn: 'The ........... is a reliable Egyptian online source full of free educational materials.',
    questionTextAr: 'يُعد ........... مصدراً مصرياً رقمياً موثوقاً مليئاً بالمواد التعليمية المجانية.',
    optionsEn: ['Keyboard', 'Cyberbullying', 'Antivirus', 'Egyptian Knowledge Bank (EKB)'],
    optionsAr: ['لوحة المفاتيح', 'التنمر الإلكتروني', 'مكافح الفيروسات', 'بنك المعرفة المصري'],
    correctAnswerEn: 'Egyptian Knowledge Bank (EKB)',
    correctAnswerAr: 'بنك المعرفة المصري',
    keywordsEn: ['ekb', 'egyptian knowledge bank'],
    keywordsAr: ['بنك المعرفة المصري', 'بنك المعرفة', 'ekb'],
    explanationEn: 'Egyptian Knowledge Bank (EKB) gives students access to trusted digital books and videos.',
    explanationAr: 'يوفر بنك المعرفة المصري (EKB) كتباً ومراجع ومقاطع فيديو تعليمية موثوقة مجاناً.'
  },
  'g4-ans-1': {
    questionTextEn: 'Define assistive technology and give an example.',
    questionTextAr: 'عرّف التكنولوجيا المساعدة (Assistive Technology) واذكر مثالاً عليها.',
    correctAnswerEn: 'Technology that helps People of Determination perform daily tasks easily. Examples: Screen readers, Screen magnification software, Hearing aids, or Braille terminal.',
    correctAnswerAr: 'هي تكنولوجيا تساعد أصحاب الهمم على أداء المهام اليومية بسهولة. أمثلة: قارئات الشاشة، مكبرات الشاشة، سماعات الأذن الطبية، وطريقة برايل.',
    keywordsEn: ['people of determination', 'helps', 'screen reader', 'magnification', 'hearing', 'braille'],
    keywordsAr: ['أصحاب الهمم', 'ذوي الهمم', 'قارئ الشاشة', 'مكبر الشاشة', 'سماعات', 'برايل'],
    explanationEn: 'Assistive technology empowers people with disabilities (People of Determination) to learn, communicate, and work independently.',
    explanationAr: 'تمكّن التكنولوجيا المساعدة ذوي الهمم من التعلم والتواصل والعمل باستقلالية تامة.'
  },
  'g4-ans-2': {
    questionTextEn: 'Who is the most important element of the computer system?',
    questionTextAr: 'من هو العنصر الأهم في نظام الكمبيوتر؟',
    correctAnswerEn: 'The User (Human) is the most important element of the computer system.',
    correctAnswerAr: 'المستخدم (الإنسان) هو العنصر الأهم في منظومة جهاز الكمبيوتر.',
    keywordsEn: ['user', 'human', 'person'],
    keywordsAr: ['المستخدم', 'الإنسان', 'البشري', 'الشخص'],
    explanationEn: 'Without the User giving instructions and entering data, hardware and software cannot work meaningfully.',
    explanationAr: 'بدون المستخدم الذي يدخل البيانات ويعطي الأوامر، لا تعمل الأجهزة والبرمجيات من تلقاء نفسها.'
  },
  'g4-ans-3': {
    questionTextEn: 'What should you do if you have tried all steps but still cannot solve a computer problem?',
    questionTextAr: 'ماذا يجب أن تفعل إذا جربت كل الخطوات ولم تستطع حل مشكلة في الكمبيوتر؟',
    correctAnswerEn: 'Ask your teacher or a family member for help.',
    correctAnswerAr: 'اطلب المساعدة من معلمك أو أحد أفراد أسرتك.',
    keywordsEn: ['teacher', 'family', 'parent', 'adult', 'help'],
    keywordsAr: ['معلمك', 'المعلم', 'الأسرة', 'والديك', 'مساعدة'],
    explanationEn: 'Never force hardware or download random programs; consult your teacher or parent.',
    explanationAr: 'عند تعذر الحل بعد المحاولات المتدرجة، استشر معلمك أو ولي أمرك لتجنب إتلاف الجهاز.'
  },
  'g4-ans-4': {
    questionTextEn: 'How does the operating system interact with the CPU when it receives data?',
    questionTextAr: 'كيف يتفاعل نظام التشغيل مع وحدة المعالجة المركزية (CPU) عند استقبال البيانات؟',
    correctAnswerEn: 'The operating system sends the entered data to the CPU to be processed, receives the processed information back from the CPU, and displays it on the screen.',
    correctAnswerAr: 'يرسل نظام التشغيل البيانات المدخلة إلى المعالج (CPU) لمعالجتها، ثم يستلم المعلومات المعالجة منه ويعرضها على الشاشة.',
    keywordsEn: ['sends', 'cpu', 'process', 'screen', 'displays', 'information'],
    keywordsAr: ['يرسل', 'المعالج', 'معالجة', 'الشاشة', 'يعرض'],
    explanationEn: 'OS sends raw data -> CPU processes it -> CPU returns info -> OS displays it to the user.',
    explanationAr: 'تمر البيانات بدورة: نظام التشغيل ← المعالج للمعالجة ← نظام التشغيل ← العرض على الشاشة.'
  },
  'g4-ans-5': {
    questionTextEn: 'Mention two rules for creating a strong password.',
    questionTextAr: 'اذكر قاعدتين لإنشاء كلمة مرور قوية وآمنة.',
    correctAnswerEn: '1) At least 8 characters long. 2) Include uppercase letters, lowercase letters, numbers, and symbols. (Never use your name or birthday.)',
    correctAnswerAr: '1) ألا تقل عن 8 خانات. 2) أن تضم حروفاً كبيرة وصغيرة وأرقاماً ورموزاً خاصة (دون الاسم أو تاريخ الميلاد).',
    keywordsEn: ['8', 'letters', 'numbers', 'symbols', 'name'],
    keywordsAr: ['8', 'حروف', 'أرقام', 'رموز'],
    explanationEn: 'Combining length (8+ characters) and character variety prevents unauthorized logins.',
    explanationAr: 'طول كلمة المرور وتنوع رموزها يحميان حسابك من التخمين والاختراق.'
  },
  'g4-ans-6': {
    questionTextEn: 'Why should you avoid downloading files from untrusted websites?',
    questionTextAr: 'لماذا يجب تجنب تحميل الملفات من مواقع إلكترونية غير موثوقة؟',
    correctAnswerEn: 'Because they may contain viruses or malware that harm your computer or steal your personal data.',
    correctAnswerAr: 'لأنها قد تحتوي على فيروسات أو برمجيات خبيثة تضر بجهازك أو تسرق بياناتك الشخصية.',
    keywordsEn: ['virus', 'viruses', 'malware', 'harm', 'steal', 'data'],
    keywordsAr: ['فيروسات', 'برمجيات خبيثة', 'تضر', 'تسرق', 'بيانات'],
    explanationEn: 'Unknown websites often bundle viruses inside fake downloads.',
    explanationAr: 'غالباً ما تخفي المواقع المشبوهة فيروسات داخل ملفات التحميل الوهمية.'
  },
  'g4-ans-7': {
    questionTextEn: 'How can you make your online search more accurate?',
    questionTextAr: 'كيف يمكنك جعل بحثك على الإنترنت أكثر دقة؟',
    correctAnswerEn: 'By using exact keywords inside quotation marks (" "), using (+) to include words, and (-) to exclude unwanted words.',
    correctAnswerAr: 'باستخدام كلمات مفتاحية دقيقة بين علامتي تنصيص (" ")، والرمز (+) لتضمين كلمة، والرمز (-) لاستبعاد الكلمات غير المرغوبة.',
    keywordsEn: ['quotation', '+', '-', 'exact', 'keywords'],
    keywordsAr: ['تنصيص', '+', '-', 'كلمات مفتاحية'],
    explanationEn: 'Search operators save time and filter out irrelevant results.',
    explanationAr: 'معاملات البحث تصفّي النتائج وتصل بك مباشرة للمعلومة المطلوبة.'
  },
  'g4-ans-8': {
    questionTextEn: 'Mention two signs that help you check if an online source is reliable.',
    questionTextAr: 'اذكر علامتين تساعدانك في التأكد من موثوقية أي مصدر إلكتروني.',
    correctAnswerEn: '1) Check the domain ending (.edu, .gov, or EKB). 2) Check author name, recent date, and absence of spelling mistakes.',
    correctAnswerAr: '1) فحص نطاق الموقع (.edu أو .gov أو EKB). 2) التأكد من اسم المؤلف وحداثة النشر وخلوه من الأخطاء الإملائية.',
    keywordsEn: ['edu', 'gov', 'ekb', 'author', 'date', 'spelling'],
    keywordsAr: ['edu', 'gov', 'مؤلف', 'تاريخ', 'إملائية'],
    explanationEn: 'Always check authority, accuracy, and objectivity before trusting web content.',
    explanationAr: 'التحقق من الجهة الناشرة والدقة اللغوية يضمنان الاعتماد على مصادر صحيحة.'
  },
  'g4-w1-mcq-1': {
    questionTextEn: 'You can take aerial photographs of Earth using a ........... .',
    questionTextAr: 'يمكنك التقاط صور جوية لسطح الأرض باستخدام ........... .',
    optionsEn: ['magnetometer', 'GPS', 'ground penetrating radar', 'drone'],
    optionsAr: ['مقياس المغناطيسية', 'نظام GPS', 'الرادار المخترق للأرض', 'الطائرة بدون طيار (Drone)'],
    correctAnswerEn: 'drone',
    correctAnswerAr: 'الطائرة بدون طيار (Drone)',
    explanationEn: 'Drones capture aerial photos and videos from above to help scientists survey locations.',
    explanationAr: 'تلتقط الطائرات بدون طيار (Drones) صوراً جوية عالية الدقة تساعد المستكشفين على مسح المواقع من الأعلى.'
  },
  'g4-w2-mcq-1': {
    questionTextEn: 'The ........... is used to output sounds from the computer and help nonverbal people communicate.',
    questionTextAr: 'يُستخدم ........... لإخراج الأصوات من الكمبيوتر ومساعدة غير القادرين على النطق في التواصل.',
    optionsEn: ['speech synthesizer', 'microphone', 'keyboard', 'printer'],
    optionsAr: ['مركّب الكلام (Speech synthesizer)', 'الميكروفون', 'لوحة المفاتيح', 'الطابعة'],
    correctAnswerEn: 'speech synthesizer',
    correctAnswerAr: 'مركّب الكلام (Speech synthesizer)',
    explanationEn: 'A speech synthesizer converts text into spoken sound to help nonverbal users communicate.',
    explanationAr: 'يحوّل مركّب الكلام النصوص المكتوبة إلى صوت منطوق لمساعدة غير الناطقين على التواصل.'
  },
  'g4-w2-mcq-2': {
    questionTextEn: 'The ........... is used to display data, photos, and videos.',
    questionTextAr: 'تُستخدم ........... لعرض البيانات والصور ومقاطع الفيديو.',
    optionsEn: ['screen', 'sound', 'keyboard', 'printer'],
    optionsAr: ['الشاشة (Screen)', 'الصوت', 'لوحة المفاتيح', 'الطابعة'],
    correctAnswerEn: 'screen',
    correctAnswerAr: 'الشاشة (Screen)',
    explanationEn: 'The screen (monitor) displays visual information including text, photos, and videos.',
    explanationAr: 'الشاشة وحدة إخراج مرئية تعرض النصوص والصور ومقاطع الفيديو للمستخدم.'
  },
  'g4-w2-mcq-3': {
    questionTextEn: 'Which of the following is from the input units?',
    questionTextAr: 'أي مما يلي يُعد من وحدات الإدخال (Input Units)؟',
    optionsEn: ['microphone', 'speech synthesizer', 'screen', 'printer'],
    optionsAr: ['الميكروفون (Microphone)', 'مركّب الكلام', 'الشاشة', 'الطابعة'],
    correctAnswerEn: 'microphone',
    correctAnswerAr: 'الميكروفون (Microphone)',
    explanationEn: 'A microphone enters sound/audio into the computer, making it an input device.',
    explanationAr: 'يدخل الميكروفون الصوت إلى جهاز الكمبيوتر، لذا فهو من وحدات الإدخال.'
  },
  'g4-w2-mcq-4': {
    questionTextEn: 'The ........... is used to enter text and photos from paper into the computer.',
    questionTextAr: 'يُستخدم ........... لإدخال النصوص والصور من الورق إلى جهاز الكمبيوتر.',
    optionsEn: ['scanner', 'microphone', 'mouse', 'printer'],
    optionsAr: ['الماسح الضوئي (Scanner)', 'الميكروفون', 'الفأرة', 'الطابعة'],
    correctAnswerEn: 'scanner',
    correctAnswerAr: 'الماسح الضوئي (Scanner)',
    explanationEn: 'A scanner digitizes printed text and images from paper into the computer.',
    explanationAr: 'يحوّل الماسح الضوئي الأوراق والصور المطبوعة إلى ملفات رقمية داخل الكمبيوتر.'
  },
  'g4-w3-mcq-1': {
    questionTextEn: 'The ........... receives data from the operating system to process it.',
    questionTextAr: 'تستقبل ........... البيانات من نظام التشغيل لمعالجتها.',
    optionsEn: ['keyboard', 'central processing unit (CPU)', 'screen', 'Word program'],
    optionsAr: ['لوحة المفاتيح', 'وحدة المعالجة المركزية (CPU)', 'الشاشة', 'برنامج Word'],
    correctAnswerEn: 'central processing unit (CPU)',
    correctAnswerAr: 'وحدة المعالجة المركزية (CPU)',
    explanationEn: 'The OS sends entered data to the CPU, which processes it and returns information.',
    explanationAr: 'يرسل نظام التشغيل البيانات إلى وحدة المعالجة المركزية (CPU) لمعالجتها وإعادتها كمعلومات.'
  },
  'g4-w3-mcq-2': {
    questionTextEn: 'The ........... program is used to type, format text, and insert photos.',
    questionTextAr: 'يُستخدم برنامج ........... لكتابة النصوص وتنسيقها وإدراج الصور.',
    optionsEn: ['Google Chrome', 'Word', 'Windows', 'PowerPoint'],
    optionsAr: ['جوجل كروم (Google Chrome)', 'مايكروسوفت وورد (Word)', 'ويندوز (Windows)', 'باوربوينت (PowerPoint)'],
    correctAnswerEn: 'Word',
    correctAnswerAr: 'مايكروسوفت وورد (Word)',
    explanationEn: 'Microsoft Word is a word processor used for typing and formatting text documents.',
    explanationAr: 'يُخصص برنامج Microsoft Word لكتابة المستندات النصية وتنسيقها وإدراج الصور فيها.'
  },
  'g4-w3-mcq-3': {
    questionTextEn: 'The ........... application is one of the programs used to browse the Internet.',
    questionTextAr: 'يُعد تطبيق ........... أحد البرامج المستخدمة لتصفح شبكة الإنترنت.',
    optionsEn: ['Windows', 'Google Chrome', 'PowerPoint', 'Word'],
    optionsAr: ['ويندوز (Windows)', 'جوجل كروم (Google Chrome)', 'باوربوينت (PowerPoint)', 'وورد (Word)'],
    correctAnswerEn: 'Google Chrome',
    correctAnswerAr: 'جوجل كروم (Google Chrome)',
    explanationEn: 'Google Chrome is a web browser used to open websites and search the Internet.',
    explanationAr: 'جوجل كروم متصفح ويب يتيح فتح مواقع الإنترنت والبحث فيها.'
  },
  'g4-w4-tf-1': {
    questionTextEn: 'Hearing aids help people who have poor vision.',
    questionTextAr: 'تساعد سماعات الأذن الطبية الأشخاص الذين يعانون من ضعف البصر.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationEn: 'Hearing aids help people with trouble hearing; screen magnification helps poor vision.',
    explanationAr: 'عبارة خاطئة: سماعات الأذن تساعد ضعاف السمع، بينما برمجيات تكبير الشاشة تساعد ضعاف البصر.'
  },
  'g4-w4-tf-2': {
    questionTextEn: 'Screen magnification software helps people with trouble hearing interact with computers.',
    questionTextAr: 'تساعد برمجيات تكبير الشاشة الأشخاص ذوي صعوبات السمع على التفاعل مع الكمبيوتر.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationEn: 'Screen magnification enlarges the screen for people with poor vision.',
    explanationAr: 'عبارة خاطئة: برمجيات تكبير الشاشة مخصصة لمساعدة ضعاف البصر وليس السمع.'
  },
  'g4-w4-tf-3': {
    questionTextEn: 'Alternative communication software helps People of Determination communicate verbally and linguistically.',
    questionTextAr: 'تساعد برمجيات التواصل البديلة أصحاب الهمم على التواصل شفهياً ولغوياً.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'Alternative communication software supports speech and language communication.',
    explanationAr: 'عبارة صحيحة: تدعم برمجيات التواصل البديلة التعبير اللفظي واللغوي لذوي الهمم.'
  },
  'g4-w5-tf-1': {
    questionTextEn: 'Software update is one suggested solution when an app does not open.',
    questionTextAr: 'تحديث البرنامج هو أحد الحلول المقترحة عندما يتوقف أحد التطبيقات عن الفتح.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'Updating software fixes bugs that can stop an app from opening.',
    explanationAr: 'عبارة صحيحة: تحديث البرمجيات يصلح الأعطال البرمجية التي قد تمنع تشغيل التطبيق.'
  },
  'g4-w5-tf-2': {
    questionTextEn: 'To solve the problem of a mouse not working, you should buy a new keyboard.',
    questionTextAr: 'لحل مشكلة عدم عمل الفأرة، يجب عليك شراء لوحة مفاتيح جديدة.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationEn: 'Check the mouse cable or batteries and restart the computer.',
    explanationAr: 'عبارة خاطئة: بل يجب التأكد من كابل الفأرة أو البطاريات وإعادة تشغيل الكمبيوتر.'
  },
  'g4-w5-mcq-1': {
    questionTextEn: 'To solve the problem of a keyboard not typing, you should ........... .',
    questionTextAr: 'لحل مشكلة عدم استجابة لوحة المفاتيح للكتابة، يجب عليك ........... .',
    optionsEn: ['make sure to connect the printer', 'connect hearing aids', 'change the mouse', 'make sure the keyboard cable is connected'],
    optionsAr: ['التأكد من توصيل الطابعة', 'توصيل سماعات الأذن', 'تغيير الفأرة', 'التأكد من توصيل كابل لوحة المفاتيح'],
    correctAnswerEn: 'make sure the keyboard cable is connected',
    correctAnswerAr: 'التأكد من توصيل كابل لوحة المفاتيح',
    explanationEn: 'Always check that the keyboard cable is firmly connected to the computer first.',
    explanationAr: 'أول خطوة هي التأكد من تثبيت كابل لوحة المفاتيح في منفذها بالكمبيوتر جيداً.'
  },
  'g4-w6-tf-1': {
    questionTextEn: 'Surveys, books, and articles are reliable sources for collecting data.',
    questionTextAr: 'تُعد الاستطلاعات والكتب والمقالات مصادر موثوقة لجمع البيانات.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'Books, articles, surveys, and experiments are reliable sources of data.',
    explanationAr: 'عبارة صحيحة: الكتب والمقالات واستطلاعات الرأي والتجارب مصادر معتمدة وموثوقة للبحث.'
  },
  'g4-w6-tf-2': {
    questionTextEn: 'Entertainment videos are reliable sources for collecting scientific data.',
    questionTextAr: 'مقاطع الفيديو الترفيهية مصادر موثوقة لجمع البيانات العلمية.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationEn: 'Entertainment videos and random social posts are not reliable scientific sources.',
    explanationAr: 'عبارة خاطئة: الفيديوهات الترفيهية ليست مصادر علمية دقيقة ولا يُعتمد عليها في جمع البيانات.'
  },
  'g4-w6-tf-3': {
    questionTextEn: 'Microsoft Paint is the best program used to express data in charts.',
    questionTextAr: 'يُعد برنامج الرسام (Microsoft Paint) أفضل برنامج لعرض البيانات في رسوم بيانية.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationEn: 'Microsoft Excel is the best program for organizing data and creating charts.',
    explanationAr: 'عبارة خاطئة: برنامج Excel هو البرنامج المتخصص لتنظيم الجداول وإنشاء الرسوم البيانية.'
  },
  'g4-w6-mcq-1': {
    questionTextEn: 'Which of the following programs is best for representing data in a chart?',
    questionTextAr: 'أي من البرامج التالية هو الأفضل لتمثيل البيانات في شكل رسم بياني؟',
    optionsEn: ['PowerPoint', 'Paint', 'Word', 'Excel'],
    optionsAr: ['باوربوينت (PowerPoint)', 'الرسام (Paint)', 'وورد (Word)', 'إكسل (Excel)'],
    correctAnswerEn: 'Excel',
    correctAnswerAr: 'إكسل (Excel)',
    explanationEn: 'Microsoft Excel creates bar graphs and other charts accurately from collected data.',
    explanationAr: 'يتيح برنامج Microsoft Excel إنشاء الرسوم البيانية العمودية وغيرها بدقة من البيانات.'
  },
  'g4-w8-tf-1': {
    questionTextEn: 'Spam messages are unwanted messages that often include advertisements from unknown addresses.',
    questionTextAr: 'الرسائل المزعجة (Spam) هي رسائل غير مرغوب فيها تتضمن غالباً إعلانات من عناوين مجهولة.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'Spam refers to unwanted promotional or suspicious messages from unknown senders.',
    explanationAr: 'عبارة صحيحة: الرسائل المزعجة تأتي من مرسلين مجهولين بغرض الإعلان أو الخداع.'
  },
  'g4-w8-tf-2': {
    questionTextEn: 'Use the download feature to block people you do not want to communicate with on social media.',
    questionTextAr: 'تُستخدم ميزة التنزيل (Download) لحظر الأشخاص الذين لا ترغب في التواصل معهم على مواقع التواصل.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationEn: 'Use the Block feature (not download) to stop unwanted contacts.',
    explanationAr: 'عبارة خاطئة: لمنع التواصل مع شخص غير مرغوب فيه نستخدم ميزة الحظر (Block) وليس التنزيل.'
  },
  'g4-w8-mcq-1': {
    questionTextEn: 'If you receive an unknown video from someone you do not know on social media, you must ........... .',
    questionTextAr: 'إذا وصلك مقطع فيديو مجهول من شخص لا تعرفه على مواقع التواصل الاجتماعي، يجب عليك ........... .',
    optionsEn: ['download the file to see it', 'tell your parents and do not open the file', 'send it to all your friends', 'open the file then tell your parents'],
    optionsAr: ['تنزيل الملف لمشاهدته', 'إخبار والديك وعدم فتح الملف', 'إرساله لكل أصدقائك', 'فتح الملف ثم إخبار والديك'],
    correctAnswerEn: 'tell your parents and do not open the file',
    correctAnswerAr: 'إخبار والديك وعدم فتح الملف',
    explanationEn: 'Never open or download unknown files; inform a parent or trusted adult immediately.',
    explanationAr: 'لا تفتح أو تحمّل ملفات من مجهولين أبداً، وأبلغ والديك أو معلمك فوراً.'
  },
  'g4-w9-tf-1': {
    questionTextEn: 'Using electronic devices for too long can cause eye strain and headaches.',
    questionTextAr: 'الاستخدام المفرط للأجهزة الإلكترونية لفترة طويلة قد يسبب إجهاد العين والصداع.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'Excessive screen time is a negative effect that causes eye strain and headaches.',
    explanationAr: 'عبارة صحيحة: قضاء وقت طويل أمام الشاشات يرهق العين ويسبب الصداع.'
  },
  'g4-w9-tf-2': {
    questionTextEn: 'It is not important to credit sources when sharing information on social media.',
    questionTextAr: 'ليس من الضروري ذكر المصادر عند مشاركة المعلومات عبر مواقع التواصل الاجتماعي.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationEn: 'You must always credit the original source when sharing information online.',
    explanationAr: 'عبارة خاطئة: يجب دائماً ذكر وتوثيق المصدر الأصلي احتراماً لحقوق الملكية والأمانة العلمية.'
  },
  'g4-w9-mcq-1': {
    questionTextEn: 'The ........... feature is used to mention a friend on social media.',
    questionTextAr: 'تُستخدم ميزة ........... للإشارة إلى صديقك في منشور على مواقع التواصل الاجتماعي.',
    optionsEn: ['Tag', 'Send', 'Share', 'Like'],
    optionsAr: ['الإشارة (Tag)', 'إرسال (Send)', 'مشاركة (Share)', 'إعجاب (Like)'],
    correctAnswerEn: 'Tag',
    correctAnswerAr: 'الإشارة (Tag)',
    explanationEn: 'Tagging links and mentions your friend in a post or photo (ask permission first!).',
    explanationAr: 'تُستخدم ميزة الإشارة (Tag) لربط اسم صديقك بالمنشور أو الصورة بعد استئذانه.'
  },
  'g4-w10-tf-1': {
    questionTextEn: 'Specialized kids browsers include parental controls and display age-appropriate results.',
    questionTextAr: 'تتضمن المتصفحات المخصصة للأطفال أدوات رقابة أبوية وتعرض نتائج مناسبة لأعمارهم.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'Kids browsers protect children and help parents monitor safe browsing.',
    explanationAr: 'عبارة صحيحة: تحمي متصفحات الأطفال الصغار من المحتوى غير المناسب وتتيح الرقابة الأبوية.'
  },
  'g4-w10-tf-2': {
    questionTextEn: 'Safe browsers send warnings to users when they attempt to enter an unsafe website.',
    questionTextAr: 'ترسل المتصفحات الآمنة تحذيرات للمستخدمين عند محاولة الدخول إلى موقع غير آمن.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'Security alerts warn you before opening harmful or suspicious websites.',
    explanationAr: 'عبارة صحيحة: تنبّه المتصفحات الآمنة المستخدمين قبل فتح الروابط الضارة أو المصابة.'
  },
  'g4-w10-tf-3': {
    questionTextEn: 'You can search for information using an image instead of words.',
    questionTextAr: 'يمكنك البحث عن المعلومات على الإنترنت باستخدام صورة بدلاً من الكلمات.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'Reverse image search lets you look up information using a picture.',
    explanationAr: 'عبارة صحيحة: تتيح محركات البحث ميزة البحث بالصور للتعرف على معلومات عنها.'
  },
  'g4-w12-tf-1': {
    questionTextEn: 'Identity theft means using someone else’s accounts or personal information online without permission.',
    questionTextAr: 'سرقة الهوية تعني استخدام حسابات شخص آخر أو معلوماته الشخصية على الإنترنت دون إذنه.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'Identity theft happens when personal details or accounts are stolen and misused.',
    explanationAr: 'عبارة صحيحة: انتحال الهوية يعني استيلاء شخص على بيانات أو حساب غيره واستغلاله بغير إذن.'
  },
  'g4-w12-tf-2': {
    questionTextEn: 'Cooperation means repeated bad behavior towards someone online.',
    questionTextAr: 'التعاون يعني التصرف السيئ المتكرر تجاه شخص ما عبر الإنترنت.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationEn: 'Repeated unkind behavior is bullying (cyberbullying), not cooperation.',
    explanationAr: 'عبارة خاطئة: التصرف السيئ المتكرر عبر الإنترنت يُسمى التنمر الإلكتروني وليس التعاون.'
  },
  'g4-w12-tf-3': {
    questionTextEn: 'You can ask for help from the General Department for Combating Internet Crimes in Egypt if your personal information or account is stolen.',
    questionTextAr: 'يمكنك طلب المساعدة من الإدارة العامة لمكافحة جرائم الإنترنت في مصر إذا سُرقت بياناتك الشخصية أو حسابك.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'In Egypt, citizens can report online theft and cybercrimes to the General Department for Combating Internet Crimes.',
    explanationAr: 'عبارة صحيحة: توفر الإدارة العامة لمكافحة جرائم الإنترنت الحماية والدعم القانوني عند سرقة الحسابات.'
  },

  // =========================================================================
  // GRADE 6 ICT LANGUAGES BANK (g6-q1..16)
  // =========================================================================
  'g6-q1': {
    questionTextEn: 'Advanced assistive software for visually impaired students converts STEM graphs into:',
    questionTextAr: 'تحوّل البرمجيات المساعدة المتقدمة للطلاب ضعاف البصر الرسوم البيانية العلمية (STEM) إلى:',
    optionsEn: ['Audio frequencies', 'Printed posters only', 'Video games', 'Paper maps'],
    optionsAr: ['ترددات صوتية (Audio frequencies)', 'ملصقات ورقية فقط', 'ألعاب فيديو', 'خرائط ورقية'],
    correctAnswerEn: 'Audio frequencies',
    correctAnswerAr: 'ترددات صوتية (Audio frequencies)',
    explanationEn: 'Audio graph software lets visually impaired students hear changes in mathematical graphs.',
    explanationAr: 'تتيح هذه البرمجيات للمكفوفين سماع تغيّر المنحنيات والرسوم البيانية عبر نغمات وترددات صوتية.'
  },
  'g6-q2': {
    questionTextEn: 'Which network device sends data directly ONLY to the specific target computer on a LAN?',
    questionTextAr: 'أي جهاز شبكة يرسل البيانات مباشرةً فقط إلى جهاز الكمبيوتر المستهدف داخل الشبكة المحلية (LAN)؟',
    optionsEn: ['Switch', 'Hub', 'Modem', 'Scanner'],
    optionsAr: ['المحوّل (Switch)', 'الموزّع (Hub)', 'المودم (Modem)', 'الماسح الضوئي'],
    correctAnswerEn: 'Switch',
    correctAnswerAr: 'المحوّل (Switch)',
    explanationEn: 'Unlike a Hub, a Switch directs packets only to the intended destination port, reducing network congestion.',
    explanationAr: 'على عكس الموزّع، يوجّه المحوّل (Switch) حزم البيانات للجهاز المقصود فقط، ما يقلل الازدحام.'
  },
  'g6-q3': {
    questionTextEn: 'A .......... converts signals from the Internet Service Provider (ISP) into digital data usable by devices.',
    questionTextAr: 'يقوم جهاز .......... بتحويل الإشارات القادمة من مزوّد خدمة الإنترنت (ISP) إلى بيانات رقمية تفهمها الأجهزة.',
    optionsEn: ['Modem', '<p>', 'Router', 'OneDrive'],
    optionsAr: ['المودم (Modem)', '<p>', 'الراوتر (Router)', 'OneDrive'],
    correctAnswerEn: 'Modem',
    correctAnswerAr: 'المودم (Modem)',
    keywordsEn: ['modem'],
    keywordsAr: ['مودم', 'المودم', 'modem'],
    explanationEn: 'Modem stands for Modulator-Demodulator and bridges your ISP line with your local router/network.',
    explanationAr: 'المودم يحوّل إشارة مزوّد خدمة الإنترنت إلى بيانات رقمية قابلة للاستخدام على الشبكة المحلية.'
  },
  'g6-q4': {
    questionTextEn: 'Which technology blocks out the real world and places the user inside a complete 3D computer-generated environment?',
    questionTextAr: 'أي تقنية تحجب العالم الحقيقي وتضع المستخدم داخل بيئة ثلاثية الأبعاد كاملة مولّدة بالكمبيوتر؟',
    optionsEn: ['Virtual Reality (VR)', 'Augmented Reality (AR)', 'HTML', 'Ethernet'],
    optionsAr: ['الواقع الافتراضي (VR)', 'الواقع المعزز (AR)', 'لغة HTML', 'كابل الإيثرنت'],
    correctAnswerEn: 'Virtual Reality (VR)',
    correctAnswerAr: 'الواقع الافتراضي (VR)',
    explanationEn: 'VR headsets immerse users completely in a simulated 3D virtual world.',
    explanationAr: 'نظارات الواقع الافتراضي (VR) تعزل المستخدم عن محيطه الفعلي وتغمره في عالم افتراضي ثلاثي الأبعاد.'
  },
  'g6-q5': {
    questionTextEn: 'Augmented Reality (AR) combines digital 3D objects with the real physical world using a smartphone camera.',
    questionTextAr: 'يدمج الواقع المعزز (AR) المجسمات الرقمية ثلاثية الأبعاد مع العالم الحقيقي باستخدام كاميرا الهاتف الذكي.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'AR overlays virtual elements onto live camera views of the real environment.',
    explanationAr: 'عبارة صحيحة: يسقط الواقع المعزز عناصر رقمية تفاعلية فوق المشهد الحقيقي أمام الكاميرا.'
  },
  'g6-q6': {
    questionTextEn: 'Which desktop operating system is Open-Source, allowing programmers to inspect and modify its source code?',
    questionTextAr: 'أي نظام تشغيل لسطح المكتب مفتوح المصدر، ما يتيح للمبرمجين قراءة وتعديل شفرته البرمجية؟',
    optionsEn: ['Linux', 'Windows', 'macOS', 'iOS'],
    optionsAr: ['لينكس (Linux)', 'ويندوز (Windows)', 'ماك (macOS)', 'آي أو إس (iOS)'],
    correctAnswerEn: 'Linux',
    correctAnswerAr: 'لينكس (Linux)',
    explanationEn: 'Linux is a well-known open-source operating system, whereas Windows and macOS are closed/proprietary.',
    explanationAr: 'نظام Linux مفتوح المصدر ويمكن فحص كوده وتعديله، بعكس Windows وmacOS المغلقة المصدر.'
  },
  'g6-q7': {
    questionTextEn: 'In HTML, which tag creates the largest main heading on a web page?',
    questionTextAr: 'في لغة HTML، أي وسم (Tag) يُنشئ أكبر عنوان رئيسي في صفحة الويب؟',
    optionsEn: ['<h1>', '<h6>', '<p>', '<strong>'],
    optionsAr: ['<h1>', '<h6>', '<p>', '<strong>'],
    correctAnswerEn: '<h1>',
    correctAnswerAr: '<h1>',
    explanationEn: '<h1> defines the highest-level, largest heading in an HTML document.',
    explanationAr: 'الوسم <h1> يعرّف أكبر عنوان رئيسي في الصفحة، بينما <h6> هو الأصغر.'
  },
  'g6-q8': {
    questionTextEn: 'In HTML, the .......... tag is used to write a standard paragraph of text.',
    questionTextAr: 'في لغة HTML، يُستخدم الوسم .......... لكتابة فقرة نصية عادية.',
    optionsEn: ['Modem', '<p>', 'Router', 'OneDrive'],
    optionsAr: ['المودم', '<p>', 'الراوتر', 'OneDrive'],
    correctAnswerEn: '<p>',
    correctAnswerAr: '<p>',
    keywordsEn: ['<p>', 'p'],
    keywordsAr: ['<p>', 'p'],
    explanationEn: 'The <p> element stands for Paragraph.',
    explanationAr: 'الوسم <p> اختصار لكلمة Paragraph ويُستخدم لكتابة الفقرات النصية.'
  },
  'g6-q9': {
    questionTextEn: 'A dangerous type of malware that locks or encrypts your files and demands money to unlock them is called:',
    questionTextAr: 'نوع خطير من البرمجيات الخبيثة يشفر ملفاتك أو يقفلها ويطلب فدية مالية لفتحها يُسمى:',
    optionsEn: ['Ransomware', 'Scareware', 'Firewall', 'Antivirus'],
    optionsAr: ['برمجيات الفدية (Ransomware)', 'برمجيات التخويف (Scareware)', 'الجدار الناري', 'مكافح الفيروسات'],
    correctAnswerEn: 'Ransomware',
    correctAnswerAr: 'برمجيات الفدية (Ransomware)',
    explanationEn: 'Ransomware holds user files hostage until a ransom payment is demanded.',
    explanationAr: 'برمجيات الفدية (Ransomware) تقفل ملفات الضحية بالتشفير وتساومه بدفع مبلغ مالي لاستعادتها.'
  },
  'g6-q10': {
    questionTextEn: 'Cloud computing allows users to access their OneDrive or Google Drive files from multiple devices.',
    questionTextAr: 'تتيح الحوسبة السحابية للمستخدمين الوصول إلى ملفاتهم على OneDrive أو Google Drive من عدة أجهزة.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'Cloud storage synchronizes files online so they are accessible anywhere with Internet access.',
    explanationAr: 'عبارة صحيحة: تحفظ الحوسبة السحابية الملفات وتزامنها للوصول إليها من أي جهاز متصل بالإنترنت.'
  },
  'g6-q11': {
    questionTextEn: 'What is Multi-Factor Authentication (MFA), and give one example of a second factor?',
    questionTextAr: 'ما هي المصادقة متعددة العوامل (MFA)، واذكر مثالاً واحداً لعامل التحقق الثاني؟',
    correctAnswerEn: 'Verifying identity with two or more factors, such as a password plus a one-time SMS code (OTP) or fingerprint.',
    correctAnswerAr: 'التحقق من الهوية باستخدام عاملين أو أكثر، مثل كلمة المرور مع رمز تحقق نصي (OTP) أو بصمة الإصبع.',
    keywordsEn: ['two', 'password', 'otp', 'sms', 'fingerprint', 'biometric', 'factor'],
    keywordsAr: ['عاملين', 'كلمة المرور', 'رمز', 'بصمة', 'تحقق'],
    explanationEn: 'MFA combines something you know (password) with something you have (OTP) or are (biometrics).',
    explanationAr: 'تجمع المصادقة متعددة العوامل بين كلمة المرور وعنصر أمان إضافي كرمز الهاتف أو البصمة.'
  },
  'g6-q12': {
    questionTextEn: 'Explain the difference between Closed-Source and Open-Source software with an example.',
    questionTextAr: 'اشرح الفرق بين البرمجيات مغلقة المصدر والبرمجيات مفتوحة المصدر مع ذكر مثال.',
    correctAnswerEn: 'Closed-source code cannot be viewed or edited by users (e.g., Windows), while open-source code can be freely viewed and modified (e.g., Linux).',
    correctAnswerAr: 'البرمجيات مغلقة المصدر لا يمكن للمستخدم رؤية كودها أو تعديله (مثل Windows)، أما مفتوحة المصدر فيمكن الاطلاع على كودها وتعديله بحرية (مثل Linux).',
    keywordsEn: ['code', 'modified', 'linux', 'windows', 'view', 'edit'],
    keywordsAr: ['كود', 'تعديل', 'لينكس', 'ويندوز', 'مفتوحة', 'مغلقة'],
    explanationEn: 'Open-source licenses allow community inspection and customization of the source code.',
    explanationAr: 'تسمح التراخيص مفتوحة المصدر بفحص الكود المصدري وتطويره وتخصيصه مقارنة بالبرامج التجارية المغلقة.'
  },
  'g6-q13': {
    questionTextEn: 'Which HTML tag makes enclosed text appear in BOLD?',
    questionTextAr: 'أي وسم HTML يجعل النص الموجود بداخله يظهر بخط عريض (Bold)؟',
    optionsEn: ['<strong>', '<i>', '<a>', '<h6>'],
    optionsAr: ['<strong>', '<i>', '<a>', '<h6>'],
    correctAnswerEn: '<strong>',
    correctAnswerAr: '<strong>',
    explanationEn: '<strong> emphasizes important text and displays it in bold.',
    explanationAr: 'الوسم <strong> يبرز النص المهم ويعرضه بخط عريض.'
  },
  'g6-q14': {
    questionTextEn: 'Fake warnings claiming your computer is infected to trick you into downloading a bogus program are called Scareware.',
    questionTextAr: 'التحذيرات المزيفة التي تدّعي إصابة جهازك بفيروسات لخداعك بتنزيل برنامج وهمي تُسمى برمجيات التخويف (Scareware).',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'Scareware uses fear tactics to manipulate users into installing malware or paying for fake tools.',
    explanationAr: 'عبارة صحيحة: تستخدم برمجيات التخويف الخوف والذعر لدفع المستخدم نحو تثبيت برامج خبيثة.'
  },
  'g6-q15': {
    questionTextEn: 'A .......... acts as a gateway that connects different networks and directs Internet traffic.',
    questionTextAr: 'يعمل .......... كبوابة عبور تربط الشبكات المختلفة وتوجّه حركة مرور بيانات الإنترنت.',
    optionsEn: ['Modem', '<p>', 'Router', 'OneDrive'],
    optionsAr: ['المودم', '<p>', 'الراوتر (Router)', 'OneDrive'],
    correctAnswerEn: 'Router',
    correctAnswerAr: 'الراوتر (Router)',
    keywordsEn: ['router'],
    keywordsAr: ['الراوتر', 'راوتر', 'الموجه', 'router'],
    explanationEn: 'A Router connects local networks to the wider Internet.',
    explanationAr: 'يربط الراوتر الشبكات المحلية بشبكة الإنترنت العالمية وينظم مسار الحزم.'
  },
  'g6-q16': {
    questionTextEn: 'Microsoft .......... is a cloud storage service included in Microsoft 365 to save and share files online.',
    questionTextAr: 'خدمة .......... من مايكروسوفت هي منصة تخزين سحابي ضمن Microsoft 365 لحفظ الملفات ومشاركتها عبر الإنترنت.',
    optionsEn: ['Modem', '<p>', 'Router', 'OneDrive'],
    optionsAr: ['المودم', '<p>', 'الراوتر', 'ون درايف (OneDrive)'],
    correctAnswerEn: 'OneDrive',
    correctAnswerAr: 'ون درايف (OneDrive)',
    keywordsEn: ['onedrive', 'one drive'],
    keywordsAr: ['onedrive', 'ون درايف'],
    explanationEn: 'OneDrive stores user files safely in the cloud for access across devices.',
    explanationAr: 'تتيح OneDrive حفظ ومزامنة المستندات على السحابة والوصول إليها من أي جهاز.'
  },

  // =========================================================================
  // PREP 1 ICT LANGUAGES BANK (p1-q1..28)
  // =========================================================================
  'p1-q1': {
    questionTextEn: 'Which of the following is a goal of green technology?',
    questionTextAr: 'أي مما يلي يُعد من أهداف التكنولوجيا الخضراء (Green Technology)؟',
    optionsEn: ['protecting the environment', 'increasing pollution', 'using more fuel', 'wasting resources'],
    optionsAr: ['حماية البيئة', 'زيادة التلوث', 'استهلاك وقود أكثر', 'إهدار الموارد'],
    correctAnswerEn: 'protecting the environment',
    correctAnswerAr: 'حماية البيئة',
    explanationEn: 'Green technology aims to protect the environment and rationalize resource consumption.',
    explanationAr: 'تهدف التكنولوجيا الخضراء إلى حماية البيئة وترشيد استهلاك الطاقة والموارد.'
  },
  'p1-q2': {
    questionTextEn: 'Electric vehicles help to reduce ........',
    questionTextAr: 'تساعد السيارات الكهربائية في تقليل ........ .',
    optionsEn: ['the size of the battery', 'the number of roads', 'the number of schools', 'carbon dioxide emissions'],
    optionsAr: ['حجم البطارية', 'عدد الطرق', 'عدد المدارس', 'انبعاثات ثاني أكسيد الكربون'],
    correctAnswerEn: 'carbon dioxide emissions',
    correctAnswerAr: 'انبعاثات ثاني أكسيد الكربون',
    explanationEn: 'Electric cars reduce harmful carbon dioxide emissions compared to fuel-powered cars.',
    explanationAr: 'تقلل السيارات الكهربائية انبعاثات ثاني أكسيد الكربون الضارة مقارنة بسيارات الوقود.'
  },
  'p1-q3': {
    questionTextEn: 'The renewable energy that depends on heat from inside the Earth is ........',
    questionTextAr: 'الطاقة المتجددة التي تعتمد على الحرارة من باطن الأرض تُسمى ........ .',
    optionsEn: ['wind power', 'geothermal energy', 'solar energy', 'hydropower'],
    optionsAr: ['طاقة الرياح', 'الطاقة الحرارية الأرضية', 'الطاقة الشمسية', 'الطاقة الكهرومائية'],
    correctAnswerEn: 'geothermal energy',
    correctAnswerAr: 'الطاقة الحرارية الأرضية',
    explanationEn: 'Geothermal energy harnesses natural heat from beneath Earth’s surface.',
    explanationAr: 'تستثمر الطاقة الحرارية الأرضية (Geothermal) حرارة باطن الأرض لتوليد طاقة نظيفة.'
  },
  'p1-q4': {
    questionTextEn: 'A tap that opens when it detects your hands uses a ........',
    questionTextAr: 'الصنبور الذكي الذي يفتح تلقائياً عند استشعار يديك يعتمد على ........ .',
    optionsEn: ['solar panel', 'sensor', 'wind turbine', 'dam'],
    optionsAr: ['لوح شمسي', 'جهاز استشعار (Sensor)', 'توربين رياح', 'سد مائي'],
    correctAnswerEn: 'sensor',
    correctAnswerAr: 'جهاز استشعار (Sensor)',
    explanationEn: 'Smart taps use proximity sensors to save water automatically.',
    explanationAr: 'تستخدم الصنابير الذكية أجهزة الاستشعار (Sensors) لتوفير المياه وعدم إهدارها.'
  },
  'p1-q5': {
    questionTextEn: 'Hydropower uses sunlight to produce electricity.',
    questionTextAr: 'تستخدم الطاقة الكهرومائية (Hydropower) ضوء الشمس لإنتاج الكهرباء.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationEn: 'Hydropower uses moving water (dams) to produce electricity.',
    explanationAr: 'عبارة خاطئة: الطاقة الكهرومائية تعتمد على حركة المياه والسدود، بينما الطاقة الشمسية تعتمد على ضوء الشمس.'
  },
  'p1-q6': {
    questionTextEn: 'Recycled organic waste can become ........ (used to enrich soil).',
    questionTextAr: 'يمكن تدوير المخلفات العضوية لتصبح ........ (يُستخدم لتخصيب التربة).',
    correctAnswerEn: 'compost',
    correctAnswerAr: 'سماداً عضوياً (Compost)',
    keywordsEn: ['compost'],
    keywordsAr: ['سماد', 'السماد', 'compost'],
    explanationEn: 'Organic waste decomposes into nutrient-rich compost.',
    explanationAr: 'تتحلل النفايات العضوية عند تدويرها لتنتج السماد العضوي الغني للتربة.'
  },
  'p1-q7': {
    questionTextEn: 'Which of the following is an electronic payment application licensed by the Central Bank of Egypt?',
    questionTextAr: 'أي مما يلي تطبيق دفع إلكتروني مرخص من البنك المركزي المصري؟',
    optionsEn: ['InstaPay', 'Google Meet', 'Zoom', 'Outlook'],
    optionsAr: ['إنستاباي (InstaPay)', 'جوجل ميت', 'زوم (Zoom)', 'أوتلوك (Outlook)'],
    correctAnswerEn: 'InstaPay',
    correctAnswerAr: 'إنستاباي (InstaPay)',
    explanationEn: 'InstaPay is licensed by the Central Bank of Egypt to transfer funds via bank accounts and digital wallets.',
    explanationAr: 'تطبيق InstaPay مرخص من البنك المركزي المصري للتحويلات اللحظية والدفع الإلكتروني.'
  },
  'p1-q8': {
    questionTextEn: 'A series of steps needed to finish a task is called a ........',
    questionTextAr: 'سلسلة الخطوات اللازمة لإنجاز مهمة معينة تُسمى ........ .',
    optionsEn: ['virus', 'compost', 'driver', 'workflow'],
    optionsAr: ['فيروس', 'سماد عضوي', 'تعريف (Driver)', 'سير العمل (Workflow)'],
    correctAnswerEn: 'workflow',
    correctAnswerAr: 'سير العمل (Workflow)',
    explanationEn: 'Workflow refers to the structured sequence of steps to complete a business task.',
    explanationAr: 'سير العمل (Workflow) يصف التتابع المنظم للخطوات المطلوبة لإتمام أي مهمة.'
  },
  'p1-q9': {
    questionTextEn: 'The Meeza card is a video conference application.',
    questionTextAr: 'بطاقة ميزة (Meeza) هي تطبيق لمؤتمرات الفيديو.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationEn: 'Meeza is a national electronic payment card in Egypt.',
    explanationAr: 'عبارة خاطئة: ميزة هي بطاقة الدفع الإلكتروني الوطنية في مصر وليست تطبيق مكالمات فيديو.'
  },
  'p1-q10': {
    questionTextEn: 'The operating system works as an interface between the user, the hardware, and the ........',
    questionTextAr: 'يعمل نظام التشغيل كواجهة ربط بين المستخدم والمكونات المادية و........ .',
    optionsEn: ['software', 'wall', 'pencil', 'paper'],
    optionsAr: ['البرمجيات (Software)', 'الجدار', 'القلم', 'الورق'],
    correctAnswerEn: 'software',
    correctAnswerAr: 'البرمجيات (Software)',
    explanationEn: 'An operating system manages hardware and connects it to users and software applications.',
    explanationAr: 'ينسق نظام التشغيل العمل بين المستخدم والمكونات المادية والبرمجيات والتطبيقات.'
  },
  'p1-q11': {
    questionTextEn: 'ATMs and Point of Sale terminals use ........ systems.',
    questionTextAr: 'تستخدم ماكينات الصراف الآلي (ATM) ونقاط البيع (POS) أنظمة تشغيل ........ .',
    optionsEn: ['wearable', 'gaming', 'embedded', 'mobile'],
    optionsAr: ['قابلة للارتداء', 'الألعاب', 'مدمجة (Embedded)', 'الهواتف'],
    correctAnswerEn: 'embedded',
    correctAnswerAr: 'مدمجة (Embedded)',
    explanationEn: 'Embedded operating systems run dedicated machines like ATMs and POS payment terminals.',
    explanationAr: 'الأنظمة المدمجة (Embedded Systems) مصممة لتشغيل أجهزة مخصصة مثل ماكينات ATM.'
  },
  'p1-q12': {
    questionTextEn: 'Which operating system is commonly used in smart TVs?',
    questionTextAr: 'أي نظام تشغيل يُستخدم عادةً في أجهزة التلفاز الذكية (Smart TVs)؟',
    optionsEn: ['Tizen', 'Paint', 'Excel', 'MS Access'],
    optionsAr: ['تايزن (Tizen)', 'الرسام (Paint)', 'إكسل (Excel)', 'أكسس (MS Access)'],
    correctAnswerEn: 'Tizen',
    correctAnswerAr: 'تايزن (Tizen)',
    explanationEn: 'Smart TVs use Android TV, Tizen, or webOS.',
    explanationAr: 'تعمل أجهزة التلفاز الذكية بأنظمة مثل Tizen وwebOS وAndroid TV.'
  },
  'p1-q13': {
    questionTextEn: 'To run an installation program from a CD, we start the ........ file.',
    questionTextAr: 'لتشغيل برنامج التثبيت من قرص مدمج (CD)، نبدأ بتشغيل ملف ........ .',
    optionsEn: ['SETUP.EXE', 'SONG.MP3', 'PHOTO.JPG', 'NOTES.TXT'],
    optionsAr: ['SETUP.EXE', 'SONG.MP3', 'PHOTO.JPG', 'NOTES.TXT'],
    correctAnswerEn: 'SETUP.EXE',
    correctAnswerAr: 'SETUP.EXE',
    explanationEn: 'SETUP.EXE launches the installation wizard from a CD/DVD.',
    explanationAr: 'الملف التنفيذي SETUP.EXE يطلق معالج تثبيت البرامج من القرص المدمج.'
  },
  'p1-q14': {
    questionTextEn: 'Before installing a compressed software file, you must first ........',
    questionTextAr: 'قبل تثبيت برنامج محفوظ في ملف مضغوط، يجب عليك أولاً ........ .',
    optionsEn: ['extract it', 'rename it', 'print it', 'delete it'],
    optionsAr: ['فك ضغطه (Extract)', 'إعادة تسميته', 'طباعته', 'حذفه'],
    correctAnswerEn: 'extract it',
    correctAnswerAr: 'فك ضغطه (Extract)',
    explanationEn: 'Compressed (.zip/.rar) archives must be extracted before running the setup wizard.',
    explanationAr: 'يجب فك ضغط الملفات المضغوطة أولاً للوصول إلى ملف التثبيت وتشغيله.'
  },
  'p1-q15': {
    questionTextEn: 'A device that installs itself automatically when connected is called a ........ device.',
    questionTextAr: 'الجهاز الذي يثبّت نفسه تلقائياً بمجرد توصيله بالكمبيوتر يُسمى جهاز ........ .',
    optionsEn: ['Plug and Play', 'compressed', 'local', 'manual'],
    optionsAr: ['التوصيل والتشغيل (Plug and Play)', 'مضغوط', 'محلي', 'يدوي'],
    correctAnswerEn: 'Plug and Play',
    correctAnswerAr: 'التوصيل والتشغيل (Plug and Play)',
    explanationEn: 'Plug and Play lets the OS recognize and configure hardware automatically.',
    explanationAr: 'تقنية التوصيل والتشغيل (Plug and Play) تمكّن نظام التشغيل من تهيئة الملحقات فور توصيلها.'
  },
  'p1-q16': {
    questionTextEn: 'A ........ helps the operating system communicate with and control a printer.',
    questionTextAr: 'يساعد ........ نظام التشغيل على التواصل مع الطابعة والتحكم بها.',
    correctAnswerEn: 'driver',
    correctAnswerAr: 'برنامج التعريف (Driver)',
    keywordsEn: ['driver', 'printer driver'],
    keywordsAr: ['تعريف', 'التعريف', 'برنامج التعريف', 'driver'],
    explanationEn: 'A driver is a small program that tells the operating system how to operate a peripheral.',
    explanationAr: 'برنامج التعريف (Driver) يترجم أوامر نظام التشغيل لتتمكن الطابعة أو الجهاز الملحق من العمل.'
  },
  'p1-q17': {
    questionTextEn: 'In the email address sara@gmail.com, the username is ........',
    questionTextAr: 'في عنوان البريد الإلكتروني sara@gmail.com، اسم المستخدم (Username) هو ........ .',
    optionsEn: ['sara', 'gmail.com', '@', 'gmail'],
    optionsAr: ['sara', 'gmail.com', '@', 'gmail'],
    correctAnswerEn: 'sara',
    correctAnswerAr: 'sara',
    explanationEn: 'The username always precedes the @ symbol.',
    explanationAr: 'يقع اسم المستخدم دائماً قبل علامة @ في عنوان البريد الإلكتروني.'
  },
  'p1-q18': {
    questionTextEn: 'Unwanted advertising emails sent to many users are called ........',
    questionTextAr: 'رسائل البريد الإلكتروني الإعلانية غير المرغوب فيها المرسلة لكثير من المستخدمين تُسمى ........ .',
    optionsEn: ['spam', 'drafts', 'sent mail', 'subjects'],
    optionsAr: ['الرسائل المزعجة (Spam)', 'المسودات (Drafts)', 'البريد المرسل', 'العناوين'],
    correctAnswerEn: 'spam',
    correctAnswerAr: 'الرسائل المزعجة (Spam)',
    explanationEn: 'Junk or unsolicited advertising mail is called Spam.',
    explanationAr: 'الرسائل غير المرغوب فيها أو الإعلانية الجماعية تُصنّف كبريد مزعج (Spam).'
  },
  'p1-q19': {
    questionTextEn: 'Saving files on servers accessible over the Internet is called ........',
    questionTextAr: 'حفظ الملفات على خوادم يمكن الوصول إليها عبر شبكة الإنترنت يُسمى ........ .',
    optionsEn: ['cloud storage', 'recycling', 'compression', 'extraction'],
    optionsAr: ['التخزين السحابي (Cloud storage)', 'إعادة التدوير', 'الضغط', 'فك الضغط'],
    correctAnswerEn: 'cloud storage',
    correctAnswerAr: 'التخزين السحابي (Cloud storage)',
    explanationEn: 'Cloud storage platforms like Google Drive and OneDrive store files in remote data centers.',
    explanationAr: 'التخزين السحابي يحفظ ملفاتك في مراكز بيانات عبر الإنترنت للوصول إليها من أي مكان.'
  },
  'p1-q20': {
    questionTextEn: 'A backup is an extra copy of data saved to protect against loss if a device breaks.',
    questionTextAr: 'النسخة الاحتياطية (Backup) هي نسخة إضافية من البيانات تُحفظ للحماية من الضياع عند تعطل الجهاز.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'Backups allow recovery of important files from the cloud if your PC is lost or damaged.',
    explanationAr: 'عبارة صحيحة: تتيح النسخة الاحتياطية استعادة الملفات الهامة إذا فُقد الجهاز أو تلف.'
  },
  'p1-q21': {
    questionTextEn: 'The button used to share your computer screen during a Google Meet session is ........',
    questionTextAr: 'الزر المستخدم لمشاركة شاشة جهازك أثناء اجتماع Google Meet هو ........ .',
    optionsEn: ['Present now', 'Leave call', 'Join', 'Mute'],
    optionsAr: ['مشاركة العرض الآن (Present now)', 'مغادرة المكالمة', 'انضمام', 'كتم الصوت'],
    correctAnswerEn: 'Present now',
    correctAnswerAr: 'مشاركة العرض الآن (Present now)',
    explanationEn: 'Clicking Present now lets you share a window, tab, or your entire screen.',
    explanationAr: 'زر Present now يتيح عرض شاشتك أو نافذة محددة لباقي المشاركين في الاجتماع.'
  },
  'p1-q22': {
    questionTextEn: 'In Microsoft Access, a column in a database table is called a ........ while a row is called a ........',
    questionTextAr: 'في Microsoft Access، يُسمى العمود في جدول قاعدة البيانات ........ بينما يُسمى الصف ........ .',
    optionsEn: ['field / record', 'record / field', 'query / form', 'cell / sheet'],
    optionsAr: ['حقل / سجل (field / record)', 'سجل / حقل', 'استعلام / نموذج', 'خلية / ورقة'],
    correctAnswerEn: 'field / record',
    correctAnswerAr: 'حقل / سجل (field / record)',
    explanationEn: 'Columns represent Fields (one type of data) and rows represent Records (all data about one item).',
    explanationAr: 'في جداول قواعد البيانات تمثّل الأعمدة الحقول (Fields) وتمثّل الصفوف السجلات (Records).'
  },
  'p1-q23': {
    questionTextEn: 'The primary key can repeat for two different records in the same table.',
    questionTextAr: 'يمكن أن يتكرر المفتاح الأساسي (Primary Key) لسجلّين مختلفين في نفس الجدول.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'False',
    correctAnswerAr: 'خطأ',
    explanationEn: 'The Primary Key (such as Student ID) must be unique for every single record.',
    explanationAr: 'عبارة خاطئة: المفتاح الأساسي قيمة فريدة تميّز كل سجل ولا يمكن تكرارها أبداً.'
  },
  'p1-q24': {
    questionTextEn: 'With the ........ logical operator in a database query, BOTH conditions must be true.',
    questionTextAr: 'مع المعامل المنطقي ........ في استعلام قاعدة البيانات، يجب أن يتحقق الشرطان معاً.',
    optionsEn: ['And', 'Or', 'Not', 'None'],
    optionsAr: ['و (And)', 'أو (Or)', 'نفي (Not)', 'لا شيء'],
    correctAnswerEn: 'And',
    correctAnswerAr: 'و (And)',
    explanationEn: 'And requires every condition to match; Or requires at least one condition to match.',
    explanationAr: 'المعامل المنطقي And يشترط تحقق جميع الشروط معاً، بينما Or يكتفي بتحقق شرط واحد.'
  },
  'p1-q25': {
    questionTextEn: 'The conditions of an Access query are typed inside the ........ row.',
    questionTextAr: 'تُكتب شروط الاستعلام في برنامج Access داخل صف ........ .',
    correctAnswerEn: 'Criteria',
    correctAnswerAr: 'المعايير (Criteria)',
    keywordsEn: ['criteria'],
    keywordsAr: ['criteria', 'المعايير', 'معايير'],
    explanationEn: 'In Query Design, filtering rules like > 45 are written in the Criteria row.',
    explanationAr: 'في شاشة تصميم الاستعلام تُكتب شروط التصفية مثل > 45 داخل صف المعايير (Criteria).'
  },
  'p1-q26': {
    questionTextEn: 'Which sharing permission allows a team member only to see a shared Google Drive file without changing it?',
    questionTextAr: 'أي صلاحية مشاركة تسمح لعضو الفريق بمشاهدة ملف Google Drive المشترك فقط دون تعديله؟',
    optionsEn: ['Viewer', 'Editor', 'Owner', 'Organizer'],
    optionsAr: ['مشاهد (Viewer)', 'محرر (Editor)', 'مالك (Owner)', 'منسّق (Organizer)'],
    correctAnswerEn: 'Viewer',
    correctAnswerAr: 'مشاهد (Viewer)',
    explanationEn: 'Viewer = read only; Commenter = write comments; Editor = edit and change the file.',
    explanationAr: 'صلاحية مشاهد (Viewer) للقراءة فقط دون تعديل، أما محرر (Editor) فيستطيع التعديل.'
  },
  'p1-q27': {
    questionTextEn: 'Your team will make a project "Green School". Write which Google tool you will use for: (a) report, (b) survey chart, (c) presentation, and how to share files.',
    questionTextAr: 'سيُعد فريقك مشروع «المدرسة الخضراء». اكتب أي أداة من Google ستستخدمها لكل من: (أ) التقرير، (ب) رسم بياني للاستطلاع، (ج) العرض التقديمي، وكيف تشارك الملفات.',
    correctAnswerEn: '(a) Google Docs for the report; (b) Google Sheets for charts; (c) Google Slides for presentation. Save all files in a Google Drive folder and click Share (Editor for team members, Viewer for teacher).',
    correctAnswerAr: '(أ) Google Docs لكتابة التقرير؛ (ب) Google Sheets للرسوم البيانية؛ (ج) Google Slides للعرض التقديمي. تحفظ الملفات في Google Drive ثم نضغط Share بصلاحية Editor للزملاء وViewer للمعلم.',
    keywordsEn: ['docs', 'sheets', 'slides', 'drive', 'share', 'editor', 'viewer'],
    keywordsAr: ['docs', 'sheets', 'slides', 'drive', 'مشاركة', 'محرر', 'مشاهد'],
    explanationEn: 'Docs handles reports, Sheets builds survey charts, Slides makes presentations, and Drive shares them with roles.',
    explanationAr: 'تُستخدم مستندات Google Docs للتقارير وSheets للبيانات والرسوم وSlides للعروض مع حفظها ومشاركتها عبر Drive.'
  },
  'p1-q28': {
    questionTextEn: 'A Students table has: Sara (Arabic 42, English 47), Omar (Arabic 39, English 44), Mona (Arabic 46, English 49). (a) Which names appear in "Arabic > 40"? (b) Which names appear in "English > 45 And Arabic < 45"?',
    questionTextAr: 'جدول الطلاب يحتوي: سارة (عربي 42، إنجليزي 47)، عمر (عربي 39، إنجليزي 44)، منى (عربي 46، إنجليزي 49). (أ) من يظهر في استعلام "Arabic > 40"؟ (ب) من يظهر في استعلام "English > 45 And Arabic < 45"؟',
    correctAnswerEn: '(a) Sara (42) and Mona (46). (b) Only Sara appears because English 47 > 45 AND Arabic 42 < 45 (Mona fails Arabic < 45; Omar fails English > 45).',
    correctAnswerAr: '(أ) سارة (42) ومنى (46). (ب) سارة فقط لأن درجتها في الإنجليزي 47 أكبر من 45 والعربي 42 أقل من 45.',
    keywordsEn: ['sara', 'mona', '42', '46', '47'],
    keywordsAr: ['سارة', 'منى', 'sara', 'mona'],
    explanationEn: 'For AND queries, both conditions must hold true simultaneously for the same student record.',
    explanationAr: 'في استعلام And يجب أن يتحقق الشرطان معاً لنفس السجل؛ لذا تنجح سارة فقط في الشرط المركب.'
  },

  // =========================================================================
  // PREP 3 ICT & AI 2026/2027 BANK (p3-q1..15)
  // =========================================================================
  'p3-q1': {
    questionTextEn: 'Which Computational Thinking pillar means breaking down a complex problem into smaller, easier parts?',
    questionTextAr: 'أي ركيزة من ركائز التفكير الحاسوبي تعني تقسيم المشكلة المعقدة إلى أجزاء أصغر وأسهل؟',
    optionsEn: ['Decomposition', 'Abstraction', 'Pattern Recognition', 'Debugging'],
    optionsAr: ['التجزئة / التحليل (Decomposition)', 'التجريد (Abstraction)', 'التعرف على الأنماط', 'تصحيح الأخطاء'],
    correctAnswerEn: 'Decomposition',
    correctAnswerAr: 'التجزئة / التحليل (Decomposition)',
    explanationEn: 'Decomposition breaks large problems into manageable sub-tasks.',
    explanationAr: 'التجزئة (Decomposition) تقسّم المشكلة الكبيرة إلى مهام فرعية يسهل حلها.'
  },
  'p3-q2': {
    questionTextEn: 'Filtering out unnecessary details and focusing ONLY on essential information is called:',
    questionTextAr: 'تصفية التفاصيل غير الضرورية والتركيز فقط على المعلومات الأساسية يُسمى:',
    optionsEn: ['Abstraction', 'Decomposition', 'Concatenation', 'Overfitting'],
    optionsAr: ['التجريد (Abstraction)', 'التجزئة (Decomposition)', 'دمج النصوص', 'فرط الملاءمة (Overfitting)'],
    correctAnswerEn: 'Abstraction',
    correctAnswerAr: 'التجريد (Abstraction)',
    explanationEn: 'Abstraction removes irrelevant noise to highlight the core logic of the problem.',
    explanationAr: 'التجريد (Abstraction) يستبعد التفاصيل الثانوية لإبراز جوهر المشكلة والمنطق الأساسي.'
  },
  'p3-q3': {
    questionTextEn: 'How does Machine Learning differ from Traditional Programming?',
    questionTextAr: 'كيف يختلف تعلم الآلة (Machine Learning) عن البرمجة التقليدية؟',
    optionsEn: [
      'Machine Learning takes Data + Answers to discover Rules',
      'Machine Learning takes Rules + Hardcoded If statements only',
      'Traditional Programming needs zero rules',
      'Machine Learning cannot process numbers'
    ],
    optionsAr: [
      'يتلقى تعلم الآلة البيانات + الإجابات ليستنتج القواعد',
      'يعتمد تعلم الآلة على شروط If الثابتة فقط',
      'البرمجة التقليدية لا تحتاج لأي قواعد',
      'تعلم الآلة لا يستطيع معالجة الأرقام'
    ],
    correctAnswerEn: 'Machine Learning takes Data + Answers to discover Rules',
    correctAnswerAr: 'يتلقى تعلم الآلة البيانات + الإجابات ليستنتج القواعد',
    explanationEn: 'Traditional code applies human-written rules; ML discovers rules by analyzing training data and answers.',
    explanationAr: 'البرمجة التقليدية تطبّق قواعد يكتبها المبرمج، بينما تعلم الآلة يستنتج القواعد تلقائياً من البيانات والأمثلة.'
  },
  'p3-q4': {
    questionTextEn: 'In an AI workflow, the unseen dataset used to evaluate final model accuracy is the .......... dataset.',
    questionTextAr: 'في مسار عمل الذكاء الاصطناعي، مجموعة البيانات غير المرئية المستخدمة لقياس دقة النموذج النهائية هي مجموعة .......... .',
    correctAnswerEn: 'Testing',
    correctAnswerAr: 'الاختبار (Testing)',
    keywordsEn: ['testing', 'test'],
    keywordsAr: ['الاختبار', 'اختبار', 'testing'],
    explanationEn: 'Testing data is kept unseen during training to honestly measure accuracy.',
    explanationAr: 'تُحجب بيانات الاختبار (Testing) أثناء التدريب لقياس كفاءة النموذج الحقيقية عند التعميم.'
  },
  'p3-q5': {
    questionTextEn: 'In Python, if word = "Python", what is the output of print(word[0])?',
    questionTextAr: 'في لغة بايثون، إذا كان word = "Python"، فما ناتج تنفيذ الأمر print(word[0])؟',
    optionsEn: ['P', 'y', 'n', '0'],
    optionsAr: ['P', 'y', 'n', '0'],
    correctAnswerEn: 'P',
    correctAnswerAr: 'P',
    explanationEn: 'Python strings are zero-indexed, so index [0] returns the very first character ("P").',
    explanationAr: 'تبدأ فهرسة النصوص في Python دائماً من الصفر، لذا يعيد الفهرس [0] الحرف الأول "P".'
  },
  'p3-q6': {
    questionTextEn: 'Which Python list method adds a new item to the end of a list?',
    questionTextAr: 'أي دالة للقوائم (Lists) في بايثون تضيف عنصراً جديداً إلى نهاية القائمة؟',
    optionsEn: ['append()', 'remove()', 'sort()', 'len()'],
    optionsAr: ['append()', 'remove()', 'sort()', 'len()'],
    correctAnswerEn: 'append()',
    correctAnswerAr: 'append()',
    explanationEn: 'list.append(item) appends a new element to the end of the list.',
    explanationAr: 'تضيف الدالة append() عنصراً جديداً في نهاية القائمة مباشرة.'
  },
  'p3-q7': {
    questionTextEn: 'In Python, the .......... function returns the number of characters in a string or items in a list.',
    questionTextAr: 'في لغة بايثون، تعيد الدالة .......... عدد الأحرف في النص أو عدد العناصر في القائمة.',
    correctAnswerEn: 'len()',
    correctAnswerAr: 'len()',
    keywordsEn: ['len', 'len()'],
    keywordsAr: ['len', 'len()'],
    explanationEn: 'len(sequence) returns the integer length of strings, lists, and tuples.',
    explanationAr: 'تُحسب طول السلسلة النصية أو القائمة باستخدام الدالة المدمجة len().'
  },
  'p3-q8': {
    questionTextEn: 'Which Python keyword is used to define a new function?',
    questionTextAr: 'أي كلمة مفتاحية في بايثون تُستخدم لتعريف دالة جديدة؟',
    optionsEn: ['def', 'func', 'function', 'define'],
    optionsAr: ['def', 'func', 'function', 'define'],
    correctAnswerEn: 'def',
    correctAnswerAr: 'def',
    explanationEn: 'Every custom function in Python begins with def function_name(parameters):',
    explanationAr: 'تبدأ كل دالة مخصصة في بايثون بالكلمة المفتاحية def متبوعة باسم الدالة والمعاملات.'
  },
  'p3-q9': {
    questionTextEn: 'Indentation is mandatory in Python to indicate the body of a function or loop.',
    questionTextAr: 'المسافات البادئة (Indentation) إجبارية في بايثون لتحديد جسم الدالة أو حلقة التكرار.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'Python uses consistent whitespace indentation instead of curly braces to define code blocks.',
    explanationAr: 'عبارة صحيحة: تعتمد بايثون على المسافات البادئة المنتظمة بدلاً من الأقواس المعقوفة لتحديد الكتل البرمجية.'
  },
  'p3-q10': {
    questionTextEn: 'Which Python statement block catches user input errors safely without crashing the program?',
    questionTextAr: 'أي بنية برمجية في بايثون تلتقط أخطاء إدخال المستخدم بأمان دون أن يتوقف البرنامج فجأة؟',
    optionsEn: ['try ... except', 'if ... loop', 'def ... return', 'for ... in'],
    optionsAr: ['try ... except', 'if ... loop', 'def ... return', 'for ... in'],
    correctAnswerEn: 'try ... except',
    correctAnswerAr: 'try ... except',
    explanationEn: 'Code that might raise an error runs inside try, and errors are caught inside except.',
    explanationAr: 'تعمل كتلة try على تشغيل الكود المحتمل حدوث خطأ فيه، بينما تلتقط except الاستثناء وتمنع الانهيار.'
  },
  'p3-q11': {
    questionTextEn: 'Entering letters such as "abc" into int(input()) triggers a ValueError in Python.',
    questionTextAr: 'إدخال حروف مثل "abc" داخل الدالة int(input()) يسبب خطأ من نوع ValueError في بايثون.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'int() cannot convert non-numeric letters into an integer, so it raises a ValueError.',
    explanationAr: 'عبارة صحيحة: لا تستطيع int() تحويل الحروف إلى أرقام صحيحة فتُطلق خطأ ValueError.'
  },
  'p3-q12': {
    questionTextEn: 'Explain the difference between Classification and Regression in AI prediction.',
    questionTextAr: 'اشرح الفرق بين التصنيف (Classification) والانحدار (Regression) في تنبؤات الذكاء الاصطناعي.',
    correctAnswerEn: 'Classification predicts a discrete category (e.g., spam/not spam), while Regression predicts a continuous numeric value (e.g., house price or temperature).',
    correctAnswerAr: 'يتنبأ التصنيف (Classification) بفئة محددة (مثل بريد مزعج/عادي)، بينما يتنبأ الانحدار (Regression) بقيمة رقمية مستمرة (مثل السعر أو الحرارة).',
    keywordsEn: ['category', 'class', 'number', 'numeric', 'continuous', 'discrete'],
    keywordsAr: ['فئة', 'تصنيف', 'رقم', 'عددية', 'مستمرة'],
    explanationEn: 'Classification outputs categories/labels, whereas Regression outputs continuous numbers.',
    explanationAr: 'التصنيف يخرج فئات وتسميات منفصلة، والانحدار يخرج قيماً رقمية متصلة.'
  },
  'p3-q13': {
    questionTextEn: 'What is a Deepfake, and why is it a cybersecurity risk?',
    questionTextAr: 'ما هو التزييف العميق (Deepfake)، ولماذا يُعد خطراً على الأمن السيبراني؟',
    correctAnswerEn: 'AI-generated realistic fake audio or video that impersonates real people to spread misinformation or commit fraud.',
    correctAnswerAr: 'مقاطع صوتية أو مرئية مزيفة وواقعية بالذكاء الاصطناعي تنتحل شخصيات حقيقية لنشر التضليل أو الاحتيال.',
    keywordsEn: ['fake', 'ai', 'video', 'audio', 'impersonate', 'fraud', 'misinformation'],
    keywordsAr: ['مزيف', 'فيديو', 'صوت', 'انتحال', 'تضليل', 'احتيال'],
    explanationEn: 'Deepfakes manipulate media to deceive victims or bypass voice/face trust.',
    explanationAr: 'يتلاعب التزييف العميق بالوسائط لخداع الضحايا وتمرير عمليات احتيال أو نشر أخبار كاذبة.'
  },
  'p3-q14': {
    questionTextEn: 'Intellectual Property laws protect creative works, software code, and inventions against unauthorized copying.',
    questionTextAr: 'تحمي قوانين الملكية الفكرية الأعمال الإبداعية والأكواد البرمجية والاختراعات من النسخ غير المصرح به.',
    optionsEn: ['True', 'False'],
    optionsAr: ['صح', 'خطأ'],
    correctAnswerEn: 'True',
    correctAnswerAr: 'صح',
    explanationEn: 'IP law safeguards creators\' rights over original code, art, text, and inventions.',
    explanationAr: 'عبارة صحيحة: تصون قوانين الملكية الفكرية حقوق المبدعين والمبرمجين ضد السرقة أو النسخ غير القانوني.'
  },
  'p3-q15': {
    questionTextEn: 'Write a 2-line Python function named square(n) that returns n * n.',
    questionTextAr: 'اكتب دالة بايثون من سطرين باسم square(n) تُعيد ناتج n * n.',
    correctAnswerEn: 'def square(n):\n    return n * n',
    correctAnswerAr: 'def square(n):\n    return n * n',
    keywordsEn: ['def', 'square', 'return', 'n * n'],
    keywordsAr: ['def', 'square', 'return', 'n * n'],
    explanationEn: 'Define with def square(n): and return n * n using proper indentation.',
    explanationAr: 'تُعرَّف الدالة بكلمة def square(n): ثم مسافة بادئة وأمر return n * n.'
  }
};
