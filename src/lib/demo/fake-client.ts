import { buildSeed } from "./seed";

// A tiny in-memory stand-in for the parts of supabase-js that the UI uses.
// It lets the whole app run without a backend (NEXT_PUBLIC_DEMO=1).
type Row = Record<string, unknown>;
type Pred = (r: Row) => boolean;
type Result = { data: unknown; error: { message: string } | null };

const DEMO_USER = { id: "demo", email: "vika@example.com" };

export function createFakeClient() {
  const db = buildSeed();

  class Query implements PromiseLike<Result> {
    private op: "select" | "insert" | "update" | "delete" | "upsert" = "select";
    private payload: Row | Row[] | null = null;
    private preds: Pred[] = [];
    private orderBy: { col: string; asc: boolean }[] = [];
    private max: number | null = null;
    private returning = false;
    private mode: "many" | "single" | "maybe" = "many";
    private conflict: string[] = [];

    constructor(private table: string) {
      if (!db[table]) db[table] = [];
    }

    select() { if (this.op !== "select") this.returning = true; return this; }
    insert(p: Row | Row[]) { this.op = "insert"; this.payload = p; return this; }
    update(p: Row) { this.op = "update"; this.payload = p; return this; }
    delete() { this.op = "delete"; return this; }
    upsert(p: Row | Row[], o?: { onConflict?: string }) {
      this.op = "upsert"; this.payload = p;
      this.conflict = (o?.onConflict ?? "id").split(",").map((s) => s.trim());
      return this;
    }
    eq(c: string, v: unknown) { this.preds.push((r) => r[c] === v); return this; }
    neq(c: string, v: unknown) { this.preds.push((r) => r[c] !== v); return this; }
    gte(c: string, v: unknown) { this.preds.push((r) => (r[c] as string) >= (v as string)); return this; }
    lte(c: string, v: unknown) { this.preds.push((r) => (r[c] as string) <= (v as string)); return this; }
    gt(c: string, v: unknown) { this.preds.push((r) => (r[c] as string) > (v as string)); return this; }
    lt(c: string, v: unknown) { this.preds.push((r) => (r[c] as string) < (v as string)); return this; }
    in(c: string, v: unknown[]) { this.preds.push((r) => v.includes(r[c])); return this; }
    order(col: string, o?: { ascending?: boolean }) { this.orderBy.push({ col, asc: o?.ascending !== false }); return this; }
    limit(n: number) { this.max = n; return this; }
    single() { this.mode = "single"; return this; }
    maybeSingle() { this.mode = "maybe"; return this; }

    private match(r: Row) { return this.preds.every((p) => p(r)); }
    private fill(r: Row): Row {
      return { id: crypto.randomUUID(), user_id: DEMO_USER.id, created_at: new Date().toISOString(), ...r };
    }

    private run(): Result {
      const rows = db[this.table];
      let out: Row[] = [];
      if (this.op === "insert") {
        const list = (Array.isArray(this.payload) ? this.payload : [this.payload!]).map((r) => this.fill(r));
        rows.push(...list);
        out = list;
      } else if (this.op === "upsert") {
        const list = Array.isArray(this.payload) ? this.payload : [this.payload!];
        for (const item of list) {
          const hit = rows.find((r) => this.conflict.every((c) => r[c] === item[c]));
          if (hit) { Object.assign(hit, item); out.push(hit); }
          else { const row = this.fill(item); rows.push(row); out.push(row); }
        }
      } else if (this.op === "update") {
        out = rows.filter((r) => this.match(r));
        out.forEach((r) => Object.assign(r, this.payload));
      } else if (this.op === "delete") {
        out = rows.filter((r) => this.match(r));
        db[this.table] = rows.filter((r) => !this.match(r));
      } else {
        out = rows.filter((r) => this.match(r));
      }
      for (const { col, asc } of [...this.orderBy].reverse()) {
        out = [...out].sort((a, b) => {
          const x = a[col] as string | number, y = b[col] as string | number;
          return (x > y ? 1 : x < y ? -1 : 0) * (asc ? 1 : -1);
        });
      }
      if (this.max != null) out = out.slice(0, this.max);

      const wantsRows = this.op === "select" || this.returning;
      if (!wantsRows) return { data: null, error: null };
      const copy = out.map((r) => ({ ...r }));
      if (this.mode === "single") return copy.length ? { data: copy[0], error: null } : { data: null, error: { message: "No rows" } };
      if (this.mode === "maybe") return { data: copy[0] ?? null, error: null };
      return { data: copy, error: null };
    }

    then<A = Result, B = never>(
      ok?: ((v: Result) => A | PromiseLike<A>) | null,
      fail?: ((e: unknown) => B | PromiseLike<B>) | null,
    ) {
      return Promise.resolve().then(() => this.run()).then(ok, fail);
    }
  }

  return {
    from: (table: string) => new Query(table),
    auth: {
      getUser: async () => ({ data: { user: DEMO_USER }, error: null }),
      getSession: async () => ({ data: { session: { user: DEMO_USER } }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: async () => ({ error: null }),
      signInWithPassword: async () => ({ data: {}, error: null }),
      signUp: async () => ({ data: {}, error: null }),
      signInWithOAuth: async () => ({ data: {}, error: null }),
      resetPasswordForEmail: async () => ({ data: {}, error: null }),
    },
  };
}
