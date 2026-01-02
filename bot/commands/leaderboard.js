const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../lib/db');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('Bảng xếp hạng server')
    .addStringOption(opt =>
      opt.setName('type')
        .setDescription('Loại xếp hạng')
        .addChoices(
          { name: 'Wins (Số trận thắng)', value: 'wins' },
          { name: 'Level', value: 'level' },
          { name: 'Total Stats', value: 'stats' },
          { name: 'Coins', value: 'coins' }
        )
    ),

  async execute(interaction) {
    const type = interaction.options.getString('type') || 'wins';
    
    let players = [];
    if (type === 'wins') {
      players = db.db.prepare('SELECT * FROM players ORDER BY total_wins DESC LIMIT 10').all();
    } else if (type === 'level') {
      players = db.db.prepare('SELECT * FROM players ORDER BY level DESC, exp DESC LIMIT 10').all();
    } else if (type === 'coins') {
      players = db.db.prepare('SELECT * FROM players ORDER BY coins DESC LIMIT 10').all();
    } else if (type === 'stats') {
      players = db.db.prepare('SELECT *, (speed + stamina + power + guts + wisdom) as total FROM players ORDER BY total DESC LIMIT 10').all();
    }

    if (!players.length) {
      return interaction.reply({ content: 'Chưa có dữ liệu xếp hạng!', ephemeral: true });
    }

    const embed = new EmbedBuilder()
      .setTitle('🏆 Leaderboard')
      .setColor(0xE67E22)
      .setFooter({ text: `Top 10 - ${type}` });

    const medals = ['🥇', '🥈', '🥉'];
    let desc = '';

    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      const medal = medals[i] || `${i + 1}.`;
      let value = '';
      
      if (type === 'wins') value = `${p.total_wins} wins`;
      else if (type === 'level') value = `Lv.${p.level} (${p.exp} EXP)`;
      else if (type === 'coins') value = `${p.coins} coins`;
      else if (type === 'stats') value = `${p.total} total stats`;

      desc += `${medal} **${p.uma_name}** - ${value}\n`;
    }

    embed.setDescription(desc);
    await interaction.reply({ embeds: [embed] });
  }
};
