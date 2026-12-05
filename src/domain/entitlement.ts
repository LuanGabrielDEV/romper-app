import { z } from 'zod';
import { parseContract } from './contract';
import { Constants } from './database.types';
import { count, timestamp } from './schemas';

export type SubscriptionStatus = (typeof Constants.public.Enums.subscription_status)[number];

/** Direito de acesso da usuária, espelho de public.get_entitlement() (RN-01, RN-02, RN-03). */
export interface Entitlement {
  hasPaidAccess: boolean;
  freeDaysTotal: number;
  freeDaysGranted: number;
  /** Dias grátis que ainda podem ser liberados (nunca negativo). */
  freeDaysLeft: number;
  subscriptionStatus: SubscriptionStatus | null;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  /** Fim do acesso por convite/cortesia vigente, se houver. */
  grantEndsAt: Date | null;
}

const schema = z.object({
  has_paid_access: z.boolean(),
  free_days_total: count,
  free_days_granted: count,
  subscription_status: z.enum(Constants.public.Enums.subscription_status).nullable(),
  current_period_end: timestamp.nullable(),
  cancel_at_period_end: z.boolean(),
  grant_ends_at: timestamp.nullable(),
});

export function parseEntitlement(raw: unknown): Entitlement {
  const e = parseContract(schema, raw, 'get_entitlement');
  return {
    hasPaidAccess: e.has_paid_access,
    freeDaysTotal: e.free_days_total,
    freeDaysGranted: e.free_days_granted,
    freeDaysLeft: Math.max(0, e.free_days_total - e.free_days_granted),
    subscriptionStatus: e.subscription_status,
    currentPeriodEnd: e.current_period_end,
    cancelAtPeriodEnd: e.cancel_at_period_end,
    grantEndsAt: e.grant_ends_at,
  };
}
