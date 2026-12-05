import { afterAll, beforeAll, describe, expect, it } from "vitest";
import postgres from "postgres";

// Exercise the installed trigger body against temporary tables, never consume live references.
const suite = process.env['PGHOST'] ? describe : describe.skip;
suite("database order numbering", () => {
  const pool = postgres({ max: 1 });
  let db: postgres.ReservedSql;
  const schema = 'pg_temp';
  const suffix = crypto.randomUUID().replaceAll('-', '');
  const counter = `counter_${suffix}`;
  const orders = `orders_${suffix}`;
  const trigger = `number_${suffix}`;
  beforeAll(async () => {
    db = await pool.reserve();
    await db.unsafe("BEGIN");
    await db.unsafe(`CREATE TEMP TABLE ${counter}(id boolean PRIMARY KEY, last_number bigint NOT NULL);
      INSERT INTO ${schema}.${counter} VALUES(true,0);
      CREATE TEMP TABLE ${orders}(id text PRIMARY KEY, order_reference text UNIQUE, status text DEFAULT 'pending');`);
    const rows = await db<{ definition: string }[]>`SELECT pg_get_functiondef('public.shona_number_order()'::regprocedure) AS definition`;
    const definition = rows[0]?.definition;
    if (!definition) throw new Error('Installed numbering trigger missing');
    await db.unsafe(definition.replaceAll('public.shona_number_order()', `${schema}.${trigger}()`).replaceAll('public.order_number_counter', `${schema}.${counter}`).replace("TO 'public'", `TO '${schema}'`));
    await db.unsafe(`CREATE TRIGGER numbering BEFORE INSERT OR UPDATE ON ${schema}.${orders} FOR EACH ROW EXECUTE FUNCTION ${schema}.${trigger}()`);
  });
  afterAll(async () => {
    await db.unsafe(`DROP TABLE IF EXISTS ${schema}.${orders}; DROP TABLE IF EXISTS ${schema}.${counter}; DROP FUNCTION IF EXISTS ${schema}.${trigger}()`);
    await db.unsafe("ROLLBACK");
    db.release();
    await pool.end();
  });
  async function safe<T>(fn:()=>Promise<T>) {
    await db.unsafe('SAVEPOINT action');
    try { const value=await fn();await db.unsafe('RELEASE SAVEPOINT action');return value; }
    catch(e) { await db.unsafe('ROLLBACK TO SAVEPOINT action');await db.unsafe('RELEASE SAVEPOINT action');throw e; }
  }
  let queue: Promise<unknown> = Promise.resolve();
  async function create(id: string) {
    const pending = queue.then(()=>safe(async()=>await db.unsafe<{ order_reference: string }[]>(`INSERT INTO ${schema}.${orders}(id) VALUES($1) RETURNING order_reference`, [id])));
    queue=pending.catch(()=>undefined);
    const rows=await pending;
    return rows[0]?.order_reference;
  }
  it('starts successful orders at 001, 002 and 003', async () => {
    expect(await create('first')).toBe('001');
    expect(await create('second')).toBe('002');
    expect(await create('third')).toBe('003');
  });
  it('handles concurrent creation requests without duplicate numbers', async () => {
    const refs = await Promise.all([create('customer-a'), create('customer-b')]);
    expect(refs.sort()).toEqual(['004', '005']);
  });
  it('does not reuse cancelled order numbers', async () => {
    await db.unsafe(`UPDATE ${schema}.${orders} SET status='cancelled' WHERE id='third'`);
    expect(await create('after-cancel')).toBe('006');
  });
  it('does not reuse deleted order numbers', async () => {
    await db.unsafe(`DELETE FROM ${schema}.${orders} WHERE id='after-cancel'`);
    expect(await create('after-delete')).toBe('007');
  });
  it('does not consume a reference for a failed insert', async () => {
    await expect(create('first')).rejects.toThrow();
    expect(await create('after-failure')).toBe('008');
  });
  it('allocates only when the complete booking transaction succeeds', async () => {
    await expect(safe(async () => {
      const rows = await db.unsafe<{ order_reference: string }[]>(`INSERT INTO ${schema}.${orders}(id) VALUES('rolled-back') RETURNING order_reference`);
      expect(rows[0]?.order_reference).toBe('009');
      throw new Error('Later booking step failed');
    })).rejects.toThrow('Later booking step failed');
    expect(await create('after-rollback')).toBe('009');
  });
  it('refuses caller-supplied order numbers', async () => {
    await expect(safe(async()=>await db.unsafe(`INSERT INTO ${schema}.${orders}(id,order_reference) VALUES('forged','100')`))).rejects.toThrow('generated automatically');
  });
  it('keeps issued references immutable', async () => {
    await expect(safe(async()=>await db.unsafe(`UPDATE ${schema}.${orders} SET order_reference='999' WHERE id='first'`))).rejects.toThrow('cannot be changed');
  });
  it('preserves references past 999 rather than truncating them', async () => {
    await db.unsafe(`UPDATE ${schema}.${counter} SET last_number=999 WHERE id=true`);
    expect(await create('thousandth')).toBe('1000');
  });
  it('keeps the live counter inaccessible to customers', async () => {
    const rows = await db<{ allowed: boolean }[]>`SELECT has_table_privilege('authenticated','public.order_number_counter','UPDATE') AS allowed`;
    expect(rows[0]?.allowed).toBe(false);
  });
});