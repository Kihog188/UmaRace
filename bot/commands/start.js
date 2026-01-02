const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../lib/db');
const { getCharacterById } = require('../game/dataLoader');
const { startNewSession } = require('../game/sessionManager');
const { motivationToText, distanceToLabel } = require('../game/utils');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('start')
        .setDescription('Bắt đầu một buổi huấn luyện mới cho Uma của bạn')
        .addStringOption(opt =>
            opt
                .setName('uma_name')
                .setDescription('Tên hiển thị cho Uma (tuỳ chọn)')
                .setRequired(false)
        ),

    async execute(interaction) {
        const userId = interaction.user.id;
        const umaName = interaction.options.getString('uma_name');

        let player = db.getPlayerByUserId(userId);
        if (!player) {
            const initialName = umaName || interaction.user.username;
            db.createPlayer(userId, initialName);
            player = db.getPlayerByUserId(userId);
        } else if (umaName) {
            db.setPlayerField(userId, 'uma_name', umaName);
            player = db.getPlayerByUserId(userId);
        }

        if (!player.character_id) {
            return interaction.reply({
                content: 'Bạn chưa chọn nhân vật. Hãy dùng `/choose_character` trước khi bắt đầu huấn luyện.',
                ephemeral: true
            });
        }

        const character = getCharacterById(player.character_id);
        const maxTurns = 24;

        const sessionPlayer = startNewSession(userId, player.character_id, { maxTurns });

        const motivationLabel = motivationToText(sessionPlayer.motivation || 3);
        const distanceType =
            character && character.preferredDistances && character.preferredDistances.length
                ? character.preferredDistances[0]
                : 'medium';
        const distanceLabel = distanceToLabel(distanceType);

        const embed = new EmbedBuilder()
            .setTitle('📘 Bắt đầu huấn luyện')
            .setColor(0x5865F2)
            .setDescription(
                `Bắt đầu một buổi huấn luyện mới cho **${sessionPlayer.uma_name}**` +
                (character ? ` (${character.name})` : '') +
                `.\nMục tiêu: ${distanceLabel}\nLượt hiện tại: **${sessionPlayer.current_turn}/${sessionPlayer.max_turns}**`
            )
            .addFields(
                { name: 'Tâm trạng', value: `${motivationLabel} (${sessionPlayer.motivation || 3})`, inline: true },
                { name: 'Mệt mỏi', value: `${sessionPlayer.fatigue || 0}/100`, inline: true }
            );

        await interaction.reply({ embeds: [embed] });
    }
};
