const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, 'players.db');
const db = new Database(dbPath);

// Initialize tables
db.exec(`
CREATE TABLE IF NOT EXISTS players (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT UNIQUE,
  uma_name TEXT,
  speed INTEGER DEFAULT 100,
  stamina INTEGER DEFAULT 100,
  power INTEGER DEFAULT 100,
  guts INTEGER DEFAULT 100,
  wisdom INTEGER DEFAULT 100,
  skills TEXT DEFAULT '[]',
  last_train INTEGER DEFAULT 0,
  skip_turns INTEGER DEFAULT 0,
  coins INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  exp INTEGER DEFAULT 0,
  total_races INTEGER DEFAULT 0,
  total_wins INTEGER DEFAULT 0,
  last_daily INTEGER DEFAULT 0,
  items TEXT DEFAULT '[]',
  character_id TEXT,
  motivation INTEGER DEFAULT 3,
  fatigue INTEGER DEFAULT 0,
  condition TEXT DEFAULT 'normal',
  current_turn INTEGER DEFAULT 0,
  max_turns INTEGER DEFAULT 0,
  training_state TEXT DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS rooms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE,
  status TEXT DEFAULT 'open',
  created_by TEXT,
  created_at INTEGER
);

CREATE TABLE IF NOT EXISTS room_members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id INTEGER,
  user_id TEXT,
  FOREIGN KEY(room_id) REFERENCES rooms(id)
);

CREATE TABLE IF NOT EXISTS race_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT,
  opponent_id TEXT,
  result TEXT,
  score INTEGER,
  coins_earned INTEGER,
  created_at INTEGER
);
`);

// Simple migration for existing databases: add missing columns if needed
const playerColumns = db.prepare('PRAGMA table_info(players)').all().map(c => c.name);
function ensureColumn(name, ddl) {
  if (!playerColumns.includes(name)) {
    db.exec(`ALTER TABLE players ADD COLUMN ${ddl}`);
  }
}

ensureColumn('character_id', 'character_id TEXT');
ensureColumn('motivation', 'motivation INTEGER DEFAULT 3');
ensureColumn('fatigue', 'fatigue INTEGER DEFAULT 0');
ensureColumn('condition', "condition TEXT DEFAULT 'normal'");
ensureColumn('current_turn', 'current_turn INTEGER DEFAULT 0');
ensureColumn('max_turns', 'max_turns INTEGER DEFAULT 0');
ensureColumn('training_state', "training_state TEXT DEFAULT '{}'");

module.exports = {
  db,
  getPlayerByUserId: (userId) => db.prepare('SELECT * FROM players WHERE user_id = ?').get(userId),
  createPlayer: (userId, umaName) => db.prepare('INSERT INTO players (user_id, uma_name) VALUES (?, ?)').run(userId, umaName),
  updatePlayerStat: (userId, fields) => {
    const set = Object.keys(fields).map(k => `${k} = @${k}`).join(', ');
    const stmt = db.prepare(`UPDATE players SET ${set} WHERE user_id = @user_id`);
    return stmt.run(Object.assign({ user_id: userId }, fields));
  },
  setPlayerField: (userId, field, value) => db.prepare(`UPDATE players SET ${field} = ? WHERE user_id = ?`).run(value, userId),
  createRoom: (code, createdBy) => db.prepare('INSERT INTO rooms (code, created_by, created_at) VALUES (?, ?, ?)').run(code, createdBy, Date.now()),
  getRoomByCode: (code) => db.prepare('SELECT * FROM rooms WHERE code = ?').get(code),
  getRoomById: (id) => db.prepare('SELECT * FROM rooms WHERE id = ?').get(id),
  addRoomMember: (roomId, userId) => db.prepare('INSERT INTO room_members (room_id, user_id) VALUES (?, ?)').run(roomId, userId),
  removeRoomMembers: (roomId) => db.prepare('DELETE FROM room_members WHERE room_id = ?').run(roomId),
  listRoomMembers: (roomId) => db.prepare('SELECT user_id FROM room_members WHERE room_id = ?').all(roomId).map(r => r.user_id),
  listOpenRooms: () => db.prepare('SELECT * FROM rooms WHERE status = "open"').all(),
  setRoomStatus: (roomId, status) => db.prepare('UPDATE rooms SET status = ? WHERE id = ?').run(status, roomId),
};
