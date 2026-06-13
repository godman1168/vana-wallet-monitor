import { NextRequest } from 'next/server';

// Mock supabase module
const mockFrom = jest.fn();
const mockSupabaseAdmin = { from: mockFrom };

jest.mock('@/lib/supabase', () => ({
    supabaseAdmin: mockSupabaseAdmin,
    supabase: null,
}));

import { GET, POST, PUT, DELETE } from '@/app/api/wallets/route';

function createMockRequest(options: {
    method?: string;
    body?: Record<string, unknown>;
    url?: string;
}): NextRequest {
    const { method = 'GET', body, url = 'http://localhost:3000/api/wallets' } = options;

    return new NextRequest(url, {
        method,
        ...(body ? { body: JSON.stringify(body) } : {}),
    });
}

describe('Wallets API', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('GET - List wallets', () => {
        it('should return list of wallets sorted by name', async () => {
            const wallets = [
                { id: '1', name: 'A-Wallet', address: '0xabc', balance: 1.5 },
                { id: '2', name: 'B-Wallet', address: '0xdef', balance: 2.5 },
            ];

            mockFrom.mockReturnValue({
                select: jest.fn().mockReturnValue({
                    order: jest.fn().mockResolvedValue({ data: wallets, error: null }),
                }),
            });

            const res = await GET();
            const data = await res.json();

            expect(res.status).toBe(200);
            expect(data.success).toBe(true);
            expect(data.wallets).toEqual(wallets);
            expect(mockFrom).toHaveBeenCalledWith('wallets');
        });

        it('should return 500 on database error', async () => {
            mockFrom.mockReturnValue({
                select: jest.fn().mockReturnValue({
                    order: jest.fn().mockResolvedValue({ data: null, error: new Error('DB error') }),
                }),
            });

            const res = await GET();
            const data = await res.json();

            expect(res.status).toBe(500);
            expect(data.success).toBe(false);
        });
    });

    describe('POST - Add wallet', () => {
        it('should return 400 if name or address is missing', async () => {
            const req = createMockRequest({ method: 'POST', body: { name: 'My Wallet' } });
            const res = await POST(req);
            const data = await res.json();

            expect(res.status).toBe(400);
            expect(data.error).toBe('Name and address required');
        });

        it('should return 400 for invalid address format', async () => {
            const req = createMockRequest({
                method: 'POST',
                body: { name: 'Test', address: 'invalid' },
            });
            const res = await POST(req);
            const data = await res.json();

            expect(res.status).toBe(400);
            expect(data.error).toBe('Invalid wallet address format');
        });

        it('should create wallet with valid data', async () => {
            const newWallet = {
                id: '1',
                name: 'Test',
                address: '0xabcdef1234567890abcdef1234567890abcdef12',
                balance: 0,
                is_active: true,
            };

            mockFrom.mockReturnValue({
                insert: jest.fn().mockReturnValue({
                    select: jest.fn().mockReturnValue({
                        single: jest.fn().mockResolvedValue({ data: newWallet, error: null }),
                    }),
                }),
            });

            const req = createMockRequest({
                method: 'POST',
                body: { name: 'Test', address: '0xAbCdEf1234567890AbCdEf1234567890AbCdEf12' },
            });
            const res = await POST(req);
            const data = await res.json();

            expect(res.status).toBe(200);
            expect(data.success).toBe(true);
            expect(data.wallet).toEqual(newWallet);
        });

        it('should return 400 for duplicate address', async () => {
            mockFrom.mockReturnValue({
                insert: jest.fn().mockReturnValue({
                    select: jest.fn().mockReturnValue({
                        single: jest.fn().mockResolvedValue({
                            data: null,
                            error: { code: '23505', message: 'Duplicate' },
                        }),
                    }),
                }),
            });

            const req = createMockRequest({
                method: 'POST',
                body: { name: 'Test', address: '0xabcdef1234567890abcdef1234567890abcdef12' },
            });
            const res = await POST(req);
            const data = await res.json();

            expect(res.status).toBe(400);
            expect(data.error).toBe('Wallet address already exists');
        });
    });

    describe('PUT - Update wallet', () => {
        it('should return 400 if id is missing', async () => {
            const req = createMockRequest({ method: 'PUT', body: { name: 'Updated' } });
            const res = await PUT(req);
            const data = await res.json();

            expect(res.status).toBe(400);
            expect(data.error).toBe('Wallet ID required');
        });

        it('should update wallet with valid data', async () => {
            const updatedWallet = { id: '1', name: 'Updated', address: '0xabc', is_active: true };

            mockFrom.mockReturnValue({
                update: jest.fn().mockReturnValue({
                    eq: jest.fn().mockReturnValue({
                        select: jest.fn().mockReturnValue({
                            single: jest.fn().mockResolvedValue({ data: updatedWallet, error: null }),
                        }),
                    }),
                }),
            });

            const req = createMockRequest({
                method: 'PUT',
                body: { id: '1', name: 'Updated' },
            });
            const res = await PUT(req);
            const data = await res.json();

            expect(res.status).toBe(200);
            expect(data.success).toBe(true);
            expect(data.wallet).toEqual(updatedWallet);
        });
    });

    describe('DELETE - Remove wallet', () => {
        it('should return 400 if id is missing', async () => {
            const req = createMockRequest({
                method: 'DELETE',
                url: 'http://localhost:3000/api/wallets',
            });
            const res = await DELETE(req);
            const data = await res.json();

            expect(res.status).toBe(400);
            expect(data.error).toBe('Wallet ID required');
        });

        it('should delete wallet successfully', async () => {
            mockFrom.mockReturnValue({
                delete: jest.fn().mockReturnValue({
                    eq: jest.fn().mockResolvedValue({ error: null }),
                }),
            });

            const req = createMockRequest({
                method: 'DELETE',
                url: 'http://localhost:3000/api/wallets?id=1',
            });
            const res = await DELETE(req);
            const data = await res.json();

            expect(res.status).toBe(200);
            expect(data.success).toBe(true);
        });

        it('should return 500 on database error', async () => {
            mockFrom.mockReturnValue({
                delete: jest.fn().mockReturnValue({
                    eq: jest.fn().mockResolvedValue({ error: new Error('DB error') }),
                }),
            });

            const req = createMockRequest({
                method: 'DELETE',
                url: 'http://localhost:3000/api/wallets?id=1',
            });
            const res = await DELETE(req);
            const data = await res.json();

            expect(res.status).toBe(500);
            expect(data.success).toBe(false);
        });
    });
});
