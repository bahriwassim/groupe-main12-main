import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

/**
 * Check if path is a static asset
 */
function isStaticAsset(pathname: string): boolean {
  // Next.js static files
  if (pathname.startsWith('/_next/')) return true
  if (pathname.startsWith('/api/_next/')) return true
  
  // Common static file extensions
  const staticExtensions = /\.(jpg|jpeg|png|gif|svg|ico|css|js|woff|woff2|ttf|eot|map)$/i
  return staticExtensions.test(pathname)
}

/**
 * Check if path is public (no auth required)
 */
function isPublicPath(pathname: string): boolean {
  // Exact match for root
  if (pathname === '/') return true
  
  // Check other public paths
  const publicPaths = ['/connexion', '/login', '/register']
  return publicPaths.some(path => pathname.startsWith(path))
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Skip middleware for static assets
  if (isStaticAsset(pathname)) {
    return NextResponse.next()
  }

  // Skip middleware for public paths
  if (isPublicPath(pathname)) {
    return NextResponse.next()
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  console.log('Middleware - Supabase URL:', supabaseUrl ? 'Present' : 'MISSING')

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error('Missing Supabase environment variables in middleware')
    return NextResponse.next()
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value,
            ...options,
          })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({
            name,
            value,
            ...options,
          })
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({
            name,
            value: '',
            ...options,
          })
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          response.cookies.set({
            name,
            value: '',
            ...options,
          })
        },
      },
    }
  )

  // Check authentication
  let session = null
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError) {
      console.log('Middleware - No user or auth error:', userError.message)
    } else if (user) {
      // If we have a user, we consider we have a session for the purpose of this check
      // (Supabase SSR handles session internally)
      session = user
    }
  } catch (e) {
    console.error('Middleware - Critical auth fetch error:', e)
  }

  // Add security headers
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')

  // Backoffice routes stay reachable by direct URL without forced redirection.
  // Pages that need authentication should handle the missing session themselves.
  if (!session) {
    return response
  }

  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt (meta files)
     */
    '/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)',
  ],
}
