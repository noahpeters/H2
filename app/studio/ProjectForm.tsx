import {readMetaAttribution} from '~/lib/intake/metaAttribution';
import {useRef, type ChangeEvent} from 'react';
import {MARKETING_DISCLOSURE} from '~/lib/intake/protocol';
import {Form, useFetcher, useNavigation, useLocation} from 'react-router';
import {ProjectVerification} from './ProjectVerification';

export function ProjectForm({
  turnstileSiteKey,
  project = '',
  submissionId,
  defaultProjectType = '',
  cabinetryOnly = false,
  fieldErrors = {},
  formError,
  configuratorSource,
  inPlace = false,
  values,
  onValuesChange,
}: {
  turnstileSiteKey: string;
  project?: string;
  submissionId: string;
  defaultProjectType?: string;
  cabinetryOnly?: boolean;
  fieldErrors?: Record<string, string>;
  formError?: string;
  configuratorSource?: 'table' | 'cabinet';
  inPlace?: boolean;
  values?: Record<string, string>;
  onValuesChange?: (field: string, value: string) => void;
}) {
  // Keep fetcher and submission identities stable across loader revalidation.
  const stableId = useRef(submissionId);
  const fetcher = useFetcher<{
    ok: boolean;
    fieldErrors?: Record<string, string>;
    formError?: string;
  }>({key: `project-${stableId.current}`});
  const navigation = useNavigation();
  const location = useLocation();
  const response = inPlace ? fetcher.data : undefined;
  const busy = inPlace ? fetcher.state !== 'idle' : navigation.state !== 'idle';
  if (inPlace && response?.ok)
    return (
      <div className="project-form-success" role="status">
        <p className="eyebrow">Study received</p>
        <h2>Thank you.</h2>
        <p>We’ll review your study and get back to you soon.</p>
      </div>
    );
  const currentFieldErrors = response?.fieldErrors ?? fieldErrors;
  const currentFormError = response?.formError ?? formError;
  if (currentFormError === 'cease-v1')
    return (
      <section role="alert" className="project-form">
        <h2>Cease and desist</h2>
        <p>
          Your submission was rejected as an unsolicited commercial
          solicitation.
        </p>
        <p>
          From Trees LLC demands that you, your organization, and anyone acting
          on your behalf immediately stop contacting From Trees LLC and its
          personnel by email, phone, text, website forms, social media, or any
          other channel.
        </p>
        <p>
          Remove our contact information from all marketing and prospecting
          lists. Keep only what you need to prevent future contact.
        </p>
        <p>
          We may document and report further solicitations to the appropriate
          authorities. No response is requested.
        </p>
      </section>
    );
  const error = (field: string) =>
    currentFieldErrors[field] ? (
      <span className="field-error" role="alert">
        {currentFieldErrors[field]}
      </span>
    ) : null;
  // Only inquiry landing pages opt into shared, controlled field values.
  const field = (name: string, initial = '') =>
    values && onValuesChange
      ? {
          value: values[name] ?? initial,
          onChange: (
            event: ChangeEvent<
              HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
            >,
          ) => onValuesChange(name, event.currentTarget.value),
        }
      : {defaultValue: initial};
  const captureMeta = (event: React.FormEvent<HTMLFormElement>) => {
    const input = event.currentTarget.elements.namedItem(
      'metaAttribution',
    ) as HTMLInputElement;
    input.value = JSON.stringify(readMetaAttribution());
  };
  const contents = (
    <>
      <input type="hidden" name="submissionId" value={stableId.current} />
      <input type="hidden" name="metaAttribution" defaultValue="{}" />
      <input type="hidden" name="sourceQuery" value={location.search} />
      {configuratorSource && (
        <input type="hidden" name="studySummary" value={project} />
      )}
      {configuratorSource ? (
        <input
          type="hidden"
          name="configuratorSource"
          value={configuratorSource}
        />
      ) : null}
      <input
        type="text"
        name="company"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        style={{position: 'absolute', left: '-10000px'}}
      />
      {currentFormError ? (
        <p className="form-error">{currentFormError}</p>
      ) : null}
      <div className="project-form-grid">
        <label>
          Name
          <input
            maxLength={2000}
            name="name"
            {...field('name')}
            autoComplete="name"
            required
          />
          {error('name')}
        </label>
        <label>
          Email
          <input
            maxLength={254}
            name="email"
            {...field('email')}
            type="email"
            autoComplete="email"
            required
          />
          {error('email')}
        </label>
        <label>
          Phone <span aria-hidden="true">(optional)</span>
          <input
            name="phone"
            {...field('phone')}
            type="tel"
            autoComplete="tel"
          />
        </label>
        <label>
          Project type
          <select
            name="projectType"
            required
            {...field('projectType', defaultProjectType)}
          >
            <option value="" disabled>
              Select one
            </option>
            {!cabinetryOnly && <option>Custom furniture</option>}
            <option>Kitchen or pantry</option>
            <option>Bathroom vanity</option>
            <option>Built-ins or storage</option>
            <option>Other cabinetry</option>
            <option>Trade partnership</option>
            <option>Something else</option>
          </select>
          {error('projectType')}
        </label>
        <label>
          Project or business location
          <input
            name="location"
            {...field('location')}
            autoComplete="postal-code"
            placeholder="Project or business city or ZIP code"
            required
          />
          {error('location')}
        </label>
        <label>
          Approximate timeline <span aria-hidden="true">(optional)</span>
          <select name="timeline" {...field('timeline')}>
            <option value="">Not sure yet</option>
            <option>As soon as practical</option>
            <option>Within 3 months</option>
            <option>3–6 months</option>
            <option>6–12 months</option>
            <option>More than a year</option>
          </select>
        </label>
        <label className="form-wide">
          General budget range <span aria-hidden="true">(optional)</span>
          <input
            name="budget"
            {...field('budget')}
            placeholder="A range is helpful, but not required"
          />
        </label>
        <label className="form-wide">
          Tell us about your project or partnership
          <textarea
            maxLength={10000}
            name="message"
            {...field('message', project)}
            required
          />
          {error('message')}
        </label>
      </div>
      <label className="marketing-consent">
        <input
          type="checkbox"
          name="marketingConsent"
          value="granted"
          {...(values && onValuesChange
            ? {
                checked: values.marketingConsent === 'granted',
                onChange: (event: ChangeEvent<HTMLInputElement>) =>
                  onValuesChange(
                    'marketingConsent',
                    event.currentTarget.checked ? 'granted' : 'not_provided',
                  ),
              }
            : {})}
        />
        <span>{MARKETING_DISCLOSURE}</span>
      </label>
      {error('submissionId')}
      <div className="turnstile-wrap">
        <ProjectVerification
          siteKey={turnstileSiteKey}
          retry={
            currentFormError || Object.keys(currentFieldErrors).length
              ? currentFieldErrors
              : undefined
          }
        />
        {error('turnstile')}
      </div>
      <p>
        <strong>Project inquiries and trade partnerships are welcome.</strong>{' '}
        We prohibit, reject, and log unsolicited sales and marketing pitches.
      </p>
      <button type="submit" disabled={busy}>
        <span>{busy ? 'Sending…' : 'Send project details'}</span>
        <span aria-hidden="true">→</span>
      </button>
    </>
  );
  return inPlace ? (
    <fetcher.Form
      onSubmitCapture={captureMeta}
      method="post"
      action="/contact"
      className="project-form"
    >
      {contents}
    </fetcher.Form>
  ) : (
    <Form onSubmitCapture={captureMeta} method="post" className="project-form">
      {contents}
    </Form>
  );
}
