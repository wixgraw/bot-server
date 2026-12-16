const BLUE_ACCENT = 0x2563eb;

// ==========================================
// 1. Verifikasi Keamanan Request dari Discord
// ==========================================
function hexToUint8Array(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes;
}

async function verifyDiscordRequest(request, publicKeyHex) {
  const signature = request.headers.get('X-Signature-Ed25519');
  const timestamp = request.headers.get('X-Signature-Timestamp');
  const body = await request.text();

  if (!signature || !timestamp || !publicKeyHex) {
    return { isValid: false, body };
  }

  try {
    const key = await crypto.subtle.importKey(
      'raw',
      hexToUint8Array(publicKeyHex),
      { name: 'Ed25519' },
      false,
      ['verify']
    );
    const isValid = await crypto.subtle.verify(
      'Ed25519',
      key,
      hexToUint8Array(signature),
      new TextEncoder().encode(timestamp + body)
    );
    return { isValid, body };
  } catch {
    return { isValid: false, body };
  }
}

async function discordApi(env, endpoint, method = 'GET', payload = null) {
  const res = await fetch(`https://discord.com/api/v10${endpoint}`, {
    method,
    headers: {
      Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
      'Content-Type': 'application/json',
    },
    ...(payload ? { body: JSON.stringify(payload) } : {}),
  });
  const text = await res.text();
  return {
    ok: res.ok,
    status: res.status,
    data: text ? JSON.parse(text) : null,
  };
}

// ==========================================
// 2. Helper Tampilan & State Studio
// ==========================================
function buildStudioEmbed(userId, state) {
  return {
    color: state.colorInt,
    title: '🎨 CUSTOM ROLE STUDIO — RUANG KONFIGURASI',
    description: [
      `Halo <@${userId}>, atur detail role pribadimu melalui tombol di bawah ini:`,
      '',
      `• **Nama Role:** \`${state.name}\``,
      `• **Warna (Hex):** \`${state.colorHex}\``,
      `• **ID Role:** \`${state.roleId || 'Belum dibuat'}\``,
      '',
      '> Tekan **Terapkan Role** untuk membuat dan memasang role ke profilmu.',
    ].join('\n'),
    footer: { text: 'WIXGRAW Custom Role System • 24/7 Cloud' },
  };
}

function buildStudioButtons() {
  return [
    {
      type: 1,
      components: [
        { type: 2, style: 2, custom_id: 'cr_name', label: 'Nama Role', emoji: { name: '✏️' } },
        { type: 2, style: 2, custom_id: 'cr_color', label: 'Warna', emoji: { name: '🎨' } },
        { type: 2, style: 1, custom_id: 'cr_apply', label: 'Terapkan Role', emoji: { name: '✅' } },
        { type: 2, style: 4, custom_id: 'cr_close', label: 'Tutup' },
      ],
    },
  ];
}

function parseStudioState(embed, fallbackName) {
  const desc = embed?.description || '';
  const nameMatch = desc.match(/• \*\*Nama Role:\*\* `([^`]+)`/);
  const colorMatch = desc.match(/• \*\*Warna \(Hex\):\*\* `(#[0-9A-Fa-f]{6})`/);
  const roleIdMatch = desc.match(/• \*\*ID Role:\*\* `(\d+)`/);

  const name = nameMatch ? nameMatch[1] : fallbackName;
  const colorHex = colorMatch ? colorMatch[1].toUpperCase() : '#2563EB';
  const colorInt = parseInt(colorHex.slice(1), 16);
  const roleId = roleIdMatch ? roleIdMatch[1] : null;

  return { name, colorHex, colorInt, roleId };
}

function hasAccess(member, env) {
  if (!member) return false;
  const isAdmin = (BigInt(member.permissions || '0') & 0x8n) === 0x8n;
  if (isAdmin) return true;
  if (env.CUSTOM_ROLE_ACCESS_ROLE_ID && member.roles?.includes(env.CUSTOM_ROLE_ACCESS_ROLE_ID)) {
    return true;
  }
  return false;
}

