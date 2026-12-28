// ========== МУЛЬТИВЕРС ПАСС v1.5 ==========
// Более щедрые и разнообразные награды; сохранены 60 этапов и прогресс.

let passData = {
    currentTier: 1,
    passExp: 0,
    claimedTiers: [],
    freeStarGachaSpins: 0,
    freeSecretGachaSpins: 0,
    freeCompoundVouchers: 0,
    rewardSwap35_44_v1: true
};

let passBatchClaiming = false;
let passBatchFollowups = [];
let passBatchFollowupTimer = null;
let passBatchWaitingForModal = false;
let passActiveClaimTier = null;
window.MBPassSelectionCallbacks = window.MBPassSelectionCallbacks || { dropLuck:null, compoundV:null, sukuna:null };
window.MBClearPassSelectionCallbacks = function() {
    window.MBPassSelectionCallbacks.dropLuck = null;
    window.MBPassSelectionCallbacks.compoundV = null;
    window.MBPassSelectionCallbacks.sukuna = null;
};
function passGetActiveClaimCompletion() {
    const tier = Number(passActiveClaimTier) || 0;
    return tier > 0 ? function() { passCompletePendingClaim(tier); } : null;
}
function passPendingChoiceResult(callback) {
    return typeof callback === "function" ? { passPendingChoice:true } : null;
}
function passCompletePendingClaim(tier) {
    tier = Math.floor(Number(tier) || 0);
    if (tier < 1 || tier > passRewards.length || !passData || !Array.isArray(passData.claimedTiers)) return false;
    if (passData.claimedTiers.includes(tier)) return false;
    passData.claimedTiers.push(tier);
    saveAll();
    renderPass();
    showFloatingText("✅ Награда этапа " + tier + " засчитана после выбора!", "#8bd8ff");
    return true;
}
let _passGachaAnimationTimer = null;
let _passGachaAnimationToken = 0;

function passStopGachaAnimation() {
    _passGachaAnimationToken++;
    if (_passGachaAnimationTimer !== null) {
        clearTimeout(_passGachaAnimationTimer);
        _passGachaAnimationTimer = null;
    }
}
window.MBStopPassGachaAnimation = passStopGachaAnimation;

function passQueueBatchFollowup(action) {
    if (typeof action === "function") passBatchFollowups.push(action);
}
function passRunNextBatchFollowup() {
    if (passBatchClaiming || passBatchWaitingForModal) return;
    if (passBatchFollowupTimer !== null) {
        clearTimeout(passBatchFollowupTimer);
        passBatchFollowupTimer = null;
    }
    if (!passBatchFollowups.length) return;
    const action = passBatchFollowups.shift();
    passBatchWaitingForModal = true;
    try {
        action();
    } catch (error) {
        console.error("[Мультиверс Пасс] Не удалось открыть окно награды:", error);
        passBatchWaitingForModal = false;
    }
    const overlay = document.getElementById("modalOverlay");
    if (!overlay || overlay.style.display !== "flex") {
        passBatchWaitingForModal = false;
        if (passBatchFollowups.length) passBatchFollowupTimer = setTimeout(passRunNextBatchFollowup, 120);
    }
}
function passHandleBatchFollowupModalClosed() {
    if (!passBatchWaitingForModal) return;
    passBatchWaitingForModal = false;
    if (passBatchFollowupTimer !== null) {
        clearTimeout(passBatchFollowupTimer);
        passBatchFollowupTimer = null;
    }
    if (passBatchFollowups.length) passBatchFollowupTimer = setTimeout(passRunNextBatchFollowup, 120);
    else showFloatingText("✅ Все дополнительные выборы наград завершены.", "#8bd8ff");
}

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
        const playAnimation = function() {
            if (typeof sfxCardObtain === "function") sfxCardObtain();
            startPassGachaAnimation(received[0], animationType);
        };
        if (passBatchClaiming) passQueueBatchFollowup(playAnimation);
        else playAnimation();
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

