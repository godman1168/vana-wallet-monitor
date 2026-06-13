import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin, Wallet } from '@/lib/supabase';
import { verifyAuth, unauthorizedResponse } from '@/lib/auth';

const ADDRESS_REGEX = /^0x[a-fA-F0-9]{40}$/;

// GET - List all wallets (public read is fine)
export async function GET() {
    try {
        if (!supabaseAdmin) {
            return NextResponse.json({ success: false, error: 'Database not configured' }, { status: 500 });
        }

        const { data: wallets, error } = await supabaseAdmin
            .from('wallets')
            .select('*')
            .order('name', { ascending: true });

        if (error) throw error;

        return NextResponse.json({ success: true, wallets });
    } catch (error) {
        console.error('GET wallets error:', error);
        return NextResponse.json({ success: false, error: 'Failed to fetch wallets' }, { status: 500 });
    }
}

// POST - Add new wallet (requires auth)
export async function POST(request: NextRequest) {
    try {
        if (!await verifyAuth(request)) return unauthorizedResponse();

        if (!supabaseAdmin) {
            return NextResponse.json({ success: false, error: 'Database not configured' }, { status: 500 });
        }

        const body = await request.json();
        const { name, address } = body;

        if (!name || !address) {
            return NextResponse.json({ success: false, error: 'Name and address required' }, { status: 400 });
        }

        if (!ADDRESS_REGEX.test(address)) {
            return NextResponse.json({ success: false, error: 'Invalid wallet address format' }, { status: 400 });
        }

        const { data: wallet, error } = await supabaseAdmin
            .from('wallets')
            .insert([{
                name: String(name).slice(0, 100),
                address: address.toLowerCase(),
                balance: 0,
                is_active: true
            }])
            .select()
            .single();

        if (error) {
            if (error.code === '23505') {
                return NextResponse.json({ success: false, error: 'Wallet address already exists' }, { status: 400 });
            }
            throw error;
        }

        return NextResponse.json({ success: true, wallet });
    } catch (error) {
        console.error('POST wallet error:', error);
        return NextResponse.json({ success: false, error: 'Failed to add wallet' }, { status: 500 });
    }
}

// PUT - Update wallet (requires auth)
export async function PUT(request: NextRequest) {
    try {
        if (!await verifyAuth(request)) return unauthorizedResponse();

        if (!supabaseAdmin) {
            return NextResponse.json({ success: false, error: 'Database not configured' }, { status: 500 });
        }

        const body = await request.json();
        const { id, name, address, is_active } = body;

        if (!id) {
            return NextResponse.json({ success: false, error: 'Wallet ID required' }, { status: 400 });
        }

        if (address !== undefined && !ADDRESS_REGEX.test(address)) {
            return NextResponse.json({ success: false, error: 'Invalid wallet address format' }, { status: 400 });
        }

        const updateData: Partial<Wallet> = {};
        if (name !== undefined) updateData.name = String(name).slice(0, 100);
        if (address !== undefined) updateData.address = address.toLowerCase();
        if (is_active !== undefined) updateData.is_active = is_active;

        const { data: wallet, error } = await supabaseAdmin
            .from('wallets')
            .update(updateData)
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;

        return NextResponse.json({ success: true, wallet });
    } catch (error) {
        console.error('PUT wallet error:', error);
        return NextResponse.json({ success: false, error: 'Failed to update wallet' }, { status: 500 });
    }
}

// DELETE - Remove wallet (requires auth)
export async function DELETE(request: NextRequest) {
    try {
        if (!await verifyAuth(request)) return unauthorizedResponse();

        if (!supabaseAdmin) {
            return NextResponse.json({ success: false, error: 'Database not configured' }, { status: 500 });
        }

        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ success: false, error: 'Wallet ID required' }, { status: 400 });
        }

        const { error } = await supabaseAdmin
            .from('wallets')
            .delete()
            .eq('id', id);

        if (error) throw error;

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('DELETE wallet error:', error);
        return NextResponse.json({ success: false, error: 'Failed to delete wallet' }, { status: 500 });
    }
}
