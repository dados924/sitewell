import "server-only";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { AUTH_STUB_SQL, MIGRATION_SQL } from "./sql-bundle";
import { env, isDemo } from "@/lib/env";

export type Row = Record<string, any>;
export interface Q {
  /** Parameterized query. Always use $1..$n, never string interpolation. */
  q<T extends Row = Row>(sql: string, params?: unknown[]): Promise<T[]>;
  one<T extends Row = Row>(sql: string, params?: unknown[]): Promise<T | null>;
}
interface Driver {
  tx<T>(fn: (q: Q) => Promise<T>): Promise<T>;
}

function wrap(run: (sql: string, params: unknown[]) => Promise<Row[]>): Q {
  return {
    q: (sql, params = []) => run(sql, params) as any,
    one: async (sql, params = []) => ((await run(sql, params))[0] as any) ?? null,
  };
}

async function pgliteDriver(): Promise<Driver> {
  const { PGlite } = await import("@electric-sql/pglite");
  // Kept under node_modules/.cache so dev file-watchers ignore it. On serverless hosts it lives in memory.
  const dir = process.env.VERCEL ? "memory://" : process.env.PGLITE_DIR || path.join(process.cwd(), "node_modules", ".cache", "sitewell-pglite");
  let db: InstanceType<typeof PGlite>;
  if (dir.startsWith("memory:")) {
    // Worker runtime: no fs, so pass wasm + data inline. Cloudflare Workers
    // disallow `new WebAssembly.Module(bytes)`, so the wasm arrives as a
    // pre-compiled module import (uploaded as a wasm part of the Worker).
    // The specifier is hidden from bundlers so it survives to runtime.
    const { PGLITE_WASM_B64, PGLITE_DATA_B64 } = await import("./pglite-assets");
    const toBytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    let wasmModule: WebAssembly.Module | undefined;
    try {
      const dynImport = new Function("s", "return import(s)") as (s: string) => Promise<any>;
      const mod = await dynImport("./pglite.wasm?module");
      wasmModule = (mod.default ?? mod) as WebAssembly.Module;
    } catch {
      wasmModule = new WebAssembly.Module(toBytes(PGLITE_WASM_B64));
    }
    const fsBundle = new Blob([toBytes(PGLITE_DATA_B64)]);
    db = new PGlite("memory://", { fsBundle, wasmModule } as any);
  } else {
    await mkdir(dir, { recursive: true });
    db = new PGlite(dir);
  }
  await db.waitReady;
  const ready = await db.query<{ ok: boolean }>(
    "select to_regclass('public.profiles') is not null as ok",
  );
  if (!ready.rows[0]?.ok) {
    const root = process.cwd();
    await db.exec(AUTH_STUB_SQL);
    await db.exec(MIGRATION_SQL);
    await db.exec(`grant usage on schema public to authenticated;
      grant all on all tables in schema public to authenticated;
      grant usage on all sequences in schema public to authenticated;`);
  }
  // PGlite is single-connection; serialize transactions.
  let chain: Promise<unknown> = Promise.resolve();
  return {
    tx<T>(fn: (q: Q) => Promise<T>) {
      const next = chain.then(() =>
        db.transaction(async (t) => fn(wrap(async (s, p) => (await t.query(s, p as any[])).rows as Row[]))),
      );
      chain = next.catch(() => undefined);
      return next as Promise<T>;
    },
  };
}

async function postgresDriver(): Promise<Driver> {
  const { default: postgres } = await import("postgres");
  // Supabase pooler (transaction mode) does not support prepared statements.
  const sql = postgres(env.databaseUrl, { prepare: false, max: 3, idle_timeout: 20, connect_timeout: 10 });
  return {
    tx<T>(fn: (q: Q) => Promise<T>) {
      return sql.begin(async (t) => fn(wrap(async (s, p) => (await t.unsafe(s, p as any[])) as unknown as Row[]))) as Promise<T>;
    },
  };
}

const g = globalThis as unknown as { __swDriver?: Promise<Driver> };
function driver(): Promise<Driver> {
  g.__swDriver ??= (isDemo ? pgliteDriver() : postgresDriver()).catch((e) => { g.__swDriver = undefined; throw e; });
  return g.__swDriver;
}

/** Runs as the signed-in member. Postgres RLS enforces ownership. */
export async function asUser<T>(userId: string, fn: (q: Q) => Promise<T>): Promise<T> {
  return (await driver()).tx(async (q) => {
    await q.q("select set_config('request.jwt.claims', $1, true)", [
      JSON.stringify({ sub: userId, role: "authenticated" }),
    ]);
    await q.q("set local role authenticated");
    return fn(q);
  });
}

/** Server-only system access (public pages, rate limits, auth). Keep these queries narrow. */
export async function asService<T>(fn: (q: Q) => Promise<T>): Promise<T> {
  return (await driver()).tx(fn);
}
