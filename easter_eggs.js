// ============================================================
// EASTER EGGS v1.4 — Промокоды и пасхалки
// ============================================================
// ★ v1.3:
// - ФИКС: пасхалки больше НЕ дублируются при ребирте
// - Модеры могут ПРОДАВАТЬ пасхалки (снимаем unsellable)
// - Проверка по id при восстановлении
// ============================================================

if (window._easterEggsLoaded === true) {
    console.warn("[EASTER] Уже загружен, игнорирую повтор.");
} else {
    window._easterEggsLoaded = true;

// ========== СПИСОК ПАСХАЛОЧНЫХ КАРТ ==========
const EASTER_CARD_NAMES = ["Пельмешка", "Попугай Соня", "Кофе", "DrinkTea2Win"];

// ========== ПРОМОКОДЫ ==========
const EASTER_CODES = {
    "DrinkTea2Win": {
        type: "easterCard",
        cardName: "DrinkTea2Win",
        displayName: "DrinkTea2Win",
        desc: "🥤 Пасхалка: карта DrinkTea2Win"
    },
    "ТРИЛЛИОНЫ": {
        type: "starMultiplier",
        buffId: "starsX10000",
        multiplier: 10000,
        duration: 90 * 1000,
        desc: "🌟 Множитель звёзд x10000 на 90 секунд!"
    },
};

function getAllCodes() {
    let base = {};
    if (typeof codeList !== 'undefined' && codeList) {
        base = Object.assign({}, codeList);
    }
    return Object.assign(base, EASTER_CODES);
}

// ============================================================
// ★ ПРОВЕРКА: ЕСТЬ ЛИ УЖЕ ТАКАЯ КАРТА В КОЛЛЕКЦИИ ★
// ============================================================
function hasEasterCard(cardName) {
    if (typeof myCards === 'undefined' || !Array.isArray(myCards)) return false;
    for (let c of myCards) {
        if (c && c.name === cardName && c._isEasterEgg) return true;
    }
    return false;
}

// ============================================================
// ★ ВЫДАТЬ ПАСХАЛЬНУЮ КАРТУ ★
// ============================================================
function giveEasterCard(cardName, displayName) {
    let template = null;
    let templateRarity = null;

    if (typeof customCardTemplates === 'undefined') {
        console.error("[EASTER] customCardTemplates не найдено!");
        return false;
    }

    let pools = ["Пасхалка", "Секретная", "Легендарная", "Обычная"];
    for (let rarity of pools) {
        let arr = customCardTemplates[rarity];
        if (!arr) continue;
        let found = arr.find(t => t.name === cardName);
        if (found) {
            template = found;
            templateRarity = rarity;
            break;
        }
    }

    if (!template) {
        console.error("[EASTER] Шаблон карты не найден:", cardName);
        return false;
    }

    // ★ Проверка: уже есть такая карта? ★
    if (hasEasterCard(displayName || cardName)) {
        console.warn("[EASTER] Карта уже есть в коллекции:", displayName || cardName);
        return false;
    }

    let card = null;
    if (typeof createCardFromTemplate === 'function') {
        card = createCardFromTemplate(template, templateRarity);
    }

    if (!card) {
        let s = (typeof cardStats !== 'undefined' && cardStats[templateRarity])
            ? cardStats[templateRarity]
            : { damage: 10, hp: 20, sellPrice: 100, speed: 1.0 };
        card = {
            id: Date.now() + Math.random() * 10000,
            name: template.name,
            rarity: templateRarity,
            damage: template.damage ?? s.damage,
            hp: template.hp ?? s.hp,
            sellPrice: template.sellPrice ?? s.sellPrice,
            speed: template.speed ?? s.speed ?? 0.5,
            ability: template.ability || null,
            universe: template.universe || "?",
            unsellable: template.unsellable || false,
            minRebirth: template.minRebirth || 0,
            statusAbility: template.statusAbility || null,
            extraStatus: template.extraStatus || null,
            superAbility: template.superAbility || null,
            mastery: 1,
            masteryExp: 0
        };
    }

    if (displayName) {
        card._originalName = card.name;
        card.name = displayName;
    }

    card._isEasterEgg = true;

    if (typeof myCards !== 'undefined' && Array.isArray(myCards)) {
        myCards.push(card);
    }

    if (typeof discoveredCards !== 'undefined' && Array.isArray(discoveredCards)) {
        if (!discoveredCards.includes(card.name)) {
            discoveredCards.push(card.name);
        }
    }

    if (typeof saveAll === 'function') saveAll();
    if (typeof renderMyCards === 'function') renderMyCards();
    if (typeof renderBook === 'function') renderBook();
    if (typeof sfxCardObtain === 'function') sfxCardObtain();

    console.log("[EASTER] Выдана пасхалка:", card.name, "редкость:", templateRarity);
    return true;
}

// ============================================================
// ★ ПЕРЕХВАТ SUBMITCODE ★
// ============================================================
function easterSubmitCode() {
    let inpEl = document.getElementById("codeInput");
    if (!inpEl) return;
    let rawInp = inpEl.value.trim();
    let inp = rawInp.toLocaleUpperCase("ru-RU");
    // Визуально одинаковые русская «В» и латинская «B» часто вводятся вперемешку.
    // Нормализуем только последнюю букву кода ЖИВ, не меняя остальные промокоды.
    if (inp === "ЖИB") inp = "ЖИВ";
    // Принимаем и короткий вариант «ТРИЛЛИОН», но расходуем один общий код.
    if (inp === "ТРИЛЛИОН") inp = "ТРИЛЛИОНЫ";
    let resultEl = document.getElementById("codeResult");

    // Повторяемое обучающее руководство. Это не промокод-награда:
    // не записываем его в usedCodes и разрешаем запускать сколько угодно раз.
    if (inp === "ОБУЧЕНИЕ") {
        let opened = !!(window.MBTutorial &&
            typeof window.MBTutorial.start === "function" &&
            window.MBTutorial.start({ force: true }));
        if (resultEl) {
            resultEl.innerHTML = opened
                ? "✅ Обучение запущено! Его можно пропустить в любой момент."
                : "❌ Не удалось открыть обучение. Перезагрузи игру и попробуй снова.";
        }
        if (opened && typeof showFloatingText === "function") {
            showFloatingText("📘 ОБУЧЕНИЕ НАЧИНАЕТСЯ!", "#8bd5ff");
        }
        return;
    }

    // Repeatable maintenance code: downloads only assets absent from the current local cache.
    if (inp === "DOWLOAND") {
        if (!window.loadingScreen || typeof window.loadingScreen.downloadMissing !== "function") {
            if (resultEl) resultEl.textContent = "❌ Загрузчик ещё не готов. Перезагрузи страницу и повтори.";
            return;
        }

        if (resultEl) resultEl.textContent = "⏳ Проверяю актуальные звуки и изображения...";
        window.loadingScreen.downloadMissing(function(progress) {
            if (!resultEl || !progress) return;
            resultEl.textContent = progress.message || "⏳ Загружаю отсутствующие файлы...";
        }).then(function(report) {
            if (!resultEl) return;
            if (report && report.alreadyComplete) {
                resultEl.textContent = "✅ Всё уже скачано. Обновлять кэш не требуется.";
                return;
            }
            var failedCount = report && Array.isArray(report.failed) ? report.failed.length : 0;
            var audioCount = report ? report.downloadedAudio : 0;
            var imageCount = report ? report.downloadedImages : 0;
            resultEl.textContent = failedCount
                ? "⚠️ Скачано: аудио " + audioCount + ", изображения " + imageCount +
                  ". Не удалось сохранить файлов: " + failedCount + ". Смотри ошибки в консоли."
                : "✅ Готово! Скачано новых файлов: аудио " + audioCount + ", изображения " + imageCount + ".";
        }).catch(function(error) {
            console.error("[DOWLOAND] Принудительная загрузка не завершилась:", error);
            if (resultEl) resultEl.textContent = "❌ Не удалось завершить загрузку: " +
                (error && error.message ? error.message : String(error));
        });
        return;
    }

    // Moderator-only repeatable code. It deliberately bypasses usedCodes,
    // so it can be activated any number of times by a verified moderator.
    if (inp === "ЖИВ") {
        let isVerifiedModerator = typeof mode !== "undefined" && mode === "moder" &&
            typeof moderUnlocked !== "undefined" && moderUnlocked === true;
        if (!isVerifiedModerator) {
            if (resultEl) resultEl.innerHTML = "❌ Код ЖИВ доступен только модераторам.";
            return;
        }

        if (typeof defeatedBosses === "undefined" || !Array.isArray(defeatedBosses)) {
            if (resultEl) resultEl.innerHTML = "❌ Не удалось получить список уникальных боссов. Открой игровой слот и повтори.";
            return;
        }

        // These five entries match the project's UNIQUE_BOSS_CATALOG in clans.js.
        let uniqueBossWaves = [200, 500, 1000, 1500, 2000];
        let revivedCount = defeatedBosses.filter(function(bossWave) {
            return uniqueBossWaves.includes(Number(bossWave));
        }).length;

        defeatedBosses = defeatedBosses.filter(function(bossWave) {
            return !uniqueBossWaves.includes(Number(bossWave));
        });

        // Waystar also has a separate per-life completion flag outside defeatedBosses.
        window.waystarDefeatedThisRun = false;
        if (typeof slotData !== "undefined" && slotData) {
            slotData.waystarDefeatedThisRun = false;
        }

        // Prevent a pending auto-skip from immediately skipping a just-revived boss.
        window.__mbAutoSkipScheduledWave = null;

        if (typeof saveAll === "function") saveAll();
        if (typeof renderAll === "function") renderAll();

        if (resultEl) {
            resultEl.innerHTML = "✅ Код ЖИВ активирован! Все 5 уникальных боссов снова доступны. Повторное использование не ограничено.";
        }
        if (typeof showFloatingText === "function") {
            showFloatingText("☠️ УНИКАЛЬНЫЕ БОССЫ ОЖИЛИ! (" + revivedCount + " отметок сброшено)", "#dff7ff");
        }
        console.log("[EASTER] ЖИВ: модератор сбросил отметки побед уникальных боссов.", revivedCount);
        return;
    }

    // Repeatable session key: never add it to usedCodes or save an unlock flag.
    if (inp === "ТИРЛИСТ") {
        let opened = !!(window.MBTierList &&
            typeof window.MBTierList.openSession === "function" &&
            window.MBTierList.openSession());
        if (resultEl) {
            resultEl.innerHTML = opened
                ? "✅ 🏆 Тирлист открыт до перезагрузки страницы."
                : "❌ Сначала открой игровой слот.";
        }
        if (opened && typeof showFloatingText === "function") {
            showFloatingText("🏆 ТИРЛИСТ ОТКРЫТ!", "#d9b6ff");
        }
        return;
    }

    if (EASTER_CODES[inp]) {
        let cd = EASTER_CODES[inp];

        if (typeof usedCodes !== 'undefined' && Array.isArray(usedCodes) && usedCodes.includes(inp)) {
            if (resultEl) resultEl.innerHTML = "⚠️ Код уже использован";
            return;
        }

        if (typeof usedCodes !== 'undefined' && Array.isArray(usedCodes)) {
            usedCodes.push(inp);
        }

        if (cd.type === "easterCard") {
            let ok = giveEasterCard(cd.cardName, cd.displayName);
            if (ok) {
                if (resultEl) resultEl.innerHTML = "✅ " + (cd.desc || "Пасхалка получена!");
                if (typeof showFloatingText === 'function') {
                    showFloatingText("🥤 Пасхалка: " + (cd.displayName || cd.cardName) + "!", "#f5af19");
                }
            } else {
                if (resultEl) resultEl.innerHTML = "⚠️ Такая карта уже есть в коллекции";
            }
        } else if (cd.type === "infiniteStars") {
            if (typeof activeBuffs === "undefined" || !activeBuffs) {
                if (resultEl) resultEl.innerHTML = "❌ Не удалось активировать звёздный бафф";
                usedCodes = usedCodes.filter(function (code) { return code !== inp; });
                return;
            }
            activeBuffs["infiniteStars"] = Date.now() + 600000;
            if (resultEl) resultEl.innerHTML = "💨 " + cd.desc;
            if (typeof showFloatingText === 'function') {
                showFloatingText("💨 БЕСКОНЕЧНЫЕ ЗВЁЗДЫ НА 10 МИНУТ!", "#ffd700");
            }
            if (typeof renderActiveBuffs === 'function') renderActiveBuffs();
        } else if (cd.type === "weapon") {
            if (typeof window.addWeaponToStorage !== "function") {
                if (typeof usedCodes !== "undefined" && Array.isArray(usedCodes)) {
                    usedCodes = usedCodes.filter(function(code) { return code !== inp; });
                }
                if (resultEl) resultEl.innerHTML = "❌ Не удалось открыть хранилище оружия. Попробуй ещё раз.";
                return;
            }
            let granted = window.addWeaponToStorage(cd.weaponId);
            if (granted) {
                if (resultEl) resultEl.innerHTML = "✅ " + (cd.desc || "Оружие получено!");
                if (typeof showFloatingText === "function") showFloatingText("⚙️ СТАЛЬНОЙ ШАР ПОЛУЧЕН!", "#ffd700");
            } else {
                if (resultEl) resultEl.innerHTML = "⚠️ Стальной шар уже есть у тебя в экипировке или хранилище.";
            }
        } else if (cd.type === "starMultiplier") {
            if (typeof activeBuffs === "undefined" || !activeBuffs) {
                if (resultEl) resultEl.innerHTML = "❌ Не удалось активировать звёздный бафф";
                usedCodes = usedCodes.filter(function (code) { return code !== inp; });
                return;
            }
            activeBuffs[cd.buffId] = Date.now() + cd.duration;
            if (resultEl) resultEl.innerHTML = "✅ " + cd.desc;
            if (typeof showFloatingText === 'function') {
                showFloatingText("🌟 ЗВЁЗДЫ x10000 НА 90 СЕКУНД!", "#ffd700");
            }
            if (typeof renderActiveBuffs === 'function') renderActiveBuffs();
        }

        if (typeof saveAll === 'function') saveAll();
        if (typeof renderAll === 'function') renderAll();
        return;
    }

    if (typeof window._originalSubmitCode === 'function') {
        window._originalSubmitCode();
    } else if (typeof submitCode === 'function') {
        submitCode();
    }
}

// ============================================================
// ★ СОХРАНЕНИЕ ПАСХАЛОК (без дубликатов!) ★
// ============================================================
function saveEasterCards() {
    if (typeof myCards === 'undefined' || !Array.isArray(myCards)) return [];

    // ★ Берём УНИКАЛЬНЫЕ пасхалки (по имени) ★
    let seen = {};
    let result = [];

    for (let c of myCards) {
        if (!c) continue;
        if (!c._isEasterEgg && !EASTER_CARD_NAMES.includes(c.name)) continue;

        // ★ Пропускаем дубликаты по имени ★
        if (seen[c.name]) {
            console.warn("[EASTER] Пропускаем дубликат:", c.name);
            continue;
        }
        seen[c.name] = true;

        // ★ Глубокая копия карты ★
        let clone = JSON.parse(JSON.stringify(c));
        clone._isEasterEgg = true;
        result.push(clone);
    }

    console.log("[EASTER] Сохранено уникальных пасхалок:", result.length, "→", result.map(x => x.name));
    return result;
}

// ============================================================
// ★ ВОССТАНОВЛЕНИЕ ПАСХАЛОК (с защитой от дубликатов!) ★
// ============================================================
function restoreEasterCards(savedCards) {
    if (!Array.isArray(savedCards) || savedCards.length === 0) return 0;
    if (typeof myCards === 'undefined' || !Array.isArray(myCards)) return 0;

    let restoredCount = 0;

    for (let c of savedCards) {
        if (!c) continue;

        // ★ ПРОВЕРКА: уже есть такая карта (по id)? ★
        let alreadyHas = false;
        for (let existing of myCards) {
            if (!existing) continue;
            if (existing.id === c.id) {
                alreadyHas = true;
                break;
            }
        }

        // ★ ПРОВЕРКА: уже есть карта с таким же именем-пасхалкой? ★
        if (!alreadyHas) {
            for (let existing of myCards) {
                if (!existing) continue;
                if (existing._isEasterEgg && existing.name === c.name) {
                    alreadyHas = true;
                    break;
                }
            }
        }

        if (alreadyHas) {
            console.log("[EASTER] Пропускаем дубликат при восстановлении:", c.name);
            continue;
        }

        c._isEasterEgg = true;
        myCards.push(c);
        restoredCount++;

        if (typeof discoveredCards !== 'undefined' && Array.isArray(discoveredCards)) {
            if (!discoveredCards.includes(c.name)) {
                discoveredCards.push(c.name);
            }
        }
    }

    console.log("[EASTER] Восстановлено пасхалок:", restoredCount);
    return restoredCount;
}

// ============================================================
// ★ ПАТЧ КНОПКИ РЕБИРТА ★
// ============================================================
function patchRebirthButton() {
    let btn = document.getElementById("doRebirthBtn");
    if (!btn) return false;
    if (window._easterRebirthBtnPatched) return true;

    let newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);

    newBtn.addEventListener("click", function() {
        let savedEasterCards = saveEasterCards();
        console.log("[EASTER] Перед ребиртом сохранено пасхалок:", savedEasterCards.length);

        if (typeof doRebirth === 'function') {
            try {
                doRebirth();
            } catch(e) {
                console.error("[EASTER] Ошибка в doRebirth:", e);
            }
        }

        // ★ Восстанавливаем ПОСЛЕ ребирта ★
        let restored = restoreEasterCards(savedEasterCards);

        if (typeof saveAll === 'function') saveAll();
        if (typeof renderAll === 'function') renderAll();

        if (restored > 0 && typeof showFloatingText === 'function') {
            showFloatingText("🥚 Пасхалки сохранены (" + restored + ")!", "#ffd700");
        }
    });

    window._easterRebirthBtnPatched = true;
    console.log("[EASTER] Кнопка ребирта пропатчена");
    return true;
}

