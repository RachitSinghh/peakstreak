import type { ReactNode } from "react"

const URL_REGEX = /(https?:\/\/[^\s<>"')\]]+|www\.[^\s<>"')\]]+)/gi

function shortenUrl(url: string, max = 50): string {
  return url.length <= max ? url : `${url.slice(0, max - 1)}…`
}

/** Renders text with bare URLs turned into clickable, shortened links. */
export function linkify(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  const regex = new RegExp(URL_REGEX)
  let lastIndex = 0
  let match: RegExpExecArray | null
  let key = 0
  while ((match = regex.exec(text))) {
    let url = match[0]
    // Trailing punctuation usually belongs to the sentence, not the link.
    const trailing = url.match(/[.,!?;:'")\]]+$/)?.[0] ?? ""
    if (trailing) url = url.slice(0, -trailing.length)
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index))
    const href = url.startsWith("http") ? url : `https://${url}`
    nodes.push(
      <a
        key={key++}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-primary break-all underline underline-offset-2 hover:text-primary/80"
      >
        {shortenUrl(url)}
      </a>,
    )
    if (trailing) nodes.push(trailing)
    lastIndex = match.index + match[0].length
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex))
  return nodes
}
