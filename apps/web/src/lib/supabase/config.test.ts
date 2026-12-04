import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  getSupabaseUrl,
  getSupabasePublishableKey,
  getSupabaseSecretKey,
  isSupabaseConfigured,
  isSupabaseAdminConfigured,
} from "./config";

describe("Supabase Environment Config Helpers", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.SUPABASE_SECRET_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("reports false when Supabase variables are empty or missing", () => {
    expect(isSupabaseConfigured()).toBe(false);
    expect(isSupabaseAdminConfigured()).toBe(false);
    expect(getSupabaseUrl()).toBe("");
    expect(getSupabasePublishableKey()).toBe("");
    expect(getSupabaseSecretKey()).toBe("");
  });

  it("supports modern NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://kwlfjclyqpefmaqlsonu.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_sample_key";

    expect(getSupabaseUrl()).toBe("https://kwlfjclyqpefmaqlsonu.supabase.co");
    expect(getSupabasePublishableKey()).toBe("sb_publishable_sample_key");
    expect(isSupabaseConfigured()).toBe(true);
    expect(isSupabaseAdminConfigured()).toBe(false);
  });

  it("preserves backward-compatible support for legacy NEXT_PUBLIC_SUPABASE_ANON_KEY", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://xyzcompany.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key-sample";

    expect(getSupabasePublishableKey()).toBe("anon-key-sample");
    expect(isSupabaseConfigured()).toBe(true);
    expect(isSupabaseAdminConfigured()).toBe(false);
  });

  it("prefers NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY over legacy ANON_KEY when both are set", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://kwlfjclyqpefmaqlsonu.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_primary";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-legacy";

    expect(getSupabasePublishableKey()).toBe("sb_publishable_primary");
  });

  it("supports both SUPABASE_SECRET_KEY and legacy SUPABASE_SERVICE_ROLE_KEY for server admin client", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://kwlfjclyqpefmaqlsonu.supabase.co";

    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-key-sample";
    expect(getSupabaseSecretKey()).toBe("service-role-key-sample");
    expect(isSupabaseAdminConfigured()).toBe(true);

    process.env.SUPABASE_SECRET_KEY = "sb_secret_primary_key";
    expect(getSupabaseSecretKey()).toBe("sb_secret_primary_key");
    expect(isSupabaseAdminConfigured()).toBe(true);
  });
});
