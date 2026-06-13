// Mock supabase module
const mockFrom = jest.fn();
const mockSupabaseAdmin = { from: mockFrom };

jest.mock('@/lib/supabase', () => ({
    supabaseAdmin: mockSupabaseAdmin,
    supabase: null,
}));

import { GET, DELETE } from '@/app/api/history/route';

describe('History API', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('GET - Balance history', () => {
        it('should return balance history for all wallets', async () => {
            const history = [
                { id: '1', wallet_id: 'w1', balance: 1.5, recorded_at: '2024-01-01' },
                { id: '2', wallet_id: 'w2', balance: 2.0, recorded_at: '2024-01-01' },
            ];

            const mockOrder = jest.fn().mockResolvedValue({ data: history, error: null });
            const mockGte = jest.fn().mockReturnValue({ order: mockOrder });
            const mockSelect = jest.fn().mockReturnValue({ gte: mockGte });
            mockFrom.mockReturnValue({ select: mockSelect });

            const req = new Request('http://localhost:3000/api/history');
            const res = await GET(req);
            const data = await res.json();

            expect(res.status).toBe(200);
            expect(data.success).toBe(true);
            expect(data.history).toEqual(history);
        });

        it('should filter by wallet_id when provided', async () => {
            const mockEq = jest.fn().mockResolvedValue({ data: [], error: null });
            const mockOrder = jest.fn().mockReturnValue({ eq: mockEq });
            const mockGte = jest.fn().mockReturnValue({ order: mockOrder });
            const mockSelect = jest.fn().mockReturnValue({ gte: mockGte });
            mockFrom.mockReturnValue({ select: mockSelect });

            const req = new Request('http://localhost:3000/api/history?wallet_id=w1');
            const res = await GET(req);
            const data = await res.json();

            expect(res.status).toBe(200);
            expect(data.success).toBe(true);
            expect(mockEq).toHaveBeenCalledWith('wallet_id', 'w1');
        });

        it('should use custom days parameter', async () => {
            const mockOrder = jest.fn().mockResolvedValue({ data: [], error: null });
            const mockGte = jest.fn().mockReturnValue({ order: mockOrder });
            const mockSelect = jest.fn().mockReturnValue({ gte: mockGte });
            mockFrom.mockReturnValue({ select: mockSelect });

            const req = new Request('http://localhost:3000/api/history?days=14');
            await GET(req);

            // Verify gte was called with a date 14 days ago (approximate check)
            expect(mockGte).toHaveBeenCalledWith('recorded_at', expect.any(String));
            const dateArg = mockGte.mock.calls[0][1];
            const daysAgo = (Date.now() - new Date(dateArg).getTime()) / (1000 * 60 * 60 * 24);
            expect(daysAgo).toBeCloseTo(14, 0);
        });

        it('should return 500 on database error', async () => {
            const mockOrder = jest.fn().mockResolvedValue({ data: null, error: new Error('DB error') });
            const mockGte = jest.fn().mockReturnValue({ order: mockOrder });
            const mockSelect = jest.fn().mockReturnValue({ gte: mockGte });
            mockFrom.mockReturnValue({ select: mockSelect });

            const req = new Request('http://localhost:3000/api/history');
            const res = await GET(req);
            const data = await res.json();

            expect(res.status).toBe(500);
            expect(data.success).toBe(false);
        });
    });

    describe('DELETE - Clean old history', () => {
        it('should delete records older than 7 days', async () => {
            const mockLt = jest.fn().mockResolvedValue({ error: null });
            const mockDeleteFn = jest.fn().mockReturnValue({ lt: mockLt });
            mockFrom.mockReturnValue({ delete: mockDeleteFn });

            const res = await DELETE();
            const data = await res.json();

            expect(res.status).toBe(200);
            expect(data.success).toBe(true);
            expect(data.message).toBe('Old history cleaned');
            expect(mockFrom).toHaveBeenCalledWith('balance_history');
            expect(mockLt).toHaveBeenCalledWith('recorded_at', expect.any(String));
        });

        it('should return 500 on database error', async () => {
            const mockLt = jest.fn().mockResolvedValue({ error: new Error('DB error') });
            const mockDeleteFn = jest.fn().mockReturnValue({ lt: mockLt });
            mockFrom.mockReturnValue({ delete: mockDeleteFn });

            const res = await DELETE();
            const data = await res.json();

            expect(res.status).toBe(500);
            expect(data.success).toBe(false);
        });
    });
});
