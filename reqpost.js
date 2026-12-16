const {
    SlashCommandBuilder,
    EmbedBuilder,
    PermissionFlagsBits,
} = require('discord.js');

const BLUE_ACCENT = 0x2563eb; // Garis tepi kiri berwarna biru

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setup-reqpost')
        .setDescription('Kirim pengumuman & ketentuan Request Post IG/TikTok WIXGRAW')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        const mainEmbed = new EmbedBuilder()
            .setColor(BLUE_ACCENT)
            .setDescription(
                [
                    '# 📲 REQUEST POST — WIXGRAW SOCIAL MEDIA',
                    '*#Sayur Asem Nikmat*',
                    '---',
                    'Punya klip mabar seru, momen lucu di voice, editan video, meme, atau karya keren lainnya? Sekarang semua member **WIXGRAW** bebas mengajukan konten untuk diposting di akun resmi **Instagram** dan **TikTok** WIXGRAW!',
                    '',
                    'www.instagram.com/wixgraw',
                    'www.tiktok.com/wixgraw',
                    '## 📌 Ketentuan Pengajuan Konten',
                    '* **Konten Bebas & Fleksibel:** Bisa berupa highlight game, klip lucu bareng member, *fan-art*, *quotes*, atau ide kreatif apa pun.',
                    '* **Kualitas Media:** Pastikan foto atau video jernih (tidak buram/pecah). Jika ukuran file terlalu besar untuk Discord, silakan unggah lewat **Google Drive** dan kirimkan link-nya.',
                    '* **Hak Kurasi & Jadwal Upload:** Seluruh pengajuan akan diperiksa dan diunggah langsung oleh Admin/Tim Kreatif WIXGRAW. Admin berhak menyesuaikan *caption*, audio, atau jadwal tayang agar tetap rapi.',
                    '* **Kredit Pembuat (Opsional):** Cantumkan username Instagram atau TikTok kamu di dalam tiket jika ingin di-tag saat postingan naik.',
                    '---',
                    '> **Cara Mengajukan:**',
                    '> Klik tombol **Request Post** di bawah pesan ini untuk membuka tiket khusus, lalu kirimkan file/link konten beserta detailnya. Admin akan segera memposting konten kamu!',
                ].join('\n')
            )
            .setFooter({ text: 'WIXGRAW Media & Branding • Instagram & TikTok' });

        await interaction.reply({
            content: 'Pengumuman Request Post WIXGRAW berhasil dikirim!',
            flags: 64,
        });

        await interaction.channel.send({
            embeds: [mainEmbed],
        });
    },
};