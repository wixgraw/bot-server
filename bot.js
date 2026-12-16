require('dotenv').config();
const {
  Client,
  GatewayIntentBits,
  Partials,
  Collection,
  Events,
} = require('discord.js');

const rawModules = [
  { file: 'verify.js', mod: require('./bot-server-fitur/verify.js') },
  { file: 'verifield-logs.js', mod: require('./bot-server-fitur/verifield-logs.js') },
  { file: 'rules.js', mod: require('./bot-server-fitur/rules.js') },
  { file: 'roleinfo.js', mod: require('./bot-server-fitur/roleinfo.js') },
  { file: 'leaderboard.js', mod: require('./bot-server-fitur/leaderboard.js') },
  { file: 'reqpost.js', mod: require('./bot-server-fitur/reqpost.js') },
  { file: 'reqpost-logs.js', mod: require('./bot-server-fitur/reqpost-logs.js') },
  { file: 'official.js', mod: require('./bot-server-fitur/official.js') },
  { file: 'security-logs.js', mod: require('./bot-server-fitur/security-logs.js') },
  { file: 'custom-role.js', mod: require('./bot-server-fitur/custom-role.js') },
  { file: 'announcement.js', mod: require('./bot-server-fitur/announcement.js') },
];

const client = new Client({
  intents: [
  GatewayIntentBits.Guilds,
  GatewayIntentBits.GuildMembers,
  GatewayIntentBits.GuildMessages,
  GatewayIntentBits.MessageContent,
  GatewayIntentBits.GuildModeration,
],
  partials: [Partials.GuildMember, Partials.User],
});

client.commands = new Collection();
const slashPayload = [];

for (const item of rawModules) {
  const list = Array.isArray(item.mod) ? item.mod : [item.mod];
  for (const cmd of list) {
    if (!cmd || !cmd.data || !cmd.data.name) {
      console.warn(`[PERINGATAN] File "bot-server-fitur/${item.file}" kosong atau belum di-save!`);
      continue;
    }
    client.commands.set(cmd.data.name, cmd);
    slashPayload.push(cmd.data.toJSON());

    if (typeof cmd.init === 'function') {
      cmd.init(client);
    }
  }
}

client.once(Events.ClientReady, async (readyClient) => {
  console.log(`Bot WIXGRAW online sebagai ${readyClient.user.tag}`);

  // Cek apakah ID role & channel log di .env sudah terbaca
  const roleId = process.env.VERIFIED_ROLE_ID;
  const logId = process.env.VERIFY_LOG_CHANNEL_ID || process.env.LOG_CHANNEL_ID;
  console.log(
    `[CEK .ENV] VERIFIED_ROLE_ID: ${roleId ? 'OK (' + roleId + ')' : 'BELUM DIISI'} | VERIFY_LOG_CHANNEL_ID: ${logId ? 'OK (' + logId + ')' : 'BELUM DIISI'}`
  );

  try {
    const guild = await readyClient.guilds.fetch(process.env.GUILD_ID);
    await guild.commands.set(slashPayload);
    console.log(
      `Berhasil mendaftarkan ${slashPayload.length} perintah: ${slashPayload
        .map((c) => '/' + c.name)
        .join(', ')}`
    );
  } catch (err) {
    console.error('Gagal mendaftarkan slash commands:', err);
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const command = client.commands.get(interaction.commandName);
  if (!command) return;

  try {
    await command.execute(interaction);
  } catch (err) {
    console.error(`Error saat menjalankan /${interaction.commandName}:`, err);
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({
        content: 'Terjadi kesalahan saat menjalankan perintah ini.',
        flags: 64,
      });
    }
  }
});

client.login(process.env.DISCORD_BOT_TOKEN);