const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../lib/db');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('register')
    .setDescription('Đăng ký một Uma mới')
    .addStringOption(option => option.setName('uma_name').setDescription('Tên Uma').setRequired(true)),

  async execute(interaction, client) {
    const userId = interaction.user.id;
    const umaName = interaction.options.getString('uma_name');

    const existing = db.getPlayerByUserId(userId);
    if (existing) {
      return interaction.reply({ content: 'Bạn đã đăng ký Uma rồi.', ephemeral: true });
    }

    db.createPlayer(userId, umaName);

    const embed = new EmbedBuilder()
      .setTitle('✅ Đăng ký thành công')
      .setDescription(`Bạn đã đăng ký **${umaName}**`)
      .addFields(
        { name: 'Speed', value: '100', inline: true },
        { name: 'Stamina', value: '100', inline: true },
        { name: 'Power', value: '100', inline: true },
        { name: 'Guts', value: '100', inline: true },
        { name: 'Wisdom', value: '100', inline: true }
      )
      .setColor(0x57F287) // green
      .setFooter({ text: 'Uma Musume Simulation' });

    await interaction.reply({ embeds: [embed] });
  }
};
