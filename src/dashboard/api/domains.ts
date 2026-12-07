import { request } from "../../api/http";

/**
 * Buying the `.ge` domain a plan includes.
 *
 * The backend decides everything that costs money — whether the plan includes
 * a domain, whether one is left, whether the name is free, whether staff must
 * approve it first. This module only carries the questions and the answers.
 */

export type DomainRegistrationStatus =
  | "AWAITING_APPROVAL"
  | "REQUESTED"
  | "PENDING"
  | "ACTIVE"
  | "FAILED"
  | "REJECTED"
  | "EXPIRED";

export type DomainRegistration = {
  id: string;
  siteId: string;
  domain: string;
  status: DomainRegistrationStatus;
  registeredAt?: string;
  expiresAt?: string;
  dnsConfigured: boolean;
  errorCode?: string;
  createdAt: string;
};

export type SiteDomainRegistrations = {
  /** How many domains this website's plan includes. */
  included: number;
  /** How many of those are taken by a live or pending registration. */
  used: number;
  canOrder: boolean;
  registrations?: DomainRegistration[];
};

/**
 * `UNAVAILABLE` covers reserved, premium and not-for-sale names: to a client
 * they all mean the same thing, "not this one".
 */
export type DomainSearchResultKind = "AVAILABLE" | "TAKEN" | "UNAVAILABLE" | "UNKNOWN";

export type DomainSearchResult = { domain: string; result: DomainSearchResultKind };

/** The holder: the person or business the domain is registered to. */
export type DomainOrder = {
  name: string;
  firstName: string;
  lastName: string;
  organisation?: string;
  address: string;
  city: string;
  postcode?: string;
  phone: string;
  email: string;
  /** The language of the registrar's emails to the holder. */
  language: "KA" | "EN";
  acceptTerms: boolean;
};

function authed<T>(token: string, path: string, init?: RequestInit) {
  return request<T>(path, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, ...init?.headers },
  });
}

const base = (siteId: string) => `/manage/sites/${siteId}/domain-registrations`;

export function fetchDomainRegistrations(
  token: string,
  siteId: string,
): Promise<SiteDomainRegistrations> {
  return authed<SiteDomainRegistrations>(token, base(siteId));
}

export function searchDomain(
  token: string,
  siteId: string,
  name: string,
): Promise<DomainSearchResult> {
  return authed<DomainSearchResult>(
    token,
    `${base(siteId)}/search?name=${encodeURIComponent(name)}`,
  );
}

export function orderDomain(
  token: string,
  siteId: string,
  order: DomainOrder,
): Promise<DomainRegistration> {
  return authed<DomainRegistration>(token, base(siteId), {
    method: "POST",
    body: JSON.stringify(order),
  });
}

/** Netim emails the transfer code to the holder. Nothing comes back here. */
export function sendDomainAuthCode(
  token: string,
  siteId: string,
  registrationId: string,
): Promise<void> {
  return authed<void>(token, `${base(siteId)}/${registrationId}/auth-code`, {
    method: "POST",
  });
}

export const DOMAIN_TLD = ".ge";

/**
 * The same rule the backend applies, so a client learns about a typo before a
 * request rather than after one. The backend still decides: this only spares
 * a round trip.
 *
 * `"My-Cafe"`, `"my-cafe.ge"` and `"www.my-cafe.ge"` all become
 * `"my-cafe.ge"`. Anything that cannot be a second-level `.ge` name is `null`.
 */
export function normaliseDomain(input: string): string | null {
  let value = input.trim().toLowerCase();
  if (value.startsWith("www.")) value = value.slice(4);
  if (value.endsWith(DOMAIN_TLD)) value = value.slice(0, -DOMAIN_TLD.length);
  if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])$/.test(value)) return null;
  if (value.includes("--")) return null;
  return value + DOMAIN_TLD;
}

/** Statuses that still hold the plan's domain, as the backend counts them. */
export const COUNTED_STATUSES: ReadonlySet<DomainRegistrationStatus> = new Set([
  "AWAITING_APPROVAL",
  "REQUESTED",
  "PENDING",
  "ACTIVE",
]);

/** What a client is told about a registration, in four words rather than seven. */
export type DomainStage = "working" | "active" | "failed" | "ended";

export function domainStage(status: DomainRegistrationStatus): DomainStage {
  switch (status) {
    case "ACTIVE":
      return "active";
    case "FAILED":
      return "failed";
    case "REJECTED":
    case "EXPIRED":
      return "ended";
    default:
      // Waiting for staff, sent, or pending at the registry are one thing to
      // a client: we are on it. Telling them "awaiting approval" invites the
      // question of whose approval, which they cannot do anything about.
      return "working";
  }
}
