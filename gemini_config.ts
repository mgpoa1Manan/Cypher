/**
 * @file gemini_config.ts
 * @description Dedicated Gemini API configuration file for CYPHER Assistant.
 * 
 * Paste your Gemini API key below. CYPHER imports and uses these constants
 * for all conversational reasoning and intelligence requests.
 */

// Paste your private Gemini API key here
export const GEMINI_API_KEY = "PASTE_YOUR_GEMINI_API_KEY_HERE";

// Configurable Gemini model identifier (defaulting to latest responsive Gemini 3.8 Flash)
export const GEMINI_MODEL = "gemini-3.8-flash";

/**
 * Gets the current active client-provided API key from localStorage or hardcoded config
 */
export function getActiveApiKey(): string {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('cypher_gemini_api_key');
    if (stored && isConfiguredApiKey(stored)) {
      return stored.trim();
    }
  }
  return GEMINI_API_KEY;
}

export function setActiveApiKey(key: string): void {
  if (typeof window !== 'undefined') {
    if (key && key.trim()) {
      localStorage.setItem('cypher_gemini_api_key', key.trim());
    } else {
      localStorage.removeItem('cypher_gemini_api_key');
    }
  }
}

/**
 * Helper to determine if a valid user key has been provided in this config file
 * or via server environment.
 */
export function isConfiguredApiKey(key: string): boolean {
  if (!key) return false;
  const trimmed = key.trim();
  return (
    trimmed.length > 8 &&
    trimmed !== "PASTE_YOUR_GEMINI_API_KEY_HERE" &&
    trimmed !== "MY_GEMINI_API_KEY"
  );
}
