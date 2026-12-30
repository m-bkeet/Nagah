const B="http://127.0.0.1:47890",E=String.raw`$ErrorActionPreference = 'SilentlyContinue'
$port = 47890
$baseDir = 'C:\Nagah_Local_Storage'
try {
  if (-not (Test-Path $baseDir)) { New-Item -ItemType Directory -Path $baseDir -Force | Out-Null }
  $probe = Join-Path $baseDir '.write_test'
  [System.IO.File]::WriteAllText($probe, 'ok')
  Remove-Item $probe -Force
} catch {
  $baseDir = Join-Path $env:USERPROFILE 'Nagah_Local_Storage'
  if (-not (Test-Path $baseDir)) { New-Item -ItemType Directory -Path $baseDir -Force | Out-Null }
}
$dailyDir = Join-Path $baseDir 'Daily'
$labDir = Join-Path $baseDir 'Lab_Exams'
if (-not (Test-Path $dailyDir)) { New-Item -ItemType Directory -Path $dailyDir -Force | Out-Null }
if (-not (Test-Path $labDir)) { New-Item -ItemType Directory -Path $labDir -Force | Out-Null }

function Write-AtomicBytes([string]$targetPath, [byte[]]$bytes) {
  $tmp = $targetPath + '.tmp'
  [System.IO.File]::WriteAllBytes($tmp, $bytes)
  Move-Item -Path $tmp -Destination $targetPath -Force
}

function Sanitize-Part([string]$val, [string]$fallback) {
  if ([string]::IsNullOrWhiteSpace($val)) { return $fallback }
  $clean = [System.Text.RegularExpressions.Regex]::Replace($val, '[^a-zA-Z0-9_\-]', '_')
  if ($clean.Length -gt 48) { $clean = $clean.Substring(0, 48) }
  if ([string]::IsNullOrWhiteSpace($clean)) { return $fallback }
  return $clean
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://127.0.0.1:$port/")
$listener.Start()

while ($listener.IsListening) {
  $ctx = $null
  try {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    $res = $ctx.Response

    $origin = $req.Headers['Origin']
    if (-not [string]::IsNullOrEmpty($origin)) {
      $res.AddHeader('Access-Control-Allow-Origin', $origin)
      $res.AddHeader('Vary', 'Origin')
    } else {
      $res.AddHeader('Access-Control-Allow-Origin', '*')
    }
    $res.AddHeader('Access-Control-Allow-Private-Network', 'true')
    $res.AddHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    $res.AddHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With')
    $res.AddHeader('Access-Control-Max-Age', '86400')

    if ($req.HttpMethod -eq 'OPTIONS') {
      $res.StatusCode = 204
      $res.Close()
      continue
    }

    $path = $req.Url.AbsolutePath.ToLowerInvariant()
    $ms = New-Object System.IO.MemoryStream
    if ($req.HasEntityBody) {
      $req.InputStream.CopyTo($ms)
    }
    $bodyBytes = $ms.ToArray()
    $ms.Dispose()

    $outBytes = $null
    if ($path -eq '/health') {
      $fixedPath = Join-Path $baseDir 'Nagah_MS_Fixed_Backup.json'
      $fixedExists = Test-Path $fixedPath
      $fixedUpdated = ''
      if ($fixedExists) {
        $fixedUpdated = (Get-Item $fixedPath).LastWriteTimeUtc.ToString('o')
      }
      $labFiles = @(Get-ChildItem -Path $labDir -Filter '*.json' -ErrorAction SilentlyContinue).Count
      $statusObj = @{
        ok = $true
        port = $port
        dir = $baseDir
        fixedExists = $fixedExists
        fixedUpdatedAt = $fixedUpdated
        labFilesCount = $labFiles
      } | ConvertTo-Json -Compress
      $outBytes = [System.Text.Encoding]::UTF8.GetBytes($statusObj)
    }
    elseif ($path -eq '/save-full' -and $bodyBytes.Length -gt 2) {
      $fixedPath = Join-Path $baseDir 'Nagah_MS_Fixed_Backup.json'
      Write-AtomicBytes $fixedPath $bodyBytes
      $dayStamp = (Get-Date).ToString('yyyy-MM-dd')
      $dailyPath = Join-Path $dailyDir ("Nagah_Backup_$dayStamp.json")
      Write-AtomicBytes $dailyPath $bodyBytes
      $respObj = @{ ok = $true; file = $fixedPath; dir = $baseDir; savedAt = (Get-Date).ToUniversalTime().ToString('o') } | ConvertTo-Json -Compress
      $outBytes = [System.Text.Encoding]::UTF8.GetBytes($respObj)
    }
    elseif ($path -eq '/save-session' -and $bodyBytes.Length -gt 2) {
      $sessPath = Join-Path $baseDir 'Nagah_Local_Data.json'
      Write-AtomicBytes $sessPath $bodyBytes
      $respObj = @{ ok = $true; file = $sessPath; savedAt = (Get-Date).ToUniversalTime().ToString('o') } | ConvertTo-Json -Compress
      $outBytes = [System.Text.Encoding]::UTF8.GetBytes($respObj)
    }
    elseif ($path -eq '/save-lab' -and $bodyBytes.Length -gt 2) {
      $labAllPath = Join-Path $labDir 'Nagah_Lab_Exam_Backup.json'
      Write-AtomicBytes $labAllPath $bodyBytes
      $examPart = Sanitize-Part $req.QueryString['examId'] 'exam'
      $codePart = Sanitize-Part $req.QueryString['code'] 'student'
      $studentFile = Join-Path $labDir ("Student_" + $codePart + "_" + $examPart + ".json")
      Write-AtomicBytes $studentFile $bodyBytes
      $respObj = @{ ok = $true; file = $labAllPath; studentFile = $studentFile; savedAt = (Get-Date).ToUniversalTime().ToString('o') } | ConvertTo-Json -Compress
      $outBytes = [System.Text.Encoding]::UTF8.GetBytes($respObj)
    }
    elseif ($path -eq '/read-full') {
      $fixedPath = Join-Path $baseDir 'Nagah_MS_Fixed_Backup.json'
      if (Test-Path $fixedPath) {
        $outBytes = [System.IO.File]::ReadAllBytes($fixedPath)
      } else {
        $res.StatusCode = 404
        $outBytes = [System.Text.Encoding]::UTF8.GetBytes('{"ok":false,"error":"not_found"}')
      }
    }
    else {
      $res.StatusCode = 404
      $outBytes = [System.Text.Encoding]::UTF8.GetBytes('{"ok":false,"error":"unknown_route"}')
    }

    $res.ContentType = 'application/json; charset=utf-8'
    $res.ContentLength64 = $outBytes.Length
    $res.OutputStream.Write($outBytes, 0, $outBytes.Length)
    $res.OutputStream.Close()
    $res.Close()
  } catch {
    try { if ($ctx -and $ctx.Response) { $ctx.Response.Abort() } } catch {}
  }
}
`;function L(){const e=typeof btoa=="function"?btoa(E):"",t=[];for(let a=0;a<e.length;a+=100)t.push(`echo ${e.slice(a,a+100)}>>"%B64_FILE%"`);return["@echo off","title Nagah Hard-Drive Auto-Save Setup","color 0A","echo ==========================================================","echo   Nagah MS - Permanent Windows Hard-Drive Auto-Save Setup","echo ==========================================================","echo.",'set "INSTALL_DIR=%LOCALAPPDATA%\\NagahDiskBridge"','set "PS_FILE=%INSTALL_DIR%\\NagahDiskBridge.ps1"','set "VBS_FILE=%INSTALL_DIR%\\StartNagahDiskBridge.vbs"','set "B64_FILE=%TEMP%\\nagah_disk_bridge.b64"','if not exist "%INSTALL_DIR%" mkdir "%INSTALL_DIR%"','if exist "%B64_FILE%" del /f /q "%B64_FILE%"',...t,"echo [1/4] Stopping any previous Nagah disk bridge...",`powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*NagahDiskBridge.ps1*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"`,"echo [2/4] Installing silent Windows hard-drive service...",`powershell -NoProfile -ExecutionPolicy Bypass -Command "$b64 = (Get-Content -Raw -Path $env:B64_FILE) -replace '\\s+',''; $bytes = [Convert]::FromBase64String($b64); [System.IO.File]::WriteAllBytes($env:PS_FILE, $bytes)"`,'del /f /q "%B64_FILE%" >nul 2>&1',"(",'  echo Set sh = CreateObject^("WScript.Shell"^)','  echo ps = sh.ExpandEnvironmentStrings^("%%LOCALAPPDATA%%\\NagahDiskBridge\\NagahDiskBridge.ps1"^)','  echo sh.Run "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ ^& ps ^& """", 0, False',') > "%VBS_FILE%"',"echo [3/4] Registering automatic startup with Windows...",`powershell -NoProfile -ExecutionPolicy Bypass -Command "Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' -Name 'NagahDiskBridge' -Value ('wscript.exe \\"' + $env:VBS_FILE + '\\"')"`,"echo [4/4] Starting hard-drive service and testing C:\\Nagah_Local_Storage...",'start "" wscript.exe "%VBS_FILE%"',"timeout /t 2 /nobreak >nul",`powershell -NoProfile -ExecutionPolicy Bypass -Command "try { $r = Invoke-RestMethod -Uri 'http://127.0.0.1:47890/health' -TimeoutSec 4; Write-Host ('[OK] Service is RUNNING! Folder: ' + $r.dir) -ForegroundColor Green; Start-Process explorer.exe $r.dir } catch { Write-Host '[WARN] Please run again or allow PowerShell.' -ForegroundColor Yellow }"`,"echo.","echo Done! You can close this window. Every platform change and lab exam","echo will now save automatically straight to your Windows hard drive.","pause"].join(`\r
`)}function q(){const e="Nagah_HardDrive_AutoSave_Setup.bat",t=L();if(typeof document<"u"){const o=new Blob([t],{type:"application/x-bat;charset=ascii"}),a=URL.createObjectURL(o),r=document.createElement("a");r.href=a,r.download=e,document.body.appendChild(r),r.click(),document.body.removeChild(r),setTimeout(()=>URL.revokeObjectURL(a),1500)}return e}function D(){try{if(typeof window>"u")return!1;const e=String(window.location.hostname||"").toLowerCase(),t=String(window.location.protocol||"").toLowerCase();if(e==="localhost"||e==="127.0.0.1"||e==="::1"||e==="[::1]"||t==="file:"||t==="capacitor:"||t==="app:"||window.nagahDesktop||window.nagahLabAgent||window.electronAPI)return!0}catch{}return!1}const j="NagahLaptopVaultDB",H=1,x="handles",l="snapshots",P="logs",T="laptop_backup_dir_handle",S="laptop_storage_meta",_="laptop_session_records",A="laptop_full_backup",F="lab_exam_submissions";async function G(){try{if(typeof navigator<"u"&&navigator.storage&&typeof navigator.storage.persist=="function")return(typeof navigator.storage.persisted=="function"?await navigator.storage.persisted():!1)?!0:await navigator.storage.persist()}catch{}return!1}async function I(e,t){try{if(typeof navigator>"u"||!navigator.storage||typeof navigator.storage.getDirectory!="function")return!1;const r=await(await(await navigator.storage.getDirectory()).getFileHandle(e,{create:!0})).createWritable();return await r.write(JSON.stringify(t)),await r.close(),!0}catch{return!1}}async function O(e){try{if(typeof navigator>"u"||!navigator.storage||typeof navigator.storage.getDirectory!="function")return null;const r=await(await(await(await navigator.storage.getDirectory()).getFileHandle(e,{create:!1})).getFile()).text();return JSON.parse(r)}catch{return null}}async function R(e=900){if(!D())return{connected:!1,dir:null,fixedExists:!1,fixedUpdatedAt:null,labFilesCount:0};try{const t=new AbortController,o=setTimeout(()=>t.abort(),e),a=await fetch(`${B}/health`,{method:"GET",signal:t.signal});if(clearTimeout(o),!a.ok)return{connected:!1,dir:null,fixedExists:!1,fixedUpdatedAt:null,labFilesCount:0};const r=await a.json();return{connected:!!r?.ok,dir:r?.dir||null,fixedExists:!!r?.fixedExists,fixedUpdatedAt:r?.fixedUpdatedAt||null,labFilesCount:Number(r?.labFilesCount||0)}}catch{return{connected:!1,dir:null,fixedExists:!1,fixedUpdatedAt:null,labFilesCount:0}}}async function N(e,t,o=2500){if(!D())return{ok:!1};try{const a=new AbortController,r=setTimeout(()=>a.abort(),o),n=await fetch(`${B}${e}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(t,null,2),signal:a.signal});if(clearTimeout(r),!n.ok)return{ok:!1};const s=await n.json().catch(()=>({ok:!0}));return{ok:!!(s?.ok??!0),dir:s?.dir,savedAt:s?.savedAt}}catch{return{ok:!1}}}async function C(e=3e3){if(!D())return null;try{const t=new AbortController,o=setTimeout(()=>t.abort(),e),a=await fetch(`${B}/read-full`,{method:"GET",signal:t.signal});if(clearTimeout(o),!a.ok)return null;const r=await a.json();return r&&typeof r=="object"?r:null}catch{return null}}function k(){return new Promise((e,t)=>{if(typeof indexedDB>"u")return t(new Error("IndexedDB غير مدعوم في هذا المتصفح"));const o=indexedDB.open(j,H);o.onupgradeneeded=()=>{const a=o.result;a.objectStoreNames.contains(x)||a.createObjectStore(x),a.objectStoreNames.contains(l)||a.createObjectStore(l),a.objectStoreNames.contains(P)||a.createObjectStore(P)},o.onsuccess=()=>e(o.result),o.onerror=()=>t(o.error||new Error("فشل فتح قاعدة البيانات المحلية"))})}async function y(e,t){try{const o=await k();return await new Promise(a=>{const s=o.transaction(e,"readonly").objectStore(e).get(t);s.onsuccess=()=>a(s.result??null),s.onerror=()=>a(null)})}catch{return null}}async function w(e,t,o){const a=await k();await new Promise((r,n)=>{const i=a.transaction(e,"readwrite").objectStore(e).put(o,t);i.onsuccess=()=>r(),i.onerror=()=>n(i.error)})}async function U(e){try{const t=await k();await new Promise(o=>{const n=t.transaction(e,"readwrite").objectStore(e).clear();n.onsuccess=()=>o(),n.onerror=()=>o()})}catch{}}async function b(){return await y(x,T)}async function $(e,t=!1){if(!e)return!1;try{if(typeof e.queryPermission=="function"&&await e.queryPermission({mode:"readwrite"})==="granted")return!0;if(t&&typeof e.requestPermission=="function")return await e.requestPermission({mode:"readwrite"})==="granted"}catch{return!1}return!1}async function M(){let e=!1;try{e=typeof window<"u"&&window.self!==window.top}catch{e=!0}if(typeof window>"u"||!("showDirectoryPicker"in window))return{success:!1,needsNewTab:!0,error:"هذا المتصفح لا يدعم ربط المجلدات مباشرة. استخدم أداة الهارد التلقائية (C:\\Nagah_Local_Storage) لربط الجهاز بدون قيود المتصفح."};if(e)return{success:!1,needsNewTab:!0,error:"نافذة المعاينة المصغرة تمنع ربط مجلدات الويندوز. افتح المنصة في تبويب مستقل أو شغّل أداة الهارد (.bat)."};try{let t;try{t=await window.showDirectoryPicker({id:"nagah_local_vault",mode:"readwrite",startIn:"documents"})}catch(s){if(s?.name==="AbortError")throw s;t=await window.showDirectoryPicker({mode:"readwrite"})}if(!await $(t,!0))return{success:!1,error:"لم يتم منح المتصفح إذن الكتابة داخل المجلد المختار."};let a=t;try{String(t.name||"").trim().toUpperCase()!=="NAGAH"&&typeof t.getDirectoryHandle=="function"&&(a=await t.getDirectoryHandle("NAGAH",{create:!0}))}catch{a=t}const r=String(a?.name||t.name||"NAGAH");await w(x,T,a),localStorage.setItem("local_backup_folder_name",r),localStorage.setItem("auto_local_backup_enabled","true"),localStorage.setItem("nagah_folder_setup_dismissed","true");const n=await y(l,S)||{};return await w(l,S,{...n,folderName:r,parentFolderName:t.name,linkedAt:new Date().toISOString()}),{success:!0,folderName:r}}catch(t){if(t?.name==="AbortError")return{success:!1,cancelled:!0};const o=String(t?.message||"");return t?.name==="SecurityError"||o.includes("system files")||o.includes("Not allowed")||o.includes("Cross origin")?{success:!1,error:"ويندوز والمتصفح يمنعان ربط مجلد رئيسي مباشر (مثل C:\\ أو سطح المكتب أو التنزيلات). أنشئ مجلداً فرعياً باسم مثل Nagah_Backup بالداخل واختره — أو شغّل أداة الهارد (.bat) للحفظ أوتوماتيك في C:\\Nagah_Local_Storage."}:{success:!1,error:o||"تعذر تحديد مجلد اللاب"}}}async function v(e,t,o,a=!1){if(!e||!a&&!await $(e,!1))return!1;const n=await(await e.getFileHandle(t,{create:!0})).createWritable();return await n.write(JSON.stringify(o,null,2)),await n.close(),!0}async function J(e){const t=await y(l,_)||{},o=`${e.groupId}_${e.date}`;t[o]={...e,updatedAt:new Date().toISOString()};const a=Object.entries(t).sort((c,m)=>String(m[1]?.updatedAt||"").localeCompare(String(c[1]?.updatedAt||""))).slice(0,120),r=Object.fromEntries(a);await w(l,_,r);const n=await y(l,S)||{},s=new Date().toISOString();await w(l,S,{...n,lastSavedAt:s,sessionRecordsCount:a.length});const u={updatedAt:s,sessions:r};I("Nagah_Local_Data.json",u).catch(()=>{});const i=await N("/save-session",u);let g=i.ok,f=i.dir||localStorage.getItem("local_backup_folder_name")||void 0;try{const c=await b();c&&(i.dir||(f=c.name),await v(c,"Nagah_Local_Data.json",u)&&(g=!0))}catch{}return{savedToIndexedDb:!0,savedToFolder:g,folderName:f}}async function K(e,t=!1){const o=new Date().toISOString();await w(l,A,{savedAt:o,data:e});const a=await I("Nagah_MS_Fixed_Backup.json",{savedAt:o,data:e}),r=await N("/save-full",e,3500),n=r.ok,s=r.dir||null,u=await y(l,S)||{};let i=!1,g=!1,f=!1,c=localStorage.getItem("local_backup_folder_name")||void 0,m=n?o:u.lastFolderSavedAt||null,p;try{const d=await b();d&&(g=!0,c=d.name,await $(d,t)?(i=await v(d,"Nagah_MS_Fixed_Backup.json",e,!0),i&&(m=o)):f=!0)}catch(d){i=!1,p=d?.message||"تعذر الكتابة في مجلد الجهاز"}return await w(l,S,{...u,lastSavedAt:o,lastFolderSavedAt:m,lastFolderWriteError:n||i?null:p||(f?"بانتظار موافقة المتصفح على تعديل المجلد":g?null:"لم يتم تفعيل خدمة الهارد أو ربط مجلد بعد")}),{savedToIndexedDb:!0,savedToOpfs:a,savedToDiskBridge:n,diskBridgeDir:s,savedToFolder:i,hasHandle:g,needsPermission:f,folderName:c,folderSavedAt:m,error:p}}async function V(e){try{const t=await y(l,F)||[],o=Array.isArray(t)?t:[],a={...e,savedAt:e.savedAt||new Date().toISOString()},r=o.filter(c=>!(String(c?.examId)===String(a.examId)&&String(c?.traineeCode||"").toUpperCase()===String(a.traineeCode||"").toUpperCase()));r.unshift(a);const n=r.slice(0,200);await w(l,F,n);const s={updatedAt:new Date().toISOString(),count:n.length,submissions:n},u=await I("Nagah_Lab_Exam_Backup.json",s),i=`?examId=${encodeURIComponent(String(a.examId||"exam"))}&code=${encodeURIComponent(String(a.traineeCode||a.traineeName||"student"))}`,g=await N(`/save-lab${i}`,s);let f=!1;try{const c=await b();c&&await $(c,!1)&&(f=await v(c,"Nagah_Lab_Exam_Backup.json",s,!0))}catch{f=!1}return{savedToIndexedDb:!0,savedToOpfs:u,savedToDiskBridge:g.ok,savedToFolder:f}}catch{return{savedToIndexedDb:!1,savedToOpfs:!1,savedToDiskBridge:!1,savedToFolder:!1}}}async function Y(){const e=await C();if(e)return e;try{const a=await b();if(a&&await $(a,!0)){const u=await(await(await a.getFileHandle("Nagah_MS_Fixed_Backup.json",{create:!1})).getFile()).text();return JSON.parse(u)}}catch{}const t=await y(l,A);if(t?.data)return t.data;const o=await O("Nagah_MS_Fixed_Backup.json");return o?.data||o||null}async function z(){try{const e=await C(1800);if(e&&typeof e=="object")return{source:"bridge",data:e?.data||e}}catch{}try{const e=await b();if(e&&await $(e,!1)){const r=await(await(await e.getFileHandle("Nagah_MS_Fixed_Backup.json",{create:!1})).getFile()).text(),n=JSON.parse(r);if(n&&typeof n=="object")return{source:"folder",data:n?.data||n}}}catch{}try{const e=await O("Nagah_MS_Fixed_Backup.json"),t=e?.data||e;if(t&&typeof t=="object")return{source:"opfs",data:t}}catch{}try{const e=await y(l,A);if(e?.data&&typeof e.data=="object")return{source:"indexeddb",data:e.data}}catch{}return null}async function Q(){const e=typeof window<"u"&&"showDirectoryPicker"in window,t=typeof navigator<"u"&&!!(navigator.storage&&typeof navigator.storage.getDirectory=="function");let o=!1;try{o=typeof window<"u"&&window.self!==window.top}catch{o=!0}const[a,r]=await Promise.all([b(),R(700)]),n=!!a,s=a?await $(a,!1):!1,u=a?.name||localStorage.getItem("local_backup_folder_name")||null,i=await y(l,S)||{},g=await y(l,_)||{};let f=0;try{typeof navigator<"u"&&navigator.storage&&navigator.storage.estimate&&(f=(await navigator.storage.estimate()).usage||0)}catch{}return{supportsFolderPicker:e,opfsSupported:t,isEmbeddedIframe:o,folderName:u,hasHandle:n,hasPermission:s,needsPermission:n&&!s,lastSavedAt:i.lastSavedAt||null,lastFolderSavedAt:r.fixedUpdatedAt||i.lastFolderSavedAt||null,lastFolderWriteError:r.connected?null:i.lastFolderWriteError||null,lastRenewedAt:i.lastRenewedAt||null,estimatedBytes:f,sessionRecordsCount:Object.keys(g).length,diskBridgeConnected:r.connected,diskBridgeDir:r.dir,diskBridgeUpdatedAt:r.fixedUpdatedAt,diskBridgeLabFiles:r.labFilesCount}}async function X(e){const t=new Date,a=`Nagah_Archive_${`${t.toISOString().slice(0,10)}_${String(t.getHours()).padStart(2,"0")}-${String(t.getMinutes()).padStart(2,"0")}`}.json`,r=await y(l,_)||{},n=await y(l,A)||null,s={archivedAt:t.toISOString(),sessions:r,backup:e||n?.data||null};let u=!1,i=!1;try{const p=await b();p&&await $(p,!0)&&(u=await v(p,a,s))}catch{u=!1}if(!u&&typeof document<"u")try{const p=new Blob([JSON.stringify(s,null,2)],{type:"application/json"}),h=URL.createObjectURL(p),d=document.createElement("a");d.href=h,d.download=a,document.body.appendChild(d),d.click(),document.body.removeChild(d),URL.revokeObjectURL(h),i=!0}catch{}let g=0;try{const p=[];for(let h=0;h<localStorage.length;h++){const d=localStorage.key(h);d&&(d.startsWith("nagah_cache_")||d.startsWith("nagah_lab_attendance_"))&&p.push(d)}p.forEach(h=>{localStorage.removeItem(h),g++})}catch{}await U(P);const f=Date.now()-14*864e5,c={};for(const[p,h]of Object.entries(r)){const d=new Date(h?.updatedAt||h?.date||0).getTime();!d||d>=f?c[p]=h:g++}await w(l,_,c),e&&await w(l,A,{savedAt:t.toISOString(),data:e});const m=await y(l,S)||{};return await w(l,S,{...m,lastRenewedAt:t.toISOString(),lastSavedAt:t.toISOString(),sessionRecordsCount:Object.keys(c).length}),{archivedToFolder:u,downloadedFallback:i,archiveFilename:a,clearedItemsCount:g}}export{b as a,z as b,V as c,J as d,q as e,Y as f,Q as g,X as h,M as p,G as r,K as s,$ as v};
