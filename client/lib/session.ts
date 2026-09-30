import { cookies } from "next/headers";

const ACCESS_TOKEN_NAME = "accessToken";
const REFRESH_TOKEN_NAME = "refreshToken";

// Security configuration for cookies
const cookieOptions = {
  httpOnly: true, // invisible to client-side JS (prevents XSS)
  secure: process.env.NODE_ENV === "production", // HTTPS only in production
  sameSite: "lax" as const,
  path: "/",
};

/**
 * Saves access and refresh tokens securely in client cookies.
 * Supports persistent 30-day sessions when rememberMe is true.
 */
export async function setSession(
  accessToken: string,
  refreshToken: string,
  rememberMe = true,
) {
  const cookieStore = await cookies();

  const accessMaxAge = rememberMe
    ? 30 * 24 * 60 * 60 // 30 days
    : 24 * 60 * 60; // 1 day

  const refreshMaxAge = rememberMe
    ? 30 * 24 * 60 * 60 // 30 days
    : 7 * 24 * 60 * 60; // 7 days

  // Set Access Token
  cookieStore.set(ACCESS_TOKEN_NAME, accessToken, {
    ...cookieOptions,
    maxAge: accessMaxAge,
  });

  // Set Refresh Token
  cookieStore.set(REFRESH_TOKEN_NAME, refreshToken, {
    ...cookieOptions,
    maxAge: refreshMaxAge,
  });
}

/**
 * Retrieves the current access and refresh tokens from cookies.
 * Runs on the server side.
 */
export async function getSession() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_TOKEN_NAME)?.value || null;
  const refreshToken = cookieStore.get(REFRESH_TOKEN_NAME)?.value || null;

  return { accessToken, refreshToken };
}

/**
 * Removes auth cookies, effectively signing the user out.
 * Runs on the server side.
 */
export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(ACCESS_TOKEN_NAME);
  cookieStore.delete(REFRESH_TOKEN_NAME);
}
