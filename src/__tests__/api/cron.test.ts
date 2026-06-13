import { NextRequest } from 'next/server';
import { GET } from '@/app/api/cron/route';

global.fetch = jest.fn();

describe('Cron API', () => {
    const originalEnv = process.env;

    beforeEach(() => {
        jest.clearAllMocks();
        process.env = { ...originalEnv };
    });

    afterAll(() => {
        process.env = originalEnv;
    });

    it('should return 401 if cron secret does not match', async () => {
        process.env.CRON_SECRET = 'my-secret';

        const req = new NextRequest('http://localhost:3000/api/cron', {
            headers: { authorization: 'Bearer wrong-secret' },
        });

        const res = await GET(req);
        const data = await res.json();

        expect(res.status).toBe(401);
        expect(data.error).toBe('Unauthorized');
    });

    it('should allow access when cron secret matches', async () => {
        process.env.CRON_SECRET = 'my-secret';

        (global.fetch as jest.Mock).mockResolvedValue({
            json: jest.fn().mockResolvedValue({ success: true, synced: 5 }),
        });

        const req = new NextRequest('http://localhost:3000/api/cron', {
            headers: { authorization: 'Bearer my-secret' },
        });

        const res = await GET(req);
        const data = await res.json();

        expect(res.status).toBe(200);
        expect(data.success).toBe(true);
        expect(data.message).toBe('Cron job executed');
        expect(data.syncResult).toEqual({ success: true, synced: 5 });
    });

    it('should allow access when no cron secret is configured', async () => {
        delete process.env.CRON_SECRET;

        (global.fetch as jest.Mock).mockResolvedValue({
            json: jest.fn().mockResolvedValue({ success: true, synced: 3 }),
        });

        const req = new NextRequest('http://localhost:3000/api/cron', {
            headers: {},
        });

        const res = await GET(req);
        const data = await res.json();

        expect(res.status).toBe(200);
        expect(data.success).toBe(true);
    });

    it('should use VERCEL_URL if available', async () => {
        process.env.VERCEL_URL = 'my-app.vercel.app';
        delete process.env.CRON_SECRET;

        (global.fetch as jest.Mock).mockResolvedValue({
            json: jest.fn().mockResolvedValue({ success: true }),
        });

        const req = new NextRequest('http://localhost:3000/api/cron');
        await GET(req);

        expect(global.fetch).toHaveBeenCalledWith(
            'https://my-app.vercel.app/api/sync',
            expect.objectContaining({ method: 'GET' })
        );
    });

    it('should fall back to localhost when VERCEL_URL is not set', async () => {
        delete process.env.VERCEL_URL;
        delete process.env.CRON_SECRET;

        (global.fetch as jest.Mock).mockResolvedValue({
            json: jest.fn().mockResolvedValue({ success: true }),
        });

        const req = new NextRequest('http://localhost:3000/api/cron');
        await GET(req);

        expect(global.fetch).toHaveBeenCalledWith(
            'http://localhost:3000/api/sync',
            expect.objectContaining({ method: 'GET' })
        );
    });

    it('should return 500 on fetch error', async () => {
        delete process.env.CRON_SECRET;

        (global.fetch as jest.Mock).mockRejectedValue(new Error('Connection refused'));

        const req = new NextRequest('http://localhost:3000/api/cron');
        const res = await GET(req);
        const data = await res.json();

        expect(res.status).toBe(500);
        expect(data.success).toBe(false);
    });
});
