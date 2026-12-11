# Design

## User and job

- **Primary user:** the host at the front door on a busy evening, standing, glancing at a tablet between guests. One job: *get the right party to the right table now, without breaking a later booking.* Moment of value: they tap "Seat", one table lights up with a plain reason, and one more tap seats the party.
- **Secondary user:** a guest booking on their phone. One job: find a time that works for their party and know it is held. Moment of value: a confirmation code and the time, in their hand.

## The subject's world

1. The leather-bound reservation book on the host stand: bottle-green cover, ruled pages, names in pencil.
2. The laminated floor chart with grease-pencil marks: circled tables, crossed-out tables, arrows.
3. Table tents and numbered brass table markers.
4. The kitchen ticket rail and its chits with times.
5. Linen, cutlery rolls, the reset of a table between parties.
6. The room itself: window two-tops, a row of four-tops, booths along the wall, one long table.
7. The wait quote said out loud: "about twenty minutes".

## Palette

Drawn from the book cover, the laminated chart, brass markers and grease pencil. Background is the cool grey-green of a laminated chart, not cream.

| Name | Hex | Role |
|---|---|---|
| Laminate | `#EEF2F0` | page background |
| Card | `#FFFFFF` | surfaces, free tables |
| Host ink | `#16232D` | text, table outlines |
| Pencil | `#55626C` | muted text, secondary lines |
| Rule | `#D3DBD7` | borders, dividers |
| Bottle green | `#1D5A48` | primary action, seated tables |
| Brass | `#B27C25` | reserved soon, the recommended table (graphics) |
| Brass ink | `#875D14` | brass text on light surfaces |
| Grease red | `#B1261F` | running long, destructive, errors |
| Reset slate | `#7C8894` | needs reset (hatched) |
| Seated tint | `#DCEBE4` | seated table fill behind the ring |
| Brass tint | `#F6EAD3` | reserved-soon table fill |

Contrast (WCAG):
- Host ink on Laminate 14.2:1; on Card 15.6:1 (body text).
- Pencil on Laminate 5.5:1; on Card 6.1:1 (muted text).
- White on Bottle green 7.9:1 (primary buttons).
- Brass ink on Card 5.6:1, on Brass tint 4.8:1 (reserved tag text).
- Grease red on Card 6.6:1 (error text).
- Brass on Card 3.6:1, Reset slate on Card 3.6:1 (graphics and outlines, 3:1 needed).

## Type

- **Display: Bricolage Grotesque** (600–700): table labels on the floor, guest names, page headings. Its slightly condensed, inked feel reads like a marker on a chart.
- **Body: Figtree** (400/500/600): everything else. Tabular numerals (`font-variant-numeric: tabular-nums`) for times, covers and minutes.
- Scale: 13 / 15 / 17 / 22 / 30 px. Body 15/1.5, small 13/1.4, headings 22/1.2 and 30/1.1. Table labels 18–22 px in the SVG.
- Sentence case everywhere. No all-caps labels, no eyebrows.

## Shape and depth

- Radius: 6 px controls, 10 px panels, 16 px sheets and the booking card. Tables on the floor: circles for two-tops, 8 px squares, 14 px booths.
- Borders carry structure (1 px Rule). Shadows only on floating layers: sheets, popovers, toasts.
- The floor sits on a faint 20 px dot grid, like the chart's printed grid.

## Layout

Host stand `/` (the main screen), built around the floor, not around a sidebar:

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ Floorbook   Friday 11 Dec, 19:42     31 of 52 seats   [Add to waitlist] [New booking] │
├───────────────────────────────────────────────────┬──────────────────────────┤
│  ( W1 )   ( W2 )   ( W3 )   ( W4 )                │ [Tonight 14] [Waitlist 3] │
│                                                    │ 19:30  Mehta, 4   late    │
│   ┌M1┐   ┌M2┐   ┌M3┐          ╭── B1 ──╮           │        M3   [Seat] [...]  │
│   └──┘   └──┘   └──┘          ╰────────╯           │ 19:45  Okafor, 2          │
│   ┌M4┐   ┌M5┐   ┌M6┐          ╭── B2 ──╮           │        W2   [Seat] [...]  │
│   └──┘   └──┘   └──┘          ╰────────╯           │ 20:15  Iyer, 6            │
│                                                    │ ...                       │
│   ┌──────────── L1 ────────────┐                   │                           │
│   └────────────────────────────┘                   │ (selected table panel     │
│  ● Free ● Reserved soon ● Seated ● Running long ● Needs reset  │  slides in here) │
└───────────────────────────────────────────────────┴──────────────────────────┘
```

- Floor takes about two thirds; the rail is 380 px. Left-aligned text throughout.
- At 390 px: header wraps to name + time on one line, actions as icon buttons; the floor scales to full width (SVG viewBox); the rail stacks below with its tabs. Tap targets 40 px minimum.

Guest booking `/book`: one centred column (max 560 px): party size chips 1–8, the next 14 days as date chips, a time grid grouped by lunch and dinner, then name, phone, notes and **Book table for 4**. The confirmation replaces the form with the code large in Bricolage.

## Signature element

**The live floor with turn rings.** The dining room drawn as an SVG chart. Each seated table carries a ring around its outline that fills clockwise as the party moves through its expected time (green, turning grease-red when running long), so the host can read which tables will turn next at a glance. Tables with a booking within 30 minutes wear a brass ticket tag ("19:30 Mehta, 4"). Tables waiting to be reset are hatched slate, like a grease-pencil cross-out. When seating, tables that can't take the party fade back and the recommended table gets a brass halo.

## Motion

- **Orchestrated moment: seating.** Press Seat → non-fitting tables fade to 35 % (180 ms) → the recommended table's brass halo pulses once → confirm → the table fills green and its turn ring draws from 0 to its current progress (600 ms ease-out).
- Everything else 150–200 ms ease-out (panel slide, hover, pressed states). `prefers-reduced-motion`: no pulse, no ring draw, instant state changes.

## Voice

- Empty state (tonight): "No more bookings today. Walk-ins can go straight to a free table."
- Error: "That time was just taken. Pick another time."
- Main button: "Seat Mehta at M5".
- Wait quote: "About 25 min. 1st in line."

## Genericness review

Checked against ui-playbook §2 and §3:
- Not cream + serif + terracotta: background is cool laminate grey-green, sans display, bottle-green and brass accents. ✔
- Not dark + acid accent; not broadsheet hairlines; not a SaaS card grid: the main surface is a floor plan, the rail is a list. ✔
- No eyebrows, no all-caps, no mono labels, no "→" buttons, no 01/02/03. Times are a real sequence and are shown as times, not numbers. ✔
- Fonts are Bricolage Grotesque + Figtree, not Inter/Geist. shadcn tokens, fonts and radius all replaced. ✔
- Revision made: the first draft used a navy "blueprint" floor with white lines, which reads as a generic architectural/dark-mode look and fits any floor-plan product. Replaced with the laminated host chart and grease-pencil states, which only a restaurant host stand has.
- Screenshot test: a colleague's shadcn app would not have a floor plan with turn rings and brass ticket tags; the colour system encodes table states, not decoration. ✔
