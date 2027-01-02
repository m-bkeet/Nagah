import type { RevisionExamModel, RevisionQuestion } from './grade6IctFinalRevision';

type ScientificTermItem = [
  unit: number,
  lesson: number,
  textEn: string,
  textAr: string,
  answerEn: string,
  answerAr: string,
  keywords: string[],
  explanationAr: string
];

type CorrectUnderlinedItem = [
  unit: number,
  lesson: number,
  textEn: string,
  underlinedEn: string,
  textAr: string,
  underlinedAr: string,
  answerEn: string,
  answerAr: string,
  keywords: string[],
  explanationAr: string
];

type ShortAnswerItem = [
  unit: number,
  lesson: number,
  textEn: string,
  textAr: string,
  answerEn: string,
  answerAr: string,
  keywords: string[],
  explanationAr: string
];

// 50 core Prep 1 ICT scientific term items across all 9 lessons
const PONY_SCIENTIFIC_TERMS: ScientificTermItem[] = [
  // Lesson 1: Green Technology
  [1, 1, 'Clean, eco-friendly, and sustainable technology that protects the environment.', 'تكنولوجيا نظيفة وصديقة للبيئة ومستدامة تحمي البيئة.', 'Green technology|sustainable technology', 'التكنولوجيا الخضراء', ['green', 'sustainable', 'خضراء', 'مستدامة'], 'التكنولوجيا الخضراء تهدف إلى ترشيد الموارد وتقليل التلوث.'],
  [1, 1, 'Energy generated from sunlight using photovoltaic panels.', 'طاقة يتم توليدها من ضوء الشمس باستخدام الألواح الكهروضوئية.', 'Solar energy|solar power', 'الطاقة الشمسية', ['solar', 'sun', 'شمسية'], 'الألواح الشمسية تحول طاقة الشمس إلى كهرباء.'],
  [1, 1, 'Energy produced using the internal heat of the Earth.', 'طاقة يتم إنتاجها باستخدام الحرارة الداخلية لباطن الأرض.', 'Geothermal energy', 'الطاقة الحرارية الأرضية', ['geothermal', 'حرارية', 'أرضية'], 'تعتمد الطاقة الحرارية الأرضية على حرارة باطن الأرض لتوليد الكهرباء.'],
  [1, 1, 'Energy generated from moving water through dams and turbines.', 'طاقة يتم توليدها من حركة المياه عبر السدود والتوربينات.', 'Hydropower|hydroelectric energy', 'الطاقة الكهرومائية', ['hydro', 'water', 'كهرومائية'], 'حركة المياه تدير التوربينات لتوليد الكهرباء النظيفة.'],
  [1, 1, 'Energy generated from organic materials such as corn and soybeans.', 'طاقة يتم توليدها من المواد العضوية مثل الذرة وفول الصويا.', 'Bioenergy', 'الطاقة الحيوية', ['bioenergy', 'bio', 'حيوية'], 'تُستمد الطاقة الحيوية من الكتلة والمواد العضوية.'],
  [1, 1, 'Converting organic waste into nutrient-rich natural fertilizer for soil.', 'تحويل المخلفات العضوية إلى سماد طبيعي غني بالعناصر لتحسين التربة.', 'Compost|composting', 'السماد العضوي', ['compost', 'سماد', 'عضوي'], 'إعادة تدوير المخلفات العضوية تنتج السماد العضوي (Compost).'],
  [1, 1, 'Buildings designed using eco-friendly, energy-efficient materials.', 'مبانٍ يتم تصميمها وبناؤها باستخدام مواد صديقة للبيئة وموفرة للطاقة.', 'Green buildings', 'المباني الخضراء', ['green', 'building', 'مباني', 'خضراء'], 'المباني الخضراء ترشد استهلاك المياه والكهرباء وتستخدم مواد مستدامة.'],
  [1, 1, 'Devices used to detect smoke, regulate temperature, and conserve water and electricity.', 'أجهزة تُستخدم لاكتشاف الدخان وتنظيم الحرارة وترشيد المياه والكهرباء.', 'Sensors|body sensors', 'المستشعرات', ['sensor', 'مستشعر', 'حساس'], 'تتحكم المستشعرات الذكية تلقائياً في الإضاءة والمياه والحرارة.'],

  // Lesson 2: Digital Transformation
  [1, 2, 'The integration of digital technology into all aspects of work and daily life.', 'دمج التكنولوجيا الرقمية في جميع جوانب العمل والحياة اليومية.', 'Digital transformation', 'التحول الرقمي', ['digital', 'transformation', 'تحول', 'رقمي'], 'التحول الرقمي يرفع الكفاءة ويقلل الاعتماد على الإجراءات الورقية.'],
  [1, 2, 'A licensed electronic payment application approved by the Central Bank of Egypt.', 'تطبيق دفع إلكتروني مرخّص ومعتمد من البنك المركزي المصري.', 'InstaPay', 'إنستاباي', ['instapay', 'إنستاباي', 'انستاباي'], 'يُستخدم تطبيق InstaPay للتحويلات والمدفوعات الإلكترونية الفورية.'],
  [1, 2, 'An Egyptian governmental digital platform providing online services to citizens.', 'منصة حكومية رقمية مصرية تقدم خدمات إلكترونية متنوعة للمواطنين.', 'Digital Egypt', 'مصر الرقمية', ['digital egypt', 'مصر الرقمية'], 'توفر منصة مصر الرقمية خدمات التموين والمرور والتوثيق عبر الإنترنت.'],
  [1, 2, 'A national electronic payment card used to pay for goods and services.', 'بطاقة دفع إلكترونية وطنية تُستخدم لسداد قيمة السلع والخدمات.', 'Meeza|Meeza card', 'بطاقة ميزة', ['meeza', 'ميزة'], 'بطاقة ميزة (Meeza) مثال على بطاقات الدفع الإلكتروني.'],
  [1, 2, 'An electricity distribution network integrating green tech with digital transformation.', 'شبكة توزيع كهرباء تدمج التكنولوجيا الخضراء مع التحول الرقمي.', 'Smart energy grid|smart grid', 'شبكة الطاقة الذكية', ['smart', 'grid', 'شبكة', 'ذكية'], 'شبكات الطاقة الذكية تحسّن كفاءة توزيع الطاقة وتقلل الفاقد.'],

  // Lesson 3: Operating Systems
  [1, 3, 'The main software that manages computer hardware components and runs programs.', 'البرنامج الرئيسي الذي يدير المكونات المادية للكمبيوتر ويشغل البرامج.', 'Operating system|OS', 'نظام التشغيل', ['operating', 'system', 'os', 'نظام التشغيل'], 'يدير نظام التشغيل المكونات المادية ويوفر واجهة للمستخدم.'],
  [1, 3, 'The opening screen of an operating system that displays icons and bars.', 'الشاشة الافتتاحية لنظام التشغيل التي تعرض الأيقونات والأشرطة.', 'Desktop', 'سطح المكتب', ['desktop', 'سطح المكتب'], 'يضم سطح المكتب الأيقونات وشريط المهام عند بدء التشغيل.'],
  [1, 3, 'Small symbols on the desktop representing programs, files, and system settings.', 'رموز صغيرة على سطح المكتب تمثل البرامج والملفات وإعدادات النظام.', 'Icons', 'الأيقونات', ['icon', 'أيقونات', 'ايقونات'], 'الأيقونات هي الرموز الرسومية للوصول السريع للبرامج والملفات.'],
  [1, 3, 'An operating system developed by Google for smartphones and tablets.', 'نظام تشغيل طوّرته شركة Google للهواتف الذكية والأجهزة اللوحية.', 'Android', 'أندرويد', ['android', 'أندرويد', 'اندرويد'], 'Android من أكثر أنظمة تشغيل الهواتف الذكية انتشاراً.'],
  [1, 3, 'An operating system developed by Apple for iPhone and iPad devices.', 'نظام تشغيل طوّرته شركة Apple لأجهزة iPhone و iPad.', 'iOS', 'نظام iOS', ['ios'], 'تعتمد أجهزة Apple المحمولة على نظام التشغيل iOS.'],
  [1, 3, 'Electronic terminals used in stores enabling customers to pay for purchases.', 'محطات إلكترونية في المتاجر تمكّن العملاء من دفع ثمن مشترياتهم.', 'Point of Sale|POS|POS terminals', 'نقاط البيع', ['pos', 'point of sale', 'نقاط البيع'], 'تعتمد محطات POS على أنظمة تشغيل مدمجة لمعالجة المدفوعات.'],
  [1, 3, 'Dedicated operating systems used on network servers and data centers.', 'أنظمة تشغيل مخصصة تُستخدم على خوادم الشبكات ومراكز البيانات.', 'Linux|Windows Server', 'لينكس أو ويندوز سيرفر', ['linux', 'windows server', 'لينكس', 'سيرفر'], 'تعمل الخوادم غالباً بتوزيعات Linux أو Microsoft Windows Server.'],

  // Lesson 4: Installing & Removing Software & Peripherals
  [1, 4, 'A small software program that helps the operating system communicate with a hardware device.', 'برنامج صغير يساعد نظام التشغيل على التعرف على الجهاز المادي وتشغيله.', 'Driver|device driver', 'التعريف', ['driver', 'تعريف'], 'يحتاج كل جهاز طرفي مثل الطابعة إلى تعريف (Driver) ليعمل بشكل سليم.'],
  [1, 4, 'A Windows feature that automatically detects and installs newly connected devices.', 'ميزة في ويندوز تتعرف تلقائياً على الأجهزة المتصلة حديثاً وتثبت تعريفاتها.', 'Plug and Play', 'التوصيل والتشغيل', ['plug and play', 'توصيل وتشغيل'], 'تسهل ميزة Plug and Play تثبيت الأجهزة دون خطوات يدوية معقدة.'],
  [1, 4, 'The Windows tool used to uninstall programs and add older non-Plug-and-Play printers.', 'أداة ويندوز المستخدمة لحذف البرامج وإضافة الطابعات القديمة غير المدعومة تلقائياً.', 'Control Panel', 'لوحة التحكم', ['control panel', 'لوحة التحكم'], 'يتم إلغاء تثبيت البرامج وإضافة الأجهزة يدوياً من لوحة التحكم.'],
  [1, 4, 'The process of extracting files from a compressed archive before using them.', 'عملية استخراج الملفات من ملف مضغوط لتتمكن من استخدامها وتثبيتها.', 'Unzip|extract', 'فك الضغط', ['unzip', 'extract', 'فك الضغط'], 'يجب فك ضغط البرامج المضغوطة أولاً قبل تشغيل ملف التثبيت.'],
  [1, 4, 'The legacy port used to connect older printers to a computer.', 'المنفذ القديم المستخدم لتوصيل الطابعات القديمة بالكمبيوتر.', 'LPT1|LPT1 port', 'منفذ LPT1', ['lpt1', 'lpt'], 'تتصل الطابعات القديمة بمنفذ LPT1 بينما الحديثة تستخدم USB.'],

  // Lesson 5: Email
  [1, 5, 'A digital communication system used to send and receive messages and attachments over the Internet.', 'نظام تواصل رقمي يُستخدم لإرسال واستقبال الرسائل والمرفقات عبر الإنترنت.', 'Email|electronic mail', 'البريد الإلكتروني', ['email', 'electronic mail', 'بريد', 'الكتروني'], 'يعد البريد الإلكتروني وسيلة تواصل غير مباشر واسعة الانتشار.'],
  [1, 5, 'The unique and distinctive part of an email address before the @ symbol.', 'الجزء الفريد والمميز من عنوان البريد الإلكتروني الذي يأتي قبل علامة @.', 'Username', 'اسم المستخدم', ['username', 'user name', 'اسم المستخدم'], 'لا يمكن أن يتطابق اسم المستخدم لشخصين على نفس نطاق البريد.'],
  [1, 5, 'The part of an email address indicating the email server that stores messages.', 'الجزء من عنوان البريد الإلكتروني الذي يشير إلى خادم البريد الذي يخزن الرسائل.', 'Domain name', 'اسم النطاق', ['domain', 'نطاق'], 'مثال اسم النطاق في البريد: gmail.com أو yahoo.com.'],
  [1, 5, 'Unwanted or junk messages sent in bulk, considered a major disadvantage of email.', 'رسائل غير مرغوب فيها تُرسل بكثرة وتُعد من أبرز عيوب البريد الإلكتروني.', 'Spam|spam messages', 'الرسائل المزعجة', ['spam', 'مزعجة'], 'تشمل عيوب البريد الإلكتروني الرسائل المزعجة والاحتيال والفيروسات.'],
  [1, 5, 'The symbol separating the username and domain name in an email address.', 'الرمز الذي يفصل بين اسم المستخدم واسم النطاق في عنوان البريد الإلكتروني.', '@|at symbol', 'علامة @', ['@', 'at'], 'تُكتب علامة @ دائماً بين اسم المستخدم واسم النطاق.'],

  // Lesson 6: Cloud Computing
  [2, 6, 'Delivering computing services like storage and apps over the Internet from remote data centers.', 'تقديم خدمات الحوسبة مثل التخزين والتطبيقات عبر الإنترنت من مراكز بيانات بعيدة.', 'Cloud computing', 'الحوسبة السحابية', ['cloud computing', 'حوسبة سحابية'], 'تتيح الحوسبة السحابية استخدام الموارد عبر الإنترنت دون أجهزة فائقة.'],
  [2, 6, 'Storing, sharing, and accessing files and folders online anytime and anywhere.', 'تخزين ومشاركة والوصول إلى الملفات والمجلدات عبر الإنترنت في أي وقت ومكان.', 'Cloud storage', 'التخزين السحابي', ['cloud storage', 'تخزين سحابي'], 'يحفظ التخزين السحابي ملفاتك عبر الإنترنت ويتيح مشاركتها بسهولة.'],
  [2, 6, 'A cloud storage feature that protects data from loss if your device is damaged.', 'ميزة في التخزين السحابي تحمي البيانات من الفقدان عند تلف جهازك.', 'Data backup|backup', 'النسخ الاحتياطي للبيانات', ['backup', 'نسخ احتياطي'], 'النسخ الاحتياطي يحافظ على نسخة آمنة من ملفاتك على السحابة.'],
  [2, 6, 'A cloud spreadsheet application provided by Google for tables and calculations.', 'تطبيق جداول بيانات سحابي توفره Google للجداول والعمليات الحسابية.', 'Google Sheets', 'جداول بيانات جوجل', ['google sheets', 'sheets', 'جداول بيانات'], 'يُستخدم Google Sheets لإنشاء الجداول ومشاركتها سحابياً.'],
  [2, 6, 'A cloud collaboration platform used in education for classes and assignments.', 'منصة تعاون سحابية تُستخدم في التعليم لإدارة الفصول والواجبات.', 'Google Classroom', 'جوجل كلاس روم', ['google classroom', 'classroom', 'كلاس روم'], 'يستخدم المعلمون والطلاب Google Classroom للتعلم والتعاون عبر الإنترنت.'],

  // Lesson 7: Google Meet
  [2, 7, 'A Google service used for online video conferencing and collaborative meetings.', 'خدمة من Google تُستخدم لعقد مؤتمرات الفيديو والاجتماعات التعاونية عبر الإنترنت.', 'Google Meet', 'جوجل ميت', ['google meet', 'meet', 'جوجل ميت'], 'يتيح Google Meet عقد مكالمات فيديو ومشاركة الشاشة مع الآخرين.'],
  [2, 7, 'The Google Meet option used to schedule a meeting for next week.', 'خيار في Google Meet يُستخدم لجدولة اجتماع للأسبوع القادم.', 'Create a meeting for later', 'إنشاء اجتماع لوقت لاحق', ['later', 'create a meeting for later', 'لاحق'], 'يولّد هذا الخيار رابط اجتماع يمكن استخدامه في موعد مستقبلي.'],
  [2, 7, 'The Google Meet button you must click once you finish showing your screen.', 'زر في Google Meet يجب النقر عليه عند الانتهاء من عرض شاشتك.', 'Stop presenting', 'إيقاف العرض', ['stop presenting', 'stop', 'إيقاف العرض', 'ايقاف العرض'], 'يوقف هذا الزر مشاركة الشاشة أمام المشاركين في الاجتماع.'],
  [2, 7, 'The Google Meet feature that lets you display your entire screen, a window, or a tab.', 'ميزة في Google Meet تتيح عرض شاشتك الكاملة أو نافذة أو تبويباً محدداً.', 'Share screen|present now', 'مشاركة الشاشة', ['share screen', 'present', 'مشاركة الشاشة'], 'تُستخدم لمشاركة العروض التقديمية والمستندات أثناء الاجتماع.'],
  [2, 7, 'The audio device you should mute during a meeting when you stop speaking.', 'جهاز الصوت الذي يجب كتمه أثناء الاجتماع عندما تتوقف عن التحدث.', 'Microphone|mic', 'الميكروفون', ['microphone', 'mic', 'ميكروفون'], 'كتم الميكروفون يقلل الضوضاء ويُعد من آداب الاجتماعات عبر الإنترنت.'],

  // Lesson 8: Database Design
  [2, 8, 'An organized and linked collection of data stored for easy retrieval and management.', 'مجموعة منظمة ومترابطة من البيانات تُخزن لسهولة الاسترجاع والإدارة.', 'Database', 'قاعدة البيانات', ['database', 'قاعدة البيانات', 'قواعد البيانات'], 'تُنظم قاعدة البيانات المعلومات في جداول مترابطة يسهل البحث فيها.'],
  [2, 8, 'Very large and diverse sets of data that grow rapidly over time.', 'مجموعات ضخمة ومتنوعة جداً من البيانات تنمو بسرعة بمرور الوقت.', 'Big Data', 'البيانات الضخمة', ['big data', 'بيانات ضخمة'], 'تشمل البيانات الضخمة بيانات مهيكلة وغير مهيكلة وشبه مهيكلة.'],
  [2, 8, 'The primary element and only source of data inside a database.', 'العنصر الأساسي والمصدر الوحيد للبيانات داخل قاعدة البيانات.', 'Data table|table', 'جدول البيانات', ['table', 'data table', 'جدول'], 'تتكون الجداول من صفوف (سجلات) وأعمدة (حقول).'],
  [2, 8, 'A field whose value uniquely identifies each record and never repeats in a table.', 'حقل تميز قيمته كل سجل بشكل فريد ولا تتكرر أبداً داخل نفس الجدول.', 'Primary key', 'المفتاح الأساسي', ['primary key', 'مفتاح أساسي', 'مفتاح اساسي'], 'المفتاح الأساسي يمنع تكرار السجلات داخل جدول قاعدة البيانات.'],
  [2, 8, 'The Access data type that automatically generates a unique sequential number for ID fields.', 'نوع بيانات في Access يولّد رقماً تسلسلياً فريداً تلقائياً لحقل الرقم التعريفي.', 'AutoNumber', 'ترقيم تلقائي', ['autonumber', 'auto number', 'ترقيم تلقائي'], 'AutoNumber مناسب تماماً لحقل ID كـ Primary Key.'],

  // Lesson 9: Forms & Queries
  [2, 9, 'A graphical interface designed to interact with, enter, and edit database records.', 'واجهة رسومية مصممة خصيصاً للتفاعل مع بيانات قاعدة البيانات وإدخالها وتعديلها.', 'Form', 'النموذج', ['form', 'نموذج'], 'يسهّل النموذج عرض بيانات كل سجل بشكل منفصل ومنظم.'],
  [2, 9, 'A database tool used to extract data based on specific conditions or criteria.', 'أداة في قاعدة البيانات تُستخدم لاستخراج البيانات بناءً على شروط أو معايير محددة.', 'Query|queries', 'الاستعلام', ['query', 'queries', 'استعلام'], 'تبحث الاستعلامات عن السجلات المطابقة لشروط محددة في صف Criteria.'],
  [2, 9, 'The view used to create and modify the structure of a query and add criteria.', 'طريقة العرض المستخدمة لإنشاء وتعديل بنية الاستعلام وإضافة الشروط.', 'Design View|query design', 'عرض التصميم', ['design view', 'query design', 'عرض التصميم'], 'تتيح نافذة تصميم الاستعلام التحكم الدقيق في الحقول والشروط.'],
  [2, 9, 'The row inside the Query Design grid used to write filtering conditions.', 'الصف الموجود في شبكة تصميم الاستعلام لكتابة شروط التصفية والبحث.', 'Criteria|criteria row', 'صف المعايير', ['criteria', 'معايير'], 'يُكتب الشرط المطلوب داخل صف Criteria لتصفية نتائج الاستعلام.'],
  [2, 9, 'The Access view that displays each record separately inside a form.', 'طريقة عرض في Access تعرض بيانات كل سجل بشكل منفصل داخل النموذج.', 'Layout View', 'عرض التخطيط', ['layout view', 'عرض التخطيط'], 'تساعد Layout View في تنسيق النموذج أثناء عرض بيانات السجلات.']
];

