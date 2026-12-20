/* ============================================================
   MULTIVERSE BATTLE — AUTO CLICKER
   Four independent screen points with individual click intervals.
   Purchase: 75,000 stars. Runtime state is never auto-started.
   ============================================================ */
(function () {
    "use strict";
    if (window.__mbAutoClickerLoaded) return;
    window.__mbAutoClickerLoaded = true;

    var COST = 75000;
    var BOSS_FARM_COST = 1000000;
    var MAX_POINTS = 4;
    var MIN_INTERVAL_MS = 1;
    var MAX_INTERVAL_MS = 600000;
    var running = false;
    var panelOpen = false;
    var panel = null;
    var launcher = null;
    var markerLayer = null;
    var captureOverlay = null;
    var timers = Object.create(null);
    var capturePointId = null;
    var markerGestureActive = false;
    var pointEditor = null;
    var bossFallbackInProgress = false;
    var lastHandledBossWave = null;
    var bossFallbackTimer = null;
    var bossCandidateWave = null;
    var bossCandidateSince = 0;

    function getSlotData() {
        try {
            if (typeof slotData !== "undefined" && slotData && typeof slotData === "object") return slotData;
        } catch (e) {}
        return null;
    }

    function clampNumber(value, min, max, fallback) {
        var number = Number(value);
        if (!Number.isFinite(number)) return fallback;
        return Math.max(min, Math.min(max, number));
    }

    function notify(message, color) {
        try {
            if (!document.body) return;
            var host = document.getElementById("mbAutoClickerNotices");
            if (!host) {
                host = document.createElement("div");
                host.id = "mbAutoClickerNotices";
                host.style.cssText = [
                    "position:fixed",
                    "top:max(12px,env(safe-area-inset-top))",
                    "left:50%",
                    "transform:translateX(-50%)",
                    "z-index:100700",
                    "display:flex",
                    "flex-direction:column",
                    "align-items:center",
                    "gap:6px",
                    "width:min(420px,calc(100vw - 24px))",
                    "pointer-events:none"
                ].join(";");
                document.body.appendChild(host);
            }
            var notice = document.createElement("div");
            notice.textContent = String(message == null ? "" : message);
            notice.style.cssText = [
                "box-sizing:border-box",
                "max-width:100%",
                "padding:10px 15px",
                "border:1px solid " + (color || "#8deaff"),
                "border-radius:11px",
                "background:rgba(7,15,29,.96)",
                "color:" + (color || "#ffffff"),
                "font:800 12px Arial,sans-serif",
                "text-align:center",
                "box-shadow:0 6px 22px rgba(0,0,0,.42)",
                "opacity:0",
                "transform:translateY(-8px)",
                "transition:opacity .16s ease,transform .16s ease"
            ].join(";");
            host.appendChild(notice);
            while (host.children.length > 4) host.removeChild(host.firstElementChild);
            window.requestAnimationFrame(function () {
                notice.style.opacity = "1";
                notice.style.transform = "translateY(0)";
            });
            window.setTimeout(function () {
                notice.style.opacity = "0";
                notice.style.transform = "translateY(-8px)";
                window.setTimeout(function () {
                    if (notice.parentNode) notice.parentNode.removeChild(notice);
                    if (host && !host.children.length && host.parentNode) host.parentNode.removeChild(host);
                }, 220);
            }, 2400);
        } catch (error) {
            console.warn("[AUTO CLICKER] Не удалось показать уведомление:", error);
        }
    }

    function getTargetMeta(target) {
        if (target === "attack") return { selector: "#clickArea", label: "💥 Удар" };
        if (target === "rest") return { selector: "#restBtn", label: "💤 Отдых" };
        return null;
    }

    function getTargetElement(point) {
        var meta = point && getTargetMeta(point.target);
        if (!meta) return null;
        var element = document.querySelector(meta.selector);
        if (!element) return null;
        var rect = element.getBoundingClientRect();
        var style = window.getComputedStyle ? window.getComputedStyle(element) : null;
        if (!rect || rect.width <= 0 || rect.height <= 0 ||
            (style && (style.display === "none" || style.visibility === "hidden"))) return null;
        return element;
    }

    function isPointReady(point) {
        return !!(point && point.enabled &&
            (getTargetMeta(point.target) || (point.x !== null && point.y !== null)));
    }

    function ensureConfig() {
        var owner = getSlotData();
        if (!owner) return { unlocked: false, points: [] };
        var config = owner.autoClicker;
        if (!config || typeof config !== "object" || Array.isArray(config)) {
            config = { unlocked: false, points: [] };
            owner.autoClicker = config;
        }
        config.unlocked = config.unlocked === true;
        config.closed = config.closed === true;
        config.markersHidden = config.markersHidden === true;
        config.bossFarmUnlocked = config.bossFarmUnlocked === true;
        config.activePreset = typeof config.activePreset === "string" ? config.activePreset : "";
        if (!Array.isArray(config.points)) config.points = [];

        // Normalize point objects IN PLACE. Do not map to fresh objects here:
        // the UI edits these object references, and cloning on every read used
        // to discard the user's interval/unit/coordinate changes on save.
        if (config.points.length > MAX_POINTS) config.points.splice(MAX_POINTS);
        for (var index = 0; index < config.points.length; index++) {
            var point = config.points[index];
            if (!point || typeof point !== "object" || Array.isArray(point)) {
                point = {};
                config.points[index] = point;
            }
            point.id = String(point.id || ("point-" + (index + 1)));
            var hasX = point.x !== null && point.x !== undefined && point.x !== "";
            var hasY = point.y !== null && point.y !== undefined && point.y !== "";
            point.x = hasX && Number.isFinite(Number(point.x)) ? clampNumber(point.x, 0, 100, null) : null;
            point.y = hasY && Number.isFinite(Number(point.y)) ? clampNumber(point.y, 0, 100, null) : null;
            point.intervalMs = Math.round(clampNumber(point.intervalMs, MIN_INTERVAL_MS, MAX_INTERVAL_MS, 1000));
            if (point.unit !== "s" && point.unit !== "ms") {
                point.unit = point.intervalMs >= 1000 && point.intervalMs % 1000 === 0 ? "s" : "ms";
            }
            if (!getTargetMeta(point.target)) point.target = null;
            if (point.target) {
                point.x = null;
                point.y = null;
            }
            point.enabled = point.enabled !== false;
        }
        return config;
    }

    function saveConfig() {
        var owner = getSlotData();
        if (!owner) return false;
        var config = ensureConfig();
        owner.autoClicker = config;
        try {
            if (typeof saveAll === "function") saveAll();
        } catch (error) {
            console.warn("[AUTO CLICKER] Не удалось сохранить настройки:", error);
            return false;
        }
        return true;
    }

    function findPoint(pointId) {
        var config = ensureConfig();
        if (!config || !Array.isArray(config.points)) return null;
        for (var index = 0; index < config.points.length; index++) {
            if (config.points[index] && config.points[index].id === pointId) {
                return config.points[index];
            }
        }
        return null;
    }

    function renderShopCard() {
        var content = document.getElementById("mbAutoClickerShopContent");
        if (!content) return;
        var owner = getSlotData();
        var config = ensureConfig();
        if (!owner) {
            content.innerHTML = '<div style="color:#aaa;font-size:12px;">Выбери слот сохранения, чтобы открыть магазин.</div>';
            return;
        }
        if (config.unlocked) {
            content.innerHTML =
                '<div style="font-size:13px;color:#b9c9dd;line-height:1.5;margin-bottom:10px;">' +
                    (config.closed
                        ? 'Авто-кликер полностью закрыт. Точки и настройки сохранены.'
                        : 'Авто-кликер открыт. Можно настроить до 4 точек касания и отдельный интервал для каждой.') +
                '</div>' +
                '<button type="button" class="btn btn-primary" style="width:100%;padding:11px;margin-bottom:7px;" onclick="window.MBAutoClickerOpen()">🖱️ Открыть авто-кликер</button>' +
                (config.closed ? '' :
                    '<button type="button" style="width:100%;padding:9px;border:1px solid #d97888;border-radius:9px;background:#552b3b;color:#fff;font-weight:900;" onclick="window.MBAutoClickerCloseCompletely()">✕ Полностью закрыть авто-кликер</button>');
            return;
        }
        var canBuy = (typeof mode !== "undefined" && mode === "moder") ||
            (typeof points !== "undefined" && Number(points) >= COST);
        content.innerHTML =
            '<div style="font-size:13px;color:#b9c9dd;line-height:1.5;margin-bottom:10px;">Создавай до четырёх независимых точек клика. Для каждой можно задать свой интервал в миллисекундах или секундах.</div>' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
            '<strong style="font-size:18px;color:#ffd76b;">75 000 ⭐</strong>' +
            '<button type="button" class="btn btn-primary" style="padding:9px 16px;" onclick="window.MBAutoClickerPurchase()" ' + (canBuy ? "" : "disabled") + '>Купить</button>' +
            '</div>';
    }

    function purchase() {
        var owner = getSlotData();
        if (!owner || (typeof currentSlot !== "undefined" && currentSlot < 0)) {
            notify("Сначала выбери слот сохранения.", "#ffb58a");
            return;
        }
        var config = ensureConfig();
        if (config.unlocked) {
            openPanel();
            return;
        }
        var moderator = typeof mode !== "undefined" && mode === "moder";
        if (!moderator && (typeof points === "undefined" || Number(points) < COST)) {
            notify("Не хватает звёзд! Нужно 75 000 ⭐", "#ff7777");
            return;
        }
        if (!moderator) points -= COST;
        config.unlocked = true;
        config.points = [];
        saveConfig();
        try { if (typeof renderPoints === "function") renderPoints(); } catch (e) {}
        renderShopCard();
        syncVisibility();
        if (typeof sfxUIBuy === "function") {
            try { sfxUIBuy(); } catch (e) {}
        }
        notify("🖱️ Авто-кликер куплен за 75 000 ⭐!", "#8dffc2");
        openPanel();
    }

    function makeButton(text, css, callback) {
        var button = document.createElement("button");
        button.type = "button";
        button.textContent = text;
        button.style.cssText = css || "";
        button.addEventListener("click", callback);
        return button;
    }

    function ensurePanel() {
        if (panel) return;
        panel = document.createElement("section");
        panel.id = "mbAutoClickerPanel";
        panel.setAttribute("aria-label", "Настройки авто-кликера");
        if (!document.getElementById("mbAutoClickerCompactStyle")) {
            var compactStyle = document.createElement("style");
            compactStyle.id = "mbAutoClickerCompactStyle";
            compactStyle.textContent = [
                "@media (max-width:600px), (pointer:coarse) {",
                "#mbAutoClickerPanel{width:min(268px,calc(100vw - 14px))!important;max-height:min(44dvh,320px)!important;max-height:min(44vh,320px)!important;padding:7px!important;right:max(7px,env(safe-area-inset-right))!important;bottom:max(58px,calc(env(safe-area-inset-bottom) + 54px))!important;border-radius:10px!important;}",
                "#mbAutoClickerPanel>div:first-child{margin-bottom:4px!important;}",
                "#mbAutoClickerPanel>div:first-child strong{font-size:12px!important;}",
                "#mbAutoClickerPanel .mbac-help,#mbAutoClickerPanel .mbac-instructions,#mbAutoClickerPanel .mbac-footnote{display:none!important;}",
                "#mbAutoClickerPanel #mbAutoClickerPresets{gap:4px!important;margin-bottom:5px!important;}",
                "#mbAutoClickerPanel #mbAutoClickerPresets button{padding:5px 4px!important;font-size:10px!important;line-height:1.12!important;}",
                "#mbAutoClickerPanel #mbAutoClickerPresets small{font-size:8px!important;margin-top:2px!important;}",
                "#mbAutoClickerPanel #mbAutoClickerStatus{padding:5px 7px!important;margin-bottom:5px!important;font-size:10px!important;}",
                "#mbAutoClickerPanel #mbAutoClickerPoints{padding:4px 6px!important;font-size:9px!important;}",
                "#mbAutoClickerPanel #mbAutoClickerToggleMarkers{margin-top:4px!important;padding:5px!important;font-size:10px!important;}",
                "#mbAutoClickerPanel #mbAutoClickerAddPoint{margin-top:5px!important;padding:6px!important;font-size:10px!important;}",
                "#mbAutoClickerPanel>div:last-of-type{gap:5px!important;margin-top:6px!important;}",
                "#mbAutoClickerPanel #mbAutoClickerStart,#mbAutoClickerPanel #mbAutoClickerStop{padding:6px!important;font-size:10px!important;}",
                "#mbAutoClickerMarkers .mbac-point-marker{width:21px!important;height:21px!important;font-size:10px!important;border-width:1.5px!important;}",
                "}"
            ].join("");
            document.head.appendChild(compactStyle);
        }
        panel.style.cssText = [
            "position:fixed",
            "z-index:100110",
            "right:max(8px,env(safe-area-inset-right))",
            "bottom:max(66px,calc(env(safe-area-inset-bottom) + 58px))",
            "width:min(330px,calc(100vw - 12px))",
            "max-height:min(58vh,470px)",
            "overflow-y:auto",
            "box-sizing:border-box",
            "padding:9px",
            "border:1px solid rgba(112,205,255,.55)",
            "border-radius:12px",
            "background:linear-gradient(145deg,rgba(8,17,34,.98),rgba(28,16,44,.98))",
            "box-shadow:0 12px 38px rgba(0,0,0,.72)",
            "color:#fff",
            "font:11px Arial,sans-serif",
            "display:none"
        ].join(";");
        panel.innerHTML =
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:7px;">' +
              '<strong style="font-size:15px;color:#9ceaff;">🖱️ АВТО-КЛИКЕР</strong>' +
              '<button type="button" id="mbAutoClickerClose" aria-label="Закрыть" style="border:0;background:#56384e;color:#fff;border-radius:8px;padding:5px 10px;font-size:17px;">×</button>' +
            '</div>' +
            '<div class="mbac-help" style="font-size:11px;color:#bfc9dc;line-height:1.45;margin-bottom:7px;">Выбери шаблон или добавь точку. Настраивай точки прямо на экране.</div>' +
            '<div id="mbAutoClickerPresets" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin-bottom:7px;">' +
              '<button type="button" id="mbAutoClickerPresetBase" style="padding:7px 4px;border:1px solid #65bfe7;border-radius:8px;background:linear-gradient(100deg,#164c70,#253c6b);color:#fff;text-align:left;font-weight:900;">🧱 База <small style="display:block;margin-top:3px;color:#d0e7f7;font-weight:500;">Удар 1 мс · отдых 1 мс</small></button>' +
              '<button type="button" id="mbAutoClickerPresetEconomy" style="padding:7px 4px;border:1px solid #63c99b;border-radius:8px;background:linear-gradient(100deg,#15513e,#244c54);color:#fff;text-align:left;font-weight:900;">🌿 Эконом отдыха <small style="display:block;margin-top:3px;color:#d0f1df;font-weight:500;">Удар 110 мс · отдых 0,7 сек</small></button>' +
              '<button type="button" id="mbAutoClickerPresetRich" style="padding:7px 4px;border:1px solid #d5b66d;border-radius:8px;background:linear-gradient(100deg,#69501b,#59402e);color:#fff;text-align:left;font-weight:900;">💎 Богатый кликер <small style="display:block;margin-top:3px;color:#f5e8c5;font-weight:500;">Только удар · 1 мс</small></button>' +
              '<button type="button" id="mbAutoClickerPresetBossFarm" style="padding:7px 5px;border:1px solid #f0c45b;border-radius:8px;background:linear-gradient(110deg,#5b4212,#53305f);color:#fff;text-align:left;font-weight:900;">👑 Босс-фармер <small style="display:block;margin-top:3px;color:#f8e9ba;font-weight:500;">1 000 000 ⭐ · удар и отдых 1 мс</small></button>' +
            '</div>' +
            '<div class="mbac-instructions" style="font-size:11px;color:#bfc9dc;line-height:1.45;margin-bottom:9px;">Нажми на кружок — задать интервал. Зажми и потяни — переместить.</div>' +
            '<div id="mbAutoClickerStatus" style="padding:7px 9px;border-radius:8px;background:rgba(255,255,255,.06);color:#cde7f5;margin-bottom:9px;">Остановлен</div>' +
            '<div id="mbAutoClickerPoints" style="padding:7px 8px;border:1px solid rgba(135,180,220,.2);border-radius:8px;background:rgba(255,255,255,.035);color:#b9c9dd;font-size:10px;line-height:1.4;text-align:center;">Кружки точек появятся на игровом поле.</div>' +
            '<button type="button" id="mbAutoClickerToggleMarkers" style="width:100%;margin-top:7px;padding:7px;border:1px solid rgba(139,221,255,.45);border-radius:8px;background:rgba(35,91,125,.3);color:#c9efff;font-weight:800;">🙈 Скрыть точки</button>' +
            '<button type="button" id="mbAutoClickerAddPoint" style="width:100%;margin-top:9px;padding:9px;border:1px dashed rgba(139,221,255,.6);border-radius:9px;background:rgba(35,91,125,.22);color:#bcecff;font-weight:900;">＋ Добавить точку (0/4)</button>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:10px;">' +
              '<button type="button" id="mbAutoClickerStart" class="btn btn-primary" style="padding:8px;">▶ Запустить</button>' +
              '<button type="button" id="mbAutoClickerStop" style="padding:8px;border:1px solid #e77b89;border-radius:9px;background:#612c3c;color:#fff;font-weight:900;">■ Остановить</button>' +
            '</div>' +
            '<div class="mbac-footnote" style="font-size:10px;color:#8e9bb0;margin-top:8px;">Интервал: от 1 мс до 600 секунд. В браузере фактическая частота зависит от таймеров. Автозапуск после перезагрузки выключен.</div>';
        document.body.appendChild(panel);
        panel.querySelector("#mbAutoClickerClose").addEventListener("click", closePanel);
        panel.querySelector("#mbAutoClickerAddPoint").addEventListener("click", addPoint);
        panel.querySelector("#mbAutoClickerToggleMarkers").addEventListener("click", toggleMarkersVisibility);
        panel.querySelector("#mbAutoClickerStart").addEventListener("click", start);
        panel.querySelector("#mbAutoClickerStop").addEventListener("click", stop);
        panel.querySelector("#mbAutoClickerPresetBase").addEventListener("click", function () { applyPreset("base"); });
        panel.querySelector("#mbAutoClickerPresetEconomy").addEventListener("click", function () { applyPreset("economy"); });
        panel.querySelector("#mbAutoClickerPresetRich").addEventListener("click", function () { applyPreset("rich"); });
        panel.querySelector("#mbAutoClickerPresetBossFarm").addEventListener("click", chooseBossFarmPreset);
    }

    function ensureLauncher() {
        if (launcher) return;
        launcher = document.createElement("button");
        launcher.id = "mbAutoClickerLauncher";
        launcher.type = "button";
        launcher.textContent = "🖱️ Авто-кликер";
        launcher.style.cssText = [
            "position:fixed",
            "z-index:100100",
            "right:max(10px,env(safe-area-inset-right))",
            "bottom:max(12px,env(safe-area-inset-bottom))",
            "padding:10px 13px",
            "border:1px solid rgba(112,205,255,.7)",
            "border-radius:12px",
            "background:linear-gradient(135deg,#174d70,#293c78)",
            "box-shadow:0 4px 16px rgba(0,0,0,.45)",
            "color:#fff",
            "font:900 12px Arial,sans-serif",
            "display:none",
            "touch-action:manipulation"
        ].join(";");
        launcher.addEventListener("click", function () {
            if (panelOpen) closePanel();
            else openPanel();
        });
        document.body.appendChild(launcher);
    }

    function ensureMarkerLayer() {
        if (markerLayer) return;
        markerLayer = document.createElement("div");
        markerLayer.id = "mbAutoClickerMarkers";
        markerLayer.style.cssText = "position:fixed;inset:0;z-index:100090;pointer-events:none;display:none;";
        document.body.appendChild(markerLayer);
    }

    function isBattleFightTabActive() {
        var battleTab = document.getElementById("battleTab");
        var fightSubTab = document.getElementById("fightSubTab");
        var checkpointSubTab = document.getElementById("checkpointSubTab");
        var config = ensureConfig();
        var bossFarmMode = config.bossFarmUnlocked === true && config.activePreset === "bossfarm";
        var fightVisible = !!(fightSubTab && fightSubTab.classList.contains("active"));
        var checkpointVisible = !!(bossFarmMode && checkpointSubTab && checkpointSubTab.classList.contains("active"));
        return !!(battleTab && battleTab.classList.contains("active") && (fightVisible || checkpointVisible));
    }

    function isBossFightActive() {
        // Unique boss arenas cover the normal fight screen. Hide only the
        // controls/markers while the arena is visible; do not stop timers.
        var arenaOverlay = document.getElementById("arenaOverlay");
        if (arenaOverlay) {
            var display = window.getComputedStyle
                ? window.getComputedStyle(arenaOverlay).display
                : arenaOverlay.style.display;
            if (display && display !== "none") return true;
        }

        return !!(
            (typeof arenaActive !== "undefined" && arenaActive) ||
            (typeof livingStoneActive !== "undefined" && livingStoneActive) ||
            (typeof waystarActive !== "undefined" && waystarActive) ||
            (typeof rwbActive !== "undefined" && rwbActive) ||
            window.antiSpiralBossActive === true ||
            window.livingStoneSuperActive === true
        );
    }

    function closePointSettings() {
        if (pointEditor && pointEditor.parentNode) pointEditor.parentNode.removeChild(pointEditor);
        pointEditor = null;
        document.removeEventListener("keydown", handlePointEditorEscape);
    }

    function openPointSettings(pointId) {
        var point = findPoint(pointId);
        if (!point) return;
        closePointSettings();

        var config = ensureConfig();
        var pointNumber = config.points.indexOf(point) + 1;
        var overlay = document.createElement("div");
        overlay.id = "mbAutoClickerPointEditor";
        overlay.style.cssText = "position:fixed;inset:0;z-index:100250;display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;background:rgba(3,8,18,.66);backdrop-filter:blur(4px);";

        var card = document.createElement("div");
        card.style.cssText = "width:min(290px,calc(100vw - 28px));box-sizing:border-box;padding:13px;border:1px solid rgba(112,205,255,.65);border-radius:13px;background:linear-gradient(145deg,#09172b,#21152f);color:#fff;box-shadow:0 12px 38px #000b;font:12px Arial,sans-serif;";
        
        var heading = document.createElement("div");
        heading.textContent = "⚙️ ТОЧКА " + pointNumber;
        heading.style.cssText = "font-size:14px;font-weight:900;color:#a8e8ff;margin-bottom:7px;";
        var question = document.createElement("label");
        question.textContent = "Как часто нажимать?";
        question.style.cssText = "display:block;color:#d4deed;margin-bottom:8px;font-weight:700;";

        var controls = document.createElement("div");
        controls.style.cssText = "display:grid;grid-template-columns:minmax(0,1fr) 82px;gap:7px;";
        var value = document.createElement("input");
        value.type = "number";
        value.inputMode = "decimal";
        value.autocomplete = "off";
        value.style.cssText = "width:100%;min-width:0;box-sizing:border-box;padding:10px;border:1px solid rgba(255,255,255,.24);border-radius:9px;background:#0d1b30;color:#fff;font:800 16px Arial;text-align:center;";
        var unit = document.createElement("select");
        unit.innerHTML = '<option value="ms">мс</option><option value="s">секунд</option>';
        unit.style.cssText = "min-width:0;padding:8px 5px;border:1px solid rgba(255,255,255,.24);border-radius:9px;background:#17263d;color:#fff;font:700 12px Arial;";
        
        function syncInputLimits() {
            if (unit.value === "s") {
                value.min = "0.001";
                value.max = "600";
                value.step = "0.001";
            } else {
                value.min = "1";
                value.max = "600000";
                value.step = "1";
            }
        }
        var currentUnit = point.unit === "s" ? "s" : "ms";
        unit.value = currentUnit;
        value.value = currentUnit === "s"
            ? String(point.intervalMs / 1000)
            : String(point.intervalMs);
        syncInputLimits();
        unit.addEventListener("change", function () {
            // Convert using the previous unit before changing the display unit.
            var ms = currentUnit === "s" ? Number(value.value) * 1000 : Number(value.value);
            currentUnit = unit.value === "s" ? "s" : "ms";
            syncInputLimits();
            value.value = currentUnit === "s" ? String(ms / 1000) : String(ms);
        });

        controls.appendChild(value);
        controls.appendChild(unit);
        question.appendChild(controls);
        card.appendChild(heading);
        card.appendChild(question);

        var actions = document.createElement("div");
        actions.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:11px;";
        var cancel = makeButton("Отмена", "padding:9px 7px;border:1px solid rgba(255,255,255,.2);border-radius:8px;background:#26344a;color:#fff;font-weight:800;", closePointSettings);
        var save = makeButton("Сохранить", "padding:9px 7px;border:1px solid #65cba1;border-radius:8px;background:#176044;color:#fff;font-weight:900;", function () {
            var raw = Number(value.value);
            var milliseconds = unit.value === "s" ? raw * 1000 : raw;
            if (!Number.isFinite(milliseconds) || milliseconds <= 0) {
                value.focus();
                notify("Введи интервал больше нуля.", "#ffbb88");
                return;
            }
            point.intervalMs = Math.round(clampNumber(milliseconds, MIN_INTERVAL_MS, MAX_INTERVAL_MS, point.intervalMs));
            point.unit = unit.value;
            saveConfig();
            closePointSettings();
            if (running) startPoint(point.id);
            renderPanel();
            renderMarkers();
            notify("Интервал точки " + pointNumber + " сохранён.", "#8dffc2");
        });
        actions.appendChild(cancel);
        actions.appendChild(save);
        card.appendChild(actions);

        var remove = makeButton("Удалить точку", "width:100%;margin-top:7px;padding:8px;border:1px solid #a95f70;border-radius:8px;background:#512b3a;color:#fff;font-weight:800;", function () {
            stopPoint(point.id);
            config.points = config.points.filter(function (entry) { return entry.id !== point.id; });
            saveConfig();
            closePointSettings();
            renderPanel();
            renderMarkers();
            notify("Точка удалена.", "#ffbfaa");
        });
        card.appendChild(remove);
        overlay.appendChild(card);
        overlay.addEventListener("pointerdown", function (event) {
            if (event.target === overlay) closePointSettings();
        });
        document.addEventListener("keydown", handlePointEditorEscape);
        pointEditor = overlay;
        document.body.appendChild(overlay);
        window.setTimeout(function () {
            try { value.focus({ preventScroll: true }); value.select(); }
            catch (error) { value.focus(); }
        }, 30);
    }

    function handlePointEditorEscape(event) {
        if (event.key === "Escape" && pointEditor) {
            closePointSettings();
            document.removeEventListener("keydown", handlePointEditorEscape);
        }
    }

    function renderMarkers() {
        // syncVisibility refreshes markers periodically. Keep the active marker
        // attached throughout a pointer gesture so capture and drag stay stable.
        if (markerGestureActive) return;
        ensureMarkerLayer();
        markerLayer.textContent = "";
        var config = ensureConfig();
        // Points remain visible/editable on Battle > Fight even when the
        // settings panel is closed and the clicker is stopped.
        if (config.closed || config.markersHidden || isBossFightActive() || !isBattleFightTabActive() || !config.points.length) {
            markerLayer.style.display = "none";
            return;
        }
        markerLayer.style.display = "block";
        config.points.forEach(function (point, index) {
            var markerX = point.x;
            var markerY = point.y;
            var targetElement = getTargetElement(point);
            if (targetElement) {
                var rect = targetElement.getBoundingClientRect();
                markerX = (rect.left + rect.width / 2) / Math.max(1, window.innerWidth) * 100;
                markerY = (rect.top + rect.height / 2) / Math.max(1, window.innerHeight) * 100;
            } else if (point.target || markerX === null || markerY === null) {
                return;
            }
            var marker = document.createElement("div");
            marker.textContent = String(index + 1);
            marker.className = "mbac-point-marker";
            marker.style.cssText = [
                "position:absolute",
                "left:" + markerX + "%",
                "top:" + markerY + "%",
                "transform:translate(-50%,-50%)",
                "width:25px",
                "height:25px",
                "display:flex",
                "align-items:center",
                "justify-content:center",
                "box-sizing:border-box",
                "border:2px solid #fff",
                "border-radius:50%",
                "background:" + (running && point.enabled ? "rgba(35,190,130,.94)" : "rgba(45,133,190,.94)"),
                "box-shadow:0 0 0 3px rgba(60,200,255,.25),0 0 14px rgba(60,200,255,.55)",
                "color:#fff",
                "font:900 12px Arial",
                "pointer-events:auto",
                "touch-action:none",
                "user-select:none",
                "-webkit-user-select:none",
                "cursor:grab"
            ].join(";");

            // Tap once to edit this point's interval. Hold for 300 ms, then
            // drag to move the click location. A moved preset target becomes
            // a regular coordinate point at its new location.
            marker.addEventListener("pointerdown", function (event) {
                if (event.button !== undefined && event.button !== 0) return;
                event.preventDefault();
                event.stopPropagation();

                markerGestureActive = true;
                stopPoint(point.id);

                var pointerId = event.pointerId;
                var originX = event.clientX;
                var originY = event.clientY;
                var dragging = false;
                var finished = false;
                var moved = false;

                try { marker.setPointerCapture(pointerId); } catch (error) {}

                function beginDrag() {
                    if (dragging) return;
                    dragging = true;
                    // Convert automatic preset targets into free-position markers.
                    if (point.x === null || point.y === null) {
                        point.x = Math.round(clampNumber(markerX, 0, 100, 50) * 100) / 100;
                        point.y = Math.round(clampNumber(markerY, 0, 100, 50) * 100) / 100;
                    }
                    point.target = null;
                    marker.style.cursor = "grabbing";
                    marker.style.background = "rgba(230,160,55,.96)";
                }

                function cleanup() {
                    if (finished) return;
                    finished = true;
                    document.removeEventListener("pointermove", onMove);
                    document.removeEventListener("pointerup", onEnd);
                    document.removeEventListener("pointercancel", onEnd);
                    markerGestureActive = false;
                    marker.style.cursor = "grab";
                    if (running && point.enabled) startPoint(point.id);
                    renderMarkers();
                }

                function onMove(moveEvent) {
                    if (finished || moveEvent.pointerId !== pointerId) return;
                    var dx = moveEvent.clientX - originX;
                    var dy = moveEvent.clientY - originY;

                    // A real drag starts as soon as the user moves the held marker.
                    // This avoids relying on pointer events from a re-rendered node.
                    if (!dragging && Math.hypot(dx, dy) >= 7) beginDrag();
                    if (!dragging) return;

                    moved = true;
                    moveEvent.preventDefault();
                    point.x = Math.round(clampNumber(moveEvent.clientX / Math.max(1, window.innerWidth) * 100, 0, 100, 50) * 100) / 100;
                    point.y = Math.round(clampNumber(moveEvent.clientY / Math.max(1, window.innerHeight) * 100, 0, 100, 50) * 100) / 100;
                    marker.style.left = point.x + "%";
                    marker.style.top = point.y + "%";
                }

                function onEnd(endEvent) {
                    if (finished || endEvent.pointerId !== pointerId) return;
                    if (dragging) {
                        endEvent.preventDefault();
                        cleanup();
                        saveConfig();
                        renderPanel();
                        renderMarkers();
                        notify("Положение точки сохранено.", "#8dffc2");
                    } else {
                        cleanup();
                        openPointSettings(point.id);
                    }
                }

                // Listen on document, not on marker. Pointer capture usually routes
                // events to the marker, but document listeners also survive capture loss.
                document.addEventListener("pointermove", onMove, { passive: false });
                document.addEventListener("pointerup", onEnd);
                document.addEventListener("pointercancel", onEnd);
            });
            markerLayer.appendChild(marker);
        });
    }

    function updateStatus() {
        if (!panel) return;
        var config = ensureConfig();
        var ready = config.points.filter(isPointReady).length;
        var status = panel.querySelector("#mbAutoClickerStatus");
        if (status) {
            status.textContent = running
                ? "🟢 Работает · активных точек: " + ready
                : "⚪ Остановлен · настроено точек: " + config.points.length + "/4";
            status.style.color = running ? "#9dffd1" : "#cde7f5";
        }
        var add = panel.querySelector("#mbAutoClickerAddPoint");
        if (add) {
            add.disabled = config.points.length >= MAX_POINTS;
            add.textContent = "＋ Добавить точку (" + config.points.length + "/4)";
            add.style.opacity = add.disabled ? ".45" : "1";
        }
        var markerToggle = panel.querySelector("#mbAutoClickerToggleMarkers");
        if (markerToggle) markerToggle.textContent = config.markersHidden ? "👁 Показать точки" : "🙈 Скрыть точки";
        var bossFarmButton = panel.querySelector("#mbAutoClickerPresetBossFarm");
        if (bossFarmButton) {
            var bossFarmUnlocked = config.bossFarmUnlocked === true;
            var bossFarmModerator = typeof mode !== "undefined" && mode === "moder";
            var bossFarmCanBuy = typeof points !== "undefined" && Number(points) >= BOSS_FARM_COST;
            bossFarmButton.innerHTML = bossFarmUnlocked
                ? '👑 Босс-фармер <small style="display:block;margin-top:3px;color:#f8e9ba;font-weight:500;">Куплен · удар и отдых 1 мс</small>'
                : '👑 Босс-фармер <small style="display:block;margin-top:3px;color:#f8e9ba;font-weight:500;">1 000 000 ⭐ · удар и отдых 1 мс</small>';
            bossFarmButton.disabled = !bossFarmUnlocked && !bossFarmModerator && !bossFarmCanBuy;
            bossFarmButton.style.opacity = bossFarmButton.disabled ? ".48" : "1";
        }
        var startButton = panel.querySelector("#mbAutoClickerStart");
        var stopButton = panel.querySelector("#mbAutoClickerStop");
        if (startButton) startButton.disabled = running || ready === 0;
        if (stopButton) stopButton.disabled = !running;
    }

    function toggleMarkersVisibility() {
        var config = ensureConfig();
        config.markersHidden = !config.markersHidden;
        saveConfig();
        updateStatus();
        renderMarkers();
        notify(config.markersHidden ? "Точки скрыты." : "Точки снова видны.", "#8deaff");
    }

    function renderPanel() {
        if (!panel) return;
        var config = ensureConfig();
        var list = panel.querySelector("#mbAutoClickerPoints");
        if (list) {
            list.textContent = config.points.length
                ? "Точек: " + config.points.length + "/4 · тап по кружку — интервал · удержание — перемещение"
                : "Точек пока нет. Добавь первую точку.";
        }
        updateStatus();
        renderMarkers();
    }

    function openPanel() {
        var config = ensureConfig();
        if (!config.unlocked) return;
        if (config.closed) {
            config.closed = false;
            saveConfig();
        }
        ensurePanel();
        panelOpen = true;
        panel.style.display = isBossFightActive() ? "none" : "block";
        renderPanel();
        renderShopCard();
    }

    function closeCompletely() {
        var config = ensureConfig();
        if (!config.unlocked) return;
        // This is a reversible hide, not a refund or data reset.
        // Stop all active timers and preserve purchased access and point setup.
        config.closed = true;
        saveConfig();
        closePointSettings();
        if (captureOverlay) cancelCapture();
        stop();
        panelOpen = false;
        if (panel) panel.style.display = "none";
        if (launcher) launcher.style.display = "none";
        if (markerLayer) markerLayer.style.display = "none";
        renderShopCard();
        notify("Авто-кликер полностью закрыт. Покупка и настройки сохранены.", "#8dcae8");
    }

    function closePanel() {
        closePointSettings();
        panelOpen = false;
        if (panel) panel.style.display = "none";
        if (captureOverlay) cancelCapture();
        renderMarkers();
    }

    function addPoint() {
        var config = ensureConfig();
        if (config.points.length >= MAX_POINTS) return;
        var id = "point-" + Date.now().toString(36) + "-" + config.points.length;
        var pointIndex = config.points.length;
        config.points.push({
            id: id,
            x: Math.min(82, 48 + (pointIndex % 2) * 8),
            y: Math.min(78, 42 + Math.floor(pointIndex / 2) * 10),
            target: null,
            intervalMs: 1000,
            unit: "s",
            enabled: true
        });
        saveConfig();
        renderPanel();
        renderMarkers();
        notify("Добавлена точка " + config.points.length + ". Тапни по кружку для интервала или удерживай для перемещения.", "#8deaff");
    }

    function cancelCapture() {
        if (!captureOverlay) return;
        captureOverlay.remove();
        captureOverlay = null;
        capturePointId = null;
    }

    function beginCapture(pointId) {
        cancelCapture();
        capturePointId = pointId;
        var overlay = document.createElement("div");
        overlay.id = "mbAutoClickerCapture";
        overlay.style.cssText = "position:fixed;inset:0;z-index:100500;background:rgba(5,12,24,.18);touch-action:none;cursor:crosshair;";
        var message = document.createElement("div");
        message.textContent = "Коснись места, куда должна нажимать точка · ESC — отмена";
        message.style.cssText = "position:absolute;top:max(14px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 86px);box-sizing:border-box;padding:11px 14px;border:1px solid #7edbff;border-radius:11px;background:rgba(8,22,42,.96);color:#fff;text-align:center;font:900 12px Arial;box-shadow:0 5px 22px #0009;pointer-events:none;";
        var cancel = document.createElement("button");
        cancel.type = "button";
        cancel.textContent = "Отмена";
        cancel.style.cssText = "position:absolute;top:max(14px,env(safe-area-inset-top));right:10px;padding:10px 11px;border:1px solid #e38b9a;border-radius:9px;background:#612c3c;color:#fff;font-weight:900;";
        cancel.addEventListener("pointerdown", function (event) {
            event.preventDefault();
            event.stopPropagation();
            cancelCapture();
        });
        overlay.addEventListener("pointerdown", function (event) {
            if (event.target === cancel || cancel.contains(event.target)) return;
            event.preventDefault();
            event.stopPropagation();
            var point = findPoint(capturePointId);
            if (!point) {
                cancelCapture();
                return;
            }
            point.x = Math.round(clampNumber(event.clientX / Math.max(1, window.innerWidth) * 100, 0, 100, 50) * 100) / 100;
            point.y = Math.round(clampNumber(event.clientY / Math.max(1, window.innerHeight) * 100, 0, 100, 50) * 100) / 100;
            point.target = null;
            var pointNumber = ensureConfig().points.indexOf(point) + 1;
            saveConfig();
            cancelCapture();
            renderPanel();
            renderMarkers();
            notify("Точка " + pointNumber + " сохранена.", "#8dffc2");
        }, { passive: false });
        overlay.appendChild(message);
        overlay.appendChild(cancel);
        document.body.appendChild(overlay);
        captureOverlay = overlay;
    }

    function chooseBossFarmPreset() {
        var config = ensureConfig();
        if (!config.unlocked) {
            notify("Сначала приобрети основной авто-кликер.", "#ffbb88");
            return;
        }

        if (!config.bossFarmUnlocked) {
            var moderator = typeof mode !== "undefined" && mode === "moder";
            if (!moderator && (typeof points === "undefined" || Number(points) < BOSS_FARM_COST)) {
                notify("Для шаблона «Босс-фармер» нужно 1 000 000 ⭐.", "#ff8888");
                return;
            }
            if (!moderator) points -= BOSS_FARM_COST;
            config.bossFarmUnlocked = true;
            saveConfig();
            if (typeof renderPoints === "function") renderPoints();
            notify("👑 Шаблон «Босс-фармер» открыт за 1 000 000 ⭐!", "#f7d77f");
        }

        applyPreset("bossfarm");
        updateStatus();
    }

    function applyPreset(name) {
        var definitions = {
            base: {
                title: "База",
                points: [
                    { target: "attack", intervalMs: 1, unit: "ms" },
                    { target: "rest", intervalMs: 1, unit: "ms" }
                ]
            },
            economy: {
                title: "Эконом отдыха",
                points: [
                    { target: "attack", intervalMs: 110, unit: "ms" },
                    { target: "rest", intervalMs: 700, unit: "ms" }
                ]
            },
            rich: {
                title: "Богатый кликер",
                points: [
                    { target: "attack", intervalMs: 1, unit: "ms" }
                ]
            },
            bossfarm: {
                title: "Босс-фармер",
                points: [
                    { target: "attack", intervalMs: 1, unit: "ms" },
                    { target: "rest", intervalMs: 1, unit: "ms" }
                ]
            }
        };
        var preset = definitions[name];
        if (!preset) return;
        if (name === "bossfarm" && !ensureConfig().bossFarmUnlocked) {
            notify("Сначала открой шаблон за 1 000 000 ⭐.", "#ffbb88");
            return;
        }
        stop();
        var config = ensureConfig();
        var stamp = Date.now().toString(36);
        config.activePreset = name;
        config.points = preset.points.map(function (definition, index) {
            return {
                id: "preset-" + name + "-" + stamp + "-" + index,
                target: definition.target,
                x: null,
                y: null,
                intervalMs: definition.intervalMs,
                unit: definition.unit,
                enabled: true
            };
        });
        saveConfig();
        renderPanel();
        renderMarkers();
        notify("Шаблон «" + preset.title + "» применён. Нажми «Запустить».", "#8dffc2");
    }

    function dispatchPointerTap(target, x, y) {
        if (!target) return;
        var pointerId = 987654;
        function dispatch(type, buttons) {
            var event;
            if (typeof window.PointerEvent === "function") {
                event = new PointerEvent(type, {
                    bubbles: true,
                    cancelable: true,
                    pointerId: pointerId,
                    pointerType: "touch",
                    isPrimary: true,
                    clientX: x,
                    clientY: y,
                    button: 0,
                    buttons: buttons
                });
            } else {
                event = document.createEvent("Event");
                event.initEvent(type, true, true);
                ["pointerId", "pointerType", "isPrimary", "clientX", "clientY", "button", "buttons"].forEach(function (key) {
                    var value = key === "pointerId" ? pointerId :
                        key === "pointerType" ? "touch" :
                        key === "isPrimary" ? true :
                        key === "clientX" ? x :
                        key === "clientY" ? y :
                        key === "button" ? 0 : buttons;
                    try { Object.defineProperty(event, key, { configurable: true, value: value }); } catch (e) {}
                });
            }
            target.dispatchEvent(event);
        }
        dispatch("pointerdown", 1);
        dispatch("pointerup", 0);
    }

    function dispatchTouchTap(target, x, y) {
        if (!target) return false;
        var touch;
        var identifier = 987654;
        try {
            touch = typeof window.Touch === "function"
                ? new Touch({ identifier: identifier, target: target, clientX: x, clientY: y, screenX: x, screenY: y, pageX: x + window.scrollX, pageY: y + window.scrollY, radiusX: 1, radiusY: 1, force: 1 })
                : { identifier: identifier, target: target, clientX: x, clientY: y, screenX: x, screenY: y, pageX: x + window.scrollX, pageY: y + window.scrollY };
        } catch (error) {
            touch = { identifier: identifier, target: target, clientX: x, clientY: y, screenX: x, screenY: y, pageX: x + window.scrollX, pageY: y + window.scrollY };
        }

        function makeEvent(type, activeTouches) {
            var event;
            var options = {
                bubbles: true,
                cancelable: true,
                view: window,
                touches: activeTouches,
                targetTouches: activeTouches,
                changedTouches: [touch]
            };
            try {
                if (typeof window.TouchEvent === "function") event = new TouchEvent(type, options);
                else throw new Error("TouchEvent unavailable");
            } catch (error) {
                event = document.createEvent("Event");
                event.initEvent(type, true, true);
                Object.keys(options).forEach(function (key) {
                    try { Object.defineProperty(event, key, { configurable: true, value: options[key] }); } catch (e) {}
                });
            }
            return event;
        }

        var startEvent = makeEvent("touchstart", [touch]);
        target.dispatchEvent(startEvent);
        var endEvent = makeEvent("touchend", []);
        target.dispatchEvent(endEvent);
        return startEvent.defaultPrevented === true;
    }

    function dispatchMouseClick(target, x, y) {
        if (!target) return;
        var event;
        try {
            event = new MouseEvent("click", {
                view: window,
                bubbles: true,
                cancelable: true,
                clientX: x,
                clientY: y,
                button: 0,
                buttons: 1
            });
        } catch (error) {
            event = document.createEvent("MouseEvents");
            event.initMouseEvent("click", true, true, window, 1, 0, 0, x, y, false, false, false, false, 0, null);
        }
        target.dispatchEvent(event);
    }

    function performClick(point) {
        if (!point) return;
        var x, y;
        var targetMeta = getTargetMeta(point.target);
        if (targetMeta) {
            // Presets address the real game controls directly. The old
            // elementFromPoint route could hit an overlay/child instead of the
            // intended control, even though its timer was running.
            var boundTarget = getTargetElement(point);
            if (!boundTarget) return;
            var boundRect = boundTarget.getBoundingClientRect();
            x = boundRect.left + boundRect.width / 2;
            y = boundRect.top + boundRect.height / 2;
            dispatchPointerTap(boundTarget, x, y);
            dispatchTouchTap(boundTarget, x, y);
            if (typeof boundTarget.click === "function") boundTarget.click();
            else dispatchMouseClick(boundTarget, x, y);
            return;
        } else {
            if (point.x === null || point.y === null) return;
            x = window.innerWidth * point.x / 100;
            y = window.innerHeight * point.y / 100;
        }
        var target = document.elementFromPoint(x, y);
        if (!target) return;
        if (target.closest && target.closest("#mbAutoClickerPanel, #mbAutoClickerLauncher, #mbAutoClickerCapture")) return;

        var canvas = target.closest ? target.closest("canvas") : (String(target.tagName || "").toLowerCase() === "canvas" ? target : null);
        if (canvas) {
            // Game canvases often use touchstart/pointer handlers rather than click.
            // Send a complete tap sequence so boss arenas and other canvas screens work too.
            dispatchPointerTap(canvas, x, y);
            dispatchTouchTap(canvas, x, y);

            // Some touch handlers already perform the click themselves (QTE and
            // Waystar's dialogue choices). Avoid double-counting those specific taps.
            var handledByTouch =
                (typeof livingStoneState !== "undefined" && livingStoneState === "qte_punch" &&
                    typeof qteActive !== "undefined" && qteActive === true) ||
                (typeof livingStoneState !== "undefined" && livingStoneState === "opening_intro") ||
                (typeof waystarDialogActive !== "undefined" && waystarDialogActive === true) ||
                (typeof waystarFinalActive !== "undefined" && waystarFinalActive === true &&
                    (waystarFinalPhase === "choice" || waystarFinalPhase === "spare_dialog"));
            if (!handledByTouch) dispatchMouseClick(canvas, x, y);
            return;
        }

        // Ordinary game UI uses button/link/inline click handlers. Resolve the
        // nearest actionable ancestor so tapping an icon/text inside a button
        // activates the actual control in every game tab.
        var clickable = target.closest
            ? target.closest("button, a, input, select, textarea, summary, label, [role='button'], [onclick]")
            : null;
        if (!clickable) clickable = target;
        dispatchPointerTap(clickable, x, y);
        if (typeof clickable.click === "function") clickable.click();
        else dispatchMouseClick(clickable, x, y);
    }

    function stopPoint(pointId) {
        if (timers[pointId]) {
            window.clearInterval(timers[pointId]);
            delete timers[pointId];
        }
    }

    function startPoint(pointId) {
        stopPoint(pointId);
        if (!running) return;
        var point = findPoint(pointId);
        // Preset targets (attack/rest) intentionally have no saved x/y.
        // Validate them through isPointReady(), just like custom coordinate points.
        if (!isPointReady(point)) return;

        timers[pointId] = window.setInterval(function () {
            if (!running) return;
            var current = findPoint(pointId);
            // Do not reject preset points merely because their coordinates are null.
            if (!isPointReady(current)) {
                stopPoint(pointId);
                updateStatus();
                return;
            }
            performClick(current);
        }, Math.round(clampNumber(point.intervalMs, MIN_INTERVAL_MS, MAX_INTERVAL_MS, 1000)));
    }

    function resumeTimers() {
        if (!running) return;
        var config = ensureConfig();
        config.points.filter(isPointReady).forEach(function (point) {
            if (!timers[point.id]) startPoint(point.id);
        });
        if (launcher) launcher.textContent = running ? "🟢 Авто-кликер" : "🖱️ Авто-кликер";
        updateStatus();
        renderMarkers();
    }

    function start() {
        var config = ensureConfig();
        if (!config.unlocked || running) return;
        var ready = config.points.filter(isPointReady);
        if (!ready.length) {
            notify("Добавь точку, укажи её место и включи её.", "#ffcc88");
            return;
        }
        running = true;
        resumeTimers();
        if (launcher) launcher.textContent = "🟢 Авто-кликер";
        updateStatus();
        renderMarkers();
        notify("Авто-кликер запущен · точек: " + ready.length, "#8dffc2");
    }

    function stop() {
        running = false;
        Object.keys(timers).forEach(stopPoint);
        if (bossFallbackTimer) {
            window.clearTimeout(bossFallbackTimer);
            bossFallbackTimer = null;
        }
        if (bossFallbackInProgress) finishBossFarmFallback(true);
        bossCandidateWave = null;
        bossCandidateSince = 0;
        if (launcher) launcher.textContent = "🖱️ Авто-кликер";
        updateStatus();
        renderMarkers();
    }

    function isBossFarmFightScreenActive() {
        var battleTab = document.getElementById("battleTab");
        var fightSubTab = document.getElementById("fightSubTab");
        return !!(battleTab && battleTab.classList.contains("active") &&
            fightSubTab && fightSubTab.classList.contains("active"));
    }

    function isBlockingBossForBossFarm() {
        if (typeof currentEnemy === "undefined" || !currentEnemy ||
            currentEnemy.isBoss !== true || Number(currentEnemy.hp) <= 0) return false;
        if (isBossFightActive()) return false;
        return typeof window.MBAutoClickerHasPendingBossStart === "function" &&
            window.MBAutoClickerHasPendingBossStart();
    }

    function finishBossFarmFallback(returnToFight) {
        if (bossFallbackTimer) {
            window.clearTimeout(bossFallbackTimer);
            bossFallbackTimer = null;
        }
        if (returnToFight && isBattleFightTabActive() &&
            typeof switchSubTab === "function") {
            switchSubTab("fight", "battleTab");
        }
        bossFallbackInProgress = false;
        bossCandidateWave = null;
        bossCandidateSince = 0;
        updateStatus();
        renderMarkers();
    }

    function handleBossFarmCheckpointFallback() {
        if (!running || bossFallbackInProgress) return;
        var config = ensureConfig();
        if (!config.bossFarmUnlocked || config.activePreset !== "bossfarm") {
            bossCandidateWave = null;
            bossCandidateSince = 0;
            return;
        }

        // Do not discover bosses from another tab, the checkpoint screen, or an active arena.
        if (!isBossFarmFightScreenActive() || isBossFightActive()) {
            bossCandidateWave = null;
            bossCandidateSince = 0;
            return;
        }

        var bossWave = Number(typeof wave !== "undefined" ? wave : 0);
        // Wave 50 is the fallback itself. Never loop by teleporting to wave 50 again.
        if (!Number.isFinite(bossWave) || bossWave <= 50 ||
            lastHandledBossWave === bossWave || !isBlockingBossForBossFarm()) {
            bossCandidateWave = null;
            bossCandidateSince = 0;
            return;
        }

        // Require the same pending boss to remain on screen for 500 ms.
        // This avoids reacting to transient button states during generateEnemy().
        if (bossCandidateWave !== bossWave) {
            bossCandidateWave = bossWave;
            bossCandidateSince = Date.now();
            return;
        }
        if (Date.now() - bossCandidateSince < 500) return;

        if (typeof highestCheckpoint === "undefined" || Number(highestCheckpoint) < 50) {
            lastHandledBossWave = bossWave;
            bossCandidateWave = null;
            bossCandidateSince = 0;
            notify("Босс на волне " + bossWave + ": чекпоинт 50 ещё не открыт.", "#ffbb88");
            return;
        }
        if (typeof window.MBAutoClickerSelectCheckpoint !== "function") {
            notify("Не найдена функция перехода на чекпоинт 50.", "#ff8888");
            return;
        }

        var enemyAtFallback = currentEnemy;
        bossFallbackInProgress = true;
        lastHandledBossWave = bossWave;
        bossCandidateWave = null;
        bossCandidateSince = 0;
        notify("👑 Непропускаемый босс на волне " + bossWave + ". Перехожу на чекпоинт 50.", "#f5d477");

        // Keep the clicker running. The attack/rest controls are temporarily hidden
        // inside the checkpoint tab, and their timers naturally resume hitting them
        // as soon as the Fight tab is restored. Clearing timers here caused stalls.
        if (typeof switchSubTab === "function") {
            switchSubTab("checkpoint", "battleTab");
        }

        bossFallbackTimer = window.setTimeout(function () {
            bossFallbackTimer = null;
            var encounterStillSame =
                running &&
                Number(typeof wave !== "undefined" ? wave : 0) === bossWave &&
                typeof currentEnemy !== "undefined" &&
                currentEnemy === enemyAtFallback &&
                currentEnemy && currentEnemy.isBoss === true &&
                Number(currentEnemy.hp) > 0;

            if (!encounterStillSame) {
                finishBossFarmFallback(true);
                return;
            }

            var jumped = window.MBAutoClickerSelectCheckpoint(50);
            if (!jumped) {
                finishBossFarmFallback(true);
                notify("Не удалось выбрать чекпоинт 50. Авто-кликер продолжает работу.", "#ff8888");
                return;
            }

            // Briefly show the checkpoint transition, then return to Fight.
            bossFallbackTimer = window.setTimeout(function () {
                bossFallbackTimer = null;
                finishBossFarmFallback(true);
                lastHandledBossWave = null;
                notify("✅ Возврат на волну 50. Фарм продолжается.", "#8dffc2");
            }, 240);
        }, 180);
    }

    function syncVisibility() {
        handleBossFarmCheckpointFallback();
        var config = ensureConfig();
        var owner = getSlotData();
        if (!owner || !config.unlocked || !document.body) {
            stop();
            panelOpen = false;
            if (panel) panel.style.display = "none";
            if (launcher) launcher.style.display = "none";
            if (markerLayer) markerLayer.style.display = "none";
            return;
        }

        ensureLauncher();
        ensureMarkerLayer();

        if (config.closed) {
            if (running) stop();
            panelOpen = false;
            if (panel) panel.style.display = "none";
            launcher.style.display = "none";
            markerLayer.style.display = "none";
            return;
        }

        var bossFight = isBossFightActive();
        var fightTab = isBattleFightTabActive();

        // The launcher belongs to the actual Battle > Fight screen.
        // During boss arenas it is hidden so it never covers the boss UI.
        launcher.style.display = fightTab && !bossFight ? "block" : "none";
        launcher.textContent = running ? "🟢 Авто-кликер" : "🖱️ Авто-кликер";

        if (panelOpen) {
            ensurePanel();
            panel.style.display = bossFight ? "none" : "block";
            updateStatus();
        }

        if (bossFight) {
            markerLayer.style.display = "none";
        } else {
            renderMarkers();
        }
    }

    window.MBAutoClickerPurchase = purchase;
    window.MBAutoClickerOpen = openPanel;
    window.MBAutoClickerCloseCompletely = closeCompletely;
    window.MBAutoClickerRenderShop = renderShopCard;
    window.MBAutoClickerStop = stop;

    window.addEventListener("mb:slot-changing", function () {
        stop();
        panelOpen = false;
        closePointSettings();
        cancelCapture();
        if (panel) panel.style.display = "none";
        window.setTimeout(syncVisibility, 80);
    });
    // Hidden tabs keep the game and auto-clicker running. The browser may throttle timers,
    // but the clicker no longer pauses itself merely because the tab lost focus.
    window.addEventListener("focus", resumeTimers);
    window.addEventListener("pageshow", resumeTimers);
    document.addEventListener("visibilitychange", function () {
        if (!document.hidden) resumeTimers();
    });
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && captureOverlay) cancelCapture();
    });
    window.addEventListener("resize", renderMarkers, { passive: true });

    function init() {
        renderShopCard();
        syncVisibility();
        window.setInterval(syncVisibility, 250);
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
    else init();
})();