import type {IntakeEnv} from './intake.server';
import type {MetaAttribution} from './metaAttribution';

export async function logRejection(
  env: IntakeEnv,
  request: Request,
  evidence: {id: string; at: number; [key: string]: unknown},
  click: MetaAttribution | undefined,
  source: string | null,
) {
  if (!env.CABINET_ROOMS_URL || !env.CABINET_ROOMS_TOKEN) {
    console.error('rejection_queue_not_configured');
    return;
  }
  const fbc =
    click?.fbc ||
    (click?.fbclid
      ? 'fb.1.' +
        (click.fbclidCapturedAt
          ? Date.parse(click.fbclidCapturedAt)
          : evidence.at) +
        '.' +
        click.fbclid
      : undefined);
  const meta =
    fbc || click?.fbp
      ? {
          fbc,
          fbp: click?.fbp,
          source: source?.slice(0, 64),
          agent: request.headers.get('user-agent')?.slice(0, 1024),
        }
      : undefined;
  const body = JSON.stringify({...evidence, meta});
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(new URL('/intake', env.CABINET_ROOMS_URL), {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(4000),
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + env.CABINET_ROOMS_TOKEN,
          'X-Inquiry-Rejected': 'cease-v1',
        },
        body,
      });
      if (
        res.ok &&
        ((await res.json()) as {queued?: string}).queued === evidence.id
      )
        return;
    } catch {
      /* Retry the same record. Never fall back to accepted intake. */
    }
  }
  console.error('rejection_queue_failed', {id: evidence.id});
}