// 50 Correct the Underlined Word items — every underlinedEn MUST appear inside textEn and underlinedAr inside textAr
const PONY_CORRECT_UNDERLINED: CorrectUnderlinedItem[] = [
  // Lesson 1
  [1, 1, 'Electric vehicles use gasoline to operate and reduce pollution.', 'gasoline', 'تستخدم السيارات الكهربائية البنزين للعمل وتقليل التلوث.', 'البنزين', 'batteries|electric batteries', 'البطاريات', ['batteries', 'battery', 'بطاريات', 'بطارية'], 'السيارات الكهربائية تعمل بالبطاريات بدلاً من الوقود الأحفوري.'],
  [1, 1, 'Solar panels convert wind energy into electricity.', 'wind energy', 'تحول الألواح الشمسية طاقة الرياح إلى كهرباء.', 'طاقة الرياح', 'solar energy|sunlight', 'الطاقة الشمسية', ['solar', 'sunlight', 'sun', 'شمسية', 'الشمس'], 'الألواح الكهروضوئية تحول الطاقة الشمسية إلى كهرباء.'],
  [1, 1, 'Geothermal energy uses sunlight to produce electricity.', 'sunlight', 'تستخدم الطاقة الحرارية الأرضية ضوء الشمس لتوليد الكهرباء.', 'ضوء الشمس', "the Earth's internal heat|internal heat", 'حرارة باطن الأرض', ['internal heat', 'earth', 'حرارة باطن الأرض', 'باطن الأرض'], 'الطاقة الحرارية الأرضية تعتمد على الحرارة الداخلية لباطن الأرض.'],
  [1, 1, 'Hydropower uses wind movement to generate electricity.', 'wind movement', 'تستخدم الطاقة الكهرومائية حركة الرياح لتوليد الكهرباء.', 'حركة الرياح', 'water movement|water', 'حركة المياه', ['water', 'مياه', 'الماء'], 'الطاقة الكهرومائية تولد الكهرباء من حركة المياه.'],
  [1, 1, 'Recycling organic waste produces plastic.', 'plastic', 'ينتج عن إعادة تدوير المخلفات العضوية البلاستيك.', 'البلاستيك', 'compost', 'السماد العضوي', ['compost', 'سماد', 'عضوي'], 'المخلفات العضوية تتحول إلى سماد عضوي (Compost) لتحسين التربة.'],
  [1, 1, 'Printers are used to detect smoke from fires and regulate temperatures.', 'Printers', 'تُستخدم الطابعات لاكتشاف دخان الحرائق وتنظيم درجات الحرارة.', 'الطابعات', 'Sensors', 'المستشعرات', ['sensor', 'مستشعر'], 'المستشعرات (Sensors) هي المسؤولة عن استشعار الحرارة والدخان.'],
  [1, 1, 'Traditional buildings are constructed with eco-friendly materials to save energy.', 'Traditional', 'تُبنى المباني التقليدية بمواد صديقة للبيئة لتوفير الطاقة.', 'التقليدية', 'Green', 'الخضراء', ['green', 'خضراء'], 'المباني الخضراء (Green buildings) توفر الطاقة والمياه.'],

  // Lesson 2
  [1, 2, 'Google Meet is a licensed electronic payment application approved by the Central Bank of Egypt.', 'Google Meet', 'يُعد Google Meet تطبيق دفع إلكتروني مرخّص من البنك المركزي المصري.', 'Google Meet', 'InstaPay', 'إنستاباي', ['instapay', 'إنستاباي', 'انستاباي'], 'تطبيق InstaPay هو تطبيق الدفع الإلكتروني المعتمد من البنك المركزي.'],
  [1, 2, 'YouTube is a governmental digital platform providing online services to citizens.', 'YouTube', 'يُعد YouTube منصة حكومية رقمية تقدم خدمات للمواطنين.', 'YouTube', 'Digital Egypt', 'مصر الرقمية', ['digital egypt', 'مصر الرقمية'], 'منصة مصر الرقمية تقدم الخدمات الحكومية الإلكترونية.'],
  [1, 2, 'Zoom is an example of an electronic payment card.', 'Zoom', 'يُعد Zoom مثالاً على بطاقة الدفع الإلكتروني.', 'Zoom', 'Meeza', 'ميزة', ['meeza', 'ميزة'], 'بطاقة ميزة (Meeza) مثال على بطاقات الدفع الإلكتروني.'],
  [1, 2, 'Manual processes are an example of integrating green tech with digital transformation.', 'Manual processes', 'تُعد الإجراءات اليدوية مثالاً على التكامل بين التكنولوجيا الخضراء والتحول الرقمي.', 'الإجراءات اليدوية', 'Smart energy grids|smart cities', 'شبكات الطاقة الذكية', ['smart', 'grid', 'ذكية'], 'شبكات الطاقة الذكية والمدن الذكية من أمثلة التكامل.'],
  [1, 2, 'To access digital services, you must have a paper postal address.', 'paper postal address', 'للوصول إلى الخدمات الرقمية يجب امتلاك عنوان بريدي ورقي.', 'عنوان بريدي ورقي', 'email address|electronic mail', 'عنوان بريد إلكتروني', ['email', 'بريد إلكتروني', 'بريد الكتروني'], 'البريد الإلكتروني شرط أساسي للوصول إلى أغلب الخدمات الرقمية.'],

  // Lesson 3
  [1, 3, 'The Android operating system was developed by Apple.', 'Apple', 'تم تطوير نظام التشغيل Android بواسطة شركة Apple.', 'Apple', 'Google', 'جوجل', ['google', 'جوجل'], 'شركة Google هي المطورة لنظام Android بينما Apple طورت iOS.'],
  [1, 3, 'The iOS operating system was developed by Microsoft.', 'Microsoft', 'تم تطوير نظام التشغيل iOS بواسطة شركة Microsoft.', 'Microsoft', 'Apple', 'آبل', ['apple', 'آبل', 'ابل'], 'شركة Apple هي المطورة لنظام التشغيل iOS.'],
  [1, 3, 'Android TV operating system is used with Printer devices.', 'Printer', 'يُستخدم نظام التشغيل Android TV مع أجهزة الطابعات.', 'الطابعات', 'Smart TV|Smart TVs', 'التلفزيون الذكي', ['smart tv', 'tv', 'تلفزيون'], 'Android TV و Tizen و webOS أنظمة لتشغيل التلفزيونات الذكية.'],
  [1, 3, 'The word processor is responsible for managing hardware components.', 'word processor', 'يُعد معالج النصوص مسؤولاً عن إدارة المكونات المادية للكمبيوتر.', 'معالج النصوص', 'operating system|OS', 'نظام التشغيل', ['operating system', 'os', 'نظام التشغيل'], 'نظام التشغيل هو الذي يدير المكونات المادية ويشغل التطبيقات.'],
  [1, 3, 'The opening screen of the operating system is called Query Grid.', 'Query Grid', 'تُسمى الشاشة الافتتاحية لنظام التشغيل بشبكة الاستعلام.', 'بشبكة الاستعلام', 'Desktop', 'سطح المكتب', ['desktop', 'سطح المكتب'], 'سطح المكتب (Desktop) هو الشاشة الرئيسية التي تظهر بعد بدء التشغيل.'],
  [1, 3, 'GPS terminals are electronic devices in stores enabling customers to pay for purchases.', 'GPS', 'محطات GPS هي أجهزة دفع إلكترونية في المتاجر لسداد المشتريات.', 'GPS', 'POS|Point of Sale', 'نقاط البيع', ['pos', 'point of sale', 'نقاط البيع'], 'نقاط البيع (POS) تُستخدم للدفع في المحلات التجارية.'],

  // Lesson 4
  [1, 4, 'When downloading a compressed file, you must first delete it to use it.', 'delete', 'عند تنزيل ملف مضغوط، يجب أولاً حذفه لتتمكن من استخدامه.', 'حذفه', 'unzip|extract', 'فك ضغطه', ['unzip', 'extract', 'فك'], 'يجب فك ضغط الملف (Unzip / Extract) أولاً قبل تثبيته أو استخدامه.'],
  [1, 4, 'To install a non-Plug-and-Play printer, open YouTube.', 'YouTube', 'لتثبيت طابعة لا تدعم Plug and Play، نفتح YouTube.', 'YouTube', 'Control Panel', 'لوحة التحكم', ['control panel', 'لوحة التحكم'], 'نفتح لوحة التحكم (Control Panel) لتثبيت الطابعات يدوياً.'],
  [1, 4, 'Older printers usually connect through the HDMI port.', 'HDMI', 'تتصل الطابعات القديمة عادةً عبر منفذ HDMI.', 'HDMI', 'LPT1', 'منفذ LPT1', ['lpt1', 'lpt'], 'تتصل الطابعات القديمة بمنفذ LPT1 والحديثة بمنفذ USB.'],
  [1, 4, 'Removing a program means copying all program-related files to your computer.', 'copying', 'إزالة البرنامج تعني نسخ جميع ملفاته إلى جهاز الكمبيوتر.', 'نسخ', 'deleting|uninstalling', 'حذف', ['delete', 'deleting', 'uninstall', 'حذف', 'إزالة'], 'إزالة البرنامج (Uninstall) تحذف كافة الملفات المرتبطة به.'],
  [1, 4, 'If the OS cannot find a driver for a new device, it disconnects the device.', 'disconnects the device', 'إذا لم يجد نظام التشغيل تعريفاً لجهاز جديد فإنه يفصل الجهاز.', 'يفصل الجهاز', 'runs a wizard|wizard', 'يشغل معالجاً', ['wizard', 'معالج'], 'يشغّل نظام التشغيل معالجاً (Wizard) للبحث عن التعريف المناسب.'],
  [1, 4, 'Modern printers commonly connect through the Audio port.', 'Audio', 'تتصل الطابعات الحديثة غالباً عبر منفذ الصوت.', 'منفذ الصوت', 'USB', 'منفذ USB', ['usb'], 'منفذ USB هو الأكثر استخداماً لتوصيل الطابعات الحديثة.'],

  // Lesson 5
  [1, 5, 'The # symbol separates the username and domain name in email addresses.', '#', 'يفصل الرمز # بين اسم المستخدم واسم النطاق في البريد الإلكتروني.', '#', '@', '@', ['@'], 'علامة @ تفصل بين اسم المستخدم واسم النطاق في عنوان البريد.'],
  [1, 5, 'Email is an example of direct communication where both sides must be online at once.', 'direct', 'يُعد البريد الإلكتروني مثالاً على التواصل المباشر.', 'المباشر', 'indirect', 'غير المباشر', ['indirect', 'غير مباشر', 'غير المباشر'], 'البريد الإلكتروني تواصل غير مباشر لا يشترط التواجد المتزامن.'],
  [1, 5, 'An email address consists of five main components.', 'five', 'يتكون عنوان البريد الإلكتروني من خمسة مكونات رئيسية.', 'خمسة', 'three', 'ثلاثة', ['three', '3', 'ثلاثة'], 'المكونات الثلاثة: اسم المستخدم، علامة @، واسم النطاق.'],
  [1, 5, 'You can change the Gmail interface language from the Trash folder.', 'Trash folder', 'يمكنك تغيير لغة واجهة Gmail من مجلد سلة المهملات.', 'مجلد سلة المهملات', 'General tab|Settings', 'تبويب عام', ['general', 'عام', 'settings', 'إعدادات'], 'يتم تغيير اللغة في Gmail من الإعدادات ثم تبويب General.'],
  [1, 5, 'One of the disadvantages of email is fast delivery.', 'fast delivery', 'من عيوب استخدام البريد الإلكتروني سرعة الإرسال.', 'سرعة الإرسال', 'spam|spam messages', 'الرسائل المزعجة', ['spam', 'virus', 'مزعجة', 'فيروس'], 'من عيوب البريد الإلكتروني الرسائل المزعجة (Spam) والاحتيال والفيروسات.'],

  // Lesson 6
  [2, 6, 'Google Docs is used as a cloud spreadsheet application.', 'Google Docs', 'يُستخدم Google Docs كتطبيق جداول بيانات سحابي.', 'Google Docs', 'Google Sheets', 'Google Sheets', ['google sheets', 'sheets'], 'Google Sheets للجداول بينما Google Docs لمعالجة النصوص.'],
  [2, 6, 'Online shopping is an example of cloud computing in education.', 'education', 'التسوق عبر الإنترنت مثال على الحوسبة السحابية في مجال التعليم.', 'التعليم', 'e-commerce', 'التجارة الإلكترونية', ['e-commerce', 'ecommerce', 'تجارة إلكترونية', 'تجارة الكترونية'], 'التسوق عبر الإنترنت ينتمي إلى التجارة الإلكترونية (e-commerce).'],
  [2, 6, 'Cloud data processing and storage occur inside personal printers.', 'personal printers', 'تتم معالجة وتخزين البيانات السحابية داخل الطابعات الشخصية.', 'الطابعات الشخصية', 'cloud data centers|data centers', 'مراكز البيانات السحابية', ['data center', 'مراكز البيانات'], 'تخزّن البيانات السحابية داخل مراكز البيانات السحابية عبر الإنترنت.'],
  [2, 6, 'A printer is one of the basic requirements of cloud computing services.', 'A printer', 'تُعد الطابعة أحد المتطلبات الأساسية لخدمات الحوسبة السحابية.', 'الطابعة', 'An Internet browser|Internet|an Internet connection', 'متصفح إنترنت', ['internet', 'browser', 'متصفح', 'إنترنت', 'انترنت'], 'تشمل متطلبات السحابة: جهاز، إنترنت، متصفح أو تطبيق، وحساب خدمة.'],
  [2, 6, 'Google Meet is a cloud collaboration tool for classes and homework.', 'Google Meet', 'يُعد Google Meet أداة تعاون سحابية لإدارة الفصول والواجبات.', 'Google Meet', 'Google Classroom', 'Google Classroom', ['google classroom', 'classroom'], 'Google Classroom منصة التعليم وإدارة الواجبات من Google.'],

  // Lesson 7
  [2, 7, 'To schedule a meeting for next week in Google Meet, choose Start an instant meeting.', 'Start an instant meeting', 'لجدولة اجتماع للأسبوع القادم في Google Meet نختار بدء اجتماع فوري.', 'بدء اجتماع فوري', 'Create a meeting for later', 'إنشاء اجتماع لوقت لاحق', ['later', 'لاحق'], 'خيار Create a meeting for later ينشئ رابطاً لاجتماع مستقبلي.'],
  [2, 7, 'When you finish showing your screen in Google Meet, you should click Sign out.', 'Sign out', 'عند الانتهاء من عرض شاشتك في Google Meet يجب النقر على تسجيل الخروج.', 'تسجيل الخروج', 'Stop presenting', 'إيقاف العرض', ['stop presenting', 'إيقاف العرض', 'ايقاف العرض'], 'Stop presenting يوقف مشاركة الشاشة دون مغادرة الاجتماع.'],
  [2, 7, 'When you stop speaking in Google Meet, you should turn off the monitor.', 'monitor', 'عندما تتوقف عن التحدث في Google Meet يجب إغلاق الشاشة.', 'الشاشة', 'microphone|mic', 'الميكروفون', ['microphone', 'mic', 'ميكروفون'], 'كتم الميكروفون عند عدم التحدث يمنع التشويش على الاجتماع.'],
  [2, 7, 'Google Sheets is primarily used for video conferencing.', 'Google Sheets', 'يُستخدم Google Sheets بشكل أساسي لعقد مؤتمرات الفيديو.', 'Google Sheets', 'Google Meet', 'Google Meet', ['google meet', 'meet'], 'Google Meet مخصص لمكالمات ومؤتمرات الفيديو الجماعية.'],
  [2, 7, 'To use Google Meet, you need to have a printer driver.', 'printer driver', 'لاستخدام Google Meet تحتاج إلى تعريف طابعة.', 'تعريف طابعة', 'Google account', 'حساب جوجل', ['google account', 'account', 'حساب جوجل'], 'يلزم وجود حساب Google للبدء أو الانضمام عبر Google Meet.'],

  // Lesson 8
  [2, 8, 'MS Paint is used to manage large amounts of complex database data.', 'MS Paint', 'يُستخدم برنامج MS Paint لإدارة كميات كبيرة من البيانات المعقدة.', 'MS Paint', 'MS Access|Microsoft Access', 'Microsoft Access', ['access', 'أكسس', 'اكسس'], 'Microsoft Access مخصص لقواعد البيانات الكبيرة والمعقدة.'],
  [2, 8, 'The student name field should be set as the primary key in a school table.', 'student name', 'يجب تعيين حقل اسم الطالب كمفتاح أساسي في جدول المدرسة.', 'اسم الطالب', 'ID|student ID', 'الرقم التعريفي ID', ['id', 'code', 'رقم تعريفي', 'معرف'], 'قد يتكرر اسم الطالب، لذا يُستخدم ID الفريد كمفتاح أساسي.'],
  [2, 8, 'The appropriate data type for an auto-generated ID field in Access is Date.', 'Date', 'نوع البيانات المناسب لحقل ID المتسلسل تلقائياً في Access هو التاريخ.', 'التاريخ', 'AutoNumber', 'AutoNumber', ['autonumber', 'ترقيم تلقائي'], 'AutoNumber يولّد رقماً فريداً لكل سجل تلقائياً.'],
  [2, 8, 'In a spreadsheet, each Column represents one record of data.', 'Column', 'في جدول البيانات يمثل كل عمود سجلاً واحداً للبيانات.', 'عمود', 'Row', 'صف', ['row', 'صف'], 'الصف (Row) يمثل سجلاً، والعمود (Column) يمثل حقلاً.'],
  [2, 8, 'To switch between Design View and Datasheet View, select Save.', 'Save', 'للتبديل بين عرض التصميم وعرض ورقة البيانات نختار Save.', 'Save', 'View', 'View', ['view', 'عرض'], 'زر View يبدّل بين Design View و Datasheet View.'],

  // Lesson 9
  [2, 9, 'The upper part of the Query Design window shows the query results.', 'query results', 'يعرض الجزء العلوي من نافذة تصميم الاستعلام نتائج الاستعلام.', 'نتائج الاستعلام', 'data source tables|source tables|tables', 'جداول مصدر البيانات', ['source table', 'table', 'جداول', 'جدول'], 'الجزء العلوي يعرض الجداول والسفلي يعرض شبكة التصميم.'],
  [2, 9, 'The lower part of the Query Design window contains the Navigation Pane.', 'Navigation Pane', 'يحتوي الجزء السفلي من نافذة تصميم الاستعلام على جزء التنقل.', 'جزء التنقل', 'Query design grid|design grid', 'شبكة تصميم الاستعلام', ['grid', 'شبكة تصميم'], 'شبكة التصميم (Query design grid) هي مكان اختيار الحقول والشروط.'],
  [2, 9, 'To add Criteria to a query, you must open it in Layout View.', 'Layout View', 'لإضافة شروط إلى استعلام يجب فتحه في عرض التخطيط.', 'عرض التخطيط', 'Design View', 'عرض التصميم', ['design view', 'عرض التصميم'], 'تُضاف المعايير (Criteria) داخل Design View.'],
  [2, 9, 'To create a new form in MS Access, open the Help tab and choose Form.', 'Help', 'لإنشاء نموذج جديد في MS Access افتح تبويب المساعدة واختر Form.', 'المساعدة', 'Create', 'Create', ['create', 'إنشاء', 'انشاء'], 'كل كائنات Access الجديدة تُنشأ من تبويب Create.'],
  [2, 9, 'Forms are tools used to extract data based on specific conditions or criteria.', 'Forms', 'النماذج هي أدوات تُستخدم لاستخراج البيانات حسب شروط ومعايير محددة.', 'النماذج', 'Queries', 'الاستعلامات', ['quer', 'استعلام'], 'الاستعلامات (Queries) تستخرج البيانات وفق الشروط بينما النماذج تعرض السجلات.'],
  [2, 9, 'The Design View displays the data for each record separately inside a form.', 'Design View', 'يعرض عرض التصميم بيانات كل سجل بشكل منفصل داخل النموذج.', 'عرض التصميم', 'Layout View', 'عرض التخطيط', ['layout view', 'عرض التخطيط'], 'طريقة Layout View تعرض كل سجل منفصل داخل النموذج وتتيح تنسيقه.']
];

