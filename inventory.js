// ============================================================
// ИНВЕНТАРЬ v1.9 — реформа еды и надёжные эффекты
// ============================================================

const ITEMS = {
    star: {
        name: "Звезда", icon: "⭐",
        desc: "Твоя основная валюта. Тратится на крутки, товары, прокачку и готовку. Зарабатывается за победы над врагами и боссами. Чем выше волна — тем больше звёзд. Говорят, звезды дают силу",
        stack: 9999999, canSell: false, isVirtual: true
    },
    bone: {
        name: "Кость", icon: "🦴",
        desc: "Белесая кость. Продай — получишь звёзды. Ну а зачем они еще нужны?",
        sellPrice: 1, stack: 9999, canSell: true
    },
    raw_meat: {
        name: "Сырое мясо", icon: "🥩",
        desc: "Восстанавливает 15% максимального HP, но вызывает слабое отравление на 10 секунд (1,2% максимального HP в секунду). Фрукты и антидот помогают снять отравление.",
        stack: 999, canSell: false, canCook: true,
        actionFunction: "eatRawMeat"
    },
    cooked_meat: {
        name: "Жареное мясо", icon: "🍖",
        desc: "Восстанавливает 25% максимального HP, уменьшает голод на 30 пунктов и добавляет 2 очка ожирения.",
        stack: 999, canSell: false,
        actionFunction: "eatCookedMeat"
    },
    perfect_cooked_meat: {
        name: "Идеально жареное мясо", icon: "🥩✨",
        desc: "Восстанавливает 35% максимального HP, уменьшает голод на 45 пунктов и добавляет только 1 очко ожирения.",
        stack: 999, canSell: false,
        actionFunction: "eatPerfectCookedMeat"
    },
    burnt_meat: {
        name: "Подгоревшее мясо", icon: "🥓",
        desc: "Неудачная готовка. Восстанавливает 10% максимального HP, уменьшает голод на 10 пунктов и добавляет 3 очка ожирения.",
        stack: 999, canSell: false,
        actionFunction: "eatBurntMeat"
    },
    mushroom: {
        name: "Гриб", icon: "🍄",
        desc: "Восстанавливает 12% максимального HP и уменьшает голод на 3 пункта. Затем случайно: волшебный эффект (+5 антидота и -2 ожирения) или лёгкое отравление на 6 секунд. Результат показывается отдельно.",
        cost: 300, stack: 999, canEat: true,
        actionFunction: "eatMushroom"
    },
    honey: {
        name: "Мёд", icon: "🍯",
        desc: "Запускает постепенное лечение: +3% максимального HP в секунду в течение 10 секунд. Можно складывать до 30 секунд лечения. Не вызывает ожирение.",
        cost: 800, stack: 999, canEat: true,
        actionFunction: "eatHoney"
    },
    pepper: {
        name: "Перец", icon: "🌶️",
        desc: "Увеличивает скорость движения сердечка в бою на 30% на 30 секунд. Не отнимает HP.",
        cost: 400, stack: 999, canEat: true,
        actionFunction: "eatPepper"
    },
    ice: {
        name: "Лёд", icon: "🧊",
        desc: "В обычном кликабельном бою отменяет следующие 5 ответных атак текущего врага. Не тратится вне обычного боя.",
        cost: 600, stack: 999, canEat: true,
        actionFunction: "eatIce"
    },
    bread: {
        name: "Хлеб", icon: "🍞",
        desc: "🍞 Уменьшает голод на 40 пунктов, но добавляет 1 очко ожирения.",
        cost: 250, stack: 999, canEat: true,
        actionFunction: "eatBread"
    },
    antidote_potion: {
        name: "Мини-зелье", icon: "🧪",
        desc: "🧪 Полностью снимает отравление и сбрасывает накопленные очки антидота.",
        cost: 700, stack: 999, canEat: true,
        actionFunction: "drinkAntidote"
    },
    apple: {
        name: "Яблоко", icon: "🍏",
        desc: "🍏 Маленькая закуска: +5% максимального HP · голод -10 · ожирение -1 · антидот +1.",
        cost: 200, stack: 999, canEat: true,
        hp: 5, hunger: 10, obesity: 1, antidote: 1,
        actionFunction: "eatFruit"
    },
    orange: {
        name: "Апельсин", icon: "🍊",
        desc: "🍊 Сбалансированный фрукт: +8% максимального HP · голод -15 · ожирение -1 · антидот +2.",
        cost: 350, stack: 999, canEat: true,
        hp: 8, hunger: 15, obesity: 1, antidote: 2,
        actionFunction: "eatFruit"
    },
    banana: {
        name: "Банан", icon: "🍌",
        desc: "🍌 Сытный перекус: +10% максимального HP · голод -20 · ожирение -2 · антидот +2.",
        cost: 500, stack: 999, canEat: true,
        hp: 10, hunger: 20, obesity: 2, antidote: 2,
        actionFunction: "eatFruit"
    },
    cherry: {
        name: "Вишня", icon: "🍒",
        desc: "🍒 Антидотный фрукт: +7% максимального HP · голод -12 · ожирение -3 · антидот +5.",
        cost: 800, stack: 999, canEat: true,
        hp: 7, hunger: 12, obesity: 3, antidote: 5,
        actionFunction: "eatFruit"
    },
    lemon: {
        name: "Лимон", icon: "🍋",
        desc: "🍋 Очищающий фрукт: +3% максимального HP · голод -5 · ожирение -8 · антидот +6.",
        cost: 1200, stack: 999, canEat: true,
        hp: 3, hunger: 5, obesity: 8, antidote: 6,
        actionFunction: "eatFruit"
    },
    grapes: {
        name: "Виноград", icon: "🍇",
        desc: "🍇 Полноценная еда: +15% максимального HP · голод -35 · ожирение -4 · антидот +4.",
        cost: 1500, stack: 999, canEat: true,
        hp: 15, hunger: 35, obesity: 4, antidote: 4,
        actionFunction: "eatFruit"
    },
    watermelon: {
        name: "Арбуз", icon: "🍉",
        desc: "🍉 Большая порция: +20% максимального HP · голод -50 · ожирение -6 · антидот +3.",
        cost: 2500, stack: 999, canEat: true,
        hp: 20, hunger: 50, obesity: 6, antidote: 3,
        actionFunction: "eatFruit"
    },
    mango: {
        name: "Манго", icon: "🥭",
        desc: "🥭 Сильное очищение: +18% максимального HP · голод -45 · ожирение -7 · антидот +8.",
        cost: 3500, stack: 999, canEat: true,
        hp: 18, hunger: 45, obesity: 7, antidote: 8,
        actionFunction: "eatFruit"
    },
    pineapple: {
        name: "Ананас", icon: "🍍",
        desc: "🍍 Большой фрукт: +25% максимального HP · голод -60 · ожирение -10 · антидот +10. Полностью снимает отравление.",
        cost: 5000, stack: 999, canEat: true,
        hp: 25, hunger: 60, obesity: 10, antidote: 10,
        actionFunction: "eatFruit"
    },
    coin: {
        name: "Монета", icon: "🪙",
        desc: "Блестит. Наверное, что-то значит. Но ты не знаешь что.",
        stack: 9999, canSell: false
    },
    server_block: {
        name: "Блок сервера", icon: "📔",
        desc: "Фрагмент блока сервера, который нужен, чтобы вернуть украденное сохранение любимой игры. Похоже, существует ещё одна часть.",
        stack: 20, canSell: false, unsellable: true
    },
    key: {
        name: "Ключ Живого Камня", icon: "🔑",
        desc: "Странный ключ. Открывает тайные товары в Лавке. Пропадёт при ребиртхе.",
        stack: 10, canSell: false,
        actionFunction: "useKey"
    },
    stone_piece: {
        name: "Кусок камня", icon: "🪨",
        desc: "Напоминание о проигрыше против камня. Надеюсь я его больше не встречу. Хотя, кто знает...",
        stack: 9999999, canSell: false, unsellable: true
    },
    // ★ НОВЫЙ ПРЕДМЕТ: ПУТЕВОДНАЯ ЗВЕЗДА ★
    waystar: {
        name: "Путеводная Звезда", icon: "🌟",
        desc: "Кусок Путеводной звезды, что освещала путь в бескрайней тьме. Предмет космической силы, которое при активации даёт 25 000 ⭐. Но стоило ли это того?",
        stack: 999, canSell: false, unsellable: true,
        actionFunction: "useWaystar"
    }
};

