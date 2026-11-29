"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const read = name => fs.readFileSync(path.join(__dirname, "game_data", name), "utf8");

function load(name, dependencies = {}, globals = {})
{
    const chain = {on() { return this; }, off() { return this; }, bind() { return this; }};
    const defaults = {jquery: () => chain, comm: {register_handlers() {}},
                      "./options": {add_listener() {}}};
    let module;
    vm.runInNewContext(read("static/" + name + ".js"), {
        document: {}, ...globals,
        define: (names, factory) => {
            module = factory(...names.map(dep => dependencies[dep] ?? defaults[dep]));
        }
    }, {filename: name + ".js"});
    return module;
}

test("tactical summary prioritizes visible hostile monsters and respects fog", () => {
    const roster = load("monster_list", {
        "./map_knowledge": {visible: cell => !!cell.t && !cell.t.bg.UNSEEN && !cell.t.bg.MM_UNSEEN},
        "./enums": {prepare_fg_flags: fg => fg},
        "./tileinfo-main": {UNSEEN_INVISIBLE: 99}
    });
    const cell = (x, bg, mon, floor_item, fg = {value: 21}) =>
        ({x, y: 0, t: {bg, fg}, mon, floor_item});
    const enemy = {name: "adder", att: 0};
    const item = {name: "murky potion", quantity: 2, tiles: [17]};
    const cells = [
        cell(1, {UNSEEN: true}, enemy, item),
        cell(1, {MM_UNSEEN: true}, enemy, item),
        cell(1, {}, enemy, null, {value: 99}),
        cell(1, {REMEMBERED_INVIS: true}, enemy),
        cell(1, {}, enemy, null, {value: 21, INVIS: true}),
        cell(3, {}, {name: "orc", att: 4}, item),
        cell(2, {}, enemy, null, {value: 22, TOUGH: true, MDAM_LIGHT: true})
    ];
    const position = {x: 0, y: 0};
    const threats = roster.tactical_entries(cells, position);
    assert.equal(threats.length, 1);
    assert.equal(threats[0].name, "adder");
    assert.equal(threats[0].distance, 2);
    assert.equal(threats[0].tile, 22);
    assert.match(threats[0].meta, /tough .* Lightly wounded/);

    const items = roster.tactical_entries(cells.slice(0, -1), position);
    assert.equal(items.length, 1);
    assert.deepEqual({...items[0]}, {kind: "item", name: "murky potion",
        distance: 3, meta: "\u00d72", tiles: [17]});
    assert.equal(roster.tactical_entries(cells.slice(0, 5), position).length, 0);
});

test("tactical panel yields to the minimap minimum and footer", () => {
    const fits = load("monster_list").tactical_fits;
    assert.equal(fits(139, 500, 600), false);
    assert.equal(fits(140, 610, 600), false);
    assert.equal(fits(140, 600, 600), true);
});

test("minimap centers square pixels and maps pointer positions after each resize", () => {
    const {fit_geometry, map_point} = load("minimap");
    for (const [w, h, limit] of [[302, 182, 0], [192, 122, 2], [63, 34, 0]]) {
        const fit = fit_geometry(w, h, 80, 70, limit);
        assert.equal(fit.cell, w === 63 ? 1 : w === 192 ? 1 : 2);
        assert.ok(fit.width <= w && fit.height <= h);
        assert.ok(Math.abs(fit.width / fit.height - 80 / 70) < 1e-10);
        const rect = {left: 200 + fit.left, top: 30 + fit.top,
                      width: fit.width, height: fit.height};
        const square = fit.cell * fit.scale;
        const point = map_point(rect.left + 17.5 * square, rect.top + 13.5 * square,
            rect, 80 * fit.cell, 70 * fit.cell, -12, -5, fit.cell,
            4 * fit.cell, 3 * fit.cell);
        assert.deepEqual({...point}, {x: 1, y: 5});
    }
});

