import{g as V}from"./qrHelper-gVjzNBSh.js";function Y(t){const e=t.map(i=>({traineeId:i.traineeId,score:Number(i.score)})).filter(i=>i.traineeId&&!isNaN(i.score)).sort((i,o)=>o.score-i.score),r={};let n=1;for(let i=0;i<e.length;i++)i>0&&e[i].score<e[i-1].score&&(n=i+1),r[e[i].traineeId]=n;return{rankMap:r,topScore:e.length>0?e[0].score:null}}function K(t){const e=(t.examTitle||"الاختبار التقييمي").replace(/^اختبار(\s+التقييم)?:\s*/i,"").trim(),r=e.startsWith("اختبار")?e:`اختبار ${e}`,n=Math.max(Number(t.totalMarks)||100,1),i=Number(t.score)||0,o=Math.round(i/n*100),a=i>=n||o>=100,l=t.rank===1||a;if(a&&l)return{isFullScore:!0,isFirstPlace:!0,awardTitle:`الدرجة النهائية والمركز الأول في ${r}`,awardTitleEn:`Full Score & First Place — ${e||"Assessment Exam"}`,customPraise:`تقديراً له بمناسبة تفوقه وحصوله على الدرجة النهائية (${i} من ${n}) في ${r} والمركز الأول في ${r}`,customPraiseEn:`In recognition of achieving the Full Score (${i}/${n}) and First Place in ${e||"the Assessment Exam"}`,points:40,stars:5};if(l)return{isFullScore:!1,isFirstPlace:!0,awardTitle:`المركز الأول في ${r}`,awardTitleEn:`First Place — ${e||"Assessment Exam"}`,customPraise:`تقديراً له بمناسبة تفوقه وحصوله على المركز الأول في ${r} بدرجة (${i} من ${n})`,customPraiseEn:`In recognition of achieving First Place in ${e||"the Assessment Exam"} with a score of (${i}/${n})`,points:30,stars:5};if(t.rank&&t.rank<=3){const c=t.rank===2?"المركز الثاني":"المركز الثالث",s=t.rank===2?"Second Place":"Third Place";return{isFullScore:!1,isFirstPlace:!1,awardTitle:`${c} في ${r}`,awardTitleEn:`${s} — ${e||"Assessment Exam"}`,customPraise:`تقديراً لتفوقه وتميزه وحصوله على ${c} في ${r} بدرجة (${i} من ${n})`,customPraiseEn:`In recognition of achieving ${s} in ${e||"the Assessment Exam"} with a score of (${i}/${n})`,points:25,stars:5}}return{isFullScore:!1,isFirstPlace:!1,awardTitle:`اجتياز وتفوق في ${r}`,awardTitleEn:`Excellence & Achievement — ${e||"Assessment Exam"}`,customPraise:`تقديراً لتفوقه واجتيازه ${r} بنجاح بدرجة (${i} من ${n}) في ${t.courseName||"البرنامج التدريبي"}`,customPraiseEn:`In recognition of successfully passing ${e||"the Assessment Exam"} with distinction (${i}/${n})`,points:20,stars:4}}const u=t=>{if(!t)return"";const e={محمد:"Mohamed",احمد:"Ahmed",أحمد:"Ahmed",محمود:"Mahmoud",علي:"Ali",حسن:"Hassan",حسين:"Hussein",ابراهيم:"Ibrahim",إبراهيم:"Ibrahim",نجيب:"Nagib","محمد نجيب":"Mohamed Nagib",عبد:"Abdel",الرحمن:"Rahman",الرحيم:"Rahim",الله:"Allah",خالد:"Khaled",عمر:"Omar",عمرو:"Amr",يوسف:"Youssef",مصطفى:"Mostafa",سعيد:"Said",سعد:"Saad",طه:"Taha",ياسر:"Yasser",هاني:"Hany",هشام:"Hisham",طارق:"Tarek",شريف:"Sherif",رائد:"Raed",عماد:"Emad",رفيف:"Rafif","محمد رمضان بخيت":"Mohamed Ramadan Bkeet",رمضان:"Ramadan",بخيت:"Bkeet",وليد:"Waleed",جمال:"Gamal",سامح:"Sameh",سيد:"Sayed",أيمن:"Ayman",ايمن:"Ayman",كريم:"Karim",مجدي:"Magdy",مريم:"Maryam",نور:"Nour",سارة:"Sarah",فاطمة:"Fatma",زينب:"Zainab",منى:"Mona",رنا:"Rana",ندى:"Nada",أميرة:"Amira",اميرة:"Amira",هدى:"Hoda",آية:"Aya",ايه:"Aya",دعاء:"Doaa",شيماء:"Shaimaa",إيمان:"Eman",ايمان:"Eman",منار:"Manar",منة:"Menna","منة الله":"Menna Allah",شروق:"Shorouk",أسماء:"Asmaa",نهى:"Noha",ريهام:"Reham",سلوى:"Salwa"};return t.trim().split(/\s+/).map(i=>{if(e[i])return e[i];const o=i.replace(/[أإآ]/g,"ا").replace(/ة$/g,"ه");if(e[o])return e[o];let a=i;return a=a.replace(/ش/g,"sh"),a=a.replace(/خ/g,"kh"),a=a.replace(/غ/g,"gh"),a=a.replace(/ع/g,"a"),a=a.replace(/ح/g,"h"),a=a.replace(/ج/g,"g"),a=a.replace(/ق/g,"q"),a=a.replace(/ص/g,"s"),a=a.replace(/ض/g,"d"),a=a.replace(/ط/g,"t"),a=a.replace(/ظ/g,"z"),a=a.replace(/ث/g,"th"),a=a.replace(/ذ/g,"th"),a=a.replace(/ف/g,"f"),a=a.replace(/ب/g,"b"),a=a.replace(/ت/g,"t"),a=a.replace(/د/g,"d"),a=a.replace(/ر/g,"r"),a=a.replace(/ز/g,"z"),a=a.replace(/س/g,"s"),a=a.replace(/ك/g,"k"),a=a.replace(/ل/g,"l"),a=a.replace(/م/g,"m"),a=a.replace(/ن/g,"n"),a=a.replace(/ه/g,"h"),a=a.replace(/و/g,"w"),a=a.replace(/ي/g,"y"),a=a.replace(/[أإآا]/g,"a"),a=a.replace(/[ُ]/g,"u"),a=a.replace(/[ِ]/g,"i"),a=a.replace(/[َ]/g,"a"),a.charAt(0).toUpperCase()+a.slice(1)}).join(" ")},z=t=>{if(!t)return"Distinction (A+)";const e=t.trim();return e.includes("مرتبة الشرف")||e.includes("A+")?"Distinction with Honors (A+)":e.includes("ممتاز")||e.includes("Excellent")||e.includes("(A)")?"Excellent (Grade A)":e.includes("مرتفع")||e.includes("B+")?"Very Good with Merit (B+)":e.includes("جيد جداً")||e.includes("جيد جدا")||e.includes("Very Good")||e.includes("(B)")?"Very Good (Grade B)":e.includes("جيد")||e.includes("Good")||e.includes("(C)")?"Good (Grade C)":e.includes("وسام")?"Medal of Excellence":e.includes("الدرجة النهائية")?"Full Score (100%)":e.includes("المركز الأول")?"First Place":"Distinction"},$=t=>{if(!t)return"IC3 Digital Literacy Certification Program";let e=t.trim();if(e.includes(" - ")||e.includes(" – ")||e.includes(" — "))return e.split(/\s*[-–—]\s*/).map(o=>$(o)).join(" - ");if(e.includes(" / "))return e.split(/\s*\/\s*/).map(o=>$(o)).join(" / ");const r=e.toLowerCase();if(r.includes("سكراتش")||r.includes("scratch"))return r.includes("ألعاب")||r.includes("العاب")||r.includes("game")?r.includes("بالسكراتش")||r.includes("بـ سكراتش")||r.includes("بـسكراتش")?"Game Programming with Scratch":"Game Programming - Scratch":"Scratch Coding & Interactive Programming";if(r.includes("برمجة ألعاب")||r.includes("برمجة الالعاب")||r.includes("برمجة الألعاب")||r.includes("تطوير الألعاب"))return"Game Programming & Game Development";if(r.includes("ويب")||r.includes("web")||r.includes("مواقع")||r.includes("html"))return r.includes("html")||r.includes("اتش تي ام ال")||r.includes("اتش تي إم إل")?"Web Programming with HTML & CSS":r.includes("تطوير")||r.includes("برمجة")?"Full-Stack Web Development":"Web Design & Front-End Development";if(r.includes("بايثون")||r.includes("python"))return r.includes("مبتدئ")||r.includes("أساسيات")?"Python Programming Fundamentals":r.includes("متقدم")||r.includes("مهندس")?"Advanced Python & Software Engineering":"Python Programming & Software Development";if(r.includes("ic3")||r.includes("اي سي ثري")||r.includes("اي سي 3"))return"IC3 Digital Literacy Certification Program";if(r.includes("icdl")||r.includes("اي سي دي ال")||r.includes("رخصة دولية"))return"ICDL International Computer Driving License";if(r.includes("ict-p1")||r.includes("p1"))return"Information & Communication Technology (ICT - P1)";if(r.includes("ict 6")||r.includes("ict6")||r.includes("ict")&&(r.includes("سادس")||r.includes("السادس")))return"Information & Communication Technology (ICT 6)";if(r.includes("ict 5")||r.includes("ict5")||r.includes("ict")&&(r.includes("خامس")||r.includes("الخامس")))return"Information & Communication Technology (ICT 5)";if(r.includes("ict 4")||r.includes("ict4")||r.includes("ict")&&(r.includes("رابع")||r.includes("الرابع")))return"Information & Communication Technology (ICT 4)";if(r.includes("ict")||r.includes("تكنولوجيا المعلومات"))return"Information & Communication Technology (ICT)";if(r.includes("ذكاء اصطناعي")||r.includes("ai"))return r.includes("بيانات")||r.includes("data")?"Artificial Intelligence & Data Analytics":"Artificial Intelligence & Machine Learning";if(r.includes("تحليل البيانات")||r.includes("علم البيانات"))return"Data Science & Analytics Program";if(r.includes("روبوت")||r.includes("الروبوت")||r.includes("robot"))return"Robotics & Embedded Systems";if(r.includes("فوتوشوب")||r.includes("photoshop"))return r.includes("تصميم")||r.includes("جرافيك")?"Graphic Design with Adobe Photoshop":"Adobe Photoshop Mastery";if(r.includes("تصميم")||r.includes("جرافيك")||r.includes("graphic"))return"Graphic Design & Digital Media";if(r.includes("مونتاج")||r.includes("فيديو")||r.includes("video"))return"Video Editing & Content Creation";if(r.includes("أمن سيبراني")||r.includes("امن سيبراني")||r.includes("cyber"))return"Cybersecurity & Ethical Hacking";if(r.includes("شبكات")||r.includes("network"))return"Computer Networking & Systems Administration";if(r.includes("برمجة")||r.includes("كود")||r.includes("coding"))return"Computer Programming & Software Development";let n=e.replace(/^دورة\s+/i,"Course in ").replace(/^برنامج\s+/i,"Program in ").replace(/^تدريب\s+/i,"Training in ").replace(/دورة/g,"Course").replace(/برنامج/g,"Program").replace(/تدريب/g,"Training").replace(/معتمد/g,"Accredited").replace(/دولي/g,"International").replace(/الحاسب الآلي|الكمبيوتر/g,"Computer").replace(/الإنترنت/g,"Internet");return u(n)},G=t=>{if(!t)return"Eng. Mohamed Nagib";let e=t.trim();if(e.includes("محمد نجيب")||e.includes("Mohamed Nagib"))return"Eng. Mohamed Nagib";if(e.includes("محمد رمضان بخيت")||e.includes("Mohamed Ramadan Bkeet"))return"Dr. Mohamed Ramadan Bkeet";if(e.includes("عماد حامد")||e.includes("عماد مصطفى"))return"Dr. Emad Hamed";let r="";return/^(مهندس|م\.)\s*/i.test(e)?(r="Eng. ",e=e.replace(/^(مهندس|م\.)\s*/i,"")):/^(دكتور|د\.)\s*/i.test(e)?(r="Dr. ",e=e.replace(/^(دكتور|د\.)\s*/i,"")):/^(المدرب|أستاذ|أ\.)\s*/i.test(e)&&(r="Instructor ",e=e.replace(/^(المدرب|أستاذ|أ\.)\s*/i,"")),`${r}${u(e)}`},j=t=>{if(!t)return"30 Accredited Training Hours";const e=t.match(/\d+/),r=e?e[0]:"30";return t.includes("معتمد")?`${r} Accredited Training Hours`:`${r} Training Hours`},f=t=>/[\u0600-\u06FF]/.test(String(t||"")),w={royal_gold:{id:"royal_gold",layoutVariant:"royal_arch",name:"الملكي الذهبي بالتيجان (Royal Gold Arch)",shortLabel:"ذهبي ملكي",shortDesc:"تاج ذهبي وقوس كلاسيكي دافئ بزوايا مزخرفة",cornerSymbol:"❖",paperBg:"#fffdf7",paperGradient:"linear-gradient(135deg, #fffdf5 0%, #ffffff 48%, #fef3c7 100%)",outerMatBg:"#fef3c7",outerBorder:"#b45309",innerBorder:"#d97706",bannerBg:"linear-gradient(135deg, #b45309 0%, #d97706 50%, #f59e0b 100%)",bannerText:"#ffffff",bannerSubText:"#fef3c7",rosetteColor:"#b45309",headerTitle:"#78350f",headerSub:"#b45309",titleText:"#78350f",titleSub:"#b45309",introText:"#57534e",nameColor:"#1c1917",nameRule:"#d97706",metaText:"#57534e",metaStrong:"#78350f",praiseText:"#292524",plaqueBg:"linear-gradient(90deg, #fef3c7 0%, #fde68a 50%, #fef3c7 100%)",plaqueBorder:"#b45309",plaqueText:"#78350f",cardBg:"#fffbeb",cardBorder:"#fcd34d",cardLabel:"#92400e",cardValue:"#1c1917",footerBorder:"#d97706",footerLabel:"#92400e",footerSign:"#1c1917",qrDarkHex:"#78350f",swatchPrimary:"#d97706",swatchSecondary:"#fef3c7"},sapphire_luxury:{id:"sapphire_luxury",layoutVariant:"sapphire_banner",name:"الياقوتي بالشريط السماوي (Sapphire Sky Ribbon)",shortLabel:"ياقوتي أزرق",shortDesc:"شريط علوي أزرق ملكي عريض مع إطارات سماوية حديثة",cornerSymbol:"✦",paperBg:"#f8fbff",paperGradient:"linear-gradient(180deg, #eff6ff 0%, #ffffff 40%, #e0f2fe 100%)",outerMatBg:"#dbeafe",outerBorder:"#1e3a8a",innerBorder:"#0284c7",bannerBg:"linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 55%, #0284c7 100%)",bannerText:"#ffffff",bannerSubText:"#bae6fd",rosetteColor:"#0284c7",headerTitle:"#ffffff",headerSub:"#bae6fd",titleText:"#ffffff",titleSub:"#e0f2fe",introText:"#334155",nameColor:"#0f172a",nameRule:"#0284c7",metaText:"#475569",metaStrong:"#1e3a8a",praiseText:"#1e293b",plaqueBg:"linear-gradient(90deg, #1e3a8a 0%, #2563eb 50%, #0284c7 100%)",plaqueBorder:"#1e3a8a",plaqueText:"#ffffff",cardBg:"#eff6ff",cardBorder:"#93c5fd",cardLabel:"#1d4ed8",cardValue:"#0f172a",footerBorder:"#0284c7",footerLabel:"#1e40af",footerSign:"#0f172a",qrDarkHex:"#1e3a8a",swatchPrimary:"#1d4ed8",swatchSecondary:"#0284c7"},emerald_prestige:{id:"emerald_prestige",layoutVariant:"emerald_pillar",name:"الزمردي بالأعمدة المذهبة (Emerald Pillar)",shortLabel:"زمردي أخضر",shortDesc:"أعمدة جانبية خضراء زمردية وشعار تاج أنيق",cornerSymbol:"✽",paperBg:"#f6fcf9",paperGradient:"linear-gradient(160deg, #ecfdf5 0%, #ffffff 55%, #d1fae5 100%)",outerMatBg:"#065f46",outerBorder:"#065f46",innerBorder:"#d97706",bannerBg:"linear-gradient(180deg, #064e3b 0%, #047857 50%, #059669 100%)",bannerText:"#ffffff",bannerSubText:"#fde68a",rosetteColor:"#047857",headerTitle:"#064e3b",headerSub:"#b45309",titleText:"#064e3b",titleSub:"#b45309",introText:"#334155",nameColor:"#064e3b",nameRule:"#059669",metaText:"#475569",metaStrong:"#047857",praiseText:"#1e293b",plaqueBg:"linear-gradient(90deg, #065f46 0%, #047857 50%, #065f46 100%)",plaqueBorder:"#d97706",plaqueText:"#fef3c7",cardBg:"#ecfdf5",cardBorder:"#6ee7b7",cardLabel:"#047857",cardValue:"#064e3b",footerBorder:"#059669",footerLabel:"#065f46",footerSign:"#064e3b",qrDarkHex:"#064e3b",swatchPrimary:"#059669",swatchSecondary:"#d97706"},imperial_ruby:{id:"imperial_ruby",layoutVariant:"crimson_medallion",name:"العنابي الإمبراطوري (Crimson Medallion)",shortLabel:"عنابي فخم",shortDesc:"وسام مركزي وإطار قرمزي مع لمسات وردية وذهبية",cornerSymbol:"♦",paperBg:"#fff8f9",paperGradient:"linear-gradient(135deg, #fff1f2 0%, #ffffff 55%, #ffe4e6 100%)",outerMatBg:"#ffe4e6",outerBorder:"#881337",innerBorder:"#e11d48",bannerBg:"linear-gradient(135deg, #881337 0%, #be123c 55%, #e11d48 100%)",bannerText:"#ffffff",bannerSubText:"#fecdd3",rosetteColor:"#be123c",headerTitle:"#881337",headerSub:"#be123c",titleText:"#881337",titleSub:"#be123c",introText:"#3f3f46",nameColor:"#4c0519",nameRule:"#be123c",metaText:"#52525b",metaStrong:"#881337",praiseText:"#27272a",plaqueBg:"linear-gradient(90deg, #881337 0%, #be123c 50%, #881337 100%)",plaqueBorder:"#f59e0b",plaqueText:"#fff1f2",cardBg:"#fff1f2",cardBorder:"#fda4af",cardLabel:"#be123c",cardValue:"#4c0519",footerBorder:"#be123c",footerLabel:"#881337",footerSign:"#4c0519",qrDarkHex:"#881337",swatchPrimary:"#be123c",swatchSecondary:"#ffe4e6"},andalusian_teal:{id:"andalusian_teal",layoutVariant:"andalusian_star",name:"الأندلسي الفيروزي المزخرف (Andalusian Teal)",shortLabel:"فيروزي أندلسي",shortDesc:"نجوم هندسية أندلسية وزوايا فيروزية بلمسة نحاسية",cornerSymbol:"❋",paperBg:"#f4fbfa",paperGradient:"linear-gradient(180deg, #f0fdfa 0%, #ffffff 55%, #ccfbf1 100%)",outerMatBg:"#ccfbf1",outerBorder:"#0f766e",innerBorder:"#d97706",bannerBg:"linear-gradient(135deg, #115e59 0%, #0f766e 50%, #14b8a6 100%)",bannerText:"#ffffff",bannerSubText:"#fef3c7",rosetteColor:"#0f766e",headerTitle:"#134e4a",headerSub:"#b45309",titleText:"#115e59",titleSub:"#0d9488",introText:"#334155",nameColor:"#134e4a",nameRule:"#0d9488",metaText:"#475569",metaStrong:"#0f766e",praiseText:"#1e293b",plaqueBg:"linear-gradient(90deg, #ccfbf1 0%, #99f6e4 50%, #ccfbf1 100%)",plaqueBorder:"#0f766e",plaqueText:"#115e59",cardBg:"#f0fdfa",cardBorder:"#5eead4",cardLabel:"#0f766e",cardValue:"#134e4a",footerBorder:"#0d9488",footerLabel:"#115e59",footerSign:"#134e4a",qrDarkHex:"#134e4a",swatchPrimary:"#0d9488",swatchSecondary:"#f59e0b"},royal_amethyst:{id:"royal_amethyst",layoutVariant:"amethyst_creative",name:"البنفسجي الإبداعي للنجوم (Starlight Violet)",shortLabel:"بنفسجي مبهج",shortDesc:"تصميم شبابي حيوي بدرجات الموف والنجوم الذهبية",cornerSymbol:"★",paperBg:"#fdfaff",paperGradient:"linear-gradient(135deg, #fdf4ff 0%, #ffffff 50%, #ede9fe 100%)",outerMatBg:"#ede9fe",outerBorder:"#6d28d9",innerBorder:"#c026d3",bannerBg:"linear-gradient(135deg, #4c1d95 0%, #7c3aed 55%, #c026d3 100%)",bannerText:"#ffffff",bannerSubText:"#f5d0fe",rosetteColor:"#7c3aed",headerTitle:"#ffffff",headerSub:"#f5d0fe",titleText:"#ffffff",titleSub:"#fae8ff",introText:"#3b0764",nameColor:"#4c1d95",nameRule:"#7c3aed",metaText:"#5b21b6",metaStrong:"#4c1d95",praiseText:"#1f2937",plaqueBg:"linear-gradient(90deg, #6d28d9 0%, #9333ea 50%, #c026d3 100%)",plaqueBorder:"#f59e0b",plaqueText:"#ffffff",cardBg:"#faf5ff",cardBorder:"#d8b4fe",cardLabel:"#7c3aed",cardValue:"#3b0764",footerBorder:"#7c3aed",footerLabel:"#6d28d9",footerSign:"#3b0764",qrDarkHex:"#4c1d95",swatchPrimary:"#7c3aed",swatchSecondary:"#c026d3"},rose_blossom:{id:"rose_blossom",layoutVariant:"rose_blossom",name:"الوردي اللؤلؤي المزهر (Rose Pearl)",shortLabel:"وردي لؤلؤي 🌸",shortDesc:"تصميم مشرق ومبهج بدرجات الروز اللؤلؤي وإكليل الزهور الرقيقة",cornerSymbol:"✿",paperBg:"#fff8fb",paperGradient:"linear-gradient(135deg, #fff1f5 0%, #ffffff 50%, #fce7f3 100%)",outerMatBg:"#fce7f3",outerBorder:"#db2777",innerBorder:"#f472b6",bannerBg:"linear-gradient(135deg, #db2777 0%, #ec4899 55%, #f43f5e 100%)",bannerText:"#ffffff",bannerSubText:"#fce7f3",rosetteColor:"#db2777",headerTitle:"#9d174d",headerSub:"#db2777",titleText:"#9d174d",titleSub:"#ec4899",introText:"#831843",nameColor:"#500724",nameRule:"#ec4899",metaText:"#831843",metaStrong:"#9d174d",praiseText:"#4a044e",plaqueBg:"linear-gradient(90deg, #fce7f3 0%, #fbcfe8 50%, #fce7f3 100%)",plaqueBorder:"#db2777",plaqueText:"#831843",cardBg:"#fff1f5",cardBorder:"#f9a8d4",cardLabel:"#be185d",cardValue:"#500724",footerBorder:"#ec4899",footerLabel:"#9d174d",footerSign:"#500724",qrDarkHex:"#9d174d",swatchPrimary:"#ec4899",swatchSecondary:"#fbcfe8"},platinum_pearl:{id:"platinum_pearl",layoutVariant:"tech_grid",name:"التقني الحديث السماوي (Modern Tech Grid)",shortLabel:"تكنولوجي سماوي",shortDesc:"طابع هندسي وتقني حديث بالأردوازي والسماوي اللامع",cornerSymbol:"◈",paperBg:"#f8fafc",paperGradient:"linear-gradient(135deg, #f8fafc 0%, #ffffff 55%, #e0f2fe 100%)",outerMatBg:"#0f172a",outerBorder:"#0f172a",innerBorder:"#06b6d4",bannerBg:"linear-gradient(135deg, #0f172a 0%, #1e293b 65%, #0891b2 100%)",bannerText:"#ffffff",bannerSubText:"#67e8f9",rosetteColor:"#0891b2",headerTitle:"#ffffff",headerSub:"#67e8f9",titleText:"#ffffff",titleSub:"#a5f3fc",introText:"#334155",nameColor:"#0f172a",nameRule:"#06b6d4",metaText:"#475569",metaStrong:"#0e7490",praiseText:"#1e293b",plaqueBg:"linear-gradient(90deg, #0f172a 0%, #155e75 50%, #0f172a 100%)",plaqueBorder:"#06b6d4",plaqueText:"#ecfeff",cardBg:"#f0f9ff",cardBorder:"#7dd3fc",cardLabel:"#0369a1",cardValue:"#0f172a",footerBorder:"#0891b2",footerLabel:"#0e7490",footerSign:"#0f172a",qrDarkHex:"#0f172a",swatchPrimary:"#0f172a",swatchSecondary:"#06b6d4"},midnight_vip:{id:"midnight_vip",layoutVariant:"vip_navy_frame",name:"البرواز الكحلي والذهب الملكي (VIP Navy Frame)",shortLabel:"كحلي مذهب VIP",shortDesc:"برواز خارجي كحلي عريض مطعم بالذهب مع قلب عاجي مشرق",cornerSymbol:"♛",paperBg:"#fffdf8",paperGradient:"linear-gradient(180deg, #ffffff 0%, #fefce8 100%)",outerMatBg:"linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)",outerBorder:"#d97706",innerBorder:"#1e293b",bannerBg:"linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",bannerText:"#fbbf24",bannerSubText:"#e2e8f0",rosetteColor:"#b45309",headerTitle:"#0f172a",headerSub:"#b45309",titleText:"#fbbf24",titleSub:"#f8fafc",introText:"#334155",nameColor:"#0f172a",nameRule:"#d97706",metaText:"#475569",metaStrong:"#0f172a",praiseText:"#1e293b",plaqueBg:"linear-gradient(90deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)",plaqueBorder:"#f59e0b",plaqueText:"#fcd34d",cardBg:"#fffbeb",cardBorder:"#fde68a",cardLabel:"#92400e",cardValue:"#0f172a",footerBorder:"#0f172a",footerLabel:"#334155",footerSign:"#0f172a",qrDarkHex:"#0f172a",swatchPrimary:"#0f172a",swatchSecondary:"#fbbf24"}};function H(t){if(t&&t in w)return t;switch(t){case"royal_emerald":return"emerald_prestige";case"diamond_blue":return"sapphire_luxury";case"modern_tech":return"platinum_pearl";case"imperial_ruby":return"imperial_ruby";case"andalusian_teal":return"andalusian_teal";case"rose_blossom":return"rose_blossom";case"royal_amethyst":return"royal_amethyst";case"midnight_vip":return"midnight_vip";default:return"royal_gold"}}function h(t){const e=t.replace("#","").trim(),r=e.length===3?e.split("").map(n=>n+n).join(""):e;return/^[0-9a-fA-F]{6}$/.test(r)?{r:parseInt(r.slice(0,2),16),g:parseInt(r.slice(2,4),16),b:parseInt(r.slice(4,6),16)}:null}function g(t,e,r){const n=h(t),i=h(e);if(!n||!i)return t;const o=Math.round(n.r*(1-r)+i.r*r),a=Math.round(n.g*(1-r)+i.g*r),l=Math.round(n.b*(1-r)+i.b*r);return`#${[o,a,l].map(c=>c.toString(16).padStart(2,"0")).join("")}`}function U(t,e){if(!e||!h(e))return t;const r=h(e),n=(.299*r.r+.587*r.g+.114*r.b)/255,i=g(e,"#0f172a",.35),o=g(e,"#0f172a",.55),a=g(e,"#ffffff",.9),l=g(e,"#ffffff",.78),c=g(e,"#ffffff",.55),s=n>.68,m=["sapphire_banner","amethyst_creative","tech_grid","emerald_pillar","crimson_medallion","vip_navy_frame"].includes(t.layoutVariant);return{...t,paperGradient:`linear-gradient(135deg, ${a} 0%, #ffffff 52%, ${l} 100%)`,outerMatBg:t.layoutVariant==="vip_navy_frame"?`linear-gradient(135deg, ${o} 0%, ${i} 100%)`:l,outerBorder:i,innerBorder:e,bannerBg:`linear-gradient(135deg, ${o} 0%, ${e} 60%, ${i} 100%)`,bannerText:s?"#0f172a":"#ffffff",bannerSubText:s?"#334155":a,rosetteColor:i,headerTitle:m&&["sapphire_banner","amethyst_creative","tech_grid"].includes(t.layoutVariant)?s?"#0f172a":"#ffffff":o,headerSub:m&&["sapphire_banner","amethyst_creative","tech_grid"].includes(t.layoutVariant)?s?"#334155":a:i,titleText:m?s?"#0f172a":"#ffffff":o,titleSub:m?s?"#334155":a:i,nameColor:"#0f172a",nameRule:e,metaStrong:o,plaqueBg:`linear-gradient(90deg, ${a} 0%, ${l} 50%, ${a} 100%)`,plaqueBorder:i,plaqueText:o,cardBg:a,cardBorder:c,cardLabel:i,cardValue:"#0f172a",footerBorder:e,footerLabel:i,footerSign:"#0f172a",qrDarkHex:o,swatchPrimary:e,swatchSecondary:l}}function O(t,e){const r=H(t),n=w[r]||w.royal_gold;return e?U(n,e):n}function Q(t,e="طباعة شهادة - A4",r="rtl"){if(typeof document>"u")return!1;const n=document.createElement("iframe");n.style.position="fixed",n.style.top="-99999px",n.style.left="-99999px",n.style.width="297mm",n.style.height="210mm",n.style.border="none",n.style.visibility="hidden",document.body.appendChild(n);const i=n.contentWindow?.document;if(!i){try{document.body.removeChild(n)}catch{}return window.print(),!1}const o=Array.from(document.querySelectorAll('style, link[rel="stylesheet"]')).map(a=>a.outerHTML).join(`
`);return i.open(),i.write(`
    <!DOCTYPE html>
    <html dir="${r}" lang="${r==="ltr"?"en":"ar"}">
    <head>
      <meta charset="utf-8" />
      <title>${e.replace(/</g,"&lt;").replace(/>/g,"&gt;")}</title>
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
      <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Amiri:wght@400;700;900&family=Aref+Ruqaa:wght@400;700&family=Tajawal:wght@400;500;700;800;900&display=swap" rel="stylesheet">
      ${o}
      <style>
        @page {
          size: A4 landscape;
          margin: 0mm;
        }
        *, *::before, *::after {
          box-sizing: border-box !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        html, body {
          margin: 0 !important;
          padding: 0 !important;
          width: 297mm !important;
          height: 210mm !important;
          max-width: 297mm !important;
          max-height: 210mm !important;
          overflow: hidden !important;
          background: #ffffff !important;
          font-family: 'Cairo', 'Tajawal', system-ui, -apple-system, sans-serif;
        }
        .a4-print-stage {
          width: 297mm !important;
          height: 210mm !important;
          max-width: 297mm !important;
          max-height: 210mm !important;
          margin: 0 !important;
          padding: 0 !important;
          display: flex !important;
          align-items: stretch !important;
          justify-content: stretch !important;
          overflow: hidden !important;
          background: #ffffff !important;
        }
        .a4-print-stage > .certificate-print-sheet,
        .a4-print-stage > .print-certificate-sheet,
        .a4-print-stage > .visual-a4-sheet {
          position: static !important;
          top: auto !important;
          left: auto !important;
          right: auto !important;
          width: 297mm !important;
          height: 210mm !important;
          max-width: 297mm !important;
          min-width: 297mm !important;
          max-height: 210mm !important;
          min-height: 210mm !important;
          margin: 0 !important;
          transform: none !important;
          border-radius: 0 !important;
          box-shadow: none !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
          overflow: hidden !important;
        }
        .no-print {
          display: none !important;
        }
      </style>
    </head>
    <body>
      <div class="a4-print-stage">
        ${t}
      </div>
      <script>
        (function() {
          var printed = false;
          function triggerPrint() {
            if (printed) return;
            printed = true;
            try { window.focus(); } catch(e) {}
            try { window.print(); } catch(e) {}
            setTimeout(function() {
              try {
                if (window.frameElement && window.parent && window.parent.document && window.parent.document.body) {
                  window.parent.document.body.removeChild(window.frameElement);
                }
              } catch(e) {}
            }, 1500);
          }
          function waitForAssetsAndPrint() {
            var imgs = Array.prototype.slice.call(document.images || []);
            var imgPromises = imgs.map(function(img) {
              if (img.complete) return Promise.resolve();
              return new Promise(function(resolve) {
                img.addEventListener('load', resolve, { once: true });
                img.addEventListener('error', resolve, { once: true });
              });
            });
            var fontReady = (document.fonts && document.fonts.ready) ? document.fonts.ready.catch(function(){}) : Promise.resolve();
            Promise.race([
              Promise.all([fontReady].concat(imgPromises)),
              new Promise(function(resolve) { setTimeout(resolve, 1800); })
            ]).then(function() {
              setTimeout(triggerPrint, 120);
            });
          }
          if (document.readyState === 'complete') {
            waitForAssetsAndPrint();
          } else {
            window.addEventListener('load', waitForAssetsAndPrint, { once: true });
          }
        })();
      <\/script>
    </body>
    </html>
  `),i.close(),!0}const d=t=>String(t??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");function X(t){const e=O(t.templateTheme,t.customAccentColor),r=!!(t.isEnglish||t.language==="en"),n=e.layoutVariant==="vip_navy_frame",i=["sapphire_banner","amethyst_creative","tech_grid"].includes(e.layoutVariant),o=e.layoutVariant==="emerald_pillar",a=t.type==="appreciation"||t.type==="excellence"||t.type==="honor"||t.certificateType==="appreciation"||String(t.grade||"").includes("وسام"),l=r?t.certificateTitleEn||(t.type==="excellence"||String(t.grade||"").includes("وسام")?"Medal of Excellence":t.type==="achievement"||t.certificateType==="achievement"?"Certificate of Completion":"Certificate of Appreciation"):t.certificateTitle||t.title||t.titleArabic||(t.type==="excellence"||String(t.grade||"").includes("وسام")?"وسام تميز وتفوق":t.type==="appreciation"||t.certificateType==="appreciation"?"شهادة شكر وتقدير":"شهادة إتمام برنامج تدريبي"),c=t.type==="excellence"?"HONORARY MEDAL OF EXCELLENCE":t.type==="achievement"||t.certificateType==="achievement"?"CERTIFICATE OF COMPLETION":"CERTIFICATE OF APPRECIATION & EXCELLENCE",s=t.customPraiseEn||t.customPraise||t.certificateText||"",m=s&&!f(s)?s:a?"In recognition of outstanding performance, exceptional dedication, and successful evaluations.":"In recognition of successfully completing all training program requirements and practical assessments with distinction.",S=r?m:s||(a?"وذلك تقديراً لأدائه المتميز وتفوقه الاستثنائي واجتيازه التقييمات المقررة، متمنين له دوام التوفيق والنجاح.":"قد أتم/ت بنجاح متطلبات البرنامج التدريبي التخصصي واجتاز كافة التقييمات العملية بكفاءة."),B=r?t.type==="excellence"?"Nagah Training & Consulting Center proudly awards the Honorary Medal of Excellence to:":a?"Nagah Training & Consulting Center extends sincere appreciation to the distinguished trainee:":"Nagah Training & Consulting Center proudly certifies that the trainee:":"تتقدم إدارة مركز النجاح للتدريب والاستشارات بخالص الشكر والتقدير إلى المتدرب:",C=r?t.traineeNameEn&&!f(t.traineeNameEn)?t.traineeNameEn:t.studentNameEn&&!f(t.studentNameEn)?t.studentNameEn:f(t.traineeName)?u(t.traineeName):t.traineeName:t.traineeName,E=r?t.courseNameEn&&!f(t.courseNameEn)?t.courseNameEn:$(t.courseName||"Information & Communication Technology (ICT)"):t.courseName||"البرنامج التدريبي المعتمد",b=t.groupName?r&&f(t.groupName)?u(t.groupName):t.groupName:"",x=t.awardTitle||t.grade?r?t.gradeEn&&!f(t.gradeEn)?t.gradeEn:f(t.awardTitle||t.grade)?z(String(t.awardTitle||t.grade)):String(t.awardTitle||t.grade):String(t.awardTitle||t.grade):"",A=r?t.durationTextEn&&!f(t.durationTextEn)?t.durationTextEn:t.lectureTitle&&!f(t.lectureTitle)?t.lectureTitle:t.durationText?j(t.durationText):x||"Academic Excellence & Distinction":t.lectureTitle||t.durationText||t.grade||"تفوق وتميز",y=t.serialNumber||t.certificateNumber||t.id||"NAGAH-CERT",P=t.issueDate||new Date().toISOString().split("T")[0],k=t.verifyUrl||(typeof window<"u"?`${window.location.origin}/?verify=${encodeURIComponent(y)}${t.traineeCode?`&code=${encodeURIComponent(t.traineeCode)}`:""}`:`https://nagah-center.com/verify?id=${encodeURIComponent(y)}`),_=V(k),N=Math.min(5,Math.max(3,Number(t.starsCount)||5)),I=t.pointsEarned?r?`+${t.pointsEarned} Pts`:`+${t.pointsEarned} نقطة تميز`:r?"Excellence":"امتياز وتفوق",D=n?"14px":"12px",L=n?e.outerMatBg:"#ffffff",p=e.layoutVariant==="rose_blossom",v=r?"'Georgia', 'Times New Roman', serif":"'Amiri', 'Cairo', serif",M=r?"'Georgia', 'Times New Roman', serif":"'Cairo', 'Tajawal', sans-serif",T=r?"left":"right",q=i?`
      <div style="position: relative; z-index: 2; background: ${e.bannerBg}; color: ${e.bannerText}; padding: 12px 26px; display: flex; align-items: center; justify-content: space-between; border-radius: ${e.layoutVariant==="amethyst_creative"?"14px 14px 28px 28px":"4px"}; box-shadow: 0 4px 14px rgba(15,23,42,0.12);">
        <div style="text-align: ${T}; font-family: Georgia, serif; font-size: 11px; font-weight: 900; line-height: 1.35; color: ${e.bannerText};">
          <div>Nagah</div>
          <div>Training &amp; Consulting</div>
          <div style="color: ${e.bannerSubText};">Nagah-TC</div>
        </div>
        <div style="text-align: center; padding: 0 14px;">
          <h1 style="margin: 0; font-size: 31px; font-weight: 900; color: ${e.bannerText}; font-family: ${v}; line-height: 1.15;">${d(l)}</h1>
          <div style="font-size: 10px; letter-spacing: 2.8px; font-weight: 800; color: ${e.bannerSubText}; margin-top: 3px; font-family: monospace;">${c}</div>
        </div>
        <img src="${d(t.logoUrl||"/icon-512.png")}" alt="${d(r?"Nagah Training Center":t.centerName||"مركز النجاح")}" onerror="this.src='/icon-512.png'" style="width: 60px; height: 60px; border-radius: 50%; object-fit: contain; background: #ffffff; padding: 4px; border: 3px solid ${e.bannerSubText};" />
      </div>
    `:`
      <div style="position: relative; z-index: 2; display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid ${e.innerBorder}; padding-bottom: 10px;">
        <div style="text-align: ${T}; font-family: Georgia, serif; font-size: 11px; font-weight: 900; line-height: 1.35; color: ${e.headerTitle};">
          <div>Nagah</div>
          <div>Training &amp; Consulting</div>
          <div style="color: ${e.headerSub};">Nagah-TC</div>
        </div>
        <div style="text-align: center; ${n?`background: ${e.bannerBg}; padding: 8px 34px; border-radius: 999px; border: 2px solid #f59e0b;`:e.layoutVariant==="crimson_medallion"?`background: ${e.bannerBg}; padding: 8px 36px; border-radius: 8px; border: 2px solid #f59e0b;`:p?`background: linear-gradient(90deg, #fff1f5 0%, #fce7f3 50%, #fff1f5 100%); padding: 8px 36px; border-radius: 999px; border: 2px solid ${e.innerBorder};`:""}">
          <h1 style="margin: 0; font-size: 31px; font-weight: 900; color: ${n||e.layoutVariant==="crimson_medallion"?e.bannerText:e.titleText}; font-family: ${v}; line-height: 1.15;">${p?`✿ ${d(l)} ✿`:d(l)}</h1>
          <div style="font-size: 10px; letter-spacing: 2.5px; font-weight: 800; color: ${n||e.layoutVariant==="crimson_medallion"?e.bannerSubText:e.titleSub}; margin-top: 2px; font-family: monospace;">${c}</div>
        </div>
        <img src="${d(t.logoUrl||"/icon-512.png")}" alt="${d(r?"Nagah Training Center":t.centerName||"مركز النجاح")}" onerror="this.src='/icon-512.png'" style="width: 60px; height: 60px; border-radius: 50%; object-fit: contain; background: #ffffff; padding: 3px; border: 2px solid ${e.outerBorder};" />
      </div>
    `,R=r?t.trainerNameEn&&!f(t.trainerNameEn)?t.trainerNameEn:t.trainerName?G(t.trainerName):"Certified Instructor":t.trainerName||"المحاضر المشرف",F=r?t.managerName&&!f(t.managerName)?t.managerName:"Dr. M. Ramadan Bkeet":t.managerName||"د. محمد رمضان بخيت";return`
    <div class="certificate-print-sheet" dir="${r?"ltr":"rtl"}" style="width: 297mm; height: 210mm; padding: ${D}; background: ${L}; box-sizing: border-box; position: relative; font-family: ${M};">
      <div style="width: 100%; height: 100%; border: ${i?`3px solid ${e.outerBorder}`:`6px double ${e.outerBorder}`}; border-radius: ${p?"18px":"4px"}; background: ${e.paperGradient}; color: ${e.nameColor}; padding: ${o?"18px 42px":"20px 34px"}; display: flex; flex-direction: column; justify-content: space-between; text-align: center; position: relative; box-sizing: border-box; overflow: hidden;">
        ${o?`
          <div style="position: absolute; top: 0; bottom: 0; right: 0; width: 16px; background: ${e.bannerBg}; border-left: 3px solid ${e.innerBorder};"></div>
          <div style="position: absolute; top: 0; bottom: 0; left: 0; width: 16px; background: ${e.bannerBg}; border-right: 3px solid ${e.innerBorder};"></div>
        `:`<div style="position: absolute; inset: 10px; border: 1.5px solid ${e.innerBorder}; border-radius: ${p?"12px":"2px"}; opacity: 0.55; pointer-events: none;"></div>`}

        <div style="position: absolute; top: 8px; right: ${o?"24px":"12px"}; font-size: 20px; color: ${e.rosetteColor};">${e.cornerSymbol}</div>
        <div style="position: absolute; top: 8px; left: ${o?"24px":"12px"}; font-size: 20px; color: ${e.rosetteColor};">${e.cornerSymbol}</div>
        <div style="position: absolute; bottom: 8px; right: ${o?"24px":"12px"}; font-size: 20px; color: ${e.rosetteColor};">${e.cornerSymbol}</div>
        <div style="position: absolute; bottom: 8px; left: ${o?"24px":"12px"}; font-size: 20px; color: ${e.rosetteColor};">${e.cornerSymbol}</div>

        ${q}

        <div style="position: relative; z-index: 2; flex: 1; display: flex; flex-direction: column; justify-content: space-evenly; align-items: center; padding: 6px 20px;">
          ${t.traineePhoto?`
            <div style="display: flex; align-items: center; justify-content: center; gap: 18px; width: 100%; max-width: 760px;">
              <div style="flex: 1; height: 1.5px; background: linear-gradient(${r?"to right":"to left"}, transparent, ${e.innerBorder}); opacity: 0.65;"></div>
              <div style="position: relative; width: 82px; height: 82px; border-radius: 50%; padding: 3px; background: linear-gradient(135deg, ${e.rosetteColor}, #f59e0b, ${e.innerBorder}); box-shadow: 0 6px 16px rgba(15,23,42,0.16); flex-shrink: 0;">
                <div style="width: 100%; height: 100%; border-radius: 50%; overflow: hidden; border: 2px solid #ffffff; background: #ffffff;">
                  <img src="${d(t.traineePhoto)}" alt="" style="width: 100%; height: 100%; object-fit: cover; object-position: center top;" onerror="this.parentElement.parentElement.parentElement.style.display='none'" />
                </div>
              </div>
              <div style="flex: 1; height: 1.5px; background: linear-gradient(${r?"to left":"to right"}, transparent, ${e.innerBorder}); opacity: 0.65;"></div>
            </div>
          `:""}
          <p style="margin: 0; font-size: ${t.traineePhoto?"14.5px":"16px"}; font-weight: 800; color: ${e.introText};">${d(B)}</p>
          <div>
            <div style="font-size: ${t.traineePhoto?"34px":"38px"}; font-weight: 900; font-family: ${v}; color: ${e.nameColor}; border-bottom: 3px solid ${e.nameRule}; display: inline-block; margin: 0 auto; padding: 2px 38px;">
              ${d(C)}
            </div>
            <div style="font-size: 12.5px; font-weight: 700; color: ${e.metaText}; margin-top: 5px;">
              ${t.traineeCode?`${r?"Trainee ID":"كود المتدرب"}: <strong style="color: ${e.metaStrong}; font-family: monospace;">${d(t.traineeCode)}</strong>`:""}
              ${t.traineeCode&&b?"&nbsp;&nbsp;|&nbsp;&nbsp;":""}
              ${b?`${r?"Group":"المجموعة"}: <strong style="color: ${e.metaStrong};">${d(b)}</strong>`:""}
            </div>
          </div>
          <p style="margin: 0 auto; max-width: 820px; font-size: ${t.traineePhoto?"14px":"15px"}; font-weight: 700; line-height: 1.65; color: ${e.praiseText};">${d(S)}</p>
          ${x?`
            <div style="margin: 0 auto; padding: 7px 36px; border: 2px solid ${e.plaqueBorder}; background: ${e.plaqueBg}; font-size: 16px; font-weight: 900; color: ${e.plaqueText}; display: inline-block; border-radius: ${e.layoutVariant==="amethyst_creative"||n||p?"999px":"6px"}; box-shadow: 0 3px 10px rgba(0,0,0,0.06);">
              ${p?"✿":"★"} &nbsp; ${d(x)} &nbsp; ${p?"✿":"★"}
            </div>`:""}
          <div style="margin: 0 auto; width: 100%; max-width: 860px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px;">
            <div style="padding: 7px 12px; border: 1.5px solid ${e.cardBorder}; background: ${e.cardBg}; border-radius: 10px;">
              <div style="font-size: 10.5px; color: ${e.cardLabel}; font-weight: 800;">${r?"Training Program":"الدورة التدريبية"}</div>
              <div style="font-size: 13.5px; color: ${e.cardValue}; font-weight: 900; margin-top: 2px;">${d(E)}</div>
            </div>
            <div style="padding: 7px 12px; border: 1.5px solid ${e.cardBorder}; background: ${e.cardBg}; border-radius: 10px;">
              <div style="font-size: 10.5px; color: ${e.cardLabel}; font-weight: 800;">${r?"Assessment & Details":"التفاصيل والاستحقاق"}</div>
              <div style="font-size: 12.5px; color: ${e.cardValue}; font-weight: 900; margin-top: 2px;">${d(A)}</div>
            </div>
            <div style="padding: 7px 12px; border: 1.5px solid ${e.cardBorder}; background: ${e.cardBg}; border-radius: 10px;">
              <div style="font-size: 10.5px; color: ${e.cardLabel}; font-weight: 800;">${r?"Rating & Distinction":"التقييم والتميز"}</div>
              <div style="font-size: 13.5px; color: #f59e0b; font-weight: 900; margin-top: 2px;">${"★".repeat(N)} <span style="font-size: 11px; color: ${e.cardValue}; margin-${r?"left":"right"}: 4px;">${d(I)}</span></div>
            </div>
          </div>
        </div>

        <div style="position: relative; z-index: 2; display: grid; grid-template-columns: 1fr 1fr 1.2fr; align-items: end; padding-top: 9px; border-top: 2px solid ${e.footerBorder};">
          <div style="text-align: center;">
            <div style="font-size: 11px; color: ${e.footerLabel}; font-weight: 700;">${r?"Course Instructor":"المدرب المشرف"}</div>
            <div style="font-size: 13.5px; font-weight: 900; color: ${e.footerSign}; margin-top: 2px;">${d(R)}</div>
            ${t.trainerSignatureUrl?`<img src="${d(t.trainerSignatureUrl)}" style="height: 28px; margin: 3px auto 0; object-fit: contain; mix-blend-mode: multiply;" />`:'<div style="width: 110px; border-bottom: 1px solid #cbd5e1; margin: 14px auto 0;"></div>'}
          </div>
          <div style="display: flex; flex-direction: column; align-items: center; gap: 3px;">
            <img src="${_}" alt="QR" style="width: 56px; height: 56px; background: #fff; padding: 2px; border: 1.5px solid ${e.innerBorder}; border-radius: 6px;" />
            <div style="font-size: 10px; color: ${e.footerLabel}; font-weight: 700; font-family: monospace;">${d(y)} &bull; ${d(P)}</div>
          </div>
          <div style="display: flex; align-items: flex-end; justify-content: center; gap: 14px;">
            <div style="text-align: center;">
              <div style="font-size: 11px; color: ${e.footerLabel}; font-weight: 700;">${r?"Approved by":"يعتمد / مدير عام المركز"}</div>
              <div style="font-size: 13.5px; font-weight: 900; color: ${e.footerSign}; margin-top: 2px;">${d(F)}</div>
              ${t.signatureImageUrl?`<img src="${d(t.signatureImageUrl)}" style="height: 28px; margin: 3px auto 0; object-fit: contain; mix-blend-mode: multiply;" />`:'<div style="width: 110px; border-bottom: 1px solid #cbd5e1; margin: 14px auto 0;"></div>'}
            </div>
            ${t.sealImageUrl?`
              <img src="${d(t.sealImageUrl)}" alt="Seal" style="width: 64px; height: 64px; object-fit: contain; mix-blend-mode: multiply;" />
            `:`
              <div style="width: 64px; height: 64px; border-radius: 50%; border: 2px dashed ${e.rosetteColor}; display: flex; flex-direction: column; align-items: center; justify-content: center; background: rgba(255,255,255,0.85);">
                <span style="font-size: 18px; color: ${e.rosetteColor}; line-height: 1;">${e.cornerSymbol}</span>
                <span style="font-size: 8px; color: ${e.footerLabel}; font-weight: 900; margin-top: 2px;">${r?"VERIFIED":"معتمد"}</span>
              </div>
            `}
          </div>
        </div>
      </div>
    </div>
  `}function Z(t,e="طباعة شهادات الأوائل والناجحين - A4",r="rtl"){if(typeof document>"u"||!t.length)return!1;const n=document.createElement("iframe");n.style.position="fixed",n.style.top="-99999px",n.style.left="-99999px",n.style.width="297mm",n.style.height="210mm",n.style.border="none",n.style.visibility="hidden",document.body.appendChild(n);const i=n.contentWindow?.document;if(!i){try{document.body.removeChild(n)}catch{}return window.print(),!1}const o=Array.from(document.querySelectorAll('style, link[rel="stylesheet"]')).map(l=>l.outerHTML).join(`
`),a=t.map((l,c)=>`
    <div class="a4-batch-page ${c===t.length-1?"last-page":""}">
      ${l}
    </div>
  `).join(`
`);return i.open(),i.write(`
    <!DOCTYPE html>
    <html dir="${r}" lang="${r==="ltr"?"en":"ar"}">
    <head>
      <meta charset="utf-8" />
      <title>${e.replace(/</g,"&lt;").replace(/>/g,"&gt;")}</title>
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
      <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Amiri:wght@400;700;900&family=Aref+Ruqaa:wght@400;700&family=Tajawal:wght@400;500;700;800;900&display=swap" rel="stylesheet">
      ${o}
      <style>
        @page {
          size: A4 landscape;
          margin: 0mm;
        }
        *, *::before, *::after {
          box-sizing: border-box !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        html, body {
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
          font-family: 'Cairo', 'Tajawal', system-ui, -apple-system, sans-serif;
        }
        .a4-batch-page {
          width: 297mm !important;
          height: 210mm !important;
          max-width: 297mm !important;
          max-height: 210mm !important;
          margin: 0 !important;
          padding: 0 !important;
          display: flex !important;
          align-items: stretch !important;
          justify-content: stretch !important;
          overflow: hidden !important;
          background: #ffffff !important;
          page-break-after: always !important;
          break-after: page !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
        }
        .a4-batch-page.last-page {
          page-break-after: auto !important;
          break-after: auto !important;
        }
        .a4-batch-page > .certificate-print-sheet,
        .a4-batch-page > .print-certificate-sheet,
        .a4-batch-page > .visual-a4-sheet {
          position: static !important;
          top: auto !important;
          left: auto !important;
          right: auto !important;
          width: 297mm !important;
          height: 210mm !important;
          max-width: 297mm !important;
          min-width: 297mm !important;
          max-height: 210mm !important;
          min-height: 210mm !important;
          margin: 0 !important;
          transform: none !important;
          border-radius: 0 !important;
          box-shadow: none !important;
          page-break-inside: avoid !important;
          break-inside: avoid !important;
          overflow: hidden !important;
        }
        .no-print {
          display: none !important;
        }
      </style>
    </head>
    <body>
      ${a}
      <script>
        (function() {
          var printed = false;
          function triggerPrint() {
            if (printed) return;
            printed = true;
            try { window.focus(); } catch(e) {}
            try { window.print(); } catch(e) {}
            setTimeout(function() {
              try {
                if (window.frameElement && window.parent && window.parent.document && window.parent.document.body) {
                  window.parent.document.body.removeChild(window.frameElement);
                }
              } catch(e) {}
            }, 1500);
          }
          function waitForAssetsAndPrint() {
            var imgs = Array.prototype.slice.call(document.images || []);
            if (!imgs.length) {
              setTimeout(triggerPrint, 350);
              return;
            }
            var loaded = 0;
            var total = imgs.length;
            function doneOne() {
              loaded++;
              if (loaded >= total) setTimeout(triggerPrint, 250);
            }
            imgs.forEach(function(img) {
              if (img.complete) {
                doneOne();
              } else {
                img.addEventListener('load', doneOne);
                img.addEventListener('error', doneOne);
              }
            });
            setTimeout(triggerPrint, 2200);
          }
          if (document.readyState === 'complete') {
            waitForAssetsAndPrint();
          } else {
            window.addEventListener('load', waitForAssetsAndPrint);
          }
        })();
      <\/script>
    </body>
    </html>
  `),i.close(),!0}export{w as C,G as a,u as b,$ as c,j as d,Y as e,K as f,X as g,Z as h,H as m,Q as p,O as r,z as t};
