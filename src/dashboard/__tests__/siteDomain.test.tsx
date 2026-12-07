import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ApiError } from "../../api/http";
import type { AccountSite } from "../api/types";
import { domainStage, normaliseDomain } from "../api/domains";
import type { SiteDomainRegistrations } from "../api/domains";
import { domainActions } from "../../admin/api/domains";
import { needsAttention } from "../../admin/pages/Domains";

/**
 * The domain screen spends bbloom's money, so the assertions are about who is
 * allowed to get as far as an order:
 *
 * - a free site asks the server nothing and meets the offer;
 * - a paid plan without a domain is told so, not shown a search box;
 * - an order carries the holder exactly as typed, with the terms accepted;
 * - a refusal is shown in the client's words, keyed on the code.
 */

const fetchDomainRegistrations = vi.fn();
const searchDomain = vi.fn();
const orderDomain = vi.fn();
const handleError = vi.fn();

let site: AccountSite;
let isOwner = true;

vi.mock("../api/domains", async (original) => ({
  ...(await original<typeof import("../api/domains")>()),
  fetchDomainRegistrations: (...args: unknown[]) => fetchDomainRegistrations(...args),
  searchDomain: (...args: unknown[]) => searchDomain(...args),
  orderDomain: (...args: unknown[]) => orderDomain(...args),
  sendDomainAuthCode: vi.fn(),
}));

vi.mock("../auth", () => ({
  useSession: () => ({ token: "tok", handleError }),
  useAuth: () => ({ handleError }),
}));

vi.mock("../site", () => ({
  useActiveSite: () => site,
  useIsOwner: () => isOwner,
}));

vi.mock("../../i18n", () => ({
  useI18n: () => ({ locale: "en" }),
}));

const { default: SiteDomain } = await import("../pages/SiteDomain");

function accountSite(over: Partial<AccountSite> = {}): AccountSite {
  return {
    id: "site-1",
    slug: "marita",
    businessName: "Marita",
    status: "PUBLISHED",
    role: "SITE_OWNER",
    defaultLanguage: "ka",
    subscription: { status: "ACTIVE", allowsPaidFeatures: true },
    ...over,
  } as AccountSite;
}

function overview(over: Partial<SiteDomainRegistrations> = {}): SiteDomainRegistrations {
  return { included: 1, used: 0, canOrder: true, registrations: [], ...over };
}

function show() {
  return render(
    <MemoryRouter>
      <SiteDomain />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  site = accountSite();
  isOwner = true;
  fetchDomainRegistrations.mockReset();
  searchDomain.mockReset();
  orderDomain.mockReset();
  handleError.mockReset();
  fetchDomainRegistrations.mockResolvedValue(overview());
});

