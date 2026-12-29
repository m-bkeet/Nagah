// ============================================================================
// Nagah Domain: Visual Identity System & Official Branding Assets
// Official System: Nagah (النجاح للتدريب والاستشارات)
// ============================================================================

export interface NagahLogoAsset {
  id: string;
  variant: 'OFFICIAL_PRIMARY' | 'HORIZONTAL' | 'COMPACT_ICON' | 'MONOCHROME_WHITE' | 'MONOCHROME_DARK' | 'FAVICON';
  assetUrl: string;
  widthPx: number;
  heightPx: number;
  format: 'SVG' | 'PNG' | 'WEBP';
  isOfficialUserUploaded: boolean;
}

export interface NagahBrandingConfig {
  centerNameArabic: 'النجاح للتدريب والاستشارات';
  centerNameEnglish: 'Nagah Training & Consulting';
  officialPrimaryColor: string; // e.g. '#1e3a8a' / '#0284c7'
  officialSecondaryColor: string; // e.g. '#f59e0b'
  accentColor: string; // e.g. '#10b981'
  officialLogoPrimary: NagahLogoAsset;
  officialLogoHorizontal?: NagahLogoAsset;
  appIcon: NagahLogoAsset;
  faviconUrl: string;
  
  // Context-specific official templates & watermarks
  reportBranding: {
    headerLogoUrl: string;
    footerTextArabic: string;
    officialStampUrl?: string;
    showNationalTaxNumber: boolean;
  };
  certificateBranding: {
    officialFrameUrl: string;
    signatureDirectorUrl?: string;
    officialEmbossedStampUrl?: string;
    qrWatermarkEnabled: boolean;
  };
  receiptBranding: {
    treasuryHeaderLogoUrl: string;
    treasuryStampUrl?: string;
    officialLegalNotesArabic: string;
  };
  notificationBranding: {
    senderDisplayName: string;
    avatarIconUrl: string;
  };
  socialMediaBranding: {
    watermarkOverlayUrl?: string;
    defaultBannerUrl?: string;
  };
}
