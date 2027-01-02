// ============================================================
// CRAFTING v3.1 — ПРЯМОЕ СОХРАНЕНИЕ В localStorage
// Не полагается на slotData.saveAll() — пишет сам
// ============================================================
// ПОДКЛЮЧАТЬ ПОСЛЕ inventory.js, ПОСЛЕ game.js
// ============================================================

(function() {
    'use strict';

    if (window._craftingLoaded) {
        console.warn("[CRAFT] Уже загружено.");
        return;
    }
    window._craftingLoaded = true;

    // ============================================================
    // РЕСУРСЫ
    // ============================================================
    const RESOURCES = {
        plastic:      { name: "Пластик",              icon: "🟫", tier: 1, desc: "Обычный пластик. Основа для деталей." },
        iron:         { name: "Железо",               icon: "⚙️", tier: 1, desc: "Обычный металл." },
        wood:         { name: "Древесина",            icon: "🪵", tier: 1, desc: "Крепкое дерево." },
        avia_alum:    { name: "Авиационный алюминий", icon: "🪶", tier: 1, desc: "Лёгкий и прочный сплав." },
        coal:         { name: "Уголь",                icon: "⚫", tier: 1, desc: "Топливо для плавки." },
        sulfur:       { name: "Сера",                 icon: "🟡", tier: 1, desc: "Компонент пороха." },
        nitrate:      { name: "Селитра",              icon: "⚪", tier: 1, desc: "Окислитель для пороха." },

        steel:        { name: "Сталь",                icon: "🔩", tier: 2, desc: "Крепче железа." },
        chem:         { name: "Хим. реагенты",        icon: "🧪", tier: 2, desc: "Для обработки стали." },

        mithril:      { name: "Мифрил",               icon: "💠", tier: 3, desc: "Лёгкий и прочный металл." },
        polymer:      { name: "Ударопрочный полимер", icon: "🔷", tier: 3, desc: "В 250 раз прочнее стекла." },
        epic_stone:   { name: "Эпический камень",     icon: "🟪", tier: 3, desc: "Сгусток силы." },
        magic_dust:   { name: "Магическая пыль",      icon: "✨", tier: 3, desc: "Светящаяся пыль. Основа магии." },

        adamantite:   { name: "Адамантин",            icon: "🔶", tier: 4, desc: "Легендарный металл." },
        legendary_stone: { name: "Легендарный камень", icon: "🟨", tier: 4, desc: "Кристалл чистой силы." },
        soul_crystal: { name: "Кристалл души",        icon: "💜", tier: 5, desc: "Сердце живого существа." },
        elemental_heart: { name: "Сердце элементаля", icon: "❤️‍🔥", tier: 5, desc: "Пульсирующий огонь." }
    };

    const DROP_CHANCES = {
        plastic:    { minWave: 1,   baseChance: 0.15, maxChance: 0.30 },
        iron:       { minWave: 1,   baseChance: 0.12, maxChance: 0.25 },
        wood:       { minWave: 1,   baseChance: 0.18, maxChance: 0.32 },
        avia_alum:  { minWave: 1,   baseChance: 0.08, maxChance: 0.20 },
        coal:       { minWave: 1,   baseChance: 0.10, maxChance: 0.22 },
        sulfur:     { minWave: 1,   baseChance: 0.06, maxChance: 0.15 },
        nitrate:    { minWave: 1,   baseChance: 0.06, maxChance: 0.15 },

        steel:      { minWave: 100, baseChance: 0.06, maxChance: 0.18 },
        chem:       { minWave: 100, baseChance: 0.03, maxChance: 0.10 },

        mithril:    { minWave: 300, baseChance: 0.03, maxChance: 0.08 },
        polymer:    { minWave: 300, baseChance: 0.03, maxChance: 0.08 },
        epic_stone: { minWave: 300, baseChance: 0.02, maxChance: 0.05 },
        magic_dust: { minWave: 300, baseChance: 0.015, maxChance: 0.04 },

        adamantite: { minWave: 500, baseChance: 0.01, maxChance: 0.03 },
        legendary_stone: { minWave: 500, baseChance: 0.005, maxChance: 0.02 },
        soul_crystal:    { minWave: 700, baseChance: 0.003, maxChance: 0.015 },
        elemental_heart: { minWave: 700, baseChance: 0.003, maxChance: 0.015 }
    };

    const PROCESSES = [
        { id: "melt_plastic",  name: "Плавка пластика",     icon: "🔥", desc: "Расплавить пластик в жидкую массу.",
          input: { plastic: 3 },  output: { melted_plastic: 1 }, tier: 1 },
        { id: "melt_steel",    name: "Плавка стали",         icon: "🔥", desc: "Железо + уголь = сталь.",
          input: { iron: 3, coal: 1 }, output: { steel: 1 }, tier: 1 },
        { id: "gunpowder",     name: "Газовый порох",        icon: "⚗️", desc: "Классический чёрный порох.",
          input: { nitrate: 1, sulfur: 1, coal: 1 }, output: { gas_powder: 1 }, tier: 1 },
        { id: "weak_parts",    name: "Слабые запчасти",      icon: "🛠️", desc: "Простые детали для оружия.",
          input: { iron: 3, avia_alum: 2 }, output: { weak_parts: 1 }, tier: 1 },

        { id: "carburizing",   name: "Карбонитрирование",    icon: "🧪", desc: "Упрочнение стали углеродом и азотом.",
          input: { steel: 2, chem: 1 }, output: { hardened_steel: 1 }, tier: 2 },
        { id: "normal_parts",  name: "Обычные запчасти",     icon: "🛠️", desc: "Детали среднего качества.",
          input: { steel: 2, avia_alum: 1 }, output: { normal_parts: 1 }, tier: 2 },

        { id: "quality_parts", name: "Качественные запчасти", icon: "🛠️", desc: "Детали высокого класса.",
          input: { mithril: 2, polymer: 1 }, output: { quality_parts: 1 }, tier: 3 },
        { id: "magic_powder",  name: "Магический порох",     icon: "🔮", desc: "Порох с магической пылью.",
          input: { gas_powder: 1, magic_dust: 1 }, output: { magic_powder: 1 }, tier: 3 },

        { id: "power_parts",   name: "Мощные запчасти",      icon: "🛠️", desc: "Элитные детали.",
          input: { epic_stone: 2, mithril: 1 }, output: { power_parts: 1 }, tier: 4 },
        { id: "power_steel",   name: "Мощная сталь",         icon: "💠", desc: "Сплав с редкими металлами.",
          input: { hardened_steel: 2, mithril: 1 }, output: { power_steel: 1 }, tier: 4 },

        { id: "magic_steel",   name: "Магическая сталь",     icon: "✨", desc: "Сталь, пропитанная магией.",
          input: { adamantite: 2, magic_dust: 1, legendary_stone: 1 }, output: { magic_steel: 1 }, tier: 5 }
    ];

    const INTERMEDIATE = {
        melted_plastic: { name: "Расплавленный пластик", icon: "🫗", desc: "Жидкая масса для литья." },
        gas_powder:     { name: "Газовый порох",          icon: "⚗️", desc: "Топливо для выстрела." },
        weak_parts:     { name: "Слабые запчасти",        icon: "🛠️", desc: "Простые детали." },
        hardened_steel: { name: "Карбонитрированная сталь", icon: "🔷", desc: "Твёрдая снаружи, вязкая внутри." },
        normal_parts:   { name: "Обычные запчасти",       icon: "🛠️", desc: "Средние детали." },
        quality_parts:  { name: "Качественные запчасти",  icon: "🛠️", desc: "Высококлассные детали." },
        magic_powder:   { name: "Магический порох",       icon: "🔮", desc: "Заряжен силой." },
        power_parts:    { name: "Мощные запчасти",        icon: "🛠️", desc: "Элитные детали." },
        power_steel:    { name: "Мощная сталь",           icon: "💠", desc: "Усиленная сталь." },
        magic_steel:    { name: "Магическая сталь",       icon: "✨", desc: "Легендарный сплав." }
    };

    // ============================================================
    // ОРУЖИЕ
    // ============================================================
    const WEAPON_RECIPES = [
        { id: "pistol_c", name: "Пистолет", icon: "🔫", rarity: "Обычная", rarityClass: "common", tier: 1, damageMult: 0.5, shootRate: 12, bullets: 1, desc: "Стандартное оружие.", recipe: { melted_plastic: 5, weak_parts: 2, gas_powder: 1 } },
        { id: "pistol_r", name: "Пистолет+", icon: "🔫", rarity: "Редкая", rarityClass: "rare", tier: 2, damageMult: 0.7, shootRate: 11, bullets: 1, desc: "Улучшенный пистолет.", fromWeapon: "pistol_c", recipe: { normal_parts: 3, steel: 2, hardened_steel: 1 } },
        { id: "pistol_sr", name: "Пистолет++", icon: "🔫", rarity: "Сверх редкая", rarityClass: "superrare", tier: 3, damageMult: 1.0, shootRate: 10, bullets: 1, desc: "Продвинутый пистолет.", fromWeapon: "pistol_r", recipe: { quality_parts: 3, polymer: 2, hardened_steel: 2 } },
        { id: "pistol_e", name: "Пистолет Элит", icon: "🔫", rarity: "Эпик", rarityClass: "epic", tier: 4, damageMult: 1.4, shootRate: 9, bullets: 1, desc: "Элитный пистолет.", fromWeapon: "pistol_sr", recipe: { power_parts: 3, power_steel: 2, magic_powder: 1 } },
        { id: "pistol_l", name: "Пистолет Дракона", icon: "🐉🔫", rarity: "Легендарная", rarityClass: "legendary", tier: 5, damageMult: 1.9, shootRate: 8, bullets: 2, spread: 0.1, desc: "Двойной выстрел!", fromWeapon: "pistol_e", legendaryPerk: "doubleShot", recipe: { magic_steel: 2, soul_crystal: 1, elemental_heart: 1 } },

        { id: "shotgun_c", name: "Дробовик", icon: "🔫", rarity: "Обычная", rarityClass: "common", tier: 1, damageMult: 0.3, shootRate: 20, bullets: 3, spread: 0.3, desc: "3 пули веером.", recipe: { melted_plastic: 8, weak_parts: 3, gas_powder: 2 } },
        { id: "shotgun_r", name: "Дробовик+", icon: "🔫", rarity: "Редкая", rarityClass: "rare", tier: 2, damageMult: 0.42, shootRate: 18, bullets: 3, spread: 0.32, desc: "Улучшенный дробовик.", fromWeapon: "shotgun_c", recipe: { normal_parts: 4, steel: 3, hardened_steel: 2 } },
        { id: "shotgun_sr", name: "Дробовик++", icon: "🔫", rarity: "Сверх редкая", rarityClass: "superrare", tier: 3, damageMult: 0.6, shootRate: 17, bullets: 4, spread: 0.35, desc: "4 пули веером.", fromWeapon: "shotgun_r", recipe: { quality_parts: 4, polymer: 3, hardened_steel: 2 } },
        { id: "shotgun_e", name: "Дробовик Элит", icon: "🔫", rarity: "Эпик", rarityClass: "epic", tier: 4, damageMult: 0.85, shootRate: 16, bullets: 4, spread: 0.38, desc: "Мощный 4-ствольный.", fromWeapon: "shotgun_sr", recipe: { power_parts: 4, power_steel: 3, magic_powder: 2 } },
        { id: "shotgun_l", name: "Дробовик «Поглотитель»", icon: "🔫", rarity: "Легендарная", rarityClass: "legendary", tier: 5, damageMult: 1.1, shootRate: 15, bullets: 5, spread: 0.4, desc: "+5% поглощения урона.", fromWeapon: "shotgun_e", legendaryPerk: "absorb5", recipe: { magic_steel: 3, soul_crystal: 1, elemental_heart: 1 } },

        { id: "sniper_c", name: "Снайперка", icon: "🎯", rarity: "Обычная", rarityClass: "common", tier: 1, damageMult: 0.8, shootRate: 60, bullets: 1, desc: "Медленная, но мощная.", recipe: { melted_plastic: 6, weak_parts: 3, gas_powder: 2, avia_alum: 3 } },
        { id: "sniper_r", name: "Снайперка+", icon: "🎯", rarity: "Редкая", rarityClass: "rare", tier: 2, damageMult: 1.2, shootRate: 55, bullets: 1, desc: "Улучшенная дальность.", fromWeapon: "sniper_c", recipe: { normal_parts: 4, steel: 3, hardened_steel: 2 } },
        { id: "sniper_sr", name: "Снайперка++", icon: "🎯", rarity: "Сверх редкая", rarityClass: "superrare", tier: 3, damageMult: 1.8, shootRate: 50, bullets: 1, desc: "Пробивная мощь.", fromWeapon: "sniper_r", recipe: { quality_parts: 5, polymer: 3, hardened_steel: 3 } },
        { id: "sniper_e", name: "Снайперка Элит", icon: "🎯", rarity: "Эпик", rarityClass: "epic", tier: 4, damageMult: 2.6, shootRate: 45, bullets: 1, desc: "Элитная дальнобойность.", fromWeapon: "sniper_sr", recipe: { power_parts: 5, power_steel: 4, magic_powder: 2 } },
        { id: "sniper_l", name: "Снайперка «Прицел»", icon: "🎯", rarity: "Легендарная", rarityClass: "legendary", tier: 5, damageMult: 3.8, shootRate: 40, bullets: 1, desc: "+10% авто-наведение.", fromWeapon: "sniper_e", legendaryPerk: "autoAim10", recipe: { magic_steel: 4, soul_crystal: 2, elemental_heart: 1 } },

        { id: "sword_c", name: "Меч", icon: "⚔️", rarity: "Обычная", rarityClass: "common", tier: 1, damageMult: 0.6, shootRate: 14, bullets: 1, isMelee: true, desc: "Летящая волна.", recipe: { iron: 10, wood: 5, weak_parts: 2 } },
        { id: "sword_r", name: "Меч+", icon: "⚔️", rarity: "Редкая", rarityClass: "rare", tier: 2, damageMult: 0.9, shootRate: 13, bullets: 1, isMelee: true, desc: "Заточенный клинок.", fromWeapon: "sword_c", recipe: { normal_parts: 3, steel: 4, hardened_steel: 1 } },
        { id: "sword_sr", name: "Меч++", icon: "⚔️", rarity: "Сверх редкая", rarityClass: "superrare", tier: 3, damageMult: 1.3, shootRate: 12, bullets: 1, isMelee: true, desc: "Клинок из крепкой стали.", fromWeapon: "sword_r", recipe: { quality_parts: 4, polymer: 2, hardened_steel: 3 } },
        { id: "sword_e", name: "Меч Элит", icon: "⚔️", rarity: "Эпик", rarityClass: "epic", tier: 4, damageMult: 1.8, shootRate: 11, bullets: 1, isMelee: true, desc: "Мощный клинок.", fromWeapon: "sword_sr", recipe: { power_parts: 4, power_steel: 4, magic_powder: 2 } },
        { id: "sword_l", name: "Меч «Разрушитель»", icon: "⚔️", rarity: "Легендарная", rarityClass: "legendary", tier: 5, damageMult: 2.6, shootRate: 10, bullets: 1, isMelee: true, desc: "Уничтожает атаки босса.", fromWeapon: "sword_e", legendaryPerk: "destroyAttacks", recipe: { magic_steel: 3, soul_crystal: 2, elemental_heart: 2 } },

        { id: "smg_c", name: "Пулемёт", icon: "🔫", rarity: "Обычная", rarityClass: "common", tier: 1, damageMult: 0.14, shootRate: 6, bullets: 1, desc: "Быстрая стрельба.", recipe: { melted_plastic: 10, weak_parts: 4, gas_powder: 3, avia_alum: 4 } },
        { id: "smg_r", name: "Пулемёт+", icon: "🔫", rarity: "Редкая", rarityClass: "rare", tier: 2, damageMult: 0.20, shootRate: 5, bullets: 1, desc: "Ещё быстрее.", fromWeapon: "smg_c", recipe: { normal_parts: 4, steel: 3, hardened_steel: 2 } },
        { id: "smg_sr", name: "Пулемёт++", icon: "🔫", rarity: "Сверх редкая", rarityClass: "superrare", tier: 3, damageMult: 0.29, shootRate: 4, bullets: 1, desc: "Шквал пуль.", fromWeapon: "smg_r", recipe: { quality_parts: 5, polymer: 3, hardened_steel: 2 } },
        { id: "smg_e", name: "Пулемёт Элит", icon: "🔫", rarity: "Эпик", rarityClass: "epic", tier: 4, damageMult: 0.41, shootRate: 3, bullets: 1, desc: "Очень быстрая стрельба.", fromWeapon: "smg_sr", recipe: { power_parts: 5, power_steel: 3, magic_powder: 2 } },
        { id: "smg_l", name: "Пулемёт «Ярость»", icon: "🔫", rarity: "Легендарная", rarityClass: "legendary", tier: 5, damageMult: 0.59, shootRate: 3, bullets: 1, desc: "Чем меньше HP — тем быстрее.", fromWeapon: "smg_e", legendaryPerk: "rageSpeed", recipe: { magic_steel: 3, soul_crystal: 1, elemental_heart: 2 } }
    ];

    // ============================================================
    // БРОНЯ
    // ============================================================
    const ARMOR_RECIPES = [
        { id: "jacket_c", name: "Кожаная куртка", icon: "🧥", rarity: "Обычная", rarityClass: "common", tier: 1, bonuses: { speedMult: 1.05 }, desc: "+5% скорость.", recipe: { plastic: 5, wood: 3 } },
        { id: "jacket_r", name: "Куртка+", icon: "🧥", rarity: "Редкая", rarityClass: "rare", tier: 2, bonuses: { speedMult: 1.10, hpMult: 1.05 }, desc: "+10% скор., +5% HP.", fromArmor: "jacket_c", recipe: { normal_parts: 2, steel: 2, hardened_steel: 1 } },
        { id: "jacket_sr", name: "Куртка++", icon: "🧥", rarity: "Сверх редкая", rarityClass: "superrare", tier: 3, bonuses: { speedMult: 1.15, hpMult: 1.10 }, desc: "+15% скор., +10% HP.", fromArmor: "jacket_r", recipe: { quality_parts: 2, polymer: 2, hardened_steel: 1 } },
        { id: "jacket_e", name: "Куртка Элит", icon: "🧥", rarity: "Эпик", rarityClass: "epic", tier: 4, bonuses: { speedMult: 1.20, hpMult: 1.15 }, desc: "+20% скор., +15% HP.", fromArmor: "jacket_sr", recipe: { power_parts: 2, power_steel: 2, magic_powder: 1 } },
        { id: "jacket_l", name: "Куртка «Скороход»", icon: "🧥", rarity: "Легендарная", rarityClass: "legendary", tier: 5, bonuses: { speedMult: 1.30, hpMult: 1.25 }, desc: "+30% скор., +25% HP.", fromArmor: "jacket_e", recipe: { magic_steel: 2, soul_crystal: 1, elemental_heart: 1 } },

        { id: "chain_c", name: "Кольчуга", icon: "⛓️", rarity: "Обычная", rarityClass: "common", tier: 1, bonuses: { hpMult: 1.10, damageReduction: 0.03 }, desc: "+10% HP, +3% погл.", recipe: { iron: 15, steel: 5 } },
        { id: "chain_r", name: "Кольчуга+", icon: "⛓️", rarity: "Редкая", rarityClass: "rare", tier: 2, bonuses: { hpMult: 1.20, damageReduction: 0.06 }, desc: "+20% HP, +6% погл.", fromArmor: "chain_c", recipe: { normal_parts: 3, hardened_steel: 2, steel: 4 } },
        { id: "chain_sr", name: "Кольчуга++", icon: "⛓️", rarity: "Сверх редкая", rarityClass: "superrare", tier: 3, bonuses: { hpMult: 1.35, damageReduction: 0.10 }, desc: "+35% HP, +10% погл.", fromArmor: "chain_r", recipe: { quality_parts: 3, polymer: 2, hardened_steel: 3 } },
        { id: "chain_e", name: "Кольчуга Элит", icon: "⛓️", rarity: "Эпик", rarityClass: "epic", tier: 4, bonuses: { hpMult: 1.60, damageReduction: 0.15 }, desc: "+60% HP, +15% погл.", fromArmor: "chain_sr", recipe: { power_parts: 3, power_steel: 3, magic_powder: 2 } },
        { id: "chain_l", name: "Кольчуга «Стальная стена»", icon: "⛓️", rarity: "Легендарная", rarityClass: "legendary", tier: 5, bonuses: { hpMult: 2.0, damageReduction: 0.22 }, desc: "+100% HP, +22% погл.", fromArmor: "chain_e", recipe: { magic_steel: 3, soul_crystal: 2, elemental_heart: 2 } },

        { id: "heavy_c", name: "Тяжёлый доспех", icon: "🛡️", rarity: "Обычная", rarityClass: "common", tier: 1, bonuses: { hpMult: 1.25, speedMult: 0.92 }, desc: "+25% HP, -8% скор.", recipe: { iron: 25, steel: 10 } },
        { id: "heavy_r", name: "Тяжёлый+", icon: "🛡️", rarity: "Редкая", rarityClass: "rare", tier: 2, bonuses: { hpMult: 1.40, speedMult: 0.90, damageReduction: 0.05 }, desc: "+40% HP, -10% скор., +5% погл.", fromArmor: "heavy_c", recipe: { normal_parts: 4, hardened_steel: 3, steel: 5 } },
        { id: "heavy_sr", name: "Тяжёлый++", icon: "🛡️", rarity: "Сверх редкая", rarityClass: "superrare", tier: 3, bonuses: { hpMult: 1.60, speedMult: 0.88, damageReduction: 0.10 }, desc: "+60% HP, +10% погл.", fromArmor: "heavy_r", recipe: { quality_parts: 4, polymer: 3, hardened_steel: 4 } },
        { id: "heavy_e", name: "Тяжёлый Элит", icon: "🛡️", rarity: "Эпик", rarityClass: "epic", tier: 4, bonuses: { hpMult: 2.0, speedMult: 0.85, damageReduction: 0.15 }, desc: "+100% HP, +15% погл.", fromArmor: "heavy_sr", recipe: { power_parts: 4, power_steel: 4, magic_powder: 2 } },
        { id: "heavy_l", name: "Доспех титана", icon: "🗿", rarity: "Легендарная", rarityClass: "legendary", tier: 5, bonuses: { hpMult: 4.0, speedMult: 0.60, damageReduction: 0.30, regen: 0.03 }, desc: "+300% HP, +30% погл., реген 3%/сек.", fromArmor: "heavy_e", recipe: { magic_steel: 5, soul_crystal: 3, elemental_heart: 3 } },

        { id: "mage_c", name: "Мантия мага", icon: "🧙", rarity: "Обычная", rarityClass: "common", tier: 1, bonuses: { hpMult: 1.05, reflectChance: 0.02 }, desc: "+5% HP, 2% отражение.", recipe: { plastic: 8, wood: 5 } },
        { id: "mage_r", name: "Мантия+", icon: "🧙", rarity: "Редкая", rarityClass: "rare", tier: 2, bonuses: { hpMult: 1.15, reflectChance: 0.05 }, desc: "+15% HP, 5% отражение.", fromArmor: "mage_c", recipe: { normal_parts: 3, steel: 3, magic_dust: 2 } },
        { id: "mage_sr", name: "Мантия++", icon: "🧙", rarity: "Сверх редкая", rarityClass: "superrare", tier: 3, bonuses: { hpMult: 1.25, reflectChance: 0.08 }, desc: "+25% HP, 8% отражение.", fromArmor: "mage_r", recipe: { quality_parts: 3, polymer: 3, magic_dust: 3 } },
        { id: "mage_e", name: "Мантия Элит", icon: "🧙", rarity: "Эпик", rarityClass: "epic", tier: 4, bonuses: { hpMult: 1.40, reflectChance: 0.12, speedMult: 1.05 }, desc: "+40% HP, 12% отражение.", fromArmor: "mage_sr", recipe: { power_parts: 3, power_steel: 3, magic_powder: 3 } },
        { id: "mage_l", name: "Мантия Архимага", icon: "🧙", rarity: "Легендарная", rarityClass: "legendary", tier: 5, bonuses: { hpMult: 1.60, reflectChance: 0.20, speedMult: 1.15, regen: 0.02 }, desc: "+60% HP, 20% отражение, реген 2%/сек.", fromArmor: "mage_e", recipe: { magic_steel: 3, soul_crystal: 2, elemental_heart: 2 } }
    ];

    // ============================================================
    // ДАННЫЕ
    // ============================================================
    let resources = {};
    let equipment = { weapon: null, armor: null };
    let weaponStorage = [];
    let armorStorage = [];

    let _equipmentSavedForRebirth = null;

    // Обновляет уже выданные Стальные шары в старых сохранениях.
    function normalizeSteelBallWeapon(item) {
        if (!item || item.id !== "steel_ball") return false;
        item.name = "Стальной шар";
        item.icon = "🟢";
        item.rarity = "Легендарная";
        item.rarityClass = "legendary";
        item.tier = 5;
        item.damageMult = 1.5;
        item.shootRate = 24;
        item.bullets = 1;
        item.fixedShootRate = true;
        item.isSteelBall = true;
        item.knockback = 36;
        item.desc = "Стальной шар, созданный для использования Золотого вращения. В руках опытного пользователя способен продемонстрировать невероятную силу. Легендарное оружие. Зелёный стальной шар стреляет раз в 0,4 секунды, а с любой версией Джонни — раз в 0,3 секунды. Обычно рикошетит от стен 2–6 раз. Пока на уникальном боссе действует метка ногтя Tusk Act 4, рикошеты бесконечны, а после её окончания возвращается оставшийся лимит. Каждое попадание обычным Стальным шаром заряжает концентрацию на 0,25% (в 20 раз медленнее прежнего); получение реального урона отнимает 5%. При 100% открывается навык «Золотой шар» [F]. Золотой шар наносит в 2 раза больше урона, чем обычный Стальной шар, имеет бесконечные рикошеты и не исчезает до победы над боссом или поражения игрока. При касании движущейся атаки босса Золотой шар имеет 20% шанс уничтожить её. Если он выйдет через разлом Tusk Act 4 и разлом закроется, шар может застрять за ареной до конца боя. Сильно отбрасывает обычных врагов, а боссов лишь ненадолго сбивает с позиции.";
        return true;
    }

    function isSteelBallWeapon(item) {
        return !!item && (
            item.id === "steel_ball" ||
            item.isSteelBall === true ||
            item.name === "Стальной шар"
        );
    }

    function normalizeOwnedSteelBalls() {
        let changed = false;
        if (normalizeSteelBallWeapon(equipment.weapon)) changed = true;
        for (let item of weaponStorage) {
            if (normalizeSteelBallWeapon(item)) changed = true;
        }
        return changed;
    }

    // ★★★ КЛЮЧ ДЛЯ ПРЯМОГО СОХРАНЕНИЯ В localStorage ★★★
    const CRAFT_STORAGE_KEY = "crafting_data_v1";

    // ============================================================
    // ★★★ ПРЯМОЕ СОХРАНЕНИЕ / ЗАГРУЗКА localStorage ★★★
    // ============================================================
    function saveCraftingToLocalStorage() {
        if (typeof mbSlotDeleteInProgress !== 'undefined' && mbSlotDeleteInProgress) return false;
        if (typeof window.MBIsSlotWriteAllowed === 'function' &&
            !window.MBIsSlotWriteAllowed(typeof currentSlot !== 'undefined' ? currentSlot : -1)) return false;
        try {
            // Compare the actual crafting payload without its timestamp. The old
            // implementation regenerated timestamp on every saveAll(), forcing
            // two localStorage writes even when equipment and resources were unchanged.
            let data = {
                resources: JSON.parse(JSON.stringify(resources)),
                equipment: JSON.parse(JSON.stringify(equipment)),
                weaponStorage: JSON.parse(JSON.stringify(weaponStorage)),
                armorStorage: JSON.parse(JSON.stringify(armorStorage)),
                slot: (typeof currentSlot !== 'undefined') ? currentSlot : -1
            };
            let keys = [CRAFT_STORAGE_KEY];
            if (typeof currentSlot !== 'undefined' && currentSlot >= 0) {
                keys.push(CRAFT_STORAGE_KEY + "_slot" + currentSlot);
            }
            function hasSameCraftingPayload(raw) {
                if (!raw) return false;
                try {
                    let previous = JSON.parse(raw);
                    let comparable = {
                        resources: previous.resources || {},
                        equipment: previous.equipment || { weapon: null, armor: null },
                        weaponStorage: previous.weaponStorage || [],
                        armorStorage: previous.armorStorage || [],
                        slot: (typeof previous.slot === 'number') ? previous.slot : -1
                    };
                    return JSON.stringify(comparable) === JSON.stringify(data);
                } catch (_error) {
                    return false;
                }
            }
            let changed = keys.some(function(key) {
                return !hasSameCraftingPayload(localStorage.getItem(key));
            });
            if (!changed) return true;

            data.timestamp = Date.now();
            let json = JSON.stringify(data);
            keys.forEach(function(key) {
                if (!hasSameCraftingPayload(localStorage.getItem(key))) {
                    localStorage.setItem(key, json);
                }
            });
            console.log("[CRAFT] ✅ Сохранено в localStorage:", {
                weapon: equipment.weapon ? equipment.weapon.name : null,
                armor: equipment.armor ? equipment.armor.name : null,
                weapons: weaponStorage.length,
                armors: armorStorage.length,
                resources: Object.keys(resources).length,
                size: json.length
            });
            return true;
        } catch(e) {
            console.error("[CRAFT] saveCraftingToLocalStorage error:", e);
            return false;
        }
    }

    function loadCraftingFromLocalStorage() {
        try {
            // ★ Пробуем сначала по слоту, потом общий ★
            let json = null;
            if (typeof currentSlot !== 'undefined' && currentSlot >= 0) {
                json = localStorage.getItem(CRAFT_STORAGE_KEY + "_slot" + currentSlot);
            }
            if (!json) {
                json = localStorage.getItem(CRAFT_STORAGE_KEY);
            }
            if (!json) {
                console.log("[CRAFT] Нет сохранённых данных в localStorage");
                return false;
            }
            let data = JSON.parse(json);
            resources = data.resources || {};
            equipment = data.equipment || { weapon: null, armor: null };
            weaponStorage = data.weaponStorage || [];
            armorStorage = data.armorStorage || [];
            if (normalizeOwnedSteelBalls()) saveCraftingToLocalStorage();
            console.log("[CRAFT] ✅ Загружено из localStorage:", {
                weapon: equipment.weapon ? equipment.weapon.name : null,
                armor: equipment.armor ? equipment.armor.name : null,
                weapons: weaponStorage.length,
                armors: armorStorage.length,
                resources: Object.keys(resources).length
            });
            return true;
        } catch(e) {
            console.error("[CRAFT] loadCraftingFromLocalStorage error:", e);
            return false;
        }
    }

    // ★★★ ОБЪЕДИНЁННАЯ ФУНКЦИЯ СОХРАНЕНИЯ ★★★
    function saveCraftingData() {
        if (typeof mbSlotDeleteInProgress !== 'undefined' && mbSlotDeleteInProgress) return false;
        if (typeof window.MBIsSlotWriteAllowed === 'function' &&
            !window.MBIsSlotWriteAllowed(typeof currentSlot !== 'undefined' ? currentSlot : -1)) return false;
        // 1. Синхронизируем ссылки в slotData. game.js сериализует их
        // один раз вместе с основным сохранением, без лишних JSON-копий.
        try {
            if (typeof slotData !== 'undefined' && slotData) {
                slotData.resources = resources;
                slotData.equipment = equipment;
                slotData.weaponStorage = weaponStorage;
                slotData.armorStorage = armorStorage;
            }
        } catch(e) {}
        // 2. Сохраняем НАПРЯМУЮ в localStorage (независимо от saveAll)
        saveCraftingToLocalStorage();
        // 3. Вызываем saveAll для остальных данных игры
        if (typeof saveAll === 'function') {
            try { saveAll(); } catch(e) {}
        }
    }

    // ★★★ ИНИЦИАЛИЗАЦИЯ: загружаем из localStorage сразу ★★★
    loadCraftingFromLocalStorage();

    function isModer() {
        try {
            return typeof mode !== 'undefined' && mode === "moder" && (typeof moderUnlocked !== 'undefined' && moderUnlocked);
        } catch(e) { return false; }
    }

    function addResource(id, count, deferRefresh) {
        if (!RESOURCES[id] && !INTERMEDIATE[id]) return;
        if (!resources[id]) resources[id] = 0;
        resources[id] += count;
        if (deferRefresh) return;
        saveCraftingData();
        if (typeof renderInventory === 'function') renderInventory();
    }

    function getResource(id) { return resources[id] || 0; }

    function removeResource(id, count) {
        if (!resources[id] || resources[id] < count) return false;
        resources[id] -= count;
        if (resources[id] <= 0) delete resources[id];
        saveCraftingData();
        return true;
    }

    function getDropChance(id, wave) {
        let info = DROP_CHANCES[id];
        if (!info) return 0;
        if (wave < info.minWave) return 0;
        let t = Math.min(1, (wave - info.minWave) / 1000);
        return info.baseChance + (info.maxChance - info.baseChance) * t;
    }

    function tryDropResources(wave, isBoss) {
        let multiplier = isBoss ? 3 : 1;
        let dropped = 0;
        for (let id in DROP_CHANCES) {
            let chance = getDropChance(id, wave) * multiplier;
            if (Math.random() < chance) {
                let count = 1;
                if (isBoss && Math.random() < 0.3) count = 2;
                addResource(id, count, true);
                dropped++;
                let icon = RESOURCES[id] ? RESOURCES[id].icon : "📦";
                let name = RESOURCES[id] ? RESOURCES[id].name : id;
                let receiptText = icon + " " + name + " +" + count;
                let shouldHideReceipt = typeof window !== "undefined" &&
                    typeof window.MBShouldHideClickTexts === "function" &&
                    window.MBShouldHideClickTexts(receiptText);
                if (typeof showFloatingText === 'function' && !shouldHideReceipt) {
                    showFloatingText(receiptText, "#aaddff");
                }
            }
        }
        // A kill can drop several materials: persist and redraw the inventory only once.
        if (dropped > 0) {
            saveCraftingData();
            if (typeof renderInventory === 'function') renderInventory();
        }
        return dropped;
    }

    function canCraft(recipe) {
        if (isModer()) return true;
        for (let id in recipe) {
            if (getResource(id) < recipe[id]) return false;
        }
        return true;
    }

    function craftProcess(processId) {
        let proc = PROCESSES.find(p => p.id === processId);
        if (!proc) return;
        let freeMode = isModer();
        if (!freeMode && !canCraft(proc.input)) { alert("❌ Не хватает ресурсов!"); return; }
        if (!freeMode) {
            for (let id in proc.input) removeResource(id, proc.input[id]);
        }
        for (let id in proc.output) addResource(id, proc.output[id]);
        saveCraftingData();
        if (typeof renderInventory === 'function') renderInventory();
        if (typeof sfxCardObtain === 'function') sfxCardObtain();
        if (typeof showFloatingText === 'function') showFloatingText(proc.icon + " " + proc.name + " готово!", "#f5af19");
    }

    function craftItem(recipeId, type) {
        let list = (type === "weapon") ? WEAPON_RECIPES : ARMOR_RECIPES;
        let recipe = list.find(r => r.id === recipeId);
        if (!recipe) { alert("❌ Рецепт не найден"); return; }
        let freeMode = isModer();

        if (recipe.fromWeapon && !freeMode) {
            let currentW = equipment.weapon;
            let inStorage = weaponStorage.some(w => w.id === recipe.fromWeapon);
            if ((!currentW || currentW.id !== recipe.fromWeapon) && !inStorage) {
                let baseName = WEAPON_RECIPES.find(r => r.id === recipe.fromWeapon);
                alert("❌ Нужно иметь: " + (baseName ? baseName.name : recipe.fromWeapon));
                return;
            }
            if (inStorage) {
                let idx = weaponStorage.findIndex(w => w.id === recipe.fromWeapon);
                if (idx !== -1) weaponStorage.splice(idx, 1);
            }
        }
        if (recipe.fromArmor && !freeMode) {
            let currentA = equipment.armor;
            let inStorage = armorStorage.some(a => a.id === recipe.fromArmor);
            if ((!currentA || currentA.id !== recipe.fromArmor) && !inStorage) {
                let baseName = ARMOR_RECIPES.find(r => r.id === recipe.fromArmor);
                alert("❌ Нужно иметь: " + (baseName ? baseName.name : recipe.fromArmor));
                return;
            }
            if (inStorage) {
                let idx = armorStorage.findIndex(a => a.id === recipe.fromArmor);
                if (idx !== -1) armorStorage.splice(idx, 1);
            }
        }

        if (!freeMode && !canCraft(recipe.recipe)) { alert("❌ Не хватает материалов!"); return; }
        if (!freeMode) {
            for (let id in recipe.recipe) removeResource(id, recipe.recipe[id]);
        }

        let item = JSON.parse(JSON.stringify(recipe));
        item.uid = Date.now() + Math.random() + Math.random();
        item.craftedAt = Date.now();

        if (type === "weapon") {
            if (equipment.weapon) weaponStorage.push(equipment.weapon);
            equipment.weapon = item;
        } else if (type === "armor") {
            if (equipment.armor) armorStorage.push(equipment.armor);
            equipment.armor = item;
        }

        saveCraftingData();
        if (typeof renderInventory === 'function') renderInventory();
        if (typeof updatePlayerStats === 'function') { try { updatePlayerStats(); } catch(e) {} }
        if (typeof sfxCardObtain === 'function') sfxCardObtain();
        if (typeof showFloatingText === 'function') showFloatingText("🔨 " + item.icon + " " + item.name + " надето!", "#f5af19");
    }

    function equipFromStorage(uid, type) {
        if (type === "weapon") {
            let idx = weaponStorage.findIndex(w => w.uid === uid);
            if (idx === -1) return;
            let old = equipment.weapon;
            equipment.weapon = weaponStorage[idx];
            weaponStorage.splice(idx, 1);
            if (old) weaponStorage.push(old);
        } else if (type === "armor") {
            let idx = armorStorage.findIndex(a => a.uid === uid);
            if (idx === -1) return;
            let old = equipment.armor;
            equipment.armor = armorStorage[idx];
            armorStorage.splice(idx, 1);
            if (old) armorStorage.push(old);
        }
        saveCraftingData();
        if (typeof renderInventory === 'function') renderInventory();
        if (typeof updatePlayerStats === 'function') { try { updatePlayerStats(); } catch(e) {} }
        if (typeof showFloatingText === 'function') showFloatingText("⚔️ Надето из хранилища!", "#2ecc71");
    }

    function sellFromStorage(uid, type) {
        let item;
        if (type === "weapon") {
            let idx = weaponStorage.findIndex(w => w.uid === uid);
            if (idx === -1) return;
            item = weaponStorage[idx];
        } else if (type === "armor") {
            let idx = armorStorage.findIndex(a => a.uid === uid);
            if (idx === -1) return;
            item = armorStorage[idx];
        }
        if (!item) return;
        if (isSteelBallWeapon(item)) {
            if (typeof showFloatingText === 'function') {
                showFloatingText("🔒 Стальной шар нельзя продать!", "#8bd5ff");
            } else if (typeof alert === 'function') {
                alert("Стальной шар нельзя продать!");
            }
            return false;
        }
        let rarityPrices = { "Обычная": 50, "Редкая": 200, "Сверх редкая": 800, "Эпик": 3000, "Легендарная": 15000 };
        let price = rarityPrices[item.rarity] || 100;
        if (!confirm("💰 Продать " + item.icon + " " + item.name + " за " + price + "⭐?")) return;

        if (type === "weapon") {
            let idx = weaponStorage.findIndex(w => w.uid === uid);
            if (idx !== -1) weaponStorage.splice(idx, 1);
        } else {
            let idx = armorStorage.findIndex(a => a.uid === uid);
            if (idx !== -1) armorStorage.splice(idx, 1);
        }

        if (typeof points !== 'undefined') {
            points += price;
            if (typeof maxPoints !== 'undefined' && points > maxPoints) maxPoints = points;
        }
        if (typeof renderPoints === 'function') renderPoints();
        saveCraftingData();
        if (typeof renderInventory === 'function') renderInventory();
        if (typeof showFloatingText === 'function') showFloatingText("💰 +" + price + "⭐", "#f5af19");
    }

    function unequipWeapon() {
        if (equipment.weapon) {
            weaponStorage.push(equipment.weapon);
            equipment.weapon = null;
        }
        saveCraftingData();
        if (typeof renderInventory === 'function') renderInventory();
        if (typeof updatePlayerStats === 'function') { try { updatePlayerStats(); } catch(e) {} }
    }

    function unequipArmor() {
        if (equipment.armor) {
            armorStorage.push(equipment.armor);
            equipment.armor = null;
        }
        saveCraftingData();
        if (typeof renderInventory === 'function') renderInventory();
        if (typeof updatePlayerStats === 'function') { try { updatePlayerStats(); } catch(e) {} }
    }

    function getEquipmentBonuses() {
        let total = { hpMult: 1.0, speedMult: 1.0, damageReduction: 0, reflectChance: 0, regen: 0 };
        if (equipment.armor && equipment.armor.bonuses) {
            let b = equipment.armor.bonuses;
            if (b.hpMult) total.hpMult *= b.hpMult;
            if (b.speedMult) total.speedMult *= b.speedMult;
            if (b.damageReduction) total.damageReduction += b.damageReduction;
            if (b.reflectChance) total.reflectChance += b.reflectChance;
            if (b.regen) total.regen += b.regen;
        }
        return total;
    }

    function saveEquipmentBeforeRebirth() {
        _equipmentSavedForRebirth = {
            weapon: equipment.weapon ? JSON.parse(JSON.stringify(equipment.weapon)) : null,
            armor: equipment.armor ? JSON.parse(JSON.stringify(equipment.armor)) : null,
            weaponStorage: JSON.parse(JSON.stringify(weaponStorage)),
            armorStorage: JSON.parse(JSON.stringify(armorStorage))
        };
    }

    function restoreEquipmentAfterRebirth() {
        if (!_equipmentSavedForRebirth) return;
        equipment.weapon = _equipmentSavedForRebirth.weapon;
        equipment.armor = _equipmentSavedForRebirth.armor;
        weaponStorage = _equipmentSavedForRebirth.weaponStorage;
        armorStorage = _equipmentSavedForRebirth.armorStorage;
        _equipmentSavedForRebirth = null;
        saveCraftingData();
    }

    // ============================================================
    // ПАТЧИ
    // ============================================================
    function patchUpdatePlayerStats() {
        if (typeof window.updatePlayerStats !== 'function') return false;
        if (window._craftUpdateStatsPatched) return true;
        let original = window.updatePlayerStats;
        window.updatePlayerStats = function() {
            let eq = getEquipmentBonuses();
            let originalBonus = window.teamHpBonus || 0;
            try {
                if (eq.hpMult !== 1.0) {
                    let baseHp = 50 + (typeof upgrades !== 'undefined' ? upgrades.hp.level * upgrades.hp.increment : 0);
                    let currentTotalHp = baseHp + (window.teamHpBonus || 0);
                    let desiredTotal = currentTotalHp * eq.hpMult;
                    window.teamHpBonus = desiredTotal - baseHp;
                }
            } catch(e) {}
            let result = original.apply(this, arguments);
            window.teamHpBonus = originalBonus;
            return result;
        };
        window._craftUpdateStatsPatched = true;
        return true;
    }

    // ★★★ ПАТЧ saveAll: перехватываем и записываем НАШИ данные в localStorage ★★★
    function patchSaveAll() {
        if (typeof window.saveAll !== 'function') return false;
        if (window._craftSaveAllPatched) return true;
        let original = window.saveAll;
        window.saveAll = function() {
            // Main game save already serializes resources/equipment. Attach storage
            // arrays by reference so they are included in that same slot write.
            try {
                if (typeof slotData !== 'undefined' && slotData) {
                    slotData.resources = resources;
                    slotData.equipment = equipment;
                    slotData.weaponStorage = weaponStorage;
                    slotData.armorStorage = armorStorage;
                }
            } catch(e) {}
            // Sidecar is written by saveCraftingData() when crafting actually changes,
            // not redundantly after every unrelated combat autosave.
            return original.apply(this, arguments);
        };
        window._craftSaveAllPatched = true;
        console.log("[CRAFT] ✅ saveAll пропатчен (без дублирующей записи sidecar)");
        return true;
    }

    // ★★★ ПАТЧ loadGameData: ПОСЛЕ оригинала ВОССТАНАВЛИВАЕМ из НАШЕГО ключа ★★★
    function patchLoadGameData() {
        if (typeof window.loadGameData !== 'function') return false;
        if (window._craftLoadPatched) return true;
        let original = window.loadGameData;
        window.loadGameData = function(d) {
            // Capture the slot-matched sidecar as a fallback for older save formats.
            const sidecarLoaded = loadCraftingFromLocalStorage();
            const sidecar = sidecarLoaded ? {
                resources: resources,
                equipment: equipment,
                weaponStorage: weaponStorage,
                armorStorage: armorStorage
            } : null;

            // The main slot payload is authoritative whenever it has the field.
            let result = original.apply(this, arguments);
            const hasField = function(key) {
                return !!d && Object.prototype.hasOwnProperty.call(d, key);
            };

            resources = hasField("resources")
                ? (d.resources && typeof d.resources === "object" ? d.resources : {})
                : (sidecar ? sidecar.resources : {});
            equipment = hasField("equipment")
                ? (d.equipment && typeof d.equipment === "object" ? d.equipment : { weapon: null, armor: null })
                : (sidecar ? sidecar.equipment : { weapon: null, armor: null });
            weaponStorage = hasField("weaponStorage") && Array.isArray(d.weaponStorage)
                ? d.weaponStorage : (sidecar ? sidecar.weaponStorage : []);
            armorStorage = hasField("armorStorage") && Array.isArray(d.armorStorage)
                ? d.armorStorage : (sidecar ? sidecar.armorStorage : []);

            function nerfItem(item) {
                if (!item || !item.id) return;
                if (normalizeSteelBallWeapon(item)) return;
                let nerfed = WEAPON_RECIPES.find(r => r.id === item.id);
                if (nerfed) {
                    item.damageMult = nerfed.damageMult;
                    item.bullets = nerfed.bullets;
                    item.shootRate = nerfed.shootRate;
                    item.spread = nerfed.spread;
                    item.legendaryPerk = nerfed.legendaryPerk;
                }
            }
            nerfItem(equipment.weapon);
            for (let w of weaponStorage) nerfItem(w);

            try {
                if (typeof slotData !== 'undefined' && slotData) {
                    slotData.resources = resources;
                    slotData.equipment = equipment;
                    slotData.weaponStorage = weaponStorage;
                    slotData.armorStorage = armorStorage;
                }
            } catch(e) {}

            console.log("[CRAFT] loadGameData: снаряжение восстановлено", {
                slot: typeof currentSlot !== "undefined" ? currentSlot : -1,
                weapon: equipment.weapon ? equipment.weapon.name : null,
                armor: equipment.armor ? equipment.armor.name : null
            });
            return result;
        };
        window._craftLoadPatched = true;
        console.log("[CRAFT] ✅ loadGameData пропатчен");
        return true;
    }

    function patchInitNewGame() {
        if (typeof window.initNewGame !== 'function') return false;
        if (window._craftInitPatched) return true;
        let original = window.initNewGame;
        window.initNewGame = function() {
            resources = {};
            equipment = { weapon: null, armor: null };
            weaponStorage = [];
            armorStorage = [];
            let result = original.apply(this, arguments);
            saveCraftingData();
            return result;
        };
        window._craftInitPatched = true;
        return true;
    }

    // ★★★ ПАТЧ switchToSlot: СОХРАНЯЕМ ТЕКУЩИЙ, ЗАТЕМ ЗАГРУЖАЕМ НОВЫЙ ★★★
    function patchSwitchToSlot() {
        if (typeof window.switchToSlot !== 'function') return false;
        if (window._craftSwitchSlotPatched) return true;
        let original = window.switchToSlot;
        window.switchToSlot = async function(slot) {
            // Сохраняем инвентарь исходного слота перед асинхронным переключением.
            saveCraftingToLocalStorage();
            try {
                return await original.apply(this, arguments);
            } finally {
                // loadGameData уже восстановил данные целевого слота, используя
                // его sidecar только как fallback для старого формата.
                // Не перечитываем sidecar повторно: он не должен перетирать основной save.
                if (typeof renderInventory === 'function') {
                    setTimeout(renderInventory, 100);
                }
            }
        };
        window._craftSwitchSlotPatched = true;
        return true;
    }

    function clearCraftingForRebirth() {
        resources = {};
        equipment = { weapon: null, armor: null };
        weaponStorage = [];
        armorStorage = [];
        _equipmentSavedForRebirth = null;
        try {
            if (typeof slotData !== 'undefined' && slotData) {
                slotData.resources = {};
                slotData.equipment = { weapon: null, armor: null };
                slotData.weaponStorage = [];
                slotData.armorStorage = [];
            }
        } catch (e) {}
        // Write an empty state to both the current-slot and fallback crafting save.
        saveCraftingToLocalStorage();
        return true;
    }
    window.clearCraftingForRebirth = clearCraftingForRebirth;

    function patchDoRebirth() {
        if (typeof window.doRebirth !== 'function') return false;
        if (window._craftRebirthPatched) return true;
        let original = window.doRebirth;
        window.doRebirth = function() {
            let rebirthBefore = (typeof rebirthCount !== 'undefined') ? (Number(rebirthCount) || 0) : 0;
            let result = original.apply(this, arguments);
            let rebirthAfter = (typeof rebirthCount !== 'undefined') ? (Number(rebirthCount) || 0) : rebirthBefore;
            // doRebirth returns undefined on both success and failure; the counter tells us if it succeeded.
            if (rebirthAfter > rebirthBefore) {
                clearCraftingForRebirth();
                if (typeof saveAll === 'function') { try { saveAll(); } catch (e) {} }
                if (typeof renderInventory === 'function') renderInventory();
                if (typeof updatePlayerStats === 'function') { try { updatePlayerStats(); } catch (e) {} }
            }
            return result;
        };
        window._craftRebirthPatched = true;
        return true;
    }

    function patchVictory() {
        if (typeof window.victory !== 'function') return false;
        if (window._craftVictoryPatched) return true;
        let original = window.victory;
        window.victory = function() {
            try {
                let isBoss = (wave % 10 === 0);
                tryDropResources(wave, isBoss);
            } catch(e) {}
            return original.apply(this, arguments);
        };
        window._craftVictoryPatched = true;
        return true;
    }

    function patchRunAfkTick() {
        if (typeof window.runAfkTick !== 'function') return false;
        if (window._craftAfkPatched) return true;
        let original = window.runAfkTick;
        window.runAfkTick = function() {
            try {
                if (Math.random() < 0.3) tryDropResources(afkCurrentWave || wave, false);
            } catch(e) {}
            return original.apply(this, arguments);
        };
        window._craftAfkPatched = true;
        return true;
    }

    // ★★★ ПАТЧ finishSlotLoad ★★★
    function patchFinishSlotLoad() {
        if (typeof window.finishSlotLoad !== 'function') return false;
        if (window._craftFinishSlotPatched) return true;
        let original = window.finishSlotLoad;
        window.finishSlotLoad = function(slot) {
            let result = original.apply(this, arguments);
            // loadGameData already restored the selected slot. Do not reload its sidecar here.
            try {
                if (typeof slotData !== 'undefined' && slotData) {
                    slotData.resources = resources;
                    slotData.equipment = equipment;
                    slotData.weaponStorage = weaponStorage;
                    slotData.armorStorage = armorStorage;
                }
            } catch(e) {}
            // Refresh this slot's sidecar once after ownership is established.
            saveCraftingToLocalStorage();
            if (typeof renderInventory === 'function') {
                setTimeout(renderInventory, 200);
            }
            console.log("[CRAFT] finishSlotLoad: данные подтверждены для слота " + slot);
            return result;
        };
        window._craftFinishSlotPatched = true;
        return true;
    }

    // ============================================================
    // РЕНДЕР
    // ============================================================
    let currentInvTab = "items";
    let currentCraftTab = "processes";
    let currentEquipTab = "weapons";

    function renderInventoryExtended() {
        let container = document.getElementById("inventoryContent");
        if (!container) return;
        let html = '';

        html += '<div style="display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap;">';
        let tabs = [
            { id: "items", label: "📦 Предметы" },
            { id: "resources", label: "💎 Ресурсы" },
            { id: "equipment", label: "⚔️ Снаряжение" },
            { id: "craft", label: "🔥 Ковка" }
        ];
        for (let t of tabs) {
            let active = (t.id === currentInvTab);
            html += '<button class="btn" onclick="switchInvTab(\'' + t.id + '\')" style="flex:1;min-width:80px;padding:8px 4px;font-size:11px;font-weight:900;' + (active ? 'background:linear-gradient(135deg,#f5af19,#f12711);border:none;color:#fff;' : 'background:#2c2c3a;') + '">' + t.label + '</button>';
        }
        html += '</div>';

        html += '<div id="invTabContent">';
        if (currentInvTab === "items") html += renderItemsTab();
        else if (currentInvTab === "resources") html += renderResourcesTab();
        else if (currentInvTab === "equipment") html += renderEquipmentTab();
        else if (currentInvTab === "craft") html += renderCraftTab();
        html += '</div>';
        container.innerHTML = html;
    }

    function renderItemsTab() {
        let html = '';
        html += '<div style="background:rgba(0,0,0,0.3);border-radius:14px;padding:12px;margin-bottom:12px;">';
        let hungerColor = (typeof hunger !== 'undefined') ? (hunger < 30 ? "#2ecc71" : hunger < 60 ? "#f5af19" : hunger < 85 ? "#e67e22" : "#e74c3c") : "#aaa";
        html += '<div style="font-weight:800;font-size:13px;margin-bottom:6px;">🍽️ Голод: <span style="color:' + hungerColor + ';">' + Math.floor(hunger || 0) + '%</span></div>';
        html += '<div style="background:rgba(0,0,0,0.5);border-radius:6px;height:10px;overflow:hidden;"><div style="width:' + (hunger || 0) + '%;height:100%;background:' + hungerColor + ';"></div></div>';
        html += '</div>';
        html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(90px,1fr));gap:8px;">';
        let currentStars = (typeof points !== 'undefined') ? points : 0;
        html += '<div style="background:linear-gradient(180deg,#3a2f15,#1a1510);border:2px solid #f5af19;border-radius:14px;padding:10px 6px;text-align:center;">';
        html += '<div onclick="showItemModal(\'star\')" style="cursor:pointer;">';
        html += '<div style="font-size:36px;">⭐</div>';
        html += '<div style="font-size:11px;font-weight:800;margin-top:4px;color:#f5af19;">Звезда</div>';
        html += '<div style="font-size:12px;font-weight:900;color:#f5af19;">x' + currentStars + '</div>';
        html += '</div></div>';
        if (typeof ITEMS !== 'undefined' && typeof getItemCount === 'function') {
            for (let id in ITEMS) {
                if (id === "star") continue;
                let count = getItemCount(id);
                if (count > 0) {
                    let item = ITEMS[id];
                    html += '<div style="background:linear-gradient(180deg,#1e1e2f,#151522);border:2px solid rgba(255,255,255,0.08);border-radius:14px;padding:10px 6px;text-align:center;">';
                    html += '<div onclick="showItemModal(\'' + id + '\')" style="cursor:pointer;">';
                    html += '<div style="font-size:36px;">' + item.icon + '</div>';
                    html += '<div style="font-size:11px;font-weight:800;margin-top:4px;">' + item.name + '</div>';
                    html += '<div style="font-size:12px;font-weight:900;color:#f5af19;">x' + count + '</div>';
                    html += '</div></div>';
                }
            }
        }
        html += '</div>';
        html += '<div id="dioDiaryQuestEntry" style="margin-top:14px;">' +
            (typeof window.MBGetDioDiaryQuestButtonHTML === "function" ? window.MBGetDioDiaryQuestButtonHTML() : "") +
            '</div>';
        return html;
    }

    function renderResourcesTab() {
        let html = '';
        html += '<div style="font-weight:900;font-size:13px;color:#aaddff;margin-bottom:8px;">🌍 БАЗОВЫЕ РЕСУРСЫ</div>';
        html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(85px,1fr));gap:6px;margin-bottom:15px;">';
        for (let id in RESOURCES) html += renderResourceCell(id, RESOURCES[id]);
        html += '</div>';
        html += '<div style="font-weight:900;font-size:13px;color:#e056fd;margin-bottom:8px;">⚗️ ПРОМЕЖУТОЧНЫЕ МАТЕРИАЛЫ</div>';
        html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(85px,1fr));gap:6px;">';
        for (let id in INTERMEDIATE) html += renderResourceCell(id, INTERMEDIATE[id]);
        html += '</div>';
        return html;
    }

    function renderResourceCell(id, data) {
        let count = getResource(id);
        let countColor = count > 0 ? "#f5af19" : "#555";
        let borderColor = count > 0 ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.05)";
        let opacity = count > 0 ? "1" : "0.4";
        return '<div style="background:linear-gradient(180deg,#1e1e2f,#151522);border:2px solid ' + borderColor + ';border-radius:12px;padding:8px 4px;text-align:center;opacity:' + opacity + ';" onclick="showResourceInfo(\'' + id + '\')">' +
            '<div style="font-size:28px;">' + data.icon + '</div>' +
            '<div style="font-size:10px;font-weight:800;margin-top:2px;line-height:1.1;">' + data.name + '</div>' +
            '<div style="font-size:11px;font-weight:900;color:' + countColor + ';margin-top:2px;">x' + count + '</div>' +
            '</div>';
    }

    function renderEquipmentTab() {
        let html = '';
        let eq = getEquipmentBonuses();

        html += '<div style="display:flex;gap:10px;margin-bottom:15px;flex-wrap:wrap;">';
        html += '<div style="flex:1;min-width:150px;background:rgba(0,0,0,0.4);border:2px dashed rgba(255,255,255,0.15);border-radius:16px;padding:12px;text-align:center;">';
        html += '<div style="font-size:11px;color:#aaa;margin-bottom:6px;">⚔️ НАДЕТО</div>';
        if (equipment.weapon) {
            html += '<div style="font-size:36px;">' + equipment.weapon.icon + '</div>';
            html += '<div style="font-weight:900;font-size:13px;margin-top:6px;">' + equipment.weapon.name + '</div>';
            html += '<div class="rarity-tag ' + equipment.weapon.rarityClass + '" style="margin:4px 0;font-size:10px;">' + equipment.weapon.rarity + '</div>';
            if (equipment.weapon.fixedShootRate === true) html += '<div style="font-size:10px;color:#cbd5e1;margin-top:4px;">⏱️ 0,4 сек (с Джонни — 0,3 сек) · ↩️ 2–6 рикошетов · 💥 сильный отброс</div>';
            html += '<button class="btn" style="margin-top:8px;padding:4px 10px;font-size:10px;background:#e74c3c;" onclick="unequipWeapon()">Снять</button>';
        } else {
            html += '<div style="font-size:36px;opacity:0.3;">⚔️</div>';
            html += '<div style="font-size:11px;color:#888;margin-top:6px;">Пусто</div>';
        }
        html += '</div>';
        html += '<div style="flex:1;min-width:150px;background:rgba(0,0,0,0.4);border:2px dashed rgba(255,255,255,0.15);border-radius:16px;padding:12px;text-align:center;">';
        html += '<div style="font-size:11px;color:#aaa;margin-bottom:6px;">🛡️ НАДЕТО</div>';
        if (equipment.armor) {
            html += '<div style="font-size:36px;">' + equipment.armor.icon + '</div>';
            html += '<div style="font-weight:900;font-size:13px;margin-top:6px;">' + equipment.armor.name + '</div>';
            html += '<div class="rarity-tag ' + equipment.armor.rarityClass + '" style="margin:4px 0;font-size:10px;">' + equipment.armor.rarity + '</div>';
            html += '<button class="btn" style="margin-top:8px;padding:4px 10px;font-size:10px;background:#e74c3c;" onclick="unequipArmor()">Снять</button>';
        } else {
            html += '<div style="font-size:36px;opacity:0.3;">🛡️</div>';
            html += '<div style="font-size:11px;color:#888;margin-top:6px;">Пусто</div>';
        }
        html += '</div>';
        html += '</div>';

        html += '<div style="background:rgba(0,0,0,0.3);border-radius:14px;padding:12px;font-size:12px;line-height:1.8;margin-bottom:15px;">';
        html += '<div style="font-weight:900;margin-bottom:8px;color:#f5af19;">📊 СУММАРНЫЕ БОНУСЫ</div>';
        let hasBonus = false;
        if (eq.hpMult !== 1.0) { html += '<div>❤️ HP: <b style="color:#2ecc71;">+' + Math.round((eq.hpMult - 1) * 100) + '%</b></div>'; hasBonus = true; }
        if (eq.speedMult !== 1.0) {
            let speedPct = Math.round((eq.speedMult - 1) * 100);
            let speedColor = speedPct >= 0 ? "#2ecc71" : "#e74c3c";
            html += '<div>⚡ Скорость: <b style="color:' + speedColor + ';">' + (speedPct >= 0 ? "+" : "") + speedPct + '%</b></div>';
            hasBonus = true;
        }
        if (eq.damageReduction > 0) { html += '<div>🛡️ Поглощение: <b style="color:#2ecc71;">' + Math.round(eq.damageReduction * 100) + '%</b></div>'; hasBonus = true; }
        if (eq.reflectChance > 0) { html += '<div>🪞 Отражение: <b style="color:#9b59b6;">' + Math.round(eq.reflectChance * 100) + '%</b></div>'; hasBonus = true; }
        if (eq.regen > 0) { html += '<div>💚 Регенерация: <b style="color:#2ecc71;">' + (eq.regen * 100).toFixed(1) + '%/сек</b></div>'; hasBonus = true; }
        if (!hasBonus) html += '<div style="color:#888;">Нет активных бонусов</div>';
        html += '</div>';

        html += '<div style="font-weight:900;font-size:14px;color:#f5af19;margin-bottom:10px;">🎒 ХРАНИЛИЩЕ</div>';
        html += '<div style="display:flex;gap:6px;margin-bottom:10px;">';
        let eqTabs = [
            { id: "weapons", label: "⚔️ Оружие (" + weaponStorage.length + ")" },
            { id: "armors", label: "🛡️ Броня (" + armorStorage.length + ")" }
        ];
        for (let t of eqTabs) {
            let active = (t.id === currentEquipTab);
            html += '<button class="btn" onclick="switchEquipTab(\'' + t.id + '\')" style="flex:1;padding:6px 4px;font-size:11px;font-weight:900;' + (active ? 'background:linear-gradient(135deg,#f5af19,#f12711);border:none;color:#fff;' : 'background:#2c2c3a;') + '">' + t.label + '</button>';
        }
        html += '</div>';

        let storage = (currentEquipTab === "weapons") ? weaponStorage : armorStorage;
        if (storage.length === 0) {
            html += '<div style="text-align:center;color:#888;padding:20px;font-weight:bold;">Хранилище пусто</div>';
        } else {
            html += '<div style="display:flex;flex-direction:column;gap:6px;">';
            for (let item of storage) {
                html += '<div style="background:rgba(0,0,0,0.35);border-radius:12px;padding:10px;border-left:4px solid ' + getRarityHex(item.rarity) + ';display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">';
                html += '<div style="flex:1;min-width:120px;">';
                html += '<div style="font-weight:900;font-size:13px;">' + item.icon + ' ' + item.name + '</div>';
                html += '<div class="rarity-tag ' + item.rarityClass + '" style="margin:4px 0;font-size:10px;display:inline-block;">' + item.rarity + '</div>';
                if (item.damageMult) html += '<div style="font-size:10px;color:#aaa;">💪 x' + item.damageMult + ' | ⚡ ' + item.shootRate + '</div>';
                if (item.fixedShootRate === true) html += '<div style="font-size:10px;color:#cbd5e1;margin-top:3px;">⏱️ 0,4 сек (с Джонни — 0,3 сек) · ↩️ 2–6 рикошетов · 💥 сильный отброс</div>';
                html += '</div>';
                html += '<div style="display:flex;gap:4px;">';
                html += '<button class="btn btn-primary" style="padding:5px 10px;font-size:11px;" onclick="equipFromStorage(' + item.uid + ',\'' + (currentEquipTab === "weapons" ? "weapon" : "armor") + '\')">⚔️ Надеть</button>';
                if (currentEquipTab === "weapons" && isSteelBallWeapon(item)) {
                    html += '<span style="font-size:10px;font-weight:900;color:#8bd5ff;padding:5px 4px;white-space:nowrap;">🔒 Не продаётся</span>';
                } else {
                html += '<button class="btn" style="padding:5px 10px;font-size:11px;background:#f5af19;color:#000;" onclick="sellFromStorage(' + item.uid + ',\'' + (currentEquipTab === "weapons" ? "weapon" : "armor") + '\')">💰</button>';
                }
                html += '</div>';
                html += '</div>';
            }
            html += '</div>';
        }

        return html;
    }

    function renderCraftTab() {
        let html = '';
        let freeMode = isModer();
        if (freeMode) {
            html += '<div style="background:linear-gradient(135deg,rgba(155,89,182,0.3),rgba(224,86,253,0.2));border:2px solid #e056fd;border-radius:14px;padding:10px;text-align:center;font-weight:900;color:#e056fd;margin-bottom:15px;">👑 МОДЕР-РЕЖИМ — ВСЁ БЕСПЛАТНО</div>';
        }
        html += '<div style="display:flex;gap:6px;margin-bottom:12px;">';
        let craftTabs = [
            { id: "processes", label: "⚗️ Материалы" },
            { id: "weapons", label: "⚔️ Оружие" },
            { id: "armors", label: "🛡️ Броня" }
        ];
        for (let t of craftTabs) {
            let active = (t.id === currentCraftTab);
            html += '<button class="btn" onclick="switchCraftTab(\'' + t.id + '\')" style="flex:1;padding:8px 4px;font-size:11px;font-weight:900;' + (active ? 'background:linear-gradient(135deg,#f5af19,#f12711);border:none;color:#fff;' : 'background:#2c2c3a;') + '">' + t.label + '</button>';
        }
        html += '</div>';
        if (currentCraftTab === "processes") {
            html += '<div style="font-weight:900;font-size:13px;color:#e056fd;margin-bottom:8px;">⚗️ ПРОЦЕССЫ И МАТЕРИАЛЫ</div>';
            for (let p of PROCESSES) html += renderProcess(p);
        } else if (currentCraftTab === "weapons") {
            html += '<div style="font-weight:900;font-size:13px;color:#f5af19;margin-bottom:8px;">⚔️ ОРУЖИЕ (по редкости)</div>';
            for (let r of WEAPON_RECIPES) html += renderRecipe(r, "weapon");
        } else if (currentCraftTab === "armors") {
            html += '<div style="font-weight:900;font-size:13px;color:#f5af19;margin-bottom:8px;">🛡️ БРОНЯ (по редкости)</div>';
            for (let r of ARMOR_RECIPES) html += renderRecipe(r, "armor");
        }
        return html;
    }

    function renderProcess(p) {
        let freeMode = isModer();
        let canMake = canCraft(p.input);
        let html = '';
        html += '<div style="background:rgba(0,0,0,0.35);border-radius:14px;padding:12px;margin-bottom:8px;border-left:4px solid #e056fd;">';
        html += '<div style="font-weight:900;font-size:13px;">' + p.icon + ' ' + p.name + '</div>';
        html += '<div style="font-size:10px;color:#aaa;margin-top:4px;">' + p.desc + '</div>';
        html += '<div style="margin-top:10px;font-size:11px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;">';
        for (let id in p.input) {
            let need = p.input[id], have = getResource(id);
            let ok = have >= need;
            let color = freeMode ? "#2ecc71" : (ok ? "#2ecc71" : "#e74c3c");
            let icon = RESOURCES[id] ? RESOURCES[id].icon : (INTERMEDIATE[id] ? INTERMEDIATE[id].icon : "📦");
            html += '<span style="background:rgba(0,0,0,0.4);padding:3px 8px;border-radius:12px;color:' + color + ';font-weight:bold;">' + icon + ' ' + (freeMode ? "∞" : have) + '/' + need + '</span>';
        }
        html += '<span style="color:#e056fd;font-weight:900;">→</span>';
        for (let id in p.output) {
            let icon = RESOURCES[id] ? RESOURCES[id].icon : (INTERMEDIATE[id] ? INTERMEDIATE[id].icon : "📦");
            let name = RESOURCES[id] ? RESOURCES[id].name : (INTERMEDIATE[id] ? INTERMEDIATE[id].name : id);
            html += '<span style="background:rgba(224,86,253,0.2);padding:3px 8px;border-radius:12px;color:#e056fd;font-weight:bold;">' + icon + ' ' + name + '</span>';
        }
        html += '</div>';
        let btnText = freeMode ? '👑 СОЗДАТЬ БЕСПЛАТНО' : (canMake ? '⚗️ СОЗДАТЬ' : '❌ НЕ ХВАТАЕТ');
        let btnStyle = freeMode ? 'background:linear-gradient(135deg,#9b59b6,#e056fd);' : '';
        html += '<button class="btn ' + (canMake || freeMode ? 'btn-primary' : '') + '" style="width:100%;margin-top:10px;padding:8px;font-size:12px;font-weight:900;' + btnStyle + '" onclick="craftProcess(\'' + p.id + '\')" ' + (!canMake && !freeMode ? 'disabled' : '') + '>' + btnText + '</button>';
        html += '</div>';
        return html;
    }

    function renderRecipe(recipe, type) {
        let freeMode = isModer();
        let canMake = canCraft(recipe.recipe);
        let needsPrev = false, prevName = "";
        if (recipe.fromWeapon) {
            let currentW = equipment.weapon;
            let inStorage = weaponStorage.some(w => w.id === recipe.fromWeapon);
            if (!freeMode && (!currentW || currentW.id !== recipe.fromWeapon) && !inStorage) {
                needsPrev = true;
                let baseR = WEAPON_RECIPES.find(r => r.id === recipe.fromWeapon);
                prevName = baseR ? baseR.name : recipe.fromWeapon;
            }
        }
        if (recipe.fromArmor) {
            let currentA = equipment.armor;
            let inStorage = armorStorage.some(a => a.id === recipe.fromArmor);
            if (!freeMode && (!currentA || currentA.id !== recipe.fromArmor) && !inStorage) {
                needsPrev = true;
                let baseR = ARMOR_RECIPES.find(r => r.id === recipe.fromArmor);
                prevName = baseR ? baseR.name : recipe.fromArmor;
            }
        }
        let html = '';
        html += '<div style="background:rgba(0,0,0,0.35);border-radius:14px;padding:12px;margin-bottom:8px;border-left:4px solid ' + (freeMode ? '#e056fd' : getRarityHex(recipe.rarity)) + ';">';
        html += '<div style="font-weight:900;font-size:13px;">' + recipe.icon + ' ' + recipe.name + '</div>';
        html += '<div class="rarity-tag ' + recipe.rarityClass + '" style="margin:4px 0;font-size:10px;display:inline-block;">' + recipe.rarity + '</div>';
        html += '<div style="font-size:10px;color:#aaa;margin-top:4px;">' + recipe.desc + '</div>';
        if (type === "weapon") html += '<div style="font-size:10px;color:#aaa;margin-top:2px;">💪 x' + recipe.damageMult + ' | 🔫 ' + recipe.bullets + ' | ⚡ ' + recipe.shootRate + '</div>';
        if (needsPrev) html += '<div style="margin-top:8px;padding:6px 10px;background:rgba(231,76,60,0.2);border-radius:8px;font-size:11px;color:#e74c3c;font-weight:bold;">🔒 Требуется: ' + prevName + '</div>';
        if (!freeMode) {
            html += '<div style="margin-top:10px;font-size:11px;display:flex;flex-wrap:wrap;gap:6px;">';
            for (let id in recipe.recipe) {
                let need = recipe.recipe[id], have = getResource(id);
                let ok = have >= need;
                let color = ok ? "#2ecc71" : "#e74c3c";
                let icon = RESOURCES[id] ? RESOURCES[id].icon : (INTERMEDIATE[id] ? INTERMEDIATE[id].icon : "📦");
                html += '<span style="background:rgba(0,0,0,0.4);padding:3px 8px;border-radius:12px;color:' + color + ';font-weight:bold;">' + icon + ' ' + have + '/' + need + '</span>';
            }
            html += '</div>';
        }
        let btnText = freeMode ? '👑 СОЗДАТЬ БЕСПЛАТНО' : (needsPrev ? '🔒 ТРЕБУЕТСЯ ПРЕДЫДУЩЕЕ' : (canMake ? '🔨 СОЗДАТЬ' : '❌ НЕ ХВАТАЕТ'));
        let btnStyle = freeMode ? 'background:linear-gradient(135deg,#9b59b6,#e056fd);' : '';
        html += '<button class="btn ' + (canMake || freeMode ? 'btn-primary' : '') + '" style="width:100%;margin-top:10px;padding:8px;font-size:12px;font-weight:900;' + btnStyle + '" onclick="craftItem(\'' + recipe.id + '\',\'' + type + '\')" ' + ((!canMake && !freeMode) || (needsPrev && !freeMode) ? 'disabled' : '') + '>' + btnText + '</button>';
        html += '</div>';
        return html;
    }

    function getRarityHex(rarity) {
        let map = { "Обычная": "#6c757d", "Редкая": "#17a2b8", "Сверх редкая": "#28a745", "Эпик": "#9b59b6", "Мифическая": "#e74c3c", "Легендарная": "#ffd700" };
        return map[rarity] || "#6c757d";
    }

    // ============================================================
    // ЭКСПОРТ
    // ============================================================
    window.switchInvTab = function(tabId) { currentInvTab = tabId; renderInventoryExtended(); };
    window.switchCraftTab = function(tabId) { currentCraftTab = tabId; renderInventoryExtended(); };
    window.switchEquipTab = function(tabId) { currentEquipTab = tabId; renderInventoryExtended(); };

    window.showResourceInfo = function(id) {
        let r = RESOURCES[id] || INTERMEDIATE[id];
        if (!r) return;
        let html = '<h2>' + r.icon + ' ' + r.name + '</h2>';
        html += '<div style="text-align:center;margin:10px 0;">У тебя: <b style="color:#f5af19;font-size:20px;">' + getResource(id) + '</b></div>';
        html += '<div style="background:rgba(0,0,0,0.3);padding:12px;border-radius:12px;font-size:13px;line-height:1.5;margin-bottom:12px;">' + r.desc + '</div>';
        if (DROP_CHANCES[id]) html += '<div style="font-size:11px;color:#aaa;margin-bottom:12px;">Где найти: с врагов с волны ' + DROP_CHANCES[id].minWave + '+</div>';
        html += '<button class="btn" style="width:100%;padding:10px;" onclick="closeModal()">Закрыть</button>';
        let el = document.getElementById("modalContent");
        if (el) el.innerHTML = html;
        el = document.getElementById("modalOverlay");
        if (el) el.style.display = "flex";
    };

    window.unequipWeapon = unequipWeapon;
    window.unequipArmor = unequipArmor;
    window.equipFromStorage = equipFromStorage;
    window.sellFromStorage = sellFromStorage;
    window.craftItem = craftItem;
    window.craftProcess = craftProcess;
    window.getEquipmentBonuses = getEquipmentBonuses;
    window.tryDropResources = tryDropResources;
    window.addResource = addResource;
    window.getResource = getResource;
    window.RESOURCES = RESOURCES;
    window.INTERMEDIATE = INTERMEDIATE;
    window.PROCESSES = PROCESSES;
    window.WEAPON_RECIPES = WEAPON_RECIPES;
    window.ARMOR_RECIPES = ARMOR_RECIPES;
    window.isCraftModer = isModer;

    window.getResourcesData = function() { return resources; };
    window.setResourcesData = function(data) { resources = data || {}; };
    window.getEquipmentData = function() { return equipment; };
    window.setEquipmentData = function(data) { equipment = data || { weapon: null, armor: null }; };
    window.getWeaponStorage = function() { return weaponStorage; };
    window.getArmorStorage = function() { return armorStorage; };

    // Выдача промокодного оружия прямо в хранилище экипировки.
    window.addWeaponToStorage = function(weaponId) {
        if (weaponId !== "steel_ball") return false;
        var alreadyOwned = (equipment.weapon && equipment.weapon.id === "steel_ball") ||
            weaponStorage.some(function(item) { return item && item.id === "steel_ball"; });
        if (alreadyOwned) return false;

        var item = {
            id: "steel_ball",
            name: "Стальной шар",
            icon: "🟢",
            rarity: "Легендарная",
            rarityClass: "legendary",
            tier: 5,
            damageMult: 1.5,
            shootRate: 24,
            bullets: 1,
            fixedShootRate: true,
            isSteelBall: true,
            knockback: 36,
            desc: "Стальной шар, созданный для использования Золотого вращения. В руках опытного пользователя способен продемонстрировать невероятную силу. Легендарное оружие. Зелёный стальной шар стреляет раз в 0,4 секунды, а с любой версией Джонни — раз в 0,3 секунды. Обычно рикошетит от стен 2–6 раз. Пока на уникальном боссе действует метка ногтя Tusk Act 4, рикошеты бесконечны, а после её окончания возвращается оставшийся лимит. Каждое попадание обычным Стальным шаром заряжает концентрацию на 0,25% (в 20 раз медленнее прежнего); получение реального урона отнимает 5%. При 100% открывается навык «Золотой шар» [F]. Золотой шар наносит в 2 раза больше урона, чем обычный Стальной шар, имеет бесконечные рикошеты и не исчезает до победы над боссом или поражения игрока. При касании движущейся атаки босса Золотой шар имеет 20% шанс уничтожить её. Если он выйдет через разлом Tusk Act 4 и разлом закроется, шар может застрять за ареной до конца боя. Сильно отбрасывает обычных врагов, а боссов лишь ненадолго сбивает с позиции."
        };
        item.uid = Date.now() + Math.random() + Math.random();
        item.craftedAt = Date.now();
        weaponStorage.push(item);
        saveCraftingData();
        if (typeof renderInventory === "function") renderInventory();
        if (typeof updatePlayerStats === "function") { try { updatePlayerStats(); } catch (_e) {} }
        return true;
    };

    window.saveEquipmentBeforeRebirth = saveEquipmentBeforeRebirth;
    window.restoreEquipmentAfterRebirth = restoreEquipmentAfterRebirth;
    window.saveCraftingData = saveCraftingData;
    window.saveCraftingToLocalStorage = saveCraftingToLocalStorage;
    window.loadCraftingFromLocalStorage = loadCraftingFromLocalStorage;

    window.renderInventory = renderInventoryExtended;

    // ============================================================
    // ИНИЦИАЛИЗАЦИЯ
    // ============================================================
    function init() {
        let attempts = 0;
        let maxAttempts = 100;
        function tryPatch() {
            attempts++;
            let a = patchSaveAll();
            let b = patchLoadGameData();
            let c = patchInitNewGame();
            let d = patchSwitchToSlot();
            let e = patchUpdatePlayerStats();
            let f = patchVictory();
            let g = patchRunAfkTick();
            let h = patchDoRebirth();
            let i = patchFinishSlotLoad();
            
            if (a && b && c && d && e && f && g && h) {
                console.log("╔════════════════════════════════════════════════════╗");
                console.log("║  🔨 CRAFTING v3.2 загружено                        ║");
                console.log("║  ✅ Sidecar сохраняется только при изменениях     ║");
                console.log("║  ✅ Снаряжение НЕ исчезает после F5                ║");
                console.log("║  ✅ Ключ: crafting_data_v1                         ║");
                console.log("╚════════════════════════════════════════════════════╝");
                // ★ Сразу после инициализации загружаем данные ★
                loadCraftingFromLocalStorage();
                return;
            }
            if (attempts < maxAttempts) setTimeout(tryPatch, 100);
            else console.warn("[CRAFT] Не все патчи применены:", {saveAll: a, load: b, init: c, switch: d, stats: e, victory: f, afk: g, rebirth: h, finishSlot: i});
        }
        if (document.readyState === "complete" || document.readyState === "interactive") {
            setTimeout(tryPatch, 500);
        } else {
            document.addEventListener("DOMContentLoaded", function() { setTimeout(tryPatch, 800); });
        }
    }

    init();
})();
