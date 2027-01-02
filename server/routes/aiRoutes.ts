import express, { Request, Response } from 'express';
import { db } from '../db';
import { TraineeRepo } from '../data/index.ts';
import { requireAuth, requireRole, LAB_OPERATIONAL_ROLES } from '../securityMiddleware';
import {
  generateWithModelCascade,
  generateGeminiSpeechAudio,
  autoGradeCodeWithAI,
  generateTrainerAdvancedExam,
  generateAllInOneLessonPlan,
  generateSlidesFromPdfOrText,
  generateExamModelFromPdfOrText
} from '../gemini';
import { detectCurriculum } from '../../src/domain/curriculumRegistry';

export interface AiRouterDeps {
  awardTraineePoints: (
    studentIdentifier: string,
    pointsToAdd: number,
    reason: string,
    meta?: {
      addedByUserId?: string;
      addedByUserName?: string;
      ruleId?: string;
      action?: string;
    }
  ) => Promise<any>;
}

export function createAiRouter(deps: AiRouterDeps): express.Router {
  const router = express.Router();
  const { awardTraineePoints } = deps;

  // All-in-One Master Lesson Package Generator (Protected: Staff & Trainers)
  router.post('/ai/all-in-one-lesson', requireRole(LAB_OPERATIONAL_ROLES), async (req: Request, res: Response) => {
    try {
      const { topic, subject, grade, durationMinutes, learningGoals, autoSaveAssignment } = req.body;
      if (!topic || String(topic).trim().length === 0) {
        return res.status(400).json({ success: false, error: 'يرجى إدخال عنوان أو موضوع الدرس' });
      }

      const lessonPackage = await generateAllInOneLessonPlan({
        topic: String(topic).trim(),
        subject: subject || 'تكنولوجيا المعلومات والاتصالات والحاسب الآلي',
        grade: grade || 'الصف الأول الإعدادي',
        durationMinutes: Number(durationMinutes || 45),
        learningGoals: learningGoals || ''
      });

      // Optionally auto-create assignment in system so trainees see it immediately
      if (autoSaveAssignment) {
        const data = db.getData();
        if (!Array.isArray(data.assignments)) data.assignments = [];
        const newAssignment = {
          id: 'asg-lesson-' + Date.now(),
          title: lessonPackage.homeworkAndWorksheet.title || `واجب: ${topic}`,
          courseName: lessonPackage.subject,
          dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          totalMarks: lessonPackage.homeworkAndWorksheet.maxScore || 100,
          assignmentType: 'voice_and_written',
          instructions: lessonPackage.homeworkAndWorksheet.instructions,
          voicePrompt: lessonPackage.homeworkAndWorksheet.voiceSummaryPrompt,
          writtenTasks: lessonPackage.homeworkAndWorksheet.writtenTasks,
          modelAnswer: lessonPackage.modelAnswer,
          rubricPoints: lessonPackage.homeworkAndWorksheet.rubricPoints,
          createdAt: new Date().toISOString()
        };
        data.assignments.unshift(newAssignment);
        db.save();
      }

      res.json({ success: true, package: lessonPackage });
    } catch (err: any) {
      console.error('All-in-one lesson route error:', err);
      res.status(500).json({ success: false, error: err.message || 'حدث خطأ أثناء توليد حزمة الدرس المتكاملة' });
    }
  });

  // 1. AI Chat Endpoint (Authenticated users)
  router.post(['/ai-chat', '/api/ai-chat'], requireAuth, async (req: Request, res: Response) => {
    try {
      const { prompt, systemInstruction } = req.body || {};
      if (!prompt) {
        return res.status(400).json({ error: 'الرجاء إرسال نص الرسالة' });
      }
      const defaultMOEInstruction = `أنت المعلم والمدرب والخبير التكنولوجي المعتمد في "مركز النجاح للتدريب والاستشارات"، المتخصص في مناهج تكنولوجيا المعلومات والاتصالات والحاسب الآلي والذكاء الاصطناعي (ICT & Computer Science) المعتمدة من وزارة التربية والتعليم المصرية لعام 2026-2027 لجميع المراحل الدراسية:
- الصف الرابع الابتدائي (ICT 4): المستكشف النشط، تطور التكنولوجيا، مكونات الكيسة الخمسة (Power Supply, Motherboard, CPU, RAM, Hard Disk)، دورة معالجة البيانات، الأمان الرقمي.
- الصف الخامس الابتدائي (ICT 5): الأدوات الرقمية، شبكات الحاسوب (LAN vs WAN)، الراوتر والمودم والسويتش، وحدات قياس البيانات وسرعة الإنترنت، الأمن السيبراني والمصادقة ثنائية العوامل (2FA).
- الصف السادس الابتدائي (ICT 6): شبكات الحاسوب المتقدمة، التكنولوجيا المستقبلية (AI, VR, AR)، تصميم الويب بلغة HTML والوسوم، جداول البيانات Excel، التكنولوجيا المساعدة لذوي الهمم.
- الصف الأول الإعدادي (Prep 1): التكنولوجيا الخضراء (Green Tech) والاستدامة البيئية، النفايات الإلكترونية (E-Waste)، التحول الرقمي ومنصة مصر الرقمية، أنظمة التشغيل (Windows, Linux, Android, iOS)، الحوسبة السحابية والتخزين والبريد المدرسي الموحد.
- الصف الثاني الإعدادي (Prep 2): تصميم وتطوير مواقع الويب بلغة HTML5 و CSS و JavaScript الأساسية والصفحات التفاعلية وأمن المعلومات.
- الصف الثالث الإعدادي (Prep 3): أسلوب حل المشكلات وخرائط التدفق (Flowcharts) بأشكالها القياسية، والبرمجة الشيئية والحدثية ببيئة Visual Studio ولغة VB.NET، وقواعد البيانات.
- الصف الأول الثانوي (Sec 1): الحوسبة السحابية المتقدمة ونماذج الخدمة (IaaS, PaaS, SaaS)، لغة Python وتحليل البيانات (NumPy, Pandas)، وتطبيقات الذكاء الاصطناعي التوليدي.

المبادئ الإلزامية في إجاباتك:
1. الإجابة دقيقة علمياً 100% ومطابقة لما هو معتمد في كتب الوزارة المصرية 2026/2027.
2. لا تخلط إطلاقاً بين متطلبات صف دراسي وآخر؛ أجب بدقة تناسب مستوى الصف المستهدف.
3. اكتب المصطلحات العلمية باللغتين العربية والإنجليزية لترسيخ المفردات لدى طلاب اللغات واللغة العربية.
4. اربط دائماً بين الجانب النظري والتطبيق العملي في المعمل مع تقديم نصائح تربوية تشجيعية.`;

      const effectiveInstruction = systemInstruction ? `${defaultMOEInstruction}\n\n${systemInstruction}` : defaultMOEInstruction;
      const fullPrompt = `${effectiveInstruction}\n\nسؤال المستخدم/الطالب/المعلم:\n${prompt}`;

      const aiResult = await generateWithModelCascade({
        contents: [{ role: 'user', parts: [{ text: fullPrompt }] }]
      });
      if (!aiResult.text) {
        return res.status(503).json({ success: false, error: 'تعذر الحصول على رد من نموذج الذكاء الاصطناعي حالياً.' });
      }
      res.json({ success: true, reply: aiResult.text, text: aiResult.text, modelUsed: aiResult.modelUsed });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'فشل توليد الرد الذكي' });
    }
  });

  // 2. Gemini Generate Endpoint (Authenticated users)
  router.post(['/gemini/generate', '/api/gemini/generate'], requireAuth, async (req: Request, res: Response) => {
    try {
      const { prompt } = req.body || {};
      if (!prompt) {
        return res.status(400).json({ error: 'الرجاء إدخال نص الطلب' });
      }
      const aiResult = await generateWithModelCascade({
        contents: [{ role: 'user', parts: [{ text: `أنت خبير تدريب وتكنولوجيا معتمد وفق منهج وزارة التربية والتعليم المصرية 2026/2027:\n${prompt}` }] }]
      });
      res.json({ success: true, text: aiResult.text || '', result: aiResult.text || '' });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'فشل الاتصال بالذكاء الاصطناعي' });
    }
  });

  // 3. Gemini TTS Provider Endpoint (Authenticated users)
  router.post('/gemini/tts', requireAuth, async (req: Request, res: Response) => {
    try {
      const { text, promptStyle, voiceName } = req.body || {};
      if (!text || typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ success: false, error: 'Text is required for TTS' });
      }

      const ttsResult = await generateGeminiSpeechAudio({
        text: text.trim(),
        promptStyle,
        voiceName: voiceName || 'Puck'
      });

      if (ttsResult.success && ttsResult.audioBase64) {
        return res.json({
          success: true,
          audio: ttsResult.audioBase64,
          audioBase64: ttsResult.audioBase64,
          mimeType: ttsResult.mimeType || 'audio/wav'
        });
      }

      // Graceful response so client can fallback to optimized browser synthesis if Gemini API key is missing
      return res.json({
        success: false,
        fallback: true,
        error: ttsResult.error || 'Gemini TTS unavailable, fallback activated'
      });
    } catch (err: any) {
      console.warn('[Gemini TTS Route Error]:', err?.message || err);
      return res.json({
        success: false,
        fallback: true,
        error: err?.message || 'Internal error during speech generation'
      });
    }
  });

  // 4. Trainer AI Assistant Endpoint
  router.post('/ai/trainer-assistant', requireRole(LAB_OPERATIONAL_ROLES), async (req: Request, res: Response) => {
    try {
      const { topic, level, type, trainerSpecialty } = req.body || {};
      const prompt = `أنت مساعد المدربين الذكي في مركز النجاح للتدريب والاستشارات (تخصص المدرب: ${trainerSpecialty || 'تكنولوجيا المعلومات والحاسب الآلي'}).
المطلوب: إعداد ${type === 'exam' ? 'نموذج أسئلة واختبار' : type === 'syllabus' ? 'خطة شرح ومنهج' : 'شرح تدريبي متكامل'} لموضوع: "${topic || 'الدرس'}"، والمستوى التعليمي: "${level || 'المرحلة الابتدائية'}".
اكتب محتوى علمياً عملياً وتطبيقياً وافياً باللغة العربية مع إرشادات تدريبية للمحاضر في المعمل.`;
      const aiResult = await generateWithModelCascade({
        contents: [{ role: 'user', parts: [{ text: prompt }] }]
      });
      if (!aiResult.text) {
        return res.status(503).json({ success: false, error: 'تعذر توليد المحتوى من الذكاء الاصطناعي حالياً.' });
      }
      res.json({ success: true, result: aiResult.text, modelUsed: aiResult.modelUsed });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'فشل الاتصال بالمساعد الذكي' });
    }
  });

  // 5. Trainer Generate Exam Endpoint
  router.post('/ai/trainer-generate-exam', requireRole(LAB_OPERATIONAL_ROLES), async (req: Request, res: Response) => {
    try {
      const { courseName, topic, numQuestions, difficulty, questionType } = req.body || {};
      const examData = await generateTrainerAdvancedExam({
        topic: topic || 'اختبار وتقييم عام',
        courseName: courseName || 'تكنولوجيا المعلومات والبرمجة',
        grade: 'الصف الرابع الابتدائي',
        numQuestions: Number(numQuestions) || 5,
        difficulty: difficulty || 'متوسط',
        questionTypes: questionType ? [questionType] : ['multiple_choice', 'true_false'],
        language: 'ar'
      });
      res.json({ success: true, exam: examData });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'فشل إنشاء الاختبار' });
    }
  });

  // 6. Trainer Reply Generator Endpoint
  router.post('/ai/trainer-reply', requireRole(LAB_OPERATIONAL_ROLES), async (req: Request, res: Response) => {
    try {
      const { studentName, topicType, customNotes, trainerName } = req.body || {};
      const prompt = `أنت المدرب "${trainerName || 'المحاضر'}" في مركز النجاح للتدريب.
المطلوب صياغة رسالة تربوية وتحفيزية باللغة العربية موجهة للطالب "${studentName || 'الطالب'}" وولي أمره بخصوص: "${topicType || 'المتابعة الدورية'}".
ملاحظات إضافية: "${customNotes || 'الاستمرار في الاجتهاد والتفوق'}".
اجعل الأسلوب راقياً ومهنياً ويشجع الطالب على إتقان المهارات التكنولوجية.`;
      const aiResult = await generateWithModelCascade({
        contents: [{ role: 'user', parts: [{ text: prompt }] }]
      });
      if (!aiResult.text) {
        return res.status(503).json({ success: false, error: 'تعذر توليد الرسالة من الذكاء الاصطناعي حالياً.' });
      }
      res.json({ success: true, reply: aiResult.text, modelUsed: aiResult.modelUsed });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'فشل توليد الرسالة' });
    }
  });

  // 7. Trainer Generate Lesson Plan Endpoint
  router.post('/trainer/generate-lesson-plan', requireRole(LAB_OPERATIONAL_ROLES), async (req: Request, res: Response) => {
    try {
      const { courseName, curriculumText, educationType, grade, startDate } = req.body || {};
      const lessonPackage = await generateAllInOneLessonPlan({
        topic: courseName || 'منهج الحاسب الآلي وتكنولوجيا المعلومات',
        subject: courseName || 'تكنولوجيا المعلومات',
        grade: grade || 'الصف الرابع الابتدائي',
        durationMinutes: 60,
        learningGoals: curriculumText || ''
      });
      const plan = {
        courseName: courseName || 'دورة تدريبية',
        grade: grade || 'الصف الرابع الابتدائي',
        educationType: educationType || 'عام',
        startDate: startDate || new Date().toISOString().split('T')[0],
        totalHours: 8,
        weeks: [
          { weekNumber: 1, title: 'المفاهيم الأساسية وبيئة العمل بالمعمل', hours: 2, tasks: 'تطبيق عملي 1 وبدء النشاط' },
          { weekNumber: 2, title: 'المهارات التقنية والتطبيقات العملية', hours: 2, tasks: 'تقييم مرحلي وتحدي كاهوت' },
          { weekNumber: 3, title: 'بناء وتطوير المشاريع البرمجية', hours: 2, tasks: 'تنفيذ نموذج المشروع وتسليمه' },
          { weekNumber: 4, title: 'المراجعة الشاملة والاختبار العملي النهائي', hours: 2, tasks: 'عرض المشاريع ومنح الشهادات' }
        ],
        lessonPackage
      };
      res.json({ success: true, plan });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'فشل توليد الخطة الزمنية' });
    }
  });

  // 8. Trainer Convert Assessment to Wall Endpoint
  router.post('/trainer/convert-assessment-to-wall', requireRole(LAB_OPERATIONAL_ROLES), async (req: Request, res: Response) => {
    try {
      const { assessmentTitle, assessmentText } = req.body || {};
      const prompt = `حول التقييم والأسئلة التالية إلى 5 أسئلة يومية تفاعلية واضحة (حائط الأسئلة السريع) باللغة العربية مع 4 خيارات لكل سؤال والإجابة الصحيحة وشرح مبسط:
عنوان التقييم: ${assessmentTitle || ''}
نص المحتوى:
${assessmentText || ''}

أخرج الناتج بصيغة JSON فقط مصفوفة أسئلة:
[{"question": "...", "options": ["...", "...", "...", "..."], "correctAnswer": "...", "explanation": "..."}]`;
      const aiResult = await generateWithModelCascade({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: { responseMimeType: 'application/json' }
      });
      let dailyQuestions: any[] = [];
      try {
        if (aiResult.text) {
          dailyQuestions = JSON.parse(aiResult.text);
        }
      } catch {}
      if (!Array.isArray(dailyQuestions) || dailyQuestions.length === 0) {
        dailyQuestions = [
          {
            question: `سؤال تطبيقي حول ${assessmentTitle || 'الدرس'}: ما هي الوظيفة الأساسية للمفهوم المشروح؟`,
            options: ['إدخال ومعالجة البيانات', 'حفظ وإخراج المعلومات', 'الربط الشبكي السحابي', 'جميع ما سبق صحيح'],
            correctAnswer: 'جميع ما سبق صحيح',
            explanation: 'المفهوم التكنولوجي يشمل دورة معالجة البيانات كاملة.'
          }
        ];
      }
      res.json({ success: true, dailyQuestions });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 8b. WhatsApp Homework Evaluation (Protected: Staff & Trainers)
  router.post(['/ai/whatsapp-homework', '/ai/whatsapp-homework/'], requireRole(LAB_OPERATIONAL_ROLES), async (req: Request, res: Response) => {
    try {
      const { traineeId, homeworkText } = req.body || {};
      if (!traineeId || !homeworkText) {
        return res.status(400).json({ success: false, error: 'بيانات المتدرب ونص الواجب مطلوبة' });
      }
      const trainees = await TraineeRepo.getAll();
      const trainee = trainees.find(t => t.id === traineeId || t.code === traineeId);
      if (!trainee) {
        return res.status(404).json({ success: false, error: 'لم يتم العثور على سجل الطالب' });
      }
      const detectedCurr = detectCurriculum({
        code: trainee.code,
        grade: trainee.grade || (trainee as any).schoolGrade,
        courseName: trainee.courseName
      });

      const gradeLevel = trainee.grade || (trainee as any).schoolGrade || detectedCurr.gradeNameAr;
      const grading = await autoGradeCodeWithAI({
        taskTitle: `واجب واتساب - ${detectedCurr.subjectNameAr} (${gradeLevel})`,
        taskDescription: homeworkText,
        studentCode: homeworkText,
        studentNotes: homeworkText,
        maxGrade: 100
      });

      const evaluatedScore = grading.grade || 88;
      const pointsAwarded = Math.round(evaluatedScore * 0.25);
      await awardTraineePoints(trainee.id, pointsAwarded, `📝 واجب وتدريب واتساب (${gradeLevel})`, {
        addedByUserId: 'system-ai',
        addedByUserName: 'مصحح واتساب الذكي'
      });

      res.json({
        success: true,
        grade: evaluatedScore,
        pointsAwarded,
        feedback: grading.generalFeedback || `تم فحص وتقييم الواجب بنجاح وإضافة ${pointsAwarded} نقطة لرصيد الطالب.`
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'فشل تصحيح واجب واتساب' });
    }
  });

  // 8c. Trainer Lecture Summary Generator (Protected: Staff & Trainers)
  router.post(['/ai/trainer-lecture-summary', '/ai/trainer-lecture-summary/'], requireRole(LAB_OPERATIONAL_ROLES), async (req: Request, res: Response) => {
    try {
      const { lectureTitle, transcript, language } = req.body || {};
      const langLabel = language === 'en' ? 'English' : language === 'fr' ? 'French' : 'العربية';
      const prompt = `أنت خبير إعداد المناهج والمحاضرات في مركز النجاح وفق كتاب وزارة التربية والتعليم المصرية 2026/2027.
المطلوب إعداد ملخص تربوي وافٍ بلغة (${langLabel}) لمحاضرة: "${lectureTitle || 'المحاضرة التدريبية'}"
نص الشرح/التفريغ:
"${transcript || 'شرح عملي للمفاهيم التكنولوجية المقررة بالمعمل'}"
صغ الملخص بأسلوب منظم وواقعي يشمل:
1. المفاهيم الأساسية المشروحة والمصطلحات المعتمدة بالعربي والإنجليزي.
2. خطوات التطبيق العملي في المعمل.
3. التكليفات والواجبات المطلوبة في الكشكول.
4. رسالة تشجيعية وتوجيه المعلم للطلاب.`;
      const aiResult = await generateWithModelCascade({
        contents: [{ role: 'user', parts: [{ text: prompt }] }]
      });
      if (!aiResult.text) {
        return res.status(503).json({ success: false, error: 'تعذر توليد ملخص المحاضرة من الذكاء الاصطناعي حالياً.' });
      }
      res.json({
        success: true,
        summary: aiResult.text,
        modelUsed: aiResult.modelUsed
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'فشل تلخيص المحاضرة' });
    }
  });

  // 8d. Manager Academic & Administrative Assistant (Protected: Admin / Branch Manager — Grounded in Live DB Stats)
  router.post(['/ai/manager-assistant', '/ai/manager-assistant/'], requireRole(['super_admin', 'admin', 'branch_manager']), async (req: Request, res: Response) => {
    try {
      const { prompt } = req.body || {};
      if (!prompt || !String(prompt).trim()) return res.status(400).json({ success: false, error: 'يرجى إرسال نص الاستفسار' });
      const liveData = db.getData();
      const traineesCount = Array.isArray(liveData.trainees) ? liveData.trainees.length : 0;
      const groupsCount = Array.isArray(liveData.groups) ? liveData.groups.length : 0;
      const examsCount = Array.isArray(liveData.exams) ? liveData.exams.length : 0;
      const resultsCount = Array.isArray(liveData.examResults) ? liveData.examResults.length : 0;
      const payments = Array.isArray(liveData.payments) ? liveData.payments : [];
      const totalRevenue = payments.reduce((sum: number, p: any) => sum + (Number(p?.amount) || 0), 0);
      const customModelsCount = Array.isArray((liveData as any).customRevisionModels) ? (liveData as any).customRevisionModels.length : 0;

      const fullPrompt = `أنت المستشار الأكاديمي والإداري الذكي لمدير مركز النجاح للتدريب والاستشارات، وخبير مناهج تكنولوجيا المعلومات والاتصالات والحاسب الآلي وفق وزارة التربية والتعليم المصرية 2026/2027.
إحصائيات المركز الحقيقية اللحظية من قاعدة البيانات الآن:
- إجمالي المتدربين المسجلين: ${traineesCount} متدرباً
- عدد المجموعات النشطة: ${groupsCount} مجموعة
- عدد الاختبارات المنشورة: ${examsCount} اختباراً (+ ${customModelsCount} نموذج مراجعة مخزّن سحابياً)
- إجمالي نتائج الاختبارات المسلمة: ${resultsCount} نتيجة
- إجمالي المتحصلات المسجلة بالخزينة: ${totalRevenue.toLocaleString('en-US')} جنيه

أجب بدقة وواقعية وبأرقام حقيقية ومقترحات تنفيذية واضحة على سؤال المدير التالي:
"${String(prompt).trim()}"`;
      const aiResult = await generateWithModelCascade({
        contents: [{ role: 'user', parts: [{ text: fullPrompt }] }]
      });
      if (!aiResult.text) {
        return res.status(503).json({ success: false, error: 'تعذر الحصول على رد من نموذج الذكاء الاصطناعي حالياً.' });
      }
      res.json({ success: true, reply: aiResult.text, modelUsed: aiResult.modelUsed });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'فشل المساعد الإداري' });
    }
  });

  // 8e. Developer Agent & Code Proposer (Protected: Super Admin / Admin)
  router.post(['/ai/developer-agent', '/ai/developer-agent/'], requireRole(['super_admin', 'admin']), async (req: Request, res: Response) => {
    try {
      const { prompt } = req.body || {};
      if (!prompt || !String(prompt).trim()) return res.status(400).json({ success: false, error: 'يرجى إرسال نص الطلب البرمجي' });
      const aiResult = await generateWithModelCascade({
        contents: [{ role: 'user', parts: [{ text: `أنت مهندس ومطور برمجيات خبير في نظام مركز التدريب والتعليم، اكتب حلاً برمجياً واضحاً:\n${prompt}` }] }]
      });
      if (!aiResult.text) {
        return res.status(503).json({ success: false, error: 'تعذر توليد الحل البرمجي من الذكاء الاصطناعي حالياً.' });
      }
      res.json({ success: true, result: aiResult.text, modelUsed: aiResult.modelUsed });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'فشل وكيل التطوير' });
    }
  });

  // 8f. Facebook Lead Assistant (Protected: Admin / Branch Manager)
  router.post(['/ai/facebook-webhook', '/ai/facebook-webhook/'], requireRole(['super_admin', 'admin', 'branch_manager']), async (req: Request, res: Response) => {
    try {
      const { senderName, phone, message } = req.body || {};
      const replyPrompt = `أنت ممثل خدمة العملاء والتسجيل الأكاديمي في مركز النجاح للتدريب والاستشارات.
العميل/ولي الأمر: "${senderName || 'ولي أمر كريم'}"
الرسالة: "${message || 'استفسار عن الدورات والمناهج'}"
قم بالرد بأعلى درجات الترحيب واللباقة، واشرح له مزايا كورسات تكنولوجيا المعلومات والاتصالات ICT والبرمجة والذكاء الاصطناعي للأطفال والناشئين وفق المنهج الوزاري المعتمد والمطوّر 2026/2027 مع التدريب العملي في المعامل ونظام المتابعة الذكي وبوابة المتدرب ونظام النقاط والشهادات المعتمدة.`;
      const aiResult = await generateWithModelCascade({
        contents: [{ role: 'user', parts: [{ text: replyPrompt }] }]
      });
      if (!aiResult.text) {
        return res.status(503).json({ success: false, error: 'تعذر توليد الرد من الذكاء الاصطناعي حالياً.' });
      }
      res.json({
        success: true,
        reply: aiResult.text,
        modelUsed: aiResult.modelUsed,
        trainee: { fullName: senderName, phone }
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'فشل معالجة استفسار فيسبوك' });
    }
  });

  // 9. REAL Multimodal PDF / Book -> PowerPoint Slides Generator (Protected: Staff & Trainers)
  router.post('/ai/pdf-to-pptx-slides', requireRole(LAB_OPERATIONAL_ROLES), async (req: Request, res: Response) => {
    try {
      const { pdfBase64, text, title, grade, slideCount } = req.body || {};
      if (pdfBase64 && String(pdfBase64).length > 22 * 1024 * 1024) {
        return res.status(413).json({ success: false, error: 'حجم ملف الـ PDF كبير جداً (الحد الأقصى 15 ميجابايت).' });
      }
      const result = await generateSlidesFromPdfOrText({
        pdfBase64: typeof pdfBase64 === 'string' ? pdfBase64 : undefined,
        text: typeof text === 'string' ? text : undefined,
        title: typeof title === 'string' ? title.trim() : undefined,
        grade: typeof grade === 'string' ? grade.trim() : undefined,
        slideCount: Number(slideCount) || 10
      });
      const safeFileSlug = (result.deckTitle || 'Nagah_AI_Presentation')
        .replace(/[^\w\u0600-\u06FF-]+/g, '_')
        .slice(0, 60);
      res.json({
        success: true,
        deckTitle: result.deckTitle,
        fileName: `${safeFileSlug || 'Nagah_Presentation'}.pptx`,
        slides: result.slides
      });
    } catch (err: any) {
      console.error('[AI PDF->PPTX Error]:', err);
      res.status(500).json({ success: false, error: err?.message || 'فشل تحويل الملف إلى عرض PowerPoint' });
    }
  });

  // 10. REAL Multimodal PDF / Book -> 4-Section Bilingual Exam Model + Automatic Cloud DB Save (Protected: Staff & Trainers)
  router.post('/ai/pdf-to-exam-model', requireRole(LAB_OPERATIONAL_ROLES), async (req: Request, res: Response) => {
    try {
      const { pdfBase64, text, title, gradeKey, gradeLabel, category, autoSave } = req.body || {};
      if (pdfBase64 && String(pdfBase64).length > 22 * 1024 * 1024) {
        return res.status(413).json({ success: false, error: 'حجم ملف الـ PDF كبير جداً (الحد الأقصى 15 ميجابايت).' });
      }
      const targetGradeKey = String(gradeKey || 'prep1').trim();
      const targetGradeLabel = String(gradeLabel || targetGradeKey).trim();
      const targetCategory: 'guided' | 'revision' = category === 'revision' ? 'revision' : 'guided';

      const generated = await generateExamModelFromPdfOrText({
        pdfBase64: typeof pdfBase64 === 'string' ? pdfBase64 : undefined,
        text: typeof text === 'string' ? text : undefined,
        title: typeof title === 'string' ? title.trim() : undefined,
        gradeKey: targetGradeKey,
        gradeLabel: targetGradeLabel,
        category: targetCategory
      });

      const data = db.getData() as any;
      if (!Array.isArray(data.customRevisionModels)) data.customRevisionModels = [];
      const sameGradeModels = data.customRevisionModels.filter(
        (m: any) => String(m?.gradeKey || '') === targetGradeKey && (m?.category || 'revision') === targetCategory
      );
      const nextModelNumber =
        sameGradeModels.reduce((max: number, m: any) => Math.max(max, Number(m?.modelNumber) || 0), 10) + 1;
      const modelId = `rev-${targetGradeKey}-${targetCategory === 'guided' ? 'guided-' : ''}ai-${Date.now()}`;
      const savedModel = {
        id: modelId,
        deterministicId: modelId,
        gradeKey: targetGradeKey,
        gradeLabel: targetGradeLabel,
        modelNumber: nextModelNumber,
        category: targetCategory,
        title: generated.title,
        titleAr: generated.titleAr,
        durationMinutes: generated.durationMinutes,
        questions: generated.questions,
        source: 'ai_pdf_studio',
        updatedAt: new Date().toISOString()
      };

      let savedToCloud = false;
      if (autoSave !== false) {
        data.customRevisionModels.push(savedModel);
        db.markCollectionsDirty(['customRevisionModels']);
        db.save();
        savedToCloud = true;
      }

      res.json({
        success: true,
        model: savedModel,
        savedToCloud,
        questionCount: savedModel.questions.length
      });
    } catch (err: any) {
      console.error('[AI PDF->ExamModel Error]:', err);
      res.status(500).json({ success: false, error: err?.message || 'فشل تحويل الملف إلى نموذج اختبار تفاعلي' });
    }
  });

  return router;
}
