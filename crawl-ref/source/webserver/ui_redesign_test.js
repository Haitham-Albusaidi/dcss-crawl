"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const source = name => fs.readFileSync(path.join(__dirname, "game_data", name), "utf8");

function load(name, dependencies, globals = {})
{
    let result;
    vm.runInNewContext(source("static/" + name + ".js"), {
        document: {},
        ...globals,
        define: (names, factory) => { result = factory(...names.map(key => dependencies[key])); }
    }, {filename: name + ".js"});
    return result;
}

test("the template nests the stage, bottom deck and compact sidebar", () => {
    const html = source("templates/game.html");
    const shell = html.slice(html.indexOf('<div id="normal"'), html.indexOf('<div class="templates"'));
    const elements = new Map();
    const stack = [];
    for (const [, closing, tag, attributes] of shell.matchAll(/<(\/?)([\w-]+)\b([^>]*)>/g))
    {
        if (closing)
        {
            assert.equal(stack.pop().tag, tag);
            continue;
        }
        const id = attributes.match(/\bid="([^"]+)"/)?.[1];
        const node = {tag, attributes, parent: stack.at(-1), index: elements.size};
        if (id)
        {
            assert.ok(!elements.has(id), "Duplicate ID " + id);
            elements.set(id, node);
        }
        if (tag !== "input")
            stack.push(node);
    }
    assert.equal(stack.length, 0);

    function children(parent, ids)
    {
        for (const id of ids)
            assert.equal(elements.get(id).parent, elements.get(parent), id);
        assert.deepEqual([...ids].sort((a, b) => elements.get(a).index - elements.get(b).index), ids);
    }

    children("normal", ["left_column", "right_column"]);
    children("left_column", ["dungeon_stage", "bottom_deck"]);
    children("dungeon_stage", ["monster_hud", "dungeon", "aim_marker", "mobile_input", "action-panel", "empty_grimoire"]);
    children("bottom_deck", ["action_dock_row", "message_pane"]);
    children("action_dock_row", ["arcane_hotbar"]);
    children("right_column", ["stats", "minimap_block", "sidebar_footer", "tiles_tab_panel"]);
    assert.equal(elements.get("bottom_deck").tag, "footer");
    assert.match(elements.get("tiles_tab_panel").attributes, /\bhidden\b/);
    assert.match(elements.get("hero_portrait").attributes, /width="44" height="44"/);
    assert.match(elements.get("minimap_expand_btn").parent.attributes, /cartographer-actions/);
    assert.ok(elements.get("stats_sh").index < elements.get("stats_str").index);
    assert.match(shell, /id="hero_health_state" hidden/);
    assert.match(shell, /class="ui-strip-tag">Spells<\/h2>/);
    assert.match(shell, /class="ui-strip-tag">Talents<\/h2>/);
});

