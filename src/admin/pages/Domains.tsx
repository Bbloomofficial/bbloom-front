import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "../../i18n";
import { describeProblem } from "../../api/problem";
import { problemStrings } from "../../api/problemStrings";
import { adminPath } from "../../routes";
import { useSession } from "../auth";
import { useResource } from "../hooks";
import {
  approveDomainRegistration,
  domainActions,
  fetchDomainRegistrations,
  formatRegistrarMoney,
  rejectDomainRegistration,
  retryDomainRegistration,
} from "../api/domains";
import type { AdminDomainRegistration } from "../api/domains";
import type { DomainRegistrationStatus } from "../../dashboard/api/domains";
import { adminStrings } from "../strings";
import { formatDate, formatDateTime } from "../format";

/**
 * Every domain order, newest first, with the ones that need a person on top.
 *
 * Approving spends money from the prepaid Netim account and cannot be undone —
 * Netim does not refund a registration — so it always asks first and names
 * the domain and the client.
 */
export default function Domains() {
  const { locale } = useI18n();
  const strings = adminStrings(locale);
  const t = strings.domains;
  const { token } = useSession();
  const list = useResource(() => fetchDomainRegistrations(token), [token]);
  const [filter, setFilter] = useState<"attention" | "all">("attention");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const rows = useMemo(() => {
    const all = list.data ?? [];
    return filter === "all" ? all : all.filter(needsAttention);
  }, [list.data, filter]);

  async function act(
    row: AdminDomainRegistration,
    action: "approve" | "reject" | "retry",
  ) {
    let reason: string | undefined;
    if (action === "approve" && !window.confirm(t.approveConfirm(row.domain, row.ownerName))) return;
    if (action === "retry" && !window.confirm(t.retryConfirm(row.domain))) return;
    if (action === "reject") {
      const answer = window.prompt(t.rejectPrompt(row.domain));
      if (answer === null) return;
      reason = answer;
    }
    setBusy(row.id);
    setError(null);
    try {
      const next =
        action === "approve"
          ? await approveDomainRegistration(token, row.id)
          : action === "reject"
            ? await rejectDomainRegistration(token, row.id, reason)
            : await retryDomainRegistration(token, row.id);
      list.set((list.data ?? []).map((item) => (item.id === next.id ? next : item)));
    } catch (caught) {
      setError(describeProblem(caught, problemStrings(locale), t.actionFailed));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="pb-16">
      <h1 className="text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl">{t.title}</h1>
      <p className="mt-1 max-w-2xl text-sm text-ink-600">{t.subtitle}</p>

      <div className="mt-6 flex flex-wrap gap-2">
        {(["attention", "all"] as const).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
            className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${
              filter === key
                ? "border-bloom-600 bg-bloom-600 text-white"
                : "border-ink-200 bg-surface text-ink-600 hover:border-bloom-300"
            }`}
          >
            {key === "attention" ? t.filterAttention : t.filterAll}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm font-semibold text-danger">
          {error}
        </p>
      )}

      <section className="mt-4 rounded-3xl border border-ink-100 bg-surface">
        {list.error && !list.data ? (
          <div className="p-6">
            <p className="text-sm text-ink-500">{t.loadFailed}</p>
            <button type="button" onClick={list.reload} className="btn-primary mt-3">
              {strings.ads.retry}
            </button>
          </div>
        ) : !list.data ? (
          <p className="p-6 text-sm text-ink-500">{strings.loading}</p>
        ) : rows.length === 0 ? (
          <p className="p-6 text-sm text-ink-500">
            {filter === "attention" ? t.emptyAttention : t.empty}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[60rem] text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
                  <th className="px-5 py-3">{t.colDomain}</th>
                  <th className="px-5 py-3">{t.colStatus}</th>
                  <th className="px-5 py-3">{t.colHolder}</th>
                  <th className="px-5 py-3">{t.colOrdered}</th>
                  <th className="px-5 py-3">{t.colExpires}</th>
                  <th className="px-5 py-3 text-right">{t.colCost}</th>
                  <th className="px-5 py-3">
                    <span className="sr-only">{t.colActions}</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {rows.map((row) => {
                  const actions = domainActions(row);
                  return (
                    <tr key={row.id} className="align-top">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-ink-900" dir="ltr" translate="no">
                          {row.domain}
                        </p>
                        <Link
                          to={adminPath(`/sites/${row.siteId}`)}
                          className="whitespace-nowrap text-xs font-semibold text-tint-fg hover:underline"
                        >
                          {t.openSite}
                        </Link>
                      </td>
                      <td className="px-5 py-4">
                        <StatusPill status={row.status} label={t.status[row.status]} />
                        {row.status === "ACTIVE" && !row.dnsConfigured && (
                          <p className="mt-1 text-xs font-semibold text-danger">{t.dnsMissing}</p>
                        )}
                        {row.errorCode && (
                          <p className="mt-1 max-w-xs text-xs text-ink-600">
                            <span className="font-semibold" translate="no">
                              {row.errorCode}
                            </span>
                            {row.errorDetail ? ` — ${row.errorDetail}` : ""}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-ink-900">{row.ownerOrganisation ?? row.ownerName}</p>
                        {row.ownerOrganisation && <p className="text-xs text-ink-600">{row.ownerName}</p>}
                        <p className="text-xs text-ink-500" dir="ltr" translate="no">
                          {row.ownerEmail}
                        </p>
                        <p className="whitespace-nowrap text-xs text-ink-500" dir="ltr">
                          {row.ownerPhone}
                        </p>
                        <p className="text-xs text-ink-500">
                          {row.ownerAddress}, {row.ownerCity}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-ink-600 tabular-nums">
                        {formatDateTime(row.createdAt, locale)}
                        {row.approvedByEmail && (
                          <p className="text-xs text-ink-500">{t.approvedBy(row.approvedByEmail)}</p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-ink-600 tabular-nums">
                        {row.expiresAt ? formatDate(row.expiresAt, locale) : "—"}
                      </td>
                      <td className="px-5 py-4 text-right text-ink-600 tabular-nums">
                        {formatRegistrarMoney(row.costMinor, row.costCurrency)}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap justify-end gap-2">
                          {actions.approve && (
                            <button
                              type="button"
                              disabled={busy !== null}
                              onClick={() => void act(row, "approve")}
                              className="btn-primary btn-sm disabled:opacity-60"
                            >
                              {busy === row.id ? t.working : t.approve}
                            </button>
                          )}
                          {actions.retry && (
                            <button
                              type="button"
                              disabled={busy !== null}
                              onClick={() => void act(row, "retry")}
                              className="btn-secondary btn-sm disabled:opacity-60"
                            >
                              {row.status === "ACTIVE" ? t.retryDns : t.retry}
                            </button>
                          )}
                          {actions.reject && (
                            <button
                              type="button"
                              disabled={busy !== null}
                              onClick={() => void act(row, "reject")}
                              className="text-sm font-semibold text-danger hover:underline disabled:opacity-50"
                            >
                              {t.reject}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

/** Waiting for a person, failed, stuck at the registrar, or registered but not pointed at us. */
export function needsAttention(row: AdminDomainRegistration): boolean {
  if (row.status === "AWAITING_APPROVAL" || row.status === "FAILED") return true;
  if (row.status === "ACTIVE" && !row.dnsConfigured) return true;
  return !!row.errorCode && row.status !== "REJECTED" && row.status !== "EXPIRED";
}

const PILL: Record<DomainRegistrationStatus, string> = {
  AWAITING_APPROVAL: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200",
  REQUESTED: "border-ink-200 bg-ink-50 text-ink-600",
  PENDING: "border-ink-200 bg-ink-50 text-ink-600",
  ACTIVE: "border-success-border bg-success-soft text-success-strong",
  FAILED: "border-danger/30 bg-danger/10 text-danger",
  REJECTED: "border-ink-200 bg-ink-50 text-ink-500",
  EXPIRED: "border-ink-200 bg-ink-50 text-ink-500",
};

function StatusPill({ status, label }: { status: DomainRegistrationStatus; label: string }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${PILL[status]}`}
    >
      {label}
    </span>
  );
}
