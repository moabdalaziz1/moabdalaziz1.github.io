# On Air

**Status: approved on 24 December 2026. Work happens on the `on-air` branch; nothing is deployed until Mohamed says so.**

**Changed on 25 December 2026, at Mohamed's request:** he is now a silent guide. The phone, the phone hunt and everything he said are gone, and every drawer opens, NDA projects included. Later that day the throw went too: he comes in through the window on a rope, nobody controls him, the picture shows the whole room, and the project names are engraved on the drawers.

> A toy-sized me lives on the desk in my own room. He comes in through the window on a rope, waves at you, and shows you around his drawers.

## 1. What it has to do

| Visitor | What they get | When |
| --- | --- | --- |
| Someone scrolling LinkedIn or X | The way in, as a 6-second clip that works without sound | First 5 seconds |
| A recruiter in a hurry | Name, role, Work, CV and Contact as normal text and links | Before any 3D loads |
| A founder | A person with taste and a sense of humor | First minute |
| An engineer | Movement, light and hidden details that hold up to inspection | As long as they want |

The sentence we want the next day: **"How did he build it?"**

**The clip:** a rope drops past the window. He slides down it, looks around, swings over the laptop and lands next to a steaming cup. He looks straight at you and waves.

## 2. Rules

1. **He's clumsy with objects, never with his work.** The projects he presents always work.
2. **The room is calm, he isn't.** The room stays quiet and beautiful, and he's the only thing making a mess.
3. **NDA jokes are about the silence, never the secret.** SEVEN, TEU and OPD use only what is already on the site. No invented screens, logos or details. Bing is public, so it isn't censored.
4. **He never says a word.** He points, walks over and reacts. The page does the talking.
5. **He's a toy, so nothing hurts.** He always lands on his feet.
6. **Off limits:** religion, politics, employer, clients, colleagues, his competence, Egypt stereotypes (no pyramids, camels or pharaohs).
7. **No sound. No invented facts, numbers or stories.**
8. **LIVE, on the Contact page, is only a joke.** The site never asks for the camera or microphone.
9. **The room keeps its privacy.** Nothing religious, no documents, no names. The Nile outside the window is a drawing, not his real address.
10. **Fun never blocks content.** Nothing has to be played, found or waited for to read a page.

## 3. The look

The grid, glow, indigo-to-cyan gradient, pill buttons, identical cards and scroll fade-ins all go.

**World:** Mohamed's room as a beautiful toy version: his real objects, in a layout designed for the site, seen from desk height. Everything is giant because he's tiny. At first glance it's an ordinary room. Then he opens the wardrobe and walks out of the laptop.

| Real | What it is to him |
| --- | --- |
| The only laptop, where all the work happens | A wall to swing over. Its screen shows this same room, live, with a laptop in it that shows the room again |
| Coffee cups | Towers. The big one always steams |
| The medical chair | A mountain. On the Experience page it sinks when he lands on it |
| Mint-blue walls, white door frames | The site's signature color |

**Also really there:** a desk with drawers, a wardrobe, a desk lamp, and a few objects from an Egyptian home, such as a biscuit tin that has never contained biscuits.

**Cairo** is also outside the window: the Nile at Maadi, with feluccas, an island, the corniche and the other bank, all drawn. At night the lights and the moon lie on the water, and it wakes up in the light theme.

**Color:** starting points. All text pairs pass the 4.5:1 contrast minimum.

| | Night (dark theme) | Morning (light theme) |
| --- | --- | --- |
| Background | Mint wall in the dark `#0F2527` | Mint wall `#BFE3E1` |
| Text | Door-frame white `#EDEBE2` | Night teal `#0F2527` |
| Main accent | Desk lamp `#FFB04A` | Coffee `#7A4300` |
| LIVE | `#FF6B57` | `#A82A18` |

**Type:** a display face with real character in both Arabic and Latin, plus a quiet body face that supports both. Chosen: Lalezar for headings, Rubik for text.

**Layout:** big titles, and lists that feel like drawers instead of card grids.

## 4. The character

**Style:** a matte vinyl toy with a big head and small body. Charming, not realistic.

**Must be recognizable from:**
- a halo of loose dark ringlets with a few on the forehead, fuller at the back of the neck
- a moustache with a gap in the middle, a soul patch and a full chin goatee
- a long face, ears that stick out a little, strong straight brows, heavy-lidded brown eyes and a defined nose in profile
- the jump from a deadpan stare to a huge smile

