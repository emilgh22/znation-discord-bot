require('dotenv').config();

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Manglende miljøvariabel: ${name}`);
  }
  return value;
}

module.exports = {
  token: required('TOKEN'),
  clientId: required('CLIENT_ID'),
  guildId: required('GUILD_ID'),
  staffRoleId: required('STAFF_ROLE_ID'),
  whitelistChannelId: required('WHITELIST_CHANNEL_ID'),
  ticketCategoryId: required('TICKET_CATEGORY_ID'),
  whitelistRoleId: process.env.WHITELIST_ROLE_ID || null,
  logChannelId: process.env.LOG_CHANNEL_ID || null,
  botStatus: process.env.BOT_STATUS || 'Znation Roleplay'
};