let inventory = {};
let hunger = 0;
let obesityPoints = 0;
let poisonTimer = 0;
let antidotePoints = 0;
let treasureUnlocked = false;
let treasureKeyUsed = false;
let pepperActive = false;
let poisonDamageRate = 0.02;
let honeyHealSecondsRemaining = 0;

// ========== БАЗОВЫЕ ==========
function addItem(id, count) {
    if (count === undefined) count = 1;
    if (!ITEMS[id]) return;
    if (ITEMS[id].isVirtual) return;
    if (!inventory[id]) inventory[id] = 0;
    inventory[id] += count;
    let maxStack = ITEMS[id].stack || 9999;
    if (inventory[id] > maxStack) inventory[id] = maxStack;
    if (typeof saveAll === 'function') saveAll();
    if (typeof renderInventory === 'function') renderInventory();
}

function removeItem(id, count) {
    if (count === undefined) count = 1;
    if (!inventory[id]) return false;
    if (inventory[id] < count) return false;
    inventory[id] -= count;
    if (inventory[id] <= 0) delete inventory[id];
    if (typeof saveAll === 'function') saveAll();
    if (typeof renderInventory === 'function') renderInventory();
    return true;
}

function getItemCount(id) {
    if (id === "star") return (typeof points !== 'undefined') ? points : 0;
    return inventory[id] || 0;
}

// ========== ДРОП ==========
function tryDropLoot(isBoss) {
    if (isBoss) {
        addItem("bone", 10);
        if (Math.random() < 0.03) {
            const fruits = ["apple", "orange", "banana", "cherry", "lemon", "grapes", "watermelon", "mango", "pineapple"];
            const fruitId = fruits[Math.floor(Math.random() * fruits.length)];
            addItem(fruitId, 1);
            if (typeof showFloatingText === "function") showFloatingText(ITEMS[fruitId].icon + " Получено: " + ITEMS[fruitId].name + "!", "#2ecc71");
        }
        return;
    }
    const drops = [
        { chance: 0.03, id: "bone", message: "🦴 Получена кость!", color: "#b9a17c" },
        { chance: 0.01, id: "raw_meat", message: "🥩 Найдено сырое мясо!", color: "#e58b91" },
        { chance: 0.005, id: "coin", message: "🪙 Найдена монета!", color: "#f5af19" },
        { chance: 0.005, id: "mushroom", message: "🍄 Найден гриб!", color: "#c78bff" },
        { chance: 0.003, id: "pepper", message: "🌶️ Найден перец!", color: "#ff6b38" },
        { chance: 0.008, id: "bread", message: "🍞 Найден хлеб!", color: "#d8ad67" }
    ];
    drops.forEach(function(drop) {
        if (Math.random() < drop.chance) {
            addItem(drop.id, 1);
            if (typeof showFloatingText === "function") showFloatingText(drop.message, drop.color);
        }
    });
}

function dropLivingStoneLoot() {
    addItem("key", 1);
    addItem("stone_piece", 1);
    if (typeof showFloatingText === 'function') {
        showFloatingText("🔑 Ключ получен!", "#ffd700");
        setTimeout(function() { showFloatingText("🪨 Кусок камня!", "#888888"); }, 500);
    }
}

// ========== ★ ИСПОЛЬЗОВАНИЕ ПУТЕВОДНОЙ ЗВЕЗДЫ ★ ==========
function useWaystar() {
    if (getItemCount("waystar") <= 0) {
        if (typeof showFloatingText === 'function') showFloatingText("Нет Путеводной Звезды!", "#ff3333");
        return;
    }
    removeItem("waystar", 1);
    let reward = 25000;
    if (typeof points !== 'undefined') {
        points += reward;
        if (typeof maxPoints !== 'undefined' && points > maxPoints) maxPoints = points;
    }
    if (typeof renderPoints === 'function') renderPoints();
    if (typeof saveAll === 'function') saveAll();
    if (typeof showFloatingText === 'function') {
        showFloatingText("🌟 +" + reward.toLocaleString() + "⭐!", "#ffd700");
        setTimeout(function() { showFloatingText("СИЛА ЗВЕЗДЫ ТВОЯ!", "#ff8800"); }, 500);
    }
    // Звук
    if (typeof sfxUINotification === 'function') sfxUINotification();
    if (typeof closeModal === 'function') closeModal();
}

