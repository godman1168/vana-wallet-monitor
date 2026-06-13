import { NextRequest } from 'next/server';
import { successResponse, errorResponse } from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        // Verify cron secret for security
        const authHeader = request.headers.get('authorization');
        const cronSecret = process.env.CRON_SECRET;

        if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
            return errorResponse('Unauthorized', 401);
        }

        // Call the sync endpoint
        const baseUrl = process.env.VERCEL_URL
            ? `https://${process.env.VERCEL_URL}`
            : 'http://localhost:3000';

        const response = await fetch(`${baseUrl}/api/sync`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
        });

        const result = await response.json();

        return successResponse({
            message: 'Cron job executed',
            syncResult: result,
            timestamp: new Date().toISOString(),
        });

    } catch (error) {
        console.error('Cron error:', error);
        return errorResponse(String(error));
    }
}
