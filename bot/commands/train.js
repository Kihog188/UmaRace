const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../lib/db');
const { getCharacterById } = require('../game/dataLoader');
const { trainStat, rest: restAction } = require('../game/trainingEngine');
const { pickTrainingEvent, applyEventEffects } = require('../game/eventEngine');
const { recommendAction } = require('../game/aiPlanner');
const { advanceTurn, parseTrainingState } = require('../game/sessionManager');
const { motivationToText, distanceToLabel } = require('../game/utils');

const VALID_STATS = ['speed', 'stamina', 'power', 'guts', 'wisdom'];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('train')
    .setDescription('Huấn luyện Uma của bạn (có thể để AI chọn hành động)')
    .addStringOption(opt =>
      opt
        .setName('stat')
        .setDescription('Chỉ số để luyện (bỏ trống hoặc chọn auto để AI quyết định)')
        .setRequired(false)
        .addChoices(
          { name: 'Auto (AI quyết định)', value: 'auto' },
          { name: 'Speed', value: 'speed' },
          { name: 'Stamina', value: 'stamina' },
          { name: 'Power', value: 'power' },
          { name: 'Guts', value: 'guts' },
          { name: 'Wisdom', value: 'wisdom' }
        )
    ),

  async execute(interaction) {
    const userId = interaction.user.id;
    const statOption = interaction.options.getString('stat');

    const player = db.getPlayerByUserId(userId);
    if (!player) return interaction.reply({ content: 'Bạn chưa đăng ký Uma. Dùng /start để bắt đầu.', ephemeral: true });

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
      return interaction.reply({ content: '😵‍💫 Bạn đang bị thương và mất lượt huấn luyện này. Hãy nghỉ ngơi!', ephemeral: true });
    }

    const character = getCharacterById(player.character_id);
    const trainingState = parseTrainingState(player);
    const targetDistance =
      (trainingState && trainingState.targetDistance) ||
      (character && character.preferredDistances && character.preferredDistances[0]) ||
      'medium';

    let actionType = 'train';
    let stat = null;
    let usedAi = false;
    let aiExplanation = null;

    if (!statOption || statOption === 'auto') {
      const ai = recommendAction(player, { distanceType: targetDistance });
      usedAi = true;
      aiExplanation = ai.explanation;
      if (ai.action === 'rest') {
        actionType = 'rest';
      } else {
        stat = ai.action.replace('train_', '');
      }
    } else {
      if (!VALID_STATS.includes(statOption)) return interaction.reply({ content: 'Chỉ số không hợp lệ.', ephemeral: true });
      stat = statOption;
    }

    let baseResult;
    if (actionType === 'rest') {
      baseResult = restAction(player);
    } else {
      baseResult = trainStat(player, character, stat);
    }

    const skillsArr = JSON.parse(player.skills || '[]');
    const context = {
      action: actionType === 'rest' ? 'rest' : `train_${stat}`,
      currentTurn: player.current_turn || 0,
      player,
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
        changes: applied.messages,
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
    const distanceLabel = distanceToLabel(targetDistance);

    const embed = new EmbedBuilder()
      .setTitle(actionType === 'rest' ? '😴 Nghỉ ngơi' : '🏋️‍♀️ Huấn luyện')
      .setColor(0x5865F2);

    if (actionType === 'rest') {
      embed.setDescription(
        `**${updatedPlayer.uma_name}** nghỉ ngơi và hồi phục.\n` +
        `Hồi phục **${baseResult.recovered}** mệt mỏi.`
      );
    } else {
      const statName = stat.charAt(0).toUpperCase() + stat.slice(1);
      embed.setDescription(
        `✨ **${updatedPlayer.uma_name}** đã tập luyện **${statName}**!\n` +
        `Tăng **+${baseResult.gain}** ${statName}.`
      );
    }

    embed.addFields(
      { name: 'Lượt', value: `${updatedPlayer.current_turn}/${updatedPlayer.max_turns}`, inline: true },
      { name: 'Tâm trạng', value: `${motivationLabel} (${updatedPlayer.motivation || 3})`, inline: true },
      { name: 'Mệt mỏi', value: `${updatedPlayer.fatigue || 0}/100`, inline: true },
      { name: 'Mục tiêu cự ly', value: distanceLabel, inline: true }
    );

    if (usedAi && aiExplanation) {
      embed.addFields({ name: '🤖 AI khuyến nghị', value: aiExplanation, inline: false });
    }

    if (eventSummary) {
      let evText = eventSummary.flavorText || '';
      if (eventSummary.changes && eventSummary.changes.length) {
        evText += `\n${eventSummary.changes.map(t => `• ${t}`).join('\n')}`;
      }
      embed.addFields({ name: '📘 Sự kiện huấn luyện', value: evText, inline: false });
    }

    if (baseResult.injured) {
      embed.setFooter({ text: '⚠️ Bị thương! Bạn sẽ mất lượt huấn luyện tiếp theo.' });
    }

    await interaction.reply({ embeds: [embed] });
  }
};
