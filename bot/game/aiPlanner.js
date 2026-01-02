const { getCharacterById } = require('./dataLoader');

const DISTANCE_WEIGHTS = {
    sprint: { speed: 0.45, stamina: 0.1, power: 0.25, guts: 0.15, wisdom: 0.05 },
    mile: { speed: 0.35, stamina: 0.2, power: 0.2, guts: 0.15, wisdom: 0.1 },
    medium: { speed: 0.3, stamina: 0.3, power: 0.15, guts: 0.15, wisdom: 0.1 },
    long: { speed: 0.25, stamina: 0.4, power: 0.1, guts: 0.15, wisdom: 0.1 },
};

const ACTIONS = ['train_speed', 'train_stamina', 'train_power', 'train_guts', 'train_wisdom', 'rest'];

function recommendAction(player, options = {}) {
    const distanceType = options.distanceType || 'medium';
    const weights = DISTANCE_WEIGHTS[distanceType] || DISTANCE_WEIGHTS.medium;
    const remainingTurns = Math.max(0, (player.max_turns || 0) - (player.current_turn || 0));
    const fatigue = player.fatigue || 0;
    const motivation = player.motivation || 3;

    const character = player.character_id ? getCharacterById(player.character_id) : null;
    const softCaps = (character && character.softCaps) || defaultSoftCaps();

    const utilities = {};

    for (const action of ACTIONS) {
        if (action === 'rest') {
            utilities.rest = scoreRestUtility(fatigue, motivation, remainingTurns);
        } else {
            const stat = action.replace('train_', '');
            utilities[action] = scoreTrainUtility(player, stat, weights, softCaps, fatigue, remainingTurns);
        }
    }

    let bestAction = ACTIONS[0];
    let bestScore = -Infinity;
    for (const action of ACTIONS) {
        const score = utilities[action];
        if (score > bestScore) {
            bestScore = score;
            bestAction = action;
        }
    }

    const explanation = buildExplanation(bestAction, utilities, {
        distanceType,
        fatigue,
        motivation,
        remainingTurns,
        weights,
        player,
        softCaps,
    });

    return { action: bestAction, explanation };
}

function scoreTrainUtility(player, stat, weights, softCaps, fatigue, remainingTurns) {
    const weight = weights[stat] || 0.1;
    const current = player[stat] || 0;
    const soft = softCaps[stat] || 800;
    const ratio = Math.min(current, soft) / soft;
    const deficiency = 1 - ratio;

    const fatigueFactor = 1 - Math.min(fatigue, 90) / 180;
    const turnsFactor = remainingTurns > 0 ? 1 + remainingTurns / 24 : 0.5;

    let score = weight * deficiency * 100 * fatigueFactor * turnsFactor;

    score += (Math.random() - 0.5) * 5;

    return score;
}

function scoreRestUtility(fatigue, motivation, remainingTurns) {
    const fatigueFactor = fatigue / 100;
    const motivationFactor = motivation <= 2 ? 0.4 : 0.0;
    const urgencyPenalty = remainingTurns > 4 ? 0 : (4 - remainingTurns) * 0.1;

    let score = 50 * fatigueFactor + 20 * motivationFactor - 30 * urgencyPenalty;
    score += (Math.random() - 0.5) * 5;
    return score;
}

function buildExplanation(action, utilities, context) {
    const { distanceType, fatigue, motivation, remainingTurns, weights, player, softCaps } = context;

    if (action === 'rest') {
        return `Recommended to **rest** because fatigue is ${fatigue} and there are ${remainingTurns} turns left. Rest utility (${utilities.rest.toFixed(1)}) is higher than all training options.`;
    }

    const stat = action.replace('train_', '');
    const weight = weights[stat] || 0;
    const current = player[stat] || 0;
    const soft = softCaps[stat] || 800;
    const ratio = Math.min(current, soft) / soft;

    return `Recommended to **train ${stat}** for a ${distanceType} race. This stat has weight ${weight.toFixed(2)} in that distance, current value ${current} (~${(ratio * 100).toFixed(0)}% of soft cap ${soft}), with fatigue ${fatigue} and motivation ${motivation}.`;
}

function defaultSoftCaps() {
    return {
        speed: 800,
        stamina: 800,
        power: 800,
        guts: 800,
        wisdom: 800,
    };
}

module.exports = {
    recommendAction,
};
