/**
 * Nagah AI — Center Knowledge Base Service
 * Manages approved internal center knowledge documents, ingestion, and AI retrieval priority.
 */

import { KnowledgeDocument, KnowledgeApprovalStatus, KnowledgeCategory } from '../types/centerKnowledge';

class CenterKnowledgeService {
  private documents: KnowledgeDocument[] = [
    {
      documentId: 'DOC_001',
      titleArabic: 'دليل سياسات التدريب البرمجي بمركز النجاح',
      category: 'POLICY',
      source: 'إدارة التطوير الأكاديمي',
      version: '2.1',
      status: 'APPROVED',
      approvedBy: 'د. إبراهيم النجاح',
      createdAt: new Date(Date.now() - 2592000000).toISOString(),
      updatedAt: new Date(Date.now() - 864000000).toISOString(),
      contentReference: 'يلتزم المدربون بتقديم أمثلة عملية تفاعلية وتطبيق نظام تحدي السرعة (Kahoot) بنهاية كل جلسة.',
    },
    {
      documentId: 'DOC_002',
      titleArabic: 'منهج دورة بايثون المتقدمة - الهياكل والبيانات',
      category: 'CURRICULUM',
      source: 'قسم المناهج وتقنية المعلومات',
      version: '3.0',
      status: 'APPROVED',
      approvedBy: 'لجنة المناهج المركزية',
      createdAt: new Date(Date.now() - 5184000000).toISOString(),
      updatedAt: new Date(Date.now() - 1728000000).toISOString(),
      contentReference: 'تتضمن الوحدة الثالثة دراسة القواميس (Dictionaries)، الحلقات المتداخلة (Nested Loops)، واستبعاد القيم الشاذة.',
    },
    {
      documentId: 'DOC_003',
      titleArabic: 'بنك الأسئلة المعتمد - حلقات التكرار والشروط',
      category: 'APPROVED_QUESTION',
      source: 'فريق الجودة التعليمية',
      version: '1.4',
      status: 'APPROVED',
      approvedBy: 'مشرف الجودة',
      createdAt: new Date(Date.now() - 1000000000).toISOString(),
      updatedAt: new Date(Date.now() - 500000000).toISOString(),
      contentReference: 'تتضمن الأسئلة مستويات تأسيسية، قياسية، ومتقدمة مع شرح تفصيلي لتصحيح المفاهيم الخاطئة الشائعة.',
    },
  ];

  public getAllDocuments(): KnowledgeDocument[] {
    return this.documents;
  }

  public getApprovedDocuments(): KnowledgeDocument[] {
    return this.documents.filter(d => d.status === 'APPROVED');
  }

  public getDocumentById(documentId: string): KnowledgeDocument | undefined {
    return this.documents.find(d => d.documentId === documentId);
  }

  public addDocument(doc: Omit<KnowledgeDocument, 'documentId' | 'createdAt' | 'updatedAt'>): KnowledgeDocument {
    const newDoc: KnowledgeDocument = {
      ...doc,
      documentId: `DOC_${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.documents.unshift(newDoc);
    return newDoc;
  }

  public updateApprovalStatus(documentId: string, status: KnowledgeApprovalStatus, approvedBy?: string): KnowledgeDocument | null {
    const doc = this.documents.find(d => d.documentId === documentId);
    if (!doc) return null;
    doc.status = status;
    if (approvedBy) doc.approvedBy = approvedBy;
    doc.updatedAt = new Date().toISOString();
    return doc;
  }

  public searchKnowledge(query: string): KnowledgeDocument[] {
    const q = query.toLowerCase();
    return this.documents.filter(
      d => d.status === 'APPROVED' && (d.titleArabic.toLowerCase().includes(q) || d.contentReference.toLowerCase().includes(q))
    );
  }
}

export const centerKnowledgeService = new CenterKnowledgeService();
