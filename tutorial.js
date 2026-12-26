// ============================================================
// MULTIVERSE BATTLE — VISUAL, NON-BLOCKING TUTORIAL v5.0
// Подсветка целей, стрелки и точки прогресса. Арена босса не блокируется.
// ============================================================
(function () {
    "use strict";

    const VERSION = 6;
    if (window.MBTutorial && window.MBTutorial.version >= VERSION) return;

    const INTRO_STEPS = [
        {
            target: "#collectionGrid",
            title: "Твои карты",
            text: "Нажми на карточку, чтобы открыть персонажа, посмотреть его характеристики и мастерство.",
            visual: ["🎴 Выбрать карту", "⭐ Изучить персонажа"]
        },
        {
            target: "#teamList",
            title: "Собери отряд",
            text: "Именно этот состав участвует в обычных боях. Выставляй до 6 карт и подбирай способности под свою тактику.",
            visual: ["👥 До 6 карт", "⚔️ Отряд сражается за тебя"]
        },
        {
            target: 'button.tab-btn[data-tab="battle"]',
            title: "Переходи в бой",
            text: "Открой вкладку «Битва». Здесь проходят волны, появляются боссы и выдаются награды.",
            visual: ["🌊 Волны", "👹 Боссы", "⭐ Награды"],
            action: "navigate"
        },
        {
            target: "#enemyContainer",
            title: "Противник",
            text: "Следи за здоровьем врага. Победишь его — перейдёшь к следующей волне.",
            visual: ["❤️ HP врага", "🏆 Победа → следующая волна"]
        },
        {
            target: "#clickArea",
            title: "Атакуй",
            text: "Нажимай на эту область, чтобы наносить обычные удары. Быстрые серии ударов помогают поддерживать комбо.",
            visual: ["🖱️ Клик = удар", "⚡ Серия = комбо"],
            action: "demonstrate"
        }
    ];

    const BOSS_NOTICE_STEPS = [
        {
            target: null,
            title: "Открыт отдельный бой",
            text: "Эта кнопка запускает отдельную арену босса. Обычные мини-боссы и специальные аренные бои — разные режимы.",
            visual: ["⚔️ Отдельная арена", "👉 Кнопка отмечена кольцом"],
            action: "bossLaunch"
        }
    ];

    const BOSS_ARENA_STEPS = [
        {
            target: "#arenaBossName",
            title: "Босс и фаза",
            text: "Название и надпись фазы подсказывают, что сейчас происходит. Следи за сменой фаз.",
            visual: ["👁️ Следи за фазой", "🔄 Механики могут меняться"]
        },
        {
            target: "#arenaHP",
            title: "HP и таймер",
            text: "Здесь видно здоровье босса и таймер текущей фазы. Не трать всё время на одну задачу: чередуй уклонение и контратаку.",
            visual: ["❤️ Здоровье босса", "⏱️ Время фазы"]
        },
        {
            target: "#arenaCanvas",
            title: "Уклоняйся",
            text: "Во время опасной фазы двигай сердцем внутри поля и избегай атак.",
            visual: ["W A S D", "← ↑ ↓ →", "📱 Касание / джойстик"]
        },
        {
            target: "#arenaCanvas",
            title: "Контратакуй",
            text: "Когда начинается фаза атаки и появляются цели, нажимай прямо по ним внутри арены.",
            visual: ["🎯 Цель появилась", "🖱️ Нажми по цели"]
        },
        {
            target: "#arenaSkillHint",
            title: "Навыки персонажа",
            text: "Под ареной показаны доступные клавиши. Используй только те навыки, кнопки которых появились у выбранной карты.",
            visual: ["1 / E", "2 / R", "3 / F", "4 / G", "5 / C", "Q — переключение"]
        },
        {
            target: "#arenaCanvas",
            title: "Повторяй цикл",
            text: "Уклонение → окно атаки → снова уклонение. Уникальные боссы могут добавлять собственные правила.",
            visual: ["🛡️ Выживи", "🎯 Нанеси урон", "🏆 Победи"]
        }
    ];

    const CONTEXT_STEPS = {
        pass: [
            {
                target: "#passCurrentTierLabel",
                title: "Этапы пасса",
                text: "Пасс состоит из 60 этапов. За продвижение по ним открываются награды.",
                visual: ["🎫 60 этапов", "🎁 Награды за прогресс"]
            },
            {
                target: "#passProgressFill",
                title: "Опыт пасса",
                text: "Опыт начисляется за клики, победы и убийства боссов. Полоса показывает, насколько близко следующий этап.",
                visual: ["👆 Клики", "🏆 Победы", "👹 Боссы"]
            },
            {
                target: "#passTiersList",
                title: "Забирай награды",
                text: "Листай этапы в сторону и забирай доступные награды. Не все награды открываются сразу.",
                visual: ["← Листать →", "🎁 Забрать доступное"]
            }
        ],
        upgrades: [
            {
                target: "#playerLevel",
                title: "Уровень игрока",
                text: "За игровой опыт повышается уровень. Некоторые улучшения становятся доступны только после нужного уровня.",
                visual: ["📊 Опыт → уровень", "🔓 Уровень открывает улучшения"]
            },
            {
                target: "#upgradeItems",
                title: "Улучшения",
                text: "Здесь усиливаются базовые параметры игрока. Смотри стоимость и требования каждой покупки перед улучшением.",
                visual: ["💪 Сила удара", "❤️ Живучесть", "🔒 Другие улучшения"]
            }
        ],
        fatigue: [
            {
                target: "#fatigueBar",
                title: "Усталость",
                text: "Усталость накапливается во время атак. Чем она выше, тем меньше урон игрока. Следи за полосой, особенно в длинных боях.",
                visual: ["😫 Усталость растёт", "📉 Урон снижается"]
            },
            {
                target: "#restBtn",
                title: "Отдых",
                text: "Обычный отдых снимает 40 пунктов усталости. Цена зависит от текущей усталости и показана прямо на кнопке.",
                visual: ["💤 −40 усталости", "⭐ Цена указана на кнопке"]
            }
        ],
        mastery: [
            {
                target: "#mbMasteryLevels",
                title: "Уровень мастерства",
                text: "У каждой карты 7 уровней мастерства. Новые уровни усиливают характеристики и постепенно открывают дополнительные эффекты.",
                visual: ["⭐ Уровни 1–7", "⚡ Бонусы открываются постепенно"]
            },
            {
                target: "#mbMasteryExpProgress",
                title: "Опыт карты и ресурсы",
                text: "Карты получают опыт в боях. Для повышения мастерства также нужны звёзды и сила. Все три требования показаны здесь.",
                visual: ["📊 Опыт карты", "⭐ Звёзды", "⚡ Сила"]
            },
            {
                target: "#mbMasteryUpgradeButton",
                title: "Повышение мастерства",
                text: "Когда хватает всех ресурсов, кнопка становится доступной. Можно повысить один уровень или использовать кнопку прокачки до максимума.",
                visual: ["⬆️ +1 уровень", "⚡ Максимум за раз"]
            }
        ]
    };

    const style = document.createElement("style");
    style.textContent = [
        "#mbBasicTutorialTour{position:fixed;inset:0;z-index:100500;pointer-events:none;font-family:Nunito,Arial,sans-serif;}",
        "#mbBasicTutorialTour[hidden]{display:none!important;}",
        "#mbTutorialPanel{position:fixed;left:12px;top:12px;width:min(320px,calc(100vw - 24px));max-height:34vh;overflow:auto;box-sizing:border-box;padding:12px 13px;border:1px solid rgba(115,207,255,.62);border-radius:15px;background:linear-gradient(145deg,rgba(18,30,49,.97),rgba(8,13,25,.97));box-shadow:0 12px 36px rgba(0,0,0,.42),0 0 22px rgba(65,153,220,.2);color:#f5f7ff;pointer-events:auto;backdrop-filter:blur(8px);}",
        "#mbTutorialTop{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;}",
        "#mbTutorialEyebrow{display:flex;align-items:center;gap:6px;color:#8bd7ff;font-size:9px;font-weight:1000;letter-spacing:1px;text-transform:uppercase;}",
        "#mbTutorialEyebrow:before{content:'';width:7px;height:7px;border-radius:50%;background:#61d5ff;box-shadow:0 0 9px #61d5ff;}",
        "#mbTutorialClose{width:26px;height:26px;border:1px solid rgba(255,255,255,.16);border-radius:50%;background:rgba(255,255,255,.07);color:#fff;font-size:17px;line-height:1;cursor:pointer;}",
        "#mbTutorialHeading{display:flex;align-items:center;gap:9px;margin-bottom:7px;}",
        "#mbTutorialNumber{display:flex;align-items:center;justify-content:center;flex:0 0 28px;width:28px;height:28px;border:2px solid #78d5ff;border-radius:50%;background:rgba(51,157,220,.2);color:#fff;font-size:12px;font-weight:1000;box-shadow:0 0 13px rgba(91,197,255,.28);}",
        "#mbTutorialTitle{margin:0;color:#fff;font-size:16px;line-height:1.15;font-weight:1000;}",
        "#mbTutorialText{margin:0;color:#d7e3f2;font-size:11px;line-height:1.45;}",
        "#mbTutorialVisual{display:flex;flex-wrap:wrap;gap:5px;margin-top:9px;}",
        ".mb-tutorial-chip{display:inline-flex;align-items:center;gap:4px;padding:5px 7px;border:1px solid rgba(121,199,255,.28);border-radius:9px;background:rgba(71,145,204,.12);color:#c7eaff;font-size:10px;font-weight:900;}",
        ".mb-tutorial-chip.key{border-color:rgba(255,255,255,.26);background:rgba(255,255,255,.1);color:#fff;box-shadow:inset 0 -2px 0 rgba(0,0,0,.22);}",
        "#mbTutorialAvailability{margin-top:8px;color:#9ebbd2;font-size:10px;line-height:1.4;}",
        "#mbTutorialFooter{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:11px;}",
        "#mbTutorialDots{display:flex;align-items:center;gap:4px;min-width:0;}",
        ".mb-tutorial-dot{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.22);transition:all .16s ease;}",
        ".mb-tutorial-dot.active{width:17px;border-radius:7px;background:#77d4ff;box-shadow:0 0 8px rgba(119,212,255,.55);}",
        ".mb-tutorial-actions{display:flex;gap:6px;}",
        ".mb-tutorial-actions button{min-height:31px;padding:6px 9px;border:1px solid rgba(255,255,255,.15);border-radius:9px;background:rgba(255,255,255,.07);color:#edf6ff;font:900 10px Nunito,Arial,sans-serif;cursor:pointer;}",
        "#mbTutorialNext{border-color:rgba(126,199,255,.58);background:linear-gradient(135deg,#287fbd,#235b98);color:#fff;}",
        "#mbTutorialArrow{position:fixed;inset:0;width:100vw;height:100vh;overflow:visible;pointer-events:none;}",
        "#mbTutorialArrow path{fill:none;stroke:#77d4ff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 5px rgba(80,190,255,.95));}",
        "#mbTutorialHalo{position:fixed;box-sizing:border-box;border:2px solid #78d8ff;border-radius:13px;box-shadow:0 0 0 4px rgba(81,185,255,.12),0 0 20px rgba(88,200,255,.45);pointer-events:none;animation:mbTutorialPulse 1.6s ease-in-out infinite;}",
        "#mbTutorialHalo[hidden]{display:none!important;}",
        "#mbTutorialHaloBadge{position:absolute;top:-13px;left:-13px;display:flex;align-items:center;justify-content:center;width:25px;height:25px;border:2px solid #fff;border-radius:50%;background:#147dbb;color:#fff;font-size:11px;font-weight:1000;box-shadow:0 0 13px rgba(72,185,255,.7);}",
        "@keyframes mbTutorialPulse{0%,100%{box-shadow:0 0 0 3px rgba(81,185,255,.12),0 0 15px rgba(88,200,255,.35)}50%{box-shadow:0 0 0 8px rgba(81,185,255,.07),0 0 25px rgba(88,200,255,.65)}}",
        ".mb-tutorial-focus{outline:2px solid rgba(120,216,255,.88)!important;outline-offset:4px!important;}",
        "@media(max-width:600px){#mbTutorialPanel{width:min(270px,calc(100vw - 24px));max-height:28vh;padding:10px 11px;}#mbTutorialTitle{font-size:14px;}#mbTutorialText{font-size:10px;line-height:1.35;}#mbTutorialAvailability{font-size:9px;}#mbTutorialPanel.mb-tutorial-boss{width:min(220px,calc(100vw - 24px));max-height:23vh;padding:9px 10px;}#mbTutorialPanel.mb-tutorial-boss #mbTutorialText{font-size:9px;}.mb-tutorial-chip{font-size:9px;padding:4px 6px;}}",
        "@media(prefers-reduced-motion:reduce){#mbTutorialHalo{animation:none}.mb-tutorial-dot{transition:none}}"
    ].join("");
    document.head.appendChild(style);

    const overlay = document.createElement("div");
    overlay.id = "mbBasicTutorialTour";
    overlay.hidden = true;
    overlay.setAttribute("role", "region");
    overlay.setAttribute("aria-label", "Обучение");

    const arrow = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    arrow.id = "mbTutorialArrow";
    arrow.setAttribute("aria-hidden", "true");
    const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
    const marker = document.createElementNS("http://www.w3.org/2000/svg", "marker");
    marker.setAttribute("id", "mbTutorialArrowHead");
    marker.setAttribute("markerWidth", "10");
    marker.setAttribute("markerHeight", "10");
    marker.setAttribute("refX", "7");
    marker.setAttribute("refY", "4");
    marker.setAttribute("orient", "auto");
    const markerPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    markerPath.setAttribute("d", "M0,0 L8,4 L0,8 Z");
    markerPath.setAttribute("fill", "#77d4ff");
    marker.appendChild(markerPath);
    defs.appendChild(marker);
    arrow.appendChild(defs);
    const arrowPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    arrowPath.setAttribute("marker-end", "url(#mbTutorialArrowHead)");
    arrow.appendChild(arrowPath);
    overlay.appendChild(arrow);

    const halo = document.createElement("div");
    halo.id = "mbTutorialHalo";
    halo.hidden = true;
    const haloBadge = document.createElement("span");
    haloBadge.id = "mbTutorialHaloBadge";
    halo.appendChild(haloBadge);
    overlay.appendChild(halo);

    const panel = document.createElement("section");
    panel.id = "mbTutorialPanel";
    panel.innerHTML =
        '<div id="mbTutorialTop"><span id="mbTutorialEyebrow">MULTIVERSE BATTLE · ОБУЧЕНИЕ</span><button type="button" id="mbTutorialClose" aria-label="Закрыть подсказку">×</button></div>' +
        '<div id="mbTutorialHeading"><span id="mbTutorialNumber">1</span><h2 id="mbTutorialTitle"></h2></div>' +
        '<p id="mbTutorialText"></p><div id="mbTutorialVisual"></div><div id="mbTutorialAvailability"></div>' +
        '<div id="mbTutorialFooter"><div id="mbTutorialDots"></div><div class="mb-tutorial-actions"><button type="button" id="mbTutorialSkip">Пропустить</button><button type="button" id="mbTutorialNext">Далее →</button></div></div>';
    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    const titleEl = panel.querySelector("#mbTutorialTitle");
    const textEl = panel.querySelector("#mbTutorialText");
    const visualEl = panel.querySelector("#mbTutorialVisual");
    const availabilityEl = panel.querySelector("#mbTutorialAvailability");
    const numberEl = panel.querySelector("#mbTutorialNumber");
    const dotsEl = panel.querySelector("#mbTutorialDots");
    const nextBtn = panel.querySelector("#mbTutorialNext");
    const skipBtn = panel.querySelector("#mbTutorialSkip");
    const closeBtn = panel.querySelector("#mbTutorialClose");

    let index = 0;
    let isOpen = false;
    let tourType = "intro";
    let activeTarget = null;
    let pendingBossNotice = null;
    let pendingBossArena = null;
    let advanceTimer = null;
    let mandatoryTask = null;

    function currentSteps() {
        if (mandatoryTask && mandatoryTask.type === tourType) return mandatoryTask.steps;
        if (tourType === "bossNotice") return BOSS_NOTICE_STEPS;
        if (tourType === "bossArena") return BOSS_ARENA_STEPS;
        if (CONTEXT_STEPS[tourType]) return CONTEXT_STEPS[tourType];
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

    function arenaIsOpen() {
        const arena = document.getElementById("arenaOverlay");
        return !!(arena && window.getComputedStyle(arena).display !== "none");
    }

    function setSvgViewport() {
        arrow.setAttribute("width", String(window.innerWidth));
        arrow.setAttribute("height", String(window.innerHeight));
        arrow.setAttribute("viewBox", "0 0 " + window.innerWidth + " " + window.innerHeight);
    }

    function positionPanel() {
        if (!isOpen || !activeTarget) return;
        const rect = activeTarget.getBoundingClientRect();
        const panelRect = panel.getBoundingClientRect();
        const pw = panelRect.width || 300;
        const ph = panelRect.height || 150;
        const gap = 16;
        let left = 12;
        let top = 12;

        if (tourType === "bossArena" || (mandatoryTask && mandatoryTask.allowArena)) {
            const canvas = document.getElementById("arenaCanvas");
            const anchor = canvas && isVisible(canvas) ? canvas.getBoundingClientRect() : rect;
            if (window.innerWidth >= 760 && anchor.right + pw + gap <= window.innerWidth - 10) {
                left = anchor.right + gap;
                top = Math.max(10, Math.min(window.innerHeight - ph - 10, anchor.top + 10));
            } else if (window.innerWidth >= 760 && anchor.left - pw - gap >= 10) {
                left = anchor.left - pw - gap;
                top = Math.max(10, Math.min(window.innerHeight - ph - 10, anchor.top + 10));
            } else {
                left = Math.max(8, window.innerWidth - pw - 8);
                top = 8;
            }
        } else {
            const preferLeft = rect.left > window.innerWidth * 0.54;
            if (!preferLeft && rect.right + pw + gap <= window.innerWidth - 8) {
                left = rect.right + gap;
                top = rect.top + rect.height / 2 - ph / 2;
            } else if (rect.left - pw - gap >= 8) {
                left = rect.left - pw - gap;
                top = rect.top + rect.height / 2 - ph / 2;
            } else {
                left = Math.max(8, Math.min(window.innerWidth - pw - 8, rect.left));
                top = rect.bottom + gap;
                if (top + ph > window.innerHeight - 8) top = rect.top - ph - gap;
            }
        }

        left = Math.max(8, Math.min(window.innerWidth - pw - 8, left));
        top = Math.max(8, Math.min(window.innerHeight - ph - 8, top));
        panel.style.left = left + "px";
        panel.style.top = top + "px";

        const finalRect = panel.getBoundingClientRect();
        const tx = rect.left + rect.width / 2;
        const ty = rect.top + rect.height / 2;
        const px = finalRect.left + finalRect.width / 2;
        const py = finalRect.top + finalRect.height / 2;
        const sx = tx >= px ? finalRect.right : finalRect.left;
        const sy = Math.max(finalRect.top + 14, Math.min(finalRect.bottom - 14, ty));
        arrowPath.setAttribute("d", "M " + sx + " " + sy + " L " + tx + " " + ty);
        arrow.style.display = "block";

        const pad = 6;
        halo.style.left = Math.max(0, rect.left - pad) + "px";
        halo.style.top = Math.max(0, rect.top - pad) + "px";
        halo.style.width = Math.min(window.innerWidth, rect.width + pad * 2) + "px";
        halo.style.height = Math.min(window.innerHeight, rect.height + pad * 2) + "px";
        haloBadge.textContent = String(index + 1);
        halo.hidden = false;
    }

    function hideVisualTarget() {
        if (activeTarget) activeTarget.classList.remove("mb-tutorial-focus");
        activeTarget = null;
        halo.hidden = true;
        arrow.style.display = "none";
    }

    function findTarget(step) {
        if (step.target) {
            try {
                if (typeof step.target === "function") return step.target() || null;
                return document.querySelector(step.target);
            } catch (_error) { return null; }
        }
        if (tourType === "bossNotice" && pendingBossNotice) {
            return document.getElementById(pendingBossNotice.buttonId);
        }
        return null;
    }

    function renderDots(total) {
        dotsEl.innerHTML = "";
        for (let i = 0; i < total; i++) {
            const dot = document.createElement("span");
            dot.className = "mb-tutorial-dot" + (i === index ? " active" : "");
            dot.setAttribute("aria-hidden", "true");
            dotsEl.appendChild(dot);
        }
    }

    function renderVisuals(items) {
        visualEl.innerHTML = "";
        (items || []).forEach(function (item) {
            const chip = document.createElement("span");
            chip.className = "mb-tutorial-chip";
            if (/^(W A S D|←|↑|↓|→|1 \/|2 \/|3 \/|4 \/|5 \/|Q )/.test(item)) chip.classList.add("key");
            chip.textContent = item;
            visualEl.appendChild(chip);
        });
    }

    function renderStep() {
        if (!isOpen) return;
        const steps = currentSteps();
        if (index >= steps.length) {
            close(true);
            return;
        }

        const step = steps[index];
        hideVisualTarget();
        activeTarget = findTarget(step);

        if (!isVisible(activeTarget)) {
            if (mandatoryTask) {
                titleEl.textContent = step.title || "Обязательное действие";
                textEl.textContent = step.text || "Выполни указанное действие, чтобы продолжить.";
                numberEl.textContent = String(index + 1);
                availabilityEl.textContent = step.waitMessage || "Нужный элемент пока не появился. Открой указанный раздел.";
                renderVisuals(step.visual);
                renderDots(steps.length);
                panel.classList.toggle("mb-tutorial-boss", !!mandatoryTask.allowArena);
                panel.querySelector("#mbTutorialEyebrow").textContent = "ОБЯЗАТЕЛЬНОЕ ЗАДАНИЕ";
                closeBtn.hidden = true;
                skipBtn.hidden = true;
                nextBtn.textContent = step.action === "navigate" ? "Открыть →" : (step.check ? "Проверить ✓" : "Дальше →");
                overlay.hidden = false;
                if (step.waitForTarget && !mandatoryTask.retryTimer) {
                    mandatoryTask.retryTimer = window.setTimeout(function () {
                        if (!isOpen || !mandatoryTask) return;
                        mandatoryTask.retryTimer = null;
                        renderStep();
                    }, 350);
                }
                return;
            }
            console.warn("[MB tutorial] Элемент шага не найден или скрыт:", step.target || (pendingBossNotice && pendingBossNotice.buttonId));
            if (index < steps.length - 1) {
                index++;
                renderStep();
            } else {
                close(true);
            }
            return;
        }

        if (mandatoryTask && mandatoryTask.retryTimer) {
            window.clearTimeout(mandatoryTask.retryTimer);
            mandatoryTask.retryTimer = null;
        }

        titleEl.textContent = step.title;
        textEl.textContent = tourType === "bossNotice"
            ? "На волне " + pendingBossNotice.wave + " открылась кнопка отдельного боя. Нажимать необязательно: подсказку можно закрыть."
            : step.text;
        numberEl.textContent = String(index + 1);
        availabilityEl.textContent = step.availability || "";
        renderVisuals(step.visual);
        renderDots(steps.length);

        panel.classList.toggle("mb-tutorial-boss",
            tourType === "bossArena" || !!(mandatoryTask && mandatoryTask.allowArena));
        const eyebrow = panel.querySelector("#mbTutorialEyebrow");
        eyebrow.textContent = mandatoryTask
            ? "ОБЯЗАТЕЛЬНОЕ ЗАДАНИЕ"
            : (tourType === "bossArena" ? "БОЙ С БОССОМ · ПОДСКАЗКИ" : "MULTIVERSE BATTLE · ОБУЧЕНИЕ");

        closeBtn.hidden = !!mandatoryTask;
        skipBtn.hidden = !!mandatoryTask;
        if (mandatoryTask) {
            nextBtn.textContent = step.action === "navigate"
                ? (step.continueLabel || "Открыть →")
                : (step.check ? (step.checkLabel || "Проверить ✓") : "Дальше →");
        } else if (tourType === "bossNotice") {
            nextBtn.textContent = "Понятно";
            skipBtn.textContent = "Позже";
        } else {
            nextBtn.textContent = index === steps.length - 1 ? "Завершить ✓" :
                (step.action === "navigate" ? "Открыть →" :
                (step.action === "demonstrate" ? "Дальше →" : "Дальше →"));
            skipBtn.textContent = "Пропустить";
        }

        overlay.hidden = false;
        if (tourType !== "bossArena" && !(mandatoryTask && mandatoryTask.allowArena)) {
            activeTarget.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
        }
        activeTarget.classList.add("mb-tutorial-focus");
        setSvgViewport();
        window.requestAnimationFrame(positionPanel);
        window.setTimeout(positionPanel, 120);
    }

    function persistTutorialFlag(flag) {
        if (typeof slotData === "undefined" || !slotData ||
            typeof currentSlot === "undefined" || currentSlot < 0) return;
        slotData[flag] = true;
        if (typeof saveAll === "function") saveAll(true);
    }

    function flagForTour(type) {
        if (type === "intro") return null;
        if (type === "bossNotice") return "mbBasicTutorialBossNoticeShown";
        if (type === "bossArena") return "mbBasicTutorialBossExplained";
        return "mbTutorial" + type.charAt(0).toUpperCase() + type.slice(1) + "Shown";
    }

    function close(markCompleted) {
        if (!isOpen) return;
        const closingType = tourType;
        const completedMandatory = mandatoryTask;
        isOpen = false;
        mandatoryTask = null;
        overlay.hidden = true;
        if (advanceTimer) {
            window.clearTimeout(advanceTimer);
            advanceTimer = null;
        }
        if (completedMandatory && completedMandatory.retryTimer) {
            window.clearTimeout(completedMandatory.retryTimer);
            completedMandatory.retryTimer = null;
        }
        hideVisualTarget();
        panel.classList.remove("mb-tutorial-boss");
        closeBtn.hidden = false;
        skipBtn.hidden = false;

        if (markCompleted) {
            if (closingType === "intro") {
                if (typeof slotData !== "undefined" && slotData) {
                    slotData.mbBasicTutorialCompleted = true;
                    slotData.mbBasicTutorialVersion = VERSION;
                    slotData.mbBasicTutorialStarted = true;
                    if (typeof saveAll === "function") saveAll(true);
                }
            } else {
                const flag = flagForTour(closingType);
                if (flag) persistTutorialFlag(flag);
            }
        }

        tourType = "intro";
        if (completedMandatory) {
            const closeCallback = markCompleted ? completedMandatory.onComplete : completedMandatory.onCancel;
            if (typeof closeCallback === "function") {
                try { closeCallback(); }
                catch (error) { console.error("[MB tutorial] Mandatory task close callback failed:", error); }
            }
        }
        if (markCompleted && pendingBossArena && closingType === "intro") {
            pendingBossArena = pendingBossArena;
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

    function startTour(type, options) {
        options = options || {};
        if (isOpen) return false;
        if (type !== "bossArena" && arenaIsOpen()) return false;
        tourType = type;
        index = 0;
        isOpen = true;
        renderStep();
        return isOpen;
    }

    function startMandatoryTour(type, steps, options) {
        options = options || {};
        if (typeof type !== "string" || !type || !Array.isArray(steps) || !steps.length) return false;
        if (isOpen) {
            if (!options.force) return false;
            close(false);
        }
        if (arenaIsOpen() && options.allowArena !== true) return false;
        mandatoryTask = {
            type: type,
            steps: steps,
            allowArena: options.allowArena === true,
            onComplete: typeof options.onComplete === "function" ? options.onComplete : null,
            onCancel: typeof options.onCancel === "function" ? options.onCancel : null,
            retryTimer: null
        };
        tourType = type;
        index = 0;
        isOpen = true;
        renderStep();
        return isOpen;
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
            // Reset every registered context lesson, including sections
            // added by tutorial_expansion.js after this core script loads.
            Object.keys(CONTEXT_STEPS).forEach(function (type) {
                slotData[flagForTour(type)] = false;
            });
            pendingBossNotice = null;
            if (typeof currentEnemy !== "undefined" && currentEnemy && currentEnemy.isBoss) {
                const ids = [
                    "startArenaBtn", "startLivingStoneBtn", "startWaystarBtn",
                    "startRogerWB", "startAntiSpiralBossBtn", "startLivingStoneSuperBtn"
                ];
                for (let i = 0; i < ids.length; i++) {
                    const button = document.getElementById(ids[i]);
                    if (isVisible(button)) {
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
        const battleTab = document.getElementById("battleTab");
        if (!battleTab || !battleTab.classList.contains("active")) return false;
        const button = document.getElementById(detail.buttonId);
        if (!isVisible(button)) return false;

        pendingBossNotice = detail;
        return startTour("bossNotice");
    }

    function tryShowPendingBossNotice() {
        if (!pendingBossNotice || isOpen || arenaIsOpen()) return;
        startBossNotice(pendingBossNotice);
    }

    function startBossArenaTour(detail) {
        if (isOpen || !arenaIsOpen()) return false;
        const arena = document.getElementById("arenaOverlay");
        const canvas = document.getElementById("arenaCanvas");
        if (!arena || !isVisible(canvas)) return false;
        pendingBossNotice = null;
        pendingBossArena = detail || pendingBossArena || {};
        return startTour("bossArena");
    }

    function handleBossArenaStarted(event) {
        const detail = event && event.detail ? event.detail : {};
        pendingBossArena = detail;

        // Mandatory preparation/demo tasks must remain visible inside the arena.
        if (isOpen && mandatoryTask && mandatoryTask.allowArena) return;

        // Не запускаем обучающее окно автоматически во время боя.
        if (isOpen && tourType === "bossNotice") close(true);
        else if (isOpen && tourType !== "bossArena") close(false);
    }

    nextBtn.addEventListener("click", function () {
        if (!isOpen) return;
        const step = currentSteps()[index];
        if (mandatoryTask) {
            if (step.action === "navigate") {
                if (!activeTarget || !isVisible(activeTarget) || activeTarget.disabled) {
                    availabilityEl.textContent = step.failMessage || "Это действие пока недоступно. Выполни предыдущие условия и попробуй снова.";
                    return;
                }
                activeTarget.click();
                const delay = Math.max(120, Number(step.advanceDelay) || 350);
                if (advanceTimer) window.clearTimeout(advanceTimer);
                advanceTimer = window.setTimeout(function () {
                    advanceTimer = null;
                    if (isOpen && mandatoryTask) advance();
                }, delay);
                return;
            }
            if (typeof step.check === "function") {
                let complete = false;
                try { complete = step.check() === true; } catch (_error) { complete = false; }
                if (!complete) {
                    availabilityEl.textContent = step.failMessage || "Действие ещё не выполнено. Закончи его и нажми «Проверить».";
                    return;
                }
            }
            advance();
            return;
        }
        if (step.action === "navigate" && activeTarget && isVisible(activeTarget)) {
            activeTarget.click();
            return;
        }
        if (tourType === "bossNotice") {
            close(true);
            return;
        }
        advance();
    });

    skipBtn.addEventListener("click", function () {
        if (!isOpen || mandatoryTask) return;
        close(true);
    });
    closeBtn.addEventListener("click", function () {
        if (!isOpen || mandatoryTask) return;
        close(true);
    });

    document.addEventListener("click", function (event) {
        if (!isOpen || mandatoryTask || !activeTarget) return;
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
        if (event.key === "Escape" && mandatoryTask) {
            event.preventDefault();
            return;
        }
        if (event.key === "Escape") {
            event.preventDefault();
            close(true);
        } else if (event.key === "ArrowRight" && tourType !== "bossArena" && !mandatoryTask) {
            event.preventDefault();
            advance();
        }
    });

    document.addEventListener("click", function (event) {
        if (!onboardingWasStarted() || !isIntroCompleted() || isOpen || arenaIsOpen()) return;
        const target = event.target && event.target.closest ? event.target : null;
        if (!target) return;

        if (target.closest('#collectionTab button.sub-tab-btn[data-subtab="pass"]')) {
            window.setTimeout(function () {
                if (isVisible(document.getElementById("passCurrentTierLabel")) &&
                    !slotData.mbTutorialPassShown) startTour("pass");
            }, 180);
            return;
        }

        if (target.closest('#shopTab button.sub-tab-btn[data-subtab="upgrades"]')) {
            window.setTimeout(function () {
                const canUse = typeof points !== "undefined" && Number(points) >= 25;
                if (canUse && isVisible(document.getElementById("upgradeItems")) &&
                    !slotData.mbTutorialUpgradesShown) startTour("upgrades");
            }, 180);
            return;
        }

        if (target.closest("#clickArea")) {
            window.setTimeout(function () {
                const value = Number((document.getElementById("fatiguePercent") || {}).textContent);
                const battleTab = document.getElementById("battleTab");
                if (value >= 10 && battleTab && battleTab.classList.contains("active") &&
                    !arenaIsOpen() && !isOpen && !slotData.mbTutorialFatigueShown) {
                    startTour("fatigue");
                }
            }, 80);
        }
    }, true);

    function installMasteryHook() {
        const original = window.showMasteryModal;
        if (typeof original !== "function" || original.__mbTutorialWrapped) return;
        const wrapped = function (cardIndex) {
            const result = original.apply(this, arguments);
            window.setTimeout(function () {
                if (!onboardingWasStarted() || !isIntroCompleted() || isOpen ||
                    arenaIsOpen() || !slotData || slotData.mbTutorialMasteryShown) return;
                const power = typeof window.getPowerPoints === "function" ? Number(window.getPowerPoints()) : 0;
                const expBar = document.getElementById("mbMasteryExpProgress");
                if (power > 0 && isVisible(expBar)) startTour("mastery");
            }, 100);
            return result;
        };
        wrapped.__mbTutorialWrapped = true;
        window.showMasteryModal = wrapped;
    }

    window.addEventListener("resize", function () {
        if (!isOpen) return;
        setSvgViewport();
        positionPanel();
    });
    window.addEventListener("scroll", function () {
        if (isOpen) window.setTimeout(positionPanel, 40);
    }, true);

    window.addEventListener("mb:slot-ready", function () {
        window.setTimeout(function () {
            if (!onboardingWasStarted() && isFreshPlayer() && !isIntroCompleted()) {
                startIntro();
            } else if (onboardingWasStarted() && !isIntroCompleted()) {
                startIntro();
            }
            installMasteryHook();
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

    installMasteryHook();

    window.MBTutorial = {
        version: VERSION,
        start: function (options) { return startIntro(options); },
        close: function () { if (!mandatoryTask) close(true); },
        isOpen: function () { return isOpen; },
        isMandatory: function () { return !!mandatoryTask; },
        startMandatoryTour: startMandatoryTour,
        cancelMandatoryTour: function () { if (mandatoryTask) close(false); },
        hasCheckpointOrPastProgress: hasCheckpointOrPastProgress,
        showBossHelp: function () { return startBossArenaTour(pendingBossArena || {}); },
        registerSection: function (type, steps) {
            if (typeof type !== "string" || !type || !Array.isArray(steps) || !steps.length) return false;
            CONTEXT_STEPS[type] = steps;
            return true;
        },
        showSection: function (type) {
            if (!CONTEXT_STEPS[type] || isOpen || arenaIsOpen() ||
                !onboardingWasStarted() || !isIntroCompleted()) return false;
            if (typeof slotData !== "undefined" && slotData && slotData[flagForTour(type)] === true) return false;
            var first = CONTEXT_STEPS[type][0];
            var target = first && first.target ? document.querySelector(first.target) : null;
            if (!isVisible(target)) return false;
            return startTour(type);
        },
        hasShownSection: function (type) {
            return !!(typeof slotData !== "undefined" && slotData && slotData[flagForTour(type)] === true);
        },
        isOnboardingActive: function () {
            return onboardingWasStarted() && isIntroCompleted();
        }
    };

    console.log("[MB tutorial] Visual non-blocking tutorial v6 loaded.");
})();