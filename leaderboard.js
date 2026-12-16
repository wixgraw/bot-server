const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
} = require('discord.js');

const BLUE_ACCENT = 0x2563eb; // Garis tepi kiri berwarna biru

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup-leaderboard')
    .setDescription('Kirim papan Leaderboard Bulanan & Member of the Month WIXGRAW')
    .addStringOption((option) =>
      option
        .setName('bulan')
        .setDescription('Periode bulan leaderboard (contoh: Desember 2026)')
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const periode = interaction.options.getString('bulan') || 'Desember 2026';
    const timestampNow = Math.floor(Date.now() / 1000);

    // 1. Embed Leaderboard Bulanan • Voice
    const voiceEmbed = new EmbedBuilder()
      .setColor(BLUE_ACCENT)
      .setDescription(
        [
          '## 🏆 LEADERBOARD BULANAN • VOICE',
          `📅 **${periode}**`,
          '---',
          '🥇 • *Belum ada peringkat*',
          '» 0 poin',
          '',
          '🥈 • *Belum ada peringkat*',
          '» 0 poin',
          '',
          '🥉 • *Belum ada peringkat*',
          '» 0 poin',
          '',
          '4️⃣ – 🔟 • *Menunggu akumulasi aktivitas bulan ini*',
          '---',
          '📊 0 peserta • 0 poin terkumpul',
          `🕒 Diperbarui <t:${timestampNow}:R>`,
          '» **1 poin** setiap 5 menit berada di voice channel (maks. 120 poin/hari)',
        ].join('\n')
      );

    // 2. Embed Leaderboard Bulanan • Chat
    const chatEmbed = new EmbedBuilder()
      .setColor(BLUE_ACCENT)
      .setDescription(
        [
          '## 🏆 LEADERBOARD BULANAN • CHAT',
          `📅 **${periode}**`,
          '---',
          '🥇 • *Belum ada peringkat*',
          '» 0 poin',
          '',
          '🥈 • *Belum ada peringkat*',
          '» 0 poin',
          '',
          '🥉 • *Belum ada peringkat*',
          '» 0 poin',
          '',
          '4️⃣ – 🔟 • *Menunggu akumulasi aktivitas bulan ini*',
          '---',
          '📊 0 peserta • 0 poin terkumpul',
          `🕒 Diperbarui <t:${timestampNow}:R>`,
          '» **2 poin** per pesan di channel general (maks. 200 poin/hari)',
        ].join('\n')
      );

    // 3. Embed Member Of The Month WIXGRAW
    const motmEmbed = new EmbedBuilder()
      .setColor(BLUE_ACCENT)
      .setDescription(
        [
          '## 👑 MEMBER OF THE MONTH — WIXGRAW',
          `📅 **${periode}**`,
          '---',
          'Selamat kepada seluruh pemenang. Terima kasih sudah menjaga server **WIXGRAW** tetap hidup sepanjang bulan ini.',
          '',
          '🎙️ **KATEGORI VOICE**',
          '🥇 • *Menunggu pemenang*',
          '🥈 • *Menunggu pemenang*',
          '🥉 • *Menunggu pemenang*',
          '',
          '💬 **KATEGORI CHAT**',
          '🥇 • *Menunggu pemenang*',
          '🥈 • *Menunggu pemenang*',
          '🥉 • *Menunggu pemenang*',
          '---',
          '🎖️ Role **@Member Of The Month** diberikan kepada tiga peringkat teratas pada setiap kategori.',
          '» Role akan direset dan berpindah ke pemenang berikutnya pada akhir bulan depan.',
        ].join('\n')
      )
      .setFooter({ text: 'WIXGRAW Community Leaderboard • #ForgeYourLegacy' });

    await interaction.reply({
      content: `Papan Leaderboard WIXGRAW (${periode}) berhasil dikirim!`,
      flags: 64,
    });

    await interaction.channel.send({
      embeds: [voiceEmbed, chatEmbed, motmEmbed],
    });
  },
};