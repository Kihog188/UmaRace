const { loadEvents } = require('./dataLoader');

function pickTrainingEvent(context) {
    const allEvents = loadEvents();
    const pool = allEvents.filter(e => e.type === 'training' && (!e.targetAction || e.targetAction === context.action));
    const candidates = pool.filter(e => checkConditions(e, context));
    if (!candidates.length) return null;
    const ev = candidates[Math.floor(Math.random() * candidates.length)];
    const probability = typeof ev.probability === 'number' ? ev.probability : 1;
    if (Math.random() > probability) return null;
    return ev;
}

function checkConditions(event, context) {
    const c = event.conditions || {};
    const turn = context.currentTurn || 0;
    const motivation = context.player.motivation || 3;
    const fatigue = context.player.fatigue || 0;

    if (c.minTurn != null && turn < c.minTurn) return false;
    if (c.maxTurn != null && turn > c.maxTurn) return false;
    if (c.minMotivation != null && motivation < c.minMotivation) return false;
    if (c.maxMotivation != null && motivation > c.maxMotivation) return false;
    if (c.minFatigue != null && fatigue < c.minFatigue) return false;
    if (c.maxFatigue != null && fatigue > c.maxFatigue) return false;

    if (c.statAtLeast) {
        for (const [k, v] of Object.entries(c.statAtLeast)) {
            if ((context.player[k] || 0) < v) return false;
        }
    }
    if (c.statAtMost) {
        for (const [k, v] of Object.entries(c.statAtMost)) {
            if ((context.player[k] || 0) > v) return false;
        }
    }

    return true;
}

function applyEventEffects(player, baseFields, event, ownedSkills) {
    const effects = event.effects || {};
    const updates = Object.assign({}, baseFields);
    const messages = [];
    let unlockedSkillId = null;

    if (effects.stats) {
        for (const [stat, delta] of Object.entries(effects.stats)) {
            const prev = Object.prototype.hasOwnProperty.call(updates, stat)
                ? updates[stat]
                : (player[stat] || 0);
            updates[stat] = prev + delta;
            messages.push(`${delta > 0 ? '+' : ''}${delta} ${stat}`);
        }
    }

    if (typeof effects.motivationDelta === 'number') {
        const prev = Object.prototype.hasOwnProperty.call(updates, 'motivation')
            ? updates.motivation
            : (player.motivation || 3);
        updates.motivation = clamp(prev + effects.motivationDelta, 1, 5);
        messages.push(`${effects.motivationDelta > 0 ? '+' : ''}${effects.motivationDelta} motivation`);
    }

    if (typeof effects.fatigueDelta === 'number') {
        const prev = Object.prototype.hasOwnProperty.call(updates, 'fatigue')
            ? updates.fatigue
            : (player.fatigue || 0);
        updates.fatigue = Math.max(0, prev + effects.fatigueDelta);
        messages.push(`${effects.fatigueDelta > 0 ? '+' : ''}${effects.fatigueDelta} fatigue`);
    }

    if (effects.skillUnlock && Array.isArray(ownedSkills) && !ownedSkills.includes(effects.skillUnlock)) {
        unlockedSkillId = effects.skillUnlock;
        messages.push(`Unlocked skill: ${effects.skillUnlock}`);
    }

    return { updates, messages, unlockedSkillId };
}

function clamp(v, min, max) {
    if (v < min) return min;
    if (v > max) return max;
    return v;
}

module.exports = {
    pickTrainingEvent,
    applyEventEffects,
};
