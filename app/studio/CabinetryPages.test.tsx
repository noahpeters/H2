import {cleanup, fireEvent, render, screen} from '@testing-library/react';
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
  fireEvent.click(screen.getByRole('button', {name: 'I like this'}));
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

it('lets visitors follow a photographed detail and return to a liked detail without rating the room', async () => {
  const router = createMemoryRouter(
    [{path: base + '/discover', element: <Discovery />}],
    {initialEntries: [base + '/discover?idea=vanity']},
  );
  render(<RouterProvider router={router} />);
  expect(screen.queryByRole('button', {name: 'I like this'})).toBeNull();
  expect(screen.queryByRole('button', {name: 'Not for me'})).toBeNull();
  fireEvent.click(screen.getByRole('link', {name: 'Reeded fronts'}));
  expect(
    await screen.findByRole('heading', {level: 1, name: 'Reeded fronts'}),
  ).toBeVisible();
  expect(screen.getByRole('img')).toHaveAccessibleName(/vertical ribs/);
  fireEvent.click(screen.getByRole('button', {name: 'I like this'}));
  await screen.findByRole('button', {name: 'I like this', pressed: true});
  fireEvent.click(screen.getAllByRole('link', {name: 'Bathroom vanity'})[0]);
  await screen.findByRole('heading', {name: 'Bathroom vanity'});
  expect(screen.queryByRole('group', {name: 'Bathroom vanity'})).toBeNull();
  fireEvent.click(screen.getByRole('link', {name: 'Reeded fronts'}));
  expect(
    await screen.findByRole('button', {name: 'I like this', pressed: true}),
  ).toBeVisible();
  fireEvent.click(screen.getByRole('button', {name: 'Not for me'}));
  await screen.findByRole('button', {name: 'Not for me', pressed: true});
  expect(
    screen.getByRole('button', {name: 'I like this', pressed: false}),
  ).toBeVisible();
  expect(router.state.location.search).not.toContain('save=reeded');
  fireEvent.click(screen.getByRole('button', {name: 'Not for me'}));
  await screen.findByRole('button', {name: 'Not for me', pressed: false});
  expect(router.state.location.search).not.toContain('dislike=reeded');
});
