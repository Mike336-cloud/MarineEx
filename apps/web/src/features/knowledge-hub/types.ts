export type KnowledgeLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export interface MachineryCategorySummary {
  id: string;
  code: string;
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
  _count?: { machinery: number };
}

export interface MachineryManufacturerSummary {
  id: string;
  name: string;
  slug: string;
  country?: string | null;
  website?: string | null;
  verificationNotes?: string | null;
  isVerified: boolean;
}

export interface MachineryModelSummary {
  id: string;
  modelName: string;
  modelFamily?: string | null;
  classification?: string | null;
  sourceNotes?: string | null;
  isVerified: boolean;
}

export interface MachineryApplicationItem {
  id: string;
  industrySector: string;
  applicationTitle: string;
  description: string;
}

export interface MachineryComponentItem {
  id: string;
  name: string;
  subsystem: string;
  purpose: string;
  technicalNotes?: string | null;
  diagramLabel?: string | null;
  orderIndex: number;
}

export interface MachineryKnowledgeSectionItem {
  id: string;
  sectionType: string;
  learningLevel: KnowledgeLevel;
  title: string;
  content: string;
  engineeringNotes?: string | null;
  isGeneralEducational: boolean;
  orderIndex: number;
}

export interface MachineryResourceItem {
  id: string;
  machineryId?: string | null;
  manufacturerId?: string | null;
  title: string;
  resourceType: string;
  publisher: string;
  publicationDate?: string | null;
  sourceAuthority: string;
  sourceUrl: string;
  accessStatus: string;
  isOfficialManufacturer: boolean;
  verificationStatus: string;
  status: string;
  machinery?: {
    id: string;
    name: string;
    slug: string;
    category?: { id: string; name: string };
  } | null;
  manufacturer?: { id: string; name: string } | null;
}

export interface MachinerySkillLinkItem {
  id: string;
  relevanceNotes?: string | null;
  skill: {
    id: string;
    name: string;
    slug: string;
    category: string;
  };
}

export interface MachineryTrainingLinkItem {
  id: string;
  notes?: string | null;
  trainingOpportunity: {
    id: string;
    title: string;
    location: string;
    deliveryMode: string;
    startDate: string;
    provider: {
      organisation: { name: string };
    };
  };
}

export interface MachineryListItem {
  id: string;
  name: string;
  slug: string;
  subcategory: string;
  classification: string;
  modelSummary?: string | null;
  typicalEnvironment: string;
  summary: string;
  diagramUrl?: string | null;
  status: string;
  verificationNotes?: string | null;
  missingFieldsNotes?: string | null;
  reviewedAt?: string | null;
  publishedAt?: string | null;
  category: {
    id: string;
    code: string;
    name: string;
    slug: string;
  };
  manufacturer?: {
    id: string;
    name: string;
    isVerified: boolean;
  } | null;
  _count?: {
    components: number;
    resources: number;
    sections: number;
  };
}

export interface MachineryDetail extends MachineryListItem {
  authorId: string;
  reviewerId?: string | null;
  manufacturer?: MachineryManufacturerSummary | null;
  models: MachineryModelSummary[];
  applications: MachineryApplicationItem[];
  components: MachineryComponentItem[];
  sections: MachineryKnowledgeSectionItem[];
  resources: MachineryResourceItem[];
  skills: MachinerySkillLinkItem[];
  trainingLinks: MachineryTrainingLinkItem[];
  reviewer?: { id: string; fullName: string } | null;
  author?: { id: string; fullName: string } | null;
  reviews: Array<{
    id: string;
    decision: string;
    notes: string;
    createdAt: string;
    reviewer: { fullName: string };
  }>;
  versions: Array<{
    id: string;
    versionNumber: number;
    changeSummary: string;
    createdAt: string;
  }>;
}

export interface MarineAiCitationItem {
  machineryId: string;
  machineryName: string;
  slug: string;
  categoryName: string;
  sectionTitle: string;
  learningLevel: string;
  verificationNote: string;
}

export interface MarineAiReferenceItem {
  title: string;
  publisher: string;
  resourceType: string;
  sourceUrl: string;
  isOfficialManufacturer: boolean;
}

export interface MarineAiResponseData {
  answer: string;
  learningLevel: KnowledgeLevel;
  mode: 'openai-rag' | 'grounded-retrieval' | 'safety-guardrail';
  uncertaintyNotice: string;
  safetyNotice: string;
  citations: MarineAiCitationItem[];
  references: MarineAiReferenceItem[];
}

export interface TechnicalLiaisonItem {
  id: string;
  userId: string;
  specialties: string;
  credentialsSummary?: string | null;
  isVerified: boolean;
  isActive: boolean;
  user?: { id: string; fullName: string; email?: string } | null;
  organisation?: { id: string; name: string } | null;
}

export interface TechnicalAssistanceItem {
  id: string;
  machineryId?: string | null;
  requesterId: string;
  machineryName: string;
  manufacturerName?: string | null;
  modelName?: string | null;
  technicalCategory: string;
  issueTitle: string;
  description: string;
  attachmentUrl?: string | null;
  preferredContact: string;
  status: string;
  resolutionNotes?: string | null;
  createdAt: string;
  updatedAt: string;
  machinery?: { id: string; name: string; slug: string } | null;
  liaison?: TechnicalLiaisonItem | null;
  requester?: { id: string; fullName: string; email: string };
}
