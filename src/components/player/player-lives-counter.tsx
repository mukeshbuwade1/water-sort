import { LivesCounter } from '@/components/ui/lives-counter';
import { useLivesStatus } from '@/hooks/use-lives-status';

/**
 * The lives counter showing the player's lives and the live countdown to the next one. It is the
 * only component that re-renders on the one-second tick.
 */
export function PlayerLivesCounter() {
  const { lives, nextLifeInSeconds } = useLivesStatus();

  return <LivesCounter lives={lives} nextLifeInSeconds={nextLifeInSeconds} />;
}
