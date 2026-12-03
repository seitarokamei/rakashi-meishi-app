import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const loginPage = request.nextUrl.pathname === '/login';
  const redirect = (path: string) => {
    const result = NextResponse.redirect(new URL(path, request.url));
    response.cookies.getAll().forEach((cookie) => result.cookies.set(cookie));
    result.headers.set('Cache-Control', 'private, no-store');
    return result;
  };

  // OAuth and email callbacks exchange a code before a login session exists.
  // API route handlers enforce membership themselves and return HTTP status codes.
  if (request.nextUrl.pathname.startsWith('/auth/')) {
    response.headers.set('Cache-Control', 'private, no-store');
    response.headers.set('Referrer-Policy', 'no-referrer');
    return response;
  }
  if (request.nextUrl.pathname.startsWith('/api/')) return response;

  try {
    const client = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookies) {
          cookies.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });
    const { data: { user } } = await client.auth.getUser();
    if (!user) return loginPage ? response : redirect('/login');
    const { data: member, error } = await client.rpc('is_meishi_member');
    if (error) return loginPage ? response : redirect('/login?reason=unavailable');
    if (member !== true) return loginPage ? response : redirect('/login?reason=denied');
    if (loginPage && request.method === 'GET') return redirect('/');
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  } catch {
    return loginPage ? response : redirect('/login?reason=unavailable');
  }
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon\\.ico|manifest\\.webmanifest|app-icon-(?:192|512)\\.png|apple-touch-icon\\.png).*)'],
};
