import { printHtmlAsA4Iframe } from './bookletPrintHelper';

export interface ExamReportRowItem {
  index?: number;
  rank?: number | null;
  traineeId?: string;
  traineeCode?: string;
  traineeName: string;
  attendanceStatus?: 'present' | 'absent' | 'excused';
  score: number | null;
  totalMarks: number;
  percentage: number | null;
  rating: string;
  bonusMarks?: number;
  notes?: string;
  trainerEvaluation?: string;
  answerReview?: any[];
}

export interface ExecutiveExamReportPayload {
  examTitle: string;
  examDate: string;
  totalMarks: number;
  passingMarks: number;
  courseName: string;
  groupName: string;
  trainerName: string;
  centerName?: string;
  logoUrl?: string;
  signatureImageUrl?: string;
  trainerSignatureUrl?: string;
  sealImageUrl?: string;
  stats: {
    total: number;
    graded: number;
    passed: number;
    avg: number;
    highest: number;
    passRate: number;
  };
  rows: ExamReportRowItem[];
}

const escapeHtml = (str: string) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function synthesizeStudentEvaluation(input: {
  traineeName?: string;
  score: number | null;
  totalMarks: number;
  passingMarks?: number;
  rating?: string;
  bonusMarks?: number;
  notes?: string;
  trainerEvaluation?: string;
  answerReview?: any[];
}): string {
  if (input.trainerEvaluation && String(input.trainerEvaluation).trim().length > 0) {
    return String(input.trainerEvaluation).trim();
  }
  if (input.score === null || input.score === undefined) {
    return 'لم يتم رصد الدرجة بعد — يُرجى المتابعة لاستكمال التقييم.';
  }

  const tot = Math.max(1, Number(input.totalMarks) || 100);
  const sc = Number(input.score) || 0;
  const pct = Math.round((sc / tot) * 100);
  const passMark = Number(input.passingMarks) || Math.ceil(tot * 0.5);
  const passed = sc >= passMark;

  // Analyze answerReview if present to extract real question-type strengths/needs
  const review = Array.isArray(input.answerReview) ? input.answerReview : [];
  let needHints: string[] = [];
  let strongHints: string[] = [];

  if (review.length > 0) {
    const typeBuckets: Record<string, { earned: number; total: number; wrongQs: number[] }> = {};
    review.forEach((rev: any, idx: number) => {
      const qType = String(rev.questionType || rev.type || 'general').toLowerCase();
      const mTotal = Number(rev.marksTotal ?? rev.marks ?? 1) || 1;
      const mEarned = Number(rev.marksEarned ?? rev.earnedMarks ?? (rev.isCorrect ? mTotal : 0)) || 0;
      let label = 'الأسئلة المفاهيمية';
      if (qType === 'mcq' || qType === 'choose') label = 'الاختيار من متعدد';
      else if (qType === 'true_false') label = 'أسئلة الصواب والخطأ';
      else if (qType === 'fill_blanks' || qType === 'complete') label = 'أسئلة الإكمال والمصطلحات';
      else if (qType === 'short_answer' || qType === 'essay' || qType === 'coding' || qType === 'code_practical') {
        label = 'الأسئلة المقالية والتطبيقية';
      }
      if (!typeBuckets[label]) typeBuckets[label] = { earned: 0, total: 0, wrongQs: [] };
      typeBuckets[label].earned += mEarned;
      typeBuckets[label].total += mTotal;
      if (mEarned < mTotal) typeBuckets[label].wrongQs.push(idx + 1);
    });

    Object.entries(typeBuckets).forEach(([label, stat]) => {
      const ratio = stat.total > 0 ? stat.earned / stat.total : 0;
      if (ratio >= 0.85) strongHints.push(label);
      else if (ratio < 0.7) needHints.push(`${label} (س${stat.wrongQs.slice(0, 3).join('، س')})`);
    });
  }

  const parts: string[] = [];
  if (pct >= 95) {
    parts.push('أداء متميز وإتقان رائع لمهارات ومفاهيم الاختبار.');
  } else if (pct >= 85) {
    parts.push('مستوى متفوق واستيعاب قوي مع دقة عالية في الإجابات.');
  } else if (pct >= 70) {
    parts.push('مستوى جيد ومستقر؛ يُنصح بمزيد من التدريب لتثبيت الدرجات النهائية.');
  } else if (passed) {
    parts.push('اجتياز مقبول، ويحتاج لمراجعة مركزة لرفع المستوى وضمان التمكن.');
  } else {
    parts.push('دون مستوى الاجتياز — يحتاج خطة مراجعة سريعة وإعادة تطبيق على الدروس الأساسية.');
  }

  if (strongHints.length > 0 && pct < 98) {
    parts.push(`متميز في: ${strongHints.slice(0, 2).join(' و')}.`);
  }
  if (needHints.length > 0) {
    parts.push(`يحتاج لتحسين في: ${needHints.slice(0, 2).join('، ')}.`);
  } else if (pct >= 90 && pct < 100) {
    parts.push('مراجعة بسيطة للأسئلة غير المكتملة للوصول للدرجة الكاملة.');
  } else if (pct < 90 && review.length === 0) {
    parts.push('مطلوب حل تدريبات إضافية ومراجعة الملاحظات مع المحاضر.');
  }

  if (Number(input.bonusMarks) > 0) {
    parts.push(`(مُضاف +${input.bonusMarks} تقديرية)`);
  }
  if (input.notes && !String(input.notes).includes('تسليم إلكتروني تفاعلي')) {
    parts.push(String(input.notes).trim());
  }

  return parts.join(' ');
}

