import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import type { SupabaseClient } from '@supabase/supabase-js';

export function successResponse(data: Record<string, unknown> = {}) {
    return NextResponse.json({ success: true, ...data });
}

export function errorResponse(error: string, status = 500) {
    return NextResponse.json({ success: false, error }, { status });
}

/**
 * Returns the supabase admin client or an error response if not configured.
 * Usage: const db = requireSupabase(); if (db instanceof NextResponse) return db;
 */
export function requireSupabase(): SupabaseClient | NextResponse {
    if (!supabaseAdmin) {
        return errorResponse('Database not configured');
    }
    return supabaseAdmin;
}

type ApiHandler = (...args: never[]) => Promise<NextResponse>;

/**
 * Wraps an API route handler with standardized error logging/response.
 */
export function withErrorHandler(label: string, handler: ApiHandler): ApiHandler {
    return async (...args: never[]) => {
        try {
            return await handler(...args);
        } catch (error) {
            console.error(`${label}:`, error);
            return errorResponse(String(error));
        }
    };
}
