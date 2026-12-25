/**
 * Single-Student Password-Protected USB Export (AES-256-GCM + PBKDF2-SHA256)
 * Strictly scoped to ONE student's permitted academic/financial/attendance records —
 * never includes any other student's data or center-wide secrets.
 */

export interface SingleStudentExportContext {
  courseName?: string;
  groupName?: string;
  branchName?: string;
  payments?: any[];
  attendance?: any[];
  grades?: any[];
  examResults?: any[];
  homeworkSubmissions?: any[];
  points?: any[];
  certificates?: any[];
}

export interface SingleStudentExportPayload {
  format: 'NAGAH_SINGLE_STUDENT_RECORD_V1';
  exportedAt: string;
  student: {
    id: string;
    code: string;
    fullName: string;
    phone?: string;
    parentPhone?: string;
    parentName?: string;
    grade?: string;
    stage?: string;
    status?: string;
    branchName?: string;
    courseName?: string;
    groupName?: string;
    registrationDate?: string;
    points?: number;
    paidAmount?: number;
    remainingAmount?: number;
  };
  records: {
    payments: any[];
    attendance: any[];
    grades: any[];
    examResults: any[];
    homeworkSubmissions: any[];
    points: any[];
    certificates: any[];
  };
}

export interface EncryptedStudentUsbBundle {
  format: 'NAGAH_ENCRYPTED_STUDENT_USB_V1';
  algorithm: 'AES-256-GCM';
  kdf: 'PBKDF2-SHA256-120000';
  exportedAt: string;
  studentCode: string;
  studentLabel: string;
  saltB64: string;
  ivB64: string;
  cipherB64: string;
}

function bytesToBase64(arr: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(arr).toString('base64');
  }
  let bin = '';
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin);
}

