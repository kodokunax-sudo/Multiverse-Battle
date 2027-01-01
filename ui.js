// Округление индивидуальных характеристик в интерфейсе карточек после всех множителей.
function mbRoundDisplayedCardStat(value, rarity) {
    var number = Number(value);
    if (!Number.isFinite(number) || number <= 0) return value;
    if (rarity === "Секретная") return Math.max(5, Math.round(number / 5) * 5);
    if (number % 5 === 0 || number % 2 === 0) return number;

    var candidates = [
        Math.max(2, Math.floor(number / 2) * 2),
        Math.max(2, Math.ceil(number / 2) * 2)
    ];
    var lowerFive = Math.floor(number / 5) * 5;
    var upperFive = Math.ceil(number / 5) * 5;
    if (lowerFive >= 5) candidates.push(lowerFive);
    if (upperFive >= 5) candidates.push(upperFive);
    candidates.sort(function(a, b) {
        return Math.abs(a - number) - Math.abs(b - number) || a - b;
    });
    return candidates[0];
}

// Звёздная карта сохраняет собственную редкость, но участвует в фильтре своей предгруппы.
function matchesCardRarityFilter(card, selectedRarity) {
    if (!selectedRarity || selectedRarity === "all") return true;
    if (!card) return false;
    if (card.rarity === selectedRarity) return true;
    return card.rarity === "Звёздная" &&
        (card.preGroup || "Секретная") === selectedRarity;
}

// Only a small page of cards is mounted in the DOM at once. The complete inventory
// stays in myCards and every card keeps its original index for all game systems.
var MB_COLLECTION_PAGE_SIZE = 48;
var mbCollectionPage = 0;
var mbCollectionFilteredCount = 0;
var mbCollectionFilterSignature = null;

function mbRenderCollectionPagination(totalCount) {
    var pagination = document.getElementById("collectionPagination");
    mbCollectionFilteredCount = Math.max(0, Number(totalCount) || 0);
    if (!pagination) return;

    var pageCount = Math.max(1, Math.ceil(mbCollectionFilteredCount / MB_COLLECTION_PAGE_SIZE));
    mbCollectionPage = Math.max(0, Math.min(pageCount - 1, mbCollectionPage));
    if (pageCount <= 1) {
        pagination.style.display = "none";
        pagination.innerHTML = "";
        return;
    }

    pagination.style.display = "flex";
    pagination.innerHTML =
        '<button type="button" class="btn" style="padding:8px 14px;font-size:12px;background:#39465b;" ' +
            (mbCollectionPage <= 0 ? 'disabled' : 'onclick="changeCollectionPage(-1)"') + '>← Назад</button>' +
        '<span style="color:#ddd;font-size:12px;font-weight:800;text-align:center;">Страница ' +
            (mbCollectionPage + 1) + ' из ' + pageCount + ' · по ' + MB_COLLECTION_PAGE_SIZE + ' карточек</span>' +
        '<button type="button" class="btn" style="padding:8px 14px;font-size:12px;background:#39465b;" ' +
            (mbCollectionPage >= pageCount - 1 ? 'disabled' : 'onclick="changeCollectionPage(1)"') + '>Далее →</button>';
}

function changeCollectionPage(direction) {
    var pageCount = Math.max(1, Math.ceil(mbCollectionFilteredCount / MB_COLLECTION_PAGE_SIZE));
    mbCollectionPage = Math.max(0, Math.min(pageCount - 1, mbCollectionPage + (Number(direction) < 0 ? -1 : 1)));
    renderMyCards();
    var grid = document.getElementById("collectionGrid");
    if (grid && typeof grid.scrollIntoView === "function") {
        grid.scrollIntoView({ block: "start", behavior: "smooth" });
    }
}
window.changeCollectionPage = changeCollectionPage;

