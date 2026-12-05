# Interview Coach: animated site mockup plan

**Brief:** more pleasant and professional, with motion, scroll effects, images and interactive moments. Light mode in an aesthetic beige or very light pink, plus dark mode.

**Subject:** a practice room for nervous candidates. The product's world is the interview itself: an interviewer across the table, your voice, and a coach's pen on your answer.

## Themes

Three themes, switchable in the header. The page starts in Evening if the computer is in dark mode, otherwise in Linen.

| Token | Linen (beige) | Rose (light pink) | Evening (dark) |
|---|---|---|---|
| Page | `#F5EFE6` | `#FBF1F0` | `#1A1618` |
| Surface | `#FFFDF9` | `#FFFFFF` | `#241E21` |
| Ink | `#2A2522` | `#2B1F24` | `#F3ECEE` |
| Secondary ink | `#6B5F57` | `#755F69` | `#B6A7AD` |
| Lines | `#E6DCCF` | `#F0DCDE` | `#3A3036` |
| Accent (buttons, links) | `#8C2F55` wine | `#8C2F55` wine | `#E59AB2` blush |
| Red pen | `#A8342F` | `#A8342F` | `#FF8E86` |
| Highlighter | `#F4D98A` | `#F7DB8E` | gold at 30% |
| Good | `#2F6B4F` | `#2F6B4F` | `#7FD1AE` |

**Chart colours** (checked for contrast and colour-blind separation, all checks pass):
- Light themes: this session `#9A3560`, last session `#B9822A`.
- Dark theme: this session `#D8708F`, last session `#B98C35`.
- The second series is also dashed, so the two are never told apart by colour alone.

## Type

- **Familjen Grotesk** for everything: headings tight and large, body at 17px. It has a slight ink-trap character that feels human without being playful.
- **Caveat** only for the coach's handwritten notes and circled scores.

## Images

All illustrations are drawn in SVG so they recolour with each theme and stay sharp: the interviewer, the candidate on camera, the device frames. No stock photos.

## Motion: one idea per section, always tied to meaning

| Section | Motion | Why |
|---|---|---|
| Header | Thin reading-progress line | Shows how far through the page you are |
| Hero | Interviewer blinks and speaks while the question types out; card tilts toward your pointer; live microphone waveform on request | Shows the product is a live conversation |
| Company strip | Slow marquee, pauses on hover | Shows the range of company styles |
| How it works | Sticky device that changes screen as you scroll through three steps | The steps really are a sequence, so scroll drives them |
| Feedback | Pen marks draw on as the answer scrolls into view; switch between your answer and the coach's version | The memorable moment of the product |
| Voice | Hoverable timeline of pauses and filler words; pace needle swings to your speed | Turns speech analysis into something you can explore |
| Report | Charts draw in; hover any point for its value | Makes progress feel earned |
| Mock interview | Recording dot, eye-contact ring filling | Previews the camera mode |

Everything stops when the system asks for reduced motion.

## Review against generic defaults

- **Beige background:** a warm cream page with a serif headline and terracotta accent is the most overused look. The brief asks for beige, so the page is beige, but the accent is a deep wine instead of terracotta and the type is a grotesque instead of a serif. Rose and Evening share the same wine and blush family, so the brand holds across themes.
- **Scroll effects:** fading every section up on scroll is the generic default. Instead, scroll drives only the "how it works" story (a real sequence) and the moments where something is drawn: pen marks and charts.
- **Hero:** a big headline next to a product screenshot is standard. Here the right side is the interviewer, alive, asking you a question.
- **Avoided:** all-caps labels, dot-separated meta text, arrows in buttons, identical shadowed cards, gradient washes.
