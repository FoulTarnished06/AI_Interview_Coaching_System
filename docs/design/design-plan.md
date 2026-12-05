# Interview Coach: design plan

**Subject:** an interview practice tool for college students and fresh graduates.
**Audience:** nervous first-time candidates practising alone on a laptop, often late at night.
**Primary job:** make it easy to answer a question, then show clearly what to fix in that answer.

Every style ships with a light and a dark mode. The app follows the system setting by default, with a toggle in the header.

---

## A. Rehearsal studio

**Idea:** practising is a take in a recording booth. Light mode is the booth with the lights on, dark mode is the booth during a take.

| Token | Light | Dark |
|---|---|---|
| Background | `#EEF1F6` steel | `#121B30` booth navy |
| Surface | `#FFFFFF` | `#1A2541` |
| Ink | `#16203A` | `#E6EBF5` |
| Muted ink | `#5A6684` | `#8D99B8` |
| Signal (recording, levels) | `#B26A00` amber | `#FFC24B` amber |
| Clip (problems) | `#C23A3F` | `#FF6B6F` |

**Type:** Archivo throughout. The question is set in Archivo Semi-Condensed, large and tight, like a broadcast caption.
**Layout:** a single centred column with the question as the hero, then the live waveform, then the meters in two columns.
**Memorable thing:** the scores are segmented level meters, so they read like audio, not like a dashboard.

## B. Coach's notes

**Idea:** a coach hands your answer back with a pen. Light mode is the notebook page, dark mode is the chalkboard.

| Token | Light | Dark |
|---|---|---|
| Background | `#F4F7F5` cool paper | `#14211C` chalkboard |
| Surface (your answer) | `#FFFFFF` | `#1C2C26` |
| Ink | `#1B2420` | `#E9F1EC` chalk |
| Muted ink | `#5C6B64` | `#9DB1A7` |
| Coach green (praise) | `#1E6B52` | `#6FD3A8` |
| Red pen (fix this) | `#C33B33` | `#FF8B7E` |
| Highlighter | `#FFE27A` | `#F2D45C` at 35% |

**Type:** Public Sans for the interface and your answer. Caveat, a handwriting face, only for the coach's margin notes and the circled score.
**Layout:** your answer on the left, the coach's notes in a narrow margin column on the right, lined up with the sentence they refer to.
**Memorable thing:** feedback sits on your own words: filler words crossed out, strong lines underlined, weak claims highlighted.

## C. Friendly interviewer

**Idea:** the interview is a calm chat with a cartoon interviewer, to take the fear out. Light mode is a sunny office, dark mode is a late-night call.

| Token | Light | Dark |
|---|---|---|
| Background | `#F1F2FF` | `#15172F` |
| Bubble (interviewer) | `#FFFFFF` | `#232750` |
| Bubble (you) | `#5163F5` | `#6C7BFF` |
| Ink | `#1D1F3A` | `#ECEEFF` |
| Muted ink | `#646996` | `#A3A8D6` |
| Good | `#0F7A57` on `#DDF6EC` | `#7BE0B7` on `#1C3D37` |
| Improve | `#8A3D12` on `#FFE6D8` | `#FFB892` on `#45291F` |

**Type:** Baloo 2 for the interviewer's lines and scores (rounded, friendly), Figtree for everything else.
**Layout:** a chat thread, interviewer on the left with the avatar, you on the right, feedback as a card under your reply.
**Memorable thing:** the avatar, which becomes the talking interviewer in mock interview mode.

---

## Review against generic defaults

- **A** first used a near-black background with one acid accent and Space Grotesk, both common defaults. Changed to a navy booth with a working amber "signal" colour plus a separate red "clip" colour, and to Archivo's condensed width for the question.
- **B** first used a cream background. Changed to a cool green-tinted paper, and the dark mode became a chalkboard rather than a generic dark grey.
- **C** first used Bricolage Grotesque, a very common pick for "friendly" pages. Changed to Baloo 2, which matches the round cartoon avatar.
- All: no all-caps labels, no dot-separated meta strings, no arrows in button text, no gradient decoration. Colour only carries meaning: good, needs work, recording.

## Accessibility floor

- Text contrast at least 4.5:1 in both modes. Amber and red are darkened in light mode for this reason.
- Scores always show the number, never colour alone.
- Visible keyboard focus, and motion turned off when the system asks for reduced motion.
