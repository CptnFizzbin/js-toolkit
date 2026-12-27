import type MarkdownIt from "markdown-it"
import { directiveFromMarkdown, directiveToMarkdown } from "mdast-util-directive"
import { directive } from "micromark-extension-directive"

const TYPES = ["note", "tip", "info", "warning", "danger"]

const defaultTitle = (type: string): string => type.charAt(0).toUpperCase() + type.slice(1)

const OPENING = new RegExp(`^(:{3,})(${TYPES.join("|")})(?:\\[(.*)\\])?[ \\t]*$`)

type Markdown = InstanceType<typeof MarkdownIt>
type BlockRule = Parameters<Markdown["block"]["ruler"]["before"]>[2]

const admonition: BlockRule = (state, startLine, endLine, silent) => {
  const lineOf = (line: number): string =>
    state.src.slice(state.bMarks[line]! + state.tShift[line]!, state.eMarks[line])
  // Indented by four or more, it is a code block.
  if (state.sCount[startLine]! - state.blkIndent >= 4) return false
  const match = OPENING.exec(lineOf(startLine))
  if (!match) return false
  if (silent) return true

  const [, fence = "", type = "", label] = match
  let nextLine = startLine + 1
  let closed = false
  for (; nextLine < endLine; nextLine++) {
    // A less indented line ends the list item or quote that holds the block.
    if (state.bMarks[nextLine]! + state.tShift[nextLine]! < state.eMarks[nextLine]!
      && state.sCount[nextLine]! < state.blkIndent) break
    if (state.sCount[nextLine]! - state.blkIndent >= 4) continue
    const closing = /^(:+)[ \t]*$/.exec(lineOf(nextLine))
    if (closing && closing[1]!.length >= fence.length) {
      closed = true
      break
    }
  }

  const parentType = state.parentType
  const lineMax = state.lineMax
  state.parentType = "container" as typeof state.parentType
  state.lineMax = nextLine

  const open = state.push("admonition_open", "div", 1)
  open.attrSet("class", `admonition admonition-${type}`)
  open.block = true
  open.map = [startLine, nextLine]

  const titleOpen = state.push("admonition_title_open", "p", 1)
  titleOpen.attrSet("class", "admonition-title")
  const inline = state.push("inline", "", 0)
  inline.content = label?.trim() || defaultTitle(type)
  inline.children = []
  state.push("admonition_title_close", "p", -1)

  state.md.block.tokenize(state, startLine + 1, nextLine)
  state.push("admonition_close", "div", -1)

  state.parentType = parentType
  state.lineMax = lineMax
  state.line = nextLine + (closed ? 1 : 0)
  return true
}

/** `:::note[Title]` blocks for markdown pages. A longer fence can hold shorter ones. */
export function markdownAdmonitions(md: Markdown): void {
  md.block.ruler.before("fence", "admonition", admonition, {
    alt: ["paragraph", "reference", "blockquote", "list"],
  })
}

/** The parts of a markdown syntax tree node used here. */
interface Node {
  type: string
  name?: string
  value?: string
  data?: Record<string, unknown>
  children?: Node[]
}

const paragraph = (children: Node[], data?: Record<string, unknown>): Node => ({ type: "paragraph", children, data })

const text = (value: string): Node => ({ type: "text", value })

/** Turns container directives into admonitions. */
function transform(node: Node): void {
  if (!node.children) return
  node.children = node.children.flatMap((child) => {
    transform(child)
    if (child.type !== "containerDirective") return [child]

    const [first, ...rest] = child.children ?? []
    const label = first?.data?.directiveLabel ? first : undefined
    const body = label ? rest : child.children ?? []
    const type = child.name ?? ""

    // Other names are not admonitions, so their fences are shown as written.
    if (!TYPES.includes(type)) {
      const opening = [text(`:::${type}`), ...(label ? [text("["), ...label.children ?? [], text("]")] : [])]
      return [paragraph(opening), ...body, paragraph([text(":::")])]
    }

    child.data = { hName: "div", hProperties: { className: ["admonition", `admonition-${type}`] } }
    const title = paragraph(
      label?.children?.length ? label.children : [text(defaultTitle(type))],
      { hProperties: { className: ["admonition-title"] } },
    )
    child.children = [title, ...body]
    return [child]
  })
}

/**
 * The same blocks for MDX pages. Only the container syntax of directives is
 * enabled, so text such as `:port` is left alone.
 */
export function remarkAdmonitions(this: unknown) {
  const processor = this as { data: () => Record<string, unknown[] | undefined> }
  const data = processor.data()
  const add = (key: string, value: unknown): void => {
    (data[key] ??= []).push(value)
  }
  const container = [directive().flow?.[58]].flat()[0]
  add("micromarkExtensions", { flow: { 58: container } })
  add("fromMarkdownExtensions", directiveFromMarkdown())
  add("toMarkdownExtensions", directiveToMarkdown())

  return (tree: Node): void => transform(tree)
}