function renderRatingPill(rating: string): { bg: string; color: string; border: string } {
  if (rating === 'ممتاز') return { bg: '#ECFDF5', color: '#065F46', border: '#A7F3D0' };
  if (rating === 'جيد جداً') return { bg: '#EFF6FF', color: '#1E40AF', border: '#BFDBFE' };
  if (rating === 'جيد') return { bg: '#F0FDFA', color: '#115E59', border: '#99F6E4' };
  if (rating === 'مقبول') return { bg: '#FFFBEB', color: '#92400E', border: '#FDE68A' };
  if (rating === 'راسب' || rating === 'غائب') return { bg: '#FEF2F2', color: '#991B1B', border: '#FECACA' };
  return { bg: '#F8FAFC', color: '#475569', border: '#E2E8F0' };
}

export function buildExecutiveExamReportHtml(payload: ExecutiveExamReportPayload): string {
  const centerTitle = payload.centerName || 'مركز النجاح للتدريب والاستشارات';
  const totalMarks = Math.max(1, Number(payload.totalMarks) || 100);
  const passingMarks = Number(payload.passingMarks) || Math.ceil(totalMarks * 0.5);
  const rows = Array.isArray(payload.rows) ? payload.rows : [];

  const excellentCount = rows.filter(r => r.rating === 'ممتاز').length;
  const veryGoodCount = rows.filter(r => r.rating === 'جيد جداً').length;
  const goodOrPassCount = rows.filter(r => r.rating === 'جيد' || r.rating === 'مقبول').length;
  const needsSupportCount = rows.filter(r => r.rating === 'راسب').length;

  const cohortInsight =
    payload.stats.passRate >= 85
      ? `حققت المجموعة نتائج ممتازة بنسبة نجاح ${payload.stats.passRate}% ومتوسط عام ${payload.stats.avg} من ${totalMarks}، مما يعكس استيعاباً قوياً للمنهج وتفاعلاً متميزاً في التطبيقات.`
      : payload.stats.passRate >= 65
      ? `الأداء العام للمجموعة جيد (${payload.stats.passRate}% نسبة نجاح)، ويوصى بعقد مراجعة تطبيقية مركزة للطلاب دون درجة التميز لتعزيز المهارات العملية.`
      : `تظهر النتائج حاجة المجموعة لمراجعة تأسيسية شاملة في الوحدات الأخيرة قبل الانتقال للمرحلة التالية، مع تخصيص جلسة دعم للطلاب المتعثرين.`;

  const tableRowsHtml =
    rows.length === 0
      ? `<tr><td colspan="8" style="padding:24px;text-align:center;color:#64748B;font-weight:700;">لا توجد درجات مرصودة للعرض حتى الآن</td></tr>`
      : rows
          .map((r, idx) => {
            const pill = renderRatingPill(r.rating);
            const evalText = synthesizeStudentEvaluation({
              traineeName: r.traineeName,
              score: r.score,
              totalMarks,
              passingMarks,
              rating: r.rating,
              bonusMarks: r.bonusMarks,
              notes: r.notes,
              trainerEvaluation: r.trainerEvaluation,
              answerReview: r.answerReview
            });
            const scoreStr =
              r.score !== null && r.score !== undefined
                ? `${r.score} <span style="color:#64748B;font-weight:600;font-size:10px;">/ ${totalMarks}</span>`
                : '—';
            const rankBadge =
              r.rank === 1
                ? `<span style="display:inline-block;padding:2px 7px;border-radius:6px;background:#FEF3C7;color:#92400E;border:1px solid #F59E0B;font-weight:900;">#1 🥇</span>`
                : r.rank === 2
                ? `<span style="display:inline-block;padding:2px 7px;border-radius:6px;background:#F1F5F9;color:#334155;border:1px solid #CBD5E1;font-weight:900;">#2 🥈</span>`
                : r.rank === 3
                ? `<span style="display:inline-block;padding:2px 7px;border-radius:6px;background:#FFEDD5;color:#9A3412;border:1px solid #FDBA74;font-weight:900;">#3 🥉</span>`
                : r.rank
                ? `<span style="font-weight:800;color:#475569;">#${r.rank}</span>`
                : `<span style="color:#94A3B8;">${r.index ?? idx + 1}</span>`;

            return `
              <tr style="background:${idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC'};break-inside:avoid;">
                <td class="c-num">${r.index ?? idx + 1}</td>
                <td class="c-rank">${rankBadge}</td>
                <td class="c-code">${escapeHtml(r.traineeCode || '—')}</td>
                <td class="c-name">${escapeHtml(r.traineeName)}</td>
                <td class="c-score">${scoreStr}</td>
                <td class="c-pct">${r.percentage !== null && r.percentage !== undefined ? `${r.percentage}%` : '—'}</td>
                <td class="c-rate">
                  <span style="display:inline-block;padding:2px 8px;border-radius:6px;font-size:10.5px;font-weight:800;background:${pill.bg};color:${pill.color};border:1px solid ${pill.border};">
                    ${escapeHtml(r.rating || '—')}
                  </span>
                </td>
                <td class="c-eval">${escapeHtml(evalText)}</td>
              </tr>
            `;
          })
          .join('');

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>التقرير الرسمي لنتائج: ${escapeHtml(payload.examTitle)}</title>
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
        ${payload.logoUrl ? `<img src="${escapeHtml(payload.logoUrl)}" alt="Logo" class="logo-box" />` : ''}
        <div>
          <h1 class="center-name">${escapeHtml(centerTitle)}</h1>
          <p class="doc-subtitle">التقرير التنفيذي لنتائج الاختبار التقييمي وتوصيات الأداء</p>
        </div>
      </div>
      <div class="exam-badge-col">
        <div class="exam-title-tag">${escapeHtml(payload.examTitle)}</div>
        <div class="exam-date-line">تاريخ التقرير: ${escapeHtml(payload.examDate)}</div>
      </div>
    </div>

    <div class="meta-strip">
      <div class="meta-cell">
        <span>البرنامج / المادة</span>
        <strong>${escapeHtml(payload.courseName || '—')}</strong>
      </div>
      <div class="meta-cell">
        <span>المجموعة التدريبية</span>
        <strong>${escapeHtml(payload.groupName || '—')}</strong>
      </div>
      <div class="meta-cell">
        <span>المحاضر المشرف</span>
        <strong>${escapeHtml(payload.trainerName || 'المحاضر المشرف')}</strong>
      </div>
      <div class="meta-cell">
        <span>الدرجة العظمى / النجاح</span>
        <strong>${totalMarks} درجة (النجاح من ${passingMarks})</strong>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-lbl">إجمالي المختبرين</div>
        <div class="kpi-val">${payload.stats.graded} / ${payload.stats.total}</div>
      </div>
      <div class="kpi-card green">
        <div class="kpi-lbl">نسبة النجاح</div>
        <div class="kpi-val" style="color:#047857;">${payload.stats.passRate}% (${payload.stats.passed} ناجح)</div>
      </div>
      <div class="kpi-card blue">
        <div class="kpi-lbl">المتوسط العام</div>
        <div class="kpi-val" style="color:#1D4ED8;">${payload.stats.avg} / ${totalMarks}</div>
      </div>
      <div class="kpi-card gold">
        <div class="kpi-lbl">أعلى درجة محققة</div>
        <div class="kpi-val" style="color:#92400E;">${payload.stats.highest} / ${totalMarks}</div>
      </div>
    </div>

    <div class="insight-box">
      <div class="insight-title">ملخص الأداء الأكاديمي وتوصية المحاضر للمجموعة:</div>
      <div>${escapeHtml(cohortInsight)}</div>
      <div class="dist-row">
        <span>توزيع التقديرات:</span>
        <span>• ممتاز: ${excellentCount}</span>
        <span>• جيد جداً: ${veryGoodCount}</span>
        <span>• جيد / مقبول: ${goodOrPassCount}</span>
        <span>• يحتاج دعم إضافي: ${needsSupportCount}</span>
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
        ${tableRowsHtml}
      </tbody>
    </table>

    <div class="footer-sign">
      <div>
        <div style="font-weight:700;color:#475569;">المحاضر المشرف</div>
        <div style="font-weight:900;margin-top:3px;">${escapeHtml(payload.trainerName || 'المحاضر المشرف')}</div>
        <div class="sign-line"></div>
      </div>
      <div>
        <div style="font-weight:700;color:#475569;">الختم الأكاديمي المعتمد</div>
        <div style="font-size:10px;color:#64748B;margin-top:6px;">تقرير معتمد للنشر والمراجعة</div>
      </div>
      <div>
        <div style="font-weight:700;color:#475569;">إدارة المركز</div>
        <div style="font-weight:900;margin-top:3px;">${escapeHtml(centerTitle)}</div>
        <div class="sign-line"></div>
      </div>
    </div>

    <div class="print-footer-note">
      <span>وثيقة تقييم رسمية صادرة من ${escapeHtml(centerTitle)}</span>
      <span>تاريخ الطباعة: ${new Date().toLocaleDateString('ar-EG')}</span>
    </div>
  </div>
</body>
</html>`;
}

export function printExecutiveExamReport(payload: ExecutiveExamReportPayload) {
  printHtmlAsA4Iframe(buildExecutiveExamReportHtml(payload));
}

export function buildPassingRosterReportHtml(payload: ExecutiveExamReportPayload): string {
  const centerTitle = payload.centerName || 'مركز النجاح للتدريب والاستشارات';
  const totalMarks = Math.max(1, Number(payload.totalMarks) || 100);
  const passingMarks = Number(payload.passingMarks) || Math.ceil(totalMarks * 0.5);
  const rows = Array.isArray(payload.rows) ? payload.rows : [];

  const rowsHtml = rows
    .map((r, idx) => {
      const pill = renderRatingPill(r.rating);
      const evalText = synthesizeStudentEvaluation({
        traineeName: r.traineeName,
        score: r.score,
        totalMarks,
        passingMarks,
        rating: r.rating,
        bonusMarks: r.bonusMarks,
        notes: r.notes,
        trainerEvaluation: r.trainerEvaluation,
        answerReview: r.answerReview
      });
      const rankDisplay =
        r.rank === 1 ? '🥇 #1' : r.rank === 2 ? '🥈 #2' : r.rank === 3 ? '🥉 #3' : `#${r.rank || idx + 1}`;
      return `
        <tr style="background:${idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC'};break-inside:avoid;">
          <td style="text-align:center;font-weight:800;color:#475569;">${idx + 1}</td>
          <td style="text-align:center;font-weight:900;color:#92400E;">${rankDisplay}</td>
          <td style="font-family:'Courier New',monospace;font-weight:700;text-align:center;">${escapeHtml(r.traineeCode || '—')}</td>
          <td style="font-weight:900;color:#0F172A;">${escapeHtml(r.traineeName)}</td>
          <td style="text-align:center;font-weight:900;font-variant-numeric:tabular-nums;">${r.score ?? 0} / ${totalMarks}</td>
          <td style="text-align:center;font-weight:800;font-variant-numeric:tabular-nums;">${r.percentage ?? 0}%</td>
          <td style="text-align:center;">
            <span style="display:inline-block;padding:2px 8px;border-radius:6px;font-size:10.5px;font-weight:800;background:${pill.bg};color:${pill.color};border:1px solid ${pill.border};">
              ${escapeHtml(r.rating || 'ناجح')}
            </span>
          </td>
          <td style="font-size:10.5px;line-height:1.5;color:#1E293B;">${escapeHtml(evalText)}</td>
        </tr>
      `;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>كشف الناجحين وتقييم الطلاب — ${escapeHtml(payload.examTitle)}</title>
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
        ${payload.logoUrl ? `<img src="${escapeHtml(payload.logoUrl)}" alt="Logo" class="logo" />` : ''}
        <div>
          <h1>${escapeHtml(centerTitle)} — كشف الناجحين والتقييمات الفردية</h1>
          <p class="sub">${escapeHtml(payload.examTitle)}</p>
        </div>
      </div>
      <div style="text-align:left;font-size:11px;font-weight:700;color:#475569;">
        <div>عدد الناجحين: <strong style="color:#047857;font-size:14px;">${rows.length}</strong> طالب</div>
        <div>التاريخ: ${escapeHtml(payload.examDate)}</div>
      </div>
    </div>
    <div class="meta">
      <span>الدورة: <strong>${escapeHtml(payload.courseName)}</strong></span>
      <span>المجموعة: <strong>${escapeHtml(payload.groupName)}</strong></span>
      <span>المحاضر المشرف: <strong>${escapeHtml(payload.trainerName)}</strong></span>
      <span>الدرجة العظمى: <strong>${totalMarks}</strong> (النجاح من ${passingMarks})</span>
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
      <tbody>${rowsHtml}</tbody>
    </table>
    <div class="signs">
      <div>توقيع المحاضر المشرف: ${escapeHtml(payload.trainerName)}</div>
      <div>اعتماد إدارة ${escapeHtml(centerTitle)}</div>
    </div>
  </div>
</body>
</html>`;
}

export function printPassingRosterReport(payload: ExecutiveExamReportPayload) {
  printHtmlAsA4Iframe(buildPassingRosterReportHtml(payload));
}

export function buildHonorRollSelectionHtml(opts: {
  examTitle: string;
  courseName: string;
  groupName: string;
  trainerName: string;
  examDate: string;
  totalMarks: number;
  centerName?: string;
  logoUrl?: string;
  selectedStudents: Array<{ rank: number; name: string; code?: string; score: number; percentage: number; rating?: string }>;
}): string {
  const centerTitle = opts.centerName || 'مركز النجاح للتدريب والاستشارات';
  const cardsHtml = opts.selectedStudents
    .map((st) => {
      const medal = st.rank === 1 ? '🥇' : st.rank === 2 ? '🥈' : st.rank === 3 ? '🥉' : '🌟';
      return `
        <div class="honor-card" style="break-inside:avoid;">
          <div class="medal">${medal}</div>
          <div class="rank-lbl">المركز ${st.rank === 1 ? 'الأول' : st.rank === 2 ? 'الثاني' : st.rank === 3 ? 'الثالث' : `#${st.rank}`}</div>
          <div class="st-name">${escapeHtml(st.name)}</div>
          ${st.code ? `<div class="st-code">${escapeHtml(st.code)}</div>` : ''}
          <div class="st-score">${st.score} / ${opts.totalMarks} (${st.percentage}%)</div>
        </div>
      `;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>لوحة الشرف — ${escapeHtml(opts.examTitle)}</title>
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
      ${opts.logoUrl ? `<img src="${escapeHtml(opts.logoUrl)}" alt="Logo" />` : ''}
      <h1>لوحة شرف أوائل الاختبار</h1>
      <h2>${escapeHtml(opts.examTitle)}</h2>
      <p>${escapeHtml(centerTitle)} • ${escapeHtml(opts.courseName)}${opts.groupName ? ` • ${escapeHtml(opts.groupName)}` : ''}</p>
    </div>
    <div class="grid">${cardsHtml}</div>
    <div class="foot">
      <span>المحاضر المشرف: ${escapeHtml(opts.trainerName)}</span>
      <span>التاريخ: ${escapeHtml(opts.examDate)}</span>
    </div>
  </div>
</body>
</html>`;
}

export function printHonorRollSelection(opts: Parameters<typeof buildHonorRollSelectionHtml>[0]) {
  printHtmlAsA4Iframe(buildHonorRollSelectionHtml(opts));
}
