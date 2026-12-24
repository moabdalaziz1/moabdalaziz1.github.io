# On Air

**Status: approved on 24 December 2026. Work happens on the `on-air` branch; nothing is deployed until Mohamed says so.**

> A toy-sized me lives on the desk in my own room. Throw him, he crashes onto my laptop, and he's live.
> Meanwhile, he's looking for a phone as tall as he is, using its own flashlight.

## 1. What it has to do

| Visitor | What they get | When |
| --- | --- | --- |
| Someone scrolling LinkedIn or X | The throw, as a 6-second clip that works without sound | First 5 seconds |
| A recruiter in a hurry | Name, role, Work, CV and Contact as normal text and links | Before any 3D loads |
| A founder | A person with taste and a sense of humor | First minute |
| An engineer | Physics, light and hidden details that hold up to inspection | As long as they want |

The sentence we want the next day: **"How did he build it?"**

**The clip:** you grab him, he flies across the desk and bounces on the laptop keyboard. A red LIVE light turns on. He looks straight at you and asks **"احنا على الهوا؟"** ("Are we on air?"). The desk is still shaking, and a drawer slides open with one of his projects inside.

## 2. Rules

1. **He's clumsy with objects, never with his work.** The projects he presents always work.
2. **The room is calm, he isn't.** The room stays quiet and beautiful, and he's the only thing making a mess.
3. **NDA jokes are about the silence, never the secret.** SEVEN, TEU and OPD use only what is already on the site. No invented screens, logos or details. Bing is public, so it isn't censored.
4. **He speaks English. Arabic slips out only when something goes wrong,** always with a deadpan literal translation.
5. **He's a toy, so nothing hurts.** Something soft or silly catches every throw, and he never goes out of the window.
6. **Off limits:** religion, politics, employer, clients, colleagues, his competence, Egypt stereotypes (no pyramids, camels or pharaohs).
7. **No sound. No invented facts, numbers or stories.**
8. **LIVE is only a joke.** The site never asks for the camera or microphone. The viewer count is always honest: "1 watching. It's you."
9. **The room keeps its privacy.** Nothing religious, no documents, no names, and no real view from the window.
10. **Fun never blocks content.** Nothing has to be played, found or waited for to read a page.

## 3. The look

The grid, glow, indigo-to-cyan gradient, pill buttons, identical cards and scroll fade-ins all go.

**World:** Mohamed's room as a beautiful toy version: his real objects, in a layout designed for the site, seen from desk height. Everything is giant because he's tiny. At first glance it's an ordinary room. Then he opens the wardrobe and walks out of the laptop.

| Real | What it is to him |
| --- | --- |
| The only laptop, where all the work happens | A stage, with a trampoline for a keyboard |
| Coffee cups | Towers, and sometimes a bath |
| The medical chair | A mountain that slowly sinks when he lands on it |
| iPhone 17 | As tall as he is, carried under his arm like a surfboard. He can't find it |
| Mint-blue walls, white door frames | The site's signature color |

**Also really there:** a desk with drawers, a wardrobe, a desk lamp, and a few objects from an Egyptian home, such as a small coffee pot (kanaka) and a biscuit tin that has never contained biscuits.

**Cairo** is also outside the window: lights, satellite dishes and laundry across the street, all invented. It's dark at night and wakes up in the light theme.

**Color:** starting points. All text pairs pass the 4.5:1 contrast minimum.

| | Night (dark theme) | Morning (light theme) |
| --- | --- | --- |
| Background | Mint wall in the dark `#0F2527` | Mint wall `#BFE3E1` |
| Text | Door-frame white `#EDEBE2` | Night teal `#0F2527` |
| Main accent | Desk lamp `#FFB04A` | Coffee `#7A4300` |
| LIVE | `#FF6B57` | `#A82A18` |

**Type:** a display face with real character in both Arabic and Latin, plus a quiet body face that supports both. Chosen: Lalezar for headings, Rubik for text.

**Layout:** big titles, and lists that feel like labelled drawers instead of card grids.

## 4. The character

**Style:** a matte vinyl toy with a big head and small body. Charming, not realistic.

**Must be recognizable from:**
- a halo of loose dark ringlets with a few on the forehead, fuller at the back of the neck
- a moustache with a gap in the middle, a soul patch and a full chin goatee
- a long face, ears that stick out a little, strong straight brows, heavy-lidded brown eyes and a defined nose in profile
- the jump from a deadpan stare to a huge smile

**Always on him:** black earbuds, black watch, and the phone under his arm. **He drops everything except the phone,** even in mid-air, which is the clue to the whole hunt.

| Outfit | Where |
| --- | --- |
| Oversized grey hoodie with the hood down, baggy light jeans, chunky sneakers, sunglasses on the collar | Home, Experience, About, 404 |
| Oversized plaid shirt, open over a white tee, clear glasses | Work and case studies |
| Blazer and open white shirt, still with the baggy jeans and sneakers: dressed for the camera only | Contact |

