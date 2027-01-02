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
        desc: "Странный ключ. Открывает тайные товары в Лавке. Пропадёт при ребирте.",
        stack: 10, canSell: false,
        actionFunction: "useKey"
    },
    stone_piece: {
        name: "Кусок камня", icon: "🪨",
        desc: "Осколок Живого Камня. Даже после той встречи он не остыл: внутри будто перекатывается тихий гул, а тонкие трещины иногда вспыхивают зелёным. Ты забрал его как доказательство пережитого. Но почему кажется, что это он тебя выбрал?",
        stack: 9999999, canSell: false, unsellable: true
    },
    // ★ НОВЫЙ ПРЕДМЕТ: ПУТЕВОДНАЯ ЗВЕЗДА ★
    jeppe_letter: {
        name: "Странное письмо от Джеппели", icon: "✉️",
        desc: "Старое письмо, написанное неровным почерком. Бумага испачкана, а некоторые слова практически невозможно разобрать.\n\n\"Если ты читаешь это письмо, значит, оно наконец-то добралось до нужного человека.\n\nМне нужна помощь. Приходи на 1650-ю волну. Я объясню всё при встрече.\n\nД. З.\"",
        stack: 1, canSell: false, unsellable: true
    },
    jeppe_key: {
        name: "Вонючий ключ от замка", icon: "🗝️",
        desc: "Интересно, где он его держал? ",
        stack: 1, canSell: false, unsellable: true
    },
    dio_diary: {
        name: "Дневник DIO", icon: "📔",
        desc: "Старая книга с золотистой обложкой. На ней выгравировано имя DIO. Кажется, её владелец записывал сюда нечто чрезвычайно важное.",
        stack: 1, canSell: false, unsellable: true,
        actionFunction: "readDioDiary"
    },
    waystar: {
        name: "Путеводная Звезда", icon: "🌟",
        desc: "Кусок Путеводной Звезды. При активации даёт 50 000 ⭐ и на 30 минут усиливает тебя: урон ×4, максимальное HP ×3, получение звёзд ×4 и иммунитет к накоплению усталости. Но стоило ли этого того?",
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
    const duration = 30 * 60 * 1000;
    const reward = 50000;
    if (typeof stackBuffBundle === "function") {
        stackBuffBundle([
            { buffId: "quadDamage", duration: duration },
            { buffId: "tripleHp", duration: duration },
            { buffId: "starsX4", duration: duration },
            { buffId: "fatigueImmune", duration: duration }
        ]);
    } else {
        const expiresAt = Date.now() + duration;
        activeBuffs.quadDamage = expiresAt;
        activeBuffs.tripleHp = expiresAt;
        activeBuffs.starsX4 = expiresAt;
        activeBuffs.fatigueImmune = expiresAt;
    }
    if (typeof updatePlayerStats === "function") updatePlayerStats();
    if (typeof window !== "undefined" && Number(window.playerMaxHp) > 0) playerHp = window.playerMaxHp;
    if (typeof points !== 'undefined') {
        points += reward;
        if (typeof maxPoints !== 'undefined' && points > maxPoints) maxPoints = points;
    }
    if (typeof renderPoints === 'function') renderPoints();
    if (typeof updateStatusDisplay === "function") updateStatusDisplay();
    if (typeof saveAll === 'function') saveAll();
    if (typeof renderActiveBuffs === "function") renderActiveBuffs();
    if (typeof showFloatingText === 'function') {
        showFloatingText("🌟 +" + reward.toLocaleString("ru-RU") + "⭐!", "#ffd700");
        setTimeout(function() { showFloatingText("⚔️ Урон ×4 · ❤️ HP ×3 · ⭐ Звёзды ×4 · 🛡️ Иммунитет к усталости · 30 минут!", "#ffcc55"); }, 500);
    }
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
function finishFoodUse(title, detail, color, shouldClose, playEatSound) {
    if (typeof updateStatusDisplay === "function") updateStatusDisplay();
    if (typeof updateEnemyStatusDisplay === "function") updateEnemyStatusDisplay();
    if (typeof updatePlayerStats === "function") updatePlayerStats();
    if (typeof saveAll === "function") saveAll();
    if (typeof renderInventory === "function") renderInventory();
    if (playEatSound === true && typeof window !== "undefined" && typeof window.sfxFoodEat === "function") {
        window.sfxFoodEat();
    }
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
        "Отравление на 10 секунд: " + rawPoisonRate + "% максимального HP/сек."), "#ba78d4", true, true);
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
    finishFoodUse(food.title, "+" + healed + " HP · голод -" + food.hunger + " · ожирение +" + food.obesity + ".", itemId === "perfect_cooked_meat" ? "#ffd700" : "#2ecc71", true, true);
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
        finishFoodUse("✨ Волшебный гриб!", "+" + healed + " HP · голод -3 · ожирение -2 · антидот +5" + (cured ? " · отравление снято!" : ""), "#e056fd", true, true);
    } else {
        if (poisonTimer <= 0) poisonDamageRate = 0.01;
        else poisonDamageRate = Math.max(Number(poisonDamageRate) || 0.01, 0.01);
        poisonTimer = Math.min(120, Math.max(0, Number(poisonTimer) || 0) + 6);
        if (antidotePoints >= 10) { poisonTimer = 0; poisonDamageRate = 0.02; antidotePoints = 0; }
        const toxinRate = poisonTimer > 0 ? (poisonDamageRate * 100).toFixed(1) : "0";
        finishFoodUse("☠️ Гриб оказался токсичным", "+" + healed + " HP · голод -3 · " +
            (poisonTimer > 0 ? "отравление на 6 секунд (" + toxinRate + "% максимального HP/сек.)" : "накопленный антидот сразу нейтрализовал яд") + ".", "#b46ad3", true, true);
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
    finishFoodUse("🍯 Мёд активирован", "Лечение +3% максимального HP в секунду. Осталось " + Math.ceil(honeyHealSecondsRemaining) + " секунд постепенного восстановления.", "#f5af19", true, true);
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
    finishFoodUse("🌶️ Перечный рывок!", "Скорость движения сердечка в бою +30% на " + seconds + " секунд. Потеря HP не применяется.", "#ff6b38", true, true);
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
    finishFoodUse("🍞 Хлеб", "Голод -40 пунктов · ожирение +1.", "#d8ad67", true, true);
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
    finishFoodUse(item.icon + " " + item.name, detail, cured ? "#45df8c" : "#8bd8ff", true, true);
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
            base: "#963b4b",
            rim: "#b84d5a",
            top: "#f39ba3",
            mid: "#d75e70",
            low: "#a83f58",
            marks: '<path d="M42 40 C52 31 62 32 70 39 C76 44 82 43 90 36 M94 57 C103 49 111 51 119 58 M47 66 C56 61 63 63 69 70" fill="none" stroke="#ffe0d8" stroke-width="5" stroke-linecap="round" opacity=".92"/><path d="M61 49 C66 44 73 45 77 50 M103 73 C109 68 115 69 120 73" fill="none" stroke="#ffb5b4" stroke-width="3" stroke-linecap="round"/>',
            shine: '<path d="M42 43 C50 31 63 29 75 36" fill="none" stroke="#fff1e8" stroke-width="4" stroke-linecap="round" opacity=".85"/><ellipse cx="92" cy="48" rx="8" ry="3" fill="#ffd7d0" opacity=".65"/>',
            special: '<path d="M34 57 C29 65 34 74 42 78" fill="none" stroke="#e9808e" stroke-width="3" stroke-linecap="round"/>'
        },
        burnt_meat: {
            label: "Плохо приготовленное мясо",
            base: "#17171c",
            rim: "#3d2928",
            top: "#78605a",
            mid: "#403036",
            low: "#211b21",
            marks: '<path d="M40 43 L55 38 L50 54 L67 49 L61 65 M81 34 L89 49 L82 60 L100 57 L96 73 M112 39 L105 54 L119 63" fill="none" stroke="#171519" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M46 69 Q57 62 65 70 M91 78 L104 69" fill="none" stroke="#b87955" stroke-width="3" stroke-linecap="round" opacity=".68"/>',
            shine: '<path d="M50 36 Q59 29 68 34" fill="none" stroke="#c6a69a" stroke-width="3" stroke-linecap="round" opacity=".5"/>',
            special: '<path d="M54 26 Q45 16 54 7 M88 25 Q79 13 89 4" fill="none" stroke="#a9a2a3" stroke-width="3" stroke-linecap="round" opacity=".42"/>'
        },
        cooked_meat: {
            label: "Обычное жареное мясо",
            base: "#693322",
            rim: "#9b4e2e",
            top: "#e5aa65",
            mid: "#bd713d",
            low: "#87432d",
            marks: '<path d="M43 40 L62 61 M68 32 L88 55 M94 31 L112 53" stroke="#643326" stroke-width="7" stroke-linecap="round" opacity=".88"/><path d="M47 48 L65 68 M72 42 L91 64 M99 41 L116 61" stroke="#f6ca83" stroke-width="2.5" stroke-linecap="round" opacity=".6"/>',
            shine: '<path d="M44 40 Q55 29 69 35" fill="none" stroke="#ffe4ad" stroke-width="4" stroke-linecap="round"/><ellipse cx="87" cy="43" rx="9" ry="4" fill="#ffd998" opacity=".45"/>',
            special: '<path d="M131 24 Q137 15 132 7" fill="none" stroke="#e8e1d7" stroke-width="3" stroke-linecap="round" opacity=".4"/>'
        },
        perfect_cooked_meat: {
            label: "Идеально приготовленное мясо",
            base: "#8e4829",
            rim: "#d18a42",
            top: "#ffe0a0",
            mid: "#d78b48",
            low: "#8d432b",
            marks: '<path d="M40 39 L61 64 M67 30 L90 58 M94 29 L118 56" stroke="#673323" stroke-width="7" stroke-linecap="round"/><path d="M44 47 L64 69 M71 39 L94 64 M99 38 L121 61" stroke="#ffe5a7" stroke-width="3" stroke-linecap="round" opacity=".78"/>',
            shine: '<path d="M40 39 Q55 26 72 33 Q84 37 92 33" fill="none" stroke="#fff3c9" stroke-width="5" stroke-linecap="round"/><ellipse cx="90" cy="46" rx="13" ry="5" fill="#fff0bd" opacity=".48"/><ellipse cx="61" cy="57" rx="5" ry="3" fill="#fff4d3" opacity=".8"/>',
            special: '<path d="M132 20 L136 29 L145 32 L136 35 L132 44 L128 35 L119 32 L128 29 Z" fill="#ffe29a"/><circle cx="27" cy="30" r="3" fill="#ffe29a"/><circle cx="135" cy="76" r="2.5" fill="#ffe29a"/>'
        }
    };
    const model = models[itemId];
    if (!model) return "";
    const gradientId = "mbMeat_" + itemId;
    const glow = itemId === "perfect_cooked_meat"
        ? '<ellipse cx="80" cy="55" rx="72" ry="43" fill="#ffca68" opacity=".13"/>'
        : "";
    return '<svg class="mb-inventory-meat-model" viewBox="0 0 160 110" role="img" aria-label="' + model.label + '" style="width:88px;height:66px;display:block;margin:0 auto;overflow:visible;">' +
        '<defs>' +
            '<linearGradient id="' + gradientId + '" x1="0" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="' + model.top + '"/><stop offset=".52" stop-color="' + model.mid + '"/><stop offset="1" stop-color="' + model.low + '"/></linearGradient>' +
            '<linearGradient id="' + gradientId + '_side" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + model.rim + '"/><stop offset="1" stop-color="' + model.base + '"/></linearGradient>' +
            '<radialGradient id="' + gradientId + '_shine" cx=".35" cy=".2" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".24"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
            '<filter id="' + gradientId + '_shadow" x="-30%" y="-30%" width="160%" height="180%"><feGaussianBlur stdDeviation="3"/></filter>' +
        '</defs>' +
        '<ellipse cx="81" cy="91" rx="54" ry="9" fill="#000" opacity=".42" filter="url(#' + gradientId + '_shadow)"/>' +
        glow +
        '<path d="M22 55 C22 37 38 29 53 31 C66 18 82 23 94 29 C111 19 131 31 136 45 C149 57 138 75 124 78 C111 91 93 86 82 84 C64 94 43 83 32 75 C19 72 15 63 22 55 Z" fill="url(#' + gradientId + '_side)" stroke="' + model.base + '" stroke-width="3"/>' +
        '<path d="M23 51 C22 34 39 27 54 29 C67 16 83 21 96 27 C112 18 131 29 136 43 C148 54 139 68 126 73 C111 84 94 80 82 78 C65 87 45 78 33 70 C21 68 17 58 23 51 Z" fill="url(#' + gradientId + ')" stroke="' + model.rim + '" stroke-width="3"/>' +
        '<path d="M25 51 C27 36 42 31 55 33 C67 23 82 27 94 32 C110 24 126 33 132 45 C136 55 128 65 117 67 C103 76 90 72 81 70 C64 78 48 69 37 65 C28 64 23 58 25 51 Z" fill="url(#' + gradientId + '_shine)"/>' +
        '<path d="M31 66 C44 76 62 78 79 73 C95 80 116 75 128 64" fill="none" stroke="' + model.base + '" stroke-width="4" opacity=".48" stroke-linecap="round"/>' +
        model.shine + model.marks + model.special +
        '<path d="M41 37 C46 32 53 31 59 33" fill="none" stroke="#fff" stroke-width="2" opacity=".28" stroke-linecap="round"/>' +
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
                html += '<div style="height:72px;display:flex;align-items:center;justify-content:center;">' + meatModel + '</div>';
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

