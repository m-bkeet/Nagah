// ============================================================================
// Nagah System Links Central Registry & Service
// Official System: Nagah (النجاح للتدريب والاستشارات)
// Clean centralized links without exposing secrets or private service tokens
// ============================================================================

export interface SystemLinkItem {
  id: string;
  nameArabic: string;
  nameEnglish: string;
  category: 'CLOUD_RUN' | 'SUPABASE' | 'FRONTEND' | 'API' | 'AGENT' | 'DOCS';
  url: string;
  status: 'CONFIGURED' | 'VERIFIED_LIVE' | 'NOT_CONFIGURED' | 'EXTERNAL_REQUIRED';
  descriptionArabic: string;
  descriptionEnglish: string;
  isInternal?: boolean;
  isExternal?: boolean;
  isPublic?: boolean;
}

export function getSystemLinks(): SystemLinkItem[] {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://nagah-app.run.app';

  return [
    {
      id: 'frontend_app',
      nameArabic: 'واجهة المنصة الرئيسية (الرابط العام)',
      nameEnglish: 'Main Platform Web App',
      category: 'FRONTEND',
      url: origin,
      status: 'VERIFIED_LIVE',
      descriptionArabic: 'الواجهة العامة للمنصة ونقطة الدخول الرئيسية لجميع المستخدمين.',
      descriptionEnglish: 'Main Entry Point.',
      isInternal: true,
      isPublic: true,
    },
    {
      id: 'student_portal',
      nameArabic: 'بوابة المتدربين (Student Portal)',
      nameEnglish: 'Student Portal Interface',
      category: 'FRONTEND',
      url: `${origin}?role=student`,
      status: 'VERIFIED_LIVE',
      descriptionArabic: 'المنصة الخاصة بالمتدربين (الطلاب) لمتابعة المحاضرات والتقييمات والمناهج.',
      descriptionEnglish: 'Dedicated environment for student tracking and learning.',
      isInternal: true,
      isPublic: true,
    },
    {
      id: 'trainer_portal',
      nameArabic: 'بوابة المدربين (Trainer Portal)',
      nameEnglish: 'Trainer Portal Interface',
      category: 'FRONTEND',
      url: `${origin}?role=trainer`,
      status: 'VERIFIED_LIVE',
      descriptionArabic: 'لوحة تحكم المدربين لإدارة القاعات، الحضور، وتصحيح الاختبارات.',
      descriptionEnglish: 'Dedicated environment for trainers and instructors.',
      isInternal: true,
      isPublic: true,
    },
    {
      id: 'parent_portal',
      nameArabic: 'بوابة أولياء الأمور (Parent Portal)',
      nameEnglish: 'Parent Portal Interface',
      category: 'FRONTEND',
      url: `${origin}?role=parent`,
      status: 'VERIFIED_LIVE',
      descriptionArabic: 'نافذة أولياء الأمور لمتابعة غياب ومستوى وتقييمات الأبناء.',
      descriptionEnglish: 'Dedicated environment for parents tracking.',
      isInternal: true,
      isPublic: true,
    },
    {
      id: 'backend_api',
      nameArabic: 'خادم الخلفية السحابي (Cloud Run API)',
      nameEnglish: 'Cloud Run Backend API Root',
      category: 'CLOUD_RUN',
      url: `${origin}/api`,
      status: 'VERIFIED_LIVE',
      descriptionArabic: 'بوابة خادم Node.js / Express المعتمدة على Google Cloud Run.',
      descriptionEnglish: 'Express Stateless REST & Realtime Gateway running in container environment.',
      isInternal: true,
      isPublic: true,
    },
    {
      id: 'api_health',
      nameArabic: 'فحص صحة النظام (API Health Endpoint)',
      nameEnglish: 'System Health Diagnostics Endpoint',
      category: 'API',
      url: `${origin}/api/health`,
      status: 'VERIFIED_LIVE',
      descriptionArabic: 'نقطة التحقق المعيارية من صحة السيرفر، قاعدة البيانات، والذكاء الاصطناعي.',
      descriptionEnglish: 'Real-time JSON health check providing service metrics and latency checks.',
      isInternal: true,
      isPublic: true,
    },
    {
      id: 'supabase_project',
      nameArabic: 'قاعدة بيانات سوبابيس (Supabase PostgreSQL)',
      nameEnglish: 'Supabase PostgreSQL Cloud DB',
      category: 'SUPABASE',
      url: 'https://supabase.com/dashboard/project/nagah-core-db',
      status: 'CONFIGURED',
      descriptionArabic: 'مستودع البيانات العلائقية الرئيسي (PostgreSQL) ونظام المصادقة والأمان.',
      descriptionEnglish: 'Primary PostgreSQL Database & Supabase Auth provider infrastructure.',
      isExternal: true,
      isPublic: false,
    },
    {
      id: 'ai_gateway',
      nameArabic: 'بوابة الذكاء الاصطناعي (Google Gemini AI Router)',
      nameEnglish: 'Gemini AI Gateway Endpoint',
      category: 'API',
      url: `${origin}/api/ai/generate`,
      status: 'VERIFIED_LIVE',
      descriptionArabic: 'مسار معالجة طلبات النماذج التوليدية الذكية المعزولة سحابياً بأمان.',
      descriptionEnglish: 'Server-side AI router delegating prompts to Google Gemini SDK.',
      isInternal: true,
      isPublic: false,
    },
    {
      id: 'device_registration',
      nameArabic: 'تسجيل أجهزة المعامل (Windows Agent Registry)',
      nameEnglish: 'Lab Devices Registration Contract',
      category: 'AGENT',
      url: `${origin}/api/devices/register`,
      status: 'VERIFIED_LIVE',
      descriptionArabic: 'واجهة تسجيل نبضات الأجهزة وأوامر التحكم بمعامل فرع النجاح وبدر.',
      descriptionEnglish: 'Standalone Windows agent handshake, heartbeat, and command queue endpoint.',
      isInternal: true,
      isPublic: false,
    },
    {
      id: 'cert_verify',
      nameArabic: 'التحقق الإلكتروني من الشهادات (QR Verification)',
      nameEnglish: 'Certificate Public Verification',
      category: 'API',
      url: `${origin}/api/certificates/verify/NGH-2026-A001`,
      status: 'VERIFIED_LIVE',
      descriptionArabic: 'بوابة التحقق المباشر من صحة شهادات التخرج وبطاقات المتدربين عبر QR.',
      descriptionEnglish: 'Public verifiable certificate and credential validation endpoint.',
      isInternal: true,
      isPublic: true,
    },
    {
      id: 'module_academic',
      nameArabic: 'المنظومة الأكاديمية (إدارة الكورسات والمحاضرات)',
      nameEnglish: 'Academic System Module',
      category: 'FRONTEND',
      url: `${origin}/#academic`,
      status: 'VERIFIED_LIVE',
      descriptionArabic: 'لوحة التحكم الأكاديمية الخاصة بإدارة المناهج والجداول والتقييمات.',
      descriptionEnglish: 'Internal module for managing courses, schedules, and academic content.',
      isInternal: true,
      isPublic: false,
    },
    {
      id: 'module_finance',
      nameArabic: 'الخزينة والتدفقات المالية (Finance Vault)',
      nameEnglish: 'Finance Vault Module',
      category: 'FRONTEND',
      url: `${origin}/#finance-vault`,
      status: 'VERIFIED_LIVE',
      descriptionArabic: 'نظام إدارة الخزينة والمصروفات والإيرادات للتدفقات النقدية المركزية.',
      descriptionEnglish: 'Internal module for tracking revenues, expenses, and treasury cash flow.',
      isInternal: true,
      isPublic: false,
    },
    {
      id: 'module_devices',
      nameArabic: 'رادار المعامل والأجهزة (Devices Control)',
      nameEnglish: 'Devices Radar Module',
      category: 'FRONTEND',
      url: `${origin}/#devices`,
      status: 'VERIFIED_LIVE',
      descriptionArabic: 'لوحة التحكم في أجهزة المعامل وتتبع حالتها وإرسال الأوامر المباشرة.',
      descriptionEnglish: 'Internal module for controlling lab devices and tracking real-time status.',
      isInternal: true,
      isPublic: false,
    }
  ];
}
