/**
 * Is this hostname something we are willing to make the SERVER fetch?
 *
 * ── WHY THIS IS A SECURITY CONTROL, NOT A VALIDATOR ─────────────────────────
 *
 * /api/employers/apply probes a company's website from our Vercel server. For
 * a while it probed whatever `domain` the request body contained, checked only
 * against /^[a-z0-9.-]{3,253}$/ — which happily accepts `localhost`,
 * `metadata`, `169.254.169.254` and `10.0.0.5`. Any signed-in user could point
 * our server at an internal address and read back the HTTP status and up to
 * 200 characters of <title>, which then travelled onward into an email. That
 * is an internal port-probe with an exfiltration channel.
 *
 * The real fix is upstream: the domain now comes from the application row,
 * computed by `employer_domain_of` in Postgres, which the applicant cannot
 * forge. This function is the second line, and it is deliberately strict —
 * it answers "is this plausibly a PUBLIC company website", not "is this a
 * syntactically legal hostname". Anything it is unsure about, it refuses; the
 * cost of a false refusal is one queued application a human looks at.
 */
export function isPublicHostname(h: string): boolean {
  if (!/^[a-z0-9.-]{4,253}$/.test(h)) return false;
  if (h.startsWith('.') || h.endsWith('.') || h.includes('..')) return false;
  // Reject the whole IPv4-literal class rather than enumerating private
  // ranges: a company website is a NAME, and "which ranges are internal" is a
  // list that is never quite complete. (IPv6 and ports are already excluded
  // by the charset above, which allows neither ':' nor '[').
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) return false;
  const parts = h.split('.');
  if (parts.length < 2) return false; // dotless: localhost, metadata, …
  if (!/^[a-z]{2,}$/.test(parts[parts.length - 1])) return false; // letter TLD
  if (/(^|\.)(localhost|local|internal|intranet|localdomain)$/.test(h)) return false;
  return true;
}

/**
 * Is this resolved IP address a PUBLIC one (security audit 2026-12-13, SEC-22)?
 *
 * `isPublicHostname` reads only the TEXT of a name, and a public-looking name
 * can resolve to a private address (or be pointed there later). The probe now
 * resolves the name first and refuses any private, loopback, link-local,
 * shared (CGNAT), multicast, reserved or unspecified address, IPv4 and IPv6
 * (IPv4-mapped IPv6 is unwrapped). Anything that does not parse is refused.
 */
export function isPublicAddress(ip: string): boolean {
  const a = ip.trim().toLowerCase();
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(a);
  if (mapped) return isPublicAddress(mapped[1]);
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(a);
  if (v4) {
    const [o1, o2, o3, o4] = v4.slice(1).map(Number);
    if ([o1, o2, o3, o4].some((n) => n > 255)) return false;
    if (o1 === 0 || o1 === 10 || o1 === 127) return false; // this-net, private, loopback
    if (o1 === 100 && o2 >= 64 && o2 <= 127) return false; // shared / CGNAT
    if (o1 === 169 && o2 === 254) return false; // link-local, cloud metadata
    if (o1 === 172 && o2 >= 16 && o2 <= 31) return false; // private
    if (o1 === 192 && o2 === 168) return false; // private
    if (o1 === 192 && o2 === 0 && (o3 === 0 || o3 === 2)) return false; // IETF, TEST-NET-1
    if (o1 === 198 && (o2 === 18 || o2 === 19)) return false; // benchmarking
    if (o1 === 198 && o2 === 51 && o3 === 100) return false; // TEST-NET-2
    if (o1 === 203 && o2 === 0 && o3 === 113) return false; // TEST-NET-3
    if (o1 >= 224) return false; // multicast, reserved, broadcast
    return true;
  }
  if (!a.includes(':') || !/^[0-9a-f:.]+$/.test(a)) return false;
  if (a === '::' || a === '::1') return false;
  const first = a.split(':')[0];
  const head = parseInt(first || '0', 16);
  if (Number.isNaN(head)) return false;
  if ((head & 0xfe00) === 0xfc00) return false; // unique local fc00::/7
  if ((head & 0xffc0) === 0xfe80) return false; // link-local fe80::/10
  if ((head & 0xff00) === 0xff00) return false; // multicast
  if (head === 0) return false; // ::/16 family (unspecified, mapped forms, NAT64 well-known handled as refuse)
  if (a.startsWith('64:ff9b:')) return false; // NAT64 can reach private IPv4
  if (a.startsWith('2001:db8:') || a === '2001:db8::') return false; // documentation
  return true;
}
