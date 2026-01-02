const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../lib/db');
const { getSkillById } = require('../game/dataLoader');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('skills')
        .setDescription('Xem các kỹ năng Uma đã mở khoá'),

    async execute(interaction) {
        const userId = interaction.user.id;
        const player = db.getPlayerByUserId(userId);
        if (!player) {
            return interaction.reply({ content: 'Bạn chưa đăng ký Uma. Dùng `/start` để bắt đầu.', ephemeral: true });
        }

        const skillsArr = JSON.parse(player.skills || '[]');
        if (!Array.isArray(skillsArr) || !skillsArr.length) {
            return interaction.reply({ content: 'Hiện tại Uma của bạn chưa có kỹ năng nào.', ephemeral: true });
        }

        const lines = [];
        for (const entry of skillsArr) {
            const skill = getSkillById(entry);
            if (skill) {
                const tierLabel = skill.tier ? skill.tier.toUpperCase() : 'NORMAL';
                lines.push(`**[${tierLabel}] ${skill.name}**\n${skill.description}`);
            } else {
                lines.push(`**${entry}**`);
            }
        }

        const embed = new EmbedBuilder()
            .setTitle(`🎯 Kỹ năng của ${player.uma_name}`)
            .setColor(0xF1C40F)
            .setDescription(lines.join('\n\n'));

        await interaction.reply({ embeds: [embed] });
    }
};
