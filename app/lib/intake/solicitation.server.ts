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
