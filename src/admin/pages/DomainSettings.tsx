import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { ApiError } from "../../api/http";
import { useI18n } from "../../i18n";
import { useSession } from "../auth";
import { useResource } from "../hooks";
import {
  fetchRegistrarSettings,
  formatRegistrarMoney,
  testRegistrar,
  updateRegistrarSettings,
} from "../api/domains";
import type {
  RegistrarEnvironment,
  RegistrarSettings,
  RegistrarTestResult,
} from "../api/domains";
import { adminStrings } from "../strings";
import { formatDateTime } from "../format";

/**
 * The Netim credentials and the spending limits.
 *
 * The API password works like the Meta token: it goes in and never comes back,
 * so a blank box means *keep*, and clearing it is its own button. Every
 * registration spends real money from a prepaid account with no refunds, which
 * is why approval, the price ceiling and the daily cap sit beside the password
 * rather than on some other screen.
 */
export default function DomainSettings() {
  const { locale } = useI18n();
  const strings = adminStrings(locale);
  const t = strings.domains.settings;
  const { token } = useSession();
  const view = useResource(() => fetchRegistrarSettings(token), [token]);
  const settings = view.data ?? null;

  const [enabled, setEnabled] = useState(false);
  const [environment, setEnvironment] = useState<RegistrarEnvironment>("OTE");
  const [accountId, setAccountId] = useState("");
  const [secret, setSecret] = useState("");
  const [apiBaseUrl, setApiBaseUrl] = useState("");
  const [targetIpv4, setTargetIpv4] = useState("");
  const [requireApproval, setRequireApproval] = useState(true);
  const [maxPrice, setMaxPrice] = useState("");
  const [dailyLimit, setDailyLimit] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [test, setTest] = useState<RegistrarTestResult | null>(null);

  useEffect(() => {
    if (!settings) return;
    setEnabled(settings.enabled);
    setEnvironment(settings.environment);
    setAccountId(settings.accountId ?? "");
    setApiBaseUrl(settings.apiBaseUrl ?? "");
    setTargetIpv4(settings.targetIpv4 ?? "");
    setRequireApproval(settings.requireApproval);
    setMaxPrice((settings.maxPriceMinor / 100).toFixed(2));
    setDailyLimit(String(settings.dailyLimit));
  }, [settings]);

  /** "18.94" or "18,94" as 1894 cents; anything else is `undefined`. */
  function centsOf(raw: string): number | undefined {
    const value = Number(raw.trim().replace(",", "."));
    if (!Number.isFinite(value) || value <= 0) return undefined;
    return Math.round(value * 100);
  }

  async function save(body: { removeSecret?: boolean } = {}) {
    if (!settings || busy) return;
    const maxPriceMinor = centsOf(maxPrice);
    const limit = Number(dailyLimit.trim());
    if (maxPriceMinor === undefined) {
      setError(t.badPrice);
      return;
    }
    if (!Number.isInteger(limit) || limit < 1) {
      setError(t.badLimit);
      return;
    }
    if (
      environment === "PRODUCTION" &&
      settings.environment !== "PRODUCTION" &&
      !window.confirm(t.productionConfirm)
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const next = await updateRegistrarSettings(token, {
        enabled,
        environment,
        accountId: accountId.trim() || undefined,
        secret: body.removeSecret ? undefined : secret.trim() || undefined,
        removeSecret: body.removeSecret === true,
        apiBaseUrl: apiBaseUrl.trim() || undefined,
        targetIpv4: targetIpv4.trim() || undefined,
        requireApproval,
        maxPriceMinor,
        dailyLimit: limit,
      });
      setSecret("");
      setTest(null);
      view.set(next);
      setSaved(true);
    } catch (caught) {
      setError(describe(caught));
    } finally {
      setBusy(false);
    }
  }

  function describe(caught: unknown): string {
    if (caught instanceof ApiError) {
      if (caught.code === "REGISTRAR_CREDENTIAL_KEY_MISSING") return t.noKeyBody;
      if (caught.fields?.targetIpv4 !== undefined) return t.badIp;
    }
    return t.saveFailed;
  }

  async function runTest() {
    setTesting(true);
    setTest(null);
    try {
      setTest(await testRegistrar(token));
    } catch {
      setTest({ ok: false, environment, error: t.testFailed });
    } finally {
      setTesting(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void save();
  }

  if (!settings) {
    return view.error ? (
      <div className="rounded-3xl border border-ink-100 bg-surface p-6">
        <p className="text-sm text-ink-500">{t.loadFailed}</p>
        <button type="button" onClick={view.reload} className="btn-primary mt-3">
          {strings.ads.retry}
        </button>
      </div>
    ) : (
      <p className="mt-8 text-sm text-ink-500">{strings.loading}</p>
    );
  }

  return (
    <div className="pb-16">
      <h1 className="text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl">{t.title}</h1>
      <p className="mt-1 max-w-2xl text-sm text-ink-600">{t.subtitle}</p>

      <Summary settings={settings} copy={t} locale={locale} />

      {!settings.canStoreSecret && (
        <div className="mt-6 rounded-3xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/60 dark:bg-amber-950/30">
          <p className="text-sm font-bold text-ink-900">{t.noKeyTitle}</p>
          <p className="mt-1 text-sm text-ink-700">{t.noKeyBody}</p>
        </div>
      )}

      <form onSubmit={submit} className="mt-6 space-y-6" noValidate>
        <section className="rounded-3xl border border-ink-100 bg-surface p-6">
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 shrink-0 accent-bloom-600"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
            />
            <span>
              <span className="text-sm font-semibold text-ink-900">{t.enabledLabel}</span>
              <span className="mt-1 block text-xs text-ink-500">{t.enabledHint}</span>
            </span>
          </label>

          <fieldset className="mt-5">
            <legend className="label">{t.environmentLabel}</legend>
            <div className="flex flex-wrap gap-2">
              {(["OTE", "PRODUCTION"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={environment === option}
                  onClick={() => setEnvironment(option)}
                  className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${
                    environment === option
                      ? "border-bloom-600 bg-bloom-600 text-white"
                      : "border-ink-200 bg-surface text-ink-600 hover:border-bloom-300"
                  }`}
                >
                  {t.environments[option]}
                </button>
              ))}
            </div>
            <p className="mt-2 max-w-2xl text-xs text-ink-500">
              {environment === "OTE" ? t.oteHint : t.productionHint}
            </p>
          </fieldset>
        </section>

        <section className="rounded-3xl border border-ink-100 bg-surface p-6">
          <h2 className="text-lg font-bold text-ink-900">{t.credentialsTitle}</h2>
          <div className="mt-4 grid max-w-2xl gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="reg-account">
                {t.accountLabel}
              </label>
              <input
                id="reg-account"
                className="field"
                dir="ltr"
                autoComplete="off"
                spellCheck={false}
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
              />
              <p className="mt-1 text-xs text-ink-500">{t.accountHint}</p>
            </div>
            <div>
              <label className="label" htmlFor="reg-secret">
                {t.secretLabel}
              </label>
              <input
                id="reg-secret"
                className="field"
                type="password"
                dir="ltr"
                autoComplete="new-password"
                spellCheck={false}
                disabled={!settings.canStoreSecret}
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
              />
              <p className="mt-1 text-xs text-ink-500">
                {settings.secretSet
                  ? t.secretStored(settings.secretHint ?? "****")
                  : t.secretNotStored}
              </p>
              {settings.secretSet && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm(t.clearSecretConfirm)) void save({ removeSecret: true });
                  }}
                  className="mt-2 text-sm font-semibold text-danger hover:underline disabled:opacity-50"
                >
                  {t.clearSecret}
                </button>
              )}
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="reg-url">
                {t.urlLabel}
              </label>
              <input
                id="reg-url"
                className="field"
                dir="ltr"
                autoComplete="off"
                spellCheck={false}
                placeholder={environment === "OTE" ? "http://oterest.netim.com/1.0/" : "https://rest.netim.com/1.0/"}
                value={apiBaseUrl}
                onChange={(e) => setApiBaseUrl(e.target.value)}
              />
              <p className="mt-1 text-xs text-ink-500">{t.urlHint}</p>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-ink-100 bg-surface p-6">
          <h2 className="text-lg font-bold text-ink-900">{t.limitsTitle}</h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-600">{t.limitsHint}</p>
          <label className="mt-4 flex items-start gap-3">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 shrink-0 accent-bloom-600"
              checked={requireApproval}
              onChange={(e) => setRequireApproval(e.target.checked)}
            />
            <span>
              <span className="text-sm font-semibold text-ink-900">{t.approvalLabel}</span>
              <span className="mt-1 block text-xs text-ink-500">{t.approvalHint}</span>
            </span>
          </label>
          <div className="mt-5 grid max-w-2xl gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="reg-price">
                {t.maxPriceLabel}
              </label>
              <input
                id="reg-price"
                className="field tabular-nums"
                inputMode="decimal"
                dir="ltr"
                autoComplete="off"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              />
              <p className="mt-1 text-xs text-ink-500">{t.maxPriceHint}</p>
            </div>
            <div>
              <label className="label" htmlFor="reg-daily">
                {t.dailyLimitLabel}
              </label>
              <input
                id="reg-daily"
                className="field tabular-nums"
                inputMode="numeric"
                dir="ltr"
                autoComplete="off"
                value={dailyLimit}
                onChange={(e) => setDailyLimit(e.target.value)}
              />
              <p className="mt-1 text-xs text-ink-500">{t.dailyLimitHint}</p>
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="reg-ip">
                {t.ipLabel}
              </label>
              <input
                id="reg-ip"
                className="field sm:max-w-xs"
                dir="ltr"
                autoComplete="off"
                spellCheck={false}
                placeholder="203.0.113.10"
                value={targetIpv4}
                onChange={(e) => setTargetIpv4(e.target.value)}
              />
              <p className="mt-1 text-xs text-ink-500">{t.ipHint}</p>
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
            {busy ? t.saving : t.save}
          </button>
          <button
            type="button"
            disabled={testing || busy || !settings.configured}
            onClick={() => void runTest()}
            className="btn-secondary disabled:opacity-60"
          >
            {testing ? t.testing : t.test}
          </button>
          {saved && (
            <span role="status" className="text-sm font-semibold text-success-strong">
              {t.saved}
            </span>
          )}
        </div>
        {!settings.configured && <p className="text-xs text-ink-500">{t.testNeedsConfig}</p>}
        {error && (
          <p role="alert" className="text-sm font-semibold text-danger">
            {error}
          </p>
        )}
        {test && (
          <div
            role="status"
            className={
              test.ok
                ? "max-w-2xl rounded-2xl border border-success-border bg-success-soft px-4 py-3 text-sm text-success-strong"
                : "max-w-2xl rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
            }
          >
            <p className="font-semibold">
              {test.ok ? t.testOk(t.environments[test.environment]) : t.testBad}
            </p>
            {test.ok && (
              <p className="mt-1">
                {t.balance(formatRegistrarMoney(test.balanceMinor))}
                {test.nameservers?.length ? ` · ${test.nameservers.join(", ")}` : ""}
              </p>
            )}
            {!test.ok && test.error && <p className="mt-1">{test.error}</p>}
          </div>
        )}
      </form>
    </div>
  );
}

function Summary({
  settings,
  copy: t,
  locale,
}: {
  settings: RegistrarSettings;
  copy: ReturnType<typeof adminStrings>["domains"]["settings"];
  locale: ReturnType<typeof useI18n>["locale"];
}) {
  const live = settings.configured && settings.environment === "PRODUCTION";
  return (
    <div
      className={`mt-6 rounded-3xl border p-5 ${
        live
          ? "border-amber-200 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/30"
          : "border-ink-100 bg-sunken"
      }`}
    >
      <p className="text-sm font-bold text-ink-900">
        {!settings.configured ? t.stateOff : live ? t.stateLive : t.stateTest}
      </p>
      <p className="mt-1 max-w-2xl text-sm text-ink-700">
        {!settings.configured ? t.stateOffBody : live ? t.stateLiveBody : t.stateTestBody}
      </p>
      {settings.updatedAt && (
        <p className="mt-2 text-xs text-ink-500">
          {settings.updatedByEmail
            ? t.savedBy(formatDateTime(settings.updatedAt, locale), settings.updatedByEmail)
            : t.savedAt(formatDateTime(settings.updatedAt, locale))}
        </p>
      )}
    </div>
  );
}
