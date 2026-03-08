const { REST, Routes, SlashCommandBuilder } = require('discord.js');
const config = require('./config');

const commands = [
  new SlashCommandBuilder()
    .setName('send-whitelist-panel')
    .setDescription('Sender whitelist-panelet'),
  new SlashCommandBuilder()
    .setName('send-ticket-panel')
    .setDescription('Sender ticket-panelet')
].map(cmd => cmd.toJSON());

const rest = new REST({ version: '10' }).setToken(config.token);

(async () => {
  try {
    console.log('Registrerer slash commands...');

    await rest.put(
      Routes.applicationGuildCommands(config.clientId, config.guildId),
      { body: commands }
    );

    console.log('Slash commands registreret.');
  } catch (error) {
    console.error('Fejl ved registrering af commands:', error);
  }
})();
