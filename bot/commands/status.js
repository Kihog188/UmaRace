const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../lib/db');
const { getCharacterById, getSkillById } = require('../game/dataLoader');
const { motivationToText } = require('../game/utils');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('status')
    .setDescription('Xem chỉ số Uma của bạn'),

  async execute(interaction) {
    const userId = interaction.user.id;
    const player = db.getPlayerByUserId(userId);
    if (!player) return interaction.reply({ content: 'Bạn chưa đăng ký Uma. Dùng /start để bắt đầu.', ephemeral: true });

    const character = player.character_id ? getCharacterById(player.character_id) : null;
    const skillsRaw = JSON.parse(player.skills || '[]');
    const items = JSON.parse(player.items || '[]');

    const skills = [];
    for (const entry of skillsRaw) {
      const skill = getSkillById(entry);
      if (skill) {
        const tier = skill.tier ? skill.tier.toUpperCase() : 'NORMAL';
        skills.push(`[${tier}] ${skill.name}`);
      } else {
        skills.push(entry);
      }
    }

    const motivationLabel = motivationToText(player.motivation || 3);
    const turnText =
      player.max_turns && player.current_turn
        ? `${player.current_turn}/${player.max_turns}`
        : 'Chưa bắt đầu';

    const embed = new EmbedBuilder()
      .setTitle(`👤 ${player.uma_name}`)
      .setColor(0xFAA61A)
      .setDescription(
        `⭐ Level ${player.level} | 💰 ${player.coins} coins | 🏆 ${player.total_wins}/${player.total_races} wins` +
        (character ? `\nNhân vật: **${character.name}**` : '') +
        `\nLượt huấn luyện: **${turnText}**`
      )
      .addFields(
        { name: 'Speed', value: `${player.speed}`, inline: true },
        { name: 'Stamina', value: `${player.stamina}`, inline: true },
        { name: 'Power', value: `${player.power}`, inline: true },
        { name: 'Guts', value: `${player.guts}`, inline: true },
        { name: 'Wisdom', value: `${player.wisdom}`, inline: true },
        { name: 'EXP', value: `${player.exp}/${player.level * 100}`, inline: true },
        { name: 'Tâm trạng', value: `${motivationLabel} (${player.motivation || 3})`, inline: true },
        { name: 'Mệt mỏi', value: `${player.fatigue || 0}/100`, inline: true },
        { name: '🎯 Skills', value: skills.length ? skills.join('\n') : 'None', inline: false },
        { name: '🎁 Items', value: items.length ? items.join(', ') : 'None', inline: false }
      )
      .setFooter({ text: 'Uma Musume Simulation' });

    await interaction.reply({ embeds: [embed] });
  }
};
