/** Coins a new player starts with. */
export const STARTING_COINS = 200;
/** Cap for both the coin balance and the piggy bank, so values stay exact and fit the HUD. */
export const MAX_COINS = 999_999_999;

/** Amounts added or spent must be whole, positive and exactly representable. */
export function isPositiveAmount(amount: number): boolean {
  return Number.isSafeInteger(amount) && amount > 0;
}

/** Adds `amount`, capped at MAX_COINS. An invalid amount leaves the balance unchanged. */
export function addToBalance(balance: number, amount: number): number {
  if (!isPositiveAmount(amount)) {
    return balance;
  }
  return Math.min(balance + amount, MAX_COINS);
}

/** The balance after spending `amount`, or null when the amount is invalid or not affordable. */
export function spendFromBalance(balance: number, amount: number): number | null {
  if (!isPositiveAmount(amount) || amount > balance) {
    return null;
  }
  return balance - amount;
}

/**
 * Moves the piggy bank into the coin balance. Whatever would push the balance past MAX_COINS stays
 * in the piggy bank instead of being lost.
 */
export function transferPiggy(
  coins: number,
  piggyCoins: number,
): { coins: number; piggyCoins: number } {
  const room = Math.max(0, MAX_COINS - coins);
  const moved = Math.min(Math.max(0, piggyCoins), room);
  return { coins: coins + moved, piggyCoins: piggyCoins - moved };
}
