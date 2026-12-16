const fs = require('fs');
const path = require('path');
const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  GuildPremiumTier,
  Events,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  EmbedBuilder,
} = require('discord.js');

const BLUE_ACCENT = 0x2563eb;
const DATA_FILE = path.join(__dirname, 'custom-roles-data.json');

// Simpan draft konfigurasi sementara per user di memori
const studioDrafts = new Map();

// ==========================================
// Helper Penyimpanan Data Akses & Role User
// ==========================================
function loadData() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return { users: {} };
    }
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return { users: {} };
  }
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function hasCustomRoleAccess(member) {
  if (member.permissions.has(PermissionFlagsBits.Administrator)) return true;

  const accessRoleId = process.env.CUSTOM_ROLE_ACCESS_ROLE_ID;
  if (accessRoleId && member.roles.cache.has(accessRoleId)) return true;

  const db = loadData();
  const userRecord = db.users[member.id];
  if (!userRecord || !userRecord.active) return false;

  if (userRecord.expiresAt && Date.now() > userRecord.expiresAt) {
    userRecord.active = false;
    saveData(db);
    return false;
  }

  return true;
}

function buildStudioControlEmbed(user, draft) {
  return new EmbedBuilder()
    .setColor(draft.colorInt || BLUE_ACCENT)
    .setTitle('🎨 CUSTOM ROLE STUDIO — RUANG KONFIGURASI')
    .setDescription(
      [
        `Halo <@${user.id}>, silakan atur detail role pribadimu menggunakan tombol di bawah ini:`,
        '',
        `• **Nama Role:** ${draft.name ? `\`${draft.name}\`` : '*Belum diatur*'}`,
        `• **Warna (Hex):** ${draft.colorHex ? `\`${draft.colorHex}\`` : '`#2563EB` (Default)'}`,
        `• **Ikon Role:** ${draft.iconUrl ? '✅ Gambar siap dipasang' : '*Opsional (Kirim file PNG/JPG ≤ 256 KB di chat ini)*'}`,
        '',
        '> Jika sudah sesuai, tekan tombol **Terapkan Role** agar bot membuat dan memasangkannya ke profilmu.',
      ].join('\n')
    )
    .setFooter({ text: 'WIXGRAW Custom Role System' });
}

function buildStudioControlButtons() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('cr_set_name')
      .setLabel('Nama Role')
      .setEmoji('✏️')
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId('cr_set_color')
      .setLabel('Warna')
      .setEmoji('🎨')
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId('cr_apply_role')
      .setLabel('Terapkan Role')
      .setEmoji('✅')
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId('cr_close_studio')
      .setLabel('Tutup')
      .setStyle(ButtonStyle.Danger)
  );
}

// ==========================================
// 1. Perintah /setup-customrole (Panel Utama)
// ==========================================
const setupCustomRoleCommand = {
  data: new SlashCommandBuilder()
    .setName('setup-customrole')
    .setDescription('Kirim panel CUSTOM ROLE STUDIO ke channel ini')
    .addStringOption((option) =>
      option
        .setName('gambar_preview')
        .setDescription('URL gambar contoh profil custom role (opsional)')
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const previewUrl = interaction.options.getString('gambar_preview');

    // Susun isi Container (Discord Components V2)
    const containerChildren = [
      {
        type: 10, // Text Display
        content: [
          '# CUSTOM ROLE STUDIO',
          'Rancang role personal dengan nama, warna, dan ikon pilihanmu. Akses tersedia melalui tiket dari tim server.',
        ].join('\n'),
      },
    ];

    if (previewUrl && /^https?:\/\//i.test(previewUrl)) {
      containerChildren.push({
        type: 12, // Media Gallery
        items: [{ media: { url: previewUrl } }],
      });
    }

    containerChildren.push(
      {
        type: 14, // Separator (Garis Pemisah)
        divider: true,
        spacing: 1,
      },
      {
        type: 10,
        content: [
          '### Yang bisa kamu atur',
          '**Nama role** · Mendukung karakter Unicode dan variasi font.',
          '**Warna** · Solid, Gradient, atau Holographic sesuai dukungan server.',
          '**Ikon** · Unggah PNG/JPG hingga 256 KB.',
          '**Masa aktif** · 1 bulan atau permanen sesuai tiket.',
          '',
          'Role akan dibuat otomatis dan diberikan ke akun pemilik tiket.',
        ].join('\n'),
      },
      {
        type: 14, // Separator
        divider: true,
        spacing: 1,
      },
      {
        type: 9, // Section (Teks kiri + Tombol kanan)
        components: [
          {
            type: 10,
            content:
              '**Mulai personalisasi**\nTekan tombol di samping untuk membuka ruang konfigurasi pribadi.',
          },
        ],
        accessory: {
          type: 2, // Button
          style: 1, // Primary (Biru)
          label: 'Mulai',
          custom_id: 'cr_open_studio',
        },
      },
      {
        type: 10,
        content: '-# CUSTOM ROLE SYSTEM · PRIVATE TICKET',
      }
    );

    await interaction.reply({
      content: 'Panel CUSTOM ROLE STUDIO berhasil dikirim!',
      flags: 64,
    });

    await interaction.channel.send({
      flags: 32768, // MessageFlags.IsComponentsV2
      components: [
        {
          type: 17, // Container
          accent_color: BLUE_ACCENT,
          components: containerChildren,
        },
      ],
    });
  },

  // ==========================================
  // Listener Interaksi Tombol, Modal, & Upload Ikon
  // ==========================================
  init(client) {
    // 1. Deteksi upload file PNG/JPG untuk Ikon Role di dalam ruang studio
    client.on(Events.MessageCreate, async (message) => {
      try {
        if (!message.guild || message.author.bot) return;
        const draft = studioDrafts.get(message.author.id);
        if (!draft || draft.channelId !== message.channel.id) return;

        const attachment = message.attachments.first();
        if (!attachment) return;

        const validTypes = ['image/png', 'image/jpeg', 'image/jpg'];
        if (!validTypes.includes(attachment.contentType)) {
          await message.reply('⚠️ Format ikon harus berupa **PNG** atau **JPG**.');
          return;
        }

        if (attachment.size > 256 * 1024) {
          await message.reply('⚠️ Ukuran file maksimal **256 KB**. Silakan kompres terlebih dahulu.');
          return;
        }

        draft.iconUrl = attachment.url;
        studioDrafts.set(message.author.id, draft);

        await message.reply('✅ Gambar ikon berhasil disimpan! Klik **Terapkan Role** pada panel di atas untuk memasangnya.');
      } catch (err) {
        console.error('[CUSTOM-ROLE] Error upload ikon:', err);
      }
    });

    // 2. Handler Tombol & Modal
    client.on(Events.InteractionCreate, async (interaction) => {
      try {
        // A. Tombol "Mulai" di Panel Utama
        if (interaction.isButton() && interaction.customId === 'cr_open_studio') {
          if (!hasCustomRoleAccess(interaction.member)) {
            return interaction.reply({
              content:
                '🔒 Kamu belum memiliki akses **Custom Role**. Silakan buka tiket terlebih dahulu untuk mendapatkan akses dari tim server.',
              flags: 64,
            });
          }

          await interaction.deferReply({ flags: 64 });

          const db = loadData();
          const existingRoleId = db.users[interaction.user.id]?.roleId;
          const existingRole = existingRoleId
            ? await interaction.guild.roles.fetch(existingRoleId).catch(() => null)
            : null;

          // Buat Private Thread (atau fallback Private Channel jika server belum Boost Level 2)
          let studioChannel = null;
          try {
            studioChannel = await interaction.channel.threads.create({
              name: `studio-${interaction.user.username}`,
              type: ChannelType.PrivateThread,
              invitable: false,
            });
            await studioChannel.members.add(interaction.user.id);
          } catch {
            studioChannel = await interaction.guild.channels.create({
              name: `studio-${interaction.user.username}`,
              type: ChannelType.GuildText,
              parent: interaction.channel.parentId || null,
              permissionOverwrites: [
                {
                  id: interaction.guild.id,
                  deny: [PermissionFlagsBits.ViewChannel],
                },
                {
                  id: interaction.user.id,
                  allow: [
                    PermissionFlagsBits.ViewChannel,
                    PermissionFlagsBits.SendMessages,
                    PermissionFlagsBits.AttachFiles,
                  ],
                },
                {
                  id: client.user.id,
                  allow: [
                    PermissionFlagsBits.ViewChannel,
                    PermissionFlagsBits.SendMessages,
                    PermissionFlagsBits.ManageChannels,
                  ],
                },
              ],
            });
          }

          const draft = {
            channelId: studioChannel.id,
            name: existingRole ? existingRole.name : `${interaction.user.username}`,
            colorHex: existingRole ? existingRole.hexColor : '#2563EB',
            colorInt: existingRole ? existingRole.color : BLUE_ACCENT,
            iconUrl: null,
          };
          studioDrafts.set(interaction.user.id, draft);

          await studioChannel.send({
            content: `<@${interaction.user.id}>`,
            embeds: [buildStudioControlEmbed(interaction.user, draft)],
            components: [buildStudioControlButtons()],
          });

          return interaction.editReply({
            content: `✅ Ruang konfigurasi pribadimu telah dibuka: <#${studioChannel.id}>`,
          });
        }

        // B. Tombol "Nama Role" -> Munculkan Modal
        if (interaction.isButton() && interaction.customId === 'cr_set_name') {
          const draft = studioDrafts.get(interaction.user.id);
          if (!draft) {
            return interaction.reply({ content: 'Sesi studio tidak ditemukan, klik **Mulai** ulang.', flags: 64 });
          }

          const modal = new ModalBuilder()
            .setCustomId('cr_modal_name')
            .setTitle('Atur Nama Custom Role');

          const nameInput = new TextInputBuilder()
            .setCustomId('input_role_name')
            .setLabel('Nama Role (Mendukung Unicode & Font)')
            .setStyle(TextInputStyle.Short)
            .setMaxLength(50)
            .setValue(draft.name || '')
            .setRequired(true);

          modal.addComponents(new ActionRowBuilder().addComponents(nameInput));
          return interaction.showModal(modal);
        }

        // C. Tombol "Warna" -> Munculkan Modal Hex
        if (interaction.isButton() && interaction.customId === 'cr_set_color') {
          const draft = studioDrafts.get(interaction.user.id);
          if (!draft) {
            return interaction.reply({ content: 'Sesi studio tidak ditemukan, klik **Mulai** ulang.', flags: 64 });
          }

          const modal = new ModalBuilder()
            .setCustomId('cr_modal_color')
            .setTitle('Atur Warna Custom Role');

          const colorInput = new TextInputBuilder()
            .setCustomId('input_role_color')
            .setLabel('Kode Warna Hex (Contoh: #2563EB atau #FF4D6D)')
            .setStyle(TextInputStyle.Short)
            .setMinLength(6)
            .setMaxLength(7)
            .setValue(draft.colorHex || '#2563EB')
            .setRequired(true);

          modal.addComponents(new ActionRowBuilder().addComponents(colorInput));
          return interaction.showModal(modal);
        }

        // D. Submit Modal Nama Role
        if (interaction.isModalSubmit() && interaction.customId === 'cr_modal_name') {
          const draft = studioDrafts.get(interaction.user.id);
          if (!draft) return;

          draft.name = interaction.fields.getTextInputValue('input_role_name').trim();
          studioDrafts.set(interaction.user.id, draft);

          return interaction.update({
            embeds: [buildStudioControlEmbed(interaction.user, draft)],
            components: [buildStudioControlButtons()],
          });
        }

        // E. Submit Modal Warna
        if (interaction.isModalSubmit() && interaction.customId === 'cr_modal_color') {
          const draft = studioDrafts.get(interaction.user.id);
          if (!draft) return;

          let hex = interaction.fields.getTextInputValue('input_role_color').trim();
          if (!hex.startsWith('#')) hex = `#${hex}`;

          if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) {
            return interaction.reply({
              content: '⚠️ Format warna tidak valid. Gunakan kode Hex 6 digit seperti `#2563EB` atau `#FF5500`.',
              flags: 64,
            });
          }

          draft.colorHex = hex.toUpperCase();
          draft.colorInt = parseInt(hex.slice(1), 16);
          studioDrafts.set(interaction.user.id, draft);

          return interaction.update({
            embeds: [buildStudioControlEmbed(interaction.user, draft)],
            components: [buildStudioControlButtons()],
          });
        }

        // F. Tombol "Terapkan Role" -> Buat / Update Role & Berikan ke Member
        if (interaction.isButton() && interaction.customId === 'cr_apply_role') {
          const draft = studioDrafts.get(interaction.user.id);
          if (!draft) {
            return interaction.reply({ content: 'Sesi studio tidak ditemukan.', flags: 64 });
          }

          await interaction.deferReply({ flags: 64 });

          const db = loadData();
          const userData = db.users[interaction.user.id] || { active: true };
          let role = userData.roleId
            ? await interaction.guild.roles.fetch(userData.roleId).catch(() => null)
            : null;

          // Unduh ikon jika user mengunggah gambar dan server mendukung Role Icons (Boost Level 2+)
          let iconBuffer = undefined;
          let iconNote = '';
          if (draft.iconUrl) {
            if (interaction.guild.premiumTier >= GuildPremiumTier.Tier2) {
              const res = await fetch(draft.iconUrl);
              iconBuffer = Buffer.from(await res.arrayBuffer());
            } else {
              iconNote = '\n*(Catatan: Ikon role dilewati karena server belum mencapai Boost Level 2).*';
            }
          }

          // Hitung posisi role tepat di bawah anchor role (jika diset di .env)
          let targetPosition = undefined;
          if (process.env.CUSTOM_ROLE_ANCHOR_ID) {
            const anchorRole = await interaction.guild.roles
              .fetch(process.env.CUSTOM_ROLE_ANCHOR_ID)
              .catch(() => null);
            if (anchorRole && anchorRole.position > 1) {
              targetPosition = anchorRole.position - 1;
            }
          }

          if (role) {
            await role.edit({
              name: draft.name,
              color: draft.colorInt,
              ...(iconBuffer ? { icon: iconBuffer } : {}),
            });
          } else {
            role = await interaction.guild.roles.create({
              name: draft.name,
              color: draft.colorInt,
              ...(iconBuffer ? { icon: iconBuffer } : {}),
              ...(targetPosition ? { position: targetPosition } : {}),
              reason: `Custom Role Studio milik ${interaction.user.tag}`,
            });
          }

          await interaction.member.roles.add(role);

          db.users[interaction.user.id] = {
            ...userData,
            active: true,
            roleId: role.id,
          };
          saveData(db);

          return interaction.editReply({
            content: `✅ Berhasil! Custom role <@&${role.id}> telah dibuat dan dipasang ke profilmu.${iconNote}`,
          });
        }

        // G. Tombol "Tutup" -> Hapus Ruang Studio
        if (interaction.isButton() && interaction.customId === 'cr_close_studio') {
          studioDrafts.delete(interaction.user.id);
          await interaction.reply({ content: 'Menutup ruang konfigurasi pribadi...' });
          setTimeout(() => {
            interaction.channel.delete().catch(() => null);
          }, 2000);
        }
      } catch (err) {
        console.error('[CUSTOM-ROLE] Error interaksi:', err);
        if (!interaction.replied && !interaction.deferred) {
          await interaction.reply({
            content: '⚠️ Terjadi kesalahan. Pastikan role bot berada di posisi atas dan memiliki izin **Manage Roles**.',
            flags: 64,
          });
        }
      }
    });
  },
};

