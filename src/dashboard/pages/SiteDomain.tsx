import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "../../i18n";
import type { Locale } from "../../i18n";
import { ApiError } from "../../api/http";
import { describeProblem } from "../../api/problem";
import { dashPath, marketingPage } from "../../routes";
import { useSession } from "../auth";
import {
  domainStage,
  fetchDomainRegistrations,
  normaliseDomain,
  orderDomain,
  searchDomain,
  sendDomainAuthCode,
} from "../api/domains";
import type {
  DomainRegistration,
  DomainSearchResult,
  DomainStage,
  SiteDomainRegistrations,
} from "../api/domains";
import { useResource } from "../hooks";
import { useActiveSite, useIsOwner } from "../site";
import { paidBlock } from "../gate";
import { dashboardStrings, formatDate } from "../strings";
import type { DashboardStrings } from "../strings";

type DomainCopy = DashboardStrings["domain"];

/**
 * The `.ge` domain a plan includes: find a name, give the holder's details,
 * and follow it until the website answers on it.
 *
 * Routed on every plan, like the QR card: for a client whose plan has no
 * domain, this screen is where they learn that one comes with a higher plan.
 * Whether a domain may be bought is the server's answer (`canOrder`), never
 * worked out here from plan names.
 */
export default function SiteDomain() {
  const { locale } = useI18n();
  const strings = dashboardStrings(locale);
  const t = strings.domain;
  const { token, handleError } = useSession();
  const active = useActiveSite();
  const isOwner = useIsOwner();
  const siteId = active.id;

  // A free or lapsed site asks nothing of the server: it meets the offer.
  const localBlock = paidBlock(active);

  const overview = useResource<SiteDomainRegistrations | null>(
    () => (localBlock ? Promise.resolve(null) : fetchDomainRegistrations(token, siteId)),
    [token, siteId, localBlock],
  );

  const [ordered, setOrdered] = useState<string | null>(null);

  function describe(caught: unknown, fallback: string) {
    handleError(caught);
    if (caught instanceof ApiError && caught.code && t.errors[caught.code]) {
      return t.errors[caught.code];
    }
    return describeProblem(caught, strings.errors, fallback);
  }

  const data = overview.data;
  const registrations = data?.registrations ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl">
          {t.title}
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-600">{t.subtitle}</p>
      </div>

      {localBlock ? (
        <Offer copy={t.locked[localBlock]} siteId={siteId} testId={`domain-locked-${localBlock}`} />
      ) : overview.error && !data ? (
        <section className="rounded-3xl border border-ink-100 bg-surface p-6">
          <p role="alert" className="text-sm font-semibold text-danger">
            {describe(overview.error, t.loadFailed)}
          </p>
          <button
            type="button"
            onClick={overview.reload}
            className="mt-2 text-sm font-semibold text-tint-fg hover:underline"
          >
            {strings.retry}
          </button>
        </section>
      ) : !data ? (
        <div
          role="status"
          aria-label={strings.loading}
          className="h-40 animate-pulse rounded-3xl border border-ink-100 bg-sunken"
        />
      ) : (
        <>
          {ordered && (
            <p
              role="status"
              className="rounded-2xl border border-success-border bg-success-soft px-4 py-3 text-sm font-semibold text-success-strong"
            >
              {t.ordered(ordered)}
            </p>
          )}

          {registrations.map((registration) => (
            <RegistrationCard
              key={registration.id}
              registration={registration}
              siteId={siteId}
              canAct={isOwner}
              copy={t}
              locale={locale}
              describe={describe}
            />
          ))}

          {data.canOrder ? (
            isOwner ? (
              <OrderFlow
                siteId={siteId}
                businessName={active.businessName}
                locale={locale}
                copy={t}
                describe={describe}
                onOrdered={(domain) => {
                  setOrdered(domain);
                  overview.reload();
                }}
              />
            ) : (
              <p className="text-sm text-ink-600">{t.ownerOnly}</p>
            )
          ) : data.included <= 0 ? (
            <Offer copy={t.notIncluded} siteId={siteId} testId="domain-not-included" />
          ) : data.used >= data.included ? null : (
            <section
              data-testid="domain-unavailable"
              className="rounded-3xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/60 dark:bg-amber-950/30"
            >
              <p className="text-sm font-bold text-ink-900">
                {active.subscription?.status === "ACTIVE"
                  ? t.unavailable.title
                  : t.notActive.title}
              </p>
              <p className="mt-1 max-w-2xl text-sm text-ink-700">
                {active.subscription?.status === "ACTIVE"
                  ? t.unavailable.body
                  : t.notActive.body}
              </p>
            </section>
          )}
        </>
      )}
    </div>
  );
}

