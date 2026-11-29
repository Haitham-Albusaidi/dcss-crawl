"use strict";

const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { test } = require("node:test");
const { runInNewContext } = require("node:vm");

const read = name => readFileSync(join(__dirname, name), "utf8");
const modeIds = ["dcss-web-trunk", "seeded-web-trunk", "descent-web-trunk",
    "tut-web-trunk", "sprint-web-trunk"];
const buttonIds = ["btn_continue_game", "btn_new_game", "btn_game_modes", "btn_settings",
    "btn_help_controls", "btn_exit_launcher"];

let createLauncher;
runInNewContext(read("static/scripts/main_menu.js"), {
    define(factory) { createLauncher = factory(); }
});

function setup(chrome) {
    const browser = { chrome, document: { getElementById: id => nodes.get(id) } };
    const nodes = new Map();
    const cookies = {};
    let logoutCalls = 0;
    let modalOpen = false;
    let launches = [];
    let cards = [];
    const make = (id, properties = {}) => {
        const node = {
            id, ...properties,
            getAttribute(name) { return this[name]; },
            click() { this.onClick?.(); }
        };
        nodes.set(id, node);
        return node;
    };

    for (const id of buttonIds)
        make(id);
    for (const [button, panel] of [
        ["btn_new_game", "launcher_modes_panel"], ["btn_game_modes", "launcher_modes_panel"],
        ["btn_settings", "launcher_settings"], ["btn_help_controls", "launcher_help"]
    ]) {
        nodes.get(button)["aria-controls"] = panel;
        make(panel, { hidden: true });
    }
    for (const id of ["launcher_modes_title", "launcher_settings_title", "launcher_help_title",
        "launcher_new_game_notice", "launcher_edit_rc", "launcher_no_compression",
        "launcher_character_name", "launcher_character_details", "launcher_character_mode",
        "play_now", "username"]) {
        make(id);
    }
    nodes.get("username").tag = "input";

    function links(selector) {
        const result = cards.flatMap(card => {
            if (selector === ".edit_rc_link")
                return card.rc ? [card.rc] : [];
            if (selector.startsWith("a[id"))
                return card.link ? [card.link] : [];
            return [selector.includes(":not") ? card.link || card.rc : card.rc].filter(Boolean);
        });
        return result;
    }

    function collection(items) {
        return {
            length: items.length,
            prop(name, value) { items.forEach(node => { node[name] = value; }); return this; },
            attr(name, value) { return this.prop(name, value); },
            text(value) { return this.prop("text", value); },
            click(handler) { return this.prop("onClick", handler); },
            change(handler) { return this.prop("onChange", handler); },
            each(handler) { items.forEach(node => handler.call(node)); },
            has(node) { return collection(node?.card ? items : []); },
            index(node) { return items.indexOf(node); },
            eq(index) { return collection(items.slice(index, index + 1)); },
            first() { return this.eq(0); },
            filter(selector) {
                assert.equal(selector, ":visible");
                return collection(items.filter(node => !node.hidden && (!node.card
                    || (!node.card.hidden && !nodes.get("launcher_modes_panel").hidden))));
            },
            is() { return ["input", "textarea", "select"].includes(items[0]?.tag); },
            focus() { if (items.length) browser.document.activeElement = items[0]; },
            find(selector) {
                if (selector.startsWith(".launcher-btn"))
                    return collection([...buttonIds.map(id => nodes.get(id)), ...links(selector)]);
                return collection(links(selector));
            },
            html(content) {
                // Render a fixture for the set_game_links message. The template
                // and the client protocol integration are checked separately.
                for (const card of cards) {
                    nodes.delete(card.link?.id);
                    nodes.delete(card.rc?.id);
                }
                cards = content.map(({ id, available, signedIn }) => {
                    const card = make(id, { "data-game-id": id });
                    if (available)
                        card.link = make("play-" + id, { card, onClick: () => launches.push(id) });
                    if (signedIn)
                        card.rc = make("rc-" + id, { card });
                    return card;
                });
            }
        };
    }

    function $(selector) {
        if (typeof selector !== "string")
            return collection(selector ? [selector] : []);
        if (selector.startsWith("#register"))
            return collection(modalOpen ? [{}] : []);
        if (selector === "#play_now .launcher-mode-card")
            return collection(cards);
        if (selector === "#launcher_shell")
            return collection([{}]);
        return collection(selector.split(", ").map(id => nodes.get(id.slice(1))).filter(Boolean));
    }

    $.cookie = function (key, value) {
        if (arguments.length === 1)
            return cookies[key];
        cookies[key] = value;
    };
    const launcher = createLauncher($, browser, () => { logoutCalls++; });
    launcher.bind();

    return {
        launcher, nodes, cookies, launches,
        active: () => browser.document.activeElement?.id,
        logoutCalls: () => logoutCalls,
        click: id => nodes.get(id).click(),
        showModal: () => { modalOpen = true; },
        key(which) {
            let prevented = false;
            launcher.handleKeydown({
                which, isDefaultPrevented: () => prevented,
                preventDefault: () => { prevented = true; }
            });
            return prevented;
        },
        modes({ signedIn = false, saveDetails = {}, blocked = [], pending = [] } = {}) {
            const games = modeIds.map(id => ({
                id, name: id, available: !blocked.includes(id),
                save_status: saveDetails[id] ? "[saved]" : pending.includes(id) ? null : ""
            }));
            launcher.setGameLinks({
                games, save_details: saveDetails, content: games.map(game => ({ ...game, signedIn }))
            });
        }
    };
}

