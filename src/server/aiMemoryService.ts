/**
 * Nagah AI — Structured AI Memory Service
 * Manages structured, validated, traceable AI memory records without saving unlimited raw chats.
 */

import { AiMemoryRecord, AiMemoryType, AiMemoryWriteType } from '../types/aiMemory';

class AiMemoryService {
  private memoryRecords: AiMemoryRecord[] = [
    {
      memoryId: 'MEM_001',
      studentId: 'STU_101',
      memoryType: 'LONG_TERM_LEARNING_MEMORY',
      writeType: 'STUDENT_MASTERED_TOPIC',
      summaryArabic: 'أظهر إتقاناً كاملاً لمفهوم الحلقات التكرارية البسيطة وتجاوز التمارين القياسية بنجاح.',
      validatedBy: 'SYSTEM_VALIDATOR_01',
      traceToken: 'TRC-9821-PY',
      createdAt: new Date(Date.now() - 172800000).toISOString(),
    },
    {
      memoryId: 'MEM_002',
      studentId: 'STU_103',
      memoryType: 'RECENT_LEARNING_MEMORY',
      writeType: 'STUDENT_RECURRING_ERROR',
      summaryArabic: 'تم رصد تكرار الخطأ في بناء فهارس المصفوفات ويبدو أنه بحاجة لتمارين بصرية تفاعلية.',
      validatedBy: 'TRN_001',
      traceToken: 'TRC-4412-ERR',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ];

  public getMemoriesForStudent(studentId?: string): AiMemoryRecord[] {
    if (!studentId) return this.memoryRecords;
    return this.memoryRecords.filter(m => m.studentId === studentId);
  }

  public recordValidatedMemory(data: {
    studentId?: string;
    memoryType: AiMemoryType;
    writeType: AiMemoryWriteType;
    summaryArabic: string;
    validatedBy: string;
  }): AiMemoryRecord {
    const record: AiMemoryRecord = {
      memoryId: `MEM_${Date.now()}`,
      studentId: data.studentId,
      memoryType: data.memoryType,
      writeType: data.writeType,
      summaryArabic: data.summaryArabic,
      validatedBy: data.validatedBy,
      traceToken: `TRC-${Math.floor(1000 + Math.random() * 9000)}-VAL`,
      createdAt: new Date().toISOString(),
    };
    this.memoryRecords.unshift(record);
    return record;
  }
}

export const aiMemoryService = new AiMemoryService();
