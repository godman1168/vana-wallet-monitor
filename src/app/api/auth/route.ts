import { NextRequest } from 'next/server';
import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { successResponse, errorResponse } from '@/lib/api';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'fallback-secret');

// Admin credentials (in production, store hashed password in database)
const ADMIN_USERNAME = 'administrator';
const ADMIN_PASSWORD_HASH = bcrypt.hashSync('G@cor123', 10);

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { username, password } = body;

        if (!username || !password) {
            return errorResponse('Username and password required', 400);
        }

        // Validate credentials
        if (username !== ADMIN_USERNAME || !bcrypt.compareSync(password, ADMIN_PASSWORD_HASH)) {
            return errorResponse('Invalid credentials', 401);
        }

        // Generate JWT token
        const token = await new SignJWT({ username, role: 'admin' })
            .setProtectedHeader({ alg: 'HS256' })
            .setIssuedAt()
            .setExpirationTime('24h')
            .sign(JWT_SECRET);

        const response = successResponse({ token });

        // Set cookie
        response.cookies.set('auth-token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 86400, // 24 hours
        });

        return response;
    } catch (error) {
        console.error('Auth error:', error);
        return errorResponse('Authentication failed');
    }
}

// Verify token
export async function GET(request: NextRequest) {
    try {
        const token = request.cookies.get('auth-token')?.value;

        if (!token) {
            return errorResponse('Unauthorized', 401);
        }

        const { payload } = await jwtVerify(token, JWT_SECRET);

        return successResponse({
            authenticated: true,
            user: { username: payload.username, role: payload.role }
        });
    } catch {
        return errorResponse('Unauthorized', 401);
    }
}

// Logout
export async function DELETE() {
    const response = successResponse();
    response.cookies.delete('auth-token');
    return response;
}