**Always on him:** black earbuds and a black watch.

| Outfit | Where |
| --- | --- |
| Oversized grey hoodie with the hood down, baggy light jeans, chunky sneakers, sunglasses on the collar | Home, Experience, About, 404 |
| Oversized plaid shirt, open over a white tee, clear glasses | Work and case studies |
| Blazer and open white shirt, still with the baggy jeans and sneakers: dressed for the camera only | Contact |

**Animations** (played by code in `app/scene/moves.ts`, not stored in the `.glb`, so every outfit shares them)
- *Core:* idle, wave, laugh, think, dance, sleep, surprised
- *For the concept:* climb, perch, leap, land, walk, point, sip coffee, zombie shuffle, squeeze through a door, put on sunglasses

## 5. The way in

He comes in through the window, on a rope:
1. Down the rope outside, over the corniche.
2. Onto the sill, for a quick look around the room.
3. A swing over the laptop, and he lands next to his cup.
4. He waves and looks **at the visitor**, not at the pointer. Then he points at the first drawer.

The rope swings to rest and stays in the window. It takes under four seconds, and nothing on the page waits for it.

**Nobody controls him.** Visitors open drawers, and he shows them. With reduced motion he is already standing there.

## 6. The drawers

Each project is a desk drawer with a tiny world inside, and its name engraved on the front. **Every drawer opens.**

| Drawer | Inside |
| --- | --- |
| **OPD E-Learning Platform** (NDA) | A tiny classroom |
| **AR Landing Page** | The real public screenshot |
| **Bing** | A small restaurant table |
| **SEVEN Consumer App** (NDA) | A vault door |
| **TEU Logistics** (NDA) | A shipping container |

The worlds inside the NDA drawers are generic props, never hints about the real products, and their card says "Under NDA". The jokes on the Work page and in the case studies (`app/data/drawers.ts`) were approved word for word.

The card of an open drawer has the project's summary, a link to its case study, and buttons for the next and previous drawer.

## 7. The guide

- **He shows you where to start.** After a wave he points at the drawer next to him, which shakes every few seconds until somebody opens a drawer. After eight tries it stays ajar.
- **He walks to every drawer you open** and points at it. When it closes, he goes home.
- **On the other pages** he points at what he's standing on.
- **With reduced motion** nothing shakes or walks: the first drawer is ajar, and he's already next to the one you open.

## 8. Pizza and coffee

Pizza belongs to Home and the case studies, coffee to Work and Experience.
- **It comes the way he does:** down the rope and in through the window, a few seconds after he says hello. He fetches a slice, and the cheese doesn't let go.
- **He rides along.** Below the drawers he comes down on a rope next to the page as you scroll, eating pizza, and goes up again when you do.
- **Coffee at work.** On Work he sits on the rim of a giant cup, on Experience on his medical chair, always with a small cup in his hand.
- **Work comes first.** If somebody opens a drawer while he eats, he drops everything and shows it.
- **With reduced motion** the box is already there, and he hangs still next to the page.

## 9. Page by page: the wrong doors

Every page is another corner of the same room, and he never arrives the normal way. He leaves through the nearest opening and comes out somewhere impossible. It takes under a second, and the page never waits for him. URLs stay the same.

The top of each page is a wall of the room with the title on it, above the edge of the desk he stands on. On Work the projects are the drawers right under that desk, with the names cut into them like on Home. Opening a project zooms into its drawer.

| Page | Corner | How he arrives | The content |
| --- | --- | --- | --- |
| **Home** | On the desk | Through the window, on a rope | Name, role, headline, Work, CV and Contact first; then selected work, current role, tools |
| **Work** | On the rim of a giant cup of coffee | Jumps out of the coffee | All five projects, with the same filters |
| **Case study** | On a swing next to the title | Comes down on a rope, eating pizza with one hand and holding on with the other. The same on every project | The full existing case study, same text and structure |
| **Experience** | The medical chair | Drops from the ceiling onto the seat, which sinks | Both roles and education |
| **About** | Sitting on the windowsill, with coffee and Cairo behind him | Comes out from behind the curtain, sits down and waves | Bio, portrait, skills, certificates, languages |
| **Contact** | Inside the laptop screen | Walks into the biscuit tin, comes out on screen in a blazer | Email, links and the same form |
| **404** | Next to a wall socket | Comes out of the socket, holding a plug | "No signal. I may have unplugged something." Links to Home and Work |

