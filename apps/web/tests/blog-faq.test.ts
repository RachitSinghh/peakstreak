import "./env-bootstrap"

import { describe, expect, it } from "vitest"

import { extractFaq } from "@/lib/blog"

describe("extractFaq", () => {
  it("parses question/answer blocks under the FAQ heading", () => {
    const markdown = `
# A post

Some intro text.

## Frequently asked questions

**How do I see the total length of a YouTube playlist?**
YouTube shows only the video count. Paste the playlist URL into a [length calculator](/), which fetches each video's duration.

**Can I calculate playlist length at 2x speed?**
Yes. Watch time is runtime divided by speed.

---

Get a finish date and start a streak in one step.
`
    expect(extractFaq(markdown)).toEqual([
      {
        question: "How do I see the total length of a YouTube playlist?",
        answer:
          "YouTube shows only the video count. Paste the playlist URL into a length calculator, which fetches each video's duration.",
      },
      {
        question: "Can I calculate playlist length at 2x speed?",
        answer: "Yes. Watch time is runtime divided by speed.",
      },
    ])
  })

  it("returns an empty array when there's no FAQ section", () => {
    expect(extractFaq("# A post\n\nJust some content, no FAQ here.")).toEqual([])
  })

  it("stops at the next heading if there's no closing hr", () => {
    const markdown = `
## Frequently asked questions

**Only question?**
Only answer.

## Another section

Not an FAQ.
`
    expect(extractFaq(markdown)).toEqual([{ question: "Only question?", answer: "Only answer." }])
  })
})
