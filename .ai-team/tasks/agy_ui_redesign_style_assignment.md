# Worker Assignment (Agent 2 — AGY CLI): Dark-Fantasy Design System & Visual Polish

**Assigned Agent:** AGY CLI
**Assigned Worktree:** `C:\Users\Tempc\Desktop\dcss\redesign-style-dev`
**Branch:** `feature/ui-redesign-style`
**Contract:** Read and strictly follow `.ai-team/specs/ui_redesign_contract.md`!

---

## 1. File Ownership & Hard Guardrail

You MUST ONLY modify CSS files:
- `crawl-ref/source/webserver/game_data/static/style.css`
- `crawl-ref/source/webserver/static/style.css`

**DO NOT edit any `.html` or `.js` file.** Codex CLI owns HTML and JS in parallel. Both branches will be integrated by Antigravity.

---

## 2. Visual Design System & Redesign Goals

Review `.ai-team/specs/ui_redesign_contract.md` carefully. Your job is to turn the fragmented, over-bordered UI into ONE cohesive, restrained, AAA dark-fantasy RPG interface (inspired by Elden Ring, Diablo, and modern tactical RPG HUDs) while keeping authentic pixel-art sprites crisp.

1. **Unify Design System Tokens (`style.css`)**:
   - Consolidate the four scattered `:root` blocks in `game_data/static/style.css` into ONE canonical Design System at the top of the theme section (`--ui-*` tokens + `--er-*` aliases for modal compatibility).
   - Palette: deep charcoal void (`#07080b`), dark graphite panels (`#101319` / `#11151c`), restrained antique gold (`#c49a45` reserved for active/hover/focal accents), muted emerald HP (`#3d8c66`), desaturated sapphire MP (`#4775bd`), warm ivory text (`#ece7db`), muted stone grey (`#969186`).
   - Typography scale: `Cinzel` exclusively for Hero name and major card/modal titles; `Inter` for clean UI labels/tabs/descriptions; `JetBrains Mono` with `font-variant-numeric: tabular-nums` for numbers, chronicle log, and `.keybind-badge` chips. Zero tiny/cramped unreadability!

2. **Three-Zone Screen Layout (`style.css` + `webserver/static/style.css`)**:
   - `#normal`: Full viewport `100vw x 100dvh` (`overflow: hidden`) flex row (`display: flex` when not hidden; preserve `style="display: none"` hiding rule when inactive!).
   - `#left_column`: `flex: 1 1 auto; min-width: 0; height: 100dvh; display: flex; flex-direction: column; background: var(--ui-bg-void);`
   - `#dungeon_stage`: `position: relative; flex: 1 1 auto; min-height: 0; display: flex; align-items: center; justify-content: center; overflow: hidden;` Keep `#dungeon` canvas crisp (`image-rendering: pixelated`).
   - `#bottom_deck`: `flex: 0 0 auto; display: flex; flex-direction: column; background: var(--ui-bg-deck); border-top: 1px solid var(--ui-border-muted);`
   - `#right_column`: `position: static; flex: 0 0 auto; height: 100dvh; max-height: 100dvh; display: flex; flex-direction: column; background: var(--ui-bg-rail); border-left: 1px solid var(--ui-border-muted); overflow-y: auto; overflow-x: hidden; margin: 0;`

3. **Eliminate the "Wall of Gold Rectangles" in Hero HUD (`#stats`)**:
   - Remove outer panel float margin/border clutter (`#stats` sits cleanly flush inside `#right_column` with subtle section hairline dividers `border-bottom: 1px solid var(--ui-border-subtle)`).
   - Remove gold outlines from individual `.hero_stat`, `.hero_progress_grid > .er-card`, `.er-badge`, and static `.hero_equipment` boxes! Use subtle dark inset wells (`var(--ui-bg-well)`), subtle elevation shifts (`var(--ui-bg-elevated)` on hover), clean alignment, and reserve `--ui-border-accent` (`#c49a45`) ONLY for the hero portrait rim, active states, and hovered/focused interactive elements!
   - Hero Crest: clean `44px x 44px` portrait, strong readable `17px` Cinzel name, concise subline.
   - Health & Magic: larger `14px–15px` tabular numeric readouts, `8px` smooth gauges (`muted emerald` HP, `desaturated sapphire` MP), critical low-HP border/pulse, clear contrast.
   - Equipment: sleek compact 3-row armory (`padding: 5px 8px`), 28px crisp item sprites, clean hover border/glow.

