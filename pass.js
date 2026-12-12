// ========== МУЛЬТИВЕРС ПАСС v1.5 ==========
// Более щедрые и разнообразные награды; сохранены 60 этапов и прогресс.

let passData = {
    currentTier: 1,
    passExp: 0,
    claimedTiers: [],
    freeStarGachaSpins: 0,
    freeSecretGachaSpins: 0
};

function passOwnsStarCharacter() {
    if (typeof window !== "undefined" && typeof window.MBHasOwnedStarCharacter === "function") {
        return window.MBHasOwnedStarCharacter();
    }
    return Array.isArray(myCards) && myCards.some(function(card) {
        return card && card.rarity === "Звёздная";
    });
}

// Актуальные выдачи наград Мультиверс Пасса.
function passGiveStars(amount) {
    const received = Math.floor(Math.max(0, Number(amount) || 0) * getStarMult());
    points += received;
    if (points > maxPoints) maxPoints = points;
    saveAll();
    if (typeof renderPoints === "function") renderPoints();
    showFloatingText("⭐ +" + received.toLocaleString("ru-RU") + " звёзд!", "#f5af19");
    return "Получено " + received.toLocaleString("ru-RU") + " звёзд.";
}
function passGivePower(amount) {
    const received = Math.max(0, Math.floor(Number(amount) || 0));
    addPowerPoints(received);
    showFloatingText("⚡ +" + received.toLocaleString("ru-RU") + " очков силы!", "#ffd700");
    return "Получено " + received.toLocaleString("ru-RU") + " очков силы.";
}
function passGiveCards(rarity, count, icon, animationType) {
    const received = [];
    for (let i = 0; i < count; i++) {
        const card = createCard(rarity);
        if (card) { myCards.push(card); received.push(card); }
    }
    saveAll();
    if (typeof renderMyCards === "function") renderMyCards();
    if (received.length === 1 && animationType && typeof startPassGachaAnimation === "function") {
        if (typeof sfxCardObtain === "function") sfxCardObtain();
        setTimeout(function() { startPassGachaAnimation(received[0], animationType); }, 100);
    }
    showFloatingText(icon + " Получено карт: " + received.length + " · " + rarity, "#d8c5ff");
    return "Получено карт: " + received.length + " (" + rarity + ").";
}
function passGiveTokens(type, amount) {
    const count = Math.max(0, Math.floor(Number(amount) || 0));
    if (type === "secret") secretGachaTokens = (Number(secretGachaTokens) || 0) + count;
    else legendaryGachaTokens = (Number(legendaryGachaTokens) || 0) + count;
    saveAll();
    if (typeof renderGachaTab === "function") renderGachaTab();
    showFloatingText((type === "secret" ? "💎" : "🎰") + " +" + count + " токенов!", type === "secret" ? "#ff00ff" : "#ffd700");
    return "Получено токенов: " + count + ".";
}
function passGiveFreeSpins(type, amount) {
    const key = type === "star" ? "freeStarGachaSpins" : "freeSecretGachaSpins";
    passData[key] = Math.max(0, Math.floor(Number(passData[key]) || 0)) + Math.max(0, Math.floor(Number(amount) || 0));
    saveAll();
    if (typeof renderGachaTab === "function") renderGachaTab();
    showFloatingText((type === "star" ? "🌟" : "💎") + " Бесплатные крутки: +" + amount, "#d9c5ff");
    return "Получено бесплатных круток: " + amount + ".";
}
function passGiveItem(id, count, label, icon) {
    if (typeof addItem !== "function" || typeof ITEMS === "undefined" || !ITEMS[id]) {
        showFloatingText("Предмет для этой награды недоступен.", "#ff7777");
        return "Предмет недоступен.";
    }
    addItem(id, count);
    showFloatingText(icon + " Получено: " + label + " ×" + count, "#8bd8ff");
    return "Получено: " + label + " ×" + count + ".";
}
function passGiveBuff(buffId, duration, label, icon) {
    if (typeof stackBuff === "function") stackBuff(buffId, duration);
    else { activeBuffs[buffId] = Date.now() + duration; saveAll(); if (typeof renderActiveBuffs === "function") renderActiveBuffs(); }
    if (typeof updatePlayerStats === "function") updatePlayerStats();
    showFloatingText(icon + " " + label + " активировано!", "#8bd8ff");
    return label + " активировано.";
}
function passGiveFatigueGuard() {
    fatigue = 0;
    if (typeof stackBuff === "function") stackBuff("fatigueImmune", 3600000);
    else activeBuffs.fatigueImmune = Date.now() + 3600000;
    if (typeof updateFatigue === "function") updateFatigue();
    if (typeof renderActiveBuffs === "function") renderActiveBuffs();
    saveAll();
    showFloatingText("🛡️ Усталость сброшена. Иммунитет на 1 час!", "#2ecc71");
    return "Усталость сброшена, иммунитет действует 1 час.";
}
function passOpenDropLuckChoice(selectionType, multiplier) {
    if (typeof mbGetDropLuckPotionOptions !== "function") {
        showFloatingText("Зелье выбора сейчас недоступно.", "#ff7777"); return;
    }
    const options = mbGetDropLuckPotionOptions(selectionType);
    if (!options.length) { showFloatingText("Нет доступных вариантов для зелья.", "#ff7777"); return; }
    const isCharacter = selectionType === "characterDropLuck";
    const title = isCharacter ? "🧪 Выбери персонажа" : "🍀 Выбери редкость";
    const mult = String(multiplier).replace(".", ",");
    let html = '<h2>' + title + ' ×' + mult + '</h2><p style="color:#aaa;font-size:12px;">Эффект действует 30 минут.</p>';
    if (isCharacter) html += '<input id="passDropPotionSearch" type="text" placeholder="Найти персонажа..." oninput="passFilterDropLuckOptions()" style="width:100%;margin-bottom:8px;padding:9px;border-radius:8px;">';
    html += '<div id="passDropPotionOptionList" style="max-height:360px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;">';
    options.forEach(function(option, index) {
        const safeName = typeof escapeHtml === "function" ? escapeHtml(option.name) : option.name;
        const safeRarity = typeof escapeHtml === "function" ? escapeHtml(option.rarity) : option.rarity;
        const search = typeof escapeHtml === "function" ? escapeHtml((option.name + " " + option.rarity).toLowerCase()) : (option.name + " " + option.rarity).toLowerCase();
        html += '<button type="button" class="team-select-item mb-drop-potion-option" data-search="' + search + '" onclick="passApplyDropLuckPotion(\'' + selectionType + '\',' + index + ',' + multiplier + ')"><span>' + (isCharacter ? safeName + ' · ' : '') + safeRarity + '</span><b>×' + mult + '</b></button>';
    });
    html += '</div><button class="btn" style="width:100%;margin-top:10px;" onclick="closeModal()">Отмена</button>';
    const modal = document.getElementById("modalContent"), overlay = document.getElementById("modalOverlay");
    if (modal) modal.innerHTML = html;
    if (overlay) overlay.style.display = "flex";
}
function passFilterDropLuckOptions() {
    const input = document.getElementById("passDropPotionSearch"), query = input ? input.value.trim().toLowerCase() : "";
    document.querySelectorAll("#passDropPotionOptionList .mb-drop-potion-option").forEach(function(option) {
        const label = String(option.getAttribute("data-search") || "");
        option.style.display = !query || label.indexOf(query) !== -1 ? "flex" : "none";
    });
}
function passApplyDropLuckPotion(selectionType, optionIndex, multiplier) {
    const options = typeof mbGetDropLuckPotionOptions === "function" ? mbGetDropLuckPotionOptions(selectionType) : [];
    const target = options[Number(optionIndex)];
    if (!target) return;
    const expiresAt = Date.now() + 1800000, value = Number(multiplier) === 1.5 ? 1.5 : 2;
    if (selectionType === "characterDropLuck") {
        mbCharacterDropPotion = { name: target.name, rarity: target.rarity, expiresAt: expiresAt, multiplier: value };
        showFloatingText("🧪 Шанс персонажа ×" + String(value).replace(".", ",") + ": " + target.name, "#d3a6ff");
    } else if (selectionType === "rarityDropLuck") {
        mbRarityDropPotion = { rarity: target.rarity, expiresAt: expiresAt, multiplier: value };
        showFloatingText("🍀 Шанс редкости ×" + String(value).replace(".", ",") + ": " + target.rarity, "#d3a6ff");
    } else return;
    closeModal(); saveAll();
    if (typeof renderActiveBuffs === "function") renderActiveBuffs();
    if (typeof updatePlayerStats === "function") updatePlayerStats();
}
const passRewards = [
    { name: "1 000 ⭐", icon: "⭐", apply() { return passGiveStars(1000); } },
    { name: "500 ⚡ очков силы", icon: "⚡", apply() { return passGivePower(500); } },
    { name: "3 яблока + 1 мёд", icon: "🍏🍯", apply() { passGiveItem("apple", 3, "Яблоко", "🍏"); passGiveItem("honey", 1, "Мёд", "🍯"); return "Получено 3 яблока и 1 мёд."; } },
    { name: "1 редкая карта", icon: "🔵", apply() { return passGiveCards("Редкая", 1, "🔵"); } },
    { name: "1 000 ⚡ очков силы", icon: "⚡", apply() { return passGivePower(1000); } },
    { name: "2 000 ⭐", icon: "⭐", apply() { return passGiveStars(2000); } },
    { name: "Зелье двойных звёзд · 15 мин", icon: "🌟", apply() { return passGiveBuff("doubleStars", 900000, "Двойное получение звёзд на 15 минут", "🌟"); } },
    { name: "2 ледяных осколка", icon: "🧊🧊", apply() { return passGiveItem("ice", 2, "Лёд", "🧊"); } },
    { name: "1 эпическая карта", icon: "🟣", apply() { return passGiveCards("Эпик", 1, "🟣"); } },
    { name: "1 000 ⚡ очков силы", icon: "⚡", apply() { return passGivePower(1000); } },
    { name: "3 000 ⭐", icon: "⭐", apply() { return passGiveStars(3000); } },
    { name: "1 мифическая карта", icon: "🔴", apply() { return passGiveCards("Мифическая", 1, "🔴"); } },
    { name: "Урон ×2 · 15 мин", icon: "💥", apply() { return passGiveBuff("doubleDamage", 900000, "Урон ×2 на 15 минут", "💥"); } },
    { name: "2 редкие карты", icon: "🔵🔵", apply() { return passGiveCards("Редкая", 2, "🔵"); } },
    { name: "1 500 ⚡ очков силы", icon: "⚡", apply() { return passGivePower(1500); } },
    { name: "5 000 ⭐", icon: "⭐", apply() { return passGiveStars(5000); } },
    { name: "Настой выбора персонажа ×1,5", icon: "🧪", apply() { passOpenDropLuckChoice("characterDropLuck", 1.5); return "Настой выбора персонажа ×1,5 на 30 минут."; } },
    { name: "1 легендарная карта", icon: "🟡", apply() { return passGiveCards("Легендарная", 1, "🟡", "legendary"); } },
    { name: "Бесплатный Препарат V", icon: "💉", apply() { if (typeof showCompoundVModalFree === "function") showCompoundVModalFree(); showFloatingText("💉 Выбери героя для Препарата V!", "#b77bff"); return "Бесплатный Препарат V."; } },
    { name: "2 000 ⚡ + 2 000 ⭐", icon: "⚡⭐", apply() { passGivePower(2000); passGiveStars(2000); return "Получено 2 000 очков силы и 2 000 звёзд."; } },
    { name: "2 легендарных токена", icon: "🎰🎰", apply() { return passGiveTokens("legendary", 2); } },
    { name: "Тройные звёзды · 20 мин", icon: "🌟🌟", apply() { return passGiveBuff("tripleStars", 1200000, "Тройное получение звёзд на 20 минут", "🌟"); } },
    { name: "1 легендарная карта", icon: "🟡", apply() { return passGiveCards("Легендарная", 1, "🟡", "legendary"); } },
    { name: "10 000 ⭐", icon: "⭐", apply() { return passGiveStars(10000); } },
    { name: "3 000 ⚡ очков силы", icon: "⚡", apply() { return passGivePower(3000); } },
    { name: "3 мёда", icon: "🍯🍯🍯", apply() { return passGiveItem("honey", 3, "Мёд", "🍯"); } },
    { name: "3 мифические карты", icon: "🔴🔴🔴", apply() { return passGiveCards("Мифическая", 3, "🔴"); } },
    { name: "Пальцы Сукуны · бесплатно", icon: "🗿", apply() { hasSukunaFingers = true; saveAll(); if (typeof renderShop === "function") renderShop(); if (typeof updatePlayerStats === "function") updatePlayerStats(); if (typeof showSukunaModal === "function") showSukunaModal(); showFloatingText("🗿 Выбери героя для Пальцев Сукуны!", "#ff5b67"); return "Бесплатные Пальцы Сукуны."; } },
    { name: "15 000 ⭐", icon: "⭐", apply() { return passGiveStars(15000); } },
    {
        name: "4 000 ⚡ + 2 легендарные карты", icon: "⚡🟡",
        apply() {
            passGivePower(4000);
            passGiveCards("Легендарная", 2, "🟡");
            legendaryGachaTokens = (Number(legendaryGachaTokens) || 0) + 1;
            saveAll(); if (typeof renderGachaTab === "function") renderGachaTab();
            return "Получено 4 000 очков силы, 2 легендарные карты и 1 легендарный токен.";
        }
    },
    { name: "Максимальное HP ×3 · 15 мин", icon: "❤️‍🔥", apply() { return passGiveBuff("tripleHp", 900000, "Максимальное HP ×3 на 15 минут", "❤️‍🔥"); } },
    { name: "2 секретных токена", icon: "💎💎", apply() { return passGiveTokens("secret", 2); } },
    { name: "20 000 ⭐", icon: "⭐", apply() { return passGiveStars(20000); } },
    { name: "1 секретная карта", icon: "💎", apply() { return passGiveCards("Секретная", 1, "💎", "secret"); } },
    { name: "7 500 ⚡ очков силы", icon: "⚡", apply() { return passGivePower(7500); } },
    { name: "3 эпические карты + 5 000 ⭐", icon: "🟣⭐", apply() { passGiveCards("Эпик", 3, "🟣"); passGiveStars(5000); return "Получено 3 эпические карты и 5 000 звёзд."; } },
    { name: "5 000 ⚡ + 3 легендарных токена", icon: "⚡🎰", apply() { passGivePower(5000); passGiveTokens("legendary", 3); return "Получено 5 000 очков силы и 3 легендарных токена."; } },
    { name: "Тройной опыт · 30 мин", icon: "📊", apply() { return passGiveBuff("tripleExp", 1800000, "Тройной опыт на 30 минут", "📊"); } },
    { name: "Настой удачи редкости ×1,5", icon: "🍀", apply() { passOpenDropLuckChoice("rarityDropLuck", 1.5); return "Настой удачи редкости ×1,5 на 30 минут."; } },
    { name: "30 000 ⭐", icon: "⭐", apply() { return passGiveStars(30000); } },
    { name: "3 секретных токена", icon: "💎💎💎", apply() { return passGiveTokens("secret", 3); } },
    { name: "Урон ×4 · 10 мин", icon: "💥🔥", apply() { return passGiveBuff("quadDamage", 600000, "Урон ×4 на 10 минут", "💥"); } },
    { name: "5 мифических карт", icon: "🔴🔴🔴🔴🔴", apply() { return passGiveCards("Мифическая", 5, "🔴"); } },
    { name: "Ключ Живого Камня", icon: "🔑", apply() { return passGiveItem("key", 1, "Ключ Живого Камня", "🔑"); } },
    { name: "50 000 ⭐", icon: "⭐", apply() { return passGiveStars(50000); } },
    { name: "5 легендарных токенов", icon: "🎰🎰🎰🎰🎰", apply() { return passGiveTokens("legendary", 5); } },
    { name: "Урон ×3 · 15 мин", icon: "💥💥", apply() { return passGiveBuff("tripleDamage", 900000, "Урон ×3 на 15 минут", "💥"); } },
    { name: "2 секретные карты", icon: "💎💎", apply() { return passGiveCards("Секретная", 2, "💎"); } },
    { name: "3 легендарные карты + 20 000 ⭐", icon: "🟡🟡⭐", apply() { passGiveCards("Легендарная", 3, "🟡"); passGiveStars(20000); return "Получено 3 легендарные карты и 20 000 звёзд."; } },
    { name: "5 секретных токенов", icon: "💎💎💎💎💎", apply() { return passGiveTokens("secret", 5); } },
    { name: "6 порций жареного мяса", icon: "🍖×6", apply() { return passGiveItem("cooked_meat", 6, "Жареное мясо", "🍖"); } },
    { name: "4 000 ⚡ + 2 бесплатные секретные крутки", icon: "⚡💎", apply() { passGivePower(4000); passGiveFreeSpins("secret", 2); return "Получено 4 000 очков силы и 2 бесплатные секретные крутки."; } },
    { name: "Секретный настой выбора персонажа ×2", icon: "🧪💎", apply() { passOpenDropLuckChoice("characterDropLuck", 2); return "Секретный настой выбора персонажа ×2 на 30 минут."; } },
    { name: "100 000 ⭐", icon: "⭐", apply() { return passGiveStars(100000); } },
    { name: "5 секретных + 5 легендарных токенов", icon: "💎🎰", apply() { passGiveTokens("secret", 5); passGiveTokens("legendary", 5); return "Получено 5 секретных и 5 легендарных токенов."; } },
    { name: "Иммунитет к усталости · 1 час", icon: "🛡️", apply() { return passGiveFatigueGuard(); } },
    { name: "3 секретные карты", icon: "💎💎💎", apply() { return passGiveCards("Секретная", 3, "💎"); } },
    { name: "200 000 ⭐", icon: "⭐", apply() { return passGiveStars(200000); } },
    { name: "5 секретных + 10 легендарных токенов", icon: "💎🎰", apply() { passGiveTokens("secret", 5); passGiveTokens("legendary", 10); return "Получено 5 секретных и 10 легендарных токенов."; } },
    {
        get name() { return passOwnsStarCharacter() ? "6 бесплатных секретных круток" : "3 бесплатные звёздные крутки"; },
        get icon() { return passOwnsStarCharacter() ? "💎💎💎💎💎💎" : "🌟🌟🌟"; },
        apply() {
            const ownsStar = passOwnsStarCharacter();
            if (ownsStar) passData.freeSecretGachaSpins = Math.max(0, Math.floor(Number(passData.freeSecretGachaSpins) || 0)) + 6;
            else passData.freeStarGachaSpins = Math.max(0, Math.floor(Number(passData.freeStarGachaSpins) || 0)) + 3;
            saveAll(); if (typeof renderGachaTab === "function") renderGachaTab();
            showFloatingText(ownsStar ? "💎 +6 бесплатных секретных круток!" : "🌟 +3 бесплатные звёздные крутки!", ownsStar ? "#ff00ff" : "#c9eaff");
            return ownsStar ? "Получено 6 бесплатных секретных круток!" : "Получено 3 бесплатные звёздные крутки!";
        }
    }
];

