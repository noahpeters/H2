import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import {afterEach, expect, it, vi} from 'vitest';
import {createMemoryRouter, RouterProvider} from 'react-router';
import {ProjectForm} from './ProjectForm';
vi.mock('./ProjectVerification', () => ({
  ProjectVerification: () => (
    <input name="cf-turnstile-response" value="test" readOnly />
  ),
}));
afterEach(cleanup);
it('shows an accepted study receipt in the dialog without navigating', async () => {
  const router = createMemoryRouter(
    [
      {
        path: '/configurator',
        element: (
          <ProjectForm
            inPlace
            configuratorSource="table"
            submissionId="12345678-1234-4234-8234-123456789012"
            turnstileSiteKey="test"
          />
        ),
        loader: () => ({}),
      },
      {path: '/contact', action: async () => ({ok: true, eventId: 'test'})},
    ],
    {initialEntries: ['/configurator']},
  );
  const {container} = render(<RouterProvider router={router} />);
  await screen.findByRole('button', {name: 'Send project details'});
  expect(screen.getByRole('checkbox')).not.toBeChecked();
  expect(screen.getByRole('checkbox')).not.toBeRequired();
  fireEvent.submit(container.querySelector('form')!);
  await waitFor(() =>
    expect(screen.getByRole('status')).toHaveTextContent('Study received'),
  );
  expect(router.state.location.pathname).toBe('/configurator');
});

it('welcomes trade partners and replaces a rejected form with the notice', async () => {
  const router = createMemoryRouter([
    {
      path: '/',
      element: (
        <ProjectForm
          inPlace
          submissionId="12345678-1234-4234-8234-123456789012"
          turnstileSiteKey="test"
        />
      ),
    },
    {
      path: '/contact',
      action: async () => ({ok: false, formError: 'cease-v1'}),
    },
  ]);
  const {container} = render(<RouterProvider router={router} />);
  expect(
    screen.getByRole('option', {name: 'Trade partnership'}),
  ).toBeInTheDocument();
  const notice = screen.getByText(/trade partnerships are welcome/i);
  expect(
    notice.compareDocumentPosition(screen.getByRole('button')) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  fireEvent.submit(container.querySelector('form')!);
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Cease and desist',
  );
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.queryByText('Study received')).toBeNull();
});