// ============================================================
// ★ ПАТЧ WINDOW.DOREBIRTH ★
// ============================================================
function patchRebirthFunction() {
    if (typeof window.doRebirth !== 'function') return false;
    if (window._easterRebirthFnPatched) return true;

    let originalRebirth = window.doRebirth;

    window.doRebirth = function() {
        let savedEasterCards = saveEasterCards();
        console.log("[EASTER] Программный ребирт, сохранено пасхалок:", savedEasterCards.length);

        originalRebirth.apply(this, arguments);

        let restored = restoreEasterCards(savedEasterCards);

        if (typeof saveAll === 'function') saveAll();
        if (typeof renderAll === 'function') renderAll();
    };

    window._easterRebirthFnPatched = true;
    return true;
}

// ============================================================
// ★ ПАТЧ SUBMITCODE ★
// ============================================================
function patchSubmitCode() {
    if (typeof window.submitCode !== 'function') return false;
    if (window._easterSubmitPatched) return true;

    window._originalSubmitCode = window.submitCode;
    window.submitCode = easterSubmitCode;

    let btn = document.getElementById("submitCodeBtn");
    if (btn) {
        let newBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(newBtn, btn);
        newBtn.addEventListener("click", easterSubmitCode);
    }

    window._easterSubmitPatched = true;
    console.log("[EASTER] submitCode пропатчен");
    return true;
}