/** A plan that does not include this: the explanation, and for the owner the way to one that does. */
function Offer({
  copy,
  siteId,
  testId,
}: {
  copy: { title: string; body: string; action: string };
  siteId: string;
  testId: string;
}) {
  const isOwner = useIsOwner();
  return (
    <section data-testid={testId} className="rounded-3xl border border-ink-100 bg-surface p-6 sm:p-7">
      <p className="text-base font-bold text-ink-900">{copy.title}</p>
      <p className="mt-2 max-w-2xl text-sm text-ink-600">{copy.body}</p>
      {isOwner && (
        <Link to={dashPath(`/s/${siteId}/billing`)} className="btn-primary mt-5 inline-flex">
          {copy.action}
        </Link>
      )}
    </section>
  );
}

const STAGE_PILL: Record<DomainStage, string> = {
  active: "border-success-border bg-success-soft text-success-strong",
  working: "border-ink-200 bg-ink-50 text-ink-600",
  failed: "border-danger/30 bg-danger/10 text-danger",
  ended: "border-ink-200 bg-ink-50 text-ink-500",
};

function RegistrationCard({
  registration,
  siteId,
  canAct,
  copy: t,
  locale,
  describe,
}: {
  registration: DomainRegistration;
  siteId: string;
  canAct: boolean;
  copy: DomainCopy;
  locale: Locale;
  describe: (caught: unknown, fallback: string) => string;
}) {
  const { token } = useSession();
  const stage = domainStage(registration.status);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendCode() {
    if (!window.confirm(t.sendCodeConfirm(registration.domain))) return;
    setSending(true);
    setError(null);
    try {
      await sendDomainAuthCode(token, siteId, registration.id);
      setSent(true);
    } catch (caught) {
      setError(describe(caught, t.sendCodeFailed));
    } finally {
      setSending(false);
    }
  }

  return (
    <section
      data-testid={`domain-${registration.status}`}
      className="rounded-3xl border border-ink-100 bg-surface p-6"
    >
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-lg font-bold text-ink-900" dir="ltr" translate="no">
          {registration.domain}
        </p>
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STAGE_PILL[stage]}`}
        >
          {t.stage[stage]}
        </span>
      </div>
      <p className="mt-2 max-w-2xl text-sm text-ink-600">{t.stageHint[stage]}</p>

      {stage === "active" && (
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          {registration.expiresAt && (
            <div>
              <dt className="text-xs text-ink-500">{t.renewsBy}</dt>
              <dd className="font-semibold text-ink-900 tabular-nums">
                {formatDate(registration.expiresAt, locale)}
              </dd>
            </div>
          )}
          <div>
            <dt className="text-xs text-ink-500">{t.website}</dt>
            <dd className="font-semibold text-ink-900">
              {registration.dnsConfigured ? (
                <a
                  href={`https://${registration.domain}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-tint-fg hover:underline"
                  dir="ltr"
                  translate="no"
                >
                  {registration.domain}
                </a>
              ) : (
                t.dnsPending
              )}
            </dd>
          </div>
        </dl>
      )}

      {stage === "active" && canAct && (
        <div className="mt-5 border-t border-ink-100 pt-4">
          {sent ? (
            <p role="status" className="text-sm font-semibold text-success-strong">
              {t.codeSent}
            </p>
          ) : (
            <>
              <button
                type="button"
                onClick={() => void sendCode()}
                disabled={sending}
                className="btn-secondary btn-sm disabled:opacity-60"
              >
                {sending ? t.sendingCode : t.sendCode}
              </button>
              <p className="mt-2 max-w-xl text-xs text-ink-500">{t.sendCodeHint}</p>
            </>
          )}
          {error && (
            <p role="alert" className="mt-2 text-sm font-semibold text-danger">
              {error}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

type Holder = {
  kind: "person" | "company";
  firstName: string;
  lastName: string;
  organisation: string;
  address: string;
  city: string;
  postcode: string;
  phone: string;
  email: string;
  language: "KA" | "EN";
  acceptTerms: boolean;
};

function OrderFlow({
  siteId,
  businessName,
  locale,
  copy: t,
  describe,
  onOrdered,
}: {
  siteId: string;
  businessName: string;
  locale: Locale;
  copy: DomainCopy;
  describe: (caught: unknown, fallback: string) => string;
  onOrdered: (domain: string) => void;
}) {
  const { token } = useSession();
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<DomainSearchResult | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [holder, setHolder] = useState<Holder>({
    kind: "company",
    firstName: "",
    lastName: "",
    organisation: businessName,
    address: "",
    city: "",
    postcode: "",
    phone: "",
    email: "",
    // Netim writes to holders in English or French only, so this is not
    // offered as a choice; it records the language the client ordered in.
    language: locale === "en" ? "EN" : "KA",
    acceptTerms: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);

  const patch = (next: Partial<Holder>) => setHolder((current) => ({ ...current, ...next }));

  async function search(event: FormEvent) {
    event.preventDefault();
    if (searching) return;
    setResult(null);
    setOrderError(null);
    const domain = normaliseDomain(query);
    if (!domain) {
      setSearchError(t.invalidName);
      return;
    }
    setSearchError(null);
    setSearching(true);
    try {
      setResult(await searchDomain(token, siteId, domain));
    } catch (caught) {
      setSearchError(describe(caught, t.searchFailed));
    } finally {
      setSearching(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!result || submitting) return;
    if (!holder.acceptTerms) {
      setOrderError(t.mustAcceptTerms);
      return;
    }
    setSubmitting(true);
    setOrderError(null);
    try {
      const created = await orderDomain(token, siteId, {
        name: result.domain,
        firstName: holder.firstName.trim(),
        lastName: holder.lastName.trim(),
        organisation:
          holder.kind === "company" && holder.organisation.trim()
            ? holder.organisation.trim()
            : undefined,
        address: holder.address.trim(),
        city: holder.city.trim(),
        postcode: holder.postcode.trim() || undefined,
        phone: holder.phone.trim(),
        email: holder.email.trim(),
        language: holder.language,
        acceptTerms: true,
      });
      onOrdered(created.domain);
    } catch (caught) {
      setOrderError(describe(caught, t.orderFailed));
    } finally {
      setSubmitting(false);
    }
  }

  const available = result?.result === "AVAILABLE";

  return (
    <section className="rounded-3xl border border-ink-100 bg-surface p-6 sm:p-7">
      <h2 className="text-lg font-bold text-ink-900">{t.searchTitle}</h2>
      <p className="mt-1 max-w-2xl text-sm text-ink-600">{t.searchHint}</p>

      <form onSubmit={search} className="mt-4 flex max-w-xl flex-col gap-3 sm:flex-row" noValidate>
        <div className="min-w-0 flex-1">
          <label htmlFor="domain-query" className="sr-only">
            {t.searchLabel}
          </label>
          <input
            id="domain-query"
            className="field"
            dir="ltr"
            autoComplete="off"
            spellCheck={false}
            placeholder={t.searchPlaceholder}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setResult(null);
            }}
          />
        </div>
        <button type="submit" disabled={searching || !query.trim()} className="btn-primary disabled:opacity-60">
          {searching ? t.searching : t.searchButton}
        </button>
      </form>

      {searchError && (
        <p role="alert" className="mt-3 text-sm font-semibold text-danger">
          {searchError}
        </p>
      )}

      {result && (
        <p
          role="status"
          data-testid={`domain-result-${result.result}`}
          className={`mt-4 text-sm font-semibold ${available ? "text-success-strong" : "text-ink-700"}`}
        >
          {t.result[result.result](result.domain)}
        </p>
      )}

      {available && result && (
        <form onSubmit={submit} className="mt-6 border-t border-ink-100 pt-6" noValidate>
          <h3 className="text-base font-bold text-ink-900">
            {t.holderTitle(result.domain)}
          </h3>
          <p className="mt-1 max-w-2xl text-sm text-ink-600">{t.holderHint}</p>

          <fieldset className="mt-4">
            <legend className="label">{t.holderKind}</legend>
            <div className="flex flex-wrap gap-2">
              {(["company", "person"] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={holder.kind === kind}
                  onClick={() => patch({ kind })}
                  className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${
                    holder.kind === kind
                      ? "border-bloom-600 bg-bloom-600 text-white"
                      : "border-ink-200 bg-control text-ink-600 hover:border-bloom-300"
                  }`}
                >
                  {kind === "company" ? t.holderCompany : t.holderPerson}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="mt-4 grid max-w-2xl gap-4 sm:grid-cols-2">
            {holder.kind === "company" && (
              <Field id="holder-org" label={t.organisation} className="sm:col-span-2">
                <input
                  id="holder-org"
                  className="field"
                  autoComplete="off"
                  maxLength={100}
                  value={holder.organisation}
                  onChange={(e) => patch({ organisation: e.target.value })}
                />
              </Field>
            )}
            <Field id="holder-first" label={holder.kind === "company" ? t.contactFirstName : t.firstName}>
              <input
                id="holder-first"
                className="field"
                autoComplete="off"
                required
                maxLength={30}
                value={holder.firstName}
                onChange={(e) => patch({ firstName: e.target.value })}
              />
            </Field>
            <Field id="holder-last" label={holder.kind === "company" ? t.contactLastName : t.lastName}>
              <input
                id="holder-last"
                className="field"
                autoComplete="off"
                required
                maxLength={30}
                value={holder.lastName}
                onChange={(e) => patch({ lastName: e.target.value })}
              />
            </Field>
            <Field id="holder-address" label={t.address} className="sm:col-span-2">
              <input
                id="holder-address"
                className="field"
                autoComplete="off"
                required
                maxLength={80}
                value={holder.address}
                onChange={(e) => patch({ address: e.target.value })}
              />
            </Field>
            <Field id="holder-city" label={t.city}>
              <input
                id="holder-city"
                className="field"
                autoComplete="off"
                required
                maxLength={30}
                value={holder.city}
                onChange={(e) => patch({ city: e.target.value })}
              />
            </Field>
            <Field id="holder-postcode" label={t.postcode}>
              <input
                id="holder-postcode"
                className="field"
                autoComplete="off"
                dir="ltr"
                maxLength={10}
                value={holder.postcode}
                onChange={(e) => patch({ postcode: e.target.value })}
              />
            </Field>
            <Field id="holder-phone" label={t.phone}>
              <input
                id="holder-phone"
                className="field"
                type="tel"
                autoComplete="off"
                dir="ltr"
                required
                placeholder="+995 5XX XX XX XX"
                maxLength={20}
                value={holder.phone}
                onChange={(e) => patch({ phone: e.target.value })}
              />
            </Field>
            <Field id="holder-email" label={t.email} hint={t.emailHint}>
              <input
                id="holder-email"
                className="field"
                type="email"
                autoComplete="off"
                spellCheck={false}
                dir="ltr"
                required
                maxLength={255}
                value={holder.email}
                onChange={(e) => patch({ email: e.target.value })}
              />
            </Field>
          </div>

          <div className="mt-5 max-w-2xl rounded-2xl bg-sunken p-4 text-sm text-ink-700">
            <p>{t.renewalNote}</p>
          </div>

          <label className="mt-5 flex max-w-2xl items-start gap-3">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 shrink-0 accent-bloom-600"
              checked={holder.acceptTerms}
              onChange={(e) => patch({ acceptTerms: e.target.checked })}
            />
            <span className="text-sm text-ink-700">
              {t.acceptTerms.before}
              <a
                href={marketingPage("/terms")}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-tint-fg underline hover:no-underline"
              >
                {t.acceptTerms.link}
              </a>
              {t.acceptTerms.after}
            </span>
          </label>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-60">
              {submitting ? t.submitting : t.submit(result.domain)}
            </button>
          </div>
          {orderError && (
            <p role="alert" className="mt-3 text-sm font-semibold text-danger">
              {orderError}
            </p>
          )}
        </form>
      )}
    </section>
  );
}

function Field({
  id,
  label,
  hint,
  className,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-ink-500">{hint}</p>}
    </div>
  );
}
