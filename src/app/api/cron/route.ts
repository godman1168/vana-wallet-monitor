import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        // Verify cron secret for security
        const authHeader = request.headers.get('authorization');
        const cronSecret = process.env.CRON_SECRET;

        if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Call the sync endpoint
        const baseUrl = process.env.VERCEL_URL
            ? `https://${process.env.VERCEL_URL}`
            : 'http://localhost:3000';

        const response = await fetch(`${baseUrl}/api/sync`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
        });

        if (!response.ok) {
            console.error(`Sync endpoint returned HTTP ${response.status}`);
            return NextResponse.json({
                success: false,
                error: `Sync failed with HTTP ${response.status}`,
                timestamp: new Date().toISOString(),
            }, { status: 502 });
        }

        const result = await response.json();

        if (!result.success) {
            return NextResponse.json({
                success: false,
                error: result.error || 'Sync returned failure',
                syncResult: result,
                timestamp: new Date().toISOString(),
            }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            message: 'Cron job executed',
            syncResult: result,
            timestamp: new Date().toISOString(),
        });

    } catch (error) {
        console.error('Cron error:', error);
        return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
    }
}
