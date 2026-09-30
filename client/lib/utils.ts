import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Base server URL — strips /api/v1 from the API URL to get the file server root
const SERVER_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"
).replace(/\/api\/v1\/?$/, "");

export function resolveImageUrl(url: string | null | undefined): string {
  if (!url) return "/placeholder.svg";
  // Already a full URL or blob — use as-is
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("blob:")) {
    return url;
  }
  // Relative upload path — prepend the backend server base URL
  if (url.startsWith("/uploads/") || url.startsWith("uploads/")) {
    const cleanUrl = url.startsWith("/") ? url : `/${url}`;
    return `${SERVER_BASE_URL}${cleanUrl}`;
  }
  return url;
}
