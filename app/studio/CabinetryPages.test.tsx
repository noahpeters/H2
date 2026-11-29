import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import {createMemoryRouter, RouterProvider} from 'react-router';
import {afterEach, expect, it} from 'vitest';
import {base, Discovery, Process} from './CabinetryPages';
import CabinetryContact from '~/routes/inquire.cabinetry.contact';

afterEach(cleanup);

it('keeps saved ideas and campaign attribution across independently addressable pages', async () => {
  const router = createMemoryRouter(
    [
      {path: base + '/discover', element: <Discovery />},
      {path: base + '/process', element: <Process />},
      {
        path: base + '/contact',
        loader: () => ({turnstileSiteKey: '', submissionId: 'test'}),
        element: <CabinetryContact />,
      },
    ],
    {initialEntries: [base + '/discover?idea=floating&utm_source=ad']},
  );
  render(<RouterProvider router={router} />);
  fireEvent.click(
    within(screen.getByRole('group', {name: 'Floating vanities'})).getByRole(
      'button',
      {name: 'I like this'},
    ),
  );
  fireEvent.click(screen.getByRole('link', {name: 'Our process'}));
  fireEvent.click(
    await screen.findByRole('link', {name: /Talk about your room/}),
  );
  expect(
    await screen.findByDisplayValue('I’m interested in Floating vanities.'),
  ).toBeVisible();
  expect(screen.queryByRole('option', {name: 'Custom furniture'})).toBeNull();
  expect(router.state.location.search).toContain('utm_source=ad');
});

it('compares several options per category and keeps independent reactions while browsing', async () => {
  const router = createMemoryRouter(
    [{path: base + '/discover', element: <Discovery />}],
    {initialEntries: [base + '/discover?idea=vanity&utm_source=ad']},
  );
  render(<RouterProvider router={router} />);
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.queryByRole('link', {name: 'Kitchen features'})).toBeNull();
  const open = (name: string) =>
    fireEvent.click(screen.getByRole('link', {name}));
  const reaction = (option: string, name: string) =>
    within(screen.getByRole('group', {name: option})).getByRole('button', {
      name,
    });
  open('Door fitting');
  await screen.findByRole('heading', {name: 'Door fitting'});
  for (const name of ['Inset doors', 'Partial overlay', 'Full overlay'])
    expect(screen.getByRole('group', {name})).toBeVisible();
  fireEvent.click(reaction('Inset doors', 'I like this'));
  fireEvent.click(reaction('Partial overlay', 'I like this'));
  open('Cabinet construction');
  await screen.findByRole('heading', {name: 'Cabinet construction'});
  fireEvent.click(reaction('Frameless construction', 'Not for me'));
  open('Door fitting');
  await screen.findByRole('heading', {name: 'Door fitting'});
  expect(reaction('Inset doors', 'I like this')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(reaction('Partial overlay', 'I like this')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  fireEvent.click(reaction('Inset doors', 'Not for me'));
  expect(router.state.location.search).not.toContain('save=inset');
  fireEvent.click(reaction('Inset doors', 'Not for me'));
  expect(router.state.location.search).not.toContain('dislike=inset');
  expect(router.state.location.search).toContain('dislike=frameless');
  open('← All categories');
  await screen.findByRole('heading', {name: 'Bathroom vanity'});
  expect(router.state.location.search).toContain('utm_source=ad');
});

it('opens cabinet hardware from an older hinge link and keeps reactions independent', async () => {
  const router = createMemoryRouter(
    [{path: base + '/discover', element: <Discovery />}],
    {
      initialEntries: [base + '/discover?idea=hinges&save=hinges'],
    },
  );
  render(<RouterProvider router={router} />);
  expect(
    await screen.findByRole('heading', {name: 'Cabinet hardware'}),
  ).toBeVisible();
  expect(screen.queryByRole('group', {name: 'Concealed hinges'})).toBeNull();
  const like = within(screen.getByRole('group', {name: 'Bar pulls'})).getByRole(
    'button',
    {name: 'I like this'},
  );
  expect(like).toHaveAttribute('aria-pressed', 'false');
  fireEvent.click(like);
  expect(router.state.location.search).toContain('save=bar-pulls');
});

it('opens older oak links and lets visitors like each grain independently', () => {
  const router = createMemoryRouter(
    [{path: base + '/discover', element: <Discovery />}],
    {initialEntries: [base + '/discover?idea=white-oak&save=white-oak']},
  );
  render(<RouterProvider router={router} />);
  for (const name of [
    'Rift-sawn white oak',
    'Plain-sawn (flat-sawn) white oak',
    'Quarter-sawn white oak',
  ]) {
    const like = within(screen.getByRole('group', {name})).getByRole('button', {
      name: 'I like this',
    });
    expect(like).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(like);
  }
  expect(
    new URLSearchParams(router.state.location.search).getAll('save'),
  ).toEqual([
    'white-oak',
    'rift-sawn-white-oak',
    'plain-sawn-white-oak',
    'quarter-sawn-white-oak',
  ]);
});
