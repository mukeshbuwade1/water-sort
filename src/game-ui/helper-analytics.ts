import { helperKindParam, logEvent } from '@/analytics';
import { type PaidHelper } from '@/game-ui/helper-bar-model';

/** Logs a helper that applied, and the coins it cost when it cost any. */
export function logHelperUse(helper: PaidHelper, cost: number) {
  const kind = helperKindParam(helper);
  logEvent('helper_used', { kind, cost });
  if (cost > 0) {
    logEvent('coin_spend', { item: kind, amount: cost });
  }
}