function chronicle()
{
    const nodes = new Map();
    const rows = [];
    const handlers = {};
    const listeners = new Map();
    const document = {createDocumentFragment: () => ({})};

    class Element
    {
        constructor()
        {
            this[0] = this;
            this.length = 1;
            this.children = [];
            this.props = {};
            this.value = "";
        }
        off() { return this; }
        on(event, selector, handler) {
            listeners.set(handler ? selector : event, handler ?? selector);
            return this;
        }
        text(value) {
            if (value === undefined)
                return this.value + this.children.map(child => child.text()).join("");
            this.value = value;
            return this;
        }
        html(prefix) { return this.append(prefix); }
        append(child) {
            this.children.push(typeof child === "string" ? new Element().text(child) : child);
            if (this === nodes.get("#messages"))
                rows.push(child);
            return this;
        }
        appendTo(parent) { parent.append(this); return this; }
        prop(key, value) { this.props[key] = value; return this; }
        attr(key, value) { return this.prop(key, value); }
        addClass(cls) { this.props[cls] = true; return this; }
        toggleClass(cls, state) { this.props[cls] = state; return this; }
        hasClass(cls) { return !!this.props[cls]; }
        toggle() { return this; }
        hide() { return this; }
        prepend() { return this; }
        trigger() { return this; }
        find(selector) {
            return collection(this.children.filter(child => child.hasClass(selector.slice(1))));
        }
    }

    function collection(elements) {
        return {
            length: elements.length,
            each(fn) { elements.forEach(element => fn.call(element)); },
            last() { return elements.at(-1); },
            filter() { return elements.filter(element => !element.props.hidden); },
            find: () => collection([]),
            remove() { elements.forEach(element => { element.value = ""; }); },
            text(value) { elements.forEach(element => element.text(value)); return this; },
            addClass(cls) { elements.forEach(element => element.addClass(cls)); return this; },
            attr(key, value) { elements.forEach(element => element.attr(key, value)); return this; }
        };
    }

    function $(selector) {
        if (selector instanceof Element)
            return selector;
        if (selector === "#messages .game_message")
            return collection(rows);
        if (selector === "#text_cursor")
            return collection([]);
        if (typeof selector === "string" && selector.startsWith("<")) {
            const node = new Element();
            if (selector.includes("chronicle-repeat-badge"))
                node.addClass("chronicle-repeat-badge");
            return node;
        }
        if (!nodes.has(selector))
            nodes.set(selector, new Element());
        return nodes.get(selector);
    }
    $.data = (element, key, value) => value === undefined
        ? element.props[key] : (element.props[key] = value);

    const messages = load("messages", {
        jquery: $, comm: {register_handlers: entries => Object.assign(handlers, entries)},
        client: {is_watching: () => true},
        "./util": {formatted_string_to_html: raw => raw.replace(/<[^>]+>/g, "")}
    }, {document});
    listeners.get("game_init.messages")();
    Object.assign($("#messages_container"), {scrollHeight: 100, clientHeight: 100, scrollTop: 0});
    return {messages, rows, receive: handlers.msgs, toggle: listeners.get("#chronicle_toggle")};
}

test("Chronicle collapses only adjacent equivalent rows and expands the originals", () => {
    const {messages, rows, receive, toggle} = chronicle();
    const a = {turn: 4, channel: 0, text: "<red>You hit the adder.</red>"};
    receive({messages: [a, {...a}, {...a, channel: 17}, a,
        {...a, turn: 5}, {...a, turn: 5, source: "other"}]});
    assert.deepEqual(rows.map(row => row.props.hidden), [false, true, false, false, false, false]);
    const badge = rows[0].children.find(node => node.hasClass("chronicle-repeat-badge"));
    assert.equal(badge.text(), "\u00d72");
    assert.equal(badge.props["aria-label"], "Repeated 2 times");
    assert.equal(rows[0].props["chronicle-ch-combat"], true);
    messages.new_command(true);
    assert.equal(rows.at(-1).children[0].text(), "");
    assert.equal(rows.at(-1).children[0].hasClass("turn_marker"), true);
    assert.equal(a.text, "<red>You hit the adder.</red>");
    toggle();
    assert.ok(rows.every(row => !row.props.hidden));
    assert.equal(rows[1].text(), "You hit the adder.");
    assert.equal(badge.text(), "");
});

test("Chronicle assigns alert, discovery, explore and god accents", () => {
    const {messages} = chronicle();
    for (const [id, line, accent] of [[5, "Danger!", "alert"], [21, "Floor loot.", "discovery"],
        [0, "You open the door.", "explore"], [3, "Trog is pleased.", "god"]]) {
        assert.equal(messages.semantic_channel(id, line), accent);
    }
});

test("quiver selects the item's tiles or the engine's spell and ability tile, with a real key", () => {
    const quiver = load("player").quiver_presentation;
    const item = {name: "poisoned dart", quantity: 4, slot: 8, tile: [42, 43]};
    const inv = {8: item};
    const ammo = quiver({inv, quiver_item: 8, quiver_available: true, quiver_key: "f"});
    assert.deepEqual(ammo.tiles, item.tile);
    assert.equal(ammo.guiTile, 0);
    assert.equal(ammo.key, "f");

    for (const [desc, tile] of [["Cast: Magic Dart", 401], ["Use: Recite", 402]]) {
        const slot = quiver({inv, quiver_item: -1, quiver_desc: desc,
            quiver_action_tile: tile, quiver_available: true, quiver_key: "F"});
        assert.equal(slot.tiles.length, 0);
        assert.equal(slot.guiTile, tile);
        assert.equal(slot.key, "F");
    }
    assert.equal(quiver({inv, quiver_item: -1}).key, "");
    assert.equal(quiver({inv, quiver_available: true, quiver_key: "[Q]"}).key, "");
    assert.equal(quiver({inv, quiver_available: false, quiver_key: "f"}).key, "");
});

test("action deck preserves bindings and marks the four groups", () => {
    const source = read("static/modern_ui.js");
    const primary = source.split("var PRIMARY_SLOTS = [")[1].split("];")[0];
    const keys = [...primary.matchAll(/key: "([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(keys, ["o", "Tab", "5", ".", ",", "f", "i", "e", "X", "x", "<", ">"]);
    assert.deepEqual([...primary.matchAll(/id: "(\w+)", groupStart: true/g)].map(match => match[1]),
        ["pickup", "map"]);
    assert.match(source, /elden-slot-divider/);
    assert.match(source, /append_divider\(\$primaryRow\);\s+\/\/ Compass/);
    for (const key of ["DIR", "MORE"])
        assert.ok(source.includes('keybinds.badge("' + key + '").addClass("elden-slot-key")'));
});
