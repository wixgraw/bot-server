const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
} = require('discord.js');

const BLUE_ACCENT = 0x2563eb;

function buildRoleInfoEmbeds() {
  const sections = [
    // 1. Header & Roles Staff
    [
      '# WIXGRAW — Role Hierarchy & Information',
      '*#ForgeYourLegacy*',
      '---',
      '## 🛡️ WIXGRAW — Roles Staff',
      '* **`@Ketua` — Founder / Owner Server WIXGRAW**',
      '  Pemegang wewenang tertinggi, penentu arah kebijakan utama, serta penanggung jawab penuh keberlangsungan server WIXGRAW.',
      '* **`@Admin` — Administrator WIXGRAW**',
      '  Membantu Ketua dalam pengelolaan server, mengawasi koordinasi kinerja tim staff, dan memastikan komunitas berjalan sesuai standar.',
      '* **`@Developer` — Technical Development**',
      '  Mengembangkan dan memelihara bot, website resmi, serta memastikan seluruh layanan teknis server berjalan optimal.',
      '* **`@Financial Officer` — Financial Management**',
      '  Mengelola pencatatan pemasukan/pengeluaran keuangan server serta memantau alokasi dana untuk event dan pengembangan komunitas.',
      '* **`@Moderator` — Community Moderator**',
      '  Menjaga ketertiban server, menangani laporan pelanggaran, serta memastikan seluruh member dapat berinteraksi dengan nyaman.',
      '* **`@Creative Team` — Creative & Branding**',
      '  Mengembangkan aset visual, desain, publikasi informasi, serta menjaga konsistensi identitas dan citra WIXGRAW.',
      '* **`@Event Organizer` — Event Management**',
      '  Merancang dan menyelenggarakan kegiatan maupun turnamen rutin untuk meningkatkan keaktifan komunitas.',
      '* **`@Developers Minecraft` — Minecraft Server Management**',
      '  Mengelola server Minecraft WIXGRAW, pengembangan map, konfigurasi teknis, serta pengalaman bermain komunitas.',
      '* **`@Host/MC` — Event Host**',
      '  Memandu jalannya acara agar terstruktur, interaktif, dan membangun komunikasi yang baik dengan peserta.',
      '* **`@WARDEN` — Probationary Staff**',
      '  Kandidat staff dalam masa uji coba (*trial*) yang membantu tugas gabungan Moderator, Event Organizer, dan Creative Team.',
    ].join('\n'),

    // 2. Donation Roles
    [
      '## 💎 WIXGRAW — Donation Roles',
      '* **`@Sultan` / `@Crazy Rich` / `@Socialite` — Donatur WIXGRAW**',
      '  **Requirement:** Melakukan donasi untuk mendukung perkembangan server WIXGRAW *(info lengkap di `#info-donation`)*.',
      '* **`@Sponsorship` — Sponsor Resmi WIXGRAW**',
      '  **Requirement:** Menjadi sponsor resmi yang mendukung event, hadiah turnamen, atau kebutuhan operasional komunitas.',
      '* **`@Jockie Holder` — Pemegang Bot Jockie Music**',
      '  **Requirement:** Melakukan donasi sewa akses kepemilikan bot Jockie Music premium di WIXGRAW *(info lengkap di `#order-jockie`)*.',
      '  **Benefit:** Hak penuh mengelola penggunaan bot Jockie Music premium yang disewa.',
    ].join('\n'),

    // 3. Supporter Roles
    [
      '## 🚀 WIXGRAW — Supporter Roles',
      '* **`@Wixgraw Booster` — Server Booster**',
      '  **Requirement:** Melakukan *Server Boost* pada server WIXGRAW *(aktif selama status boost berjalan)*.',
      '  **Benefit:** Akses Lounge Voice khusus, akses channel `#media`, `#fan-art`, `#meme`, serta hak memilih custom role booster.',
      '* **`@Veteran` — Sesepuh WIXGRAW**',
      '  **Requirement:** Memiliki role `@Active Member`, bergabung minimal **1 tahun**, dan memenuhi salah satu syarat: total voice minimal **1.000 jam** ATAU akumulasi **10.000+ pesan chat**.',
      '* **`@Fams` — Supporter Tingkat 3**',
      '  **Requirement:** Memiliki role `@Active Member`, `@Supporter`, `@Verified`, dan `@Satpam Wixgraw`; bergabung minimal **6 bulan**; konsisten menjaga kenyamanan server serta mendapat kepercayaan penuh dari jajaran Staff.',
      '* **`@Verified` — Supporter Tingkat 2**',
      '  **Requirement:** Memiliki role `@Active Member`, `@Supporter`, dan `@Satpam Wixgraw`; bergabung minimal **3 bulan**; aktif membantu member di text/voice channel serta dipercaya Staff.',
      '* **`@Supporter` — Supporter Tingkat 1**',
      '  **Requirement:** Memiliki role `@Active Member`, bergabung minimal **2 minggu**, memasang link `https://discord.gg/wixgraw` di bio profil utama selama **14 hari berturut-turut** (profil tidak boleh *private*), serta memasang **Server Tag WIXGRAW**.',
      '  **Benefit:** Akses Lounge Voice khusus dan status Supporter selama link & tag tetap terpasang.',
    ].join('\n'),

    // 4. Achievement Roles
    [
      '## 🏆 WIXGRAW — Achievement Roles',
      '* **`@Member Of The Month`**',
      '  **Requirement:** Penghargaan bulanan khusus peringkat **1, 2, dan 3** di leaderboard *(direset setiap bulan)*.',
      '  🎙️ **Kategori Voice:** 1 poin setiap 5 menit di voice channel (maks. 120 poin/hari).',
      '  📨 **Kategori Chat:** 2 poin setiap pesan di general chat (maks. 200 poin/hari).',
      '* **`@Grand Champion` — Pemenang Tournament**',
      '  **Requirement:** Berhasil meraih **Juara 1** dalam event atau turnamen resmi server WIXGRAW.',
      '* **`@Rising Star` — Penggemar Event/Tournament Aktif**',
      '  **Requirement:** Naik ke stage saat acara berlangsung, mengikuti minimal **3 event/turnamen resmi**, dan berpartisipasi aktif.',
      '* **`@Satpam Wixgraw` — Penjaga Ketertiban (Helper)**',
      '  **Requirement:** Memiliki role `@Active Member`, melaporkan minimal **5 pelanggaran valid** disertai bukti di `#report`, bersih dari pelanggaran dalam 1 bulan terakhir, dan lolos **voting pemilihan**.',
      '* **`@WIXGRAW . CO` — Tag Holder Server WIXGRAW**',
      '  **Requirement:** Memasang **Server Tag WIXGRAW** di profil utama *(terpasang dan terlepas otomatis mengikuti status tag)*.',
      '* **`@Couple Goals` — Apresiasi Pasangan di WIXGRAW**',
      '  **Requirement:** Voice berdua (`2/2`) selama **24 jam** tanpa member lain masuk (bot tidak dihitung), wajib berinteraksi aktif (bukan AFK), pasangan lawan jenis (wanita wajib memiliki role `@Real Woman`), dan masing-masing memiliki **1.000+ pesan chat**.',
    ].join('\n'),

    // 5. Event Roles
    [
      '## 🎉 WIXGRAW — Event Roles',
      '* **`@WIXGRAW 1st Anniversary`** — Role eksklusif yang hanya bisa didapatkan melalui perayaan ulang tahun ke-1 WIXGRAW.',
      '* **`@Beta Tester Minecraft WIXGRAW`** — Role eksklusif bagi peserta uji coba (*Beta Tester*) server Minecraft WIXGRAW.',
      '* **`@Talent Wixgraw`** — Diberikan kepada member yang berpartisipasi sebagai kontestan/peserta pada event resmi WIXGRAW.',
    ].join('\n'),

    // 6. Level Roles & Panduan Leveling
    [
      '## 📈 WIXGRAW — Level Roles',
      '* **`@Zenith` —〔 Level 5 – 12 〕:** *Use External Emoji*, *Use External Sticker*.',
      '* **`@Almighty` —〔 Level 13 – 22 〕:** Semua benefit Zenith + *Add Reactions*.',
      '* **`@Active Member` —〔 Level 15 〕:** Role tanda keaktifan yang menjadi syarat awal pengambilan role eksklusif WIXGRAW.',
      '* **`@Archangel` —〔 Level 23 – 34 〕:** Semua benefit Almighty + akses channel `#media`, `#fan-art`, dan `#meme`.',
      '* **`@Seraphim` —〔 Level 35 – 49 〕:** Semua benefit Archangel + *Use Soundboard* dan *Embed Links*.',
      '* **`@Fallen Angel` —〔 Level 50 – 76 〕:** Semua benefit Seraphim + *Bypass Slowmode* di `#general-chat`.',
      '* **`@Super Human` —〔 Level 77 – 98 〕:** Semua benefit Fallen Angel + *Change Nickname* untuk diri sendiri (dilarang menyamar sebagai member/staff lain).',
      '* **`@God Human` —〔 Level 99+ 〕:** Semua benefit Super Human + izin mention `@everyone`, `@here`, dan role *(dilarang abuse/spam berlebihan)*.',
      '---',
      '> **Panduan Sistem Leveling:**',
      '> • **Cara Naik Level:** Aktif berdiskusi di `#general-chat`, mengobrol di voice channel, atau bermain bot OwO.',
      '> • **Cek Level & Peringkat:** Ketik `/level` di `#level-up`. Top 10 member aktif diumumkan setiap bulan di `#leaderboard`.',
      '> • **Nonaktifkan XP:** Ambil role `@NO EXP` di `#select-roles` jika tidak ingin mengikuti sistem leveling.',
      '',
      '**WIXGRAW - #ForgeYourLegacy**',
    ].join('\n'),
  ];

  return sections.map((text) =>
    new EmbedBuilder().setColor(BLUE_ACCENT).setDescription(text)
  );
}

async function sendEmbedBatches(channel, embeds) {
  let batch = [];
  let charCount = 0;

  for (const embed of embeds) {
    const len = embed.data.description?.length || 0;
    if (batch.length >= 8 || charCount + len > 5000) {
      await channel.send({ embeds: batch });
      batch = [];
      charCount = 0;
    }
    batch.push(embed);
    charCount += len;
  }

  if (batch.length > 0) {
    await channel.send({ embeds: batch });
  }
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup-roleinfo')
    .setDescription('Kirim daftar lengkap Hirarki & Benefit Role WIXGRAW ke channel ini')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    await interaction.reply({
      content: 'Sedang mengirim informasi Hirarki Role WIXGRAW...',
      flags: 64,
    });

    const embeds = buildRoleInfoEmbeds();
    await sendEmbedBatches(interaction.channel, embeds);
  },
};