test("guest menu lists the five modes and sends account settings to login", () => {
    const ui = setup();
    ui.modes();
    assert.equal(ui.nodes.get("btn_continue_game").hidden, true);
    assert.equal(ui.nodes.get("launcher_character_name").text, "Begin a New Adventure");
    ui.click("btn_game_modes");
    for (const id of modeIds) {
        assert.equal(ui.nodes.get(id).hidden, false);
        ui.click("play-" + id);
    }
    assert.deepEqual(ui.launches, modeIds);
    ui.click("btn_settings");
    ui.click("launcher_edit_rc");
    assert.equal(ui.active(), "username");
    ui.click("btn_exit_launcher");
    assert.equal(ui.active(), "username");
    assert.equal(ui.logoutCalls(), 0);
});

test("signed-in newcomer sees New Game without a Continue action", () => {
    const ui = setup();
    ui.launcher.setSignedIn(true);
    ui.modes({ signedIn: true });
    ui.click("btn_new_game");
    assert.equal(ui.active(), "play-dcss-web-trunk");
    assert.equal(ui.nodes.get("btn_continue_game").hidden, true);
    assert.equal(ui.nodes.get("launcher_character_name").text, "Begin a New Adventure");
    ui.click(ui.active());
    assert.deepEqual(ui.launches, ["dcss-web-trunk"]);
});

test("Continue uses the first available loadable save and New Game excludes occupied slots", () => {
    const ui = setup();
    ui.launcher.setSignedIn(true);
    ui.modes({
        signedIn: true, blocked: ["seeded-web-trunk"], pending: ["descent-web-trunk"],
        saveDetails: {
            "dcss-web-trunk": { loadable: false, name: "Busy" },
            "seeded-web-trunk": { loadable: true, name: "Unavailable" },
            "tut-web-trunk": {
                loadable: true, name: "Iris", short_desc: "Iris, a level 4 Human Fighter", place: "D:3"
            }
        }
    });
    assert.equal(ui.nodes.get("btn_continue_game").hidden, false);
    assert.equal(ui.nodes.get("launcher_character_name").text, "Iris");
    assert.match(ui.nodes.get("launcher_character_details").text, /level 4 Human Fighter.*D:3/);
    ui.click("btn_continue_game");
    assert.deepEqual(ui.launches, ["tut-web-trunk"]);
    ui.click("btn_new_game");
    assert.equal(ui.active(), "play-sprint-web-trunk");
    assert.equal(ui.nodes.get("tut-web-trunk").hidden, true);
    assert.equal(ui.nodes.get("descent-web-trunk").hidden, true);
    ui.click("btn_exit_launcher");
    assert.equal(ui.logoutCalls(), 1);
    ui.launcher.setSignedIn(false);
    assert.equal(ui.nodes.get("btn_continue_game").hidden, true);
    assert.equal(ui.nodes.get("launcher_character_name").text, "Begin a New Adventure");
});

