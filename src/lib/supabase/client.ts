import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createFakeClient } from "@/lib/demo/fake-client";

/** Set NEXT_PUBLIC_DEMO=1 to run the app with in-memory sample data (no Supabase needed). */
export const DEMO = process.env.NEXT_PUBLIC_DEMO === "1";

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (!client) {
    client = DEMO
      ? (createFakeClient() as unknown as SupabaseClient)
      : createBrowserClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        );
  }
  return client;
}
