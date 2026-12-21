// ============================================================
// MULTIVERSE BATTLE — CONTEXTUAL TUTORIAL EXPANSION v2
// Дополнительные короткие уроки по игровым системам.
// Загружается после tutorial.js. Не запускает уроки сам при входе.
// ============================================================
(function () {
    "use strict";
    if (window.__mbTutorialExpansionLoaded) return;
    window.__mbTutorialExpansionLoaded = true;

    const T = window.MBTutorial;
    if (!T || typeof T.registerSection !== "function" || typeof T.showSection !== "function") {
        console.warn("[MB tutorial expansion] Core tutorial API not found.");
        return;
    }

    const sections = {
        book: [
            { target:"#discoveredCount", title:"Бестиарий", text:"Здесь видно, сколько персонажей ты уже открыл. Книга помогает искать недостающие карты, но не заменяет коллекцию.", visual:["📖 Персонажи","✅ Открытые","🌫️ Скрытые"] },
            { target:"#bookStatusFilter", title:"Фильтры", text:"Ищи по имени, вселенной, редкости и статусу. Так проще найти нужного персонажа среди большого списка.", visual:["🔎 Поиск","🌌 Вселенная","🏆 Редкость"] },
            { target:"#bookList", title:"Записи книги", text:"Открывай доступные записи. Скрытые персонажи могут не показывать полную информацию до открытия.", visual:["📚 Список","👁️ Доступные сведения"] }
        ],
        challenges: [
            { target:"#challengeList", title:"Квесты", text:"Здесь показаны задания, прогресс и награда. Когда условие выполнено, награда начисляется автоматически.", visual:["🎯 Цель","📊 Прогресс","⭐ Награда"] },
            { target:"#challengeList", title:"Разные задачи", text:"Квесты могут требовать побед, урона, сбора карт, кликов или повышения уровня. Просто играй и периодически проверяй прогресс.", visual:["🏆 Победы","🎴 Карты","👆 Клики"] }
        ],
        shop: [
            { target:"#shopItems", title:"Товары", text:"Перед покупкой смотри стоимость и эффект. Если кнопка неактивна, покупка сейчас недоступна.", visual:["⭐ Цена","📦 Эффект","🛒 Купить"] },
            { target:"#artifactItems", title:"Артефакты", text:"Артефакты дают дополнительные эффекты. Читай описание и сравнивай стоимость перед покупкой.", visual:["🗿 Артефакты","📋 Описание","⭐ Стоимость"] }
        ],
        gacha: [
            { target:"#gachaItems", title:"Крутки", text:"У разных круток разные цены, диапазоны редкостей и лимиты. Кнопка «?» показывает точные шансы выпадения.", visual:["⭐ Цена","🔒 Лимит","❔ Шансы"] },
            { target:"#gachaItems", title:"Проверь доступность", text:"Кнопка крутки становится доступной, когда хватает валюты и не исчерпан лимит. Не трать звёзды вслепую.", visual:["✅ Доступно","⛔ Недостаточно ресурсов"] }
        ],
        inventory: [
            { target:"#inventoryContent", title:"Инвентарь", text:"Здесь четыре раздела: предметы, ресурсы, снаряжение и ковка. Выбирай нужный раздел по задаче.", visual:["📦 Предметы","💎 Ресурсы","⚔️ Снаряжение","🔥 Ковка"] },
            { target:"#invTabContent", title:"Открывай предметы", text:"Нажми на предмет или материал, чтобы посмотреть его описание, эффект и доступные действия.", visual:["👆 Нажать","📋 Описание","🎮 Применить"] }
        ],
        inventoryItems: [
            { target:"#invTabContent", title:"Предметы", text:"Здесь появляются расходники и другие вещи. Нажатие на предмет открывает подробности и доступные действия.", visual:["📦 Количество","📋 Описание","🎮 Действие"] }
        ],
        inventoryResources: [
            { target:"#invTabContent", title:"Ресурсы", text:"Ресурсы нужны для создания промежуточных материалов, оружия и брони. Их количество видно на карточках материалов.", visual:["💎 Материалы","🔢 Количество","🔥 Ковка"] }
        ],
        equipment: [
            { target:"#invTabContent", title:"Снаряжение", text:"В этом разделе видно надетое оружие и броню, а также доступные предметы. Экипировка даёт боевые бонусы.", visual:["⚔️ Оружие","🛡️ Броня","✅ Надето"] }
        ],
        crafting: [
            { target:"#invTabContent", title:"Ковка", text:"Сначала собери нужные ресурсы, затем выбери процесс, оружие или броню. Рецепт показывает требования и чего не хватает.", visual:["💎 Ресурсы","⚗️ Материалы","⚔️ / 🛡️ Рецепт"] }
        ],
        afk: [
            { target:"#toggleAfkBtn", title:"АФК-фарм", text:"АФК-фарм использует отдельный АФК-отряд из Коллекции. Он не заменяет основной отряд для ручных боёв.", visual:["🏠 Коллекция → АФК","💤 Отдельный состав"] },
            { target:"#afkStatus", title:"Контроль фарма", text:"Здесь видно состояние АФК, текущую волну и число пройденных волн. Запуск и остановка выполняются этой кнопкой.", visual:["🟢 Статус","🌊 Волна","▶ Запуск / ■ Стоп"] }
        ],
        afkTeam: [
            { target:"#afkTeamList", title:"АФК-отряд", text:"Это отдельная команда для АФК-фарма. Карты из неё не подменяют основной боевой отряд.", visual:["💤 Отдельный отряд","👥 До 6 карт"] },
            { target:"#afkTeamPresetsList", title:"Пресеты АФК", text:"Сохраняй несколько вариантов АФК-команды и загружай их позднее, не собирая состав заново.", visual:["💾 Сохранить","📥 Загрузить","🗑️ Удалить"] }
        ],
        teamPresets: [
            { target:"#teamPresetsList", title:"Пресеты отряда", text:"Сохрани текущий основной состав в свободный слот. Потом его можно загрузить обратно, переименовать или удалить.", visual:["💾 Сохранить","📥 Загрузить","✏️ Переименовать"] }
        ],
        claimCard: [
            { target:"#claimCardBtn", title:"Бесплатная карта", text:"Когда таймер закончится, эта кнопка выдаст случайную карту. Повторное получение доступно раз в два часа.", visual:["🎴 1 карта","⏱️ Каждые 2 часа"] },
            { target:"#claimTimer", title:"Таймер получения", text:"Здесь отображается, готова ли новая карта или сколько осталось ждать.", visual:["✅ Можно получать","⏳ Ожидание"] }
        ],
        checkpoints: [
            { target:"#checkpointList", title:"Чекпоинты", text:"Чекпоинты появляются каждые 50 волн. Здесь можно выбрать только уже открытые точки возврата.", visual:["🚩 Каждые 50 волн","🔒 Закрытые","✅ Открытые"] },
            { target:"#checkpointList", title:"Выбор чекпоинта", text:"При выборе можно перейти на эту волну сразу или оставить чекпоинт как точку возврата после поражения.", visual:["↗ Перейти сейчас","💀 Возврат после поражения"] }
        ],
        rebirth: [
            { target:"#rebirthInfo", title:"Условие ребирта", text:"Требование зависит от числа уже совершённых ребиртов. Здесь указано, какую волну или особого босса нужно пройти.", visual:["🌊 Волна","👹 Особый босс"] },
            { target:"#doRebirthBtn", title:"Перед ребиртом", text:"Проверь описание сбрасываемого прогресса. Ребирт начинает новый цикл развития, поэтому не нажимай кнопку случайно.", visual:["📋 Проверить","🔄 Подтвердить"] }
        ],
        evolution: [
            { target:"#evoContent", title:"Эволюции", text:"Эволюционные формы открываются за особые условия. Сверяй требования каждой формы: могут понадобиться конкретные карты и прогресс.", visual:["🧬 Условия","🎴 Карты","🔓 Открытие"] }
        ],
        autoSell: [
            { target:"#bulkSellItems", title:"Авто-продажа", text:"Настраивай, какие редкости и дубликаты продавать автоматически. Проверь правила хранения, чтобы не продать нужную копию.", visual:["💰 Авто-продажа","🎴 Дубликаты","⚙️ Правила"] },
            { target:"#duplicateSellSettings", title:"Правила дубликатов", text:"Здесь можно настроить, сколько копий персонажа оставлять. Проверь правило, прежде чем включать автоматическую продажу.", visual:["🎴 Оставить копии","💰 Продать лишнее"] }
        ],
        autoRest: [
            { target:"#autoRestItems", title:"Авто-отдых", text:"После третьего ребирта можно настроить автоматический отдых. Выбери порог усталости и включи систему.", visual:["🔓 От 3 ребиртов","😫 Порог","💤 Авто-отдых"] },
            { target:"#autoRestItems", title:"Как работает авто-отдых", text:"Когда выбранный порог достигнут, игра пытается оплатить отдых и снять 40 пунктов усталости. Для этого нужны звёзды.", visual:["💤 −40 усталости","⭐ Нужны звёзды"] }
        ],
        autoClicker: [
            { target:"#mbAutoClickerPresets", title:"Шаблоны авто-кликера", text:"Выбери готовый режим как основу. Отдельный босс-фармер требует 1 000 000 звёзд и доступен после разблокировки.", visual:["🧱 База","🌿 Эконом отдыха","💎 Богатый","👑 Босс-фармер"] },
            { target:"#mbAutoClickerAddPoint", title:"Точки управления", text:"Можно добавить до четырёх точек. Нажатие на кружок открывает интервал, удержание и перетаскивание меняют его положение.", visual:["＋ Добавить","👆 Нажать","✋ Перетащить"] },
            { target:"#mbAutoClickerStart", title:"Запуск", text:"После настройки точек отдельно нажми «Запустить». Авто-кликер не включается сам после перезагрузки.", visual:["⏱️ Интервал","▶ Запустить","■ Остановить"] }
        ],
        online: [
            { target:"#clansTab .online-auth-card", title:"Онлайн-аккаунт", text:"Войди или создай аккаунт. Профиль, друзья, кланы и облачные функции доступны после входа.", visual:["🔐 Войти","👤 Профиль","🌐 Сообщество"] }
        ],
        onlineCloud: [
            { target:"#cloudSaveCard", title:"Облачное сохранение", text:"После входа здесь можно проверить статус облака и загрузить или отправить сохранение. Перед восстановлением проверь выбранный слот.", visual:["☁️ Статус","⬇️ Загрузить","⬆️ Сохранить"] }
        ],
        onlineFriends: [
            { target:"#onlineFriendSearchForm", title:"Поиск игроков", text:"Ищи игрока по имени или точному коду, затем открой профиль и отправь заявку в друзья.", visual:["🔎 Имя или код","➕ Заявка"] },
            { target:"#onlineFriendsList", title:"Друзья", text:"Здесь отображаются принятые друзья и их доступность. Список можно обновить отдельной кнопкой.", visual:["👥 Список","↻ Обновить"] }
        ],
        onlineClan: [
            { target:"#clanList", title:"Кланы", text:"Смотри список кланов и открывай подходящий. В одном аккаунте можно состоять только в одном клане.", visual:["🛡️ Кланы","👥 Участники"] },
            { target:"#clanCreateCard", title:"Создание клана", text:"Если создание доступно, задай название, тег и описание. Для вступления в существующий клан создание не требуется.", visual:["✏️ Название","#️⃣ Тег","✨ Создать"] }
        ],
        onlineChat: [
            { target:"#globalChatForm", title:"Общий чат", text:"Сообщения видны всем участникам общего чата. Не отправляй личные данные и соблюдай лимит длины.", visual:["💬 До 300 символов","📨 Отправить"] }
        ],
        onlineRating: [
            { target:"#clanLeaderboard", title:"Рейтинг игроков", text:"Меняй сортировку по волне, победам, ребиртам, картам, боссам или кликам. Нажатие на игрока открывает его профиль.", visual:["🏆 Рейтинг","↕ Сортировка","👤 Профиль"] }
        ],
        onlineArena: [
            { target:"#onlineArenaLobby", title:"Онлайн-арена", text:"Это тестовая кооперативная арена для обычного босса. Для совместного боя игроки должны войти в одну комнату.", visual:["👥 Одна комната","🏟️ Тестовый бой"] },
            { target:"#onlineArenaEnter", title:"Вход на арену", text:"Сначала войди в комнату. Запуск боя доступен создателю комнаты после подключения участников.", visual:["▶ Войти","👑 Создатель запускает"] }
        ],
        settings: [
            { target:"#graphicsQualitySelect", title:"Качество графики", text:"Выбирай режим под устройство. На телефоне можно снизить качество эффектов ради более стабильной работы.", visual:["📱 Телефон","🖥️ ПК"] },
            { target:"#fpsLimitSelect", title:"Лимит FPS", text:"Настрой ограничение кадров под экран и производительность устройства. Если в бою проседает FPS, попробуй снизить графические эффекты.", visual:["30 FPS","60 FPS","120 FPS"] },
            { target:"#reducedBossEffectsCheckbox", title:"Эффекты боссов", text:"Эта настройка уменьшает вспышки и тряску. Она не меняет боевые правила босса.", visual:["⚙️ Эффекты","🎮 Правила боя прежние"] }
        ]
    };

    Object.keys(sections).forEach(function (name) {
        T.registerSection(name, sections[name]);
    });
    T.registerSection("pass", [
        { target:"#passCurrentTierLabel", title:"Этапы пасса", text:"Пасс состоит из 60 этапов. За продвижение по ним открываются награды.", visual:["🎫 60 этапов","🎁 Награды"] },
        { target:"#passProgressFill", title:"Опыт пасса", text:"Опыт начисляется за клики, победы и убийства боссов. Полоса показывает прогресс до следующего этапа.", visual:["👆 Клики","🏆 Победы","👹 Боссы"] },
        { target:"#passTiersList", title:"Забирай награды", text:"Листай этапы в сторону и забирай доступные награды. Будущие этапы ещё закрыты.", visual:["← Листать →","🎁 Забрать"] },
        { target:"#dailyRewardsList button.btn-primary", title:"Ежедневная награда", text:"Раз в день можно забрать награду текущего дня. После получения кнопка покажет, что сегодня награда уже собрана.", visual:["📅 1 раз в день","🎁 Забрать"] },
        { target:"#dailyRewardsList", title:"Дорожка наград", text:"Здесь показаны награды на 10 дней: прошедшие, текущая и будущие. Будущие дни пока закрыты.", visual:["✅ Прошедшие","🎁 Сегодня","🔒 Будущие"] }
    ]);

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
    function unlockedEvolution() {
        try {
            if (typeof slotData !== "undefined" && slotData && slotData.evolutionUnlocked === true) return true;
            if (typeof defeatedBosses !== "undefined" && Array.isArray(defeatedBosses) && defeatedBosses.includes(500)) return true;
            if (window.waystarOwesDebt === true || (typeof slotData !== "undefined" && slotData && slotData.waystarOwesDebt === true)) return true;
            if (typeof evoProgress !== "undefined" && evoProgress &&
                (evoProgress.luffyKingUnlocked || evoProgress.sgUnlocked || evoProgress.gkUnlocked || evoProgress.sevenUnlocked || evoProgress.williamUnlocked)) return true;
        } catch (_error) {}
        return false;
    }
    function hasInventoryContent() {
        try {
            if (typeof inventory !== "undefined" && inventory &&
                Object.keys(inventory).some(function (key) { return Number(inventory[key]) > 0; })) return true;
            if (typeof resources !== "undefined" && resources &&
                Object.keys(resources).some(function (key) { return Number(resources[key]) > 0; })) return true;
            if (typeof window.getEquipmentData === "function") {
                const data = window.getEquipmentData();
                if (data && (data.weapon || data.armor)) return true;
            }
            if (typeof window.getWeaponStorage === "function" && window.getWeaponStorage().length) return true;
            if (typeof window.getArmorStorage === "function" && window.getArmorStorage().length) return true;
        } catch (_error) {}
        return false;
    }
    function hasAffordableGacha() {
        const box = document.getElementById("gachaItems");
        return visible(box) && !!box.querySelector('button.gacha-btn:not([disabled]), button.legendary-btn:not([disabled])');
    }
    function hasAffordableShopItem() {
        return ["#shopItems button:not([disabled])","#artifactItems button:not([disabled])","#treasureBlock button:not([disabled])"]
            .some(function (selector) {
                return Array.from(document.querySelectorAll(selector)).some(visible);
            });
    }
    function hasItems() {
        try {
            return typeof inventory !== "undefined" && inventory &&
                Object.keys(inventory).some(function (key) { return Number(inventory[key]) > 0; });
        } catch (_error) { return false; }
    }

    document.addEventListener("click", function (event) {
        const target = event.target && event.target.closest ? event.target : null;
        if (!target || !T.isOnboardingActive() || T.isOpen() || arenaIsOpen()) return;

        if (target.closest('#collectionTab button.sub-tab-btn[data-subtab="book"]')) {
            schedule("book", function () { return visible(document.getElementById("bookList")); }); return;
        }
        if (target.closest('#collectionTab button.sub-tab-btn[data-subtab="challenges"]')) {
            schedule("challenges", function () { return visible(document.getElementById("challengeList")); }); return;
        }
        if (target.closest('#collectionTab button.sub-tab-btn[data-subtab="evolution"]')) {
            schedule("evolution", unlockedEvolution); return;
        }
        if (target.closest('#collectionTab button.sub-tab-btn[data-subtab="pass"]')) {
            schedule("pass", function () { return visible(document.getElementById("passCurrentTierLabel")); }); return;
        }

        if (target.closest('button.tab-btn[data-tab="shop"]')) {
            schedule("shop", hasAffordableShopItem); return;
        }
        if (target.closest('#shopTab button.sub-tab-btn[data-subtab="gacha"]')) {
            schedule("gacha", hasAffordableGacha); return;
        }
        if (target.closest('#shopTab button.sub-tab-btn[data-subtab="inventory"]')) {
            schedule("inventory", function () { return hasInventoryContent() && visible(document.getElementById("inventoryContent")); }); return;
        }
        if (target.closest('#shopTab button.sub-tab-btn[data-subtab="autoRest"]')) {
            const canUseAutoRest = Number(typeof rebirthCount !== "undefined" ? rebirthCount : 0) >= 3 &&
                visible(document.getElementById("autoRestItems"));
            if (!T.hasShownSection("autoSell")) {
                schedule("autoSell", function () { return visible(document.getElementById("bulkSellItems")); });
            } else if (canUseAutoRest) {
                schedule("autoRest", function () { return visible(document.getElementById("autoRestItems")); });
            }
            return;
        }
        if (target.closest('#shopTab button.sub-tab-btn[data-subtab="upgrades"]')) {
            schedule("upgrades", function () {
                return Number(typeof points !== "undefined" ? points : 0) >= 25 &&
                    visible(document.getElementById("upgradeItems"));
            }); return;
        }

        if (target.closest('#battleTab button.sub-tab-btn[data-subtab="afk"]')) {
            schedule("afk", function () { return visible(document.getElementById("toggleAfkBtn")); }); return;
        }
        if (target.closest('#battleTab button.sub-tab-btn[data-subtab="checkpoint"]')) {
            schedule("checkpoints", function () {
                const waveNow = Number(typeof wave !== "undefined" ? wave : 1);
                const highest = Number(typeof highestCheckpoint !== "undefined" ? highestCheckpoint : 1);
                return Math.max(waveNow, highest) >= 50 && visible(document.getElementById("checkpointList"));
            }); return;
        }
        if (target.closest('#otherTab button.sub-tab-btn[data-subtab="rebirthMain"]')) {
            schedule("rebirth", function () { return typeof canDoRebirth === "function" && canDoRebirth(); }); return;
        }
        if (target.closest('#otherTab button.sub-tab-btn[data-subtab="settings"]')) {
            schedule("settings", function () { return visible(document.getElementById("graphicsQualitySelect")); }); return;
        }

        if (target.closest('button.tab-btn[data-tab="clans"]')) {
            schedule("online", function () { return visible(document.querySelector("#clansTab .online-auth-card")); }); return;
        }
        if (target.closest('.online-subtab[data-online-view="profile"]')) {
            schedule("onlineCloud", function () { return visible(document.getElementById("cloudSaveCard")); }); return;
        }
        const onlineViews = [
            ["friends","onlineFriends","#onlineFriendSearchForm"],
            ["clan","onlineClan","#clanList"],
            ["chat","onlineChat","#globalChatForm"],
            ["rating","onlineRating","#clanLeaderboard"],
            ["arena","onlineArena","#onlineArenaLobby"]
        ];
        for (const [view,type,selector] of onlineViews) {
            if (target.closest('.online-subtab[data-online-view="' + view + '"]')) {
                schedule(type, function () { return visible(document.querySelector(selector)); }); return;
            }
        }

        const invButton = target.closest("#inventoryContent button[onclick]");
        if (invButton) {
            const action = invButton.getAttribute("onclick") || "";
            if (/switchInvTab\(['"]equipment['"]/.test(action)) {
                schedule("equipment", function () { return visible(document.getElementById("invTabContent")); }); return;
            }
            if (/switchInvTab\(['"]craft['"]/.test(action)) {
                schedule("crafting", function () { return visible(document.getElementById("invTabContent")); }); return;
            }
            if (/switchInvTab\(['"]items['"]/.test(action)) {
                schedule("inventoryItems", hasItems); return;
            }
            if (/switchInvTab\(['"]resources['"]/.test(action)) {
                schedule("inventoryResources", function () {
                    return typeof resources !== "undefined" && resources &&
                        Object.keys(resources).some(function (key) { return Number(resources[key]) > 0; });
                }); return;
            }
        }

        if (target.closest("#teamPresetsList")) {
            schedule("teamPresets", function () { return visible(document.getElementById("teamPresetsList")); }); return;
        }
        if (target.closest("#afkTeamList, #afkTeamPresetsList")) {
            schedule("afkTeam", function () {
                return visible(document.getElementById("afkTeamList")) &&
                    visible(document.getElementById("afkTeamPresetsList"));
            }); return;
        }

        if (target.closest("#claimCardBtn")) {
            const timer = document.getElementById("claimTimer");
            const ready = !!(timer && /можно получать/i.test(timer.textContent || ""));
            if (ready) schedule("claimCard", function () { return visible(document.getElementById("claimCardBtn")); });
            return;
        }
        if (target.closest("#mbAutoClickerLauncher")) {
            schedule("autoClicker", function () {
                return !!(typeof slotData !== "undefined" && slotData.autoClicker &&
                    slotData.autoClicker.unlocked === true && visible(document.getElementById("mbAutoClickerPanel")) &&
                    visible(document.getElementById("mbAutoClickerPresets")));
            }, 260); return;
        }
    }, true);

    console.log("[MB tutorial expansion] " + Object.keys(sections).length + " contextual lessons registered.");
})();