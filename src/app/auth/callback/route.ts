import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServerClient } from '../../../lib/supabaseServer'

export async function GET(request: NextRequest) {
    const { searchParams, origin } = new URL(request.url)
    const code = searchParams.get('code')

    if (code) {
        const supabase = await createSupabaseServerClient()

        const { error } = await supabase.auth.exchangeCodeForSession(code)

        if (!error) {
            // Session is now set. Get the user and ensure a profile exists.
            const { data: { user } } = await supabase.auth.getUser()

            if (user) {
                // Check if profile already exists
                const { data: existingProfile } = await supabase
                    .from('profiles')
                    .select('id')
                    .eq('id', user.id)
                    .single()

                if (!existingProfile) {
                    // Auto-create profile from Google metadata
                    const fullName =
                        user.user_metadata?.full_name ||
                        user.user_metadata?.name ||
                        user.email?.split('@')[0] ||
                        ''

                    await supabase.from('profiles').upsert({
                        id: user.id,
                        name: fullName,
                        email: user.email,
                    })
                }
            }

            return NextResponse.redirect(`${origin}/dashboard`)
        }
    }

    // If code exchange failed or no code, redirect to login with an error
    return NextResponse.redirect(`${origin}/login?error=auth`)
}
