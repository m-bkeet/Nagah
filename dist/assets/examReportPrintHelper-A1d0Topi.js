import{p as u}from"./bookletPrintHelper-CMwMo7HA.js";const i=t=>String(t||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");function v(t){if(t.trainerEvaluation&&String(t.trainerEvaluation).trim().length>0)return String(t.trainerEvaluation).trim();if(t.score===null||t.score===void 0)return"لم يتم رصد الدرجة بعد — يُرجى المتابعة لاستكمال التقييم.";const d=Math.max(1,Number(t.totalMarks)||100),a=Number(t.score)||0,o=Math.round(a/d*100),l=Number(t.passingMarks)||Math.ceil(d*.5),h=a>=l,r=Array.isArray(t.answerReview)?t.answerReview:[];let x=[],m=[];if(r.length>0){const p={};r.forEach((e,g)=>{const s=String(e.questionType||e.type||"general").toLowerCase(),b=Number(e.marksTotal??e.marks??1)||1,f=Number(e.marksEarned??e.earnedMarks??(e.isCorrect?b:0))||0;let c="الأسئلة المفاهيمية";s==="mcq"||s==="choose"?c="الاختيار من متعدد":s==="true_false"?c="أسئلة الصواب والخطأ":s==="fill_blanks"||s==="complete"?c="أسئلة الإكمال والمصطلحات":(s==="short_answer"||s==="essay"||s==="coding"||s==="code_practical")&&(c="الأسئلة المقالية والتطبيقية"),p[c]||(p[c]={earned:0,total:0,wrongQs:[]}),p[c].earned+=f,p[c].total+=b,f<b&&p[c].wrongQs.push(g+1)}),Object.entries(p).forEach(([e,g])=>{const s=g.total>0?g.earned/g.total:0;s>=.85?m.push(e):s<.7&&x.push(`${e} (س${g.wrongQs.slice(0,3).join("، س")})`)})}const n=[];return o>=95?n.push("أداء متميز وإتقان رائع لمهارات ومفاهيم الاختبار."):o>=85?n.push("مستوى متفوق واستيعاب قوي مع دقة عالية في الإجابات."):o>=70?n.push("مستوى جيد ومستقر؛ يُنصح بمزيد من التدريب لتثبيت الدرجات النهائية."):h?n.push("اجتياز مقبول، ويحتاج لمراجعة مركزة لرفع المستوى وضمان التمكن."):n.push("دون مستوى الاجتياز — يحتاج خطة مراجعة سريعة وإعادة تطبيق على الدروس الأساسية."),m.length>0&&o<98&&n.push(`متميز في: ${m.slice(0,2).join(" و")}.`),x.length>0?n.push(`يحتاج لتحسين في: ${x.slice(0,2).join("، ")}.`):o>=90&&o<100?n.push("مراجعة بسيطة للأسئلة غير المكتملة للوصول للدرجة الكاملة."):o<90&&r.length===0&&n.push("مطلوب حل تدريبات إضافية ومراجعة الملاحظات مع المحاضر."),Number(t.bonusMarks)>0&&n.push(`(مُضاف +${t.bonusMarks} تقديرية)`),t.notes&&!String(t.notes).includes("تسليم إلكتروني تفاعلي")&&n.push(String(t.notes).trim()),n.join(" ")}function F(t){return t==="ممتاز"?{bg:"#ECFDF5",color:"#065F46",border:"#A7F3D0"}:t==="جيد جداً"?{bg:"#EFF6FF",color:"#1E40AF",border:"#BFDBFE"}:t==="جيد"?{bg:"#F0FDFA",color:"#115E59",border:"#99F6E4"}:t==="مقبول"?{bg:"#FFFBEB",color:"#92400E",border:"#FDE68A"}:t==="راسب"||t==="غائب"?{bg:"#FEF2F2",color:"#991B1B",border:"#FECACA"}:{bg:"#F8FAFC",color:"#475569",border:"#E2E8F0"}}function w(t){const d=t.centerName||"مركز النجاح للتدريب والاستشارات",a=Math.max(1,Number(t.totalMarks)||100),o=Number(t.passingMarks)||Math.ceil(a*.5),l=Array.isArray(t.rows)?t.rows:[],h=l.filter(e=>e.rating==="ممتاز").length,r=l.filter(e=>e.rating==="جيد جداً").length,x=l.filter(e=>e.rating==="جيد"||e.rating==="مقبول").length,m=l.filter(e=>e.rating==="راسب").length,n=t.stats.passRate>=85?`حققت المجموعة نتائج ممتازة بنسبة نجاح ${t.stats.passRate}% ومتوسط عام ${t.stats.avg} من ${a}، مما يعكس استيعاباً قوياً للمنهج وتفاعلاً متميزاً في التطبيقات.`:t.stats.passRate>=65?`الأداء العام للمجموعة جيد (${t.stats.passRate}% نسبة نجاح)، ويوصى بعقد مراجعة تطبيقية مركزة للطلاب دون درجة التميز لتعزيز المهارات العملية.`:"تظهر النتائج حاجة المجموعة لمراجعة تأسيسية شاملة في الوحدات الأخيرة قبل الانتقال للمرحلة التالية، مع تخصيص جلسة دعم للطلاب المتعثرين.",p=l.length===0?'<tr><td colspan="8" style="padding:24px;text-align:center;color:#64748B;font-weight:700;">لا توجد درجات مرصودة للعرض حتى الآن</td></tr>':l.map((e,g)=>{const s=F(e.rating),b=v({traineeName:e.traineeName,score:e.score,totalMarks:a,passingMarks:o,rating:e.rating,bonusMarks:e.bonusMarks,notes:e.notes,trainerEvaluation:e.trainerEvaluation,answerReview:e.answerReview}),f=e.score!==null&&e.score!==void 0?`${e.score} <span style="color:#64748B;font-weight:600;font-size:10px;">/ ${a}</span>`:"—",c=e.rank===1?'<span style="display:inline-block;padding:2px 7px;border-radius:6px;background:#FEF3C7;color:#92400E;border:1px solid #F59E0B;font-weight:900;">#1 🥇</span>':e.rank===2?'<span style="display:inline-block;padding:2px 7px;border-radius:6px;background:#F1F5F9;color:#334155;border:1px solid #CBD5E1;font-weight:900;">#2 🥈</span>':e.rank===3?'<span style="display:inline-block;padding:2px 7px;border-radius:6px;background:#FFEDD5;color:#9A3412;border:1px solid #FDBA74;font-weight:900;">#3 🥉</span>':e.rank?`<span style="font-weight:800;color:#475569;">#${e.rank}</span>`:`<span style="color:#94A3B8;">${e.index??g+1}</span>`;return`
              <tr style="background:${g%2===0?"#FFFFFF":"#F8FAFC"};break-inside:avoid;">
                <td class="c-num">${e.index??g+1}</td>
                <td class="c-rank">${c}</td>
                <td class="c-code">${i(e.traineeCode||"—")}</td>
                <td class="c-name">${i(e.traineeName)}</td>
                <td class="c-score">${f}</td>
                <td class="c-pct">${e.percentage!==null&&e.percentage!==void 0?`${e.percentage}%`:"—"}</td>
                <td class="c-rate">
                  <span style="display:inline-block;padding:2px 8px;border-radius:6px;font-size:10.5px;font-weight:800;background:${s.bg};color:${s.color};border:1px solid ${s.border};">
                    ${i(e.rating||"—")}
                  </span>
                </td>
                <td class="c-eval">${i(b)}</td>
              </tr>
            `}).join("");return`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>التقرير الرسمي لنتائج: ${i(t.examTitle)}</title>
  <style>
    @page { size: A4 portrait; margin: 11mm 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body {
      margin: 0;
      font-family: 'Cairo', 'Tajawal', 'Segoe UI', Tahoma, Arial, sans-serif;
      color: #0F172A;
      background: #FFFFFF;
      font-size: 11.5px;
      line-height: 1.5;
    }
    .doc-frame {
      border: 1.5px solid #0F172A;
      border-radius: 10px;
      padding: 16px 18px;
      background: #FFFFFF;
    }
    .masthead {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      border-bottom: 2px solid #0F172A;
      padding-bottom: 12px;
      margin-bottom: 12px;
    }
    .brand-block {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .logo-box {
      width: 56px;
      height: 56px;
      border: 1px solid #CBD5E1;
      border-radius: 10px;
      padding: 4px;
      background: #FFFFFF;
      object-fit: contain;
    }
    .center-name {
      margin: 0;
      font-size: 17px;
      font-weight: 900;
      color: #0F172A;
      letter-spacing: -0.2px;
    }
    .doc-subtitle {
      margin: 2px 0 0;
      font-size: 11.5px;
      font-weight: 700;
      color: #92400E;
    }
    .exam-badge-col {
      text-align: left;
      min-width: 195px;
    }
    .exam-title-tag {
      display: inline-block;
      background: #0F172A;
      color: #FFFFFF;
      padding: 5px 12px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 800;
    }
    .exam-date-line {
      margin-top: 4px;
      font-size: 11px;
      font-weight: 700;
      color: #475569;
      font-variant-numeric: tabular-nums;
    }
    .meta-strip {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      background: #F8FAFC;
      border: 1px solid #CBD5E1;
      border-radius: 8px;
      padding: 9px 12px;
      margin-bottom: 12px;
    }
    .meta-cell span {
      display: block;
      font-size: 10px;
      font-weight: 700;
      color: #64748B;
    }
    .meta-cell strong {
      font-size: 11.5px;
      font-weight: 800;
      color: #0F172A;
      font-variant-numeric: tabular-nums;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      margin-bottom: 12px;
    }
    .kpi-card {
      border: 1px solid #CBD5E1;
      border-top: 3px solid #0F172A;
      border-radius: 8px;
      padding: 8px 10px;
      text-align: center;
      background: #FFFFFF;
    }
    .kpi-card.gold { border-top-color: #B45309; }
    .kpi-card.green { border-top-color: #047857; }
    .kpi-card.blue { border-top-color: #1D4ED8; }
    .kpi-lbl {
      font-size: 10px;
      font-weight: 700;
      color: #475569;
    }
    .kpi-val {
      font-size: 16px;
      font-weight: 900;
      color: #0F172A;
      margin-top: 2px;
      font-variant-numeric: tabular-nums;
    }
    .insight-box {
      background: #FFFBEB;
      border: 1px solid #FDE68A;
      border-right: 4px solid #B45309;
      border-radius: 8px;
      padding: 8px 12px;
      margin-bottom: 12px;
      font-size: 11px;
      color: #451A03;
    }
    .insight-title {
      font-weight: 900;
      color: #92400E;
      margin-bottom: 2px;
    }
    .dist-row {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
      margin-top: 4px;
      font-size: 10.5px;
      font-weight: 700;
      color: #334155;
      font-variant-numeric: tabular-nums;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11px;
      border: 1px solid #94A3B8;
    }
    thead th {
      background: #0F172A;
      color: #FFFFFF;
      padding: 7px 6px;
      font-weight: 800;
      border: 1px solid #334155;
      text-align: right;
    }
    tbody td {
      padding: 6px 6px;
      border: 1px solid #CBD5E1;
      vertical-align: middle;
    }
    .c-num, .c-rank, .c-score, .c-pct, .c-rate {
      text-align: center;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .c-code {
      font-family: 'JetBrains Mono', 'Courier New', monospace;
      font-weight: 700;
      color: #334155;
      text-align: center;
      white-space: nowrap;
    }
    .c-name {
      font-weight: 800;
      color: #0F172A;
    }
    .c-score {
      font-weight: 900;
      color: #0F172A;
    }
    .c-pct {
      font-weight: 800;
      color: #334155;
    }
    .c-eval {
      font-size: 10px;
      color: #334155;
      line-height: 1.45;
      min-width: 170px;
    }
    .footer-sign {
      margin-top: 18px;
      padding-top: 12px;
      border-top: 1px solid #CBD5E1;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      text-align: center;
      font-size: 11px;
      break-inside: avoid;
    }
    .sign-line {
      width: 130px;
      border-bottom: 1px dashed #64748B;
      margin: 18px auto 0;
    }
    .print-footer-note {
      margin-top: 10px;
      display: flex;
      justify-content: space-between;
      font-size: 9.5px;
      color: #64748B;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <div class="doc-frame">
    <div class="masthead">
      <div class="brand-block">
        ${t.logoUrl?`<img src="${i(t.logoUrl)}" alt="Logo" class="logo-box" />`:""}
        <div>
          <h1 class="center-name">${i(d)}</h1>
          <p class="doc-subtitle">التقرير التنفيذي لنتائج الاختبار التقييمي وتوصيات الأداء</p>
        </div>
      </div>
      <div class="exam-badge-col">
        <div class="exam-title-tag">${i(t.examTitle)}</div>
        <div class="exam-date-line">تاريخ التقرير: ${i(t.examDate)}</div>
      </div>
    </div>

    <div class="meta-strip">
      <div class="meta-cell">
        <span>البرنامج / المادة</span>
        <strong>${i(t.courseName||"—")}</strong>
      </div>
      <div class="meta-cell">
        <span>المجموعة التدريبية</span>
        <strong>${i(t.groupName||"—")}</strong>
      </div>
      <div class="meta-cell">
        <span>المحاضر المشرف</span>
        <strong>${i(t.trainerName||"المحاضر المشرف")}</strong>
      </div>
      <div class="meta-cell">
        <span>الدرجة العظمى / النجاح</span>
        <strong>${a} درجة (النجاح من ${o})</strong>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-lbl">إجمالي المختبرين</div>
        <div class="kpi-val">${t.stats.graded} / ${t.stats.total}</div>
      </div>
      <div class="kpi-card green">
        <div class="kpi-lbl">نسبة النجاح</div>
        <div class="kpi-val" style="color:#047857;">${t.stats.passRate}% (${t.stats.passed} ناجح)</div>
      </div>
      <div class="kpi-card blue">
        <div class="kpi-lbl">المتوسط العام</div>
        <div class="kpi-val" style="color:#1D4ED8;">${t.stats.avg} / ${a}</div>
      </div>
      <div class="kpi-card gold">
        <div class="kpi-lbl">أعلى درجة محققة</div>
        <div class="kpi-val" style="color:#92400E;">${t.stats.highest} / ${a}</div>
      </div>
    </div>

    <div class="insight-box">
      <div class="insight-title">ملخص الأداء الأكاديمي وتوصية المحاضر للمجموعة:</div>
      <div>${i(n)}</div>
      <div class="dist-row">
        <span>توزيع التقديرات:</span>
        <span>• ممتاز: ${h}</span>
        <span>• جيد جداً: ${r}</span>
        <span>• جيد / مقبول: ${x}</span>
        <span>• يحتاج دعم إضافي: ${m}</span>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:28px;text-align:center;">م</th>
          <th style="width:58px;text-align:center;">الترتيب</th>
          <th style="width:70px;text-align:center;">الكود</th>
          <th style="width:150px;">اسم الطالب</th>
          <th style="width:70px;text-align:center;">الدرجة</th>
          <th style="width:48px;text-align:center;">النسبة</th>
          <th style="width:72px;text-align:center;">التقدير</th>
          <th>التقييم والتوجيه (نقاط القوة وما يحتاجه)</th>
        </tr>
      </thead>
      <tbody>
        ${p}
      </tbody>
    </table>

    <div class="footer-sign">
      <div>
        <div style="font-weight:700;color:#475569;">المحاضر المشرف</div>
        <div style="font-weight:900;margin-top:3px;">${i(t.trainerName||"المحاضر المشرف")}</div>
        <div class="sign-line"></div>
      </div>
      <div>
        <div style="font-weight:700;color:#475569;">الختم الأكاديمي المعتمد</div>
        <div style="font-size:10px;color:#64748B;margin-top:6px;">تقرير معتمد للنشر والمراجعة</div>
      </div>
      <div>
        <div style="font-weight:700;color:#475569;">إدارة المركز</div>
        <div style="font-weight:900;margin-top:3px;">${i(d)}</div>
        <div class="sign-line"></div>
      </div>
    </div>

    <div class="print-footer-note">
      <span>وثيقة تقييم رسمية صادرة من ${i(d)}</span>
      <span>تاريخ الطباعة: ${new Date().toLocaleDateString("ar-EG")}</span>
    </div>
  </div>
</body>
</html>`}function E(t){u(w(t))}function k(t){const d=t.centerName||"مركز النجاح للتدريب والاستشارات",a=Math.max(1,Number(t.totalMarks)||100),o=Number(t.passingMarks)||Math.ceil(a*.5),l=Array.isArray(t.rows)?t.rows:[],h=l.map((r,x)=>{const m=F(r.rating),n=v({traineeName:r.traineeName,score:r.score,totalMarks:a,passingMarks:o,rating:r.rating,bonusMarks:r.bonusMarks,notes:r.notes,trainerEvaluation:r.trainerEvaluation,answerReview:r.answerReview}),p=r.rank===1?"🥇 #1":r.rank===2?"🥈 #2":r.rank===3?"🥉 #3":`#${r.rank||x+1}`;return`
        <tr style="background:${x%2===0?"#FFFFFF":"#F8FAFC"};break-inside:avoid;">
          <td style="text-align:center;font-weight:800;color:#475569;">${x+1}</td>
          <td style="text-align:center;font-weight:900;color:#92400E;">${p}</td>
          <td style="font-family:'Courier New',monospace;font-weight:700;text-align:center;">${i(r.traineeCode||"—")}</td>
          <td style="font-weight:900;color:#0F172A;">${i(r.traineeName)}</td>
          <td style="text-align:center;font-weight:900;font-variant-numeric:tabular-nums;">${r.score??0} / ${a}</td>
          <td style="text-align:center;font-weight:800;font-variant-numeric:tabular-nums;">${r.percentage??0}%</td>
          <td style="text-align:center;">
            <span style="display:inline-block;padding:2px 8px;border-radius:6px;font-size:10.5px;font-weight:800;background:${m.bg};color:${m.color};border:1px solid ${m.border};">
              ${i(r.rating||"ناجح")}
            </span>
          </td>
          <td style="font-size:10.5px;line-height:1.5;color:#1E293B;">${i(n)}</td>
        </tr>
      `}).join("");return`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>كشف الناجحين وتقييم الطلاب — ${i(t.examTitle)}</title>
  <style>
    @page { size: A4 landscape; margin: 10mm 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body {
      margin: 0;
      font-family: 'Cairo', 'Tajawal', 'Segoe UI', Tahoma, Arial, sans-serif;
      color: #0F172A;
      background: #FFFFFF;
      font-size: 11.5px;
    }
    .sheet {
      border: 1.5px solid #0F172A;
      border-radius: 10px;
      padding: 14px 16px;
    }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 2px solid #047857;
      padding-bottom: 10px;
      margin-bottom: 10px;
    }
    .brand { display: flex; align-items: center; gap: 12px; }
    .logo { width: 52px; height: 52px; object-fit: contain; border: 1px solid #CBD5E1; border-radius: 8px; padding: 3px; }
    h1 { margin: 0; font-size: 17px; font-weight: 900; color: #0F172A; }
    .sub { margin: 2px 0 0; font-size: 11.5px; font-weight: 800; color: #047857; }
    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 18px;
      background: #F0FDF4;
      border: 1px solid #BBF7D0;
      border-radius: 8px;
      padding: 8px 12px;
      margin-bottom: 10px;
      font-size: 11px;
      font-weight: 700;
    }
    table { width: 100%; border-collapse: collapse; border: 1px solid #94A3B8; font-size: 11px; }
    thead th { background: #064E3B; color: #FFFFFF; padding: 7px 8px; border: 1px solid #065F46; font-weight: 800; text-align: right; }
    tbody td { padding: 6px 8px; border: 1px solid #CBD5E1; vertical-align: middle; }
    .signs { display: grid; grid-template-columns: 1fr 1fr; text-align: center; margin-top: 14px; font-size: 11px; font-weight: 700; color: #334155; break-inside: avoid; }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div class="brand">
        ${t.logoUrl?`<img src="${i(t.logoUrl)}" alt="Logo" class="logo" />`:""}
        <div>
          <h1>${i(d)} — كشف الناجحين والتقييمات الفردية</h1>
          <p class="sub">${i(t.examTitle)}</p>
        </div>
      </div>
      <div style="text-align:left;font-size:11px;font-weight:700;color:#475569;">
        <div>عدد الناجحين: <strong style="color:#047857;font-size:14px;">${l.length}</strong> طالب</div>
        <div>التاريخ: ${i(t.examDate)}</div>
      </div>
    </div>
    <div class="meta">
      <span>الدورة: <strong>${i(t.courseName)}</strong></span>
      <span>المجموعة: <strong>${i(t.groupName)}</strong></span>
      <span>المحاضر المشرف: <strong>${i(t.trainerName)}</strong></span>
      <span>الدرجة العظمى: <strong>${a}</strong> (النجاح من ${o})</span>
    </div>
    <table>
      <thead>
        <tr>
          <th style="width:32px;text-align:center;">م</th>
          <th style="width:65px;text-align:center;">المركز</th>
          <th style="width:76px;text-align:center;">الكود</th>
          <th style="width:175px;">اسم الطالب</th>
          <th style="width:82px;text-align:center;">الدرجة</th>
          <th style="width:55px;text-align:center;">النسبة</th>
          <th style="width:78px;text-align:center;">التقدير</th>
          <th>التقييم الشخصي والتوجيه (نقاط القوة وما يحتاجه الطالب)</th>
        </tr>
      </thead>
      <tbody>${h}</tbody>
    </table>
    <div class="signs">
      <div>توقيع المحاضر المشرف: ${i(t.trainerName)}</div>
      <div>اعتماد إدارة ${i(d)}</div>
    </div>
  </div>
</body>
</html>`}function A(t){u(k(t))}function $(t){const d=t.centerName||"مركز النجاح للتدريب والاستشارات",a=t.selectedStudents.map(o=>`
        <div class="honor-card" style="break-inside:avoid;">
          <div class="medal">${o.rank===1?"🥇":o.rank===2?"🥈":o.rank===3?"🥉":"🌟"}</div>
          <div class="rank-lbl">المركز ${o.rank===1?"الأول":o.rank===2?"الثاني":o.rank===3?"الثالث":`#${o.rank}`}</div>
          <div class="st-name">${i(o.name)}</div>
          ${o.code?`<div class="st-code">${i(o.code)}</div>`:""}
          <div class="st-score">${o.score} / ${t.totalMarks} (${o.percentage}%)</div>
        </div>
      `).join("");return`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>لوحة الشرف — ${i(t.examTitle)}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; font-family: 'Cairo', 'Tajawal', 'Segoe UI', Tahoma, Arial, sans-serif; background: #FFFFFF; color: #0F172A; }
    .board { border: 3px double #B45309; border-radius: 14px; padding: 20px; background: #FFFCF5; }
    .head { text-align: center; border-bottom: 2px solid #FDE68A; padding-bottom: 14px; margin-bottom: 18px; }
    .head img { width: 64px; height: 64px; object-fit: contain; margin-bottom: 6px; }
    .head h1 { margin: 0; font-size: 22px; font-weight: 900; color: #0F172A; }
    .head h2 { margin: 4px 0 0; font-size: 15px; font-weight: 800; color: #92400E; }
    .head p { margin: 4px 0 0; font-size: 12px; color: #475569; font-weight: 700; }
    .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
    .honor-card { background: #FFFFFF; border: 1.5px solid #F59E0B; border-radius: 12px; padding: 14px; text-align: center; }
    .medal { font-size: 28px; }
    .rank-lbl { font-size: 12px; font-weight: 900; color: #B45309; margin-top: 2px; }
    .st-name { font-size: 16px; font-weight: 900; color: #0F172A; margin-top: 4px; }
    .st-code { font-family: monospace; font-size: 11px; color: #64748B; margin-top: 2px; }
    .st-score { display: inline-block; margin-top: 8px; padding: 4px 12px; border-radius: 8px; background: #FEF3C7; color: #92400E; font-weight: 900; font-size: 13px; font-variant-numeric: tabular-nums; }
    .foot { margin-top: 20px; padding-top: 12px; border-top: 1px solid #FDE68A; display: flex; justify-content: space-between; font-size: 11.5px; font-weight: 800; color: #475569; }
  </style>
</head>
<body>
  <div class="board">
    <div class="head">
      ${t.logoUrl?`<img src="${i(t.logoUrl)}" alt="Logo" />`:""}
      <h1>لوحة شرف أوائل الاختبار</h1>
      <h2>${i(t.examTitle)}</h2>
      <p>${i(d)} • ${i(t.courseName)}${t.groupName?` • ${i(t.groupName)}`:""}</p>
    </div>
    <div class="grid">${a}</div>
    <div class="foot">
      <span>المحاضر المشرف: ${i(t.trainerName)}</span>
      <span>التاريخ: ${i(t.examDate)}</span>
    </div>
  </div>
</body>
</html>`}function z(t){u($(t))}export{z as a,A as b,E as p,v as s};
