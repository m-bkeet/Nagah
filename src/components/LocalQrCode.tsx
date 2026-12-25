import React, { useEffect, useMemo, useState } from 'react';
import { generateQrPngDataUrl, generateQrSvgDataUri } from '../utils/qrHelper';

interface LocalQrCodeProps {
  value: string;
  size?: number;
  alt?: string;
  className?: string;
  darkColor?: string;
  lightColor?: string;
}

export const LocalQrCode: React.FC<LocalQrCodeProps> = ({
  value,
  size = 160,
  alt = 'QR Verification',
  className = 'w-16 h-16 bg-white p-1 rounded-lg',
  darkColor = '#0f172a',
  lightColor = '#ffffff'
}) => {
  const svgFallback = useMemo(
    () => generateQrSvgDataUri(value, darkColor, lightColor),
    [value, darkColor, lightColor]
  );
  const [pngUrl, setPngUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    generateQrPngDataUrl(value, size, darkColor, lightColor)
      .then((url) => {
        if (active && url) setPngUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [value, size, darkColor, lightColor]);

  return (
    <img
      src={pngUrl || svgFallback}
      alt={alt}
      className={className}
      loading="eager"
      decoding="sync"
    />
  );
};
