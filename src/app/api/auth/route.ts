import { NextRequest, NextResponse } from 'next/server';
import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'fallback-secret');

// Admin credentials (in production, store hashed password in database)
const ADMIN_USERNAME = 'administrator';
const ADMIN_PASSWORD_HASH = bcrypt.hashSync('G@cor123', 10);

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { username, password } = body;

        if (!username || !password) {
            return NextResponse.json({ success: false, error: 'Username and password required' }, { status: 400 });
        }

        // Validate credentials
        if (username !== ADMIN_USERNAME || !bcrypt.compareSync(password, ADMIN_PASSWORD_HASH)) {
            return NextResponse.json({ success: false, error: 'Invalid credentials' }, { status: 401 });
        }

        // Generate JWT token
        const token = await new SignJWT({ username, role: 'admin' })
            .setProtectedHeader({ alg: 'HS256' })
            .setIssuedAt()
            .setExpirationTime('24h')
            .sign(JWT_SECRET);

        const response = NextResponse.json({ success: true, token });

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
        return NextResponse.json({ success: false, error: 'Authentication failed' }, { status: 500 });
    }
}

// Verify token
export async function GET(request: NextRequest) {
    try {
        const token = request.cookies.get('auth-token')?.value;

        if (!token) {
            return NextResponse.json({ success: false, authenticated: false }, { status: 401 });
        }

        const { payload } = await jwtVerify(token, JWT_SECRET);

        return NextResponse.json({
            success: true,
            authenticated: true,
            user: { username: payload.username, role: payload.role }
        });
    } catch {
        return NextResponse.json({ success: false, authenticated: false }, { status: 401 });
    }
}

// Logout
export async function DELETE() {
    const response = NextResponse.json({ success: true });
    response.cookies.delete('auth-token');
    return response;
}
