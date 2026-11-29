define(function () {
    "use strict";

    return function createLauncher($, browser, logout) {
        var signedIn = false;
        var games = [];
        var saves = {};
        var continueId;
        var panelTrigger = null;
        var modeView = "all";

        var modals = "#register, #change_password, #change_email, #rc_edit, "
            + "#forgot, #reset_pw, #prompt, .floating_dialog";
        var actions = ".launcher-btn, .launcher-mode-card a[id^='play-'], "
            + ".launcher-mode-card:not(:has(a[id^='play-'])) .edit_rc_link";

        function hostBridge() {
            var bridge = browser.chrome && browser.chrome.webview;
            return bridge && typeof bridge.postMessage === "function" ? bridge : null;
        }

        function playLink(id) {
            return browser.document.getElementById("play-" + id);
        }

        function updateModes() {
            $("#launcher_modes_title").text(
                { all: "Game Modes", new: "New Game", rc: "Edit .rc by Mode" }[modeView]);
            var visible = 0;
            $("#play_now .launcher-mode-card").each(function () {
                var id = this.getAttribute("data-game-id");
                var mode = games.find(function (entry) { return entry.id === id; });
                var show = modeView !== "new" || !signedIn
                    || (mode && mode.available && mode.save_status === "")
                    || (!games.length && !$(this).find(".launcher-save-badge").length);
                this.hidden = !show;
                if (show)
                    visible++;
            });
            $("#launcher_new_game_notice").prop("hidden", modeView !== "new" || visible > 0);
        }

        function update() {
            var mode = signedIn && games.find(function (game) {
                return game.available && saves[game.id] && saves[game.id].loadable === true
                    && playLink(game.id);
            });
            continueId = mode ? mode.id : null;
            var save = mode ? saves[mode.id] : {};
            var identity = [save.species, save.background].filter(Boolean).join(" ");
            var level = save.xl == null ? "" : "XL " + save.xl;
            var details = save.short_desc || save.really_short_desc
                || [level, identity].filter(Boolean).join(" ");
            if (save.location || save.place)
                details = [details, save.location || save.place].filter(Boolean).join(" · ");

            $("#btn_continue_game").prop("hidden", !mode);
            $("#launcher_character_name").text(mode ? save.title || save.name
                || save.really_short_desc || mode.name : "Begin a New Adventure");
            $("#launcher_character_details").text(details).prop("hidden", !details);
            $("#launcher_character_mode").text(mode ? mode.name : "").prop("hidden", !mode);
            $("#btn_exit_launcher").text(hostBridge() ? "Exit Launcher"
                : signedIn ? "Logout" : "Return to Login");
            $("#launcher_edit_rc").text(signedIn ? "Choose a mode to edit its .rc file"
                : "Log in to edit .rc files");
            updateModes();
        }

        function setSignedIn(value) {
            if (signedIn !== value) {
                games = [];
                saves = {};
            }
            signedIn = value;
            update();
        }

        function setGameLinks(data) {
            games = data.games || [];
            saves = data.save_details || {};
            var restoreFocus = $("#play_now").has(browser.document.activeElement).length;
            $("#play_now").html(data.content);
            update();
            if (restoreFocus)
                focusPanel();
        }

        function closePanel() {
            if (!panelTrigger)
                return false;
            $("#launcher_modes_panel, #launcher_settings, #launcher_help").prop("hidden", true);
            $(panelTrigger).attr("aria-expanded", "false").focus();
            panelTrigger = null;
            return true;
        }

        function focusPanel() {
            var selector = modeView === "rc" ? ".edit_rc_link" : "a[id^='play-']";
            var target = $("#launcher_modes_panel").find(selector).filter(":visible").first();
            (target.length ? target : $("#launcher_modes_title")).focus();
        }

        function openPanel(trigger, view, toggle) {
            if (panelTrigger === trigger && toggle) {
                closePanel();
                return;
            }
            closePanel();
            panelTrigger = trigger;
            var id = trigger.getAttribute("aria-controls");
            $(trigger).attr("aria-expanded", "true");
            $("#" + id).prop("hidden", false);
            if (id === "launcher_modes_panel") {
                modeView = view;
                updateModes();
                focusPanel();
            } else {
                $("#" + id + "_title").focus();
            }
        }

        function exit() {
            var bridge = hostBridge();
            if (bridge)
                bridge.postMessage({ type: "exit" });
            else if (signedIn)
                logout();
            else {
                closePanel();
                $("#username").focus();
            }
        }

        function bind() {
            $("#btn_new_game").click(function () { openPanel(this, "new", true); });
            $("#btn_game_modes").click(function () { openPanel(this, "all", true); });
            $("#btn_settings, #btn_help_controls").click(function () { openPanel(this, null, true); });
            $("#btn_continue_game").click(function () {
                var link = continueId && playLink(continueId);
                if (link)
                    link.click();
            });
            $("#btn_exit_launcher").click(exit);
            $("#launcher_edit_rc").click(function () {
                if (signedIn)
                    openPanel(browser.document.getElementById("btn_game_modes"), "rc", false);
                else
                    $("#username").focus();
            });
            $("#launcher_no_compression").prop("checked", !!$.cookie("no-compression"))
                .change(function () {
                    $.cookie("no-compression", this.checked ? "1" : null,
                        { expires: 365, path: "/" });
                });
            update();
        }

        function handleKeydown(event) {
            var active = browser.document.activeElement;
            if (event.isDefaultPrevented() || event.altKey || event.ctrlKey
                    || event.metaKey || event.shiftKey
                    || $(active).is("input, textarea, select, [contenteditable]")
                    || $(modals).filter(":visible").length)
                return;

            if (event.which === 27) {
                if (closePanel())
                    event.preventDefault();
                return;
            }

            // Buttons and links already activate on Enter. Leave the native
            // behavior intact, including when Tab reached an account control.
            if (event.which < 37 || event.which > 40)
                return;
            var selector = modeView === "rc" && panelTrigger
                && panelTrigger.id === "btn_game_modes"
                ? ".launcher-btn, .launcher-mode-card .edit_rc_link" : actions;
            var targets = $("#launcher_shell").find(selector).filter(":visible");
            if (!targets.length)
                return;
            var index = targets.index(active);
            var step = event.which === 37 || event.which === 38 ? -1 : 1;
            var next = index < 0 ? (step > 0 ? 0 : targets.length - 1)
                : (index + step + targets.length) % targets.length;
            targets.eq(next).focus();
            event.preventDefault();
        }

        return {
            bind: bind,
            setSignedIn: setSignedIn,
            setGameLinks: setGameLinks,
            handleKeydown: handleKeydown
        };
    };
});
