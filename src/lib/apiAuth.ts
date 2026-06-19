import { NextResponse } from 'next/server'
import { createSupabaseServerClient } from './supabaseServer'

export async function requireApiUser(expectedUserId?: string | null) {
    const supabase = await createSupabaseServerClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return {
            user: null,
            error: NextResponse.json({ error: 'Authentication required.' }, { status: 401 }),
        }
    }

    if (expectedUserId && expectedUserId !== user.id) {
        return {
            user: null,
            error: NextResponse.json({ error: 'You can only access your own account data.' }, { status: 403 }),
        }
    }

    return { user, error: null }
}
