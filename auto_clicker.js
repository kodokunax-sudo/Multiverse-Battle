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
                '<div style="font-size:13px;color:#b9c9dd;line-height:1.5;margin-bottom:12px;">Авто-кликер открыт. Можно настроить до 4 точек касания и отдельный интервал для каждой.</div>' +
                '<button type="button" class="btn btn-primary" style="width:100%;padding:11px;" onclick="window.MBAutoClickerOpen()">🖱️ Открыть авто-кликер</button>';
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
            '<div style="font-size:11px;color:#bfc9dc;line-height:1.45;margin-bottom:7px;">Готовые шаблоны для обычного кликера. Шаблон заменяет текущие точки; после выбора нажми «Запустить».</div>' +
            '<div id="mbAutoClickerPresets" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin-bottom:7px;">' +
              '<button type="button" id="mbAutoClickerPresetBase" style="padding:7px 4px;border:1px solid #65bfe7;border-radius:8px;background:linear-gradient(100deg,#164c70,#253c6b);color:#fff;text-align:left;font-weight:900;">🧱 База <small style="display:block;margin-top:3px;color:#d0e7f7;font-weight:500;">Удар 1 мс · отдых 1 мс</small></button>' +
              '<button type="button" id="mbAutoClickerPresetEconomy" style="padding:7px 4px;border:1px solid #63c99b;border-radius:8px;background:linear-gradient(100deg,#15513e,#244c54);color:#fff;text-align:left;font-weight:900;">🌿 Эконом усталости <small style="display:block;margin-top:3px;color:#d0f1df;font-weight:500;">Удар 110 мс · отдых 2 сек</small></button>' +
              '<button type="button" id="mbAutoClickerPresetRich" style="padding:7px 4px;border:1px solid #d5b66d;border-radius:8px;background:linear-gradient(100deg,#69501b,#59402e);color:#fff;text-align:left;font-weight:900;">💎 Богатый кликер <small style="display:block;margin-top:3px;color:#f5e8c5;font-weight:500;">Только удар · 1 мс</small></button>' +
            '</div>' +
            '<div style="font-size:11px;color:#bfc9dc;line-height:1.45;margin-bottom:9px;">Тап по метке — скорость точки · удержание 0,3 сек — перетащить.</div>' +
            '<div id="mbAutoClickerStatus" style="padding:7px 9px;border-radius:8px;background:rgba(255,255,255,.06);color:#cde7f5;margin-bottom:9px;">Остановлен</div>' +
            '<div id="mbAutoClickerPoints" style="display:flex;flex-direction:column;gap:8px;"></div>' +
            '<button type="button" id="mbAutoClickerAddPoint" style="width:100%;margin-top:9px;padding:9px;border:1px dashed rgba(139,221,255,.6);border-radius:9px;background:rgba(35,91,125,.22);color:#bcecff;font-weight:900;">＋ Добавить точку (0/4)</button>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:10px;">' +
              '<button type="button" id="mbAutoClickerStart" class="btn btn-primary" style="padding:8px;">▶ Запустить</button>' +
              '<button type="button" id="mbAutoClickerStop" style="padding:8px;border:1px solid #e77b89;border-radius:9px;background:#612c3c;color:#fff;font-weight:900;">■ Остановить</button>' +
            '</div>' +
            '<div style="font-size:10px;color:#8e9bb0;margin-top:8px;">Интервал: от 1 мс до 600 секунд. В браузере фактическая частота зависит от таймеров. Автозапуск после перезагрузки выключен.</div>';
        document.body.appendChild(panel);
        panel.querySelector("#mbAutoClickerClose").addEventListener("click", closePanel);
        panel.querySelector("#mbAutoClickerAddPoint").addEventListener("click", addPoint);
        panel.querySelector("#mbAutoClickerStart").addEventListener("click", start);
        panel.querySelector("#mbAutoClickerStop").addEventListener("click", stop);
        panel.querySelector("#mbAutoClickerPresetBase").addEventListener("click", function () { applyPreset("base"); });
        panel.querySelector("#mbAutoClickerPresetEconomy").addEventListener("click", function () { applyPreset("economy"); });
        panel.querySelector("#mbAutoClickerPresetRich").addEventListener("click", function () { applyPreset("rich"); });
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
        return !!(battleTab && battleTab.classList.contains("active") &&
            fightSubTab && fightSubTab.classList.contains("active"));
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

    function activatePointSettings(pointId) {
        openPanel();
        window.setTimeout(function () {
            if (!panel) return;
            var rows = panel.querySelectorAll("[data-point-id]");
            for (var index = 0; index < rows.length; index++) {
                if (rows[index].dataset.pointId !== String(pointId)) continue;
                rows[index].scrollIntoView({ block: "nearest", behavior: "smooth" });
                var field = rows[index].querySelector(".mbAutoClickerInterval");
                if (field) {
                    try { field.focus({ preventScroll: true }); } catch (error) { field.focus(); }
                    if (typeof field.select === "function") field.select();
                }
                rows[index].style.borderColor = "rgba(120,220,255,.9)";
                rows[index].style.boxShadow = "0 0 0 2px rgba(90,190,255,.18)";
                window.setTimeout(function () {
                    if (rows[index]) {
                        rows[index].style.borderColor = "rgba(135,180,220,.25)";
                        rows[index].style.boxShadow = "none";
                    }
                }, 1100);
                break;
            }
        }, 40);
    }

    function renderMarkers() {
        ensureMarkerLayer();
        markerLayer.textContent = "";
        var config = ensureConfig();
        if (isBossFightActive() || (!panelOpen && !running)) {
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
                stopPoint(point.id);
                var pointerId = event.pointerId;
                var startX = event.clientX;
                var startY = event.clientY;
                var dragging = false;
                var finished = false;

                try { marker.setPointerCapture(pointerId); } catch (error) {}

                var holdTimer = window.setTimeout(function () {
                    dragging = true;
                    // If the user only holds and releases without moving,
                    // preserve the marker's current on-screen location.
                    if (point.x === null || point.y === null) {
                        point.x = Math.round(clampNumber(markerX, 0, 100, 50) * 100) / 100;
                        point.y = Math.round(clampNumber(markerY, 0, 100, 50) * 100) / 100;
                    }
                    point.target = null;
                    marker.style.cursor = "grabbing";
                    marker.style.background = "rgba(230,160,55,.96)";
                    notify("Перемещение точки " + (index + 1), "#ffd27a");
                }, 300);

                function cleanup() {
                    if (finished) return;
                    finished = true;
                    window.clearTimeout(holdTimer);
                    marker.removeEventListener("pointermove", onMove);
                    marker.removeEventListener("pointerup", onEnd);
                    marker.removeEventListener("pointercancel", onEnd);
                    marker.style.cursor = "grab";
                    if (running && point.enabled) startPoint(point.id);
                }

                function onMove(moveEvent) {
                    if (finished || moveEvent.pointerId !== pointerId || !dragging) return;
                    moveEvent.preventDefault();
                    point.x = Math.round(clampNumber(moveEvent.clientX / Math.max(1, window.innerWidth) * 100, 0, 100, 50) * 100) / 100;
                    point.y = Math.round(clampNumber(moveEvent.clientY / Math.max(1, window.innerHeight) * 100, 0, 100, 50) * 100) / 100;
                    marker.style.left = point.x + "%";
                    marker.style.top = point.y + "%";
                }

                function onEnd(endEvent) {
                    if (endEvent.pointerId !== pointerId) return;
                    cleanup();
                    if (dragging) {
                        saveConfig();
                        renderPanel();
                        renderMarkers();
                        notify("Положение точки сохранено.", "#8dffc2");
                    } else {
                        activatePointSettings(point.id);
                    }
                }

                marker.addEventListener("pointermove", onMove);
                marker.addEventListener("pointerup", onEnd);
                marker.addEventListener("pointercancel", onEnd);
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
        var startButton = panel.querySelector("#mbAutoClickerStart");
        var stopButton = panel.querySelector("#mbAutoClickerStop");
        if (startButton) startButton.disabled = running || ready === 0;
        if (stopButton) stopButton.disabled = !running;
    }

    function renderPanel() {
        if (!panel) return;
        var config = ensureConfig();
        var list = panel.querySelector("#mbAutoClickerPoints");
        list.textContent = "";
        if (!config.points.length) {
            var empty = document.createElement("div");
            empty.textContent = "Точек пока нет. Нажми «Добавить точку».";
            empty.style.cssText = "padding:12px;text-align:center;color:#aab8ca;border:1px dashed rgba(255,255,255,.16);border-radius:9px;";
            list.appendChild(empty);
        }
        config.points.forEach(function (point, index) {
            var row = document.createElement("div");
            row.dataset.pointId = point.id;
            row.style.cssText = "padding:6px;border:1px solid rgba(135,180,220,.25);border-radius:10px;background:rgba(255,255,255,.045);";
            var top = document.createElement("div");
            top.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:7px;margin-bottom:7px;";
            var title = document.createElement("strong");
            var targetMeta = getTargetMeta(point.target);
            title.textContent = "ТОЧКА " + (index + 1) + (targetMeta
                ? " · " + targetMeta.label
                : (point.x === null || point.y === null ? " · не задана" : " · " + Math.round(point.x) + "% / " + Math.round(point.y) + "%"));
            title.style.cssText = "color:#d8eaff;font-size:11px;";
            var remove = makeButton("Удалить", "padding:4px 7px;border:1px solid #9c5967;border-radius:7px;background:#492b38;color:#fff;font-size:10px;", function () {
                stopPoint(point.id);
                config.points = config.points.filter(function (entry) { return entry.id !== point.id; });
                saveConfig();
                renderPanel();
                renderMarkers();
            });
            top.appendChild(title);
            top.appendChild(remove);
            row.appendChild(top);

            var controls = document.createElement("div");
            controls.style.cssText = "display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:6px;";
            var setPosition = makeButton(point.target ? "Своё место" : "Указать", "padding:6px 7px;border:1px solid #69bddd;border-radius:7px;background:#174d70;color:#fff;font-weight:900;font-size:10px;", function () {
                beginCapture(point.id);
            });
            var intervalWrap = document.createElement("div");
            intervalWrap.style.cssText = "display:flex;align-items:center;justify-content:center;gap:4px;min-width:0;";
            var interval = document.createElement("input");
            interval.type = "number";
            interval.className = "mbAutoClickerInterval";
            interval.min = "0.05";
            interval.max = "600";
            interval.step = "0.05";
            interval.style.cssText = "width:64px;min-width:0;box-sizing:border-box;padding:5px 3px;border:1px solid rgba(255,255,255,.2);border-radius:7px;background:#101a2c;color:#fff;font:700 12px Arial;text-align:center;";
            var unit = document.createElement("select");
            unit.style.cssText = "max-width:54px;padding:5px 2px;border:1px solid rgba(255,255,255,.2);border-radius:7px;background:#18243a;color:#fff;font:700 11px Arial;";
            unit.innerHTML = '<option value="ms">мс</option><option value="s">сек</option>';
            var showSeconds = point.unit ? point.unit === "s" : (point.intervalMs >= 1000 && point.intervalMs % 1000 === 0);
            unit.value = showSeconds ? "s" : "ms";
            interval.value = showSeconds ? String(point.intervalMs / 1000) : String(point.intervalMs);
            interval.min = showSeconds ? "0.001" : String(MIN_INTERVAL_MS);
            interval.max = showSeconds ? "600" : String(MAX_INTERVAL_MS);
            interval.step = showSeconds ? "0.001" : "1";
            function saveInterval() {
                var raw = Number(interval.value);
                var milliseconds = unit.value === "s" ? raw * 1000 : raw;
                if (!Number.isFinite(milliseconds)) return;
                point.intervalMs = Math.round(clampNumber(milliseconds, MIN_INTERVAL_MS, MAX_INTERVAL_MS, 1000));
                point.unit = unit.value;
                saveConfig();
                if (running) startPoint(point.id);
            }
            interval.addEventListener("change", saveInterval);
            unit.addEventListener("change", function () {
                var milliseconds = unit.value === "s" ? point.intervalMs / 1000 : point.intervalMs;
                point.unit = unit.value;
                interval.value = String(milliseconds);
                interval.min = unit.value === "s" ? "0.001" : String(MIN_INTERVAL_MS);
                interval.max = unit.value === "s" ? "600" : String(MAX_INTERVAL_MS);
                interval.step = unit.value === "s" ? "0.001" : "1";
                saveInterval();
            });
            intervalWrap.appendChild(interval);
            intervalWrap.appendChild(unit);
            var activeLabel = document.createElement("label");
            activeLabel.style.cssText = "display:flex;align-items:center;gap:4px;white-space:nowrap;color:#c5d0e0;font-size:10px;";
            var active = document.createElement("input");
            active.type = "checkbox";
            active.checked = point.enabled;
            active.addEventListener("change", function () {
                point.enabled = active.checked;
                saveConfig();
                if (running) {
                    if (point.enabled) startPoint(point.id);
                    else stopPoint(point.id);
                }
                updateStatus();
                renderMarkers();
            });
            activeLabel.appendChild(active);
            activeLabel.appendChild(document.createTextNode("Активна"));
            controls.appendChild(setPosition);
            controls.appendChild(intervalWrap);
            controls.appendChild(activeLabel);
            row.appendChild(controls);
            list.appendChild(row);
        });
        updateStatus();
        renderMarkers();
    }

    function openPanel() {
        if (!ensureConfig().unlocked) return;
        ensurePanel();
        panelOpen = true;
        panel.style.display = isBossFightActive() ? "none" : "block";
        renderPanel();
    }

    function closePanel() {
        panelOpen = false;
        if (panel) panel.style.display = "none";
        if (captureOverlay) cancelCapture();
        renderMarkers();
    }

    function addPoint() {
        var config = ensureConfig();
        if (config.points.length >= MAX_POINTS) return;
        var id = "point-" + Date.now().toString(36) + "-" + config.points.length;
        config.points.push({ id: id, x: null, y: null, target: null, intervalMs: 1000, unit: "s", enabled: true });
        saveConfig();
        renderPanel();
        renderMarkers();
        notify("Добавлена точка " + config.points.length + ". Укажи её положение.", "#8deaff");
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
                title: "Эконом усталости",
                points: [
                    { target: "attack", intervalMs: 110, unit: "ms" },
                    { target: "rest", intervalMs: 2000, unit: "ms" }
                ]
            },
            rich: {
                title: "Богатый кликер",
                points: [
                    { target: "attack", intervalMs: 1, unit: "ms" }
                ]
            }
        };
        var preset = definitions[name];
        if (!preset) return;
        stop();
        var config = ensureConfig();
        var stamp = Date.now().toString(36);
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
        if (!point || document.hidden) return;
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
            if (!running || document.hidden) return;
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

    function start() {
        var config = ensureConfig();
        if (!config.unlocked || running) return;
        var ready = config.points.filter(isPointReady);
        if (!ready.length) {
            notify("Добавь точку, укажи её место и включи её.", "#ffcc88");
            return;
        }
        running = true;
        ready.forEach(function (point) { startPoint(point.id); });
        if (launcher) launcher.textContent = "🟢 Авто-кликер";
        updateStatus();
        renderMarkers();
        notify("Авто-кликер запущен · точек: " + ready.length, "#8dffc2");
    }

    function stop() {
        running = false;
        Object.keys(timers).forEach(stopPoint);
        if (launcher) launcher.textContent = "🖱️ Авто-кликер";
        updateStatus();
        renderMarkers();
    }

    function syncVisibility() {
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
    window.MBAutoClickerRenderShop = renderShopCard;
    window.MBAutoClickerStop = stop;

    window.addEventListener("mb:slot-changing", function () {
        stop();
        panelOpen = false;
        cancelCapture();
        if (panel) panel.style.display = "none";
        window.setTimeout(syncVisibility, 80);
    });
    window.addEventListener("blur", stop);
    window.addEventListener("pagehide", stop);
    document.addEventListener("visibilitychange", function () {
        if (document.hidden) stop();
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