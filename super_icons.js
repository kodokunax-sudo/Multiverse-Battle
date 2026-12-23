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
        "  background-color:transparent!important;",
        "  background-image:var(--mb-super-icon-image)!important;",
        "  background-position:center!important;background-size:contain!important;",
        "  background-repeat:no-repeat!important;",
        "  color:transparent!important;font-size:0!important;line-height:0!important;",
        "  text-shadow:none!important;overflow:hidden;position:relative;",
        "  image-rendering:pixelated;image-rendering:crisp-edges;",
        "  touch-action:manipulation;",
        "  -webkit-appearance:none;appearance:none;",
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
        "  animation:none!important;box-shadow:none!important;filter:none!important;transform:none!important;",
        "}",
        "#superBtn." + ANTI_SPIRAL_ICON_CLASS + ":active,",
        "#antiSpiralVoidSkillBtn." + ANTI_SPIRAL_ICON_CLASS + ":active {",
        "  box-shadow:none!important;filter:none!important;",
        "}"
    ].join("\\n");
    (document.head || document.documentElement).appendChild(antiSpiralStyle);

    function getConfigButtons(config) {
        return config && Array.isArray(config.buttons) ? config.buttons : (config ? [config] : []);
    }

    function preloadImages() {
        Object.keys(SUPER_ICON_CONFIG).forEach(function (characterName) {
            getConfigButtons(SUPER_ICON_CONFIG[characterName]).forEach(function (buttonConfig) {
                var imagePath = buttonConfig.image;
                if (!imagePath || PRELOADED_IMAGES[imagePath]) return;

                var image = new Image();
                image.decoding = "async";
                image.onload = function () {
                    console.log("[SUPER ICON] Загружена иконка: " + characterName + " → " + imagePath);
                };
                image.onerror = function () {
                    console.error("[SUPER ICON] Не удалось загрузить файл: " + imagePath);
                };
                image.src = imagePath;
                PRELOADED_IMAGES[imagePath] = image;
            });
        });
    }

    function getCurrentCharacterName() {
        var candidates = [];

        function addName(value) {
            if (typeof value === "string" && value && candidates.indexOf(value) < 0) {
                candidates.push(value);
            }
        }
        function addCard(card) {
            if (card && typeof card.name === "string") addName(card.name);
        }

        // Разные режимы игры могут возвращать карту через разные API.
        // Сначала ищем точное совпадение среди всех источников, чтобы
        // дополнительная карта не терялась из-за другого активного объекта.
        try {
            if (typeof window.MBGetSuperIconCurrentCard === "function") {
                addCard(window.MBGetSuperIconCurrentCard());
            }
        } catch (e) {}
        try {
            if (typeof window.getSuperMainCardForCurrentFight === "function") {
                addCard(window.getSuperMainCardForCurrentFight());
            }
        } catch (e) {}
        try {
            if (typeof window.getMainCard === "function") {
                addCard(window.getMainCard());
            }
        } catch (e) {}
        try {
            if (typeof window.getSecretHeartMainCardName === "function") {
                addName(window.getSecretHeartMainCardName());
            }
        } catch (e) {}

        for (var i = 0; i < candidates.length; i++) {
            if (Object.prototype.hasOwnProperty.call(SUPER_ICON_CONFIG, candidates[i])) {
                return candidates[i];
            }
        }
        return candidates.length ? candidates[0] : "";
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
        button.classList.remove(ICON_CLASS, COOLDOWN_CLASS, EMPTY_CLASS);
        button.style.removeProperty("--mb-super-icon-image");
        button.removeAttribute("data-mb-cooldown");
        button.removeAttribute("aria-label");
        button.removeAttribute("title");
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
            button.style.setProperty("--mb-super-icon-image", 'url("' + buttonConfig.image.replace(/"/g, "") + '")');

            var state = getRuntimeState(characterName, buttonConfig);
            var cooldownSeconds = Math.max(0, Math.ceil(Number(state.cooldownSeconds) || 0));
            var charges = state.charges;
            var isEmpty = charges !== null && charges !== undefined &&
                Number.isFinite(Number(charges)) && Number(charges) <= 0;

            button.classList.toggle(COOLDOWN_CLASS, cooldownSeconds > 0);
            button.classList.toggle(EMPTY_CLASS, isEmpty);
            button.setAttribute("data-mb-cooldown", cooldownSeconds > 0 ? cooldownSeconds + "с" : "");
            button.setAttribute("aria-label", buttonConfig.label || characterName);
            button.title = cooldownSeconds > 0
                ? (buttonConfig.label || characterName) + " · " + cooldownSeconds + "с"
                : (isEmpty
                    ? (buttonConfig.label || characterName) + " · заряды закончились"
                    : (buttonConfig.label || characterName));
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

    // Public config is useful for diagnostics; add a character by editing the table above.
    window.MBSuperIconConfig = SUPER_ICON_CONFIG;
    window.MBSkillIconConfig = SUPER_ICON_CONFIG;
    window.MBRefreshSuperIcon = applySuperIcon;
    setInterval(applySuperIcon, 180);
    console.log("[SUPER ICON] Единый модуль иконок запущен.");
})();
