const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../lib/db');
const { randomInt } = require('crypto');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('daily')
    .setDescription('Nhận phần thưởng hàng ngày'),

  async execute(interaction) {
    const userId = interaction.user.id;
    const player = db.getPlayerByUserId(userId);

    if (!player) return interaction.reply({ content: 'Bạn chưa đăng ký Uma. Dùng /register.', ephemeral: true });

    const now = Date.now();
    const lastDaily = player.last_daily || 0;
    const oneDayMs = 24 * 60 * 60 * 1000;

    if (now - lastDaily < oneDayMs) {
      const remaining = oneDayMs - (now - lastDaily);
      const hours = Math.floor(remaining / (60 * 60 * 1000));
      const minutes = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));
      return interaction.reply({ 
        content: `⏳ Bạn đã nhận daily rồi! Quay lại sau ${hours}h ${minutes}m.`, 
        ephemeral: true 
      });
    }

    // Random rewards
    const coinsReward = randomInt(100, 301); // 100-300 coins
    const expReward = randomInt(50, 151); // 50-150 exp

    const newCoins = player.coins + coinsReward;
    const newExp = player.exp + expReward;
    
    // Check level up
    let newLevel = player.level;
    let levelUpText = '';
    const expNeeded = player.level * 100;
    if (newExp >= expNeeded) {
      newLevel = player.level + 1;
      levelUpText = `\n🎉 **Level Up! ${player.level} → ${newLevel}**`;
    }

    db.updatePlayerStat(userId, { 
      coins: newCoins, 
      exp: newExp >= expNeeded ? newExp - expNeeded : newExp,
      level: newLevel,
      last_daily: now 
    });

    const embed = new EmbedBuilder()
      .setTitle('🎁 Daily Reward')
      .setDescription(`Bạn đã nhận:${levelUpText}`)
      .addFields(
        { name: '💰 Coins', value: `+${coinsReward}`, inline: true },
        { name: '⭐ EXP', value: `+${expReward}`, inline: true }
      )
      .setColor(0xF1C40F)
      .setFooter({ text: 'Quay lại sau 24h để nhận tiếp!' });

    await interaction.reply({ embeds: [embed] });
  }
};
