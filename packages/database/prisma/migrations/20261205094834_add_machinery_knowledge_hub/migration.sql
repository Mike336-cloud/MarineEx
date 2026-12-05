-- CreateEnum
CREATE TYPE "MachineryKnowledgeStatus" AS ENUM ('DRAFT', 'UNDER_REVIEW', 'VERIFIED', 'PUBLISHED', 'NEEDS_UPDATE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "KnowledgeLearningLevel" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');

-- CreateEnum
CREATE TYPE "MachinerySectionType" AS ENUM ('DESCRIPTION', 'WORKING_PRINCIPLES', 'OPERATION', 'MAINTENANCE', 'FAULTS_DIAGNOSTICS', 'SAFETY_LIMITATIONS', 'SKILLS_TRAINING');

-- CreateEnum
CREATE TYPE "MachineryResourceType" AS ENUM ('OFFICIAL_MANUAL', 'MANUFACTURER_DOC', 'DATASHEET', 'ENGINEERING_PUBLICATION', 'TRAINING_DOC', 'STANDARD_REGULATORY', 'TECHNICAL_DIAGRAM');

-- CreateEnum
CREATE TYPE "ResourceSourceAuthority" AS ENUM ('OFFICIAL_MANUFACTURER', 'CLASSIFICATION_SOCIETY', 'STANDARDS_BODY', 'ENGINEERING_PUBLICATION', 'EDUCATIONAL_INSTITUTION', 'THIRD_PARTY_EDUCATIONAL');

-- CreateEnum
CREATE TYPE "KnowledgeReviewDecision" AS ENUM ('APPROVED', 'REJECTED', 'CHANGES_REQUESTED');

-- CreateEnum
CREATE TYPE "TechnicalAssistanceStatus" AS ENUM ('SUBMITTED', 'UNDER_REVIEW', 'AWAITING_INFORMATION', 'ASSIGNED', 'RESOLVED', 'CLOSED');

