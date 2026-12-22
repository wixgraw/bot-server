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

  // 1. Cocok persis (abaikan huruf besar/kecil)
  const exact = items.find((item) => item.name.toLowerCase() === lower);
  if (exact) return exact;

  // 2. Cocok setelah buang simbol/spasi/emoji
  const normExact = items.find((item) => normalizeName(item.name) === norm);
  if (normExact) return normExact;

  // 3. Cocok sebagian (pilih nama paling pendek agar akurat)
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
  const otherChannels = [...guild.channels.cache.values()].filter(
    (ch) =>
      ch.type !== ChannelType.GuildCategory &&
      !textChannels.includes(ch)
  );

  const missingRoles = new Set();
  const missingChannels = new Set();

  function r(roleName) {
    const found = findBestMatch(allRoles, roleName);
    if (!found) {
      missingRoles.add(roleName);
      return `@${roleName}`;
    }
    return `<@&${found.id}>`;
  }

  function c(channelName) {
    const found =
      findBestMatch(textChannels, channelName) ||
      findBestMatch(otherChannels, channelName);
    if (!found) {
      missingChannels.add(channelName);
      return `#${channelName}`;
    }
    return `<#${found.id}>`;
  }

  return { r, c, missingRoles, missingChannels };
}

function buildRoleInfoEmbeds(r, c) {
  const cards = [
    {
      title: 'Role Hierarchy & Information',
      description:
        'Daftar lengkap hirarki, syarat, dan benefit role di server **WIXGRAW**.',
    },
    {
      title: '🛡️ Roles Staff',
      description: [
        `${r('Sole Proprietor')} **(Founder / Owner)**`,
        'Pemegang wewenang tertinggi, penentu arah kebijakan utama, serta penanggung jawab penuh keberlangsungan server WIXGRAW.',
        '',
        `${r('Admin')} **(Administrator)**`,
        'Membantu Ketua dalam pengelolaan server, mengawasi koordinasi kinerja tim staff, dan memastikan komunitas berjalan sesuai standar.',
        '',
        `${r('Developer')} **(Technical Development)**`,
        'Mengembangkan dan memelihara bot, website resmi, serta memastikan seluruh layanan teknis server berjalan optimal.',
        '',
        `${r('Financial Officer')} **(Financial Management)**`,
        'Mengelola pencatatan pemasukan dan pengeluaran keuangan server serta memantau alokasi dana untuk event dan pengembangan komunitas.',
        '',
        `${r('Moderator')} **(Community Moderator)**`,
        'Menjaga ketertiban server, menangani laporan pelanggaran, serta memastikan seluruh member dapat berinteraksi dengan nyaman.',
        '',
        `${r('Creative Team')} **(Creative & Branding)**`,
        'Mengembangkan aset visual, desain, publikasi informasi, serta menjaga konsistensi identitas dan citra WIXGRAW.',
        '',
        `${r('Event Organizer')} **(Event Management)**`,
        'Merancang dan menyelenggarakan kegiatan maupun turnamen rutin untuk meningkatkan keaktifan komunitas.',
        '',
        `${r('Games Developers')} **(Game Server Management)**`,
        'Mengelola server game WIXGRAW, pengembangan, konfigurasi teknis, serta pengalaman bermain komunitas.',
        '',
        `${r('Host/MC')} **(Event Host)**`,
        'Memandu jalannya acara agar terstruktur, interaktif, dan membangun komunikasi yang baik dengan peserta.',
        '',
        `${r('WARDEN')} **(Probationary Staff)**`,
        'Kandidat staff dalam masa uji coba (*trial*) yang membantu tugas gabungan Moderator, Event Organizer, dan Creative Team.',
        '',
        `${r('Staff Boys')} **(Tim Operasional)**`,
        `Mengelola operasional harian server mulai dari moderasi, tiket, keamanan, hingga event, serta membantu alur verifikasi perempuan dengan mengarahkan peserta ke ${r('Staff Girls')} tanpa menangani sesi pribadinya.`,
        '',
        `${r('Staff Girls')} **(Tim Operasional & Verifikasi Perempuan)**`,
        `Mengelola operasional harian server mulai dari moderasi, tiket, hingga event, serta menangani langsung proses verifikasi member perempuan untuk role ${r('Real Woman')} dengan menjaga privasi.`,
      ].join('\n'),
    },
    {
      title: '💎 Donation Roles',
      description: [
        `${r('Sultan')} / ${r('Crazy Rich')} / ${r('Socialite')} **(Donatur WIXGRAW)**`,
        `**Syarat:** Melakukan donasi untuk mendukung perkembangan server WIXGRAW (info lengkap di ${c('info-donation')}).`,
        '',
        `${r('Sponsorship')} **(Sponsor Resmi)**`,
        '**Syarat:** Menjadi sponsor resmi yang mendukung event, hadiah turnamen, atau kebutuhan operasional komunitas.',
        '',
        `${r('Jockie Holder')} **(Pemegang Bot Jockie Music)**`,
        `**Syarat:** Melakukan donasi sewa akses kepemilikan bot Jockie Music premium di WIXGRAW (info lengkap di ${c('order-jockie')}).`,
        '**Benefit:** Hak penuh mengelola penggunaan bot Jockie Music premium yang disewa.',
      ].join('\n'),
    },
    {
      title: '🚀 Supporter Roles',
      description: [
        `${r('Wixgraw Booster')} **(Server Booster)**`,
        '**Syarat:** Melakukan *Server Boost* pada server WIXGRAW (aktif selama status boost berjalan).',
        `**Benefit:** Akses Lounge Voice khusus, akses channel ${c('media')}, ${c('fan-art')}, ${c('meme')}, serta hak memilih custom role booster.`,
        '',
        `${r('Veteran')} **(Sesepuh WIXGRAW)**`,
        `**Syarat:** Memiliki role ${r('Active Member')}, bergabung minimal **1 tahun**, dan memenuhi salah satu syarat: total voice minimal **1.000 jam** atau akumulasi **10.000+ pesan chat**.`,
        '',
        `${r('Fams')} **(Supporter Tingkat 3)**`,
        `**Syarat:** Memiliki role ${r('Active Member')}, ${r('Supporter')}, ${r('Verified')}, dan ${r('Satpam Wixgraw')}; bergabung minimal **6 bulan**; konsisten menjaga kenyamanan server serta mendapat kepercayaan penuh dari jajaran Staff.`,
        '',
        `${r('Verified')} **(Supporter Tingkat 2)**`,
        `**Syarat:** Memiliki role ${r('Active Member')}, ${r('Supporter')}, dan ${r('Satpam Wixgraw')}; bergabung minimal **3 bulan**; aktif membantu member di text/voice channel serta dipercaya Staff.`,
        '',
        `${r('Supporter')} **(Supporter Tingkat 1)**`,
        `**Syarat:** Memiliki role ${r('Active Member')}, bergabung minimal **2 minggu**, memasang link https://discord.gg/wixgraw di bio profil utama selama **14 hari berturut-turut** (profil tidak boleh *private*), serta memasang **Server Tag WIXGRAW**.`,
        '**Benefit:** Akses Lounge Voice khusus dan status Supporter selama link dan tag tetap terpasang.',
      ].join('\n'),
    },
    {
      title: '🏆 Achievement Roles',
      description: [
        `${r('Member Of The Month')}`,
        '**Syarat:** Penghargaan bulanan khusus peringkat **1, 2, dan 3** di leaderboard (direset setiap bulan).',
        '🎙️ **Kategori Voice:** 1 poin setiap 5 menit di voice channel (maks. 120 poin/hari).',
        '📨 **Kategori Chat:** 2 poin setiap pesan di general chat (maks. 200 poin/hari).',
        '',
        `${r('Grand Champion')} **(Pemenang Tournament)**`,
        '**Syarat:** Berhasil meraih **Juara 1** dalam event atau turnamen resmi server WIXGRAW.',
        '',
        `${r('Rising Star')} **(Penggemar Event/Tournament Aktif)**`,
        '**Syarat:** Naik ke stage saat acara berlangsung, mengikuti minimal **3 event/turnamen resmi**, dan berpartisipasi aktif.',
        '',
        `${r('Satpam Wixgraw')} **(Penjaga Ketertiban / Helper)**`,
        `**Syarat:** Memiliki role ${r('Active Member')}, melaporkan minimal **5 pelanggaran valid** disertai bukti di ${c('report')}, bersih dari pelanggaran dalam 1 bulan terakhir, dan lolos **voting pemilihan**.`,
        '',
        `${r('WIXGRAW . CO')} **(Tag Holder Server WIXGRAW)**`,
        '**Syarat:** Memasang **Server Tag WIXGRAW** di profil utama (terpasang dan terlepas otomatis mengikuti status tag).',
        '',
        `${r('Couple Goals')} **(Apresiasi Pasangan)**`,
        `**Syarat:** Voice berdua (\`2/2\`) selama **24 jam** tanpa member lain masuk (bot tidak dihitung), wajib berinteraksi aktif (bukan AFK), pasangan lawan jenis (wanita wajib memiliki role ${r('Real Woman')}), dan masing-masing memiliki **1.000+ pesan chat**.`,
      ].join('\n'),
    },
    {
      title: '🎉 Event Roles',
      description: [
        `${r('WIXGRAW 1st Anniversary')}`,
        'Role eksklusif yang hanya bisa didapatkan melalui perayaan ulang tahun ke-1 WIXGRAW.',
        '',
        `${r('Beta Tester Game')}`,
        'Role eksklusif bagi peserta uji coba (*Beta Tester*) server game.',
        '',
        `${r('Talent Wixgraw')}`,
        'Diberikan kepada member yang berpartisipasi sebagai kontestan/peserta pada event resmi WIXGRAW.',
      ].join('\n'),
    },
    {
      title: '📈 Level Roles',
      description: [
        `${r('Zenith')} \`Level 5-12\``,
        'Use External Emoji, Use External Sticker.',
        '',
        `${r('Almighty')} \`Level 13-22\``,
        'Semua benefit Zenith + Add Reactions.',
        '',
        `${r('Active Member')} \`Level 15\``,
        'Role tanda keaktifan yang menjadi syarat awal pengambilan role eksklusif WIXGRAW.',
        '',
        `${r('Archangel')} \`Level 23-34\``,
        `Semua benefit Almighty + akses channel ${c('media')}, ${c('fan-art')}, dan ${c('meme')}.`,
        '',
        `${r('Seraphim')} \`Level 35-49\``,
        'Semua benefit Archangel + Use Soundboard dan Embed Links.',
        '',
        `${r('Fallen Angel')} \`Level 50-76\``,
        `Semua benefit Seraphim + Bypass Slowmode di ${c('general-chat')}.`,
        '',
        `${r('Super Human')} \`Level 77-98\``,
        'Semua benefit Fallen Angel + Change Nickname untuk diri sendiri (dilarang menyamar sebagai member/staff lain).',
        '',
        `${r('God Human')} \`Level 99+\``,
        'Semua benefit Super Human + izin mention `@everyone`, `@here`, dan role (dilarang abuse/spam berlebihan).',
        '',
        '**Panduan Sistem Leveling**',
        `• **Cara Naik Level:** Aktif berdiskusi di ${c('general-chat')}, mengobrol di voice channel, atau bermain bot OwO.`,
        `• **Cek Level & Peringkat:** Ketik \`/level\` di ${c('level-up')}. Top 10 member aktif diumumkan setiap bulan di ${c('leaderboard')}.`,
      ].join('\n'),
      footer: 'WIXGRAW Community',
    },
  ];

  return cards.map((card) => {
    const embed = new EmbedBuilder()
      .setColor(BLUE_ACCENT)
      .setTitle(card.title)
      .setDescription(card.description);

    if (card.footer) {
      embed.setFooter({ text: card.footer });
    }

    return embed;
  });
}

