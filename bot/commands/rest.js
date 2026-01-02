const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../lib/db');
const { rest } = require('../game/trainingEngine');
const { pickTrainingEvent, applyEventEffects } = require('../game/eventEngine');
const { advanceTurn, parseTrainingState } = require('../game/sessionManager');
const { motivationToText, distanceToLabel } = require('../game/utils');
const { getCharacterById } = require('../game/dataLoader');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('rest')
        .setDescription('Cho Uma nghỉ ngơi để hồi phục mệt mỏi'),

    async execute(interaction) {
        const userId = interaction.user.id;
        const player = db.getPlayerByUserId(userId);
        if (!player) {
            return interaction.reply({ content: 'Bạn chưa đăng ký Uma. Dùng `/start` để bắt đầu.', ephemeral: true });
        }

        if (!player.character_id) {
            return interaction.reply({ content: 'Bạn chưa chọn nhân vật. Dùng `/choose_character` trước.', ephemeral: true });
        }

        if (!player.max_turns || player.max_turns <= 0 || !player.current_turn || player.current_turn <= 0) {
            return interaction.reply({ content: 'Bạn chưa có buổi huấn luyện nào. Dùng `/start` để bắt đầu.', ephemeral: true });
        }

        if (player.current_turn > player.max_turns) {
            return interaction.reply({ content: 'Buổi huấn luyện này đã kết thúc. Dùng `/end_training` để tổng kết.', ephemeral: true });
        }

        if (player.skip_turns && player.skip_turns > 0) {
            const newSkip = player.skip_turns - 1;
            db.setPlayerField(userId, 'skip_turns', newSkip);
            return interaction.reply({ content: '😵‍💫 Bạn đang bị thương và mất lượt này.', ephemeral: true });
        }

        const baseResult = rest(player);

        const skillsArr = JSON.parse(player.skills || '[]');
        const context = {
            action: 'rest',
            currentTurn: player.current_turn || 0,
            player
        };

        const event = pickTrainingEvent(context);
        let fields = Object.assign({}, baseResult.fields);
        let eventSummary = null;
        let skillsIds = Array.isArray(skillsArr) ? skillsArr.slice() : [];
        if (event) {
            const applied = applyEventEffects(player, fields, event, skillsIds);
            fields = applied.updates;
            eventSummary = {
                flavorText: event.flavorText,
                changes: applied.messages
            };
            if (applied.unlockedSkillId) {
                if (!skillsIds.includes(applied.unlockedSkillId)) {
                    skillsIds.push(applied.unlockedSkillId);
                }
                fields.skills = JSON.stringify(skillsIds);
            } else {
                fields.skills = JSON.stringify(skillsIds);
            }
        } else {
            fields.skills = JSON.stringify(skillsIds);
        }

        const updatedPlayer = advanceTurn(userId, player, fields);

        const motivationLabel = motivationToText(updatedPlayer.motivation || 3);
        const character = getCharacterById(updatedPlayer.character_id);
        const trainingState = parseTrainingState(updatedPlayer);
        const targetDistance =
            (trainingState && trainingState.targetDistance) ||
            (character && character.preferredDistances && character.preferredDistances[0]) ||
            'medium';
        const distanceLabel = distanceToLabel(targetDistance);

        const embed = new EmbedBuilder()
            .setTitle('😴 Nghỉ ngơi')
            .setColor(0x2ECC71)
            .setDescription(
                `**${updatedPlayer.uma_name}** đã nghỉ ngơi và hồi phục **${baseResult.recovered}** mệt mỏi.\n` +
                `Mục tiêu hiện tại: ${distanceLabel}`
            )
            .addFields(
                { name: 'Lượt', value: `${updatedPlayer.current_turn}/${updatedPlayer.max_turns}`, inline: true },
                { name: 'Tâm trạng', value: `${motivationLabel} (${updatedPlayer.motivation || 3})`, inline: true },
                { name: 'Mệt mỏi', value: `${updatedPlayer.fatigue || 0}/100`, inline: true }
            );

        if (eventSummary) {
            let evText = eventSummary.flavorText || '';
            if (eventSummary.changes && eventSummary.changes.length) {
                evText += `\n${eventSummary.changes.map(t => `• ${t}`).join('\n')}`;
            }
            embed.addFields({ name: '📘 Sự kiện', value: evText, inline: false });
        }

        await interaction.reply({ embeds: [embed] });
    }
};