test("arrows move focus through actions and mode links, Escape closes panels, and input/modal guards apply", () => {
    const ui = setup();
    ui.modes();
    assert.equal(ui.key(40), true);
    assert.equal(ui.active(), "btn_new_game");
    assert.equal(ui.key(39), true);
    assert.equal(ui.active(), "btn_game_modes");
    ui.click(ui.active());
    assert.equal(ui.active(), "play-dcss-web-trunk");
    assert.equal(ui.key(40), true);
    assert.equal(ui.active(), "play-seeded-web-trunk");
    assert.equal(ui.key(37), true);
    assert.equal(ui.active(), "play-dcss-web-trunk");
    assert.equal(ui.key(13), false); // Enter uses the focused link's native action.
    assert.equal(ui.key(27), true);
    assert.equal(ui.active(), "btn_game_modes");
    assert.equal(ui.nodes.get("launcher_modes_panel").hidden, true);
    ui.click("btn_exit_launcher");
    assert.equal(ui.key(38), false);
    assert.equal(ui.active(), "username");
    ui.click("btn_game_modes");
    ui.showModal();
    assert.equal(ui.key(38), false);
    assert.equal(ui.key(27), false);
    assert.equal(ui.nodes.get("launcher_modes_panel").hidden, false);
});

test("settings exposes the real compression preference and the per-mode rc links", () => {
    const ui = setup();
    ui.launcher.setSignedIn(true);
    ui.modes({ signedIn: true });
    ui.click("btn_settings");
    assert.equal(ui.active(), "launcher_settings_title");
    const compression = ui.nodes.get("launcher_no_compression");
    compression.checked = true;
    compression.onChange();
    assert.equal(ui.cookies["no-compression"], "1");
    compression.checked = false;
    compression.onChange();
    assert.equal(ui.cookies["no-compression"], null);
    ui.click("launcher_edit_rc");
    assert.equal(ui.active(), "rc-dcss-web-trunk");
    assert.equal(ui.key(40), true);
    assert.equal(ui.active(), "rc-seeded-web-trunk");
    ui.click("btn_help_controls");
    assert.equal(ui.active(), "launcher_help_title");
});

test("exit detects a callable WebView2 bridge and retains the browser logout fallback", () => {
    const frames = [];
    const bridge = { postMessage(frame) { assert.equal(this, bridge); frames.push(frame.type); } };
    const desktop = setup({ webview: bridge });
    assert.equal(desktop.nodes.get("btn_exit_launcher").text, "Exit Launcher");
    desktop.click("btn_exit_launcher");
    assert.deepEqual(frames, ["exit"]);
    const browser = setup({ webview: { postMessage: true } });
    browser.launcher.setSignedIn(true);
    browser.click("btn_exit_launcher");
    assert.equal(browser.logoutCalls(), 1);
});

test("templates preserve account controls and the mode launch and rc protocol hooks", () => {
    const template = read("templates/client.html");
    for (const id of ["lobby", "login", "login_form", "login_message", "username", "password",
        "reg_link", "forgot_link", "chem_link", "chpw_link", "logout_link", "register",
        "change_password", "change_email", "forgot", "reset_pw", "rc_edit", "exit_game",
        "admin_panel", "play_now", "player_list", "banner", "account_restricted", "floating_ok_message"]) {
        assert.ok(template.includes('id="' + id + '"'), id);
    }
    const modes = read("templates/game_links.html");
    for (const id of modeIds)
        assert.ok(modes.includes('"' + id + '"'), id);
    assert.match(modes, /id="play-{{ id }}" href="#play-{{ id }}"/);
    assert.match(modes, /class="edit_rc_link" data-game_id="{{ id }}"/);
    const client = read("static/scripts/client.js");
    for (const [id, handler] of [
        ["reg_link", "start_register"], ["forgot_link", "start_forgot_password"],
        ["chem_link", "ask_change_email"], ["chpw_link", "ask_change_password"],
        ["logout_link", "logout"]
    ]) {
        assert.ok(client.includes('$("#' + id + '").bind("click", ' + handler + ')'), id);
    }
    assert.match(client, /launcher\.setGameLinks\(data\)[\s\S]*?edit_rc\(id\)/);
    assert.match(client, /send_message\("get_rc", \{ game_id: id \}\)/);
});