function passGiveCompoundVFree(onSelected) {
    const completion = typeof onSelected === "function" ? onSelected : passGetActiveClaimCompletion();
    if (!completion) {
        passData.freeCompoundVouchers = Math.max(0, Math.floor(Number(passData.freeCompoundVouchers) || 0)) + 1;
        saveAll();
        if (typeof renderShop === "function") renderShop();
        if (typeof showCompoundVModalFree === "function") showCompoundVModalFree();
        return "Получен бесплатный Препарат V.";
    }
    const open = function() { showCompoundVModalFree(completion); };
    if (passBatchClaiming) passQueueBatchFollowup(open);
    else open();
    return passPendingChoiceResult(completion);
}
function passGiveSukunaFingers(onSelected) {
    const completion = typeof onSelected === "function" ? onSelected : passGetActiveClaimCompletion();
    const open = function() { showSukunaModal(completion); };
    if (passBatchClaiming) passQueueBatchFollowup(open);
    else open();
    return passPendingChoiceResult(completion);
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


function passGiveLegendaryWeaponGacha() {
    const open = function() {
        if (typeof window.performLegendaryWeaponGacha !== "function" ||
            typeof window.MBGetLegendaryWeaponPool !== "function" ||
            !window.MBGetLegendaryWeaponPool().length) {
            showFloatingText("Легендарная оружейная гача сейчас недоступна.", "#ff7777");
            return;
        }
        window.performLegendaryWeaponGacha(true);
    };
    if (passBatchClaiming) passQueueBatchFollowup(open);
    else open();
    return "Открыта легендарная оружейная гача. Выпадет случайное легендарное оружие.";
}

function passGiveWeapon(weaponId) {
    const recipes = typeof window !== "undefined" && Array.isArray(window.WEAPON_RECIPES)
        ? window.WEAPON_RECIPES : [];
    const recipe = recipes.find(function(item) {
        return item && item.id === weaponId;
    });
    const storage = typeof window !== "undefined" && typeof window.getWeaponStorage === "function"
        ? window.getWeaponStorage() : null;

    if (!recipe || !Array.isArray(storage) ||
        typeof window.saveCraftingData !== "function") {
        showFloatingText("Легендарное оружие для награды пропуска недоступно.", "#ff7777");
        return "Легендарное оружие временно недоступно.";
    }

    // Повторяем структуру предмета, создаваемого обычной системой крафта,
    // но кладём его в хранилище, не заменяя экипированное оружие.
    const weapon = JSON.parse(JSON.stringify(recipe));
    weapon.uid = Date.now() + Math.random() + Math.random();
    weapon.craftedAt = Date.now();
    storage.push(weapon);

    window.saveCraftingData();
    if (typeof window.renderInventory === "function") window.renderInventory();
    if (typeof updatePlayerStats === "function") updatePlayerStats();
    if (typeof sfxCardObtain === "function") sfxCardObtain();
    showFloatingText("🔫 Получено легендарное оружие: " + weapon.name, "#ffd36e");
    return "Получено легендарное оружие: " + weapon.name + ". Добавлено в хранилище оружия.";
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
function passOpenDropLuckChoice(selectionType, multiplier, onSelected) {
    const completion = typeof onSelected === "function" ? onSelected : passGetActiveClaimCompletion();
    const open = function() {
    if (typeof window.MBCancelModalAnimations === "function") window.MBCancelModalAnimations();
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
        const search = typeof escapeHtml === "function" ? escapeHtml(option.name.toLowerCase()) : option.name.toLowerCase();
        const label = isCharacter ? safeName : (typeof escapeHtml === "function" ? escapeHtml(option.rarity) : option.rarity);
        const chooseAction = "passApplyDropLuckPotion(" + String.fromCharCode(39) + selectionType + String.fromCharCode(39) + "," + index + "," + multiplier + ")";
        html += '<button type="button" class="team-select-item mb-drop-potion-option" data-search="' + search + '" onclick="' + chooseAction + '"><span>' + label + '</span>' + (isCharacter ? '' : '<b>×' + mult + '</b>') + '</button>';
    });
    html += '</div><button class="btn" style="width:100%;margin-top:10px;" onclick="closeModal()">Отмена</button>';
    const modal = document.getElementById("modalContent"), overlay = document.getElementById("modalOverlay");
    if (modal) modal.innerHTML = html;
    if (overlay) {
        window.MBPassSelectionCallbacks.dropLuck = completion;
        overlay.style.display = "flex";
    }
    };
    if (passBatchClaiming) passQueueBatchFollowup(open);
    else open();
    return passPendingChoiceResult(completion);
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
    const completion = window.MBPassSelectionCallbacks.dropLuck;
    window.MBPassSelectionCallbacks.dropLuck = null;
    closeModal(); saveAll();
    if (typeof renderActiveBuffs === "function") renderActiveBuffs();
    if (typeof updatePlayerStats === "function") updatePlayerStats();
    if (typeof completion === "function") completion();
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
    { name: "Настой выбора персонажа ×1,5", icon: "🧪", apply() { return passOpenDropLuckChoice("characterDropLuck", 1.5, passGetActiveClaimCompletion()); } },
    { name: "1 легендарная карта", icon: "🟡", apply() { return passGiveCards("Легендарная", 1, "🟡", "legendary"); } },
    { name: "Бесплатный Препарат V", icon: "💉", apply() { return passGiveCompoundVFree(passGetActiveClaimCompletion()); } },
    { name: "2 000 ⚡ + 2 000 ⭐", icon: "⚡⭐", apply() { passGivePower(2000); passGiveStars(2000); return "Получено 2 000 очков силы и 2 000 звёзд."; } },
    { name: "2 легендарных токена", icon: "🎰🎰", apply() { return passGiveTokens("legendary", 2); } },
    { name: "Тройные звёзды · 20 мин", icon: "🌟🌟", apply() { return passGiveBuff("tripleStars", 1200000, "Тройное получение звёзд на 20 минут", "🌟"); } },
    { name: "1 легендарная карта", icon: "🟡", apply() { return passGiveCards("Легендарная", 1, "🟡", "legendary"); } },
    { name: "10 000 ⭐", icon: "⭐", apply() { return passGiveStars(10000); } },
    { name: "3 000 ⚡ очков силы", icon: "⚡", apply() { return passGivePower(3000); } },
    { name: "3 мёда", icon: "🍯🍯🍯", apply() { return passGiveItem("honey", 3, "Мёд", "🍯"); } },
    { name: "3 мифические карты", icon: "🔴🔴🔴", apply() { return passGiveCards("Мифическая", 3, "🔴"); } },
    { name: "Пальцы Сукуны · бесплатно", icon: "🗿", apply() { return passGiveSukunaFingers(passGetActiveClaimCompletion()); } },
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
    { name: "Легендарная оружейная гача", icon: "🎰🔫", apply() { return passGiveLegendaryWeaponGacha(); } },
    { name: "3 эпические карты + 5 000 ⭐", icon: "🟣⭐", apply() { passGiveCards("Эпик", 3, "🟣"); passGiveStars(5000); return "Получено 3 эпические карты и 5 000 звёзд."; } },
    { name: "5 000 ⚡ + 3 легендарных токена", icon: "⚡🎰", apply() { passGivePower(5000); passGiveTokens("legendary", 3); return "Получено 5 000 очков силы и 3 легендарных токена."; } },
    { name: "Тройной опыт · 30 мин", icon: "📊", apply() { return passGiveBuff("tripleExp", 1800000, "Тройной опыт на 30 минут", "📊"); } },
    { name: "Настой удачи редкости ×1,5", icon: "🍀", apply() { return passOpenDropLuckChoice("rarityDropLuck", 1.5, passGetActiveClaimCompletion()); } },
    { name: "30 000 ⭐", icon: "⭐", apply() { return passGiveStars(30000); } },
    { name: "3 секретных токена", icon: "💎💎💎", apply() { return passGiveTokens("secret", 3); } },
    { name: "Урон ×4 · 10 мин", icon: "💥🔥", apply() { return passGiveBuff("quadDamage", 600000, "Урон ×4 на 10 минут", "💥"); } },
    { name: "5 мифических карт", icon: "🔴🔴🔴🔴🔴", apply() { return passGiveCards("Мифическая", 5, "🔴"); } },
    { name: "7 500 ⚡ очков силы", icon: "⚡", apply() { return passGivePower(7500); } },
    { name: "50 000 ⭐", icon: "⭐", apply() { return passGiveStars(50000); } },
    { name: "5 легендарных токенов", icon: "🎰🎰🎰🎰🎰", apply() { return passGiveTokens("legendary", 5); } },
    { name: "Урон ×3 · 15 мин", icon: "💥💥", apply() { return passGiveBuff("tripleDamage", 900000, "Урон ×3 на 15 минут", "💥"); } },
    { name: "2 секретные карты", icon: "💎💎", apply() { return passGiveCards("Секретная", 2, "💎"); } },
    { name: "3 легендарные карты + 20 000 ⭐", icon: "🟡🟡⭐", apply() { passGiveCards("Легендарная", 3, "🟡"); passGiveStars(20000); return "Получено 3 легендарные карты и 20 000 звёзд."; } },
    { name: "5 секретных токенов", icon: "💎💎💎💎💎", apply() { return passGiveTokens("secret", 5); } },
    { name: "6 порций жареного мяса", icon: "🍖×6", apply() { return passGiveItem("cooked_meat", 6, "Жареное мясо", "🍖"); } },
    { name: "4 000 ⚡ + 2 бесплатные секретные крутки", icon: "⚡💎", apply() { passGivePower(4000); passGiveFreeSpins("secret", 2); return "Получено 4 000 очков силы и 2 бесплатные секретные крутки."; } },
    { name: "Секретный настой выбора персонажа ×2", icon: "🧪💎", apply() { return passOpenDropLuckChoice("characterDropLuck", 2, passGetActiveClaimCompletion()); } },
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
    passStopGachaAnimation();
    if (typeof window.MBCancelGachaAnimation === "function") window.MBCancelGachaAnimation();
    const token = _passGachaAnimationToken;
    let pool = type === "legendary" ? ["Мифическая", "Легендарная", "Секретная"] :
        (type === "secret" ? ["Легендарная", "Секретная"] : ["Эпик", "Мифическая", "Легендарная"]);
    const previews = [];
    for (let i=0;i<8;i++) {
        const preview = createCard(pool[Math.floor(Math.random()*pool.length)], { preview:true });
        if (preview) previews.push(preview);
    }
    previews.push(card);
    const modal = document.getElementById("modalContent");
    const overlay = document.getElementById("modalOverlay");
    if (!modal || !overlay) return;
    overlay.style.display = "flex";
    let i=0, flashes=0, speed=80;
    function tick() {
        if (token !== _passGachaAnimationToken) return;
        _passGachaAnimationTimer = null;
        if (flashes >= 20) {
            modal.innerHTML = '<h2>🎰 Выпала карта!</h2>' + getCardResultHTML(card) +
                '<button class="btn btn-primary" style="width:100%;padding:12px;margin-top:15px;" onclick="closeModal()">ЗАБРАТЬ</button>';
            return;
        }
        const current = previews[i % previews.length];
        const color = typeof getRarityColor === "function" ? getRarityColor(current.rarity) : "#fff";
        modal.innerHTML = '<h2>🎰 Крутка Пасса...</h2><div style="text-align:center;padding:10px;">' +
            '<div style="font-size:48px;margin-bottom:10px;">🎴</div>' +
            '<div style="font-size:28px;font-weight:900;color:' + color + ';text-shadow:0 0 20px ' + color + ';margin-bottom:8px;">' +
            (typeof escapeHtml === "function" ? escapeHtml(current.name) : current.name) + '</div>' +
            '<div class="rarity-tag ' + (typeof rarityColors !== "undefined" ? rarityColors[current.rarity] : "") +
            '" style="font-size:16px;padding:8px 20px;">' + current.rarity + '</div>' +
            '<div style="margin-top:12px;font-size:16px;">💪 ' + current.damage + ' ❤️ ' + current.hp + '</div></div>' +
            '<button class="btn" style="width:100%;padding:8px;margin-top:10px;background:#e74c3c;border:none;color:white;font-weight:bold;" onclick="closeModal()">⏭️ ПРОПУСТИТЬ</button>';
        i++; flashes++;
        if (flashes > 14) speed += 40; else if (flashes > 10) speed += 20; else if (flashes > 6) speed += 10;
        _passGachaAnimationTimer = setTimeout(tick,speed);
    }
    tick();
}

