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

    var SUPER_ICON_CONFIG = {
        "Борос": {
            image: "SUPER/хилка.png",
            label: "РЕГЕНЕРАЦИЯ"
        },
        "Космический Гароу": {
            image: "SUPER/часы.png",
            label: "ПОТОК ВСЕЛЕННОЙ"
        },
        "Такаба": {
            image: "SUPER/лол.png",
            label: "ШУТКА ТАКАБЫ"
        },
        "Кайдо": {
            image: "SUPER/сакэ.png",
            label: "SUPER КАЙДО"
        }
    };

    var SKILL_ICON_CONFIG = {
        "Антиспиральщик": {
            buttonId: "antiSpiralVoidSkillBtn",
            image: "SUPER/спираль.png",
            label: "БЕЗДНА"
        },
        "Анти-спираль": {
            buttonId: "antiSpiralVoidSkillBtn",
            image: "SUPER/спираль.png",
            label: "БЕЗДНА"
        }
    };

    var BUTTON_ID = "superBtn";
    var ICON_CLASS = "mb-super-icon";
    var COOLDOWN_CLASS = "mb-super-icon-cooldown";
    var EMPTY_CLASS = "mb-super-icon-empty";
    var PRELOADED_IMAGES = Object.create(null);

    // Общий шаблон для всех персонажей. Отличается только --mb-super-icon-image.
    var style = document.createElement("style");
    style.id = "mbSuperIconTemplate";
    style.textContent = [
        ".btn-super." + ICON_CLASS + ", .btn-void." + ICON_CLASS + " {",
        "  width:64px!important;height:64px!important;min-width:64px!important;",
        "  flex:0 0 64px!important;padding:0!important;box-sizing:border-box;",
        "  border:0!important;border-radius:0!important;outline:0!important;",
        "  clip-path:none!important;box-shadow:none!important;",
        "  background-color:transparent!important;",
        "  background-image:var(--mb-super-icon-image)!important;",
        "  background-position:center!important;background-size:contain!important;",
        "  background-repeat:no-repeat!important;",
        "  color:transparent!important;font-size:0!important;line-height:0!important;",
        "  text-shadow:none!important;overflow:hidden;position:relative;",
        "  image-rendering:pixelated;image-rendering:crisp-edges;",
        "  touch-action:manipulation;animation:none!important;",
        "  opacity:1!important;filter:none!important;",
        "  -webkit-appearance:none;appearance:none;",
        "}",
        ".btn-super." + ICON_CLASS + ":hover,",
        ".btn-super." + ICON_CLASS + ":active,",
        ".btn-void." + ICON_CLASS + ":hover,",
        ".btn-void." + ICON_CLASS + ":active {",
        "  transform:none!important;box-shadow:none!important;filter:none!important;",
        "}",
        ".btn-super." + ICON_CLASS + ":disabled,",
        ".btn-void." + ICON_CLASS + ":disabled {",
        "  opacity:1!important;filter:none!important;cursor:not-allowed;",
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
        "  text-shadow:0 1px 3px #000,0 0 5px #000;clip-path:none;",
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
        "  text-shadow:0 1px 3px #000,0 0 5px #000;clip-path:none;",
        "}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(style);

    function preloadImages() {
        [SUPER_ICON_CONFIG, SKILL_ICON_CONFIG].forEach(function (configSet) {
            Object.keys(configSet).forEach(function (characterName) {
                var imagePath = configSet[characterName].image;
                if (PRELOADED_IMAGES[imagePath]) return;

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
        try {
            var card = typeof window.MBGetSuperIconCurrentCard === "function"
                ? window.MBGetSuperIconCurrentCard() : null;

            if (!card && typeof window.getSuperMainCardForCurrentFight === "function") {
                card = window.getSuperMainCardForCurrentFight();
            }
            if (!card && typeof window.getMainCard === "function") {
                card = window.getMainCard();
            }
            if (card && typeof card.name === "string") return card.name;

            if (typeof window.getSecretHeartMainCardName === "function") {
                var currentName = window.getSecretHeartMainCardName();
                if (typeof currentName === "string") return currentName;
            }
        } catch (e) {}
        return "";
    }

    function getRuntimeState(characterName) {
        try {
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
        var button = document.getElementById(BUTTON_ID);
        if (button) {
            var characterName = getCurrentCharacterName();
            var config = SUPER_ICON_CONFIG[characterName];
            if (!config) {
                clearIcon(button);
            } else {
                button.classList.add(ICON_CLASS);
                button.style.setProperty("--mb-super-icon-image", 'url("' + config.image.replace(/"/g, "") + '")');

                var state = getRuntimeState(characterName);
                var cooldownSeconds = Math.max(0, Number(state.cooldownSeconds) || 0);
                var charges = state.charges;
                var isEmpty = charges !== null && charges !== undefined && Number(charges) <= 0;

                button.classList.toggle(COOLDOWN_CLASS, cooldownSeconds > 0);
                button.classList.toggle(EMPTY_CLASS, isEmpty);
                button.setAttribute("data-mb-cooldown", cooldownSeconds > 0 ? cooldownSeconds + "с" : "");
                button.setAttribute("aria-label", config.label);
                button.title = cooldownSeconds > 0
                    ? config.label + " · " + cooldownSeconds + "с"
                    : (isEmpty ? config.label + " · заряды закончились" : config.label);
            }
        }

        applySkillIcon();
    }

    function applySkillIcon() {
        var characterName = getCurrentCharacterName();
        var config = SKILL_ICON_CONFIG[characterName];
        if (!config) {
            var oldButton = document.getElementById("antiSpiralVoidSkillBtn");
            if (oldButton && oldButton.classList.contains(ICON_CLASS)) {
                clearIcon(oldButton);
                oldButton.title = "Клавиша: R";
            }
            return;
        }

        var button = document.getElementById(config.buttonId);
        if (!button) return;

        button.classList.add(ICON_CLASS);
        button.style.setProperty("--mb-super-icon-image", 'url("' + config.image.replace(/"/g, "") + '")');

        // Кнопка навыка сама обновляет текст с длительностью поля и перезарядкой.
        // Считываем этот отсчёт, чтобы иконка показывала те же секунды.
        var buttonText = String(button.textContent || "");
        var cooldownMatch = buttonText.match(/(?:·|\()\s*(\d+)\s*с/i);
        var cooldownSeconds = cooldownMatch ? Math.max(0, parseInt(cooldownMatch[1], 10) || 0) : 0;
        var isEmpty = /(?:^|\D)0\s*\/\s*5(?:\D|$)/.test(buttonText);

        button.classList.toggle(COOLDOWN_CLASS, cooldownSeconds > 0);
        button.classList.toggle(EMPTY_CLASS, isEmpty);
        button.setAttribute("data-mb-cooldown", cooldownSeconds > 0 ? cooldownSeconds + "с" : "");
        button.setAttribute("aria-label", config.label);
        button.title = cooldownSeconds > 0
            ? config.label + " · " + cooldownSeconds + "с"
            : (isEmpty ? config.label + " · лимит применений исчерпан" : config.label);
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
    window.MBSkillIconConfig = SKILL_ICON_CONFIG;
    window.MBRefreshSuperIcon = applySuperIcon;
    setInterval(applySuperIcon, 180);
    console.log("[SUPER ICON] Единый модуль иконок запущен.");
})();