// ★ ФИКС: сохраняем позицию скролла ДО перерисовки и восстанавливаем ПОСЛЕ ★
let _passScrollPosition = 0;

function savePassScroll() {
    let container = document.getElementById("passTiersList");
    if (container) _passScrollPosition = container.scrollTop;
}

function restorePassScroll() {
    let container = document.getElementById("passTiersList");
    if (container) container.scrollTop = _passScrollPosition;
}

function getPassExpNeeded(tier) {
    return Math.floor((10 + Math.pow(tier - 1, 1.5) * 3) * 5);
}

function updatePassProgressUI() {
    let tierLabel = document.getElementById("passCurrentTierLabel");
    if (!tierLabel || !passData) return;

    tierLabel.textContent = "Этап " + passData.currentTier + " из 60";
    let expLabel = document.getElementById("passExpLabel");
    let progressFill = document.getElementById("passProgressFill");
    if (passData.currentTier >= 60) {
        if (expLabel) expLabel.textContent = "Пасс полностью завершён";
        if (progressFill) progressFill.style.width = "100%";
        return;
    }

    let nextExp = getPassExpNeeded(passData.currentTier);
    let progressPercent = Math.min(100, Math.floor((passData.passExp / nextExp) * 100));
    if (expLabel) expLabel.textContent = "Опыт: " + passData.passExp + " / " + nextExp;
    if (progressFill) progressFill.style.width = progressPercent + "%";
}

