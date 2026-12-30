import{r as w,j as e}from"./vendor-react-BBEHyorY.js";import{b as L,m as S,p as j}from"./bookletPrintHelper-CMwMo7HA.js";import{B as C,_ as M,Z as P,P as E,D as I,al as q,X as z,C as F,f as R}from"./vendor-lucide-BgO24YF6.js";import{w as _}from"./sec2BaccalaureateQuestionBank-Bae8fJ3b.js";const A=[{id:"grade4_u1",titleAr:"مذكرة الصف الرابع — الوحدة الأولى (لغات)",subtitleEn:"Grade 4 ICT · Unit 1 (Exploration Tools, Hardware, OS, Assistive Tech & Troubleshooting)",pagesLabel:"4 صفحات A4"},{id:"grade4_u2",titleAr:"مذكرة الصف الرابع — الوحدة الثانية (لغات)",subtitleEn:"Grade 4 ICT · Unit 2 (Internet Risks, Ethics, Search Operations, Digital Safety & Passwords)",pagesLabel:"4 صفحات A4"},{id:"grade4_full",titleAr:"المراجعة النهائية الشاملة — الصف الرابع (الترم الأول)",subtitleEn:"Grade 4 Full Term 1 Booklet + Mind Maps + Practice + Answer Key",pagesLabel:"6 صفحات A4"},{id:"grade5_full",titleAr:"مذكرة المراجعة النهائية — الصف الخامس الابتدائي (لغات)",subtitleEn:"Grade 5 ICT · Networks, Storage Units (Bit/TB), Troubleshooting & MFA",pagesLabel:"5 صفحات A4"},{id:"grade6_full",titleAr:"مذكرة المراجعة النهائية — الصف السادس الابتدائي (لغات)",subtitleEn:"Grade 6 ICT · Modem/Switch/Router, AI/VR/AR, Linux/HTML & Cybersecurity",pagesLabel:"5 صفحات A4"},{id:"prep1_full",titleAr:"مذكرة المراجعة النهائية — الصف الأول الإعدادي (لغات)",subtitleEn:"Prep 1 Term 1 · Green Tech, OS, Email, Cloud, Access Databases & Answer Key",pagesLabel:"5 صفحات A4"},{id:"prep2_full",titleAr:"مذكرة المراجعة النهائية — الصف الثاني الإعدادي (الأنظمة الذكية والبيانات الضخمة وHTML/CSS)",subtitleEn:"Prep 2 Term 1 · 7 Official Lessons (Smart Systems, Cyber, Big Data, AI, UI/UX, HTML/CSS)",pagesLabel:"قياس تلقائي A4"},{id:"prep3_full",titleAr:"مذكرة المراجعة النهائية 2027 — الصف الثالث الإعدادي (AI & Python)",subtitleEn:"Prep 3 2026/2027 · Computational Thinking, ML Datasets, Python Functions & IP",pagesLabel:"قياس تلقائي A4"},{id:"sec1_full",titleAr:"مذكرة المراجعة النهائية — الصف الأول الثانوي (البرمجة والذكاء الاصطناعي)",subtitleEn:"Sec 1 Term 1 · 12 Lessons (Information Ethics, CIA Security, Binary/Hex, LLMs & Python)",pagesLabel:"قياس تلقائي A4"},{id:"sec2_full",titleAr:"مذكرة المراجعة النهائية — الثاني الثانوي بكالوريا (البرمجة والذكاء الاصطناعي)",subtitleEn:"Sec 2 Baccalaureate · 14 Official Lessons (IT, AI, Cyber, Web Apps, UX Media)",pagesLabel:"قياس تلقائي A4"}],H=({isOpen:t,onClose:o,defaultPackId:f="grade4_full",centerName:l,logoUrl:x,onSharePack:b})=>{const[c,h]=w.useState(f),[a,r]=w.useState(!0),[s,d]=w.useState("د. محمد رمضان بخيت"),[p,k]=w.useState(null),g=w.useMemo(()=>L({packId:c,includeAnswerKey:a,centerName:l,authorName:s,logoUrl:x}),[c,a,l,s,x]);if(w.useEffect(()=>{if(!t||!g)return;let i=!1;return S(g).then(u=>{!i&&Number.isFinite(u)&&u>0&&k(u)}).catch(()=>{}),()=>{i=!0}},[t,g]),!t)return null;const v=A.find(i=>i.id===c)||A[0],$={...v,pagesLabel:p?`${p} صفحة A4 (قياس فعلي)`:v.pagesLabel},N=()=>{j(g)},T=()=>{const i=new Blob([g],{type:"text/html;charset=utf-8"}),u=URL.createObjectURL(i),y=document.createElement("a");y.href=u,y.download=`${c}_review_booklet.html`,document.body.appendChild(y),y.click(),document.body.removeChild(y),URL.revokeObjectURL(u)};return e.jsx("div",{className:"fixed inset-0 z-[125] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4",dir:"rtl",children:e.jsxs("div",{className:"bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-6xl h-[92vh] flex flex-col shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100",children:[e.jsxs("div",{className:"px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900",children:[e.jsxs("div",{className:"flex items-center gap-3",children:[e.jsx("div",{className:"w-10 h-10 rounded-xl bg-indigo-600/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400 flex items-center justify-center",children:e.jsx(C,{className:"w-5 h-5"})}),e.jsxs("div",{children:[e.jsx("h2",{className:"text-base font-bold",children:"استوديو مذكرات المراجعة المصورة (A4 PDF)"}),e.jsx("p",{className:"text-xs text-slate-500 dark:text-slate-400",children:"ملخصات دروس + خرائط ذهنية رسومية + جداول مقارنة + تدريبات + نموذج إجابة معتمد"})]})]}),e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[e.jsxs("button",{onClick:()=>r(i=>!i),className:"px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer",children:[a?e.jsx(M,{className:"w-4 h-4 text-emerald-600"}):e.jsx(P,{className:"w-4 h-4 text-slate-400"}),e.jsx("span",{children:a?"نموذج الإجابة: ظاهر":"نموذج الإجابة: مخفي (نسخة طالب)"})]}),b&&e.jsxs("button",{onClick:()=>b($.titleAr,g),className:"px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer",children:[e.jsx(E,{className:"w-4 h-4"}),e.jsx("span",{children:"نشر ومشاركة للمجموعة"})]}),e.jsxs("button",{onClick:T,className:"px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer",children:[e.jsx(I,{className:"w-4 h-4"}),e.jsx("span",{children:"حفظ ملف"})]}),e.jsxs("button",{onClick:N,className:"px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer",children:[e.jsx(q,{className:"w-4 h-4"}),e.jsx("span",{children:"طباعة / تصدير PDF (A4)"})]}),e.jsx("button",{onClick:o,className:"p-2 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 cursor-pointer",children:e.jsx(z,{className:"w-5 h-5"})})]})]}),e.jsxs("div",{className:"flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12",children:[e.jsxs("div",{className:"lg:col-span-4 border-l border-slate-200 dark:border-slate-800 p-4 overflow-y-auto space-y-4 bg-slate-50/70 dark:bg-slate-900/50",children:[e.jsxs("div",{children:[e.jsx("label",{className:"block text-xs font-bold text-slate-600 dark:text-slate-300 mb-2",children:"اختر المذكرة الجاهزة:"}),e.jsx("div",{className:"space-y-2",children:A.map(i=>{const u=i.id===c;return e.jsxs("button",{onClick:()=>h(i.id),className:`w-full text-right p-3.5 rounded-xl border transition-all cursor-pointer ${u?"bg-indigo-50 dark:bg-indigo-950/50 border-indigo-500 shadow-sm":"bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300"}`,children:[e.jsxs("div",{className:"flex items-start justify-between gap-2",children:[e.jsx("span",{className:"text-xs font-bold text-slate-900 dark:text-white",children:i.titleAr}),u&&e.jsx(F,{className:"w-4 h-4 text-indigo-600 shrink-0"})]}),e.jsx("p",{className:"text-[11px] text-slate-500 dark:text-slate-400 mt-1",dir:"ltr",children:i.subtitleEn}),e.jsxs("div",{className:"mt-2 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums flex items-center gap-1",children:[e.jsx(R,{className:"w-3.5 h-3.5"}),e.jsx("span",{children:i.pagesLabel})]})]},i.id)})})]}),e.jsxs("div",{className:"pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2",children:[e.jsx("label",{className:"block text-xs font-bold text-slate-600 dark:text-slate-300",children:"اسم المُعد / المحاضر على الغلاف:"}),e.jsx("input",{type:"text",value:s,onChange:i=>d(i.target.value),className:"w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"})]})]}),e.jsx("div",{className:"lg:col-span-8 bg-slate-200/80 dark:bg-slate-950 p-4 overflow-y-auto flex justify-center",children:e.jsx("div",{className:"w-full max-w-[794px] bg-white rounded-xl shadow-lg overflow-hidden border border-slate-300",children:e.jsx("iframe",{srcDoc:g,title:"A4 Booklet Preview",className:"w-full h-[78vh] border-0 bg-white"})})})]})]})})},n=t=>String(t||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"),m=["A","B","C","D","E","F"];function K(t){const o=String(t||"").toLowerCase().replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه");return/sec\s*3|s3|ثالث\s*ثانوي|تالته\s*ثانوي/.test(o)?"Sec 3":/sec\s*2|s2|ثاني\s*ثانوي|تاني\s*ثانوي|بكالوريا|بكلوريا/.test(o)?"Sec 2":/sec\s*1|s1|اول\s*ثانوي|اولي\s*ثانوي/.test(o)?"Sec 1":/prep\s*3|p3|ثالث\s*اعدادي|ثالثه\s*اعدادي|تالته\s*اعدادي|3\s*اعدادي/.test(o)?"Prep 3":/prep\s*2|p2|ثاني\s*اعدادي|ثانيه\s*اعدادي|تاني\s*اعدادي|2\s*اعدادي/.test(o)?"Prep 2":/prep\s*1|p1|اول\s*اعدادي|اولي\s*اعدادي|1\s*اعدادي/.test(o)?"Prep 1":/6|سادس|ict\s*6/.test(o)?"6":/5|خامس|ict\s*5/.test(o)?"5":/4|رابع|ict\s*4/.test(o)?"4":t?.trim()||"4"}function X(t,o,f,l){const x=[],b=[],c=[],h=[];for(const a of f){const r=a.questionText||a.question||"",s=(a.questionType||a.type||"mcq").toLowerCase(),d=Array.isArray(a.options)?a.options:[],p=typeof a.correctAnswer=="number"&&d[a.correctAnswer]?d[a.correctAnswer]:String(a.correctAnswer||"");s==="true_false"?b.push({questionText:r,correctAnswer:p}):s==="fill_blanks"||s==="complete"?c.push({questionText:r,correctAnswer:p}):s==="short_answer"||s==="essay"||s==="coding"||s==="code_practical"?h.push({questionText:r,correctAnswer:p}):x.push({questionText:r,options:d.length>0?d:["Option A","Option B","Option C"],correctAnswer:p})}return{title:t,gradeLabel:o,totalMarks:l?.totalMarks||30,durationMinutes:l?.durationMinutes||15,logoUrl:l?.logoUrl,centerName:l?.centerName,includeAnswerKey:l?.includeAnswerKey,choose:x,trueFalse:b,complete:c,answer:h}}function V(t,o,f){const l=_(t,o),x=b=>b.map(c=>({questionText:c.questionText,options:c.options||[],correctAnswer:c.correctAnswer}));return{title:l.titleEn,gradeLabel:l.gradeLabel,totalMarks:l.totalMarks,durationMinutes:l.durationMinutes,logoUrl:f?.logoUrl,centerName:f?.centerName,studentName:f?.studentName,includeAnswerKey:f?.includeAnswerKey,choose:x(l.choose),trueFalse:x(l.trueFalse),complete:x(l.complete),answer:x(l.answer)}}function B(t){const o=t.logoUrl?`<img src="${n(t.logoUrl)}" alt="Center Logo" style="width:58px;height:58px;object-fit:contain;" />`:`<svg width="56" height="56" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
        <circle cx="30" cy="30" r="27" fill="#fff" stroke="#1e3a8a" stroke-width="2.5"/>
        <circle cx="30" cy="30" r="21" fill="#eff6ff" stroke="#d97706" stroke-width="1.5"/>
        <text x="30" y="34" text-anchor="middle" fill="#1e3a8a" font-size="13" font-weight="bold" font-family="Arial">NGAH</text>
      </svg>`,l=`
    <div style="display:flex;flex-direction:column;align-items:center;margin:4px 0 8px;">
      <div style="position:relative;display:inline-flex;align-items:center;justify-content:center;width:116px;height:48px;">
        <svg width="116" height="48" viewBox="0 0 116 48" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="58" cy="24" rx="50" ry="21.5" fill="#ffffff" stroke="#0f172a" stroke-width="1.4"/>
          <ellipse cx="58" cy="24" rx="46" ry="19" fill="none" stroke="#475569" stroke-width="0.9" stroke-dasharray="2.5,2.2"/>
          ${Array.from({length:12},(r,s)=>{const d=s*30*Math.PI/180,p=(58+43*Math.sin(d)).toFixed(1),k=(24-18.5*Math.cos(d)).toFixed(1),g=(58+48*Math.sin(d)).toFixed(1),v=(24-20.5*Math.cos(d)).toFixed(1);return`<line x1="${p}" y1="${k}" x2="${g}" y2="${v}" stroke="#1e293b" stroke-width="${s%3===0?"1.6":"1"}" />`}).join("")}
          <text x="58" y="11" text-anchor="middle" fill="#0f172a" font-size="6.5" font-weight="bold" font-family="Georgia, serif">XII</text>
          <text x="99" y="26.5" text-anchor="middle" fill="#0f172a" font-size="6.5" font-weight="bold" font-family="Georgia, serif">III</text>
          <text x="58" y="40.5" text-anchor="middle" fill="#0f172a" font-size="6.5" font-weight="bold" font-family="Georgia, serif">VI</text>
          <text x="17" y="26.5" text-anchor="middle" fill="#0f172a" font-size="6.5" font-weight="bold" font-family="Georgia, serif">IX</text>
          <line x1="58" y1="24" x2="36" y2="17" stroke="#1e293b" stroke-width="1.7" stroke-linecap="round"/>
          <line x1="58" y1="24" x2="80" y2="16" stroke="#1e293b" stroke-width="1.3" stroke-linecap="round"/>
          <circle cx="58" cy="24" r="2" fill="#0f172a"/>
        </svg>
        <span style="position:absolute;font-size:15px;font-weight:900;color:#dc2626;letter-spacing:0.4px;text-shadow:0 0 4px #ffffff, 0 0 4px #ffffff, 0 0 6px #ffffff;">${t.durationMinutes} M</span>
      </div>
    </div>
  `,x=t.choose.map((r,s)=>{const d=Math.max(3,Math.min(4,r.options.length||3)),p=r.options.slice(0,d).map(k=>`<td class="opt-cell">${n(k)}</td>`);return`
        <tr>
          <td class="letter-cell ${s%2===0?"bg-purple":"bg-amber"}">${m[s]||s+1}</td>
          <td colspan="${d}" class="q-cell">${n(r.questionText)}</td>
        </tr>
        <tr>
          <td class="empty-stub"></td>
          ${p.join("")}
        </tr>
      `}).join(""),b=t.trueFalse.map((r,s)=>`
      <tr>
        <td class="letter-cell bg-blue">${m[s]||s+1}</td>
        <td class="q-cell">${n(r.questionText)}</td>
        <td class="box-cell"></td>
      </tr>`).join(""),c=t.complete.map((r,s)=>`
      <tr>
        <td class="letter-cell bg-green">${m[s]||s+1}</td>
        <td class="q-cell">${n(r.questionText)}</td>
        <td class="box-cell wide"></td>
      </tr>`).join(""),h=t.answer.map((r,s)=>`
      <div class="ans-item">
        <div class="ans-q"><strong>${m[s]||s+1})</strong> ${n(r.questionText)}</div>
        <div class="ans-line"></div>
      </div>`).join(""),a=t.includeAnswerKey?`
    <div class="page-break"></div>
    <div class="key-header">
      <h2>Official Model Answer Key — ${n(t.title)}</h2>
      <p>${n(t.centerName||"مركز النجاح للتدريب والاستشارات")}</p>
    </div>
    ${t.choose.length>0?`<h3>1- Choose the correct answer</h3><ul>${t.choose.map((r,s)=>`<li><strong>${m[s]}:</strong> ${n(r.correctAnswer)}</li>`).join("")}</ul>`:""}
    ${t.trueFalse.length>0?`<h3>2- True (✔) or False (✖)</h3><ul>${t.trueFalse.map((r,s)=>`<li><strong>${m[s]}:</strong> ${n(r.correctAnswer)}</li>`).join("")}</ul>`:""}
    ${t.complete.length>0?`<h3>3- Read and complete</h3><ul>${t.complete.map((r,s)=>`<li><strong>${m[s]}:</strong> ${n(r.correctAnswer)}</li>`).join("")}</ul>`:""}
    ${t.answer.length>0?`<h3>4- Answer the following questions</h3><ul>${t.answer.map((r,s)=>`<li><strong>${m[s]}:</strong> ${n(r.correctAnswer)}</li>`).join("")}</ul>`:""}
  `:"";return`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${n(t.title)}</title>
  <style>
    @page { size: A4 portrait; margin: 9mm 11mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; font-family: Arial, 'Segoe UI', Tahoma, sans-serif; color: #0f172a; background: #ffffff; font-size: 12px; }
    .top-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .info-table { flex: 1; border-collapse: collapse; max-width: 530px; margin: 0 auto; }
    .info-table td { border: 1px solid #1e293b; padding: 5px 10px; font-weight: 700; font-size: 13px; }
    .lbl-blue { background: #00b0f0; color: #000; width: 92px; text-align: center; }
    .lbl-gold { background: #ffc000; color: #000; width: 92px; text-align: center; }
    .val-cell { background: #ffffff; min-width: 220px; }
    .mark-box { background: #b8d8be; text-align: center; width: 155px; vertical-align: middle; padding: 4px 8px !important; }
    .mark-earned-box { width: 82px; height: 26px; background: #ffffff; border: 1px solid #1e293b; margin: 0 auto 4px; }
    .mark-bottom { display: flex; align-items: baseline; justify-content: center; gap: 18px; }
    .mark-label { font-size: 13px; color: #0f172a; font-weight: 800; }
    .mark-score { color: #dc2626; font-size: 16px; font-weight: 900; }
    .sec-title { color: #be185d; font-size: 14px; font-weight: 800; margin: 9px 0 4px; }
    .q-table { width: 100%; border-collapse: collapse; margin-bottom: 6px; font-size: 12px; }
    .q-table td { border: 1px solid #334155; padding: 4px 8px; }
    .letter-cell { width: 26px; text-align: center; font-weight: 800; }
    .bg-purple { background: #e9d5ff; }
    .bg-amber { background: #fef08a; }
    .bg-blue { background: #bfdbfe; }
    .bg-green { background: #d9f99d; }
    .q-cell { background: #ffffff; font-weight: 500; }
    .opt-cell { background: #d9ead3; text-align: center; font-weight: 600; font-size: 11.5px; }
    .empty-stub { background: #f8fafc; }
    .box-cell { width: 54px; background: #ffffff; }
    .box-cell.wide { width: 150px; }
    .ans-item { margin: 10px 0 13px; break-inside: avoid; }
    .ans-q { font-size: 12.5px; margin-bottom: 14px; }
    .ans-line { border-bottom: 1.4px dashed #64748b; width: 100%; height: 1px; }
    .page-break { page-break-before: always; break-before: page; }
    .key-header { border-bottom: 2px solid #047857; padding-bottom: 6px; margin-bottom: 12px; }
    .key-header h2 { margin: 0; color: #047857; font-size: 15px; }
    .key-header p { margin: 2px 0 0; font-size: 11px; color: #475569; }
    h3 { color: #1e3a8a; font-size: 13px; margin: 10px 0 4px; }
    ul { margin: 0; padding-left: 18px; }
    li { margin-bottom: 3px; font-size: 11.5px; }
  </style>
</head>
<body>
  <div class="top-header">
    ${o}
    <table class="info-table">
      <tr>
        <td class="lbl-blue">Name</td>
        <td class="val-cell">${t.studentName?n(t.studentName):""}</td>
        <td class="mark-box" rowspan="2">
          <div class="mark-earned-box"></div>
          <div class="mark-bottom">
            <span class="mark-label">Mark</span>
            <span class="mark-score">${t.totalMarks}</span>
          </div>
        </td>
      </tr>
      <tr>
        <td class="lbl-gold">Grade</td>
        <td class="val-cell" style="text-align:center;">${n(t.gradeLabel)}</td>
      </tr>
    </table>
    ${o}
  </div>

  ${l}

  ${t.choose.length>0?`
    <div class="sec-title">1- Choose the correct answer :-</div>
    <table class="q-table">${x}</table>
  `:""}

  ${t.trueFalse.length>0?`
    <div class="sec-title">2- Put (&check;) in front of correct sentence and (&times;) in front of wrong one :-</div>
    <table class="q-table">${b}</table>
  `:""}

  ${t.complete.length>0?`
    <div class="sec-title">3- Read and complete :-</div>
    <table class="q-table">${c}</table>
  `:""}

  ${t.answer.length>0?`
    <div class="sec-title">4- Answer the following question :-</div>
    ${h}
  `:""}

  ${a}
</body>
</html>`}function Q(t){j(B(t))}export{H as R,V as b,X as m,Q as p,K as r};
