import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Helper function to get the correct base path for API calls
export function getBasePath() {
  return process.env.NODE_ENV === "production" ? "/kanban-board" : ""
}

// Helper function for API URLs
export function getApiUrl(endpoint: string) {
  const basePath = getBasePath()
  return `${basePath}/api${endpoint}`
}