function addPassExp(amount) {
    if (!passData) return;
    if (activeBuffs["doubleExp"] && activeBuffs["doubleExp"] > Date.now()) {
        amount *= 2;
    }

    let previousTier = passData.currentTier;
    passData.passExp += amount;
    while (passData.currentTier < 60) {
        let needed = getPassExpNeeded(passData.currentTier);
        if (passData.passExp >= needed) {
            passData.passExp -= needed;
            passData.currentTier++;
            showFloatingText("🎫 Пасс: этап " + passData.currentTier + "!", "#ffd700");
        } else {
            break;
        }
    }

    if (window.MBIsPhoneGraphicsMode && window.MBIsPhoneGraphicsMode()) {
        // saveAll coalesces repeated phone-mode writes into one short save window.
        saveAll();
        let passSubTab = document.getElementById("passSubTab");
        if (passSubTab && passSubTab.classList.contains("active")) {
            if (passData.currentTier !== previousTier) renderPass();
            else updatePassProgressUI();
        }
        return;
    }

    saveAll();
    renderPass();
}

function startPassGachaAnimation(card, type) {
    let availableRarities = [];
    switch(type) {
        case "legendary": availableRarities = ["Мифическая", "Легендарная", "Секретная"]; break;
        case "secret": availableRarities = ["Легендарная", "Секретная"]; break;
        default: availableRarities = ["Эпик", "Мифическая", "Легендарная"];
    }
    let fakeCards = [];
    for (let i = 0; i < 8; i++) {
        let randomRarity = availableRarities[Math.floor(Math.random() * availableRarities.length)];
        let fc = createCard(randomRarity);
        if (fc) fakeCards.push(fc);
    }
    fakeCards.push(card);
    
    let modalContent = document.getElementById("modalContent");
    let modalOverlay = document.getElementById("modalOverlay");
    if (!modalContent || !modalOverlay) return;
    modalOverlay.style.display = "flex";
    
    let index = 0;
    let totalFlashes = 20;
    let flashCount = 0;
    let speed = 80;
    
    function flashNextCard() {
        if (flashCount >= totalFlashes) {
            modalContent.innerHTML = '<h2>🎰 Выпала карта!</h2>' + getCardResultHTML(card) + '<button class="btn btn-primary" style="width:100%;padding:12px;margin-top:15px;" onclick="closeModal()">ЗАБРАТЬ</button>';
            return;
        }
        let currentCard = fakeCards[index % fakeCards.length];
        let rarityColor = typeof getRarityColor === 'function' ? getRarityColor(currentCard.rarity) : "#fff";
        modalContent.innerHTML = '<h2>🎰 Крутка Пасса...</h2>' +
            '<div style="text-align:center;padding:10px;">' +
            '<div style="font-size:48px;margin-bottom:10px;">🎴</div>' +
            '<div style="font-size:28px;font-weight:900;color:' + rarityColor + ';text-shadow: 0 0 20px ' + rarityColor + ';margin-bottom:8px;">' + (typeof escapeHtml === 'function' ? escapeHtml(currentCard.name) : currentCard.name) + '</div>' +
            '<div class="rarity-tag ' + (typeof rarityColors !== 'undefined' ? rarityColors[currentCard.rarity] : '') + '" style="font-size:16px;padding:8px 20px;">' + currentCard.rarity + '</div>' +
            '<div style="margin-top:12px;font-size:16px;">💪 ' + currentCard.damage + ' ❤️ ' + currentCard.hp + '</div>' +
            '</div>' +
            '<button class="btn" style="width:100%;padding:8px;margin-top:10px;background:#e74c3c;border:none;color:white;font-weight:bold;" onclick="closeModal()">⏭️ ПРОПУСТИТЬ</button>';
        index++;
        flashCount++;
        if (flashCount > totalFlashes * 0.7) speed += 40;
        else if (flashCount > totalFlashes * 0.5) speed += 20;
        else if (flashCount > totalFlashes * 0.3) speed += 10;
        setTimeout(flashNextCard, speed);
    }
    flashNextCard();
}

