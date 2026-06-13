import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

function getJwtSecret(): Uint8Array {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('JWT_SECRET environment variable is required');
    }
    return new TextEncoder().encode(secret);
}

export async function verifyAuth(request: NextRequest): Promise<boolean> {
    try {
        const token = request.cookies.get('auth-token')?.value;
        if (!token) return false;
        await jwtVerify(token, getJwtSecret());
        return true;
    } catch {
        return false;
    }
}

export function unauthorizedResponse(): NextResponse {
    return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
    );
}

export { getJwtSecret };
