// ========== ЕДИНЫЙ РЕЕСТР ИКОНОК SUPER ==========
// Чтобы добавить персонажа, добавь одну запись в SUPER_ICON_CONFIG:
// "Имя персонажа": { image: "SUPER/файл.png", label: "НАЗВАНИЕ SUPER" }
//
// Скрипт сам:
// - загружает картинки;
// - оформляет кнопку без рамки, фона и свечения;
// - показывает таймер перезарядки и отсутствие зарядов;
// - обновляет иконку после каждого обновления SUPER.
//
// Игровую механику SUPER этот файл не меняет.

(function () {
    "use strict";

    // Все иконки используют один и тот же обработчик и состояние кнопки.
    // Для обычного SUPER используется superBtn, для дополнительного навыка
    // можно указать собственный buttonId, не создавая отдельную логику.
    var SUPER_ICON_CONFIG = {
        "Борос": {
            buttonId: "superBtn",
            image: "SUPER/хилка.png",
            label: "РЕГЕНЕРАЦИЯ"
        },
        "Космический Гароу": {
            buttonId: "superBtn",
            image: "SUPER/часы.png",
            label: "ПОТОК ВСЕЛЕННОЙ"
        },
        "Такаба": {
            buttonId: "superBtn",
            image: "SUPER/лол.png",
            label: "ШУТКА ТАКАБЫ"
        },
        "Кайдо": {
            buttonId: "superBtn",
            image: "SUPER/сакэ.png",
            label: "SUPER КАЙДО"
        },
        "Антиспиральщик": {
            buttons: [
                {
                    buttonId: "superBtn",
                    image: "SUPER/сжатие.png",
                    label: "СЖАТИЕ ПРОСТРАНСТВА"
                },
                {
                    buttonId: "antiSpiralVoidSkillBtn",
                    image: "SUPER/спираль.png",
                    label: "БЕЗДНА",
                    stateSource: "abyss"
                }
            ]
        },
        "Анти-спираль": {
            buttons: [
                {
                    buttonId: "superBtn",
                    image: "SUPER/сжатие.png",
                    label: "СЖАТИЕ ПРОСТРАНСТВА"
                },
                {
                    buttonId: "antiSpiralVoidSkillBtn",
                    image: "SUPER/спираль.png",
                    label: "БЕЗДНА",
                    stateSource: "abyss"
                }
            ]
        }
    };

    var BUTTON_ID = "superBtn";
    var ICON_CLASS = "mb-super-icon";
    var COOLDOWN_CLASS = "mb-super-icon-cooldown";
    var EMPTY_CLASS = "mb-super-icon-empty";
    var ACTIVE_CLASS = "mb-super-icon-active";
    var CHARGING_CLASS = "mb-super-icon-charging";
    var DISABLED_CLASS = "mb-super-icon-disabled";
    var PRELOADED_IMAGES = Object.create(null);

    var ANTI_SPIRAL_ICON_CLASS = "mb-anti-spiral-icon";

    // Общий шаблон для всех персонажей. Отличается только --mb-super-icon-image.
    var style = document.createElement("style");
    style.id = "mbSuperIconTemplate";
    style.textContent = [
        ".btn-super." + ICON_CLASS + ", .btn-void." + ICON_CLASS + " {",
        "  width:64px!important;height:64px!important;min-width:64px!important;",
        "  flex:0 0 64px!important;padding:0!important;box-sizing:border-box;",
        "  border:0!important;border-radius:0!important;outline:0!important;",
        "  clip-path:none!important;",
        "  background:transparent!important;",
        "  background-color:transparent!important;",
        "  background-image:var(--mb-super-icon-image)!important;",
        "  background-position:center!important;background-size:contain!important;",
        "  background-repeat:no-repeat!important;",
        "  color:transparent!important;font-size:0!important;line-height:0!important;",
        "  text-shadow:none!important;overflow:hidden;position:relative;",
        "  image-rendering:pixelated;image-rendering:crisp-edges;",
        "  touch-action:manipulation;",
        "  -webkit-appearance:none;appearance:none;",
        "  animation:none!important;box-shadow:none!important;transform:none!important;",
        "  transition:filter .12s ease,opacity .12s ease,outline-color .12s ease;",
        "}",
        ".btn-super." + ICON_CLASS + ":hover, .btn-void." + ICON_CLASS + ":hover,",
        ".btn-super." + ICON_CLASS + ":active, .btn-void." + ICON_CLASS + ":active {",
        "  animation:none!important;box-shadow:none!important;transform:none!important;filter:none!important;",
        "}",
        ".btn-super." + ICON_CLASS + ":disabled, .btn-void." + ICON_CLASS + ":disabled {",
        "  opacity:.72!important;cursor:not-allowed!important;",
        "}",
        ".btn-super." + ICON_CLASS + "." + DISABLED_CLASS + ":not(." + COOLDOWN_CLASS + "):not(." + EMPTY_CLASS + "),",
        ".btn-void." + ICON_CLASS + "." + DISABLED_CLASS + ":not(." + COOLDOWN_CLASS + "):not(." + EMPTY_CLASS + ") {",
        "  filter:grayscale(.62) brightness(.68)!important;",
        "}",
        ".btn-super." + ICON_CLASS + "." + ACTIVE_CLASS + ", .btn-void." + ICON_CLASS + "." + ACTIVE_CLASS + " {",
        "  outline:2px solid rgba(255,255,255,.92)!important;outline-offset:-3px;",
        "  box-shadow:inset 0 0 0 1px rgba(20,25,40,.8)!important;",
        "}",
        ".btn-super." + ICON_CLASS + "." + CHARGING_CLASS + "::before,",
        ".btn-void." + ICON_CLASS + "." + CHARGING_CLASS + "::before {",
        "  content:\"\";position:absolute;left:2px;bottom:2px;height:4px;",
        "  width:var(--mb-super-charge,0%);max-width:calc(100% - 4px);",
        "  background:linear-gradient(90deg,#ffe36b,#ffffff);border-radius:4px;",
        "  box-shadow:0 0 4px rgba(255,227,107,.8);pointer-events:none;",
        "}",
        ".btn-super." + ICON_CLASS + "." + COOLDOWN_CLASS + ",",
        ".btn-void." + ICON_CLASS + "." + COOLDOWN_CLASS + " {",
        "  filter:grayscale(.45) brightness(.66)!important;",
        "}",
        ".btn-super." + ICON_CLASS + "." + COOLDOWN_CLASS + "::after,",
        ".btn-void." + ICON_CLASS + "." + COOLDOWN_CLASS + "::after {",
        '  content:attr(data-mb-cooldown);',
        "  position:absolute;inset:0;display:flex;align-items:center;justify-content:center;",
        "  background:transparent!important;color:#fff;font-size:18px;font-weight:900;line-height:1;",
        "  text-shadow:0 1px 3px #000,0 0 5px #000;clip-path:none;pointer-events:none;",
        "}",
        ".btn-super." + ICON_CLASS + "." + EMPTY_CLASS + ",",
        ".btn-void." + ICON_CLASS + "." + EMPTY_CLASS + " {",
        "  filter:grayscale(1) brightness(.42)!important;",
        "}",
        ".btn-super." + ICON_CLASS + "." + EMPTY_CLASS + "::after,",
        ".btn-void." + ICON_CLASS + "." + EMPTY_CLASS + "::after {",
        '  content:"×";',
        "  position:absolute;inset:0;display:flex;align-items:center;justify-content:center;",
        "  background:transparent!important;color:#fff;font-size:30px;font-weight:900;line-height:1;",
        "  text-shadow:0 1px 3px #000,0 0 5px #000;clip-path:none;pointer-events:none;",
        "}",
        ".btn-super." + ICON_CLASS + ":not(." + COOLDOWN_CLASS + "):not(." + EMPTY_CLASS + ")[data-mb-charges]::after,",
        ".btn-void." + ICON_CLASS + ":not(." + COOLDOWN_CLASS + "):not(." + EMPTY_CLASS + ")[data-mb-charges]::after {",
        "  content:attr(data-mb-charges);position:absolute;right:2px;bottom:2px;",
        "  display:flex;align-items:center;justify-content:center;min-width:17px;height:17px;padding:0 3px;",
        "  box-sizing:border-box;border:1px solid rgba(255,255,255,.9);border-radius:9px;",
        "  background:rgba(10,16,28,.92);color:#fff;font-size:11px;font-weight:900;line-height:1;",
        "  text-shadow:0 1px 2px #000;pointer-events:none;",
        "}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(style);

    // У Антиспиральщика иконки не пульсируют и не подсвечиваются при наведении.
    var antiSpiralStyle = document.createElement("style");
    antiSpiralStyle.id = "mbAntiSpiralIconNoHighlight";
    antiSpiralStyle.textContent = [
        "#superBtn." + ANTI_SPIRAL_ICON_CLASS + ",",
        "#antiSpiralVoidSkillBtn." + ANTI_SPIRAL_ICON_CLASS + " {",
        "  animation:none!important;box-shadow:none!important;",
        "}",
        "#superBtn." + ANTI_SPIRAL_ICON_CLASS + ":hover,",
        "#antiSpiralVoidSkillBtn." + ANTI_SPIRAL_ICON_CLASS + ":hover {",
        "  animation:none!important;box-shadow:none!important;transform:none!important;",
        "}",
        "#superBtn." + ANTI_SPIRAL_ICON_CLASS + ":active,",
        "#antiSpiralVoidSkillBtn." + ANTI_SPIRAL_ICON_CLASS + ":active {",
        "  box-shadow:none!important;transform:none!important;",
        "}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(antiSpiralStyle);

    function getConfigButtons(config) {
        return config && Array.isArray(config.buttons) ? config.buttons : (config ? [config] : []);
    }

    // Проверяем всю папку SUPER. Прозрачные PNG не меняются.
    var SUPER_ICON_ASSETS = [
        "SUPER/лол.png",
        "SUPER/сакэ.png",
        "SUPER/сжатие.png",
        "SUPER/спираль.png",
        "SUPER/хилка.png",
        "SUPER/часы.png",
        "SUPER/часы1.png"
    ];
    var PRELOADED_IMAGE_URLS = Object.create(null);

    function removeCheckerboardBackground(image) {
        try {
            var width = image.naturalWidth || image.width;
            var height = image.naturalHeight || image.height;
            if (!width || !height || width > 512 || height > 512) return image.src;
            var canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;
            var context = canvas.getContext("2d", { willReadFrequently: true });
            if (!context) return image.src;
            context.drawImage(image, 0, 0);
            var imageData = context.getImageData(0, 0, width, height);
            var pixels = imageData.data;
            var edge = Math.max(12, Math.floor(Math.min(width, height) * 0.16));
            var colorCounts = Object.create(null);
            var samples = [];

            function colorKey(r, g, b) {
                return [
                    Math.min(255, Math.round(r / 8) * 8),
                    Math.min(255, Math.round(g / 8) * 8),
                    Math.min(255, Math.round(b / 8) * 8)
                ].join(",");
            }

            for (var y = 0; y < height; y++) {
                for (var x = 0; x < width; x++) {
                    if (x >= edge && x < width - edge && y >= edge && y < height - edge) continue;
                    var index = (y * width + x) * 4;
                    var r = pixels[index], g = pixels[index + 1], b = pixels[index + 2], a = pixels[index + 3];
                    if (a < 235) continue;
                    var max = Math.max(r, g, b), min = Math.min(r, g, b);
                    if (max - min > 20 || max < 35) continue;
                    var key = colorKey(r, g, b);
                    colorCounts[key] = (colorCounts[key] || 0) + 1;
                    samples.push({ x: x, y: y, key: key });
                }
            }

            var colors = Object.keys(colorCounts).map(function (key) {
                return { key: key, count: colorCounts[key], rgb: key.split(",").map(Number) };
            }).sort(function (a, b) { return b.count - a.count; }).slice(0, 8);
            if (colors.length < 2 || samples.length < 80) return image.src;

            var best = null;
            for (var c1 = 0; c1 < colors.length; c1++) {
                for (var c2 = c1 + 1; c2 < colors.length; c2++) {
                    var first = colors[c1], second = colors[c2];
                    var colorDistance = Math.abs(first.rgb[0] - second.rgb[0]) +
                        Math.abs(first.rgb[1] - second.rgb[1]) +
                        Math.abs(first.rgb[2] - second.rgb[2]);
                    if (colorDistance < 36 || first.count < 8 || second.count < 8) continue;
                    for (var tile = 2; tile <= 24; tile++) {
                        for (var swap = 0; swap < 2; swap++) {
                            var matched = 0, correct = 0;
                            samples.forEach(function (sample) {
                                if (sample.key !== first.key && sample.key !== second.key) return;
                                matched++;
                                var parity = (Math.floor(sample.x / tile) + Math.floor(sample.y / tile)) % 2;
                                var expected = (parity ^ swap) ? second.key : first.key;
                                if (sample.key === expected) correct++;
                            });
                            if (!matched) continue;
                            var score = correct / matched;
                            if (!best || score > best.score) best = {
                                first: first.rgb, second: second.rgb, score: score, matched: matched
                            };
                        }
                    }
                }
            }
            if (!best || best.score < 0.88 || best.matched < 60) return image.src;

            function matchesBackground(index) {
                if (pixels[index + 3] < 235) return false;
                var r = pixels[index], g = pixels[index + 1], b = pixels[index + 2];
                var colorsToCheck = [best.first, best.second];
                for (var i = 0; i < colorsToCheck.length; i++) {
                    var color = colorsToCheck[i];
                    if (Math.abs(r - color[0]) <= 18 &&
                        Math.abs(g - color[1]) <= 18 &&
                        Math.abs(b - color[2]) <= 18) return true;
                }
                return false;
            }

            var visited = new Uint8Array(width * height);
            var queue = [];
            function enqueue(x, y) {
                if (x < 0 || y < 0 || x >= width || y >= height) return;
                var point = y * width + x;
                if (visited[point] || !matchesBackground(point * 4)) return;
                visited[point] = 1;
                queue.push(point);
            }
            for (var x = 0; x < width; x++) {
                enqueue(x, 0);
                enqueue(x, height - 1);
            }
            for (var y = 0; y < height; y++) {
                enqueue(0, y);
                enqueue(width - 1, y);
            }
            for (var head = 0; head < queue.length; head++) {
                var point = queue[head];
                var px = point % width, py = Math.floor(point / width);
                pixels[point * 4 + 3] = 0;
                enqueue(px - 1, py);
                enqueue(px + 1, py);
                enqueue(px, py - 1);
                enqueue(px, py + 1);
            }
            if (!queue.length) return image.src;
            context.putImageData(imageData, 0, 0);
            console.log("[SUPER ICON] Checkerboard removed:", image.src);
            return canvas.toDataURL("image/png");
        } catch (error) {
            console.warn("[SUPER ICON] Background check failed:", error);
            return image.src;
        }
    }

    function preloadImages() {
        var imagePaths = SUPER_ICON_ASSETS.slice();
        Object.keys(SUPER_ICON_CONFIG).forEach(function (characterName) {
            getConfigButtons(SUPER_ICON_CONFIG[characterName]).forEach(function (buttonConfig) {
                if (buttonConfig.image && imagePaths.indexOf(buttonConfig.image) < 0) imagePaths.push(buttonConfig.image);
            });
        });
        imagePaths.forEach(function (imagePath) {
            if (!imagePath || PRELOADED_IMAGES[imagePath]) return;
            var image = new Image();
            image.decoding = "async";
            image.onload = function () {
                PRELOADED_IMAGE_URLS[imagePath] = removeCheckerboardBackground(image);
                applySuperIcon();
                console.log("[SUPER ICON] Transparency checked:", imagePath);
            };
            image.onerror = function () {
                console.error("[SUPER ICON] Failed to load:", imagePath);
            };
            image.src = imagePath;
            PRELOADED_IMAGES[imagePath] = image;
        });
    }

    function getCurrentCharacterName() {
        function cardName(card) {
            if (typeof card === "string") return card;
            return card && typeof card.name === "string" ? card.name : "";
        }

        // Источник боевого SUPER является главным. Не ищем "любую карту с иконкой"
        // среди запасных источников: так старая карта не подменит текущую.
        try {
            if (typeof window.MBGetSuperIconCurrentCard === "function") {
                var current = cardName(window.MBGetSuperIconCurrentCard());
                if (current) return current;
            }
        } catch (e) {}
        try {
            if (typeof window.getSuperMainCardForCurrentFight === "function") {
                var fightCard = cardName(window.getSuperMainCardForCurrentFight());
                if (fightCard) return fightCard;
            }
        } catch (e) {}
        try {
            if (typeof window.getMainCard === "function") {
                var main = cardName(window.getMainCard());
                if (main) return main;
            }
        } catch (e) {}
        try {
            if (typeof window.getSecretHeartMainCardName === "function") {
                var secretName = window.getSecretHeartMainCardName();
                if (typeof secretName === "string" && secretName) return secretName;
            }
        } catch (e) {}
        return "";
    }

    function getRuntimeState(characterName, buttonConfig) {
        try {
            if (buttonConfig && buttonConfig.stateSource === "abyss" &&
                typeof window.MBGetAntiSpiralVoidSkillIconRuntimeState === "function") {
                return window.MBGetAntiSpiralVoidSkillIconRuntimeState(characterName) || {};
            }
            if (typeof window.MBGetSuperIconRuntimeState === "function") {
                return window.MBGetSuperIconRuntimeState(characterName) || {};
            }
        } catch (e) {}
        return {};
    }

    function clearIcon(button) {
        button.classList.remove(
            ICON_CLASS, COOLDOWN_CLASS, EMPTY_CLASS,
            ACTIVE_CLASS, CHARGING_CLASS, DISABLED_CLASS,
            ANTI_SPIRAL_ICON_CLASS
        );
        button.style.removeProperty("--mb-super-icon-image");
        button.style.removeProperty("--mb-super-charge");
        button.removeAttribute("data-mb-cooldown");
        button.removeAttribute("data-mb-state");
        button.removeAttribute("data-mb-charge");
        button.removeAttribute("data-mb-charges");
        button.removeAttribute("aria-label");
        button.removeAttribute("title");
    }

    function setClass(button, className, enabled) {
        if (button.classList.contains(className) !== !!enabled) {
            button.classList.toggle(className, !!enabled);
        }
    }

    function setAttribute(button, name, value) {
        value = String(value == null ? "" : value);
        if (button.getAttribute(name) !== value) button.setAttribute(name, value);
    }

    function setStyle(button, name, value) {
        value = String(value == null ? "" : value);
        if (button.style.getPropertyValue(name) !== value) {
            if (value) button.style.setProperty(name, value);
            else button.style.removeProperty(name);
        }
    }

    function applySuperIcon() {
        var characterName = getCurrentCharacterName();
        var config = SUPER_ICON_CONFIG[characterName] || null;
        var activeButtons = getConfigButtons(config);
        var activeButtonIds = Object.create(null);
        var allButtonIds = Object.create(null);

        activeButtons.forEach(function (buttonConfig) {
            activeButtonIds[buttonConfig.buttonId || BUTTON_ID] = true;
        });

        Object.keys(SUPER_ICON_CONFIG).forEach(function (name) {
            getConfigButtons(SUPER_ICON_CONFIG[name]).forEach(function (buttonConfig) {
                var buttonId = buttonConfig.buttonId || BUTTON_ID;
                if (allButtonIds[buttonId]) return;
                allButtonIds[buttonId] = true;

                if (activeButtonIds[buttonId]) return;
                var oldButton = document.getElementById(buttonId);
                if (oldButton && oldButton.classList.contains(ICON_CLASS)) {
                    clearIcon(oldButton);
                    if (buttonId === "antiSpiralVoidSkillBtn") oldButton.title = "Клавиша: R";
                }
            });
        });

        activeButtons.forEach(function (buttonConfig) {
            var buttonId = buttonConfig.buttonId || BUTTON_ID;
            var button = document.getElementById(buttonId);
            if (!button || !buttonConfig.image) return;

            button.classList.add(ICON_CLASS);
            var isAntiSpiral = characterName === "Антиспиральщик" || characterName === "Анти-спираль";
            setClass(button, ANTI_SPIRAL_ICON_CLASS, isAntiSpiral);

            var imageUrl = PRELOADED_IMAGE_URLS[buttonConfig.image] || buttonConfig.image;
            setStyle(button, "--mb-super-icon-image", 'url("' + imageUrl.replace(/"/g, "") + '")');

            var state = getRuntimeState(characterName, buttonConfig);
            var cooldownSeconds = Math.max(0, Math.ceil(Number(state.cooldownSeconds) || 0));
            var charges = state.charges;
            var chargeValue = Number(charges);
            var active = !!state.active;
            // Do not show an exhausted cross while an already-started skill is still running.
            var isEmpty = charges !== null && charges !== undefined &&
                Number.isFinite(chargeValue) && chargeValue <= 0 &&
                !active && cooldownSeconds <= 0;
            var isDisabled = !!button.disabled || cooldownSeconds > 0 || isEmpty;
            var chargePercent = Number(state.chargePercent);
            var hasChargeProgress = Number.isFinite(chargePercent) &&
                state.chargePercent !== null && state.chargePercent !== undefined;
            chargePercent = hasChargeProgress ? Math.max(0, Math.min(100, chargePercent)) : 0;
            var isCharging = hasChargeProgress && !active;

            setClass(button, COOLDOWN_CLASS, cooldownSeconds > 0);
            setClass(button, EMPTY_CLASS, isEmpty);
            setClass(button, ACTIVE_CLASS, active);
            setClass(button, CHARGING_CLASS, isCharging);
            setClass(button, DISABLED_CLASS, isDisabled);
            setStyle(button, "--mb-super-charge", isCharging ? chargePercent + "%" : "");
            setAttribute(button, "data-mb-cooldown", cooldownSeconds > 0 ? cooldownSeconds + "с" : "");
            setAttribute(button, "data-mb-charge", hasChargeProgress ? Math.floor(chargePercent) + "%" : "");
            var chargeBadge = charges !== null && charges !== undefined &&
                Number.isFinite(chargeValue) ? Math.max(0, Math.floor(chargeValue)) : null;
            if (chargeBadge !== null && chargeBadge > 0 && cooldownSeconds <= 0 && !isEmpty) {
                setAttribute(button, "data-mb-charges", chargeBadge);
            } else {
                button.removeAttribute("data-mb-charges");
            }

            var status = active ? "АКТИВНО"
                : cooldownSeconds > 0 ? "ПЕРЕЗАРЯДКА · " + cooldownSeconds + "с"
                : isEmpty ? "ЗАРЯДЫ ИСЧЕРПАНЫ"
                : hasChargeProgress && chargePercent < 100 ? "ЗАРЯД · " + Math.floor(chargePercent) + "%"
                : isDisabled ? (state.disabledReason || "НЕДОСТУПНО")
                : "ГОТОВО";
            var label = buttonConfig.label || characterName;
            var chargeHint = chargeBadge !== null ? " · зарядов: " + chargeBadge : "";
            setAttribute(button, "data-mb-state", status);
            setAttribute(button, "aria-label", label + " · " + status + chargeHint);
            var fullTitle = label + " · " + status + chargeHint;
            if (button.title !== fullTitle) button.title = fullTitle;
        });
    }

    function installRendererHook() {
        var originalUpdate = window.updateSuperButton;
        if (typeof originalUpdate !== "function" || originalUpdate._mbSuperIconsWrapped) {
            applySuperIcon();
            return;
        }

        var wrappedUpdate = function () {
            var result = originalUpdate.apply(this, arguments);
            applySuperIcon();
            return result;
        };
        wrappedUpdate._mbSuperIconsWrapped = true;
        window.updateSuperButton = wrappedUpdate;
        applySuperIcon();
    }

    preloadImages();
    installRendererHook();

    // Retry hook installation in case another module replaces updateSuperButton later.
    // Rendering remains lightweight because applySuperIcon only writes changed DOM values.
    var rendererHookTimer = setInterval(function () {
        installRendererHook();
    }, 1000);

    // Public config is useful for diagnostics; add a character by editing the table above.
    window.MBSuperIconConfig = SUPER_ICON_CONFIG;
    window.MBSkillIconConfig = SUPER_ICON_CONFIG;
    window.MBRefreshSuperIcon = applySuperIcon;
    setInterval(applySuperIcon, 120);
    console.log("[SUPER ICON] Единый модуль иконок запущен.");
})();
