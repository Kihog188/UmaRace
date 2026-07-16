const db = require('../lib/db');

function getPlayer(userId) {
    return db.getPlayerByUserId(userId);
}

function startNewSession(userId, characterId, options = {}) {
    const maxTurns = options.maxTurns || 24;
    const current = db.getPlayerByUserId(userId) || {};
    const startStats = {
        speed: current.speed || 0,
        stamina: current.stamina || 0,
        power: current.power || 0,
        guts: current.guts || 0,
        wisdom: current.wisdom || 0,
    };
    const fields = {
        character_id: characterId,
        motivation: 3,
        fatigue: 0,
        condition: 'normal',
        current_turn: 1,
        max_turns: maxTurns,
        training_state: JSON.stringify({ startStats }),
    };
    db.updatePlayerStat(userId, fields);
    return db.getPlayerByUserId(userId);
}

function advanceTurn(userId, player, extraFields = {}) {
    const newTurn = (player.current_turn || 0) + 1;
    const fields = Object.assign({ current_turn: newTurn }, extraFields);
    db.updatePlayerStat(userId, fields);
    return db.getPlayerByUserId(userId);
}

function endSession(userId, extraFields = {}) {
    const fields = Object.assign(
        {
            current_turn: 0,
            max_turns: 0,
            fatigue: 0,
            condition: 'normal',
            training_state: JSON.stringify({}),
        },
        extraFields
    );
    db.updatePlayerStat(userId, fields);
    return db.getPlayerByUserId(userId);
}

function parseTrainingState(player) {
    if (!player || !player.training_state) return {};
    try {
        const parsed = JSON.parse(player.training_state);
        if (parsed && typeof parsed === 'object') return parsed;
        return {};
    } catch (_) {
        return {};
    }
}

function saveTrainingState(userId, state, extraFields = {}) {
    const fields = Object.assign({ training_state: JSON.stringify(state || {}) }, extraFields);
    db.updatePlayerStat(userId, fields);
    return db.getPlayerByUserId(userId);
}

module.exports = {
    getPlayer,
    startNewSession,
    advanceTurn,
    endSession,
    parseTrainingState,
    saveTrainingState,
};
