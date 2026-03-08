const {
  Client,
  GatewayIntentBits,
  Partials,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ChannelType,
  PermissionsBitField,
  EmbedBuilder,
  ActivityType
} = require('discord.js');

const config = require('./config');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages
  ],
  partials: [Partials.Channel]
});

async function sendLog(message) {
  if (!config.logChannelId) return;
  try {
    const channel = await client.channels.fetch(config.logChannelId);
    if (!channel) return;
    await channel.send(message);
  } catch (error) {
    console.error('Kunne ikke sende log:', error.message);
  }
}

client.once('ready', () => {
  console.log(`Botten er online som ${client.user.tag}`);

  client.user.setPresence({
    activities: [{ name: config.botStatus, type: ActivityType.Watching }],
    status: 'online'
  });
});

client.on('interactionCreate', async (interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === 'send-whitelist-panel') {
        const embed = new EmbedBuilder()
          .setTitle('Whitelist Ansøgning')
          .setDescription('Tryk på knappen herunder for at sende din whitelist ansøgning.')
          .setColor(0x2b2d31);

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId('open_whitelist_modal')
            .setLabel('Ansøg om whitelist')
            .setStyle(ButtonStyle.Primary)
        );

        await interaction.reply({ embeds: [embed], components: [row] });
        return;
      }

      if (interaction.commandName === 'send-ticket-panel') {
        const embed = new EmbedBuilder()
          .setTitle('Support Tickets')
          .setDescription('Tryk på knappen herunder for at oprette en ticket.')
          .setColor(0x2b2d31);

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId('create_ticket')
            .setLabel('Opret ticket')
            .setStyle(ButtonStyle.Success)
        );

        await interaction.reply({ embeds: [embed], components: [row] });
        return;
      }
    }

    if (interaction.isButton()) {
      if (interaction.customId === 'open_whitelist_modal') {
        const modal = new ModalBuilder()
          .setCustomId('whitelist_modal')
          .setTitle('Whitelist Ansøgning');

        const nameInput = new TextInputBuilder()
          .setCustomId('name')
          .setLabel('Hvad hedder du / dit Discord navn?')
          .setStyle(TextInputStyle.Short)
          .setRequired(true);

        const ageInput = new TextInputBuilder()
          .setCustomId('age')
          .setLabel('Hvor gammel er du?')
          .setStyle(TextInputStyle.Short)
          .setRequired(true);

        const rpInput = new TextInputBuilder()
          .setCustomId('rp_experience')
          .setLabel('Hvor meget RP erfaring har du?')
          .setStyle(TextInputStyle.Paragraph)
          .setRequired(true);

        const reasonInput = new TextInputBuilder()
          .setCustomId('reason')
          .setLabel('Hvorfor vil du gerne whitelistes?')
          .setStyle(TextInputStyle.Paragraph)
          .setRequired(true);

        modal.addComponents(
          new ActionRowBuilder().addComponents(nameInput),
          new ActionRowBuilder().addComponents(ageInput),
          new ActionRowBuilder().addComponents(rpInput),
          new ActionRowBuilder().addComponents(reasonInput)
        );

        await interaction.showModal(modal);
        return;
      }

      if (interaction.customId === 'create_ticket') {
        const guild = interaction.guild;
        const member = interaction.member;

        const existingChannel = guild.channels.cache.find(
          ch => ch.type === ChannelType.GuildText && ch.topic === `ticket-${member.user.id}`
        );

        if (existingChannel) {
          await interaction.reply({
            content: `Du har allerede en åben ticket: ${existingChannel}`,
            ephemeral: true
          });
          return;
        }

        const cleanName = member.user.username
          .toLowerCase()
          .replace(/[^a-z0-9-]/g, '')
          .slice(0, 20) || 'bruger';

        const ticketChannel = await guild.channels.create({
          name: `ticket-${cleanName}`,
          type: ChannelType.GuildText,
          parent: config.ticketCategoryId,
          topic: `ticket-${member.user.id}`,
          permissionOverwrites: [
            {
              id: guild.roles.everyone.id,
              deny: [PermissionsBitField.Flags.ViewChannel]
            },
            {
              id: member.user.id,
              allow: [
                PermissionsBitField.Flags.ViewChannel,
                PermissionsBitField.Flags.SendMessages,
                PermissionsBitField.Flags.ReadMessageHistory
              ]
            },
            {
              id: config.staffRoleId,
              allow: [
                PermissionsBitField.Flags.ViewChannel,
                PermissionsBitField.Flags.SendMessages,
                PermissionsBitField.Flags.ReadMessageHistory,
                PermissionsBitField.Flags.ManageChannels
              ]
            }
          ]
        });

        const closeRow = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId('close_ticket')
            .setLabel('Luk ticket')
            .setStyle(ButtonStyle.Danger)
        );

        const embed = new EmbedBuilder()
          .setTitle('Ny Ticket')
          .setDescription(`Hej ${member}, en staffer vil hjælpe dig hurtigst muligt.\n\nSkriv dit problem her.`)
          .setColor(0x2b2d31);

        await ticketChannel.send({
          content: `<@&${config.staffRoleId}> ${member}`,
          embeds: [embed],
          components: [closeRow]
        });

        await interaction.reply({
          content: `Din ticket er oprettet: ${ticketChannel}`,
          ephemeral: true
        });

        await sendLog(`Ticket oprettet af <@${member.user.id}> i ${ticketChannel}`);
        return;
      }

      if (interaction.customId === 'close_ticket') {
        await interaction.reply({ content: 'Ticket lukkes om 3 sekunder...' });
        await sendLog(`Ticket lukket af <@${interaction.user.id}> i #${interaction.channel.name}`);

        setTimeout(async () => {
          try {
            await interaction.channel.delete();
          } catch (err) {
            console.error('Kunne ikke slette ticket:', err);
          }
        }, 3000);
        return;
      }

      if (interaction.customId.startsWith('wl_accept_')) {
        const userId = interaction.customId.replace('wl_accept_', '');

        if (config.whitelistRoleId) {
          const member = await interaction.guild.members.fetch(userId).catch(() => null);
          if (member) {
            await member.roles.add(config.whitelistRoleId).catch(() => {});
          }
        }

        await interaction.reply({ content: `Ansøgning godkendt for <@${userId}>` });

        const user = await client.users.fetch(userId).catch(() => null);
        if (user) {
          await user.send('Din whitelist-ansøgning er blevet godkendt.').catch(() => {});
        }

        await sendLog(`Whitelist godkendt for <@${userId}> af <@${interaction.user.id}>`);
        return;
      }

      if (interaction.customId.startsWith('wl_decline_')) {
        const userId = interaction.customId.replace('wl_decline_', '');

        await interaction.reply({ content: `Ansøgning afvist for <@${userId}>` });

        const user = await client.users.fetch(userId).catch(() => null);
        if (user) {
          await user.send('Din whitelist-ansøgning er blevet afvist.').catch(() => {});
        }

        await sendLog(`Whitelist afvist for <@${userId}> af <@${interaction.user.id}>`);
        return;
      }
    }

    if (interaction.isModalSubmit() && interaction.customId === 'whitelist_modal') {
      const name = interaction.fields.getTextInputValue('name');
      const age = interaction.fields.getTextInputValue('age');
      const rpExperience = interaction.fields.getTextInputValue('rp_experience');
      const reason = interaction.fields.getTextInputValue('reason');

      const channel = await client.channels.fetch(config.whitelistChannelId).catch(() => null);

      if (!channel) {
        await interaction.reply({
          content: 'Whitelist-kanalen blev ikke fundet.',
          ephemeral: true
        });
        return;
      }

      const embed = new EmbedBuilder()
        .setTitle('Ny Whitelist Ansøgning')
        .addFields(
          { name: 'Ansøger', value: `${interaction.user.tag} (${interaction.user.id})` },
          { name: 'Navn', value: name },
          { name: 'Alder', value: age },
          { name: 'RP Erfaring', value: rpExperience },
          { name: 'Hvorfor whitelist?', value: reason }
        )
        .setColor(0x2b2d31)
        .setTimestamp();

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`wl_accept_${interaction.user.id}`)
          .setLabel('Godkend')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`wl_decline_${interaction.user.id}`)
          .setLabel('Afvis')
          .setStyle(ButtonStyle.Danger)
      );

      await channel.send({ embeds: [embed], components: [row] });

      await interaction.reply({
        content: 'Din ansøgning er sendt afsted.',
        ephemeral: true
      });

      await sendLog(`Ny whitelist-ansøgning fra <@${interaction.user.id}>`);
      return;
    }
  } catch (error) {
    console.error('Fejl i interaction handler:', error);

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({
        content: 'Der skete en fejl under behandlingen.',
        ephemeral: true
      }).catch(() => {});
    } else {
      await interaction.reply({
        content: 'Der skete en fejl under behandlingen.',
        ephemeral: true
      }).catch(() => {});
    }
  }
});

client.login(config.token);
