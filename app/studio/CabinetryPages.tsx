import {Link, NavLink, useLocation, useSearchParams} from 'react-router';
import type {ReactNode} from 'react';
import {cabinetryCategories, cabinetryIdeas} from './cabinetryIdeas';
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

const rooms = cabinetryIdeas.filter((idea) => idea.group === 'Rooms');
const ideasById = new Map(cabinetryIdeas.map((idea) => [idea.id, idea]));
const photoCredits: Record<string, [string, string]> = {
  frameless: [
    'Kotivalo',
    'White_kitchen_with_cabinet_doors_and_drawers_opened_or_removed_so_that_real-life_stuff_can_be_seen_in_cabinets.jpg',
  ],
};

export function Discovery() {
  const [params, setParams] = useSearchParams();
  const previousIdea = params.get('idea') ?? '';
  const legacyIdea =
    ({hinges: 'hardware', 'white-oak': 'finishes'} as Record<string, string>)[
      previousIdea
    ] ?? previousIdea;
  const category =
    cabinetryCategories.find(
      (item) => item.id === (params.get('category') ?? legacyIdea),
    ) ?? cabinetryCategories.find((item) => item.options.includes(legacyIdea));
  const room =
    rooms.find(
      (item) =>
        item.id === (category?.room ?? params.get('room') ?? legacyIdea),
    ) ?? rooms[0];
  const categories = cabinetryCategories.filter(
    (item) => !item.room || item.room === room.id,
  );

  function locationFor(roomId: string, categoryId?: string) {
    const next = new URLSearchParams(params);
    next.delete('idea');
    next.set('room', roomId);
    if (categoryId) next.set('category', categoryId);
    else next.delete('category');
    return {pathname: base + '/discover', search: next.toString()};
  }
  function reactToIdea(id: string, reaction: 'save' | 'dislike') {
    const next = new URLSearchParams(params);
    const selected = next.getAll(reaction).includes(id);
    next.delete('save', id);
    next.delete('dislike', id);
    if (!selected) next.append(reaction, id);
    setParams(next, {replace: true, preventScrollReset: true});
  }

  return (
    <CabinetryPage>
      <div className="cab-viewer">
        <nav className="cab-room-nav" aria-label="Explore by room">
          {rooms.map((item) => (
            <Link
              key={item.id}
              to={locationFor(item.id)}
              aria-current={item.id === room.id ? 'location' : undefined}
            >
              {item.name}
            </Link>
          ))}
        </nav>
        {category ? (
          <section className="cab-options" aria-labelledby="category-name">
            <Link to={locationFor(room.id)}>← All categories</Link>
            <h1 id="category-name">{category.name}</h1>
            <p>{category.prompt}</p>
            <div className="cab-option-grid">
              {category.options.map((id) => {
                const idea = ideasById.get(id)!;
                const credit = photoCredits[id];
                return (
                  <article key={id} className="cab-option">
                    <div className="cab-thumb">
                      <IdeaPhoto idea={idea} />
                    </div>
                    <h2>{idea.name}</h2>
                    <p>{idea.prompt}</p>
                    <div
                      role="group"
                      aria-label={idea.name}
                      className="cab-reactions"
                    >
                      <button
                        type="button"
                        aria-pressed={params.getAll('save').includes(id)}
                        onClick={() => reactToIdea(id, 'save')}
                      >
                        I like this
                      </button>
                      <button
                        type="button"
                        aria-pressed={params.getAll('dislike').includes(id)}
                        onClick={() => reactToIdea(id, 'dislike')}
                      >
                        Not for me
                      </button>
                    </div>
                    {credit && (
                      <small>
                        Photo by{' '}
                        <a
                          href={
                            'https://commons.wikimedia.org/wiki/File:' +
                            credit[1]
                          }
                        >
                          {credit[0]}
                        </a>{' '}
                        ·{' '}
                        <a href="https://creativecommons.org/licenses/by-sa/3.0/">
                          CC BY-SA 3.0
                        </a>{' '}
                        · resized and cropped
                      </small>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        ) : (
          <section className="cab-subject">
            <div className="cab-photo">
              <IdeaPhoto idea={room} />
            </div>
            <div className="cab-caption">
              <h1>{room.name}</h1>
              <p>{room.prompt}</p>
            </div>
          </section>
        )}
        <section className="cab-related" aria-labelledby="cab-related-title">
          <h2 id="cab-related-title">
            {category ? 'Explore another category' : 'Choose a category'}
          </h2>
          <div className="cab-card-grid">
            {categories
              .filter((item) => item !== category)
              .map((item) => (
                <Link
                  key={item.id}
                  className="cab-detail-card"
                  to={locationFor(room.id, item.id)}
                >
                  <div className="cab-thumb">
                    <img src={item.photo} alt="" loading="lazy" />
                  </div>
                  <span>{item.name}</span>
                  <span aria-hidden="true">→</span>
                </Link>
              ))}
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
