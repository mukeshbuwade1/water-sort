/**
 * Board layout and motion constants for the game screen. Pure values only: no React Native, so the
 * layout and pour maths can be unit-tested in Node.
 */
import { Layout, Motion, Spacing } from '@/constants/theme';

/** Most bottles in one row. The bottle width always assumes a full row, so sizes stay steady. */
export const MAX_BOTTLES_PER_ROW = 5;

/** Bottle height divided by bottle width for the tall test tube, wherever the board fits it. */
export const BOTTLE_ASPECT = 3.7;

/** The shortest the tube gets, as height divided by width, on a board too short for the tall one. */
export const MIN_BOTTLE_ASPECT = 2.7;

/** Horizontal gap between bottles, as a fraction of the bottle width (split across both sides). */
export const BOTTLE_GAP_RATIO = 0.3;

/**
 * The narrowest bottle whose cell (the bottle plus its gaps) is still a full touch target wide.
 * Below this the tube gets shorter instead of narrower, until it reaches `MIN_BOTTLE_ASPECT`.
 */
export const MIN_TOUCH_BOTTLE_WIDTH = Math.ceil(Layout.minTouchTarget / (1 + BOTTLE_GAP_RATIO));

/** Widest a bottle gets, in points, so tablets and wide web windows do not show giant bottles. */
export const MAX_BOTTLE_WIDTH = 72;

/** How far a selected bottle rises, in points. The board reserves this much above the top row. */
export const LIFT_DISTANCE = 20;

/** Vertical gap between rows: room for a lifted bottle plus a small margin. */
export const ROW_GAP = LIFT_DISTANCE + Spacing.two;

/** Spring for lifting and lowering a bottle. */
export const LIFT_SPRING = { dampingRatio: 0.6, duration: 300 } as const;

/** How far a pouring bottle tilts toward its target, in degrees. */
export const POUR_TILT_DEG = 45;

/** Gap between the pouring bottle's mouth and the target's top, as a fraction of the bottle width. */
export const POUR_MOUTH_CLEARANCE_RATIO = 0.1;

/** Time for the source bottle to fly to its pour pose. */
export const POUR_MOVE_MS = 180;

/** Time the source holds its pose while the liquid moves across. */
export const POUR_TRANSFER_MS = 240;

/** Time for the source bottle to fly back to its slot. */
export const POUR_RETURN_MS = 180;

/** Length of one animated pour; input stays locked for exactly this long. */
export const POUR_DURATION_MS = POUR_MOVE_MS + POUR_TRANSFER_MS + POUR_RETURN_MS;

/** Horizontal travel of each step of the invalid-move shake, in points. */
export const SHAKE_DISTANCE = 6;

/** Duration of each of the five shake steps. */
export const SHAKE_STEP_MS = 50;

/** How long the red invalid-move outline stays fully visible before it fades. */
export const INVALID_FLASH_MS = 400;

/** Length of the sparkle burst on a completed bottle. */
export const SPARKLE_MS = 700;

/** How often the level countdown ticks while it runs. */
export const TIMER_TICK_MS = 250;

/**
 * Most time one countdown tick may count. A suspended JS thread or a clock jump then costs the
 * player at most this much.
 */
export const TIMER_MAX_STEP_MS = 1000;

/** From this many seconds left, the countdown turns urgent and is announced once. */
export const TIMER_URGENT_SECONDS = 10;

/** After a panel closes or the app returns to the foreground, the countdown waits this long. */
export const TIMER_RESUME_GRACE_MS = 400;

/** Pause between the winning pour landing and COMPLETED! showing, so the sparkles play out. */
export const WIN_REVEAL_DELAY_MS = SPARKLE_MS;

/**
 * Pause after Home gains focus before a requested OUT OF HEARTS panel opens, and before DAILY
 * REWARD opens by itself once Home is free. It also covers a previous panel's closing fade, so two
 * panels never show or animate at once.
 */
export const HOME_PANEL_DELAY_MS = 400;

/** How long DAILY REWARD stays open after a claim (the tick pop and the coin count-up). */
export const DAILY_REWARD_CELEBRATION_MS = 1500;

/**
 * Pause between COMPLETED! appearing and its coin reward rising in. The coin sound plays at the
 * same moment, so the two stay in step.
 */
export const REWARD_REVEAL_DELAY_MS = 300;

/**
 * Pause between COMPLETED! appearing and its streak line rising in, when the win paid a streak
 * bonus. The reward counts up to include the bonus, and a second coin sound plays, at the same
 * moment.
 */
export const STREAK_BONUS_DELAY_MS = 600;

/**
 * Pause between COMPLETED! appearing and a level chest popping in, closed, when the win paid no
 * streak bonus: the chest takes the streak line's slot in time.
 */
export const CHEST_REVEAL_DELAY_MS = 600;

/**
 * Pause between COMPLETED! appearing and a level chest popping in when the win also paid a streak
 * bonus: after the streak line's count has finished, so the chest comes last.
 */
export const CHEST_REVEAL_AFTER_STREAK_MS = STREAK_BONUS_DELAY_MS + Motion.coinCountMs;

/**
 * Pause between a level chest popping in and opening. As it opens, its payout row rises in, the
 * reward counts up by the chest coins and the coin sound plays.
 */
export const CHEST_OPEN_DELAY_MS = 400;

/** How long a level chest's lid takes to lift, as its glow blooms and its body pulses. */
export const CHEST_LID_OPEN_MS = 300;

/**
 * Pause between the Settings panel closing on REPLAY and RESET LEVEL opening, so the Settings Modal
 * has fully closed first and two Modals are never shown or animating at once.
 */
export const PANEL_SWAP_DELAY_MS = 400;
