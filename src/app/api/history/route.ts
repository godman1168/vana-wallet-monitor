import { NextResponse } from 'next/server';
import { successResponse, errorResponse, requireSupabase } from '@/lib/api';

export const dynamic = 'force-dynamic';

// Get balance history for charts
export async function GET(request: Request) {
    try {
        const db = requireSupabase();
        if (db instanceof NextResponse) return db;

        const { searchParams } = new URL(request.url);
        const walletId = searchParams.get('wallet_id');
        const days = parseInt(searchParams.get('days') || '7');

        const fromDate = new Date();
        fromDate.setDate(fromDate.getDate() - days);

        let query = db
            .from('balance_history')
            .select('*, wallets(name)')
            .gte('recorded_at', fromDate.toISOString())
            .order('recorded_at', { ascending: true });

        if (walletId) {
            query = query.eq('wallet_id', walletId);
        }

        const { data: history, error } = await query;

        if (error) throw error;

        return successResponse({ history });
    } catch (error) {
        console.error('History error:', error);
        return errorResponse(String(error));
    }
}

// Clean old history (older than 7 days)
export async function DELETE() {
    try {
        const db = requireSupabase();
        if (db instanceof NextResponse) return db;

        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - 7);

        const { error } = await db
            .from('balance_history')
            .delete()
            .lt('recorded_at', cutoffDate.toISOString());

        if (error) throw error;

        return successResponse({ message: 'Old history cleaned' });
    } catch (error) {
        console.error('History cleanup error:', error);
        return errorResponse(String(error));
    }
}
