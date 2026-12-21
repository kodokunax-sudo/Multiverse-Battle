// ============================================================
// MULTIVERSE BATTLE — CONTEXT-AWARE TUTORIAL v3.0
// Автозапуск только на новом слоте. Код ОБУЧЕНИЕ перезапускает весь тур.
// ============================================================
(function () {
    "use strict";

    const VERSION = 4;
    if (window.MBTutorial && window.MBTutorial.version >= VERSION) return;

    const INTRO_STEPS = [
        {
            target: "#collectionGrid",
            title: "Твоя коллекция",
            text: "Здесь находятся твои карты. В начале игры у тебя уже есть несколько персонажей. Выбирай карту, чтобы посмотреть её характеристики."
        },
        {
            target: "#teamList",
            title: "Основной отряд",
            text: "Здесь собран отряд, который участвует в обычных боях. Можно выставить до 6 карт. Состав отряда влияет на то, какие способности помогут тебе в бою."
        },
        {
            target: 'button.tab-btn[data-tab="battle"]',
            title: "Переходим к битве",
            text: "Нажми «Открыть». Во вкладке «Битва» проходит основная игра: побеждай врагов, проходи волны и добирайся до боссов.",
            action: "navigate"
        },
        {
            target: "#enemyContainer",
            title: "Текущий противник",
            text: "Здесь отображается враг, которого нужно победить, и его оставшееся здоровье. После победы игра перейдёт к следующей волне."
        },
        {
            target: "#clickArea",
            title: "Атакуй",
            text: "Нажми на эту область, чтобы нанести обычный удар. Победи противника и продолжай проходить волны.",
            action: "demonstrate"
        }
    ];

    const BOSS_NOTICE_STEPS = [
        {
            target: null,
            title: "Доступен отдельный бой с боссом",
            text: "",
            action: "bossLaunch",
            availability: "Обычные мини-боссы появляются на каждой 10-й волне, но отдельные аренные бои доступны только на специальных босс-вехах. Первая такая возможность появляется на 50-й волне. Уникальные боссы могут иметь собственные кнопки и отдельные правила."
        }
    ];

    const BOSS_ARENA_STEPS = [
        {
            target: "#arenaBossName",
            title: "Начался бой с боссом",
            text: "Это имя босса и текущая фаза боя. Следи за надписью: она подсказывает, что делать сейчас."
        },
        {
            target: "#arenaHP",
            title: "Здоровье босса и таймер",
            text: "Здесь отображаются оставшееся HP босса и время текущей фазы. Твоя задача — пережить атаки и наносить урон в окна для контратаки."
        },
        {
            target: "#arenaCanvas",
            title: "Фаза уклонения",
            text: "Во время этой фазы управляй сердцем внутри арены и уворачивайся от атак. На компьютере используй WASD или стрелки. На телефоне двигай сердце касанием и перетаскиванием либо используй экранный джойстик."
        },
        {
            target: "#arenaCanvas",
            title: "Фаза атаки",
            text: "После уклонения появятся цели внутри арены. Когда надпись босса сменится на «БЕЙ!», быстро нажимай по этим целям. На атаку даётся короткое время, а точность влияет на нанесённый боссу урон."
        },
        {
            target: "#arenaSkillHint",
            title: "Способности персонажа",
            text: "Под ареной отображаются подсказки по клавишам. Используй только те кнопки навыков, которые действительно появились для выбранной карты: набор способностей у персонажей различается."
        },
        {
            target: "#arenaCanvas",
            title: "Повторяй цикл до победы",
            text: "Бой чередует уклонение и контратаку. Сохраняй здоровье, двигайся во время опасных атак и используй короткие окна, чтобы наносить урон. Уникальные боссы могут добавлять собственные правила."
        }
    ];

    const style = document.createElement("style");
    style.textContent = [
        "#mbBasicTutorialTour{position:fixed;inset:0;z-index:100500;pointer-events:none;font-family:Nunito,Arial,sans-serif;}",
        "#mbBasicTutorialTour[hidden]{display:none!important;}",
        ".mb-tutorial-shade{position:fixed;background:rgba(3,5,12,.80);pointer-events:auto;}",
        "#mbTutorialPanel{position:fixed;left:50%;transform:translateX(-50%);width:min(540px,calc(100vw - 24px));max-height:43vh;overflow:auto;box-sizing:border-box;padding:17px 18px;border:1px solid rgba(126,199,255,.42);border-radius:17px;background:linear-gradient(150deg,#20283b,#101522 75%);box-shadow:0 18px 55px rgba(0,0,0,.62),0 0 30px rgba(65,153,220,.16);color:#f5f7ff;pointer-events:auto;}",
        "#mbTutorialEyebrow{margin-bottom:7px;color:#8bcfff;font-size:10px;font-weight:1000;letter-spacing:1.2px;text-transform:uppercase;}",
        "#mbTutorialTitle{margin:0 0 8px;font-size:20px;line-height:1.2;font-weight:1000;color:#fff;}",
        "#mbTutorialText{margin:0;color:#d7deec;font-size:13px;line-height:1.6;white-space:pre-line;}",
        "#mbTutorialAvailability{margin-top:11px;padding:9px 11px;border-left:3px solid #65bfff;border-radius:8px;background:rgba(87,161,225,.09);color:#b8d7f0;font-size:11px;line-height:1.55;}",
        "#mbTutorialAvailability:empty{display:none;}",
        "#mbTutorialFooter{display:flex;align-items:center;justify-content:space-between;gap:9px;margin-top:14px;}",
        "#mbTutorialCount{color:#92a3bb;font-size:10px;font-weight:900;white-space:nowrap;}",
        ".mb-tutorial-actions{display:flex;gap:7px;}",
        ".mb-tutorial-actions button{min-height:38px;padding:8px 12px;border:1px solid rgba(255,255,255,.14);border-radius:10px;background:rgba(255,255,255,.06);color:#e9edf7;font:900 11px Nunito,Arial,sans-serif;cursor:pointer;}",
        ".mb-tutorial-actions button:focus-visible{outline:2px solid #8bcfff;outline-offset:3px;}",
        "#mbTutorialNext{border-color:rgba(126,199,255,.48);background:linear-gradient(135deg,#287fbd,#235b98);color:#fff;}",
        ".mb-tutorial-focus{outline:3px solid #8bd5ff!important;outline-offset:5px!important;}",
        "@media(max-width:480px){#mbTutorialPanel{padding:14px 13px;border-radius:14px;max-height:40vh;}#mbTutorialTitle{font-size:18px;}#mbTutorialText{font-size:12px;line-height:1.5;}#mbTutorialAvailability{font-size:10px;}.mb-tutorial-actions button{padding:8px 9px;font-size:10px;}}",
        "@media(prefers-reduced-motion:reduce){#mbTutorialPanel{scroll-behavior:auto;}}"
    ].join("");
    document.head.appendChild(style);

    const overlay = document.createElement("div");
    overlay.id = "mbBasicTutorialTour";
    overlay.hidden = true;
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "mbTutorialTitle");

    const shades = [];
    for (let i = 0; i < 4; i++) {
        const shade = document.createElement("div");
        shade.className = "mb-tutorial-shade";
        overlay.appendChild(shade);
        shades.push(shade);
    }

    const panel = document.createElement("section");
    panel.id = "mbTutorialPanel";
    panel.innerHTML =
        '<div id="mbTutorialEyebrow">MULTIVERSE BATTLE · ОБУЧЕНИЕ</div>' +
        '<h2 id="mbTutorialTitle"></h2>' +
        '<p id="mbTutorialText"></p>' +
        '<div id="mbTutorialAvailability"></div>' +
        '<div id="mbTutorialFooter">' +
            '<span id="mbTutorialCount"></span>' +
            '<div class="mb-tutorial-actions">' +
                '<button type="button" id="mbTutorialSkip">Пропустить</button>' +
                '<button type="button" id="mbTutorialNext">Далее →</button>' +
            '</div>' +
        '</div>';
    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    const titleEl = panel.querySelector("#mbTutorialTitle");
    const textEl = panel.querySelector("#mbTutorialText");
    const availabilityEl = panel.querySelector("#mbTutorialAvailability");
    const countEl = panel.querySelector("#mbTutorialCount");
    const nextBtn = panel.querySelector("#mbTutorialNext");
    const skipBtn = panel.querySelector("#mbTutorialSkip");

    let index = 0;
    let isOpen = false;
    let tourType = "intro";
    let activeTarget = null;
    let pendingBossNotice = null;
    let pendingBossArena = null;
    let advanceTimer = null;

    function currentSteps() {
        if (tourType === "bossNotice") return BOSS_NOTICE_STEPS;
        if (tourType === "bossArena") return BOSS_ARENA_STEPS;
        return INTRO_STEPS;
    }

    function getNumber(value, fallback) {
        const n = Number(value);
        return Number.isFinite(n) ? n : fallback;
    }

    function hasCheckpointOrPastProgress() {
        if (typeof slotData === "undefined" || !slotData) return true;
        const highest = Math.max(
            getNumber(typeof highestCheckpoint !== "undefined" ? highestCheckpoint : 1, 1),
            getNumber(slotData.highestCheckpoint, 1)
        );
        const highestWave = Math.max(
            getNumber(typeof highestWaveReached !== "undefined" ? highestWaveReached : 1, 1),
            getNumber(slotData.highestWaveReached, 1)
        );
        const currentWave = getNumber(typeof wave !== "undefined" ? wave : slotData.wave, 1);
        const selected = Math.max(
            getNumber(typeof activeCheckpoint !== "undefined" ? activeCheckpoint : 0, 0),
            getNumber(slotData.activeCheckpoint, 0)
        );
        const rebirths = Math.max(
            getNumber(typeof rebirthCount !== "undefined" ? rebirthCount : 0, 0),
            getNumber(slotData.rebirthCount, 0)
        );
        return highest > 1 || highestWave >= 50 || currentWave >= 50 || selected > 0 || rebirths > 0;
    }

    function isFreshPlayer() {
        if (typeof currentSlot === "undefined" || currentSlot < 0 ||
            typeof slotData === "undefined" || !slotData) return false;
        if (typeof mbCloudRecoveryPendingSlot !== "undefined" &&
            mbCloudRecoveryPendingSlot === currentSlot) return false;
        if (hasCheckpointOrPastProgress()) return false;
        const currentWave = getNumber(typeof wave !== "undefined" ? wave : slotData.wave, 1);
        const highestWave = getNumber(
            typeof highestWaveReached !== "undefined" ? highestWaveReached : slotData.highestWaveReached,
            1
        );
        return currentWave <= 1 && highestWave <= 1;
    }

    function isIntroCompleted() {
        // Завершённое старое обучение не запускаем повторно после обновления:
        // новый короткий маршрут доступен вручную через код ОБУЧЕНИЕ.
        return typeof slotData !== "undefined" && slotData &&
            slotData.mbBasicTutorialCompleted === true;
    }

    function onboardingWasStarted() {
        return typeof slotData !== "undefined" && slotData &&
            slotData.mbBasicTutorialStarted === true;
    }

    function isVisible(element) {
        if (!element || !element.getClientRects || element.getClientRects().length === 0) return false;
        const css = window.getComputedStyle(element);
        return css.display !== "none" && css.visibility !== "hidden" &&
            Number(css.opacity || 1) !== 0;
    }

    function setShade(element, left, top, width, height) {
        element.style.left = Math.max(0, left) + "px";
        element.style.top = Math.max(0, top) + "px";
        element.style.width = Math.max(0, width) + "px";
        element.style.height = Math.max(0, height) + "px";
    }

    function updateSpotlight() {
        if (!isOpen || !activeTarget) return;
        const rect = activeTarget.getBoundingClientRect();
        const pad = 8;
        const left = Math.max(0, rect.left - pad);
        const top = Math.max(0, rect.top - pad);
        const right = Math.min(window.innerWidth, rect.right + pad);
        const bottom = Math.min(window.innerHeight, rect.bottom + pad);
        const width = Math.max(0, right - left);
        const height = Math.max(0, bottom - top);

        setShade(shades[0], 0, 0, window.innerWidth, top);
        setShade(shades[1], 0, bottom, window.innerWidth, window.innerHeight - bottom);
        setShade(shades[2], 0, top, left, height);
        setShade(shades[3], right, top, window.innerWidth - right, height);

        const panelHeight = panel.getBoundingClientRect().height || 190;
        const spaceBelow = window.innerHeight - bottom;
        if (spaceBelow >= panelHeight + 14) {
            panel.style.top = Math.min(window.innerHeight - panelHeight - 10, bottom + 14) + "px";
            panel.style.bottom = "auto";
        } else {
            panel.style.top = Math.max(10, top - panelHeight - 14) + "px";
            panel.style.bottom = "auto";
        }
    }

    function availabilityFor(step) {
        if (step.availability) return step.availability;

        if (step.title === "Когда доступен ребирт") {
            try {
                const info = typeof getRebirthRequirementInfo === "function"
                    ? getRebirthRequirementInfo()
                    : null;
                if (info && info.wave) {
                    const already = typeof canDoRebirth === "function" && canDoRebirth();
                    if (already) return "Условие выполнено. Ребирт уже можно совершить, но сначала прочитай, какой прогресс он сбросит.";
                    return info.isBossRequirement
                        ? "Сейчас недоступен. Сначала победи босса на волне " + info.wave +
                          (info.bossName ? " (" + info.bossName + ")" : "") + "."
                        : "Сейчас недоступен. Сначала достигни волны " + info.wave + ".";
                }
            } catch (_error) {}
        }

        return "";
    }

    function findTarget(step) {
        if (step.target) {
            try { return document.querySelector(step.target); }
            catch (_error) { return null; }
        }
        if (tourType === "bossNotice" && pendingBossNotice) {
            return document.getElementById(pendingBossNotice.buttonId);
        }
        return null;
    }

    function renderStep() {
        if (!isOpen) return;

        const steps = currentSteps();
        if (index >= steps.length) {
            close(true);
            return;
        }

        const step = steps[index];
        if (activeTarget) activeTarget.classList.remove("mb-tutorial-focus");
        activeTarget = findTarget(step);

        if (!isVisible(activeTarget)) {
            console.warn("[MB tutorial] Элемент шага не найден или скрыт:", step.target || (pendingBossNotice && pendingBossNotice.buttonId));
            if (index < steps.length - 1) {
                index++;
                renderStep();
            } else {
                close(true);
            }
            return;
        }

        titleEl.textContent = step.title;
        textEl.textContent = tourType === "bossNotice"
            ? "На волне " + pendingBossNotice.wave + " появилась кнопка отдельного боя. Нажми подсвеченную кнопку, когда будешь готов. "
                + "Это не обычный кликер: откроется отдельная боевая арена."
            : step.text;
        availabilityEl.textContent = availabilityFor(step);

        countEl.textContent = tourType === "intro"
            ? "ШАГ " + (index + 1) + " / " + steps.length
            : (tourType === "bossNotice" ? "НОВАЯ ВОЗМОЖНОСТЬ" : "БОЙ С БОССОМ · ШАГ " + (index + 1) + " / " + steps.length);

        if (tourType === "bossNotice") {
            nextBtn.textContent = "Понятно";
            skipBtn.textContent = "Позже";
        } else if (tourType === "bossArena") {
            nextBtn.textContent = index === steps.length - 1 ? "Завершить ✓" : "Далее →";
            skipBtn.textContent = "Пропустить";
        } else {
            nextBtn.textContent = index === steps.length - 1 ? "Завершить ✓" :
                (step.action === "navigate" ? "Открыть →" :
                (step.action === "demonstrate" ? "Пропустить шаг" : "Далее →"));
            skipBtn.textContent = "Пропустить обучение";
        }

        overlay.hidden = false;
        activeTarget.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
        activeTarget.classList.add("mb-tutorial-focus");
        window.setTimeout(updateSpotlight, 280);
        window.setTimeout(updateSpotlight, 520);
    }

    function persistTutorialFlag(flag) {
        if (typeof slotData === "undefined" || !slotData ||
            typeof currentSlot === "undefined" || currentSlot < 0) return;
        slotData[flag] = true;
        if (typeof saveAll === "function") saveAll(true);
    }

    function close(markCompleted) {
        if (!isOpen) return;
        const closingType = tourType;
        isOpen = false;
        overlay.hidden = true;
        if (advanceTimer) {
            window.clearTimeout(advanceTimer);
            advanceTimer = null;
        }
        if (activeTarget) activeTarget.classList.remove("mb-tutorial-focus");
        activeTarget = null;

        if (markCompleted) {
            if (closingType === "intro") {
                if (typeof slotData !== "undefined" && slotData) {
                    slotData.mbBasicTutorialCompleted = true;
                    slotData.mbBasicTutorialVersion = VERSION;
                    slotData.mbBasicTutorialStarted = true;
                    if (typeof saveAll === "function") saveAll(true);
                }
            } else if (closingType === "bossNotice") {
                persistTutorialFlag("mbBasicTutorialBossNoticeShown");
            } else if (closingType === "bossArena") {
                persistTutorialFlag("mbBasicTutorialBossExplained");
            }
        }

        tourType = "intro";
        if (markCompleted && pendingBossArena && closingType === "intro") {
            const detail = pendingBossArena;
            pendingBossArena = null;
            window.setTimeout(function () { startBossArenaTour(detail); }, 250);
            return;
        }

        if (markCompleted && closingType === "intro") {
            window.setTimeout(tryShowPendingBossNotice, 250);
        }
    }

    function advance() {
        if (!isOpen) return;
        const steps = currentSteps();
        if (index >= steps.length - 1) {
            close(true);
            return;
        }
        index++;
        renderStep();
    }

    function startIntro(options) {
        options = options || {};
        if (typeof currentSlot === "undefined" || currentSlot < 0 ||
            typeof slotData === "undefined" || !slotData) return false;

        if (!options.force) {
            if (isIntroCompleted()) return false;
            if (slotData.mbBasicTutorialStarted !== true && !isFreshPlayer()) return false;
            slotData.mbBasicTutorialStarted = true;
            if (typeof saveAll === "function") saveAll(true);
        } else {
            slotData.mbBasicTutorialStarted = true;
            slotData.mbBasicTutorialCompleted = false;
            slotData.mbBasicTutorialVersion = VERSION;
            slotData.mbBasicTutorialBossNoticeShown = false;
            slotData.mbBasicTutorialBossExplained = false;
            pendingBossNotice = null;
            // If the player restarts the tour while a dedicated boss button is
            // already available, keep that opportunity for the end of the tour.
            if (typeof currentEnemy !== "undefined" && currentEnemy && currentEnemy.isBoss) {
                const availableBossButtonIds = [
                    "startArenaBtn", "startLivingStoneBtn", "startWaystarBtn",
                    "startRogerWB", "startAntiSpiralBossBtn", "startLivingStoneSuperBtn"
                ];
                for (let i = 0; i < availableBossButtonIds.length; i++) {
                    const button = document.getElementById(availableBossButtonIds[i]);
                    if (button && button.style.display !== "none" &&
                        window.getComputedStyle(button).display !== "none") {
                        pendingBossNotice = {
                            wave: Number(typeof wave !== "undefined" ? wave : 0),
                            buttonId: button.id,
                            bossName: currentEnemy.name || "Босс",
                            isUniqueBoss: !!(typeof bossTemplates !== "undefined" && bossTemplates[wave] !== undefined)
                        };
                        break;
                    }
                }
            }
            if (typeof saveAll === "function") saveAll(true);
        }

        const collectionTab = document.querySelector('button.tab-btn[data-tab="collection"]');
        if (collectionTab && !collectionTab.classList.contains("active")) collectionTab.click();
        const cardsSubTab = document.querySelector('#collectionTab button.sub-tab-btn[data-subtab="myCards"]');
        if (cardsSubTab && !cardsSubTab.classList.contains("active")) cardsSubTab.click();

        if (isOpen) close(false);
        tourType = "intro";
        index = 0;
        isOpen = true;
        renderStep();
        return true;
    }

    function startBossNotice(detail) {
        if (isOpen || !detail || !detail.buttonId || !onboardingWasStarted() ||
            !isIntroCompleted() || slotData.mbBasicTutorialBossNoticeShown === true ||
            slotData.mbBasicTutorialBossExplained === true) return false;
        if (!document.getElementById("battleTab") ||
            !document.getElementById("battleTab").classList.contains("active")) return false;
        const button = document.getElementById(detail.buttonId);
        if (!isVisible(button)) return false;

        pendingBossNotice = detail;
        tourType = "bossNotice";
        index = 0;
        isOpen = true;
        renderStep();
        return true;
    }

    function tryShowPendingBossNotice() {
        if (!pendingBossNotice || isOpen) return;
        startBossNotice(pendingBossNotice);
    }

    function startBossArenaTour(detail) {
        if (!detail || isOpen || !onboardingWasStarted() ||
            slotData.mbBasicTutorialBossExplained === true) return false;
        const arena = document.getElementById("arenaOverlay");
        const canvas = document.getElementById("arenaCanvas");
        if (!arena || window.getComputedStyle(arena).display === "none" || !isVisible(canvas)) return false;

        pendingBossNotice = null;
        tourType = "bossArena";
        index = 0;
        isOpen = true;
        renderStep();
        return true;
    }

    function handleBossArenaStarted(event) {
        const detail = event && event.detail ? event.detail : {};
        if (!onboardingWasStarted() || slotData.mbBasicTutorialBossExplained === true) return;
        if (isOpen && tourType === "intro") {
            pendingBossArena = detail;
            return;
        }
        if (isOpen && tourType === "bossNotice") close(true);
        if (isOpen) return;
        startBossArenaTour(detail);
    }

    nextBtn.addEventListener("click", function () {
        if (!isOpen) return;
        if (tourType === "bossNotice") {
            close(true);
            return;
        }
        const step = currentSteps()[index];
        if (step.action === "navigate" && activeTarget && isVisible(activeTarget)) {
            activeTarget.click();
            return;
        }
        advance();
    });

    skipBtn.addEventListener("click", function () {
        if (!isOpen) return;
        close(true);
    });

    document.addEventListener("click", function (event) {
        if (!isOpen || !activeTarget) return;
        const step = currentSteps()[index];
        if (!step.action) return;
        if (activeTarget === event.target || activeTarget.contains(event.target)) {
            if (advanceTimer) window.clearTimeout(advanceTimer);
            advanceTimer = window.setTimeout(function () {
                advanceTimer = null;
                if (!isOpen) return;
                if (tourType === "bossNotice") close(true);
                else advance();
            }, 120);
        }
    }, true);

    document.addEventListener("keydown", function (event) {
        if (!isOpen) return;
        if (event.key === "Escape") {
            event.preventDefault();
            close(true);
        } else if (tourType !== "bossArena" && event.key === "ArrowRight") {
            event.preventDefault();
            advance();
        }
    });

    window.addEventListener("resize", updateSpotlight);
    window.addEventListener("scroll", function () {
        if (isOpen) window.setTimeout(updateSpotlight, 50);
    }, true);

    window.addEventListener("mb:slot-ready", function () {
        window.setTimeout(function () {
            if (!onboardingWasStarted() && isFreshPlayer() && !isIntroCompleted()) {
                startIntro();
            } else if (onboardingWasStarted() && !isIntroCompleted()) {
                // Resume an interrupted introduction, but never start it on old progressed saves.
                startIntro();
            }
        }, 500);
    });

    window.addEventListener("mb:slot-changing", function () {
        close(false);
        pendingBossNotice = null;
        pendingBossArena = null;
    });

    window.addEventListener("mb:boss-available", function (event) {
        const detail = event && event.detail ? event.detail : null;
        if (!detail || !onboardingWasStarted() || !isIntroCompleted() ||
            slotData.mbBasicTutorialBossNoticeShown === true ||
            slotData.mbBasicTutorialBossExplained === true) return;
        pendingBossNotice = detail;
        window.setTimeout(tryShowPendingBossNotice, 350);
    });

    window.addEventListener("mb:tab-changed", function (event) {
        if (event && event.detail && event.detail.tab === "battle") {
            window.setTimeout(tryShowPendingBossNotice, 150);
        }
    });

    window.addEventListener("mb:subtab-changed", function (event) {
        if (event && event.detail && event.detail.parent === "battleTab" &&
            event.detail.subtab === "fight") {
            window.setTimeout(tryShowPendingBossNotice, 150);
        }
    });

    window.addEventListener("mb:boss-arena-started", handleBossArenaStarted);

    window.MBTutorial = {
        version: VERSION,
        start: function (options) { return startIntro(options); },
        close: function () { close(true); },
        isOpen: function () { return isOpen; },
        hasCheckpointOrPastProgress: hasCheckpointOrPastProgress
    };

    console.log("[MB tutorial] Context-aware beginner and boss-fight lessons loaded.");
})();