test("renderer uses the measured deck, rail and only overlapping chat", () => {
    const document = {};
    const window = {};
    const ui = {NORMAL: 1, CRT: 2, VIEW_MAP: 3};
    const nodes = new Map();
    const handlers = {};
    const layoutEvents = new Map();
    const fits = [];
    let viewport = [1366, 768];
    let logHeight = 0;
    let dockHeight = 44;
    let expanded = false;
    let chatLeft = 1085;
    let layer;
    let hideMapChrome = false;
    const stageTop = 5;
    const gap = 6;
    const getHeight = () => ($("#action_dock_row").visible ? dockHeight : 0)
        + ($("#message_pane").visible ? logHeight + (expanded ? 58 : 34) : 0);

    function $(selector)
    {
        if (!nodes.has(selector))
        {
            const node = {
                visible: true,
                classes: new Set(),
                ready(callback) { callback(); },
                on(events, callback) {
                    for (const event of events.split(" "))
                        layoutEvents.set(event, callback);
                    return this;
                },
                off() { return this; },
                css(key, value) { this.styles[key] = value; return this; },
                styles: {},
                width(value) {
                    if (selector === window) return viewport[0];
                    this.measuredWidth = value;
                    return this;
                },
                innerWidth() { return this.styles.width; },
                height() { return selector === window ? viewport[1] : logHeight; },
                outerHeight: getHeight,
                toggle(visible) {
                    this.visible = visible;
                    if (selector === ".action-panel, #action_dock_row")
                        $("#action_dock_row").visible = visible;
                    return this;
                },
                is() { return this.visible; },
                addClass(name) { this.classes.add(name); return this; },
                removeClass(name) { this.classes.delete(name); return this; },
                focus() {}, triggerHandler() {}
            };
            if (selector !== "#chat")
                node[0] = {getBoundingClientRect: () => {
                    if (selector === "#right_column")
                        return {left: viewport[0] - node.styles.width};
                    if (selector === "#chat:visible")
                        return {left: chatLeft, right: viewport[0], top: viewport[1] - 100, bottom: viewport[1]};
                    return {left: 0, top: stageTop};
                }};
            nodes.set(selector, node);
        }
        return nodes.get(selector);
    }
    $.extend = Object.assign;
    load("game", {
        jquery: $,
        comm: {register_handlers: value => Object.assign(handlers, value)},
        client: {set_layer: value => { layer = value; }, is_watching: () => true},
        "./dungeon_renderer": {set_ui_state() {}, fit_to: (...args) => fits.push(args)},
        "./display": {invalidate() {}, display() {}},
        "./minimap": {fit_to() {}, update_overlay() {}, stop_minimap_farview() {}},
        "./enums": {ui},
        "./messages": {
            scroll_position: () => Infinity,
            is_expanded: () => expanded,
            fit_height: height => { logHeight = height; },
            hide() {}, show() {}
        },
        "./options": {add_listener() {}, get: () => hideMapChrome},
        "./modern_ui": {},
        "./mouse_control": {},
        "./arcane_dock": {}
    }, {
        window, document, game: {},
        getComputedStyle: () => ({columnGap: "8px", rowGap: gap + "px", lineHeight: "15px"}),
        setTimeout: callback => callback(), clearTimeout() {}
    });
    handlers.layout({message_pane: {height: 7}});
    assert.deepEqual(fits.at(-1), [1070, 619, 17]);
    assert.equal(layer, "normal");
    assert.ok($("#normal").classes.has("ui-normal-active"));

    dockHeight += 36;
    layoutEvents.get("arcane_dock_layout.game")();
    assert.deepEqual(fits.at(-1), [1070, 583, 17]);
    expanded = true;
    layoutEvents.get("chronicle_layout.game")();
    assert.equal(fits.at(-1)[1], 289);
    chatLeft = 1050;
    layoutEvents.get("chronicle_layout.game")();
    assert.equal(fits.at(-1)[1], 233);
    assert.equal($("#left_column").styles.height, 663);

    expanded = false;
    dockHeight = 44;
    for (const [width, height, rail] of [[1920, 1080, 336], [1600, 900, 336],
        [1366, 768, 288], [1280, 720, 288], [900, 720, 288], [640, 640, 268]])
    {
        viewport = [width, height];
        chatLeft = width - rail + 5;
        layoutEvents.get("resize.game")();
        assert.deepEqual(fits.at(-1), [width - rail - 8, height - stageTop - gap - 138, 17]);
        assert.equal($("#left_column").styles.height, "");
    }

    hideMapChrome = true;
    chatLeft = viewport[0];
    handlers.ui_state({state: ui.VIEW_MAP});
    assert.deepEqual(fits.at(-1), [640, 629, 17]);
    handlers.ui_state({state: ui.CRT});
    assert.equal($("#normal").classes.has("ui-normal-active"), false);
    handlers.ui_state({state: ui.NORMAL});
    assert.deepEqual(fits.at(-1), [364, 491, 17]);
});