// ========== ОТРИСОВКА КАРТОЧЕК ==========
function renderMyCards() {
    if (typeof window.MBRenderCollectionTimedGachaProgress === "function") {
        try {
            window.MBRenderCollectionTimedGachaProgress();
        } catch (error) {
            console.error("[MB collection] Не удалось отрисовать панель машины:", error);
            var progressPanel = document.getElementById("mbCollectionTimedGachaProgress");
            if (progressPanel) {
                progressPanel.style.display = "block";
                progressPanel.innerHTML = '<div style="padding:12px;border:1px solid rgba(245,175,25,.25);border-radius:12px;color:#d8d2c5;background:rgba(0,0,0,.18);">⚠️ Панель прогресса машины временно недоступна. Таймер получения карты продолжает работать.</div>';
            }
        }
    }
    var collectionSortSelect = document.getElementById("cardSortFilter");
    if (collectionSortSelect && typeof window.MBApplySortPreference === "function") {
        cardFilter.sort = window.MBApplySortPreference(collectionSortSelect, "collectionCards", "default", [
            "default", "dmg_desc", "dmg_asc", "power_desc", "power_asc",
            "hp_desc", "speed_desc", "rarity_desc", "mastery_desc", "name_asc"
        ]);
    }
    var collectionFilterSignature = [
        cardFilter.search || "",
        cardFilter.rarity || "all",
        cardFilter.sort || "default"
    ].join("\u001f");
    if (collectionFilterSignature !== mbCollectionFilterSignature) {
        mbCollectionFilterSignature = collectionFilterSignature;
        mbCollectionPage = 0;
    }
    if (typeof window !== "undefined" && typeof window.MBNormalizeGurrenCollection === "function" && window.MBNormalizeGurrenCollection() && typeof saveAll === "function") saveAll();
    if (typeof window !== "undefined" && typeof window.syncGurrenCardData === "function" && Array.isArray(myCards)) {
        myCards.forEach(function(card) { if (card && card.gurrenCard === true) window.syncGurrenCardData(card); });
    }
    const hasActiveAutoSell =
        (typeof autoSellSettings !== "undefined" && Object.keys(autoSellSettings || {}).some(function(rarity) { return autoSellSettings[rarity] === true; })) ||
        (typeof window !== "undefined" && Array.isArray(window.autoDuplicateSellRules) &&
            window.autoDuplicateSellRules.some(function(rule) { return rule && rule.active !== false; }));
    if (hasActiveAutoSell && typeof checkAutoSell === "function" &&
        typeof rebirthCount !== "undefined" && rebirthCount >= 1 &&
        typeof window !== "undefined" && !window.__mbAutoSellRunning) {
        checkAutoSell();
    }
    let c = document.getElementById("collectionGrid"); 
    let totalEl = document.getElementById("totalCards");
    let shownEl = document.getElementById("shownCards");
    if (totalEl) totalEl.innerText = myCards.length; 
    if (!myCards.length) { 
        c.innerHTML = "<div style='width:100%;text-align:center;padding:20px;color:#888;'>Нет карт</div>"; 
        if (shownEl) shownEl.innerText = 0;
        mbRenderCollectionPagination(0);
        return; 
    } 
    
    var searchQuery = typeof cardFilter !== "undefined" ? String(cardFilter.search || "") : "";
    var selectedRarity = typeof cardFilter !== "undefined" ? (cardFilter.rarity || "all") : "all";
    var sortMode = typeof cardFilter !== "undefined" ? (cardFilter.sort || "default") : "default";
    var filtered = [];

    // One pass applies both filters and creates only one lightweight index record per match.
    for (var cardIndex = 0; cardIndex < myCards.length; cardIndex++) {
        var sourceCard = myCards[cardIndex];
        if (!sourceCard) continue;
        if (searchQuery && String(sourceCard.name || "").toLowerCase().indexOf(searchQuery) === -1) continue;
        if (selectedRarity !== "all" && !matchesCardRarityFilter(sourceCard, selectedRarity)) continue;
        filtered.push({ cd: sourceCard, idx: cardIndex });
    }

    // Expensive sort keys are calculated once per card, not repeatedly inside O(n log n) comparisons.
    if (sortMode === "power_desc" || sortMode === "power_asc") {
        for (var powerIndex = 0; powerIndex < filtered.length; powerIndex++) {
            filtered[powerIndex].sortValue = typeof getCardOverallPower === "function"
                ? getCardOverallPower(filtered[powerIndex].cd) : 0;
        }
    } else if (sortMode === "rarity_desc") {
        var rarityOrder = ["Обычная","Редкая","Сверх редкая","Эпик","Мифическая","Легендарная","Секретная","Звёздная","Эволюционная","Босс"];
        for (var rarityIndex = 0; rarityIndex < filtered.length; rarityIndex++) {
            filtered[rarityIndex].sortValue = rarityOrder.indexOf(filtered[rarityIndex].cd.rarity);
        }
    }

    if (sortMode !== "default") {
        filtered.sort(function(a, b) {
            var ca = a.cd, cb = b.cd;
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
    
    if (shownEl) shownEl.innerText = filtered.length;

    if (filtered.length === 0) {
        c.innerHTML = "<div style='width:100%;text-align:center;padding:20px;color:#888;'>🔍 Ничего не найдено</div>";
        mbRenderCollectionPagination(0);
        return;
    }

    var pageCount = Math.max(1, Math.ceil(filtered.length / MB_COLLECTION_PAGE_SIZE));
    mbCollectionPage = Math.max(0, Math.min(pageCount - 1, mbCollectionPage));
    var pageStart = mbCollectionPage * MB_COLLECTION_PAGE_SIZE;
    var pageCards = filtered.slice(pageStart, pageStart + MB_COLLECTION_PAGE_SIZE);
    mbRenderCollectionPagination(filtered.length);

    // Build rich card markup only for the current page, not for the whole inventory.
    c.innerHTML = pageCards.map(({ cd, idx }) => {
        try {
        if (typeof window.MBEnsureFiniteCardStats === "function") window.MBEnsureFiniteCardStats(cd);
        let isSeven = cd.name === "Семёрка"; 
        let cvMult = isSeven && hasCompoundV[cd.name] ? 3 : (hasCompoundV[cd.name] ? 1.2 : 1); 
        let cvHpMult = isSeven && hasCompoundV[cd.name] ? 3 : (hasCompoundV[cd.name] ? 1.3 : 1); 
        let skFinger = hasSukunaFingers && sukunaTarget && sukunaExpireTime > Date.now() && cd.name === sukunaTarget; 
        let dmgMult = 1; 
        const winsForScale = (cd.name === "Космический Гароу" && typeof cosmicGarouRetainedWins !== "undefined") ? totalWins + cosmicGarouRetainedWins : totalWins;
        const growthBonusFor = (growth) => typeof window.MBGetDiminishingGrowthBonus === "function"
            ? window.MBGetDiminishingGrowthBonus(growth, winsForScale) : winsForScale * growth;
        if (cd.ability?.type === 'scaleWithWins' && (typeof hasMasteryAbility === 'function' ? hasMasteryAbility(cd) : true)) dmgMult *= (1 + growthBonusFor(cd.ability.value)); 
        if (cd.statusAbility?.type === 'scaleWithWins' && (typeof hasMasteryStatus === 'function' ? hasMasteryStatus(cd) : true)) dmgMult *= (1 + growthBonusFor(cd.statusAbility.value)); 
        let masteryMult = cd.gurrenCard === true ? 1 : (typeof getMasteryMult === 'function' ? getMasteryMult(cd) : 1);
        let dmg = Math.floor(Number(cd.damage) * dmgMult * cvMult * (skFinger ? 1.5 : 1) * masteryMult);
        let hp = Math.floor(Number(cd.hp) * cvHpMult * (skFinger ? 1.4 : 1) * masteryMult);
        if (!Number.isFinite(dmg)) dmg = 0;
        if (!Number.isFinite(hp)) hp = 0; 
        let displayedDmg = mbRoundDisplayedCardStat(dmg, cd.rarity);
        let displayedHp = mbRoundDisplayedCardStat(hp, cd.rarity);
        // Показываем арт именно на карточке персонажа, если для него есть запись в images.js.
        let cardImg = typeof getCardImage === "function" ? getCardImage(cd.name) : null; 
        let isDioGift = cd.dioGiftVariant === true;
        let isAntiSpiral = cd.name === "Антиспиральщик";
        let imgHTML = cardImg ? (isDioGift
            ? '<div class="dio-gift-art-frame"><img loading="lazy" decoding="async" fetchpriority="low" src="' + cardImg + '" class="card-image dio-gift-art"></div>'
            : isAntiSpiral
                ? '<div class="anti-spiral-art-frame"><img loading="lazy" decoding="async" fetchpriority="low" src="' + cardImg + '" class="card-image anti-spiral-card-art"></div>'
                : '<img loading="lazy" decoding="async" fetchpriority="low" src="' + cardImg + '" class="card-image">') : '';
        let giftRibbon = isDioGift ? '<div class="dio-gift-ribbon">✦ ПЕРСОНАЛЬНЫЙ ПОДАРОК ✦</div>' : '';
        let giftEdition = isDioGift ? '<div class="dio-gift-edition">ОСЛАБЛЕННАЯ ВЕРСИЯ</div>' : '';
        let giftSeal = isDioGift ? '<div class="dio-gift-seal">🔒 НЕ ПРОДАЁТСЯ</div>' : ''; 
        let extraFireStatus = Array.isArray(cd.extraStatus) ? cd.extraStatus.find(function(status) { return status && status.type === "fire"; }) : null;
        let extraFireStatusHTML = extraFireStatus && extraFireStatus.desc
            ? '<div style="font-size:9px;color:#ff8a45;margin-top:2px;">' + escapeHtml(extraFireStatus.desc) + '</div>'
            : '';
        let superHTML = '';
        if (cd.superAbility && (cd.gurrenCard === true || (typeof hasMasterySuper === 'function' ? hasMasterySuper(cd) : true))) {
            superHTML = '<div style="font-size:9px;color:#ffd700;font-weight:bold;margin-top:3px;text-align:center;line-height:1.2;background:rgba(0,0,0,0.3);border-radius:8px;padding:2px 4px;">' + cd.superAbility.name + '</div>';
        }
        let sukunaIndicator = skFinger ? '<div style="font-size:9px;color:#ff4444;font-weight:bold;margin-top:2px;">🗿 Сукуна</div>' : '';
        let masteryHTML = cd.gurrenCard === true
            ? (function () {
                let unlocked = Math.max(1, Math.min(8, Number(cd.gurrenUnlockedLevel) || 1));
                if (unlocked < 4) {
                    let stars = '';
                    for (let step = 1; step <= 7; step++) stars += step <= unlocked ? '★' : '☆';
                    let color = unlocked >= 3 ? '#9b59b6' : unlocked === 2 ? '#3498db' : '#95a5a6';
                    let gain = unlocked === 1 ? '60%' : (unlocked === 2 ? '+15%' : '+10% + статус');
                    let exp = Math.max(0, Number(cd.masteryExp) || 0);
                    let nextCost = typeof window.getGurrenNextCost === 'function' ? window.getGurrenNextCost(cd) : null;
                    let expHtml = nextCost ? '<div style="font-size:8px;color:#00d4ff;font-weight:bold;margin-top:2px;">📊 ' + Math.floor(exp) + '/' + nextCost.exp + '</div>' : '';
                    return '<div style="font-size:9px;color:' + color + ';font-weight:bold;margin-top:2px;">' + stars + ' ' + gain + '</div>' + expHtml;
                }
                let cells = '';
                for (let step = 1; step <= 8; step++) cells += '<span style="display:block;flex:1;height:5px;border-radius:4px;background:' + (step <= unlocked ? 'linear-gradient(90deg,#48caff,#9b7bff)' : 'rgba(255,255,255,.12)') + ';"></span>';
                return '<div style="margin-top:5px;"><div style="display:flex;justify-content:space-between;font-size:9px;color:#9fdcff;font-weight:900;margin-bottom:4px;"><span>🌀 РАЗВИТИЕ ГУРРЕНА</span><span>' + unlocked + '/8</span></div><div style="display:flex;gap:3px;">' + cells + '</div></div>';
            })()
            : (typeof getMasteryHTML === 'function' ? getMasteryHTML(cd) : '');
        return '<div class="card-item ' + (isDioGift ? 'dio-gift-card ' : '') + (team.includes(idx) ? 'team-selected' : '') + ' ' + (afkTeam.includes(idx) ? 'afk-selected' : '') + '" onclick="toggleTeam(' + idx + ')">' 
            + giftRibbon
            + imgHTML 
            + '<div class="card-name">' + escapeHtml(cd.name) + '</div>' 
            + '<div class="rarity-tag ' + rarityColors[cd.rarity] + '">' + cd.rarity + '</div>' 
            + (cd.rarity === "Звёздная" ? '<div class="rarity-tag ' + (rarityColors[cd.preGroup || "Секретная"] || rarityColors["Секретная"] || "") + '" style="font-size:9px;padding:3px 7px;margin-top:3px;">Предгруппа: ' + escapeHtml(cd.preGroup || "Секретная") + '</div>' : '')
            + giftEdition
            + '<div class="card-stats">💪' + displayedDmg + ' ❤️' + displayedHp + ' ⚡' + (cd.speed || 0.5).toFixed(1) + '</div>'
            + '<div style="font-size:10px;color:#9fdcff;margin-top:2px;">⚔️ Общая сила: ' + (typeof getCardOverallPower === 'function' ? getCardOverallPower(cd) : 0) + '</div>'
            + superHTML 
            + sukunaIndicator 
            + masteryHTML 
            + (cd.ability ? '<div style="font-size:10px;color:#f5af19;font-weight:bold;margin-top:2px;">✨ ' + cd.ability.desc + '</div>' : '') 
            + (cd.statusAbility ? '<div style="font-size:9px;color:#f5af19;margin-top:2px;">' + cd.statusAbility.desc + '</div>' : '') 
            + extraFireStatusHTML
            + giftSeal
            + '<div style="display:flex;gap:4px;justify-content:center;margin-top:6px;flex-wrap:wrap;">' 
            + (cd.gurrenCard === true
                ? '<div class="remove-icon" onclick="event.stopPropagation();showGurrenLevelModal(' + idx + ')" style="background:linear-gradient(135deg,#245b9b,#6b3db5);color:#fff;" title="Прокачка Гуррена">' + (Number(cd.gurrenUnlockedLevel) >= 4 ? '🌀' : '⭐') + '</div>'
                : '<div class="remove-icon" onclick="event.stopPropagation();showMasteryModal(' + idx + ')" style="background:#ffd700;color:#000;">⭐</div>') 
            + '<div class="remove-icon" onclick="event.stopPropagation();toggleTeam(' + idx + ')" style="background:#f5af19;color:#000;">⚔️</div>' 
            + '<div class="remove-icon" onclick="event.stopPropagation();toggleAfk(' + idx + ')" style="background:#2ecc71;color:#000;">💤</div>' 
            + (!cd.unsellable ? '<div class="remove-icon" onclick="event.stopPropagation();sellCard(' + idx + ')">💰</div>' : '') 
            + '</div></div>';
        } catch (cardRenderError) {
            console.error("[MB collection] Ошибка отрисовки карточки #" + idx + ":", cardRenderError);
            return '<div class="card-item" style="border:1px solid rgba(255,120,120,.35);">' +
                '<div class="card-name">⚠️ ' + escapeHtml(String(cd && cd.name || "Повреждённая карта")) + '</div>' +
                '<div style="font-size:10px;color:#ffaaaa;">Не удалось отобразить характеристики этой карты.</div>' +
            '</div>';
        }
    }).join(''); 
}

let mbCollectionSquadTabMode = "main";
function switchCollectionSquadTab(tab) {
    mbCollectionSquadTabMode = tab === "afk" ? "afk" : "main";
    const showAfk = mbCollectionSquadTabMode === "afk";
    const mainPanel = document.getElementById("collectionMainSquadPanel");
    const afkPanel = document.getElementById("collectionAfkSquadPanel");
    const mainButton = document.getElementById("collectionSquadTabMain");
    const afkButton = document.getElementById("collectionSquadTabAfk");
    if (mainPanel) mainPanel.hidden = showAfk;
    if (afkPanel) afkPanel.hidden = !showAfk;
    if (mainButton) {
        mainButton.classList.toggle("active", !showAfk);
        mainButton.setAttribute("aria-selected", showAfk ? "false" : "true");
    }
    if (afkButton) {
        afkButton.classList.toggle("active", showAfk);
        afkButton.setAttribute("aria-selected", showAfk ? "true" : "false");
    }
    return mbCollectionSquadTabMode;
}
window.switchCollectionSquadTab = switchCollectionSquadTab;
window.MBGetCollectionSquadTab = function() { return mbCollectionSquadTabMode; };

function renderTeam() { 
    if (typeof window !== "undefined" && typeof window.MBNormalizeGurrenCollection === "function" && window.MBNormalizeGurrenCollection() && typeof saveAll === "function") saveAll();
    if (typeof window !== "undefined" && typeof window.syncGurrenCardData === "function" && Array.isArray(myCards)) {
        myCards.forEach(function(card) { if (card && card.gurrenCard === true) window.syncGurrenCardData(card); });
    }
    let c = document.getElementById("teamList"), d = 0, h = 0, html = ""; 
    if (!team.length) { c.innerHTML = "<div style='padding:10px;text-align:center;color:#888;'>Пусто</div>"; 
        document.getElementById("totalDamage").innerText = 0; 
        document.getElementById("totalHpBonus").innerText = 0; 
        window.teamDamage = 0; window.teamHpBonus = 0; 
        if (typeof renderTeamPresets === 'function') renderTeamPresets();
        return; 
    } 
    team.forEach((idx, s) => {
        let cd = myCards[idx];
        if (!cd) return;
        try {
        if (typeof window.MBEnsureFiniteCardStats === "function") window.MBEnsureFiniteCardStats(cd); 
        let isMain = (s === mainCardIndex);
        let isSeven = cd.name === "Семёрка"; 
        let cvMult = isSeven && hasCompoundV[cd.name] ? 3 : (hasCompoundV[cd.name] ? 1.2 : 1); 
        let cvHpMult = isSeven && hasCompoundV[cd.name] ? 3 : (hasCompoundV[cd.name] ? 1.3 : 1); 
        let skFinger = hasSukunaFingers && sukunaTarget && sukunaExpireTime > Date.now() && cd.name === sukunaTarget; 
        let dmgMult = 1; 
        const winsForScale = (cd.name === "Космический Гароу" && typeof cosmicGarouRetainedWins !== "undefined") ? totalWins + cosmicGarouRetainedWins : totalWins;
        const growthBonusFor = (growth) => typeof window.MBGetDiminishingGrowthBonus === "function"
            ? window.MBGetDiminishingGrowthBonus(growth, winsForScale) : winsForScale * growth;
        if (cd.ability?.type === 'scaleWithWins' && (typeof hasMasteryAbility === 'function' ? hasMasteryAbility(cd) : true)) dmgMult *= (1 + growthBonusFor(cd.ability.value)); 
        if (cd.statusAbility?.type === 'scaleWithWins' && (typeof hasMasteryStatus === 'function' ? hasMasteryStatus(cd) : true)) dmgMult *= (1 + growthBonusFor(cd.statusAbility.value)); 
        let masteryMult = cd.gurrenCard === true ? 1 : (typeof getMasteryMult === 'function' ? getMasteryMult(cd) : 1);
        let cDmg = Math.floor(Number(cd.damage) * dmgMult * cvMult * (skFinger ? 1.5 : 1) * masteryMult);
        // Keep fractional HP internally so small per-win growth is not discarded per card.
        let cHp = Number(cd.hp) * cvHpMult * (skFinger ? 1.4 : 1) * masteryMult;
        if (!Number.isFinite(cDmg)) cDmg = 0;
        if (!Number.isFinite(cHp)) cHp = 0; 
        let cSpd = cd.speed || 0.5;
        if (cd.ability?.type === 'copyEnemyChance' && currentEnemy && Math.random() < cd.ability.chance && (typeof hasMasteryAbility === 'function' ? hasMasteryAbility(cd) : true)) { 
            cDmg = currentEnemy.damage; cHp = currentEnemy.hp; 
        } 
        let displayedDmg = mbRoundDisplayedCardStat(cDmg, cd.rarity);
        let displayedHp = mbRoundDisplayedCardStat(cHp, cd.rarity);
        d += cDmg; h += cHp; 
        let superInfo = '';
        if (cd.superAbility && (cd.gurrenCard === true || (typeof hasMasterySuper === 'function' ? hasMasterySuper(cd) : true))) {
            superInfo = '<div style="font-size:10px;color:#ffd700;margin-top:2px;font-weight:bold;">' + cd.superAbility.name + '</div>';
        }
        let sukunaTag = skFinger ? ' <span style="color:#ff4444;font-size:10px;">🗿</span>' : '';
        let lvl = cd.mastery || 1;
        let mStars = "";
        for (let i = 1; i <= 7; i++) mStars += (i <= lvl ? "★" : "☆");
        let masteryTeam = cd.gurrenCard === true
            ? (function () {
                let unlocked = Math.max(1, Math.min(8, Number(cd.gurrenUnlockedLevel) || 1));
                if (unlocked < 4) {
                    let stars = '';
                    for (let step = 1; step <= 7; step++) stars += step <= unlocked ? '★' : '☆';
                    let color = unlocked >= 3 ? '#9b59b6' : unlocked === 2 ? '#3498db' : '#95a5a6';
                    return '<div style="font-size:9px;color:' + color + ';font-weight:bold;margin-top:2px;">' + stars + '</div>';
                }
                return '<div style="font-size:9px;color:#9fdcff;font-weight:900;margin-top:2px;">🌀 РАЗВИТИЕ ' + unlocked + '/8</div>';
            })()
            : '<div style="font-size:9px;color:' + (lvl >= 7 ? "#ff00ff" : lvl >= 6 ? "#ff8800" : lvl >= 5 ? "#ffd700" : lvl >= 4 ? "#e056fd" : lvl >= 3 ? "#9b59b6" : lvl >= 2 ? "#3498db" : "#95a5a6") + ';font-weight:bold;margin-top:2px;">' + mStars + '</div>';
        let expTeam = '';
        if (cd.gurrenCard === true && Number(cd.gurrenUnlockedLevel || 1) < 8) {
            let nextCost = typeof window.getGurrenNextCost === 'function' ? window.getGurrenNextCost(cd) : null;
            let expNeeded = nextCost ? nextCost.exp : 0;
            let currentExp = cd.masteryExp || 0;
            let expPct = expNeeded > 0 ? Math.min(100, (currentExp / expNeeded) * 100) : 0;
            if (expNeeded > 0) expTeam = '<div style="margin-top:3px;"><div style="font-size:8px;color:#00d4ff;font-weight:bold;">📊 ' + Math.floor(currentExp) + '/' + expNeeded + '</div><div style="background:rgba(0,0,0,0.5);border-radius:4px;height:3px;margin-top:1px;overflow:hidden;"><div style="width:' + expPct + '%;height:100%;background:linear-gradient(90deg, #00d4ff, #0099ff);"></div></div></div>';
        } else if (cd.gurrenCard !== true && lvl < 7 && typeof getMasteryExpNeeded === 'function') {
            let expNeeded = getMasteryExpNeeded(cd, lvl + 1);
            let currentExp = cd.masteryExp || 0;
            let expPct = Math.min(100, (currentExp / expNeeded) * 100);
            expTeam = '<div style="margin-top:3px;"><div style="font-size:8px;color:#00d4ff;font-weight:bold;">📊 ' + Math.floor(currentExp) + '/' + expNeeded + '</div><div style="background:rgba(0,0,0,0.5);border-radius:4px;height:3px;margin-top:1px;overflow:hidden;"><div style="width:' + expPct + '%;height:100%;background:linear-gradient(90deg, #00d4ff, #0099ff);"></div></div></div>';
        }
        html += '<div class="mb-team-member-row mb-team-member-row-main" style="border-color:' + (isMain ? '#f5af19' : (skFinger ? '#ff4444' : 'rgba(255,255,255,0.08)')) + ';' + (isMain ? 'box-shadow:0 0 12px rgba(245,175,25,0.4);' : (skFinger ? 'box-shadow:0 0 12px rgba(255,68,68,0.3);' : '')) + '">' +
            '<div class="mb-team-member-info">' +
                '<div class="mb-team-member-primary">' +
                    '<span class="mb-team-member-name">' + (isMain ? '👑 ' : '') + escapeHtml(cd.name) + sukunaTag + '</span>' +
                    '<span class="mb-team-member-stats">💪' + displayedDmg + ' ❤️' + displayedHp + ' ⚡' + cSpd.toFixed(1) + '</span>' +
                '</div>' +
                superInfo +
                masteryTeam +
                expTeam +
            '</div>' +
            '<div class="mb-team-member-actions">' +
                (isMain ? '<span class="mb-team-main-label">ГЛАВНЫЙ</span>' : '<button type="button" class="btn mb-team-set-main" title="Сделать главной картой" aria-label="Сделать главной картой" onclick="event.stopPropagation();setMainCard(' + s + ')">👑</button>') +
                '<button type="button" class="btn mb-team-remove" title="Убрать из отряда" aria-label="Убрать из отряда" onclick="event.stopPropagation();team.splice(' + s + ',1);normalizeMainCard();renderAll();updatePlayerStats();">✕</button>' +
            '</div>' +
        '</div>';
        } catch (cardRenderError) {
            console.error("[MB team] Ошибка отрисовки участника #" + idx + ":", cardRenderError);
        }
    });
    c.innerHTML = html; 
    if (!Number.isFinite(d)) d = 0;
    if (!Number.isFinite(h)) h = 0;
    document.getElementById("totalDamage").innerText = d;
    document.getElementById("totalHpBonus").innerText = Math.floor(h);
    window.teamDamage = d; window.teamHpBonus = h; 
    
    if (team.length > 0 && mainCardIndex >= 0 && mainCardIndex < team.length) {
        let mainCard = myCards[team[mainCardIndex]];
        if (mainCard) {
            let mainSpeed = mainCard.speed || 0.5;
            let speedDiv = document.getElementById("mainCardSpeedDisplay");
            if (!speedDiv) {
                speedDiv = document.createElement("div");
                speedDiv.id = "mainCardSpeedDisplay";
                speedDiv.style.cssText = "margin-top:8px;padding:8px 12px;background:rgba(245,175,25,0.15);border:1px solid rgba(245,175,25,0.3);border-radius:10px;font-size:12px;font-weight:bold;text-align:center;";
                c.appendChild(speedDiv);
            }
            speedDiv.innerHTML = '👑 Главный: <span style="color:#f5af19;">' + escapeHtml(mainCard.name) + '</span> | ⚡ Скорость на арене: <span style="color:#f5af19;">' + mainSpeed.toFixed(1) + '</span>';
        }
    }
    if (typeof renderTeamPresets === 'function') renderTeamPresets();
}

function renderTeamPresets() {
    let c = document.getElementById("teamPresetsList");
    if (!c) return;
    if (typeof teamPresets === 'undefined') { c.innerHTML = ''; return; }
    let html = '';
    for (let i = 0; i < 5; i++) {
        let p = teamPresets[i];
        if (!p) continue;
        let isEmpty = !p.team || p.team.length === 0;
        html += '<div style="display:flex;justify-content:space-between;align-items:center;padding:7px 10px;background:rgba(0,0,0,0.4);border-radius:10px;margin-bottom:5px;gap:6px;flex-wrap:wrap;border:1px solid rgba(255,255,255,0.05);">';
        html += '<div style="flex:1;min-width:100px;cursor:pointer;" onclick="renameTeamPreset(' + i + ')" title="Переименовать">';
        html += '<div style="font-weight:800;font-size:12px;">' + (isEmpty ? '⬜' : '✅') + ' ' + escapeHtml(p.name) + '</div>';
        html += '<div style="font-size:10px;color:#aaa;">' + (isEmpty ? 'Пусто' : p.team.length + ' карт') + '</div>';
        html += '</div>';
        html += '<div style="display:flex;gap:4px;">';
        html += '<button class="btn" style="padding:4px 9px;font-size:11px;background:#2ecc71;color:#fff;border:none;" onclick="saveTeamPreset(' + i + ')" title="Сохранить">💾</button>';
        html += '<button class="btn" style="padding:4px 9px;font-size:11px;background:#3498db;color:#fff;border:none;" onclick="loadTeamPreset(' + i + ')" ' + (isEmpty ? 'disabled style="opacity:0.4;"' : '') + ' title="Загрузить">📥</button>';
        html += '<button class="btn" style="padding:4px 9px;font-size:11px;background:#e74c3c;color:#fff;border:none;" onclick="deleteTeamPreset(' + i + ')" ' + (isEmpty ? 'disabled style="opacity:0.4;"' : '') + ' title="Удалить">🗑️</button>';
        html += '</div>';
        html += '</div>';
    }
    c.innerHTML = html;
}
window.renderTeamPresets = renderTeamPresets;

function renderAfkTeamPresets() {
    const container = document.getElementById("afkTeamPresetsList");
    if (!container) return;
    const presets = (typeof afkTeamPresets !== 'undefined' && Array.isArray(afkTeamPresets)) ? afkTeamPresets : [];
    let html = '';
    for (let i = 0; i < 5; i++) {
        const preset = presets[i] || { name: "АФК " + (i + 1), team: [] };
        const isEmpty = !Array.isArray(preset.team) || preset.team.length === 0;
        html += '<div style="display:flex;justify-content:space-between;align-items:center;padding:7px 10px;background:rgba(0,0,0,0.4);border-radius:10px;margin-bottom:5px;gap:6px;flex-wrap:wrap;border:1px solid rgba(255,255,255,0.05);">';
        html += '<div style="flex:1;min-width:90px;cursor:pointer;" onclick="renameAfkTeamPreset(' + i + ')" title="Переименовать">';
        html += '<div style="font-weight:800;font-size:12px;">' + (isEmpty ? '⬜' : '✅') + ' ' + escapeHtml(preset.name || ("АФК " + (i + 1))) + '</div>';
        html += '<div style="font-size:10px;color:#aaa;">' + (isEmpty ? 'Пусто' : preset.team.length + ' карт') + '</div>';
        html += '</div><div style="display:flex;gap:4px;">';
        html += '<button class="btn" style="padding:4px 9px;font-size:11px;background:#2ecc71;color:#fff;border:none;" onclick="saveAfkTeamPreset(' + i + ')" title="Сохранить текущую АФК-команду">💾</button>';
        html += '<button class="btn" style="padding:4px 9px;font-size:11px;background:#3498db;color:#fff;border:none;' + (isEmpty ? 'opacity:.4;' : '') + '" onclick="loadAfkTeamPreset(' + i + ')" ' + (isEmpty ? 'disabled' : '') + ' title="Загрузить">📥</button>';
        html += '<button class="btn" style="padding:4px 9px;font-size:11px;background:#e74c3c;color:#fff;border:none;' + (isEmpty ? 'opacity:.4;' : '') + '" onclick="deleteAfkTeamPreset(' + i + ')" ' + (isEmpty ? 'disabled' : '') + ' title="Удалить">🗑️</button>';
        html += '</div></div>';
    }
    container.innerHTML = html;
}
window.renderAfkTeamPresets = renderAfkTeamPresets;

function renderAfkTeam() { 
    let c = document.getElementById("afkTeamList"), d = 0, h = 0, html = ""; 
    if (!afkTeam.length) {
        c.innerHTML = "<div style='padding:10px;text-align:center;color:#888;'>Пусто</div>";
        let dmgEl = document.getElementById("afkTotalDamage");
        let hpEl = document.getElementById("afkTotalHpBonus");
        if (dmgEl) dmgEl.innerText = 0;
        if (hpEl) hpEl.innerText = 0;
        window.afkTeamDamage = 0; window.afkTeamHpBonus = 0;
        if (typeof renderAfkTeamPresets === 'function') renderAfkTeamPresets();
        return;
    } 
    afkTeam.forEach((idx, s) => {
        let cd = myCards[idx];
        if (!cd) return;
        try {
        if (typeof window.MBEnsureFiniteCardStats === "function") window.MBEnsureFiniteCardStats(cd); 
        let isSeven = cd.name === "Семёрка"; 
        let cvMult = isSeven && hasCompoundV[cd.name] ? 3 : (hasCompoundV[cd.name] ? 1.2 : 1); 
        let cvHpMult = isSeven && hasCompoundV[cd.name] ? 3 : (hasCompoundV[cd.name] ? 1.3 : 1); 
        let skFinger = hasSukunaFingers && sukunaTarget && sukunaExpireTime > Date.now() && cd.name === sukunaTarget; 
        let dmgMult = 1; 
        if (typeof afkFarmUpgradeLevel !== 'undefined' && afkFarmUpgradeLevel >= 3) {
            const winsForScale = (cd.name === "Космический Гароу" && typeof cosmicGarouRetainedWins !== "undefined") ? totalWins + cosmicGarouRetainedWins : totalWins;
            const growthBonusFor = (growth) => typeof window.MBGetDiminishingGrowthBonus === "function"
                ? window.MBGetDiminishingGrowthBonus(growth, winsForScale) : winsForScale * growth;
            if (cd.ability?.type === 'scaleWithWins' && (typeof hasMasteryAbility === 'function' ? hasMasteryAbility(cd) : true)) dmgMult *= (1 + growthBonusFor(cd.ability.value));
            if (cd.statusAbility?.type === 'scaleWithWins' && (typeof hasMasteryStatus === 'function' ? hasMasteryStatus(cd) : true)) dmgMult *= (1 + growthBonusFor(cd.statusAbility.value));
        } 
        let masteryMult = cd.gurrenCard === true ? 1 : (typeof getMasteryMult === 'function' ? getMasteryMult(cd) : 1); 
        let cDmg = Math.floor(Number(cd.damage) * dmgMult * cvMult * (skFinger ? 1.5 : 1) * masteryMult);
        let cHp = Math.floor(Number(cd.hp) * cvHpMult * (skFinger ? 1.4 : 1) * masteryMult);
        if (!Number.isFinite(cDmg)) cDmg = 0;
        if (!Number.isFinite(cHp)) cHp = 0;
        d += cDmg; h += cHp; 
        const afkPowerMultiplier = typeof getAfkTeamPowerMultiplier === 'function' ? getAfkTeamPowerMultiplier() : (typeof afkFarmUpgradeLevel !== 'undefined' && afkFarmUpgradeLevel >= 5 ? 1 : 0.8);
        let displayedAfkDmg = mbRoundDisplayedCardStat(Math.floor(cDmg * afkPowerMultiplier), cd.rarity);
        let displayedAfkHp = mbRoundDisplayedCardStat(Math.floor(cHp * afkPowerMultiplier), cd.rarity);
        html += '<div class="mb-team-member-row mb-team-member-row-afk" style="border-color:' + (skFinger ? 'rgba(255,68,68,0.45)' : 'rgba(255,255,255,0.08)') + ';">' +
            '<div class="mb-team-member-info">' +
                '<div class="mb-team-member-primary">' +
                    '<span class="mb-team-member-name">' + escapeHtml(cd.name) + (skFinger ? ' 🗿' : '') + '</span>' +
                    '<span class="mb-team-member-stats">💪' + displayedAfkDmg + ' ❤️' + displayedAfkHp + '</span>' +
                '</div>' +
            '</div>' +
            '<div class="mb-team-member-actions">' +
                '<button type="button" class="btn mb-team-remove" title="Убрать из АФК-отряда" aria-label="Убрать из АФК-отряда" onclick="afkTeam.splice(' + s + ',1);renderAll();">✕</button>' +
            '</div>' +
        '</div>';
        } catch (cardRenderError) {
            console.error("[MB AFK team] Ошибка отрисовки участника #" + idx + ":", cardRenderError);
        }
    });
    c.innerHTML = html;
    if (!Number.isFinite(d)) d = 0;
    if (!Number.isFinite(h)) h = 0;
    const afkPowerMultiplier = typeof getAfkTeamPowerMultiplier === "function" ? getAfkTeamPowerMultiplier() : (typeof afkFarmUpgradeLevel !== "undefined" && afkFarmUpgradeLevel >= 5 ? 1 : 0.8);
    document.getElementById("afkTotalDamage").innerText = Math.floor(d * afkPowerMultiplier);
    document.getElementById("afkTotalHpBonus").innerText = Math.floor(h * afkPowerMultiplier);
    window.afkTeamDamage = Math.floor(d * afkPowerMultiplier);
    window.afkTeamHpBonus = Math.floor(h * afkPowerMultiplier);
    if (typeof renderAfkTeamPresets === 'function') renderAfkTeamPresets();
}

function renderEnemy() { 
    if (!currentEnemy) generateEnemy(); 
    let p = (currentEnemy.hp / currentEnemy.maxHp) * 100; 
    let rew = currentEnemy.isBoss ? Math.floor(wave / 2 * getStarMult()) : Math.floor(wave / 3 * getStarMult()); 
    document.getElementById("enemyContainer").innerHTML = '<div style="font-size:22px;font-weight:900;margin-bottom:8px;">' + currentEnemy.name + '</div><div style="font-size:14px;margin-bottom:5px;">❤️ ' + Math.floor(currentEnemy.hp) + ' / ' + currentEnemy.maxHp + '</div><div style="background:rgba(0,0,0,0.5);border-radius:10px;margin-bottom:8px;"><div style="width:' + p + '%;background:linear-gradient(90deg, #e74c3c, #f5af19);height:12px;border-radius:10px;"></div></div><div style="font-size:14px;color:#aaa;">⚔️ Урон: ' + currentEnemy.damage + '</div>'; 
    document.getElementById("waveNumber").innerText = wave; 
    document.getElementById("rewardPreview").innerText = rew; 
    // Кнопка spareBtn удалена из HTML; если её вернут позже, обновляем только существующий элемент.
    const spareBtn = document.getElementById("spareBtn");
    if (spareBtn) {
        spareBtn.style.display = currentEnemy.isBoss &&
            currentEnemy.hp <= currentEnemy.maxHp * 0.3 && currentEnemy.hp > 0
            ? "block"
            : "none";
    } 
    if (currentDialog && wave === 10000 && currentEnemy.hp <= currentEnemy.maxHp * 0.5 && currentEnemy.hp > 0) { 
        renderDialog(); 
    } 
    document.getElementById("worldIndicator").innerHTML = '🌍 Мир: <span style="color:' + getCurrentWorld().color + ';">' + getCurrentWorld().name + '</span> <span title="Музыка всегда включена" style="display:inline-block;margin-left:8px;color:#f5af19;font-weight:900;">🎵</span>'; 
}

function renderDialog() { 
    if (!currentDialog || !Array.isArray(currentDialog)) return; 
    let html = '<div class="dialog-box"><b>' + currentEnemy.name + ':</b> «' + bossTemplates[10000].dialogue + '»</div>'; 
    html += '<div style="margin-top:10px;font-weight:800;">Ответить:</div>'; 
    currentDialog.forEach((d, i) => { html += '<div class="dialog-option" onclick="selectDialog(' + i + ')">' + d.text + '</div>'; }); 
    document.getElementById("dialogBox").innerHTML = html; 
    document.getElementById("dialogBox").style.display = "block"; 
}

function selectDialog(index) { 
    if (!currentDialog || !currentDialog[index]) return; 
    let d = currentDialog[index]; 
    let html = '<div class="dialog-box"><b>Вы:</b> «' + d.text + '»</div>'; 
    html += '<div class="dialog-box"><b>' + currentEnemy.name + ':</b> «' + d.response + '» ' + d.mood + '</div>'; 
    document.getElementById("dialogBox").innerHTML = html; 
    currentDialog = null; 
}

// ============================================================
// ★★★ ОБНОВЛЁННЫЙ updateStatusDisplay — ОЖИРЕНИЕ ТОЛЬКО ПРИ КРИТИЧНОМ ★★★
// ============================================================
function updateStatusDisplay() { 
    let html = ''; 
    
    // Вражеские статусы
    if (enemyStatuses.fireTicks > 0) html += '<span class="status-effect">🔥 Горит (' +
        (enemyStatuses.fireCharges > 0 ? enemyStatuses.fireCharges + ' зар. · ' : '') +
        enemyStatuses.fireTicks + 'с)</span>'; 
    if (enemyStatuses.poisonDamage > 0) html += '<span class="status-effect">🌀 Яд: ' + enemyStatuses.poisonDamage + '</span>'; 
    if (enemyStatuses.bleedMult > 1.0) html += '<span class="status-effect">🩸 Кровотечение: x' + enemyStatuses.bleedMult.toFixed(2) + '</span>'; 
    if (enemyStatuses.freezeStacks > 0) html += '<span class="status-effect">❄️ Обледенение: +' + enemyStatuses.freezeStacks + '</span>'; 
    if (enemyStatuses.shockChance > 0) html += '<span class="status-effect">⚡ Шок: ' + Math.floor(enemyStatuses.shockChance * 100) + '%</span>'; 
    if (enemyStatuses.blindStacks > 0) html += '<span class="status-effect">🕶️ Ослепление: +' + enemyStatuses.blindStacks + '</span>'; 
    
    // Комбо
    html += ' <span class="status-effect" style="background:#ff4400;color:#fff;">⚡Комбо: x' + comboMultiplier + '</span>'; 
    
    // ★★★ ГОЛОД ★★★
    if (typeof hunger !== 'undefined' && hunger > 0) {
        let hColor = hunger < 30 ? "#2ecc71" : hunger < 60 ? "#f5af19" : hunger < 85 ? "#e67e22" : "#e74c3c";
        html += ' <span class="status-effect" style="color:' + hColor + ';">🍽️ Голод: ' + Math.floor(hunger) + '%</span>';
    }
    
    // Ожирение отображается сразу, а пороги показывают реальный штраф к скорости.
    if (typeof obesityPoints !== 'undefined' && obesityPoints > 0) {
        let obStage = (typeof getObesityStageName === 'function') ? getObesityStageName() : null;
        let obMult = (typeof getObesitySpeedMult === 'function') ? getObesitySpeedMult() : 1;
        let speedPenalty = Math.round((1 - obMult) * 100);
        let obName = obStage || "Набор веса";
        let obDetail = speedPenalty > 0 ? " · скорость -" + speedPenalty + "%" : " · без штрафа скорости";
        let obColor = speedPenalty >= 40 ? "#e74c3c" : speedPenalty > 0 ? "#e67e22" : "#d6a85a";
        html += ' <span class="status-effect" style="color:' + obColor + ';border-color:' + obColor + ';font-weight:bold;">🍔 ' + obName + ' (' + obesityPoints + '/60)' + obDetail + '</span>';
    }

    // ★★★ ОТРАВЛЕНИЕ ★★★
    if (typeof poisonTimer !== 'undefined' && poisonTimer > 0) {
        html += ' <span class="status-effect" style="color:#aa00aa;">☠️ Отравление: ' + Math.floor(poisonTimer) + 'с</span>';
    }
    
    // Активный эффект перца с таймером.
    if (typeof activeBuffs !== 'undefined' && activeBuffs["pepperSpeed"] > Date.now()) {
        let remain = Math.ceil((activeBuffs["pepperSpeed"] - Date.now()) / 1000);
        html += ' <span class="status-effect" style="color:#ff4400;">🌶️ Скорость +30% (' + remain + 'с)</span>';
    }
    if (typeof honeyHealSecondsRemaining !== "undefined" && honeyHealSecondsRemaining > 0) {
        html += ' <span class="status-effect" style="color:#f5af19;">🍯 Лечение: ' + Math.ceil(honeyHealSecondsRemaining) + 'с</span>';
    }
    
    // ★★★ ЗВЁЗДЫ x2 (бонус новичка) ★★★
    if (typeof activeBuffs !== 'undefined' && activeBuffs["doubleStars"] && activeBuffs["doubleStars"] > Date.now()) {
        let remain = Math.ceil((activeBuffs["doubleStars"] - Date.now()) / 1000);
        let mins = Math.floor(remain / 60);
        let secs = remain % 60;
        html += ' <span class="status-effect" style="color:#ffd700;">🌟 x2 ⭐ (' + mins + ':' + String(secs).padStart(2, '0') + ')</span>';
    }

    // ⚔️ Новичок: удвоенный урон в течение первых 20 минут новой игры.
    if (typeof newcomerDamageBonusEnd === 'number' && newcomerDamageBonusEnd > Date.now()) {
        let remain = Math.ceil((newcomerDamageBonusEnd - Date.now()) / 1000);
        let mins = Math.floor(remain / 60);
        let secs = remain % 60;
        html += ' <span class="status-effect" style="color:#ff9d45;border-color:#ff9d45;font-weight:bold;">⚔️ Урон x2 (' + mins + ':' + String(secs).padStart(2, '0') + ')</span>';
    }
    
    let el = document.getElementById("statusEffects");
    if (el) el.innerHTML = html;
}

function updateEnemyStatusDisplay() {
    let html = '';
    if (enemyStatuses.freezeStacks > 0) html += '<span class="status-effect">❄️ Обледенение: +' + enemyStatuses.freezeStacks + '</span>';
    if (Number(enemyStatuses.iceCharges) > 0) html += '<span class="status-effect" style="color:#00d4ff;">🧊 Ледяной щит: ' + enemyStatuses.iceCharges + ' атак</span>';
    if (enemyStatuses.bleedMult > 1.0) html += '<span class="status-effect">🩸 Усиление врага: x' + enemyStatuses.bleedMult.toFixed(1) + '</span>';
    if (enemyStatuses.shockChance > 0) html += '<span class="status-effect">⚡ Шок врага: ' + Math.floor(enemyStatuses.shockChance * 100) + '%</span>';
    let enemyStatusEl = document.getElementById("enemyStatusEffects");
    if (enemyStatusEl) enemyStatusEl.innerHTML = html;
}

function renderDefeatHistory() { 
    document.getElementById("fightHistory").innerHTML = defeatHistory.length ? defeatHistory.map(h => '<div style="padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.05);">💀 Волна ' + h.wave + ' <span style="color:#aaa;">| HP ' + h.hp + '</span></div>').join('') : "Нет поражений"; 
}

function renderAchievements() { 
    let c = document.getElementById("achievementsList"), l = []; 
    if (achievements.win10) l.push("10🏆"); 
    if (achievements.win50) l.push("50🏆"); 
    if (achievements.win100) l.push("100🏆"); 
    if (achievements.win500) l.push("500🏆"); 
    if (achievements.legendaryTeam) l.push("Легенды"); 
    if (achievements.secretTeam) l.push("Секреты"); 
    if (achievements.level20) l.push("20ур"); 
    if (achievements.level50) l.push("50ур"); 
    c.innerHTML = l.length ? l.map(a => '<span class="rarity-tag" style="background:#f5af19;color:#1a1a2e;box-shadow:none;">' + a + '</span>').join('') : "Нет"; 
}

function renderChallenges() {
    var container = document.getElementById("challengeList");
    if (!container) return;
    if (!Array.isArray(challenges) || !challenges.length) {
        container.innerHTML = '<div style="padding:18px;text-align:center;color:#aab;">Новые испытания готовятся…</div>';
        return;
    }
    function esc(value) {
        return String(value == null ? "" : value).replace(/&/g,"&amp;").replace(/</g,"&lt;")
            .replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
    }
    function number(value) { return Math.max(0,Math.floor(Number(value)||0)).toLocaleString("ru-RU"); }
    function rewardMarkup(ch) {
        var r = ch.rewards && typeof ch.rewards === "object" ? ch.rewards : {stars:Number(ch.reward)||0};
        var stars = Math.min(50000, Math.floor((Number(r.stars)||0) * (typeof getStarMult === "function" ? Math.max(1,Number(getStarMult())||1) : 1)));
        var tags = [];
        if (stars > 0) tags.push('<span class="mb-challenge-reward">⭐ ' + number(stars) + '</span>');
        if (r.freeSpins > 0) tags.push('<span class="mb-challenge-reward">🎰 ×' + number(r.freeSpins) + '</span>');
        if (r.legendaryTokens > 0) tags.push('<span class="mb-challenge-reward">🟡 Легенд. ×' + number(r.legendaryTokens) + '</span>');
        if (r.secretTokens > 0) tags.push('<span class="mb-challenge-reward">🟣 Секрет. ×' + number(r.secretTokens) + '</span>');
        if (r.starTokens > 0) tags.push('<span class="mb-challenge-reward">🌟 Звёздн. ×' + number(r.starTokens) + '</span>');
        if (r.powerPoints > 0) tags.push('<span class="mb-challenge-reward">⚡ ' + number(r.powerPoints) + ' силы</span>');
        if (r.exp > 0) tags.push('<span class="mb-challenge-reward">✨ ' + number(r.exp) + ' опыта</span>');
        if (r.passExp > 0) tags.push('<span class="mb-challenge-reward">🎫 ' + number(r.passExp) + ' опыта пасса</span>');
        if (r.mainCardExp > 0) tags.push('<span class="mb-challenge-reward">👑 ' + number(r.mainCardExp) + ' опыта главной карты</span>');
        return tags.join("");
    }
    var completedCount = challenges.filter(function(ch){return ch && ch.completed;}).length;
    var remaining = Math.max(0,12*60*60*1000-(Date.now()-Number(lastChallengeReset||Date.now())));
    var remainingText = Math.floor(remaining/3600000) + " ч " + Math.floor((remaining%3600000)/60000) + " мин";
    container.innerHTML =
        '<div class="mb-challenge-board-head"><div><strong>⚔️ ИСПЫТАНИЯ КАЖДЫЕ 12 ЧАСОВ</strong><small>Три контракта на цикл. Обновляются каждые 12 часов, награда выдаётся сразу.</small></div><span>' +
            completedCount + '/' + challenges.length + ' ГОТОВО</span></div>' +
        challenges.map(function(ch){
            var target = Math.max(1,Number(ch.target)||1);
            var progress = Math.min(target,Math.max(0,Number(ch.progress)||0));
            var percent = Math.max(0,Math.min(100,progress/target*100));
            var done = ch.completed === true || ch.rewardClaimed === true;
            var tier = ch.tier || "common";
            var tierLabel = tier === "legendary" ? "ЛЕГЕНДАРНОЕ" : tier === "epic" ? "ЭПИЧЕСКОЕ" : tier === "rare" ? "РЕДКОЕ" : "КОНТРАКТ";
            return '<article class="challenge-item mb-challenge ' + (done ? 'is-completed' : '') + '">' +
                '<div class="mb-challenge-main">' +
                    '<div class="mb-challenge-title-row"><span class="mb-challenge-icon">' + esc(ch.icon || "🎯") + '</span><strong>' + esc(ch.name) + '</strong><span class="mb-challenge-tier tier-' + esc(tier) + '">' + tierLabel + '</span></div>' +
                    '<div class="mb-challenge-description">' + esc(ch.description || "Выполни цель и забери награду.") + '</div>' +
                    '<div class="mb-challenge-progress-row"><span>' + number(progress) + ' / ' + number(target) + '</span><b>' + Math.floor(percent) + '%</b></div>' +
                    '<div class="mb-challenge-progress-track"><div class="mb-challenge-progress-fill" style="width:' + percent + '%"></div></div>' +
                    '<div class="mb-challenge-rewards-row"><small>НАГРАДА</small>' + rewardMarkup(ch) + '</div>' +
                '</div>' +
                '<div class="mb-challenge-status">' + (done ? '✅' : '⏳') + '</div>' +
            '</article>';
        }).join("") +
        '<div class="mb-challenge-reset-note">⏱ Следующее обновление через ' + remainingText + '</div>';
}

// ============================================================
// ТАЙНИК
// ============================================================
const TREASURE_POOL = [
    { id: "apple", name: "🍏 Яблоко", cost: 200, desc: "+5% HP, -10% голода, -1 ожирение", rarity: "common", weight: 15 },
    { id: "orange", name: "🍊 Апельсин", cost: 350, desc: "+8% HP, -15% голода, -1 ожирение", rarity: "common", weight: 12 },
    { id: "banana", name: "🍌 Банан", cost: 500, desc: "+10% HP, -20% голода, -2 ожирение", rarity: "common", weight: 10 },
    { id: "cherry", name: "🍒 Вишня", cost: 800, desc: "+7% HP, -12% голода, -3 ожирение", rarity: "rare", weight: 8 },
    { id: "lemon", name: "🍋 Лимон", cost: 1200, desc: "+3% HP, -5% голода, -8 ожирение, +6 антидот", rarity: "rare", weight: 6 },
    { id: "grapes", name: "🍇 Виноград", cost: 1500, desc: "+15% HP, -35% голода, -4 ожирение", rarity: "rare", weight: 5 },
    { id: "watermelon", name: "🍉 Арбуз", cost: 2500, desc: "+20% HP, -50% голода, -6 ожирение", rarity: "epic", weight: 4 },
    { id: "mango", name: "🥭 Манго", cost: 3500, desc: "+18% HP, -45% голода, -7 ожирение", rarity: "epic", weight: 3 },
    { id: "pineapple", name: "🍍 Ананас", cost: 5000, desc: "+25% HP, -60% голода, -10 ожирение", rarity: "legendary", weight: 2 },
    { id: "bread", name: "🍞 Хлеб", cost: 250, desc: "-40% голода, +1 ожирение", rarity: "common", weight: 10 },
    { id: "mushroom", name: "🍄 Гриб", cost: 300, desc: "+12% HP и случайный эффект: антидот или лёгкий яд", rarity: "common", weight: 10 },
    { id: "pepper", name: "🌶️ Перец", cost: 400, desc: "Скорость сердечка +30% на 30 секунд", rarity: "common", weight: 8 },
    { id: "ice", name: "🧊 Лёд", cost: 600, desc: "Отменяет 5 следующих ответных атак врага", rarity: "rare", weight: 6 },
    { id: "antidote_potion", name: "🧪 Мини-зелье", cost: 700, desc: "Мгновенно снять отравление", rarity: "rare", weight: 5 },
    { id: "honey", name: "🍯 Мёд", cost: 800, desc: "Лечение +3% максимального HP в секунду, 10 секунд", rarity: "rare", weight: 5 }
];

window._treasureItems = window._treasureItems || [];

function getRandomTreasureItem() {
    let total = TREASURE_POOL.reduce((sum, it) => sum + it.weight, 0);
    let r = Math.random() * total;
    let acc = 0;
    for (let it of TREASURE_POOL) {
        acc += it.weight;
        if (r <= acc) return { ...it, uid: Date.now() + Math.random() };
    }
    return { ...TREASURE_POOL[0], uid: Date.now() + Math.random() };
}

function getTreasureItems() {
    if (!window._treasureItems || window._treasureItems.length !== 3) {
        window._treasureItems = [getRandomTreasureItem(), getRandomTreasureItem(), getRandomTreasureItem()];
    }
    return window._treasureItems;
}

function rerollTreasureItems() {
    let cost = 500;
    if (mode !== "moder" && points < cost) { if (typeof showFloatingText === 'function') showFloatingText("Нужно " + cost + "⭐!", "#ff3333"); return; }
    const currentItems = getTreasureItems();
    if (typeof window.MBConfirmProtectedShopRefresh === "function" &&
        !window.MBConfirmProtectedShopRefresh(currentItems, "тайной лавки")) {
        renderShop();
        return;
    }
    if (mode !== "moder") points -= cost;
    window._treasureItems = [getRandomTreasureItem(), getRandomTreasureItem(), getRandomTreasureItem()];
    if (typeof saveAll === 'function') saveAll();
    if (typeof renderPoints === 'function') renderPoints();
    renderShop();
    if (typeof showFloatingText === 'function') showFloatingText("🔄 Товары обновлены!", "#f5af19");
}

window.buyTreasureItem = function(uid) {
    let items = getTreasureItems();
    let idx = items.findIndex(it => it.uid === uid);
    if (idx === -1) return;
    let item = items[idx];
    if (mode !== "moder" && points < item.cost) { if (typeof showFloatingText === 'function') showFloatingText("Не хватает ⭐!", "#ff3333"); return; }
    if (mode !== "moder") points -= item.cost;
    if (typeof addItem === 'function') addItem(item.id, 1);
    window._treasureItems[idx] = getRandomTreasureItem();
    if (typeof saveAll === 'function') saveAll();
    if (typeof renderPoints === 'function') renderPoints();
    renderShop();
    if (typeof showFloatingText === 'function') showFloatingText("🎁 " + item.name + " куплено!", "#2ecc71");
};

function renderShop() { 
    let subTab = document.getElementById("shopItemsSubTab");
    if (!subTab) return;
    
    let isUnlocked = (typeof getTreasureUnlocked === 'function') && getTreasureUnlocked();
    
    document.querySelectorAll("#treasureBlock, #treasureLockedBlock").forEach(function(el) { el.remove(); });
    
    let children = Array.from(subTab.children);
    for (let child of children) {
        if (child.id === "treasureBlock" || child.id === "treasureLockedBlock") continue;
        if (child.classList && child.classList.contains("card")) {
            child.style.display = isUnlocked ? "" : "none";
        }
    }
    
    if (!isUnlocked) {
        let hasKey = false;
        try { hasKey = (typeof getItemCount === 'function' && getItemCount("key") > 0); } catch(e) {}
        
        let lockHtml = '<div id="treasureLockedBlock" style="margin:20px 0;padding:40px 20px;background:linear-gradient(135deg,rgba(155,89,182,0.25),rgba(75,0,130,0.25));border:3px solid #9b59b6;border-radius:24px;text-align:center;box-shadow:0 0 40px rgba(155,89,182,0.4);">';
        lockHtml += '<div style="font-size:80px;margin-bottom:15px;filter:drop-shadow(0 0 20px #9b59b6);">🔐</div>';
        lockHtml += '<div style="font-weight:900;font-size:22px;color:#e056fd;margin-bottom:10px;text-shadow:0 0 15px rgba(224,86,253,0.6);">ТАЙНИК ЗАКРЫТ</div>';
        lockHtml += '<div style="font-size:14px;color:#bbb;line-height:1.6;margin-bottom:20px;">Все товары в этой вкладке недоступны.<br>Найди <b style="color:#f5af19;">Ключ Живого Камня</b>, чтобы открыть лавку.</div>';
        if (hasKey) {
            lockHtml += '<div style="font-size:13px;color:#f5af19;font-weight:bold;margin-bottom:15px;">🎉 У тебя есть ключ! Используй его:</div>';
            lockHtml += '<button class="btn btn-primary" style="padding:15px 30px;font-size:16px;font-weight:900;background:linear-gradient(135deg,#9b59b6,#e056fd);border:none;" onclick="useKey();renderShop();">🔓 ИСПОЛЬЗОВАТЬ КЛЮЧ</button>';
        } else {
            lockHtml += '<div style="font-size:12px;color:#888;padding:10px;background:rgba(0,0,0,0.3);border-radius:10px;">💡 Победи Живого Камня на 200 волне, чтобы получить ключ</div>';
        }
        lockHtml += '</div>';
        
        subTab.insertAdjacentHTML('afterbegin', lockHtml);
        return;
    }
    
    let treasureItems = getTreasureItems();
    let treasureHtml = '<div id="treasureBlock" style="margin-bottom:15px;padding:15px;background:linear-gradient(135deg,rgba(46,204,113,0.15),rgba(39,174,96,0.1));border:2px solid #2ecc71;border-radius:20px;box-shadow:0 0 20px rgba(46,204,113,0.3);">';
    treasureHtml += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">';
    treasureHtml += '<div style="font-weight:900;font-size:16px;color:#2ecc71;text-shadow:0 0 10px rgba(46,204,113,0.5);">🎁 ТАЙНЫЕ ТОВАРЫ</div>';
    treasureHtml += '<button class="btn" style="padding:6px 14px;font-size:11px;background:rgba(46,204,113,0.3);border:1px solid #2ecc71;color:#2ecc71;font-weight:900;" onclick="rerollTreasureItems()">🔄 Обновить (500⭐)</button>';
    treasureHtml += '</div>';
    treasureHtml += '<div style="font-size:11px;color:#aaa;margin-bottom:10px;text-align:center;">3 уникальных товара • обновляются вручную</div>';
    treasureHtml += '<div style="display:flex;flex-direction:column;gap:8px;">';
    
    let rarityColorsLocal = {
        "common": "#6c757d",
        "rare": "#17a2b8",
        "epic": "#9b59b6",
        "legendary": "#ffd700"
    };
    let rarityNames = {
        "common": "Обычный",
        "rare": "Редкий",
        "epic": "Эпический",
        "legendary": "Легендарный"
    };
    
    treasureItems.forEach(function(it) {
        let canBuy = (mode === "moder") || points >= it.cost;
        let rColor = rarityColorsLocal[it.rarity] || "#6c757d";
        treasureHtml += '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:rgba(0,0,0,0.35);border-radius:12px;border-left:4px solid ' + rColor + ';">';
        treasureHtml += '<div style="flex:1;">';
        treasureHtml += '<div style="font-weight:800;font-size:14px;">' + it.name + '</div>';
        treasureHtml += '<div style="font-size:10px;color:#aaa;margin-top:2px;">' + it.desc + '</div>';
        treasureHtml += '<div style="font-size:9px;color:' + rColor + ';font-weight:bold;margin-top:2px;">' + rarityNames[it.rarity] + '</div>';
        treasureHtml += '</div>';
        treasureHtml += '<div style="display:flex;align-items:center;gap:8px;">';
        treasureHtml += '<span style="color:#f5af19;font-weight:900;font-size:14px;">' + it.cost + '⭐</span>';
        treasureHtml += '<button class="btn btn-primary" style="padding:6px 14px;font-size:12px;font-weight:900;" onclick="buyTreasureItem(' + it.uid + ')" ' + (!canBuy ? 'disabled' : '') + '>Купить</button>';
        treasureHtml += '</div>';
        treasureHtml += '</div>';
    });
    
    treasureHtml += '</div></div>';
    
    subTab.insertAdjacentHTML('afterbegin', treasureHtml);
    
    let c = document.getElementById("shopItems");
    if (!c) return;
    c.innerHTML = shopItems.map(function(it, i) {
        if (!it) return '<div class="shop-item"><div style="color:#888;">Пусто</div></div>';
        if (it.type === "jeppeLetter") {
            return '<div class="shop-item" style="display:flex;align-items:center;gap:12px;padding:12px;border:1px solid rgba(198,180,132,.48);border-left:4px solid #c6b484;border-radius:12px;background:linear-gradient(115deg,rgba(198,180,132,.13),rgba(25,23,20,.78));">' +
                '<div style="flex:0 0 42px;width:42px;height:42px;display:grid;place-items:center;border-radius:10px;background:rgba(198,180,132,.16);font-size:27px;">✉️</div>' +
                '<div style="flex:1;min-width:0;"><strong style="font-size:14px;color:#e8d9b4;">' + escapeHtml(it.name || "Странное письмо от Джеппели") + '</strong>' +
                '<br><small style="color:#bdb5a3;line-height:1.45;">' + escapeHtml(it.desc || "Старое письмо с просьбой о помощи.") + '</small></div>' +
                '<div style="text-align:right;flex:0 0 auto;"><div class="shop-price">20 000⭐</div>' +
                '<button class="btn btn-primary" style="padding:7px 11px;margin-top:4px;" onclick="buyShopItem(' + i + ')">Купить</button></div></div>';
        }
        if (it.type === "buff") {
            const rarityClass = ["common", "epic", "legendary", "secret"].indexOf(it.rarityClass) >= 0 ? it.rarityClass : "common";
            const rarityName = it.rarity || "Зелье";
            const icon = it.icon || "🧪";
            return '<div class="shop-item potion-shop-item potion-rarity-' + rarityClass + '">' +
                '<div class="potion-shop-copy"><span class="potion-shop-icon">' + icon + '</span>' +
                '<div class="potion-shop-details"><div class="potion-shop-title"><strong>' + escapeHtml(it.name || "Зелье") + '</strong>' +
                '<span class="potion-rarity-tag">' + escapeHtml(rarityName) + '</span></div>' +
                (it.desc ? '<small>' + escapeHtml(it.desc) + '</small>' : '') +
                '</div></div><div class="potion-shop-buy"><span class="shop-price">' + Number(it.cost || 0).toLocaleString("ru-RU") + '⭐</span>' +
                '<button class="btn btn-primary" style="padding:6px 12px;" onclick="buyShopItem(' + i + ')">Купить</button></div></div>';
        }
        if (it.type === "compoundV" || it.type === "sukunaFingers") {
            const isSukuna = it.type === "sukunaFingers";
            const accent = isSukuna ? "#ff5b67" : "#b77bff";
            return '<div class="shop-item" style="display:flex;align-items:center;gap:11px;padding:11px;border:1px solid ' + accent + '55;border-left:4px solid ' + accent + ';border-radius:12px;background:linear-gradient(110deg,' + accent + '18,rgba(0,0,0,.2));">' +
                '<div style="width:42px;height:42px;flex:0 0 42px;display:grid;place-items:center;border-radius:10px;background:' + accent + '20;font-size:25px;">' + escapeHtml(it.icon || (isSukuna ? "🗿" : "💉")) + '</div>' +
                '<div style="flex:1;min-width:0;"><strong style="font-size:14px;">' + escapeHtml(it.name || "Редкий товар") + '</strong>' +
                '<br><small style="color:#aaa;">' + escapeHtml(it.desc || "") + '</small></div>' +
                '<div style="text-align:right;flex:0 0 auto;"><div class="shop-price">' + Number(it.cost || 0).toLocaleString("ru-RU") + '⭐</div>' +
                '<button class="btn btn-primary" style="padding:6px 10px;margin-top:3px;" onclick="buyShopItem(' + i + ')">Купить</button></div></div>';
        }
        if (it.type === "shopCard") {
            const rarityClass = rarityColors[it.rarity] || "common";
            const cardImage = typeof getCardImage === "function" ? getCardImage(it.cardName) : null;
            const imageHtml = cardImage
                ? '<img src="' + escapeHtml(cardImage) + '" alt="' + escapeHtml(it.cardName) + '" loading="lazy" decoding="async" style="width:58px;height:68px;object-fit:cover;border-radius:9px;border:1px solid rgba(255,255,255,.2);">'
                : '';
            return '<div class="shop-item mb-shop-card-offer" style="display:flex;align-items:center;gap:11px;padding:10px;border:1px solid rgba(255,255,255,.14);border-left:4px solid var(--rarity-color,#aaa);background:linear-gradient(110deg,rgba(255,255,255,.07),rgba(0,0,0,.2));border-radius:12px;">' +
                imageHtml +
                '<div style="flex:1;min-width:0;"><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;"><strong style="font-size:14px;">' + escapeHtml(it.name) + '</strong>' +
                '<span class="rarity-tag ' + rarityClass + '" style="font-size:9px;">' + escapeHtml(it.rarity) + '</span></div>' +
                '<small style="color:#aaa;">' + escapeHtml(it.universe || "Неизвестная вселенная") + '</small></div>' +
                '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;"><button type="button" class="btn" aria-label="Информация о карте" title="Что умеет карта?" style="padding:5px 9px;border-radius:50%;min-width:30px;" onclick="showShopCardInfo(\'' + escapeHtml(it.rarity) + '\',\'' + escapeHtml(it.cardName).replace(/'/g,"&#39;") + '\')">?</button>' +
                '<div style="text-align:right;"><div class="shop-price">' + Number(it.cost || 0).toLocaleString("ru-RU") + '⭐</div>' +
                '<button class="btn btn-primary" style="padding:6px 10px;margin-top:3px;" onclick="buyShopItem(' + i + ')">Купить</button></div></div></div>';
        }
        return '<div class="shop-item"><div><strong>' + escapeHtml(it.name || "Предмет") + '</strong>' +
            (it.desc ? '<br><small>' + escapeHtml(it.desc) + '</small>' : '') + '</div><div><span class="shop-price">' +
            Number(it.cost || 0).toLocaleString("ru-RU") + '⭐</span><button class="btn btn-primary" style="padding:6px 12px;" onclick="buyShopItem(' + i + ')">Купить</button></div></div>';
    }).join(''); 
    
    let timeLeft = shopRefreshTime ? Math.max(0, 3600000 - (Date.now() - shopRefreshTime)) : 0;
    let timerHtml = '';
    if (timeLeft > 0) {
        let h = Math.floor(timeLeft / 3600000);
        let m = Math.floor((timeLeft % 3600000) / 60000);
        let s = Math.floor((timeLeft % 60000) / 1000);
        timerHtml = '<div style="text-align:center;margin-top:8px;font-weight:600;color:#aaa;font-size:12px;">🔄 Бесплатное обновление через: ' + h + 'ч ' + m + 'м ' + s + 'с</div>';
    } else {
        timerHtml = '<div style="text-align:center;margin-top:8px;font-weight:600;color:#2ecc71;font-size:12px;">✅ Можно обновить бесплатно!</div>';
    }
    c.innerHTML += timerHtml;
    
    let artHtml='';
    const freeVouchers=typeof passData!=="undefined"&&passData?Math.max(0,Math.floor(Number(passData.freeCompoundVouchers)||0)):0;
    if(freeVouchers>0) artHtml+='<div class="shop-item" style="border-left:3px solid #b77bff;background:rgba(183,123,255,.10);"><div><b>💉 Бесплатный Препарат V</b><br><small>Осталось бесплатных применений: '+freeVouchers+'</small></div><div><button class="btn" style="padding:6px 12px;" onclick="showCompoundVModalFree()">Использовать</button></div></div>';
    if(hasSukunaFingers&&rebirthCount<4) artHtml+='<div class="shop-item" style="border-left:3px solid #ff5b67;"><div><b>🗿 Пальцы Сукуны · получено бесплатно</b><br><small>Выбери героя для усиления на 1 час: +50% урона, +40% HP.</small></div><div><button class="btn" style="padding:6px 12px;" onclick="showSukunaModal()">Выбрать героя</button></div></div>';
    if(rebirthCount>=4){
        artHtml+='<div class="shop-item"><div><b>🗿 Пальцы Сукуны</b><br><small>Усиливает одного героя на 1 час: +50% урона, +40% HP.</small></div><div>'+
            (hasSukunaFingers?'<span class="shop-price">Получено</span><button class="btn" style="padding:6px 12px;" onclick="showSukunaModal()">Выбрать героя</button>':
            '<span class="shop-price">15 000⭐</span><button class="btn" style="padding:6px 12px;" onclick="buySukuna()">Купить</button>')+'</div></div>';
        artHtml+='<div class="shop-item"><div><b>💉 Препарат V</b><br><small>Баффает героя: +20% урона, +30% HP.</small></div><div><span class="shop-price">5 000⭐</span><button class="btn" style="padding:6px 12px;" onclick="showCompoundVModal()">Купить</button></div></div>';
        artHtml+='<div class="shop-item"><div><b>📓 Тетрадь смерти</b></div><div><input id="dnInput" type="number" min="1" style="width:60px;background:rgba(0,0,0,0.5);color:white;border:1px solid rgba(255,255,255,0.1);border-radius:8px;padding:4px;text-align:center;" value="'+(deathNoteTarget||'')+'" placeholder="Волна"><span class="shop-price">500к⭐</span><button class="btn" style="padding:4px 10px;" onclick="buyDeathNote()">Купить</button></div></div>';
        artHtml+='<div class="shop-item"><div><b>🔥 Огонь Дома</b></div><div><button class="btn use-artifact-btn" onclick="useFireArtifact()" '+(hasFireArtifact?'':'disabled')+'>'+(hasFireArtifact?'🔥 Исп.':'Купить (100к)')+'</button></div></div>';
    } else artHtml+='<div class="shop-item"><div style="color:#888;text-align:center;width:100%;">🔒 Артефакты откроются после 4 ребирта</div></div>';
    document.getElementById("artifactItems").innerHTML=artHtml; 
    renderBulkSell(); 
    renderAutoRest(); 
    if (typeof window.MBAutoClickerRenderShop === "function") window.MBAutoClickerRenderShop();
}

window.buyFruitFromTreasure = function(fruitId, cost) {
    if (typeof getTreasureUnlocked !== 'function' || !getTreasureUnlocked()) {
        if (typeof showFloatingText === 'function') showFloatingText("🔒 Тайник закрыт!", "#ff3333");
        return;
    }
    if (mode !== "moder" && points < cost) return;
    if (mode !== "moder") points -= cost;
    if (typeof addItem === 'function') addItem(fruitId, 1);
    if (typeof renderPoints === 'function') renderPoints();
    if (typeof renderShop === 'function') renderShop();
    if (typeof showFloatingText === 'function') showFloatingText("🍎 Куплено!", "#2ecc71");
};

window.showShopCardInfo = function(rarity, name) {
    const template = (customCardTemplates[rarity] || []).find(function(entry) { return entry && entry.name === name; });
    if (!template) return;
    const stats = cardStats[rarity] || {};
    let info = "📄 " + template.name + "\n\n";
    info += "⭐ Редкость: " + rarity + "\n";
    info += "🌌 Вселенная: " + (template.universe || "Неизвестно") + "\n";
    info += "💪 Урон: " + (template.damage ?? stats.damage ?? "?") + "\n";
    info += "❤️ Здоровье: " + (template.hp ?? stats.hp ?? "?") + "\n";
    info += "⚡ Скорость: " + (template.speed ?? stats.speed ?? "?") + "\n";
    if (template.desc) info += "\n📝 Описание:\n" + template.desc + "\n";
    if (template.ability) info += "\n✨ Способность (ур.4): " + (template.ability.desc || template.ability.name || "") + "\n";
    if (template.statusAbility) info += "\n🌀 Статус-эффект (ур.3): " + (template.statusAbility.desc || template.statusAbility.name || "") + "\n";
    (template.extraStatus || []).forEach(function(status) {
        if (status && status.type === "fire" && status.desc) info += "\n🔥 Дополнительный огонь: " + status.desc + "\n";
    });
    if (template.superAbility) info += "\n⚡ " + template.superAbility.name + " (ур.5)\n" + (template.superAbility.desc || "") + "\n";
    showModal("📄 Информация о карте", info);
};

function renderActiveBuffs() { 
    let n = Date.now(), l = []; 
    for (let [id, exp] of Object.entries(activeBuffs)) { 
        if (exp > n) { 
            let r = exp - n, h = Math.floor(r / 3600000), m = Math.floor((r % 3600000) / 60000);
            let s = Math.floor((r % 60000) / 1000);
            let name = id;
            if (id === "dmg115") name = "Урон x1.15";
            else if (id === "dmg13") name = "Урон x1.3";
            else if (id === "dmg15") name = "Урон x1.5";
            else if (id === "doubleDamage") name = "Урон x2";
            else if (id === "tripleDamage") name = "Урон x3";
            else if (id === "quadDamage") name = "Урон x4";
            else if (id === "doubleStars") name = "🌟 Звёзды x2";
            else if (id === "tripleStars") name = "🌟 Звёзды x3";
            else if (id === "starsX4") name = "🌟 Звёзды x4 (Путеводная Звезда)";
            else if (id === "starsX10000") name = "🌟 Звёзды x10000";
            else if (id === "hp125") name = "HP x1.25";
            else if (id === "hp150") name = "HP x1.5";
            else if (id === "doubleHp") name = "HP x2";
            else if (id === "tripleHp") name = "HP x3";
            else if (id === "arenaSpeedX3") name = "Скорость арены x3";
            else if (id === "arenaSpeedX5") name = "Скорость арены x5";
            else if (id === "arenaSpeedX2") name = "Скорость арены x2";
            else if (id === "fatigueImmune") name = "Иммунитет к усталости";
            else if (id === "doubleExp") name = "Двойной опыт";
            else if (id === "tripleExp") name = "Тройной опыт";
            else if (id === "arenaInvuln") name = "Неуязвимость (арена)";
            else if (id === "pepperSpeed") name = "🌶️ Перец (+30% скорости)";
            let timeStr = h > 0 ? h + 'ч ' + m + 'м' : (m > 0 ? m + 'м ' + s + 'с' : s + 'с');
            l.push('<span style="color:var(--gold);">' + name + '</span> (' + timeStr + ')'); 
        } else delete activeBuffs[id]; 
    } 
    const characterDropPotion = typeof mbGetActiveCharacterDropPotion === "function" ? mbGetActiveCharacterDropPotion() : null;
    if (characterDropPotion) {
        const remaining = Math.max(0, Number(characterDropPotion.expiresAt) - n);
        const mins = Math.floor(remaining / 60000);
        const secs = Math.floor((remaining % 60000) / 1000);
        const multiplier = Number(characterDropPotion.multiplier) === 1.5 ? "1,5" : "2";
        l.push('<span style="color:#d3a6ff;">🧪 Шанс персонажа ×' + multiplier + ': ' + escapeHtml(characterDropPotion.name) + ' (' + escapeHtml(characterDropPotion.rarity) + ')</span> (' + mins + 'м ' + secs + 'с)');
    }
    const rarityDropPotion = typeof mbGetActiveRarityDropPotion === "function" ? mbGetActiveRarityDropPotion() : null;
    if (rarityDropPotion) {
        const remaining = Math.max(0, Number(rarityDropPotion.expiresAt) - n);
        const mins = Math.floor(remaining / 60000);
        const secs = Math.floor((remaining % 60000) / 1000);
        const multiplier = Number(rarityDropPotion.multiplier) === 1.5 ? "1,5" : "2";
        l.push('<span style="color:#d3a6ff;">🍀 Шанс редкости ×' + multiplier + ': ' + escapeHtml(rarityDropPotion.rarity) + '</span> (' + mins + 'м ' + secs + 'с)');
    }
    if (hasSukunaFingers && sukunaTarget && sukunaExpireTime > Date.now()) {
        let remaining = Math.max(0, sukunaExpireTime - Date.now());
        let mins = Math.floor(remaining / 60000);
        let secs = Math.floor((remaining % 60000) / 1000);
        l.push('<span style="color:#ff4444;">🗿 Пальцы Сукуны: ' + sukunaTarget + ' (' + mins + 'м ' + secs + 'с)</span>');
    } else if (hasSukunaFingers && (!sukunaTarget || sukunaExpireTime <= Date.now())) {
        l.push('<span style="color:#ffaa00;">🗿 Пальцы Сукуны: выберите героя</span>');
    }
    if (deathNoteTarget) l.push('<span style="color:var(--gold);">📓 Пропуск волны ' + deathNoteTarget + '</span>'); 
    for (let name in hasCompoundV) { 
        if (hasCompoundV[name]) l.push('<span style="color:var(--gold);">💉 Препарат V: ' + name + '</span>'); 
    } 
    document.getElementById("activeBuffs").innerHTML = l.length ? l.join("<br>") : "<span style='color:#888;'>Нет активных баффов</span>"; 
}

function renderFreeSpins() { let el = document.getElementById("freeSpinsCount"); if (el) el.innerText = freeSpins; }

function mbAutoProgressEscape(value) {
    return String(value == null ? "" : value)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;")
        .replace(/>/g, "&gt;").replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

window.mbScrollAutoProgress = function(containerId, direction) {
    const viewport = document.getElementById(containerId);
    if (!viewport) return;
    const distance = Math.max(220, Math.floor(viewport.clientWidth * 0.82));
    if (typeof viewport.scrollBy === "function") {
        viewport.scrollBy({ left: distance * (direction < 0 ? -1 : 1), behavior: "smooth" });
    } else {
        viewport.scrollLeft += distance * (direction < 0 ? -1 : 1);
    }
};

window.mbAddDuplicateSellRuleFromUI = function() {
    const modeEl = document.getElementById("autoDuplicateRuleMode");
    const targetEl = document.getElementById("autoDuplicateRuleTarget");
    const keepEl = document.getElementById("autoDuplicateRuleKeep");
    if (!modeEl || !targetEl || !keepEl) return;
    const added = typeof window.mbAddDuplicateSellRule === "function" &&
        window.mbAddDuplicateSellRule(modeEl.value, targetEl.value, keepEl.value);
    if (!added && typeof showFloatingText === "function") {
        showFloatingText("Не удалось добавить правило. Проверь выбранный тип и количество.", "#ff7777");
    } else if (added && typeof showFloatingText === "function") {
        showFloatingText("✅ Правило дубликатов сохранено", "#2ecc71");
    }
};

function renderDuplicateSellSettings() {
    const root = document.getElementById("duplicateSellSettings");
    if (!root) return;
    if (rebirthCount < 1) {
        root.innerHTML = '<div class="auto-duplicate-locked">🔒 Правила дубликатов откроются вместе с авто-продажей после 1 ребирта.</div>';
        return;
    }

    const oldMode = document.getElementById("autoDuplicateRuleMode");
    const oldTarget = document.getElementById("autoDuplicateRuleTarget");
    const oldKeep = document.getElementById("autoDuplicateRuleKeep");
    const mode = oldMode && oldMode.value === "card" ? "card" : "rarity";
    const previousTarget = oldTarget ? oldTarget.value : "";
    const keepValue = oldKeep ? oldKeep.value : "1";
    const eligible = (Array.isArray(myCards) ? myCards : []).filter(function(card) {
        return card && !card.unsellable && card.rarity !== "Звёздная" && card.name;
    });

    const rarityColors = {
        "Обычная": "#8f969e",
        "Редкая": "#3498db",
        "Сверх редкая": "#2ecc71",
        "Эпик": "#9b59b6",
        "Мифическая": "#e74c3c",
        "Легендарная": "#f5af19",
        "Секретная": "#e879d8",
        "Эволюционная": "#ff9f43",
        "Босс": "#ff6b5c",
        "Пасхалка": "#55c8be"
    };
    function getArt(name) {
        if (typeof getCardImage !== "function") return null;
        const path = getCardImage(name);
        return typeof path === "string" && path.trim() ? path : null;
    }
    function rarityColor(rarity) {
        return rarityColors[rarity] || "#f5af19";
    }

    let options = [];
    let characterCards = new Map();
    if (mode === "rarity") {
        const counts = new Map();
        eligible.forEach(function(card) {
            counts.set(card.rarity, (counts.get(card.rarity) || 0) + 1);
        });
        options = Array.from(counts.entries()).map(function(entry) {
            return { value: entry[0], count: entry[1] };
        }).sort(function(a, b) { return String(a.value).localeCompare(String(b.value), "ru"); });
    } else {
        eligible.forEach(function(card) {
            if (!characterCards.has(card.name)) characterCards.set(card.name, { count: 0, card: card });
            characterCards.get(card.name).count++;
        });
        options = Array.from(characterCards.entries()).map(function(entry) {
            return { value: entry[0], count: entry[1].count, card: entry[1].card };
        }).sort(function(a, b) { return a.value.localeCompare(b.value, "ru"); });
    }

    const targetValue = options.some(function(option) { return option.value === previousTarget; })
        ? previousTarget
        : (options[0] ? options[0].value : "");
    const selectedOption = options.find(function(option) { return option.value === targetValue; }) || null;
    const targetOptions = options.length
        ? options.map(function(option) {
            const suffix = mode === "card"
                ? " · " + option.count + " коп."
                : " · " + option.count + " карт";
            return '<option value="' + mbAutoProgressEscape(option.value) + '"' +
                (option.value === targetValue ? ' selected' : '') + '>' +
                mbAutoProgressEscape(option.value + suffix) + '</option>';
        }).join("")
        : '<option value="" selected disabled>Нет подходящих вариантов</option>';

    let preview = '<div class="auto-duplicate-preview"><span class="auto-duplicate-preview-icon">🎴</span><span class="auto-duplicate-preview-text">Нет доступных карт</span></div>';
    if (selectedOption && mode === "card") {
        const art = getArt(selectedOption.value);
        const rarity = selectedOption.card ? selectedOption.card.rarity : "";
        const image = art
            ? '<img class="auto-duplicate-preview-image" src="' + mbAutoProgressEscape(art) + '" alt="" loading="lazy" decoding="async">' 
            : '<span class="auto-duplicate-preview-icon">🎴</span>';
        preview = '<div class="auto-duplicate-preview">' +
            '<span class="auto-duplicate-preview-portrait' + (art ? ' has-art' : '') + '">' + image + '</span>' +
            '<span class="auto-duplicate-preview-text"><strong>' + mbAutoProgressEscape(selectedOption.value) + '</strong>' +
            '<small><span style="color:' + rarityColor(rarity) + '">' + mbAutoProgressEscape(rarity) + '</span> · ' + selectedOption.count + ' коп.</small></span></div>';
    } else if (selectedOption) {
        preview = '<div class="auto-duplicate-preview">' +
            '<span class="auto-duplicate-rarity-dot" style="background:' + rarityColor(selectedOption.value) + '"></span>' +
            '<span class="auto-duplicate-preview-text"><strong>' + mbAutoProgressEscape(selectedOption.value) + '</strong>' +
            '<small>' + selectedOption.count + ' карт этой редкости</small></span></div>';
    }

    const rules = Array.isArray(window.autoDuplicateSellRules) ? window.autoDuplicateSellRules : [];
    const rulesHtml = rules.length ? rules.map(function(rule, index) {
        const isCard = rule.mode === "card";
        const count = eligible.filter(function(card) {
            return isCard ? card.name === rule.target : card.rarity === rule.target;
        }).length;
        const active = rule.active !== false;
        const art = isCard ? getArt(rule.target) : null;
        const icon = art
            ? '<img src="' + mbAutoProgressEscape(art) + '" alt="" loading="lazy" decoding="async">'
            : '<span>' + (isCard ? '🎴' : '◆') + '</span>';
        return '<div class="auto-duplicate-rule ' + (active ? 'is-active' : 'is-off') + '">' +
            '<span class="auto-duplicate-rule-icon">' + icon + '</span>' +
            '<span class="auto-duplicate-rule-info"><strong>' + (isCard ? 'Персонаж' : 'Редкость') + ': ' + mbAutoProgressEscape(rule.target) + '</strong>' +
            '<small>Оставлять ' + Math.max(1, Number(rule.keep) || 1) + ' лучших · найдено: ' + count + '</small></span>' +
            '<span class="auto-duplicate-rule-actions">' +
            '<button class="btn" type="button" onclick="mbToggleDuplicateSellRule(' + index + ')">' + (active ? 'Выкл.' : 'Вкл.') + '</button>' +
            '<button class="btn" type="button" onclick="mbRemoveDuplicateSellRule(' + index + ')" aria-label="Удалить правило">✕</button>' +
            '</span></div>';
    }).join("") : '<div class="auto-duplicate-empty">Правил пока нет.</div>';

    root.innerHTML = '<div class="auto-duplicate-box">' +
        '<div class="card-title">🧬 Продажа дубликатов</div>' +
        '<div class="auto-duplicate-hint">Выбери редкость или конкретного персонажа. Система оставит самые прокачанные копии.</div>' +
        '<div class="auto-duplicate-controls">' +
        '<div class="auto-duplicate-mode">' +
        '<button class="btn auto-duplicate-mode-btn' + (mode === "rarity" ? ' is-active' : '') + '" type="button" data-duplicate-mode="rarity">По редкости</button>' +
        '<button class="btn auto-duplicate-mode-btn' + (mode === "card" ? ' is-active' : '') + '" type="button" data-duplicate-mode="card">По персонажу</button>' +
        '</div>' +
        '<label class="auto-duplicate-target">Выбрать' +
        '<select id="autoDuplicateRuleTarget">' + targetOptions + '</select></label>' +
        preview +
        '</div>' +
        '<input type="hidden" id="autoDuplicateRuleMode" value="' + mode + '">' +
        '<div class="auto-duplicate-create">' +
        '<label>Оставить копий <input id="autoDuplicateRuleKeep" type="number" min="1" max="999" step="1" value="' + mbAutoProgressEscape(keepValue) + '" inputmode="numeric"></label>' +
        '<button class="btn btn-primary auto-duplicate-add" type="button" onclick="mbAddDuplicateSellRuleFromUI()" ' + (options.length ? '' : 'disabled') + '>＋ Добавить</button>' +
        '</div>' +
        '<div class="auto-duplicate-rules-heading">Настроенные правила <span>' + rules.length + '</span></div>' +
        '<div class="auto-duplicate-rules">' + rulesHtml + '</div></div>';

    root.querySelectorAll("[data-duplicate-mode]").forEach(function(button) {
        button.addEventListener("click", function() {
            const modeInput = document.getElementById("autoDuplicateRuleMode");
            const targetInput = document.getElementById("autoDuplicateRuleTarget");
            if (modeInput) modeInput.value = button.getAttribute("data-duplicate-mode") === "card" ? "card" : "rarity";
            if (targetInput) targetInput.value = "";
            renderDuplicateSellSettings();
        });
    });
    const targetSelect = document.getElementById("autoDuplicateRuleTarget");
    if (targetSelect) {
        targetSelect.addEventListener("change", function() {
            renderDuplicateSellSettings();
        });
    }
    root.querySelectorAll(".auto-duplicate-preview-image").forEach(function(image) {
        image.addEventListener("error", function() {
            const holder = this.parentElement;
            if (!holder) return;
            holder.classList.remove("has-art");
            holder.textContent = "🎴";
        });
    });
}

function renderBulkSell() {
    const container = document.getElementById("bulkSellItems");
    if (container) {
        const previousScroll = container.scrollLeft;
        if (rebirthCount < 1) {
            container.innerHTML = '<div class="auto-progress-slide"><div class="auto-progress-locked">🔒 Авто-продажа откроется после 1 ребирта</div></div>';
        } else {
            const rarityIcons = {
                "Обычная": "⚪",
                "Редкая": "🔵",
                "Сверх редкая": "🟢",
                "Эпик": "🟣",
                "Мифическая": "🔴",
                "Легендарная": "🟡"
            };
            container.innerHTML = bulkSellOptions.map(function(option) {
                const cost = getAutoSellCost(option.rarity);
                const purchased = purchasedAutoSell[option.rarity] || false;
                const active = autoSellSettings[option.rarity] || false;
                const desc = !purchased
                    ? '<span class="auto-progress-item-price">Цена: ' + cost.toLocaleString("ru-RU") + ' ⭐</span>'
                    : '';
                const status = active
                    ? '<div class="auto-progress-item-status is-active">● Авто-продажа включена</div>'
                    : (purchased
                        ? '<div class="auto-progress-item-status is-owned">Куплена · выключена</div>'
                        : '<div class="auto-progress-item-status">Не куплена</div>');
                const button = !purchased
                    ? '<button class="btn btn-primary" type="button" onclick="purchaseAutoSell(\'' + option.rarity + '\')">Открыть авто-продажу</button>'
                    : '<button class="btn" type="button" onclick="toggleAutoSell(\'' + option.rarity + '\')">' + (active ? 'Выключить' : 'Включить') + '</button>';
                return '<div class="auto-progress-slide"><div class="auto-progress-item ' + (active ? 'auto-active' : '') + '">' +
                    '<div class="auto-progress-item-head"><span class="auto-progress-item-icon">' + (rarityIcons[option.rarity] || "🎴") + '</span>' +
                    '<div class="auto-progress-item-name"><strong>' + mbAutoProgressEscape(option.name) + '</strong><small>Редкость персонажей</small></div></div>' +
                    status + desc + button + '</div></div>';
            }).join("");
        }
        container.scrollLeft = previousScroll;
    }
    renderDuplicateSellSettings();
}

function renderAutoRest() {
    const container = document.getElementById("autoRestItems");
    if (!container) return;
    const previousScroll = container.scrollLeft;
    if (rebirthCount < 3) {
        container.innerHTML = '<div class="auto-progress-slide"><div class="auto-progress-locked">🔒 Авто-отдых откроется после 3 ребирта</div></div>';
    } else {
        container.innerHTML = autoRestOptions.map(function(option) {
            const cost = getAutoRestCost(option.threshold);
            const purchased = autoRest.purchased && autoRest.threshold === option.threshold;
            const active = autoRest.active && autoRest.threshold === option.threshold;
            const desc = !purchased
                ? '<span class="auto-progress-item-price">Цена: ' + cost.toLocaleString("ru-RU") + ' ⭐</span>'
                : '';
            const status = active
                ? '<div class="auto-progress-item-status is-active">● Авто-отдых включён</div>'
                : (purchased
                    ? '<div class="auto-progress-item-status is-owned">Куплен · выключен</div>'
                    : '<div class="auto-progress-item-status">Не куплен</div>');
            const button = !purchased
                ? '<button class="btn btn-primary" type="button" onclick="purchaseAutoRest(' + option.threshold + ')">Выбрать порог</button>'
                : '<button class="btn" type="button" onclick="toggleAutoRest(' + option.threshold + ')">' + (active ? 'Выключить' : 'Включить') + '</button>';
            return '<div class="auto-progress-slide"><div class="auto-progress-item ' + (active ? 'auto-active' : '') + '">' +
                '<div class="auto-progress-item-head"><span class="auto-progress-item-icon">💤</span>' +
                '<div class="auto-progress-item-name"><strong>Порог ' + mbAutoProgressEscape(option.name) + '</strong><small>Уровень усталости для отдыха</small></div></div>' +
                status + desc + button + '</div></div>';
        }).join("");
    }
    container.scrollLeft = previousScroll;
}

function renderUpgrades() {
    if (typeof renderAfkFarmUpgrades === "function") renderAfkFarmUpgrades();
    let h = "";
    for (let [k, u] of Object.entries(upgrades)) {
        let un = isUpgradeUnlocked(k), c = Math.floor(u.baseCost * (1 + u.level * 0.3)), cur = typeof window.getUpgradeTotalValue === 'function' ? window.getUpgradeTotalValue(k) : u.level * u.increment;
        let extraInfo = '';
        if (k === 'crit') extraInfo = '<br><span style="color:#aaa;font-size:10px;">⚡ +' + (cur * 100).toFixed(1) + '% к шансу крита</span>';
        if (k === 'fatigueResist') extraInfo = '<br><span style="color:#aaa;font-size:10px;">💪 -' + (cur * 100).toFixed(1) + '% набора усталости</span>';
        let selectedPercent = typeof window.getUpgradeSpendPercent === 'function' ? window.getUpgradeSpendPercent(k) : 25;
        let percentOptions = [1, 5, 10, 25, 50, 75, 100].map(function (p) {
            return '<option value="' + p + '"' + (p === selectedPercent ? ' selected' : '') + '>' + p + '% баланса</option>';
        }).join('');
        h += '<div class="upgrade-item ' + (un ? '' : 'locked') + '" style="gap:10px;flex-wrap:wrap;">' +
            '<div style="flex:1;min-width:145px;"><strong>' + u.name + '</strong> (+' + cur.toFixed(2) + ')' +
            (un ? '' : '<br><span style="color:var(--red);">🔒 Нужен ур. ' + u.reqLevel + '</span>') + extraInfo +
            '<br><span style="font-size:10px;color:#aaa;">Следующий уровень: ' + c.toLocaleString() + '⭐</span></div>' +
            '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end;">' +
            '<select aria-label="Процент баланса для ' + u.name.replace(/"/g, '&quot;') + '" onchange="setUpgradeSpendPercent(\'' + k + '\', this.value)" style="max-width:130px;padding:8px 6px;border-radius:10px;background:#1a1a2e;color:#fff;border:1px solid rgba(255,255,255,.15);font-family:Nunito,sans-serif;font-weight:800;">' + percentOptions + '</select>' +
            '<button class="btn" style="padding:9px 10px;" title="Купить один следующий уровень за ' + c.toLocaleString() + ' звёзд" onclick="buyUpgradeOne(\'' + k + '\')" ' + (un ? '' : 'disabled') + '>⬆ +1 ур.</button>' +
            '<button class="btn btn-primary" style="padding:9px 10px;" title="Потратить выбранный процент баланса" onclick="buyUpgrade(\'' + k + '\')" ' + (un ? '' : 'disabled') + '>⚡ Вложить %</button>' +
            '</div></div>';
    }
    document.getElementById("upgradeItems").innerHTML = h;
}

function isBookCardUnlocked(name) {
    return (Array.isArray(discoveredCards) && discoveredCards.includes(name)) ||
        (Array.isArray(myCards) && myCards.some(function(card) { return card && card.name === name; }));
}

function bookEscapeHtml(value) {
    return String(value == null ? "" : value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function renderBook() {
    const templates = Object.entries(customCardTemplates).flatMap(([rarity, arr]) =>
        arr.map(t => ({ ...t, rarity, __ownedOnly: false }))
    );
    const ds = new Set(Array.isArray(discoveredCards) ? discoveredCards : []);
    const owned = (Array.isArray(myCards) ? myCards : []).filter(Boolean);
    const templateKeys = new Set(templates.map(t => String(t.name) + "::" + String(t.rarity)));
    const ownedOnly = owned
        .filter(card => !templateKeys.has(String(card.name) + "::" + String(card.rarity)))
        .map(card => ({ ...card, __ownedOnly: true }));
    const all = templates.concat(ownedOnly);

    const isPatchOpen = t => !!(t && t.patchId && window.MBPatches &&
        typeof window.MBPatches.isUnlocked === "function" &&
        window.MBPatches.isUnlocked(t.patchId));
    const universeAliases = {
        "OPM": "One Punch Man",
        "JJK": "Jujutsu Kaisen",
        "MHA": "My Hero Academia",
        "AoT": "Attack on Titan",
        "DB": "Dragon Ball",
        "DS": "Demon Slayer",
        "HxH": "Hunter x Hunter",
        "Mob 100": "Mob Psycho 100",
        "One piece": "One Piece"
    };
    const getUniverseName = t => {
        const raw = String(t.universe || "Неизвестно");
        return universeAliases[raw] || raw;
    };

    // Сохраняем введённые фильтры при каждом обновлении книги.
    const universeSelect = document.getElementById("bookUniverseFilter");
    const raritySelect = document.getElementById("bookRarityFilter");
    const statusSelect = document.getElementById("bookStatusFilter");
    const sortSelect = document.getElementById("bookSortSelect");
    const searchInput = document.getElementById("bookSearch");
    const bookSortValues = ["default", "name_asc", "name_desc", "rarity_asc", "rarity_desc", "universe"];
    if (sortSelect && typeof window.MBApplySortPreference === "function") {
        window.MBApplySortPreference(sortSelect, "bookCards", "default", bookSortValues);
    }
    const selectedUniverse = universeSelect ? universeSelect.value : "all";
    const selectedRarity = raritySelect ? raritySelect.value : "all";
    const selectedStatus = statusSelect ? statusSelect.value : "all";
    const selectedSort = sortSelect ? sortSelect.value : "default";
    if (sortSelect && typeof window.MBSetSortPreference === "function") {
        window.MBSetSortPreference("bookCards", selectedSort, bookSortValues);
    }
    const searchText = searchInput ? searchInput.value.trim().toLocaleLowerCase() : "";

    const entries = all.map((t, index) => {
        const isOwned = owned.some(card => card.name === t.name);
        const obtained = ds.has(t.name) || isOwned;
        const revealed = obtained || isPatchOpen(t) || t.__ownedOnly === true;
        return {
            t,
            index,
            isOwned,
            obtained,
            revealed,
            patchLocked: !!(t.patchId && !isPatchOpen(t) && !obtained),
            universe: (!t.patchId || revealed) ? getUniverseName(t) : "Неизвестно / закрыто"
        };
    });

    const knownUniverses = [...new Set(entries.filter(entry => !entry.t.patchId || entry.revealed)
        .map(entry => entry.universe))].filter(name => name !== "Неизвестно / закрыто")
        .sort((a, b) => a.localeCompare(b, "ru"));
    const universeOptions = knownUniverses.concat("Неизвестно / закрыто");
    if (universeSelect) {
        universeSelect.innerHTML = '<option value="all">🌌 Все вселенные</option>' +
            universeOptions.map(name => '<option value="' + bookEscapeHtml(name) + '">' +
                bookEscapeHtml(name) + '</option>').join("");
        universeSelect.value = universeOptions.includes(selectedUniverse) ? selectedUniverse : "all";
    }

    const rarityOrder = ["Обычная", "Редкая", "Сверх редкая", "Эпик", "Мифическая",
        "Легендарная", "Секретная", "Звёздная", "Эволюционная", "Босс", "Пасхалка"];
    const rarities = [...new Set(all.map(t => t.rarity).filter(Boolean))]
        .sort((a, b) => {
            const ai = rarityOrder.indexOf(a), bi = rarityOrder.indexOf(b);
            if (ai < 0 && bi < 0) return a.localeCompare(b, "ru");
            if (ai < 0) return 1;
            if (bi < 0) return -1;
            return ai - bi;
        });
    if (raritySelect) {
        raritySelect.innerHTML = '<option value="all">⭐ Все редкости</option>' +
            rarities.map(r => '<option value="' + bookEscapeHtml(r) + '">' +
                bookEscapeHtml(r) + '</option>').join("");
        raritySelect.value = rarities.includes(selectedRarity) ? selectedRarity : "all";
    }

    let filtered = entries.filter(entry => {
        const t = entry.t;
        if (universeSelect && universeSelect.value !== "all" &&
            entry.universe !== universeSelect.value) return false;
        if (raritySelect && raritySelect.value !== "all" && !matchesCardRarityFilter(t, raritySelect.value)) return false;
        if (statusSelect) {
            if (statusSelect.value === "obtained" && !entry.obtained) return false;
            if (statusSelect.value === "missing" && entry.obtained) return false;
            if (statusSelect.value === "unknown" && entry.revealed) return false;
        }
        // По скрытым картам нельзя искать по настоящему имени.
        if (searchText && (!entry.revealed ||
            !String(t.name || "").toLocaleLowerCase().includes(searchText))) return false;
        return true;
    });

    const rarityRank = r => {
        const index = rarityOrder.indexOf(r);
        return index < 0 ? -1 : index;
    };
    filtered.sort((a, b) => {
        const ta = a.t, tb = b.t;
        switch (selectedSort) {
            case "name_asc":
                if (a.revealed !== b.revealed) return a.revealed ? -1 : 1;
                return a.revealed ? String(ta.name).localeCompare(String(tb.name), "ru") : a.index - b.index;
            case "name_desc":
                if (a.revealed !== b.revealed) return a.revealed ? -1 : 1;
                return a.revealed ? String(tb.name).localeCompare(String(ta.name), "ru") : a.index - b.index;
            case "rarity_asc":
                return rarityRank(ta.rarity) - rarityRank(tb.rarity) || a.index - b.index;
            case "rarity_desc":
                return rarityRank(tb.rarity) - rarityRank(ta.rarity) || a.index - b.index;
            case "universe":
                return a.universe.localeCompare(b.universe, "ru") ||
                    (a.revealed && b.revealed ? String(ta.name).localeCompare(String(tb.name), "ru") : a.index - b.index);
            default:
                return a.index - b.index;
        }
    });

    const listHtml = filtered.map(entry => {
        const t = entry.t;
        const known = entry.revealed;
        const stats = cardStats[t.rarity] || {};
        const safeName = bookEscapeHtml(t.name);
        const rarity = bookEscapeHtml(t.rarity || "Неизвестно");
        const clickAction = (moderUnlocked && mode === "moder")
            ? "bookGet(this.dataset.rarity,this.dataset.cardName)"
            : "bookInfoCard(this.dataset.rarity,this.dataset.cardName)";
        const displayedName = known ? safeName : "???";
        const rarityHtml = known
            ? '<div class="rarity-tag ' + bookEscapeHtml(rarityColors[t.rarity] || "") + '">' + rarity + '</div>'
            : '<div class="rarity-tag" style="color:#888;">???</div>';
        const statsHtml = known
            ? '<div>💪' + bookEscapeHtml(t.damage ?? stats.damage ?? "?") +
              ' ❤️' + bookEscapeHtml(t.hp ?? stats.hp ?? "?") +
              ' ⚡' + bookEscapeHtml(t.speed ?? stats.speed ?? "?") + '</div>'
            : '<div style="font-size:10px;color:#aaa;">' +
              (entry.patchLocked ? '🔒 Разлом закрыт' : '🔒 Ещё не разблокирована') + '</div>';
        const patchBadge = t.patchId
            ? '<div style="font-size:9px;color:' + (entry.patchLocked ? '#888' : '#f0bd6b') +
              ';font-weight:900;margin-top:3px;">🌌 ' +
              (entry.patchLocked ? 'ЗАКРЫТЫЙ РАЗЛОМ' : 'РАЗЛОМ') + '</div>'
            : "";
        const superPreview = t.superAbility && known
            ? '<div style="font-size:8px;color:#ffd700;margin-top:2px;">' + bookEscapeHtml(t.superAbility.name) + '</div>'
            : "";
        return '<div class="book-item ' + (known ? "" : "unknown-card") +
            '" data-rarity="' + rarity + '" data-card-name="' + safeName +
            '" onclick="' + clickAction + '" title="' + (known ? safeName : "Неизвестная карта") + '">' +
            '<div class="name">' + displayedName + '</div>' + rarityHtml + statsHtml + patchBadge + superPreview + '</div>';
    }).join("");

    const bookList = document.getElementById("bookList");
    if (bookList) bookList.innerHTML = listHtml || '<div style="width:100%;text-align:center;padding:16px;color:#aaa;">По выбранным фильтрам карт нет.</div>';

    const discoveredCountEl = document.getElementById("discoveredCount");
    if (discoveredCountEl) discoveredCountEl.innerText = all.filter(t =>
        ds.has(t.name) || owned.some(card => card.name === t.name)
    ).length;
    const totalTemplatesCountEl = document.getElementById("totalTemplatesCount");
    if (totalTemplatesCountEl) totalTemplatesCountEl.innerText = all.length;
    const shownCountEl = document.getElementById("bookShownCount");
    if (shownCountEl) shownCountEl.innerText = filtered.length;
}

function bookInfoCard(rarity, name) {
    const templates = Object.entries(customCardTemplates).flatMap(([r, arr]) =>
        arr.map(t => ({ ...t, rarity: r }))
    );
    const template = templates.find(t => t.name === name && t.rarity === rarity);
    const ownedCard = (Array.isArray(myCards) ? myCards : [])
        .find(card => card && card.name === name && card.rarity === rarity);
    const t = template || ownedCard;
    if (!t) return;

    const revealed = isBookCardUnlocked(name) ||
        (template && template.patchId && window.MBPatches &&
         typeof window.MBPatches.isUnlocked === "function" &&
         window.MBPatches.isUnlocked(template.patchId));
    if (!revealed) {
        if (template && template.patchId) {
            showModal("Разлом закрыт", "🔒 Купи доступ к этому разлому, чтобы открыть эту карту.");
        } else {
            showModal("Карта не разблокирована", "🔒 Получи эту карту хотя бы один раз, чтобы прочитать её описание.");
        }
        return;
    }

    const stats = cardStats[rarity] || {};
    let info = "📄 " + t.name + "\n\n";
    info += "⭐ Редкость: " + (t.rarity || rarity || "Неизвестно") + "\n";
    if ((t.rarity || rarity) === "Звёздная") info += "🔹 Предгруппа: " + (t.preGroup || "Секретная") + "\n";
    info += "🌌 Вселенная: " + (t.universe || "Неизвестно") + "\n";
    info += "💪 Урон: " + (t.damage ?? stats.damage ?? "?") + "\n";
    info += "❤️ Здоровье: " + (t.hp ?? stats.hp ?? "?") + "\n";
    info += "⚡ Скорость: " + (t.speed ?? stats.speed ?? "?") + "\n";
    if (t.sellPrice) info += "💰 Цена продажи: " + t.sellPrice + "⭐\n";
    if (t.minRebirth) info += "🔒 Мин. ребирт: " + t.minRebirth + "\n";
    if (t.desc) info += "\n📝 Описание:\n" + t.desc + "\n";
    if (t.ability) info += "\n✨ Способность (ур.4): " + (t.ability.desc || t.ability.name || "") + "\n";
    if (t.statusAbility) info += "🌀 Статус-эффект (ур.3): " + (t.statusAbility.desc || t.statusAbility.name || "") + "\n";
    if (t.superAbility) info += "\n⚡ " + t.superAbility.name + " (ур.5)\n" + (t.superAbility.desc || "") + "\n";
    if (t.unsellable) info += "\n🔒 Не продаётся\n";
    showModal("📄 Информация о карте", info);
}

window.bookGet = function(r, n) {
    if (!moderUnlocked || mode !== "moder") return;
    const t = Object.entries(customCardTemplates).flatMap(([rarity, arr]) =>
        arr.map(template => ({ ...template, rarity }))
    ).find(t => t.name === n && t.rarity === r);
    if (!t) return;
    if (t.patchId && !(window.MBPatches && window.MBPatches.isUnlocked(t.patchId))) {
        showModal("Разлом закрыт", "🔒 Сначала купи доступ к этому разлому.");
        return;
    }
    if (t.gurrenCard === true && typeof window.MBHasGurrenCard === "function" && window.MBHasGurrenCard()) {
        showModal("Гуррен уже в коллекции", "🌀 В коллекции может быть только один Гуррен. Развивай уже полученную карту, вместо получения копии.");
        return;
    }
    if (r === "Звёздная" && typeof window.MBHasDuplicateStarCharacter === "function" && window.MBHasDuplicateStarCharacter(t.name)) {
        showModal("Персонаж уже получен", "🌟 Разных звёздных персонажей можно собирать сколько угодно, но повтор одного и того же персонажа запрещён.");
        return;
    }
    const s = cardStats[r] || {};
    const c = {
        id: Date.now() + Math.random() * 10000,
        name: t.name,
        rarity: r,
        damage: t.damage ?? s.damage,
        hp: t.hp ?? s.hp,
        sellPrice: r === "Звёздная" ? 0 : (t.sellPrice ?? s.sellPrice),
        speed: t.speed ?? s.speed ?? 0.5,
        ability: t.ability || null,
        universe: t.universe || "?",
        unsellable: r === "Звёздная" || t.unsellable || false,
        preGroup: r === "Звёздная" ? (t.preGroup || "Секретная") : (t.preGroup || null),
        patchId: t.patchId || null,
        minRebirth: t.minRebirth || 0,
        statusAbility: t.statusAbility || null,
        extraStatus: t.extraStatus || null,
        superAbility: t.superAbility || null,
        mastery: 1,
        masteryExp: 0,
        gurrenCard: t.gurrenCard === true,
        gurrenLevel: t.gurrenCard === true ? Math.max(1, Math.min(8, Number(t.gurrenLevel) || 1)) : null,
        gurrenUnlockedLevel: t.gurrenCard === true ? 1 : null,
        gurrenProgressionVersion: t.gurrenCard === true ? 1 : null
    };
    if (!Array.isArray(discoveredCards)) discoveredCards = [];
    if (!discoveredCards.includes(t.name)) discoveredCards.push(t.name);
    myCards.push(c);
    if (c.gurrenCard === true && typeof window !== "undefined" &&
        typeof window.MBNotifyGurrenAvatarObtained === "function") {
        window.MBNotifyGurrenAvatarObtained();
    }
    saveAll();
    renderMyCards();
    renderBook();
    sfxCardObtain();
    alert("🎴 Получена карта: " + t.name + " (" + r + ")");
};

// ========== ЭВОЛЮЦИИ ==========
function renderEvoTab() { 
    let c = document.getElementById("evoContent"); 
    if (!c) return;
    
    let evolutionUnlocked = false;
    try {
        if (typeof defeatedBosses !== 'undefined' && Array.isArray(defeatedBosses) && defeatedBosses.includes(500)) evolutionUnlocked = true;
        if (typeof window !== 'undefined' && window.waystarOwesDebt === true) evolutionUnlocked = true;
        if (typeof slotData !== 'undefined' && slotData && slotData.waystarOwesDebt === true) evolutionUnlocked = true;
        if (typeof slotData !== 'undefined' && slotData && slotData.evolutionUnlocked === true) evolutionUnlocked = true;
        if (typeof evoProgress !== 'undefined' && evoProgress) {
            if (evoProgress.luffyKingUnlocked || evoProgress.sgUnlocked || evoProgress.gkUnlocked || evoProgress.sevenUnlocked || evoProgress.williamUnlocked) evolutionUnlocked = true;
        }
    } catch(e) {}
    
    if (!evolutionUnlocked) { 
        c.innerHTML = `
            <div style="text-align:center;padding:20px 10px;">
                <div style="font-size:60px;margin-bottom:15px;filter:drop-shadow(0 0 20px #9b59b6);">🧬</div>
                <div style="font-weight:900;font-size:18px;color:#e056fd;margin-bottom:10px;text-shadow:0 0 12px rgba(224,86,253,0.5);">ЭВОЛЮЦИЯ ЗАКРЫТА</div>
                <div style="font-size:13px;color:#bbb;line-height:1.6;margin-bottom:20px;padding:0 10px;">
                    Чтобы открыть эту вкладку, нужно<br>
                    победить особого босса на <b style="color:#ffd700;">500 волне</b>:
                </div>
                <div style="background:linear-gradient(135deg,rgba(255,215,0,0.15),rgba(255,170,0,0.08));border:2px solid #ffd700;border-radius:16px;padding:15px;margin:0 auto;max-width:280px;box-shadow:0 0 25px rgba(255,215,0,0.3);">
                    <div style="font-size:50px;margin-bottom:8px;filter:drop-shadow(0 0 15px #ffd700);">🌟</div>
                    <div style="font-weight:900;font-size:16px;color:#ffd700;margin-bottom:4px;text-shadow:0 0 10px rgba(255,215,0,0.6);">ПУТЕВОДНАЯ ЗВЕЗДА</div>
                    <div style="font-size:11px;color:#ffd700;">Волна 500</div>
                </div>
                <div style="margin-top:20px;padding:12px;background:rgba(0,0,0,0.3);border-radius:12px;font-size:11px;color:#aaa;line-height:1.6;">
                    💡 <b>Как добраться до 500 волны:</b><br>
                    • Фарми волны кликером<br>
                    • Качай мастерство карт<br>
                    • Побеждай боссов на каждой 50-й волне<br>
                    • Делай ребирт при упоре в стену
                </div>
            </div>
        `;
        return; 
    } 
    
    let tNames = team.map(idx => myCards[idx]?.name).filter(Boolean);
    let luffyForms = ["Луффи", "Луффи (2 гир)", "Луффи (Таймскип)", "Луффи (4 гир: боусман)", "Луффи (Гир 4: Снейкмен)", "Луффи: Ника, Бог Солнца"];
    let teamLuffyForms = team.map(idx => {
        let name = myCards[idx]?.name;
        return name === "Луффи (4 гир)" ? "Луффи (4 гир: боусман)" : name;
    }).filter(Boolean);
    let matchedLuffyForms = luffyForms.filter(form => teamLuffyForms.includes(form)).length;
    let hasAllLuffys = matchedLuffyForms === luffyForms.length;
    let onlySix = team.length === 6;
    let allAreLuffys = teamLuffyForms.length === 6 && teamLuffyForms.every(form => luffyForms.includes(form));
    let luffyDone = evoProgress.luffyKingUnlocked;
    let luffyQuestActive = typeof window.MBIsWaystarLuffyQuestActive === "function"
        ? window.MBIsWaystarLuffyQuestActive()
        : !!(typeof slotData !== "undefined" && slotData && slotData.waystarLuffyQuestActive === true);
    let luffyTeamReady = hasAllLuffys && onlySix && allAreLuffys;
    
    let html = "";
    html += '<div class="evo-quest ' + (luffyDone ? 'done' : '') + '"><b>👑 Луффи : Король пиратов</b><br>Начните квест кнопкой ниже. После этого соберите все 6 разных форм Луффи (ровно 6 карт) и победите Путеводную Звезду 2.0 на 500-й волне.<br>';
    html += '<small>Формы в команде: ' + matchedLuffyForms + '/6 ' + (hasAllLuffys ? '✅' : '❌') + ' | Всего карт: ' + (onlySix ? '6 ✅' : '❌ (' + team.length + ')') + ' | Только Луффи: ' + (allAreLuffys ? '✅' : '❌') + '</small><br>';
    html += '<b>Статус:</b> ' + (luffyDone ? '✅' : (luffyQuestActive ? '👑 Квест активен' : 'Не начат')) + '<br>';
    if (luffyDone) {
        html += '<div style="margin-top:9px;color:#2ecc71;font-weight:900;">✅ КВЕСТ ЗАВЕРШЁН</div>';
    } else if (luffyQuestActive) {
        html += '<small>' + (luffyTeamReady ? 'Состав готов! Достигните 500-й волны, чтобы открыть бой.' : 'Соберите в активный отряд все 6 разных форм Луффи. До этого бой закрыт.') + '</small><br>';
        html += '<button type="button" class="btn" onclick="window.MBToggleWaystarLuffyQuest()" style="margin-top:10px;width:100%;padding:11px;background:linear-gradient(135deg,#733c91,#44255f);border:1px solid #c18cff;color:#fff;font-weight:900;">✖ ОТКАЗАТЬСЯ ОТ КВЕСТА</button>';
    } else {
        html += '<div style="margin-top:9px;color:#aaa;">Квест не начат. Проверка шести Луффи и доступ к испытанию пока отключены.</div>';
        html += '<button type="button" class="btn btn-primary" onclick="window.MBToggleWaystarLuffyQuest()" style="margin-top:10px;width:100%;padding:12px;background:linear-gradient(135deg,#b77b13,#8a4c08);border:1px solid #ffd36a;color:#fff;font-weight:900;">▶ НАЧАТЬ КВЕСТ</button>';
    }
    html += '</div>';
    
    let hasSaitama = tNames.includes("Сайтама");
    let hasGarou = tNames.includes("Космический Гароу");
    html += '<div class="evo-quest ' + (evoProgress.sgUnlocked ? 'done' : '') + '"><b>👊 Сайтама/Гароу</b><br>Ваншотните врагов 2000 раз способностью Сайтамы (Космический Гароу в команде).<br>';
    html += '<small>Сайтама: ' + (hasSaitama ? '✅' : '❌') + ' | Космический Гароу: ' + (hasGarou ? '✅' : '❌') + '</small><br>';
    html += evoProgress.oneShotCount + '/2000 ваншотов<br><b>Статус:</b> ' + (evoProgress.sgUnlocked ? '✅' : 'В процессе') + '</div>';
    
    let hasGarp = tNames.includes("Молодой Гарп");
    let hasKuzan = tNames.includes("Кудзан");
    html += '<div class="evo-quest ' + (evoProgress.gkUnlocked ? 'done' : '') + '"><b>❄️ Гарп/Кудзан</b><br>Накопите 1 000 000 000 урона (Молодой Гарп + Кудзан в команде).<br>';
    html += '<small>Гарп: ' + (hasGarp ? '✅' : '❌') + ' | Кудзан: ' + (hasKuzan ? '✅' : '❌') + '</small><br>';
    html += Math.floor(evoProgress.damageGarpKuzan).toLocaleString() + '/1 000 000 000<br><b>Статус:</b> ' + (evoProgress.gkUnlocked ? '✅' : 'В процессе') + '</div>';
    
    let sevenMembersNew = ["Хоумлендер", "Звёздочка", "Мреющий", "Чёрный Нуар", "Пучино", "Королева Мэйв"];
    let hasAllSeven = sevenMembersNew.every(n => tNames.includes(n));
    let allSevenV = sevenMembersNew.every(n => hasCompoundV[n]);
    let sevenDone = evoProgress.sevenUnlocked;
    html += '<div class="evo-quest ' + (sevenDone ? 'done' : '') + '"><b>🦸 Семёрка</b><br>Соберите новый состав: Хоумлендер, Звёздочка, Мреющий, Чёрный Нуар, Пучино, Королева Мэйв.<br>';
    html += 'Все 6 с Препаратом V и 20 уровень.<br>';
    html += '<small>Состав: ' + (hasAllSeven ? '✅' : '❌') + ' | V: ' + (allSevenV ? '✅' : '❌') + ' | Ур: ' + playerLevel + '/20</small><br>';
    html += '<b>Статус:</b> ' + (sevenDone ? '✅' : '❌') + '</div>';
    
    let williamDone = evoProgress.williamUnlocked;
    let allCommon = team.length === 6 && team.every(idx => myCards[idx]?.rarity === "Обычная");
    html += '<div class="evo-quest ' + (williamDone ? 'done' : '') + '"><b>💀 Уильям Фрэнсис</b><br>Победите босса 2000 волны только с обычными картами (6 шт).<br>';
    html += '<small>Обычные: ' + (allCommon ? '✅' : '❌ (нужно 6 обычных)') + '</small><br>';
    html += '<b>Статус:</b> ' + (williamDone ? '✅' : '❌') + '</div>';
    
    c.innerHTML = html; 
}

function renderRebirthInfo() { 
    let reqInfo = getRebirthRequirementInfo(); 
    let world = getWorldForWave(highestWaveReached); 
    let hasDefeatedBoss = canDoRebirth();
    let nextRebirth = rebirthCount + 1;
    
    let html = '<div style="background:rgba(0,0,0,0.3);padding:15px;border-radius:15px;">';
    html += '<div style="font-size:14px;line-height:1.8;">';
    html += '<div>🔄 Текущий ребирт: <b>' + rebirthCount + '</b></div>';
    html += '<div>⚡ Множитель: <b>x' + getRebirthMult().toFixed(1) + '</b></div>';
    html += '<div>🌍 Текущий мир: <b style="color:' + world.color + ';">' + world.name + '</b></div>';
    html += '<div style="margin-top:8px;padding:8px 12px;background:rgba(0,0,0,0.4);border-radius:10px;">';
    html += '<div>📊 <b>Достигнута волна:</b> <b style="color:#f5af19;font-size:16px;">' + highestWaveReached + '</b></div>';
    html += '</div>';
    html += '</div>';
    
    html += '<div style="margin-top:12px;padding:12px;background:' + (hasDefeatedBoss ? 'rgba(46,204,113,0.15)' : 'rgba(231,76,60,0.15)') + ';border:2px solid ' + (hasDefeatedBoss ? '#2ecc71' : '#e74c3c') + ';border-radius:12px;">';
    html += '<div style="font-size:11px;color:#aaa;margin-bottom:6px;">ТРЕБОВАНИЕ ДЛЯ РЕБИРТА ' + nextRebirth + ':</div>';
    if (reqInfo.isBossRequirement) {
        html += '<div style="font-size:14px;font-weight:bold;">👑 Победить босса:</div>';
    } else {
        html += '<div style="font-size:14px;font-weight:bold;">🌊 Достигнуть волны:</div>';
    }
    html += '<div style="font-size:16px;font-weight:900;color:#f5af19;margin-top:4px;">Волна ' + reqInfo.wave + '</div>';
    if (reqInfo.bossName && reqInfo.bossName !== "—") {
        html += '<div style="font-size:13px;color:#fff;margin-top:2px;">«' + reqInfo.bossName + '»</div>';
    }
    html += '<div style="margin-top:8px;font-size:14px;font-weight:bold;color:' + (hasDefeatedBoss ? '#2ecc71' : '#e74c3c') + ';">';
    html += hasDefeatedBoss ? '✅ ГОТОВО — можно сделать ребирт!' : '❌ Условие ещё не выполнено';
    html += '</div>';
    html += '</div>';
    html += '</div>';
    
    document.getElementById("rebirthInfo").innerHTML = html; 
    document.getElementById("doRebirthBtn").disabled = !hasDefeatedBoss; 
}

function renderRebirthStats() { 
    let c = document.getElementById("rebirthStatsList"); 
    if (!rebirthStats.length) { c.innerHTML = "<div style='color:#888;'>Нет данных</div>"; return; } 
    c.innerHTML = rebirthStats.map(s => 
        '<div class="shop-item">' +
            '<div><b>🔄 Ребирт ' + s.rebirth + '</b></div>' +
            '<div>' +
                '🌊 <b>Достигнута волна:</b> <span style="color:#f5af19;font-size:15px;font-weight:900;">' + (s.highestWave || s.highestCheckpoint || '?') + '</span><br>' +
                '🌍 Мир: ' + (s.world || 'Лес начала') + '<br>' +
                '📊 Уровень: ' + s.playerLevel + '<br>' +
                '👆 Кликов: ' + (s.totalClicks || 0) + '<br>' +
                '⭐ Макс. звёзд: ' + (s.maxPoints || 0) + '<br>' +
                '🃏 Карт: ' + s.totalCards +
            '</div>' +
        '</div>'
    ).join(''); 
}

function renderGlobalStats() { 
    let el = document.getElementById("globalStats"); 
    if (!el) return; 
    el.innerHTML = 
        '<div>📊 <b>Макс. достигнутая волна:</b> <span style="color:#f5af19;font-size:16px;font-weight:900;">' + highestWaveReached + '</span></div>' +
        '<div>🌊 Текущая волна: <b>' + wave + '</b></div>' +
        '<div>👆 Всего кликов: <b>' + totalClicks + '</b></div>' + 
        '<div>🃏 Всего карт получено: <b>' + totalCardsObtained + '</b></div>' + 
        '<div>⭐ Максимум звёзд: <b>' + maxPoints + '</b></div>' + 
        '<div>💀 Всего поражений: <b>' + defeatHistory.length + '</b></div>' + 
        '<div>🏆 Всего побед: <b>' + totalWins + '</b></div>' + 
        '<div>🔄 Ребиртов: <b>' + rebirthCount + '</b></div>' + 
        (gameCompleted ? '<div>🏆 <b>ИГРА ПРОЙДЕНА!</b></div>' : ''); 
}

function renderModerControls() { let el = document.getElementById("moderControls"); if (!el) return; if (moderUnlocked && mode === "moder") { el.style.display = "block"; } else { el.style.display = "none"; } }

function renderCheckpoints() { let c = document.getElementById("checkpointList"); let html = ''; let maxCp = Math.max(highestCheckpoint, Math.floor(wave / 50) * 50); for (let cp = 50; cp <= maxCp; cp += 50) { let unlocked = cp <= highestCheckpoint; html += '<div class="checkpoint-item" style="opacity:' + (unlocked ? '1' : '0.5') + '"><div>🚩 Волна ' + cp + (unlocked ? '' : ' 🔒') + '</div><button class="btn ' + (activeCheckpoint === cp ? 'auto-active' : '') + '" style="padding:6px 12px;" onclick="toggleCheckpoint(' + cp + ')" ' + (unlocked ? '' : 'disabled') + '>' + (activeCheckpoint === cp ? 'Выбрано ✅' : 'Выбрать ▶') + '</button></div>'; } c.innerHTML = html || "<div style='text-align:center;padding:15px;color:#888;font-weight:bold;'>Дойдите до 50 волны</div>"; }

// Точные проценты выпадения для выбранного типа крутки.
window.showGachaOdds = function(type) {
    const labels = {
        common: "Обычная крутка", rare: "Редкая крутка", superRare: "Сверхредкая крутка",
        epic: "Эпическая крутка", mythic: "Мифическая крутка", legendary: "Легендарная крутка",
        secret: "Секретная крутка", star: "Звёздная крутка"
    };
    if (typeof window.MBGetGachaOdds !== "function") {
        if (typeof showFloatingText === "function") showFloatingText("Расчёт шансов пока недоступен.", "#ff7777");
        return;
    }
    const odds = window.MBGetGachaOdds(type);
    if (!odds || !Array.isArray(odds.rows)) return;
    const formatPercent = function(value) {
        const number = Number(value) || 0;
        if (number > 0 && number < 0.00000001) return number.toExponential(2).replace(".", ",") + "%";
        return number.toLocaleString("ru-RU", { maximumFractionDigits: 8 }) + "%";
    };
    const rarityPotion = odds.rarityPotion;
    const characterPotion = odds.characterPotion;
    let html = '<div style="max-height:72vh;overflow-y:auto;padding:2px 3px;color:#f5f2ff;">';
    html += '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;">';
    html += '<div><div style="font-size:10px;font-weight:900;letter-spacing:1.2px;color:#c9b8ff;">ТАБЛИЦА ВЕРОЯТНОСТЕЙ</div>';
    html += '<h2 style="margin:3px 0 0;font-size:21px;">' + (labels[type] || "Крутка") + '</h2></div><span style="font-size:25px;">📊</span></div>';
    html += '<p style="font-size:12px;line-height:1.45;color:#c8c3d6;margin:0 0 12px;">Шанс каждой карты за одну крутку. Проценты пересчитываются с учётом доступных персонажей и активных зелий.</p>';

    if (rarityPotion || characterPotion) {
        html += '<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px;">';
        if (rarityPotion) {
            html += '<div style="padding:8px 10px;border-radius:9px;background:rgba(156,112,255,.13);border:1px solid rgba(187,157,255,.3);font-size:11px;">';
            html += '🍀 Зелье редкости: <b>' + escapeHtml(rarityPotion.rarity) + ' ×' + String(Number(rarityPotion.multiplier) || 2).replace(".", ",") + '</b>';
            html += odds.rarityPotionApplied ? ' <span style="color:#9fffc1;">· учтено в расчёте</span>' : ' <span style="color:#ffcf8a;">· не влияет на эту крутку</span>';
            html += '</div>';
        }
        if (characterPotion) {
            html += '<div style="padding:8px 10px;border-radius:9px;background:rgba(117,91,190,.13);border:1px solid rgba(164,139,255,.28);font-size:11px;">';
            html += '🧪 Зелье персонажа: <b>' + escapeHtml(characterPotion.name) + ' ×' + String(Number(characterPotion.multiplier) || 2).replace(".", ",") + '</b> (' + escapeHtml(characterPotion.rarity) + ')';
            html += odds.characterPotionApplied ? ' <span style="color:#9fffc1;">· учтено в расчёте</span>' : ' <span style="color:#ffcf8a;">· не влияет на эту крутку</span>';
            html += '</div>';
        }
        html += '</div>';
    } else {
        html += '<div style="padding:8px 10px;margin-bottom:12px;border-radius:9px;background:rgba(255,255,255,.045);font-size:11px;color:#aaa;">Активных зелий удачи нет. Показаны базовые шансы.</div>';
    }

    odds.rows.forEach(function(row) {
        const cards = Array.isArray(row.cards) ? row.cards : [];
        html += '<details style="margin:7px 0;padding:9px 10px;border-radius:10px;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.08);">';
        html += '<summary style="display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;list-style-position:inside;">';
        html += '<span style="font-size:12px;font-weight:850;">' + escapeHtml(row.rarity) + ' <small style="font-weight:500;color:#999;">(' + cards.length + ')</small></span>';
        html += '<b style="color:#e5d7ff;font-size:13px;white-space:nowrap;">' + formatPercent(row.chance) + '</b></summary>';
        html += '<div style="margin-top:8px;border-top:1px solid rgba(255,255,255,.08);padding-top:6px;">';
        if (!cards.length) {
            html += '<div style="font-size:11px;color:#aaa;padding:5px 2px;">Нет доступных карт этой редкости.</div>';
        } else {
            cards.forEach(function(card) {
                html += '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 2px;border-bottom:1px solid rgba(255,255,255,.045);">';
                html += '<span style="min-width:0;font-size:11px;overflow-wrap:anywhere;' + (card.boosted ? 'color:#e2c7ff;font-weight:850;' : 'color:#d7d3e2;') + '">' + (card.boosted ? '🍀 ' : '') + escapeHtml(card.name) + '</span>';
                html += '<b style="flex-shrink:0;font-size:11px;color:' + (card.boosted ? '#d9b8ff' : '#c8c1da') + ';">' + formatPercent(card.chance) + '</b>';
                html += '</div>';
            });
        }
        html += '</div></details>';
    });

    html += '<p style="font-size:10px;line-height:1.4;color:#888;margin:10px 2px 0;">Шанс персонажа = шанс его редкости × его доля среди карт этой редкости. При зелье персонажа выделенная карта получает увеличенный вес.</p>';
    html += '<button type="button" class="btn" style="width:100%;margin-top:12px;padding:10px;background:#39334d;color:#fff;border:1px solid rgba(255,255,255,.12);" onclick="closeModal()">Закрыть</button>';
    const modal = document.getElementById("modalContent");
    const overlay = document.getElementById("modalOverlay");
    if (modal) modal.innerHTML = html;
    if (overlay) overlay.style.display = "flex";
};

// Visual representation and progress panel for the permanent ordinary-gacha machine.
window.MBGetCommonGachaMachineHTML = function(level) {
    const safeLevel = Math.max(1, Math.min(4, Math.floor(Number(level) || 1)));
    return '<div class="mb-gacha-machine mb-gacha-machine-level-' + safeLevel + '" aria-label="Машина обычной крутки, уровень ' + safeLevel + '">' +
        '<div class="mb-gacha-machine-top"><span></span><i></i><span></span></div>' +
        '<div class="mb-gacha-machine-glass">' +
            '<div class="mb-gacha-machine-capsules"><span>🔴</span><span>🔵</span><span>🟡</span></div>' +
            '<div class="mb-gacha-machine-core">🎴</div>' +
        '</div>' +
        '<div class="mb-gacha-machine-screen"><span>MB GACHA</span><b>LV 0' + safeLevel + '</b></div>' +
        '<div class="mb-gacha-machine-controls"><span class="mb-gacha-coin">⭐</span><span class="mb-gacha-go">GO</span><span class="mb-gacha-lever"></span></div>' +
        '<div class="mb-gacha-machine-output"><span>↓</span> ВЫДАЧА КАРТЫ <span>↓</span></div>' +
    '</div>';
};

function mbRenderCommonGachaProgressPanel() {
    if (typeof window.MBGetCommonGachaProgress !== "function") return "";
    const state = window.MBGetCommonGachaProgress();
    if (!state) return "";

    const numberText = function(value) {
        return (Number(value) || 0).toLocaleString("ru-RU", { maximumFractionDigits: 2 });
    };
    const nextText = state.isMax
        ? "Максимальный уровень достигнут"
        : "До следующего уровня: " + Math.max(0, state.nextExperience - state.experience) + " опыта";
    const experienceText = state.isMax
        ? "250 / 250 опыта · МАКСИМУМ"
        : state.experience + " / " + state.nextExperience + " опыта";
    const levelDescriptions = {
        1: "Старая машина для получения карты раз в 2 часа.",
        2: "Починенный механизм с немного лучшими шансами.",
        3: "Технологичная машина с заметно улучшенными шансами.",
        4: "Совершенная машина эпического класса: легендарные и секретные карты тоже входят в пул."
    };
    const machineName = state.level === 4 ? "Совершенная машина" : state.name + " машина";
    const machineRarityLabel = state.rarity || state.name;
    const experienceRules = "Опыт за карту: обычная +5, редкая +4, сверх редкая и эпическая +3, мифическая и легендарная +2, секретная +1. Дубликат даёт ещё +1.";
    const rarities = [
        { key: "Обычная", label: "Обычная" },
        { key: "Редкая", label: "Редкая" },
        { key: "Сверх редкая", label: "Сверх редкая" },
        { key: "Эпик", label: "Эпик" },
        { key: "Мифическая", label: "Мифическая" },
        { key: "Легендарная", label: "Легендарная" },
        { key: "Секретная", label: "Секретная" }
    ];
    const chancesHTML = rarities.map(function(item) {
        return '<div class="mb-gacha-chance-chip"><span>' + item.label + '</span><b>' +
            numberText(state.chances && state.chances[item.key]) + '%</b></div>';
    }).join("");

    const pityDefinitions = state.level >= 4 ? [
        { key: "epic", label: "Эпик+", rarity: "Эпик" },
        { key: "mythic", label: "Мифическая", rarity: "Мифическая" }
    ] : [
        { key: "rare", label: "Редкая+", rarity: "Редкая" },
        { key: "superRare", label: "Сверх редкая+", rarity: "Сверх редкая" },
        { key: "epic", label: "Эпик+", rarity: "Эпик" },
        { key: "mythic", label: "Мифическая", rarity: "Мифическая" }
    ];
    const pityHTML = pityDefinitions.map(function(item) {
        const misses = Math.max(0, Math.floor(Number(state.pity && state.pity[item.key]) || 0));
        const bonus = Number(state.pityBonuses && state.pityBonuses[item.rarity]) || 0;
        return '<div class="mb-gacha-pity-item">' +
            '<span>' + item.label + '</span>' +
            '<b>' + misses + ' неудач</b>' +
            '<small>+' + numberText(bonus) + ' п.п.</small>' +
        '</div>';
    }).join("");

    return '<section class="mb-common-gacha-panel mb-common-gacha-level-' + state.level + '">' +
        '<div class="mb-common-gacha-heading">' +
            '<div><div class="mb-common-gacha-kicker">ПОЛУЧЕНИЕ КАЖДЫЕ 2 ЧАСА</div>' +
            '<strong>🎰 Машина коллекционной крутки</strong>' +
            '<small>Каждое получение карты кнопкой в коллекции даёт опыт машине.</small></div>' +
            '<div class="mb-common-gacha-level-badge">УР. ' + state.level + '<span>' + machineRarityLabel + '</span></div>' +
        '</div>' +
        '<div class="mb-common-gacha-main">' +
            '<div class="mb-common-gacha-machine-wrap">' + window.MBGetCommonGachaMachineHTML(state.level) + '</div>' +
            '<div class="mb-common-gacha-details">' +
                '<div class="mb-common-gacha-machine-name">' + machineName + '</div>' +
                '<div class="mb-common-gacha-description">' + levelDescriptions[state.level] + '</div>' +
                '<div class="mb-common-gacha-xp-heading"><b>Опыт машины</b><span class="mb-common-gacha-xp-value" data-xp-value="true">' + experienceText + '</span></div>' +
                '<div class="mb-common-gacha-xp-track" data-xp-track="true"><div class="mb-common-gacha-xp-fill" data-xp-fill="true" style="width:' + Math.max(0, Math.min(100, Number(state.progressPercent) || 0)) + '%;"></div></div>' +
                '<div class="mb-common-gacha-next">' + nextText + '</div>' +
                '<div class="mb-common-gacha-xp-rules" style="font-size:11px;color:#aeb3c5;line-height:1.45;margin-top:7px;">' + experienceRules + '</div>' +
                '<div class="mb-common-gacha-chances-title">Текущие шансы получения карты (2ч)</div>' +
                '<div class="mb-common-gacha-chances">' + chancesHTML + '</div>' +
            '</div>' +
        '</div>' +
        '<div class="mb-common-gacha-pity">' +
            '<div class="mb-common-gacha-pity-heading"><b>🛡️ Защита от невезения</b><span>Бонус растёт за каждый промах и сбрасывается при подходящей редкости.</span></div>' +
            '<div class="mb-common-gacha-pity-grid">' + pityHTML + '</div>' +
        '</div>' +
        '<div class="mb-common-gacha-footnote">Работает только с кнопкой «Получить карту (2ч)». Платная гача, секретные крутки за разрешения, звёздные и боссовые награды не затрагиваются.</div>' +
    '</section>';
}

window.MBRenderCollectionTimedGachaProgress = function() {
    const target = document.getElementById("mbCollectionTimedGachaProgress");
    if (!target) return;
    target.style.display = "block";
    try {
        const html = mbRenderCommonGachaProgressPanel();
        target.innerHTML = html || '<div class="mb-common-gacha-footnote">Данные машины пока не готовы.</div>';
    } catch (error) {
        console.error("[MB collection] Ошибка панели прогресса машины:", error);
        target.innerHTML = '<div class="mb-common-gacha-footnote">⚠️ Не удалось отрисовать прогресс машины. Обнови коллекцию.</div>';
    }
};

function mbEnsureCollectionTimedXpAnimationStyles() {
    if (document.getElementById("mbCollectionTimedXpAnimationStyles")) return;
    const style = document.createElement("style");
    style.id = "mbCollectionTimedXpAnimationStyles";
    style.textContent = [
        ".mb-common-gacha-panel.mb-xp-receiving .mb-common-gacha-machine-wrap{animation:mbXpMachinePulse .95s ease-in-out 1;}",
        ".mb-common-gacha-xp-track.mb-xp-pulse{animation:mbXpTrackPulse .72s ease-out 1;}",
        ".mb-common-gacha-xp-value.mb-xp-value-pulse{color:#fff3a6;text-shadow:0 0 12px rgba(255,215,100,.9);}",
        "@keyframes mbXpMachinePulse{0%{filter:drop-shadow(0 0 0 rgba(255,211,91,0));transform:scale(1)}38%{filter:drop-shadow(0 0 18px rgba(255,211,91,.9));transform:scale(1.035)}100%{filter:drop-shadow(0 0 0 rgba(255,211,91,0));transform:scale(1)}}",
        "@keyframes mbXpTrackPulse{0%{box-shadow:0 0 0 rgba(255,219,109,0)}45%{box-shadow:0 0 19px rgba(255,219,109,.95),0 0 7px rgba(255,255,255,.8)}100%{box-shadow:0 0 0 rgba(255,219,109,0)}}",
        "@media(prefers-reduced-motion:reduce){.mb-common-gacha-panel.mb-xp-receiving .mb-common-gacha-machine-wrap,.mb-common-gacha-xp-track.mb-xp-pulse{animation:none!important}}"
    ].join("");
    document.head.appendChild(style);
}

window.MBAnimateCollectionTimedGachaXP = function(details) {
    const data = details && typeof details === "object" ? details : {};
    const amount = Math.max(0, Math.floor(Number(data.amount) || 0));
    if (!amount || typeof document === "undefined" || !document.body) return false;

    const panel = document.querySelector(".mb-common-gacha-panel");
    const source = document.getElementById("claimCardBtn");
    const track = panel && panel.querySelector("[data-xp-track]");
    const fill = panel && panel.querySelector("[data-xp-fill]");
    const value = panel && panel.querySelector("[data-xp-value]");
    if (!panel || !source || !track || !fill) return false;

    mbEnsureCollectionTimedXpAnimationStyles();
    const sourceRect = source.getBoundingClientRect();
    const targetRect = track.getBoundingClientRect();
    if (!sourceRect.width || !targetRect.width) return false;

    const reducedMotion = !!(window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const fromProgress = Math.max(0, Math.min(100, Number(data.fromProgress) || 0));
    const toProgress = Math.max(0, Math.min(100, Number(data.toProgress) || 0));
    const fromLevel = Math.max(1, Math.floor(Number(data.fromLevel) || 1));
    const didLevelUp = data.levelUp === true && fromLevel < 4;

    panel.classList.remove("mb-xp-receiving");
    track.classList.remove("mb-xp-pulse");
    if (value) value.classList.remove("mb-xp-value-pulse");
    void panel.offsetWidth;
    panel.classList.add("mb-xp-receiving");
    track.classList.add("mb-xp-pulse");
    if (value) value.classList.add("mb-xp-value-pulse");

    window.setTimeout(function() {
        panel.classList.remove("mb-xp-receiving");
        track.classList.remove("mb-xp-pulse");
        if (value) value.classList.remove("mb-xp-value-pulse");
    }, 1200);

    if (typeof source.animate === "function" && !reducedMotion) {
        source.animate([
            { transform: "scale(1)", filter: "brightness(1)" },
            { transform: "scale(1.035)", filter: "brightness(1.45)" },
            { transform: "scale(1)", filter: "brightness(1)" }
        ], { duration: 420, easing: "ease-out" });
    }

    const layer = document.createElement("div");
    layer.setAttribute("aria-hidden", "true");
    layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:100500;overflow:hidden;";
    document.body.appendChild(layer);

    const originX = sourceRect.left + sourceRect.width * 0.5;
    const originY = sourceRect.top + sourceRect.height * 0.5;
    const particleCount = reducedMotion ? 1 : Math.min(18, Math.max(9, amount * 2 + 5));
    const animations = [];

    for (let i = 0; i < particleCount; i++) {
        const orb = document.createElement("span");
        const size = 5 + Math.random() * 5;
        const startX = originX + (Math.random() - 0.5) * sourceRect.width * 0.72;
        const startY = originY + (Math.random() - 0.5) * 13;
        const destinationX = targetRect.left + targetRect.width * (0.08 + Math.random() * 0.84);
        const destinationY = targetRect.top + targetRect.height * 0.5;
        const dx = destinationX - startX;
        const dy = destinationY - startY;
        const delay = reducedMotion ? 0 : i * 17 + Math.random() * 65;
        orb.style.cssText = [
            "position:fixed",
            "left:" + startX + "px",
            "top:" + startY + "px",
            "width:" + size + "px",
            "height:" + size + "px",
            "border-radius:50%",
            "background:radial-gradient(circle at 32% 28%,#fff 0%,#fff0a6 28%,#ffb52e 68%,#ff7b24 100%)",
            "box-shadow:0 0 7px 2px rgba(255,199,73,.8),0 0 17px rgba(255,151,35,.58)",
            "opacity:0",
            "will-change:transform,opacity"
        ].join(";");
        layer.appendChild(orb);

        if (typeof orb.animate === "function" && !reducedMotion) {
            const animation = orb.animate([
                { transform: "translate3d(0,0,0) scale(.25)", opacity: 0 },
                { transform: "translate3d(" + (dx * 0.42) + "px," + (dy - 28 - Math.random() * 42) + "px,0) scale(1.12)", opacity: 1, offset: 0.48 },
                { transform: "translate3d(" + dx + "px," + dy + "px,0) scale(.16)", opacity: 0.08 }
            ], {
                duration: 580 + Math.random() * 150,
                delay: delay,
                easing: "cubic-bezier(.18,.72,.24,1)",
                fill: "forwards"
            });
            animations.push(animation);
            animation.onfinish = function() { orb.remove(); };
        } else if (!reducedMotion) {
            orb.style.transition = "transform 760ms cubic-bezier(.18,.72,.24,1), opacity 760ms ease-out";
            window.requestAnimationFrame(function() {
                orb.style.opacity = ".12";
                orb.style.transform = "translate3d(" + dx + "px," + dy + "px,0) scale(.16)";
            });
            window.setTimeout(function() { orb.remove(); }, 820);
        } else {
            orb.style.opacity = "1";
            window.setTimeout(function() { orb.style.opacity = "0"; }, 90);
            window.setTimeout(function() { orb.remove(); }, 260);
        }
    }

    const finalWidth = toProgress + "%";
    const animateFill = function(start, end, duration) {
        fill.style.width = start + "%";
        if (typeof fill.animate === "function" && !reducedMotion) {
            const animation = fill.animate(
                [{ width: start + "%" }, { width: end + "%" }],
                { duration: duration, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" }
            );
            animation.onfinish = function() { fill.style.width = end + "%"; };
        } else {
            fill.style.transition = "width " + duration + "ms ease-out";
            window.requestAnimationFrame(function() { fill.style.width = end + "%"; });
        }
    };

    if (didLevelUp) {
        animateFill(fromProgress, 100, reducedMotion ? 180 : 520);
        window.setTimeout(function() {
            fill.style.width = "0%";
            window.requestAnimationFrame(function() {
                animateFill(0, toProgress, reducedMotion ? 180 : 440);
            });
        }, reducedMotion ? 190 : 540);
    } else {
        animateFill(fromProgress, toProgress, reducedMotion ? 180 : 760);
    }

    const xpFloat = document.createElement("div");
    xpFloat.textContent = "+" + amount + " XP" + (data.duplicate ? " · ДУБЛИКАТ" : "");
    xpFloat.style.cssText = [
        "position:fixed",
        "left:" + (targetRect.left + targetRect.width * 0.5) + "px",
        "top:" + (targetRect.top - 8) + "px",
        "transform:translate(-50%,0)",
        "padding:5px 9px",
        "border-radius:20px",
        "border:1px solid rgba(255,220,130,.65)",
        "background:rgba(38,25,11,.94)",
        "color:#ffe49a",
        "font:900 12px Arial,sans-serif",
        "letter-spacing:.3px",
        "box-shadow:0 0 15px rgba(255,185,55,.35)",
        "white-space:nowrap"
    ].join(";");
    layer.appendChild(xpFloat);
    if (typeof xpFloat.animate === "function" && !reducedMotion) {
        const floatAnimation = xpFloat.animate([
            { opacity: 0, transform: "translate(-50%,8px) scale(.8)" },
            { opacity: 1, transform: "translate(-50%,-7px) scale(1.08)", offset: 0.28 },
            { opacity: 0, transform: "translate(-50%,-29px) scale(.94)" }
        ], { duration: 1050, easing: "ease-out", fill: "forwards" });
        floatAnimation.onfinish = function() { xpFloat.remove(); };
    } else {
        window.setTimeout(function() { xpFloat.remove(); }, 700);
    }

    window.setTimeout(function() {
        if (layer.parentNode) layer.remove();
    }, reducedMotion ? 900 : 1550);

    return true;
};

// ========== РЕНДЕР ГАЧА ==========
function renderGachaTab() {
    let container = document.getElementById("gachaItems");
    if (!container) return;
    if (typeof checkGachaReset === 'function') checkGachaReset();
    let html = '';
    let types = [
        { id: "common", name: "Обычная", icon: "⚪", color: "#6c757d", minRarity: "Обычная", maxRarity: "Мифическая", maxChance: 1 },
        { id: "rare", name: "Редкая", icon: "🔵", color: "#17a2b8", minRarity: "Обычная", maxRarity: "Мифическая", maxChance: 3 },
        { id: "superRare", name: "Сверхредкая", icon: "🟢", color: "#28a745", minRarity: "Редкая", maxRarity: "Легендарная", maxChance: 2 },
        { id: "epic", name: "Эпическая", icon: "🟣", color: "#9b59b6", minRarity: "Сверх редкая", maxRarity: "Секретная", maxChance: 0.2 },
        { id: "mythic", name: "Мифическая", icon: "🔴", color: "#e74c3c", minRarity: "Эпик", maxRarity: "Секретная", maxChance: 0.8 }
    ];
    types.forEach(t => {
        let bought = (typeof gachaDailyLimits !== 'undefined' && gachaDailyLimits[t.id]) || 0;
        let max = (typeof gachaDailyMax !== 'undefined' && gachaDailyMax[t.id]) || 0;
        let canBuy = (typeof mode !== 'undefined' && mode === "moder") || (bought < max && (typeof points !== 'undefined' && points >= (typeof gachaPrices !== 'undefined' ? gachaPrices[t.id] : 0)));
        let displayPrice = (typeof mode !== 'undefined' && mode === "moder") ? "∞ БЕСПЛАТНО" : ((typeof gachaPrices !== 'undefined' ? gachaPrices[t.id] : 0) + "⭐");
        html += '<div class="shop-item gacha-item" style="border-left: 3px solid ' + t.color + ';">';
        html += '<div><strong>' + t.icon + ' ' + t.name + ' крутка</strong>';
        html += '<br><small>' + displayPrice + ' | ' + bought + '/' + max + ' за цикл</small>';
        html += '<br><small style="color:#aaa;">Мин: ' + t.minRarity + ' | Макс: ' + t.maxRarity + ' (' + t.maxChance + '%)</small></div>';
        html += '<div style="display:flex;gap:6px;align-items:center;flex-shrink:0;">';
        html += '<button type="button" class="btn" style="min-width:30px;width:30px;height:30px;padding:0;border-radius:50%;background:#39334d;color:#e5d7ff;border:1px solid rgba(255,255,255,.18);font-weight:900;" title="Шансы выпадения" onclick="showGachaOdds(&#39;' + t.id + '&#39;)">?</button>';
        html += '<button class="btn btn-primary gacha-btn" onclick="performGacha(\'' + t.id + '\')" ' + (!canBuy ? 'disabled' : '') + '>Крутить</button></div>';
        html += '</div>';
    });
    if ((typeof legendaryGachaTokens !== 'undefined' && legendaryGachaTokens > 0) || (typeof mode !== 'undefined' && mode === "moder")) {
        let bought = (typeof gachaDailyLimits !== 'undefined' && gachaDailyLimits.legendary) || 0;
        let max = (typeof gachaDailyMax !== 'undefined' && gachaDailyMax.legendary) || 15;
        let canBuy = (typeof mode !== 'undefined' && mode === "moder") || (bought < max && (typeof legendaryGachaTokens !== 'undefined' && legendaryGachaTokens > 0) && (typeof points !== 'undefined' && points >= (typeof gachaPrices !== 'undefined' ? gachaPrices.legendary : 0)));
        let displayPrice = (typeof mode !== 'undefined' && mode === "moder") ? "∞ БЕСПЛАТНО" : ((typeof gachaPrices !== 'undefined' ? gachaPrices.legendary : 0) + "⭐");
        let tokenDisplay = (typeof mode !== 'undefined' && mode === "moder") ? "∞" : (typeof legendaryGachaTokens !== 'undefined' ? legendaryGachaTokens : 0);
        html += '<div class="shop-item gacha-item legendary-gacha" style="border-left: 3px solid #ffd700; background: rgba(255,215,0,0.1);">';
        html += '<div><strong>🟡 Легендарная крутка</strong>';
        html += '<br><small>' + displayPrice + ' | ' + bought + '/' + max + ' за цикл | Разрешений: ' + tokenDisplay + '</small>';
        html += '<br><small style="color:#aaa;">Мин: Мифическая | Макс: Секретная (2%)</small></div>';
        html += '<div style="display:flex;gap:6px;align-items:center;flex-shrink:0;"><button type="button" class="btn" style="min-width:30px;width:30px;height:30px;padding:0;border-radius:50%;background:#443b25;color:#ffe7a0;border:1px solid rgba(255,215,0,.3);font-weight:900;" title="Шансы выпадения" onclick="showGachaOdds(&#39;legendary&#39;)">?</button><button class="btn btn-primary gacha-btn legendary-btn" onclick="performGacha(\'legendary\')" ' + (!canBuy ? 'disabled' : '') + '>Крутить</button></div>';
        html += '</div>';
    }
    {
        let bought = (typeof gachaDailyLimits !== 'undefined' && gachaDailyLimits.secret) || 0;
        let max = (typeof gachaDailyMax !== 'undefined' && gachaDailyMax.secret) || 4;
        let tokens = (typeof secretGachaTokens !== 'undefined' ? secretGachaTokens : 0);
        let freeSpins = (typeof passData !== 'undefined' && passData)
            ? Math.max(0, Math.floor(Number(passData.freeSecretGachaSpins) || 0))
            : 0;
        let isModerator = (typeof mode !== 'undefined' && mode === "moder");
        let hasFreeSpin = freeSpins > 0;
        if (tokens > 0 || hasFreeSpin || isModerator) {
            let canBuy = isModerator || hasFreeSpin ||
                (bought < max && tokens > 0 && typeof points !== 'undefined' &&
                 points >= (typeof gachaPrices !== 'undefined' ? gachaPrices.secret : 0));
            let displayPrice = isModerator ? "∞ БЕСПЛАТНО" :
                (hasFreeSpin ? "🎁 БЕСПЛАТНО" : ((typeof gachaPrices !== 'undefined' ? gachaPrices.secret : 0) + "⭐"));
            let tokenDisplay = isModerator ? "∞" : (tokens + " | бесплатно: " + freeSpins);
            html += '<div class="shop-item gacha-item secret-gacha" style="border-left: 3px solid #ff00ff; background: rgba(255,0,255,0.1);">';
            html += '<div><strong>🟣 Секретная крутка</strong>';
            html += '<br><small>' + displayPrice + ' | Разрешений: ' + tokenDisplay + '</small>';
            html += '<br><small style="color:#aaa;">Легендарная (80%) | Секретная (20%)</small></div>';
            html += '<div style="display:flex;gap:6px;align-items:center;flex-shrink:0;"><button type="button" class="btn" style="min-width:30px;width:30px;height:30px;padding:0;border-radius:50%;background:#43264a;color:#ffd9ff;border:1px solid rgba(255,0,255,.3);font-weight:900;" title="Шансы выпадения" onclick="showGachaOdds(&#39;secret&#39;)">?</button><button class="btn btn-primary gacha-btn secret-btn" onclick="performGacha(&#39;secret&#39;)" ' +
                (!canBuy ? 'disabled' : '') + '>' + (isModerator ? 'Крутить' : (hasFreeSpin ? '🎁 Крутить бесплатно' : 'Крутить')) + '</button></div>';
            html += '</div>';
        }
    }
    {
        let bought = (typeof gachaDailyLimits !== "undefined" && gachaDailyLimits.star) || 0;
        let max = (typeof gachaDailyMax !== "undefined" && gachaDailyMax.star) || 2;
        let tokens = (typeof starGachaTokens !== "undefined" ? starGachaTokens : 0);
        let freeSpins = (typeof passData !== 'undefined' && passData)
            ? Math.max(0, Math.floor(Number(passData.freeStarGachaSpins) || 0))
            : 0;
        let isModerator = (typeof mode !== "undefined" && mode === "moder");
        let ownedStarCount = Array.isArray(myCards) ? myCards.filter(function(card) { return card && card.rarity === "Звёздная"; }).length : 0;
        let hasFreeSpin = freeSpins > 0;
        let canBuy = isModerator || hasFreeSpin ||
            (tokens > 0 && bought < max && typeof points !== "undefined" &&
             points >= (typeof gachaPrices !== "undefined" ? gachaPrices.star : 50000));
        let displayPrice = isModerator
            ? "∞ БЕСПЛАТНО"
            : (hasFreeSpin ? "🎁 БЕСПЛАТНО" : ((typeof gachaPrices !== "undefined" ? gachaPrices.star : 50000) + "⭐"));
        let tokenDisplay = isModerator ? "∞" : (tokens + " | бесплатно: " + freeSpins);
        html += '<div class="shop-item gacha-item star-gacha" style="border-left:3px solid #9bdfff;background:rgba(145,205,255,.10);">';
        html += '<div><strong>🌟 Звёздная крутка</strong>';
        html += '<br><small>' + displayPrice + ' | ' + bought + '/' + max + ' за цикл | Разрешений: ' + tokenDisplay + '</small>';
        html += '<br><small style="color:#c9eaff;">Секретная (90%) | Звёздная (10%)</small>';
        html += ownedStarCount > 0
            ? '<br><small style="color:#c9eaff;">В коллекции уже ' + ownedStarCount + ' звёздных карт. Крутка продолжает выдавать новых персонажей без повторов.</small>'
            : '<br><small style="color:#aaa;">Токен: 10% шанс за победу над боссом на каждой 100-й волне</small>';
        html += '</div>';
        html += '<div style="display:flex;gap:6px;align-items:center;flex-shrink:0;"><button type="button" class="btn" style="min-width:30px;width:30px;height:30px;padding:0;border-radius:50%;background:#243c50;color:#d9f3ff;border:1px solid rgba(145,205,255,.35);font-weight:900;" title="Шансы выпадения" onclick="showGachaOdds(&#39;star&#39;)">?</button><button class="btn btn-primary gacha-btn star-btn" onclick="performGacha(&#39;star&#39;)" ' +
            (!canBuy ? 'disabled' : '') + '>' + (canBuy ? (isModerator ? 'Крутить' : (hasFreeSpin ? '🎁 Крутить бесплатно' : 'Крутить')) : (tokens <= 0 ? '🔒 Нет токена' : 'Недоступно')) + '</button></div>';
        html += '</div>';
    }
    if (!html) html = '<div style="text-align:center;color:#888;padding:20px;font-weight:bold;">🔒 Победите нового босса (каждые 50 волн) чтобы открыть легендарные и секретные крутки!</div>';
    
    if (typeof gachaLimitCooldownAt !== 'undefined' && gachaLimitCooldownAt) {
        let timeLeft = Math.max(0, 12 * 60 * 60 * 1000 - (Date.now() - gachaLimitCooldownAt));
        if (timeLeft > 0) {
            let h = Math.floor(timeLeft / 3600000);
            let m = Math.floor((timeLeft % 3600000) / 60000);
            let s = Math.floor((timeLeft % 60000) / 1000);
            html += '<div style="text-align:center;margin-top:10px;font-weight:800;color:#ffd700;font-size:13px;">⏳ До обновления лимитов: ' + h + 'ч ' + m + 'м ' + s + 'с</div>';
            html += '<div style="text-align:center;margin-top:4px;font-weight:600;color:#aaa;font-size:11px;">12 часов после исчерпания первого лимита</div>';
        } else {
            html += '<div style="text-align:center;margin-top:10px;font-weight:800;color:#2ecc71;font-size:13px;">✅ Лимиты обновляются…</div>';
        }
    } else {
        html += '<div style="text-align:center;margin-top:10px;font-weight:600;color:#aaa;font-size:12px;">⏳ Таймер на 12 часов запустится, когда закончится любой лимит.</div>';
    }
    
    container.innerHTML = html;
    if (typeof window !== 'undefined' && !window._gachaCooldownTicker) {
        window._gachaCooldownTicker = setInterval(function() {
            if (typeof gachaLimitCooldownAt !== 'undefined' && gachaLimitCooldownAt) renderGachaTab();
        }, 1000);
    }
}

function renderAll() { 
    renderMyCards(); 
    renderTeam(); 
    renderAfkTeam(); 
    renderEnemy(); 
    renderPoints(); 
    renderShop(); 
    if (typeof renderInventory === 'function') renderInventory();
    renderUpgrades(); 
    renderActiveBuffs(); 
    renderDefeatHistory(); 
    renderFreeSpins(); 
    renderAchievements(); 
    renderChallenges(); 
    renderBook(); 
    renderCheckpoints(); 
    renderRebirthInfo(); 
    renderRebirthStats(); 
    renderEvoTab(); 
    renderGlobalStats(); 
    renderModerControls(); 
    renderSettings(); 
    renderSlotsInGame(); 
    renderDailyRewards(); 
    renderPass(); 
    if (typeof renderGachaTab === 'function') renderGachaTab(); 
    if (typeof renderPowerPoints === 'function') renderPowerPoints(); 
    if (typeof renderTeamPresets === 'function') renderTeamPresets();
    updatePlayerStats(); 
    updateStatusDisplay(); 
}