// ============================================================
// ★ ПАТЧ LOADGAMEDATA ★
// ============================================================
function patchLoadGameData() {
    if (typeof window.loadGameData !== 'function') return false;
    if (window._easterLoadPatched) return true;

    let originalLoad = window.loadGameData;

    window.loadGameData = function(d) {
        originalLoad.apply(this, arguments);

        if (typeof myCards !== 'undefined' && Array.isArray(myCards)) {
            // ★ Убираем дубликаты пасхалок при загрузке ★
            let seen = {};
            let toRemove = [];

            for (let i = 0; i < myCards.length; i++) {
                let c = myCards[i];
                if (!c) continue;

                // Мигрируем "Кофе" → "DrinkTea2Win"
                if (c.name === "Кофе") {
                    c._originalName = "Кофе";
                    c.name = "DrinkTea2Win";
                    c._isEasterEgg = true;
                    console.log("[EASTER] Миграция: 'Кофе' → 'DrinkTea2Win'");
                }

                if (EASTER_CARD_NAMES.includes(c.name)) {
                    c._isEasterEgg = true;
                }

                // ★ Проверка дубликатов ★
                if (c._isEasterEgg) {
                    if (seen[c.name]) {
                        console.warn("[EASTER] Найден дубликат пасхалки при загрузке:", c.name);
                        toRemove.push(i);
                    } else {
                        seen[c.name] = true;
                    }
                }
            }

            // ★ Удаляем дубликаты (с конца, чтобы не сбить индексы) ★
            for (let i = toRemove.length - 1; i >= 0; i--) {
                myCards.splice(toRemove[i], 1);
            }

            if (toRemove.length > 0) {
                console.log("[EASTER] Удалено дубликатов:", toRemove.length);
                // Чистим команду и afkTeam от невалидных индексов
                if (typeof team !== 'undefined' && Array.isArray(team)) {
                    team = team.filter(idx => idx >= 0 && idx < myCards.length);
                }
                if (typeof afkTeam !== 'undefined' && Array.isArray(afkTeam)) {
                    afkTeam = afkTeam.filter(idx => idx >= 0 && idx < myCards.length);
                }
                if (typeof saveAll === 'function') saveAll();
            }

            if (typeof discoveredCards !== 'undefined' && Array.isArray(discoveredCards)) {
                let idx = discoveredCards.indexOf("Кофе");
                if (idx !== -1) {
                    discoveredCards.splice(idx, 1);
                    if (!discoveredCards.includes("DrinkTea2Win")) {
                        discoveredCards.push("DrinkTea2Win");
                    }
                }
            }
        }
    };

    window._easterLoadPatched = true;
    return true;
}

