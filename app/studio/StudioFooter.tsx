import {Suspense} from 'react';
import {Await, Link, useRouteLoaderData} from 'react-router';
import type {FooterQuery} from 'storefrontapi.generated';
import type {RootLoader} from '~/root';
import {BBBSeal} from '~/components/BBBSeal';

const fallbackPolicies = [
  {id: 'terms', title: 'Terms of service', url: '/policies/terms-of-service'},
  {
    id: 'privacy-choices',
    title: 'Your Privacy Choices',
    url: '/pages/data-sharing-opt-out',
  },
  {id: 'privacy', title: 'Privacy', url: '/policies/privacy-policy'},
  {
    id: 'cosmetic',
    title: 'Cosmetic Standards',
    url: '/pages/our-cosmetic-standards',
  },
  {id: 'cancellation', title: 'Cancellation', url: '/pages/returns-refunds'},
  {
    id: 'cabinetry-warranty',
    title: '10-Year Limited Cabinetry Warranty',
    url: '/pages/10-year-limited-cabinetry-warranty',
  },
  {id: 'shipping', title: 'Shipping', url: '/pages/delivery-pickup'},
  {id: 'contact', title: 'Contact', url: '/policies/contact-information'},
];

const policyPaths = new Set(fallbackPolicies.map((item) => item.url));
const socialTitles = new Set(['instagram', 'facebook', 'pinterest', 'houzz']);

function policyLinks(footer: FooterQuery | null) {
  const policies = (footer?.menu?.items ?? []).flatMap((item) => {
    if (!item.url) return [];
    try {
      const url = new URL(item.url, 'https://from-trees.com').pathname;
      return policyPaths.has(url)
        ? [{id: item.id, title: item.title, url}]
        : [];
    } catch {
      return [];
    }
  });
  if (!policies.length) return fallbackPolicies;
  // Keep these companion policies discoverable even before Shopify's menu is updated.
  const companions = fallbackPolicies.filter(
    (item) => ['cosmetic', 'cabinetry-warranty'].includes(item.id),
  );
  return [
    ...policies,
    ...companions.filter(
      (item) => !policies.some((policy) => policy.url === item.url),
    ),
  ];
}

function PolicyMenu({footer}: {footer: FooterQuery | null}) {
  return (
    <nav className="studio-policy-menu" aria-label="Store policies">
      {policyLinks(footer).map((item) => (
        <Link key={item.id} to={item.url}>
          {item.title}
        </Link>
      ))}
    </nav>
  );
}

function SocialMenu({footer}: {footer: FooterQuery | null}) {
  const links = (footer?.menu?.items ?? []).filter(
    (item) => item.url && socialTitles.has(item.title.trim().toLowerCase()),
  );

  if (!links.length) return null;

  return (
    <nav className="studio-social-menu" aria-label="Social media">
      {links.map((item) => (
        <a key={item.id} href={item.url!} rel="noreferrer" target="_blank">
          {item.title} <span aria-hidden="true">↗</span>
        </a>
      ))}
    </nav>
  );
}

export function StudioFooter() {
  const rootData = useRouteLoaderData<RootLoader>('root');
  const footer = rootData?.footer ?? Promise.resolve(null);
  return (
    <footer className="studio-footer">
      <div className="footer-main">
        <div>
          <p className="eyebrow">Have something in mind?</p>
          <h2>
            Let’s bring your
            <br />
            <em>vision to life.</em>
          </h2>
          <div className="footer-actions">
            <Link to="/contact">
              Start a project <span>→</span>
            </Link>
            <a href="mailto:noah@fromtrees.studio">
              noah@fromtrees.studio <span>↗</span>
            </a>
          </div>
        </div>
        <div className="footer-brand">
          <img
            className="footer-logo"
            src="/from-trees-logo.png"
            alt="from trees"
          />
          <BBBSeal />
        </div>
      </div>
      <Suspense fallback={<PolicyMenu footer={null} />}>
        <Await resolve={footer}>
          {(data) => (
            <>
              <SocialMenu footer={data} />
              <PolicyMenu footer={data} />
            </>
          )}
        </Await>
      </Suspense>
      <div className="footer-bottom">
        <span>from trees / RIVERSIDE, CALIFORNIA</span>
        <span>Family owned · Veteran owned</span>
        <span>© 2026</span>
      </div>
    </footer>
  );
}
