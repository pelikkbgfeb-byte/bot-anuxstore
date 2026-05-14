const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require("@whiskeysockets/baileys");
const pino = require("pino");
const fs = require('fs');

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');
    
    const sock = makeWASocket({
        auth: state,
        printQRInTerminal: true,
        logger: pino({ level: "silent" }),
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect.error?.output?.statusCode !== DisconnectReason.loggedOut;
            if (shouldReconnect) startBot();
        } else if (connection === 'open') {
            console.log("BERHASIL TERHUBUNG! Ketik !push di WA untuk mulai.");
        }
    });

    sock.ev.on('messages.upsert', async m => {
        const msg = m.messages[0];
        if (!msg.message || msg.key.fromMe) return;

        const body = msg.message.conversation || msg.message.extendedTextMessage?.text;

        if (body === '!push') {
            if (!fs.existsSync('./target.txt')) {
                return await sock.sendMessage(msg.key.remoteJid, { text: "File target.txt gak ada, jir! Buat dulu." });
            }

            const data = fs.readFileSync('./target.txt', 'utf-8');
            const daftarNomor = data.split('\n').filter(line => line.trim() !== '');

            await sock.sendMessage(msg.key.remoteJid, { text: `Gas! Memulai push ke ${daftarNomor.length} nomor...` });

            for (let nomor of daftarNomor) {
                try {
                    const jid = nomor.trim().includes('@s.whatsapp.net') ? nomor.trim() : `${nomor.trim()}@s.whatsapp.net`;
                    
                    // Isi pesan promosi ANUXSTORE
                    await sock.sendMessage(jid, { text: "Halo! Ada promo Top Up Diamond & Jasa Edit di ANUXSTORE. Cek yuk!" });
                    console.log(`[SUKSES] Terkirim ke: ${jid}`);
                    
                    // DELAY 10 DETIK (Biar gak kena banned)
                    await new Promise(resolve => setTimeout(resolve, 10000)); 
                } catch (err) {
                    console.log(`[GAGAL] Ke ${nomor}:`, err);
                }
            }
            await sock.sendMessage(msg.key.remoteJid, { text: "Push selesai semua, bos!" });
        }
    });
}

startBot();
