const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits,
} = require('discord.js');

const BLUE_ACCENT = 0x2563eb; // Garis tepi kiri berwarna biru

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup-verify')
    .setDescription('Kirim panel verifikasi member WIXGRAW ke channel ini')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const baseUrl = (process.env.BASE_URL || '').replace(/\/+$/, '');
    const verifyUrl = `${baseUrl}/verify?guild_id=${interaction.guildId}`;

    const embed = new EmbedBuilder()
      .setColor(BLUE_ACCENT)
      .setTitle('Verifikasi Member')
      .setDescription(
        [
          'Selamat datang di server resmi **WIXGRAW**!',
          'Untuk membuka akses ke seluruh channel, fitur dan voice, silakan lakukan verifikasi akun terlebih dahulu dengan menekan tombol di bawah ini.',
          '',
          '> **Langkah Verifikasi:**',
          '> 1. Tekan tombol **"Verifikasi Sekarang"** di bawah pesan ini.',
          '> 2. Klik **Authorize** pada halaman resmi Discord',
          '> 3. Kembali ke server & role member akan terpasang secara otomatis.',
        ].join('\n')
      )
      .setFooter({ text: 'WIXGRAW Security System • #ForgeYourLegacy' });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel('Verifikasi Sekarang')
        .setStyle(ButtonStyle.Link)
        .setURL(verifyUrl)
    );

    await interaction.reply({
      content: 'Panel verifikasi WIXGRAW berhasil dikirim!',
      flags: 64,
    });

    await interaction.channel.send({
      embeds: [embed],
      components: [row],
    });
  },
};