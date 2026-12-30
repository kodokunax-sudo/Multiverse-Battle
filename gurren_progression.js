(function () {
    "use strict";

    const GURREN_LEVELS = [
        { level: 1, name: "Гуррен", rarity: "Секретная", stage: "Начальная форма", note: "Базовая форма Гуррена." },
        { level: 2, name: "Гуррен-Лаганн", rarity: "Эпик", stage: "Эпическая форма", note: "Вторая ступень: полноценное превращение в Гуррен Лаганна." },
        { level: 3, name: "Арк-Гуррен-Лаганн", rarity: "Мифическая", stage: "Мифическая форма", note: "Третья ступень развития." },
        { level: 4, name: "Сверхгалактический Гуррен-Лаганн", rarity: "Легендарная", stage: "Легендарная форма", note: "С этого этапа открывается уникальный интерфейс развития." },
        { level: 5, name: "Пронзающий небеса Гуррен-Лаганн", rarity: "Секретная", stage: "Секретная форма", note: "Пятая ступень развития." },
        { level: 6, name: "Супер Тенген Топпа Гуррен-Лаганн", rarity: "Звёздная", stage: "Звёздная форма", note: "Шестая ступень развития." },
        { level: 7, name: "Супер Тенген Топпа Гуррен-Лаганн", rarity: "Звёздная", stage: "Специализация", note: "Седьмая ступень. Специализация будет добавлена отдельно." },
        { level: 8, name: "Супер Тенген Топпа Гуррен-Лаганн", rarity: "Звёздная", stage: "Сохранение после ребирта", note: "После покупки восьмого уровня Гуррен сохраняется после ребирта." }
    ];

    function getGurrenSkillDescription(level) {
        const formDescription = Number(level) >= 3
            ? "СТАРТОВАЯ ФОРМА 3 — АРК-ГУРРЕН-ЛАГАНН: сердечко ×4, скорость −30%, поглощение 60% входящего урона. ПАССИВКА: каждую секунду автоматически запускает бур, уничтожающий ближайший движущийся снаряд."
            : (Number(level) >= 2
                ? "СТАРТОВАЯ ФОРМА 2 — ГУРРЕН-ЛАГАНН: размер ×2,5, скорость +15%, поглощение 25% входящего урона, урон +75%. ПАССИВКА: каждые 1,5 секунды самонаводящийся бур перехватывает и уничтожает ближайшую движущуюся пулю."
                : "СТАРТОВАЯ ФОРМА 1 — ГУРРЕН: размер ×1,5, скорость +35%, урон +10%, поглощение 70% входящего урона.");
        const skillDescription = " R — СМЕНА НАВЫКА: в первой форме РЫВОК — скорость ×2 на 1,2 секунды, управление задаёт направление, по пути остаются 3 камня, каждый блокирует снаряд. Во второй форме Гуррен-Лаганн БУР: игрок неподвижно заряжает бур 1,30 секунды с поглощением 80% урона. В обычном бою бур летит по прямой. Против уникальных боссов герой летит вместе с ним прямо к цели, оставляя за собой огонь турбины, а экран трясётся от ускорения. При попадании босс замирает на всё время серии из десяти ударов. Чем меньше HP игрока, тем дольше бур остаётся в полёте: до 2,25 раза. Широкий коридор сметает множество движущихся снарядов и разрушаемых блоков. При контакте бур остаётся видимым до последнего кадра GIF, а затем наносит суммарно 10% максимального HP босса десятью ударами за 1 секунду, сопровождаемыми спиральным взрывом. Перезарядка 20 секунд. В третьей форме АРК: устанавливает корабль с собственным запасом HP, который принимает попадания вместо игрока, если тот находится в кабине. Шесть пушек с независимыми случайными интервалами от 0,5 до 2 секунд сначала сбивают ближайшие пули, а при отсутствии угроз стреляют в босса. Корабль имеет HP = 3× максимального HP игрока. После установки игрок переходит во вторую форму: скорость +15% и поглощение 25% урона сохраняются, бонус урона отключён. Перезарядка установки 30 секунд; одновременно может существовать только один корабль.";
        return "Q — ФОРМА: первое нажатие включает выбранную форму, повторные нажатия повышают её до следующего уровня. E — НАЗАД: возвращает на предыдущую форму; из первой формы возвращает обычное сердечко. " + formDescription + skillDescription;
    }
    const GURREN_SKILL_DATA = { name: "ФОРМА · НАЗАД · РЫВОК / БУР / АРК", desc: "", passive: false };

    // Скорость первых четырёх ступеней Гуррена задаётся отдельно.
    // Секретная и звёздная формы используют прежние значения ниже.
    const GURREN_SPEED_BY_RARITY = {
        "Обычная": 1.5,
        "Эпик": 2.5,
        "Мифическая": 3,
        "Легендарная": 3
    };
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
        // Level 1 remains the original starter-form statline even though its drop tier is Secret.
        const stats = selected === 1
            ? { damage: 2, hp: 5, speed: 0.4, sellPrice: 20 }
            : (GURREN_RARITY_STATS[config.rarity] ||
            ((typeof cardStats !== "undefined" && cardStats && cardStats[config.rarity])
                ? cardStats[config.rarity]
                : { damage: card.damage || 3, hp: card.hp || 5, speed: card.speed || 0.4, sellPrice: 0 }));

        const selectedSpeed = selected === 1
            ? 0.4
            : (Object.prototype.hasOwnProperty.call(GURREN_SPEED_BY_RARITY, config.rarity)
                ? GURREN_SPEED_BY_RARITY[config.rarity]
                : (Number(stats.speed) || 0.4));

        const values = {
            gurrenUnlockedLevel: unlocked,
            gurrenLevel: selected,
            name: config.name,
            rarity: config.rarity,
            damage: Number(stats.damage) || 0,
            hp: Number(stats.hp) || 0,
            speed: selectedSpeed,
            sellPrice: Number(stats.sellPrice) || 0,
            unsellable: true,
            desc: config.note + "\n\n" + getGurrenSkillDescription(selected)
        };
        Object.keys(values).forEach(function (key) {
            if (card[key] !== values[key]) {
                card[key] = values[key];
                changed = true;
            }
        });
        if (Object.prototype.hasOwnProperty.call(card, "preGroup")) {
            delete card.preGroup;
            changed = true;
        }
        const currentSkillData = Object.assign({}, GURREN_SKILL_DATA, { desc: getGurrenSkillDescription(selected) });
        if (!card.superAbility || card.superAbility.name !== currentSkillData.name || card.superAbility.desc !== currentSkillData.desc) {
            card.superAbility = currentSkillData;
            changed = true;
        }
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
            typeof window.MBHasDuplicateStarCharacter === "function" &&
            window.MBHasDuplicateStarCharacter(config.name, card);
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
            html += '<div style="font-size:11px;color:#ff9999;text-align:center;margin:8px 0;">Такая звёздная форма Гуррена уже есть в коллекции. Повторные экземпляры запрещены.</div>';
        }
        html += '<button class="btn btn-primary" type="button" onclick="upgradeGurrenNext(' + cardIndex + ')" ' +
            (!enough ? "disabled" : "") +
            ' style="width:100%;margin-top:8px;padding:13px;font-weight:900;">' +
            (unique ? "🌀 ПРОДОЛЖИТЬ ЭВОЛЮЦИЮ" : "⬆️ ПРОКАЧАТЬ ДО " + nextLevel + " УРОВНЯ") + '</button>';
        html += '</div>';
        return html;
    }

    function getGurrenMaxUpgradePlan(card) {
        let level = getUnlockedLevel(card), stars = 0, power = 0, exp = 0, levels = 0;
        const expAvailable = Math.max(0, Number(card && card.masteryExp) || 0);
        while (level < 8) {
            const target = level + 1, cost = getCost(target);
            if (!cost || hasStarConflict(card, target)) break;
            if (mode !== "moder" && (stars + cost.stars > Number(points || 0) ||
                power + cost.power > Number(powerPoints || 0) ||
                exp + cost.exp > expAvailable)) break;
            stars += cost.stars; power += cost.power; exp += cost.exp; levels++; level = target;
        }
        return { levels: levels, stars: stars, power: power, exp: exp, targetLevel: level };
    }

    function showNormalUpgrade(card, cardIndex) {
        // Камуфляж под обычное мастерство: первые три формы выглядят как карта 1–7★.
        const lvl = Math.min(3, getUnlockedLevel(card));
        const currentExp = Math.max(0, Number(card.masteryExp) || 0);
        const nextLevel = getUnlockedLevel(card) + 1;
        const cost = getCost(nextLevel);
        const expNeeded = cost.exp;
        const canStars = mode === "moder" || points >= cost.stars;
        const canPower = mode === "moder" || powerPoints >= cost.power;
        const canExp = mode === "moder" || currentExp >= expNeeded;
        const canAfford = canStars && canPower && canExp && !hasStarConflict(card, nextLevel);
        const expPct = Math.min(100, expNeeded > 0 ? currentExp / expNeeded * 100 : 100);
        const leftoverAfter = Math.max(0, Math.floor(currentExp - expNeeded));
        const currentBonusText = lvl === 1 ? "60% характеристик" : (lvl === 2 ? "+15% (75%)" : "+10% + статус (85%)");
        const nextGain = lvl === 1 ? "+15% (75%)" : (lvl === 2 ? "+10% + статус (85%)" : "+10% + способность");
        const maxPlan = getGurrenMaxUpgradePlan(card);
        let stars = "";
        for (let i = 1; i <= 7; i++) {
            const col = i <= lvl ? (i >= 7 ? "#ff00ff" : (i >= 6 ? "#ff8800" : "#ffd700")) : "#333";
            stars += '<div style="flex:1;height:10px;background:' + col + ';border-radius:5px;box-shadow:' +
                (i <= lvl ? "0 0 8px " + col : "none") + ';"></div>';
        }

        let html = '<h2>⭐ МАСТЕРСТВО КАРТЫ</h2>';
        html += '<div style="display:flex;justify-content:center;gap:25px;align-items:center;flex-wrap:wrap;margin-bottom:15px;padding:10px;background:rgba(0,0,0,0.3);border-radius:14px;border:1px solid rgba(245,175,25,0.2);">';
        html += '<span style="font-weight:900;font-size:15px;color:#f5af19;text-shadow:0 0 8px rgba(245,175,25,0.4);">⭐ ' + points.toLocaleString() + '</span>';
        html += '<span style="font-weight:900;font-size:15px;color:#ffd700;display:inline-flex;align-items:center;gap:5px;text-shadow:0 0 8px rgba(255,215,0,0.4);">' + getLightningSVG(18, "#ffd700") + ' ' + powerPoints.toLocaleString() + ' Силы</span></div>';
        html += '<div style="text-align:center;font-size:18px;font-weight:900;margin-bottom:5px;">' + (typeof escapeHtml === "function" ? escapeHtml(card.name) : card.name) + '</div>';
        html += '<div style="text-align:center;font-size:11px;color:#aaa;margin-bottom:15px;">' + card.rarity + '</div>';
        html += '<div style="font-size:13px;color:#aaa;margin-bottom:15px;text-align:center;">Уровень: <span style="color:#ffd700;font-weight:900;">' + lvl + '/7</span> — <span style="color:#00d4ff;font-weight:bold;">' + currentBonusText + '</span></div>';
        html += '<div style="display:flex;gap:3px;margin-bottom:20px;">' + stars + '</div>';
        html += '<div style="text-align:left;font-size:11px;margin-bottom:20px;line-height:1.7;background:rgba(0,0,0,0.3);padding:12px;border-radius:12px;">';
        html += '<div>✅ 1: 60%</div>';
        html += '<div style="opacity:' + (lvl >= 2 ? 1 : 0.4) + ';">' + (lvl >= 2 ? "✅" : "🔒") + ' 2: +15% (75%)</div>';
        html += '<div style="opacity:' + (lvl >= 3 ? 1 : 0.4) + ';">' + (lvl >= 3 ? "✅" : "🔒") + ' 3: +10% + статус</div>';
        html += '<div style="opacity:0.4;">🔒 4: +10% + способность</div><div style="opacity:0.4;">🔒 5: +5% + СУПЕР (арена)</div>';
        html += '<div style="opacity:0.4;color:#ff8800;">🔒 6: <b>СУПЕР на УНИКАЛЬНЫХ БОССАХ (3 заряда)</b></div>';
        html += '<div style="opacity:0.4;color:#ff00ff;">🔒 7: <b>+25% статов + переживает 1 ребирт</b><br><span style="font-size:10px;color:#aaa;">Только ОДНА карта на сейв!</span></div></div>';
        html += '<div style="background:rgba(0,0,0,0.4);border-radius:12px;padding:12px;margin-bottom:12px;"><div style="font-size:12px;color:#aaa;margin-bottom:6px;text-align:center;">📊 Опыт карты:</div>';
        html += '<div style="background:rgba(0,0,0,0.5);border-radius:8px;height:16px;overflow:hidden;position:relative;"><div style="width:' + expPct + '%;height:100%;background:linear-gradient(90deg, #00d4ff, #0099ff);"></div>';
        html += '<div style="position:absolute;top:0;left:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:900;text-shadow:0 0 4px #000;">' + Math.floor(currentExp) + ' / ' + expNeeded.toLocaleString() + '</div></div>';
        if (!canExp) html += '<div style="text-align:center;font-size:10px;color:#ff8888;margin-top:6px;">⚠️ Недостаточно опыта!</div>';
        else if (leftoverAfter > 0) html += '<div style="text-align:center;font-size:11px;color:#00d4ff;margin-top:6px;font-weight:bold;">✅ Останется: ' + leftoverAfter + '</div>';
        html += '</div>';
        html += '<div style="background:rgba(0,0,0,0.4);border-radius:12px;padding:12px;margin-bottom:12px;"><div style="font-size:12px;color:#aaa;margin-bottom:8px;text-align:center;">До ур.' + nextLevel + ' — <span style="color:#00d4ff;font-weight:bold;">' + nextGain + '</span>:</div>';
        html += '<div style="display:flex;justify-content:space-around;align-items:center;font-size:15px;font-weight:900;"><span style="color:' + (canStars ? "#ffd700" : "#ff3333") + ';">⭐ ' + cost.stars.toLocaleString() + '</span>';
        html += '<span style="color:' + (canPower ? "#ffd700" : "#ff3333") + ';display:inline-flex;align-items:center;gap:4px;">' + getLightningSVG(16, canPower ? "#ffd700" : "#ff3333") + ' ' + cost.power.toLocaleString() + '</span></div></div>';
        if (hasStarConflict(card, nextLevel)) html += '<div style="background:rgba(255,50,50,0.2);border:2px solid #ff3333;border-radius:12px;padding:10px;margin-bottom:10px;text-align:center;color:#ff8888;font-weight:bold;">⚠️ Такой звёздный персонаж уже есть в коллекции.</div>';
        html += '<button class="btn btn-primary" style="width:100%;padding:14px;font-size:16px;" onclick="closeModal();upgradeGurrenNext(' + cardIndex + ');" ' + (!canAfford ? "disabled" : "") + '>⬆️ ПРОКАЧАТЬ НА 1 УРОВЕНЬ</button>';
        html += '<button class="btn" style="width:100%;padding:12px;margin-top:8px;background:linear-gradient(135deg,#8e44ad,#5b2c83);color:#fff;font-weight:900;" onclick="closeModal();upgradeGurrenMax(' + cardIndex + ');" ' + (maxPlan.levels < 1 ? "disabled" : "") + '>⚡ ПРОКАЧАТЬ МАКСИМУМ ' + (maxPlan.levels > 0 ? '(+' + maxPlan.levels + ' ур. до ' + maxPlan.targetLevel + '★)' : '(нет ресурсов)') + '</button>';
        if (maxPlan.levels > 1 && mode !== "moder") html += '<div style="font-size:10px;color:#aaa;text-align:center;margin-top:5px;">Потребуется: ⭐ ' + maxPlan.stars.toLocaleString() + ' · ⚡ ' + maxPlan.power.toLocaleString() + ' · 📊 ' + maxPlan.exp.toLocaleString() + ' опыта</div>';
        html += '<button class="btn" style="width:100%;padding:10px;margin-top:10px;background:#555;" onclick="closeModal()">Закрыть</button>';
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
            alert("Такая звёздная форма Гуррена уже есть в коллекции.");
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

    function upgradeGurrenMax(cardIndex) {
        const card = Array.isArray(myCards) ? myCards[Number(cardIndex)] : null;
        if (!card || card.gurrenCard !== true) return false;
        const plan = getGurrenMaxUpgradePlan(card);
        if (!plan.levels) {
            if (typeof showFloatingText === "function") showFloatingText("Не хватает звёзд, силы или опыта для следующей формы.", "#ff7777");
            return false;
        }
        if (mode !== "moder") {
            points -= plan.stars;
            powerPoints -= plan.power;
            card.masteryExp = Math.max(0, Math.floor((Number(card.masteryExp) || 0) - plan.exp));
        }
        card.gurrenUnlockedLevel = plan.targetLevel;
        card.gurrenLevel = plan.targetLevel;
        card.gurrenProgressionVersion = 1;
        syncGurrenCardData(card);
        if (typeof saveAll === "function") saveAll();
        if (typeof renderAll === "function") renderAll();
        if (typeof updatePlayerStats === "function") updatePlayerStats();
        if (typeof renderPowerPoints === "function") renderPowerPoints();
        if (typeof renderPoints === "function") renderPoints();
        if (typeof sfxLevelUp === "function") sfxLevelUp();
        if (typeof sfxUIMastery === "function") sfxUIMastery();
        if (typeof showFloatingText === "function") showFloatingText("🌀 ГУРРЕН ПРОКАЧАН ДО " + plan.targetLevel + "/8!", "#8edbff");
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
            alert("Такая звёздная форма Гуррена уже есть в коллекции.");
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
    window.upgradeGurrenMax = upgradeGurrenMax;
    window.getGurrenNextCost = function(card) {
        if (!card || card.gurrenCard !== true || getUnlockedLevel(card) >= 8) return null;
        return Object.assign({}, getCost(getUnlockedLevel(card) + 1));
    };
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