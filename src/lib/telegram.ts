const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN!;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID!;

export async function sendTelegramMessage(message: string): Promise<boolean> {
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

        const data = await response.json();
        return data.ok;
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
