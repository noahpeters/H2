const knownSpamDomains = ['buyoutmca.com', 'zogbyassociates.com'];

function hasBlockedHost(message: string, additionalDomains: string) {
  const blocked = [
    ...knownSpamDomains,
    ...additionalDomains
      .toLowerCase()
      .split(/[\s,]+/)
      .filter((domain) => /^(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(domain)),
  ];
  // Parse each link as a whole so paths, query strings and lookalike hosts
  // cannot turn a legitimate project reference into a rejection.
  for (const [link] of message.matchAll(
    /(?:https?:\/\/|(?<![\p{L}\p{N}_.-])[\p{L}\p{N}_-]+\.)[^\s<>"',;()]+/giu,
  )) {
    try {
      const host = new URL(
        /^https?:\/\//i.test(link) ? link : 'https://' + link,
      ).hostname.replace(/\.$/, '');
      if (
        blocked.some((domain) => host === domain || host.endsWith('.' + domain))
      )
        return true;
    } catch {
      // Malformed text is not a domain verdict.
    }
  }
  return false;
}

// Require a specific service and an outbound pitch. Project links, budgets,
// locations and requests for financing are not evidence of solicitation.
export function isSolicitation(
  message: string,
  additionalDomains = '',
): boolean {
  const normalized = message
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\p{Cf}/gu, '');
  if (hasBlockedHost(normalized, additionalDomains)) return true;
  const text = normalized.replace(/[\s\p{Pd}]+/gu, ' ');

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
  // An offer to retire someone else's advances is distinct from a
  // customer describing their own financing or asking about repayment.
  const payoff =
    /\b(?:we|i) (?:can )?(?:pay off|buy out|refinance|consolidate) (?:the |your )?(?:existing |outstanding )?(?:merchant cash advances?|mcas?)\b/;
  if (
    payoff.test(text) &&
    /\b(?:your (?:existing |outstanding )?(?:merchant cash advances?|mcas?)|(?:lower|reduce|cut) (?:the |your )?(?:daily |weekly )?payments|an owner is carrying)\b/.test(
      text,
    )
  )
    return true;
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

type ScreeningEnv = {
  INQUIRY_SPAM_DOMAINS?: string;
  CABINET_ROOMS_URL?: string;
  CABINET_ROOMS_TOKEN?: string;
};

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
  if (isSolicitation(message, env.INQUIRY_SPAM_DOMAINS)) return 'rules';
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
