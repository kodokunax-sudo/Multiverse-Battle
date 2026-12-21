// ============================================================
// MULTIVERSE BATTLE — INTERACTIVE FIRST-RUN TOUR v2.0
// Автозапуск только для нового игрока без прогресса.
// Повторный запуск в любой момент: код ОБУЧЕНИЕ.
// ============================================================
(function () {
    "use strict";

    if (window.MBTutorial && window.MBTutorial.version >= 2) return;

    const VERSION = 2;
    const STEPS = [
        {
            target: "#collectionGrid",
            title: "Твои карты",
            text: "Это настоящая коллекция. Здесь появляются все полученные персонажи. Нажми «Далее», чтобы посмотреть, куда их отправлять."
        },
        {
            target: "#teamList",
            title: "Собери отряд",
            text: "Вот твой основной отряд. Добавляй сюда персонажей из коллекции. В бою одновременно помогают до 6 карт."
        },
        {
            target: 'button.tab-btn[data-tab="battle"]',
            title: "Переходим в битву",
            text: "Нажми подсвеченную вкладку «Битва». Откроется настоящий боевой экран.",
            action: "navigate"
        },
        {
            target: "#enemyContainer",
            title: "Противник",
            text: "Здесь отображается враг, его здоровье и эффекты. Следи за полоской HP, чтобы понимать, сколько осталось до победы."
        },
        {
            target: "#clickArea",
            title: "Твоя атака",
            text: "Нажми большую кнопку атаки один раз. Увидишь, как твой удар отнимает здоровье врага. Это обычная атака в игре.",
            action: "demonstrate"
        },
        {
            target: 'button.sub-tab-btn[data-subtab="checkpoint"]',
            title: "Чекпоинты",
            text: "Нажми эту кнопку, чтобы открыть раздел контрольных точек.",
            action: "navigate"
        },
        {
            target: "#checkpointList",
            title: "Сохранение продвижения",
            text: "Здесь появляются открытые чекпоинты. Они открываются по мере прохождения волн и помогают вернуться к достигнутому рубежу после поражения."
        },
        {
            target: 'button.tab-btn[data-tab="shop"]',
            title: "Лавка",
            text: "Открой подсвеченную вкладку. Здесь находятся покупки, предметы, улучшения и рулетка.",
            action: "navigate"
        },
        {
            target: 'button.sub-tab-btn[data-subtab="gacha"]',
            title: "Рулетка",
            text: "Нажми «Рулетка», чтобы открыть систему получения новых карт.",
            action: "navigate"
        },
        {
            target: "#gachaItems",
            title: "Получение персонажей",
            text: "Здесь находятся доступные крутки. Проверяй редкость, стоимость и количество бесплатных попыток перед нажатием."
        },
        {
            target: 'button.tab-btn[data-tab="other"]',
            title: "Прочее",
            text: "Открой эту вкладку. Здесь находятся ребирт, статистика, слоты и настройки.",
            action: "navigate"
        },
        {
            target: 'button.sub-tab-btn[data-subtab="settings"]',
            title: "Настройки игры",
            text: "Нажми «Настройки», чтобы увидеть управление, звук и параметры графики.",
            action: "navigate"
        },
        {
            target: "#showFPSCheckbox",
            title: "Готово!",
            text: "Это один из настоящих переключателей настроек. Здесь можно включить счётчик FPS. Остальные параметры работают так же: меняешь настройку и игра применяет её. Обучение завершено!"
        }
    ];

    const style = document.createElement("style");
    style.textContent = [
        "#mbBasicTutorialTour{position:fixed;inset:0;z-index:100500;pointer-events:none;font-family:Nunito,Arial,sans-serif;}",
        "#mbBasicTutorialTour[hidden]{display:none!important;}",
        ".mb-tutorial-shade{position:fixed;background:rgba(3,5,12,.78);pointer-events:auto;}",
        "#mbTutorialPanel{position:fixed;left:50%;transform:translateX(-50%);width:min(520px,calc(100vw - 24px));max-height:42vh;overflow:auto;box-sizing:border-box;padding:17px 18px;border:1px solid rgba(126,199,255,.42);border-radius:17px;background:linear-gradient(150deg,#20283b,#101522 75%);box-shadow:0 18px 55px rgba(0,0,0,.62),0 0 30px rgba(65,153,220,.16);color:#f5f7ff;pointer-events:auto;}",
        "#mbTutorialEyebrow{margin-bottom:7px;color:#8bcfff;font-size:10px;font-weight:1000;letter-spacing:1.2px;text-transform:uppercase;}",
        "#mbTutorialTitle{margin:0 0 8px;font-size:20px;line-height:1.2;font-weight:1000;color:#fff;}",
        "#mbTutorialText{margin:0;color:#d7deec;font-size:13px;line-height:1.6;}",
        "#mbTutorialFooter{display:flex;align-items:center;justify-content:space-between;gap:9px;margin-top:14px;}",
        "#mbTutorialCount{color:#92a3bb;font-size:10px;font-weight:900;white-space:nowrap;}",
        ".mb-tutorial-actions{display:flex;gap:7px;}",
        ".mb-tutorial-actions button{min-height:38px;padding:8px 12px;border:1px solid rgba(255,255,255,.14);border-radius:10px;background:rgba(255,255,255,.06);color:#e9edf7;font:900 11px Nunito,Arial,sans-serif;cursor:pointer;}",
        ".mb-tutorial-actions button:focus-visible{outline:2px solid #8bcfff;outline-offset:3px;}",
        "#mbTutorialNext{border-color:rgba(126,199,255,.48);background:linear-gradient(135deg,#287fbd,#235b98);color:#fff;}",
        ".mb-tutorial-focus{outline:3px solid #8bd5ff!important;outline-offset:5px!important;}",
        "@media(max-width:480px){#mbTutorialPanel{padding:14px 13px;border-radius:14px;max-height:38vh;}#mbTutorialTitle{font-size:18px;}#mbTutorialText{font-size:12px;line-height:1.5;}.mb-tutorial-actions button{padding:8px 9px;font-size:10px;}}",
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
        '<div id="mbTutorialEyebrow">MULTIVERSE BATTLE · ТУР ПО ИГРЕ</div>' +
        '<h2 id="mbTutorialTitle"></h2>' +
        '<p id="mbTutorialText"></p>' +
        '<div id="mbTutorialFooter">' +
            '<span id="mbTutorialCount"></span>' +
            '<div class="mb-tutorial-actions">' +
                '<button type="button" id="mbTutorialSkip">Пропустить обучение</button>' +
                '<button type="button" id="mbTutorialNext">Далее →</button>' +
            '</div>' +
        '</div>';
    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    const titleEl = panel.querySelector("#mbTutorialTitle");
    const textEl = panel.querySelector("#mbTutorialText");
    const countEl = panel.querySelector("#mbTutorialCount");
    const nextBtn = panel.querySelector("#mbTutorialNext");
    const skipBtn = panel.querySelector("#mbTutorialSkip");

    let index = 0;
    let activeTarget = null;
    let isOpen = false;
    let advanceTimer = null;

    function numberOr(value, fallback) {
        const n = Number(value);
        return Number.isFinite(n) ? n : fallback;
    }

    function hasCheckpointOrPastProgress() {
        if (typeof slotData === "undefined" || !slotData) return true;

        const highest = Math.max(
            numberOr(typeof highestCheckpoint !== "undefined" ? highestCheckpoint : 1, 1),
            numberOr(slotData.highestCheckpoint, 1)
        );
        const highestWave = Math.max(
            numberOr(typeof highestWaveReached !== "undefined" ? highestWaveReached : 1, 1),
            numberOr(slotData.highestWaveReached, 1)
        );
        const currentWave = numberOr(typeof wave !== "undefined" ? wave : slotData.wave, 1);
        const selected = Math.max(
            numberOr(typeof activeCheckpoint !== "undefined" ? activeCheckpoint : 0, 0),
            numberOr(slotData.activeCheckpoint, 0)
        );
        const rebirths = Math.max(
            numberOr(typeof rebirthCount !== "undefined" ? rebirthCount : 0, 0),
            numberOr(slotData.rebirthCount, 0)
        );

        return highest > 1 || highestWave >= 50 || currentWave >= 50 ||
            selected > 0 || rebirths > 0;
    }

    function isFreshPlayer() {
        if (typeof currentSlot === "undefined" || currentSlot < 0 ||
            typeof slotData === "undefined" || !slotData) return false;

        // Не показываем обучение поверх слота, который ещё восстанавливается из облака.
        if (typeof mbCloudRecoveryPendingSlot !== "undefined" &&
            mbCloudRecoveryPendingSlot === currentSlot) return false;

        if (hasCheckpointOrPastProgress()) return false;

        const currentWave = numberOr(typeof wave !== "undefined" ? wave : slotData.wave, 1);
        const highestWave = numberOr(
            typeof highestWaveReached !== "undefined" ? highestWaveReached : slotData.highestWaveReached,
            1
        );
        return currentWave <= 1 && highestWave <= 1;
    }

    function isCompleted() {
        return typeof slotData !== "undefined" && slotData &&
            Number(slotData.mbBasicTutorialVersion) >= VERSION &&
            slotData.mbBasicTutorialCompleted === true;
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

        // Четыре затемнённые области оставляют настоящую кнопку/панель доступной для клика.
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

    function findTarget(step) {
        try { return document.querySelector(step.target); }
        catch (_error) { return null; }
    }

    function renderStep() {
        if (!isOpen) return;

        let step = STEPS[index];
        if (activeTarget) activeTarget.classList.remove("mb-tutorial-focus");
        activeTarget = findTarget(step);

        if (!isVisible(activeTarget)) {
            console.warn("[MB tutorial] Элемент шага не найден или скрыт:", step.target);
            if (index < STEPS.length - 1) {
                index++;
                renderStep();
            } else {
                close(true);
            }
            return;
        }

        activeTarget.classList.add("mb-tutorial-focus");
        titleEl.textContent = step.title;
        textEl.textContent = step.text;
        countEl.textContent = "ШАГ " + (index + 1) + " / " + STEPS.length;

        if (index === STEPS.length - 1) {
            nextBtn.textContent = "Завершить ✓";
        } else if (step.action === "navigate") {
            nextBtn.textContent = "Открыть →";
        } else if (step.action === "demonstrate") {
            nextBtn.textContent = "Пропустить шаг";
        } else {
            nextBtn.textContent = "Далее →";
        }

        overlay.hidden = false;
        activeTarget.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
        window.setTimeout(updateSpotlight, 280);
        window.setTimeout(updateSpotlight, 520);
    }

    function close(markCompleted) {
        if (!isOpen) return;
        isOpen = false;
        overlay.hidden = true;
        if (advanceTimer) {
            window.clearTimeout(advanceTimer);
            advanceTimer = null;
        }
        if (activeTarget) activeTarget.classList.remove("mb-tutorial-focus");
        activeTarget = null;

        if (markCompleted && typeof slotData !== "undefined" && slotData &&
            typeof currentSlot !== "undefined" && currentSlot >= 0) {
            slotData.mbBasicTutorialCompleted = true;
            slotData.mbBasicTutorialVersion = VERSION;
            slotData.mbBasicTutorialStarted = false;
            if (typeof saveAll === "function") saveAll(true);
        }
    }

    function goNext() {
        if (!isOpen) return;
        if (index >= STEPS.length - 1) {
            close(true);
            return;
        }
        index++;
        renderStep();
    }

    function start(options) {
        options = options || {};
        if (typeof currentSlot === "undefined" || currentSlot < 0 ||
            typeof slotData === "undefined" || !slotData) return false;

        if (!options.force) {
            if (!isFreshPlayer() || isCompleted()) return false;
            // После перезагрузки незаконченный тур можно продолжить даже после первых волн.
            if (slotData.mbBasicTutorialStarted !== true) {
                slotData.mbBasicTutorialStarted = true;
                if (typeof saveAll === "function") saveAll(true);
            }
        }

        if (isOpen) {
            index = 0;
            renderStep();
            return true;
        }

        const collectionTab = document.querySelector('button.tab-btn[data-tab="collection"]');
        if (collectionTab && !collectionTab.classList.contains("active")) collectionTab.click();
        const cardsSubTab = document.querySelector('#collectionTab button.sub-tab-btn[data-subtab="myCards"]');
        if (cardsSubTab && !cardsSubTab.classList.contains("active")) cardsSubTab.click();

        index = 0;
        isOpen = true;
        renderStep();
        return true;
    }

    nextBtn.addEventListener("click", function () {
        if (!isOpen) return;
        const step = STEPS[index];

        if (step.action === "navigate" && activeTarget && isVisible(activeTarget)) {
            // Реально нажимаем подсвеченную вкладку, чтобы игрок увидел сам раздел.
            activeTarget.click();
            return;
        }

        // Для обычных шагов «Далее» ведёт дальше; демонстрацию атаки можно пропустить.
        goNext();
    });

    skipBtn.addEventListener("click", function () { close(true); });

    document.addEventListener("click", function (event) {
        if (!isOpen || !activeTarget || !STEPS[index].action) return;
        if (activeTarget === event.target || activeTarget.contains(event.target)) {
            if (advanceTimer) window.clearTimeout(advanceTimer);
            advanceTimer = window.setTimeout(function () {
                advanceTimer = null;
                goNext();
            }, 120);
        }
    }, true);

    document.addEventListener("keydown", function (event) {
        if (!isOpen) return;
        if (event.key === "Escape") {
            event.preventDefault();
            close(true);
        } else if (event.key === "ArrowRight") {
            event.preventDefault();
            goNext();
        }
    });

    window.addEventListener("resize", updateSpotlight);
    window.addEventListener("scroll", function () {
        if (isOpen) window.setTimeout(updateSpotlight, 50);
    }, true);

    window.addEventListener("mb:slot-ready", function () {
        window.setTimeout(function () {
            if (!isCompleted() && isFreshPlayer()) start();
        }, 500);
    });

    window.addEventListener("mb:slot-changing", function () {
        close(false);
    });

    window.MBTutorial = {
        version: VERSION,
        start: start,
        close: function () { close(true); },
        isOpen: function () { return isOpen; },
        hasCheckpointOrPastProgress: hasCheckpointOrPastProgress
    };

    console.log("[MB tutorial] Interactive beginner tour v2 loaded.");
})();
