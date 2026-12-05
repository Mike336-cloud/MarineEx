import { CompensationType } from './enums';

export enum PricingTier {
  BASIC = 'BASIC',
  PRO = 'PRO',
  MAX = 'MAX',
}

export type BillingCycle = 'MONTHLY' | 'ANNUAL';

export interface PlanEntitlements {
  tier: PricingTier;
  name: string;
  tagline: string;
  monthlyPriceKes: number;
  annualPriceKes: number;
  /** Maximum active published opportunities allowed concurrently without upgrading (null = unlimited). */
  maxActiveOpportunities: number | null;
  /** Maximum Technical Service Requests per calendar month (null = unlimited). */
  maxMonthlyServiceRequests: number | null;
  /** Maximum organisation team member seats. */
  maxTeamSeats: number;
  /** Daily Marine Engineering AI Assistant query allowance. */
  dailyAiQueryLimit: number;
  /** Monthly included Priority Technical Assistance SLA tickets. */
  includedPriorityAssistanceTickets: number;
  /** Standard employer/organisation fee rate on settled paid engagements (0.08 = 8%). */
  employerFeeRate: number;
  /** Fee rate charged on settled paid freelance/contract talent payouts (0.05 = 5%). */
  contractorFeeRate: number;
  /** Technical service coordination fee rate charged on settled work orders. */
  serviceCoordinationFeeRate: number;
  /** Training course listing fee in KES (first N free via freeTrainingListingsIncluded). */
  trainingListingFeeKes: number;
  freeTrainingListingsIncluded: number;
  /** Maximum platform fee per single contract in KES to keep large dockyard contracts competitive. */
  maxContractFeeCapKes: number;
  /** Minimum fee in KES on non-cadet paid engagements. */
  minPaidEngagementFeeKes: number;
  /** Eligible for official OEM verified Machinery Hub badge hosting. */
  supportsOemVerifiedHub: boolean;
  /** Priority verification & editorial review turnaround target. */
  verificationSlaLabel: string;
  features: string[];
}

export const KENYA_VAT_RATE = 0.16;
export const VOLUME_DISCOUNT_THRESHOLD_KES = 1_000_000;
export const VOLUME_DISCOUNT_EMPLOYER_RATE = 0.05;
export const MAX_CONTRACTOR_FEE_CAP_KES = 50_000;

