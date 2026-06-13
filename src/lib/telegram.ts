const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID!;

export async function sendTelegramMessage(message: string): Promise<boolean> {
    if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
        console.warn('Telegram credentials not configured, skipping notification');
        return false;
    }

    try {
        const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: TELEGRAM_CHAT_ID,
                text: message,
                parse_mode: 'HTML',
            }),
        });

        if (!response.ok) {
            const body = await response.text();
            console.error(`Telegram API error (HTTP ${response.status}):`, body);
            return false;
        }

        const data = await response.json();
        if (!data.ok) {
            console.error('Telegram API returned ok=false:', data.description ?? data);
        }
        return data.ok ?? false;
    } catch (error) {
        console.error('Telegram send error:', error);
        return false;
    }
}

export async function sendWarningAlert(walletName: string, reason: string): Promise<boolean> {
    const message = `⚠️ <b>PERINGATAN WALLET</b>

🔹 Wallet: <b>${walletName}</b>
🔹 Masalah: ${reason}
🔹 Waktu: ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}

Segera periksa status miner Anda!`;

    return sendTelegramMessage(message);
}

export async function sendDailySummary(
    totalWallets: number,
    totalBalance: number,
    activeWallets: number,
    warningWallets: number
): Promise<boolean> {
    const message = `📊 <b>LAPORAN HARIAN VANA MINER</b>

━━━━━━━━━━━━━━━━━━
📈 Total Wallet: <b>${totalWallets}</b>
💰 Total Saldo: <b>${totalBalance.toFixed(4)} VFSN</b>
✅ Wallet Aktif: <b>${activeWallets}</b>
⚠️ Wallet Warning: <b>${warningWallets}</b>
━━━━━━━━━━━━━━━━━━

🕐 Waktu: ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}`;

    return sendTelegramMessage(message);
}

export async function sendErrorAlert(walletName: string, error: string): Promise<boolean> {
    const message = `❌ <b>ERROR WALLET</b>

🔹 Wallet: <b>${walletName}</b>
🔹 Error: ${error}
🔹 Waktu: ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}`;

    return sendTelegramMessage(message);
}