describe("the domain screen", () => {
  it("offers a free site a plan and asks the server nothing", async () => {
    site = accountSite({
      subscription: { status: "NONE", allowsPaidFeatures: false },
    } as Partial<AccountSite>);

    show();

    expect(await screen.findByTestId("domain-locked-FREE_PLAN")).toBeInTheDocument();
    expect(fetchDomainRegistrations).not.toHaveBeenCalled();
  });

  it("tells a paid plan without a domain so, instead of a search box", async () => {
    fetchDomainRegistrations.mockResolvedValue(overview({ included: 0, canOrder: false }));

    show();

    expect(await screen.findByTestId("domain-not-included")).toBeInTheDocument();
    expect(screen.queryByLabelText("Domain name")).not.toBeInTheDocument();
  });

  it("catches a malformed name before asking the registry", async () => {
    show();
    const input = await screen.findByLabelText("Domain name");

    fireEvent.change(input, { target: { value: "-cafe" } });
    fireEvent.click(screen.getByRole("button", { name: "Check" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Latin letters");
    expect(searchDomain).not.toHaveBeenCalled();
  });

  it("orders an available name with the holder as typed", async () => {
    searchDomain.mockResolvedValue({ domain: "marita.ge", result: "AVAILABLE" });
    orderDomain.mockResolvedValue({ id: "r1", domain: "marita.ge", status: "AWAITING_APPROVAL" });

    show();
    fireEvent.change(await screen.findByLabelText("Domain name"), { target: { value: "Marita" } });
    fireEvent.click(screen.getByRole("button", { name: "Check" }));

    expect(await screen.findByTestId("domain-result-AVAILABLE")).toBeInTheDocument();
    expect(searchDomain).toHaveBeenCalledWith("tok", "site-1", "marita.ge");

    fireEvent.change(screen.getByLabelText("Contact's first name"), { target: { value: "Nino" } });
    fireEvent.change(screen.getByLabelText("Contact's last name"), { target: { value: "Beridze" } });
    fireEvent.change(screen.getByLabelText("Address"), { target: { value: "1 Rustaveli Ave" } });
    fireEvent.change(screen.getByLabelText("City"), { target: { value: "Tbilisi" } });
    fireEvent.change(screen.getByLabelText("Phone"), { target: { value: "555 12 34 56" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "nino@example.ge" } });

    // Not accepted yet: refused here, nothing sent.
    fireEvent.click(screen.getByRole("button", { name: "Register marita.ge" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Tick the box");
    expect(orderDomain).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Register marita.ge" }));

    await waitFor(() => expect(orderDomain).toHaveBeenCalledTimes(1));
    expect(orderDomain.mock.calls[0][2]).toEqual({
      name: "marita.ge",
      firstName: "Nino",
      lastName: "Beridze",
      organisation: "Marita",
      address: "1 Rustaveli Ave",
      city: "Tbilisi",
      postcode: undefined,
      phone: "555 12 34 56",
      email: "nino@example.ge",
      language: "EN",
      acceptTerms: true,
    });
    expect(await screen.findByText(/received your order for marita\.ge/)).toBeInTheDocument();
  });

  it("explains a refusal in the client's words, keyed on the code", async () => {
    searchDomain.mockRejectedValue(
      new ApiError("Your plan's domain has already been registered", 409, {}, { code: "DOMAIN_ALLOWANCE_USED" }),
    );

    show();
    fireEvent.change(await screen.findByLabelText("Domain name"), { target: { value: "marita" } });
    fireEvent.click(screen.getByRole("button", { name: "Check" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Your plan's domain is already registered for this website.",
    );
  });

  it("does not offer an editor the order form", async () => {
    isOwner = false;

    show();

    expect(await screen.findByText("Only the website's owner can order its domain.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Domain name")).not.toBeInTheDocument();
  });
});

describe("domain names", () => {
  it("accepts what a client types", () => {
    expect(normaliseDomain("My-Cafe")).toBe("my-cafe.ge");
    expect(normaliseDomain(" my-cafe.GE ")).toBe("my-cafe.ge");
    expect(normaliseDomain("www.cafe24.ge")).toBe("cafe24.ge");
  });

  it.each(["", "a", "-cafe", "cafe-", "ca fe", "კაფე", "xn--80ak6aa92e", "cafe.com", "shop.com.ge", "a--b"])(
    "refuses %j, as the backend does",
    (input) => expect(normaliseDomain(input)).toBeNull(),
  );
});

describe("what a status means", () => {
  it("tells a client one thing while we work on it", () => {
    expect(domainStage("AWAITING_APPROVAL")).toBe("working");
    expect(domainStage("REQUESTED")).toBe("working");
    expect(domainStage("PENDING")).toBe("working");
    expect(domainStage("ACTIVE")).toBe("active");
    expect(domainStage("FAILED")).toBe("failed");
    expect(domainStage("EXPIRED")).toBe("ended");
  });

  it("offers staff only what the backend allows", () => {
    expect(domainActions({ status: "AWAITING_APPROVAL", dnsConfigured: false })).toEqual({
      approve: true,
      reject: true,
      retry: false,
    });
    expect(domainActions({ status: "ACTIVE", dnsConfigured: false }).retry).toBe(true);
    expect(domainActions({ status: "ACTIVE", dnsConfigured: true })).toEqual({
      approve: false,
      reject: false,
      retry: false,
    });
  });

  it("puts stuck and unpointed domains in front of staff", () => {
    const row = { status: "ACTIVE", dnsConfigured: true } as Parameters<typeof needsAttention>[0];
    expect(needsAttention(row)).toBe(false);
    expect(needsAttention({ ...row, dnsConfigured: false })).toBe(true);
    expect(needsAttention({ ...row, status: "PENDING", errorCode: "OPERATION_STUCK" })).toBe(true);
    expect(needsAttention({ ...row, status: "REJECTED", errorCode: "REJECTED" })).toBe(false);
  });
});
