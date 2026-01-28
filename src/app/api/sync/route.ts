import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { getBalance, getTransactions } from '@/lib/blockchain';
import { sendWarningAlert, sendErrorAlert } from '@/lib/telegram';

export const dynamic = 'force-dynamic';
export const maxDuration = 300; // 5 minutes max for Vercel Pro

export async function GET() {
    try {
        // Get all active wallets
        const { data: wallets, error } = await supabaseAdmin
            .from('wallets')
            .select('*')
            .eq('is_active', true);

        if (error) throw error;

        const results = [];
        const warnings = [];
        const errors = [];
        const now = new Date();

        for (const wallet of wallets || []) {
            try {
                // Fetch balance from blockchain
                const balance = await getBalance(wallet.address);

                // Fetch recent transactions
                const transactions = await getTransactions(wallet.address);
                const lastTx = transactions.length > 0 ? transactions[0] : null;
                const lastTxAt = lastTx ? new Date(lastTx.timestamp * 1000).toISOString() : wallet.last_tx_at;

                // Update wallet in database
                await supabaseAdmin
                    .from('wallets')
                    .update({
                        balance,
                        last_tx_at: lastTxAt,
                        last_checked: now.toISOString(),
                    })
                    .eq('id', wallet.id);

                // Save to history
                await supabaseAdmin
                    .from('balance_history')
                    .insert({
                        wallet_id: wallet.id,
                        balance,
                        tx_hash: lastTx?.hash || null,
                        tx_amount: lastTx?.value || null,
                    });

                // Check for warning (no TX in 1+ hour)
                if (lastTxAt) {
                    const lastTxTime = new Date(lastTxAt);
                    const hoursSinceLastTx = (now.getTime() - lastTxTime.getTime()) / (1000 * 60 * 60);

                    if (hoursSinceLastTx > 1) {
                        warnings.push({
                            wallet: wallet.name,
                            hours: hoursSinceLastTx.toFixed(1),
                        });
                    }
                }

                results.push({
                    id: wallet.id,
                    name: wallet.name,
                    balance,
                    status: 'success',
                });

            } catch (walletError) {
                console.error(`Error syncing wallet ${wallet.name}:`, walletError);
                errors.push({
                    wallet: wallet.name,
                    error: String(walletError),
                });
                results.push({
                    id: wallet.id,
                    name: wallet.name,
                    status: 'error',
                    error: String(walletError),
                });
            }

            // Small delay to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 500));
        }

        // Send Telegram warnings (batch to avoid spam)
        if (warnings.length > 0) {
            const warningMessage = warnings.map(w =>
                `• ${w.wallet}: ${w.hours} jam tanpa TX`
            ).join('\n');

            await sendWarningAlert(
                `${warnings.length} Wallet`,
                `Tidak ada transaksi lebih dari 1 jam:\n${warningMessage}`
            );
        }

        // Send error alerts
        for (const err of errors.slice(0, 3)) { // Limit to 3 to avoid spam
            await sendErrorAlert(err.wallet, err.error);
        }

        return NextResponse.json({
            success: true,
            synced: results.length,
            warnings: warnings.length,
            errors: errors.length,
            timestamp: now.toISOString(),
        });

    } catch (error) {
        console.error('Sync error:', error);
        return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
    }
}
