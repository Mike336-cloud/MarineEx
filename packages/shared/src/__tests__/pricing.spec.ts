import { describe, expect, it } from 'vitest';
import {
  calculateEngagementPricing,
  canAddTeamMember,
  canAskMarineAi,
  canCreateOpportunityPost,
  canCreateServiceRequest,
  CompensationType,
  evaluateUpgradeRecommendation,
  PricingTier,
} from '../index';

describe('Pricing Business Logic (Basic Free -> Pro -> Max)', () => {
  it('waives fees for stipend/cadetship placements on Basic Free tier', () => {
    const result = calculateEngagementPricing({
      tier: PricingTier.BASIC,
      grossContractKes: 35_000,
      compensationType: CompensationType.STIPEND,
    });
    expect(result.isFeeWaivedCadetship).toBe(true);
    expect(result.employerFeeBeforeTaxKes).toBe(0);
    expect(result.contractorFeeKes).toBe(0);
    expect(result.netContractorPayoutKes).toBe(35_000);
  });

  it('calculates Basic 8%, Pro 6%, Max 4% fees with Kenya 16% VAT on platform fee only', () => {
    const basic = calculateEngagementPricing({
      tier: PricingTier.BASIC,
      grossContractKes: 100_000,
      compensationType: CompensationType.FIXED_PROJECT,
    });
    expect(basic.employerFeeBeforeTaxKes).toBe(8_000);
    expect(basic.employerFeeVatKes).toBe(1_280);
    expect(basic.totalEmployerPayableKes).toBe(109_280);
    expect(basic.contractorFeeKes).toBe(5_000);
    expect(basic.netContractorPayoutKes).toBe(95_000);

    const pro = calculateEngagementPricing({
      tier: PricingTier.PRO,
      grossContractKes: 100_000,
      compensationType: CompensationType.FIXED_PROJECT,
    });
    expect(pro.employerFeeBeforeTaxKes).toBe(6_000);
    expect(pro.contractorFeeKes).toBe(3_000);

    const max = calculateEngagementPricing({
      tier: PricingTier.MAX,
      grossContractKes: 100_000,
      compensationType: CompensationType.FIXED_PROJECT,
    });
    expect(max.employerFeeBeforeTaxKes).toBe(4_000);
    expect(max.contractorFeeKes).toBe(2_000);
  });

  it('applies high-value fee caps and volume discounts cleanly', () => {
    const bigMax = calculateEngagementPricing({
      tier: PricingTier.MAX,
      grossContractKes: 3_000_000,
      compensationType: CompensationType.FIXED_PROJECT,
      applyKenyaVat: false,
    });
    expect(bigMax.employerFeeBeforeTaxKes).toBe(75_000);
    expect(bigMax.appliedCapNotice).toContain('75,000');

    const highVolBasic = calculateEngagementPricing({
      tier: PricingTier.BASIC,
      grossContractKes: 200_000,
      compensationType: CompensationType.FIXED_PROJECT,
      monthlyOrgVolumeKes: 1_200_000,
      applyKenyaVat: false,
    });
    expect(highVolBasic.volumeDiscountApplied).toBe(true);
    expect(highVolBasic.effectiveEmployerRate).toBe(0.05);
    expect(highVolBasic.employerFeeBeforeTaxKes).toBe(10_000);
  });

  it('enforces Basic quotas and recommends Pro/Max upgrades appropriately', () => {
    const oppLimit = canCreateOpportunityPost({
      tier: PricingTier.BASIC,
      activeOpportunitiesCount: 2,
    });
    expect(oppLimit.allowed).toBe(false);
    expect(oppLimit.recommendedUpgradeTier).toBe(PricingTier.PRO);

    const srLimit = canCreateServiceRequest({
      tier: PricingTier.BASIC,
      requestsThisMonth: 1,
    });
    expect(srLimit.allowed).toBe(false);
    expect(srLimit.recommendedUpgradeTier).toBe(PricingTier.PRO);

    const seatLimit = canAddTeamMember({
      tier: PricingTier.PRO,
      currentSeatCount: 5,
    });
    expect(seatLimit.allowed).toBe(false);
    expect(seatLimit.recommendedUpgradeTier).toBe(PricingTier.MAX);

    const aiAllowed = canAskMarineAi({
      tier: PricingTier.BASIC,
      queriesToday: 4,
    });
    expect(aiAllowed.allowed).toBe(true);
  });

  it('recommends Pro or Max when monthly contract volume makes subscription cheaper', () => {
    const lowVol = evaluateUpgradeRecommendation({
      currentTier: PricingTier.BASIC,
      monthlyPaidContractVolumeKes: 50_000,
    });
    expect(lowVol.recommendedTier).toBe(PricingTier.BASIC);

    const midVol = evaluateUpgradeRecommendation({
      currentTier: PricingTier.BASIC,
      monthlyPaidContractVolumeKes: 400_000,
    });
    expect(midVol.recommendedTier).toBe(PricingTier.PRO);
    expect(midVol.estimatedNetMonthlySavingsKes).toBeGreaterThan(0);

    const highVol = evaluateUpgradeRecommendation({
      currentTier: PricingTier.BASIC,
      monthlyPaidContractVolumeKes: 900_000,
    });
    expect(highVol.recommendedTier).toBe(PricingTier.MAX);
    expect(highVol.estimatedNetMonthlySavingsKes).toBeGreaterThan(0);
  });
});
