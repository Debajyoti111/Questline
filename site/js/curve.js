// The app's own levels, so the website counts and climbs the way the app does.
export const TOP = 70;
/** What a regular user earns in a day. The app stops counting at 100. */
export const REGULAR_DAY = 60;

const RANKS = [
  [70, 'Legend'],
  [50, 'Champion'],
  [30, 'Questmaster'],
  [20, 'Trailblazer'],
  [10, 'Pathfinder'],
  [1, 'Wanderer'],
];

/** The XP at which a level starts. */
export const startOf = (level) => Math.round(9000 * ((level - 1) / (TOP - 1)) ** 1.5);
export const levelOf = (xp) => {
  let level = 1;
  while (level < TOP && xp >= startOf(level + 1)) level++;
  return level;
};
export const rankOf = (level) => RANKS.find(([from]) => level >= from)[1];
