import {
  buildLoginUrl,
  getSafeCallbackUrl,
  resolvePostLoginRedirectTarget,
  sanitizeInternalRedirect,
} from "@/utils/security/safeRedirect";

describe("safeRedirect", () => {
  it.each([
    ["/dashboard", "/dashboard"],
    ["/properties/123?tab=overview#details", "/properties/123?tab=overview#details"],
    ["/settings/profile", "/settings/profile"],
  ])("keeps safe internal path %s", (input, expected) => {
    expect(sanitizeInternalRedirect(input)).toBe(expected);
  });

  it.each([
    "//evil.com",
    "///evil.com",
    "https://evil.com/phish",
    "http://evil.com",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "/\\evil.com",
    "\\\\evil.com",
    "/%0d%0aLocation:https://evil.com",
    "dashboard",
    "",
    "   ",
    null,
    undefined,
  ])("falls back when target is unsafe: %s", (input) => {
    expect(sanitizeInternalRedirect(input, "/safe")).toBe("/safe");
  });

  it("rejects overly long targets", () => {
    expect(sanitizeInternalRedirect(`/${"a".repeat(3000)}`)).toBe("/");
  });

  it("reads and validates callbackUrl from search params", () => {
    expect(
      getSafeCallbackUrl(new URLSearchParams("callbackUrl=%2Fdashboard")),
    ).toBe("/dashboard");
    expect(
      getSafeCallbackUrl(
        new URLSearchParams("callbackUrl=https%3A%2F%2Fevil.com"),
      ),
    ).toBe("/");
  });

  it("builds a login URL with an encoded safe callback", () => {
    expect(buildLoginUrl("/dashboard?tab=1")).toBe(
      "/?callbackUrl=%2Fdashboard%3Ftab%3D1",
    );
    expect(buildLoginUrl("https://evil.com")).toBe("/?callbackUrl=%2F");
  });

  it("resolves only safe post-login targets that differ from the current page", () => {
    expect(
      resolvePostLoginRedirectTarget("?callbackUrl=%2Fdashboard", "/"),
    ).toBe("/dashboard");
    expect(
      resolvePostLoginRedirectTarget("?callbackUrl=%2Fdashboard", "/dashboard"),
    ).toBeNull();
    expect(
      resolvePostLoginRedirectTarget("?callbackUrl=%2Fdashboard", "/?callbackUrl=%2Fdashboard"),
    ).toBe("/dashboard");
    expect(
      resolvePostLoginRedirectTarget("?callbackUrl=https%3A%2F%2Fevil.com", "/"),
    ).toBeNull();
    expect(resolvePostLoginRedirectTarget("", "/")).toBeNull();
  });
});
