import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/better-auth.config';

// Define protected routes
const protectedRoutes = ['/record', '/sessions'];
const authRoutes = ['/login', '/signup'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check if the current path is a protected route
  const isProtectedRoute = protectedRoutes.some(route => 
    pathname.startsWith(route)
  );

  // Check if the current path is an auth route
  const isAuthRoute = authRoutes.some(route => 
    pathname.startsWith(route)
  );

  try {
    // Get session from the request
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    // If user is authenticated and trying to access auth routes, redirect to dashboard
    if (session && isAuthRoute) {
      return NextResponse.redirect(new URL('/record', request.url));
    }

    // If user is not authenticated and trying to access protected routes, redirect to login
    if (!session && isProtectedRoute) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Allow the request to continue
    return NextResponse.next();
  } catch (error) {
    console.error('Middleware error:', error);
    
    // If there's an error and it's a protected route, redirect to login
    if (isProtectedRoute) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(loginUrl);
    }

    // For non-protected routes, allow the request to continue
    return NextResponse.next();
  }
}

export const config = {
  runtime: 'nodejs', // Force Node.js runtime for Prisma Client compatibility
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!api|_next/static|_next/image|favicon.ico|public).*)',
  ],
};