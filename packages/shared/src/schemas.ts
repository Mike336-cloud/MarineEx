import { z } from 'zod';
import {
  AvailabilityStatus,
  CompensationType,
  OpportunityType,
  OrganisationType,
  ProficiencyLevel,
  SensitivityLevel,
  ServiceUrgency,
  TechnicalAssistanceStatus,
  KnowledgeLearningLevel,
  MachineryKnowledgeStatus,
  MachineryResourceType,
  MachinerySectionType,
  ResourceSourceAuthority,
  TrainingDeliveryMode,
  UserRole,
  WorkMode,
} from './enums';

export const SELF_REGISTRABLE_ROLES = [
  UserRole.CANDIDATE,
  UserRole.EMPLOYER,
  UserRole.TRAINING_PROVIDER,
  UserRole.SERVICE_PROVIDER,
] as const;

export const RegisterSchema = z.object({
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  role: z.enum(SELF_REGISTRABLE_ROLES),
  organisationName: z.string().trim().min(2).max(150).optional(),
});

export const LoginSchema = z.object({
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const ForgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
});

export const ResetPasswordSchema = z.object({
  token: z.string().trim().min(10, 'Reset token is required'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
});

export const UpdateCandidateProfileSchema = z.object({
  headline: z.string().trim().min(3).max(160),
  bio: z.string().trim().min(10).max(2000),
  location: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(40).optional().nullable(),
  yearsExperience: z.coerce.number().int().min(0).max(60),
  cadetsLevel: z.string().trim().max(80).optional().nullable(),
  isPublic: z.boolean().default(true),
  seafarerNoticeAccepted: z.boolean().default(true),
  availabilityStatus: z.nativeEnum(AvailabilityStatus).optional(),
  preferredWorkMode: z.nativeEnum(WorkMode).optional(),
  hoursPerWeek: z.coerce.number().int().min(1).max(80).optional().nullable(),
});

export const AddUserSkillSchema = z.object({
  skillId: z.string().min(1),
  proficiency: z.nativeEnum(ProficiencyLevel),
  yearsUsed: z.coerce.number().int().min(0).max(50).default(1),
});

const optionalPositiveNumber = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? null : v),
  z.coerce.number().positive().nullable().optional(),
);

const optionalNonNegativeNumber = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? null : v),
  z.coerce.number().nonnegative().nullable().optional(),
);

export const CreateOpportunitySchema = z.object({
  title: z.string().trim().min(5).max(160),
  description: z.string().trim().min(20).max(5000),
  opportunityType: z.nativeEnum(OpportunityType),
  location: z.string().trim().min(2).max(120),
  workMode: z.nativeEnum(WorkMode),
  duration: z.string().trim().min(2).max(100),
  schedule: z.string().trim().min(2).max(120),
  compensationType: z.nativeEnum(CompensationType),
  compensationMin: optionalNonNegativeNumber,
  compensationMax: optionalNonNegativeNumber,
  currency: z.string().trim().min(3).max(6).default('KES'),
  applicationDeadline: z.string().min(1),
  qualificationRequirements: z.string().trim().min(5).max(1500),
  deliverablesSummary: z.string().trim().min(5).max(2000),
  supervisionRequirements: z.string().trim().min(3).max(1500),
  safetyRequirements: z.string().trim().min(3).max(1500),
  skillIds: z.array(z.string().min(1)).min(1, 'Select at least one required skill'),
  publishNow: z.boolean().optional(),
});

export const CreateApplicationSchema = z.object({
  coverNote: z.string().trim().min(20, 'Provide at least 20 characters explaining your fit').max(3000),
  relevantExperience: z.string().trim().min(10).max(2000),
  availabilityNote: z.string().trim().min(3).max(500),
  proposedBudget: optionalPositiveNumber,
  estimatedDuration: z.string().trim().max(100).optional().nullable(),
  approachSummary: z.string().trim().max(2000).optional().nullable(),
});