// ========== ЕДА ==========
function showFoodResult(title, detail, color) {
    if (typeof document === "undefined" || !document.body) {
        if (typeof showFloatingText === "function") showFloatingText(title + " · " + detail, color || "#8bd8ff");
        return;
    }
    let host = document.getElementById("mbFoodResultStack");
    if (!host) {
        host = document.createElement("div");
        host.id = "mbFoodResultStack";
        host.style.cssText = "position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:100000;display:flex;flex-direction:column;gap:8px;width:min(420px,calc(100vw - 28px));pointer-events:none;";
        document.body.appendChild(host);
    }
    const toast = document.createElement("div");
    toast.style.cssText = "padding:12px 15px;border-radius:13px;border:1px solid " + (color || "#8bd8ff") + ";background:linear-gradient(135deg,rgba(18,24,38,.97),rgba(8,10,18,.97));box-shadow:0 8px 26px rgba(0,0,0,.4);color:#fff;font:700 13px/1.45 system-ui,sans-serif;opacity:0;transform:translateY(8px);transition:opacity .18s ease,transform .18s ease;";
    const heading = document.createElement("div");
    heading.textContent = title;
    heading.style.cssText = "color:" + (color || "#8bd8ff") + ";font-size:14px;font-weight:900;margin-bottom:3px;";
    const description = document.createElement("div");
    description.textContent = detail;
    description.style.cssText = "color:#e8edf7;font-weight:600;";
    toast.appendChild(heading);
    toast.appendChild(description);
    host.appendChild(toast);
    while (host.children.length > 3) host.removeChild(host.firstChild);
    const revealToast = function() { toast.style.opacity = "1"; toast.style.transform = "translateY(0)"; };
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(revealToast); else setTimeout(revealToast, 0);
    setTimeout(function() {
        toast.style.opacity = "0";
        toast.style.transform = "translateY(8px)";
        setTimeout(function() { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 220);
    }, 4200);
}
function finishFoodUse(title, detail, color, shouldClose) {
    if (typeof updateStatusDisplay === "function") updateStatusDisplay();
    if (typeof updateEnemyStatusDisplay === "function") updateEnemyStatusDisplay();
    if (typeof updatePlayerStats === "function") updatePlayerStats();
    if (typeof saveAll === "function") saveAll();
    if (typeof renderInventory === "function") renderInventory();
    if (shouldClose !== false && typeof closeModal === "function") closeModal();
    showFoodResult(title, detail, color);
}

function getFoodHealthContext() {
    if (typeof livingStoneActive !== "undefined" && livingStoneActive &&
        typeof livingStonePlayerHp !== "undefined" && typeof livingStonePlayerMaxHp !== "undefined") {
        return {
            getHp: function() { return Number(livingStonePlayerHp) || 0; },
            getMaxHp: function() { return Math.max(1, Number(livingStonePlayerMaxHp) || 100); },
            setHp: function(value) { livingStonePlayerHp = value; },
            onZero: function() { if (typeof livingStoneDefeat === "function") livingStoneDefeat(); }
        };
    }
    if (typeof waystarActive !== "undefined" && waystarActive &&
        typeof waystarPlayerHp !== "undefined" && typeof waystarPlayerMaxHp !== "undefined") {
        return {
            getHp: function() { return Number(waystarPlayerHp) || 0; },
            getMaxHp: function() { return Math.max(1, Number(waystarPlayerMaxHp) || 100); },
            setHp: function(value) { waystarPlayerHp = value; if (typeof updateWaystarHpBar === "function") updateWaystarHpBar(); },
            onZero: function() { if (typeof checkWaystarPlayerDefeat === "function") checkWaystarPlayerDefeat(); }
        };
    }
    if (typeof window !== "undefined" && window.rwbActive === true && typeof window.getRWBPlayer === "function") {
        const rwbPlayerForFood = window.getRWBPlayer();
        if (rwbPlayerForFood) {
            return {
                getHp: function() { return Number(rwbPlayerForFood.hp) || 0; },
                getMaxHp: function() { return Math.max(1, Number(rwbPlayerForFood.maxHp) || 100); },
                setHp: function(value) {
                    if (typeof window.setRWBPlayerHp === "function") window.setRWBPlayerHp(value);
                    else {
                        rwbPlayerForFood.hp = value;
                        const hpEl = document.getElementById("arenaHP");
                        if (hpEl) hpEl.innerText = Math.ceil(value);
                    }
                },
                onZero: function() {}
            };
        }
    }
    if (typeof window !== "undefined" && typeof window.getAntiSpiralBossActive === "function" &&
        window.getAntiSpiralBossActive() && typeof window.getAntiSpiralPlayerHp === "function" &&
        typeof window.getAntiSpiralPlayerMaxHp === "function") {
        return {
            getHp: function() { return Number(window.getAntiSpiralPlayerHp()) || 0; },
            getMaxHp: function() { return Math.max(1, Number(window.getAntiSpiralPlayerMaxHp()) || 100); },
            setHp: function(value) { if (typeof window.setAntiSpiralPlayerHp === "function") window.setAntiSpiralPlayerHp(value); },
            onZero: function() {}
        };
    }
    if (typeof arenaActive !== "undefined" && arenaActive &&
        typeof arenaHP !== "undefined" && typeof arenaMaxHP !== "undefined") {
        return {
            getHp: function() { return Number(arenaHP) || 0; },
            getMaxHp: function() { return Math.max(1, Number(arenaMaxHP) || 100); },
            setHp: function(value) {
                arenaHP = value;
                const hpEl = document.getElementById("arenaHP");
                if (hpEl) hpEl.innerText = Math.ceil(value);
            },
            onZero: function() { if (typeof loseArena === "function") loseArena(); }
        };
    }
    return {
        getHp: function() { return Number(playerHp) || 0; },
        getMaxHp: function() { return Math.max(1, Number(window.playerMaxHp) || 100); },
        setHp: function(value) {
            playerHp = value;
            const hpEl = document.getElementById("playerHp");
            if (hpEl) hpEl.innerText = Math.floor(value);
        },
        onZero: function() { if (typeof defeat === "function") defeat(); }
    };
}

function foodHeal(percent) {
    const target = getFoodHealthContext();
    const maxHp = target.getMaxHp();
    const before = target.getHp();
    const after = Math.min(maxHp, before + maxHp * Math.max(0, Number(percent) || 0) / 100);
    target.setHp(after);
    return Math.max(0, Math.round(after - before));
}

function addAntidotePoints(amount) {
    antidotePoints = Math.max(0, Number(antidotePoints) || 0) + Math.max(0, Number(amount) || 0);
    if (antidotePoints >= 10 && poisonTimer > 0) {
        poisonTimer = 0;
        poisonDamageRate = 0.02;
        antidotePoints = 0;
        return true;
    }
    if (antidotePoints >= 10) antidotePoints = 10;
    return false;
}

function eatRawMeat() {
    if (getItemCount("raw_meat") <= 0) return false;
    if (!removeItem("raw_meat", 1)) return false;
    const healed = foodHeal(15);
    if (poisonTimer <= 0) poisonDamageRate = 0.012;
    else poisonDamageRate = Math.max(Number(poisonDamageRate) || 0.012, 0.012);
    poisonTimer = Math.min(120, Math.max(0, Number(poisonTimer) || 0) + 10);
    const antidoteCured = antidotePoints >= 10;
    if (antidoteCured) { poisonTimer = 0; poisonDamageRate = 0.02; antidotePoints = 0; }
    const rawPoisonRate = poisonTimer > 0 ? (poisonDamageRate * 100).toFixed(1) : "0";
    finishFoodUse("🥩 Сырое мясо", "+" + healed + " HP. " +
        (antidoteCured ? "Накопленный антидот полностью нейтрализовал отравление." :
        "Отравление на 10 секунд: " + rawPoisonRate + "% максимального HP/сек."), "#ba78d4");
    return true;
}

function eatPreparedMeat(itemId) {
    const food = {
        cooked_meat: { hp: 25, hunger: 30, obesity: 2, title: "🍖 Жареное мясо" },
        perfect_cooked_meat: { hp: 35, hunger: 45, obesity: 1, title: "🥩✨ Идеально приготовлено!" },
        burnt_meat: { hp: 10, hunger: 10, obesity: 3, title: "🥓 Подгоревшее мясо" }
    }[itemId];
    if (!food || getItemCount(itemId) <= 0 || !removeItem(itemId, 1)) return false;
    const healed = foodHeal(food.hp);
    hunger = Math.max(0, hunger - food.hunger);
    obesityPoints = Math.min(60, obesityPoints + food.obesity);
    finishFoodUse(food.title, "+" + healed + " HP · голод -" + food.hunger + " · ожирение +" + food.obesity + ".", itemId === "perfect_cooked_meat" ? "#ffd700" : "#2ecc71");
    return true;
}

function eatCookedMeat() { return eatPreparedMeat("cooked_meat"); }
function eatPerfectCookedMeat() { return eatPreparedMeat("perfect_cooked_meat"); }
function eatBurntMeat() { return eatPreparedMeat("burnt_meat"); }

function eatMushroom() {
    if (getItemCount("mushroom") <= 0 || !removeItem("mushroom", 1)) return false;
    const healed = foodHeal(12);
    hunger = Math.max(0, hunger - 3);
    if (Math.random() < 0.5) {
        obesityPoints = Math.max(0, obesityPoints - 2);
        const cured = addAntidotePoints(5);
        finishFoodUse("✨ Волшебный гриб!", "+" + healed + " HP · голод -3 · ожирение -2 · антидот +5" + (cured ? " · отравление снято!" : ""), "#e056fd");
    } else {
        if (poisonTimer <= 0) poisonDamageRate = 0.01;
        else poisonDamageRate = Math.max(Number(poisonDamageRate) || 0.01, 0.01);
        poisonTimer = Math.min(120, Math.max(0, Number(poisonTimer) || 0) + 6);
        if (antidotePoints >= 10) { poisonTimer = 0; poisonDamageRate = 0.02; antidotePoints = 0; }
        const toxinRate = poisonTimer > 0 ? (poisonDamageRate * 100).toFixed(1) : "0";
        finishFoodUse("☠️ Гриб оказался токсичным", "+" + healed + " HP · голод -3 · " +
            (poisonTimer > 0 ? "отравление на 6 секунд (" + toxinRate + "% максимального HP/сек.)" : "накопленный антидот сразу нейтрализовал яд") + ".", "#b46ad3");
    }
    return true;
}

function eatHoney() {
    if (getItemCount("honey") <= 0) return false;
    if (honeyHealSecondsRemaining >= 30) {
        showFoodResult("🍯 Лечение уже на максимуме", "Дождись, пока часть текущего эффекта закончится. Мёд сохранён.", "#f5af19");
        return false;
    }
    if (!removeItem("honey", 1)) return false;
    honeyHealSecondsRemaining = Math.min(30, Math.max(0, Number(honeyHealSecondsRemaining) || 0) + 10);
    finishFoodUse("🍯 Мёд активирован", "Лечение +3% максимального HP в секунду. Осталось " + Math.ceil(honeyHealSecondsRemaining) + " секунд постепенного восстановления.", "#f5af19");
    return true;
}

function eatPepper() {
    if (getItemCount("pepper") <= 0) return false;
    const now = Date.now();
    const previousEnd = Math.max(now, Number(activeBuffs["pepperSpeed"]) || 0);
    const nextEnd = Math.min(now + 60000, previousEnd + 30000);
    if (nextEnd - previousEnd < 1000) {
        showFoodResult("🌶️ Перечный эффект уже на максимуме", "Скорость уже усилена почти на полную минуту. Перец сохранён.", "#ff6b38");
        return false;
    }
    if (!removeItem("pepper", 1)) return false;
    activeBuffs["pepperSpeed"] = nextEnd;
    pepperActive = true;
    const seconds = Math.ceil((activeBuffs["pepperSpeed"] - now) / 1000);
    finishFoodUse("🌶️ Перечный рывок!", "Скорость движения сердечка в бою +30% на " + seconds + " секунд. Потеря HP не применяется.", "#ff6b38");
    return true;
}

function eatIce() {
    const canUse = typeof currentEnemy !== "undefined" && currentEnemy && currentEnemy.hp > 0 &&
        !(typeof arenaActive !== "undefined" && arenaActive) &&
        !(typeof livingStoneActive !== "undefined" && livingStoneActive) &&
        !(typeof waystarActive !== "undefined" && waystarActive) &&
        !(typeof rwbActive !== "undefined" && rwbActive) &&
        !(typeof window !== "undefined" && window.antiSpiralBossActive === true) &&
        !(typeof window !== "undefined" && window.livingStoneSuperActive === true) &&
        !(typeof mbHasPendingBossStart === "function" && mbHasPendingBossStart());
    if (!canUse) {
        showFoodResult("🧊 Лёд не использован", "Его можно применить только во время обычного боя с противником. Предмет сохранён.", "#00d4ff");
        return false;
    }
    if (getItemCount("ice") <= 0) return false;
    if (typeof enemyStatuses === "undefined") {
        showFoodResult("🧊 Лёд не использован", "Система эффектов врага ещё не готова. Предмет сохранён.", "#00d4ff");
        return false;
    }
    if (Number(enemyStatuses.iceCharges) >= 10) {
        showFoodResult("🧊 Ледяной щит уже полный", "Уже накоплено максимальное количество зарядов. Лёд сохранён.", "#00d4ff");
        return false;
    }
    if (!removeItem("ice", 1)) return false;
    enemyStatuses.iceCharges = Math.min(10, Math.max(0, Number(enemyStatuses.iceCharges) || 0) + 5);
    finishFoodUse("🧊 Враг заморожен!", "Следующие 5 ответных атак будут полностью отменены. Зарядов сейчас: " + enemyStatuses.iceCharges + ".", "#00d4ff");
    return true;
}

function eatBread() {
    if (getItemCount("bread") <= 0 || !removeItem("bread", 1)) return false;
    hunger = Math.max(0, hunger - 40);
    obesityPoints = Math.min(60, obesityPoints + 1);
    finishFoodUse("🍞 Хлеб", "Голод -40 пунктов · ожирение +1.", "#d8ad67");
    return true;
}

function drinkAntidote() {
    if (getItemCount("antidote_potion") <= 0) return false;
    if (poisonTimer <= 0) {
        showFoodResult("🧪 Антидот пока не нужен", "Отравления нет. Предмет сохранён.", "#2ecc71");
        return false;
    }
    if (!removeItem("antidote_potion", 1)) return false;
    poisonTimer = 0;
    poisonDamageRate = 0.02;
    antidotePoints = 0;
    finishFoodUse("🧪 Антидот выпит", "Отравление полностью снято.", "#2ecc71");
    return true;
}

function eatFruit(fruitId) {
    const item = ITEMS[fruitId];
    if (!item || item.actionFunction !== "eatFruit" || getItemCount(fruitId) <= 0 || !removeItem(fruitId, 1)) return false;
    const healed = foodHeal(item.hp);
    hunger = Math.max(0, hunger - (Number(item.hunger) || 0));
    obesityPoints = Math.max(0, obesityPoints - (Number(item.obesity) || 0));
    const cured = addAntidotePoints(item.antidote);
    const detail = "+" + healed + " HP · голод -" + item.hunger + " · ожирение -" + item.obesity +
        " · антидот +" + item.antidote + (cured ? " · отравление снято!" : "");
    finishFoodUse(item.icon + " " + item.name, detail, cured ? "#45df8c" : "#8bd8ff");
    return true;
}

// ========== ГОТОВКА ==========
function cookMeat() {
    if (getItemCount("raw_meat") <= 0) {
        if (typeof showFloatingText === 'function') showFloatingText("Нет сырого мяса!", "#ff3333");
        return false;
    }
    var currentPoints = (typeof points !== 'undefined') ? Number(points) || 0 : 0;
    var isModer = (typeof mode !== 'undefined' && mode === "moder");
    if (!isModer && currentPoints < 10) {
        if (typeof showFloatingText === 'function') showFloatingText("Для готовки нужно 10⭐!", "#ff3333");
        return false;
    }
    if (typeof window.startCookingMiniGame !== "function") {
        if (typeof showFloatingText === 'function') showFloatingText("Кухня пока не загрузилась. Обнови страницу.", "#ff3333");
        return false;
    }
    return window.startCookingMiniGame();
}

// Ингредиент и звёзды списываются одной операцией только после получения результата.
function completeMeatCooking(resultId) {
    var validResults = ["perfect_cooked_meat", "cooked_meat", "burnt_meat"];
    if (validResults.indexOf(resultId) === -1) return false;
    if (getItemCount("raw_meat") < 1) {
        if (typeof showFloatingText === 'function') showFloatingText("Сырое мясо больше не найдено.", "#ff3333");
        return false;
    }

    var isModer = (typeof mode !== 'undefined' && mode === "moder");
    var currentPoints = (typeof points !== 'undefined') ? Number(points) || 0 : 0;
    if (!isModer && currentPoints < 10) {
        if (typeof showFloatingText === 'function') showFloatingText("Не хватает 10⭐ для завершения готовки.", "#ff3333");
        return false;
    }

    var cap = Number(ITEMS[resultId].stack) || 999;
    if ((Number(inventory[resultId]) || 0) >= cap) {
        if (typeof showFloatingText === 'function') showFloatingText("Нет места для этого блюда. Освободи слот предмета.", "#ff3333");
        return false;
    }

    inventory.raw_meat = (Number(inventory.raw_meat) || 0) - 1;
    if (inventory.raw_meat <= 0) delete inventory.raw_meat;
    if (!isModer) points = Math.max(0, currentPoints - 10);
    inventory[resultId] = (Number(inventory[resultId]) || 0) + 1;

    if (typeof renderPoints === 'function') renderPoints();
    if (typeof saveAll === 'function') saveAll();
    if (typeof renderInventory === 'function') renderInventory();

    var resultNames = {
        perfect_cooked_meat: "🥩✨ Идеально приготовлено!",
        cooked_meat: "🍖 Получилось жареное мясо!",
        burnt_meat: "🥓 Мясо подгорело..."
    };
    if (typeof showFloatingText === 'function') {
        showFloatingText(resultNames[resultId], resultId === "perfect_cooked_meat" ? "#ffd700" : resultId === "burnt_meat" ? "#e67e22" : "#2ecc71");
    }
    return true;
}

function sellBones() {
    let count = getItemCount("bone");
    if (count <= 0) return;
    let earned = count * 1;
    points += earned;
    if (points > maxPoints) maxPoints = points;
    removeItem("bone", count);
    if (typeof showFloatingText === 'function') showFloatingText("💰 +" + earned + "⭐ за " + count + " костей", "#f5af19");
    if (typeof renderPoints === 'function') renderPoints();
    if (typeof saveAll === 'function') saveAll();
    if (typeof renderInventory === 'function') renderInventory();
    if (typeof closeModal === 'function') closeModal();
}

function useKey() {
    if (getItemCount("key") <= 0) {
        if (typeof showFloatingText === 'function') showFloatingText("Нет ключа!", "#ff3333");
        return;
    }
    treasureUnlocked = true;
    treasureKeyUsed = true;
    removeItem("key", 1);
    if (typeof showFloatingText === 'function') showFloatingText("🔓 Тайник открыт!", "#ffd700");
    if (typeof saveAll === 'function') saveAll();
    if (typeof renderShop === 'function') renderShop();
    if (typeof closeModal === 'function') closeModal();
}

// ========== ГОЛОД / ОЖИРЕНИЕ ==========
function tickHunger(dt) {
    if (hunger < 100) {
        hunger += 0.028 * dt;
        if (hunger > 100) hunger = 100;
    }
}

function getHungerHpMult() {
    if (hunger < 30) return 1.0;
    if (hunger < 60) return 0.85;
    if (hunger < 85) return 0.6;
    return 0.3;
}

function getHungerFatigueMult() {
    if (hunger < 30) return 1.0;
    if (hunger < 60) return 1.3;
    if (hunger < 85) return 1.7;
    return 2.5;
}

function getObesitySpeedMult() {
    if (obesityPoints < 20) return 1.0;
    if (obesityPoints < 40) return 0.75;
    if (obesityPoints < 60) return 0.6;
    return 0.5;
}

function getObesityStageName() {
    if (obesityPoints < 20) return null;
    if (obesityPoints < 40) return "Ожирение I";
    if (obesityPoints < 60) return "Ожирение II";
    return "Ожирение III";
}

// ========== ОТРАВЛЕНИЕ + ПЕРЕЦ ==========
function tickPoison(dt) {
    const delta = Math.max(0, Number(dt) || 0);
    let changed = false;
    let defeatedByFood = false;
    if (delta > 0 && (poisonTimer > 0 || honeyHealSecondsRemaining > 0)) {
        const target = getFoodHealthContext();
        const maxHp = target.getMaxHp();
        let hp = target.getHp();
        if (poisonTimer > 0) {
            const poisonSeconds = Math.min(delta, poisonTimer);
            poisonTimer = Math.max(0, poisonTimer - delta);
            const rate = Math.min(0.05, Math.max(0.001, Number(poisonDamageRate) || 0.02));
            hp = Math.max(0, hp - maxHp * rate * poisonSeconds);
            target.setHp(hp);
            changed = true;
            if (poisonTimer <= 0) poisonDamageRate = 0.02;
            if (hp <= 0) {
                poisonTimer = 0;
                poisonDamageRate = 0.02;
                honeyHealSecondsRemaining = 0;
                target.onZero();
                defeatedByFood = true;
            }
        }
        if (honeyHealSecondsRemaining > 0) {
            const healSeconds = Math.min(delta, honeyHealSecondsRemaining);
            honeyHealSecondsRemaining = Math.max(0, honeyHealSecondsRemaining - delta);
            if (!defeatedByFood) {
                const before = hp;
                hp = Math.min(maxHp, hp + maxHp * 0.03 * healSeconds);
                if (hp !== before) {
                    target.setHp(hp);
                    changed = true;
                }
            }
        }
    }
    if (typeof activeBuffs !== "undefined" && activeBuffs["pepperSpeed"] && activeBuffs["pepperSpeed"] > Date.now()) {
        pepperActive = true;
    } else if (pepperActive) {
        pepperActive = false;
    }
    if (changed) {
        if (typeof window !== "undefined") window._needSave = true;
        if (typeof updatePlayerStats === "function") updatePlayerStats();
    }
}

// ========== СОХРАНЕНИЕ ==========
function saveInventory() {
    return {
        inventory: inventory,
        hunger: hunger,
        obesityPoints: obesityPoints,
        poisonTimer: poisonTimer,
        poisonDamageRate: poisonDamageRate,
        honeyHealSecondsRemaining: honeyHealSecondsRemaining,
        antidotePoints: antidotePoints,
        treasureUnlocked: treasureUnlocked,
        treasureKeyUsed: treasureKeyUsed,
        pepperActive: pepperActive
    };
}

function loadInventory(data) {
    resetInventory();
    if (!data) return;
    inventory = data.inventory || {};
    // Legacy eggs are converted into food of equal shop value instead of being lost.
    const legacyEggs = Math.max(0, Math.floor(Number(inventory.egg) || 0));
    if (legacyEggs > 0) {
        const honeyBefore = Math.max(0, Number(inventory.honey) || 0);
        const appleBefore = Math.max(0, Number(inventory.apple) || 0);
        const honeyAdded = Math.min(legacyEggs, Math.max(0, ITEMS.honey.stack - honeyBefore));
        const appleAdded = Math.min(legacyEggs, Math.max(0, ITEMS.apple.stack - appleBefore));
        inventory.honey = honeyBefore + honeyAdded;
        inventory.apple = appleBefore + appleAdded;
        const overflowStars = (legacyEggs - honeyAdded + legacyEggs - appleAdded) * 100;
        delete inventory.egg;
        if (overflowStars > 0 && typeof points !== "undefined") {
            points += overflowStars;
            if (typeof maxPoints !== "undefined" && points > maxPoints) maxPoints = points;
            if (typeof renderPoints === "function") renderPoints();
        }
        if (typeof window !== "undefined") window._needSave = true;
        setTimeout(function() {
            const bonus = overflowStars > 0 ? " Из-за лимита стека дополнительно выдано +" + overflowStars.toLocaleString("ru-RU") + "⭐." : "";
            showFoodResult("🥚 Старые яйца обменяны", "Получено мёда: " + honeyAdded + " и яблок: " + appleAdded + "." + bonus, "#f5af19");
        }, 500);
    }
    hunger = Math.max(0, Math.min(100, Number(data.hunger) || 0));
    obesityPoints = Math.max(0, Math.min(60, Number(data.obesityPoints) || 0));
    poisonTimer = Math.max(0, Number(data.poisonTimer) || 0);
    poisonDamageRate = Math.max(0.001, Math.min(0.05, Number(data.poisonDamageRate) || 0.02));
    honeyHealSecondsRemaining = Math.max(0, Math.min(30, Number(data.honeyHealSecondsRemaining) || 0));
    antidotePoints = Math.max(0, Math.min(10, Number(data.antidotePoints) || 0));
    if (data.treasureUnlocked === true) treasureUnlocked = true;
    if (data.treasureKeyUsed === true) treasureKeyUsed = true;
    pepperActive = data.pepperActive || false;
    try {
        if (typeof defeatedBosses !== 'undefined' && Array.isArray(defeatedBosses) && defeatedBosses.includes(200)) {
            if ((inventory["key"] || 0) <= 0) {
                treasureUnlocked = true;
                treasureKeyUsed = true;
            }
        }
    } catch(e) {}
}

function resetInventory() {
    inventory = {};
    hunger = 0;
    obesityPoints = 0;
    poisonTimer = 0;
    antidotePoints = 0;
    poisonDamageRate = 0.02;
    honeyHealSecondsRemaining = 0;
    treasureUnlocked = false;
    treasureKeyUsed = false;
    pepperActive = false;
}

// ========== РЕНДЕР ==========
// Отдельные векторные модельки мясных предметов для сетки инвентаря.
function getInventoryMeatModel(itemId) {
    const models = {
        raw_meat: {
            label: "Сырое мясо",
            gradient: "mbRawMeatGradient",
            outer: "#9e3f50",
            top: "#f18f99",
            mid: "#cf596b",
            low: "#8f344b",
            detail: '<path d="M37 33 Q47 23 58 31 M70 28 Q80 23 88 34" fill="none" stroke="#ffd0c9" stroke-width="4" stroke-linecap="round"/><path d="M39 54 Q51 47 60 54 M70 59 Q80 52 91 56" fill="none" stroke="#f6a8aa" stroke-width="3" stroke-linecap="round"/><ellipse cx="57" cy="43" rx="5" ry="3" fill="#ffccd0" opacity=".8"/>',
            shine: '<path d="M39 37 Q45 30 54 32" fill="none" stroke="#ffd7d5" stroke-width="3" stroke-linecap="round" opacity=".9"/>'
        },
        burnt_meat: {
            label: "Плохо приготовленное мясо",
            gradient: "mbBurntMeatGradient",
            outer: "#282329",
            top: "#71605b",
            mid: "#453238",
            low: "#17191f",
            detail: '<path d="M35 40 L48 35 L45 45 L58 42 L54 55 M68 32 L76 42 L70 49 L82 54 L77 63 M90 39 L84 47" fill="none" stroke="#171519" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M42 60 Q51 54 57 62 M67 68 L78 61" fill="none" stroke="#a36c51" stroke-width="3" stroke-linecap="round" opacity=".7"/>',
            shine: '<path d="M43 32 L53 29" stroke="#a99486" stroke-width="3" stroke-linecap="round" opacity=".6"/>'
        },
        cooked_meat: {
            label: "Обычное жареное мясо",
            gradient: "mbCookedMeatGradient",
            outer: "#6b3528",
            top: "#e5a15b",
            mid: "#b96c3c",
            low: "#743a2d",
            detail: '<path d="M39 35 L53 48 M57 30 L70 45 M77 31 L91 45" stroke="#653328" stroke-width="5" stroke-linecap="round" opacity=".86"/><path d="M42 49 L54 61 M65 48 L78 61 M84 49 L94 59" stroke="#f2c07b" stroke-width="2.5" stroke-linecap="round" opacity=".55"/>',
            shine: '<path d="M43 34 Q51 28 59 34" fill="none" stroke="#ffe0a2" stroke-width="3" stroke-linecap="round"/>'
        },
        perfect_cooked_meat: {
            label: "Идеально приготовленное мясо",
            gradient: "mbPerfectMeatGradient",
            outer: "#a65b2d",
            top: "#ffe09a",
            mid: "#d98a42",
            low: "#87412b",
            detail: '<path d="M36 40 L51 53 M55 31 L70 47 M76 29 L92 45" stroke="#713625" stroke-width="5" stroke-linecap="round"/><path d="M39 56 Q51 48 61 57 M67 61 Q80 50 91 57" fill="none" stroke="#fff0bd" stroke-width="3" stroke-linecap="round"/><circle cx="53" cy="43" r="3" fill="#fff1c8"/><circle cx="82" cy="49" r="2.5" fill="#fff1c8"/>',
            shine: '<path d="M41 34 Q51 26 63 33" fill="none" stroke="#fff2c4" stroke-width="4" stroke-linecap="round"/>'
        }
    };
    const model = models[itemId];
    if (!model) return "";
    const isPerfect = itemId === "perfect_cooked_meat";
    const glow = isPerfect ? '<ellipse cx="63" cy="48" rx="57" ry="37" fill="#ffca68" opacity=".12"/>' : "";
    const sparks = isPerfect
        ? '<path d="M103 15 L106 23 L114 26 L106 29 L103 37 L100 29 L92 26 L100 23 Z" fill="#ffe18b"/><circle cx="19" cy="28" r="3" fill="#ffdf91"/><circle cx="101" cy="68" r="2.5" fill="#ffdf91"/>'
        : "";
    const steam = itemId === "cooked_meat" || isPerfect
        ? '<path d="M47 22 Q39 12 48 4 M67 19 Q59 9 68 1 M86 22 Q78 12 87 4" fill="none" stroke="#e9e9e9" stroke-width="3" stroke-linecap="round" opacity=".48"/>'
        : itemId === "burnt_meat"
            ? '<path d="M48 22 Q39 13 48 4 M70 19 Q62 10 71 1" fill="none" stroke="#aaa0a0" stroke-width="3" stroke-linecap="round" opacity=".35"/>'
            : "";
    return '<svg class="mb-inventory-meat-model" viewBox="0 0 126 86" role="img" aria-label="' + model.label + '" style="width:76px;height:58px;display:block;margin:0 auto 2px;overflow:visible;">' +
        '<defs><linearGradient id="' + model.gradient + '" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="' + model.top + '"/><stop offset=".58" stop-color="' + model.mid + '"/><stop offset="1" stop-color="' + model.low + '"/></linearGradient></defs>' +
        glow +
        '<ellipse cx="64" cy="70" rx="43" ry="8" fill="#000" opacity=".28"/>' +
        '<path d="M20 43 Q22 25 39 27 Q51 14 67 22 Q83 13 96 28 Q112 31 109 49 Q107 64 91 65 Q75 77 59 66 Q40 73 27 62 Q17 56 20 43 Z" fill="' + model.outer + '" stroke="' + model.outer + '" stroke-width="3"/>' +
        '<path d="M25 42 Q29 29 42 32 Q54 19 68 27 Q82 18 94 33 Q106 35 103 49 Q100 59 88 60 Q73 70 59 61 Q42 67 31 58 Q23 53 25 42 Z" fill="url(#' + model.gradient + ')" stroke="' + model.low + '" stroke-width="2"/>' +
        model.shine + model.detail + steam +
        '<path d="M31 59 Q48 70 65 63 Q84 71 99 58" fill="none" stroke="' + model.low + '" stroke-width="3" opacity=".45" stroke-linecap="round"/>' +
        sparks +
        '</svg>';
}

function renderInventory() {
    let container = document.getElementById("inventoryContent");
    if (!container) return;

    let html = '';

    html += '<div style="background:rgba(0,0,0,0.3);border-radius:14px;padding:12px;margin-bottom:12px;">';
    let hungerColor = hunger < 30 ? "#2ecc71" : hunger < 60 ? "#f5af19" : hunger < 85 ? "#e67e22" : "#e74c3c";
    html += '<div style="font-weight:800;font-size:13px;margin-bottom:6px;">🍽️ Голод: <span style="color:' + hungerColor + ';">' + Math.floor(hunger) + '%</span></div>';
    html += '<div style="background:rgba(0,0,0,0.5);border-radius:6px;height:10px;overflow:hidden;"><div style="width:' + hunger + '%;height:100%;background:' + hungerColor + ';"></div></div>';
    if (obesityPoints > 0) {
        let obName = getObesityStageName() || "Норма";
        html += '<div style="font-weight:800;font-size:13px;margin-top:10px;">🍔 Ожирение: <span style="color:' + (obesityPoints >= 20 ? '#e74c3c' : '#aaa') + ';">' + obName + ' (' + obesityPoints + '/60)</span></div>';
        html += '<div style="background:rgba(0,0,0,0.5);border-radius:6px;height:10px;overflow:hidden;"><div style="width:' + (obesityPoints / 60 * 100) + '%;height:100%;background:#e67e22;"></div></div>';
    }
    if (poisonTimer > 0) {
        html += '<div style="font-weight:800;font-size:13px;margin-top:10px;color:#aa00aa;">☠️ Отравление: ' + Math.ceil(poisonTimer) + 'с (антидот ' + antidotePoints + '/10)</div>';
    } else if (antidotePoints > 0) {
        html += '<div style="font-weight:800;font-size:13px;margin-top:10px;color:#2ecc71;">💚 Антидот: ' + antidotePoints + '/10</div>';
    }
    if (honeyHealSecondsRemaining > 0) {
        html += '<div style="font-weight:800;font-size:13px;margin-top:10px;color:#f5af19;">🍯 Восстановление HP: ' + Math.ceil(honeyHealSecondsRemaining) + 'с</div>';
    }
    if (typeof activeBuffs !== "undefined" && activeBuffs.pepperSpeed > Date.now()) {
        html += '<div style="font-weight:800;font-size:13px;margin-top:10px;color:#ff6b38;">🌶️ Скорость +30%: ' + Math.ceil((activeBuffs.pepperSpeed - Date.now()) / 1000) + 'с</div>';
    }
    html += '</div>';

    // Быстрая готовка доступна прямо из инвентаря, без открытия карточки предмета.
    let rawMeatCount = getItemCount("raw_meat");
    if (rawMeatCount > 0) {
        let currentPoints = (typeof points !== 'undefined') ? points : 0;
        let isModer = (typeof mode !== 'undefined' && mode === "moder");
        let canCook = isModer || currentPoints >= 10;
        html += '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:linear-gradient(135deg,rgba(112,68,22,.28),rgba(34,25,18,.92));border:1px solid rgba(245,175,25,.4);border-radius:12px;padding:10px 12px;margin-bottom:12px;">';
        html += '<div style="font-size:12px;font-weight:900;">🥩 Кухня <span style="color:#f5af19;">· сырое мясо x' + rawMeatCount + '</span><div style="font-size:10px;color:#aaa;font-weight:600;margin-top:3px;">Мини-игра · стоимость: 10⭐</div></div>';
        html += '<button onclick="cookMeat();" style="padding:8px 13px;font-size:12px;background:' + (canCook ? 'linear-gradient(135deg,#f5af19,#f12711)' : '#555') + ';border:none;border-radius:9px;color:white;font-weight:900;cursor:' + (canCook ? 'pointer' : 'not-allowed') + ';" ' + (!canCook ? 'disabled' : '') + '>🎮 Начать готовку</button>';
        html += '</div>';
    }

    html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(90px,1fr));gap:8px;">';
    
    let currentStars = (typeof points !== 'undefined') ? points : 0;
    html += '<div style="background:linear-gradient(180deg,#3a2f15,#1a1510);border:2px solid #f5af19;border-radius:14px;padding:10px 6px;text-align:center;box-shadow:0 0 15px rgba(245,175,25,0.3);">';
    html += '<div onclick="showItemModal(\'star\')" style="cursor:pointer;">';
    html += '<div style="font-size:36px;">⭐</div>';
    html += '<div style="font-size:11px;font-weight:800;margin-top:4px;line-height:1.2;color:#f5af19;">Звезда</div>';
    html += '<div style="font-size:12px;font-weight:900;color:#f5af19;margin-top:2px;">x' + currentStars + '</div>';
    html += '</div></div>';
    
    let hasAny = false;
    for (let id in ITEMS) {
        if (id === "star") continue;
        let count = getItemCount(id);
        if (count > 0) {
            hasAny = true;
            let item = ITEMS[id];
            // Особая подсветка для Путеводной Звезды
            let isWaystar = (id === "waystar");
            let borderColor = isWaystar ? "#ffd700" : "rgba(255,255,255,0.08)";
            let extraShadow = isWaystar ? "box-shadow:0 0 15px rgba(255,215,0,0.5);" : "";
            html += '<div style="background:linear-gradient(180deg,#1e1e2f,#151522);border:2px solid ' + borderColor + ';border-radius:14px;padding:10px 6px;text-align:center;' + extraShadow + '">';
            html += '<div onclick="showItemModal(\'' + id + '\')" style="cursor:pointer;">';
            let meatModel = getInventoryMeatModel(id);
            if (meatModel) {
                html += '<div style="height:64px;display:flex;align-items:center;justify-content:center;">' + meatModel + '</div>';
            } else {
                html += '<div style="font-size:36px;">' + item.icon + '</div>';
            }
            html += '<div style="font-size:11px;font-weight:800;margin-top:4px;line-height:1.2;">' + item.name + '</div>';
            html += '<div style="font-size:12px;font-weight:900;color:#f5af19;margin-top:2px;">x' + count + '</div>';
            html += '</div>';
            html += '</div>';
        }
    }
    if (!hasAny) html += '<div style="grid-column:1/-1;text-align:center;padding:30px;color:#888;font-weight:bold;">📦 Больше предметов нет</div>';
    html += '</div>';

    container.innerHTML = html;
}

