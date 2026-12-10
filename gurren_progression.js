(function () {
    "use strict";

    // Это отдельный уровень развития карты, не связанный с общим мастерством 1–7★.
    const GURREN_LEVELS = [
        { level: 1, name: "Гуррен", rarity: "Обычная", stage: "Начальная форма", note: "Первая форма карты. Способности пока не подключены." },
        { level: 2, name: "Гуррен-Лаганн", rarity: "Эпик", stage: "Эпическая форма", note: "Вторая форма. Её способности будут добавлены отдельно." },
        { level: 3, name: "Арк-Гуррен-Лаганн", rarity: "Мифическая", stage: "Мифическая форма", note: "Третья форма. Её способности будут добавлены отдельно." },
        { level: 4, name: "Сверхгалактический Гуррен-Лаганн", rarity: "Легендарная", stage: "Легендарная форма", note: "Четвёртая форма. Её способности будут добавлены отдельно." },
        { level: 5, name: "Пронзающий небеса Гуррен-Лаганн", rarity: "Секретная", stage: "Секретная форма", note: "Пятая форма. Её способности будут добавлены отдельно." },
        { level: 6, name: "Супер Тенген Топпа Гуррен-Лаганн", rarity: "Звёздная", stage: "Звёздная форма", note: "Шестая форма. Её способности будут добавлены отдельно." },
        { level: 7, name: "Супер Тенген Топпа Гуррен-Лаганн", rarity: "Звёздная", stage: "Специализация", note: "Заглушка: седьмой уровень пока не даёт бонусов и не меняет способности." },
        { level: 8, name: "Супер Тенген Топпа Гуррен-Лаганн", rarity: "Звёздная", stage: "Сохранение после ребирта", note: "Карта будет оставаться в коллекции после каждого ребирта, сохраняя восьмой уровень." }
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
        const options = GURREN_LEVELS.map(function (entry) {
            const suffix = entry.level >= 7 ? " · " + entry.stage : "";
            return '<option value="' + entry.level + '"' + (entry.level === currentLevel ? " selected" : "") + '>' +
                entry.level + ". " + entry.name + " · " + entry.rarity + suffix + '</option>';
        }).join("");

        let html = '<h2 style="margin-bottom:6px;">🌀 РАЗВИТИЕ ГУРРЕН-ЛАГАННА</h2>';
        html += '<div style="text-align:center;color:#a9c8e8;font-size:12px;margin-bottom:12px;">Отдельная система из 8 уровней. Общее мастерство карты не меняется.</div>';
        html += '<div style="padding:12px;border:1px solid rgba(115,170,255,.28);background:rgba(30,60,100,.18);border-radius:12px;margin-bottom:12px;text-align:center;">';
        html += '<div style="font-size:16px;font-weight:900;">' + (typeof escapeHtml === "function" ? escapeHtml(card.name) : card.name) + '</div>';
        html += '<div style="font-size:12px;color:#9fdcff;margin-top:4px;">Текущий уровень: ' + currentLevel + '/8 · ' + current.rarity + '</div>';
        html += '<div style="font-size:11px;color:#aaa;margin-top:6px;">' + current.stage + '</div>';
        html += '</div>';
        html += '<label for="gurrenLevelSelect" style="display:block;font-weight:800;font-size:12px;margin-bottom:6px;">Выбрать уровень</label>';
        html += '<select id="gurrenLevelSelect" style="width:100%;padding:11px;border-radius:10px;background:#171b28;color:#fff;border:1px solid rgba(150,180,255,.35);">' + options + '</select>';
        html += '<div style="font-size:11px;color:#aaa;line-height:1.5;margin:9px 0 14px;">' +
            'При смене уровня меняются название и редкость. Характеристики и способности пока не меняются. ' +
            '7-й уровень пока без эффекта. 8-й уровень сохраняет карту после ребирта.' +
            '</div>';
        html += '<button class="btn btn-primary" style="width:100%;padding:12px;font-weight:900;" onclick="setGurrenLevel(' +
            cardIndex + ', document.getElementById(\'gurrenLevelSelect\').value)">Применить уровень</button>';
        html += '<button class="btn" style="width:100%;padding:10px;margin-top:8px;background:#555;" onclick="closeModal()">Закрыть</button>';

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

        // Звёздное ограничение коллекции соблюдается и при ручном переключении уровня.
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
        card.preGroup = config.rarity === "Звёздная" ? "Секретная" : null;

        if (config.rarity === "Звёздная") {
            card.sellPrice = 0;
        } else if (typeof cardStats !== "undefined" && cardStats[config.rarity]) {
            card.sellPrice = Number(cardStats[config.rarity].sellPrice) || 0;
        }

        if (typeof closeModal === "function") closeModal();
        if (typeof saveAll === "function") saveAll();
        if (typeof renderAll === "function") renderAll();
        if (typeof updatePlayerStats === "function") updatePlayerStats();
        if (typeof showFloatingText === "function") {
            showFloatingText("🌀 Гуррен: уровень развития " + targetLevel + "/8", "#8edbff");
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

    console.log("[GURREN] Отдельная система развития 1–8 загружена.");
})();