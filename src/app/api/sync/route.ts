import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { getBalance, getTransactions, Transaction } from '@/lib/blockchain';
import { sendWarningAlert, sendErrorAlert } from '@/lib/telegram';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET() {
    try {
        if (!supabaseAdmin) {
            return NextResponse.json({ success: false, error: 'Database not configured' }, { status: 500 });
        }

        const { data: wallets, error } = await supabaseAdmin
            .from('wallets')
            .select('*')
            .eq('is_active', true);

        if (error) throw error;

        const results = [];
        const warnings = [];
        const errors: { wallet: string; error: string }[] = [];
        const now = new Date();

        for (const wallet of wallets || []) {
            try {
                const balance = await getBalance(wallet.address);

                let transactions: Transaction[];
                try {
                    transactions = await getTransactions(wallet.address);
                } catch (txError) {
                    console.warn(`Failed to fetch transactions for ${wallet.name}, continuing with balance only:`, txError);
                    transactions = [];
                }

                const lastTx = transactions.length > 0 ? transactions[0] : null;
                const lastTxAt = lastTx ? new Date(lastTx.timestamp * 1000).toISOString() : wallet.last_tx_at;

                const { error: updateError } = await supabaseAdmin
                    .from('wallets')
                    .update({
                        balance,
                        last_tx_at: lastTxAt,
                        last_checked: now.toISOString(),
                    })
                    .eq('id', wallet.id);

                if (updateError) {
                    console.error(`Failed to update wallet ${wallet.name}:`, updateError);
                }

                const { error: insertError } = await supabaseAdmin
                    .from('balance_history')
                    .insert({
                        wallet_id: wallet.id,
                        balance,
                        tx_hash: lastTx?.hash || null,
                        tx_amount: lastTx?.value || null,
                    });

                if (insertError) {
                    console.error(`Failed to insert balance history for ${wallet.name}:`, insertError);
                }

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

            await new Promise(resolve => setTimeout(resolve, 500));
        }

        if (warnings.length > 0) {
            const warningMessage = warnings.map(w =>
                `• ${w.wallet}: ${w.hours} jam tanpa TX`
            ).join('\n');

            const warningSent = await sendWarningAlert(
                `${warnings.length} Wallet`,
                `Tidak ada transaksi lebih dari 1 jam:\n${warningMessage}`
            );
            if (!warningSent) {
                console.error('Failed to send warning alert to Telegram');
            }
        }

        for (const err of errors.slice(0, 3)) {
            const errorSent = await sendErrorAlert(err.wallet, err.error);
            if (!errorSent) {
                console.error(`Failed to send error alert for ${err.wallet} to Telegram`);
            }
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