function showItemModal(id) {
    let item = ITEMS[id];
    if (!item) return;
    let count;
    if (item.isVirtual) {
        count = (typeof points !== 'undefined') ? points : 0;
    } else {
        count = getItemCount(id);
        if (count <= 0) return;
    }

    let meatModel = getInventoryMeatModel(id);
    let html = meatModel
        ? '<div style="display:flex;justify-content:center;align-items:center;min-height:84px;margin:0 0 5px;">' + meatModel.replace('width:76px;height:58px;', 'width:112px;height:82px;') + '</div><h2>' + item.name.toUpperCase() + '</h2>'
        : '<h2>' + item.icon + ' ' + item.name.toUpperCase() + '</h2>';
    html += '<div style="text-align:center;font-size:14px;color:#aaa;margin-bottom:10px;">Количество: <b style="color:#f5af19;">' + count + '</b></div>';
    html += '<div style="background:rgba(0,0,0,0.3);padding:12px;border-radius:12px;margin-bottom:12px;font-size:13px;line-height:1.5;">' + item.desc + '</div>';
    if (item.sellPrice) html += '<div style="text-align:center;margin-bottom:10px;font-size:14px;">💰 Продать: <b style="color:#f5af19;">' + item.sellPrice + '⭐</b> за штуку</div>';
    if (item.unsellable) html += '<div style="text-align:center;margin-bottom:10px;font-size:14px;color:#ff4444;">❌ Не продаётся</div>';

    html += '<div style="display:flex;flex-direction:column;gap:8px;">';
    if (item.isVirtual) {
        html += '<div style="text-align:center;font-size:13px;color:#f5af19;font-weight:900;padding:10px;background:rgba(245,175,25,0.15);border-radius:10px;">⭐ Твоя валюта — тратится на всё в игре</div>';
    } else if (item.actionFunction === "eatRawMeat") {
        html += '<button class="btn btn-primary" style="padding:12px;" onclick="eatRawMeat();">🍴 Съесть (+15% HP, лёгкий яд)</button>';
        html += '<button class="btn" style="padding:12px;background:linear-gradient(135deg,#f5af19,#f12711);color:white;font-weight:900;border:none;" onclick="cookMeat();">🎮 Готовить · 10⭐</button>';
    } else if (item.actionFunction === "eatCookedMeat") {
        html += '<button class="btn btn-primary" style="padding:12px;" onclick="eatCookedMeat();">🍴 Съесть (+25% HP, -30% голода)</button>';
    } else if (item.actionFunction === "eatPerfectCookedMeat") {
        html += '<button class="btn btn-primary" style="padding:12px;" onclick="eatPerfectCookedMeat();">🍴 Съесть (+35% HP, -45% голода)</button>';
    } else if (item.actionFunction === "eatBurntMeat") {
        html += '<button class="btn btn-primary" style="padding:12px;" onclick="eatBurntMeat();">🍴 Съесть (+10% HP, -10% голода)</button>';
    } else if (item.actionFunction === "eatMushroom") {
        html += '<button class="btn btn-primary" style="padding:12px;" onclick="eatMushroom();">🍄 Съесть · узнать эффект</button>';
    } else if (item.actionFunction === "eatHoney") {
        html += '<button class="btn btn-primary" style="padding:12px;" onclick="eatHoney();">🍯 Запустить лечение · +30% HP за 10 сек</button>';
    } else if (item.actionFunction === "eatPepper") {
        html += '<button class="btn btn-primary" style="padding:12px;" onclick="eatPepper();">🌶️ Ускорение +30% · 30 сек</button>';
    } else if (item.actionFunction === "eatIce") {
        html += '<button class="btn btn-primary" style="padding:12px;" onclick="eatIce();">🧊 Заморозить 5 ответных атак</button>';
    } else if (item.actionFunction === "eatBread") {
        html += '<button class="btn btn-primary" style="padding:12px;" onclick="eatBread();">🍞 Съесть хлеб (-40% голода)</button>';
    } else if (item.actionFunction === "drinkAntidote") {
        html += '<button class="btn btn-primary" style="padding:12px;" onclick="drinkAntidote();">🧪 Выпить (снять отравление)</button>';
    } else if (item.actionFunction === "eatFruit") {
        html += '<button class="btn btn-primary" style="padding:12px;" onclick="eatFruit(\'' + id + '\');">' + item.icon + ' Съесть</button>';
    } else if (item.actionFunction === "useKey") {
        html += '<button class="btn btn-primary" style="padding:12px;" onclick="useKey();">🔓 Использовать ключ</button>';
    } else if (item.actionFunction === "useWaystar") {
        html += '<button class="btn" style="padding:14px;background:linear-gradient(135deg,#ffd700,#ff8800);color:#1a1a2e;font-weight:900;border:none;font-size:15px;box-shadow:0 0 20px rgba(255,215,0,0.5);" onclick="useWaystar();">🌟 АКТИВИРОВАТЬ (+25 000⭐)</button>';
    }
    if (item.canSell && item.sellPrice) {
        html += '<button class="btn" style="padding:12px;background:#f5af19;color:#000;font-weight:900;" onclick="sellBones();">💰 Продать всё (' + (count * item.sellPrice) + '⭐)</button>';
    }
    html += '<button class="btn" style="padding:10px;background:#555;" onclick="closeModal()">Закрыть</button>';
    html += '</div>';

    let el = document.getElementById("modalContent");
    if (el) el.innerHTML = html;
    el = document.getElementById("modalOverlay");
    if (el) el.style.display = "flex";
}

