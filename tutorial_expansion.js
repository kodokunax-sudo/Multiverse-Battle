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


    // ============================================================
    // ОБЯЗАТЕЛЬНЫЕ ПРАКТИЧЕСКИЕ ЭТАПЫ
    // ============================================================
    let latestBossButtonId = null;
    let latestBossIsUnique = false;
    let wrappedToggleSuper = null;
    let weaponTaskStarting = false;
    let secretMasteryTaskStarting = false;
    let secretUseTaskStarting = false;
    let secretArenaStartedForTask = false;
    let secretCollectionFilterSnapshot = null;

    function hasActiveSlot() {
        return typeof slotData !== "undefined" && !!slotData &&
            typeof currentSlot !== "undefined" && currentSlot >= 0;
    }
    function saveMandatoryProgress() {
        try { if (typeof saveAll === "function") saveAll(true); } catch (_error) {}
    }
    function getEquippedWeapon() {
        try {
            const equipment = typeof window.getEquipmentData === "function" ? window.getEquipmentData() : null;
            return equipment && equipment.weapon ? equipment.weapon : null;
        } catch (_error) { return null; }
    }
    function getStoredWeapons() {
        try {
            const storage = typeof window.getWeaponStorage === "function" ? window.getWeaponStorage() : [];
            return Array.isArray(storage) ? storage : [];
        } catch (_error) { return []; }
    }
    function clickMainTab(name) {
        const button = document.querySelector('button.tab-btn[data-tab="' + name + '"]');
        if (button) button.click();
    }
    function clickBattleInventory() {
        clickMainTab("battle");
        const inventoryButton = document.querySelector('#battleTab button.sub-tab-btn[data-subtab="inventory"]');
        if (inventoryButton) inventoryButton.click();
        if (typeof window.renderInventory === "function") window.renderInventory();
    }
    function currentSecretById(id) {
        if (!Array.isArray(myCards)) return null;
        return myCards.find(function (card) { return card && String(card.id) === String(id); }) || null;
    }
    function secretCanReachMasteryFive(card) {
        if (!card || card.rarity !== "Секретная" || !card.superAbility) return false;
        const level = Math.max(1, Math.min(7, Number(card.mastery) || 1));
        if (level >= 5) return true;
        if (typeof window.getMasteryMaxUpgradePlan !== "function") return false;
        try {
            const plan = window.getMasteryMaxUpgradePlan(card);
            return !!(plan && Number(plan.targetLevel) >= 5);
        } catch (_error) { return false; }
    }
    function selectSecretCandidate() {
        if (!Array.isArray(myCards)) return null;
        const savedId = hasActiveSlot() ? slotData.mbMandatorySecretSuperCardId : null;
        if (savedId != null) {
            const savedCard = currentSecretById(savedId);
            if (secretCanReachMasteryFive(savedCard)) return savedCard;
            if (hasActiveSlot()) {
                slotData.mbMandatorySecretSuperCardId = null;
                slotData.mbMandatorySecretMastery5Complete = false;
                slotData.mbMandatorySecretSuperUsed = false;
            }
        }
        const candidates = [];
        myCards.forEach(function (card, index) {
            if (!secretCanReachMasteryFive(card)) return;
            candidates.push({
                card: card,
                inTeam: Array.isArray(team) && team.indexOf(index) !== -1,
                level: Math.max(1, Number(card.mastery) || 1)
            });
        });
        candidates.sort(function (a, b) {
            if (a.inTeam !== b.inTeam) return a.inTeam ? -1 : 1;
            return b.level - a.level;
        });
        return candidates.length ? candidates[0].card : null;
    }
    function findSecretIndex(card) {
        return Array.isArray(myCards) ? myCards.findIndex(function (item) {
            return item && String(item.id) === String(card.id);
        }) : -1;
    }
    function collectionFilterSnapshot() {
        const search = document.getElementById("cardSearchInput");
        const rarity = document.getElementById("cardRarityFilter");
        let searchValue = search ? String(search.value || "") :
            (typeof cardFilter !== "undefined" ? String(cardFilter.search || "") : "");
        let rarityValue = rarity ? String(rarity.value || "all") :
            (typeof cardFilter !== "undefined" ? String(cardFilter.rarity || "all") : "all");

        // Older tutorial builds left the selected Secret card's name in the search field.
        // Do not preserve that stale tutorial-only filter when migrating an active lesson.
        const trackedCard = hasActiveSlot()
            ? currentSecretById(slotData.mbMandatorySecretSuperCardId)
            : null;
        if (trackedCard && searchValue.trim().toLowerCase() === String(trackedCard.name || "").trim().toLowerCase()) {
            searchValue = "";
            rarityValue = "all";
        }

        return {
            search: searchValue,
            rarity: rarityValue,
            page: typeof mbCollectionPage === "number" ? mbCollectionPage : 0
        };
    }

    function setCollectionFilters(searchValue, rarityValue) {
        const search = document.getElementById("cardSearchInput");
        const rarity = document.getElementById("cardRarityFilter");
        const nextSearch = String(searchValue || "");
        const nextRarity = String(rarityValue || "all");

        if (typeof cardFilter !== "undefined" && cardFilter) {
            cardFilter.search = nextSearch;
            cardFilter.rarity = nextRarity;
        }
        if (search) search.value = nextSearch;
        if (rarity) rarity.value = nextRarity;
        if (typeof window.renderMyCards === "function") window.renderMyCards();
    }

    function getCollectionPageForCard(card) {
        const targetIndex = findSecretIndex(card);
        if (targetIndex < 0 || !Array.isArray(myCards)) return 0;

        const entries = [];
        myCards.forEach(function (item, index) {
            if (item) entries.push({ cd: item, idx: index });
        });

        const sortMode = typeof cardFilter !== "undefined" && cardFilter
            ? String(cardFilter.sort || "default")
            : (document.getElementById("cardSortFilter") || {}).value || "default";

        if (sortMode === "power_desc" || sortMode === "power_asc") {
            entries.forEach(function (entry) {
                entry.sortValue = typeof getCardOverallPower === "function"
                    ? getCardOverallPower(entry.cd) : 0;
            });
        } else if (sortMode === "rarity_desc") {
            const rarityOrder = ["Обычная","Редкая","Сверх редкая","Эпик","Мифическая","Легендарная","Секретная","Звёздная","Эволюционная","Босс"];
            entries.forEach(function (entry) {
                entry.sortValue = rarityOrder.indexOf(entry.cd.rarity);
            });
        }

        if (sortMode !== "default") {
            entries.sort(function (a, b) {
                const ca = a.cd, cb = b.cd;
                switch (sortMode) {
                    case "dmg_desc": return cb.damage - ca.damage;
                    case "dmg_asc": return ca.damage - cb.damage;
                    case "power_desc": return b.sortValue - a.sortValue;
                    case "power_asc": return a.sortValue - b.sortValue;
                    case "hp_desc": return cb.hp - ca.hp;
                    case "speed_desc": return (cb.speed || 0.5) - (ca.speed || 0.5);
                    case "rarity_desc": return b.sortValue - a.sortValue;
                    case "mastery_desc": return (cb.mastery || 1) - (ca.mastery || 1);
                    case "name_asc": return String(ca.name || "").localeCompare(String(cb.name || ""));
                    default: return 0;
                }
            });
        }

        const position = entries.findIndex(function (entry) { return entry.idx === targetIndex; });
        const pageSize = typeof MB_COLLECTION_PAGE_SIZE === "number" && MB_COLLECTION_PAGE_SIZE > 0
            ? MB_COLLECTION_PAGE_SIZE : 48;
        return position >= 0 ? Math.floor(position / pageSize) : 0;
    }

    function restoreSecretCollectionFilters() {
        if (!secretCollectionFilterSnapshot) return;
        const snapshot = secretCollectionFilterSnapshot;
        secretCollectionFilterSnapshot = null;
        setCollectionFilters(snapshot.search, snapshot.rarity);
        if (typeof mbCollectionPage === "number") {
            mbCollectionPage = Math.max(0, Number(snapshot.page) || 0);
        }
        if (typeof window.renderMyCards === "function") window.renderMyCards();
    }

    function openSecretCard(card) {
        if (!secretCollectionFilterSnapshot) {
            secretCollectionFilterSnapshot = collectionFilterSnapshot();
        }

        clickMainTab("collection");
        const cardsButton = document.querySelector('#collectionTab button.sub-tab-btn[data-subtab="myCards"]');
        if (cardsButton) cardsButton.click();

        // Keep the player's full collection and pagination intact. Only move to the page
        // containing the lesson card instead of filtering the grid down to one result.
        setCollectionFilters("", "all");
        if (typeof mbCollectionPage === "number") {
            mbCollectionPage = getCollectionPageForCard(card);
        }
        if (typeof window.renderMyCards === "function") window.renderMyCards();
    }
    function secretCardTile(card) {
        const index = findSecretIndex(card);
        if (index < 0) return null;
        return document.querySelector('#collectionGrid .card-item[onclick="toggleTeam(' + index + ')"]');
    }
    function secretMasteryButton(card) {
        const index = findSecretIndex(card);
        if (index < 0) return null;
        return document.querySelector('#collectionGrid .card-item div.remove-icon[onclick="event.stopPropagation();showMasteryModal(' + index + ')"]');
    }
    function startWeaponPreparation() {
        if (!hasActiveSlot() || getEquippedWeapon()) return false;
        if (weaponTaskStarting) return true;
        // The Roger requirement has priority over an unfinished Secret-card lesson.
        secretMasteryTaskStarting = false;
        secretUseTaskStarting = false;
        secretArenaStartedForTask = false;
        weaponTaskStarting = true;
        clickBattleInventory();

        const stored = getStoredWeapons();
        if (stored.length && typeof window.switchEquipTab === "function") {
            window.switchEquipTab("weapons");
        }
        const steps = [];
        if (stored.length) {
            steps.push({
                target: function () {
                    return document.querySelector('#inventoryContent button[onclick="switchInvTab(\'equipment\')"]');
                },
                title: "Открой снаряжение",
                text: "У тебя уже есть оружие в хранилище. Открой раздел «Снаряжение», чтобы надеть его.",
                visual: ["🎒 Инвентарь", "⚔️ Снаряжение"],
                action: "navigate"
            });
            steps.push({
                target: function () {
                    const box = document.getElementById("inventoryContent");
                    if (!box) return null;
                    return Array.from(box.querySelectorAll('button[onclick*="equipFromStorage"]'))
                        .find(function (button) { return button.getAttribute("onclick").indexOf("'weapon'") !== -1 && !button.disabled; }) || null;
                },
                title: "Надень готовое оружие",
                text: "Нажми кнопку ниже, чтобы надеть первое доступное оружие из хранилища. Оно сразу станет активным.",
                visual: ["⚔️ Надеть", "✅ Подойдёт любое оружие"],
                action: "navigate",
                continueLabel: "Надеть →",
                advanceDelay: 350,
                waitForTarget: true
            });
        } else {
            steps.push({
                target: function () {
                    return document.querySelector('#inventoryContent button[onclick="switchInvTab(\'craft\')"]');
                },
                title: "Открой ковку",
                text: "Готового оружия в хранилище нет. Открой «Ковка», чтобы создать его из найденных материалов.",
                visual: ["🔥 Ковка", "🧱 Материалы"],
                action: "navigate"
            });
            steps.push({
                target: function () {
                    return document.querySelector('#inventoryContent button[onclick="switchCraftTab(\'weapons\')"]');
                },
                title: "Выбери оружие",
                text: "Переключись на вкладку «Оружие». Можно создать любой доступный рецепт, редкость не важна.",
                visual: ["⚔️ Вкладка «Оружие»"],
                action: "navigate"
            });
            steps.push({
                target: "#inventoryContent",
                title: "Создай оружие",
                text: "Найди любой доступный рецепт и нажми «Создать». Если материалов пока не хватает, продолжай обычный фарм и возвращайся сюда. Созданное оружие автоматически экипируется.",
                visual: ["🔨 Создать", "✅ Любой рецепт"],
                check: function () { return !!getEquippedWeapon(); },
                checkLabel: "Проверить оружие ✓",
                failMessage: "Оружие ещё не создано или не экипировано. Создай любой доступный рецепт и проверь снова."
            });
        }
        steps.push({
            target: "#inventoryContent",
            title: "Проверь экипировку",
            text: "Для битвы с Роджером и Белоусом обязательно должно быть надетое оружие.",
            visual: ["⚔️ Активное оружие", "✅ Готово к бою"],
            check: function () { return !!getEquippedWeapon(); },
            checkLabel: "Проверить экипировку ✓",
            failMessage: "Экипированное оружие не найдено. Надень его или создай новое."
        });

        const started = T.startMandatoryTour("weaponPreparationBeforeRoger", steps, {
            force: true,
            onComplete: function () {
                weaponTaskStarting = false;
                if (hasActiveSlot()) {
                    slotData.mbMandatoryWeaponBeforeRWBComplete = true;
                    saveMandatoryProgress();
                }
                window.setTimeout(checkSecretMasteryOpportunity, 250);
                window.setTimeout(startSecretSuperDemonstration, 450);
            }
        });
        if (!started) weaponTaskStarting = false;
        return started;
    }

    function startSecretMasteryPreparation(card) {
        if (!hasActiveSlot() || !card || secretMasteryTaskStarting || T.isMandatory()) return false;
        const cardIndex = findSecretIndex(card);
        if (cardIndex < 0) return false;
        secretMasteryTaskStarting = true;
        slotData.mbMandatorySecretSuperCardId = card.id;
        saveMandatoryProgress();
        openSecretCard(card);

        const steps = [];
        let currentLevel = Math.max(1, Math.min(7, Number(card.mastery) || 1));
        for (let targetLevel = currentLevel + 1; targetLevel <= 5; targetLevel++) {
            steps.push({
                target: function () { return secretMasteryButton(card); },
                title: "Открой мастерство секретки",
                text: "Нажми «Открыть мастерство», чтобы перейти к уровням карты «" + card.name + "».",
                visual: ["⭐ Мастерство", "💎 Секретная карта"],
                action: "navigate",
                continueLabel: "Мастерство →",
                waitForTarget: true
            });
            steps.push({
                target: "#mbMasteryUpgradeButton",
                title: "Повышение до " + targetLevel + " уровня",
                text: "Нажми кнопку ниже, чтобы повысить карту на один уровень. На 5-м уровне откроется SUPER.",
                visual: ["⬆️ Уровень " + targetLevel + "/5", "🔥 SUPER на 5-м"],
                action: "navigate",
                continueLabel: "Прокачать →",
                advanceDelay: 650,
                waitForTarget: true,
                failMessage: "Кнопка прокачки недоступна. Проверь опыт карты, звёзды и очки Силы."
            });
            steps.push({
                target: "#collectionGrid",
                title: "Проверь повышение",
                text: "Игра должна показать новый уровень мастерства. Проверь, что «" + card.name + "» достигла " + targetLevel + " уровня.",
                visual: ["⭐ Мастерство " + targetLevel + "/5"],
                check: function () { return Number(card.mastery) >= targetLevel; },
                checkLabel: "Проверить уровень ✓",
                failMessage: "Карта ещё не достигла " + targetLevel + " уровня. Открой её мастерство и закончи улучшение."
            });
        }
        if (!steps.length) {
            steps.push({
                target: "#collectionGrid",
                title: "SUPER уже открыт",
                text: "Эта секретная карта уже достигла 5-го уровня мастерства. Теперь нужно применить её SUPER в настоящей битве с боссом.",
                visual: ["✅ Мастерство 5+", "🔥 SUPER открыт"],
                check: function () { return Number(card.mastery) >= 5; },
                checkLabel: "Продолжить ✓"
            });
        }

        const started = T.startMandatoryTour("secretMasteryFivePreparation", steps, {
            force: true,
            onComplete: function () {
                secretMasteryTaskStarting = false;
                restoreSecretCollectionFilters();
                if (hasActiveSlot()) {
                    slotData.mbMandatorySecretMastery5Complete = true;
                    slotData.mbMandatorySecretSuperCardId = card.id;
                    saveMandatoryProgress();
                }
                window.setTimeout(startSecretSuperDemonstration, 350);
            },
            onCancel: function () {
                secretMasteryTaskStarting = false;
                restoreSecretCollectionFilters();
            }
        });
        if (!started) {
            secretMasteryTaskStarting = false;
            restoreSecretCollectionFilters();
        }
        return started;
    }

    function findAvailableBossLaunchButton() {
        // Mastery 5 unlocks the regular SUPER. Unique bosses require mastery 6,
        // so the first demonstration must happen in a standard arena.
        if (latestBossIsUnique) return null;
        const currentWave = Number(typeof wave !== "undefined" ? wave : 0);
        if (typeof bossTemplates !== "undefined" && bossTemplates[currentWave] !== undefined) return null;
        if (typeof window.isUniqueBossActive === "function" && window.isUniqueBossActive() !== null) return null;
        const button = document.getElementById("startArenaBtn");
        return button && visible(button) && !button.disabled ? button : null;
    }

    function secretUseSteps(card, bossButtonId) {
        const steps = [];
        const cardIndex = findSecretIndex(card);
        if (cardIndex < 0) return steps;
        // Reveal the team controls too, even when this card is already in the team.
        openSecretCard(card);

        if (!Array.isArray(team) || team.indexOf(cardIndex) < 0) {
            steps.push({
                target: function () { return secretCardTile(card); },
                title: "Добавь секретку в основной отряд",
                text: "SUPER главного персонажа доступен на арене. Нажми на карточку «" + card.name + "», чтобы добавить её в основной отряд. Если все 6 мест заняты, сначала убери одну карту.",
                visual: ["👆 Выбери секретку", "👥 Основной отряд: до 6 карт"],
                check: function () { return Array.isArray(team) && team.indexOf(findSecretIndex(card)) >= 0; },
                checkLabel: "Проверить отряд ✓",
                failMessage: "Карта не добавлена в основной отряд. Освободи место, если команда заполнена, и нажми на неё."
            });
        }
        const selectedMain = function () {
            if (!Array.isArray(team) || typeof mainCardIndex !== "number") return false;
            return team[mainCardIndex] === findSecretIndex(card);
        };
        if (!selectedMain()) {
            steps.push({
                target: function () {
                    const pos = Array.isArray(team) ? team.indexOf(findSecretIndex(card)) : -1;
                    if (pos < 0) return null;
                    return document.querySelector('#teamList button[onclick="event.stopPropagation();setMainCard(' + pos + ')"]');
                },
                title: "Сделай секретку главной",
                text: "Нажми «Выбрать главной» ниже. Именно главный персонаж использует свой SUPER.",
                visual: ["👑 Главная карта", "🔥 SUPER секретки"],
                action: "navigate",
                continueLabel: "Выбрать главной →",
                waitForTarget: true
            });
        }
        steps.push({
            target: 'button.tab-btn[data-tab="battle"]',
            title: "Перейди в битву",
            text: "Открой вкладку «Битва», чтобы применить SUPER в настоящей арене босса.",
            visual: ["⚔️ Битва"],
            action: "navigate"
        });
        steps.push({
            target: '#battleTab button.sub-tab-btn[data-subtab="fight"]',
            title: "Открой вкладку боя",
            text: "Перейди в основную вкладку «Бой». Здесь находится доступная арена.",
            visual: ["👹 Бой"],
            action: "navigate",
            waitForTarget: true
        });
        steps.push({
            target: function () { return findAvailableBossLaunchButton(); },
            title: "Запусти арену",
            text: "Нажми кнопку доступного босса. После загрузки арены появится кнопка SUPER.",
            visual: ["⚔️ Начать бой", "🔥 Применить SUPER"],
            action: "navigate",
            continueLabel: "Начать бой →",
            advanceDelay: 700,
            waitForTarget: true,
            failMessage: "Кнопка арены больше недоступна. Дождись следующего доступного босса."
        });
        steps.push({
            target: function () {
                const button = document.getElementById("superBtn");
                return visible(button) ? button : document.getElementById("arenaCanvas");
            },
            title: "Используй SUPER секретки",
            text: "Нажми «⚡ СУПЕР» или активируй SUPER выбранным мобильным управлением. Убедись, что способность сработала, затем нажми «Проверить».",
            visual: ["💎 " + card.name, "⭐ Мастерство 5+", "⚡ SUPER"],
            check: function () {
                return hasActiveSlot() && slotData.mbMandatorySecretSuperUsed === true;
            },
            checkLabel: "Проверить SUPER ✓",
            failMessage: "SUPER ещё не применён. Нажми кнопку «⚡ СУПЕР» на арене, затем проверь снова."
        });
        return steps;
    }

    function startSecretSuperDemonstration() {
        if (!hasActiveSlot() || slotData.mbMandatorySecretSuperComplete === true ||
            slotData.mbMandatorySecretMastery5Complete !== true ||
            secretUseTaskStarting || T.isMandatory() || arenaIsOpen()) return false;
        const card = currentSecretById(slotData.mbMandatorySecretSuperCardId);
        if (slotData.mbMandatorySecretSuperUsed === true) {
            slotData.mbMandatorySecretSuperComplete = true;
            slotData.mbMandatorySecretSuperCardId = null;
            saveMandatoryProgress();
            return false;
        }
        if (!card || Number(card.mastery) < 5 || !card.superAbility) {
            slotData.mbMandatorySecretMastery5Complete = false;
            slotData.mbMandatorySecretSuperCardId = null;
            saveMandatoryProgress();
            window.setTimeout(checkSecretMasteryOpportunity, 0);
            return false;
        }

        const bossButton = findAvailableBossLaunchButton();
        if (!bossButton) return false;

        secretUseTaskStarting = true;
        secretArenaStartedForTask = false;
        const steps = secretUseSteps(card, bossButton.id);
        if (!steps.length) {
            secretUseTaskStarting = false;
            return false;
        }
        const started = T.startMandatoryTour("secretSuperDemonstration", steps, {
            force: true,
            allowArena: true,
            onComplete: function () {
                secretUseTaskStarting = false;
                secretArenaStartedForTask = false;
                restoreSecretCollectionFilters();
                if (hasActiveSlot()) {
                    slotData.mbMandatorySecretSuperComplete = true;
                    slotData.mbMandatorySecretSuperCardId = null;
                    slotData.mbMandatorySecretSuperUsed = false;
                    saveMandatoryProgress();
                }
            },
            onCancel: function () {
                secretUseTaskStarting = false;
                secretArenaStartedForTask = false;
                restoreSecretCollectionFilters();
            }
        });
        if (!started) {
            secretUseTaskStarting = false;
            restoreSecretCollectionFilters();
        }
        return started;
    }

    function checkSecretMasteryOpportunity() {
        if (!hasActiveSlot() || slotData.mbMandatorySecretSuperComplete === true ||
            slotData.mbMandatorySecretMastery5Complete === true ||
            T.isOpen() || arenaIsOpen()) return false;
        const candidate = selectSecretCandidate();
        if (!candidate) return false;
        if (slotData.mbMandatorySecretSuperCardId == null) {
            slotData.mbMandatorySecretSuperCardId = candidate.id;
            saveMandatoryProgress();
        }
        return startSecretMasteryPreparation(currentSecretById(slotData.mbMandatorySecretSuperCardId));
    }

    function handleBossAvailable(event) {
        const detail = event && event.detail ? event.detail : {};
        latestBossButtonId = detail.buttonId || latestBossButtonId;
        latestBossIsUnique = detail.isUniqueBoss === true;

        if (detail.buttonId === "startRogerWB" &&
            hasActiveSlot() &&
            !getEquippedWeapon()) {
            slotData.mbMandatoryWeaponBeforeRWBComplete = false;
            saveMandatoryProgress();
            startWeaponPreparation();
            return;
        }
        window.setTimeout(function () {
            if (!hasActiveSlot() || T.isMandatory() || T.isOpen()) return;
            if (slotData.mbMandatorySecretMastery5Complete === true) {
                startSecretSuperDemonstration();
            } else {
                checkSecretMasteryOpportunity();
            }
        }, 250);
    }
    window.addEventListener("mb:boss-available", handleBossAvailable);

    // The Roger/Whitebeard launch button cannot be used to skip weapon preparation.
    document.addEventListener("click", function (event) {
        const button = event.target && event.target.closest ? event.target.closest("#startRogerWB") : null;
        if (!button || !hasActiveSlot()) return;
        if (getEquippedWeapon()) {
            if (weaponTaskStarting && T.isMandatory()) T.cancelMandatoryTour();
            weaponTaskStarting = false;
            if (slotData.mbMandatoryWeaponBeforeRWBComplete !== true) {
                slotData.mbMandatoryWeaponBeforeRWBComplete = true;
                saveMandatoryProgress();
            }
            return;
        }
        slotData.mbMandatoryWeaponBeforeRWBComplete = false;
        saveMandatoryProgress();
        event.preventDefault();
        event.stopImmediatePropagation();
        startWeaponPreparation();
    }, true);

    // Catch SUPER activation from both the button and mobile double-tap/swipe controls.
    function installMandatorySuperUseWatcher() {
        const original = window.toggleSuper;
        if (typeof original !== "function" || original === wrappedToggleSuper) return;

        const wrapped = function () {
            const trackedId = hasActiveSlot() ? slotData.mbMandatorySecretSuperCardId : null;
            const mainIndex = Array.isArray(team) && typeof mainCardIndex === "number"
                ? team[mainCardIndex] : -1;
            const mainCard = Array.isArray(myCards) ? myCards[mainIndex] : null;
            const button = document.getElementById("superBtn");
            const currentWave = Number(typeof wave !== "undefined" ? wave : 0);
            const uniqueByTemplate = typeof bossTemplates !== "undefined" &&
                bossTemplates[currentWave] !== undefined;
            const uniqueByRuntime = typeof window.isUniqueBossActive === "function" &&
                window.isUniqueBossActive() !== null;
            const phaseAllows = typeof arenaPhase === "undefined" || arenaPhase !== "attack";
            const mobileMode = typeof arenaSettings !== "undefined" && arenaSettings
                ? arenaSettings.mobileSuper : "button";
            const mobileGesture = mobileMode === "doubletap" || mobileMode === "swipeup";
            const controlAvailable = (button && visible(button) && !button.disabled) || mobileGesture;
            const beforeText = button ? String(button.textContent || "") : "";
            const beforeActive = /АКТИВЕН|ACTIVE|ЗАПУЩЕНО/.test(beforeText);
            let beforeRuntime = null;
            try {
                if (typeof window.MBGetSuperIconRuntimeState === "function" && mainCard) {
                    beforeRuntime = window.MBGetSuperIconRuntimeState(mainCard.name, { buttonId: "superBtn" });
                }
            } catch (_error) {}
            const beforeCooldown = Math.max(0, Number(beforeRuntime && beforeRuntime.cooldownRemainingMs) || 0);
            const canTrack = trackedId != null && mainCard &&
                String(mainCard.id) === String(trackedId) &&
                mainCard.rarity === "Секретная" && Number(mainCard.mastery) >= 5 &&
                arenaIsOpen() && phaseAllows && !latestBossIsUnique &&
                !uniqueByTemplate && !uniqueByRuntime && controlAvailable &&
                !beforeActive && beforeCooldown <= 0;

            const result = original.apply(this, arguments);
            if (canTrack) {
                window.setTimeout(function () {
                    if (!hasActiveSlot() ||
                        String(slotData.mbMandatorySecretSuperCardId) !== String(trackedId)) return;
                    const currentMainIndex = Array.isArray(team) && typeof mainCardIndex === "number"
                        ? team[mainCardIndex] : -1;
                    const currentMain = Array.isArray(myCards) ? myCards[currentMainIndex] : null;
                    if (!currentMain || String(currentMain.id) !== String(trackedId)) return;

                    const currentButton = document.getElementById("superBtn");
                    const afterText = currentButton ? String(currentButton.textContent || "") : "";
                    let afterRuntime = null;
                    try {
                        if (typeof window.MBGetSuperIconRuntimeState === "function") {
                            afterRuntime = window.MBGetSuperIconRuntimeState(currentMain.name, { buttonId: "superBtn" });
                        }
                    } catch (_error) {}
                    const afterCooldown = Math.max(0, Number(afterRuntime && afterRuntime.cooldownRemainingMs) || 0);
                    const becameActive = !beforeActive && /АКТИВЕН|ACTIVE|ЗАПУЩЕНО/.test(afterText);
                    const cooldownStarted = afterCooldown > beforeCooldown + 25;
                    if (!becameActive && !cooldownStarted) return;

                    slotData.mbMandatorySecretSuperUsed = true;
                    saveMandatoryProgress();
                }, 80);
            }
            return result;
        };
        wrapped.__mbMandatorySuperUseWatcher = true;
        wrappedToggleSuper = wrapped;
        window.toggleSuper = wrapped;
    }

    window.addEventListener("load", function () {
        installMandatorySuperUseWatcher();
        window.setInterval(installMandatorySuperUseWatcher, 700);
    }, { once: true });
    if (document.readyState === "complete") {
        window.setTimeout(function () {
            installMandatorySuperUseWatcher();
            window.setInterval(installMandatorySuperUseWatcher, 700);
        }, 0);
    }

    // If the player leaves an arena before using SUPER, keep the milestone pending for the next boss.
    window.setInterval(function () {
        if (!hasActiveSlot()) return;

        if (secretUseTaskStarting && secretArenaStartedForTask &&
            !arenaIsOpen() && slotData.mbMandatorySecretSuperUsed !== true) {
            if (T.isMandatory()) T.cancelMandatoryTour();
            secretUseTaskStarting = false;
            secretArenaStartedForTask = false;
            return;
        }

        if (slotData.mbMandatorySecretSuperUsed === true &&
            slotData.mbMandatorySecretSuperComplete !== true &&
            !T.isMandatory()) {
            slotData.mbMandatorySecretSuperComplete = true;
            slotData.mbMandatorySecretSuperCardId = null;
            slotData.mbMandatorySecretSuperUsed = false;
            saveMandatoryProgress();
        }
    }, 900);

    document.addEventListener("click", function (event) {
        if (!secretUseTaskStarting) return;
        const button = event.target && event.target.closest
            ? event.target.closest("#startArenaBtn,#startLivingStoneBtn,#startWaystarBtn,#startRogerWB,#startAntiSpiralBossBtn,#startLivingStoneSuperBtn")
            : null;
        if (!button) return;
        window.setTimeout(function () {
            secretArenaStartedForTask = arenaIsOpen();
        }, 500);
    }, true);

    window.addEventListener("mb:slot-ready", function () {
        window.setTimeout(function () {
            if (!hasActiveSlot()) return;
            const rwbButton = document.getElementById("startRogerWB");
            const rogerAlreadyDefeated = typeof defeatedBosses !== "undefined" &&
                Array.isArray(defeatedBosses) && defeatedBosses.includes(1000);
            if (Number(typeof wave !== "undefined" ? wave : 0) === 1000 &&
                !rogerAlreadyDefeated && visible(rwbButton) && !getEquippedWeapon()) {
                startWeaponPreparation();
                return;
            }
            if (slotData.mbMandatorySecretMastery5Complete === true) {
                startSecretSuperDemonstration();
            } else {
                checkSecretMasteryOpportunity();
            }
        }, 800);
    });
    window.addEventListener("mb:slot-changing", function () {
        if (T.isMandatory()) T.cancelMandatoryTour();
        restoreSecretCollectionFilters();
        weaponTaskStarting = false;
        secretMasteryTaskStarting = false;
        secretUseTaskStarting = false;
        secretArenaStartedForTask = false;
        latestBossButtonId = null;
        latestBossIsUnique = false;
    });

    window.setInterval(function () {
        if (!hasActiveSlot() || T.isMandatory() || T.isOpen() || arenaIsOpen()) return;
        if (Number(typeof wave !== "undefined" ? wave : 0) === 1000 &&
            !getEquippedWeapon()) {
            const launch = document.getElementById("startRogerWB");
            if (visible(launch)) startWeaponPreparation();
            return;
        }
        if (slotData.mbMandatorySecretSuperComplete === true) return;
        if (slotData.mbMandatorySecretMastery5Complete === true) {
            startSecretSuperDemonstration();
        } else {
            checkSecretMasteryOpportunity();
        }
    }, 2200);

    console.log("[MB tutorial] Core mechanics lessons registered: " + Object.keys(sections).join(", "));
})();