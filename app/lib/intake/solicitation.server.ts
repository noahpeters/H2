// Require a specific service and an outbound pitch. Project links, budgets,
// locations and requests for financing are not evidence of solicitation.
export function isSolicitation(message: string): boolean {
  const text = message
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\p{Cf}/gu, '')
    .replace(/[\s\p{Pd}]+/gu, ' ');

  if (/\bbuyoutmca\.com\b/.test(text)) return true;

  // Look for a request for our trade services, not a job title or dropdown
  // that a sales pitch can also include.
  if (
    /\b(?:looking for|seeking|need|hire|work with|partner with|collaborate with|source)\b.{0,65}\b(?:cabinet(?:ry|maker| makers?| shop|s)?|millwork|woodworker|furniture maker|fabricator|joinery)\b/.test(
      text,
    )
  )
    return false;

  const finance =
    /\b(?:merchant cash advances?|mca buyouts?|business loans?|working capital|business funding)\b/;
  const marketing =
    /\b(?:seo|search engine optimization|lead generation|web design|digital marketing|google ads)\b/;
  const offer =
    /\b(?:we|i) (?:can (?:offer|provide|help)|offer|provide|specialize in|do|sell)\b(?: [a-z]+){0,3} $/;
  if (finance.test(text)) {
    return (
      offer.test(text.slice(0, text.search(finance))) ||
      /\b(?:buy out your|lower your payments|reduce your payments|you qualify for|you are preapproved for)\b/.test(
        text,
      )
    );
  }
  return (
    marketing.test(text) &&
    (offer.test(text.slice(0, text.search(marketing))) ||
      /\b(?:rank your (?:site|website)|get you more leads|free seo audit)\b/.test(
        text,
      ))
  );
}

type ScreeningEnv = {CABINET_ROOMS_URL?: string; CABINET_ROOMS_TOKEN?: string};

async function requestIntent(message: string, env: ScreeningEnv) {
  if (!env.CABINET_ROOMS_URL || !env.CABINET_ROOMS_TOKEN)
    throw Error('screening_not_configured');
  const response = await fetch(
    new URL('/screen-inquiry', env.CABINET_ROOMS_URL),
    {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + env.CABINET_ROOMS_TOKEN,
      },
      body: JSON.stringify({message}),
    },
  );
  if (!response.ok) throw Error('screening_unavailable');
  const {intent} = (await response.json()) as {intent?: unknown};
  if (
    intent === 'solicitation' ||
    intent === 'customer' ||
    intent === 'trade' ||
    intent === 'uncertain'
  )
    return intent;
  throw Error('invalid_screening_result');
}

export async function screenMessage(
  message: string,
  env: ScreeningEnv,
  submissionId: string,
) {
  if (isSolicitation(message)) return 'rules';
  // A classifier failure must never prevent a customer from reaching intake.
  // Keep local checks active even when there is no model verdict.
  try {
    if ((await requestIntent(message, env)) === 'solicitation')
      return 'workers-ai';
  } catch {
    console.error('inquiry_screening_failed', {submissionId});
  }
  // A lender targeting the recipient with a rate and application link is
  // distinct from a customer discussing their own pre-approval.
  const pitch = message.normalize('NFKC').replace(/[\s\p{Pd}]+/gu, ' ');
  if (
    /\b(?:i|we) have you pre ?(?:qualified|approved) for\b.{0,80}% ?apr\b.{0,80}\b(?:visit|apply|claim|click)\b.{0,60}https?:\/\//i.test(
      pitch,
    )
  )
    return 'rules';
  return null;
}