window.ITEMS = ITEMS;
window.addItem = addItem;
window.removeItem = removeItem;
window.getItemCount = getItemCount;
window.tryDropLoot = tryDropLoot;
window.dropLivingStoneLoot = dropLivingStoneLoot;
window.eatRawMeat = eatRawMeat;
window.eatCookedMeat = eatCookedMeat;
window.eatPerfectCookedMeat = eatPerfectCookedMeat;
window.eatBurntMeat = eatBurntMeat;
window.completeMeatCooking = completeMeatCooking;
window.eatMushroom = eatMushroom;
window.eatHoney = eatHoney;
window.eatPepper = eatPepper;
window.eatIce = eatIce;
window.eatBread = eatBread;
window.drinkAntidote = drinkAntidote;
window.eatFruit = eatFruit;
window.cookMeat = cookMeat;
window.sellBones = sellBones;
window.useKey = useKey;
window.useWaystar = useWaystar;
window.tickHunger = tickHunger;
window.tickPoison = tickPoison;
window.getFoodMovementSpeedMultiplier = function() { return typeof activeBuffs !== "undefined" && Number(activeBuffs.pepperSpeed) > Date.now() ? 1.3 : 1; };
window.getHungerHpMult = getHungerHpMult;
window.getHungerFatigueMult = getHungerFatigueMult;
window.getObesitySpeedMult = getObesitySpeedMult;
window.saveInventory = saveInventory;
window.loadInventory = loadInventory;
window.resetInventory = resetInventory;
window.renderInventory = renderInventory;
window.showItemModal = showItemModal;

window.getTreasureUnlocked = function() { 
    if (treasureUnlocked === true) return true;
    if (treasureKeyUsed === true) return true;
    try {
        if (typeof defeatedBosses !== 'undefined' && Array.isArray(defeatedBosses) && defeatedBosses.includes(200)) {
            if (getItemCount("key") <= 0) {
                treasureUnlocked = true;
                treasureKeyUsed = true;
                return true;
            }
        }
    } catch(e) {}
    return false;
};

console.log("[INVENTORY] v1.9 — реформа еды и надёжные эффекты");
