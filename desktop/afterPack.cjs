const path = require('path');
const fs = require('fs');

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') return;
  const exePath = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.exe`);
  const iconPath = path.join(__dirname, 'icon.ico');
  if (!fs.existsSync(exePath) || !fs.existsSync(iconPath)) {
    console.warn('[afterPack] Missing exe or icon.ico, skipping rcedit:', { exePath, iconPath });
    return;
  }
  try {
    const rceditModule = require('rcedit');
    const rcedit = typeof rceditModule === 'function' ? rceditModule : rceditModule.rcedit || rceditModule.default;
    await rcedit(exePath, {
      icon: iconPath,
      'version-string': {
        CompanyName: 'النجاح للتدريب والاستشارات',
        FileDescription: 'منصة النجاح للتدريب والاستشارات',
        ProductName: 'النجاح للتدريب والاستشارات',
        InternalName: 'Nagah',
        OriginalFilename: 'Nagah.exe'
      }
    });
    console.log('[afterPack] Embedded circular Nagah icon.ico into', exePath);
  } catch (err) {
    console.error('[afterPack] Failed to embed icon via rcedit:', err);
    throw err;
  }
};
