const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../lib/db');
const { computePerformance } = require('../game/raceLogic');
const { v4: uuidv4 } = require('uuid');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('room')
    .setDescription('Quản lý phòng đua')
    .addSubcommand(sc => sc.setName('create').setDescription('Tạo phòng đua'))
    .addSubcommand(sc => sc.setName('join').setDescription('Tham gia phòng').addStringOption(o => o.setName('code').setDescription('Mã phòng').setRequired(true)))
    .addSubcommand(sc => sc.setName('start').setDescription('Bắt đầu đua trong phòng').addStringOption(o => o.setName('code').setDescription('Mã phòng').setRequired(true)))
    .addSubcommand(sc => sc.setName('leave').setDescription('Rời phòng').addStringOption(o => o.setName('code').setDescription('Mã phòng').setRequired(true))),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const userId = interaction.user.id;

    if (sub === 'create') {
      const code = Math.floor(1000 + Math.random() * 9000).toString();
      db.createRoom(code, userId);
      const embed = new EmbedBuilder().setTitle(`🏟️ Race Room #${code}`).setDescription(`Phòng tạo thành công: **${code}**`).setColor(0x2ECC71);
      await interaction.reply({ embeds: [embed] });
      return;
    }

    const code = interaction.options.getString('code');
    const room = db.getRoomByCode(code);
    if (!room) return interaction.reply({ content: 'Phòng không tồn tại.', ephemeral: true });

    if (sub === 'join') {
      // ensure player exists
      const player = db.getPlayerByUserId(userId);
      if (!player) return interaction.reply({ content: 'Bạn chưa đăng ký Uma. Dùng /register.', ephemeral: true });
      db.addRoomMember(room.id, userId);
      return interaction.reply({ content: `Bạn đã tham gia phòng **${code}**` });
    }

    if (sub === 'leave') {
      // remove single member
      const stmt = db.db.prepare('DELETE FROM room_members WHERE room_id = ? AND user_id = ?');
      stmt.run(room.id, userId);
      return interaction.reply({ content: `Bạn đã rời phòng **${code}**` });
    }

    if (sub === 'start') {
      // list members
      const members = db.listRoomMembers(room.id);
      if (!members || members.length < 2) return interaction.reply({ content: 'Cần ít nhất 2 người để bắt đầu đua.', ephemeral: true });

      const rows = members.map(uid => db.getPlayerByUserId(uid)).filter(Boolean);
      const scores = rows.map(p => ({ player: p, score: computePerformance(p) }));
      scores.sort((a, b) => b.score - a.score);

      const embed = new EmbedBuilder()
        .setTitle(`🏁 Race Room #${room.code}`)
        .setColor(0xE74C3C)
        .setDescription('Kết quả đua:')
        .setFooter({ text: 'Phòng sẽ được reset sau khi đua xong.' });

      // build leaderboard
      let desc = '';
      const medals = ['🥇', '🥈', '🥉'];
      for (let i = 0; i < scores.length; i++) {
        const p = scores[i];
        const medal = medals[i] || `${i + 1}️⃣`;
        desc += `${medal} **${p.player.uma_name}** - ${p.score} pts\n`;
      }

      embed.addFields({ name: '🏆 Bảng xếp hạng', value: desc });

      // reset room
      db.removeRoomMembers(room.id);
      db.setRoomStatus(room.id, 'open');

      await interaction.reply({ embeds: [embed] });
    }
  }
};
