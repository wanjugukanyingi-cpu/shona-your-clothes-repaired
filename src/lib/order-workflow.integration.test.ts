import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import postgres from 'postgres';

// Installed transaction bodies are exercised on session-private tables. No real provider
// is approved, no customer email is sent and no live order reference is consumed.
const suite = process.env['PGHOST'] ? describe : describe.skip;
suite('connected order lifecycle database transactions', () => {
  const pool = postgres({ max: 1 });
  let db: postgres.ReservedSql;
  const customer = '10000000-0000-4000-8000-000000000001';
  const fundi = '10000000-0000-4000-8000-000000000002';
  const rider = '10000000-0000-4000-8000-000000000003';
  const outsider = '10000000-0000-4000-8000-000000000004';
  const pickup = '20000000-0000-4000-8000-000000000001';
  beforeAll(async () => {
    db = await pool.reserve();
    await db.unsafe('BEGIN');
    for (const table of ['orders','delivery_tasks','provider_applications','provider_audit','provider_alerts','provider_chats','provider_roles','user_roles','order_activity','order_issues','order_communications','order_garments']) {
      await db.unsafe(`DROP TABLE IF EXISTS pg_temp.${table} CASCADE`);
      await db.unsafe(`CREATE TEMP TABLE ${table} (LIKE public.${table} INCLUDING ALL)`);
    }
    await db.unsafe(`CREATE OR REPLACE FUNCTION pg_temp.actor() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.actor',true),'')::uuid $$;
      CREATE OR REPLACE FUNCTION pg_temp.is_shona_staff() RETURNS boolean LANGUAGE sql AS $$ SELECT pg_temp.actor()='${outsider}'::uuid $$;
      CREATE OR REPLACE FUNCTION pg_temp.shona_provider_active(p_id uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT EXISTS(SELECT 1 FROM pg_temp.provider_applications WHERE id=p_id AND status='approved' AND activation_status='active') $$;
      CREATE OR REPLACE FUNCTION pg_temp.shona_order_provider_access(p_order text) RETURNS boolean LANGUAGE sql AS $$ SELECT EXISTS(SELECT 1 FROM pg_temp.orders WHERE id=p_order AND tailor_id=pg_temp.actor()) OR EXISTS(SELECT 1 FROM pg_temp.delivery_tasks WHERE order_id=p_order AND rider_id=pg_temp.actor() AND state IN ('assigned','collected')) $$;
      CREATE OR REPLACE FUNCTION pg_temp.shona_dispatch_task(p_task uuid) RETURNS void LANGUAGE plpgsql AS $$ BEGIN UPDATE pg_temp.delivery_tasks SET state='offered',offer_rider_id='${rider}',offer_expires_at=now()+interval '2 minutes' WHERE id=p_task; END $$;`);
    const names = ['shona_next_order_stage','shona_record_order_activity','shona_assignment_stage','shona_provider_progress','shona_rider_progress','shona_record_handover','shona_rider_movement','shona_answer_offer','shona_notify_operations','shona_report_order_issue','shona_resolve_order_issue','shona_send_order_note','shona_order_operations','shona_reassign_task'];
    for (const name of names) {
      const rows = await db<{ definition: string }[]>`SELECT pg_get_functiondef(oid) definition FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname=${name}`;
      const definition = rows[0]?.definition;
      if (!definition) throw new Error(`Missing installed function ${name}`);
      await db.unsafe(definition.replaceAll('public.', 'pg_temp.').replaceAll('auth.uid()', 'pg_temp.actor()'));
    }
    await db.unsafe(`CREATE TRIGGER shared_activity AFTER INSERT OR UPDATE OF workflow_stage ON pg_temp.orders FOR EACH ROW EXECUTE FUNCTION pg_temp.shona_record_order_activity();
      CREATE TRIGGER shared_assignment AFTER UPDATE OF state,rider_id ON pg_temp.delivery_tasks FOR EACH ROW EXECUTE FUNCTION pg_temp.shona_assignment_stage();
      INSERT INTO pg_temp.provider_applications(id,kind,name,status,activation_status,user_id,latitude,longitude) VALUES
        ('${fundi}','tailor','QA Fundi','approved','active','${fundi}',-1.28,36.82),('${rider}','delivery','QA Rider','approved','active','${rider}',-1.28,36.82);
      INSERT INTO pg_temp.orders(id,user_id,submission_key,requested_tailor,tailor_id,service_type,pickup_date,delivery_date,pickup_time,delivery_time,status,repair_cost,delivery_fee,customer_name,fundi_status)
      VALUES('qa-journey','${customer}',gen_random_uuid(),'${fundi}','${fundi}','repair',now(),now()+interval '2 days','09:00','09:00','pending',100,100,'QA Customer','awaiting_acceptance');
      INSERT INTO pg_temp.delivery_tasks(id,order_id,leg,state,offer_rider_id,offer_expires_at,origin_latitude,origin_longitude) VALUES('${pickup}','qa-journey','pickup','offered','${rider}',now()+interval '2 minutes',-1.28,36.82);`);
  });
  afterAll(async () => { if(db) { await db.unsafe('ROLLBACK'); db.release(); } await pool.end(); });
  async function safe<T>(fn:()=>Promise<T>) {
    await db.unsafe('SAVEPOINT action');
    try { const value=await fn();await db.unsafe('RELEASE SAVEPOINT action');return value; }
    catch(e) { await db.unsafe('ROLLBACK TO SAVEPOINT action');await db.unsafe('RELEASE SAVEPOINT action');throw e; }
  }
  async function actor(id: string) { await db`SELECT set_config('test.actor',${id},false)`; }
  async function stage() { const rows = await db<{workflow_stage:string}[]>`SELECT workflow_stage FROM pg_temp.orders WHERE id='qa-journey'`; return rows[0]?.workflow_stage; }
  async function fundiAction(action: string) { await actor(fundi); await safe(async()=>await db`SELECT pg_temp.shona_provider_progress('qa-journey',${action})`); }
  async function handover(task: string, action: string) { await actor(rider); await safe(async()=>await db`SELECT pg_temp.shona_record_handover(${task}::uuid,${action},'QA handover confirmed','No visible change','QA receiver')`); }
  it('rejects an unassigned person changing repair progress', async () => {
    await actor(customer); await expect(safe(async()=>await db`SELECT pg_temp.shona_provider_progress('qa-journey','repair')`)).rejects.toThrow('Assigned fundi');
  });
  it('accepts the booking and links pickup acceptance to the same order', async () => {
    await fundiAction('accept'); await actor(rider); await db`SELECT pg_temp.shona_answer_offer(${pickup}::uuid,true)`;
    expect(await stage()).toBe('pickup_assigned');
  });
  it('requires travel before collecting from the customer', async () => {
    await expect(handover(pickup,'collect')).rejects.toThrow('not available');
    await db`SELECT pg_temp.shona_rider_movement(${pickup}::uuid,'travel')`; expect(await stage()).toBe('rider_to_customer');
    await handover(pickup,'collect'); expect(await stage()).toBe('collected');
  });
  it('requires rider delivery and fundi receipt before repair', async () => {
    await expect(fundiAction('repair')).rejects.toThrow('not available');
    await handover(pickup,'complete'); expect(await stage()).toBe('at_fundi');
    await expect(fundiAction('repair')).rejects.toThrow('not available');
    await fundiAction('receive'); expect(await stage()).toBe('receipt_confirmed');
    await fundiAction('repair'); expect(await stage()).toBe('repairing');
  });
  it('requires repair completion before dispatch and creates just one return leg', async () => {
    await expect(fundiAction('ready')).rejects.toThrow('not available');
    await fundiAction('finish'); expect(await stage()).toBe('repair_complete');
    await fundiAction('ready'); await fundiAction('ready'); expect(await stage()).toBe('ready_dispatch');
    const rows = await db<{count:number}[]>`SELECT count(*)::int count FROM pg_temp.delivery_tasks WHERE order_id='qa-journey' AND leg='return'`;
    expect(rows[0]?.count).toBe(1);
  });
  it('requires return assignment and fundi handover before rider collection', async () => {
    const rows = await db<{id:string}[]>`SELECT id FROM pg_temp.delivery_tasks WHERE leg='return'`; const id = rows[0]?.id;
    if (!id) throw new Error('Return leg missing');
    await expect(fundiAction('handover')).rejects.toThrow('not available');
    await actor(rider); await db`SELECT pg_temp.shona_answer_offer(${id}::uuid,true)`;
    expect(await stage()).toBe('return_assigned'); await expect(handover(id,'collect')).rejects.toThrow('not available');
    await fundiAction('handover'); expect(await stage()).toBe('handed_to_rider');
    await handover(id,'collect'); expect(await stage()).toBe('return_collected');
  });
  it('requires out-for-delivery before completing at the original customer', async () => {
    const rows = await db<{id:string}[]>`SELECT id FROM pg_temp.delivery_tasks WHERE leg='return'`; const id = rows[0]?.id;
    if (!id) throw new Error('Return leg missing');
    await expect(handover(id,'complete')).rejects.toThrow('not available');
    await db`SELECT pg_temp.shona_rider_movement(${id}::uuid,'depart')`; expect(await stage()).toBe('out_for_delivery');
    await handover(id,'complete'); await handover(id,'complete'); expect(await stage()).toBe('completed');
    const final = await db<{status:string,user_id:string}[]>`SELECT status,user_id FROM pg_temp.orders WHERE id='qa-journey'`;
    expect(final[0]?.status).toBe('delivered'); expect(final[0]?.user_id).toBe(customer);
  });
  it('records all thirteen transitions once with the responsible sender and time', async () => {
    const rows = await db<{stage:string,actor_id:string|null,created_at:Date}[]>`SELECT stage,actor_id,created_at FROM pg_temp.order_activity ORDER BY created_at,id`;
    expect(rows).toHaveLength(14);
    const receipt=rows.find(r=>r.stage==='receipt_confirmed'); expect(receipt?.actor_id).toBe(fundi); expect(receipt?.created_at).toBeInstanceOf(Date);
    const completed=rows.find(r=>r.stage==='completed'); expect(completed?.actor_id).toBe(rider);
    const dup=await db<{n:number}[]>`SELECT count(*)::int n FROM (SELECT event_key FROM pg_temp.provider_alerts GROUP BY event_key HAVING count(*)>1) q`; expect(dup[0]?.n).toBe(0);
  });
  it('keeps internal contacts and communication out of customer progress', async()=>{
    await actor(customer);
    const rows=await db<{result:Record<string,unknown>}[]>`SELECT pg_temp.shona_order_operations('qa-journey',false) result`;
    expect(Object.keys(rows[0]?.result??{}).sort()).toEqual(['events','order']);
    await expect(safe(async()=>await db`SELECT pg_temp.shona_order_operations('qa-journey',true)`)).rejects.toThrow('Operational access');
  });
  it('rejects issue reports and messages from customers',async()=>{
    await actor(customer);
    await expect(safe(async()=>await db`SELECT pg_temp.shona_report_order_issue(gen_random_uuid(),'qa-journey','delay','Not authorised')`)).rejects.toThrow('Assigned provider');
    await expect(safe(async()=>await db`SELECT pg_temp.shona_send_order_note(gen_random_uuid(),'qa-journey','Not authorised')`)).rejects.toThrow('Assigned provider');
  });
  it('deduplicates provider issue reports and operational messages',async()=>{
    await actor(fundi);
    const issueId='30000000-0000-4000-8000-000000000001',noteId='30000000-0000-4000-8000-000000000002';
    for(let i=0;i<2;i++) {
      await db`SELECT pg_temp.shona_report_order_issue(${issueId}::uuid,'qa-journey','delay','QA repair delay')`;
      await db`SELECT pg_temp.shona_send_order_note(${noteId}::uuid,'qa-journey','QA operations message')`;
    }
    const issues=await db<{n:number}[]>`SELECT count(*)::int n FROM pg_temp.order_issues`;expect(issues[0]?.n).toBe(1);
    const messages=await db<{n:number}[]>`SELECT count(*)::int n FROM pg_temp.order_communications`;expect(messages[0]?.n).toBe(1);
  });
  it('requires staff to resolve issues and records resolver and time',async()=>{
    const id='30000000-0000-4000-8000-000000000001';
    await actor(fundi);await expect(safe(async()=>await db`SELECT pg_temp.shona_resolve_order_issue(${id}::uuid,'QA issue handled')`)).rejects.toThrow('Staff access');
    await actor(outsider);await db`SELECT pg_temp.shona_resolve_order_issue(${id}::uuid,'QA issue handled')`;
    const rows=await db<{state:string,resolved_by:string,resolved_at:Date}[]>`SELECT state,resolved_by,resolved_at FROM pg_temp.order_issues`;
    expect(rows[0]?.state).toBe('resolved');expect(rows[0]?.resolved_by).toBe(outsider);expect(rows[0]?.resolved_at).toBeInstanceOf(Date);
  });
  it('prevents staff reassigning an already completed delivery',async()=>{
    await actor(outsider);
    await expect(safe(async()=>await db`SELECT pg_temp.shona_reassign_task(${pickup}::uuid,'QA reassignment after custody')`)).rejects.toThrow('Cannot reassign');
    expect(await stage()).toBe('completed');
  });
});