**Animations** (played by code in `app/scene/moves.ts`, not stored in the `.glb`, so every outfit shares them and any of them can turn into a throw)
- *Core:* idle, wave, laugh, think, dance, sleep, surprised
- *For the concept:* hang, fly, land, get up, search, sip coffee, zombie shuffle, sit on a drawer, squeeze through a door, put on sunglasses

## 5. The throw

1. **Grab** him by the curls. They stretch, his legs kick.
2. **Throw.** He follows your speed and direction, limbs loose, hugging the phone.
3. **Hit.** Every object reacts in its own way:
   - *Keyboard:* he bounces, letters fly up, LIVE turns on.
   - *Coffee cup:* he goes in head first, and only the curls stick out.
   - *Medical chair:* it sinks very slowly, with him staring at you all the way down.
   - *Desk lamp:* it swings, and so do all the shadows.
   - *Curtain:* he slides down it with dignity.
4. **Open.** A keyboard landing shakes a drawer open, a different project each time, with a link to its case study.
5. **Recover.** He stands up as if nothing happened: **"حصل خير."** ("Goodness has occurred.")

Throws are gently steered towards something worth hitting, and the first one always finds the keyboard.

**He gets prepared,** using what's on the desk

| Throw | Him |
| --- | --- |
| 1–2 | Surprised |
| 3 | Wears a bottle cap as a helmet |
| 5 | Brings an eraser as a pillow |
| 8 | Jumps by himself before you can grab him |

**Other ways to throw**
- *Touch:* drag him. Touching anywhere else scrolls the page as usual.
- *Keyboard and screen reader:* a real "Throw him" button, with the result announced as text.
- *Reduced motion:* the same button, but it cuts straight to him already on the keyboard. No flight, shake or flicker.

## 6. The drawers

Each project is a desk drawer with a tiny world inside.

| Drawer | Inside | Line |
| --- | --- | --- |
| **Bing** (open) | A small restaurant. He's waiting at a table | "I built the booking flow. I still have to wait for a table." |
| **SEVEN** (locked) | Light through the gap, and a vault door | "This drawer has screenshot protection. I would know." |
| **TEU** (locked) | A small harbor. The corner of a container sticks out | "You can request a quote. I'm not allowed to give you one." |
| **OPD** (locked) | A tiny classroom, seen through the keyhole | "Any questions? I can't answer them." |
| **AR Landing Page** (open) | The real public screenshot, a little dusty | "From 2023. It still opens." |

**Locked drawers:** pull one and he sits on it. Pull again and he brings something heavier: a coffee cup, then the biscuit tin, then the whole chair. His lines, approved word for word, are in `app/data/drawers.ts`. The worlds inside are generic props, never hints about the real products.

The readable case study is always one click away and never locked.

## 7. The phone hunt

He's looking for his iPhone 17 using that phone's flashlight. **He points the light wherever your pointer goes.** On a phone he sweeps it himself, and tapping sends the light there.

- **One place to check on each of:** Home (under the laptop), Work (behind the drawers), any case study (inside the drawer), Experience (under the chair) and About (in a coffee cup). A small line keeps count: "Places checked: 3 of 5".
- **The ending is on Contact.** The phone under his arm lights up. He looks at it, then at you. *"We never speak of this."*
- **Afterwards** he starts looking for his sunglasses. They're on his collar. (So during the hunt he keeps the hoodie on, even on Contact.)
- **In the light theme** it's morning, and he still has the flashlight on.
- Progress is saved in the visitor's browser only. The hunt is optional and never blocks a page.

## 8. Page by page: the wrong doors

Every page is another corner of the same room, and he never arrives the normal way. He leaves through the nearest opening and comes out somewhere impossible. It takes under a second, and the page never waits for him. URLs stay the same.

| Page | Corner | How he arrives | The content |
| --- | --- | --- | --- |
| **Home** | On the desk | Climbs out of a coffee cup | Name, role, headline, Work, CV and Contact first; then selected work, current role, tools |
| **Work** | The desk drawers | Opens the wardrobe, falls out of a drawer | All five projects, with the same filters |
| **Case study** | Inside one drawer | Slides in through the keyhole | The full existing case study, same text and structure |
| **Experience** | The medical chair | Drops from the ceiling onto the seat, which sinks | Both roles and education. He climbs the chair one level per role |
| **About** | The windowsill, with coffee | Comes out from behind the curtain | Bio, portrait, skills, certificates, languages |
| **Contact** | Inside the laptop screen | Walks into the biscuit tin, comes out on screen in a blazer | Email, links and the same form |
| **404** | Behind the desk, in the cables | Comes out of a wall socket, holding a plug | "No signal. I may have unplugged something." Links to Home and Work |

## 9. Small moments

| When | What happens |
| --- | --- |
| Switching to light | The curtains open. He squints, then puts the sunglasses on. "It's morning. Who did this?" |
| Switching to dark | Sunglasses still on. He walks into a coffee cup. **"يا نهار أبيض!"** ("Oh, white day!") |
| Visitor goes idle | He shuffles like a zombie towards the coffee. One sip and he's human |
| Coffee | Four cups at most, and the empty ones stay on the desk. "Four is the limit. I set it. I regret it." |
| Leaving the tab | The tab title becomes "خمس دقايق…" and is restored on return |
| Coming back | "That was not five minutes." |
| Hovering "خمس دقايق" | "Five minutes. (Not a unit of time.)" |
| Downloading the CV | He drags out a sheet of paper bigger than he is. "That's me, but flat." |
| Contact form sent | "Breaking news: someone wrote to me." |
| Contact form failed | "Technical difficulties." The email address is shown right there |
| Poked too often | Takes one earbud out, listens, puts it back in |
| Languages on About | "Under pressure: Arabic." |
| Hidden football | A small folded scarf at the back of a drawer: "Retired fan." No team name or crest |