export const CreateMilestoneSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(5).max(1500),
  dueDate: z.string().optional().nullable(),
  amount: optionalNonNegativeNumber,
});

export const SubmitDeliverableSchema = z.object({
  milestoneId: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : v),
    z.string().nullable().optional(),
  ),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(2000),
  artifactUrl: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : v),
    z.string().trim().max(500).nullable().optional(),
  ),
});

export const CreateReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(1500),
});

export const CreateOrganisationSchema = z.object({
  name: z.string().trim().min(2).max(150),
  type: z.nativeEnum(OrganisationType),
  registrationNumber: z.string().trim().max(80).optional().nullable(),
  location: z.string().trim().min(2).max(120),
  website: z.string().trim().max(255).optional().nullable(),
  description: z.string().trim().min(10).max(2000),
});

export const CreateTechnicalServiceRequestSchema = z.object({
  categoryId: z.string().min(1),
  title: z.string().trim().min(5).max(160),
  description: z.string().trim().min(15).max(3000),
  restrictedDetails: z.string().trim().max(3000).optional().nullable(),
  equipmentType: z.string().trim().min(2).max(160),
  urgency: z.nativeEnum(ServiceUrgency),
  location: z.string().trim().min(2).max(120),
  requiredExpertise: z.string().trim().min(3).max(1000),
  sensitivityLevel: z.nativeEnum(SensitivityLevel).default(SensitivityLevel.RESTRICTED_ORG),
});

export const CreateTrainingOpportunitySchema = z.object({
  title: z.string().trim().min(5).max(160),
  description: z.string().trim().min(15).max(3000),
  requirements: z.string().trim().min(5).max(1500),
  location: z.string().trim().min(2).max(120),
  deliveryMode: z.nativeEnum(TrainingDeliveryMode),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  capacity: z.coerce.number().int().min(1).max(500),
  feeAmount: z.coerce.number().nonnegative().default(0),
  currency: z.string().trim().min(3).max(6).default('KES'),
});

export const CreateMachineryCategorySchema = z.object({
  code: z.string().trim().min(1).max(10).toUpperCase(),
  name: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(1000),
  displayOrder: z.coerce.number().int().min(0).default(0),
});

export const CreateMachineryManufacturerSchema = z.object({
  name: z.string().trim().min(2).max(160),
  country: z.string().trim().max(100).optional().nullable(),
  website: z.string().trim().url('Valid URL required').optional().nullable(),
  verificationNotes: z.string().trim().max(1000).optional().nullable(),
});

export const CreateMachineryModelSchema = z.object({
  manufacturerId: z.string().min(1),
  machineryId: z.string().optional().nullable(),
  modelName: z.string().trim().min(1).max(160),
  modelFamily: z.string().trim().max(160).optional().nullable(),
  classification: z.string().trim().max(160).optional().nullable(),
  sourceNotes: z.string().trim().max(1000).optional().nullable(),
});

export const CreateMachinerySchema = z.object({
  categoryId: z.string().min(1),
  subcategory: z.string().trim().min(2).max(160),
  name: z.string().trim().min(3).max(180),
  classification: z.string().trim().min(2).max(160),
  manufacturerId: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : v),
    z.string().nullable().optional(),
  ),
  modelSummary: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : v),
    z.string().trim().max(180).nullable().optional(),
  ),
  typicalEnvironment: z.string().trim().min(3).max(500),
  summary: z.string().trim().min(20).max(3000),
  diagramUrl: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : v),
    z.string().trim().max(500).nullable().optional(),
  ),
  missingFieldsNotes: z.string().trim().max(2000).optional().nullable(),
});