4. **Unified Action Bar & Arcane Dock (`#action_dock_row`)**:
   - Style `#action_dock_row` as a SINGLE connected horizontal strip (`display: flex; flex-direction: row; align-items: center; justify-content: space-between; gap: 10px; padding: 6px 10px; border-bottom: 1px solid var(--ui-border-subtle); background: rgba(13, 16, 22, 0.92);`) instead of two stacked centered boxes!
   - `#elden-action-dock .elden-slots-row`: seamless inline button group (no heavy floating outer border box duplicating `#bottom_deck`!), `36px x 36px` interactive slots (24px crisp DCSS icon, readable bottom-right `.keybind-badge` chip), refined dark-slate hover + restrained gold active border.
   - `#arcane_hotbar`: seamlessly integrated inline on the right of `#elden-action-dock` (`flex: 1 1 auto; min-width: 0; border: 0; border-left: 1px solid var(--ui-border-subtle); padding: 0 0 0 10px; background: transparent;`) — NO awkward floating gold box!
   - Compact `h2.ui-strip-tag` micro-tag + sleek `42px`-high `.arcane-slot` cards (`grid` with `28px` icon, crisp name, sapphire MP cost, muted fail %, tidy `[z][a]` keybind chips, horizontal scroll overflow when needed) and inline `Memorise [M]` button when empty!
   - Responsive wrap below `960px` (`flex-wrap: wrap`) cleanly without horizontal overflow.
   - Popovers (`.elden-drawer`, `.elden-dpad-popover`) open cleanly ABOVE `#action_dock_row` (`bottom: 100%`) using unified design tokens.

5. **Compact Chronicle (`#message_pane`) & Compact Minimap (`#minimap_block`)**:
   - `#message_pane`: remove heavy gold border box (`border: 0; background: transparent; border-radius: 0; padding: 4px 10px 6px;`). Compact slim filter bar (`#chronicle_controls` ~26px height, understated dark pills with gold highlight ONLY on `[aria-pressed="true"]` / hover), 3–4 readable log lines by default, crisp crimson/emerald highlights. Never overlaps `#action_dock_row`.
   - `#minimap_block`: eliminate triple-inset gold square box (`border: 0; border-top: 1px solid var(--ui-border-subtle); border-radius: 0; box-shadow: none; background: transparent; width: 100%; padding: 8px 10px;`). Clean `.cartographer-header` with depth, north compass, and `#minimap_expand_btn.ui-micro-btn`, plus sharp pixel minimap surface and crisp POI markers.
   - `#sidebar_footer`: compact utility footer row at bottom of `#right_column` matching design tokens.
   - Chat box (`#chat`, `#chat_hidden` in `webserver/static/style.css` & overrides in `game_data/static/style.css`): sleek dark graphite bar aligned to bottom-right within `--ui-sidebar-width` footprint so it never covers `#message_pane` or `#dungeon_stage`!

6. **Unified Top Monster & Examination Cards (`#monster_hud`, `#top_target_card`, `.er-examine-card`)**:
   - Center `#monster_hud` relative to `#dungeon_stage` (`position: absolute; top: 10px; left: 50%; transform: translateX(-50%); width: min(420px, calc(100% - 24px));`).
   - Harmonize `#top_target_card` and `.er-examine-card` so both share identical elevation (`--ui-bg-overlay`), restrained bronze border (`--ui-border-muted` — rising to crimson ONLY for Unique bosses!), matching `44x44` avatar frame, clean 5px HP track, and unified badge typography.
   - Keep `.floating-events` labels crisp, subtle, and unobtrusive.

7. **Responsive & Reduced-Motion Support**:
   - Clean layout across `1920x1080`, `1600x900`, `1366x768`, `1280x720`, and smaller desktop windows (`< 1024px`, `< 768px`), zero overlapping HUD elements, zero unintended horizontal scrollbars.

Execute all edits directly in your CSS files inside `C:\Users\Tempc\Desktop\dcss\redesign-style-dev` and verify CSS bracket balance and syntax cleanly before completing.
