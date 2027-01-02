// Exact, existing public portfolio identity; not a credential.
export const SAI_PORTFOLIO_UID = "W8ScjbrMSuXBaQm5IWCQ5E6bAsk2";
const personalHosts = new Set(["saikumar.is-a.dev", "www.saikumar.is-a.dev"]);

/** Redirect obsolete owner-only case routes without looking up any requested ID.
 * The canonical archive resolves aliases against its already-loaded published records.
 */
export function saiLegacyProjectLocation(host: string, pathname: string): string | null {
  // Next route params decode percent-escaped segments; the redirect must match them too.
  try { pathname = decodeURIComponent(pathname); } catch { return null; }
  const personal = personalHosts.has(host);
  const ownerPath = `/p/${SAI_PORTFOLIO_UID}/projects`;
  const prefix = pathname === ownerPath || pathname.startsWith(ownerPath + "/") ? ownerPath
    : personal && (pathname === "/projects" || pathname.startsWith("/projects/")) ? "/projects" : null;
  if (!prefix) return null;
  const root = personal ? "/" : `/p/${SAI_PORTFOLIO_UID}`;
  const suffix = pathname.slice(prefix.length).replace(/\/$/, "");
  if (!suffix) return root;
  // IDs must be a single document path segment. Reject unexpected nested paths.
  const id = suffix.slice(1);
  if (!/^\/[A-Za-z0-9_-]{1,128}$/.test(suffix)) return root;
  return root + "?project=" + encodeURIComponent("live-" + id);
}
