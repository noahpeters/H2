import {cleanup, fireEvent, render, screen, within} from '@testing-library/react';
import {createMemoryRouter, RouterProvider} from 'react-router';
import {afterEach, expect, it} from 'vitest';
import approved from '../../docs/sources/cabinetry-warranty.canva.txt?raw';
import CabinetryWarranty from '~/routes/pages.10-year-limited-cabinetry-warranty';
import Page, {loader as pageLoader} from '~/routes/pages.$handle';
import Policies from '~/routes/policies._index';
import {cabinetryWarrantyPath} from '~/content/cabinetryWarranty';

afterEach(cleanup);

it('renders the complete saved Canva wording without additions or omissions', () => {
  render(<RouterProvider router={createMemoryRouter([
    {path: cabinetryWarrantyPath, element: <CabinetryWarranty />},
  ], {initialEntries: [cabinetryWarrantyPath]})} />);
  const article = screen.getByRole('article');
  const normalize = (text: string) => text.replace(/\s/g, '');
  const title = within(article).getByRole('heading', {level: 1}).textContent!;
  const body = article.querySelector('.studio-policy-body')!.textContent!;
  expect(normalize(title + body)).toBe(normalize(approved.replace(/^from trees/, '')));
  expect(within(article).getAllByRole('heading', {level: 2})).toHaveLength(8);
});

it('resolves reciprocal and policy menu links with a Shopify-supplied footer', async () => {
  const cosmetic = {
    handle: 'our-cosmetic-standards', title: 'Our Cosmetic Standards',
    body: '<h2>Approved Shopify content</h2><p>Preserve this content verbatim.</p>',
  };
  const router = createMemoryRouter([{
    id: 'root',
    loader: () => ({footer: Promise.resolve({menu: {items: [{
      id: 'terms', title: 'Terms', url: '/policies/terms-of-service',
    }]}})}),
    children: [
      {path: '/policies', element: <Policies />, loader: () => ({policies: []})},
      {path: cabinetryWarrantyPath, element: <CabinetryWarranty />},
      {path: '/pages/:handle', element: <Page />, loader: (args) => pageLoader({
        ...args,
        context: {storefront: {query: async () => ({page: cosmetic})}},
      } as unknown as Parameters<typeof pageLoader>[0])},
    ],
  }], {initialEntries: ['/policies']});
  render(<RouterProvider router={router} />);
  const index = await screen.findByRole('heading', {name: 'Policies'});
  fireEvent.click(within(index.closest('section')!).getByRole('link', {name: '10-Year Limited Cabinetry Warranty'}));
  await screen.findByRole('heading', {name: 'From Trees — 10-Year Limited Cabinetry Warranty'});
  fireEvent.click(within(screen.getByRole('navigation', {name: 'Related policy'})).getByRole('link', {name: 'Our Cosmetic Standards'}));
  await screen.findByRole('heading', {level: 1, name: /cosmetic standards/i});
  fireEvent.click(within(screen.getByRole('navigation', {name: 'Related policy'})).getByRole('link', {name: '10-Year Limited Cabinetry Warranty'}));
  await screen.findByRole('heading', {name: 'From Trees — 10-Year Limited Cabinetry Warranty'});
  const menu = await screen.findByRole('navigation', {name: 'Store policies'});
  expect(within(menu).getAllByRole('link', {name: 'Cosmetic Standards'})).toHaveLength(1);
  expect(within(menu).getAllByRole('link', {name: '10-Year Limited Cabinetry Warranty'})).toHaveLength(1);
});
