# Worker Assignment (Agent 1 — OpenAI Codex CLI): UI Architecture, Layout & Interactive Systems

**Assigned Agent:** OpenAI Codex CLI
**Assigned Worktree:** `C:\Users\Tempc\Desktop\dcss\redesign-arch-dev`
**Branch:** `feature/ui-redesign-arch`
**Contract:** Read and strictly follow `.ai-team/specs/ui_redesign_contract.md`!

---

## 1. File Ownership & Hard Guardrail

You MUST ONLY modify HTML, JavaScript, and JS test files:
- `crawl-ref/source/webserver/game_data/templates/game.html`
- `crawl-ref/source/webserver/game_data/static/game.js`
- `crawl-ref/source/webserver/game_data/static/modern_ui.js`
- `crawl-ref/source/webserver/game_data/static/arcane_dock.js`
- `crawl-ref/source/webserver/game_data/static/player.js`
- `crawl-ref/source/webserver/game_data/static/messages.js`
- `crawl-ref/source/webserver/game_data/static/minimap.js`
- `crawl-ref/source/webserver/game_data/static/monster_list.js`
- `crawl-ref/source/webserver/game_data/static/examination_card.js`
- `crawl-ref/source/webserver/game_data/static/floating_events.js`
- `crawl-ref/source/webserver/game_data/static/tiles_tab_panel.js`
- `crawl-ref/source/webserver/ui_redesign_test.js` (and keep all existing `*_test.js` passing)

**DO NOT edit any `.css` file.** AGY CLI owns `style.css` in parallel. Both branches will be integrated by Antigravity. Keep your local commits inside `redesign-arch-dev` only (`git push` is strictly forbidden).

---

## 2. Structural & Behavioral Implementation Tasks

1. **Three-Zone Screen Layout (`game.html` + `game.js`)**:
   - Wrap the center dungeon viewport elements (`#monster_hud`, `#dungeon`, `#aim_marker`, `#mobile_input`, `#action-panel`, `#empty_grimoire`) in `<div id="dungeon_stage" class="ui-dungeon-viewport">` inside `#left_column`.
   - Wrap `#action_dock_row` and `#message_pane` in `<footer id="bottom_deck" class="ui-bottom-deck">` inside `#left_column`.
   - Add class `ui-normal-active` on `#normal` when `set_ui_state(enums.ui.NORMAL)` shows `#normal` (and remove when `#crt`), or keep inline display compatibly so CSS flex/grid layout activates cleanly.
   - Update `layout(params, force)` in `game.js`:
     - Measure `#right_column` cleanly (`clamp(288px, 21vw, 336px)` / narrow fallback `< 768px`) without artificial dead space.
     - Measure `#bottom_deck` (`#action_dock_row` + `#chronicle_controls` + `#messages_container` padding) cleanly so `dungeon_renderer.fit_to(remaining_width, remaining_height, show_diameter)` maximizes dungeon space without overflowing or leaving giant empty gaps around the dock!
     - Re-trigger layout smoothly when `#arcane_hotbar` toggles, when Chronicle drawer expands/collapses (`chronicle_layout`), or when window resizes across `1920x1080`, `1600x900`, `1366x768`, `1280x720`, and `900x720`.
     - Ensure `#chat` does NOT cause awkward double-deductions of bottom space inside `#left_column` since `#chat` now docks inside `#right_column` width at bottom-right (still keep chat overlap safety only if `#chat` actually crosses `left_edge + remaining_width` at tiny widths!).

2. **Hero HUD Restructuring (`game.html` + `player.js`)**:
   - Keep ALL existing `#hero_*` and `#stats_*` IDs so `hero_hud_test.js` and deltas remain 100% intact.
   - Adjust Hero Crest & Priority Order in `#stats`:
     - Portrait `#hero_portrait` sized `44x44` (`width="44" height="44"`).
     - Priority attributes order in `#hero_deck`: Defense row (`AC`, `EV`, `SH`) first, then Attributes (`STR`, `INT`, `DEX`), then compact progress (`XL` + `XP%`, `Noise`), then compact metadata badges (`Place`, `Time`, `Gold`, plus `Doom`/`Contam` hidden when empty/zero!).
     - Ensure `player.js` adds non-color health severity badge/text or crisp readout attribute on `#stats_hpline` (`Injured` / `Critical`) when HP is below thresholds so health state doesn't rely solely on color, while keeping existing `hero_hud_test.js` assertions passing!
     - Add `#sidebar_footer` inside `#right_column` after `#minimap_block` with clean quick buttons (`Skills [m]`, `Profile [%]`, `Help [?]`, `Save`) wired through `keybinds` / `comm.send_message("key", ...)` cleanly (no duplicate commands in main action bar), and keep `#tiles_tab_panel` `hidden` in `#right_column` (so `tiles_tab_panel.create_panel` still powers the modal inventory `i` popup cleanly without cluttering the sidebar!).

3. **Unified Action Bar & Arcane Dock (`modern_ui.js` + `arcane_dock.js` + `game.html`)**:
   - In `modern_ui.js`:
     - Remove redundant `cast` (`z`) and `ability` (`a`) from `PRIMARY_SLOTS` in the main toolbar (since `#arcane_hotbar` sits right alongside it; add `Cast Spell [z]` & `Use Ability [a]` cleanly into `DRAWER_SLOTS` if not already there so keyboard & drawer access remain 100% preserved!).
     - Check `send_game_command` and keybind handlers: zero duplicate key events, case-sensitive shortcuts, spectator guards.
     - Keep `modern_ui.init` attaching `#elden-action-dock` into `#action_dock_row` BEFORE `#arcane_hotbar`.
   - In `arcane_dock.js` & `game.html`:
     - Keep `#arcane_hotbar` right next to `#elden-action-dock` inside `#action_dock_row`.
     - Compact slot rendering: use compact `Spells` / `Talents` labels (`h2#arcane_dock_title.ui-strip-tag`, `h2#talent_bar_title.ui-strip-tag`) and render slots cleanly without bloating vertical height. Retain all `arcane_dock_test.js` behavior (MP delta disable, spectator lock, `Memorise [M]` empty state, single `quick_cast` frame dispatch).

4. **Compact Minimap (`minimap.js` + `game.html`)**:
   - Add `<button type="button" id="minimap_expand_btn" class="ui-micro-btn">` in `.cartographer-header` that sends native `"X"` (or toggles map mode cleanly via `comm.send_message("key", {keycode: 88})` when allowed).
   - Tune `minimap.fit_to(width, viewport_height)` height calculation (`Math.min(165, Math.max(96, Math.round(viewport_height * 0.21)))`) so the minimap never consumes oversized empty vertical padding while remaining crisp and legible with all POI markers & tooltips working.

5. **Top Target Card & Examination Card Alignment (`monster_list.js`, `examination_card.js`)**:
   - Ensure `#monster_hud` lives inside `#dungeon_stage` so it centers over the dungeon canvas rather than the entire screen.
   - Verify `examination_card.js` `positionDetails()` calculates `--er-examine-popup-top` accurately relative to viewport when `#monster_hud` is inside `#dungeon_stage`.

6. **Testing & Verification**:
   - Create `crawl-ref/source/webserver/ui_redesign_test.js` testing the new DOM structure, unified `#action_dock_row` / `#bottom_deck` sizing math, non-duplicate action slots, minimap expand button dispatch, and Hero HUD non-color state attributes.
   - Run ALL `node crawl-ref/source/webserver/*_test.js` suites and verify 100% pass.
   - Commit locally to `feature/ui-redesign-arch` with descriptive commit messages. Do NOT push!
