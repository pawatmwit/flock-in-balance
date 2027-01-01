// Numbers printed in the four tiles of the card's square. The two mixed tiles are pq each,
// half of the expected 2pq birds, so the four tiles add up to the flock.
import { hwCounts } from '../stats.js';
export function tileValues(counts) {
  const [black, blue, splash] = hwCounts(counts);
  return { splash, pq: blue / 2, black };
}
