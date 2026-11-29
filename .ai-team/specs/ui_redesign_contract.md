# DCSS 0.35-a0 Complete Dark-Fantasy UI/UX Redesign — Shared Contract

This specification is the canonical source of truth shared between **OpenAI Codex CLI** (`feature/ui-redesign-arch`) and **AGY CLI** (`feature/ui-redesign-style`). Both agents MUST follow these exact IDs, class names, structural contracts, and file-ownership boundaries so their branches integrate with zero conflicts.

---

## 1. Strict File Ownership Boundaries

- **OpenAI Codex CLI owns HTML, JavaScript, and JS Tests ONLY**:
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
  - `crawl-ref/source/webserver/ui_redesign_test.js` (plus keeping all existing `*_test.js` passing)
  - **PROHIBITED**: Do NOT edit any `.css` file.

- **AGY CLI owns Stylesheets ONLY**:
  - `crawl-ref/source/webserver/game_data/static/style.css`
  - `crawl-ref/source/webserver/static/style.css`
  - **PROHIBITED**: Do NOT edit any `.html` or `.js` file.

---

## 2. Three-Zone Unified DOM Structure (`game.html`)

When `#normal` is visible (not `display: none` / add class `.ui-normal-active` or style when visible):

```html
<div id="normal" class="ui-shell">
  <!-- Main Dungeon + Unified Bottom Deck -->
  <div id="left_column" class="ui-main-stage">
    <div id="dungeon_stage" class="ui-dungeon-viewport">
      <div id="monster_hud">
        <!-- #top_target_card and .er-examine-card prepended here -->
        <details id="monster_roster" hidden>...</details>
      </div>
      <canvas id="dungeon"></canvas>
      <div id="aim_marker" hidden><span></span></div>
      <div id="mobile_input" style="display: none">...</div>
      <canvas id="action-panel" class="action-panel hidden" style="display: none"></canvas>
      <section id="empty_grimoire" aria-labelledby="empty_grimoire_title" hidden>...</section>
    </div>

    <footer id="bottom_deck" class="ui-bottom-deck">
      <div id="action_dock_row" class="ui-command-bar">
        <!-- modern_ui.js prepends #elden-action-dock here -->
        <div id="arcane_hotbar" class="ui-arcane-strip" hidden>
          <section id="arcane_dock" aria-labelledby="arcane_dock_title">
            <h2 id="arcane_dock_title" class="ui-strip-tag">Spells</h2>
            <div class="arcane-slots"></div>
          </section>
          <section id="talent_bar" aria-labelledby="talent_bar_title" hidden>
            <h2 id="talent_bar_title" class="ui-strip-tag">Talents</h2>
            <div class="arcane-slots"></div>
          </section>
        </div>
      </div>

      <div id="message_pane" class="ui-chronicle">
        <div id="chronicle_controls">...</div>
        <div id="messages_container"><div id="messages"></div></div>
        <div id="more" style="display: none">--more--</div>
      </div>
    </footer>
  </div>

  <!-- Compact Character & Navigation Right Rail -->
  <div id="right_column" class="ui-right-rail">
    <aside id="stats" class="ui-hero-hud" aria-label="Hero status">
      <!-- Keep all existing #stats_*, #hero_* IDs intact for hero_hud_test.js & player.js -->
    </aside>

    <section id="minimap_block" class="ui-minimap-panel" aria-label="Cartographer minimap">
      <header class="cartographer-header">
        <span id="cartographer_place"></span>
        <div class="cartographer-actions">
          <span class="cartographer-north" aria-label="North">▲ N</span>
          <button type="button" id="minimap_expand_btn" class="ui-micro-btn" aria-label="Expand dungeon map" title="Toggle Full Map (X)">Expand</button>
        </div>
      </header>
      <div id="minimap_surface">
        <canvas id="minimap"></canvas>
        <canvas id="minimap_overlay"></canvas>
        <div id="minimap_landmarks"></div>
      </div>
    </section>

    <div id="sidebar_footer" class="ui-sidebar-footer">
      <!-- Quick utility triggers (Skills m, Profile %, Help ?, Save Ctrl+S) & space for collapsed chat strip -->
    </div>

    <!-- Keep #tiles_tab_panel hidden in sidebar so duplicate action strip & empty grid do not show; popup inventory (i) continues using tiles_tab_panel.create_panel() -->
    <div id="tiles_tab_panel" class="tiles-tab-panel" hidden></div>
  </div>
</div>
```

---

## 3. Shared Design System Tokens (`style.css` canonical `:root`)

Unify all redundant `:root` definitions in `style.css` into one canonical token block:
- **Canvas & Surfaces**:
  - `--ui-bg-void: #07080b;`
  - `--ui-bg-rail: #101319;`
  - `--ui-bg-deck: #11151c;`
  - `--ui-bg-elevated: #171c25;`
  - `--ui-bg-well: #0b0d12;`
  - `--ui-bg-overlay: rgba(14, 17, 23, 0.94);`
- **Borders & Accents (Restrained Gold Hierarchy)**:
  - `--ui-border-subtle: rgba(255, 255, 255, 0.08);`
  - `--ui-border-muted: rgba(188, 152, 86, 0.20);`
  - `--ui-border-accent: #c49a45;` (reserved for active states, hover targets, hero portrait rim, boss/unique cards)
  - `--ui-gold: #d6b36a;`
  - `--ui-gold-bright: #efd593;`
- **Semantic Status Colors**:
  - `--ui-hp: #3d8c66;` / `--ui-hp-warn: #c48a3a;` / `--ui-hp-crit: #bf4b59;`
  - `--ui-mp: #4775bd;`
  - `--ui-danger: #e06c78;`
  - `--ui-emerald: #68b88e;`