// ============================================================
// ★ ПАТЧ PRODAZHI: модеры могут продавать пасхалки ★
// ============================================================
function patchSellCard() {
    if (typeof window.sellCard !== 'function') return false;
    if (window._easterSellPatched) return true;

    let originalSell = window.sellCard;

    window.sellCard = function(idx) {
        if (typeof mode !== 'undefined' && mode === 'moder' && typeof moderUnlocked !== 'undefined' && moderUnlocked) {
            // ★ МОДЕР: продаём пасхалку без вопросов ★
            let c = myCards[idx];
            if (c && c._isEasterEgg) {
                if (typeof doSellCard === 'function') {
                    doSellCard(idx);
                }
                return;
            }
        }
        // Иначе — обычная логика
        return originalSell.apply(this, arguments);
    };

    window._easterSellPatched = true;
    console.log("[EASTER] sellCard пропатчен (модеры могут продавать пасхалки)");
    return true;
}

// ============================================================
// ★ ИНИЦИАЛИЗАЦИЯ ★
// ============================================================
function initEasterEggs() {
    let attempts = 0;
    let maxAttempts = 50;

    function tryPatch() {
        attempts++;
        let rebirthBtnOk = patchRebirthButton();
        let rebirthFnOk = patchRebirthFunction();
        let submitOk = patchSubmitCode();
        let loadOk = patchLoadGameData();
        let sellOk = patchSellCard();

        if (rebirthBtnOk && rebirthFnOk && submitOk && loadOk && sellOk) {
            console.log("╔════════════════════════════════════════╗");
            console.log("║  🥚 EASTER EGGS v1.3 загружено        ║");
            console.log("║  ✅ Пасхалки НЕ дублируются            ║");
            console.log("║  ✅ Модеры могут продавать пасхалки    ║");
            console.log("║  Промокод: DrinkTea2Win → DrinkTea2Win║");
            console.log("╚════════════════════════════════════════╝");
            return;
        }

        if (attempts < maxAttempts) {
            setTimeout(tryPatch, 100);
        } else {
            console.warn("[EASTER] Патч не завершён (попыток:", attempts, ")");
            console.warn("[EASTER] Кнопка:", rebirthBtnOk, "| Функция:", rebirthFnOk, "| Коды:", submitOk, "| Загрузка:", loadOk, "| Продажа:", sellOk);
        }
    }

    if (document.readyState === "complete" || document.readyState === "interactive") {
        setTimeout(tryPatch, 100);
    } else {
        document.addEventListener("DOMContentLoaded", function() {
            setTimeout(tryPatch, 200);
        });
    }
}

initEasterEggs();

// ============================================================
// ЭКСПОРТ
// ============================================================
window.EASTER_CODES = EASTER_CODES;
window.EASTER_CARD_NAMES = EASTER_CARD_NAMES;
window.giveEasterCard = giveEasterCard;
window.saveEasterCards = saveEasterCards;
window.restoreEasterCards = restoreEasterCards;
window.easterSubmitCode = easterSubmitCode;
window.getAllCodes = getAllCodes;
window.hasEasterCard = hasEasterCard;

} // ★ КОНЕЦ ЗАЩИТЫ ★