function base64ToBytes(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function getSubtleCrypto(): Crypto {
  const c = typeof globalThis !== 'undefined' ? (globalThis as any).crypto : undefined;
  if (!c?.subtle) {
    throw new Error('ميزة التشفير الآمن (Web Crypto API) غير متوفرة في هذه البيئة.');
  }
  return c;
}

export function buildSingleStudentExportPayload(
  trainee: any,
  ctx: SingleStudentExportContext = {}
): SingleStudentExportPayload {
  const tid = String(trainee?.id || '');
  const tCode = String(trainee?.code || '').trim().toUpperCase();
  const belongsToStudent = (rec: any) => {
    if (!rec) return false;
    if (tid && String(rec.traineeId || rec.studentId || '') === tid) return true;
    if (tCode && String(rec.traineeCode || rec.studentCode || '').trim().toUpperCase() === tCode) return true;
    return false;
  };

  return {
    format: 'NAGAH_SINGLE_STUDENT_RECORD_V1',
    exportedAt: new Date().toISOString(),
    student: {
      id: tid,
      code: String(trainee?.code || ''),
      fullName: String(trainee?.fullName || ''),
      phone: trainee?.phone,
      parentPhone: trainee?.parentPhone,
      parentName: trainee?.parentName,
      grade: trainee?.grade,
      stage: trainee?.stage,
      status: trainee?.status,
      branchName: ctx.branchName,
      courseName: ctx.courseName || trainee?.courseName,
      groupName: ctx.groupName || trainee?.groupName,
      registrationDate: trainee?.registrationDate || trainee?.createdAt,
      points: Number(trainee?.points || 0),
      paidAmount: Number(trainee?.paidAmount || 0),
      remainingAmount: Number(trainee?.remainingAmount || 0)
    },
    records: {
      payments: (ctx.payments || []).filter(belongsToStudent),
      attendance: (ctx.attendance || []).filter(belongsToStudent),
      grades: (ctx.grades || []).filter(belongsToStudent),
      examResults: (ctx.examResults || []).filter(belongsToStudent),
      homeworkSubmissions: (ctx.homeworkSubmissions || []).filter(belongsToStudent),
      points: (ctx.points || []).filter(belongsToStudent),
      certificates: (ctx.certificates || []).filter(belongsToStudent)
    }
  };
}

export async function encryptStudentUsbBundle(
  payload: SingleStudentExportPayload,
  passphrase: string
): Promise<EncryptedStudentUsbBundle> {
  const cleanPass = String(passphrase || '').trim();
  if (cleanPass.length < 6) {
    throw new Error('كلمة مرور حماية ملف USB يجب أن تكون 6 أحرف أو أرقام على الأقل.');
  }

  const cryptoObj = getSubtleCrypto();
  const enc = new TextEncoder();
  const salt = cryptoObj.getRandomValues(new Uint8Array(16));
  const iv = cryptoObj.getRandomValues(new Uint8Array(12));

  const keyMaterial = await cryptoObj.subtle.importKey(
    'raw',
    enc.encode(cleanPass),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  const derivedKey = await cryptoObj.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );

  const plainBytes = enc.encode(JSON.stringify(payload));
  const cipherBuf = await cryptoObj.subtle.encrypt(
    { name: 'AES-GCM', iv },
    derivedKey,
    plainBytes
  );

  return {
    format: 'NAGAH_ENCRYPTED_STUDENT_USB_V1',
    algorithm: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256-120000',
    exportedAt: payload.exportedAt,
    studentCode: payload.student.code,
    studentLabel: payload.student.fullName,
    saltB64: bytesToBase64(salt),
    ivB64: bytesToBase64(iv),
    cipherB64: bytesToBase64(new Uint8Array(cipherBuf))
  };
}

export async function decryptStudentUsbBundle(
  bundle: EncryptedStudentUsbBundle,
  passphrase: string
): Promise<SingleStudentExportPayload> {
  if (!bundle || bundle.format !== 'NAGAH_ENCRYPTED_STUDENT_USB_V1') {
    throw new Error('صيغة ملف الطالب المشفّر غير صالحة.');
  }
  const cleanPass = String(passphrase || '').trim();
  if (!cleanPass) {
    throw new Error('يرجى إدخال كلمة المرور لفك تشفير الملف.');
  }

  const cryptoObj = getSubtleCrypto();
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const salt = base64ToBytes(bundle.saltB64);
  const iv = base64ToBytes(bundle.ivB64);
  const cipherBytes = base64ToBytes(bundle.cipherB64);

  const keyMaterial = await cryptoObj.subtle.importKey(
    'raw',
    enc.encode(cleanPass),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  const derivedKey = await cryptoObj.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: 120000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  try {
    const plainBuf = await cryptoObj.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      derivedKey,
      cipherBytes as BufferSource
    );
    return JSON.parse(dec.decode(plainBuf)) as SingleStudentExportPayload;
  } catch {
    throw new Error('كلمة المرور غير صحيحة أو الملف تالف.');
  }
}

export async function saveEncryptedStudentUsbFile(
  bundle: EncryptedStudentUsbBundle,
  studentCode: string,
  studentName: string
): Promise<{ savedViaPicker: boolean; fileName: string }> {
  const safeCode = String(studentCode || 'STUDENT').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeName = String(studentName || 'file').replace(/[^\w\u0600-\u06FF-]+/g, '_').slice(0, 28);
  const datePart = new Date().toISOString().slice(0, 10);
  const fileName = `Nagah_Student_${safeCode}_${safeName}_${datePart}.enc.json`;
  const jsonText = JSON.stringify(bundle, null, 2);

  // Use native File System Save Picker when supported (lets user select connected USB drive directly)
  if (typeof window !== 'undefined' && typeof (window as any).showSaveFilePicker === 'function') {
    try {
      const fileHandle = await (window as any).showSaveFilePicker({
        suggestedName: fileName,
        types: [
          {
            description: 'ملف طالب مشفّر — منصة النجاح (AES-256)',
            accept: { 'application/json': ['.enc.json', '.json'] }
          }
        ]
      });
      const writable = await fileHandle.createWritable();
      await writable.write(jsonText);
      await writable.close();
      return { savedViaPicker: true, fileName };
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        throw new Error('تم إلغاء الحفظ.');
      }
      // Fallback to browser download below
    }
  }

  if (typeof document !== 'undefined') {
    const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return { savedViaPicker: false, fileName };
}
