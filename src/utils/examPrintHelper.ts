import { ExamQuestion } from '../types';
import { Grade4BankQuestion, StandardizedModelExamPreset, buildGrade4StandardizedModelExam } from '../data/grade4IctTerm1';
import { printHtmlAsA4Iframe } from './bookletPrintHelper';

export interface FourSectionExamData {
  title: string;
  gradeLabel: string;
  totalMarks: number;
  durationMinutes: number;
  logoUrl?: string;
  centerName?: string;
  studentName?: string;
  includeAnswerKey?: boolean;
  choose: Array<{ questionText: string; options: string[]; correctAnswer: string }>;
  trueFalse: Array<{ questionText: string; correctAnswer: string }>;
  complete: Array<{ questionText: string; correctAnswer: string }>;
  answer: Array<{ questionText: string; correctAnswer: string }>;
}

const escapeHtml = (str: string) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function resolvePaperExamGradeLabel(raw?: string): string {
  const s = String(raw || '')
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
  if (/sec\s*3|s3|ثالث\s*ثانوي|تالته\s*ثانوي/.test(s)) return 'Sec 3';
  if (/sec\s*2|s2|ثاني\s*ثانوي|تاني\s*ثانوي|بكالوريا|بكلوريا/.test(s)) return 'Sec 2';
  if (/sec\s*1|s1|اول\s*ثانوي|اولي\s*ثانوي/.test(s)) return 'Sec 1';
  if (/prep\s*3|p3|ثالث\s*اعدادي|ثالثه\s*اعدادي|تالته\s*اعدادي|3\s*اعدادي/.test(s)) return 'Prep 3';
  if (/prep\s*2|p2|ثاني\s*اعدادي|ثانيه\s*اعدادي|تاني\s*اعدادي|2\s*اعدادي/.test(s)) return 'Prep 2';
  if (/prep\s*1|p1|اول\s*اعدادي|اولي\s*اعدادي|1\s*اعدادي/.test(s)) return 'Prep 1';
  if (/6|سادس|ict\s*6/.test(s)) return '6';
  if (/5|خامس|ict\s*5/.test(s)) return '5';
  if (/4|رابع|ict\s*4/.test(s)) return '4';
  return raw?.trim() || '4';
}

export function mapQuestionsToFourSections(
  title: string,
  gradeLabel: string,
  questions: Array<Partial<ExamQuestion> & { type?: string; question?: string }>,
  opts?: { totalMarks?: number; durationMinutes?: number; logoUrl?: string; centerName?: string; includeAnswerKey?: boolean }
): FourSectionExamData {
  const choose: FourSectionExamData['choose'] = [];
  const trueFalse: FourSectionExamData['trueFalse'] = [];
  const complete: FourSectionExamData['complete'] = [];
  const answer: FourSectionExamData['answer'] = [];

  for (const raw of questions) {
    const qText = raw.questionText || raw.question || '';
    const qType = (raw.questionType || raw.type || 'mcq').toLowerCase();
    const rawOpts = Array.isArray(raw.options) ? raw.options : [];
    const ansText =
      typeof raw.correctAnswer === 'number' && rawOpts[raw.correctAnswer]
        ? rawOpts[raw.correctAnswer]
        : String(raw.correctAnswer || '');

    if (qType === 'true_false') {
      trueFalse.push({ questionText: qText, correctAnswer: ansText });
    } else if (qType === 'fill_blanks' || qType === 'complete') {
      complete.push({ questionText: qText, correctAnswer: ansText });
    } else if (qType === 'short_answer' || qType === 'essay' || qType === 'coding' || qType === 'code_practical') {
      answer.push({ questionText: qText, correctAnswer: ansText });
    } else {
      choose.push({
        questionText: qText,
        options: rawOpts.length > 0 ? rawOpts : ['Option A', 'Option B', 'Option C'],
        correctAnswer: ansText
      });
    }
  }

  return {
    title,
    gradeLabel,
    totalMarks: opts?.totalMarks || 30,
    durationMinutes: opts?.durationMinutes || 15,
    logoUrl: opts?.logoUrl,
    centerName: opts?.centerName,
    includeAnswerKey: opts?.includeAnswerKey,
    choose,
    trueFalse,
    complete,
    answer
  };
}