## 10. Small moments

| When | What happens |
| --- | --- |
| Switching to light | He puts the sunglasses on and squints |
| Switching to dark | The sunglasses come off, and he jumps |
| Visitor goes idle on Home | He shuffles like a zombie towards the coffee. One sip and he's human |
| Coffee | Four cups at most, and the empty ones stay on the desk |
| Reading for a while on another page | He naps with the hood up |
| Opening the CV | A roller blind comes down with the CV on it, and its pages turn like paper. When it goes up again, he's holding a copy that is bigger than he is |
| Contact form sent | "Breaking news: someone wrote to me." |
| Contact form failed | "Technical difficulties." The email address is shown right there |
| Languages on About | "Under pressure: Arabic." |
| Hidden football | A small folded scarf at the back of a drawer. No team name or crest |

## 11. How it's built

- **One scene for the whole site.** It lives above the routes, so he survives page changes. Each page gives it a place to appear, and it pauses when off screen or in a hidden tab.
- **The page comes first.** Prerendered HTML stays the real content. The 3D loads afterwards, on top of a still image of the same scene.
- **Rendering:** plain Three.js, measured at 169 KB gzipped with the model loader. React Three Fiber came to 274 KB for the same job, and one scene doesn't need it.
- **Movement:** no physics engine. His way in is timed by hand, and the rope is a small swinging chain (`app/scene/rope.ts`).
- **The character** is sculpted by scripts in `character/`, run with Blender 5.2, then compressed with gltfpack. No photo is uploaded or stored with them. Meshy, Tripo and TRELLIS.2 were ruled out on ownership, privacy or hardware.
- **Text in the scene** (the project card) is HTML, so it's sharp, translatable and readable by screen readers. Arabic gets the right language and direction. The names on the drawers are engraved in 3D, and each has a real button with the same name on top.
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

## 12. Build plan

Every step ends with something you can try locally and your feedback. All work happens on a branch called `on-air`. Nothing is deployed until you say so.

| Step | What you get | Done when |
| --- | --- | --- |
| **1. Safety first** | The branch, with the photo protection committed | Photos ignored, build check passes |
| **2. Prove the throw** | A local-only test page with a plain grey doll, a laptop, a cup and the sinking chair | Done, and removed again on 25 December |
| **3. Choose the character route** | Current free options compared on likeness, quality, cost, effort and privacy | You choose. No photo is uploaded without your OK for that photo and that service |
| **4. Build him** | The character alone on the test page: first the head, then body, outfits and animations | A friend recognizes him without being told |
| **5. The wow moment** | The new Home hero: the desk, the way in, the drawers, both themes, still-image fallback | The 6-second clip is worth posting |
| **6. The new look everywhere** | Colors, type and layout on every page | Work, CV and Contact are reachable within seconds, on desktop and mobile |
| **7. Drawers** | Work page and case studies, including the NDA gag | You've checked every NDA line |
| **8. The guide** | He points and walks to the drawers (this replaced the phone hunt) | Every drawer opens with mouse, touch and keyboard |
| **9. Small moments** | Section 10, the pizza, the wrong doors, plus Experience, About, Contact and 404 | Each one is funny once and not annoying twice |
| **10. Polish and launch** | Real-phone testing, accessibility pass, new preview image, clip | You say "deploy" |

**Earliest launch:** after step 6. Steps 7 to 9 can go live one at a time.

**Checked at every step:** lint, typecheck, build, desktop and mobile sizes, both themes, keyboard, reduced motion, and no console errors.

## 13. Risks

| Risk | Answer |
| --- | --- |
| He doesn't look like you with a zero budget | Hair, facial hair and brows carry the likeness. The head is approved before the body |
| Curls are heavy to draw | Sculpted clumps, not strands |
| Slow on phones | Budgets above, tested on an iPhone 17 and a mid-range Android from step 5 |
| Jokes get old | Each line shows once per visit where possible, and he's quiet by default |
| The room looks cluttered | Few objects, all useful to a joke or a page. Anything else goes |
| An NDA joke goes too far | Rule 3, and your approval of every line in step 7 |

## 14. What I need from you

1. **Feedback after every step.**
2. **The Android model** you'll test on, by step 5.

Already settled: the objects in the room, the project lines in section 6, and the room layout (free to imagine, no photos needed).
