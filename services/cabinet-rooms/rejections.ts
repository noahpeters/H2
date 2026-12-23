import type {IntakeServiceEnv} from './intake';
import {UUID} from '../../app/lib/intake/protocol';

export async function enqueueRejection(
  request: Request,
  env: IntakeServiceEnv,
  ctx?: {waitUntil(work: Promise<unknown>): void},
) {
  if (request.method !== 'POST') return new Response(null, {status: 405});
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > 98304)
    return new Response(null, {status: 413});
  const record = JSON.parse(raw) as {id: string; notice: string};
  if (!UUID.test(record.id) || record.notice !== 'cease-v1')
    return new Response(null, {status: 400});
  await env.DB.prepare(
    'INSERT OR IGNORE INTO rejection_outbox(id,payload) VALUES (?,?)',
  )
    .bind(record.id, raw)
    .run();
  ctx?.waitUntil(
    drainRejections(env).catch(() =>
      console.error('rejection_delivery_failed'),
    ),
  );
  return Response.json({queued: record.id}, {status: 202});
}
export async function drainRejections(env: IntakeServiceEnv) {
  if (!env.FTOPS_INQUIRIES) return;
  const rows = await env.DB.prepare(
    'SELECT id,payload FROM rejection_outbox WHERE due<=? ORDER BY due LIMIT 10',
  )
    .bind(Date.now())
    .all<{id: string; payload: string}>();
  for (const row of rows.results) {
    await env.DB.prepare('UPDATE rejection_outbox SET due=? WHERE id=?')
      .bind(Date.now() + 300000, row.id)
      .run();
    const result = await env.FTOPS_INQUIRIES.fetch(
      new Request('https://ftops.internal/rejected-inquiry', {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: row.payload,
      }),
    );
    if (
      result.ok &&
      ((await result.json()) as {logged?: string}).logged === row.id
    )
      await env.DB.prepare('DELETE FROM rejection_outbox WHERE id=?')
        .bind(row.id)
        .run();
    else console.error('rejection_delivery_pending', result.status);
  }
}
