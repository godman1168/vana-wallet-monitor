import { NextRequest, NextResponse } from 'next/server';
import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { getJwtSecret } from '@/lib/auth';

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'administrator';
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH || '';

export async function POST(request: NextRequest) {
    try {
        if (!ADMIN_PASSWORD_HASH) {
            console.error('ADMIN_PASSWORD_HASH environment variable is not set');
            return NextResponse.json({ success: false, error: 'Server misconfigured' }, { status: 500 });
        }

        const body = await request.json();
        const { username, password } = body;

        if (!username || !password) {
            return NextResponse.json({ success: false, error: 'Username and password required' }, { status: 400 });
        }

        if (username !== ADMIN_USERNAME || !bcrypt.compareSync(password, ADMIN_PASSWORD_HASH)) {
            return NextResponse.json({ success: false, error: 'Invalid credentials' }, { status: 401 });
        }

        const token = await new SignJWT({ username, role: 'admin' })
            .setProtectedHeader({ alg: 'HS256' })
            .setIssuedAt()
            .setExpirationTime('24h')
            .sign(getJwtSecret());

        const response = NextResponse.json({ success: true, token });

        response.cookies.set('auth-token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 86400,
        });

        return response;
    } catch (error) {
        console.error('Auth error:', error);
        return NextResponse.json({ success: false, error: 'Authentication failed' }, { status: 500 });
    }
}

export async function GET(request: NextRequest) {
    try {
        const token = request.cookies.get('auth-token')?.value;

        if (!token) {
            return NextResponse.json({ success: false, authenticated: false }, { status: 401 });
        }

        const { payload } = await jwtVerify(token, getJwtSecret());

        return NextResponse.json({
            success: true,
            authenticated: true,
            user: { username: payload.username, role: payload.role }
        });
    } catch {
        return NextResponse.json({ success: false, authenticated: false }, { status: 401 });
    }
}

export async function DELETE() {
    const response = NextResponse.json({ success: true });
    response.cookies.delete('auth-token');
    return response;
}
