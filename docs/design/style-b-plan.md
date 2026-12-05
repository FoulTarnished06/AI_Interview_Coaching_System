# Style B, coach's notes: full design plan

**Subject:** interview practice for college students and fresh graduates.
**Audience:** a nervous candidate practising alone on a laptop, often the night before.
**Primary job:** answer a question, then see exactly which words to change.

The whole product is a coach's notebook. You write, the coach marks it up. Light mode is the notebook page, dark mode is the chalkboard.

## Colour

| Name | Light | Dark | Job |
|---|---|---|---|
| Paper | `#F3F6F4` | `#13201B` chalkboard | Page background |
| Sheet | `#FFFFFF` | `#1B2B25` | Where your words sit |
| Ink | `#18211D` | `#E8F0EB` chalk | Text |
| Pencil | `#5A6962` | `#9CB0A6` | Secondary text, ruled lines |
| Coach green | `#1E6B52` | `#71D3A9` | Praise, main buttons, brand |
| Red pen | `#BE3A31` | `#FF8E80` | Things to fix |
| Highlighter | `#FFE27A` | `#F2D45C` at 30% | Claims that need evidence |

Colour only carries meaning: green is good, red is fix, yellow is "prove it". Nothing is coloured for decoration.

## Type

- **Public Sans** for the interface, questions and your answers. Plain, sturdy, easy to read at length.
- **Caveat** for the coach's handwriting only: margin notes and circled scores. Never for buttons or labels.

Scale (1.25 ratio): 13, 16, 20, 25, 31. Questions at 25 or 31, semibold, tight leading. Answers at 16 with 1.8 line height so they sit on ruled lines.

## Layout

Left aligned throughout, one reading column of about 64 characters, plus a narrow margin column on the right for the coach. On phones the margin notes move under each sentence.

```
Setup: a sentence you fill in, not a form
+------------------------------------------------------+
| I'm interviewing for [Software Engineering]          |
| at [Google], in a [Technical] round.                 |
| Make it [Medium], give me [5] questions,             |
| and use [GPT-6.2 Sol].                               |
|                                                      |
| [ Start practice ]                                   |
+------------------------------------------------------+

Practice: the question, then a ruled sheet
+--------------------------------------------+---------+
| Question 2 of 5, technical                 |         |
| How would you design a URL shortener?      |         |
| +----------------------------------------+ |         |
| | ruled lines, your answer               | |         |
| +----------------------------------------+ |         |
| [ Get feedback ]  [ Record instead ]       |         |
+--------------------------------------------+---------+

Feedback: your answer, marked up, notes beside each line
+--------------------------------------------+---------+
| sentence one, highlighted                  | note    |
| sentence two, fillers struck out           | note    |
| sentence three, underlined                 | note    |
| (7.5) circled     work on: ...             |         |
| rubric as five short ink strokes           |         |
+--------------------------------------------+---------+

Report: a report card, weakest skill first
```

## Principles

1. **Feedback lives on your words.** No separate "AI feedback" box: marks sit on the sentence they refer to.
2. **One loud thing.** The marked-up answer is the only expressive element. Everything else is quiet ink on paper.
3. **One moment of motion.** When you press "Get feedback", the pen marks draw in, one after another. Nothing else animates. It is skipped when the system asks for reduced motion.
4. **Same words everywhere.** "Get feedback" produces "Feedback", "Start practice" starts practice, "Record instead" switches to the microphone.

## Review against generic defaults

- **First idea for setup:** a column of labelled dropdowns in rounded cards. That is the SaaS form kit. Changed to a fill-in sentence, which reads like writing in a notebook and makes every choice visible at once.
- **First idea for scores:** coloured progress bars in cards. Generic dashboard look. Changed to short ink strokes, ten per skill, like a coach's tally, with the number written beside it.
- **First idea for the report:** four big stat tiles at the top. The default "big number, small label" treatment. Changed to a report card table, weakest skill first, with a written coach comment on each row.
- **Dark mode:** a plain dark grey would be the default. Changed to a green chalkboard so dark mode keeps the notebook idea.
- **Avoided:** cream background, all-caps labels, dot-separated meta text, arrows in button text, decorative gradients and identical shadowed cards.

## Accessibility floor

- Contrast of at least 4.5:1 for text in both modes.
- Scores always shown as numbers, never by colour alone.
- Visible focus ring on every control, full keyboard use.
- Pen-mark animation off when the system asks for reduced motion.
- Theme follows the system setting, with a switch in the header that remembers your choice.