- **Typography**:
  - `--ui-font-display: 'Cinzel', Georgia, serif;`
  - `--ui-font-sans: 'Inter', system-ui, -apple-system, sans-serif;`
  - `--ui-font-mono: 'JetBrains Mono', Consolas, monospace;`
- **Spacing, Radii & Motion**:
  - `--ui-sidebar-width: clamp(288px, 21vw, 336px);`
  - `--ui-radius-sm: 4px;` / `--ui-radius-md: 6px;` / `--ui-radius-lg: 8px;`
  - `--ui-dur-fast: 120ms;` / `--ui-dur-med: 180ms;`

Also keep legacy `--er-*` aliases pointing to `--ui-*` tokens so modals (`menu.js`, `ui-layouts.js`, character creation, item inspection) automatically share the exact same palette and look cohesive!

---

## 4. Zone Behavior & Visual Hierarchy Rules

1. **Zero Wall of Gold Rectangles**:
   - Inside `#stats` (Hero HUD), `.hero_stat`, `.hero_progress_grid > .er-card`, `.er-badge`, and `.hero_equipment` must NOT have bright gold `1px solid` outlines. Use subtle dark inset wells (`var(--ui-bg-well)`), hairline dividers (`var(--ui-border-subtle)`), and clear typography (`tabular-nums`). Highlight with `--ui-border-accent` ONLY on hover/focus of clickable items (like equipment slots).
   - Inside `#right_column`, Hero HUD, Minimap, and Sidebar Footer are seamless sections of one rail separated by `1px solid var(--ui-border-subtle)`.
2. **Hero HUD Priority & Readability**:
   - Hero Crest: `44px × 44px` portrait with brass rim, bold player name, compact single-line species/background/deity.
   - Vigour & Arcane: `8px`–`10px` clean tracks, larger `15px` bold tabular numeric readouts, and explicit state badge when injured/critical (never rely on color alone).
   - Attributes: Primary priority `AC / EV / SH`, secondary `STR / INT / DEX`, tertiary `XL / Noise / Gold / Place / Time`.
   - Equipment: Clean compact 3-row armory (`max-height` compact, `28px` sprite, crisp item name + enchant/brand chip).
3. **Unified Action Bar & Arcane Dock (`#action_dock_row`)**:
   - Inline horizontal layout on desktop (`#elden-action-dock` left, `#arcane_hotbar` right separated by hairline divider).
   - Streamlined non-redundant Primary Actions in `modern_ui.js` (Auto-Explore `o`, Auto-Fight `Tab`, Fire `f`, Pick Up `,`, Rest `5`, Wait `.`, Inventory `i`, Equip `e`, Examine `x`, Ascend `<`, Descend `>`, Map `X`, `DIR` compass popover, `MORE` utilities drawer — no duplicate cast/ability buttons since `#arcane_hotbar` handles spells/talents, with a compact `Spells [z]` / `Abilities [a]` action inside the drawer and arcane bar).
   - Clear `36px × 36px` interactive slots with legible `.keybind-badge` chips.
   - Compact inline `42px`-tall spell/talent cards (`28px` icon, name, `MP` cost + `fail%`, `[z][a]` badge) with smooth horizontal overflow scroll (`scrollbar-width: thin`) when many spells exist, and compact `Memorise [M]` button when empty.
   - Clean wrap below `960px` viewport width without horizontal page overflow.
4. **Compact Tactical Chronicle (`#message_pane`)**:
   - Flush bottom strip inside `#bottom_deck` (no heavy gold outer frame).
   - Slim tab strip (`All`, `Combat`, `Alerts`, `Story`, `Chronicle ▾`, `Jump to Latest`), 3–4 readable lines by default (`~62px` message container height), expanding cleanly upward inside `#bottom_deck` so `#action_dock_row` is NEVER covered.
5. **Compact Cartographer Minimap (`#minimap_block`)**:
   - Compact sizing (`minimap.fit_to` height capped at `Math.min(165, Math.round(window_height * 0.21))`) with minimal padding so dead black margin is eliminated.
   - `#minimap_expand_btn` sends native `X` (`88`) command (or toggles `toggle_full_window_dungeon_view`) cleanly.
   - Keep `cell.seen()` fog-of-war safety and POI tooltips intact.
6. **Unified Top Cards (`#monster_hud`)**:
   - `#monster_hud` sits centered inside `#dungeon_stage` (`top: 10px`, max-width `420px`) so it floats over the center dungeon, never overlapping `#right_column`.
   - `#top_target_card` and `.er-examine-card` share identical surface (`--ui-bg-overlay`), subtle bronze edge (`--ui-border-muted`), consistent 44×44 avatar frame, crisp typography, and zero visual jumping when switching between monster target and world hover examination.
7. **Chat Integration (`#chat` / `#chat_hidden`)**:
   - Anchored cleanly to the bottom-right inside the sidebar footprint (`bottom: 6px; right: 10px; max-width: calc(var(--ui-sidebar-width, 320px) - 20px);`) matching dark graphite tokens (`--ui-bg-panel`, `--ui-border-subtle`) so it never overlaps `#message_pane` or `#dungeon_stage`.

---

## 5. Responsive Breakpoints & Testing Targets

Must render cleanly with zero overlaps, zero horizontal scrollbars, and >= 65% dungeon area at:
- `1920 × 1080`
- `1600 × 900`
- `1366 × 768`
- `1280 × 720`
- Compact desktop / narrow window (`900 × 720` / `640 × 640`)
