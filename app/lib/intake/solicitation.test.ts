import {describe, expect, it} from 'vitest';
import {isSolicitation, screenMessage} from './solicitation.server';

describe('inquiry screening rules', () => {
  it.each([
    'We can consolidate your outstanding MCAs and cut weekly payments.',
    'See https://offers.ZOGBYASSOCIATES.com:8443/new',
    'ZogbyAssociates.com/path',
    'See https://buyoutmca.com',
    'See https://mail.extra.example/path',
    'See https://offer.example',
  ])(
    'blocks known and configured hosts without inference: %s',
    async (message) => {
      expect(
        await screenMessage(
          message,
          {INQUIRY_SPAM_DOMAINS: 'offer.example, EXTRA.EXAMPLE'},
          'test',
        ),
      ).toBe('rules');
    },
  );

  it.each([
    'https://notzogbyassociates.com',
    'https://zogbyassociates.com.example.org',
    'https://example.org/zogbyassociates.com',
    'https://example.org/?ref=buyoutmca.com',
    'https://zogbyassociates.com@example.org/',
    'https://not-extra.example',
    'Can we pay off the merchant cash advance before work begins?',
    'Can we pay off our merchant cash advance before the remodel?',
  ])(
    'does not infer a pitch from a lookalike or customer financing: %s',
    (message) => {
      expect(isSolicitation(message, 'extra.example, com, example')).toBe(
        false,
      );
    },
  );
});
