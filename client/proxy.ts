import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

interface JwtPayload {
  sub?: string;
  email?: string;
  role?: string;
  exp?: number;
}

/**
 * Edge-compatible, pure JS JWT decoder.
 * Decodes the JWT base64url payload without using heavy Node.js libraries.
 */
function decodeJwt(token: string): JwtPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const payload = parts[1];
    // Base64url to Base64 conversions
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    // Decode base64 UTF-8 string securely
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join(""),
    );
    return JSON.parse(jsonPayload) as JwtPayload;
  } catch {
    return null;
  }
}

/**
 * Next.js Middleware to handle Route Protection and RBAC (Role-Based Access Control)
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const accessToken = request.cookies.get("accessToken")?.value;

  let decodedToken: JwtPayload | null = null;
  let isTokenExpired = true;

  if (accessToken) {
    decodedToken = decodeJwt(accessToken);
    if (decodedToken && decodedToken.exp) {
      // Compare expiration (seconds vs milliseconds)
      isTokenExpired = decodedToken.exp * 1000 < Date.now();
    }
  }

  const isAuthenticated = accessToken && !isTokenExpired;

  // 1. Admin Portal Protection (/admin/:path*)
  if (pathname.startsWith("/admin")) {
    if (!isAuthenticated) {
      const loginUrl = new URL("/login", request.url);
      // Pass original destination path to redirect back on successful login
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const userRole = decodedToken?.role;
    const hasAdminAccess =
      userRole === "ADMIN" ||
      userRole === "SUPER_ADMIN" ||
      userRole === "STAFF";

    if (!hasAdminAccess) {
      // Redirect standard CUSTOMER role to the store home page
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  // 2. Customer Profile Protection (/profile/:path*)
  if (pathname.startsWith("/profile")) {
    if (!isAuthenticated) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
    // Allow both customers and admins to access /profile
  }

  // 3. Guest Only Routes (/login, /register)
  // Redirect logged-in users away from these pages
  if (pathname.startsWith("/login") || pathname.startsWith("/register")) {
    if (isAuthenticated) {
      const userRole = decodedToken?.role;
      const isAdminOrStaff =
        userRole === "ADMIN" ||
        userRole === "SUPER_ADMIN" ||
        userRole === "STAFF";

      if (isAdminOrStaff) {
        return NextResponse.redirect(new URL("/admin", request.url));
      }
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return NextResponse.next();
}

/**
 * Middleware matcher definition.
 * Tells Next.js to only trigger this middleware on exact protected routing groups.
 */
export const config = {
  matcher: ["/admin/:path*", "/profile/:path*", "/login", "/register"],
};
