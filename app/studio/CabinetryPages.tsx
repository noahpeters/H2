import {Link, NavLink, useLocation, useSearchParams} from 'react-router';
import type {ReactNode} from 'react';
import {cabinetryIdeas} from './cabinetryIdeas';
import {CONSULTATION_URL} from './consultation';
import studioStyles from '~/styles/studio.css?url';
import cabinetryStyles from '~/styles/cabinetry-pages.css?url';

export const links = () => [
  {rel: 'stylesheet', href: studioStyles},
  {rel: 'stylesheet', href: cabinetryStyles},
];
export const base = '/inquire/cabinetry';
const paths = [
  ['welcome', 'Start here'],
  ['process', 'Our process'],
  ['discover', 'Explore ideas'],
  ['contact', 'Get in touch'],
] as const;

export function CabinetryPage({children}: {children: ReactNode}) {
  const {search} = useLocation();
  return (
    <main className="studio-page cabinetry-pages">
      <header>
        <Link className="brand" to={base + '/welcome' + search}>
          <img src="/from-trees-tree.png" alt="" />
          from trees
        </Link>
        <nav aria-label="Cabinetry">
          {paths.map(([path, label]) => (
            <NavLink key={path} to={base + '/' + path + search}>
              {label}
            </NavLink>
          ))}
        </nav>
      </header>
      {children}
    </main>
  );
}

export function Welcome() {
  const {search} = useLocation();
  return (
    <CabinetryPage>
      <section className="cab-feature">
        <div>
          <p className="eyebrow">Custom cabinetry · Riverside, California</p>
          <h1>What do you have in mind?</h1>
          <p>
            A kitchen with space to cook together. Shelves that fit an awkward
            alcove. Start with the room, or get to know the people who’ll build
            it.
          </p>
          <div className="cab-choices">
            {[
              ['process', 'I’m getting to know From Trees'],
              ['discover', 'I have a project in mind'],
              ['contact', 'I’m ready to talk'],
            ].map(([path, label]) => (
              <Link key={path} to={base + '/' + path + search}>
                {label} <span aria-hidden="true">↗</span>
              </Link>
            ))}
          </div>
        </div>
        <img
          src="/studio/images/white-oak-kitchen.webp"
          alt="White oak kitchen cabinetry by From Trees"
        />
      </section>
    </CabinetryPage>
  );
}

export function Process() {
  const {search} = useLocation();
  return (
    <CabinetryPage>
      <section className="cab-feature">
        <div>
          <p className="eyebrow">Our process</p>
          <h1>From your room to our shop.</h1>
          <ol className="cab-process">
            <li>
              <h2>Walk through the room</h2>
              <p>
                Tell us what works and what gets in the way. At a free in-home
                cabinetry consultation, we can look at the space and take
                measurements together.
              </p>
            </li>
            <li>
              <h2>Work through the design</h2>
              <p>
                We refine the layout, proportions, storage, and materials with
                you. Drawings give us a shared view of the details before we
                build.
              </p>
            </li>
            <li>
              <h2>Build and fit</h2>
              <p>
                We build in our Riverside shop and coordinate installation
                around the room we measured.
              </p>
            </li>
          </ol>
          <Link to={base + '/contact' + search}>Talk about your room →</Link>
        </div>
        <img
          src="/studio/images/white-oak-built-ins.webp"
          alt="Fitted white oak built-ins by From Trees"
        />
      </section>
    </CabinetryPage>
  );
}

function IdeaPhoto({
  idea,
  decorative = false,
}: {
  idea: (typeof cabinetryIdeas)[number];
  decorative?: boolean;
}) {
  return (
    <img
      src={idea.photo}
      alt={decorative ? '' : idea.alt}
      style={{
        objectPosition: idea.focus,
      }}
    />
  );
}

export function Discovery() {
  const [params] = useSearchParams();
  const idea =
    cabinetryIdeas.find((item) => item.id === params.get('idea')) ??
    cabinetryIdeas[0];
  const saved = params.getAll('save').includes(idea.id);
  function locationFor(id: string, toggle = false) {
    const next = new URLSearchParams(params);
    next.set('idea', id);
    if (toggle) {
      if (saved) next.delete('save', id);
      else next.append('save', id);
    }
    return {pathname: base + '/discover', search: next.toString()};
  }
  return (
    <CabinetryPage>
      <div className="cab-viewer">
        <nav className="cab-room-nav" aria-label="Explore by room">
          {cabinetryIdeas
            .filter((item) => item.group === 'Rooms')
            .map((room) => (
              <Link
                key={room.id}
                aria-current={room.id === idea.id ? 'page' : undefined}
                to={locationFor(room.id)}
              >
                {room.name}
              </Link>
            ))}
        </nav>
        <section className="cab-subject" aria-labelledby="cab-idea-name">
          <div className="cab-photo">
            <IdeaPhoto idea={idea} />
          </div>
          <div className="cab-caption" aria-live="polite">
            <p className="cab-group">{idea.group}</p>
            <h1 id="cab-idea-name">{idea.name}</h1>
            <p>{idea.prompt}</p>
            <Link
              preventScrollReset
              className="cab-bookmark"
              to={locationFor(idea.id, true)}
            >
              {saved ? 'Remove from my project' : 'Save to my project'}
            </Link>
          </div>
        </section>
        <section className="cab-related" aria-labelledby="cab-related-title">
          <h2 id="cab-related-title">Explore the details</h2>
          <div className="cab-card-grid">
            {idea.related.map((id) => {
              const detail = cabinetryIdeas.find((item) => item.id === id)!;
              return (
                <Link key={id} className="cab-detail-card" to={locationFor(id)}>
                  <div className="cab-thumb">
                    <IdeaPhoto idea={detail} decorative />
                  </div>
                  <span>{detail.name}</span>
                  <span aria-hidden="true">↗</span>
                </Link>
              );
            })}
          </div>
        </section>
        <div className="cab-discuss">
          <Link to={{pathname: base + '/contact', search: params.toString()}}>
            Discuss your project →
          </Link>
        </div>
      </div>
    </CabinetryPage>
  );
}

export function BookingChoices({search}: {search: string}) {
  const params = new URLSearchParams(search);
  params.set('request', 'call');
  return (
    <div className="cab-choices">
      <a href={CONSULTATION_URL}>Book a free in-home visit ↗</a>
      <Link
        to={{
          pathname: base + '/contact',
          search: params.toString(),
          hash: '#project-form',
        }}
      >
        Request a scheduled phone call →
      </Link>
    </div>
  );
}