export const UpsertMachinerySectionSchema = z.object({
  sectionType: z.nativeEnum(MachinerySectionType),
  learningLevel: z.nativeEnum(KnowledgeLearningLevel),
  title: z.string().trim().min(3).max(180),
  content: z.string().trim().min(20).max(8000),
  engineeringNotes: z.string().trim().max(3000).optional().nullable(),
  isGeneralEducational: z.boolean().default(true),
  orderIndex: z.coerce.number().int().min(0).default(1),
});

export const CreateMachineryComponentSchema = z.object({
  name: z.string().trim().min(2).max(160),
  subsystem: z.string().trim().min(2).max(160),
  purpose: z.string().trim().min(10).max(2000),
  technicalNotes: z.string().trim().max(2000).optional().nullable(),
  diagramLabel: z.string().trim().max(40).optional().nullable(),
  orderIndex: z.coerce.number().int().min(0).default(1),
});

export const CreateMachineryResourceSchema = z.object({
  machineryId: z.string().optional().nullable(),
  sectionId: z.string().optional().nullable(),
  manufacturerId: z.string().optional().nullable(),
  title: z.string().trim().min(3).max(200),
  publisher: z.string().trim().min(2).max(160),
  publicationDate: z.string().trim().max(40).optional().nullable(),
  resourceType: z.nativeEnum(MachineryResourceType),
  sourceAuthority: z.nativeEnum(ResourceSourceAuthority),
  sourceUrl: z.string().trim().url('Valid source URL required'),
  accessStatus: z.enum(['PUBLIC', 'REGISTERED_USERS', 'RESTRICTED']).default('PUBLIC'),
  isOfficialManufacturer: z.boolean().default(false),
});

export const CreateTechnicalAssistanceRequestSchema = z.object({
  machineryId: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : v),
    z.string().nullable().optional(),
  ),
  machineryName: z.string().trim().min(2).max(180),
  manufacturerName: z.string().trim().max(160).optional().nullable(),
  modelName: z.string().trim().max(160).optional().nullable(),
  technicalCategory: z.string().trim().min(2).max(120),
  issueTitle: z.string().trim().min(5).max(180),
  description: z.string().trim().min(15).max(3000),
  attachmentUrl: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : v),
    z.string().trim().max(500).nullable().optional(),
  ),
  preferredContact: z.string().trim().min(2).max(120),
});

export const AskMarineAiSchema = z.object({
  question: z.string().trim().min(4, 'Enter a technical question (min 4 chars)').max(1200),
  machineryId: z.string().optional().nullable(),
  componentId: z.string().optional().nullable(),
  learningLevel: z.nativeEnum(KnowledgeLearningLevel).default(KnowledgeLearningLevel.BEGINNER),
});

export const BulkImportMachinerySchema = z.object({
  items: z
    .array(
      z.object({
        categoryCode: z.string().trim().min(1).max(10),
        subcategory: z.string().trim().min(2).max(160),
        name: z.string().trim().min(3).max(180),
        classification: z.string().trim().min(2).max(160),
        typicalEnvironment: z.string().trim().min(3).max(500),
        summary: z.string().trim().min(20).max(3000),
        missingFieldsNotes: z.string().trim().max(2000).optional(),
      }),
    )
    .min(1)
    .max(50),
});

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
export type CreateOpportunityInput = z.infer<typeof CreateOpportunitySchema>;
export type CreateApplicationInput = z.infer<typeof CreateApplicationSchema>;
export type CreateTechnicalServiceRequestInput = z.infer<typeof CreateTechnicalServiceRequestSchema>;
export type CreateTrainingOpportunityInput = z.infer<typeof CreateTrainingOpportunitySchema>;
export type CreateMachineryInput = z.infer<typeof CreateMachinerySchema>;
export type CreateTechnicalAssistanceInput = z.infer<typeof CreateTechnicalAssistanceRequestSchema>;
export type AskMarineAiInput = z.infer<typeof AskMarineAiSchema>;
export type MachineryKnowledgeStatusType = MachineryKnowledgeStatus;
export type TechnicalAssistanceStatusType = TechnicalAssistanceStatus;