// 25 Core Prep 1 ICT Short Answer / Essay Questions
const PONY_SHORT_ANSWERS: ShortAnswerItem[] = [
  [1, 1, 'What is the main function of photovoltaic solar panels?', 'ما الوظيفة الأساسية للألواح الشمسية الكهروضوئية؟', 'They convert solar energy (sunlight) into electrical energy.', 'تحوّل الطاقة الشمسية (ضوء الشمس) إلى طاقة كهربائية.', ['convert', 'solar', 'electrical', 'electricity', 'تحول', 'شمسية', 'كهربائية', 'كهرباء'], 'تحول الألواح الشمسية طاقة الشمس مباشرة إلى كهرباء نظيفة.'],
  [1, 1, 'Mention two examples of renewable energy sources.', 'اذكر مثالين لمصادر الطاقة المتجددة.', 'Solar energy, wind power, hydropower, geothermal energy, and bioenergy.', 'الطاقة الشمسية، طاقة الرياح، الطاقة الكهرومائية، الطاقة الحرارية الأرضية، والطاقة الحيوية.', ['solar', 'wind', 'hydro', 'geothermal', 'bioenergy', 'شمسية', 'رياح', 'كهرومائية', 'حرارية', 'حيوية'], 'جميعها مصادر متجددة وصديقة للبيئة لا تنفد.'],
  [1, 1, 'How does green technology help fight global warming?', 'كيف تساعد التكنولوجيا الخضراء في الحد من الاحتباس الحراري؟', 'By reducing carbon dioxide emissions and environmental pollution.', 'من خلال تقليل انبعاثات ثاني أكسيد الكربون والتلوث البيئي.', ['reduce', 'carbon', 'co2', 'emission', 'pollution', 'تقليل', 'ثاني أكسيد', 'تلوث', 'انبعاثات'], 'تقلل التكنولوجيا الخضراء الغازات الدفيئة والانبعاثات الضارة.'],
  [1, 2, 'Define digital transformation.', 'عرّف التحول الرقمي.', 'Integrating digital technology into all aspects of work to improve efficiency and services.', 'دمج التكنولوجيا الرقمية في جميع جوانب العمل لتحسين الكفاءة والخدمات.', ['integrat', 'digital', 'work', 'efficiency', 'دمج', 'تكنولوجيا رقمية', 'عمل', 'كفاءة'], 'التحول الرقمي يحوّل الخدمات الورقية إلى رقمية أسرع وأكثر دقة.'],
  [1, 2, 'Give two examples of integrating green technology with digital transformation.', 'اذكر مثالين للتكامل بين التكنولوجيا الخضراء والتحول الرقمي.', 'Smart cities, smart energy grids, precision farming, and smart transportation.', 'المدن الذكية، شبكات الطاقة الذكية، الزراعة الدقيقة، والنقل الذكي.', ['smart', 'grid', 'cit', 'farming', 'transport', 'ذكية', 'زراعة', 'نقل', 'مدن'], 'يدمج هذا التكامل الاستدامة مع الأنظمة الرقمية الحديثة.'],
  [1, 3, 'What is the main role of an operating system?', 'ما الدور الأساسي لنظام التشغيل؟', 'It manages computer hardware components, runs programs, and provides a user interface.', 'يدير المكونات المادية للكمبيوتر ويشغّل البرامج ويوفر واجهة للمستخدم.', ['hardware', 'manage', 'program', 'interface', 'مادية', 'يدير', 'برامج', 'واجهة'], 'نظام التشغيل هو حلقة الوصل بين المستخدم ومكونات الجهاز.'],
  [1, 3, 'Mention two operating systems used in Smart TVs.', 'اذكر نظامي تشغيل يُستخدمان في التلفزيونات الذكية.', 'Android TV, Tizen, and webOS.', 'Android TV و Tizen و webOS.', ['android tv', 'tizen', 'webos'], 'تعتمد التلفزيونات الذكية على هذه الأنظمة لتشغيل التطبيقات.'],
  [1, 3, 'Give two examples of wearable devices.', 'اذكر مثالين للأجهزة القابلة للارتداء.', 'Smartwatches and fitness trackers.', 'الساعات الذكية وأجهزة تتبع اللياقة البدنية.', ['smartwatch', 'watch', 'fitness', 'tracker', 'ساعة', 'لياقة'], 'تمتلك الأجهزة القابلة للارتداء أنظمة تشغيل خفيفة ومخصصة.'],
  [1, 4, 'What should you do before installing a downloaded compressed program?', 'ماذا يجب أن تفعل قبل تثبيت برنامج مضغوط تم تنزيله؟', 'You must unzip (extract) the compressed file first before running the setup file.', 'يجب فك ضغط الملف (Unzip) أولاً قبل تشغيل ملف التثبيت.', ['unzip', 'extract', 'فك الضغط', 'فك ضغط', 'استخراج'], 'لا يمكن تشغيل ملف التثبيت من داخل الأرشيف المضغوط مباشرة.'],
  [1, 4, 'How do you install a printer that does not support Plug and Play?', 'كيف تثبت طابعة لا تدعم ميزة التوصيل والتشغيل (Plug and Play)؟', 'Open Control Panel, go to Devices and Printers, choose Add a printer, and select the correct port and driver.', 'افتح لوحة التحكم ثم الأجهزة والطابعات واختر إضافة طابعة وحدد المنفذ والتعريف الصحيح.', ['control panel', 'port', 'driver', 'add', 'لوحة التحكم', 'منفذ', 'تعريف', 'طابعة'], 'يُستخدم Control Panel لتثبيت الطابعات غير المدعومة تلقائياً.'],
  [1, 5, 'State the three main components of an email address.', 'اذكر المكونات الثلاثة الرئيسية لعنوان البريد الإلكتروني.', 'Username, the @ symbol, and the domain name.', 'اسم المستخدم، وعلامة @، واسم النطاق.', ['username', '@', 'domain', 'مستخدم', 'نطاق'], 'مثال: student@gmail.com.'],
  [1, 5, 'Mention two disadvantages of using email.', 'اذكر عيبين من عيوب استخدام البريد الإلكتروني.', 'Spam messages, viruses, phishing/fraud, and hacking risks.', 'الرسائل المزعجة (Spam)، والفيروسات، والاحتيال، ومخاطر الاختراق.', ['spam', 'virus', 'hack', 'phish', 'fraud', 'مزعجة', 'فيروس', 'اختراق', 'احتيال'], 'يجب توخي الحذر وعدم فتح المرفقات المجهولة.'],
  [2, 6, 'What is meant by cloud storage?', 'ما المقصود بالتخزين السحابي؟', 'Storing, sharing, and accessing files and folders over the Internet anytime and anywhere.', 'تخزين ومشاركة والوصول إلى الملفات والمجلدات عبر الإنترنت في أي وقت ومكان.', ['store', 'share', 'access', 'internet', 'anywhere', 'تخزين', 'مشاركة', 'إنترنت', 'مكان'], 'يحمي التخزين السحابي البيانات عبر النسخ الاحتياطي.'],
  [2, 6, 'List the main requirements to access cloud computing services.', 'اذكر المتطلبات الأساسية للوصول إلى خدمات الحوسبة السحابية.', 'A device, an Internet connection, a web browser or app, and an account with a cloud provider.', 'جهاز متصل، واتصال بالإنترنت، ومتصفح أو تطبيق، وحساب لدى مزود الخدمة.', ['device', 'internet', 'browser', 'account', 'جهاز', 'إنترنت', 'متصفح', 'حساب'], 'لا تعمل الخدمات السحابية بدون اتصال بالإنترنت.'],
  [2, 6, 'Mention two cloud computing service providers.', 'اذكر اثنين من مزودي خدمات الحوسبة السحابية.', 'Google Cloud Platform, Microsoft Azure, and Amazon Web Services (AWS).', 'Google Cloud Platform و Microsoft Azure و Amazon Web Services.', ['google cloud', 'azure', 'aws', 'amazon', 'microsoft'], 'توفر هذه الشركات مراكز بيانات عالمية لتخزين ومعالجة البيانات.'],
  [2, 7, 'How do you schedule a future meeting in Google Meet?', 'كيف تجدول اجتماعاً مستقبلياً في Google Meet؟', 'Click New meeting and choose "Create a meeting for later", then copy and share the link.', 'انقر على اجتماع جديد واختر "إنشاء اجتماع لوقت لاحق" ثم انسخ الرابط وشاركه.', ['later', 'new meeting', 'link', 'لاحق', 'رابط', 'اجتماع'], 'يمكن جدولة الاجتماع أيضاً عبر Google Calendar.'],
  [2, 7, 'Mention two proper etiquettes during a Google Meet session.', 'اذكر اثنين من آداب حضور الاجتماعات عبر Google Meet.', 'Mute your microphone when not speaking, ask permission before talking, and stop presenting when done.', 'كتم الميكروفون عند عدم التحدث، والاستئذان قبل الكلام، وإيقاف مشاركة الشاشة عند الانتهاء.', ['mute', 'mic', 'stop presenting', 'permission', 'ميكروفون', 'كتم', 'إيقاف', 'استئذان'], 'الالتزام بهذه الآداب يجعل الاجتماع منظماً وهادئاً.'],
  [2, 8, 'What is Big Data? Mention its main types.', 'ما هي البيانات الضخمة؟ واذكر أنواعها الرئيسية.', 'Very large and diverse data sets growing over time; types are structured, unstructured, and semi-structured.', 'مجموعات بيانات ضخمة ومتنوعة تنمو باستمرار، وأنواعها: مهيكلة وغير مهيكلة وشبه مهيكلة.', ['large', 'structured', 'unstructured', 'semi', 'ضخمة', 'مهيكلة', 'غير مهيكلة', 'شبه'], 'يزداد حجمها بسرعة بسبب الذكاء الاصطناعي وإنترنت الأشياء.'],
  [2, 8, 'Why should we use a Primary Key in a database table?', 'لماذا نستخدم المفتاح الأساسي في جدول قاعدة البيانات؟', 'To uniquely identify each record and prevent duplicate entries in the same table.', 'لتمييز كل سجل بشكل فريد ومنع تكرار البيانات داخل نفس الجدول.', ['unique', 'identify', 'record', 'repeat', 'duplicate', 'فريد', 'سجل', 'تكرار'], 'حقل ID من نوع AutoNumber هو المثال الأكثر شيوعاً للمفتاح الأساسي.'],
  [2, 8, 'When do we prefer Microsoft Access over Microsoft Excel?', 'متى نفضل Microsoft Access على Microsoft Excel؟', 'When handling large amounts of complex, related data that require multiple tables, forms, and queries.', 'عند التعامل مع كميات كبيرة ومعقدة ومترابطة من البيانات تحتاج لجداول ونماذج واستعلامات.', ['large', 'complex', 'related', 'table', 'كبيرة', 'معقدة', 'مترابطة', 'استعلام'], 'Excel مناسب للجداول البسيطة، بينما Access لقواعد البيانات الكبيرة.'],
  [2, 9, 'What is the purpose of a Form in Microsoft Access?', 'ما الغرض من استخدام النموذج (Form) في Microsoft Access؟', 'It provides a graphical interface to view, enter, edit, and delete records one by one easily.', 'يوفر واجهة رسومية لعرض وإدخال وتعديل وحذف السجلات بشكل منفصل وبسهولة.', ['interface', 'enter', 'edit', 'view', 'record', 'واجهة', 'إدخال', 'تعديل', 'عرض', 'سجل'], 'النموذج يجعل التعامل مع قاعدة البيانات أسهل للمستخدم.'],
  [2, 9, 'What is the purpose of a Query in Microsoft Access?', 'ما الغرض من استخدام الاستعلام (Query) في Microsoft Access؟', 'To search and extract specific data from tables according to defined criteria or conditions.', 'للبحث واستخراج بيانات محددة من الجداول وفق شروط أو معايير معينة.', ['extract', 'criteria', 'condition', 'search', 'استخراج', 'شروط', 'معايير', 'بحث'], 'تُكتب شروط التصفية داخل صف Criteria في شبكة التصميم.'],
  [2, 9, 'Compare the upper and lower parts of the Query Design window.', 'قارن بين الجزء العلوي والجزء السفلي في نافذة تصميم الاستعلام.', 'The upper part shows data source tables; the lower part contains the query design grid.', 'الجزء العلوي يعرض جداول مصدر البيانات، والجزء السفلي يحتوي على شبكة تصميم الاستعلام.', ['upper', 'table', 'lower', 'grid', 'علوي', 'جداول', 'سفلي', 'شبكة'], 'يمكن اختيار الحقول وكتابة المعايير داخل شبكة التصميم السفلية.'],
  [2, 9, 'What is the difference between Design View and Layout View in forms?', 'ما الفرق بين عرض التصميم وعرض التخطيط في النماذج؟', 'Design View modifies the form structure, while Layout View displays each record separately for easy formatting.', 'Design View يعدل بنية النموذج، بينما Layout View يعرض كل سجل منفصل للتنسيق.', ['structure', 'separate', 'record', 'format', 'بنية', 'منفصل', 'سجل', 'تنسيق'], 'يستخدم كلاهما لإنشاء نماذج جذابة وسهلة القراءة.'],
  [1, 1, 'Explain how green buildings conserve resources.', 'اشرح كيف ترشّد المباني الخضراء استهلاك الموارد.', 'They use eco-friendly materials, proper insulation, ventilation, and sensors to reduce energy and water waste.', 'تستخدم مواد صديقة للبيئة وعزلاً وتهوية جيدة ومستشعرات لتقليل هدر الطاقة والمياه.', ['eco-friendly', 'energy', 'water', 'sensor', 'insulation', 'صديقة', 'طاقة', 'مياه', 'مستشعر', 'عزل'], 'تحقق المباني الخضراء استدامة عالية وتخفض تكاليف التشغيل.']
];

