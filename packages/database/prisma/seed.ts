import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import {
  ApplicationStatus,
  AvailabilityStatus,
  CompensationType,
  DeliverableStatus,
  EngagementStatus,
  KnowledgeAccessScope,
  KnowledgeReviewStatus,
  MilestoneStatus,
  NotificationType,
  OpportunityStatus,
  OpportunityType,
  OrganisationMemberRole,
  OrganisationType,
  PaymentStatus,
  PrismaClient,
  ProficiencyLevel,
  SensitivityLevel,
  ServiceAssignmentStatus,
  ServiceRequestStatus,
  ServiceUrgency,
  TrainingApplicationStatus,
  TrainingCompletionStatus,
  TrainingDeliveryMode,
  TrainingOpportunityStatus,
  UserRole,
  UserStatus,
  VerificationStatus,
  VerificationTargetType,
  WorkMode,
} from '@prisma/client';
import { seedMachineryKnowledgeHub } from './machinery-seed';

function loadRootEnvIfPresent(): void {
  const envPath = path.resolve(__dirname, '../../../.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let val = line.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

loadRootEnvIfPresent();

export function assertDemoSeedAllowed(): void {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('DEMO_SEED_BLOCKED: Demo seed data must never be seeded into production.');
  }
  if (process.env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error(
      'DEMO_SEED_BLOCKED: Set ALLOW_DEMO_SEED=true in local/dev/test environments to run demo seeding.',
    );
  }
}

const prisma = new PrismaClient();

async function main(): Promise<void> {
  assertDemoSeedAllowed();

  const demoPassword = process.env.DEMO_SEED_PASSWORD ?? 'MaritimeDemo!2026';
  const passwordHash = await bcrypt.hash(demoPassword, 10);

  // 1. Roles
  const rolesData: Array<{ code: UserRole; name: string; description: string }> = [
    {
      code: UserRole.CANDIDATE,
      name: 'Maritime Candidate',
      description: 'Maritime professional, engineer, technician, graduate, student, or cadet.',
    },
    {
      code: UserRole.EMPLOYER,
      name: 'Maritime Employer',
      description: 'Organisation posting opportunities, managing engagements, and requesting services.',
    },
    {
      code: UserRole.TRAINING_PROVIDER,
      name: 'Training Provider',
      description: 'Accredited or recognised maritime training centre.',
    },
    {
      code: UserRole.SERVICE_PROVIDER,
      name: 'Technical Service Provider',
      description: 'Authorised technical service provider responding to maritime service requests.',
    },
    {
      code: UserRole.ADMIN,
      name: 'Platform Administrator',
      description: 'Administrator overseeing verification, moderation, disputes, and audit logs.',
    },
  ];

  const roleMap = new Map<UserRole, string>();
  for (const r of rolesData) {
    const record = await prisma.role.upsert({
      where: { code: r.code },
      update: { name: r.name, description: r.description },
      create: r,
    });
    roleMap.set(r.code, record.id);
  }

  // 2. Skills Catalog
  const skillsSeed = [
    { slug: 'marine-diesel-maintenance', name: 'Marine Diesel Maintenance', category: 'Propulsion' },
    { slug: 'hull-inspection-support', name: 'Hull Inspection Support', category: 'Structural' },
    { slug: 'navigation-systems', name: 'Navigation & Bridge Electronics', category: 'Electronics' },
    { slug: 'stcw-basic-safety', name: 'STCW Basic Safety Familiarisation', category: 'Safety' },
    { slug: 'electrical-troubleshooting', name: 'Marine Electrical Troubleshooting', category: 'Electrical' },
    { slug: 'hydraulic-systems', name: 'Deck & Crane Hydraulic Systems', category: 'Mechanical' },
    { slug: 'technical-documentation', name: 'Technical Documentation & SOPs', category: 'Continuity' },
    { slug: 'cad-engineering-drawings', name: 'CAD & Engineering Schematics', category: 'Engineering' },
    { slug: 'port-operations', name: 'Port & Terminal Operations', category: 'Operations' },
    { slug: 'cargo-logistics', name: 'Maritime Cargo & Yard Logistics', category: 'Logistics' },
    { slug: 'auxiliary-boilers', name: 'Auxiliary Boilers & Piping', category: 'Propulsion' },
    { slug: 'welding-fabrication', name: 'Marine Welding & Fabrication', category: 'Workshop' },
    { slug: 'ndt-visual-inspection', name: 'NDT & Visual Inspection Assist', category: 'Inspection' },
    { slug: 'vhf-gmdss-comms', name: 'VHF / GMDSS Communications', category: 'Electronics' },
    { slug: 'preventive-maintenance-planning', name: 'Preventive Maintenance Planning', category: 'Planning' },
    { slug: 'safety-management-systems', name: 'ISM / Safety Management Systems', category: 'Safety' },
  ];

  const skillBySlug = new Map<string, string>();
  for (const s of skillsSeed) {
    const skill = await prisma.skill.upsert({
      where: { slug: s.slug },
      update: { name: s.name, category: s.category, isActive: true },
      create: s,
    });
    skillBySlug.set(s.slug, skill.id);
  }

  // 3. Technical Service Categories
  const categoriesSeed = [
    {
      slug: 'propulsion-auxiliary-systems',
      name: 'Propulsion & Auxiliary Systems',
      description: 'Main engine diagnostics coordination, auxiliary generators, cooling and fuel subsystems.',
    },
    {
      slug: 'marine-electronics-navigation',
      name: 'Marine Electronics & Navigation',
      description: 'Radar, ECDIS, AIS, echo sounder, and bridge communication calibration liaison.',
    },
    {
      slug: 'hull-structural-inspection',
      name: 'Hull & Structural Inspection',
      description: 'Dry-dock visual inspection coordination, thickness gauging support, and coating logs.',
    },
    {
      slug: 'electrical-automation',
      name: 'Electrical & Automation',
      description: 'Switchboard diagnostics, shore-power interfaces, and alarm monitoring panels.',
    },
    {
      slug: 'cargo-handling-hydraulics',
      name: 'Cargo Handling & Hydraulics',
      description: 'Winch hydraulics, deck cranes, hatch covers, and port terminal handling equipment.',
    },
    {
      slug: 'technical-documentation-continuity',
      name: 'Technical Documentation & Continuity',
      description: 'Maintenance log normalisation, asset inventory handover, and non-hazardous SOP reviews.',
    },
  ];

  const categoryBySlug = new Map<string, string>();
  for (const c of categoriesSeed) {
    const cat = await prisma.technicalServiceCategory.upsert({
      where: { slug: c.slug },
      update: { name: c.name, description: c.description, isActive: true },
      create: c,
    });
    categoryBySlug.set(c.slug, cat.id);
  }

  // 4. Users (1 Admin, 4 Employers, 2 Training Providers, 3 Service Providers, 12 Candidates)
  const usersSeed = [
    {
      id: 'seed-user-admin-1',
      email: 'admin@marinex.demo',
      fullName: 'Amina Mwangi',
      role: UserRole.ADMIN,
    },
    // Employers (4)
    {
      id: 'seed-user-emp-1',
      email: 'hr@coastlinemarine.demo',
      fullName: 'Samuel Kipkemboi',
      role: UserRole.EMPLOYER,
    },
    {
      id: 'seed-user-emp-2',
      email: 'ops@blueharbourrepair.demo',
      fullName: 'Beatrice Wambui',
      role: UserRole.EMPLOYER,
    },
    {
      id: 'seed-user-emp-3',
      email: 'talent@mombasalogistics.demo',
      fullName: 'Hassan Abdalla',
      role: UserRole.EMPLOYER,
    },
    {
      id: 'seed-user-emp-4',
      email: 'eng@kilindiniengineering.demo',
      fullName: 'Patrick Njoroge',
      role: UserRole.EMPLOYER,
    },
    // Training Providers (2)
    {
      id: 'seed-user-tp-1',
      email: 'admissions@coastalskills.demo',
      fullName: 'Miriam Kazungu',
      role: UserRole.TRAINING_PROVIDER,
    },
    {
      id: 'seed-user-tp-2',
      email: 'training@nyaliseafarers.demo',
      fullName: 'Josephat Mwangome',
      role: UserRole.TRAINING_PROVIDER,
    },
    // Technical Service Providers (3)
    {
      id: 'seed-user-sp-1',
      email: 'dispatch@oceanworkstech.demo',
      fullName: 'Daniel Omondi',
      role: UserRole.SERVICE_PROVIDER,
    },
    {
      id: 'seed-user-sp-2',
      email: 'service@reefmarineelectronics.demo',
      fullName: 'Farida Salim',
      role: UserRole.SERVICE_PROVIDER,
    },
    {
      id: 'seed-user-sp-3',
      email: 'support@pwaniinstrumentation.demo',
      fullName: 'George Barasa',
      role: UserRole.SERVICE_PROVIDER,
    },
    // Candidates (12)
    {
      id: 'seed-user-cand-1',
      email: 'juma.otieno@candidate.demo',
      fullName: 'Juma Otieno',
      role: UserRole.CANDIDATE,
    },
    {
      id: 'seed-user-cand-2',
      email: 'fatuma.hassan@candidate.demo',
      fullName: 'Fatuma Hassan',
      role: UserRole.CANDIDATE,
    },
    {
      id: 'seed-user-cand-3',
      email: 'peter.kariuki@candidate.demo',
      fullName: 'Peter Kariuki',
      role: UserRole.CANDIDATE,
    },
    {
      id: 'seed-user-cand-4',
      email: 'halima.omar@candidate.demo',
      fullName: 'Halima Omar',
      role: UserRole.CANDIDATE,
    },
    {
      id: 'seed-user-cand-5',
      email: 'david.mutua@candidate.demo',
      fullName: 'David Mutua',
      role: UserRole.CANDIDATE,
    },
    {
      id: 'seed-user-cand-6',
      email: 'grace.njeri@candidate.demo',
      fullName: 'Grace Njeri',
      role: UserRole.CANDIDATE,
    },
    {
      id: 'seed-user-cand-7',
      email: 'salim.bakari@candidate.demo',
      fullName: 'Salim Bakari',
      role: UserRole.CANDIDATE,
    },
    {
      id: 'seed-user-cand-8',
      email: 'esther.wanjiku@candidate.demo',
      fullName: 'Esther Wanjiku',
      role: UserRole.CANDIDATE,
    },
    {
      id: 'seed-user-cand-9',
      email: 'kevin.odhiambo@candidate.demo',
      fullName: 'Kevin Odhiambo',
      role: UserRole.CANDIDATE,
    },
    {
      id: 'seed-user-cand-10',
      email: 'zainab.ali@candidate.demo',
      fullName: 'Zainab Ali',
      role: UserRole.CANDIDATE,
    },
    {
      id: 'seed-user-cand-11',
      email: 'brian.kiprop@candidate.demo',
      fullName: 'Brian Kiprop',
      role: UserRole.CANDIDATE,
    },
    {
      id: 'seed-user-cand-12',
      email: 'rehema.charo@candidate.demo',
      fullName: 'Rehema Charo',
      role: UserRole.CANDIDATE,
    },
  ];

  for (const u of usersSeed) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {
        fullName: u.fullName,
        role: u.role,
        roleId: roleMap.get(u.role),
        status: UserStatus.ACTIVE,
        passwordHash,
      },
      create: {
        id: u.id,
        email: u.email,
        fullName: u.fullName,
        role: u.role,
        roleId: roleMap.get(u.role),
        status: UserStatus.ACTIVE,
        emailVerifiedAt: new Date('2026-01-10T08:00:00Z'),
        passwordHash,
      },
    });
  }

  // 5. Organisations (Fictional DEMO Mombasa & Kenyan coast ecosystem)
  const orgsSeed = [
    {
      id: 'seed-org-coastline',
      slug: 'coastline-marine-services-demo',
      name: 'Coastline Marine Services (DEMO)',
      type: OrganisationType.MARITIME_EMPLOYER,
      registrationNumber: 'DEMO-KE-MSA-001',
      location: 'Mombasa Island, Kenya',
      website: 'https://coastlinemarine.example.invalid',
      description:
        'Fictional DEMO coastal support vessel operator in Mombasa coordinating harbour tug support, crew logistics, and supervised graduate placements.',
      verificationStatus: VerificationStatus.VERIFIED,
      ownerId: 'seed-user-emp-1',
    },
    {
      id: 'seed-org-blueharbour',
      slug: 'blueharbour-ship-repair-demo',
      name: 'BlueHarbour Ship Repair (DEMO)',
      type: OrganisationType.SHIP_REPAIR,
      registrationNumber: 'DEMO-KE-MSA-002',
      location: 'Kilindini Creek, Mombasa',
      website: 'https://blueharbour.example.invalid',
      description:
        'Fictional DEMO dry-dock and vessel maintenance yard specialising in hull prep, mechanical overhauls, and workshop apprenticeships.',
      verificationStatus: VerificationStatus.VERIFIED,
      ownerId: 'seed-user-emp-2',
    },
    {
      id: 'seed-org-mombasalogistics',
      slug: 'mombasa-maritime-logistics-demo',
      name: 'Mombasa Maritime Logistics (DEMO)',
      type: OrganisationType.PORT_LOGISTICS,
      registrationNumber: 'DEMO-KE-MSA-003',
      location: 'Changamwe, Mombasa',
      website: 'https://mombasalogistics.example.invalid',
      description:
        'Fictional DEMO port-adjacent cargo coordination and marine supply organisation serving East African coastal corridors.',
      verificationStatus: VerificationStatus.VERIFIED,
      ownerId: 'seed-user-emp-3',
    },
    {
      id: 'seed-org-kilindinieng',
      slug: 'kilindini-marine-engineering-demo',
      name: 'Kilindini Marine Engineering (DEMO)',
      type: OrganisationType.MARITIME_EMPLOYER,
      registrationNumber: 'DEMO-KE-MSA-004',
      location: 'Likoni, Mombasa',
      website: 'https://kilindinieng.example.invalid',
      description:
        'Fictional DEMO marine engineering consultancy seeking technical documentation specialists and junior maintenance planners.',
      verificationStatus: VerificationStatus.PENDING,
      ownerId: 'seed-user-emp-4',
    },
    {
      id: 'seed-org-coastalskills',
      slug: 'coastal-skills-training-centre-demo',
      name: 'Coastal Skills Training Centre (DEMO)',
      type: OrganisationType.TRAINING_PROVIDER,
      registrationNumber: 'DEMO-KE-TRN-001',
      location: 'Nyali, Mombasa',
      website: 'https://coastalskills.example.invalid',
      description:
        'Fictional DEMO maritime skills centre running practical diesel familiarisation, safety inductions, and cadet readiness workshops.',
      verificationStatus: VerificationStatus.VERIFIED,
      ownerId: 'seed-user-tp-1',
    },
    {
      id: 'seed-org-nyaliseafarers',
      slug: 'nyali-seafarers-academy-demo',
      name: 'Nyali Seafarers Academy (DEMO)',
      type: OrganisationType.TRAINING_PROVIDER,
      registrationNumber: 'DEMO-KE-TRN-002',
      location: 'Bamburi, Mombasa',
      website: 'https://nyaliseafarers.example.invalid',
      description:
        'Fictional DEMO technical training institute focused on bridge electronics familiarisation and maritime safety management workshops.',
      verificationStatus: VerificationStatus.VERIFIED,
      ownerId: 'seed-user-tp-2',
    },
    {
      id: 'seed-org-oceanworks',
      slug: 'oceanworks-technical-support-demo',
      name: 'OceanWorks Technical Support (DEMO)',
      type: OrganisationType.TECHNICAL_SERVICE_PROVIDER,
      registrationNumber: 'DEMO-KE-TSP-001',
      location: 'Shimanzi, Mombasa',
      website: 'https://oceanworks.example.invalid',
      description:
        'Fictional DEMO authorised marine mechanical and hydraulic support provider serving coastal tugs and harbour craft.',
      verificationStatus: VerificationStatus.VERIFIED,
      ownerId: 'seed-user-sp-1',
    },
    {
      id: 'seed-org-reefmarine',
      slug: 'reef-marine-electronics-demo',
      name: 'Reef Marine Electronics (DEMO)',
      type: OrganisationType.TECHNICAL_SERVICE_PROVIDER,
      registrationNumber: 'DEMO-KE-TSP-002',
      location: 'Mtwapa, Kilifi',
      website: 'https://reefmarine.example.invalid',
      description:
        'Fictional DEMO navigation, GMDSS, and bridge instrumentation technical liaison team.',
      verificationStatus: VerificationStatus.VERIFIED,
      ownerId: 'seed-user-sp-2',
    },
    {
      id: 'seed-org-pwaniinstr',
      slug: 'pwani-marine-instrumentation-demo',
      name: 'Pwani Marine Instrumentation (DEMO)',
      type: OrganisationType.TECHNICAL_SERVICE_PROVIDER,
      registrationNumber: 'DEMO-KE-TSP-003',
      location: 'Malindi / Mombasa Corridor',
      website: 'https://pwaniinstr.example.invalid',
      description:
        'Fictional DEMO marine electrical panel and sensor telemetry service team.',
      verificationStatus: VerificationStatus.VERIFIED,
      ownerId: 'seed-user-sp-3',
    },
  ];

  for (const org of orgsSeed) {
    await prisma.organisation.upsert({
      where: { slug: org.slug },
      update: {
        name: org.name,
        type: org.type,
        registrationNumber: org.registrationNumber,
        location: org.location,
        website: org.website,
        description: org.description,
        verificationStatus: org.verificationStatus,
        isDemo: true,
      },
      create: {
        id: org.id,
        slug: org.slug,
        name: org.name,
        type: org.type,
        registrationNumber: org.registrationNumber,
        location: org.location,
        website: org.website,
        description: org.description,
        verificationStatus: org.verificationStatus,
        isDemo: true,
      },
    });

    await prisma.organisationMember.upsert({
      where: {
        organisationId_userId: {
          organisationId: org.id,
          userId: org.ownerId,
        },
      },
      update: { memberRole: OrganisationMemberRole.OWNER },
      create: {
        organisationId: org.id,
        userId: org.ownerId,
        memberRole: OrganisationMemberRole.OWNER,
        jobTitle: 'Lead Representative',
      },
    });
  }

  // Pending org verification record for Kilindini Marine Engineering so admin has queue work
  await prisma.verificationRecord.upsert({
    where: { id: 'seed-verif-org-kilindini' },
    update: {},
    create: {
      id: 'seed-verif-org-kilindini',
      targetType: VerificationTargetType.ORGANISATION,
      targetId: 'seed-org-kilindinieng',
      submittedById: 'seed-user-emp-4',
      status: VerificationStatus.PENDING,
      evidenceSummary:
        'Demo registration dossier submitted for Kilindini Marine Engineering (DEMO-KE-MSA-004).',
      evidenceUrl: 'https://kilindinieng.example.invalid/docs/demo-registration.pdf',
    },
  });

  // 6. Candidate Profiles, Skills, Qualifications, Experience, Availability
  const candidateProfilesSeed = [
    {
      userId: 'seed-user-cand-1',
      profileId: 'seed-profile-cand-1',
      headline: 'Graduate Marine Engineer | Diesel & Auxiliary Systems',
      bio: 'BSc Marine Engineering graduate based in Mombasa seeking hands-on coastal vessel maintenance and supervised engineering placements.',
      location: 'Mombasa, Kenya',
      yearsExperience: 2,
      cadetsLevel: 'Graduate Engineer',
      verificationStatus: VerificationStatus.VERIFIED,
      skills: [
        ['marine-diesel-maintenance', ProficiencyLevel.ADVANCED, 2],
        ['preventive-maintenance-planning', ProficiencyLevel.INTERMEDIATE, 2],
        ['technical-documentation', ProficiencyLevel.INTERMEDIATE, 1],
      ] as const,
      qual: {
        title: 'BSc Marine Engineering',
        institution: 'Technical University of Mombasa (Demo Reference)',
        level: 'Bachelors',
        obtainedYear: 2024,
        status: VerificationStatus.VERIFIED,
      },
    },
    {
      userId: 'seed-user-cand-2',
      profileId: 'seed-profile-cand-2',
      headline: 'Marine Engineering Student | Seeking Supervised Attachment',
      bio: 'Final-year marine engineering student focused on workshop fabrication, auxiliary piping logs, and safe watchkeeping familiarisation.',
      location: 'Nyali, Mombasa',
      yearsExperience: 1,
      cadetsLevel: 'Engineering Student',
      verificationStatus: VerificationStatus.PENDING,
      skills: [
        ['stcw-basic-safety', ProficiencyLevel.INTERMEDIATE, 1],
        ['cad-engineering-drawings', ProficiencyLevel.INTERMEDIATE, 2],
        ['welding-fabrication', ProficiencyLevel.BEGINNER, 1],
      ] as const,
      qual: {
        title: 'Diploma in Marine Engineering (In Progress)',
        institution: 'Bandari Maritime Academy (Demo Reference)',
        level: 'Diploma',
        obtainedYear: 2026,
        status: VerificationStatus.PENDING,
      },
    },
    {
      userId: 'seed-user-cand-3',
      profileId: 'seed-profile-cand-3',
      headline: 'Senior Marine Mechanical & Hydraulic Technician',
      bio: '10 years supporting tugboat hydraulic winches, deck cranes, and diesel overhaul logistics along the Kenyan coast.',
      location: 'Shimanzi, Mombasa',
      yearsExperience: 10,
      cadetsLevel: 'Senior Technician',
      verificationStatus: VerificationStatus.VERIFIED,
      skills: [
        ['hydraulic-systems', ProficiencyLevel.EXPERT, 9],
        ['marine-diesel-maintenance', ProficiencyLevel.EXPERT, 10],
        ['ndt-visual-inspection', ProficiencyLevel.ADVANCED, 6],
      ] as const,
      qual: {
        title: 'Higher National Diploma in Mechanical & Marine Systems',
        institution: 'Kenya Coast National Polytechnic (Demo Reference)',
        level: 'Higher Diploma',
        obtainedYear: 2016,
        status: VerificationStatus.VERIFIED,
      },
    },
    {
      userId: 'seed-user-cand-4',
      profileId: 'seed-profile-cand-4',
      headline: 'Deck Cadet | Navigation & Port Watch Familiarisation',
      bio: 'Motivated maritime cadet completing structured sea-phase and port-operations attachments with strong safety record keeping.',
      location: 'Likoni, Mombasa',
      yearsExperience: 1,
      cadetsLevel: 'Deck Cadet',
      verificationStatus: VerificationStatus.PENDING,
      skills: [
        ['navigation-systems', ProficiencyLevel.INTERMEDIATE, 1],
        ['stcw-basic-safety', ProficiencyLevel.INTERMEDIATE, 1],
        ['vhf-gmdss-comms', ProficiencyLevel.BEGINNER, 1],
      ] as const,
      qual: {
        title: 'Certificate in Nautical Science',
        institution: 'Coastal Maritime Institute (Demo Reference)',
        level: 'Certificate',
        obtainedYear: 2025,
        status: VerificationStatus.PENDING,
      },
    },
    {
      userId: 'seed-user-cand-5',
      profileId: 'seed-profile-cand-5',
      headline: 'Maritime Operations & Port Logistics Coordinator',
      bio: 'Experienced in berth scheduling, crew embarkation documentation, and port warehouse coordination at Kilindini.',
      location: 'Changamwe, Mombasa',
      yearsExperience: 6,
      cadetsLevel: 'Operations Specialist',
      verificationStatus: VerificationStatus.VERIFIED,
      skills: [
        ['port-operations', ProficiencyLevel.EXPERT, 6],
        ['cargo-logistics', ProficiencyLevel.ADVANCED, 6],
        ['safety-management-systems', ProficiencyLevel.INTERMEDIATE, 4],
      ] as const,
      qual: {
        title: 'BCom Maritime & Logistics Management',
        institution: 'Mombasa Port Business School (Demo Reference)',
        level: 'Bachelors',
        obtainedYear: 2019,
        status: VerificationStatus.VERIFIED,
      },
    },
    {
      userId: 'seed-user-cand-6',
      profileId: 'seed-profile-cand-6',
      headline: 'Maritime Technical Documentation & SOP Specialist',
      bio: 'Specialises in structuring maintenance histories, equipment asset registers, and ISM-aligned operational manuals.',
      location: 'Mombasa Island, Kenya',
      yearsExperience: 5,
      cadetsLevel: 'Documentation Specialist',
      verificationStatus: VerificationStatus.VERIFIED,
      skills: [
        ['technical-documentation', ProficiencyLevel.EXPERT, 5],
        ['preventive-maintenance-planning', ProficiencyLevel.ADVANCED, 4],
        ['safety-management-systems', ProficiencyLevel.ADVANCED, 4],
      ] as const,
      qual: {
        title: 'BSc Industrial & Technical Documentation',
        institution: 'Pwani Technical College (Demo Reference)',
        level: 'Bachelors',
        obtainedYear: 2020,
        status: VerificationStatus.VERIFIED,
      },
    },
    {
      userId: 'seed-user-cand-7',
      profileId: 'seed-profile-cand-7',
      headline: 'Marine Electrical & Bridge Instrumentation Technician',
      bio: 'Focuses on marine switchboard preventive checks, shore-power panels, and navigation sensor wiring continuity.',
      location: 'Mtwapa, Kilifi',
      yearsExperience: 7,
      cadetsLevel: 'Experienced Technician',
      verificationStatus: VerificationStatus.VERIFIED,
      skills: [
        ['electrical-troubleshooting', ProficiencyLevel.EXPERT, 7],
        ['navigation-systems', ProficiencyLevel.ADVANCED, 5],
        ['vhf-gmdss-comms', ProficiencyLevel.INTERMEDIATE, 4],
      ] as const,
      qual: {
        title: 'Diploma in Marine Electrical Engineering',
        institution: 'Kilifi Marine Tech (Demo Reference)',
        level: 'Diploma',
        obtainedYear: 2018,
        status: VerificationStatus.VERIFIED,
      },
    },
    {
      userId: 'seed-user-cand-8',
      profileId: 'seed-profile-cand-8',
      headline: 'Junior Maintenance Planner & CAD Technician',
      bio: 'Skilled in preventive maintenance scheduling, spare parts BOM reconciliation, and 2D hull/piping CAD updates.',
      location: 'Mombasa, Kenya',
      yearsExperience: 3,
      cadetsLevel: 'Junior Planner',
      verificationStatus: VerificationStatus.VERIFIED,
      skills: [
        ['preventive-maintenance-planning', ProficiencyLevel.ADVANCED, 3],
        ['cad-engineering-drawings', ProficiencyLevel.ADVANCED, 3],
        ['technical-documentation', ProficiencyLevel.INTERMEDIATE, 2],
      ] as const,
      qual: {
        title: 'BEng Mechanical & Marine Systems',
        institution: 'Coastal Engineering University (Demo Reference)',
        level: 'Bachelors',
        obtainedYear: 2022,
        status: VerificationStatus.VERIFIED,
      },
    },
    {
      userId: 'seed-user-cand-9',
      profileId: 'seed-profile-cand-9',
      headline: 'Ship Repair Workshop & Hull Fabrication Technician',
      bio: 'Experienced in dry-dock plate prep, structural NDT support, and safe hot-work permit preparation.',
      location: 'Kilindini, Mombasa',
      yearsExperience: 8,
      cadetsLevel: 'Workshop Technician',
      verificationStatus: VerificationStatus.VERIFIED,
      skills: [
        ['welding-fabrication', ProficiencyLevel.EXPERT, 8],
        ['hull-inspection-support', ProficiencyLevel.ADVANCED, 6],
        ['ndt-visual-inspection', ProficiencyLevel.INTERMEDIATE, 4],
      ] as const,
      qual: {
        title: 'Certified Marine Welder & Fabricator (Demo)',
        institution: 'Mombasa Trades Institute (Demo Reference)',
        level: 'Trade Certificate',
        obtainedYear: 2017,
        status: VerificationStatus.VERIFIED,
      },
    },
    {
      userId: 'seed-user-cand-10',
      profileId: 'seed-profile-cand-10',
      headline: 'Engine Cadet | Auxiliary Systems & Boiler Watch',
      bio: 'Engine cadet seeking supervised workshop and harbour-craft practical placements in Mombasa.',
      location: 'Tudor, Mombasa',
      yearsExperience: 1,
      cadetsLevel: 'Engine Cadet',
      verificationStatus: VerificationStatus.PENDING,
      skills: [
        ['auxiliary-boilers', ProficiencyLevel.BEGINNER, 1],
        ['marine-diesel-maintenance', ProficiencyLevel.INTERMEDIATE, 1],
        ['stcw-basic-safety', ProficiencyLevel.INTERMEDIATE, 1],
      ] as const,
      qual: {
        title: 'Diploma in Marine Engineering Cadetship',
        institution: 'Bandari Maritime Academy (Demo Reference)',
        level: 'Diploma',
        obtainedYear: 2025,
        status: VerificationStatus.PENDING,
      },
    },
    {
      userId: 'seed-user-cand-11',
      profileId: 'seed-profile-cand-11',
      headline: 'Cargo Logistics & Port Clearance Assistant',
      bio: 'Detail-oriented operations graduate supporting manifest verification, bonded yard audits, and marine supply dispatch.',
      location: 'Kipevu, Mombasa',
      yearsExperience: 2,
      cadetsLevel: 'Graduate Operations',
      verificationStatus: VerificationStatus.VERIFIED,
      skills: [
        ['cargo-logistics', ProficiencyLevel.ADVANCED, 2],
        ['port-operations', ProficiencyLevel.INTERMEDIATE, 2],
        ['technical-documentation', ProficiencyLevel.INTERMEDIATE, 2],
      ] as const,
      qual: {
        title: 'BA Shipping & Port Logistics',
        institution: 'Coast Maritime Business College (Demo Reference)',
        level: 'Bachelors',
        obtainedYear: 2023,
        status: VerificationStatus.VERIFIED,
      },
    },
    {
      userId: 'seed-user-cand-12',
      profileId: 'seed-profile-cand-12',
      headline: 'Marine Safety & Inspection Support Graduate',
      bio: 'Supports hull visual inspection checklists, safety equipment inventory audits, and crew training records.',
      location: 'Diani / Mombasa',
      yearsExperience: 2,
      cadetsLevel: 'Graduate',
      verificationStatus: VerificationStatus.VERIFIED,
      skills: [
        ['safety-management-systems', ProficiencyLevel.ADVANCED, 2],
        ['hull-inspection-support', ProficiencyLevel.INTERMEDIATE, 2],
        ['stcw-basic-safety', ProficiencyLevel.ADVANCED, 2],
      ] as const,
      qual: {
        title: 'BSc Maritime Safety & Environmental Studies',
        institution: 'Indian Ocean Maritime Studies (Demo Reference)',
        level: 'Bachelors',
        obtainedYear: 2023,
        status: VerificationStatus.VERIFIED,
      },
    },
  ];

  for (const cp of candidateProfilesSeed) {
    await prisma.userProfile.upsert({
      where: { userId: cp.userId },
      update: {
        headline: cp.headline,
        bio: cp.bio,
        location: cp.location,
        yearsExperience: cp.yearsExperience,
        cadetsLevel: cp.cadetsLevel,
        verificationStatus: cp.verificationStatus,
        isPublic: true,
        seafarerNoticeAccepted: true,
      },
      create: {
        id: cp.profileId,
        userId: cp.userId,
        headline: cp.headline,
        bio: cp.bio,
        location: cp.location,
        yearsExperience: cp.yearsExperience,
        cadetsLevel: cp.cadetsLevel,
        verificationStatus: cp.verificationStatus,
        isPublic: true,
        seafarerNoticeAccepted: true,
      },
    });

    await prisma.availability.upsert({
      where: { profileId: cp.profileId },
      update: {
        status: AvailabilityStatus.AVAILABLE,
        preferredWorkMode: WorkMode.ONSITE,
        hoursPerWeek: 40,
      },
      create: {
        profileId: cp.profileId,
        status: AvailabilityStatus.AVAILABLE,
        preferredWorkMode: WorkMode.ONSITE,
        hoursPerWeek: 40,
        notes: 'Available in Mombasa & coastal facilities.',
      },
    });

    for (const [slug, proficiency, yearsUsed] of cp.skills) {
      const skillId = skillBySlug.get(slug);
      if (!skillId) continue;
      await prisma.userSkill.upsert({
        where: { profileId_skillId: { profileId: cp.profileId, skillId } },
        update: { proficiency, yearsUsed },
        create: { profileId: cp.profileId, skillId, proficiency, yearsUsed },
      });
    }

    const qualId = `seed-qual-${cp.userId}`;
    await prisma.qualification.upsert({
      where: { id: qualId },
      update: { verificationStatus: cp.qual.status },
      create: {
        id: qualId,
        profileId: cp.profileId,
        title: cp.qual.title,
        institution: cp.qual.institution,
        level: cp.qual.level,
        obtainedYear: cp.qual.obtainedYear,
        verificationStatus: cp.qual.status,
        evidenceUrl: `https://demo-evidence.example.invalid/${cp.userId}.pdf`,
      },
    });

    if (cp.qual.status === VerificationStatus.PENDING) {
      await prisma.verificationRecord.upsert({
        where: { id: `seed-verif-qual-${cp.userId}` },
        update: {},
        create: {
          id: `seed-verif-qual-${cp.userId}`,
          targetType: VerificationTargetType.QUALIFICATION,
          targetId: qualId,
          submittedById: cp.userId,
          status: VerificationStatus.PENDING,
          evidenceSummary: `Verification submission for ${cp.qual.title}`,
          evidenceUrl: `https://demo-evidence.example.invalid/${cp.userId}.pdf`,
        },
      });
    }

    await prisma.experienceRecord.upsert({
      where: { id: `seed-exp-${cp.userId}` },
      update: {},
      create: {
        id: `seed-exp-${cp.userId}`,
        profileId: cp.profileId,
        title: cp.headline.split('|')[0]?.trim() ?? 'Maritime Role',
        organisationName: 'Kenyan Coast Demo Fleet / Facility',
        vesselOrFacilityType: 'Harbour Support & Coastal Yard',
        startDate: new Date('2023-01-15T00:00:00Z'),
        isCurrent: true,
        description: cp.bio,
      },
    });

    await prisma.portfolioItem.upsert({
      where: { id: `seed-port-${cp.userId}` },
      update: {},
      create: {
        id: `seed-port-${cp.userId}`,
        profileId: cp.profileId,
        title: 'Preventive Inspection & Handover Logbook Sample (Demo)',
        summary:
          'Structured maintenance tracking template and non-hazardous operational checklist prepared for coastal vessel continuity.',
        category: 'Technical Continuity',
        completedAt: new Date('2025-11-20T00:00:00Z'),
      },
    });
  }

  // 7. Opportunities (16 realistic fictional Mombasa opportunities across multiple types and statuses)
  const opportunitiesSeed = [
    {
      id: 'seed-opp-1',
      slug: 'graduate-marine-engineering-placement-coastline',
      organisationId: 'seed-org-coastline',
      createdById: 'seed-user-emp-1',
      title: 'Graduate Marine Engineering Placement',
      description:
        'Structured 6-month supervised placement supporting harbour tug planned maintenance schedules, daily machinery log reviews, and spare parts tracking in Mombasa.',
      opportunityType: OpportunityType.GRADUATE_OPPORTUNITY,
      location: 'Mombasa Island, Kenya',
      workMode: WorkMode.ONSITE,
      duration: '6 months',
      schedule: 'Mon-Fri, 08:00-17:00 EAT',
      compensationType: CompensationType.STIPEND,
      compensationMin: 55000,
      compensationMax: 75000,
      status: OpportunityStatus.PUBLISHED,
      skills: ['marine-diesel-maintenance', 'preventive-maintenance-planning'],
    },
    {
      id: 'seed-opp-2',
      slug: 'supervised-technical-documentation-assignment-kilindini',
      organisationId: 'seed-org-kilindinieng',
      createdById: 'seed-user-emp-4',
      title: 'Supervised Technical Documentation Assignment',
      description:
        'Short-term contract to digitise and standardise auxiliary equipment service logs and non-hazardous inspection checklists under senior engineer review.',
      opportunityType: OpportunityType.TECHNICAL_COORDINATION,
      location: 'Likoni, Mombasa',
      workMode: WorkMode.HYBRID,
      duration: '8 weeks',
      schedule: 'Flexible milestone delivery',
      compensationType: CompensationType.FIXED_PROJECT,
      compensationMin: 120000,
      compensationMax: 160000,
      status: OpportunityStatus.PUBLISHED,
      skills: ['technical-documentation', 'safety-management-systems'],
    },
    {
      id: 'seed-opp-3',
      slug: 'marine-service-technician-blueharbour',
      organisationId: 'seed-org-blueharbour',
      createdById: 'seed-user-emp-2',
      title: 'Marine Service Technician (Dry-Dock & Hydraulics)',
      description:
        'Support scheduled vessel haul-out mechanical checks, deck winch hydraulic servicing, and shaft alignment measurements alongside yard engineers.',
      opportunityType: OpportunityType.FULL_TIME,
      location: 'Kilindini Creek, Mombasa',
      workMode: WorkMode.ONSITE,
      duration: 'Permanent / 12-month renewable',
      schedule: 'Shift roster, 44 hrs/week',
      compensationType: CompensationType.MONTHLY_SALARY,
      compensationMin: 95000,
      compensationMax: 135000,
      status: OpportunityStatus.PUBLISHED,
      skills: ['hydraulic-systems', 'marine-diesel-maintenance'],
    },
    {
      id: 'seed-opp-4',
      slug: 'maritime-logistics-assistant-mombasa',
      organisationId: 'seed-org-mombasalogistics',
      createdById: 'seed-user-emp-3',
      title: 'Maritime Logistics Assistant',
      description:
        'Coordinate port gate clearances, marine spares receiving manifests, and crew transfer schedules across Kilindini berths.',
      opportunityType: OpportunityType.FULL_TIME,
      location: 'Changamwe, Mombasa',
      workMode: WorkMode.PORT_BASED,
      duration: '12 months',
      schedule: 'Mon-Sat rotational',
      compensationType: CompensationType.MONTHLY_SALARY,
      compensationMin: 65000,
      compensationMax: 85000,
      status: OpportunityStatus.PUBLISHED,
      skills: ['port-operations', 'cargo-logistics'],
    },
    {
      id: 'seed-opp-5',
      slug: 'cadet-training-opportunity-coastline',
      organisationId: 'seed-org-coastline',
      createdById: 'seed-user-emp-1',
      title: 'Cadet Supervised Sea & Port Training Opportunity',
      description:
        'Supervised deck and engine cadet attachment providing structured exposure to harbour operations, safety drills, and watchkeeping log standards.',
      opportunityType: OpportunityType.CADETSHIP,
      location: 'Mombasa Harbour, Kenya',
      workMode: WorkMode.VESSEL_BASED,
      duration: '4 months',
      schedule: 'Supervised duty roster',
      compensationType: CompensationType.STIPEND,
      compensationMin: 35000,
      compensationMax: 45000,
      status: OpportunityStatus.PUBLISHED,
      skills: ['stcw-basic-safety', 'navigation-systems'],
    },
    {
      id: 'seed-opp-6',
      slug: 'technical-support-coordination-assignment',
      organisationId: 'seed-org-blueharbour',
      createdById: 'seed-user-emp-2',
      title: 'Technical Support Coordination Assignment',
      description:
        'Coordinate dry-dock vendor schedules, parts traceability records, and daily safety toolbox documentation for multi-vessel refit periods.',
      opportunityType: OpportunityType.FREELANCE,
      location: 'Kilindini Creek, Mombasa',
      workMode: WorkMode.ONSITE,
      duration: '10 weeks',
      schedule: 'Daily coordination blocks',
      compensationType: CompensationType.DAILY_RATE,
      compensationMin: 6500,
      compensationMax: 9000,
      status: OpportunityStatus.PUBLISHED,
      skills: ['preventive-maintenance-planning', 'technical-documentation'],
    },
    {
      id: 'seed-opp-7',
      slug: 'ship-repair-workshop-assistant-blueharbour',
      organisationId: 'seed-org-blueharbour',
      createdById: 'seed-user-emp-2',
      title: 'Workshop Assistant — Marine Fabrication & Prep',
      description:
        'Assist qualified fabricators with workshop tool control, plate marking, and supervised non-structural bracket assembly.',
      opportunityType: OpportunityType.SUPERVISED_PLACEMENT,
      location: 'Kilindini Creek, Mombasa',
      workMode: WorkMode.ONSITE,
      duration: '3 months',
      schedule: 'Mon-Fri, 07:30-16:30 EAT',
      compensationType: CompensationType.STIPEND,
      compensationMin: 32000,
      compensationMax: 42000,
      status: OpportunityStatus.PUBLISHED,
      skills: ['welding-fabrication', 'stcw-basic-safety'],
    },
    {
      id: 'seed-opp-8',
      slug: 'equipment-familiarisation-assistant-coastline',
      organisationId: 'seed-org-coastline',
      createdById: 'seed-user-emp-1',
      title: 'Equipment Familiarisation & Asset Audit Role',
      description:
        'Compile nameplate data, manufacturer manual indexes, and spare kit counts across coastal support vessels.',
      opportunityType: OpportunityType.SHORT_TERM_CONTRACT,
      location: 'Mombasa Island, Kenya',
      workMode: WorkMode.PORT_BASED,
      duration: '6 weeks',
      schedule: 'Mon-Fri',
      compensationType: CompensationType.FIXED_PROJECT,
      compensationMin: 85000,
      compensationMax: 110000,
      status: OpportunityStatus.PUBLISHED,
      skills: ['technical-documentation', 'marine-diesel-maintenance'],
    },
    {
      id: 'seed-opp-9',
      slug: 'junior-maintenance-planning-role-kilindini',
      organisationId: 'seed-org-kilindinieng',
      createdById: 'seed-user-emp-4',
      title: 'Junior Maintenance Planning Role',
      description:
        'Build 90-day preventive maintenance calendars, track running-hour intervals, and update CAD schematic redlines under lead engineer sign-off.',
      opportunityType: OpportunityType.FULL_TIME,
      location: 'Likoni, Mombasa',
      workMode: WorkMode.HYBRID,
      duration: '12 months',
      schedule: 'Mon-Fri',
      compensationType: CompensationType.MONTHLY_SALARY,
      compensationMin: 75000,
      compensationMax: 105000,
      status: OpportunityStatus.PUBLISHED,
      skills: ['preventive-maintenance-planning', 'cad-engineering-drawings'],
    },
    {
      id: 'seed-opp-10',
      slug: 'maritime-operations-internship-mombasa',
      organisationId: 'seed-org-mombasalogistics',
      createdById: 'seed-user-emp-3',
      title: 'Maritime Operations Internship',
      description:
        'Hands-on internship observing vessel agency documentation, berth turnaround tracking, and yard safety inductions.',
      opportunityType: OpportunityType.INTERNSHIP,
      location: 'Changamwe, Mombasa',
      workMode: WorkMode.PORT_BASED,
      duration: '3 months',
      schedule: 'Mon-Fri, 08:30-16:30 EAT',
      compensationType: CompensationType.STIPEND,
      compensationMin: 28000,
      compensationMax: 35000,
      status: OpportunityStatus.PUBLISHED,
      skills: ['port-operations', 'cargo-logistics'],
    },
    {
      id: 'seed-opp-11',
      slug: 'marine-electrical-panel-audit-contract',
      organisationId: 'seed-org-coastline',
      createdById: 'seed-user-emp-1',
      title: 'Marine Electrical Switchboard Audit Contract',
      description:
        'Document panel breaker schedules, labelling compliance, and battery bank test logs on two coastal support vessels.',
      opportunityType: OpportunityType.FREELANCE,
      location: 'Mombasa Island, Kenya',
      workMode: WorkMode.VESSEL_BASED,
      duration: '4 weeks',
      schedule: 'By berth window',
      compensationType: CompensationType.FIXED_PROJECT,
      compensationMin: 110000,
      compensationMax: 145000,
      status: OpportunityStatus.PUBLISHED,
      skills: ['electrical-troubleshooting', 'technical-documentation'],
    },
    {
      id: 'seed-opp-12',
      slug: 'hull-coating-and-ndt-documentation-assist',
      organisationId: 'seed-org-blueharbour',
      createdById: 'seed-user-emp-2',
      title: 'Hull Coating & Visual Inspection Log Assistant',
      description:
        'Support yard QA inspectors with dry-film thickness log entry, photo indexing, and non-destructive test report compilation.',
      opportunityType: OpportunityType.SHORT_TERM_CONTRACT,
      location: 'Kilindini Creek, Mombasa',
      workMode: WorkMode.ONSITE,
      duration: '8 weeks',
      schedule: 'Mon-Sat',
      compensationType: CompensationType.MONTHLY_SALARY,
      compensationMin: 60000,
      compensationMax: 78000,
      status: OpportunityStatus.PUBLISHED,
      skills: ['hull-inspection-support', 'ndt-visual-inspection'],
    },
    {
      id: 'seed-opp-13',
      slug: 'bridge-comms-inventory-coordinator',
      organisationId: 'seed-org-mombasalogistics',
      createdById: 'seed-user-emp-3',
      title: 'Bridge Comms & Safety Gear Inventory Coordinator',
      description:
        'Track VHF, EPIRB battery expiry dates, and life-raft inspection certificates across regional workboats.',
      opportunityType: OpportunityType.TECHNICAL_COORDINATION,
      location: 'Mombasa, Kenya',
      workMode: WorkMode.HYBRID,
      duration: '3 months',
      schedule: 'Part-time / 24 hrs/week',
      compensationType: CompensationType.MONTHLY_SALARY,
      compensationMin: 50000,
      compensationMax: 68000,
      status: OpportunityStatus.PUBLISHED,
      skills: ['vhf-gmdss-comms', 'safety-management-systems'],
    },
    {
      id: 'seed-opp-14',
      slug: 'cad-piping-schematic-digitisation-paused',
      organisationId: 'seed-org-kilindinieng',
      createdById: 'seed-user-emp-4',
      title: 'CAD Piping & Auxiliary Schematic Digitisation',
      description:
        'Convert legacy paper machinery space piping diagrams into clean layered CAD drawings for reference continuity.',
      opportunityType: OpportunityType.FREELANCE,
      location: 'Mombasa (Remote/Hybrid)',
      workMode: WorkMode.REMOTE,
      duration: '5 weeks',
      schedule: 'Milestone-based',
      compensationType: CompensationType.FIXED_PROJECT,
      compensationMin: 75000,
      compensationMax: 95000,
      status: OpportunityStatus.PAUSED,
      skills: ['cad-engineering-drawings', 'auxiliary-boilers'],
    },
    {
      id: 'seed-opp-15',
      slug: 'ism-safety-manual-review-draft',
      organisationId: 'seed-org-coastline',
      createdById: 'seed-user-emp-1',
      title: 'ISM Safety Familiarisation Checklist Update',
      description:
        'Draft role for reviewing onshore onboarding checklists and emergency muster signage inventories (internal draft).',
      opportunityType: OpportunityType.TECHNICAL_COORDINATION,
      location: 'Mombasa Island, Kenya',
      workMode: WorkMode.HYBRID,
      duration: '4 weeks',
      schedule: '20 hrs/week',
      compensationType: CompensationType.FIXED_PROJECT,
      compensationMin: 60000,
      compensationMax: 80000,
      status: OpportunityStatus.DRAFT,
      skills: ['safety-management-systems', 'technical-documentation'],
    },
    {
      id: 'seed-opp-16',
      slug: 'port-warehouse-audit-closed',
      organisationId: 'seed-org-mombasalogistics',
      createdById: 'seed-user-emp-3',
      title: 'Marine Spares Warehouse Baseline Audit',
      description:
        'Completed baseline stock reconciliation for critical engine filters, gaskets, and deck mooring lines.',
      opportunityType: OpportunityType.SHORT_TERM_CONTRACT,
      location: 'Changamwe, Mombasa',
      workMode: WorkMode.ONSITE,
      duration: '4 weeks',
      schedule: 'Mon-Fri',
      compensationType: CompensationType.FIXED_PROJECT,
      compensationMin: 70000,
      compensationMax: 90000,
      status: OpportunityStatus.CLOSED,
      skills: ['cargo-logistics', 'preventive-maintenance-planning'],
    },
  ];

  const deadlineFuture = new Date('2027-06-30T23:59:00Z');
  for (const opp of opportunitiesSeed) {
    await prisma.opportunity.upsert({
      where: { slug: opp.slug },
      update: {
        title: opp.title,
        description: opp.description,
        status: opp.status,
      },
      create: {
        id: opp.id,
        slug: opp.slug,
        organisationId: opp.organisationId,
        createdById: opp.createdById,
        title: opp.title,
        description: opp.description,
        opportunityType: opp.opportunityType,
        location: opp.location,
        workMode: opp.workMode,
        duration: opp.duration,
        schedule: opp.schedule,
        compensationType: opp.compensationType,
        compensationMin: opp.compensationMin,
        compensationMax: opp.compensationMax,
        currency: 'KES',
        applicationDeadline: deadlineFuture,
        qualificationRequirements:
          'Relevant maritime diploma/degree or trade evidence; platform listing does not waive statutory STCW/port clearance rules.',
        deliverablesSummary:
          'Structured weekly progress logs, handover checklists, and supervisor-reviewed completion summary.',
        supervisionRequirements:
          'All workshop, vessel, and documentation outputs operate under designated senior engineer or port supervisor oversight.',
        safetyRequirements:
          'Mandatory PPE compliance, site safety induction, and adherence to harbour authority permit-to-work procedures.',
        status: opp.status,
        publishedAt: opp.status === OpportunityStatus.DRAFT ? null : new Date('2026-11-15T09:00:00Z'),
      },
    });

    for (const skillSlug of opp.skills) {
      const skillId = skillBySlug.get(skillSlug);
      if (!skillId) continue;
      await prisma.opportunitySkill.upsert({
        where: { opportunityId_skillId: { opportunityId: opp.id, skillId } },
        update: {},
        create: { opportunityId: opp.id, skillId, isRequired: true },
      });
    }
  }

  // 8. Applications (26 applications spanning all 8 statuses)
  const appsSeed: Array<{
    id: string;
    opportunityId: string;
    candidateId: string;
    status: ApplicationStatus;
    reviewerId?: string;
    budget?: number;
  }> = [
    // Accepted -> backed by 8 Engagements
    { id: 'seed-app-1', opportunityId: 'seed-opp-1', candidateId: 'seed-user-cand-1', status: ApplicationStatus.ACCEPTED, reviewerId: 'seed-user-emp-1', budget: 65000 },
    { id: 'seed-app-2', opportunityId: 'seed-opp-2', candidateId: 'seed-user-cand-6', status: ApplicationStatus.ACCEPTED, reviewerId: 'seed-user-emp-4', budget: 145000 },
    { id: 'seed-app-3', opportunityId: 'seed-opp-3', candidateId: 'seed-user-cand-3', status: ApplicationStatus.ACCEPTED, reviewerId: 'seed-user-emp-2', budget: 120000 },
    { id: 'seed-app-4', opportunityId: 'seed-opp-6', candidateId: 'seed-user-cand-8', status: ApplicationStatus.ACCEPTED, reviewerId: 'seed-user-emp-2', budget: 8000 },
    { id: 'seed-app-5', opportunityId: 'seed-opp-11', candidateId: 'seed-user-cand-7', status: ApplicationStatus.ACCEPTED, reviewerId: 'seed-user-emp-1', budget: 130000 },
    { id: 'seed-app-6', opportunityId: 'seed-opp-16', candidateId: 'seed-user-cand-5', status: ApplicationStatus.ACCEPTED, reviewerId: 'seed-user-emp-3', budget: 85000 },
    { id: 'seed-app-7', opportunityId: 'seed-opp-12', candidateId: 'seed-user-cand-9', status: ApplicationStatus.ACCEPTED, reviewerId: 'seed-user-emp-2', budget: 72000 },
    { id: 'seed-app-8', opportunityId: 'seed-opp-8', candidateId: 'seed-user-cand-12', status: ApplicationStatus.ACCEPTED, reviewerId: 'seed-user-emp-1', budget: 98000 },

    // Offered
    { id: 'seed-app-9', opportunityId: 'seed-opp-4', candidateId: 'seed-user-cand-11', status: ApplicationStatus.OFFERED, reviewerId: 'seed-user-emp-3', budget: 78000 },
    { id: 'seed-app-10', opportunityId: 'seed-opp-9', candidateId: 'seed-user-cand-8', status: ApplicationStatus.OFFERED, reviewerId: 'seed-user-emp-4', budget: 92000 },

    // Interview
    { id: 'seed-app-11', opportunityId: 'seed-opp-5', candidateId: 'seed-user-cand-4', status: ApplicationStatus.INTERVIEW, reviewerId: 'seed-user-emp-1' },
    { id: 'seed-app-12', opportunityId: 'seed-opp-5', candidateId: 'seed-user-cand-10', status: ApplicationStatus.INTERVIEW, reviewerId: 'seed-user-emp-1' },
    { id: 'seed-app-13', opportunityId: 'seed-opp-13', candidateId: 'seed-user-cand-7', status: ApplicationStatus.INTERVIEW, reviewerId: 'seed-user-emp-3' },

    // Shortlisted
    { id: 'seed-app-14', opportunityId: 'seed-opp-1', candidateId: 'seed-user-cand-2', status: ApplicationStatus.SHORTLISTED, reviewerId: 'seed-user-emp-1' },
    { id: 'seed-app-15', opportunityId: 'seed-opp-7', candidateId: 'seed-user-cand-9', status: ApplicationStatus.SHORTLISTED, reviewerId: 'seed-user-emp-2' },
    { id: 'seed-app-16', opportunityId: 'seed-opp-10', candidateId: 'seed-user-cand-11', status: ApplicationStatus.SHORTLISTED, reviewerId: 'seed-user-emp-3' },
    { id: 'seed-app-17', opportunityId: 'seed-opp-2', candidateId: 'seed-user-cand-8', status: ApplicationStatus.SHORTLISTED, reviewerId: 'seed-user-emp-4', budget: 135000 },

    // Under review
    { id: 'seed-app-18', opportunityId: 'seed-opp-3', candidateId: 'seed-user-cand-1', status: ApplicationStatus.UNDER_REVIEW, reviewerId: 'seed-user-emp-2' },
    { id: 'seed-app-19', opportunityId: 'seed-opp-4', candidateId: 'seed-user-cand-5', status: ApplicationStatus.UNDER_REVIEW, reviewerId: 'seed-user-emp-3' },
    { id: 'seed-app-20', opportunityId: 'seed-opp-10', candidateId: 'seed-user-cand-4', status: ApplicationStatus.UNDER_REVIEW, reviewerId: 'seed-user-emp-3' },

    // Submitted
    { id: 'seed-app-21', opportunityId: 'seed-opp-7', candidateId: 'seed-user-cand-2', status: ApplicationStatus.SUBMITTED },
    { id: 'seed-app-22', opportunityId: 'seed-opp-7', candidateId: 'seed-user-cand-10', status: ApplicationStatus.SUBMITTED },
    { id: 'seed-app-23', opportunityId: 'seed-opp-12', candidateId: 'seed-user-cand-12', status: ApplicationStatus.SUBMITTED },
    { id: 'seed-app-24', opportunityId: 'seed-opp-13', candidateId: 'seed-user-cand-6', status: ApplicationStatus.SUBMITTED },

    // Rejected & Withdrawn
    { id: 'seed-app-25', opportunityId: 'seed-opp-3', candidateId: 'seed-user-cand-11', status: ApplicationStatus.REJECTED, reviewerId: 'seed-user-emp-2' },
    { id: 'seed-app-26', opportunityId: 'seed-opp-8', candidateId: 'seed-user-cand-1', status: ApplicationStatus.WITHDRAWN },
  ];

  for (const a of appsSeed) {
    await prisma.application.upsert({
      where: { id: a.id },
      update: { status: a.status },
      create: {
        id: a.id,
        opportunityId: a.opportunityId,
        candidateId: a.candidateId,
        status: a.status,
        coverNote:
          'Application submitted with verified Mombasa coastal experience and commitment to supervised maritime safety standards.',
        relevantExperience:
          'Hands-on background in vessel support documentation, workshop routines, and harbour coordination.',
        availabilityNote: 'Available within 7 days in Mombasa.',
        offerTerms: a.status === ApplicationStatus.OFFERED || a.status === ApplicationStatus.ACCEPTED
          ? 'Standard supervised B2B/placement engagement terms under senior oversight.'
          : null,
        offerAmount: a.budget ?? null,
        offerCurrency: 'KES',
        reviewedById: a.reviewerId ?? null,
        decidedAt: a.reviewerId ? new Date('2026-11-25T10:00:00Z') : null,
      },
    });

    await prisma.proposal.upsert({
      where: { applicationId: a.id },
      update: {},
      create: {
        applicationId: a.id,
        proposedBudget: a.budget ?? 65000,
        currency: 'KES',
        estimatedDuration: 'As specified in opportunity brief',
        approachSummary:
          'Structured weekly milestone reporting, safety induction sign-off, and supervisor review checkpoints.',
      },
    });

    if (
      a.status === ApplicationStatus.SHORTLISTED ||
      a.status === ApplicationStatus.INTERVIEW ||
      a.status === ApplicationStatus.OFFERED
    ) {
      await prisma.shortlist.upsert({
        where: { applicationId: a.id },
        update: {},
        create: {
          opportunityId: a.opportunityId,
          applicationId: a.id,
          addedById: a.reviewerId ?? 'seed-user-emp-1',
          notes: 'Strong relevant coastal profile for shortlist review.',
        },
      });
    }
  }

  // Saved opportunities across all 12 candidates
  const savedPairs = [
    ['seed-user-cand-1', 'seed-opp-3'],
    ['seed-user-cand-1', 'seed-opp-9'],
    ['seed-user-cand-2', 'seed-opp-5'],
    ['seed-user-cand-3', 'seed-opp-2'],
    ['seed-user-cand-4', 'seed-opp-10'],
    ['seed-user-cand-5', 'seed-opp-8'],
    ['seed-user-cand-6', 'seed-opp-1'],
    ['seed-user-cand-7', 'seed-opp-13'],
    ['seed-user-cand-8', 'seed-opp-11'],
    ['seed-user-cand-9', 'seed-opp-14'],
    ['seed-user-cand-10', 'seed-opp-6'],
    ['seed-user-cand-11', 'seed-opp-12'],
    ['seed-user-cand-12', 'seed-opp-16'],
  ] as const;
  for (const [userId, opportunityId] of savedPairs) {
    await prisma.savedOpportunity.upsert({
      where: { userId_opportunityId: { userId, opportunityId } },
      update: {},
      create: { userId, opportunityId },
    });
  }

  // 9. Engagements (8 engagements covering ACTIVE, PENDING_ACCEPTANCE, SUBMITTED_FOR_REVIEW, COMPLETED, REVISION_REQUESTED)
  const engagementsSeed = [
    {
      id: 'seed-eng-1',
      applicationId: 'seed-app-1',
      opportunityId: 'seed-opp-1',
      organisationId: 'seed-org-coastline',
      candidateId: 'seed-user-cand-1',
      title: 'Graduate Marine Engineering Placement — Tug Support',
      scope: 'Supervised preventive maintenance tracking and engine room logbook support.',
      agreedAmount: 65000,
      compensationType: CompensationType.STIPEND,
      status: EngagementStatus.ACTIVE,
    },
    {
      id: 'seed-eng-2',
      applicationId: 'seed-app-2',
      opportunityId: 'seed-opp-2',
      organisationId: 'seed-org-kilindinieng',
      candidateId: 'seed-user-cand-6',
      title: 'Supervised Technical Documentation Standardisation',
      scope: 'Digitise auxiliary pump and generator maintenance SOP logs for supervisor review.',
      agreedAmount: 145000,
      compensationType: CompensationType.FIXED_PROJECT,
      status: EngagementStatus.SUBMITTED_FOR_REVIEW,
    },
    {
      id: 'seed-eng-3',
      applicationId: 'seed-app-3',
      opportunityId: 'seed-opp-3',
      organisationId: 'seed-org-blueharbour',
      candidateId: 'seed-user-cand-3',
      title: 'Marine Service Technician — Dry-Dock Hydraulics',
      scope: 'Hydraulic winch pressure checks and mechanical overhaul support at Kilindini.',
      agreedAmount: 120000,
      compensationType: CompensationType.MONTHLY_SALARY,
      status: EngagementStatus.ACTIVE,
    },
    {
      id: 'seed-eng-4',
      applicationId: 'seed-app-4',
      opportunityId: 'seed-opp-6',
      organisationId: 'seed-org-blueharbour',
      candidateId: 'seed-user-cand-8',
      title: 'Technical Support Coordination — Refit Schedule',
      scope: 'Coordinate vendor attendance windows and daily dry-dock progress logs.',
      agreedAmount: 80000,
      compensationType: CompensationType.DAILY_RATE,
      status: EngagementStatus.REVISION_REQUESTED,
    },
    {
      id: 'seed-eng-5',
      applicationId: 'seed-app-5',
      opportunityId: 'seed-opp-11',
      organisationId: 'seed-org-coastline',
      candidateId: 'seed-user-cand-7',
      title: 'Marine Electrical Switchboard Audit',
      scope: 'Verify breaker labelling and document auxiliary battery bank test logs.',
      agreedAmount: 130000,
      compensationType: CompensationType.FIXED_PROJECT,
      status: EngagementStatus.PENDING_ACCEPTANCE,
    },
    {
      id: 'seed-eng-6',
      applicationId: 'seed-app-6',
      opportunityId: 'seed-opp-16',
      organisationId: 'seed-org-mombasalogistics',
      candidateId: 'seed-user-cand-5',
      title: 'Marine Spares Warehouse Baseline Audit',
      scope: 'Complete physical stock audit and critical spare threshold register.',
      agreedAmount: 85000,
      compensationType: CompensationType.FIXED_PROJECT,
      status: EngagementStatus.COMPLETED,
    },
    {
      id: 'seed-eng-7',
      applicationId: 'seed-app-7',
      opportunityId: 'seed-opp-12',
      organisationId: 'seed-org-blueharbour',
      candidateId: 'seed-user-cand-9',
      title: 'Hull Coating & Visual Inspection Log Support',
      scope: 'Compile dry-dock coating thickness logs and photo index for surveyor review.',
      agreedAmount: 72000,
      compensationType: CompensationType.MONTHLY_SALARY,
      status: EngagementStatus.COMPLETED,
    },
    {
      id: 'seed-eng-8',
      applicationId: 'seed-app-8',
      opportunityId: 'seed-opp-8',
      organisationId: 'seed-org-coastline',
      candidateId: 'seed-user-cand-12',
      title: 'Equipment Familiarisation & Asset Register Audit',
      scope: 'Compile nameplate inventory and manual index across two coastal vessels.',
      agreedAmount: 98000,
      compensationType: CompensationType.FIXED_PROJECT,
      status: EngagementStatus.ACTIVE,
    },
  ];

  for (const eng of engagementsSeed) {
    await prisma.engagement.upsert({
      where: { id: eng.id },
      update: { status: eng.status },
      create: {
        id: eng.id,
        applicationId: eng.applicationId,
        opportunityId: eng.opportunityId,
        organisationId: eng.organisationId,
        candidateId: eng.candidateId,
        title: eng.title,
        scope: eng.scope,
        agreedAmount: eng.agreedAmount,
        currency: 'KES',
        compensationType: eng.compensationType,
        status: eng.status,
        completedAt: eng.status === EngagementStatus.COMPLETED ? new Date('2026-11-28T15:00:00Z') : null,
      },
    });

    const milestoneId = `seed-ms-${eng.id}-1`;
    await prisma.engagementMilestone.upsert({
      where: { id: milestoneId },
      update: {},
      create: {
        id: milestoneId,
        engagementId: eng.id,
        title: 'Phase 1 Baseline Documentation & Induction',
        description: 'Complete site safety induction and submit initial baseline schedule.',
        dueDate: new Date('2026-12-20T17:00:00Z'),
        amount: Math.round(eng.agreedAmount * 0.5),
        orderIndex: 1,
        status:
          eng.status === EngagementStatus.COMPLETED
            ? MilestoneStatus.APPROVED
            : eng.status === EngagementStatus.SUBMITTED_FOR_REVIEW
              ? MilestoneStatus.SUBMITTED
              : eng.status === EngagementStatus.REVISION_REQUESTED
                ? MilestoneStatus.REVISION_REQUESTED
                : MilestoneStatus.IN_PROGRESS,
      },
    });

    await prisma.deliverable.upsert({
      where: { id: `seed-del-${eng.id}-1` },
      update: {},
      create: {
        id: `seed-del-${eng.id}-1`,
        engagementId: eng.id,
        milestoneId,
        submittedById: eng.candidateId,
        title: 'Baseline Report & Checklist Package',
        description: 'Structured PDF/logbook summary submitted for supervisor sign-off.',
        artifactUrl: `https://demo-artifacts.example.invalid/${eng.id}/baseline.pdf`,
        status:
          eng.status === EngagementStatus.COMPLETED
            ? DeliverableStatus.APPROVED
            : eng.status === EngagementStatus.REVISION_REQUESTED
              ? DeliverableStatus.REVISION_REQUESTED
              : DeliverableStatus.SUBMITTED,
        reviewNotes:
          eng.status === EngagementStatus.REVISION_REQUESTED
            ? 'Please attach equipment serial reference table before final sign-off.'
            : eng.status === EngagementStatus.COMPLETED
              ? 'Reviewed and accepted by supervisor.'
              : null,
      },
    });

    await prisma.paymentRecord.upsert({
      where: { id: `seed-pay-${eng.id}-1` },
      update: {},
      create: {
        id: `seed-pay-${eng.id}-1`,
        engagementId: eng.id,
        milestoneId,
        amount: Math.round(eng.agreedAmount * 0.5),
        currency: 'KES',
        status:
          eng.status === EngagementStatus.COMPLETED
            ? PaymentStatus.SETTLED
            : PaymentStatus.PLANNED,
        referenceCode: `DEMO-PAY-${eng.id.toUpperCase()}`,
      },
    });
  }

  // Reviews on completed engagements
  await prisma.review.upsert({
    where: {
      engagementId_reviewerId: {
        engagementId: 'seed-eng-6',
        reviewerId: 'seed-user-emp-3',
      },
    },
    update: {},
    create: {
      engagementId: 'seed-eng-6',
      reviewerId: 'seed-user-emp-3',
      revieweeUserId: 'seed-user-cand-5',
      rating: 5,
      comment: 'Thorough warehouse inventory reconciliation and clear handover notes.',
    },
  });

  await prisma.review.upsert({
    where: {
      engagementId_reviewerId: {
        engagementId: 'seed-eng-7',
        reviewerId: 'seed-user-emp-2',
      },
    },
    update: {},
    create: {
      engagementId: 'seed-eng-7',
      reviewerId: 'seed-user-emp-2',
      revieweeUserId: 'seed-user-cand-9',
      rating: 5,
      comment: 'Accurate visual inspection records and strong workshop safety discipline.',
    },
  });

  // 10. Technical Service Requests (6 safe, non-operational demo requests) & Knowledge Records
  const techRequestsSeed = [
    {
      id: 'seed-tsr-1',
      organisationId: 'seed-org-coastline',
      createdById: 'seed-user-emp-1',
      categorySlug: 'marine-electronics-navigation',
      title: 'AIS Transponder Antenna Signal Attenuation Check',
      description:
        'Harbour support craft experiencing intermittent AIS shore reception near berth 5; seeking authorised marine electronics liaison for diagnostic scheduling.',
      restrictedDetails: 'Vessel local berth slot: Berth 5 North; internal callsign DEMO-TUG-02.',
      equipmentType: 'Class-A AIS & VHF Antenna Feed',
      urgency: ServiceUrgency.MEDIUM,
      location: 'Mombasa Harbour, Kenya',
      requiredExpertise: 'Authorised GMDSS / Marine Electronics Technician',
      sensitivityLevel: SensitivityLevel.RESTRICTED_ORG,
      status: ServiceRequestStatus.RESOLVED,
      providerOrgId: 'seed-org-reefmarine',
      responderId: 'seed-user-sp-2',
      approverId: 'seed-user-emp-1',
    },
    {
      id: 'seed-tsr-2',
      organisationId: 'seed-org-blueharbour',
      createdById: 'seed-user-emp-2',
      categorySlug: 'cargo-handling-hydraulics',
      title: 'Slipway Winch Hydraulic Pressure Gauge Calibration',
      description:
        'Scheduled annual calibration coordination and sensor verification for slipway haul-out monitoring console.',
      restrictedDetails: 'Dry-dock bay #2 maintenance window 08:00–13:00 EAT.',
      equipmentType: 'Hydraulic Monitoring Console',
      urgency: ServiceUrgency.HIGH,
      location: 'Kilindini Creek, Mombasa',
      requiredExpertise: 'Authorised Hydraulic Instrumentation Specialist',
      sensitivityLevel: SensitivityLevel.RESTRICTED_ORG,
      status: ServiceRequestStatus.IN_PROGRESS,
      providerOrgId: 'seed-org-oceanworks',
      responderId: 'seed-user-sp-1',
    },
    {
      id: 'seed-tsr-3',
      organisationId: 'seed-org-mombasalogistics',
      createdById: 'seed-user-emp-3',
      categorySlug: 'electrical-automation',
      title: 'Shore-Power Distribution Panel Thermal Audit',
      description:
        'Non-intrusive infrared thermal survey and breaker labelling verification at marine supply jetty.',
      restrictedDetails: 'Jetty feeder breaker panel B-4; coordinate isolation window with yard lead.',
      equipmentType: '415V Marine Shore-Power Panel',
      urgency: ServiceUrgency.MEDIUM,
      location: 'Changamwe Jetty, Mombasa',
      requiredExpertise: 'Marine Electrical Audit Provider',
      sensitivityLevel: SensitivityLevel.CONFIDENTIAL_PARTIES,
      status: ServiceRequestStatus.PENDING_SIGN_OFF,
      providerOrgId: 'seed-org-pwaniinstr',
      responderId: 'seed-user-sp-3',
    },
    {
      id: 'seed-tsr-4',
      organisationId: 'seed-org-coastline',
      createdById: 'seed-user-emp-1',
      categorySlug: 'propulsion-auxiliary-systems',
      title: 'Auxiliary Generator Cooling Sensor Telemetry Review',
      description:
        'Coordinating authorised technician attendance to verify jacket-water temperature sensor alarm thresholds.',
      restrictedDetails: 'Auxiliary Gen #2 panel log reference DEMO-AUX-2026.',
      equipmentType: 'Auxiliary Diesel Generator Monitoring Module',
      urgency: ServiceUrgency.HIGH,
      location: 'Mombasa Island, Kenya',
      requiredExpertise: 'Authorised Marine Engine Controls Technician',
      sensitivityLevel: SensitivityLevel.RESTRICTED_ORG,
      status: ServiceRequestStatus.ASSIGNED,
      providerOrgId: 'seed-org-oceanworks',
      responderId: 'seed-user-sp-1',
    },
    {
      id: 'seed-tsr-5',
      organisationId: 'seed-org-kilindinieng',
      createdById: 'seed-user-emp-4',
      categorySlug: 'hull-structural-inspection',
      title: 'Pre-Docking Ultrasonic Thickness Gauging Liaison',
      description:
        'Requesting qualified NDT service provider availability for scheduled dry-dock plate thickness survey.',
      restrictedDetails: 'Survey scope limited to non-hazardous ballast tank external reference grid.',
      equipmentType: 'Barge Hull Reference Grid',
      urgency: ServiceUrgency.LOW,
      location: 'Likoni, Mombasa',
      requiredExpertise: 'Authorised NDT / Ultrasonic Gauging Team',
      sensitivityLevel: SensitivityLevel.RESTRICTED_ORG,
      status: ServiceRequestStatus.MATCHING,
      providerOrgId: 'seed-org-oceanworks',
      responderId: 'seed-user-sp-1',
    },
    {
      id: 'seed-tsr-6',
      organisationId: 'seed-org-blueharbour',
      createdById: 'seed-user-emp-2',
      categorySlug: 'technical-documentation-continuity',
      title: 'Legacy Machinery Logbook & Asset Handover Continuity',
      description:
        'Requesting structured indexing of non-proprietary maintenance intervals and equipment serial matrices.',
      restrictedDetails: 'Internal archive room B access supervised by facility engineer.',
      equipmentType: 'Fleet Maintenance Records',
      urgency: ServiceUrgency.LOW,
      location: 'Kilindini Creek, Mombasa',
      requiredExpertise: 'Marine Technical Continuity & Documentation Team',
      sensitivityLevel: SensitivityLevel.PUBLIC_SUMMARY,
      status: ServiceRequestStatus.OPEN,
    },
  ];

  for (const tsr of techRequestsSeed) {
    const categoryId = categoryBySlug.get(tsr.categorySlug);
    if (!categoryId) continue;

    await prisma.technicalServiceRequest.upsert({
      where: { id: tsr.id },
      update: { status: tsr.status },
      create: {
        id: tsr.id,
        organisationId: tsr.organisationId,
        createdById: tsr.createdById,
        categoryId,
        title: tsr.title,
        description: tsr.description,
        restrictedDetails: tsr.restrictedDetails,
        equipmentType: tsr.equipmentType,
        urgency: tsr.urgency,
        location: tsr.location,
        requiredExpertise: tsr.requiredExpertise,
        sensitivityLevel: tsr.sensitivityLevel,
        status: tsr.status,
      },
    });

    if (tsr.providerOrgId && tsr.responderId) {
      const assignmentId = `seed-tsa-${tsr.id}`;
      const isSelected =
        tsr.status === ServiceRequestStatus.ASSIGNED ||
        tsr.status === ServiceRequestStatus.IN_PROGRESS ||
        tsr.status === ServiceRequestStatus.PENDING_SIGN_OFF ||
        tsr.status === ServiceRequestStatus.RESOLVED;

      await prisma.technicalServiceAssignment.upsert({
        where: {
          requestId_providerOrgId: {
            requestId: tsr.id,
            providerOrgId: tsr.providerOrgId,
          },
        },
        update: {
          status:
            tsr.status === ServiceRequestStatus.RESOLVED
              ? ServiceAssignmentStatus.COMPLETED
              : isSelected
                ? ServiceAssignmentStatus.SELECTED
                : ServiceAssignmentStatus.PROPOSED,
        },
        create: {
          id: assignmentId,
          requestId: tsr.id,
          providerOrgId: tsr.providerOrgId,
          responderId: tsr.responderId,
          proposalSummary:
            'Authorised local Mombasa field team available with calibrated test instruments and safety sign-off checklist.',
          estimatedTimeline: '2-3 business days',
          status:
            tsr.status === ServiceRequestStatus.RESOLVED
              ? ServiceAssignmentStatus.COMPLETED
              : isSelected
                ? ServiceAssignmentStatus.SELECTED
                : ServiceAssignmentStatus.PROPOSED,
          assignedAt: isSelected ? new Date('2026-11-22T09:00:00Z') : null,
        },
      });

      if (isSelected) {
        await prisma.technicalServiceUpdate.upsert({
          where: { id: `seed-tsu-${tsr.id}` },
          update: {},
          create: {
            id: `seed-tsu-${tsr.id}`,
            requestId: tsr.id,
            assignmentId,
            authorId: tsr.responderId,
            summary:
              'On-site inspection window coordinated with facility lead; baseline diagnostic checklist logged for review.',
            isApprovedUpdate: true,
          },
        });
      }

      if (tsr.status === ServiceRequestStatus.RESOLVED && tsr.approverId) {
        const resId = `seed-tsres-${tsr.id}`;
        await prisma.technicalServiceResolution.upsert({
          where: { requestId: tsr.id },
          update: {},
          create: {
            id: resId,
            requestId: tsr.id,
            approvedById: tsr.approverId,
            outcomeSummary:
              'Authorised electronics technician verified coaxial connector moisture ingress, replaced weatherproofing seal under port safety sign-off, and confirmed normal AIS reception.',
            safetySignoffConfirmed: true,
          },
        });

        await prisma.knowledgeRecord.upsert({
          where: { id: `seed-kr-${tsr.id}` },
          update: {},
          create: {
            id: `seed-kr-${tsr.id}`,
            categoryId,
            resolutionId: resId,
            sourceOrgId: tsr.organisationId,
            authorId: tsr.responderId,
            title: 'AIS Shore Reception Attenuation — Coaxial Seal Inspection Checklist',
            problemSummary:
              'Intermittent AIS shore reception observed in humid harbour berth conditions without transmitter fault alarms.',
            approvedResolutionSummary:
              'Authorised technician inspected external masthead connector sealing, confirmed continuity within manufacturer limits, and documented periodic weatherproofing checks.',
            reviewStatus: KnowledgeReviewStatus.APPROVED,
            accessScope: KnowledgeAccessScope.PUBLIC,
            approvedById: tsr.approverId,
            approvedAt: new Date('2026-11-29T12:00:00Z'),
          },
        });
      }
    }
  }

  // Additional pending knowledge record awaiting review
  const continuityCatId = categoryBySlug.get('technical-documentation-continuity');
  if (continuityCatId) {
    await prisma.knowledgeRecord.upsert({
      where: { id: 'seed-kr-pending-1' },
      update: {},
      create: {
        id: 'seed-kr-pending-1',
        categoryId: continuityCatId,
        sourceOrgId: 'seed-org-blueharbour',
        authorId: 'seed-user-sp-1',
        title: 'Dry-Dock Handover Inventory Checklist Standard (Draft Review)',
        problemSummary:
          'Inconsistent spare-part handover naming between vessel crew and dry-dock contractors delays maintenance scheduling.',
        approvedResolutionSummary:
          'Proposed standard naming matrix aligning OEM part references with yard bin locations (pending authorised engineering review).',
        reviewStatus: KnowledgeReviewStatus.REVIEW_PENDING,
        accessScope: KnowledgeAccessScope.REGISTERED_USERS,
      },
    });
  }

  // 11. Training Providers, Opportunities (6), Applications & Completion Records
  const tpCoast = await prisma.trainingProvider.upsert({
    where: { organisationId: 'seed-org-coastalskills' },
    update: {},
    create: {
      id: 'seed-tp-coastal',
      organisationId: 'seed-org-coastalskills',
      accreditationNotes: 'Fictional DEMO training centre accredited for local workshop readiness.',
      specialties: 'Marine Diesel Familiarisation, Workshop Safety, Cadet Readiness',
      isVerified: true,
    },
  });

  const tpNyali = await prisma.trainingProvider.upsert({
    where: { organisationId: 'seed-org-nyaliseafarers' },
    update: {},
    create: {
      id: 'seed-tp-nyali',
      organisationId: 'seed-org-nyaliseafarers',
      accreditationNotes: 'Fictional DEMO maritime institute focusing on electronics & safety systems.',
      specialties: 'Bridge Electronics, VHF/GMDSS Basics, ISM Documentation',
      isVerified: true,
    },
  });

  const trainingSeed = [
    {
      id: 'seed-trn-1',
      slug: 'marine-diesel-preventive-familiarisation-demo',
      providerId: tpCoast.id,
      title: 'Marine Diesel Preventive Maintenance Familiarisation',
      description:
        'Practical 5-day workshop covering lubrication sampling logs, cooling circuit inspection points, and safe lockout-tagout awareness.',
      requirements: 'Engineering student, cadet, or junior technician.',
      location: 'Nyali, Mombasa',
      deliveryMode: TrainingDeliveryMode.PRACTICAL_WORKSHOP,
      startDate: new Date('2027-01-18T08:30:00Z'),
      endDate: new Date('2027-01-22T16:30:00Z'),
      capacity: 18,
      feeAmount: 18000,
    },
    {
      id: 'seed-trn-2',
      slug: 'harbour-safety-and-permit-to-work-induction-demo',
      providerId: tpCoast.id,
      title: 'Harbour Workshop Safety & Permit-to-Work Induction',
      description:
        'Essential orientation on enclosed-space awareness, hot-work permit documentation, and dry-dock PPE standards.',
      requirements: 'Open to all maritime learners and yard entrants.',
      location: 'Nyali, Mombasa',
      deliveryMode: TrainingDeliveryMode.IN_PERSON,
      startDate: new Date('2027-02-02T08:30:00Z'),
      endDate: new Date('2027-02-04T16:00:00Z'),
      capacity: 25,
      feeAmount: 9500,
    },
    {
      id: 'seed-trn-3',
      slug: 'bridge-electronics-and-ais-basics-demo',
      providerId: tpNyali.id,
      title: 'Bridge Electronics, Radar & AIS Familiarisation',
      description:
        'Hands-on simulator and bench workshop introducing marine navigation interfaces, NMEA data logs, and fault isolation boundaries.',
      requirements: 'Basic electrical or nautical background.',
      location: 'Bamburi, Mombasa',
      deliveryMode: TrainingDeliveryMode.HYBRID,
      startDate: new Date('2027-02-15T09:00:00Z'),
      endDate: new Date('2027-02-19T16:00:00Z'),
      capacity: 15,
      feeAmount: 24000,
    },
    {
      id: 'seed-trn-4',
      slug: 'technical-documentation-for-marine-engineers-demo',
      providerId: tpNyali.id,
      title: 'Technical Documentation & Maintenance Continuity',
      description:
        'Learn how to structure vessel equipment histories, bill-of-materials trackers, and supervisor-ready inspection reports.',
      requirements: 'Graduates, planners, or technical documentation assistants.',
      location: 'Online / Mombasa Hub',
      deliveryMode: TrainingDeliveryMode.ONLINE,
      startDate: new Date('2027-03-01T09:00:00Z'),
      endDate: new Date('2027-03-05T13:00:00Z'),
      capacity: 30,
      feeAmount: 12000,
    },
    {
      id: 'seed-trn-5',
      slug: 'hydraulic-deck-machinery-fundamentals-demo',
      providerId: tpCoast.id,
      title: 'Hydraulic Deck Machinery & Winch Fundamentals',
      description:
        'Supervised bench training on hydraulic schematic reading, hose inspection standards, and pressure relief safety checks.',
      requirements: 'Mechanical trainees and junior marine technicians.',
      location: 'Nyali, Mombasa',
      deliveryMode: TrainingDeliveryMode.PRACTICAL_WORKSHOP,
      startDate: new Date('2027-03-15T08:30:00Z'),
      endDate: new Date('2027-03-19T16:30:00Z'),
      capacity: 14,
      feeAmount: 22000,
    },
    {
      id: 'seed-trn-6',
      slug: 'maritime-port-logistics-operations-bootcamp-demo',
      providerId: tpNyali.id,
      title: 'Port Operations & Maritime Cargo Documentation Workshop',
      description:
        'Focused seminar on berth turnaround coordination, spares customs manifests, and coastal supply logistics.',
      requirements: 'Logistics graduates and port operations entrants.',
      location: 'Bamburi, Mombasa',
      deliveryMode: TrainingDeliveryMode.IN_PERSON,
      startDate: new Date('2027-04-05T09:00:00Z'),
      endDate: new Date('2027-04-08T16:00:00Z'),
      capacity: 20,
      feeAmount: 14500,
    },
  ];

  for (const trn of trainingSeed) {
    await prisma.trainingOpportunity.upsert({
      where: { slug: trn.slug },
      update: { title: trn.title, status: TrainingOpportunityStatus.PUBLISHED },
      create: {
        id: trn.id,
        slug: trn.slug,
        providerId: trn.providerId,
        title: trn.title,
        description: trn.description,
        requirements: trn.requirements,
        location: trn.location,
        deliveryMode: trn.deliveryMode,
        startDate: trn.startDate,
        endDate: trn.endDate,
        capacity: trn.capacity,
        feeAmount: trn.feeAmount,
        currency: 'KES',
        status: TrainingOpportunityStatus.PUBLISHED,
      },
    });
  }

  // Training applications & completion records
  await prisma.trainingApplication.upsert({
    where: {
      trainingOpportunityId_applicantId: {
        trainingOpportunityId: 'seed-trn-1',
        applicantId: 'seed-user-cand-2',
      },
    },
    update: {},
    create: {
      trainingOpportunityId: 'seed-trn-1',
      applicantId: 'seed-user-cand-2',
      motivation: 'Preparing for supervised coastal engine-room attachment.',
      status: TrainingApplicationStatus.ADMITTED,
    },
  });

  await prisma.trainingApplication.upsert({
    where: {
      trainingOpportunityId_applicantId: {
        trainingOpportunityId: 'seed-trn-2',
        applicantId: 'seed-user-cand-4',
      },
    },
    update: {},
    create: {
      trainingOpportunityId: 'seed-trn-2',
      applicantId: 'seed-user-cand-4',
      motivation: 'Completing harbour safety orientation ahead of cadetship.',
      status: TrainingApplicationStatus.APPLIED,
    },
  });

  const extraTrainingApps = [
    {
      trainingOpportunityId: 'seed-trn-1',
      applicantId: 'seed-user-cand-3',
      motivation: 'Strengthening medium-speed diesel lubrication sampling and cooling log practices.',
      status: TrainingApplicationStatus.ADMITTED,
    },
    {
      trainingOpportunityId: 'seed-trn-3',
      applicantId: 'seed-user-cand-5',
      motivation: 'Expanding NMEA 0183/2000 diagnostic skills for coastal harbour tugs.',
      status: TrainingApplicationStatus.ADMITTED,
    },
    {
      trainingOpportunityId: 'seed-trn-4',
      applicantId: 'seed-user-cand-6',
      motivation: 'Standardising engine-room bill-of-materials and overhaul reporting.',
      status: TrainingApplicationStatus.ADMITTED,
    },
    {
      trainingOpportunityId: 'seed-trn-5',
      applicantId: 'seed-user-cand-7',
      motivation: 'Hands-on deck winch hydraulic circuit diagnostics ahead of dry-dock rotation.',
      status: TrainingApplicationStatus.APPLIED,
    },
    {
      trainingOpportunityId: 'seed-trn-6',
      applicantId: 'seed-user-cand-8',
      motivation: 'Learning berth turnaround documentation and coastal cargo spares manifests.',
      status: TrainingApplicationStatus.ADMITTED,
    },
    {
      trainingOpportunityId: 'seed-trn-3',
      applicantId: 'seed-user-cand-9',
      motivation: 'Deepening radar and AIS fault isolation skills.',
      status: TrainingApplicationStatus.APPLIED,
    },
    {
      trainingOpportunityId: 'seed-trn-2',
      applicantId: 'seed-user-cand-10',
      motivation: 'Completing Kilindini dry-dock safety and hot-work permit orientation.',
      status: TrainingApplicationStatus.ADMITTED,
    },
    {
      trainingOpportunityId: 'seed-trn-6',
      applicantId: 'seed-user-cand-11',
      motivation: 'Preparing for port operations logistics coordination role.',
      status: TrainingApplicationStatus.APPLIED,
    },
    {
      trainingOpportunityId: 'seed-trn-4',
      applicantId: 'seed-user-cand-12',
      motivation: 'Improving maintenance continuity records for tug support vessels.',
      status: TrainingApplicationStatus.ADMITTED,
    },
  ];

  for (const app of extraTrainingApps) {
    await prisma.trainingApplication.upsert({
      where: {
        trainingOpportunityId_applicantId: {
          trainingOpportunityId: app.trainingOpportunityId,
          applicantId: app.applicantId,
        },
      },
      update: {},
      create: app,
    });
  }

  await prisma.trainingRecord.upsert({
    where: {
      trainingOpportunityId_traineeId: {
        trainingOpportunityId: 'seed-trn-2',
        traineeId: 'seed-user-cand-1',
      },
    },
    update: {},
    create: {
      trainingOpportunityId: 'seed-trn-2',
      traineeId: 'seed-user-cand-1',
      recordedById: 'seed-user-tp-1',
      completionStatus: TrainingCompletionStatus.COMPLETED,
      completedAt: new Date('2026-10-15T16:00:00Z'),
      certificateRef: 'DEMO-CSTC-2026-014',
      notes: 'Completed attendance and practical safety checklist.',
    },
  });

  await prisma.trainingRecord.upsert({
    where: {
      trainingOpportunityId_traineeId: {
        trainingOpportunityId: 'seed-trn-4',
        traineeId: 'seed-user-cand-6',
      },
    },
    update: {},
    create: {
      trainingOpportunityId: 'seed-trn-4',
      traineeId: 'seed-user-cand-6',
      recordedById: 'seed-user-tp-2',
      completionStatus: TrainingCompletionStatus.COMPLETED,
      completedAt: new Date('2026-11-12T15:00:00Z'),
      certificateRef: 'DEMO-NSI-2026-031',
      notes: 'Completed vessel machinery documentation continuity assessment.',
    },
  });

  await prisma.trainingRecord.upsert({
    where: {
      trainingOpportunityId_traineeId: {
        trainingOpportunityId: 'seed-trn-3',
        traineeId: 'seed-user-cand-5',
      },
    },
    update: {},
    create: {
      trainingOpportunityId: 'seed-trn-3',
      traineeId: 'seed-user-cand-5',
      recordedById: 'seed-user-tp-2',
      completionStatus: TrainingCompletionStatus.ENROLLED,
      notes: 'Active simulator cohort underway at Bamburi campus.',
    },
  });

  // 12. Notifications across all required categories
  const notificationsSeed = [
    {
      id: 'seed-notif-1',
      userId: 'seed-user-emp-1',
      type: NotificationType.APPLICATION_RECEIVED,
      title: 'New Application Received',
      body: 'Fatuma Hassan applied for Workshop Assistant — Marine Fabrication & Prep.',
      linkUrl: '/employer/applications',
    },
    {
      id: 'seed-notif-2',
      userId: 'seed-user-cand-2',
      type: NotificationType.APPLICATION_STATUS,
      title: 'Application Shortlisted',
      body: 'Your application for Graduate Marine Engineering Placement was shortlisted by Coastline Marine Services (DEMO).',
      linkUrl: '/candidate/applications',
    },
    {
      id: 'seed-notif-3',
      userId: 'seed-user-cand-11',
      type: NotificationType.OFFER_RECEIVED,
      title: 'Engagement Offer Received',
      body: 'Mombasa Maritime Logistics (DEMO) sent you an offer for Maritime Logistics Assistant.',
      linkUrl: '/candidate/applications',
    },
    {
      id: 'seed-notif-4',
      userId: 'seed-user-emp-4',
      type: NotificationType.ENGAGEMENT_UPDATE,
      title: 'Deliverable Submitted for Review',
      body: 'Grace Njeri submitted Phase 1 Baseline Documentation for review.',
      linkUrl: '/employer/engagements/seed-eng-2',
    },
    {
      id: 'seed-notif-5',
      userId: 'seed-user-cand-2',
      type: NotificationType.TRAINING_UPDATE,
      title: 'Training Admission Confirmed',
      body: 'You have been admitted to Marine Diesel Preventive Maintenance Familiarisation.',
      linkUrl: '/training/seed-trn-1',
    },
    {
      id: 'seed-notif-6',
      userId: 'seed-user-emp-2',
      type: NotificationType.TECHNICAL_SERVICE_UPDATE,
      title: 'Technical Service Update Logged',
      body: 'OceanWorks Technical Support (DEMO) logged an approved update on Slipway Winch Hydraulic Pressure Gauge Calibration.',
      linkUrl: '/technical-services/seed-tsr-2',
    },
    {
      id: 'seed-notif-7',
      userId: 'seed-user-cand-1',
      type: NotificationType.VERIFICATION_UPDATE,
      title: 'Qualification Verification Approved',
      body: 'Your BSc Marine Engineering documentation record was verified by platform administration.',
      linkUrl: '/candidate/skills',
    },
    {
      id: 'seed-notif-8',
      userId: 'seed-user-admin-1',
      type: NotificationType.ADMIN_NOTICE,
      title: 'Knowledge Hub Review Queue Active',
      body: 'Draft and under-review machinery profiles and qualification checks await editorial verification.',
      linkUrl: '/admin/knowledge-hub',
    },
    {
      id: 'seed-notif-9',
      userId: 'seed-user-emp-3',
      type: NotificationType.APPLICATION_RECEIVED,
      title: 'Candidate Application Under Review',
      body: 'Peter and logistics applicants have active submissions across Mombasa Maritime Logistics roles.',
      linkUrl: '/employer/applications',
    },
    {
      id: 'seed-notif-10',
      userId: 'seed-user-tp-1',
      type: NotificationType.TRAINING_UPDATE,
      title: 'New Workshop Enrolments',
      body: 'Candidates applied to Marine Diesel Preventive Maintenance and Hydraulic Deck Machinery courses.',
      linkUrl: '/training-provider',
    },
    {
      id: 'seed-notif-11',
      userId: 'seed-user-tp-2',
      type: NotificationType.TRAINING_UPDATE,
      title: 'Bridge Electronics Cohort Active',
      body: 'Trainees are enrolled and completing assessments in Technical Documentation & Bridge Electronics.',
      linkUrl: '/training-provider',
    },
    {
      id: 'seed-notif-12',
      userId: 'seed-user-sp-1',
      type: NotificationType.TECHNICAL_SERVICE_UPDATE,
      title: 'Technical Liaison Assignment Active',
      body: 'OceanWorks Technical Support has assigned hydraulic & gantry liaison requests.',
      linkUrl: '/services',
    },
    {
      id: 'seed-notif-13',
      userId: 'seed-user-sp-2',
      type: NotificationType.TECHNICAL_SERVICE_UPDATE,
      title: 'Electronics Liaison & Service Record Complete',
      body: 'Reef Marine Electronics completed and archived an approved AIS shore reception resolution.',
      linkUrl: '/services',
    },
    {
      id: 'seed-notif-14',
      userId: 'seed-user-sp-3',
      type: NotificationType.TECHNICAL_SERVICE_UPDATE,
      title: 'Auxiliary Instrumentation Lead Open',
      body: 'Pwani Instrumentation has open technical service and purifier assistance inquiries to review.',
      linkUrl: '/services',
    },
    {
      id: 'seed-notif-15',
      userId: 'seed-user-cand-3',
      type: NotificationType.ENGAGEMENT_UPDATE,
      title: 'Engagement Contract Active',
      body: 'Your active hull & fabrication engagement with BlueHarbour Repair Yard is ready for milestone tracking.',
      linkUrl: '/candidate/engagements',
    },
    {
      id: 'seed-notif-16',
      userId: 'seed-user-cand-4',
      type: NotificationType.TRAINING_UPDATE,
      title: 'Training Application Received',
      body: 'Your application for Harbour Workshop Safety & Permit-to-Work Induction is awaiting admission review.',
      linkUrl: '/training/seed-trn-2',
    },
    {
      id: 'seed-notif-17',
      userId: 'seed-user-cand-5',
      type: NotificationType.TRAINING_UPDATE,
      title: 'Bridge Electronics Course Admitted',
      body: 'You are enrolled in Bridge Electronics, Radar & AIS Familiarisation at Nyali Seafarers Institute.',
      linkUrl: '/training/seed-trn-3',
    },
    {
      id: 'seed-notif-18',
      userId: 'seed-user-cand-6',
      type: NotificationType.TRAINING_UPDATE,
      title: 'Training Completion Recorded',
      body: 'Your completion record for Technical Documentation & Maintenance Continuity has been logged.',
      linkUrl: '/candidate/skills',
    },
    {
      id: 'seed-notif-19',
      userId: 'seed-user-cand-7',
      type: NotificationType.APPLICATION_STATUS,
      title: 'Interview Stage Update',
      body: 'Mombasa Maritime Logistics moved your Port Operations application to Interview review.',
      linkUrl: '/candidate/applications',
    },
    {
      id: 'seed-notif-20',
      userId: 'seed-user-cand-8',
      type: NotificationType.OFFER_RECEIVED,
      title: 'Engagement Offer Available',
      body: 'Kilindini Engineering Services sent an offer ready for your review.',
      linkUrl: '/candidate/applications',
    },
    {
      id: 'seed-notif-21',
      userId: 'seed-user-cand-9',
      type: NotificationType.APPLICATION_STATUS,
      title: 'Shortlist Confirmation',
      body: 'BlueHarbour Repair Yard shortlisted your profile for marine workshop support.',
      linkUrl: '/candidate/applications',
    },
    {
      id: 'seed-notif-22',
      userId: 'seed-user-cand-10',
      type: NotificationType.TRAINING_UPDATE,
      title: 'Safety Induction Confirmed',
      body: 'You have been admitted to Harbour Workshop Safety & Permit-to-Work Induction.',
      linkUrl: '/training/seed-trn-2',
    },
    {
      id: 'seed-notif-23',
      userId: 'seed-user-cand-12',
      type: NotificationType.ENGAGEMENT_UPDATE,
      title: 'Contract Onboarding Ready',
      body: 'Your Coastline Marine engagement workspace is active with scheduled deliverables.',
      linkUrl: '/candidate/engagements',
    },
  ];

  for (const n of notificationsSeed) {
    await prisma.notification.upsert({
      where: { id: n.id },
      update: {},
      create: {
        id: n.id,
        userId: n.userId,
        type: n.type,
        title: n.title,
        body: n.body,
        linkUrl: n.linkUrl,
        isRead: false,
      },
    });
  }

  // 13. Initial Audit Log
  await prisma.auditLog.upsert({
    where: { id: 'seed-audit-init-1' },
    update: {},
    create: {
      id: 'seed-audit-init-1',
      actorId: 'seed-user-admin-1',
      action: 'DEMO_SEED_INITIALIZED',
      entityType: 'System',
      entityId: 'marinex-demo',
      metadataJson: {
        environment: process.env.NODE_ENV ?? 'development',
        note: 'Fictional Mombasa maritime ecosystem seeded for local demonstration.',
      },
    },
  });

  await seedMachineryKnowledgeHub(prisma, skillBySlug);

  console.log('Marinex demo seed completed successfully (idempotent).');
}

main()
  .catch((error: unknown) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