export const PLAN_ENTITLEMENTS: Record<PricingTier, PlanEntitlements> = {
  [PricingTier.BASIC]: {
    tier: PricingTier.BASIC,
    name: 'Basic (Free)',
    tagline: 'Build trust first — explore talent, post initial roles, and learn at KSh 0/month.',
    monthlyPriceKes: 0,
    annualPriceKes: 0,
    maxActiveOpportunities: 2,
    maxMonthlyServiceRequests: 1,
    maxTeamSeats: 1,
    dailyAiQueryLimit: 10,
    includedPriorityAssistanceTickets: 0,
    employerFeeRate: 0.08,
    contractorFeeRate: 0.05,
    serviceCoordinationFeeRate: 0.07,
    trainingListingFeeKes: 3_500,
    freeTrainingListingsIncluded: 2,
    maxContractFeeCapKes: 100_000,
    minPaidEngagementFeeKes: 1_000,
    supportsOemVerifiedHub: false,
    verificationSlaLabel: 'Standard review queue (3–5 business days)',
    features: [
      'KSh 0 monthly fee forever for first-time maritime stakeholders',
      'Up to 2 active opportunity postings & 1 Technical Service Request/month',
      '0% platform fee on unpaid or stipend cadetships & attachments',
      'Full Machinery Knowledge Hub access + 10 Marine AI queries/day',
      'First 2 workshop listings free for Training Providers',
    ],
  },
  [PricingTier.PRO]: {
    tier: PricingTier.PRO,
    name: 'Pro',
    tagline: 'For active Mombasa yards, marine contractors, and growing academies.',
    monthlyPriceKes: 4_500,
    annualPriceKes: 45_000,
    maxActiveOpportunities: 15,
    maxMonthlyServiceRequests: null,
    maxTeamSeats: 5,
    dailyAiQueryLimit: 100,
    includedPriorityAssistanceTickets: 2,
    employerFeeRate: 0.06,
    contractorFeeRate: 0.03,
    serviceCoordinationFeeRate: 0.05,
    trainingListingFeeKes: 2_000,
    freeTrainingListingsIncluded: 5,
    maxContractFeeCapKes: 85_000,
    minPaidEngagementFeeKes: 1_000,
    supportsOemVerifiedHub: false,
    verificationSlaLabel: 'Priority review queue (24–48 business hours)',
    features: [
      'Up to 15 active opportunity postings & unlimited service request dispatches',
      'Up to 5 team seats (Owner, Manager, Technical Lead)',
      'Lower 6% settled engagement fee & 5% service coordination fee',
      '100 Marine AI queries/day + 2 Priority Technical Assistance tickets/month',
      'Applicant shortlist CSV exports & priority verification review',
    ],
  },
  [PricingTier.MAX]: {
    tier: PricingTier.MAX,
    name: 'Max',
    tagline: 'For shipping lines, port terminal operators, and authorised OEM partners.',
    monthlyPriceKes: 15_000,
    annualPriceKes: 150_000,
    maxActiveOpportunities: null,
    maxMonthlyServiceRequests: null,
    maxTeamSeats: 25,
    dailyAiQueryLimit: 500,
    includedPriorityAssistanceTickets: 10,
    employerFeeRate: 0.04,
    contractorFeeRate: 0.02,
    serviceCoordinationFeeRate: 0.04,
    trainingListingFeeKes: 0,
    freeTrainingListingsIncluded: 999,
    maxContractFeeCapKes: 75_000,
    minPaidEngagementFeeKes: 1_000,
    supportsOemVerifiedHub: true,
    verificationSlaLabel: 'Dedicated liaison queue (same business day)',
    features: [
      'Unlimited opportunity listings, service requests & training postings',
      'Up to 25 team seats with compliance audit log exports',
      'Lowest 4% settled engagement fee capped at KSh 75,000 per contract',
      '500 Marine AI queries/day + 10 Priority Assistance SLA tickets/month',
      'Eligible for Verified OEM Machinery Hub hosting & KRA eTIMS invoicing',
    ],
  },
};

export interface QuotaCheckResult {
  allowed: boolean;
  limit: number | null;
  currentUsage: number;
  reason?: string;
  recommendedUpgradeTier?: PricingTier;
}

export function getPlanEntitlements(tier: PricingTier): PlanEntitlements {
  return PLAN_ENTITLEMENTS[tier];
}

export function canCreateOpportunityPost(params: {
  tier: PricingTier;
  activeOpportunitiesCount: number;
}): QuotaCheckResult {
  const plan = PLAN_ENTITLEMENTS[params.tier];
  if (
    plan.maxActiveOpportunities !== null &&
    params.activeOpportunitiesCount >= plan.maxActiveOpportunities
  ) {
    return {
      allowed: false,
      limit: plan.maxActiveOpportunities,
      currentUsage: params.activeOpportunitiesCount,
      reason: `${plan.name} includes up to ${plan.maxActiveOpportunities} active opportunity postings. Upgrade to scale hiring.`,
      recommendedUpgradeTier: params.tier === PricingTier.BASIC ? PricingTier.PRO : PricingTier.MAX,
    };
  }
  return {
    allowed: true,
    limit: plan.maxActiveOpportunities,
    currentUsage: params.activeOpportunitiesCount,
  };
}

export function canCreateServiceRequest(params: {
  tier: PricingTier;
  requestsThisMonth: number;
}): QuotaCheckResult {
  const plan = PLAN_ENTITLEMENTS[params.tier];
  if (
    plan.maxMonthlyServiceRequests !== null &&
    params.requestsThisMonth >= plan.maxMonthlyServiceRequests
  ) {
    return {
      allowed: false,
      limit: plan.maxMonthlyServiceRequests,
      currentUsage: params.requestsThisMonth,
      reason: `${plan.name} allows ${plan.maxMonthlyServiceRequests} Technical Service Request per month. Upgrade to Pro for unlimited dispatches.`,
      recommendedUpgradeTier: PricingTier.PRO,
    };
  }
  return {
    allowed: true,
    limit: plan.maxMonthlyServiceRequests,
    currentUsage: params.requestsThisMonth,
  };
}