function claimAllPassRewards() {
    if (passBatchClaiming || passBatchWaitingForModal || passBatchFollowupTimer !== null || passBatchFollowups.length) {
        showFloatingText("⌛ Сначала заверши выбор предыдущей награды.", "#ffcc66");
        return;
    }
    if (!passData || !Array.isArray(passData.claimedTiers)) passData.claimedTiers = [];
    const adminUnlock = mode === "moder" && moderUnlocked;
    const tiers = [];
    for (let tier=1;tier<=passRewards.length;tier++) {
        const unlocked = tier <= Number(passData.currentTier || 1) || adminUnlock;
        if (unlocked && !passData.claimedTiers.includes(tier)) tiers.push(tier);
    }
    if (!tiers.length) {
        showFloatingText("✅ Все доступные награды уже собраны.", "#8bd8ff");
        return;
    }
    savePassScroll();
    passBatchFollowups = [];
    passBatchClaiming = true;
    let claimed=0, pending=0, failed=0;
    try {
        tiers.forEach(function(tier) {
            passActiveClaimTier = tier;
            try {
                const result = passRewards[tier-1].apply();
                if (result && result.passPendingChoice) pending++;
                else {
                    if (!passData.claimedTiers.includes(tier)) passData.claimedTiers.push(tier);
                    claimed++;
                }
            } catch(error) {
                failed++;
                console.error("[Мультиверс Пасс] Ошибка награды этапа "+tier+":",error);
            } finally { passActiveClaimTier = null; }
        });
    } finally {
        passActiveClaimTier = null;
        passBatchClaiming = false;
    }
    saveAll(); renderPass(); setTimeout(restorePassScroll,0);
    showFloatingText("🎁 Получено сразу: "+claimed+
        (pending ? " · ждут твоего выбора: "+pending : "")+
        (failed ? " · ошибок: "+failed : ""),"#ffd700");
    if (passBatchFollowups.length) passBatchFollowupTimer=setTimeout(passRunNextBatchFollowup,120);
}

