(function () {
    "use strict";

    const GURREN_LEVELS = [
        { level: 1, name: "Гуррен", rarity: "Обычная", stage: "Начальная форма", note: "Базовая форма Гуррена." },
        { level: 2, name: "Гуррен-Лаганн", rarity: "Эпик", stage: "Эпическая форма", note: "Вторая ступень развития." },
        { level: 3, name: "Арк-Гуррен-Лаганн", rarity: "Мифическая", stage: "Мифическая форма", note: "Третья ступень развития." },
        { level: 4, name: "Сверхгалактический Гуррен-Лаганн", rarity: "Легендарная", stage: "Легендарная форма", note: "С этого этапа открывается уникальный интерфейс развития." },
        { level: 5, name: "Пронзающий небеса Гуррен-Лаганн", rarity: "Секретная", stage: "Секретная форма", note: "Пятая ступень развития." },
        { level: 6, name: "Супер Тенген Топпа Гуррен-Лаганн", rarity: "Звёздная", stage: "Звёздная форма", note: "Шестая ступень развития. Требует свободный слот звёздной карты." },
        { level: 7, name: "Супер Тенген Топпа Гуррен-Лаганн", rarity: "Звёздная", stage: "Специализация", note: "Седьмая ступень. Специализация будет добавлена отдельно." },
        { level: 8, name: "Супер Тенген Топпа Гуррен-Лаганн", rarity: "Звёздная", stage: "Сохранение после ребирта", note: "После покупки восьмого уровня Гуррен сохраняется после ребирта." }
    ];

    // Для Гуррена секретная и звёздная формы имеют собственные усиленные характеристики.
    const GURREN_RARITY_STATS = {
        "Секретная": { damage: 420, hp: 670, speed: 4.5, sellPrice: 0 },
        "Звёздная": { damage: 890, hp: 1000, speed: 6, sellPrice: 0 }
    };

    // Стоимость следующей ступени. Все значения оплачиваются отдельно.
    const GURREN_COSTS = {
        2: { stars: 25000, power: 100, exp: 100 },
        3: { stars: 250000, power: 500, exp: 300 },
        4: { stars: 2500000, power: 2500, exp: 1000 },
        5: { stars: 25000000, power: 10000, exp: 5000 },
        6: { stars: 250000000, power: 50000, exp: 25000 },
        7: { stars: 1000000000, power: 200000, exp: 75000 },
        8: { stars: 5000000000, power: 1000000, exp: 250000 }
    };

    function clampLevel(value) {
        return Math.max(1, Math.min(8, Math.floor(Number(value) || 1)));
    }

    function getUnlockedLevel(card) {
        return clampLevel(card && card.gurrenUnlockedLevel);
    }

    function getSelectedLevel(card) {
        const unlocked = getUnlockedLevel(card);
        return Math.min(unlocked, clampLevel(card && card.gurrenLevel));
    }

    function getConfig(level) {
        return GURREN_LEVELS[clampLevel(level) - 1];
    }

    function formatNumber(value) {
        return Math.max(0, Math.floor(Number(value) || 0)).toLocaleString("ru-RU");
    }

    function syncGurrenCardData(card) {
        if (!card || card.gurrenCard !== true) return false;
        let changed = false;

        // Все старые карты, созданные прежним бесплатным выбором форм,
        // начинают новую систему с первой честно открытой ступени.
        if (Number(card.gurrenProgressionVersion) !== 1 ||
            !Number.isFinite(Number(card.gurrenUnlockedLevel))) {
            card.gurrenUnlockedLevel = 1;
            card.gurrenLevel = 1;
            card.gurrenProgressionVersion = 1;
            changed = true;
        }

        const unlocked = getUnlockedLevel(card);
        const selected = Math.min(unlocked, clampLevel(card.gurrenLevel));
        const config = getConfig(selected);
        const stats = GURREN_RARITY_STATS[config.rarity] ||
            ((typeof cardStats !== "undefined" && cardStats && cardStats[config.rarity])
                ? cardStats[config.rarity]
                : { damage: card.damage || 3, hp: card.hp || 5, speed: card.speed || 0.4, sellPrice: 0 });

        const values = {
            gurrenUnlockedLevel: unlocked,
            gurrenLevel: selected,
            name: config.name,
            rarity: config.rarity,
            damage: Number(stats.damage) || 0,
            hp: Number(stats.hp) || 0,
            speed: Number(stats.speed) || 0.4,
            sellPrice: Number(stats.sellPrice) || 0,
            unsellable: true,
            preGroup: config.rarity === "Звёздная" ? "Секретная" : null,
            desc: config.note
        };
        Object.keys(values).forEach(function (key) {
            if (card[key] !== values[key]) {
                card[key] = values[key];
                changed = true;
            }
        });
        return changed;
    }

    function getCost(level) {
        const cost = GURREN_COSTS[level];
        return cost ? { stars: cost.stars, power: cost.power, exp: cost.exp } : null;
    }

    function canPay(cost, card) {
        if (mode === "moder") return true;
        return !!cost &&
            Number(points) >= cost.stars &&
            Number(powerPoints) >= cost.power &&
            Number(card.masteryExp || 0) >= cost.exp;
    }

    function hasStarConflict(card, targetLevel) {
        const config = getConfig(targetLevel);
        return config.rarity === "Звёздная" &&
            card.rarity !== "Звёздная" &&
            typeof window.MBHasOwnedStarCharacter === "function" &&
            window.MBHasOwnedStarCharacter(card);
    }

    function resourceHeader() {
        return '<div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin:0 0 14px;padding:10px;background:rgba(0,0,0,.32);border:1px solid rgba(255,255,255,.09);border-radius:12px;">' +
            '<span style="font-weight:900;color:#ffd45c;">⭐ ' + formatNumber(points) + '</span>' +
            '<span style="font-weight:900;color:#ffd45c;">⚡ ' + formatNumber(powerPoints) + ' силы</span>' +
            '</div>';
    }

    function renderStats(card) {
        return '<div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;font-size:12px;font-weight:800;margin:8px 0 12px;color:#d9e8f7;">' +
            '<span>💪 Урон: ' + formatNumber(card.damage) + '</span>' +
            '<span>❤️ HP: ' + formatNumber(card.hp) + '</span>' +
            '<span>⚡ Скорость: ' + Number(card.speed || 0.4).toFixed(1) + '</span>' +
            '</div>';
    }

    function renderFormTabs(card, maxVisible, cardIndex) {
        const unlocked = getUnlockedLevel(card);
        const selected = getSelectedLevel(card);
        let html = '<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin:10px 0 14px;">';
        for (let level = 1; level <= Math.min(maxVisible, unlocked); level++) {
            const config = getConfig(level);
            const active = selected === level;
            const color = typeof getRarityColor === "function" ? getRarityColor(config.rarity) : "#9edfff";
            html += '<button type="button" class="btn" onclick="setGurrenLevel(' + cardIndex + ',' + level + ')" style="padding:8px 12px;min-width:42px;border:1px solid ' +
                (active ? "#80e3ff" : "rgba(255,255,255,.13)") + ';background:' +
                (active ? "rgba(43,146,197,.35)" : "rgba(0,0,0,.25)") + ';color:' + (active ? "#fff" : color) + ';">' +
                (active ? "● " : "") + level + '</button>';
        }
        html += '</div>';
        return html;
    }

    function renderCostPanel(card, nextLevel, unique, cardIndex) {
        const config = getConfig(nextLevel);
        const cost = getCost(nextLevel);
        const exp = Math.max(0, Number(card.masteryExp) || 0);
        const starsOk = mode === "moder" || Number(points) >= cost.stars;
        const powerOk = mode === "moder" || Number(powerPoints) >= cost.power;
        const expOk = mode === "moder" || exp >= cost.exp;
        const enough = canPay(cost, card) && !hasStarConflict(card, nextLevel);
        const titleColor = typeof getRarityColor === "function" ? getRarityColor(config.rarity) : "#a8ddff";
        let html = '<div style="padding:13px;border-radius:13px;background:' +
            (unique ? "linear-gradient(135deg,rgba(18,27,51,.95),rgba(52,25,78,.75))" : "rgba(0,0,0,.32)") +
            ';border:1px solid rgba(130,190,255,.22);margin-top:10px;">';
        html += '<div style="text-align:center;font-size:11px;color:#aab8ca;font-weight:800;">СЛЕДУЮЩАЯ ПОКУПКА · УРОВЕНЬ ' + nextLevel + '/8</div>';
        html += '<div style="text-align:center;font-size:15px;font-weight:900;margin:6px 0;color:' + titleColor + ';">' + config.name + '</div>';
        html += '<div style="text-align:center;font-size:10px;color:' + titleColor + ';font-weight:900;margin-bottom:10px;">' + config.rarity + ' · ' + config.stage + '</div>';
        html += '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;text-align:center;">';
        html += '<div style="padding:8px 3px;border-radius:9px;background:rgba(0,0,0,.3);color:' + (starsOk ? "#ffd45c" : "#ff7777") + ';"><div style="font-size:9px;opacity:.8;">ЗВЁЗДЫ</div><b style="font-size:11px;">' + formatNumber(cost.stars) + '</b></div>';
        html += '<div style="padding:8px 3px;border-radius:9px;background:rgba(0,0,0,.3);color:' + (powerOk ? "#ffd45c" : "#ff7777") + ';"><div style="font-size:9px;opacity:.8;">СИЛА</div><b style="font-size:11px;">' + formatNumber(cost.power) + '</b></div>';
        html += '<div style="padding:8px 3px;border-radius:9px;background:rgba(0,0,0,.3);color:' + (expOk ? "#73d9ff" : "#ff7777") + ';"><div style="font-size:9px;opacity:.8;">ОПЫТ</div><b style="font-size:11px;">' + formatNumber(cost.exp) + '</b></div>';
        html += '</div>';
        html += '<div style="font-size:10px;color:#aab8ca;text-align:center;margin:9px 0;">Опыт карты: ' + formatNumber(exp) + ' / ' + formatNumber(cost.exp) + '</div>';
        if (hasStarConflict(card, nextLevel)) {
            html += '<div style="font-size:11px;color:#ff9999;text-align:center;margin:8px 0;">У тебя уже есть другая звёздная карта. Для шестого уровня нужен свободный звёздный слот.</div>';
        }
        html += '<button class="btn btn-primary" type="button" onclick="upgradeGurrenNext(' + cardIndex + ')" ' +
            (!enough ? "disabled" : "") +
            ' style="width:100%;margin-top:8px;padding:13px;font-weight:900;">' +
            (unique ? "🌀 ПРОДОЛЖИТЬ ЭВОЛЮЦИЮ" : "⬆️ ПРОКАЧАТЬ ДО " + nextLevel + " УРОВНЯ") + '</button>';
        html += '</div>';
        return html;
    }

    function showNormalUpgrade(card, cardIndex) {
        const selected = getSelectedLevel(card);
        const unlocked = getUnlockedLevel(card);
        let html = '<h2 style="margin:0 0 5px;text-align:center;">⭐ ПРОКАЧКА КАРТЫ</h2>';
        html += '<div style="text-align:center;font-size:11px;color:#aab8ca;margin-bottom:12px;">Первые три формы развиваются через обычную систему улучшения.</div>';
        html += resourceHeader();
        html += '<div style="text-align:center;font-size:17px;font-weight:900;">' + card.name + '</div>';
        html += '<div style="text-align:center;font-size:11px;color:#b8c5d5;margin-top:3px;">' + card.rarity + ' · УРОВЕНЬ ' + selected + '/8 · ОТКРЫТО ' + unlocked + '/8</div>';
        html += renderStats(card);
        html += '<div style="display:flex;gap:5px;margin:12px 0;">';
        for (let step = 1; step <= 3; step++) {
            const open = step <= unlocked;
            html += '<div style="flex:1;height:9px;border-radius:5px;background:' +
                (open ? "linear-gradient(90deg,#3b9fe0,#7a76e8)" : "rgba(255,255,255,.12)") + ';"></div>';
        }
        html += '</div>';
        html += '<div style="text-align:center;font-size:10px;color:#aab8ca;">ПРОГРЕСС ПЕРВОЙ СТАДИИ · ' + Math.min(unlocked, 3) + '/3</div>';
        html += renderFormTabs(card, 3, cardIndex);
        if (unlocked < 8) html += renderCostPanel(card, unlocked + 1, false, cardIndex);
        html += '<div style="font-size:10px;color:#8f9caf;text-align:center;margin-top:10px;">Покупка открывает только следующий уровень. Переключение между уже открытыми формами бесплатное.</div>';
        html += '<button class="btn" type="button" onclick="closeModal()" style="width:100%;padding:10px;margin-top:10px;background:#555;">Закрыть</button>';
        return html;
    }

    function showUniqueUpgrade(card, cardIndex) {
        const selected = getSelectedLevel(card);
        const unlocked = getUnlockedLevel(card);
        const current = getConfig(selected);
        let html = '<div style="padding:2px 0 12px;text-align:center;">';
        html += '<div style="font-size:10px;color:#79dfff;letter-spacing:2px;font-weight:900;">GURREN · EVOLUTION SYSTEM</div>';
        html += '<h2 style="margin:5px 0 4px;font-size:20px;text-shadow:0 0 12px rgba(90,180,255,.4);">🌀 ЭВОЛЮЦИЯ ГУРРЕН-ЛАГАННА</h2>';
        html += '<div style="font-size:11px;color:#aebbd0;">Открыто ' + unlocked + '/8 · Выбрана форма ' + selected + '/8</div></div>';
        html += resourceHeader();
        html += '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:10px 0;">';
        GURREN_LEVELS.forEach(function (entry) {
            const open = entry.level <= unlocked;
            const active = entry.level === selected;
            const color = typeof getRarityColor === "function" ? getRarityColor(entry.rarity) : "#9edfff";
            html += '<button type="button" ' + (open ? 'onclick="setGurrenLevel(' + cardIndex + ',' + entry.level + ')"' : "disabled") +
                ' style="min-width:0;text-align:left;padding:10px 9px;border-radius:11px;border:1px solid ' +
                (active ? "#8de5ff" : open ? "rgba(130,190,255,.25)" : "rgba(255,255,255,.08)") +
                ';background:' + (active ? "linear-gradient(135deg,rgba(24,113,166,.55),rgba(86,55,142,.5))" : open ? "rgba(16,35,57,.7)" : "rgba(0,0,0,.28)") +
                ';color:' + (open ? "#f5f8ff" : "#707989") + ';opacity:' + (open ? "1" : ".62") + ';">' +
                '<div style="display:flex;justify-content:space-between;gap:4px;font-size:10px;font-weight:900;"><span>' + entry.level + ' / 8</span><span>' +
                (active ? "ВЫБРАНА" : open ? "ОТКРЫТА" : "🔒") + '</span></div>' +
                '<div style="font-size:11px;font-weight:900;line-height:1.25;margin-top:6px;">' + entry.name + '</div>' +
                '<div style="font-size:10px;font-weight:900;color:' + color + ';margin-top:5px;">' + entry.rarity + '</div>' +
                '<div style="font-size:9px;color:#aab8ca;margin-top:3px;">' + entry.stage + '</div></button>';
        });
        html += '</div>';
        html += '<div style="padding:12px;border:1px solid rgba(130,190,255,.22);border-radius:12px;background:rgba(10,20,40,.48);">';
        html += '<div style="font-size:10px;color:#9eb0c8;font-weight:900;">ТЕКУЩАЯ ФОРМА</div>';
        html += '<div style="font-size:16px;font-weight:900;margin-top:4px;">' + current.name + '</div>';
        html += '<div style="font-size:11px;color:#9fdcff;margin-top:3px;">' + current.rarity + ' · ' + current.stage + '</div>';
        html += renderStats(card);
        html += '</div>';
        if (unlocked < 8) html += renderCostPanel(card, unlocked + 1, true, cardIndex);
        else html += '<div style="padding:15px;text-align:center;color:#8ef0c2;font-weight:900;border:1px solid rgba(100,230,180,.3);border-radius:12px;margin-top:10px;">🏆 ВСЕ 8 УРОВНЕЙ ОТКРЫТЫ</div>';
        html += '<div style="font-size:10px;color:#9ba9bd;text-align:center;margin-top:10px;">Закрытые формы нельзя выбрать или купить в обход предыдущих. Переключение между открытыми формами бесплатное.</div>';
        html += '<button class="btn" type="button" onclick="closeModal()" style="width:100%;padding:10px;margin-top:10px;background:#555;">Закрыть</button>';
        return html;
    }

    function showGurrenLevelModal(cardIndex) {
        const card = Array.isArray(myCards) ? myCards[Number(cardIndex)] : null;
        if (!card || card.gurrenCard !== true) return;
        const migrated = syncGurrenCardData(card);
        if (migrated && typeof saveAll === "function") saveAll();

        const content = document.getElementById("modalContent");
        const overlay = document.getElementById("modalOverlay");
        if (!content || !overlay) return;

        content.innerHTML = getUnlockedLevel(card) >= 4
            ? showUniqueUpgrade(card, Number(cardIndex))
            : showNormalUpgrade(card, Number(cardIndex));
        overlay.style.display = "flex";
    }

    function setGurrenLevel(cardIndex, targetValue) {
        const card = Array.isArray(myCards) ? myCards[Number(cardIndex)] : null;
        if (!card || card.gurrenCard !== true) return false;
        const target = clampLevel(targetValue);
        const unlocked = getUnlockedLevel(card);

        if (target > unlocked) {
            if (typeof showFloatingText === "function") showFloatingText("🔒 Сначала купи предыдущие уровни Гуррена!", "#ff7777");
            return false;
        }
        if (hasStarConflict(card, target)) {
            alert("В коллекции уже есть другая звёздная карта. Сначала освободи звёздный слот.");
            return false;
        }

        card.gurrenLevel = target;
        syncGurrenCardData(card);
        if (typeof saveAll === "function") saveAll();
        if (typeof renderAll === "function") renderAll();
        else if (typeof renderMyCards === "function") renderMyCards();
        if (typeof updatePlayerStats === "function") updatePlayerStats();
        showGurrenLevelModal(cardIndex);
        return true;
    }

    function upgradeGurrenNext(cardIndex) {
        const card = Array.isArray(myCards) ? myCards[Number(cardIndex)] : null;
        if (!card || card.gurrenCard !== true) return false;
        syncGurrenCardData(card);

        const unlocked = getUnlockedLevel(card);
        if (unlocked >= 8) {
            if (typeof showFloatingText === "function") showFloatingText("Гуррен уже достиг максимального уровня!", "#8ef0c2");
            return false;
        }

        const target = unlocked + 1;
        const cost = getCost(target);
        if (hasStarConflict(card, target)) {
            alert("Нельзя открыть звёздную форму: у тебя уже есть другая звёздная карта.");
            return false;
        }
        if (!canPay(cost, card)) {
            if (typeof showFloatingText === "function") showFloatingText("Не хватает звёзд, силы или опыта Гуррена.", "#ff7777");
            return false;
        }

        if (mode !== "moder") {
            points -= cost.stars;
            powerPoints -= cost.power;
            card.masteryExp = Math.max(0, Math.floor((Number(card.masteryExp) || 0) - cost.exp));
        }

        card.gurrenUnlockedLevel = target;
        card.gurrenLevel = target;
        card.gurrenProgressionVersion = 1;
        syncGurrenCardData(card);

        if (typeof saveAll === "function") saveAll();
        if (typeof renderAll === "function") renderAll();
        if (typeof updatePlayerStats === "function") updatePlayerStats();
        if (typeof renderPowerPoints === "function") renderPowerPoints();
        if (typeof renderPoints === "function") renderPoints();
        if (typeof sfxLevelUp === "function") sfxLevelUp();
        if (typeof sfxUIMastery === "function") sfxUIMastery();
        if (typeof showFloatingText === "function") {
            showFloatingText("🌀 ОТКРЫТ УРОВЕНЬ " + target + "/8 · " + getConfig(target).rarity, "#8edbff");
        }
        showGurrenLevelModal(cardIndex);
        return true;
    }

    window.syncGurrenCardData = syncGurrenCardData;
    window.showGurrenLevelModal = showGurrenLevelModal;
    window.setGurrenLevel = setGurrenLevel;
    window.upgradeGurrenNext = upgradeGurrenNext;
    window.getGurrenLevelInfo = function (card) {
        if (!card || card.gurrenCard !== true) return null;
        syncGurrenCardData(card);
        return Object.assign({}, getConfig(getSelectedLevel(card)), {
            currentLevel: getSelectedLevel(card),
            unlockedLevel: getUnlockedLevel(card)
        });
    };

    const originalShowMasteryModal = window.showMasteryModal;
    window.showMasteryModal = function (cardIndex) {
        const card = Array.isArray(myCards) ? myCards[cardIndex] : null;
        if (card && card.gurrenCard === true) return showGurrenLevelModal(cardIndex);
        if (typeof originalShowMasteryModal === "function") return originalShowMasteryModal.apply(this, arguments);
    };

    console.log("[GURREN] Последовательная платная прокачка 1–8 подключена.");
})();