function claimPassReward(tier) {
    if (tier < 1 || tier > 60) return;
    if (tier > passData.currentTier && (mode !== "moder" || !moderUnlocked)) {
        alert("🔒 Этот этап ещё не открыт! Нужно набрать больше опыта.");
        return;
    }
    if (passData.claimedTiers.includes(tier)) {
        alert("✅ Вы уже получили награду за этот этап!");
        return;
    }
    // ★ СОХРАНЯЕМ ПОЗИЦИЮ СКРОЛЛА ★
    savePassScroll();
    
    let reward = passRewards[tier - 1];
    let claimedRewardDetail = reward.apply();
    passData.claimedTiers.push(tier);
    saveAll();
    renderPass();
    
    // ★ ВОССТАНАВЛИВАЕМ ПОЗИЦИЮ СКРОЛЛА ПОСЛЕ ПЕРЕРИСОВКИ ★
    setTimeout(function() { restorePassScroll(); }, 0);
    
    if (tier === 60) {
        setTimeout(() => {
            alert("🎉 ПОЗДРАВЛЯЕМ! 🎉\n\nВы завершили Мультиверс Пасс!\nВсе 60 этапов пройдены!\n\n" + (claimedRewardDetail || "Финальная награда получена.") + "\n\nСпасибо за игру!");
        }, 7000);
    }
}

