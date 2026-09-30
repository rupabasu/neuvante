"use server";

import { apiClient, ApiError } from "@/lib/api-client";
import { setSession, clearSession } from "@/lib/session";

interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  image_url?: string | null;
  role: string;
}

// Standardized NestJS API Response Envelope
interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

interface LoginData {
  user: UserProfile;
  tokens: {
    accessToken: string;
    refreshToken: string;
  };
}

/**
 * Server Action to authenticate a user.
 * Communicates directly server-to-server with the NestJS API.
 */
export async function loginAction(payload: Record<string, any>) {
  try {
    const { email, password, rememberMe = true } = payload;

    if (!email || !password) {
      return { success: false, error: "Email and password are required" };
    }

    // Call NestJS login API endpoint
    // The NestJS backend wraps responses in a { success: true, data: ... } envelope
    const response = await apiClient.post<ApiResponse<LoginData>>(
      "auth/login",
      {
        email,
        password,
        rememberMe,
      },
    );

    if (
      !response ||
      !response.success ||
      !response.data ||
      !response.data.tokens ||
      !response.data.tokens.accessToken
    ) {
      return {
        success: false,
        error: "Server authentication returned an invalid session",
      };
    }

    const { user, tokens } = response.data;

    // Securely write JWTs into httpOnly browser cookies
    await setSession(tokens.accessToken, tokens.refreshToken, rememberMe);

    return {
      success: true,
      user,
    };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    console.error("Login Server Action Error:", error);
    return {
      success: false,
      error: "Unable to connect to the login service. Please try again later.",
    };
  }
}

/**
 * Server Action to log out a user.
 * Clears cookies on the client and notifies backend to invalidate tokens.
 */
export async function logoutAction() {
  try {
    // Notify NestJS backend of logout (clears session records)
    await apiClient.post("auth/logout").catch(() => {
      // Silently swallow errors: we want local checkout to proceed anyway
    });
  } catch {
    // Fallback error catcher
  } finally {
    // Always wipe client session cookies
    await clearSession();
  }

  return { success: true };
}

/**
 * Server Action to fetch the current authenticated user's profile.
 * Automatically forwards the JWT cookies as a Bearer token via apiClient.
 */
export async function getCurrentUser() {
  try {
    const response =
      await apiClient.get<ApiResponse<{ user: UserProfile }>>("auth/me");
    if (
      !response ||
      !response.success ||
      !response.data ||
      !response.data.user
    ) {
      return { success: false, user: null };
    }
    return { success: true, user: response.data.user };
  } catch (error) {
    // If the request fails (e.g. token expired or unauthorized), return null
    return { success: false, user: null };
  }
}

/**
 * Server Action to update the authenticated user's profile details.
 */
export async function updateProfileAction(payload: { name: string; image_url?: string; phone?: string }) {
  try {
    const response = await apiClient.put<ApiResponse<any>>("customer/profile", payload);
    if (!response || !response.success) {
      return { success: false, error: "Failed to update profile" };
    }
    return { success: true, user: response.data };
  } catch (error: any) {
    return { success: false, error: error.message || "An error occurred while updating profile" };
  }
}

/**
 * Server Action to change the authenticated user's password.
 */
export async function changePasswordAction(payload: Record<string, any>) {
  try {
    const response = await apiClient.put<ApiResponse<any>>("customer/profile/change-password", payload);
    if (response && response.success === false) {
      return { success: false, error: "Failed to change password" };
    }
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || "An error occurred while changing password" };
  }
}

/**
 * Server Action to register a new user in the NestJS backend database.
 */
export async function registerAction(payload: Record<string, any>) {
  try {
    const { name, email, password } = payload;
    if (!name || !email || !password) {
      return { success: false, error: "Name, email, and password are required" };
    }
    const response = await apiClient.post<ApiResponse<any>>("auth/register", {
      name,
      email,
      password,
    });
    if (!response || !response.success) {
      return { success: false, error: "Registration failed on server" };
    }
    return { success: true, data: response.data };
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: error.message };
    }
    console.error("Register Server Action Error:", error);
    return {
      success: false,
      error: "Unable to connect to the registration service. Please try again later.",
    };
  }
}


