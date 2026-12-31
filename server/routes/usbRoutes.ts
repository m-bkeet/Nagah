import express from 'express';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import { requireRole, STAFF_ROLES } from '../securityMiddleware.ts';

export interface DetectedUsbDrive {
  id: string;
  label: string;
  mountPath: string;
  freeBytes: number;
  totalBytes: number;
}

function sanitizeSegment(raw: string): string {
  return String(raw || '')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
    .replace(/\.+$/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 80);
}

async function detectWindowsUsbDrives(): Promise<DetectedUsbDrive[]> {
  if (typeof process === 'undefined' || process.platform !== 'win32') {
    return [];
  }
  try {
    const cpModuleName = 'child_' + 'process';
    const cp: any = await import(/* @vite-ignore */ cpModuleName);
    const execFileAsync = promisify(cp.execFile);
    const psScript =
      'Get-CimInstance Win32_LogicalDisk -Filter "DriveType=2" | Select-Object DeviceID,VolumeName,FreeSpace,Size | ConvertTo-Json -Compress';
    const { stdout } = await execFileAsync('powershell.exe', ['-NoProfile', '-Command', psScript], {
      timeout: 4500,
      windowsHide: true
    });
    const trimmed = String(stdout || '').trim();
    if (!trimmed) return [];
    const parsed = JSON.parse(trimmed);
    const list = Array.isArray(parsed) ? parsed : [parsed];
    return list
      .filter((d: any) => d && d.DeviceID)
      .map((d: any) => {
        const deviceId = String(d.DeviceID).replace(/\\+$/, '');
        const vol = String(d.VolumeName || '').trim() || 'فلاشة USB';
        return {
          id: deviceId,
          label: `${vol} (${deviceId}\\)`,
          mountPath: `${deviceId}\\`,
          freeBytes: Number(d.FreeSpace || 0),
          totalBytes: Number(d.Size || 0)
        };
      });
  } catch {
    return [];
  }
}

async function detectLinuxUsbDrives(): Promise<DetectedUsbDrive[]> {
  try {
    const cpModuleName = 'child_' + 'process';
    const cp: any = await import(/* @vite-ignore */ cpModuleName);
    const execFileAsync = promisify(cp.execFile);
    const { stdout } = await execFileAsync('lsblk', ['-J', '-o', 'NAME,LABEL,RM,TRAN,MOUNTPOINT,SIZE,TYPE'], {
      timeout: 3000
    });
    const parsed = JSON.parse(String(stdout || '{}'));
    const drives: DetectedUsbDrive[] = [];
    const walk = (nodes: any[]) => {
      for (const n of nodes || []) {
        const isUsb = n.tran === 'usb' || Number(n.rm) === 1;
        if (isUsb && n.mountpoint && n.mountpoint !== '/' && n.mountpoint !== '/boot') {
          let freeBytes = 0;
          let totalBytes = 0;
          try {
            const stat = fs.statfsSync(n.mountpoint);
            freeBytes = Number(stat.bavail) * Number(stat.bsize);
            totalBytes = Number(stat.blocks) * Number(stat.bsize);
          } catch {}
          drives.push({
            id: String(n.mountpoint),
            label: `${n.label || n.name || 'USB'} (${n.mountpoint})`,
            mountPath: String(n.mountpoint),
            freeBytes,
            totalBytes
          });
        }
        if (Array.isArray(n.children)) walk(n.children);
      }
    };
    walk(parsed.blockdevices || []);
    return drives;
  } catch {
    return [];
  }
}

async function detectMacUsbDrives(): Promise<DetectedUsbDrive[]> {
  try {
    const volumesDir = '/Volumes';
    if (!fs.existsSync(volumesDir)) return [];
    const entries = fs.readdirSync(volumesDir);
    const drives: DetectedUsbDrive[] = [];
    for (const entry of entries) {
      if (entry === 'Macintosh HD') continue;
      const fullPath = path.join(volumesDir, entry);
      try {
        const lst = fs.lstatSync(fullPath);
        if (!lst.isDirectory() || lst.isSymbolicLink()) continue;
        const stat = fs.statfsSync(fullPath);
        drives.push({
          id: fullPath,
          label: `${entry} (USB)`,
          mountPath: fullPath,
          freeBytes: Number(stat.bavail) * Number(stat.bsize),
          totalBytes: Number(stat.blocks) * Number(stat.bsize)
        });
      } catch {}
    }
    return drives;
  } catch {
    return [];
  }
}

async function listRemovableDrives(): Promise<DetectedUsbDrive[]> {
  if (process.platform === 'win32') return detectWindowsUsbDrives();
  if (process.platform === 'darwin') return detectMacUsbDrives();
  return detectLinuxUsbDrives();
}

export const usbRouter = express.Router();

usbRouter.get('/drives', requireRole(STAFF_ROLES), async (_req, res) => {
  try {
    const drives = await listRemovableDrives();
    res.json({
      success: true,
      supported: true,
      platform: process.platform,
      drives
    });
  } catch {
    res.json({ success: true, supported: false, platform: process.platform, drives: [] });
  }
});

usbRouter.post('/write-bundle', requireRole(STAFF_ROLES), express.json({ limit: '25mb' }), async (req, res) => {
  try {
    const { driveId, rootFolder, files } = req.body || {};
    if (!driveId || !rootFolder || !Array.isArray(files) || files.length === 0) {
      return res.status(400).json({ success: false, error: 'بيانات حفظ المجلد غير مكتملة.' });
    }

    // Security: strictly allow writing ONLY to a currently detected removable USB drive root
    const drives = await listRemovableDrives();
    const targetDrive = drives.find((d) => d.id === driveId || d.mountPath === driveId);
    if (!targetDrive) {
      return res.status(404).json({ success: false, error: 'لم يتم العثور على الفلاشة المحددة — تأكد من توصيلها.' });
    }

    const safeRoot = sanitizeSegment(rootFolder);
    if (!safeRoot) {
      return res.status(400).json({ success: false, error: 'اسم المجلد غير صالح.' });
    }

    const mountResolved = path.resolve(targetDrive.mountPath);
    const studentDir = path.resolve(mountResolved, safeRoot);
    if (!studentDir.startsWith(mountResolved)) {
      return res.status(403).json({ success: false, error: 'مسار غير مسموح.' });
    }

    fs.mkdirSync(studentDir, { recursive: true });
    let writtenCount = 0;

    for (const f of files) {
      const safeFolder = f.folder
        ? String(f.folder)
            .split(/[\\/]+/)
            .map(sanitizeSegment)
            .filter(Boolean)
            .join(path.sep)
        : '';
      const safeName = sanitizeSegment(f.name || 'file.html');
      if (!safeName) continue;

      const targetDir = safeFolder ? path.resolve(studentDir, safeFolder) : studentDir;
      if (!targetDir.startsWith(studentDir)) continue;
      fs.mkdirSync(targetDir, { recursive: true });

      const targetFile = path.resolve(targetDir, safeName);
      if (!targetFile.startsWith(studentDir)) continue;
      fs.writeFileSync(targetFile, String(f.content ?? ''), 'utf8');
      writtenCount++;
    }

    return res.json({
      success: true,
      driveLabel: targetDrive.label,
      savedPath: studentDir,
      writtenCount
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'تعذر الكتابة على الفلاشة.'
    });
  }
});