function claimPassReward(tier) {
    tier = Math.floor(Number(tier) || 0);
    if (tier < 1 || tier > passRewards.length) return;
    if (tier > passData.currentTier && (mode !== "moder" || !moderUnlocked)) {
        alert("🔒 Этот этап ещё не открыт! Нужно набрать больше опыта.");
        return;
    }
    if (passData.claimedTiers.includes(tier)) {
        alert("✅ Вы уже получили награду за этот этап!");
        return;
    }
    savePassScroll();
    passActiveClaimTier = tier;
    let rewardDetail;
    let pendingChoice = false;
    try {
        rewardDetail = passRewards[tier-1].apply();
        pendingChoice = !!(rewardDetail && rewardDetail.passPendingChoice);
    } finally { passActiveClaimTier = null; }
    if (pendingChoice) return;

    if (!passData.claimedTiers.includes(tier)) passData.claimedTiers.push(tier);
    saveAll(); renderPass(); setTimeout(restorePassScroll,0);
    if (tier === 60) setTimeout(function() {
        alert("🎉 ПОЗДРАВЛЯЕМ! 🎉\n\nВы завершили Мультиверс Пасс!\nВсе 60 этапов пройдены!\n\n" +
            (rewardDetail || "Финальная награда получена.") + "\n\nСпасибо за игру!");
    },7000);
}

