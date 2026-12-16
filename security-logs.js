const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  Events,
} = require('discord.js');

const BLUE_ACCENT = 0x2563eb; // Garis tepi kiri berwarna biru
const userMessageMap = new Map();

// Pengaturan Anti-Spam (5 pesan dalam 5 detik)
const SPAM_LIMIT = 5;
const SPAM_WINDOW_MS = 5000;

// Daftar domain resmi agar tidak pernah salah blokir
const SAFE_DOMAINS = [
  'discord.com',
  'discord.gg',
  'discordapp.com',
  'youtube.com',
  'youtu.be',
  'instagram.com',
  'tiktok.com',
  'x.com',
  'twitter.com',
  'facebook.com',
  'google.com',
  'drive.google.com',
  'github.com',
  'spotify.com',
  'roblox.com',
  'steampowered.com',
  'steamcommunity.com',
];

// Pola domain tiruan & link phishing umum di Discord
const PHISHING_PATTERNS = [
  /d[il1]sc[o0]rd/i, // dlscord, disc0rd, dll
  /discrod|disocrd|discorcl|dlscrod/i,
  /discord[-_.]?(nitro|gift|app|airdrop|promo|verify)/i,
  /stearn/i,
  /steamcommunlty/i,
  /st[e3][a@]m(commun[il1]ty|powered)[-_.]?(gift|promo|free)/i,
  /(free|claim|gift)[-_.]?(nitro|robux|steam)/i,
];

const SCAM_TEXT_REGEX =
  /(free\s*nitro|nitro\s*gift|claim\s*(your\s*)?nitro|steam\s*gift|free\s*robux|airdrop\s*nitro)/i;

function isPhishingMessage(content) {
  const urls = content.match(/https?:\/\/[^\s<>]+/gi);
  if (!urls) return false;

  for (const rawUrl of urls) {
    try {
      const hostname = new URL(rawUrl).hostname
        .toLowerCase()
        .replace(/^www\./, '');

      // Lewati jika domain termasuk situs resmi/aman
      const isSafe = SAFE_DOMAINS.some(
        (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
      );
      if (isSafe) continue;

      // Deteksi domain palsu / typosquatting
      if (
        PHISHING_PATTERNS.some(
          (pattern) => pattern.test(hostname) || pattern.test(rawUrl)
        )
      ) {
        return true;
      }

      // Deteksi link tidak dikenal yang disertai teks jebakan scam
      if (SCAM_TEXT_REGEX.test(content)) {
        return true;
      }
    } catch {
      continue;
    }
  }

  return false;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup-securitylogs')
    .setDescription('Kirim kartu header Security Logs WIXGRAW ke channel ini')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const headerEmbed = new EmbedBuilder()
      .setColor(BLUE_ACCENT)
      .setDescription(
        [
          '# 🛡️ WIXGRAW SECURITY LOGS',
          '---',
          'Channel ini mencatat secara otomatis aktivitas **spam** dan tautan **phishing** yang terdeteksi di server **WIXGRAW**.',
          '',
          '## 🔒 Sistem Proteksi Aktif',
        ].join('\n')
      )
      .setFooter({ text: 'WIXGRAW Security System' });

    await interaction.reply({
      content: 'Panel header Security Logs berhasil dikirim!',
      flags: 64,
    });

    await interaction.channel.send({ embeds: [headerEmbed] });
  },

  init(client) {
    client.on(Events.MessageCreate, async (message) => {
      try {
        if (!message.guild || message.author.bot) return;
        if (message.member?.permissions.has(PermissionFlagsBits.ManageMessages)) return;

        let violationReason = null;
        let timeoutMs = 60 * 1000; // Default timeout 1 menit

        // 1. Cek Link Phishing / Scam
        if (isPhishingMessage(message.content)) {
          violationReason = 'Tautan Phishing / Scam Terdeteksi';
          timeoutMs = 5 * 60 * 1000; // Timeout 5 menit untuk link phishing
        }

        // 2. Cek Spam Chat (5 pesan dalam 5 detik)
        if (!violationReason) {
          const now = Date.now();
          const key = `${message.guild.id}-${message.author.id}`;
          const timestamps = userMessageMap.get(key) || [];
          const recent = timestamps.filter((t) => now - t < SPAM_WINDOW_MS);
          recent.push(now);
          userMessageMap.set(key, recent);

          if (recent.length >= SPAM_LIMIT) {
            violationReason = `Spam Chat (${SPAM_LIMIT} pesan dalam ${SPAM_WINDOW_MS / 1000} detik)`;
            userMessageMap.delete(key);
          }
        }

        if (!violationReason) return;

        // Hapus pesan pelanggaran
        await message.delete().catch(() => null);

        const warnMsg = await message.channel
          .send({
            content: `🛡️ <@${message.author.id}>, pesan dihapus otomatis oleh keamanan **WIXGRAW** (**${violationReason}**).`,
          })
          .catch(() => null);

        if (warnMsg) {
          setTimeout(() => warnMsg.delete().catch(() => null), 5000);
        }

        // Beri timeout sementara
        let actionTaken = 'Pesan Dihapus';
        if (message.member?.moderatable) {
          const menit = timeoutMs / 60000;
          await message.member
            .timeout(timeoutMs, `WIXGRAW Security: ${violationReason}`)
            .then(() => {
              actionTaken = `Pesan Dihapus + Timeout ${menit} Menit`;
            })
            .catch(() => null);
        }

        const logChannelId = process.env.SECURITY_LOG_CHANNEL_ID;
        if (!logChannelId) return;

        const logChannel = await message.guild.channels
          .fetch(logChannelId)
          .catch(() => null);
        if (!logChannel) return;

        const cleanContent = message.content
          ? message.content.slice(0, 300)
          : '*[Lampiran / Media]*';

        const alertEmbed = new EmbedBuilder()
          .setColor(BLUE_ACCENT)
          .setTitle('🚨 Peringatan Keamanan — WIXGRAW')
          .setThumbnail(message.author.displayAvatarURL({ size: 128 }))
          .setDescription(
            [
              `• **User:** <@${message.author.id}>`,
              `• **Channel:** <#${message.channel.id}>`,
              `• **Deteksi:** **${violationReason}**`,
              `• **Tindakan:** ${actionTaken}`,
              `• **Isi Pesan:**`,
              `\`\`\`text\n${cleanContent}\n\`\`\``,
            ].join('\n')
          )
          .setFooter({ text: 'WIXGRAW Security System • #ForgeYourLegacy' })
          .setTimestamp();

        await logChannel.send({ embeds: [alertEmbed] });
      } catch (err) {
        console.error('[SECURITY-LOGS] Error:', err);
      }
    });
  },
};