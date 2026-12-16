const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
} = require('discord.js');

const BLUE_ACCENT = 0x2563eb; // Garis tepi kiri berwarna biru

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup-rules')
    .setDescription('Kirim panel Rules & Guidelines WIXGRAW ke channel ini')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const rulesEmbed = new EmbedBuilder()
      .setColor(BLUE_ACCENT)
      .setDescription(
        [
          '# 📜 WIXGRAW RULES & GUIDELINES',
          '---',
          '**1.** Respect is a must.',
          '**2.** Be kind to everyone.',
          '**3.** No unnecessary drama.',
          '**4.** Respect personal boundaries.',
          '**5.** Keep private things private.',
          '**6.** No discrimination or bullying.',
          '**7.** Think before speaking.',
          '**8.** Make this group a safe and fun place.',
          '---',
          '> **Good attitude, good communication, good friendship.**',
        ].join('\n')
      )
      .setFooter({ text: 'WIXGRAW Community' });

    await interaction.reply({
      content: 'Panel Rules & Guidelines WIXGRAW berhasil dikirim!',
      flags: 64,
    });

    await interaction.channel.send({
      embeds: [rulesEmbed],
    });
  },
};