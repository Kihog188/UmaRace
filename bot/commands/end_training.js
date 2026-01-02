const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../lib/db');
const { getCharacterById } = require('../game/dataLoader');
const { endSession, parseTrainingState } = require('../game/sessionManager');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('end_training')
        .setDescription('Kết thúc buổi huấn luyện hiện tại và xem tổng kết'),

    async execute(interaction) {
        const userId = interaction.user.id;
        const player = db.getPlayerByUserId(userId);
        if (!player) {
            return interaction.reply({ content: 'Bạn chưa đăng ký Uma. Dùng `/start` để bắt đầu.', ephemeral: true });
        }

        if (!player.max_turns || player.max_turns <= 0 || !player.current_turn || player.current_turn <= 0) {
            return interaction.reply({ content: 'Hiện không có buổi huấn luyện nào đang diễn ra.', ephemeral: true });
        }

        const before = player;
        const character = before.character_id ? getCharacterById(before.character_id) : null;
        const state = parseTrainingState(before);

        endSession(userId);
        const embed = new EmbedBuilder()
            .setTitle('📕 Kết thúc huấn luyện')
            .setColor(0xE67E22)
            .setDescription(
                `Buổi huấn luyện của **${before.uma_name}**` +
                (character ? ` (${character.name})` : '') +
                ` đã kết thúc ở lượt **${before.current_turn}/${before.max_turns}**.`
            )
            .addFields(
                { name: 'Speed', value: `${before.speed}`, inline: true },
                { name: 'Stamina', value: `${before.stamina}`, inline: true },
                { name: 'Power', value: `${before.power}`, inline: true },
                { name: 'Guts', value: `${before.guts}`, inline: true },
                { name: 'Wisdom', value: `${before.wisdom}`, inline: true }
            );

        if (state && state.startStats) {
            const diffs = [];
            for (const key of ['speed', 'stamina', 'power', 'guts', 'wisdom']) {
                if (typeof state.startStats[key] === 'number') {
                    const delta = before[key] - state.startStats[key];
                    if (delta !== 0) {
                        const sign = delta > 0 ? '+' : '';
                        diffs.push(`${key}: ${sign}${delta}`);
                    }
                }
            }
            if (diffs.length) {
                embed.addFields({ name: 'Tăng trưởng (nếu có dữ liệu)', value: diffs.join(', '), inline: false });
            }
        }

        await interaction.reply({ embeds: [embed] });
    }
};
