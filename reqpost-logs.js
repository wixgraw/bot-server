const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits,
  ChannelType,
} = require('discord.js');

const BLUE_ACCENT = 0x2563eb; // Garis tepi kiri berwarna biru
const IG_URL = 'https://instagram.com/wixgraw';
const TIKTOK_URL = 'https://www.tiktok.com/@wixgraw';

// ==========================================
// 1. /setup-reqpost-logs (Info Akun IG & TikTok @wixgraw)
// ==========================================
const setupReqpostLogsCommand = {
  data: new SlashCommandBuilder()
    .setName('setup-reqpost-logs')
    .setDescription('Kirim panel informasi akun resmi IG & TikTok @wixgraw di #reqpost-logs')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const infoEmbed = new EmbedBuilder()
      .setColor(BLUE_ACCENT)
      .setDescription(
        [
          '# 📢 WIXGRAW OFFICIAL SOCIAL MEDIA & LOGS',
          '*#Sayur Asem Nikmat*',
          '---',
          'Seluruh konten pilihan dari pengajuan member di channel `#req-wixgraw-post` akan dipublikasikan dan diarsipkan riwayat tayangnya di channel ini.',
          '',
          '## 🌐 Akun Resmi Komunitas WIXGRAW',
          `• **Instagram:** [@wixgraw](${IG_URL})`,
          `• **TikTok:** [@wixgraw](${TIKTOK_URL})`,
          '---',
          '> **Dukung Komunitas:**',
          '> Jangan lupa *follow*, *like*, dan ramaikan setiap postingan terbaru **@wixgraw** di Instagram maupun TikTok!',
        ].join('\n')
      )
      .setFooter({ text: 'WIXGRAW Media & Branding • Official Accounts' });

    const socialButtons = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel('Instagram @wixgraw')
        .setEmoji('📸')
        .setStyle(ButtonStyle.Link)
        .setURL(IG_URL),
      new ButtonBuilder()
        .setLabel('TikTok @wixgraw')
        .setEmoji('🎵')
        .setStyle(ButtonStyle.Link)
        .setURL(TIKTOK_URL)
    );

    await interaction.reply({
      content: 'Panel informasi akun resmi @wixgraw berhasil dikirim!',
      flags: 64,
    });

    await interaction.channel.send({
      embeds: [infoEmbed],
      components: [socialButtons],
    });
  },
};

// ==========================================
// 2. /reqpost-log (Pencatat Riwayat Konten Tayang)
// ==========================================
const logReqpostCommand = {
  data: new SlashCommandBuilder()
    .setName('reqpost-log')
    .setDescription('Catat log Request Post WIXGRAW yang sudah tayang ke #reqpost-logs')
    .addUserOption((option) =>
      option
        .setName('member')
        .setDescription('Member WIXGRAW yang mengajukan konten')
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName('platform')
        .setDescription('Platform tempat konten diposting')
        .setRequired(true)
        .addChoices(
          { name: 'Instagram (@wixgraw)', value: 'Instagram' },
          { name: 'TikTok (@wixgraw)', value: 'TikTok' },
          { name: 'Instagram & TikTok (@wixgraw)', value: 'Instagram & TikTok' }
        )
    )
    .addStringOption((option) =>
      option
        .setName('judul')
        .setDescription('Judul atau tema singkat konten yang diposting')
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName('link')
        .setDescription('Link postingan Instagram / TikTok yang sudah tayang')
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName('kredit')
        .setDescription('Username IG/TikTok pembuat atau nomor tiket (opsional)')
        .setRequired(false)
    )
    .addChannelOption((option) =>
      option
        .setName('channel_log')
        .setDescription('Channel tujuan log (opsional jika sudah diisi di .env)')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  async execute(interaction) {
    const member = interaction.options.getUser('member');
    const platform = interaction.options.getString('platform');
    const judul = interaction.options.getString('judul');
    const rawLink = interaction.options.getString('link').trim();
    const kredit = interaction.options.getString('kredit') || '-';
    const selectedChannel = interaction.options.getChannel('channel_log');

    let targetChannel = selectedChannel;
    if (!targetChannel && process.env.REQPOST_LOG_CHANNEL_ID) {
      targetChannel = await interaction.guild.channels
        .fetch(process.env.REQPOST_LOG_CHANNEL_ID)
        .catch(() => null);
    }
    if (!targetChannel) {
      targetChannel = interaction.channel;
    }

    const validUrl = /^https?:\/\//i.test(rawLink) ? rawLink : `https://${rawLink}`;

    const logEmbed = new EmbedBuilder()
      .setColor(BLUE_ACCENT)
      .setTitle('📲 LOG REQUEST POST — @wixgraw')
      .setThumbnail(member.displayAvatarURL({ size: 128 }))
      .setDescription(
        [
          'Konten pengajuan member telah dipublikasikan ke akun resmi **@wixgraw**.',
          '',
          `• **Diajukan Oleh:** <@${member.id}> (\`${member.username}\`)`,
          `• **Platform:** **${platform}** (\`@wixgraw\`)`,
          `• **Judul / Tema:** ${judul}`,
          `• **Kredit / Catatan:** ${kredit}`,
          `• **Diposting Oleh:** <@${interaction.user.id}>`,
          `• **Link Konten:** [Buka Postingan](${validUrl})`,
          '',
          `🌐 **Official:** [Instagram](${IG_URL}) • [TikTok](${TIKTOK_URL})`,
        ].join('\n')
      )
      .setFooter({ text: 'WIXGRAW Social Media Logs (@wixgraw) • #ForgeYourLegacy' })
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel(`Lihat Postingan (${platform})`)
        .setStyle(ButtonStyle.Link)
        .setURL(validUrl)
    );

    await targetChannel.send({
      content: `✅ Konten dari <@${member.id}> telah tayang di **@wixgraw**!`,
      embeds: [logEmbed],
      components: [row],
    });

    await interaction.reply({
      content: `Log Request Post milik <@${member.id}> berhasil dicatat ke <#${targetChannel.id}>!`,
      flags: 64,
    });
  },
};

module.exports = [setupReqpostLogsCommand, logReqpostCommand];