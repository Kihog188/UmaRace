const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../lib/db');
const { simulateRace } = require('../game/raceEngine');
const { getCharacterById } = require('../game/dataLoader');
const { motivationToText, distanceToLabel } = require('../game/utils');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('race')
    .setDescription('Tham gia race PvE dựa trên chỉ số đã huấn luyện')
    .addStringOption(opt =>
      opt
        .setName('distance')
        .setDescription('Loại cự ly')
        .setRequired(false)
        .addChoices(
          { name: 'Sprint (ngắn)', value: 'sprint' },
          { name: 'Mile', value: 'mile' },
          { name: 'Medium', value: 'medium' },
          { name: 'Long', value: 'long' }
        )
    ),

  async execute(interaction) {
    const userId = interaction.user.id;
    const distanceType = interaction.options.getString('distance') || 'medium';

    const player = db.getPlayerByUserId(userId);
    if (!player) {
      return interaction.reply({ content: 'Bạn chưa đăng ký Uma. Dùng /start để bắt đầu.', ephemeral: true });
    }

    if (!player.character_id) {
      return interaction.reply({ content: 'Bạn chưa chọn nhân vật. Dùng `/choose_character` trước.', ephemeral: true });
    }

    const character = getCharacterById(player.character_id);
    const skillsArr = JSON.parse(player.skills || '[]');
    const skillIds = Array.isArray(skillsArr) ? skillsArr : [];

    const result = simulateRace({
      player,
      character,
      skills: skillIds,
      distanceType,
      opponentsCount: 4,
    });

    const motivationLabel = motivationToText(player.motivation || 3);
    const distanceLabel = distanceToLabel(distanceType);

    const placementsLines = [];
    result.field.forEach((p, idx) => {
      const place = idx + 1;
      const marker = p.isUser ? '▶️ ' : '';
      placementsLines.push(`${marker}${place}. ${p.name} - ${p.score} pts`);
    });

    const breakdown = result.breakdown;
    const skillsLines = result.activatedSkills.length
      ? result.activatedSkills.map(s => `• ${s.name} (+${s.bonus} pts)`).join('\n')
      : 'Không có kỹ năng nào kích hoạt.';

    const placement = result.placement;
    let coinsGain = 0;
    let expGain = 0;
    if (placement === 1) {
      coinsGain = 80;
      expGain = 40;
    } else if (placement === 2) {
      coinsGain = 50;
      expGain = 30;
    } else if (placement === 3) {
      coinsGain = 30;
      expGain = 20;
    } else {
      coinsGain = 15;
      expGain = 10;
    }

    const oldCoins = player.coins || 0;
    const oldLevel = player.level || 1;
    const oldExp = player.exp || 0;
    let newCoins = oldCoins + coinsGain;
    let newLevel = oldLevel;
    let expTotal = oldExp + expGain;
    const expNeeded = oldLevel * 100;
    let levelUpText = '';
    if (expTotal >= expNeeded) {
      newLevel = oldLevel + 1;
      levelUpText = `Level Up! ${oldLevel} → ${newLevel}`;
      expTotal = expTotal - expNeeded;
    }

    db.updatePlayerStat(userId, {
      coins: newCoins,
      exp: expTotal,
      level: newLevel,
      total_races: (player.total_races || 0) + 1,
      total_wins: (player.total_wins || 0) + (placement === 1 ? 1 : 0),
    });

    const embed = new EmbedBuilder()
      .setTitle('🏁 Race Result')
      .setColor(0xE67E22)
      .setDescription(
        `Loại race: **${distanceLabel}**\n` +
        `Vị trí của bạn: **${result.placement}/${result.totalParticipants}**\n` +
        `Điểm tổng: **${result.finalScore}**\n` +
        `Tâm trạng: ${motivationLabel} (${player.motivation || 3})`
      )
      .addFields(
        { name: 'Bảng xếp hạng', value: placementsLines.join('\n'), inline: false },
        {
          name: 'Phân tích hiệu suất',
          value: `Từ stats: **${breakdown.baseFromStats}**\nRNG: **${breakdown.randomVariance}**\nBonus kỹ năng: **${breakdown.skillBonus}**`,
          inline: false,
        },
        {
          name: 'Kỹ năng kích hoạt',
          value: skillsLines,
          inline: false,
        },
        {
          name: 'Phần thưởng',
          value: `+${coinsGain} coins, +${expGain} EXP` + (levelUpText ? `\n${levelUpText}` : ''),
          inline: false,
        }
      );

    await interaction.reply({ embeds: [embed] });
  }
};