// ==========================================
// 2. Perintah Admin /customrole-akses (Berikan Akses Tiket)
// ==========================================
const grantCustomRoleCommand = {
  data: new SlashCommandBuilder()
    .setName('customrole-akses')
    .setDescription('Berikan atau cabut akses Custom Role Studio untuk member dari tiket')
    .addUserOption((option) =>
      option.setName('member').setDescription('Member yang diberi akses').setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName('durasi')
        .setDescription('Masa aktif akses custom role')
        .setRequired(true)
        .addChoices(
          { name: 'Permanen', value: 'permanent' },
          { name: '1 Bulan (30 Hari)', value: '30d' },
          { name: 'Cabut Akses & Hapus Role', value: 'revoke' }
        )
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const targetUser = interaction.options.getUser('member');
    const durasi = interaction.options.getString('durasi');
    const db = loadData();

    if (durasi === 'revoke') {
      const oldRoleId = db.users[targetUser.id]?.roleId;
      if (oldRoleId) {
        const oldRole = await interaction.guild.roles.fetch(oldRoleId).catch(() => null);
        if (oldRole) await oldRole.delete('Akses Custom Role dicabut').catch(() => null);
      }
      delete db.users[targetUser.id];
      saveData(db);

      return interaction.reply({
        content: `🗑️ Akses dan custom role milik <@${targetUser.id}> telah dihapus.`,
        flags: 64,
      });
    }

    const expiresAt = durasi === '30d' ? Date.now() + 30 * 24 * 60 * 60 * 1000 : null;
    db.users[targetUser.id] = {
      ...(db.users[targetUser.id] || {}),
      active: true,
      expiresAt,
    };
    saveData(db);

    const labelDurasi = durasi === '30d' ? '1 Bulan (30 Hari)' : 'Permanen';
    return interaction.reply({
      content: `✅ Akses **Custom Role Studio** (${labelDurasi}) berhasil diberikan kepada <@${targetUser.id}>! Member kini dapat menekan tombol **Mulai**.`,
      flags: 64,
    });
  },
};

module.exports = [setupCustomRoleCommand, grantCustomRoleCommand];