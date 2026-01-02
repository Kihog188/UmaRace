require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client, Collection, GatewayIntentBits, REST, Routes } = require('discord.js');

const TOKEN = process.env.DISCORD_TOKEN || process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID || null; // optional for dev guild registration

if (!TOKEN) {
  console.error('Missing DISCORD_TOKEN in .env');
  process.exit(1);
}

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
client.commands = new Collection();

// load commands
const commands = [];
const commandsPath = path.join(__dirname, 'commands');
const DISABLED_COMMANDS = new Set(['daily', 'shop', 'room', 'leaderboard']);
const commandFiles = fs
  .readdirSync(commandsPath)
  .filter(f => f.endsWith('.js') && !DISABLED_COMMANDS.has(path.basename(f, '.js')));
for (const file of commandFiles) {
  const filePath = path.join(commandsPath, file);
  const command = require(filePath);
  client.commands.set(command.data.name, command);
  commands.push(command.data.toJSON());
}

// Register slash commands
async function registerCommands() {
  const rest = new REST({ version: '10' }).setToken(TOKEN);
  try {
    if (GUILD_ID) {
      console.log('Registering commands to guild:', GUILD_ID);
      await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
    } else {
      console.log('Registering global commands (may take up to 1 hour)');
      await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
    }
    console.log('Successfully registered application commands.');
  } catch (err) {
    console.error('Failed to register commands:', err);
  }
}

client.once('ready', () => {
  console.log(`Logged in as ${client.user.tag}`);
  console.log('Bot is ready! Use slash commands in your server.');
});

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;
  const command = client.commands.get(interaction.commandName);
  if (!command) return;
  try {
    await command.execute(interaction, client);
  } catch (err) {
    console.error(err);
    if (interaction.replied || interaction.deferred) {
      interaction.followUp({ content: 'Có lỗi xảy ra khi thực hiện lệnh.', ephemeral: true });
    } else {
      interaction.reply({ content: 'Có lỗi xảy ra khi thực hiện lệnh.', ephemeral: true });
    }
  }
});

(async () => {
  // Register commands then login
  if (!CLIENT_ID) console.warn('Warning: CLIENT_ID not set in .env — command registration may fail.');
  await registerCommands();
  client.login(TOKEN);
})();
