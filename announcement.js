const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  ChannelType,
} = require('discord.js');

const BLUE_ACCENT = 0x2563eb; // Garis tepi kiri berwarna biru WIXGRAW

module.exports = {
  data: new SlashCommandBuilder()
    .setName('announcement')
    .setDescription('Kirim pengumuman resmi server WIXGRAW')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((sub) =>
      sub
        .setName('custom-role')
        .setDescription('Kirim pengumuman fitur baru Custom Role Studio')
        .addChannelOption((option) =>
          option
            .setName('channel')
            .setDescription('Channel tujuan pengumuman (default: channel ini)')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
            .setRequired(false)
        )
        .addStringOption((option) =>
          option
            .setName('tag')
            .setDescription('Tag notifikasi member (opsional)')
            .addChoices(
              { name: 'Tanpa Tag', value: 'none' },
              { name: '@everyone', value: 'everyone' },
              { name: '@here', value: 'here' }
            )
            .setRequired(false)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName('umum')
        .setDescription('Kirim pengumuman bebas untuk info server lainnya')
        .addStringOption((option) =>
          option
            .setName('judul')
            .setDescription('Judul pengumuman')
            .setRequired(true)
        )
        .addStringOption((option) =>
          option
            .setName('isi')
            .setDescription('Isi pengumuman (gunakan \\n untuk baris baru)')
            .setRequired(true)
        )
        .addChannelOption((option) =>
          option
            .setName('channel')
            .setDescription('Channel tujuan pengumuman (default: channel ini)')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
            .setRequired(false)
        )
        .addStringOption((option) =>
          option
            .setName('tag')
            .setDescription('Tag notifikasi member (opsional)')
            .addChoices(
              { name: 'Tanpa Tag', value: 'none' },
              { name: '@everyone', value: 'everyone' },
              { name: '@here', value: 'here' }
            )
            .setRequired(false)
        )
    ),

  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();
    const targetChannel =
      interaction.options.getChannel('channel') || interaction.channel;
    const tagChoice = interaction.options.getString('tag') || 'none';

    let mentionText = undefined;
    if (tagChoice === 'everyone') mentionText = '@everyone';
    if (tagChoice === 'here') mentionText = '@here';

    let announcementEmbed;

    if (subcommand === 'custom-role') {
      announcementEmbed = new EmbedBuilder()
        .setColor(BLUE_ACCENT)
        .setDescription(
          [
            '**NEW FEATURE UPDATE — CUSTOM ROLE STUDIO**',
            '*WIXGRAW Community*',
            '---',
            'Halo warga **WIXGRAW**,',
            'Kini fitur **Custom Role Studio** resmi hadir dan aktif 24 jam untuk mempermudah kalian merancang role personal secara mandiri.',
            '',
            '**Yang Bisa Kamu Atur:**',
            '• **Nama Role:** Bebas berkreasi menggunakan teks biasa, karakter Unicode, maupun variasi font.',
            '• **Warna Role:** Sesuaikan warna tampilan namamu dengan warna pilihanmu.',
            '• **Ikon Role:** Dukungan unggah ikon khusus PNG/JPG (tersedia saat server mencapai Boost Level 2).',
            '• **Masa Aktif:** Tersedia pilihan durasi 1 bulan atau permanen sesuai tiket maupun benefit yang didapat.',
            '',
            '**Cara Menggunakan:**',
            '1. Pastikan kamu sudah memiliki akses **Custom Role** melalui tiket atau event dari tim server.',
            '2. Masuk ke channel **custom-role** lalu tekan tombol **Mulai**.',
            '3. Atur nama dan warna role di ruang konfigurasi pribadimu, kemudian tekan **Terapkan Role** agar role langsung dibuat dan terpasang otomatis ke profilmu.',
            '---',
            '> Tertarik memiliki role eksklusif versimu sendiri? Silakan buka tiket untuk mendapatkan akses **Custom Role Studio**.',
          ].join('\n')
        )
        .setFooter({ text: 'WIXGRAW Announcement' })
        .setTimestamp();
    } else {
      const judul = interaction.options.getString('judul');
      const isi = interaction.options.getString('isi').replace(/\\n/g, '\n');

      announcementEmbed = new EmbedBuilder()
        .setColor(BLUE_ACCENT)
        .setDescription(
          [
            `**${judul.toUpperCase()}**`,
            '*WIXGRAW Community*',
            '---',
            isi,
          ].join('\n')
        )
        .setFooter({ text: 'WIXGRAW Announcement' })
        .setTimestamp();
    }

    await targetChannel.send({
      ...(mentionText ? { content: mentionText } : {}),
      embeds: [announcementEmbed],
    });

    await interaction.reply({
      content: `✅ Pengumuman berhasil dikirim ke <#${targetChannel.id}>!`,
      flags: 64,
    });
  },
};