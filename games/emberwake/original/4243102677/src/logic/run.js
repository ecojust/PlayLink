// Run outcomes: the summary shown on the end screens, game over and victory.

export function runStats(sim) {
  const { stats, world } = sim;
  return {
    kills: stats.kills,
    daysSurvived: stats.daysSurvived,
    heroesSummoned: stats.heroesSummoned,
    bestItem: stats.bestItem,
    night: world.clock.night,
    difficulty: sim.difficulty,
    hero: sim.progress.hero,
  };
}

// The heart fire went out. The sim stops stepping afterwards.
export function gameOver(sim) {
  if (sim.over) return;
  sim.over = true;
  sim.emit({ type: 'gameover', stats: runStats(sim) });
}

// Dawn after the final night. The sim keeps running (endless nights) if the host keeps stepping.
export function declareVictory(sim) {
  sim.victory = true;
  sim.emit({ type: 'victory', stats: runStats(sim) });
}
