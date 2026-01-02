const { loadCharacters, getSkillById } = require('./dataLoader');

const DISTANCE_WEIGHTS = {
    sprint: { speed: 0.45, stamina: 0.1, power: 0.25, guts: 0.15, wisdom: 0.05 },
    mile: { speed: 0.35, stamina: 0.2, power: 0.2, guts: 0.15, wisdom: 0.1 },
    medium: { speed: 0.3, stamina: 0.3, power: 0.15, guts: 0.15, wisdom: 0.1 },
    long: { speed: 0.25, stamina: 0.4, power: 0.1, guts: 0.15, wisdom: 0.1 },
};

function simulateRace({ player, character, skills, distanceType = 'medium', opponentsCount = 4 }) {
    const weights = DISTANCE_WEIGHTS[distanceType] || DISTANCE_WEIGHTS.medium;
    const characters = loadCharacters();

    const userParticipant = buildParticipantFromPlayer(player, character, skills, weights, distanceType, true);

    const participants = [userParticipant];
    for (let i = 0; i < opponentsCount; i++) {
        const npcChar = characters[Math.floor(Math.random() * characters.length)];
        participants.push(buildNpcParticipant(npcChar, weights, distanceType, i + 1));
    }

    participants.sort((a, b) => b.score - a.score);

    const placement = participants.findIndex(p => p.isUser) + 1;
    const user = participants.find(p => p.isUser);

    return {
        placement,
        totalParticipants: participants.length,
        finalScore: user.score,
        field: participants,
        breakdown: user.breakdown,
        activatedSkills: user.activatedSkills,
    };
}

function buildParticipantFromPlayer(player, character, skillIds, weights, distanceType, isUser) {
    const baseStats = {
        speed: player.speed || 0,
        stamina: player.stamina || 0,
        power: player.power || 0,
        guts: player.guts || 0,
        wisdom: player.wisdom || 0,
    };

    const skills = Array.isArray(skillIds) ? skillIds.map(id => getSkillById(id)).filter(Boolean) : [];

    const effectiveStats = Object.assign({}, baseStats);
    const activatedSkills = [];
    let skillBonus = 0;

    for (const skill of skills) {
        if (skill.statMultipliers) {
            for (const [stat, mult] of Object.entries(skill.statMultipliers)) {
                if (!Object.prototype.hasOwnProperty.call(effectiveStats, stat)) continue;
                effectiveStats[stat] += Math.round(effectiveStats[stat] * mult);
            }
        }
    }

    const baseFromStats = weightedScore(effectiveStats, weights);
    const randomVariance = randomIntRange(0, 50);

    for (const skill of skills) {
        const chance = typeof skill.activationChance === 'number' ? skill.activationChance : 0;
        if (chance > 0 && Math.random() < chance) {
            const bonus = (skill.raceBonus && skill.raceBonus[distanceType]) || 0;
            if (bonus > 0) {
                skillBonus += bonus;
                activatedSkills.push({ id: skill.id, name: skill.name, bonus });
            }
        }
    }

    const score = baseFromStats + randomVariance + skillBonus;

    return {
        name: isUser ? player.uma_name || 'Your Uma' : character.name,
        characterId: character.id,
        isUser,
        score,
        breakdown: {
            baseFromStats,
            randomVariance,
            skillBonus,
        },
        activatedSkills,
    };
}

function buildNpcParticipant(character, weights, distanceType, index) {
    const variance = 200;
    const stats = {
        speed: character.baseStats.speed + randomIntRange(0, variance),
        stamina: character.baseStats.stamina + randomIntRange(0, variance),
        power: character.baseStats.power + randomIntRange(0, variance),
        guts: character.baseStats.guts + randomIntRange(0, variance),
        wisdom: character.baseStats.wisdom + randomIntRange(0, variance),
    };

    const baseFromStats = weightedScore(stats, weights);
    const randomVariance = randomIntRange(0, 50);
    const score = baseFromStats + randomVariance;

    return {
        name: `${character.name} (NPC ${index})`,
        characterId: character.id,
        isUser: false,
        score,
        breakdown: {
            baseFromStats,
            randomVariance,
            skillBonus: 0,
        },
        activatedSkills: [],
    };
}

function weightedScore(stats, weights) {
    let sum = 0;
    for (const [stat, w] of Object.entries(weights)) {
        sum += (stats[stat] || 0) * w;
    }
    return Math.round(sum);
}

function randomIntRange(min, maxInclusive) {
    return Math.floor(Math.random() * (maxInclusive - min + 1)) + min;
}

module.exports = {
    simulateRace,
};
