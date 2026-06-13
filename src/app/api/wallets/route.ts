import { NextRequest, NextResponse } from 'next/server';
import { Wallet } from '@/lib/supabase';
import { successResponse, errorResponse, requireSupabase } from '@/lib/api';
import { isValidAddress } from '@/lib/wallet-utils';

// GET - List all wallets
export async function GET() {
    try {
        const db = requireSupabase();
        if (db instanceof NextResponse) return db;

        const { data: wallets, error } = await db
            .from('wallets')
            .select('*')
            .order('name', { ascending: true });

        if (error) throw error;

        return successResponse({ wallets });
    } catch (error) {
        console.error('GET wallets error:', error);
        return errorResponse('Failed to fetch wallets');
    }
}

// POST - Add new wallet
export async function POST(request: NextRequest) {
    try {
        const db = requireSupabase();
        if (db instanceof NextResponse) return db;

        const body = await request.json();
        const { name, address } = body;

        if (!name || !address) {
            return errorResponse('Name and address required', 400);
        }

        if (!isValidAddress(address)) {
            return errorResponse('Invalid wallet address format', 400);
        }

        const { data: wallet, error } = await db
            .from('wallets')
            .insert([{
                name,
                address: address.toLowerCase(),
                balance: 0,
                is_active: true
            }])
            .select()
            .single();

        if (error) {
            if (error.code === '23505') {
                return errorResponse('Wallet address already exists', 400);
            }
            throw error;
        }

        return successResponse({ wallet });
    } catch (error) {
        console.error('POST wallet error:', error);
        return errorResponse('Failed to add wallet');
    }
}

// PUT - Update wallet
export async function PUT(request: NextRequest) {
    try {
        const db = requireSupabase();
        if (db instanceof NextResponse) return db;

        const body = await request.json();
        const { id, name, address, is_active } = body;

        if (!id) {
            return errorResponse('Wallet ID required', 400);
        }

        const updateData: Partial<Wallet> = {};
        if (name !== undefined) updateData.name = name;
        if (address !== undefined) updateData.address = address.toLowerCase();
        if (is_active !== undefined) updateData.is_active = is_active;

        const { data: wallet, error } = await db
            .from('wallets')
            .update(updateData)
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;

        return successResponse({ wallet });
    } catch (error) {
        console.error('PUT wallet error:', error);
        return errorResponse('Failed to update wallet');
    }
}

// DELETE - Remove wallet
export async function DELETE(request: NextRequest) {
    try {
        const db = requireSupabase();
        if (db instanceof NextResponse) return db;

        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        if (!id) {
            return errorResponse('Wallet ID required', 400);
        }

        const { error } = await db
            .from('wallets')
            .delete()
            .eq('id', id);

        if (error) throw error;

        return successResponse();
    } catch (error) {
        console.error('DELETE wallet error:', error);
        return errorResponse('Failed to delete wallet');
    }
}
