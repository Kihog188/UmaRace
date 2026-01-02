const fs = require('fs');
const path = require('path');

let charactersCache = null;
let skillsCache = null;
let eventsCache = null;

function loadJson(relativePath) {
    const filePath = path.join(__dirname, '..', 'data', relativePath);
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
}

function loadCharacters() {
    if (!charactersCache) {
        charactersCache = loadJson('characters.json');
    }
    return charactersCache;
}

function getCharacterById(id) {
    return loadCharacters().find(c => c.id === id) || null;
}

function loadSkills() {
    if (!skillsCache) {
        skillsCache = loadJson('skills.json');
    }
    return skillsCache;
}

function getSkillById(id) {
    const skills = loadSkills();
    return skills.find(s => s.id === id) || null;
}

function loadEvents() {
    if (!eventsCache) {
        eventsCache = loadJson('events.json');
    }
    return eventsCache;
}

function getEventsByType(type) {
    return loadEvents().filter(e => e.type === type);
}

module.exports = {
    loadCharacters,
    getCharacterById,
    loadSkills,
    getSkillById,
    loadEvents,
    getEventsByType,
};
