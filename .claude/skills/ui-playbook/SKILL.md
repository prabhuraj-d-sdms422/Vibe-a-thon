---
name: ui-playbook
description: Use before designing or building any screen, component or visual element in this repo, and when reviewing UI screenshots. Gives the design pass that produces docs/design.md, the banned AI-default looks, font pairings, component sourcing for shadcn v4, AI-UX patterns, anti-shadcn rules and the screenshot QA loop.
---

# UI playbook

The goal: a UI a judge remembers, that looks like a shipped product, and that a colleague using the same tools would not get by default. Use it together with the `frontend-design` skill.

## 1. Design pass → `docs/design.md` (about 6 minutes, before any screen)

1. **User and job.** Who uses it, the one job they come to do, and the moment of value: what they see when it worked.
2. **The subject's world.** Six to eight concrete things from the problem's domain: objects, materials, documents, places, instruments. Visual choices are drawn from these, not from "modern SaaS".
3. **Palette.** Four to six named hex colours taken from that world, with roles: background, surface, text, muted text, one accent, plus success, warning and danger. Give the contrast ratio of each text pair: at least 4.5:1 for body text, 3:1 for large text and controls.
4. **Type.** A display face and a body face from §4 (one face is fine), a size scale (for example 13 / 15 / 18 / 24 / 36), weights and line heights. Tabular numerals for numbers that change.
5. **Shape and depth.** A radius hierarchy (for example 6 for controls, 10 for panels, 16 for sheets). Borders carry structure; shadows appear only on floating layers (menus, dialogs, toasts).
6. **Layout.** An ASCII wireframe of the main screen, built around the main job rather than the default sidebar, header and card grid. Note how it collapses at 390 px.
7. **Signature element.** One bold, memorable element that only this product would have (see §6). One, not three.
8. **Motion.** One orchestrated moment (for example the agent run or the result reveal); everything else 150–200 ms ease-out. Respect `prefers-reduced-motion`.
9. **Voice.** Three sample lines in the product's voice: the empty state, an error, the main button.

Then **review for genericness**: check the doc against §2 and §3. If a banned look appears, or the design would fit any other product just as well, revise the doc before writing code.

**Tokens before screens.** Put the palette in the `:root` variables of `apps/web/src/app/globals.css`, mapped onto shadcn's names (`--background`, `--foreground`, `--card`, `--primary`, `--muted`, `--border`, `--ring`, `--radius`, `--chart-1` to `--chart-5`) so every component inherits it. Load fonts with `next/font/google` in `layout.tsx` and bind them to `--font-sans`, `--font-heading` and `--font-mono`, replacing Geist. Set the page title, description and favicon. Only then build screens.

## 2. Banned: AI-default looks

These read as generated at a glance.

1. Cream or off-white background with a serif display face and a terracotta or rust accent.
2. Near-black background with a single acid-green, vermilion or electric-orange accent.
3. "Broadsheet": hairline rules everywhere, zero radius, newspaper columns.
4. The SaaS card kit: a grid of identical rounded cards with the same soft shadow, gradient washes, glassmorphism, purple-to-blue gradients.
5. Template chrome: small ALL-CAPS eyebrow labels over headings, "A · B · C" meta strips, `#0B0B0B` or `#111` near-black, monospace for labels that aren't code, "→" on every button.

Also banned: one accented word inside a headline; emoji as icons; a centred hero above three feature cards; 01 / 02 / 03 numbering for things that aren't a real sequence; fade-up on every section; Inter or Geist as the only typeface; shadcn's default neutral palette; labels that repeat what's obvious.

## 3. Anti-shadcn

shadcn is the component engine, never the look.

- Replace every default token: palette (§1.3), fonts (§4), radius (§1.5). No default neutral grey left on screen.
- Restyle the components that dominate the screen (buttons, inputs, tabs, tables, panels): size, weight, padding and states follow the design.
- The layout comes from the main job, not from a dashboard template.
- The signature element is custom-built, not a stock component.
- Real copy and realistic data everywhere.
- **Screenshot test:** could this pass for a colleague's shadcn app with a different logo? If yes, change palette, type or layout until the answer is no.

## 4. Fonts

Google Fonts through `next/font/google`. Check them at 13–16 px before committing to them.

| Product personality | Display | Body |
|---|---|---|
| Friendly, approachable | Figtree | Figtree |
| Crisp, professional | Plus Jakarta Sans | Plus Jakarta Sans |
| Technical, precise | Manrope | Manrope, with IBM Plex Mono for data |
| Bold, expressive | Bricolage Grotesque | Figtree |
| Modern, geometric | Sora | Manrope |
| Editorial accent, used sparingly | Instrument Serif, headlines only | any body face above |

Not as the brand face: Inter, Geist, Roboto, Arial, system-ui.

## 5. Components (shadcn v4 on Base UI, style `base-nova`)

- The scaffold adds the common set to `apps/web/src/components/ui/`; add more with `npx shadcn@latest add <name>`. Read a component's source before using it: these are Base UI components, not Radix.
- AI surfaces are built in: `trace` for step-by-step agent activity (`Trace`, `TraceLine`, `TraceIcon`, `TraceTitle`, `TraceDescription`, `TraceCollapsible`, `TraceCollapsibleTrigger`, `TraceCollapsibleContent`), plus `message`, `bubble`, `message-scroller`, `attachment` and `code-block`. Use them as building blocks, with our data and our styling.
- Other useful built-ins: `empty` (empty states), `field` (forms), `spinner`, `kbd`, `item`, `toast`, and `chart` (Recharts, styled with our palette; read the `dataviz` skill first).
- Complex widgets: Kibo UI (kanban, calendar, dropzone, gantt). Origin UI for variants. Magic UI only for one named effect, never as decoration.
- Icons: lucide-react, one stroke width, sized to the text beside them.
- Don't add a component library for a single component.

## 6. AI-UX patterns (when the product uses AI)

- **Show the work.** A live trace of the agent: each LangGraph step appears as it runs (waiting, running, done or failed) with a one-line summary; expanding it shows inputs, outputs and timing. Summary first, detail on demand.
- **Ground the answers.** Cite sources, and link each claim to the passage or record it came from.
- **Keep people in charge.** Approve, edit or reject before anything consequential happens, and make undo easy.
- **Results as components.** Tables, cards, diffs, charts and checklists, not walls of markdown.
- **Honest states.** Streaming skeletons, stated uncertainty, recoverable errors with a retry, and rate-limit messages that say when to try again.
- **Default signature.** If the subject offers nothing stronger, the live agent trace is the signature element: built on `trace`, styled to the design, never a plain list of chat bubbles.

## 7. Product-feel checklist

- [ ] The main job is one click from the first screen, and the empty state shows how to start
- [ ] Every action responds within 100 ms: pressed state, optimistic update or progress
- [ ] Loading, empty, error and success are designed for every async surface
- [ ] Copy is about the user and in the active voice; each action has one name everywhere; errors say what happened and what to do
- [ ] Keyboard: visible focus ring, logical tab order, Enter submits, Esc closes
- [ ] AA contrast; tap targets at least 40 px on mobile; nothing breaks at 390 px wide
- [ ] `prefers-reduced-motion` respected
- [ ] A real product name, page titles and favicon; no "Create Next App" left anywhere

## 8. QA loop (every screen)

1. Open it in the browser pane and screenshot at 1440 × 900 and 390 × 844.
2. Critique the screenshots against §2, §3 and §7. Write down the three worst problems and fix them.
3. Check the console and network panel for errors.
4. Last pass: remove one accessory (a border, a badge, a colour, a line of copy). Restraint reads as quality.
