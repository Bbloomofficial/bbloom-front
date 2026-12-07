import { request } from "../../api/http";
import type { DomainRegistrationStatus } from "../../dashboard/api/domains";

/**
 * Staff side of domain registration: the Netim credentials and limits, and the
 * queue of orders to approve. All under `/admin`, so ADMIN or OWNER only.
 */

export type RegistrarEnvironment = "OTE" | "PRODUCTION";

/** The API password never comes back; `secretHint` is its last four characters. */
export type RegistrarSettings = {
  enabled: boolean;
  environment: RegistrarEnvironment;
  accountId?: string;
  secretSet: boolean;
  secretHint?: string;
  apiBaseUrl?: string;
  targetIpv4?: string;
  requireApproval: boolean;
  /** In minor units of the registrar account's currency (euro cents for Netim). */
  maxPriceMinor: number;
  dailyLimit: number;
  /** Enabled, with an account id and a password that decrypts. */
  configured: boolean;
  /** Whether the server has a key to encrypt the password with. */
  canStoreSecret: boolean;
  updatedAt?: string;
  updatedByEmail?: string;
};

/**
 * A whole-record write. `secret` absent or blank keeps the stored one;
 * `removeSecret` clears it.
 */
export type RegistrarSettingsUpdate = {
  enabled: boolean;
  environment: RegistrarEnvironment;
  accountId?: string;
  secret?: string;
  removeSecret: boolean;
  apiBaseUrl?: string;
  targetIpv4?: string;
  requireApproval: boolean;
  maxPriceMinor: number;
  dailyLimit: number;
};

export type RegistrarTestResult = {
  ok: boolean;
  environment: RegistrarEnvironment;
  balanceMinor?: number;
  nameservers?: string[];
  error?: string;
};

export type AdminDomainRegistration = {
  id: string;
  siteId: string;
  domain: string;
  status: DomainRegistrationStatus;
  ownerName: string;
  ownerOrganisation?: string;
  ownerEmail: string;
  ownerPhone: string;
  ownerAddress: string;
  ownerCity: string;
  ownerCountry: string;
  operationKind?: string;
  operationRef?: string;
  operationStartedAt?: string;
  costMinor?: number;
  costCurrency?: string;
  registeredAt?: string;
  expiresAt?: string;
  dnsConfigured: boolean;
  errorCode?: string;
  errorDetail?: string;
  requestedByEmail?: string;
  approvedByEmail?: string;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
};

function authed<T>(token: string, path: string, init?: RequestInit) {
  return request<T>(path, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, ...init?.headers },
  });
}

export function fetchRegistrarSettings(token: string): Promise<RegistrarSettings> {
  return authed<RegistrarSettings>(token, "/admin/domains/settings");
}

export function updateRegistrarSettings(
  token: string,
  body: RegistrarSettingsUpdate,
): Promise<RegistrarSettings> {
  return authed<RegistrarSettings>(token, "/admin/domains/settings", {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

/** Opens a session with Netim, reads the balance, closes it. Spends nothing. */
export function testRegistrar(token: string): Promise<RegistrarTestResult> {
  return authed<RegistrarTestResult>(token, "/admin/domains/settings/test", {
    method: "POST",
  });
}

export function fetchDomainRegistrations(token: string): Promise<AdminDomainRegistration[]> {
  return authed<AdminDomainRegistration[]>(token, "/admin/domains/registrations");
}

export function approveDomainRegistration(
  token: string,
  id: string,
): Promise<AdminDomainRegistration> {
  return authed<AdminDomainRegistration>(token, `/admin/domains/registrations/${id}/approve`, {
    method: "POST",
  });
}

export function rejectDomainRegistration(
  token: string,
  id: string,
  reason?: string,
): Promise<AdminDomainRegistration> {
  return authed<AdminDomainRegistration>(token, `/admin/domains/registrations/${id}/reject`, {
    method: "POST",
    body: JSON.stringify({ reason: reason?.trim() || undefined }),
  });
}

export function retryDomainRegistration(
  token: string,
  id: string,
): Promise<AdminDomainRegistration> {
  return authed<AdminDomainRegistration>(token, `/admin/domains/registrations/${id}/retry`, {
    method: "POST",
  });
}

/** What staff can do to a row in its current state. Mirrors the backend's rules. */
export function domainActions(row: Pick<AdminDomainRegistration, "status" | "dnsConfigured">) {
  return {
    approve: row.status === "AWAITING_APPROVAL",
    reject: row.status === "AWAITING_APPROVAL" || row.status === "FAILED",
    retry: row.status === "FAILED" || (row.status === "ACTIVE" && !row.dnsConfigured),
  };
}

/** Euro cents as "€18.94". Netim bills in the account's currency, which is euro. */
export function formatRegistrarMoney(minor: number | undefined, currency = "EUR"): string {
  if (minor === undefined) return "—";
  const symbol = currency === "EUR" ? "€" : `${currency} `;
  return `${symbol}${(minor / 100).toFixed(2)}`;
}