// ==========================================
// 3. Handler Utama Cloudflare Worker
// ==========================================
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Buka https://nama-worker.workers.dev/register sekali di browser untuk daftar perintah
    if (request.method === 'GET' && url.pathname === '/register') {
      const commands = [
        {
          name: 'setup-customrole',
          description: 'Kirim panel CUSTOM ROLE STUDIO ke channel ini',
          default_member_permissions: '8',
          options: [
            {
              name: 'gambar_preview',
              description: 'URL gambar contoh profil custom role (opsional)',
              type: 3,
              required: false,
            },
          ],
        },
        {
          name: 'customrole-akses',
          description: 'Berikan atau cabut role akses Custom Role Studio',
          default_member_permissions: '8',
          options: [
            { name: 'member', description: 'Member tujuan', type: 6, required: true },
            {
              name: 'aksi',
              description: 'Pilih tindakan',
              type: 3,
              required: true,
              choices: [
                { name: 'Berikan Akses', value: 'grant' },
                { name: 'Cabut Akses', value: 'revoke' },
              ],
            },
          ],
        },
      ];

      const reg = await discordApi(
        env,
        `/applications/${env.DISCORD_APP_ID}/guilds/${env.GUILD_ID}/commands`,
        'PUT',
        commands
      );
      return new Response(
        reg.ok
          ? 'Berhasil mendaftarkan perintah /setup-customrole dan /customrole-akses!'
          : `Gagal: ${JSON.stringify(reg.data)}`,
        { status: reg.status }
      );
    }

    if (request.method !== 'POST') {
      return new Response('WIXGRAW Custom Role Studio Worker Aktif 24/7', { status: 200 });
    }

    const { isValid, body } = await verifyDiscordRequest(request, env.DISCORD_PUBLIC_KEY);
    if (!isValid) {
      return new Response('Invalid request signature', { status: 401 });
    }

    const interaction = JSON.parse(body);

    // PING Verifikasi dari Discord Developer Portal
    if (interaction.type === 1) {
      return Response.json({ type: 1 });
    }

    const user = interaction.member?.user || interaction.user;

    // A. Slash Commands
    if (interaction.type === 2) {
      if (interaction.data.name === 'setup-customrole') {
        const previewUrl = interaction.data.options?.find(
          (o) => o.name === 'gambar_preview'
        )?.value;

        const containerChildren = [
          {
            type: 10,
            content: [
              '# CUSTOM ROLE STUDIO',
              'Rancang role personal dengan nama, warna, dan ikon pilihanmu. Akses tersedia melalui tiket dari tim server.',
            ].join('\n'),
          },
        ];

        if (previewUrl && /^https?:\/\//i.test(previewUrl)) {
          containerChildren.push({
            type: 12,
            items: [{ media: { url: previewUrl } }],
          });
        }

        containerChildren.push(
          { type: 14, divider: true, spacing: 1 },
          {
            type: 10,
            content: [
              '### Yang bisa kamu atur',
              '**Nama role** · Mendukung karakter Unicode dan variasi font.',
              '**Warna** · Solid, Gradient, atau Holographic sesuai dukungan server.',
              '**Ikon** · Unggah PNG/JPG hingga 256 KB (khusus server Boost Level 2).',
              '**Masa aktif** · 1 bulan atau permanen sesuai tiket.',
              '',
              'Role akan dibuat otomatis dan diberikan ke akun pemilik tiket.',
            ].join('\n'),
          },
          { type: 14, divider: true, spacing: 1 },
          {
            type: 9,
            components: [
              {
                type: 10,
                content:
                  '**Mulai personalisasi**\nTekan tombol di samping untuk membuka ruang konfigurasi pribadi.',
              },
            ],
            accessory: {
              type: 2,
              style: 1,
              label: 'Mulai',
              custom_id: 'cr_open',
            },
          },
          { type: 10, content: '-# CUSTOM ROLE SYSTEM · PRIVATE TICKET' }
        );

        await discordApi(env, `/channels/${interaction.channel_id}/messages`, 'POST', {
          flags: 32768,
          components: [
            {
              type: 17,
              accent_color: BLUE_ACCENT,
              components: containerChildren,
            },
          ],
        });

        return Response.json({
          type: 4,
          data: { content: 'Panel CUSTOM ROLE STUDIO berhasil dikirim!', flags: 64 },
        });
      }

      if (interaction.data.name === 'customrole-akses') {
        const targetId = interaction.data.options.find((o) => o.name === 'member').value;
        const aksi = interaction.data.options.find((o) => o.name === 'aksi').value;

        if (!env.CUSTOM_ROLE_ACCESS_ROLE_ID) {
          return Response.json({
            type: 4,
            data: { content: '⚠️ `CUSTOM_ROLE_ACCESS_ROLE_ID` belum diisi di Cloudflare.', flags: 64 },
          });
        }

        const method = aksi === 'grant' ? 'PUT' : 'DELETE';
        await discordApi(
          env,
          `/guilds/${interaction.guild_id}/members/${targetId}/roles/${env.CUSTOM_ROLE_ACCESS_ROLE_ID}`,
          method
        );

        return Response.json({
          type: 4,
          data: {
            content:
              aksi === 'grant'
                ? `✅ Akses **Custom Role Studio** berhasil diberikan kepada <@${targetId}>.`
                : `🗑️ Akses **Custom Role Studio** milik <@${targetId}> telah dicabut.`,
            flags: 64,
          },
        });
      }
    }

    // B. Klik Tombol
    if (interaction.type === 3) {
      const customId = interaction.data.custom_id;

      // 1. Tombol "Mulai"
      if (customId === 'cr_open') {
        if (!hasAccess(interaction.member, env)) {
          return Response.json({
            type: 4,
            data: {
              content:
                '🔒 Kamu belum memiliki akses **Custom Role**. Silakan buka tiket terlebih dahulu untuk mendapatkan akses dari tim server.',
              flags: 64,
            },
          });
        }

        // Buat Private Thread
        const threadRes = await discordApi(
          env,
          `/channels/${interaction.channel_id}/threads`,
          'POST',
          {
            name: `studio-${user.username}`,
            type: 12, // Private Thread
            invitable: false,
          }
        );

        if (!threadRes.ok) {
          return Response.json({
            type: 4,
            data: {
              content:
                '⚠️ Gagal membuat ruang privat. Pastikan bot memiliki izin **Create Private Threads** atau server sudah Boost Level 2.',
              flags: 64,
            },
          });
        }

        const threadId = threadRes.data.id;
        await discordApi(env, `/channels/${threadId}/thread-members/${user.id}`, 'PUT');

        const initialState = {
          name: user.username,
          colorHex: '#2563EB',
          colorInt: BLUE_ACCENT,
          roleId: null,
        };

        await discordApi(env, `/channels/${threadId}/messages`, 'POST', {
          content: `<@${user.id}>`,
          embeds: [buildStudioEmbed(user.id, initialState)],
          components: buildStudioButtons(),
        });

        return Response.json({
          type: 4,
          data: {
            content: `✅ Ruang konfigurasi pribadimu telah dibuka: <#${threadId}>`,
            flags: 64,
          },
        });
      }

      // 2. Tombol "Nama Role" -> Buka Modal
      if (customId === 'cr_name') {
        const state = parseStudioState(interaction.message.embeds?.[0], user.username);
        return Response.json({
          type: 9,
          data: {
            custom_id: 'cr_modal_name',
            title: 'Atur Nama Custom Role',
            components: [
              {
                type: 1,
                components: [
                  {
                    type: 4,
                    custom_id: 'input_name',
                    label: 'Nama Role (Mendukung Unicode & Font)',
                    style: 1,
                    max_length: 50,
                    value: state.name,
                    required: true,
                  },
                ],
              },
            ],
          },
        });
      }

      // 3. Tombol "Warna" -> Buka Modal
      if (customId === 'cr_color') {
        const state = parseStudioState(interaction.message.embeds?.[0], user.username);
        return Response.json({
          type: 9,
          data: {
            custom_id: 'cr_modal_color',
            title: 'Atur Warna Custom Role',
            components: [
              {
                type: 1,
                components: [
                  {
                    type: 4,
                    custom_id: 'input_color',
                    label: 'Kode Warna Hex (Contoh: #2563EB)',
                    style: 1,
                    min_length: 6,
                    max_length: 7,
                    value: state.colorHex,
                    required: true,
                  },
                ],
              },
            ],
          },
        });
      }

      // 4. Tombol "Terapkan Role" -> Buat / Update Role di Server
      if (customId === 'cr_apply') {
        const state = parseStudioState(interaction.message.embeds?.[0], user.username);
        let roleId = state.roleId;

        if (roleId) {
          const editRes = await discordApi(
            env,
            `/guilds/${interaction.guild_id}/roles/${roleId}`,
            'PATCH',
            { name: state.name, color: state.colorInt }
          );
          if (!editRes.ok) roleId = null;
        }

        if (!roleId) {
          const createRes = await discordApi(
            env,
            `/guilds/${interaction.guild_id}/roles`,
            'POST',
            { name: state.name, color: state.colorInt }
          );
          if (!createRes.ok) {
            return Response.json({
              type: 4,
              data: {
                content:
                  '⚠️ Gagal membuat role. Pastikan posisi role bot berada di atas role member.',
                flags: 64,
              },
            });
          }
          roleId = createRes.data.id;
        }

        await discordApi(
          env,
          `/guilds/${interaction.guild_id}/members/${user.id}/roles/${roleId}`,
          'PUT'
        );

        state.roleId = roleId;
        await discordApi(
          env,
          `/channels/${interaction.channel_id}/messages/${interaction.message.id}`,
          'PATCH',
          {
            embeds: [buildStudioEmbed(user.id, state)],
            components: buildStudioButtons(),
          }
        );

        return Response.json({
          type: 4,
          data: {
            content: `✅ Berhasil! Custom role <@&${roleId}> telah dibuat dan dipasang ke profilmu.`,
            flags: 64,
          },
        });
      }

      // 5. Tombol "Tutup"
      if (customId === 'cr_close') {
        await discordApi(env, `/channels/${interaction.channel_id}`, 'DELETE');
        return Response.json({ type: 6 });
      }
    }

    // C. Submit Modal Nama / Warna
    if (interaction.type === 5) {
      const state = parseStudioState(interaction.message.embeds?.[0], user.username);

      if (interaction.data.custom_id === 'cr_modal_name') {
        state.name = interaction.data.components[0].components[0].value.trim();
        return Response.json({
          type: 7,
          data: {
            embeds: [buildStudioEmbed(user.id, state)],
            components: buildStudioButtons(),
          },
        });
      }

      if (interaction.data.custom_id === 'cr_modal_color') {
        let hex = interaction.data.components[0].components[0].value.trim();
        if (!hex.startsWith('#')) hex = `#${hex}`;

        if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) {
          return Response.json({
            type: 4,
            data: {
              content: '⚠️ Format Hex tidak valid. Gunakan contoh seperti `#2563EB` atau `#FF4D6D`.',
              flags: 64,
            },
          });
        }

        state.colorHex = hex.toUpperCase();
        state.colorInt = parseInt(hex.slice(1), 16);

        return Response.json({
          type: 7,
          data: {
            embeds: [buildStudioEmbed(user.id, state)],
            components: buildStudioButtons(),
          },
        });
      }
    }

    return new Response('Unhandled interaction', { status: 400 });
  },
};