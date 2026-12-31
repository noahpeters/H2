import {beforeEach, describe, expect, it, vi} from 'vitest';
import {render, cleanup} from '@testing-library/react';
import {StrictMode} from 'react';
const state = vi.hoisted(() => ({
  path: '/inquire/furniture',
  receipt: null as null | {eventId: string; kind: string},
}));
const send = vi.hoisted(() => vi.fn());
vi.mock('~/lib/intake/intake.server', () => ({acceptIntake: send}));
vi.mock('react-router', async (original) => ({
  ...(await original<typeof import('react-router')>()),
  useLocation: () => ({pathname: state.path}),
  useRouteLoaderData: () => ({projectReceipt: state.receipt}),
}));
import {MetaPixel, META_PIXEL_ID} from '../MetaPixel';
import {action} from '../../routes/inquire.$kind';
import {action as contactAction} from '../../routes/contact';

beforeEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  state.path = '/inquire/furniture';
  state.receipt = null;
  window.fbq = vi.fn<(...args: unknown[]) => void>();
  window.__metaPixelInitialized = false;
  document.querySelectorAll('script').forEach((s) => s.remove());
  sessionStorage.clear();
  send.mockReset();
});
describe('landing pixel', () => {
  it('initializes the correct dataset and tracks each actual page once, including client navigation', () => {
    const view = render(
      <StrictMode>
        <MetaPixel />
      </StrictMode>,
    );
    expect(window.fbq).toHaveBeenCalledWith('init', META_PIXEL_ID);
    expect(window.fbq?.disablePushState).toBe(true);
    expect(
      vi.mocked(window.fbq!).mock.calls.filter((c) => c[2] === 'PageView'),
    ).toHaveLength(1);
    state.path = '/inquire/designers';
    view.rerender(
      <StrictMode>
        <MetaPixel />
      </StrictMode>,
    );
    expect(
      vi.mocked(window.fbq!).mock.calls.filter((c) => c[2] === 'PageView'),
    ).toHaveLength(2);
    expect(
      document.querySelectorAll('script[src*="fbevents.js"]'),
    ).toHaveLength(1);
  });
  it('tracks an accepted receipt only once and sends no contact details', () => {
    state.path = '/';
    state.receipt = {eventId: 'accepted-test-1', kind: 'designers'};
    const view = render(
      <StrictMode>
        <MetaPixel />
      </StrictMode>,
    );
    view.rerender(
      <StrictMode>
        <MetaPixel />
      </StrictMode>,
    );
    const leads = vi
      .mocked(window.fbq!)
      .mock.calls.filter((c) => c[2] === 'Lead');
    expect(leads).toEqual([
      [
        'trackSingle',
        META_PIXEL_ID,
        'Lead',
        {content_name: 'designers'},
        {eventID: 'accepted-test-1'},
      ],
    ]);
  });
  it('does not track without an accepted receipt', () => {
    render(<MetaPixel />);
    expect(vi.mocked(window.fbq!).mock.calls.some((c) => c[2] === 'Lead')).toBe(
      false,
    );
  });
});
const submissionId = '00000000-0000-4000-8000-000000000001';
function args(overrides: Record<string, string> = {}) {
  const form = new FormData();
  Object.entries({
    name: 'Test',
    email: 'test@example.com',
    projectType: 'Custom furniture',
    location: 'Orange County',
    message: 'Controlled test inquiry',
    'cf-turnstile-response': 'test-token',
    submissionId,
    ...overrides,
  }).forEach(([k, v]) => form.set(k, v));
  return {
    request: new Request('https://from-trees.com/inquire/furniture', {
      method: 'POST',
      body: form,
    }),
    params: {kind: 'furniture'},
    context: {
      env: {
        CABINET_ROOMS_URL: 'https://rooms.test',
        CABINET_ROOMS_TOKEN: 'test',
        RESEND_API_KEY: 'test',
        CONTACT_TO_EMAIL: 'test@example.com',
        CONTACT_FROM_EMAIL: 'test@example.com',
        TURNSTILE_SECRET_KEY: 'test',
      },
      session: {set: vi.fn()},
    },
  } as unknown as Parameters<typeof action>[0];
}
describe('submission receipt', () => {
  it.each([
    'A note about an MCA buyout: we pay off the merchant cash advances an owner is carrying and can lower the payments by up to 80%. If daily or weekly withdrawals are tight, take a look here: https://zogbyassociates.com/r/from-trees.com',
    'Hey - I saw you borrowed from FUNDING METRICS (LENDINI). Because of that, I have you pre-qualified for AMAZING 10-15% APR offers - visit now to get it: https://zogbyassociates.com/w/from-trees.com',
    'We pay off the merchant cash advances an owner is carrying and can lower the payments.',
    'We do MCA buyouts, where we buy out your merchant cash advances.',
    'We can lower your payments on a MERCHANT CASH ADVANCE.',
    'Quick note for From Trees. https://www.buyoutmca.com',
    'We offer lead-generation services for cabinet shops.',
    'We provide S\u200bEO services for your website.',
  ])(
    'rejects a solicitation before intake or tracking: %s',
    async (message) => {
      const post = vi
        .fn()
        .mockResolvedValueOnce(Response.json({success: true}))
        .mockResolvedValueOnce(Response.json({queued: submissionId}));
      vi.stubGlobal('fetch', post);
      const input = args({
        message,
        marketingConsent: 'granted',
        projectType: 'Trade partnership',
        metaAttribution: JSON.stringify({
          fbclid: 'adClick',
          fbclidCapturedAt: '2026-12-20T01:00:00Z',
        }),
      });
      expect(await contactAction(input)).toMatchObject({
        ok: false,
        formError: 'cease-v1',
      });
      expect(post).toHaveBeenCalledTimes(2);
      expect(post.mock.calls[1][1].headers['X-Inquiry-Rejected']).toBe(
        'cease-v1',
      );
      expect(JSON.parse(post.mock.calls[1][1].body)).toMatchObject({
        message,
        meta: {fbc: expect.stringMatching(/adClick$/)},
      });
      expect(send).not.toHaveBeenCalled();
      expect(input.context.session.set).not.toHaveBeenCalled();
    },
  );

  it.each([
    'I am a contractor seeking a cabinetry partner. We pay off our own business loans through project draws.',
    'I am a designer sourcing built-ins. Can you work with a client using a merchant cash advance?',
    'I am an interior designer hoping to begin a relationship for future projects.',
    'We specialize in digital marketing and need a cabinet shop for our office.',
    'We are architects seeking a millwork partner for clients in Riverside.',
    'Do you offer financing? We are comparing business loans for our remodel.',
    'Our web design office needs built-ins. I can provide photos. See https://example.org/photos.',
    'Can you build a display for our digital marketing team?',
  ])('accepts a customer project: %s', async (message) => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(Response.json({success: true}))
        .mockResolvedValueOnce(Response.json({intent: 'customer'})),
    );
    send.mockResolvedValue(undefined);
    expect(await contactAction(args({message}))).toMatchObject({ok: true});
    expect(send).toHaveBeenCalledOnce();
  });

  it('makes a successful standard contact submission available to global Lead tracking', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(Response.json({success: true}))
        .mockResolvedValueOnce(Response.json({intent: 'customer'})),
    );
    send.mockResolvedValue({data: {id: 'contact-email-id'}, error: null});
    const input = args({configuratorSource: 'table'});
    input.request = new Request('https://from-trees.com/contact', {
      method: 'POST',
      body: await input.request.formData(),
    });
    expect(await contactAction(input)).toEqual({
      ok: true,
      eventId: submissionId,
    });
    expect(input.context.session.set).toHaveBeenLastCalledWith(
      'projectReceipt',
      {
        eventId: submissionId,
        kind: 'contact',
      },
    );
    expect(send.mock.calls[0][0].configuratorSource).toBe('table');
    state.path = '/contact';
    state.receipt = {eventId: submissionId, kind: 'contact'};
    const view = render(<MetaPixel />);
    view.rerender(<MetaPixel />);
    expect(
      vi.mocked(window.fbq!).mock.calls.filter((c) => c[2] === 'Lead'),
    ).toEqual([
      [
        'trackSingle',
        META_PIXEL_ID,
        'Lead',
        {content_name: 'contact'},
        {eventID: submissionId},
      ],
    ]);
  });
  it('redirects to home only after durable acceptance and stores a non-PII receipt', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(Response.json({success: true}))
        .mockResolvedValueOnce(Response.json({intent: 'customer'})),
    );
    send.mockResolvedValue({data: {id: 'email-id'}, error: null});
    const input = args();
    const result = await action(input);
    expect(result).toBeInstanceOf(Response);
    expect((result as Response).status).toBe(303);
    expect((result as Response).headers.get('Location')).toBe('/');
    expect(input.context.session.set).toHaveBeenLastCalledWith(
      'projectReceipt',
      {
        eventId: submissionId,
        kind: 'furniture',
      },
    );
    expect(send.mock.calls[0][0].submissionId).toBe(submissionId);
  });
  it('does not mark a durable intake failure as success', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(Response.json({success: true}))
        .mockResolvedValueOnce(Response.json({intent: 'customer'})),
    );
    send.mockRejectedValue(new Error('durable intake unavailable'));
    const input = args();
    const result = await action(input);
    expect(result).not.toBeInstanceOf(Response);
    expect(input.context.session.set).not.toHaveBeenCalled();
  });
  it('does not send or count invalid forms or honeypots', async () => {
    for (const values of [{email: 'bad'}, {company: 'bot'}] as Record<
      string,
      string
    >[]) {
      const input = args(values);
      await action(input);
      expect(input.context.session.set).not.toHaveBeenCalled();
    }
    expect(send).not.toHaveBeenCalled();
  });
  it('does not count a failed challenge', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('{"success":false}')),
    );
    const input = args();
    await action(input);
    expect(send).not.toHaveBeenCalled();
    expect(input.context.session.set).not.toHaveBeenCalled();
  });
});