export function buildFourSectionPresetData(
  variant: 'model1' | 'model2',
  mode: '16q_15m' | '15q_10m',
  extras?: { logoUrl?: string; centerName?: string; includeAnswerKey?: boolean; studentName?: string }
): FourSectionExamData {
  const preset: StandardizedModelExamPreset = buildGrade4StandardizedModelExam(variant, mode);
  const mapList = (list: Grade4BankQuestion[]) =>
    list.map((q) => ({
      questionText: q.questionText,
      options: q.options || [],
      correctAnswer: q.correctAnswer
    }));

  return {
    title: preset.titleEn,
    gradeLabel: preset.gradeLabel,
    totalMarks: preset.totalMarks,
    durationMinutes: preset.durationMinutes,
    logoUrl: extras?.logoUrl,
    centerName: extras?.centerName,
    studentName: extras?.studentName,
    includeAnswerKey: extras?.includeAnswerKey,
    choose: mapList(preset.choose),
    trueFalse: mapList(preset.trueFalse),
    complete: mapList(preset.complete),
    answer: mapList(preset.answer)
  };
}

export function buildStandardizedPaperExamHtml(data: FourSectionExamData): string {
  const logoHtml = data.logoUrl
    ? `<img src="${escapeHtml(data.logoUrl)}" alt="Center Logo" style="width:58px;height:58px;object-fit:contain;" />`
    : `<svg width="56" height="56" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">
        <circle cx="30" cy="30" r="27" fill="#fff" stroke="#1e3a8a" stroke-width="2.5"/>
        <circle cx="30" cy="30" r="21" fill="#eff6ff" stroke="#d97706" stroke-width="1.5"/>
        <text x="30" y="34" text-anchor="middle" fill="#1e3a8a" font-size="13" font-weight="bold" font-family="Arial">NGAH</text>
      </svg>`;

  const dialTicks = Array.from({ length: 12 }, (_, idx) => {
    const angle = (idx * 30 * Math.PI) / 180;
    const x1 = (58 + 43 * Math.sin(angle)).toFixed(1);
    const y1 = (24 - 18.5 * Math.cos(angle)).toFixed(1);
    const x2 = (58 + 48 * Math.sin(angle)).toFixed(1);
    const y2 = (24 - 20.5 * Math.cos(angle)).toFixed(1);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1e293b" stroke-width="${idx % 3 === 0 ? '1.6' : '1'}" />`;
  }).join('');

  const clockSvg = `
    <div style="display:flex;flex-direction:column;align-items:center;margin:4px 0 8px;">
      <div style="position:relative;display:inline-flex;align-items:center;justify-content:center;width:116px;height:48px;">
        <svg width="116" height="48" viewBox="0 0 116 48" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="58" cy="24" rx="50" ry="21.5" fill="#ffffff" stroke="#0f172a" stroke-width="1.4"/>
          <ellipse cx="58" cy="24" rx="46" ry="19" fill="none" stroke="#475569" stroke-width="0.9" stroke-dasharray="2.5,2.2"/>
          ${dialTicks}
          <text x="58" y="11" text-anchor="middle" fill="#0f172a" font-size="6.5" font-weight="bold" font-family="Georgia, serif">XII</text>
          <text x="99" y="26.5" text-anchor="middle" fill="#0f172a" font-size="6.5" font-weight="bold" font-family="Georgia, serif">III</text>
          <text x="58" y="40.5" text-anchor="middle" fill="#0f172a" font-size="6.5" font-weight="bold" font-family="Georgia, serif">VI</text>
          <text x="17" y="26.5" text-anchor="middle" fill="#0f172a" font-size="6.5" font-weight="bold" font-family="Georgia, serif">IX</text>
          <line x1="58" y1="24" x2="36" y2="17" stroke="#1e293b" stroke-width="1.7" stroke-linecap="round"/>
          <line x1="58" y1="24" x2="80" y2="16" stroke="#1e293b" stroke-width="1.3" stroke-linecap="round"/>
          <circle cx="58" cy="24" r="2" fill="#0f172a"/>
        </svg>
        <span style="position:absolute;font-size:15px;font-weight:900;color:#dc2626;letter-spacing:0.4px;text-shadow:0 0 4px #ffffff, 0 0 4px #ffffff, 0 0 6px #ffffff;">${data.durationMinutes} M</span>
      </div>
    </div>
  `;

  const chooseRows = data.choose
    .map((q, idx) => {
      const cols = Math.max(3, Math.min(4, q.options.length || 3));
      const tds = (q.options.slice(0, cols)).map(
        (opt) => `<td class="opt-cell">${escapeHtml(opt)}</td>`
      );
      return `
        <tr>
          <td class="letter-cell ${idx % 2 === 0 ? 'bg-purple' : 'bg-amber'}">${LETTERS[idx] || idx + 1}</td>
          <td colspan="${cols}" class="q-cell">${escapeHtml(q.questionText)}</td>
        </tr>
        <tr>
          <td class="empty-stub"></td>
          ${tds.join('')}
        </tr>
      `;
    })
    .join('');

  const tfRows = data.trueFalse
    .map(
      (q, idx) => `
      <tr>
        <td class="letter-cell bg-blue">${LETTERS[idx] || idx + 1}</td>
        <td class="q-cell">${escapeHtml(q.questionText)}</td>
        <td class="box-cell"></td>
      </tr>`
    )
    .join('');

  const compRows = data.complete
    .map(
      (q, idx) => `
      <tr>
        <td class="letter-cell bg-green">${LETTERS[idx] || idx + 1}</td>
        <td class="q-cell">${escapeHtml(q.questionText)}</td>
        <td class="box-cell wide"></td>
      </tr>`
    )
    .join('');

  const ansRows = data.answer
    .map(
      (q, idx) => `
      <div class="ans-item">
        <div class="ans-q"><strong>${LETTERS[idx] || idx + 1})</strong> ${escapeHtml(q.questionText)}</div>
        <div class="ans-line"></div>
      </div>`
    )
    .join('');

  const answerKeyPage = data.includeAnswerKey
    ? `
    <div class="page-break"></div>
    <div class="key-header">
      <h2>Official Model Answer Key — ${escapeHtml(data.title)}</h2>
      <p>${escapeHtml(data.centerName || 'مركز النجاح للتدريب والاستشارات')}</p>
    </div>
    ${
      data.choose.length > 0
        ? `<h3>1- Choose the correct answer</h3><ul>${data.choose
            .map((q, i) => `<li><strong>${LETTERS[i]}:</strong> ${escapeHtml(q.correctAnswer)}</li>`)
            .join('')}</ul>`
        : ''
    }
    ${
      data.trueFalse.length > 0
        ? `<h3>2- True (✔) or False (✖)</h3><ul>${data.trueFalse
            .map((q, i) => `<li><strong>${LETTERS[i]}:</strong> ${escapeHtml(q.correctAnswer)}</li>`)
            .join('')}</ul>`
        : ''
    }
    ${
      data.complete.length > 0
        ? `<h3>3- Read and complete</h3><ul>${data.complete
            .map((q, i) => `<li><strong>${LETTERS[i]}:</strong> ${escapeHtml(q.correctAnswer)}</li>`)
            .join('')}</ul>`
        : ''
    }
    ${
      data.answer.length > 0
        ? `<h3>4- Answer the following questions</h3><ul>${data.answer
            .map((q, i) => `<li><strong>${LETTERS[i]}:</strong> ${escapeHtml(q.correctAnswer)}</li>`)
            .join('')}</ul>`
        : ''
    }
  `
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(data.title)}</title>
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
    ${logoHtml}
    <table class="info-table">
      <tr>
        <td class="lbl-blue">Name</td>
        <td class="val-cell">${data.studentName ? escapeHtml(data.studentName) : ''}</td>
        <td class="mark-box" rowspan="2">
          <div class="mark-earned-box"></div>
          <div class="mark-bottom">
            <span class="mark-label">Mark</span>
            <span class="mark-score">${data.totalMarks}</span>
          </div>
        </td>
      </tr>
      <tr>
        <td class="lbl-gold">Grade</td>
        <td class="val-cell" style="text-align:center;">${escapeHtml(data.gradeLabel)}</td>
      </tr>
    </table>
    ${logoHtml}
  </div>

  ${clockSvg}

  ${
    data.choose.length > 0
      ? `
    <div class="sec-title">1- Choose the correct answer :-</div>
    <table class="q-table">${chooseRows}</table>
  `
      : ''
  }

  ${
    data.trueFalse.length > 0
      ? `
    <div class="sec-title">2- Put (&check;) in front of correct sentence and (&times;) in front of wrong one :-</div>
    <table class="q-table">${tfRows}</table>
  `
      : ''
  }

  ${
    data.complete.length > 0
      ? `
    <div class="sec-title">3- Read and complete :-</div>
    <table class="q-table">${compRows}</table>
  `
      : ''
  }

  ${
    data.answer.length > 0
      ? `
    <div class="sec-title">4- Answer the following question :-</div>
    ${ansRows}
  `
      : ''
  }

  ${answerKeyPage}
</body>
</html>`;
}

export function printStandardizedPaperExam(data: FourSectionExamData) {
  printHtmlAsA4Iframe(buildStandardizedPaperExamHtml(data));
}