export function buildConvertedPrep1RevisionModels(baseQuestions: RevisionQuestion[]): RevisionExamModel[] {
  const mcqPool = baseQuestions.filter((q) => q.type === 'mcq');

  return Array.from({ length: 10 }, (_, idx) => {
    const modelNumber = idx + 1;

    // 1. Q1: Choose (5 MCQ from original pool, strided cleanly)
    const mcqs: RevisionQuestion[] = Array.from({ length: 5 }, (_, k) => {
      const src = mcqPool[(idx * 5 + k) % mcqPool.length];
      return {
        ...src,
        id: `p1-rev-m${modelNumber}-q${k + 1}`,
        sourceNo: k + 1,
        type: 'mcq',
        correctAnswerEn: src.correctAnswer,
        correctAnswerAr:
          src.optionsAr && src.options
            ? src.optionsAr[
                src.options.findIndex(
                  (o) => o.trim().toLowerCase() === src.correctAnswer.trim().toLowerCase()
                )
              ] || src.correctAnswer
            : src.correctAnswer
      };
    });

    // 2. Q2: Write the scientific term (5 items)
    const sciTerms: RevisionQuestion[] = Array.from({ length: 5 }, (_, k) => {
      const [unit, lesson, text, textAr, ansEn, ansAr, keywords, expAr] =
        PONY_SCIENTIFIC_TERMS[(idx * 5 + k) % PONY_SCIENTIFIC_TERMS.length];
      return {
        id: `p1-rev-m${modelNumber}-q${k + 6}`,
        sourceNo: k + 6,
        type: 'scientific_term',
        unit,
        lesson,
        text,
        textAr,
        options: [],
        optionsAr: [],
        correctAnswer: ansEn,
        correctAnswerEn: ansEn,
        correctAnswerAr: ansAr,
        keywords,
        explanationAr: expAr,
        explanationEn: expAr,
        thinkingSeconds: 10
      };
    });

    // 3. Q3: Correct the underlined words (5 items)
    const corrections: RevisionQuestion[] = Array.from({ length: 5 }, (_, k) => {
      const [unit, lesson, text, underlinedWord, textAr, underlinedWordAr, ansEn, ansAr, keywords, expAr] =
        PONY_CORRECT_UNDERLINED[(idx * 5 + k) % PONY_CORRECT_UNDERLINED.length];
      return {
        id: `p1-rev-m${modelNumber}-q${k + 11}`,
        sourceNo: k + 11,
        type: 'correct_underlined',
        unit,
        lesson,
        text,
        textAr,
        underlinedWord,
        underlinedWordAr,
        options: [],
        optionsAr: [],
        correctAnswer: ansEn,
        correctAnswerEn: ansEn,
        correctAnswerAr: ansAr,
        keywords,
        explanationAr: expAr,
        explanationEn: expAr,
        thinkingSeconds: 10
      };
    });

    // 4. Q4: Answer the following questions (5 short answers)
    const essays: RevisionQuestion[] = Array.from({ length: 5 }, (_, k) => {
      const [unit, lesson, text, textAr, ansEn, ansAr, keywords, expAr] =
        PONY_SHORT_ANSWERS[(idx * 5 + k) % PONY_SHORT_ANSWERS.length];
      return {
        id: `p1-rev-m${modelNumber}-q${k + 16}`,
        sourceNo: k + 16,
        type: 'short_answer',
        unit,
        lesson,
        text,
        textAr,
        options: [],
        optionsAr: [],
        correctAnswer: ansEn,
        correctAnswerEn: ansEn,
        correctAnswerAr: ansAr,
        keywords,
        explanationAr: expAr,
        explanationEn: expAr,
        thinkingSeconds: 15
      };
    });

    const modelQuestions = [...mcqs, ...sciTerms, ...corrections, ...essays];

    return {
      id: `ict-p1-t1-model-${modelNumber}`,
      deterministicId: `rev-prep1-model-${modelNumber}`,
      category: 'revision',
      categoryLabelAr: 'نماذج المراجعة النهائية المحوّلة (4 أقسام)',
      modelNumber,
      title: `ICT Prep 1 Term 1 - Model ${modelNumber}`,
      titleAr: `نموذج ${modelNumber} — المراجعة النهائية المحوّلة ICT الصف الأول الإعدادي (النظام الجديد)`,
      description: `نموذج محوّل للنظام الجديد (20 سؤال: 5 اختياري + 5 مصطلح علمي + 5 تصحيح كلمة تحتها خط + 5 أسئلة مقالية) شامل الـ 9 دروس.`,
      gradeKey: 'prep1',
      gradeLabel: 'الصف الأول الإعدادي',
      subject: 'ICT',
      durationMinutes: 30,
      questions: modelQuestions
    };
  });
}
