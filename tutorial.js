// ============================================================
// MULTIVERSE BATTLE — BASIC TUTORIAL v1.0
// Автоматически показывается один раз на слот. Повторный запуск: код ОБУЧЕНИЕ.
// ============================================================
(function () {
    "use strict";

    if (window.MBTutorial) return;

    const steps = [
        {
            icon: "🌌",
            title: "Добро пожаловать в Multiverse Battle!",
            text: "Твоя цель — собирать персонажей, создавать сильный отряд и проходить всё более сложные волны. Это короткое обучение объяснит основу игры.",
            note: "Обучение можно пропустить. Прогресс прохождения игры от него не зависит."
        },
        {
            icon: "⚔️",
            title: "Битва и волны",
            text: "Открой вкладку «Битва». В обычном бою нажимай большую кнопку атаки, чтобы побеждать врагов и продвигаться по волнам. На арене боссов двигай сердечко, уклоняйся от атак и используй навыки персонажа.",
            note: "На компьютере для движения доступны WASD, на телефоне — экранный джойстик или выбранное управление."
        },
        {
            icon: "🃏",
            title: "Карты и твой отряд",
            text: "Во вкладке «Коллекция» находятся твои карты. Собирай персонажей и формируй основной отряд: одновременно в нём может быть до 6 карт. Подбирай состав под нужный стиль боя.",
            note: "Карты отличаются редкостью, характеристиками и способностями."
        },
        {
            icon: "🎰",
            title: "Лавка и усиления",
            text: "Вкладка «Лавка» объединяет товары, рулетку, инвентарь и улучшения. Здесь можно получать новые карты, покупать полезные предметы и усиливать игровой прогресс.",
            note: "Перед покупкой проверяй цену и описание. Звёзды лучше распределять с умом."
        },
        {
            icon: "👑",
            title: "Боссы и развитие",
            text: "На отдельных волнах тебя ждут боссы и особые испытания. Следи за здоровьем, используй способности и открывай чекпоинты. Улучшения, мастерство карт и экипировка помогут подготовиться к более трудным боям.",
            note: "Не обязательно осваивать все механики сразу. Новые системы можно изучать постепенно."
        },
        {
            icon: "📖",
            title: "Где искать помощь",
            text: "Во вкладке «Прочее» находятся ребирт, статистика, настройки и другие системные разделы. Подробные объяснения механик доступны в разделе «Справка».",
            note: "Чтобы пройти это обучение ещё раз, открой «Лавка» → «Коды» и введи ОБУЧЕНИЕ."
        }
    ];

    const styles = document.createElement("style");
    styles.textContent = `
        #mbBasicTutorial {
            position: fixed;
            inset: 0;
            z-index: 10050;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 18px;
            box-sizing: border-box;
            background: rgba(3, 5, 12, .82);
            backdrop-filter: blur(7px);
            -webkit-backdrop-filter: blur(7px);
        }
        #mbBasicTutorial[hidden] { display: none !important; }
        .mb-tutorial-card {
            width: min(100%, 520px);
            padding: 24px;
            box-sizing: border-box;
            border: 1px solid rgba(139, 213, 255, .28);
            border-radius: 22px;
            background:
                radial-gradient(circle at 85% 0%, rgba(73, 139, 208, .18), transparent 38%),
                linear-gradient(160deg, #1d2032, #10121e 72%);
            color: #f5f7ff;
            box-shadow: 0 24px 80px rgba(0,0,0,.62), 0 0 36px rgba(69,145,220,.12);
            font-family: Nunito, Arial, sans-serif;
        }
        .mb-tutorial-top {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 12px;
            margin-bottom: 18px;
            color: #9dcfff;
            font-size: 10px;
            font-weight: 1000;
            letter-spacing: 1.3px;
            text-transform: uppercase;
        }
        .mb-tutorial-count {
            flex: 0 0 auto;
            padding: 6px 9px;
            border: 1px solid rgba(157,207,255,.25);
            border-radius: 999px;
            background: rgba(89,155,220,.10);
            color: #d8edff;
            letter-spacing: .3px;
        }
        .mb-tutorial-progress {
            height: 5px;
            margin: -7px 0 22px;
            overflow: hidden;
            border-radius: 99px;
            background: rgba(255,255,255,.09);
        }
        .mb-tutorial-progress-fill {
            width: 16.666%;
            height: 100%;
            border-radius: inherit;
            background: linear-gradient(90deg, #59b8ff, #a4e0ff);
            transition: width .22s ease;
        }
        .mb-tutorial-icon {
            display: grid;
            width: 64px;
            height: 64px;
            margin: 0 auto 13px;
            place-items: center;
            border: 1px solid rgba(139,213,255,.23);
            border-radius: 18px;
            background: rgba(93,164,230,.12);
            font-size: 34px;
        }
        .mb-tutorial-title {
            margin: 0 0 12px;
            color: #fff;
            font-size: clamp(20px, 5vw, 25px);
            line-height: 1.2;
            font-weight: 1000;
            text-align: center;
        }
        .mb-tutorial-text {
            min-height: 100px;
            margin: 0;
            color: #d7dbea;
            font-size: 14px;
            line-height: 1.75;
            text-align: center;
            white-space: pre-line;
        }
        .mb-tutorial-note {
            margin-top: 17px;
            padding: 11px 13px;
            border-left: 3px solid #65bfff;
            border-radius: 8px;
            background: rgba(87,161,225,.09);
            color: #a9c8e4;
            font-size: 12px;
            line-height: 1.55;
        }
        .mb-tutorial-actions {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            margin-top: 22px;
        }
        .mb-tutorial-actions button {
            min-height: 43px;
            padding: 10px 15px;
            border: 1px solid rgba(255,255,255,.13);
            border-radius: 12px;
            color: #e7eaf3;
            background: rgba(255,255,255,.06);
            font: 900 12px Nunito, Arial, sans-serif;
            cursor: pointer;
        }
        .mb-tutorial-actions button:focus-visible {
            outline: 2px solid #8bd5ff;
            outline-offset: 3px;
        }
        #mbTutorialBack { margin-right: auto; }
        #mbTutorialSkip { color: #aeb8ca; }
        #mbTutorialNext {
            min-width: 128px;
            border-color: rgba(139,213,255,.38);
            background: linear-gradient(135deg, #287fbd, #2460a3);
            color: #fff;
        }
        @media (max-width: 480px) {
            .mb-tutorial-card { padding: 19px 16px; border-radius: 18px; }
            .mb-tutorial-text { min-height: 118px; font-size: 13px; }
            .mb-tutorial-actions { gap: 7px; }
            .mb-tutorial-actions button { padding: 10px 11px; font-size: 11px; }
            #mbTutorialNext { min-width: 110px; }
        }
        @media (prefers-reduced-motion: reduce) {
            .mb-tutorial-progress-fill { transition: none; }
        }
    `;
    document.head.appendChild(styles);

    const overlay = document.createElement("div");
    overlay.id = "mbBasicTutorial";
    overlay.hidden = true;
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "mbTutorialTitle");
    overlay.innerHTML = `
        <section class="mb-tutorial-card">
            <div class="mb-tutorial-top">
                <span>Multiverse Battle · Обучение</span>
                <span class="mb-tutorial-count" id="mbTutorialCount">ШАГ 1 / 6</span>
            </div>
            <div class="mb-tutorial-progress"><div class="mb-tutorial-progress-fill" id="mbTutorialProgress"></div></div>
            <div class="mb-tutorial-icon" id="mbTutorialIcon" aria-hidden="true">🌌</div>
            <h2 class="mb-tutorial-title" id="mbTutorialTitle"></h2>
            <p class="mb-tutorial-text" id="mbTutorialText"></p>
            <div class="mb-tutorial-note" id="mbTutorialNote"></div>
            <div class="mb-tutorial-actions">
                <button type="button" id="mbTutorialBack" hidden>← Назад</button>
                <button type="button" id="mbTutorialSkip">Пропустить</button>
                <button type="button" id="mbTutorialNext">Далее →</button>
            </div>
        </section>
    `;
    document.body.appendChild(overlay);

    const countEl = overlay.querySelector("#mbTutorialCount");
    const progressEl = overlay.querySelector("#mbTutorialProgress");
    const iconEl = overlay.querySelector("#mbTutorialIcon");
    const titleEl = overlay.querySelector("#mbTutorialTitle");
    const textEl = overlay.querySelector("#mbTutorialText");
    const noteEl = overlay.querySelector("#mbTutorialNote");
    const backBtn = overlay.querySelector("#mbTutorialBack");
    const skipBtn = overlay.querySelector("#mbTutorialSkip");
    const nextBtn = overlay.querySelector("#mbTutorialNext");

    let currentStep = 0;
    let isOpen = false;

    function tutorialAlreadyCompleted() {
        return typeof slotData !== "undefined" &&
            !!slotData &&
            slotData.mbBasicTutorialCompleted === true;
    }

    function renderStep() {
        const step = steps[currentStep];
        countEl.textContent = "ШАГ " + (currentStep + 1) + " / " + steps.length;
        progressEl.style.width = (((currentStep + 1) / steps.length) * 100) + "%";
        iconEl.textContent = step.icon;
        titleEl.textContent = step.title;
        textEl.textContent = step.text;
        noteEl.textContent = step.note;
        backBtn.hidden = currentStep === 0;
        nextBtn.textContent = currentStep === steps.length - 1 ? "Завершить ✓" : "Далее →";
    }

    function closeTutorial(markCompleted) {
        if (!isOpen) return;
        isOpen = false;
        overlay.hidden = true;
        if (markCompleted && typeof slotData !== "undefined" && slotData &&
            typeof currentSlot !== "undefined" && currentSlot >= 0) {
            slotData.mbBasicTutorialCompleted = true;
            if (typeof saveAll === "function") saveAll(true);
        }
    }

    function start(options) {
        options = options || {};
        if (isOpen) {
            currentStep = 0;
            renderStep();
            return true;
        }
        if (!options.force && tutorialAlreadyCompleted()) return false;
        currentStep = 0;
        isOpen = true;
        renderStep();
        overlay.hidden = false;
        nextBtn.focus();
        return true;
    }

    function next() {
        if (!isOpen) return;
        if (currentStep >= steps.length - 1) {
            closeTutorial(true);
            return;
        }
        currentStep++;
        renderStep();
    }

    function previous() {
        if (!isOpen || currentStep <= 0) return;
        currentStep--;
        renderStep();
    }

    nextBtn.addEventListener("click", next);
    backBtn.addEventListener("click", previous);
    skipBtn.addEventListener("click", function () { closeTutorial(true); });

    document.addEventListener("keydown", function (event) {
        if (!isOpen) return;
        if (event.key === "Escape") {
            event.preventDefault();
            closeTutorial(true);
        } else if (event.key === "ArrowRight") {
            event.preventDefault();
            next();
        } else if (event.key === "ArrowLeft") {
            event.preventDefault();
            previous();
        }
    });

    window.addEventListener("mb:slot-ready", function () {
        window.setTimeout(function () {
            if (!tutorialAlreadyCompleted()) start();
        }, 450);
    });

    window.addEventListener("mb:slot-changing", function () {
        closeTutorial(false);
    });

    window.MBTutorial = {
        start: start,
        close: function () { closeTutorial(true); },
        isOpen: function () { return isOpen; }
    };

    console.log("[MB tutorial] Базовое обучение загружено.");
})();
