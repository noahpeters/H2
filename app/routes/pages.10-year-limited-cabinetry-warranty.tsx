import type {Route} from './+types/pages.10-year-limited-cabinetry-warranty';
import studioStyles from '~/styles/studio.css?url';
import {StudioPolicyPage} from '~/studio/StudioPolicyPage';
import {
  cabinetryWarrantyTitle,
  cabinetryWarrantyBody,
} from '~/content/cabinetryWarranty';

export const links: Route.LinksFunction = () => [
  {rel: 'stylesheet', href: studioStyles},
];

export const meta: Route.MetaFunction = () => [{title: cabinetryWarrantyTitle}];

export default function CabinetryWarranty() {
  return (
    <StudioPolicyPage
      title={cabinetryWarrantyTitle}
      body={cabinetryWarrantyBody}
      relatedPolicy={{
        title: 'Our Cosmetic Standards',
        to: '/pages/our-cosmetic-standards',
      }}
    />
  );
}