function resetPass() {}

function showCompoundVModalFree() {
    let html = '<h2>💉 Бесплатный Препарат V</h2><div style="max-height:300px;overflow-y:auto;">';
    if (!team.length) {
        html += '<p style="color:#888;">Нет героев в команде.</p>';
    } else {
        team.forEach((idx, s) => {
            let cd = myCards[idx];
            if (!cd) return;
            let hasV = hasCompoundV[cd.name] || false;
            html += '<div class="team-select-item ' + (hasV ? 'disabled' : '') + '" onclick="' + (hasV ? '' : 'applyCompoundVFree(\'' + cd.name.replace(/'/g, "\\'") + '\')') + '"><span>' + escapeHtml(cd.name) + '</span><span>' + (hasV ? '✅ Куплен' : '▶ Выбрать (БЕСПЛАТНО)') + '</span></div>';
        });
    }
    html += '</div><button class="btn" style="width:100%;margin-top:10px;background:#e74c3c;" onclick="closeModal()">Отмена</button>';
    let el = document.getElementById("modalContent");
    if (el) el.innerHTML = html;
    el = document.getElementById("modalOverlay");
    if (el) el.style.display = "flex";
}

function applyCompoundVFree(name) {
    if (hasCompoundV[name]) return;
    hasCompoundV[name] = true;
    saveAll();
    renderAll();
    updatePlayerStats();
    closeModal();
    showFloatingText("💉 Препарат V: " + name + " (бесплатно)!", "#9b59b6");
}

// ★ ФИКС: renderPass() теперь сохраняет и восстанавливает скролл ★
function renderPass() {
    let container = document.getElementById("passContent");
    if (!container) return;
    
    // ★ СОХРАНЯЕМ ПОЗИЦИЮ СКРОЛЛА ДО ПЕРЕРИСОВКИ ★
    let oldTiersList = document.getElementById("passTiersList");
    let savedScroll = oldTiersList ? oldTiersList.scrollLeft : _passScrollPosition;
    _passScrollPosition = savedScroll;
    
    let html = '';
    let nextExp = getPassExpNeeded(passData.currentTier);
    let progressPercent = passData.currentTier >= 60 ? 100 : Math.min(100, Math.floor((passData.passExp / nextExp) * 100));
    
    html += '<div style="text-align:center;margin-bottom:15px;">';
    html += '<div style="font-size:24px;font-weight:900;color:#ffd700;">🎫 МУЛЬТИВЕРС ПАСС</div>';
    html += '<div id="passCurrentTierLabel" style="font-size:16px;font-weight:800;margin-top:5px;">Этап ' + passData.currentTier + ' из 60</div>';
    if (passData.currentTier < 60) {
        html += '<div id="passExpLabel" style="margin-top:8px;font-size:13px;">Опыт: ' + passData.passExp + ' / ' + nextExp + '</div>';
        html += '<div style="background:rgba(0,0,0,0.5);border-radius:10px;margin:8px 0;height:12px;"><div id="passProgressFill" style="width:' + progressPercent + '%;background:linear-gradient(90deg, #ffd700, #ff8c00);height:12px;border-radius:10px;transition:width 0.5s;"></div></div>';
    } else {
        html += '<div style="margin-top:8px;font-size:16px;color:#ffd700;font-weight:900;">🎉 ПАСС ПОЛНОСТЬЮ ЗАВЕРШЁН! 🎉</div>';
    }
    html += '<div style="font-size:12px;color:#aaa;">💡 Опыт начисляется за клики, победы и убийства боссов</div>';
    html += '</div>';
    
    html += '<div style="display:flex;flex-direction:row;gap:10px;padding:4px 2px 12px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x proximity;" id="passTiersList">';
    for (let i = 0; i < passRewards.length; i++) {
        let tier = i + 1;
        let reward = passRewards[i];
        let unlocked = tier <= passData.currentTier || (mode === "moder" && moderUnlocked);
        let claimed = passData.claimedTiers.includes(tier);
        let isCurrent = tier === passData.currentTier;
        
        let bgColor = claimed ? 'rgba(46, 204, 113, 0.15)' : (unlocked ? (isCurrent ? 'rgba(245, 175, 25, 0.2)' : 'rgba(255,255,255,0.05)') : 'rgba(255,255,255,0.02)');
        let borderColor = claimed ? '#2ecc71' : (unlocked ? (isCurrent ? '#f5af19' : 'rgba(255,255,255,0.15)') : 'rgba(255,255,255,0.05)');
        let opacity = unlocked ? '1' : '0.4';
        
        html += '<div style="display:flex;flex:0 0 260px;flex-direction:column;align-items:stretch;justify-content:space-between;gap:10px;padding:14px;background:' + bgColor + ';border:2px solid ' + borderColor + ';border-radius:14px;opacity:' + opacity + ';transition:all 0.2s;min-height:170px;box-sizing:border-box;scroll-snap-align:start;">';
        html += '<div style="font-size:30px;min-height:38px;text-align:center;">' + reward.icon + '</div>';
        html += '<div style="flex:1;min-width:0;text-align:center;">';
        html += '<div style="font-weight:800;font-size:13px;">Этап ' + tier + ': ' + reward.name + '</div>';
        html += '<div style="font-size:11px;color:#aaa;margin-top:3px;">' + (claimed ? 'Награда получена' : (unlocked ? 'Награда доступна' : 'Откроется по мере прокачки пасса')) + '</div>';
        html += '</div>';
        if (claimed) {
            html += '<div style="font-size:16px;color:#2ecc71;">✅</div>';
        } else if (unlocked) {
            html += '<button class="btn btn-primary" style="padding:4px 12px;font-size:11px;cursor:pointer;pointer-events:auto;" onclick="event.stopPropagation();claimPassReward(' + tier + ')">Забрать</button>';
        } else {
            html += '<div style="font-size:16px;color:#aaa;">🔒</div>';
        }
        html += '</div>';
    }
    html += '</div>';
    
    container.innerHTML = html;
    
    // ★ ВОССТАНАВЛИВАЕМ СКРОЛЛ ПОСЛЕ ВСТАВКИ HTML ★
    let newTiersList = document.getElementById("passTiersList");
    if (newTiersList) {
        newTiersList.scrollLeft = savedScroll;
        // Запоминаем позицию при скролле пользователем
        newTiersList.addEventListener('scroll', function() {
            _passScrollPosition = newTiersList.scrollLeft;
        });
    }
}
