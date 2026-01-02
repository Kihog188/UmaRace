const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../lib/db');
const { loadCharacters, getCharacterById } = require('../game/dataLoader');
const { endSession } = require('../game/sessionManager');

const characters = loadCharacters();

module.exports = {
    data: new SlashCommandBuilder()
        .setName('choose_character')
        .setDescription('Chọn nhân vật Uma để huấn luyện')
        .addStringOption(opt => {
            let option = opt
                .setName('character')
                .setDescription('Chọn nhân vật')
                .setRequired(true);
            for (const c of characters) {
                option = option.addChoices({ name: c.name, value: c.id });
            }
            return option;
        }),

    async execute(interaction) {
        const userId = interaction.user.id;
        const characterId = interaction.options.getString('character');

        const character = getCharacterById(characterId);
        if (!character) {
            return interaction.reply({ content: 'Nhân vật không hợp lệ.', ephemeral: true });
        }

        let player = db.getPlayerByUserId(userId);
        if (!player) {
            db.createPlayer(userId, character.name);
            player = db.getPlayerByUserId(userId);
        }

        const statsFields = {
            character_id: character.id,
            uma_name: player.uma_name || character.name,
            speed: character.baseStats.speed,
            stamina: character.baseStats.stamina,
            power: character.baseStats.power,
            guts: character.baseStats.guts,
            wisdom: character.baseStats.wisdom,
            motivation: 3,
            fatigue: 0
        };

        endSession(userId, statsFields);
        const updated = db.getPlayerByUserId(userId);

        const embed = new EmbedBuilder()
            .setTitle('🐎 Chọn nhân vật')
            .setColor(0x57F287)
            .setDescription(`Bạn đã chọn **${character.name}** cho Uma **${updated.uma_name}**.`)
            .addFields(
                { name: 'Speed', value: `${updated.speed}`, inline: true },
                { name: 'Stamina', value: `${updated.stamina}`, inline: true },
                { name: 'Power', value: `${updated.power}`, inline: true },
                { name: 'Guts', value: `${updated.guts}`, inline: true },
                { name: 'Wisdom', value: `${updated.wisdom}`, inline: true }
            );

        await interaction.reply({ embeds: [embed] });
    }
};
