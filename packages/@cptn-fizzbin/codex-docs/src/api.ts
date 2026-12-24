import { glob } from "node:fs/promises"
import { resolve } from "node:path"

import type { ApiItem, ApiPackage } from "@microsoft/api-extractor-model"
import {
  ApiDeclaredItem,
  ApiDocumentedItem,
  ApiItemKind,
  ApiModel,
} from "@microsoft/api-extractor-model"
import type { DocComment, DocEscapedText, DocNode, DocSection } from "@microsoft/tsdoc"

import type { SourcePage } from "./content.ts"
import { createSourcePage } from "./content.ts"
import { API_DIR } from "./navigation.ts"

const escapeText = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

/** Converts a TSDoc node tree back into markdown. */
function toMarkdown(node: DocNode): string {
  const children = (): string => node.getChildNodes().map(toMarkdown).join("")
  const part = node as DocNode & {
    text?: string
    code?: string
    language?: string
    linkText?: string
    urlDestination?: string
    codeDestination?: { memberReferences: { memberIdentifier?: { identifier: string } }[] }
  }

  switch (node.kind) {
    case "PlainText":
      return escapeText(part.text ?? "")
    case "EscapedText":
      return escapeText((node as DocEscapedText).decodedText)
    case "SoftBreak":
      return "\n"
    case "Paragraph":
      return `${children().trim()}\n\n`
    case "CodeSpan":
      return `\`${part.code ?? ""}\``
    case "FencedCode":
      return `\n\`\`\`${part.language ?? "ts"}\n${(part.code ?? "").replace(/\n$/, "")}\n\`\`\`\n\n`
    case "LinkTag": {
      if (part.urlDestination) return `[${part.linkText ?? part.urlDestination}](${part.urlDestination})`
      const target = part.codeDestination?.memberReferences.map((ref) => ref.memberIdentifier?.identifier).join(".")
      return `\`${part.linkText ?? target ?? ""}\``
    }
    default:
      return children()
  }
}

const section = (content: DocSection | undefined): string => content ? toMarkdown(content).trim() : ""

const commentOf = (item: ApiItem): DocComment | undefined =>
  item instanceof ApiDocumentedItem ? item.tsdocComment : undefined

function signature(item: ApiItem): string {
  if (!(item instanceof ApiDeclaredItem)) return ""
  return item.excerptTokens.map((token) => token.text).join("").trim().replace(/^export (?:declare )?/, "")
}

function describe(item: ApiItem): string[] {
  const out: string[] = []
  const comment = commentOf(item)

  const deprecated = section(comment?.deprecatedBlock?.content)
  if (comment?.deprecatedBlock) out.push(`> **Deprecated.** ${deprecated}`)

  const summary = section(comment?.summarySection)
  if (summary) out.push(summary)

  const code = signature(item)
  if (code) out.push(`\`\`\`ts\n${code}\n\`\`\``)

  const params = comment?.params.blocks ?? []
  if (params.length > 0) {
    out.push("**Parameters**", params
      .map((param) => `- \`${param.parameterName}\`: ${section(param.content).replace(/\s*\n\s*/g, " ")}`)
      .join("\n"))
  }

  const returns = section(comment?.returnsBlock?.content)
  if (returns) out.push(`**Returns:** ${returns}`)

  const remarks = section(comment?.remarksBlock?.content)
  if (remarks) out.push("**Remarks**", remarks)

  for (const block of comment?.customBlocks ?? []) {
    const tag = block.blockTag.tagName.slice(1)
    out.push(`**${tag.charAt(0).toUpperCase()}${tag.slice(1)}**`, section(block.content))
  }

  return out
}

const GROUPS: [ApiItemKind, string][] = [
  [ApiItemKind.Class, "Classes"],
  [ApiItemKind.Function, "Functions"],
  [ApiItemKind.Interface, "Interfaces"],
  [ApiItemKind.TypeAlias, "Type aliases"],
  [ApiItemKind.Enum, "Enumerations"],
  [ApiItemKind.Variable, "Variables"],
  [ApiItemKind.Namespace, "Namespaces"],
]

/** Overloads share a name; they are listed under one heading. */
function byName(items: readonly ApiItem[]): [string, ApiItem[]][] {
  const names = new Map<string, ApiItem[]>()
  for (const item of items) {
    const name = item.kind === ApiItemKind.Constructor || item.kind === ApiItemKind.ConstructSignature
      ? "constructor"
      : item.displayName || "(call signature)"
    names.set(name, [...names.get(name) ?? [], item])
  }
  return [...names]
}

export function renderApiPackage(apiPackage: ApiPackage): string {
  const members = apiPackage.entryPoints.flatMap((entry) => entry.members)
  const out: string[] = [`# ${apiPackage.name}`]

  const overview = section(apiPackage.tsdocComment?.summarySection)
  if (overview) out.push(overview)
  if (members.length === 0) out.push("This package has no public exports.")

  for (const [kind, heading] of GROUPS) {
    const group = members.filter((member) => member.kind === kind)
    if (group.length === 0) continue

    out.push(`## ${heading}`)
    for (const [name, overloads] of byName(group)) {
      out.push(`### ${name}`, ...overloads.flatMap(describe))

      const nested = overloads.flatMap((item) => "members" in item ? item.members as readonly ApiItem[] : [])
      for (const [memberName, list] of byName(nested)) {
        out.push(`#### ${name}.${memberName}`, ...list.flatMap(describe))
      }
    }
  }

  return `${out.join("\n\n")}\n`
}

/** Turns every `api.json` matched by `patterns` into a virtual markdown page. */
export async function readApiPages(root: string, patterns: string[]): Promise<SourcePage[]> {
  const files = new Set<string>()
  for (const pattern of patterns) {
    for await (const file of glob(pattern, { cwd: root })) files.add(resolve(root, file))
  }
  if (files.size === 0) {
    throw new Error(`No API models match ${patterns.join(", ")}. Generate them first (yarn build:api-report).`)
  }

  const model = new ApiModel()
  const packages = [...files].sort().map((file) => model.loadPackage(file))

  const pages = packages.map((apiPackage) => {
    const slug = apiPackage.name.split("/").pop() ?? apiPackage.name
    return createSourcePage(
      `${API_DIR}/${slug}.md`,
      `---\nnavLabel: "${slug}"\n---\n${renderApiPackage(apiPackage)}`,
    )
  })

  const index = createSourcePage(`${API_DIR}/index.md`, [
    "# API Reference",
    "",
    "Generated from the public exports of each package.",
    "",
    ...packages.map((apiPackage) => `- [${apiPackage.name}](${apiPackage.name.split("/").pop()}.md)`),
    "",
  ].join("\n"))

  return [index, ...pages]
}
