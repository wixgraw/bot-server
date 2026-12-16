const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
} = require('discord.js');

const BLUE_ACCENT = 0x2563eb; // Garis tepi kiri berwarna biru

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup-verifylogs')
    .setDescription('Kirim kartu header Verification Logs WIXGRAW ke channel ini')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const headerEmbed = new EmbedBuilder()
      .setColor(BLUE_ACCENT)
      .setDescription(
        [
          '# 🛡️ WIXGRAW — VERIFICATION LOGS',
          '*#ForgeYourLegacy*',
          '---',
          'Channel ini mencatat secara otomatis setiap member yang telah menyelesaikan verifikasi dan resmi bergabung di komunitas **WIXGRAW**.',
        ].join('\n')
      )
      .setFooter({ text: 'WIXGRAW Security Logs' });

    await interaction.reply({
      content: 'Panel header Verification Logs berhasil dikirim!',
      flags: 64,
    });

    await interaction.channel.send({ embeds: [headerEmbed] });
  },
};