test("primary and drawer actions have distinct shortcuts with case-sensitive dispatch", () => {
    const modern = source("static/modern_ui.js");
    const keys = name => Array.from(modern.match(new RegExp("var " + name + " = \\[([\\s\\S]*?)\\];"))[1]
        .matchAll(/key: "(.*?)"([^}]*?)}/g), ([, key, rest]) => rest.includes("ctrlKey") ? "Ctrl+" + key : key);
    const primary = keys("PRIMARY_SLOTS");
    const drawer = keys("DRAWER_SLOTS");
    const all = [...primary, ...drawer];
    assert.equal(new Set(all).size, all.length);
    for (const key of ["z", "a"])
    {
        assert.ok(!primary.includes(key));
        assert.ok(drawer.includes(key));
    }
    for (const key of ["m", "%", "?", "Ctrl+s"])
        assert.ok(!all.includes(key));
    assert.match(modern, /\$\("#action_dock_row"\)\.prepend\(\$dock\)/);

    const frames = [];
    let watching = false;
    const keybinds = load("keybinds", {});
    const controls = load("modern_ui", {
        jquery: () => ({on() {}}),
        comm: {send_message: (msg, data) => frames.push([msg, data.keycode])},
        client: {is_watching: () => watching},
        "./keybinds": keybinds, "./tileinfo-gui": {}
    });
    for (const action of ["x", "X", "z", "a", "m", "%", "?", {key: "s", ctrlKey: true}])
        controls.send_key(action);
    watching = true;
    controls.send_key("z");
    watching = false;
    controls.can_use = () => false;
    controls.send_key("a");
    assert.deepEqual(frames, [120, 88, 122, 97, 109, 37, 63, 19].map(code => ["key", code]));
    assert.equal(keybinds.matches({key: "X", shiftKey: true}, {key: "x"}), false);
});

test("minimap expand dispatches one native X only in command mode as a player", () => {
    const document = {};
    const frames = [];
    const buttons = new Map();
    let initialize, watching = false, allowed = true;
    const minimap = load("minimap", {
        jquery: selector => ({
            bind(event, callback) { if (selector === document && event === "game_init") initialize = callback; },
            empty() {},
            prop() {},
            off() {
                if (selector === "#minimap_expand_btn") buttons.clear();
                return this;
            },
            on(event, callback) {
                if (selector === "#minimap_expand_btn") buttons.set(event, callback);
                return this;
            }
        }),
        client: {is_watching: () => watching},
        comm: {send_message: (msg, data) => frames.push([msg, data.keycode])}
    }, {document});
    minimap.can_expand = () => allowed;
    initialize();
    initialize();
    const click = buttons.get("click.minimap").bind({blur() {}});
    click();
    allowed = false;
    click();
    allowed = true;
    watching = true;
    click();
    assert.deepEqual(frames, [["key", 88]]);
});

test("HP deltas show severity text and restore the healthy state", () => {
    const nodes = new Map();
    const events = new Map();
    let update;
    const jquery = selector => {
        if (!nodes.has(selector))
        {
            const node = {
                on(eventsList, callback) {
                    for (const event of eventsList.split(" ")) events.set(event, callback);
                    return this;
                },
                text(value) {
                    if (value === undefined) return this.content || "";
                    this.content = value;
                    return this;
                },
                attr(name, value) { this[name] = value; return this; },
                prop(name, value) { return this.attr(name, value); }
            };
            for (const name of ["off", "html", "css", "empty", "append", "addClass", "removeClass",
                "toggleClass", "trigger", "triggerHandler", "show", "hide", "data"])
                node[name] = () => node;
            node.children = () => [];
            node.find = jquery;
            nodes.set(selector, node);
        }
        return nodes.get(selector);
    };
    jquery.extend = Object.assign;
    load("player", {
        jquery,
        comm: {register_handlers: handlers => { update = handlers.player; }},
        client: {is_watching: () => false},
        "./map_knowledge": {touch() {}},
        "./messages": {new_command() {}},
        "./options": {get: () => [], add_listener() {}},
        "./util": {formatted_string_to_html: text => text},
        "./keybinds": {badge: text => text}
    });
    events.get("game_init.player")();
    const severity = jquery("#hero_health_state");
    const hp = jquery("#stats_hpline");
    for (const [value, state, text] of [[60, "injured", "Injured"],
        [29, "critical", "Critical"], [61, "healthy", ""]])
    {
        update({hp: value, hp_max: 100});
        assert.equal(hp["data-health"], state);
        assert.equal(severity.text(), text);
        assert.equal(severity.hidden, !text);
    }
});
