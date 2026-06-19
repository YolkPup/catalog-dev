import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// Routes that don't require authentication
const PUBLIC_ROUTES = [
    '/',
    '/login',
    '/signup',
    '/onboarding-start',
    '/forgot-password',
    '/reset-password',
    '/auth/callback',
    '/auth/confirm',
    '/pricing',
    '/privacy',
    '/terms',
    '/refund',
]

// API routes that don't require authentication
const PUBLIC_API_ROUTES = [
    '/api/razorpay/webhook',
]

const AUTH_ENTRY_ROUTES = [
    '/',
    '/login',
    '/signup',
    '/onboarding-start',
]

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl

    // Allow static files, images, and Next.js internals
    if (
        pathname.startsWith('/_next') ||
        pathname.startsWith('/favicon') ||
        pathname.match(/\.(svg|png|jpg|jpeg|gif|ico|webp|woff2?|ttf)$/)
    ) {
        return NextResponse.next()
    }

    // Allow public API routes
    if (PUBLIC_API_ROUTES.some(route => pathname.startsWith(route))) {
        return NextResponse.next()
    }

    // Create a Supabase client for the proxy
    let response = NextResponse.next({
        request: {
            headers: request.headers,
        },
    })

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll()
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value }) =>
                        request.cookies.set(name, value)
                    )
                    response = NextResponse.next({
                        request: {
                            headers: request.headers,
                        },
                    })
                    cookiesToSet.forEach(({ name, value, options }) =>
                        response.cookies.set(name, value, options)
                    )
                },
            },
        }
    )

    // Refresh session and check if user is authenticated
    const { data: { user } } = await supabase.auth.getUser()

    if (AUTH_ENTRY_ROUTES.includes(pathname) && user) {
        return NextResponse.redirect(new URL('/dashboard', request.url))
    }

    // Allow public routes after refreshing any existing session cookies.
    if (PUBLIC_ROUTES.includes(pathname)) {
        return response
    }

    if (!user) {
        // Redirect unauthenticated users to login
        const loginUrl = new URL('/login', request.url)
        loginUrl.searchParams.set('redirect', pathname)
        return NextResponse.redirect(loginUrl)
    }

    return response
}

export const config = {
    matcher: [
        /*
         * Match all request paths except:
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         */
        '/((?!_next/static|_next/image|favicon.ico).*)',
    ],
}
