# Interview Coach: app redesign plan

**Subject:** a private rehearsal room for students and fresh graduates.
**Primary jobs:** the landing page explains the product in one scroll; the app gets someone answering a question within two clicks; the mock interview feels like a real video call.

Themes stay as decided: **Linen** (light, beige) and **Evening** (dark).

## Tokens

### Colour (unchanged, now strict about roles)

| Role | Linen | Evening |
|---|---|---|
| Page | `#F5EFE6` | `#1A1618` |
| Surface | `#FFFDF9` | `#241E21` |
| Sunk (wells, inputs) | `#EFE7DC` | `#2C2529` |
| Ink | `#2A2522` | `#F3ECEE` |
| Secondary ink | `#6B5F57` | `#B6A7AD` |
| Accent, wine | `#8C2F55` | `#E59AB2` |
| Red pen (fix) | `#A8342F` | `#FF8E86` |
| Green (keep) | `#2F6B4F` | `#7FD1AE` |
| Highlighter (prove it) | `#F4D98A` | gold at 30% |

The video call screen is always dark, whatever the theme, because it is a call.

### Type

- **Familjen Grotesk**, self-hosted so text never flashes in a fallback font.
- **Caveat** only for the coach's handwriting.
- Scale, ratio 1.25: 14, 17, 21, 27, 34, 44, 56, 72. Body 17 with 1.6 line height, lines under 70 characters.

### Space and shape

- Spacing steps: 4, 8, 12, 16, 24, 32, 48, 64, 96. Nothing in between.
- Radius carries hierarchy: 28 for big stages (hero card, call tiles), 18 for rows and panels, 6 for the paper sheet where answers sit, fully round for buttons and switches.
- No drop shadows except under the one floating element on a page.

## Layouts

```
Landing  /
+-------------------------------------------------------------+
| logo                         How it works  Feedback  [Open the app] |
| Rehearse the interview        +----------------------+      |
| before it counts.             | interviewer, speaking |     |
| [Open the app] [Watch a mock] | live mic test         |     |
+-------------------------------------------------------------+
| company styles marquee                                       |
| sticky story: 3 steps scroll, device changes                 |
| feedback demo: marks draw on                                 |
| voice demo: timeline + pace                                  |
| interviewer choice: face or voice only                       |
| closing call to action                                       |
+-------------------------------------------------------------+

App home  /app
+-------------------------------------------------------------+
| logo   Home  Practice  Mock interview  Progress     theme    |
| Good evening.                                                |
| +---------------------------+ +---------------------------+  |
| | Practice                  | | Mock interview            |  |
| | one question at a time    | | on camera, full report    |  |
| +---------------------------+ +---------------------------+  |
| Your focus: depth (tally)        Progress chart              |
| Recent sessions (rows)                                       |
+-------------------------------------------------------------+

Practice  /app/session/:id
+----------------------------------------+--------------------+
| Question 2 of 5                        | Questions list     |
| How would you design...                | Timer / tips       |
| [Speak] [Type]                         | Key points (after  |
| recorder or ruled sheet                |  answering)        |
+----------------------------------------+--------------------+

Mock interview  /app/mock/:id   (full screen, no site header)
+-------------------------------------------------------------+
| Software Engineering, Google style          Q2 of 5  [Leave] |
| +----------------------------------+ +--------------------+ |
| | interviewer: face or voice only  | | you, camera        | |
| | captions                         | | facing the camera  | |
| +----------------------------------+ +--------------------+ |
|        [mic level]  [Captions]  [I've finished my answer]    |
+-------------------------------------------------------------+
```

Everything is left aligned except the call screen controls, which centre like a real call.

## The interviewers

Two illustrated people to choose from, **Asha** and **Arjun**, drawn in a semi-realistic editorial illustration style: real proportions, shaded skin and hair, eyes with iris and highlight, eyebrows, nose and lips. They blink, breathe, move their heads slightly, and their mouths open with the loudness of the actual voice. In voice-only mode the tile shows their initial and a ring that pulses with the voice, like a call with the camera off.

## Voice

The backend produces each question's audio and caches it. It uses OpenAI's voice when a key is set, otherwise Kokoro, a free voice model that runs on the laptop. If neither works, the browser picks its most natural voice.

## Principles

1. **The coach's pen is the signature.** Marks on your own words appear on the landing page, practice and reports. Nothing else competes with it.
2. **The call should feel like a call.** Dark, full screen, real controls, captions.
3. **One motion moment per screen,** always tied to meaning: the pen drawing, the needle swinging, the interviewer speaking.

## Review against generic defaults

- **Dashboard:** the default is a row of four stat tiles. Replaced by two large doors into the two modes, then one sentence naming your weakest skill with its tally.
- **Landing hero:** the default is a headline beside a product screenshot. The right side is the interviewer, asking you a question out loud.
- **Avatar:** the first version was flat geometric shapes. It now uses an editorial illustration style. A photo-real "talking photo" was rejected because a moving mouth on a photo looks uncanny.
- **Call screen:** the first version kept the site header on top of a dark screen. The call is now full screen with its own bar, like a real meeting app.
- **Avoided:** all-caps labels, dot-separated meta text, arrows in buttons, identical shadowed cards, gradient decoration.

## Revision 2: tech Evening theme, setup page

**Feedback:** the dropdowns were plain browser menus, the practice/mock switch looked unstyled, the setup page was half empty, and Evening should feel more technical.

### Evening becomes a night-shift studio

| Role | Evening |
|---|---|
| Page | `#0B1020`, with a faint dot grid |
| Surface | `#121A2E` |
| Sunk | `#18213A` |
| Ink | `#E8ECF8` |
| Secondary ink | `#9AA6C4` |
| Lines | `#22304D` |
| Accent, electric periwinkle | `#8FA8FF` |
| Red pen | `#FF7A8A` |
| Green, teal | `#4FD8C4` |
| Charts | this session `#7D93FF`, previous `#B98C35` (validated, all checks pass) |

- **JetBrains Mono** for numbers that update live: timers, scores in tallies, counts, question progress. A readout, not decoration.
- Accent buttons and focused controls get a soft glow; nothing else glows.
- The video call uses the same navy palette, in both themes.
- The coach's handwriting stays. It is the product's signature in both themes.

**Review:** a near-black page with one acid-green accent is the default "tech" look. Evening uses a blue-black with a periwinkle accent and teal for good results, so it reads as technical without copying that template.

### Setup page

```
+--------------------------------------+------------------------+
| What are you practising for?         | Your session (live)    |
| [Practice card] [Mock interview card]| 5 questions, ~15 min   |
| I'm interviewing for [role v] at     | Role, company, round   |
| [company v], in [a mixed v] round... | Difficulty  ■■□        |
| [Start practice]                     | A question you might   |
|                                      | get: "..."             |
+--------------------------------------+------------------------+
```

- The blanks open a styled list under the word, with keyboard support, instead of the browser's menu.
- The company blank suggests companies as you type.
- Practice and mock interview are two cards with a short description, not plain buttons.
- The preview card updates as you fill the sentence, so the empty half of the page shows what you are about to get.