function resetPass() {}

function showCompoundVModalFree(onSelected) {
    if (typeof window.MBCancelModalAnimations === "function") window.MBCancelModalAnimations();
    const completion = typeof onSelected === "function" ? onSelected : null;
    window.MBPassSelectionCallbacks.compoundV = completion;
    const freeCount=Math.max(0,Math.floor(Number(passData && passData.freeCompoundVouchers)||0));
    let html='<h2>💉 Бесплатный Препарат V</h2><p style="color:#bda0ff;font-size:12px;">Бесплатных применений: '+freeCount+'</p><div style="max-height:300px;overflow-y:auto;">';
    const teamCards=Array.isArray(team)?team.map(function(idx){return myCards[idx];}).filter(Boolean):[];
    const targets=teamCards.length?teamCards:(Array.isArray(myCards)?myCards.filter(Boolean):[]);
    if(!targets.length) html+='<p style="color:#888;">Нет доступных героев. Награда сохранится, пока не появятся карты.</p>';
    else targets.forEach(function(cd){
        const already=!!hasCompoundV[cd.name];
        const safe=String(cd.name).replace(/\\/g,"\\\\").replace(/'/g,"\\'");
        html+='<div class="team-select-item '+(already?'disabled':'')+'" onclick="'+(already?'':'applyCompoundVFree(\''+safe+'\')')+'"><span>'+escapeHtml(cd.name)+'</span><span>'+(already?'✅ Уже усилен':'▶ Выбрать (БЕСПЛАТНО)')+'</span></div>';
    });
    html+='</div><button class="btn" style="width:100%;margin-top:10px;background:#e74c3c;" onclick="closeModal()">Закрыть</button>';
    const modal=document.getElementById("modalContent"); if(modal) modal.innerHTML=html;
    const overlay=document.getElementById("modalOverlay"); if(overlay) overlay.style.display="flex";
}
function applyCompoundVFree(name) {
    const completion = window.MBPassSelectionCallbacks.compoundV;
    const isPassChoice = typeof completion === "function";
    if ((!isPassChoice && (!passData || Number(passData.freeCompoundVouchers)<=0)) ||
        !Array.isArray(myCards) || !myCards.some(function(card){return card && card.name===name;})) {
        showFloatingText("Нет доступного бесплатного Препарата V.","#ff7777"); return;
    }
    if(hasCompoundV[name]) return;
    hasCompoundV[name]=true;
    if(!isPassChoice) passData.freeCompoundVouchers=Math.max(0,Math.floor(Number(passData.freeCompoundVouchers)||0)-1);
    window.MBPassSelectionCallbacks.compoundV=null;
    saveAll(); renderAll(); updatePlayerStats(); closeModal();
    showFloatingText("💉 Препарат V: "+name+" (бесплатно)!","#9b59b6");
    if(isPassChoice) completion();
}

// ★ ФИКС: renderPass() теперь сохраняет и восстанавливает скролл ★
function renderPass() {
    let container = document.getElementById("passContent");
    if (!container) return;
    if (!Array.isArray(passData.claimedTiers)) passData.claimedTiers = [];
    const adminUnlock = mode === "moder" && moderUnlocked;
    const collectablePassRewards = passRewards.reduce(function(count, reward, index) {
        const tier = index + 1;
        const unlocked = tier <= Number(passData.currentTier || 1) || adminUnlock;
        return count + (unlocked && !passData.claimedTiers.includes(tier) ? 1 : 0);
    }, 0);
    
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
    html += '<button type="button" class="btn btn-primary" onclick="claimAllPassRewards()" ' +
        (collectablePassRewards ? 'style="margin-top:10px;padding:10px 18px;font-weight:900;"' : 'disabled style="margin-top:10px;padding:10px 18px;opacity:.65;"') + '>' +
        (collectablePassRewards ? '🎁 Собрать все награды (' + collectablePassRewards + ')' : '✅ Все доступные награды собраны') +
        '</button>';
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
