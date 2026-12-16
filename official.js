const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits,
} = require('discord.js');

const BLUE_ACCENT = 0x2563eb; // Garis tepi kiri berwarna biru
const IG_USERNAME = 'wixgraw';
const TIKTOK_USERNAME = 'wixgraw';

const IG_URL = `https://www.instagram.com/${IG_USERNAME}`;
const IG_RICH_PREVIEW_URL = `https://www.ddinstagram.com/${IG_USERNAME}`;
const TIKTOK_URL = `https://www.tiktok.com/@${TIKTOK_USERNAME}`;

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup-official')
    .setDescription('Kirim panel Official Social Media WIXGRAW & preview profil di chat')
    .addStringOption((option) =>
      option
        .setName('tampilan_preview')
        .setDescription('Pilih metode preview profil Instagram di chat')
        .setRequired(false)
        .addChoices(
          {
            name: 'Full Profil Preview (Foto & Bio IG Terlihat Penuh)',
            value: 'rich',
          },
          {
            name: 'Link Standar Instagram (instagram.com)',
            value: 'standard',
          }
        )
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const previewMode = interaction.options.getString('tampilan_preview') || 'rich';
    const guildIcon = interaction.guild?.iconURL({ extension: 'png', size: 256 });

    // 1. Embed Utama Info Official Social Media WIXGRAW
    const mainEmbed = new EmbedBuilder()
      .setColor(BLUE_ACCENT)
      .setAuthor({
        name: 'WIXGRAW OFFICIAL NETWORK',
        ...(guildIcon ? { iconURL: guildIcon } : {}),
      })
      .setDescription(
        [
          '# 📱 OFFICIAL SOCIAL MEDIA — WIXGRAW',
          '*#ForgeYourLegacy*',
          '---',
          'Ikuti dan dukung seluruh akun media sosial resmi **WIXGRAW** untuk melihat highlight komunitas, klip mabar, pengumuman event, dan karya terpilih dari para member!',
          '',
          '## 🌐 Akun Resmi Kami',
          `• **Instagram:** [@${IG_USERNAME}](${IG_URL})`,
          `• **TikTok:** [@${TIKTOK_USERNAME}](${TIKTOK_URL})`,
          '---',
          '> **Catatan:** Hati-hati terhadap akun palsu yang mengatasnamakan **WIXGRAW**. Seluruh informasi dan konten resmi hanya dipublikasikan melalui tautan di bawah ini.',
        ].join('\n')
      )
      .setFooter({ text: 'WIXGRAW Media & Branding • #SayurAsemNikmat' });

    if (guildIcon) {
      mainEmbed.setThumbnail(guildIcon);
    }

    const buttons = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel(`Instagram @${IG_USERNAME}`)
        .setEmoji('📸')
        .setStyle(ButtonStyle.Link)
        .setURL(IG_URL),
      new ButtonBuilder()
        .setLabel(`TikTok @${TIKTOK_USERNAME}`)
        .setEmoji('🎵')
        .setStyle(ButtonStyle.Link)
        .setURL(TIKTOK_URL)
    );

    await interaction.reply({
      content: 'Panel Official Social Media WIXGRAW berhasil dikirim!',
      flags: 64,
    });

    // Kirim Embed Utama + Tombol Link
    await interaction.channel.send({
      embeds: [mainEmbed],
      components: [buttons],
    });

    // 2. Kirim URL terpisah tanpa custom embed agar kartu preview profil IG & TikTok muncul di chat
    const igPreviewLink = previewMode === 'rich' ? IG_RICH_PREVIEW_URL : IG_URL;

    await interaction.channel.send({
      content: [
        `📸 **Profil Instagram Resmi:** ${igPreviewLink}`,
        `🎵 **Profil TikTok Resmi:** ${TIKTOK_URL}`,
      ].join('\n'),
    });
  },
};