## 10. How it's built

- **One scene for the whole site.** It lives above the routes, so he survives page changes. Each page gives it a place to appear, and it pauses when off screen or in a hidden tab.
- **The page comes first.** Prerendered HTML stays the real content. The 3D loads afterwards, on top of a still image of the same scene.
- **Rendering:** plain Three.js, measured at 169 KB gzipped with the model loader. React Three Fiber came to 274 KB for the same job, and one scene doesn't need it.
- **Physics:** a small custom solver: one flying body, springy limbs and about 15 objects. If step 2 shows that isn't enough, the fallback is cannon-es (24 KB, but last updated in 2022). Rapier is out at 1.65 MB.
- **The character** is sculpted by scripts in `character/`, run with Blender 5.2, then compressed with gltfpack. No photo is uploaded or stored with them. Meshy, Tripo and TRELLIS.2 were ruled out on ownership, privacy or hardware.
- **Text in the scene** (speech, captions, drawer labels) is HTML, so it's sharp, translatable and readable by screen readers. Arabic gets the right language and direction.
- **All jokes live in one file** in `app/data/`, so you can edit them without touching code.

**When 3D isn't right:** with no WebGL, data saver on, or a device that's too slow, visitors keep the still image and every joke that works as text. If frames drop, quality steps down first: resolution, then shadows, then the still image.

**Budgets**

| | Limit |
| --- | --- |
| Extra JS before the page is usable | 10 KB (today: about 133 KB gzipped) |
| 3D code, loaded later | 220 KB gzipped, including our own scene code |
| Character `.glb`, all outfits and animations | 1.5 MB |
| Room | 500 KB |
| Mid-range Android | 30 fps minimum, 60 the target |
| Desktop | 60 fps |

**Must not break:** URLs, page titles and descriptions, sitemap, structured data, the Search Console tag, the CV link, the skip link, focus order, and both themes. The social preview image gets a new picture at the same address.

## 11. Build plan

Every step ends with something you can try locally and your feedback. All work happens on a branch called `on-air`. Nothing is deployed until you say so.

| Step | What you get | Done when |
| --- | --- | --- |
| **1. Safety first** | The branch, with the photo protection committed | Photos ignored, build check passes |
| **2. Prove the throw** | A local-only test page with a plain grey doll, a laptop, a cup and the sinking chair | You throw it ten times and want an eleventh |
| **3. Choose the character route** | Current free options compared on likeness, quality, cost, effort and privacy | You choose. No photo is uploaded without your OK for that photo and that service |
| **4. Build him** | The character alone on the test page: first the head, then body, outfits and animations | A friend recognizes him without being told |
| **5. The wow moment** | The new Home hero: the desk, the throw, LIVE, one drawer, both themes, still-image fallback | The 6-second clip is worth posting |
| **6. The new look everywhere** | Colors, type and layout on every page | Work, CV and Contact are reachable within seconds, on desktop and mobile |
| **7. Drawers** | Work page and case studies, including the NDA gag | You've checked every NDA line |
| **8. The hunt** | Flashlight, five places, the ending | It can be finished with mouse, touch and keyboard |
| **9. Small moments** | Section 9, the wrong doors, plus Experience, About, Contact and 404 | Each one is funny once and not annoying twice |
| **10. Polish and launch** | Real-phone testing, accessibility pass, new preview image, clip | You say "deploy" |

**Step 2 comes before the character on purpose.** The throw is the biggest risk, and a grey doll can prove it before we put work into your likeness.

**Earliest launch:** after step 6. Steps 7 to 9 can go live one at a time.

**Checked at every step:** lint, typecheck, build, desktop and mobile sizes, both themes, keyboard, reduced motion, and no console errors.

## 12. Risks

| Risk | Answer |
| --- | --- |
| The throw doesn't feel good | Step 2 tests it first. If it fails, we rethink before building more |
| He doesn't look like you with a zero budget | Hair, facial hair and brows carry the likeness. The head is approved before the body |
| Curls are heavy to draw | Sculpted clumps, not strands |
| Slow on phones | Budgets above, tested on an iPhone 17 and a mid-range Android from step 5 |
| Jokes get old | Each line shows once per visit where possible, and he's quiet by default |
| The room looks cluttered | Few objects, all useful to a joke or a page. Anything else goes |
| An NDA joke goes too far | Rule 3, and your approval of every line in step 7 |

## 13. What I need from you

1. **Feedback after every step.**
2. **The Android model** you'll test on, by step 5.

Already settled: the objects in the room, the project lines in section 6, and the room layout (free to imagine, no photos needed).
