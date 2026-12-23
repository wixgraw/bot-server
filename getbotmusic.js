const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  ChannelType,
} = require('discord.js');

const BLUE_ACCENT = 0x2563eb;

function normalizeName(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function findBestMatch(items, targetName) {
  const lower = targetName.toLowerCase();
  const norm = normalizeName(targetName);

  const exact = items.find((item) => item.name.toLowerCase() === lower);
  if (exact) return exact;

  const normExact = items.find((item) => normalizeName(item.name) === norm);
  if (normExact) return normExact;

  if (!norm) return null;
  const partials = items
    .filter((item) => normalizeName(item.name).includes(norm))
    .sort((a, b) => a.name.length - b.name.length);

  return partials[0] || null;
}

function createTagResolvers(guild) {
  const allRoles = [...guild.roles.cache.values()].filter(
    (role) => role.id !== guild.id
  );
  const textChannels = [...guild.channels.cache.values()].filter(
    (ch) =>
      ch.type === ChannelType.GuildText ||
      ch.type === ChannelType.GuildAnnouncement ||
      ch.type === ChannelType.GuildForum
  );

  function r(roleName) {
    const found = findBestMatch(allRoles, roleName);
    return found ? `<@&${found.id}>` : `@${roleName}`;
  }

  function c(channelName) {
    const found = findBestMatch(textChannels, channelName);
    return found ? `<#${found.id}>` : `#${channelName}`;
  }

  return { r, c };
}

function buildGetBotMusicEmbeds(r, c) {
  const infoEmbed = new EmbedBuilder()
    .setColor(BLUE_ACCENT)
    .setTitle('🎵 Get Bot Music WIXGRAW')
    .setDescription(
      [
        'Informasi penggunaan dan akses bot musik **Jockie Music** di server **WIXGRAW**.',
        '',
        '**Cara Menggunakan Bot Musik**',
        '• Masuk ke voice channel terlebih dahulu sebelum memanggil bot musik.',
        '• Gunakan perintah lagu di chat voice channel atau channel bot yang tersedia.',
        '• Jika sudah selesai mendengarkan musik, pastikan bot dikeluarkan kembali dari voice channel.',
        '',
        '**Akses Bot Jockie Music Khusus**',
        `Bagi member yang ingin mengelola penuh bot Jockie Music premium (${r('Jockie Holder')}), informasi pemesanan dan ketentuannya tersedia di ${c('order-jockie')}.`,
        '',
        '**Etika Penggunaan**',
        '• Gunakan volume wajar agar tidak mengganggu member lain di voice channel.',
        '• Dilarang spam perintah lagu atau mengambil alih bot yang sedang dipakai member lain tanpa izin.',
      ].join('\n')
    );

  const tutorialEmbed = new EmbedBuilder()
    .setColor(BLUE_ACCENT)
    .setTitle('Tutorial Set Voice Status Jockie Music')
    .setDescription(
      [
        'Atur status voice channel agar otomatis menampilkan judul lagu dan nama penyanyi yang sedang diputar oleh **Jockie Music**.',
        '',
        '**Langkah Pengaturan**',
        '**1.** Masuk ke voice channel dan pastikan kamu memiliki izin mengatur voice channel (termasuk **Set Voice Channel Status**).',
        '**2.** Pastikan bot Jockie Music sudah aktif di server dan bisa kamu kelola.',
        '**3.** Salin dan kirim perintah berikut di chat:',
        '```text\nm!set voice status announce template 🌟  ${track.title} by${track.author}\n```',
        '**4.** Putar lagu seperti biasa. Status voice channel akan otomatis mengikuti lagu yang sedang diputar.',
        '',
        '**Keterangan Template**',
        '• `${track.title}` otomatis diganti dengan judul lagu yang sedang diputar.',
        '• `${track.author}` otomatis diganti dengan nama penyanyi atau pembuat lagu.',
        '',
        '**Catatan**',
        '• Penulisan `${track.title}` dan `${track.author}` jangan diubah agar teks lagu terbaca otomatis.',
        '• Jika bot Jockie Music milikmu memakai prefix berbeda dari `m!`, ganti bagian awal `m!` sesuai prefix bot yang digunakan.',
        '• Tampilan emoji di depan judul lagu (`🌟`) bebas kamu ganti dengan emoji lain sesuai selera.',
      ].join('\n')
    )
    .setFooter({ text: 'WIXGRAW Community' });

  return [infoEmbed, tutorialEmbed];
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup-getbotmusic')
    .setDescription('Kirim informasi bot musik dan tutorial voice status Jockie Music')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption((option) =>
      option
        .setName('channel')
        .setDescription('Channel tujuan (default: channel saat ini)')
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        .setRequired(false)
    ),

  async execute(interaction) {
    await interaction.deferReply({ flags: 64 });

    await interaction.guild.roles.fetch();
    await interaction.guild.channels.fetch();

    const targetChannel =
      interaction.options.getChannel('channel') || interaction.channel;

    const { r, c } = createTagResolvers(interaction.guild);
    const embeds = buildGetBotMusicEmbeds(r, c);

    await targetChannel.send({
      embeds,
      allowedMentions: { parse: [] },
    });

    await interaction.editReply({
      content: `Panel informasi bot musik dan tutorial Jockie Music berhasil dikirim ke <#${targetChannel.id}>.`,
    });
  },
};