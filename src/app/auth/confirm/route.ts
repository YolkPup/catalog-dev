import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerClient } from '../../../lib/supabaseServer'

export async function GET(request: NextRequest) {
    const { searchParams, origin } = new URL(request.url)
    const token_hash = searchParams.get('token_hash')
    const type = searchParams.get('type') as
        | 'signup'
        | 'email'
        | 'recovery'
        | 'invite'
        | 'magiclink'
        | null

    if (token_hash && type) {
        const supabase = await createSupabaseServerClient()

        const { error } = await supabase.auth.verifyOtp({
            token_hash,
            type,
        })

        if (!error) {
            return NextResponse.redirect(`${origin}/dashboard`)
        }
    }

    // If verification fails or missing params, redirect to login with error
    return NextResponse.redirect(`${origin}/login?error=verification_failed`)
}
