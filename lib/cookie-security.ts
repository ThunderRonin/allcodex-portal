/**
 * Resolve whether session/preference cookies get the `Secure` attribute.
 * `PORTAL_COOKIE_SECURE` ("true" | "false") overrides the NODE_ENV default so
 * plain-HTTP self-hosted installs can log in; unset keeps production behavior.
 */
export function isCookieSecure(): boolean {
  const override = process.env.PORTAL_COOKIE_SECURE?.trim().toLowerCase();
  if (override === "true") return true;
  if (override === "false") return false;
  return process.env.NODE_ENV === "production";
}
