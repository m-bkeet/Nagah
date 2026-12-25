import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  HardDrive,
  FolderOutput,
  Download,
  Lock,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  FileText,
  Usb
} from 'lucide-react';
import { Trainee } from '../../types';
import {
  DetectedUsbDrive,
  clearRememberedUsbHandle,
  detectConnectedUsbDrives,
  downloadWindowsUsbBridgeLauncher,
  formatBytesCompact,
  saveRememberedUsbHandle,
  writeBundleToDetectedDrive,
  writeBundleToDirectoryHandle
} from '../../utils/usbDriveHelper';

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
): Promise<{ rootFolder: string; files: Array<{ folder: string; name: string; content: string }>; singleOpenHtml: string }> {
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

  const evalRows = evaluations.length
    ? evaluations
        .map(
          (ev) => `<tr><td>${escapeHtml(ev.date || ev.createdAt || '')}</td><td>${escapeHtml(ev.title || ev.criteria || 'تقييم')}</td><td>${escapeHtml(ev.score ?? ev.rating ?? '-')}</td><td>${escapeHtml(ev.notes || ev.comment || '')}</td></tr>`
        )
        .join('')
    : '<tr><td colspan="4">لا توجد تقييمات مسجلة بعد.</td></tr>';
  const gradesBody = `<div class="card grid">
      <div class="stat"><span>إجمالي النقاط</span><b>${totalPts}</b></div>
      <div class="stat"><span>أيام الحضور</span><b>${presentCount} / ${attendance.length}</b></div>
      <div class="stat"><span>الاختبارات</span><b>${examResults.length}</b></div>
      <div class="stat"><span>الشهادات والأوسمة</span><b>${certificates.length + badges.length}</b></div>
    </div>
    <div class="card"><h3>سجل التقييمات</h3><table><tr><th>التاريخ</th><th>البند</th><th>الدرجة</th><th>ملاحظات</th></tr>${evalRows}</table></div>`;
  const gradesHtml = wrapPage(`التقييم والدرجات — ${trainee.fullName}`, subtitle, gradesBody);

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
  const attBody = `<div class="card"><h3>سجل الحضور والغياب</h3><table><tr><th>التاريخ</th><th>الحالة</th><th>ملاحظات</th></tr>${attRows}</table></div>
    <div class="card"><h3>سجل النقاط (${totalPts})</h3><table><tr><th>التاريخ</th><th>السبب</th><th>النقاط</th></tr>${ptsRows}</table></div>`;
  const attHtml = wrapPage(`الحضور والنقاط — ${trainee.fullName}`, subtitle, attBody);

  const examRows = examResults.length
    ? examResults
        .map(
          (ex) => `<tr><td>${escapeHtml(ex.title || ex.examTitle || 'اختبار')}</td><td>${escapeHtml(ex.score ?? '-')} / ${escapeHtml(ex.totalMarks ?? 100)}</td><td>${escapeHtml(String(ex.submittedAt || ex.date || '').slice(0, 10))}</td></tr>`
        )
        .join('')
    : '<tr><td colspan="3">لا توجد نتائج اختبارات مسجلة.</td></tr>';
  const examsBody = `<div class="card"><h3>نتائج الاختبارات</h3><table><tr><th>الاختبار</th><th>الدرجة</th><th>التاريخ</th></tr>${examRows}</table></div>`;
  const examsHtml = wrapPage(`الاختبارات — ${trainee.fullName}`, subtitle, examsBody);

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
  const certsBody = `<div class="card"><h3>الشهادات</h3><table><tr><th>العنوان</th><th>الرقم</th><th>التاريخ</th></tr>${certRows}</table></div>
    <div class="card"><h3>الأوسمة</h3><table><tr><th>الوسام</th><th>الوصف</th></tr>${badgeRows}</table></div>`;
  const certsHtml = wrapPage(`الشهادات والأوسمة — ${trainee.fullName}`, subtitle, certsBody);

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

  // Full standalone UNZIPPED HTML dossier (opens instantly without extracting anything!)
  const singleOpenHtml = wrapPage(
    `ملف المتدرب الكامل — ${trainee.fullName}`,
    subtitle,
    `${gradesBody}${attBody}${examsBody}${certsBody}
    <div class="card"><h3>البيانات الأساسية والرسوم</h3>
      <p>الهاتف: <b>${escapeHtml(trainee.phone || '-')}</b> | ولي الأمر: <b>${escapeHtml(trainee.parentPhone || '-')}</b></p>
      <p>الرسوم: <b>${feeAmount} ج.م</b> | الخصم: <b>${discountAmount} ج.م</b> | المدفوع: <b>${paidAmount} ج.م</b> | المتبقي: <b>${remaining} ج.م</b></p>
    </div>`
  );

  return {
    rootFolder,
    singleOpenHtml,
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
  const [isScanning, setIsScanning] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [drives, setDrives] = useState<DetectedUsbDrive[]>([]);
  const [selectedDriveId, setSelectedDriveId] = useState<string>('');
  const [rememberedHandle, setRememberedHandle] = useState<any | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const supportsDirectoryPicker =
    typeof window !== 'undefined' && typeof (window as any).showDirectoryPicker === 'function';

  const scanUsbDrives = async () => {
    setIsScanning(true);
    setStatusMsg(null);
    try {
      const result = await detectConnectedUsbDrives();
      setDrives(result.drives);
      setRememberedHandle(result.rememberedHandle);
      if (result.drives.length > 0) {
        setSelectedDriveId((prev) =>
          result.drives.some((d) => d.id === prev) ? prev : result.drives[0].id
        );
      } else {
        setSelectedDriveId('');
      }
    } finally {
      setIsScanning(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    scanUsbDrives();
  }, [isOpen]);

  if (!isOpen || !trainee) return null;

  const studentCodeDisplay = String(trainee.code || trainee.id || '').trim();
  const activeDrive = drives.find((d) => d.id === selectedDriveId) || drives[0] || null;

  const handleSaveDirectToDetectedDrive = async () => {
    if (!activeDrive) return;
    setStatusMsg(null);
    setIsExporting(true);
    try {
      const bundle = await buildStudentBundle(trainee, profileData, careNotes, courseName, groupName);
      const res = await writeBundleToDetectedDrive(activeDrive, bundle.rootFolder, bundle.files);
      if (!res.success) {
        setStatusMsg({ type: 'error', text: res.error || 'تعذر الحفظ على الفلاشة.' });
        return;
      }
      const msg = `تم حفظ مجلد الطالب مفتوحاً مباشرة على ${res.driveLabel}: ${bundle.rootFolder}`;
      setStatusMsg({ type: 'success', text: msg });
      onShowToast?.(msg, 'success');
    } catch {
      setStatusMsg({ type: 'error', text: 'حدث خطأ أثناء الحفظ على الفلاشة.' });
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveToRememberedFolder = async () => {
    if (!rememberedHandle) return;
    setStatusMsg(null);
    setIsExporting(true);
    try {
      const bundle = await buildStudentBundle(trainee, profileData, careNotes, courseName, groupName);
      const savedPath = await writeBundleToDirectoryHandle(rememberedHandle, bundle.rootFolder, bundle.files);
      const msg = `تم حفظ المجلد مفكوكاً مباشرة داخل: ${savedPath}`;
      setStatusMsg({ type: 'success', text: msg });
      onShowToast?.(msg, 'success');
    } catch (err: any) {
      await clearRememberedUsbHandle();
      setRememberedHandle(null);
      setStatusMsg({ type: 'error', text: err?.message || 'أعد ربط مجلد الفلاشة مرة واحدة.' });
    } finally {
      setIsExporting(false);
    }
  };

  const handleLinkFolderOnceAndSave = async () => {
    if (!supportsDirectoryPicker) {
      setStatusMsg({ type: 'info', text: 'افتح أداة الكشف التلقائي للفلاشة (ويندوز) أدناه أو نزّل ملف الطالب المفتوح.' });
      return;
    }
    setStatusMsg(null);
    setIsExporting(true);
    try {
      const handle = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
      await saveRememberedUsbHandle(handle);
      setRememberedHandle(handle);
      const bundle = await buildStudentBundle(trainee, profileData, careNotes, courseName, groupName);
      const savedPath = await writeBundleToDirectoryHandle(handle, bundle.rootFolder, bundle.files);
      const msg = `تم ربط (${handle.name}) وحفظ المجلد مفكوكاً داخله: ${savedPath}`;
      setStatusMsg({ type: 'success', text: msg });
      onShowToast?.(msg, 'success');
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setStatusMsg({
        type: 'info',
        text: 'المتصفح الحالي داخل إطار محمي يمنع فتح نافذة الفلاشة — استخدم أداة الكشف التلقائي لويندوز أدناه للحفظ المباشر بدون نوافذ.'
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadOpenHtml = async () => {
    setStatusMsg(null);
    setIsExporting(true);
    try {
      const bundle = await buildStudentBundle(trainee, profileData, careNotes, courseName, groupName);
      const blob = new Blob([bundle.singleOpenHtml], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${bundle.rootFolder}.html`;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      const msg = `تم تنزيل ملف الطالب المفتوح (${bundle.rootFolder}.html) غير مضغوط وجاهز للفتح مباشرة.`;
      setStatusMsg({ type: 'success', text: msg });
      onShowToast?.(msg, 'success');
    } finally {
      setIsExporting(false);
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[100050] bg-slate-950/60 flex items-center justify-center p-4"
      dir="rtl"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-md shadow-2xl p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">حفظ ملفات المتدرب على الفلاشة (مجلد مفكوك)</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[240px]">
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

        {/* Auto-Detected USB Status Box */}
        <div className="rounded-xl border p-3 space-y-2 bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-black text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
              <Usb className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>الفلاشات المتصلة بالجهاز:</span>
            </span>
            <button
              type="button"
              onClick={scanUsbDrives}
              disabled={isScanning}
              className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10.5px] font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${isScanning ? 'animate-spin' : ''}`} />
              <span>{isScanning ? 'فحص...' : 'إعادة فحص'}</span>
            </button>
          </div>

          {activeDrive ? (
            <div className="space-y-1.5">
              {drives.map((d) => {
                const freeStr = formatBytesCompact(d.freeBytes);
                const selected = d.id === activeDrive.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setSelectedDriveId(d.id)}
                    className={`w-full text-right px-3 py-2 rounded-xl border text-xs font-black flex items-center justify-between cursor-pointer transition-all ${
                      selected
                        ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-400 dark:border-emerald-600 text-emerald-900 dark:text-emerald-200'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${selected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                      <span className="truncate">{d.label}</span>
                    </span>
                    {freeStr && <span className="text-[10.5px] font-mono opacity-80 shrink-0">متاح {freeStr}</span>}
                  </button>
                );
              })}
            </div>
          ) : rememberedHandle ? (
            <div className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-xs font-black text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 truncate">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span className="truncate">مرتبط: {rememberedHandle.name}</span>
              </span>
              <button
                type="button"
                onClick={async () => {
                  await clearRememberedUsbHandle();
                  setRememberedHandle(null);
                }}
                className="text-[10px] underline text-slate-500 hover:text-rose-600 cursor-pointer shrink-0"
              >
                تغيير
              </button>
            </div>
          ) : (
            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 leading-relaxed">
              {isScanning
                ? 'جاري فحص منافذ USB...'
                : 'لم يتم اكتشاف فلاشة تلقائياً بعد. شغّل أداة الكشف التلقائي لويندوز (مرة واحدة) ليظهر اسم الفلاشة فوراً ويُحفظ المجلد مفكوكاً بضغطة واحدة.'}
            </p>
          )}
        </div>

        {/* Folder Contents Preview */}
        <div className="text-[11px] text-slate-600 dark:text-slate-300 space-y-1.5">
          <div className="flex flex-wrap gap-1">
            {['01_التقييم_والدرجات', '02_الحضور_والنقاط', '03_الاختبارات', '04_الشهادات', '05_الخزنة_السرية'].map((f) => (
              <span
                key={f}
                className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold"
              >
                📁 {f}
              </span>
            ))}
          </div>
          <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60">
            <span className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
              <Lock className="w-3.5 h-3.5" />
              <span>مفتاح الخزنة السرية</span>
            </span>
            <span className="font-mono font-black text-slate-900 dark:text-white">{studentCodeDisplay}</span>
          </div>
        </div>

        {statusMsg && (
          <div
            className={`p-2.5 rounded-xl text-xs font-bold flex items-start gap-2 border ${
              statusMsg.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                : statusMsg.type === 'info'
                ? 'bg-sky-50 dark:bg-sky-950/30 border-sky-200 dark:border-sky-700 text-sky-800 dark:text-sky-300'
                : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-700 text-rose-800 dark:text-rose-300'
            }`}
          >
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        {/* Primary Action Buttons */}
        <div className="space-y-2">
          {activeDrive ? (
            <button
              type="button"
              disabled={isExporting}
              onClick={handleSaveDirectToDetectedDrive}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm"
            >
              {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FolderOutput className="w-4 h-4" />}
              <span>حفظ مجلد الطالب مفكوكاً على ({activeDrive.label})</span>
            </button>
          ) : rememberedHandle ? (
            <button
              type="button"
              disabled={isExporting}
              onClick={handleSaveToRememberedFolder}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm"
            >
              {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FolderOutput className="w-4 h-4" />}
              <span>حفظ مجلد الطالب مفكوكاً داخل ({rememberedHandle.name})</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={isExporting}
                onClick={handleLinkFolderOnceAndSave}
                className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-black text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FolderOutput className="w-4 h-4" />}
                <span>اختيار الفلاشة وحفظ المجلد مفكوكاً</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  downloadWindowsUsbBridgeLauncher();
                  setStatusMsg({
                    type: 'info',
                    text: 'تم تنزيل أداة Nagah_USB_AutoLink.bat — افتحها على ويندوز ثم اضغط «إعادة فحص» ليظهر اسم الفلاشة تلقائياً ويُحفظ بضغطة واحدة.'
                  });
                }}
                className="w-full py-2 px-4 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700/70 font-black text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <Usb className="w-4 h-4" />
                <span>تحميل أداة الكشف التلقائي للفلاشة (ويندوز)</span>
              </button>
            </>
          )}

          <button
            type="button"
            disabled={isExporting}
            onClick={handleDownloadOpenHtml}
            className="w-full py-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-800 dark:text-slate-100 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>تنزيل ملف المتدرب المفتوح (HTML غير مضغوط)</span>
          </button>

          {activeDrive && (
            <button
              type="button"
              disabled={isExporting}
              onClick={handleLinkFolderOnceAndSave}
              className="w-full py-1.5 px-3 rounded-lg text-[11px] font-bold text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-300 flex items-center justify-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>أو اختيار مجلد آخر يدوياً</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
