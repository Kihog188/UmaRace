const { randomInt } = require('crypto');

/**
 * Perform a training on a stat.
 * Returns { delta, injured }
 */
function doTraining(player, stat) {
  // If player has skip_turns > 0, they lose this turn
  if (player.skip_turns && player.skip_turns > 0) {
    return { skipped: true, message: 'Bị thương: mất 1 lượt huấn luyện tiếp theo', delta: 0 };
  }

  const delta = randomInt(5, 16); // 5 - 15

  // 10% chance injured
  const injured = Math.random() < 0.10;

  return { skipped: false, delta, injured };
}

module.exports = { doTraining };
