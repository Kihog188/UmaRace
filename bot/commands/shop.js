const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const db = require('../lib/db');
const { SKILLS, ITEMS } = require('../game/skillsData');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('shop')
    .setDescription('Cửa hàng mua skills và items')
    .addSubcommand(sc => sc.setName('list').setDescription('Xem danh sách shop'))
    .addSubcommand(sc => sc
      .setName('buy')
      .setDescription('Mua skill hoặc item')
      .addStringOption(o => o.setName('item').setDescription('Tên item/skill').setRequired(true))
    ),

  async execute(interaction) {
    const userId = interaction.user.id;
    const sub = interaction.options.getSubcommand();
    const player = db.getPlayerByUserId(userId);

    if (!player) return interaction.reply({ content: 'Bạn chưa đăng ký Uma. Dùng /register.', ephemeral: true });

    if (sub === 'list') {
      const embed = new EmbedBuilder()
        .setTitle('🛒 Shop - Skills & Items')
        .setColor(0x3498DB)
        .setDescription(`💰 Coins của bạn: **${player.coins}**\n\n**Skills:**`)
        .setFooter({ text: 'Dùng /shop buy <tên> để mua' });

      // List skills
      let skillText = '';
      for (const [key, skill] of Object.entries(SKILLS)) {
        skillText += `**${skill.name}** - ${skill.cost} coins\n${skill.description}\n\n`;
      }
      embed.addFields({ name: '🎯 Skills', value: skillText || 'Không có', inline: false });

      // List items
      let itemText = '';
      for (const [key, item] of Object.entries(ITEMS)) {
        itemText += `**${item.name}** - ${item.cost} coins\n${item.description}\n\n`;
      }
      embed.addFields({ name: '🎁 Items', value: itemText || 'Không có', inline: false });

      return interaction.reply({ embeds: [embed] });
    }

    if (sub === 'buy') {
      const itemName = interaction.options.getString('item').toLowerCase();
      
      // Check skills
      let found = null;
      let isSkill = false;
      for (const [key, skill] of Object.entries(SKILLS)) {
        if (skill.name.toLowerCase() === itemName || key.toLowerCase() === itemName) {
          found = skill;
          isSkill = true;
          break;
        }
      }

      // Check items if not skill
      if (!found) {
        for (const [key, item] of Object.entries(ITEMS)) {
          if (item.name.toLowerCase().includes(itemName) || key === itemName) {
            found = item;
            break;
          }
        }
      }

      if (!found) return interaction.reply({ content: '❌ Không tìm thấy item/skill này!', ephemeral: true });

      // Check coins
      if (player.coins < found.cost) {
        return interaction.reply({ content: `❌ Không đủ coins! Cần ${found.cost} coins, bạn có ${player.coins}.`, ephemeral: true });
      }

      // Check if already owned (for skills)
      if (isSkill) {
        const skills = JSON.parse(player.skills || '[]');
        if (skills.includes(found.name)) {
          return interaction.reply({ content: '❌ Bạn đã sở hữu skill này rồi!', ephemeral: true });
        }
        skills.push(found.name);
        db.updatePlayerStat(userId, { 
          skills: JSON.stringify(skills),
          coins: player.coins - found.cost 
        });
      } else {
        // Add item to inventory
        const items = JSON.parse(player.items || '[]');
        items.push(found.name);
        db.updatePlayerStat(userId, { 
          items: JSON.stringify(items),
          coins: player.coins - found.cost 
        });
      }

      const embed = new EmbedBuilder()
        .setTitle('✅ Mua thành công!')
        .setDescription(`Bạn đã mua **${found.name}** với giá ${found.cost} coins`)
        .addFields({ name: '💰 Coins còn lại', value: `${player.coins - found.cost}`, inline: true })
        .setColor(0x2ECC71);

      return interaction.reply({ embeds: [embed] });
    }
  }
};
