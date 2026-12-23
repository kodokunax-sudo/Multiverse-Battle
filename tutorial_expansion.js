// ============================================================
// MULTIVERSE BATTLE — CORE MECHANICS TUTORIAL v3
// Только базовые игровые механики. Никаких уроков про настройки,
// онлайн, справочные вкладки и второстепенные интерфейсные функции.
// ============================================================
(function () {
    "use strict";
    if (window.__mbTutorialExpansionLoaded) return;
    window.__mbTutorialExpansionLoaded = true;

    const T = window.MBTutorial;
    if (!T || typeof T.registerSection !== "function" || typeof T.showSection !== "function") {
        console.warn("[MB tutorial] Core tutorial API not found.");
        return;
    }

    const sections = {
        pass: [
            {
                target: "#passCurrentTierLabel",
                title: "Как работает Мультиверс Пасс",
                text: "Пасс состоит из 60 этапов. За клики ты получаешь 1 опыт, за обычную победу — 5, а за босса на каждой 10-й волне — 25. Опыт заполняет шкалу и открывает следующие этапы.",
                visual: ["👆 Клик +1", "🏆 Победа +5", "👹 Босс +25"]
            },
            {
                target: "#passProgressFill",
                title: "Полоса прогресса",
                text: "Когда шкала заполняется, этап повышается. На следующих этапах нужно больше опыта. Текущий запас и требование показаны над полосой.",
                visual: ["📊 Опыт / требование", "➡️ Новый этап"]
            },
            {
                target: "#passTiersList",
                title: "Забирай открытые награды",
                text: "Открытый этап не означает, что награда уже получена: нажми на неё, чтобы забрать. Неоткрытые этапы пока недоступны.",
                visual: ["✅ Открыто", "🎁 Забрать", "🔒 Закрыто"]
            },
            {
                target: "#dailyRewardsList button.btn-primary",
                title: "Ежедневная награда",
                text: "Отдельно от опыта пасса можно раз в день забрать награду текущего дня. После получения следующая дневная награда станет доступна при следующем ежедневном обновлении.",
                visual: ["📅 1 награда в день", "🎁 Забрать"]
            }
        ],
        upgrades: [
            {
                target: "#playerLevel",
                title: "Уровень игрока",
                text: "За победы ты получаешь опыт игрока: 5 за обычного врага и 25 за босса на волне, кратной 10. Требование растёт с уровнем: 150 × текущий уровень.",
                visual: ["🏆 Победа +5 XP", "👹 Босс +25 XP", "📈 Требование растёт"]
            },
            {
                target: "#expBar",
                title: "Заполняй шкалу опыта",
                text: "Когда шкала заполняется, уровень повышается. За повышение уровня игра также выдаёт звёзды. Новый уровень открывает некоторые улучшения.",
                visual: ["📊 Опыт → уровень", "⭐ Бонус звёзд", "🔓 Новые улучшения"]
            },
            {
                target: "#upgradeItems",
                title: "Улучшения игрока",
                text: "Покупай усиления за звёзды: сила повышает урон, живучесть — запас HP. Крит и сопротивление усталости открываются на более высоких уровнях. Кнопка «+1 ур.» покупает один уровень, а вторая тратит выбранный процент баланса.",
                visual: ["💪 Урон", "❤️ HP", "⚡ Крит", "😫 Сопротивление усталости"]
            }
        ],
        mastery: [
            {
                target: "#mbMasteryLevels",
                title: "Мастерство карты: 7 уровней",
                text: "Мастерство усиливает конкретную карту. Уровни постепенно открывают новые части её набора: статус с 3-го, способность с 4-го, SUPER с 5-го, усиление для боссов с 6-го и особый эффект 7-го уровня.",
                visual: ["⭐ 1–2: характеристики", "🌀 3: статус", "⚡ 4: способность", "🔥 5: SUPER", "👑 6–7: особые эффекты"]
            },
            {
                target: "#mbMasteryExpProgress",
                title: "Что нужно для роста",
                text: "Карты основного отряда получают опыт мастерства в бою за нанесённый и полученный урон. Для повышения уровня нужны сразу три ресурса: опыт этой карты, звёзды и очки Силы ⚡.",
                visual: ["📊 Опыт карты", "⭐ Звёзды", "⚡ Сила"]
            },
            {
                target: "#mbMasteryUpgradeButton",
                title: "Повышение мастерства",
                text: "Здесь повышается уровень выбранной карты. Смотри требования перед покупкой: если не хватает хотя бы одного ресурса, улучшение не пройдёт. До 7-го уровня может быть доведена только одна карта одновременно.",
                visual: ["⬆️ Следующий уровень", "⚠️ Проверь все требования", "7️⃣ Одна карта на максимуме"]
            }
        ],
        fatigue: [
            {
                target: "#fatigueBar",
                title: "Усталость снижает твой урон",
                text: "Усталость растёт от атак. Она напрямую уменьшает урон игрока: при 0% сохраняется весь урон, при 50% остаётся половина, при 100% урон игрока от этой формулы падает до нуля.",
                visual: ["0% → 100% урона", "50% → 50% урона", "100% → 0% урона"]
            },
            {
                target: "#restBtn",
                title: "Отдых восстанавливает силы",
                text: "Нажми «Отдых», чтобы снять 40 пунктов усталости. Цена зависит от текущей усталости и отображается на кнопке. Чем выше усталость, тем дороже отдых, максимум — 200⭐.",
                visual: ["💤 −40 усталости", "⭐ Цена на кнопке", "🔒 Максимум 200⭐"]
            }
        ],
        afk: [
            {
                target: "#afkStatus",
                title: "Отдельный АФК-фарм",
                text: "АФК-фарм сражается автоматически и использует отдельный АФК-отряд из Коллекции. Он не подменяет основной отряд для ручного боя.",
                visual: ["💤 Отдельная команда", "🤖 Автоматические бои"]
            },
            {
                target: "#afkWave",
                title: "Свои волны и награды",
                text: "У АФК-фарма собственный счётчик волн. Победы дают звёзды, опыт игрока, опыт пасса и добычу, но не продвигают твою основную волну и не открывают основные чекпоинты.",
                visual: ["🌊 Своя волна", "⭐ Звёзды", "📈 Опыт", "🎫 Пасс"]
            },
            {
                target: "#toggleAfkBtn",
                title: "Запуск и остановка",
                text: "Перед запуском проверь АФК-отряд в Коллекции. Этой кнопкой включай или останавливай автоматический фарм.",
                visual: ["👥 Проверь АФК-отряд", "▶ Запустить", "■ Остановить"]
            }
        ],
        checkpoints: [
            {
                target: "#checkpointList",
                title: "Чекпоинты каждые 50 волн",
                text: "По мере продвижения открываются точки на 50-й, 100-й, 150-й и следующих кратных 50 волнах. Выбрать можно только уже открытый чекпоинт.",
                visual: ["🚩 50", "🚩 100", "🚩 150", "🔓 Только открытые"]
            },
            {
                target: "#checkpointList",
                title: "Перейти сейчас или оставить на смерть",
                text: "При выборе чекпоинта нажми OK, чтобы перейти на него сразу. Отмена оставит его точкой возврата после поражения. Повторное нажатие на выбранный чекпоинт отключает его.",
                visual: ["✅ OK → перейти сейчас", "↩️ Отмена → возврат после поражения", "× Снять выбор"]
            }
        ],
        rebirth: [
            {
                target: "#rebirthInfo",
                title: "Когда доступен ребирт",
                text: "Требование меняется с каждым ребиртом. На первых этапах нужно победить определённого босса; на последующих — достичь указанной волны. Точное условие написано здесь.",
                visual: ["👹 Победить нужного босса", "🌊 Или достичь нужной волны"]
            },
            {
                target: "#doRebirthBtn",
                title: "Что сбрасывается",
                text: "Ребирт начинает новый цикл: основная волна, уровень игрока, звёзды, улучшения, команды, усталость, пасс и большая часть коллекции начинают заново. Ты получаешь 3 новые стартовые карты и бонус звёзд ×2 на ограниченное время.",
                visual: ["🌊 Волна → 1", "📈 Уровень → 1", "⭐ Звёзды → 100", "🎴 3 новые карты"]
            },
            {
                target: "#rebirthInfo",
                title: "Особые исключения",
                text: "Обычные карты не сохраняются автоматически. Есть исключения: карта с мастерством 7 и Гуррен с развитием 8/8 могут перейти в следующий цикл. Проверь условия до подтверждения.",
                visual: ["7️⃣ Мастерство 7", "🌀 Гуррен 8/8", "⚠️ Остальное сбрасывается"]
            }
        ],
        gacha: [
            {
                target: "#gachaItems",
                title: "Получение карт через крутки",
                text: "Разные типы круток имеют свою стоимость, лимит и диапазон редкостей. Не каждая крутка может дать любую редкость.",
                visual: ["⭐ Цена", "🏆 Диапазон редкостей", "🔒 Лимит"]
            },
            {
                target: "#gachaItems",
                title: "Проверяй шансы перед круткой",
                text: "Нажми кнопку «?» рядом с круткой, чтобы увидеть точные шансы. Для некоторых типов также нужны специальные токены или бесплатные прокрутки.",
                visual: ["❔ Точные шансы", "🎟️ Токены", "🎲 Крутить"]
            }
        ]
    };

    Object.keys(sections).forEach(function (name) {
        T.registerSection(name, sections[name]);
    });

    function visible(element) {
        if (!element || !element.getClientRects || !element.getClientRects().length) return false;
        const css = window.getComputedStyle(element);
        return css.display !== "none" && css.visibility !== "hidden" && Number(css.opacity || 1) !== 0;
    }
    function arenaIsOpen() {
        const arena = document.getElementById("arenaOverlay");
        return !!(arena && window.getComputedStyle(arena).display !== "none");
    }
    function schedule(type, condition, delay) {
        window.setTimeout(function () {
            if (!T.isOnboardingActive() || T.isOpen() || arenaIsOpen() || T.hasShownSection(type)) return;
            try { if (typeof condition === "function" && !condition()) return; }
            catch (_error) { return; }
            T.showSection(type);
        }, Number(delay) || 180);
    }
    function gachaAvailable() {
        const box = document.getElementById("gachaItems");
        return visible(box) && !!box.querySelector('button.gacha-btn:not([disabled])');
    }

    document.addEventListener("click", function (event) {
        const target = event.target && event.target.closest ? event.target.closest("button") : null;
        if (!target || !T.isOnboardingActive() || T.isOpen() || arenaIsOpen()) return;

        if (target.closest('#shopTab button.sub-tab-btn[data-subtab="gacha"]')) {
            schedule("gacha", gachaAvailable);
            return;
        }
        if (target.closest('#battleTab button.sub-tab-btn[data-subtab="afk"]')) {
            schedule("afk", function () { return visible(document.getElementById("toggleAfkBtn")); });
            return;
        }
        if (target.closest('#battleTab button.sub-tab-btn[data-subtab="checkpoint"]')) {
            schedule("checkpoints", function () {
                return Number(typeof highestCheckpoint !== "undefined" ? highestCheckpoint : 1) >= 50 &&
                    visible(document.getElementById("checkpointList"));
            });
            return;
        }
        if (target.closest('#otherTab button.sub-tab-btn[data-subtab="rebirthMain"]')) {
            schedule("rebirth", function () {
                return typeof canDoRebirth === "function" && canDoRebirth() &&
                    visible(document.getElementById("rebirthInfo"));
            });
        }
    }, true);

    console.log("[MB tutorial] Core mechanics lessons registered: " + Object.keys(sections).join(", "));
})();