/**
 * Shared Supabase environment getters supporting both modern Supabase API key
 * naming (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`) and
 * legacy names (`NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`).
 *
 * Public getters reference static `process.env.NEXT_PUBLIC_*` properties so Next.js
 * safely inlines them into browser bundles when needed, while server secret getters
 * read non-public environment variables strictly on the server.
 */

export function getSupabaseUrl(): string {
  return (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
}

export function getSupabasePublishableKey(): string {
  const publishableKey = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "").trim();
  if (publishableKey.length > 0) {
    return publishableKey;
  }
  return (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();
}

export function getSupabaseSecretKey(): string {
  const secretKey = (process.env.SUPABASE_SECRET_KEY ?? "").trim();
  if (secretKey.length > 0) {
    return secretKey;
  }
  return (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
}

/**
 * Helper to determine if Supabase public client environment variables are configured.
 */
export function isSupabaseConfigured(): boolean {
  const url = getSupabaseUrl();
  const publicKey = getSupabasePublishableKey();
  return Boolean(url.length > 0 && publicKey.length > 0);
}

/**
 * Helper to determine if server-only Supabase admin credentials are configured.
 */
export function isSupabaseAdminConfigured(): boolean {
  const url = getSupabaseUrl();
  const secretKey = getSupabaseSecretKey();
  return Boolean(url.length > 0 && secretKey.length > 0);
}
