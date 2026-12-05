import { describe, expect, it } from 'vitest';
import { parseEntitlement } from './entitlement';

describe('parseEntitlement', () => {
  it('usuária no período grátis, sem assinatura', () => {
    expect(
      parseEntitlement({
        has_paid_access: false,
        free_days_total: 7,
        free_days_granted: 3,
        subscription_status: null,
        current_period_end: null,
        cancel_at_period_end: false,
        grant_ends_at: null,
      }),
    ).toEqual({
      hasPaidAccess: false,
      freeDaysTotal: 7,
      freeDaysGranted: 3,
      freeDaysLeft: 4,
      subscriptionStatus: null,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
      grantEndsAt: null,
    });
  });

  it('assinante cancelada até o fim do período, com convite vigente', () => {
    const e = parseEntitlement({
      has_paid_access: true,
      free_days_total: 7,
      free_days_granted: 7,
      subscription_status: 'canceled',
      current_period_end: '2027-01-15T03:00:00+00:00',
      cancel_at_period_end: true,
      grant_ends_at: '2027-01-04T10:00:00+00:00',
    });
    expect(e.subscriptionStatus).toBe('canceled');
    expect(e.currentPeriodEnd).toEqual(new Date('2027-01-15T03:00:00Z'));
    expect(e.freeDaysLeft).toBe(0);
  });

  it('dias grátis concedidos acima do total (configuração reduzida depois) não ficam negativos', () => {
    const e = parseEntitlement({
      has_paid_access: false,
      free_days_total: 5,
      free_days_granted: 7,
      subscription_status: null,
      current_period_end: null,
      cancel_at_period_end: false,
      grant_ends_at: null,
    });
    expect(e.freeDaysLeft).toBe(0);
  });

  it('recusa status de assinatura desconhecido', () => {
    expect(() =>
      parseEntitlement({
        has_paid_access: true,
        free_days_total: 7,
        free_days_granted: 0,
        subscription_status: 'ativa',
        current_period_end: null,
        cancel_at_period_end: false,
        grant_ends_at: null,
      }),
    ).toThrow(/get_entitlement/);
  });
});
