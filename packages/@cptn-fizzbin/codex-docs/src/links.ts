import { joinRoute } from "./navigation.ts"

/** A link to check once every page is rendered. */
export interface SiteLink {
  /** Named in the warning, such as a file or `header`. */
  from: string
  /** The link as written. */
  url: string
  /** The target relative to the site's base, such as `guides/setup/`. */
  path: string
  /** The anchor, without its `#`. */
  hash?: string
}

export function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

/** Splits a URL into its path, without any query, and its anchor. */
export function splitUrl(url: string): { path: string; hash?: string } {
  const at = url.indexOf("#")
  const path = (at === -1 ? url : url.slice(0, at)).split("?")[0] ?? ""
  return { path: safeDecode(path), hash: at === -1 ? undefined : url.slice(at + 1) }
}

const unescapeHtml = (value: string): string =>
  value.replace(/&quot;/g, "\"").replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")

/** Scans rather than matches, as a pattern is slow on many unclosed comments. */
function withoutComments(html: string): string {
  let kept = ""
  let from = 0
  for (let open = html.indexOf("<!--"); open !== -1; open = html.indexOf("<!--", from)) {
    kept += html.slice(from, open)
    const close = html.indexOf("-->", open + 4)
    // An unclosed comment runs to the end, as it does in a browser.
    if (close === -1) return kept
    from = close + 3
  }

  return kept + html.slice(from)
}

/** Everything an anchor can point at: every `id`, and the `name` of `a` elements. */
export function findAnchorTargets(html: string): Set<string> {
  const found = withoutComments(html).matchAll(/<(?:[a-z][^<>]*?\sid|a\b[^<>]*?\sname)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)
  return new Set([...found].map((match) => unescapeHtml(match[1] ?? match[2] ?? "")))
}

/** The anchors that links within a page point at, without their `#`. */
export function findAnchorLinks(html: string): string[] {
  const found = withoutComments(html).matchAll(/<a\b[^<>]*?\shref\s*=\s*(?:"#([^"]*)"|'#([^']*)')/gi)
  return [...found].map((match) => unescapeHtml(match[1] ?? match[2] ?? ""))
}

/**
 * The warnings for links whose page, file or anchor does not exist. `pages` maps
 * each route to its anchor targets.
 */
export function checkLinks(
  links: SiteLink[],
  pages: Map<string, Set<string>>,
  hasFile: (path: string) => boolean,
): string[] {
  const warnings = new Set<string>()
  for (const { from, url, path, hash } of links) {
    const targets = pages.get(joinRoute("/", path.replace(/(^|\/)index\.html$/, "$1") || "."))
    if (!targets) {
      if (!hasFile(path)) warnings.add(`${from}: broken or unpublished link "${url}"`)
      continue
    }

    // An empty anchor and `top` are the top of any page.
    const anchor = safeDecode(hash ?? "")
    if (anchor && anchor.toLowerCase() !== "top" && !targets.has(anchor) && !targets.has(hash!)) {
      warnings.add(`${from}: broken anchor "${url}"`)
    }
  }

  return [...warnings]
}
