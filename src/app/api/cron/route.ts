import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        const authHeader = request.headers.get('authorization');
        const cronSecret = process.env.CRON_SECRET;

        if (!cronSecret) {
            console.error('CRON_SECRET environment variable is not set');
            return NextResponse.json({ error: 'Server misconfigured' }, { status: 500 });
        }

        if (authHeader !== `Bearer ${cronSecret}`) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const baseUrl = process.env.VERCEL_URL
            ? `https://${process.env.VERCEL_URL}`
            : 'http://localhost:3000';

        const response = await fetch(`${baseUrl}/api/sync`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
        });

        const result = await response.json();

        return NextResponse.json({
            success: true,
            message: 'Cron job executed',
            syncResult: result,
            timestamp: new Date().toISOString(),
        });

    } catch (error) {
        console.error('Cron error:', error);
        return NextResponse.json({ success: false, error: 'Cron job failed' }, { status: 500 });
    }
}