function getInventoryItemDescription(id, item) {
    if (id === "stone_piece" && typeof highestWaveReached !== "undefined" &&
        Number(highestWaveReached) >= 2000) {
        return "Этот осколок не должен был пережить встречу с Живым Камнем. Но он тёплый. Под его поверхностью медленно пульсирует зелёный свет, будто внутри всё ещё бьётся чужое сердце. После 2000-й волны ты понял: Камень не просто раскололся. Он оставил здесь часть себя. И теперь, когда осколок лежит у тебя в руках, кажется, будто где-то далеко открывается один-единственный зелёный глаз… Он узнал тебя.";
    }
    return item && typeof item.desc === "string" ? item.desc : "";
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
        ? '<div style="display:flex;justify-content:center;align-items:center;min-height:84px;margin:0 0 5px;">' + meatModel.replace('width:88px;height:66px;', 'width:132px;height:99px;') + '</div><h2>' + item.name.toUpperCase() + '</h2>'
        : '<h2>' + item.icon + ' ' + item.name.toUpperCase() + '</h2>';
    html += '<div style="text-align:center;font-size:14px;color:#aaa;margin-bottom:10px;">Количество: <b style="color:#f5af19;">' + count + '</b></div>';
    html += '<div style="background:rgba(0,0,0,0.3);padding:12px;border-radius:12px;margin-bottom:12px;font-size:13px;line-height:1.5;">' + getInventoryItemDescription(id, item) + '</div>';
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
        html += '<button class="btn" style="padding:14px;background:linear-gradient(135deg,#ffd700,#ff8800);color:#1a1a2e;font-weight:900;border:none;font-size:15px;box-shadow:0 0 20px rgba(255,215,0,0.5);" onclick="useWaystar();">🌟 АКТИВИРОВАТЬ (+50 000⭐)</button>';
    } else if (item.actionFunction === "readDioDiary") {
        html += '<button class="btn" style="padding:13px;background:linear-gradient(135deg,#9b7838,#e3c56f);color:#211a0d;font-weight:900;border:1px solid #f0d889;" onclick="readDioDiary();">📖 ОТКРЫТЬ ДНЕВНИК</button>';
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
