import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

export async function GET() {
    if (process.env.NODE_ENV === 'production') {
        return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    // Try to update all items that don't have is_favourite set
    // This will fail gracefully if the column doesn't exist
    const { data, error } = await supabase
        .from('clothing_items')
        .update({ is_favourite: false })
        .is('is_favourite', null)
        .select('id')

    if (error) {
        return NextResponse.json({
            error: error.message,
            hint: 'You need to add the is_favourite column manually. Go to Supabase Dashboard > Table Editor > clothing_items > Add Column: is_favourite (boolean, default: false)'
        }, { status: 500 })
    }

    return NextResponse.json({
        success: true,
        updated: data?.length || 0,
        message: 'is_favourite column is ready!'
    })
}
