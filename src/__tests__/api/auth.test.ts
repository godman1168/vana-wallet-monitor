import { NextRequest } from 'next/server';

// Mock jose
jest.mock('jose', () => ({
    SignJWT: jest.fn().mockImplementation(() => ({
        setProtectedHeader: jest.fn().mockReturnThis(),
        setIssuedAt: jest.fn().mockReturnThis(),
        setExpirationTime: jest.fn().mockReturnThis(),
        sign: jest.fn().mockResolvedValue('mock-jwt-token'),
    })),
    jwtVerify: jest.fn(),
}));

// Mock bcryptjs
jest.mock('bcryptjs', () => ({
    hashSync: jest.fn().mockReturnValue('$2a$10$hashedpassword'),
    compareSync: jest.fn(),
}));

import { POST, GET, DELETE } from '@/app/api/auth/route';
import { jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';

function createMockRequest(options: {
    method?: string;
    body?: Record<string, unknown>;
    cookies?: Record<string, string>;
}): NextRequest {
    const { method = 'GET', body, cookies = {} } = options;
    const url = 'http://localhost:3000/api/auth';

    const req = new NextRequest(url, {
        method,
        ...(body ? { body: JSON.stringify(body) } : {}),
    });

    // Mock cookies
    Object.entries(cookies).forEach(([key, value]) => {
        req.cookies.set(key, value);
    });

    return req;
}

describe('Auth API', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('POST - Login', () => {
        it('should return 400 if username or password is missing', async () => {
            const req = createMockRequest({ method: 'POST', body: { username: 'admin' } });
            const res = await POST(req);
            const data = await res.json();

            expect(res.status).toBe(400);
            expect(data.success).toBe(false);
            expect(data.error).toBe('Username and password required');
        });

        it('should return 401 for invalid credentials', async () => {
            (bcrypt.compareSync as jest.Mock).mockReturnValue(false);

            const req = createMockRequest({
                method: 'POST',
                body: { username: 'wrong', password: 'wrong' },
            });
            const res = await POST(req);
            const data = await res.json();

            expect(res.status).toBe(401);
            expect(data.success).toBe(false);
            expect(data.error).toBe('Invalid credentials');
        });

        it('should return token and set cookie on valid credentials', async () => {
            (bcrypt.compareSync as jest.Mock).mockReturnValue(true);

            const req = createMockRequest({
                method: 'POST',
                body: { username: 'administrator', password: 'G@cor123' },
            });
            const res = await POST(req);
            const data = await res.json();

            expect(res.status).toBe(200);
            expect(data.success).toBe(true);
            expect(data.token).toBe('mock-jwt-token');

            const cookie = res.cookies.get('auth-token');
            expect(cookie?.value).toBe('mock-jwt-token');
        });

        it('should return 401 if username is wrong even with correct password', async () => {
            (bcrypt.compareSync as jest.Mock).mockReturnValue(true);

            const req = createMockRequest({
                method: 'POST',
                body: { username: 'notadmin', password: 'G@cor123' },
            });
            const res = await POST(req);
            const data = await res.json();

            expect(res.status).toBe(401);
            expect(data.success).toBe(false);
        });
    });

    describe('GET - Verify Token', () => {
        it('should return 401 if no auth-token cookie', async () => {
            const req = createMockRequest({ method: 'GET' });
            const res = await GET(req);
            const data = await res.json();

            expect(res.status).toBe(401);
            expect(data.authenticated).toBe(false);
        });

        it('should return user info on valid token', async () => {
            (jwtVerify as jest.Mock).mockResolvedValue({
                payload: { username: 'administrator', role: 'admin' },
            });

            const req = createMockRequest({
                method: 'GET',
                cookies: { 'auth-token': 'valid-token' },
            });
            const res = await GET(req);
            const data = await res.json();

            expect(res.status).toBe(200);
            expect(data.success).toBe(true);
            expect(data.authenticated).toBe(true);
            expect(data.user.username).toBe('administrator');
            expect(data.user.role).toBe('admin');
        });

        it('should return 401 on invalid token', async () => {
            (jwtVerify as jest.Mock).mockRejectedValue(new Error('Invalid token'));

            const req = createMockRequest({
                method: 'GET',
                cookies: { 'auth-token': 'invalid-token' },
            });
            const res = await GET(req);
            const data = await res.json();

            expect(res.status).toBe(401);
            expect(data.authenticated).toBe(false);
        });
    });

    describe('DELETE - Logout', () => {
        it('should clear auth-token cookie', async () => {
            const res = await DELETE();
            const data = await res.json();

            expect(res.status).toBe(200);
            expect(data.success).toBe(true);
        });
    });
});