export function canAddTeamMember(params: {
  tier: PricingTier;
  currentSeatCount: number;
}): QuotaCheckResult {
  const plan = PLAN_ENTITLEMENTS[params.tier];
  if (params.currentSeatCount >= plan.maxTeamSeats) {
    return {
      allowed: false,
      limit: plan.maxTeamSeats,
      currentUsage: params.currentSeatCount,
      reason: `${plan.name} supports up to ${plan.maxTeamSeats} organisation seat(s).`,
      recommendedUpgradeTier: params.tier === PricingTier.BASIC ? PricingTier.PRO : PricingTier.MAX,
    };
  }
  return {
    allowed: true,
    limit: plan.maxTeamSeats,
    currentUsage: params.currentSeatCount,
  };
}

export function canAskMarineAi(params: {
  tier: PricingTier;
  queriesToday: number;
}): QuotaCheckResult {
  const plan = PLAN_ENTITLEMENTS[params.tier];
  if (params.queriesToday >= plan.dailyAiQueryLimit) {
    return {
      allowed: false,
      limit: plan.dailyAiQueryLimit,
      currentUsage: params.queriesToday,
      reason: `Daily limit of ${plan.dailyAiQueryLimit} Marine AI queries reached for ${plan.name}.`,
      recommendedUpgradeTier: params.tier === PricingTier.BASIC ? PricingTier.PRO : PricingTier.MAX,
    };
  }
  return {
    allowed: true,
    limit: plan.dailyAiQueryLimit,
    currentUsage: params.queriesToday,
  };
}

export interface EngagementPricingInput {
  tier: PricingTier;
  grossContractKes: number;
  compensationType: CompensationType;
  monthlyOrgVolumeKes?: number;
  isCadetshipOrInternship?: boolean;
  applyKenyaVat?: boolean;
}

export interface EngagementPricingBreakdown {
  tier: PricingTier;
  grossContractKes: number;
  isFeeWaivedCadetship: boolean;
  effectiveEmployerRate: number;
  effectiveContractorRate: number;
  volumeDiscountApplied: boolean;
  employerFeeBeforeTaxKes: number;
  employerFeeVatKes: number;
  totalEmployerPayableKes: number;
  contractorFeeKes: number;
  netContractorPayoutKes: number;
  platformTotalRevenueBeforeVatKes: number;
  appliedCapNotice?: string;
}

