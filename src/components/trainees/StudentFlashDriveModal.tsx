import React, { useState } from 'react';
import JSZip from 'jszip';
import { HardDrive, FolderOutput, Lock, X, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { Trainee } from '../../types';

interface StudentFlashDriveModalProps {
  isOpen: boolean;
  onClose: () => void;
  trainee: Trainee | null;
  profileData: any;
  careNotes?: any[];
  courseName?: string;
  groupName?: string;
  onShowToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
}

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sanitizePathSegment(name: string): string {
  return (name || 'طالب')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 60);
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function normalizeUnlockCode(raw: string): string {
  return String(raw || '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .trim()
    .toUpperCase();
}

/**
 * Encrypts the confidential care vault HTML using PBKDF2 + AES-GCM (256-bit)
 * keyed by the student's code (uppercase trimmed). Admin vault stays separate.
 */
async function buildEncryptedVaultHtml(title: string, secretBodyHtml: string, studentCode: string): Promise<string> {
  const normalizedPwd = normalizeUnlockCode(studentCode);
  const enc = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(normalizedPwd), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );
  const cipherBuffer = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(secretBodyHtml));
  const payload = JSON.stringify({
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    data: bytesToBase64(new Uint8Array(cipherBuffer))
  });

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(title)}</title>
<style>
  body{font-family:Tahoma,Arial,sans-serif;background:#0f172a;color:#f8fafc;margin:0;padding:24px;min-height:100vh;display:flex;align-items:center;justify-content:center}
  .box{background:#1e293b;border:1px solid #334155;border-radius:16px;padding:24px;max-width:460px;width:100%;box-shadow:0 20px 45px rgba(0,0,0,.35)}
  h1{margin:0 0 8px;font-size:18px;color:#fbbf24}
  p{font-size:13px;color:#cbd5e1;line-height:1.6}
  input{width:100%;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid #475569;background:#0f172a;color:#fff;font-size:15px;margin:12px 0;text-align:center;letter-spacing:1px}
  button{width:100%;padding:12px;border-radius:10px;border:0;background:#10b981;color:#fff;font-weight:700;font-size:14px;cursor:pointer}
  button:hover{background:#059669}
  .err{color:#fb7185;font-size:12px;margin-top:8px;min-height:18px;text-align:center}
  #content{display:none;max-width:860px;width:100%;background:#fff;color:#0f172a;padding:24px;border-radius:16px;line-height:1.7}
  table{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px}
  th,td{border:1px solid #cbd5e1;padding:8px 10px;text-align:right}
  th{background:#f1f5f9}
  .note{background:#fffbeb;border:1px solid #fcd34d;border-radius:10px;padding:12px;margin-bottom:10px}
</style>
</head>
<body>
  <div class="box" id="lock">
    <h1>🔒 ${escapeHtml(title)}</h1>
    <p>أدخل كود الطالب لفتح الخزنة السرية والتقارير الخاصة.</p>
    <input id="pwd" type="password" placeholder="كود الطالب" />
    <button id="btn">فتح</button>
    <div class="err" id="err"></div>
  </div>
  <div id="content"></div>
<script>
const ENC = ${payload};
function b64(s){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;}
function norm(s){return String(s||'').replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).trim().toUpperCase();}
async function unlock(){
  const err=document.getElementById('err');
  err.textContent='';
  const pwd=norm(document.getElementById('pwd').value);
  if(!pwd){err.textContent='أدخل كود الطالب';return;}
  try{
    const mat=await crypto.subtle.importKey('raw',new TextEncoder().encode(pwd),'PBKDF2',false,['deriveKey']);
    const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b64(ENC.salt),iterations:120000,hash:'SHA-256'},mat,{name:'AES-GCM',length:256},false,['decrypt']);
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(ENC.iv)},key,b64(ENC.data));
    document.getElementById('content').innerHTML=new TextDecoder().decode(plain);
    document.getElementById('lock').style.display='none';
    document.getElementById('content').style.display='block';
  }catch(e){err.textContent='الكود غير صحيح';}
}
document.getElementById('btn').onclick=unlock;
document.getElementById('pwd').onkeydown=e=>{if(e.key==='Enter')unlock();};
</script>
</body>
</html>`;
}

function wrapPage(title: string, subtitle: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(title)}</title>
<style>
  body{font-family:Tahoma,Arial,sans-serif;background:#f8fafc;color:#0f172a;margin:0;padding:24px;line-height:1.7}
  .wrap{max-width:860px;margin:0 auto}
  header{background:#0f172a;color:#fff;padding:18px 22px;border-radius:14px;margin-bottom:18px}
  header h1{margin:0 0 4px;font-size:20px}
  header p{margin:0;font-size:12px;opacity:.85}
  .card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin-bottom:12px}
  table{width:100%;border-collapse:collapse;font-size:13px}
  th,td{border:1px solid #e2e8f0;padding:8px 10px;text-align:right}
  th{background:#f1f5f9;font-weight:700}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}
  .stat{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;text-align:center}
  .stat b{display:block;font-size:18px;color:#4f46e5}
  a.nav{display:inline-block;margin:6px 6px 0 0;padding:10px 16px;background:#4f46e5;color:#fff;border-radius:10px;text-decoration:none;font-size:13px;font-weight:700}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(subtitle)}</p>
  </header>
  ${bodyHtml}
</div>
</body>
</html>`;
}

function getCareCategoryLabel(cat?: string): string {
  if (cat === 'psychological') return 'نفسي وسلوكي';
  if (cat === 'social') return 'اجتماعي / ولي الأمر';
  if (cat === 'academic_support') return 'دعم تعليمي';
  if (cat === 'exam_analysis') return 'تحليل الأداء';
  return 'مرشد طلابي';
}

async function buildStudentBundle(
  trainee: Trainee,
  profileData: any,
  careNotesProp: any[],
  courseName: string,
  groupName: string
): Promise<{ rootFolder: string; files: Array<{ folder: string; name: string; content: string }> }> {
  const safeName = sanitizePathSegment(trainee.fullName || 'طالب');
  const safeCode = sanitizePathSegment(trainee.code || trainee.id || '000');
  const rootFolder = `${safeName}_${safeCode}`;
  const nowStr = new Date().toLocaleString('ar-EG');
  const subtitle = `الكود: ${trainee.code || '-'} | الدورة: ${courseName || '-'} | المجموعة: ${groupName || '-'} | ${nowStr}`;

  const attendance: any[] = Array.isArray(profileData?.attendance) ? profileData.attendance : [];
  const points: any[] = Array.isArray(profileData?.points) ? profileData.points : [];
  const payments: any[] = Array.isArray(profileData?.payments) ? profileData.payments : [];
  const certificates: any[] = Array.isArray(profileData?.certificates) ? profileData.certificates : [];
  const badges: any[] = Array.isArray(profileData?.badges) ? profileData.badges : [];
  const evaluations: any[] = Array.isArray(profileData?.evaluations) ? profileData.evaluations : [];
  const examResults: any[] = Array.isArray(profileData?.examResults)
    ? profileData.examResults
    : (Array.isArray(profileData?.exams) ? profileData.exams : []);
  const careNotes: any[] =
    Array.isArray(careNotesProp) && careNotesProp.length > 0
      ? careNotesProp
      : Array.isArray((trainee as any)?.careNotes)
      ? (trainee as any).careNotes
      : [];

  const presentCount = attendance.filter((a) => a?.status === 'present').length;
  const totalPts = Number(trainee.totalPoints ?? (trainee as any).points ?? 0);
  const feeAmount = Number(trainee.feeAmount || 0);
  const discountAmount = Number((trainee as any).discountAmount || 0);
  const paidAmount = Number(trainee.paidAmount || 0);
  const remaining = Math.max(0, feeAmount - discountAmount - paidAmount);

  // 1. Grades & Evaluations
  const evalRows = evaluations.length
    ? evaluations
        .map(
          (ev) => `<tr><td>${escapeHtml(ev.date || ev.createdAt || '')}</td><td>${escapeHtml(ev.title || ev.criteria || 'تقييم')}</td><td>${escapeHtml(ev.score ?? ev.rating ?? '-')}</td><td>${escapeHtml(ev.notes || ev.comment || '')}</td></tr>`
        )
        .join('')
    : '<tr><td colspan="4">لا توجد تقييمات مسجلة بعد.</td></tr>';
  const gradesHtml = wrapPage(
    `التقييم والدرجات — ${trainee.fullName}`,
    subtitle,
    `<div class="card grid">
      <div class="stat"><span>إجمالي النقاط</span><b>${totalPts}</b></div>
      <div class="stat"><span>أيام الحضور</span><b>${presentCount} / ${attendance.length}</b></div>
      <div class="stat"><span>الاختبارات</span><b>${examResults.length}</b></div>
      <div class="stat"><span>الشهادات والأوسمة</span><b>${certificates.length + badges.length}</b></div>
    </div>
    <div class="card"><h3>سجل التقييمات</h3><table><tr><th>التاريخ</th><th>البند</th><th>الدرجة</th><th>ملاحظات</th></tr>${evalRows}</table></div>`
  );

  // 2. Attendance & Points
  const attRows = attendance.length
    ? attendance
        .map(
          (a) => `<tr><td>${escapeHtml(a.date || '')}</td><td>${escapeHtml(a.status === 'present' ? 'حاضر' : a.status === 'absent' ? 'غائب' : a.status === 'late' ? 'متأخر' : a.status === 'excused' ? 'بعذر' : a.status || '')}</td><td>${escapeHtml(a.notes || '')}</td></tr>`
        )
        .join('')
    : '<tr><td colspan="3">لا توجد سجلات حضور مسجلة.</td></tr>';
  const ptsRows = points.length
    ? points
        .map(
          (p) => `<tr><td>${escapeHtml(String(p.createdAt || p.date || '').slice(0, 10))}</td><td>${escapeHtml(p.reason || p.note || 'نقاط تحفيزية')}</td><td>${escapeHtml(p.amount ?? p.points ?? 0)}</td></tr>`
        )
        .join('')
    : '<tr><td colspan="3">لا توجد حركات نقاط مسجلة.</td></tr>';
  const attHtml = wrapPage(
    `الحضور والنقاط — ${trainee.fullName}`,
    subtitle,
    `<div class="card"><h3>سجل الحضور والغياب</h3><table><tr><th>التاريخ</th><th>الحالة</th><th>ملاحظات</th></tr>${attRows}</table></div>
    <div class="card"><h3>سجل النقاط (${totalPts})</h3><table><tr><th>التاريخ</th><th>السبب</th><th>النقاط</th></tr>${ptsRows}</table></div>`
  );

  // 3. Exams
  const examRows = examResults.length
    ? examResults
        .map(
          (ex) => `<tr><td>${escapeHtml(ex.title || ex.examTitle || 'اختبار')}</td><td>${escapeHtml(ex.score ?? '-')} / ${escapeHtml(ex.totalMarks ?? 100)}</td><td>${escapeHtml(String(ex.submittedAt || ex.date || '').slice(0, 10))}</td></tr>`
        )
        .join('')
    : '<tr><td colspan="3">لا توجد نتائج اختبارات مسجلة.</td></tr>';
  const examsHtml = wrapPage(
    `الاختبارات — ${trainee.fullName}`,
    subtitle,
    `<div class="card"><h3>نتائج الاختبارات</h3><table><tr><th>الاختبار</th><th>الدرجة</th><th>التاريخ</th></tr>${examRows}</table></div>`
  );

  // 4. Certificates & Badges
  const certRows = certificates.length
    ? certificates
        .map(
          (c) => `<tr><td>${escapeHtml(c.title || c.courseName || 'شهادة')}</td><td>${escapeHtml(c.code || c.certificateNumber || c.id || '')}</td><td>${escapeHtml(String(c.issueDate || c.createdAt || '').slice(0, 10))}</td></tr>`
        )
        .join('')
    : '<tr><td colspan="3">لا توجد شهادات صادرة بعد.</td></tr>';
  const badgeRows = badges.length
    ? badges
        .map(
          (b) => `<tr><td>${escapeHtml(b.title || b.name || 'وسام')}</td><td>${escapeHtml(b.description || b.reason || '')}</td></tr>`
        )
        .join('')
    : '<tr><td colspan="2">لا توجد أوسمة مسجلة بعد.</td></tr>';
  const certsHtml = wrapPage(
    `الشهادات والأوسمة — ${trainee.fullName}`,
    subtitle,
    `<div class="card"><h3>الشهادات</h3><table><tr><th>العنوان</th><th>الرقم</th><th>التاريخ</th></tr>${certRows}</table></div>
    <div class="card"><h3>الأوسمة</h3><table><tr><th>الوسام</th><th>الوصف</th></tr>${badgeRows}</table></div>`
  );

  // 5. Confidential Care Vault (Encrypted automatically with student's code)
  const careNotesHtml = careNotes.length
    ? careNotes
        .map(
          (cn: any) => `<div class="note">
            <div style="font-size:11px;color:#92400e;font-weight:700;margin-bottom:4px">
              ${escapeHtml(getCareCategoryLabel(cn.category))}
              ${cn.createdAt ? ` · ${escapeHtml(new Date(cn.createdAt).toLocaleDateString('ar-EG'))}` : ''}
              ${cn.author ? ` · ${escapeHtml(cn.author)}` : ''}
            </div>
            <div style="font-size:13px;white-space:pre-line">${escapeHtml(cn.text || cn.note || '')}</div>
          </div>`
        )
        .join('')
    : '<p>لا توجد تقارير نفسية أو اجتماعية مسجلة حالياً.</p>';

  const payRows = payments.length
    ? payments
        .map(
          (p) => `<tr><td>${escapeHtml(String(p.date || p.createdAt || '').slice(0, 10))}</td><td>${escapeHtml(p.receiptNumber || p.id || '')}</td><td>${escapeHtml(p.amount || 0)} ج.م</td><td>${escapeHtml(p.notes || p.monthKey || '')}</td></tr>`
        )
        .join('')
    : '<tr><td colspan="4">لا توجد دفعات مسجلة.</td></tr>';

  const secretInner = `
    <h2 style="margin-top:0">الخزنة السرية — ${escapeHtml(trainee.fullName)}</h2>
    <p>${escapeHtml(subtitle)}</p>
    <hr/>
    <h3>التقارير النفسية والاجتماعية والإرشادية</h3>
    ${careNotesHtml}
    <h3>البيانات الشخصية</h3>
    <ul>
      <li>الهاتف: ${escapeHtml(trainee.phone || '-')}</li>
      <li>هاتف ولي الأمر: ${escapeHtml(trainee.parentPhone || '-')}</li>
      <li>الرقم القومي: ${escapeHtml((trainee as any).nationalId || '-')}</li>
      <li>العنوان: ${escapeHtml((trainee as any).address || '-')}</li>
    </ul>
    <h3>الملخص المالي</h3>
    <p>الرسوم: <b>${feeAmount} ج.م</b> | الخصم: <b>${discountAmount} ج.م</b> | المدفوع: <b>${paidAmount} ج.م</b> | المتبقي: <b>${remaining} ج.م</b></p>
    <table>
      <tr><th>التاريخ</th><th>رقم الإيصال</th><th>المبلغ</th><th>بيان</th></tr>
      ${payRows}
    </table>`;

  const unlockKey = String(trainee.code || trainee.id || '').trim();
  const vaultHtml = await buildEncryptedVaultHtml(`الخزنة السرية — ${trainee.fullName}`, secretInner, unlockKey);

  // Offline Index
  const indexHtml = wrapPage(
    `ملف الطالب — ${trainee.fullName}`,
    subtitle,
    `<div class="card">
      <a class="nav" href="01_التقييم_والدرجات/الدرجات_والتقييم.html">التقييم والدرجات</a>
      <a class="nav" href="02_الحضور_والنقاط/الحضور_والنقاط.html">الحضور والنقاط</a>
      <a class="nav" href="03_الاختبارات/نتائج_الاختبارات.html">الاختبارات</a>
      <a class="nav" href="04_الشهادات/الشهادات_والأوسمة.html">الشهادات والأوسمة</a>
      <a class="nav" href="05_الخزنة_السرية/السجل_السري.html" style="background:#0f172a">الخزنة السرية 🔒</a>
    </div>`
  );

  return {
    rootFolder,
    files: [
      { folder: '', name: 'اقرأني.html', content: indexHtml },
      { folder: '01_التقييم_والدرجات', name: 'الدرجات_والتقييم.html', content: gradesHtml },
      { folder: '02_الحضور_والنقاط', name: 'الحضور_والنقاط.html', content: attHtml },
      { folder: '03_الاختبارات', name: 'نتائج_الاختبارات.html', content: examsHtml },
      { folder: '04_الشهادات', name: 'الشهادات_والأوسمة.html', content: certsHtml },
      { folder: '05_الخزنة_السرية', name: 'السجل_السري.html', content: vaultHtml }
    ]
  };
}

export const StudentFlashDriveModal: React.FC<StudentFlashDriveModalProps> = ({
  isOpen,
  onClose,
  trainee,
  profileData,
  careNotes = [],
  courseName = '',
  groupName = '',
  onShowToast
}) => {
  const [isExporting, setIsExporting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen || !trainee) return null;

  const supportsFolderPicker = typeof window !== 'undefined' && 'showDirectoryPicker' in window;
  const studentCodeDisplay = String(trainee.code || trainee.id || '').trim();

  const handleExportToFlashDrive = async () => {
    setStatusMsg(null);
    setIsExporting(true);
    try {
      const bundle = await buildStudentBundle(trainee, profileData, careNotes, courseName, groupName);

      if (supportsFolderPicker) {
        const rootHandle = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
        const studentDir = await rootHandle.getDirectoryHandle(bundle.rootFolder, { create: true });

        for (const f of bundle.files) {
          const targetDir = f.folder ? await studentDir.getDirectoryHandle(f.folder, { create: true }) : studentDir;
          const fileHandle = await targetDir.getFileHandle(f.name, { create: true });
          const writable = await fileHandle.createWritable();
          await writable.write(f.content);
          await writable.close();
        }

        const msg = `تم حفظ المجلد مفتوحاً: ${bundle.rootFolder}`;
        setStatusMsg({ type: 'success', text: msg });
        onShowToast?.(msg, 'success');
      } else {
        // Fallback only for browsers without direct folder API (e.g. mobile Safari)
        const zip = new JSZip();
        const root = zip.folder(bundle.rootFolder)!;
        for (const f of bundle.files) {
          const target = f.folder ? root.folder(f.folder)! : root;
          target.file(f.name, f.content);
        }
        const blob = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${bundle.rootFolder}.zip`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);

        const msg = `تم تنزيل ${bundle.rootFolder}.zip`;
        setStatusMsg({ type: 'success', text: msg });
        onShowToast?.(msg, 'success');
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setStatusMsg({ type: 'error', text: 'تعذر الحفظ على المجلد المختار.' });
      }
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-sm shadow-2xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">فلاشة الطالب</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[210px]">
                {trainee.fullName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="text-xs text-slate-700 dark:text-slate-300 space-y-2">
          <p className="text-[12px] leading-relaxed">
            سيتم حفظ مجلد مفتوح باسم الطالب يحتوي على الدرجات، الحضور، الاختبارات، الشهادات، والخزنة السرية.
          </p>
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-[11px]">
            <span className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
              <Lock className="w-3.5 h-3.5" />
              <span>مفتاح الخزنة السرية</span>
            </span>
            <span className="font-mono font-black text-slate-900 dark:text-white">{studentCodeDisplay}</span>
          </div>
        </div>

        {statusMsg && (
          <div
            className={`p-2.5 rounded-xl text-xs font-bold flex items-center gap-2 border ${
              statusMsg.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-700 text-rose-800 dark:text-rose-300'
            }`}
          >
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        <button
          type="button"
          disabled={isExporting}
          onClick={handleExportToFlashDrive}
          className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-black text-xs flex items-center justify-center gap-2 cursor-pointer"
        >
          {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FolderOutput className="w-4 h-4" />}
          <span>{supportsFolderPicker ? 'حفظ بالفلاشة' : 'تنزيل الملف'}</span>
        </button>
      </div>
    </div>
  );
};
