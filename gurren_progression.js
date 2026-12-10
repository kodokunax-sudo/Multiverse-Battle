(function () {
    "use strict";

    // Личные 8 уровней развития Гуррена. Не связаны с общим мастерством карт 1–7★.
    const GURREN_LEVELS = [
        { level: 1, name: "Гуррен", rarity: "Обычная", stage: "Начальная форма", note: "Первая форма карты." },
        { level: 2, name: "Гуррен-Лаганн", rarity: "Эпик", stage: "Эпическая форма", note: "Вторая форма карты." },
        { level: 3, name: "Арк-Гуррен-Лаганн", rarity: "Мифическая", stage: "Мифическая форма", note: "Третья форма карты." },
        { level: 4, name: "Сверхгалактический Гуррен-Лаганн", rarity: "Легендарная", stage: "Легендарная форма", note: "Четвёртая форма карты." },
        { level: 5, name: "Пронзающий небеса Гуррен-Лаганн", rarity: "Секретная", stage: "Секретная форма", note: "Пятая форма карты." },
        { level: 6, name: "Супер Тенген Топпа Гуррен-Лаганн", rarity: "Звёздная", stage: "Звёздная форма", note: "Шестая форма карты." },
        { level: 7, name: "Супер Тенген Топпа Гуррен-Лаганн", rarity: "Звёздная", stage: "Специализация", note: "Седьмой уровень пока не даёт бонусов." },
        { level: 8, name: "Супер Тенген Топпа Гуррен-Лаганн", rarity: "Звёздная", stage: "Сохранение после ребирта", note: "Карта остаётся в коллекции после каждого ребирта." }
    ];

    function getLevel(card) {
        return Math.max(1, Math.min(8, Math.floor(Number(card && card.gurrenLevel) || 1)));
    }

    function getConfig(level) {
        return GURREN_LEVELS[Math.max(1, Math.min(8, Number(level) || 1)) - 1];
    }

    function showGurrenLevelModal(cardIndex) {
        const card = Array.isArray(myCards) ? myCards[cardIndex] : null;
        if (!card || card.gurrenCard !== true) return;

        const currentLevel = getLevel(card);
        const current = getConfig(currentLevel);
        let html = '<h2 style="margin-bottom:5px;">🌀 РАЗВИТИЕ ГУРРЕН-ЛАГАННА</h2>';
        html += '<div style="text-align:center;color:#a9c8e8;font-size:12px;margin-bottom:12px;">Выбери любой из 8 уровней. Название и редкость карты изменятся сразу.</div>';
        html += '<div style="padding:10px 12px;border:1px solid rgba(115,170,255,.28);background:rgba(30,60,100,.18);border-radius:11px;margin-bottom:12px;text-align:center;">';
        html += '<div style="font-size:15px;font-weight:900;">' + (typeof escapeHtml === "function" ? escapeHtml(card.name) : card.name) + '</div>';
        html += '<div style="font-size:11px;color:#9fdcff;margin-top:3px;">СЕЙЧАС: УРОВЕНЬ ' + currentLevel + '/8 · ' + current.rarity + '</div></div>';

        html += '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;">';
        GURREN_LEVELS.forEach(function (entry) {
            const active = entry.level === currentLevel;
            const rarityColor = typeof getRarityColor === "function" ? getRarityColor(entry.rarity) : "#b9d8ff";
            const subtitle = entry.level === 7 ? "Пока без эффекта" :
                (entry.level === 8 ? "Сохраняется после ребирта" : entry.rarity);
            html += '<button type="button" class="btn" style="min-width:0;white-space:normal;text-align:left;padding:9px 10px;border:1px solid ' +
                (active ? '#70d7ff' : 'rgba(255,255,255,.12)') + ';background:' +
                (active ? 'rgba(40,135,190,.28)' : 'rgba(0,0,0,.24)') + ';box-shadow:' +
                (active ? '0 0 0 1px rgba(90,200,255,.2)' : 'none') + ';" onclick="setGurrenLevel(' + cardIndex + ',' + entry.level + ')">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">' +
                '<b style="color:#fff;font-size:13px;">' + entry.level + ' / 8</b>' +
                (active ? '<span style="font-size:9px;color:#7ce0ff;font-weight:900;">ВЫБРАН</span>' : '') + '</div>' +
                '<div style="font-size:11px;font-weight:900;line-height:1.25;margin-top:5px;">' + entry.name + '</div>' +
                '<div style="font-size:10px;color:' + rarityColor + ';font-weight:800;margin-top:4px;">' + entry.rarity + '</div>' +
                '<div style="font-size:9px;color:#a8afbd;margin-top:3px;">' + subtitle + '</div></button>';
        });
        html += '</div>';
        html += '<div style="font-size:10px;color:#9ba5b5;line-height:1.45;margin:11px 0 9px;">' +
            'Переключение доступно в обе стороны. Пока меняются форма, название и редкость, а способности будут добавлены отдельно. ' +
            'Уровень 7 пока пустой; уровень 8 включает сохранение после ребирта.' +
            '</div>';
        html += '<button class="btn" style="width:100%;padding:9px;margin-top:3px;background:#555;" onclick="closeModal()">Закрыть</button>';

        const content = document.getElementById("modalContent");
        const overlay = document.getElementById("modalOverlay");
        if (content) content.innerHTML = html;
        if (overlay) overlay.style.display = "flex";
    }

    function setGurrenLevel(cardIndex, targetValue) {
        const index = Number(cardIndex);
        const card = Array.isArray(myCards) ? myCards[index] : null;
        if (!card || card.gurrenCard !== true) return false;

        const targetLevel = Math.max(1, Math.min(8, Math.floor(Number(targetValue) || 1)));
        const config = getConfig(targetLevel);

        // Не допускаем вторую звёздную карту, если игрок переключает Гуррена на 6–8 уровень.
        if (config.rarity === "Звёздная" && card.rarity !== "Звёздная" &&
            typeof window.MBHasOwnedStarCharacter === "function" &&
            window.MBHasOwnedStarCharacter(card)) {
            alert("В коллекции уже есть другая звёздная карта. Сначала освободите звёздный слот.");
            return false;
        }

        card.gurrenCard = true;
        card.gurrenLevel = targetLevel;
        card.name = config.name;
        card.rarity = config.rarity;
        card.desc = config.note;
        card.preGroup = config.rarity === "Звёздная" ? "Секретная" : null;
        card.sellPrice = config.rarity === "Звёздная" ? 0 :
            (typeof cardStats !== "undefined" && cardStats[config.rarity] ? Number(cardStats[config.rarity].sellPrice) || 0 : card.sellPrice || 0);

        if (typeof closeModal === "function") closeModal();
        if (typeof saveAll === "function") saveAll();
        if (typeof renderAll === "function") renderAll();
        else if (typeof renderMyCards === "function") renderMyCards();
        if (typeof updatePlayerStats === "function") updatePlayerStats();
        if (typeof showFloatingText === "function") {
            showFloatingText(config.name + " · уровень " + targetLevel + "/8", "#8edbff");
        }
        if (typeof sfxUIMastery === "function") sfxUIMastery();
        return true;
    }

    window.showGurrenLevelModal = showGurrenLevelModal;
    window.setGurrenLevel = setGurrenLevel;
    window.getGurrenLevelInfo = function (card) {
        if (!card || card.gurrenCard !== true) return null;
        return Object.assign({}, getConfig(getLevel(card)), { currentLevel: getLevel(card) });
    };

    // Защита от случайного открытия обычного мастерства, если другой участок UI вызывает его напрямую.
    const originalShowMasteryModal = window.showMasteryModal;
    window.showMasteryModal = function (cardIndex) {
        const card = Array.isArray(myCards) ? myCards[cardIndex] : null;
        if (card && card.gurrenCard === true) return showGurrenLevelModal(cardIndex);
        if (typeof originalShowMasteryModal === "function") return originalShowMasteryModal.apply(this, arguments);
    };

    console.log("[GURREN] 8 уровней развития подключены к основному окну карты.");
})();