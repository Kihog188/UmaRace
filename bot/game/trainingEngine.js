const MOTIVATION_MULTIPLIERS = {
    1: 0.7,
    2: 0.85,
    3: 1.0,
    4: 1.1,
    5: 1.2,
};

function trainStat(player, character, stat) {
    const baseGain = randomIntRange(8, 15);
    const growth = (character && character.growthRates && character.growthRates[stat]) || 1.0;
    const motivation = player.motivation || 3;
    const motivationMult = MOTIVATION_MULTIPLIERS[motivation] || 1.0;
    const fatigue = player.fatigue || 0;
    const fatigueMult = 1 - Math.min(fatigue, 80) / 160;

    let gain = Math.max(0, Math.round(baseGain * growth * motivationMult * fatigueMult));

    const currentVal = player[stat] || 0;
    const softCap = (character && character.softCaps && character.softCaps[stat]) || 800;
    const hardCap = (character && character.hardCaps && character.hardCaps[stat]) || 1200;

    if (currentVal >= hardCap) {
        gain = 0;
    } else if (currentVal + gain > hardCap) {
        gain = hardCap - currentVal;
    }

    if (currentVal >= softCap && gain > 0) {
        gain = Math.max(1, Math.round(gain * 0.5));
    }

    const fatigueIncrease = 8 + Math.floor(Math.random() * 5);
    const newFatigue = Math.min(100, fatigue + fatigueIncrease);

    let motivationDelta = 0;
    if (gain >= 15) motivationDelta = 1;
    else if (gain === 0) motivationDelta = -1;

    const newMotivation = clamp(motivation + motivationDelta, 1, 5);

    const injuryChanceBase = 0.03;
    const injuryChanceFatigue = newFatigue / 200;
    const injured = Math.random() < (injuryChanceBase + injuryChanceFatigue);

    const newStat = currentVal + gain;

    const fields = {
        [stat]: newStat,
        fatigue: newFatigue,
        motivation: newMotivation,
    };

    if (injured) {
        fields.skip_turns = (player.skip_turns || 0) + 1;
    }

    return {
        type: 'train',
        stat,
        gain,
        newStat,
        newFatigue,
        newMotivation,
        injured,
        fields,
    };
}

function rest(player) {
    const currentFatigue = player.fatigue || 0;
    const recovered = 15 + Math.floor(Math.random() * 16);
    const newFatigue = Math.max(0, currentFatigue - recovered);

    const motivation = player.motivation || 3;
    let newMotivation = motivation;
    const roll = Math.random();
    if (roll < 0.2 && newMotivation < 5) newMotivation += 1;
    else if (roll > 0.95 && newMotivation > 1) newMotivation -= 1;

    const fields = {
        fatigue: newFatigue,
        motivation: newMotivation,
    };

    return {
        type: 'rest',
        recovered,
        newFatigue,
        newMotivation,
        fields,
    };
}

function clamp(v, min, max) {
    if (v < min) return min;
    if (v > max) return max;
    return v;
}

function randomIntRange(min, maxInclusive) {
    return Math.floor(Math.random() * (maxInclusive - min + 1)) + min;
}

module.exports = {
    trainStat,
    rest,
};