-- CreateTable
CREATE TABLE "MachineryCategory" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MachineryCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MachineryManufacturer" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "country" TEXT,
    "website" TEXT,
    "verificationNotes" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MachineryManufacturer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MachineryModel" (
    "id" TEXT NOT NULL,
    "manufacturerId" TEXT NOT NULL,
    "machineryId" TEXT,
    "modelName" TEXT NOT NULL,
    "modelFamily" TEXT,
    "classification" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "sourceNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MachineryModel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Machinery" (
    "id" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "subcategory" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "classification" TEXT NOT NULL,
    "manufacturerId" TEXT,
    "modelSummary" TEXT,
    "typicalEnvironment" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "diagramUrl" TEXT,
    "missingFieldsNotes" TEXT,
    "status" "MachineryKnowledgeStatus" NOT NULL DEFAULT 'DRAFT',
    "isSyntheticDemo" BOOLEAN NOT NULL DEFAULT false,
    "authorId" TEXT NOT NULL,
    "reviewerId" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "verificationNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Machinery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MachineryApplication" (
    "id" TEXT NOT NULL,
    "machineryId" TEXT NOT NULL,
    "industrySector" TEXT NOT NULL,
    "applicationTitle" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MachineryApplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MachineryComponent" (
    "id" TEXT NOT NULL,
    "machineryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "subsystem" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "technicalNotes" TEXT,
    "diagramLabel" TEXT,
    "orderIndex" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MachineryComponent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MachineryKnowledgeSection" (
    "id" TEXT NOT NULL,
    "machineryId" TEXT NOT NULL,
    "sectionType" "MachinerySectionType" NOT NULL,
    "learningLevel" "KnowledgeLearningLevel" NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "engineeringNotes" TEXT,
    "isGeneralEducational" BOOLEAN NOT NULL DEFAULT true,
    "orderIndex" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MachineryKnowledgeSection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MachineryResource" (
    "id" TEXT NOT NULL,
    "machineryId" TEXT,
    "sectionId" TEXT,
    "manufacturerId" TEXT,
    "title" TEXT NOT NULL,
    "publisher" TEXT NOT NULL,
    "publicationDate" TEXT,
    "resourceType" "MachineryResourceType" NOT NULL,
    "sourceAuthority" "ResourceSourceAuthority" NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "accessStatus" TEXT NOT NULL DEFAULT 'PUBLIC',
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "status" "MachineryKnowledgeStatus" NOT NULL DEFAULT 'DRAFT',
    "isOfficialManufacturer" BOOLEAN NOT NULL DEFAULT false,
    "submittedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MachineryResource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MachinerySkill" (
    "id" TEXT NOT NULL,
    "machineryId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "relevanceNotes" TEXT,

    CONSTRAINT "MachinerySkill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MachineryTrainingLink" (
    "id" TEXT NOT NULL,
    "machineryId" TEXT NOT NULL,
    "trainingOpportunityId" TEXT NOT NULL,
    "notes" TEXT,

    CONSTRAINT "MachineryTrainingLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgeReview" (
    "id" TEXT NOT NULL,
    "machineryId" TEXT NOT NULL,
    "reviewerId" TEXT NOT NULL,
    "decision" "KnowledgeReviewDecision" NOT NULL,
    "notes" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KnowledgeReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgeVersion" (
    "id" TEXT NOT NULL,
    "machineryId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "editedById" TEXT NOT NULL,
    "changeSummary" TEXT NOT NULL,
    "snapshotJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KnowledgeVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TechnicalLiaison" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "organisationId" TEXT,
    "specialties" TEXT NOT NULL,
    "credentialsSummary" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TechnicalLiaison_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TechnicalAssistanceRequest" (
    "id" TEXT NOT NULL,
    "machineryId" TEXT,
    "requesterId" TEXT NOT NULL,
    "liaisonId" TEXT,
    "machineryName" TEXT NOT NULL,
    "manufacturerName" TEXT,
    "modelName" TEXT,
    "technicalCategory" TEXT NOT NULL,
    "issueTitle" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "attachmentUrl" TEXT,
    "preferredContact" TEXT NOT NULL,
    "status" "TechnicalAssistanceStatus" NOT NULL DEFAULT 'SUBMITTED',
    "resolutionNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TechnicalAssistanceRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MachineryCategory_code_key" ON "MachineryCategory"("code");

-- CreateIndex
CREATE UNIQUE INDEX "MachineryCategory_name_key" ON "MachineryCategory"("name");

-- CreateIndex
CREATE UNIQUE INDEX "MachineryCategory_slug_key" ON "MachineryCategory"("slug");

-- CreateIndex
CREATE INDEX "MachineryCategory_isActive_displayOrder_idx" ON "MachineryCategory"("isActive", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "MachineryManufacturer_name_key" ON "MachineryManufacturer"("name");

-- CreateIndex
CREATE UNIQUE INDEX "MachineryManufacturer_slug_key" ON "MachineryManufacturer"("slug");

-- CreateIndex
CREATE INDEX "MachineryModel_machineryId_idx" ON "MachineryModel"("machineryId");

-- CreateIndex
CREATE UNIQUE INDEX "MachineryModel_manufacturerId_modelName_key" ON "MachineryModel"("manufacturerId", "modelName");

-- CreateIndex
CREATE UNIQUE INDEX "Machinery_slug_key" ON "Machinery"("slug");

-- CreateIndex
CREATE INDEX "Machinery_categoryId_status_idx" ON "Machinery"("categoryId", "status");

-- CreateIndex
CREATE INDEX "Machinery_status_publishedAt_idx" ON "Machinery"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "Machinery_name_idx" ON "Machinery"("name");

-- CreateIndex
CREATE INDEX "MachineryApplication_machineryId_idx" ON "MachineryApplication"("machineryId");

-- CreateIndex
CREATE INDEX "MachineryComponent_machineryId_orderIndex_idx" ON "MachineryComponent"("machineryId", "orderIndex");

-- CreateIndex
CREATE INDEX "MachineryComponent_name_idx" ON "MachineryComponent"("name");

-- CreateIndex
CREATE INDEX "MachineryKnowledgeSection_machineryId_learningLevel_idx" ON "MachineryKnowledgeSection"("machineryId", "learningLevel");

-- CreateIndex
CREATE UNIQUE INDEX "MachineryKnowledgeSection_machineryId_sectionType_learningL_key" ON "MachineryKnowledgeSection"("machineryId", "sectionType", "learningLevel");

-- CreateIndex
CREATE INDEX "MachineryResource_machineryId_status_idx" ON "MachineryResource"("machineryId", "status");

-- CreateIndex
CREATE INDEX "MachineryResource_resourceType_verificationStatus_idx" ON "MachineryResource"("resourceType", "verificationStatus");

-- CreateIndex
CREATE UNIQUE INDEX "MachinerySkill_machineryId_skillId_key" ON "MachinerySkill"("machineryId", "skillId");

-- CreateIndex
CREATE UNIQUE INDEX "MachineryTrainingLink_machineryId_trainingOpportunityId_key" ON "MachineryTrainingLink"("machineryId", "trainingOpportunityId");

-- CreateIndex
CREATE INDEX "KnowledgeReview_machineryId_createdAt_idx" ON "KnowledgeReview"("machineryId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "KnowledgeVersion_machineryId_versionNumber_key" ON "KnowledgeVersion"("machineryId", "versionNumber");

-- CreateIndex
CREATE UNIQUE INDEX "TechnicalLiaison_userId_key" ON "TechnicalLiaison"("userId");

-- CreateIndex
CREATE INDEX "TechnicalAssistanceRequest_status_createdAt_idx" ON "TechnicalAssistanceRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "TechnicalAssistanceRequest_requesterId_idx" ON "TechnicalAssistanceRequest"("requesterId");

-- AddForeignKey
ALTER TABLE "MachineryModel" ADD CONSTRAINT "MachineryModel_manufacturerId_fkey" FOREIGN KEY ("manufacturerId") REFERENCES "MachineryManufacturer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MachineryModel" ADD CONSTRAINT "MachineryModel_machineryId_fkey" FOREIGN KEY ("machineryId") REFERENCES "Machinery"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Machinery" ADD CONSTRAINT "Machinery_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "MachineryCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Machinery" ADD CONSTRAINT "Machinery_manufacturerId_fkey" FOREIGN KEY ("manufacturerId") REFERENCES "MachineryManufacturer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Machinery" ADD CONSTRAINT "Machinery_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Machinery" ADD CONSTRAINT "Machinery_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MachineryApplication" ADD CONSTRAINT "MachineryApplication_machineryId_fkey" FOREIGN KEY ("machineryId") REFERENCES "Machinery"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MachineryComponent" ADD CONSTRAINT "MachineryComponent_machineryId_fkey" FOREIGN KEY ("machineryId") REFERENCES "Machinery"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MachineryKnowledgeSection" ADD CONSTRAINT "MachineryKnowledgeSection_machineryId_fkey" FOREIGN KEY ("machineryId") REFERENCES "Machinery"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MachineryResource" ADD CONSTRAINT "MachineryResource_machineryId_fkey" FOREIGN KEY ("machineryId") REFERENCES "Machinery"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MachineryResource" ADD CONSTRAINT "MachineryResource_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "MachineryKnowledgeSection"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MachineryResource" ADD CONSTRAINT "MachineryResource_manufacturerId_fkey" FOREIGN KEY ("manufacturerId") REFERENCES "MachineryManufacturer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MachineryResource" ADD CONSTRAINT "MachineryResource_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MachinerySkill" ADD CONSTRAINT "MachinerySkill_machineryId_fkey" FOREIGN KEY ("machineryId") REFERENCES "Machinery"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MachinerySkill" ADD CONSTRAINT "MachinerySkill_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MachineryTrainingLink" ADD CONSTRAINT "MachineryTrainingLink_machineryId_fkey" FOREIGN KEY ("machineryId") REFERENCES "Machinery"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MachineryTrainingLink" ADD CONSTRAINT "MachineryTrainingLink_trainingOpportunityId_fkey" FOREIGN KEY ("trainingOpportunityId") REFERENCES "TrainingOpportunity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KnowledgeReview" ADD CONSTRAINT "KnowledgeReview_machineryId_fkey" FOREIGN KEY ("machineryId") REFERENCES "Machinery"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KnowledgeReview" ADD CONSTRAINT "KnowledgeReview_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KnowledgeVersion" ADD CONSTRAINT "KnowledgeVersion_machineryId_fkey" FOREIGN KEY ("machineryId") REFERENCES "Machinery"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KnowledgeVersion" ADD CONSTRAINT "KnowledgeVersion_editedById_fkey" FOREIGN KEY ("editedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TechnicalLiaison" ADD CONSTRAINT "TechnicalLiaison_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TechnicalLiaison" ADD CONSTRAINT "TechnicalLiaison_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TechnicalAssistanceRequest" ADD CONSTRAINT "TechnicalAssistanceRequest_machineryId_fkey" FOREIGN KEY ("machineryId") REFERENCES "Machinery"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TechnicalAssistanceRequest" ADD CONSTRAINT "TechnicalAssistanceRequest_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TechnicalAssistanceRequest" ADD CONSTRAINT "TechnicalAssistanceRequest_liaisonId_fkey" FOREIGN KEY ("liaisonId") REFERENCES "TechnicalLiaison"("id") ON DELETE SET NULL ON UPDATE CASCADE;
