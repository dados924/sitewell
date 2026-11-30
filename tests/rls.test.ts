import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

async function setup() {
  const db = new PGlite();
  await db.exec(readFileSync("supabase/local/auth-stub.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/0001_init.sql", "utf8"));
  await db.exec(`grant usage on schema public to authenticated; grant all on all tables in schema public to authenticated;
    grant usage on all sequences in schema public to authenticated;`);
  await db.exec(`insert into auth.users(id,email) values ('${A}','a@example.com'),('${B}','b@example.com');
    insert into public.profiles(id,email) values ('${A}','a@example.com'),('${B}','b@example.com');`);
  const as = (u: string) => <T>(fn: (t: any) => Promise<T>) =>
    db.transaction(async (t) => {
      await t.query("select set_config('request.jwt.claims',$1,true)", [JSON.stringify({ sub: u })]);
      await t.exec("set local role authenticated");
      return fn(t);
    });
  return { db, a: as(A), b: as(B) };
}

test("members only see their own leads", async () => {
  const { a, b } = await setup();
  await a((t) => t.query("insert into leads(source,place_key,name) values('manual','k1','Bakery')"));
  const seen = await b((t) => t.query("select * from leads"));
  assert.equal(seen.rows.length, 0);
  await assert.rejects(b((t) => t.query(`insert into leads(owner,source,place_key,name) values('${A}','manual','k2','X')`)));
});

test("fair-pitch lock blocks a second member for 30 days", async () => {
  const { a, b } = await setup();
  const first = await a((t) => t.query("select * from try_claim('biz:example.com', null)"));
  assert.equal((first.rows[0] as any).ok, true);
  const second = await b((t) => t.query("select * from try_claim('biz:example.com', null)"));
  assert.equal((second.rows[0] as any).ok, false);
  const status = await b((t) => t.query("select * from claim_status(array['biz:example.com'])"));
  assert.equal((status.rows[0] as any).locked, true);
  const again = await a((t) => t.query("select * from try_claim('biz:example.com', null)"));
  assert.equal((again.rows[0] as any).ok, true);
});

test("members cannot promote themselves to admin", async () => {
  const { a } = await setup();
  await assert.rejects(a((t) => t.query(`update profiles set is_admin = true where id = '${A}'`)));
  await a((t) => t.query(`update profiles set display_name = 'Riley' where id = '${A}'`));
  const r: any = await a((t) => t.query("select display_name from profiles"));
  assert.equal(r.rows.length, 1);
  assert.equal(r.rows[0].display_name, "Riley");
});

test("system tables are closed to members", async () => {
  const { a } = await setup();
  const r = await a((t) => t.query("select * from rate_limits"));
  assert.equal(r.rows.length, 0);
  await assert.rejects(a((t) => t.query("insert into waitlist(email) values('x@y.z')")));
});
