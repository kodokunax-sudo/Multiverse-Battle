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
        "Сайтама": {
            buttonId: "superBtn",
            image: "SUPER/Сайтама.png",
            label: "ОБЫЧНЫЙ УДАР"
        },
        "Всемогущий (прайм)": {
            buttonId: "superBtn",
            image: "SUPER/Олмайт урон.png",
            imageWhenHurricane: "SUPER/Ураган олмайт.png",
            label: "СИМВОЛ МИРА",
            labelWhenHurricane: "УРАГАН ВСЕМОГУЩЕГО"
        },
        "Зено": {
            buttonId: "superBtn",
            image: "SUPER/Зено.png",
            label: "СТИРАНИЕ"
        },
        "Луффи: Ника, Бог Солнца": {
            buttonId: "superBtn",
            image: "SUPER/Ника.png",
            label: "ОСВОБОЖДЕНИЕ"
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
        "Деку (100%)": {
            buttons: [
                {
                    buttonId: "superBtn",
                    image: "SUPER/деку 100%.png",
                    imageWhenRift: "SUPER/кулаки.png",
                    label: "ТРАНСФОРМАЦИЯ ДЕКУ 100%",
                    labelWhenRift: "РАЗЛОМ ДЕКУ",
                    stateSource: "dekuRift"
                },
                {
                    buttonId: "superBtnDeactivate",
                    image: "SUPER/Урон.png",
                    label: "СНЯТИЕ 100% ПОКРЫТИЯ"
                },
                {
                    buttonId: "superBtn2",
                    image: "SUPER/нога.png",
                    label: "РЫВОК ДЕКУ",
                    backgroundColor: "#B6FFE7",
                    stateSource: "dekuDash"
                }
            ]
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
    var READY_CLASS = "mb-super-icon-ready";
    var PRELOADED_IMAGES = Object.create(null);

    function encodeAssetRequestPath(path) {
        var value = String(path || "");
        var queryIndex = value.indexOf("?");
        var pathname = queryIndex >= 0 ? value.slice(0, queryIndex) : value;
        var query = queryIndex >= 0 ? value.slice(queryIndex) : "";
        return pathname.split("/").map(function(segment) {
            return encodeURIComponent(segment);
        }).join("/") + query;
    }

    var ANTI_SPIRAL_ICON_CLASS = "mb-anti-spiral-icon";

    // Общий шаблон для всех персонажей. Отличается только --mb-super-icon-image.
    var style = document.createElement("style");
    style.id = "mbSuperIconTemplate";
    style.textContent = [
        ".btn-super." + ICON_CLASS + ", .btn-void." + ICON_CLASS + " {",
        "  width:64px!important;height:64px!important;min-width:64px!important;",
        "  flex:0 0 64px!important;padding:0!important;box-sizing:border-box;",
        "  border:0!important;border-radius:0!important;outline:0!important;",
        "  clip-path:inset(0)!important;",
        "  background:transparent!important;",
        "  background-color:var(--mb-super-icon-background,transparent)!important;",
        "  background-image:var(--mb-super-icon-image)!important;",
        "  background-position:center center!important;background-size:auto 100%!important;",
        "  background-repeat:no-repeat!important;",
        "  color:transparent!important;font-size:0!important;line-height:0!important;",
        "  text-shadow:none!important;overflow:hidden;position:relative;",
        "  image-rendering:auto;",
        "  touch-action:manipulation;",
        "  -webkit-appearance:none;appearance:none;",
        "}",
        ".btn-super." + ICON_CLASS + " > .mb-super-icon-art, .btn-void." + ICON_CLASS + " > .mb-super-icon-art {",
        "  position:absolute!important;inset:0!important;width:100%!important;height:100%!important;",
        "  max-width:none!important;max-height:none!important;object-fit:contain!important;",
        "  display:block!important;z-index:0!important;pointer-events:none!important;",
        "}",
        "}",
        ".btn-super." + ICON_CLASS + ", .btn-void." + ICON_CLASS + " {",
        "  transform-origin:center;will-change:transform,filter;",
        "  transition:transform 150ms cubic-bezier(.2,.8,.2,1),filter 180ms ease;",
        "}",
        ".btn-super." + ICON_CLASS + "." + READY_CLASS + ", .btn-void." + ICON_CLASS + "." + READY_CLASS + " {",
        "  animation:mb-super-icon-float 2.6s ease-in-out infinite;",
        "}",
        "@keyframes mb-super-icon-float {",
        "  0%,100% { transform:translateY(0) scale(1); }",
        "  50% { transform:translateY(-2px) scale(1.025); }",
        "}",
        ".btn-super." + ICON_CLASS + ":hover, .btn-void." + ICON_CLASS + ":hover {",
        "  animation-play-state:paused!important;",
        "  transform:translateY(-3px) scale(1.08)!important;",
        "  filter:brightness(1.12) drop-shadow(0 0 7px rgba(100,190,255,.55))!important;",
        "}",
        ".btn-super." + ICON_CLASS + ":active, .btn-void." + ICON_CLASS + ":active {",
        "  animation-play-state:paused!important;",
        "  transform:translateY(1px) scale(.93)!important;",
        "  filter:brightness(.92)!important;",
        "}",
        ".btn-super." + ICON_CLASS + "." + COOLDOWN_CLASS + "::before,",
        ".btn-void." + ICON_CLASS + "." + COOLDOWN_CLASS + "::before {",
        '  content:"";position:absolute;inset:1px;border-radius:50%;',
        "  background:conic-gradient(from -90deg, #ffffff 0deg var(--mb-super-cooldown-angle, 0deg), rgba(255,255,255,.28) var(--mb-super-cooldown-angle, 0deg) 360deg);",
        "  -webkit-mask:radial-gradient(farthest-side, transparent calc(100% - 6px), #000 calc(100% - 5px));",
        "  mask:radial-gradient(farthest-side, transparent calc(100% - 6px), #000 calc(100% - 5px));",
        "  pointer-events:none;z-index:2;",
        "}",
        ".btn-super." + ICON_CLASS + "." + EMPTY_CLASS + ", .btn-void." + ICON_CLASS + "." + EMPTY_CLASS + " {",
        "  animation:none!important;",
        "}",
        "@media (prefers-reduced-motion:reduce) {",
        "  .btn-super." + ICON_CLASS + ", .btn-void." + ICON_CLASS + " { animation:none!important;transition:none!important; }",
        "  .btn-super." + ICON_CLASS + "." + COOLDOWN_CLASS + "::before, .btn-void." + ICON_CLASS + "." + COOLDOWN_CLASS + "::before { animation:none!important; }",
        "}",
        ".btn-super." + ICON_CLASS + "." + COOLDOWN_CLASS + ",",
        ".btn-void." + ICON_CLASS + "." + COOLDOWN_CLASS + " {",
        "  filter:none!important;opacity:1!important;",
        '  background-image:linear-gradient(rgba(0,0,0,.48),rgba(0,0,0,.48)),var(--mb-super-icon-image)!important;',
        "  background-size:100% 100%,auto 100%!important;",
        "  background-position:center center,center center!important;",
        "  background-repeat:no-repeat,no-repeat!important;",
        "}",
        ".btn-super." + ICON_CLASS + "." + COOLDOWN_CLASS + "::after,",
        ".btn-void." + ICON_CLASS + "." + COOLDOWN_CLASS + "::after {",
        '  content:attr(data-mb-cooldown);',
        "  position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);",
        "  min-width:31px;height:23px;padding:2px 4px;display:flex;align-items:center;justify-content:center;",
        "  border-radius:7px;background:rgba(0,0,0,.78)!important;color:#fff;font-size:15px;font-weight:900;line-height:1;",
        "  text-shadow:0 1px 3px #000;clip-path:none;pointer-events:none;z-index:3;",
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
        ".mb-super-charges-badge {",
        "  position:absolute;right:2px;bottom:2px;z-index:5;min-width:25px;height:15px;",
        "  padding:1px 3px;display:flex;align-items:center;justify-content:center;",
        "  border:1px solid rgba(255,255,255,.92);border-radius:6px;",
        "  background:rgba(5,10,18,.92);color:#fff;",
        "  font:900 9px/1 Nunito,Arial,sans-serif;letter-spacing:-.25px;",
        "  text-shadow:0 1px 2px #000;pointer-events:none;white-space:nowrap;",
        "  box-shadow:0 1px 4px rgba(0,0,0,.7);",
        "}",
        ".mb-super-charges-badge[data-empty='true'] {",
        "  border-color:#ff7777;color:#ffb0b0;",
        "}",
        ".btn-super.mb-super-cooldown-host, .btn-void.mb-super-cooldown-host {",
        "  position:relative!important;overflow:visible!important;",
        "}",
        ".mb-super-cooldown-badge {",
        "  position:absolute;top:-11px;right:-11px;width:33px;height:33px;border-radius:50%;",
        "  display:grid;place-items:center;z-index:30;pointer-events:none;",
        "  background:conic-gradient(from -90deg, #ffffff 0deg var(--mb-super-cooldown-angle, 0deg), rgba(255,255,255,.32) var(--mb-super-cooldown-angle, 0deg) 360deg);",
        "  box-shadow:0 0 0 1px rgba(255,255,255,.6),0 1px 8px rgba(0,0,0,.85);",
        "}",
        ".mb-super-cooldown-badge::before {",
        '  content:"";position:absolute;inset:3px;border-radius:50%;background:#101522;',
        "}",
        ".mb-super-cooldown-badge::after {",
        "  content:attr(data-seconds);position:relative;z-index:1;color:#fff;",
        "  font:900 9px/1 Nunito,Arial,sans-serif;text-shadow:0 1px 2px #000;",
        "}",
        "@media (prefers-reduced-motion:reduce) {",
        "  .mb-super-cooldown-badge { transition:none!important; }",
        "}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(style);

    // У Антиспиральщика остаётся движение, но без свечения и теней.
    var antiSpiralStyle = document.createElement("style");
    antiSpiralStyle.id = "mbAntiSpiralIconNoHighlight";
    antiSpiralStyle.textContent = [
        "#superBtn." + ANTI_SPIRAL_ICON_CLASS + "." + READY_CLASS + ",",
        "#antiSpiralVoidSkillBtn." + ANTI_SPIRAL_ICON_CLASS + "." + READY_CLASS + " {",
        "  animation:mb-anti-spiral-icon-float 3s ease-in-out infinite;",
        "  box-shadow:none!important;",
        "}",
        "@keyframes mb-anti-spiral-icon-float {",
        "  0%,100% { transform:translateY(0) scale(1); }",
        "  50% { transform:translateY(-1.5px) scale(1.018); }",
        "}",
        "#superBtn." + ANTI_SPIRAL_ICON_CLASS + ":hover,",
        "#antiSpiralVoidSkillBtn." + ANTI_SPIRAL_ICON_CLASS + ":hover {",
        "  animation-play-state:paused!important;",
        "  transform:translateY(-2px) scale(1.055)!important;",
        "  filter:brightness(1.08)!important;box-shadow:none!important;",
        "}",
        "#superBtn." + ANTI_SPIRAL_ICON_CLASS + ":active,",
        "#antiSpiralVoidSkillBtn." + ANTI_SPIRAL_ICON_CLASS + ":active {",
        "  animation-play-state:paused!important;",
        "  transform:translateY(1px) scale(.94)!important;",
        "  filter:brightness(.94)!important;box-shadow:none!important;",
        "}",
        "@media (prefers-reduced-motion:reduce) {",
        "  #superBtn." + ANTI_SPIRAL_ICON_CLASS + ",",
        "  #antiSpiralVoidSkillBtn." + ANTI_SPIRAL_ICON_CLASS + " { animation:none!important;transition:none!important; }",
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
        "SUPER/часы1.png",
        "SUPER/деку 100%.png",
        "SUPER/кулаки.png",
        "SUPER/Урон.png",
        "SUPER/нога.png",
        "SUPER/Сайтама.png",
        "SUPER/Олмайт урон.png",
        "SUPER/Ураган олмайт.png",
        "SUPER/Зено.png",
        "SUPER/Ника.png",
        "SUPER/Спидозные ножи.png",
        "SUPER/Грязные пятки Дио.png"
    ];
    window.MBSuperIconAssets = SUPER_ICON_ASSETS.slice();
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

    function preloadSingleImage(imagePath, attempt) {
        if (!imagePath || PRELOADED_IMAGE_URLS[imagePath] || PRELOADED_IMAGES[imagePath]) return;

        attempt = Math.max(0, Number(attempt) || 0);
        var image = new Image();
        image.decoding = "async";
        image.onload = function () {
            PRELOADED_IMAGE_URLS[imagePath] = removeCheckerboardBackground(image);
            PRELOADED_IMAGES[imagePath] = image;
            applySuperIcon();
            console.log("[SUPER ICON] Image loaded:", imagePath);
        };
        image.onerror = function () {
            var nextAttempt = attempt + 1;
            var delay = Math.min(30000, 1500 * Math.pow(2, Math.min(nextAttempt - 1, 5)));
            console.error("[SUPER ICON] Failed to load. Retrying in " + Math.round(delay / 1000) + "s:", imagePath);
            // Keep the failed Image as a guard during the backoff period.
            // Remove it only when the scheduled retry is actually due.
            setTimeout(function () {
                if (PRELOADED_IMAGE_URLS[imagePath]) return;
                if (PRELOADED_IMAGES[imagePath] === image) delete PRELOADED_IMAGES[imagePath];
                preloadSingleImage(imagePath, nextAttempt);
            }, delay);
        };

        var requestPath = imagePath;
        if (attempt > 0) {
            requestPath += (requestPath.indexOf("?") === -1 ? "?" : "&") +
                "mbretry=" + attempt + "-" + Date.now();
        }
        image.src = encodeAssetRequestPath(requestPath);
        PRELOADED_IMAGES[imagePath] = image;
    }

    function preloadImages() {
        var imagePaths = SUPER_ICON_ASSETS.slice();
        Object.keys(SUPER_ICON_CONFIG).forEach(function (characterName) {
            getConfigButtons(SUPER_ICON_CONFIG[characterName]).forEach(function (buttonConfig) {
                if (buttonConfig.image && imagePaths.indexOf(buttonConfig.image) < 0) imagePaths.push(buttonConfig.image);
                if (buttonConfig.imageWhenRift && imagePaths.indexOf(buttonConfig.imageWhenRift) < 0) imagePaths.push(buttonConfig.imageWhenRift);
            });
        });
        imagePaths.forEach(function (imagePath) {
            if (!imagePath || PRELOADED_IMAGES[imagePath] || PRELOADED_IMAGE_URLS[imagePath]) return;
            preloadSingleImage(imagePath, 0);
        });
    }

    function getCurrentCharacterName() {
        function readCardName(card) {
            if (typeof card === "string") return card;
            return card && typeof card.name === "string" ? card.name : "";
        }

        // The current fight card is authoritative. Never fall through to a
        // different, stale card just because that other card has an icon.
        try {
            if (typeof window.MBGetSuperIconCurrentCard === "function") {
                var currentFightCard = readCardName(window.MBGetSuperIconCurrentCard());
                if (currentFightCard) return currentFightCard;
            }
        } catch (e) {}
        try {
            if (typeof window.getSuperMainCardForCurrentFight === "function") {
                var superCard = readCardName(window.getSuperMainCardForCurrentFight());
                if (superCard) return superCard;
            }
        } catch (e) {}
        try {
            if (typeof window.getMainCard === "function") {
                var mainCard = readCardName(window.getMainCard());
                if (mainCard) return mainCard;
            }
        } catch (e) {}
        try {
            if (typeof window.getSecretHeartMainCardName === "function") {
                var secretHeartCard = window.getSecretHeartMainCardName();
                if (typeof secretHeartCard === "string" && secretHeartCard) return secretHeartCard;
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
                return window.MBGetSuperIconRuntimeState(characterName, buttonConfig) || {};
            }
        } catch (e) {}
        return {};
    }

    function updateCooldownOverlay(button, state, isIcon) {
        var nowMs = Date.now();
        var secondsFromState = Math.max(0, Number(state && state.cooldownSeconds) || 0);
        var remainingMs = Number(state && state.cooldownRemainingMs);
        if (!Number.isFinite(remainingMs)) remainingMs = secondsFromState * 1000;
        remainingMs = Math.max(0, remainingMs);

        if (remainingMs <= 0 && secondsFromState > 0) {
            remainingMs = secondsFromState * 1000;
        }

        if (remainingMs <= 0) {
            button.classList.remove(COOLDOWN_CLASS, "mb-super-cooldown-host");
            button.removeAttribute("data-mb-cooldown");
            button.style.removeProperty("--mb-super-cooldown-angle");
            var oldBadge = button.querySelector(".mb-super-cooldown-badge");
            if (oldBadge) oldBadge.remove();
            button.__mbCooldownTracking = null;
            return { seconds: 0, remainingMs: 0, progress: 0 };
        }

        var totalMs = Number(state && state.cooldownTotalMs);
        if (!(Number.isFinite(totalMs) && totalMs > 0)) {
            var tracking = button.__mbCooldownTracking;
            if (!tracking || tracking.endAt < nowMs - 250) {
                tracking = { endAt: nowMs + remainingMs, totalMs: remainingMs };
                button.__mbCooldownTracking = tracking;
            } else if (remainingMs > tracking.endAt - nowMs + 500) {
                tracking.endAt = nowMs + remainingMs;
                tracking.totalMs = Math.max(tracking.totalMs, remainingMs);
            }
            totalMs = tracking.totalMs;
            remainingMs = Math.max(0, tracking.endAt - nowMs);
        } else {
            button.__mbCooldownTracking = null;
        }

        totalMs = Math.max(totalMs, remainingMs);
        var progress = Math.max(0, Math.min(1, 1 - remainingMs / totalMs));
        var seconds = Math.ceil(remainingMs / 1000);
        var progressText = (progress * 360).toFixed(1) + "deg";

        if (isIcon) {
            button.classList.add(COOLDOWN_CLASS);
            button.classList.remove("mb-super-cooldown-host");
            button.style.setProperty("--mb-super-cooldown-angle", progressText);
            button.setAttribute("data-mb-cooldown", seconds + "с");
            var badge = button.querySelector(".mb-super-cooldown-badge");
            if (badge) badge.remove();
        } else {
            button.classList.remove(COOLDOWN_CLASS);
            button.classList.add("mb-super-cooldown-host");
            button.style.removeProperty("--mb-super-cooldown-angle");
            button.removeAttribute("data-mb-cooldown");
            var badge = button.querySelector(".mb-super-cooldown-badge");
            if (!badge) {
                badge = document.createElement("span");
                badge.className = "mb-super-cooldown-badge";
                badge.setAttribute("aria-hidden", "true");
                button.appendChild(badge);
            }
            badge.style.setProperty("--mb-super-cooldown-angle", progressText);
            badge.setAttribute("data-seconds", seconds + "с");
        }

        return { seconds: seconds, remainingMs: remainingMs, progress: progress };
    }

    function clearCooldownOverlay(button) {
        if (!button) return;
        button.classList.remove(COOLDOWN_CLASS, "mb-super-cooldown-host");
        button.removeAttribute("data-mb-cooldown");
        button.style.removeProperty("--mb-super-cooldown-angle");
        var badge = button.querySelector(".mb-super-cooldown-badge");
        if (badge) badge.remove();
        button.__mbCooldownTracking = null;
    }

    function updateChargesBadge(button, state) {
        var current = Number(state && state.charges);
        var maximum = Number(state && state.maxCharges);
        var existing = button.querySelector(".mb-super-charges-badge");

        if (!Number.isFinite(current) || !Number.isFinite(maximum) || maximum <= 0) {
            if (existing) existing.remove();
            return null;
        }

        current = Math.max(0, Math.min(maximum, Math.floor(current)));
        maximum = Math.max(1, Math.floor(maximum));

        var badge = existing;
        if (!badge) {
            badge = document.createElement("span");
            badge.className = "mb-super-charges-badge";
            badge.setAttribute("aria-hidden", "true");
            button.appendChild(badge);
        }
        badge.textContent = current + "/" + maximum;
        badge.setAttribute("data-empty", current <= 0 ? "true" : "false");
        badge.title = "Осталось применений SUPER: " + current + "/" + maximum;
        return { current: current, maximum: maximum };
    }

    function clearIcon(button) {
        var oldIconArt = button.querySelector(".mb-super-icon-art");
        if (oldIconArt) oldIconArt.remove();
        button.classList.remove(ICON_CLASS, COOLDOWN_CLASS, EMPTY_CLASS, READY_CLASS);
        button.style.removeProperty("--mb-super-icon-image");
        button.style.removeProperty("--mb-super-icon-background");
        button.style.removeProperty("--mb-super-cooldown-angle");
        button.removeAttribute("data-mb-cooldown");
        var oldChargesBadge = button.querySelector(".mb-super-charges-badge");
        if (oldChargesBadge) oldChargesBadge.remove();

        // Не стираем title/aria-label, если их установила логика самой способности.
        // Удаляем только значения, которыми ранее владел этот модуль иконок.
        var iconTitle = button.getAttribute("data-mb-super-icon-title");
        if (iconTitle !== null && button.getAttribute("title") === iconTitle) {
            button.removeAttribute("title");
        }
        button.removeAttribute("data-mb-super-icon-title");

        var iconAriaLabel = button.getAttribute("data-mb-super-icon-aria-label");
        if (iconAriaLabel !== null && button.getAttribute("aria-label") === iconAriaLabel) {
            button.removeAttribute("aria-label");
        }
        button.removeAttribute("data-mb-super-icon-aria-label");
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

        // Снимаем иконки с кнопок, которые не принадлежат текущей карте.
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

        // Любое число навыков одной карты проходит через один шаблон.
        activeButtons.forEach(function (buttonConfig) {
            var buttonId = buttonConfig.buttonId || BUTTON_ID;
            var button = document.getElementById(buttonId);
            if (!button || !buttonConfig.image) return;

            button.classList.add(ICON_CLASS);
            var isAntiSpiral = characterName === "Антиспиральщик" || characterName === "Анти-спираль";
            button.classList.toggle(ANTI_SPIRAL_ICON_CLASS, isAntiSpiral);
            var isDekuRift = characterName === "Деку (100%)" && /РАЗЛОМ/.test(button.textContent || "");
            var isAllmightHurricane = characterName === "Всемогущий (прайм)" &&
                buttonId === BUTTON_ID && /УРАГАН/.test(button.textContent || "");
            var selectedImage = isDekuRift && buttonConfig.imageWhenRift
                ? buttonConfig.imageWhenRift
                : (isAllmightHurricane && buttonConfig.imageWhenHurricane
                    ? buttonConfig.imageWhenHurricane
                    : buttonConfig.image);
            // Only preload the icon currently needed by the equipped/active card.
            // Other characters' icons stay on the network until that card is used.
            preloadSingleImage(selectedImage, 0);
            var imageUrl = PRELOADED_IMAGE_URLS[selectedImage] || encodeAssetRequestPath(selectedImage);
            button.style.setProperty("--mb-super-icon-image", 'url("' + imageUrl.replace(/"/g, "") + '")');
            var iconArt = button.querySelector(".mb-super-icon-art");
            if (!iconArt) {
                iconArt = document.createElement("img");
                iconArt.className = "mb-super-icon-art";
                iconArt.alt = "";
                iconArt.setAttribute("aria-hidden", "true");
                button.insertBefore(iconArt, button.firstChild);
            }
            if (iconArt.getAttribute("data-mb-icon-path") !== selectedImage) {
                iconArt.setAttribute("data-mb-icon-path", selectedImage);
                iconArt.src = imageUrl;
            }
            if (buttonConfig.backgroundColor) {
                button.style.setProperty("--mb-super-icon-background", buttonConfig.backgroundColor);
            } else {
                button.style.removeProperty("--mb-super-icon-background");
            }

            var state = getRuntimeState(characterName, buttonConfig);
            var cooldownView = updateCooldownOverlay(button, state, true);
            var cooldownSeconds = cooldownView.seconds;
            var chargeView = updateChargesBadge(button, state);
            var charges = state.charges;
            // While a cooldown is running, show its timer first. Show the empty mark
            // only after the cooldown ends and the skill still has no charges.
            var isEmpty = charges !== null && charges !== undefined &&
                Number.isFinite(Number(charges)) && Number(charges) <= 0 && cooldownSeconds <= 0;

            button.classList.toggle(EMPTY_CLASS, isEmpty);
            button.classList.toggle(READY_CLASS, cooldownSeconds <= 0 && !isEmpty);
            var iconAriaLabel = (isDekuRift && buttonConfig.labelWhenRift) || buttonConfig.label || characterName;
            button.setAttribute("data-mb-super-icon-aria-label", iconAriaLabel);
            button.setAttribute("aria-label", iconAriaLabel);
            var iconTitle = cooldownSeconds > 0
                ? iconAriaLabel + " · " + cooldownSeconds + "с"
                : (isEmpty
                    ? iconAriaLabel + " · заряды закончились"
                    : iconAriaLabel);
            if (chargeView) {
                iconTitle += " · осталось SUPER: " + chargeView.current + "/" + chargeView.maximum;
            }
            button.setAttribute("data-mb-super-icon-title", iconTitle);
            button.title = iconTitle;
        });

        // The default SUPER button (for example Pucci's text button) also gets
        // a compact circular countdown badge without replacing its normal label.
        var mainButtonHasIcon = activeButtons.some(function (buttonConfig) {
            return (buttonConfig.buttonId || BUTTON_ID) === BUTTON_ID;
        });
        var mainSuperButton = document.getElementById(BUTTON_ID);
        if (mainSuperButton && !mainButtonHasIcon && characterName) {
            var mainState = getRuntimeState(characterName, null);
            updateCooldownOverlay(mainSuperButton, mainState, false);
        } else if (mainSuperButton && !mainButtonHasIcon) {
            clearCooldownOverlay(mainSuperButton);
        }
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

    // The full icon catalogue is intentionally not preloaded at page startup.
    installRendererHook();

    // Public config is useful for diagnostics; add a character by editing the table above.
    window.MBSuperIconConfig = SUPER_ICON_CONFIG;
    window.MBSkillIconConfig = SUPER_ICON_CONFIG;
    window.MBRefreshSuperIcon = applySuperIcon;
    setInterval(applySuperIcon, 180);
    console.log("[SUPER ICON] Единый модуль иконок запущен.");
})();
