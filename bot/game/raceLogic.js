const { randomInt } = require('crypto');

function computePerformance(player) {
  // player fields: speed, stamina, power, wisdom
  const rand = randomInt(0, 51);
  const perf = (player.speed * 0.4) + (player.stamina * 0.3) + (player.power * 0.2) + (player.wisdom * 0.1) + rand;
  return Math.round(perf);
}

module.exports = { computePerformance };