export function calculateEngagementPricing(
  input: EngagementPricingInput,
): EngagementPricingBreakdown {
  const plan = PLAN_ENTITLEMENTS[input.tier];
  const gross = Math.max(0, Math.round(input.grossContractKes));
  const isCadetOrUnpaid =
    Boolean(input.isCadetshipOrInternship) ||
    input.compensationType === CompensationType.STIPEND ||
    input.compensationType === CompensationType.UNPAID_SUPERVISED ||
    gross === 0;

  if (isCadetOrUnpaid) {
    return {
      tier: input.tier,
      grossContractKes: gross,
      isFeeWaivedCadetship: true,
      effectiveEmployerRate: 0,
      effectiveContractorRate: 0,
      volumeDiscountApplied: false,
      employerFeeBeforeTaxKes: 0,
      employerFeeVatKes: 0,
      totalEmployerPayableKes: gross,
      contractorFeeKes: 0,
      netContractorPayoutKes: gross,
      platformTotalRevenueBeforeVatKes: 0,
      appliedCapNotice: '0% fee applied to support cadetships, attachments, and stipend placements.',
    };
  }

  const volumeDiscountApplied =
    (input.monthlyOrgVolumeKes ?? 0) >= VOLUME_DISCOUNT_THRESHOLD_KES &&
    plan.employerFeeRate > VOLUME_DISCOUNT_EMPLOYER_RATE;

  const effectiveEmployerRate = volumeDiscountApplied
    ? VOLUME_DISCOUNT_EMPLOYER_RATE
    : plan.employerFeeRate;

  const isSalariedPlacement = input.compensationType === CompensationType.MONTHLY_SALARY;
  const effectiveContractorRate = isSalariedPlacement ? 0 : plan.contractorFeeRate;

  const rawEmployerFee = Math.round(gross * effectiveEmployerRate);
  const flooredEmployerFee = Math.max(plan.minPaidEngagementFeeKes, rawEmployerFee);
  const capApplied = flooredEmployerFee > plan.maxContractFeeCapKes;
  const employerFeeBeforeTaxKes = Math.min(flooredEmployerFee, plan.maxContractFeeCapKes);

  const employerFeeVatKes =
    input.applyKenyaVat === false ? 0 : Math.round(employerFeeBeforeTaxKes * KENYA_VAT_RATE);

  const rawContractorFee = Math.round(gross * effectiveContractorRate);
  const contractorFeeKes = Math.min(rawContractorFee, MAX_CONTRACTOR_FEE_CAP_KES);

  return {
    tier: input.tier,
    grossContractKes: gross,
    isFeeWaivedCadetship: false,
    effectiveEmployerRate,
    effectiveContractorRate,
    volumeDiscountApplied,
    employerFeeBeforeTaxKes,
    employerFeeVatKes,
    totalEmployerPayableKes: gross + employerFeeBeforeTaxKes + employerFeeVatKes,
    contractorFeeKes,
    netContractorPayoutKes: Math.max(0, gross - contractorFeeKes),
    platformTotalRevenueBeforeVatKes: employerFeeBeforeTaxKes + contractorFeeKes,
    ...(capApplied
      ? {
          appliedCapNotice: `Single-contract fee ceiling of KSh ${plan.maxContractFeeCapKes.toLocaleString('en-KE')} applied.`,
        }
      : {}),
  };
}

export function evaluateUpgradeRecommendation(params: {
  currentTier: PricingTier;
  monthlyPaidContractVolumeKes: number;
}): {
  recommendedTier: PricingTier;
  estimatedMonthlyFeeOnCurrentKes: number;
  estimatedMonthlyTotalOnRecommendedKes: number;
  estimatedNetMonthlySavingsKes: number;
  reason: string;
} {
  const currentBreakdown = calculateEngagementPricing({
    tier: params.currentTier,
    grossContractKes: params.monthlyPaidContractVolumeKes,
    compensationType: CompensationType.FIXED_PROJECT,
    monthlyOrgVolumeKes: params.monthlyPaidContractVolumeKes,
    applyKenyaVat: false,
  });
  const currentTotalCost =
    PLAN_ENTITLEMENTS[params.currentTier].monthlyPriceKes +
    currentBreakdown.employerFeeBeforeTaxKes;

  let bestTier = params.currentTier;
  let bestTotalCost = currentTotalCost;

  for (const candidateTier of [PricingTier.BASIC, PricingTier.PRO, PricingTier.MAX]) {
    const breakdown = calculateEngagementPricing({
      tier: candidateTier,
      grossContractKes: params.monthlyPaidContractVolumeKes,
      compensationType: CompensationType.FIXED_PROJECT,
      monthlyOrgVolumeKes: params.monthlyPaidContractVolumeKes,
      applyKenyaVat: false,
    });
    const candidateTotal = PLAN_ENTITLEMENTS[candidateTier].monthlyPriceKes + breakdown.employerFeeBeforeTaxKes;
    if (candidateTotal < bestTotalCost) {
      bestTier = candidateTier;
      bestTotalCost = candidateTotal;
    }
  }

  const savings = Math.max(0, currentTotalCost - bestTotalCost);
  return {
    recommendedTier: bestTier,
    estimatedMonthlyFeeOnCurrentKes: currentTotalCost,
    estimatedMonthlyTotalOnRecommendedKes: bestTotalCost,
    estimatedNetMonthlySavingsKes: savings,
    reason:
      bestTier === params.currentTier
        ? `${PLAN_ENTITLEMENTS[params.currentTier].name} is already the most cost-effective plan at this monthly contract volume.`
        : `Upgrading to ${PLAN_ENTITLEMENTS[bestTier].name} saves ~KSh ${savings.toLocaleString('en-KE')}/month due to lower transaction fees.`,
  };
}