async function sendEmbedBatches(channel, embeds) {
  let batch = [];
  let charCount = 0;

  for (const embed of embeds) {
    const len =
      (embed.data.title?.length || 0) +
      (embed.data.description?.length || 0) +
      (embed.data.footer?.text?.length || 0);

    if (batch.length >= 8 || charCount + len > 5000) {
      await channel.send({
        embeds: batch,
        allowedMentions: { parse: [] },
      });
      batch = [];
      charCount = 0;
    }

    batch.push(embed);
    charCount += len;
  }

  if (batch.length > 0) {
    await channel.send({
      embeds: batch,
      allowedMentions: { parse: [] },
    });
  }
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup-roleinfo')
    .setDescription('Kirim daftar lengkap Hirarki & Benefit Role WIXGRAW ke channel ini')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    await interaction.deferReply({ flags: 64 });

    // Ambil data role & channel terbaru dari server agar tag selalu akurat
    await interaction.guild.roles.fetch();
    await interaction.guild.channels.fetch();

    const { r, c, missingRoles, missingChannels } = createTagResolvers(
      interaction.guild
    );
    const embeds = buildRoleInfoEmbeds(r, c);
    await sendEmbedBatches(interaction.channel, embeds);

    const warnings = [];
    if (missingRoles.size > 0) {
      warnings.push(`• Role belum ketemu: ${[...missingRoles].join(', ')}`);
    }
    if (missingChannels.size > 0) {
      warnings.push(
        `• Channel belum ketemu: ${[...missingChannels].join(', ')}`
      );
    }

    if (warnings.length > 0) {
      console.warn('[ROLEINFO] Ada tag yang belum cocok:\n' + warnings.join('\n'));
      await interaction.editReply({
        content: `Informasi role terkirim, tapi beberapa nama belum ketemu otomatis di server:\n${warnings.join('\n')}`,
      });
    } else {
      await interaction.editReply({
        content:
          'Semua informasi Hirarki Role WIXGRAW berhasil dikirim dengan tag role dan channel aktif.',
      });
    }
  },
};