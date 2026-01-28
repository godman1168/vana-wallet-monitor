import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// Get balance history for charts
export async function GET(request: Request) {
    try {
        if (!supabaseAdmin) {
            return NextResponse.json({ success: false, error: 'Database not configured' }, { status: 500 });
        }

        const { searchParams } = new URL(request.url);
        const walletId = searchParams.get('wallet_id');
        const days = parseInt(searchParams.get('days') || '7');

        const fromDate = new Date();
        fromDate.setDate(fromDate.getDate() - days);

        let query = supabaseAdmin
            .from('balance_history')
            .select('*, wallets(name)')
            .gte('recorded_at', fromDate.toISOString())
            .order('recorded_at', { ascending: true });

        if (walletId) {
            query = query.eq('wallet_id', walletId);
        }

        const { data: history, error } = await query;

        if (error) throw error;

        return NextResponse.json({ success: true, history });
    } catch (error) {
        console.error('History error:', error);
        return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
    }
}

// Clean old history (older than 7 days)
export async function DELETE() {
    try {
        if (!supabaseAdmin) {
            return NextResponse.json({ success: false, error: 'Database not configured' }, { status: 500 });
        }

        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - 7);

        const { error } = await supabaseAdmin
            .from('balance_history')
            .delete()
            .lt('recorded_at', cutoffDate.toISOString());

        if (error) throw error;

        return NextResponse.json({ success: true, message: 'Old history cleaned' });
    } catch (error) {
        console.error('History cleanup error:', error);
        return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
    }
}
