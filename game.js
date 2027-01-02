// Ask WebKit (including Orion on iOS) for persistent origin storage.
// The result is recorded and exposed to the save UI; a refusal never disables local saves.
(function mbInitBrowserStorageDiagnostics() {
    if (typeof window === "undefined" || typeof navigator === "undefined") return;

    var storage = navigator.storage || null;
    var state = {
        apiAvailable: !!storage,
        persistAvailable: !!(storage && typeof storage.persist === "function"),
        persistedAvailable: !!(storage && typeof storage.persisted === "function"),
        estimateAvailable: !!(storage && typeof storage.estimate === "function"),
        persistent: null,
        checked: false,
        requestAttempted: false,
        usage: null,
        quota: null,
        lastCheckedAt: 0
    };
    var attempted = false;
    var events = ["pointerdown", "touchstart", "keydown"];

    function snapshot() {
        return {
            apiAvailable: state.apiAvailable,
            persistAvailable: state.persistAvailable,
            persistedAvailable: state.persistedAvailable,
            estimateAvailable: state.estimateAvailable,
            persistent: state.persistent,
            checked: state.checked,
            requestAttempted: state.requestAttempted,
            usage: state.usage,
            quota: state.quota,
            lastCheckedAt: state.lastCheckedAt
        };
    }

    window.MBGetBrowserStorageDiagnostics = snapshot;

    function publish() {
        try {
            window.dispatchEvent(new CustomEvent("mb:browser-storage-diagnostics", {
                detail: snapshot()
            }));
        } catch (_error) {}
    }

    function removeListeners() {
        events.forEach(function (name) {
            window.removeEventListener(name, requestPersistence, true);
        });
    }

    function refreshEstimate() {
        if (!storage || typeof storage.estimate !== "function") return Promise.resolve(null);
        try {
            return Promise.resolve(storage.estimate()).then(function (estimate) {
                if (estimate && typeof estimate === "object") {
                    state.usage = Number.isFinite(Number(estimate.usage)) ? Number(estimate.usage) : null;
                    state.quota = Number.isFinite(Number(estimate.quota)) ? Number(estimate.quota) : null;
                    publish();
                }
                return estimate || null;
            }).catch(function (error) {
                console.info("[MB save] Оценка хранилища недоступна:", error && error.message ? error.message : error);
                return null;
            });
        } catch (error) {
            console.info("[MB save] Оценка хранилища недоступна:", error && error.message ? error.message : error);
            return Promise.resolve(null);
        }
    }

    function checkPersistentState() {
        if (!storage || typeof storage.persisted !== "function") {
            state.checked = true;
            state.persistent = null;
            state.lastCheckedAt = Date.now();
            publish();
            return Promise.resolve(null);
        }
        try {
            return Promise.resolve(storage.persisted()).then(function (persisted) {
                state.checked = true;
                state.persistent = persisted === true;
                state.lastCheckedAt = Date.now();
                if (state.persistent) removeListeners();
                publish();
                return state.persistent;
            }).catch(function (error) {
                state.checked = true;
                state.lastCheckedAt = Date.now();
                console.info("[MB save] Не удалось проверить постоянное хранилище:", error && error.message ? error.message : error);
                publish();
                return null;
            });
        } catch (error) {
            state.checked = true;
            state.lastCheckedAt = Date.now();
            console.info("[MB save] Не удалось проверить постоянное хранилище:", error && error.message ? error.message : error);
            publish();
            return Promise.resolve(null);
        }
    }

    function requestPersistence() {
        if (attempted) return;
        attempted = true;
        state.requestAttempted = true;
        removeListeners();

        if (!storage || typeof storage.persist !== "function") {
            publish();
            return;
        }

        try {
            // Call immediately during the trusted gesture; do not await persisted() first.
            Promise.resolve(storage.persist()).then(function (granted) {
                state.persistent = granted === true;
                state.checked = true;
                state.lastCheckedAt = Date.now();
                console.info(state.persistent
                    ? "[MB save] Браузер подтвердил постоянное хранение данных игры."
                    : "[MB save] Постоянное хранилище не выдано. Локальные сохранения работают, но браузер всё ещё может очистить данные сайта.");
                publish();
                refreshEstimate();
            }).catch(function (error) {
                state.checked = true;
                state.lastCheckedAt = Date.now();
                console.warn("[MB save] Не удалось запросить постоянное хранилище:", error && error.message ? error.message : error);
                publish();
            });
        } catch (error) {
            state.checked = true;
            state.lastCheckedAt = Date.now();
            console.warn("[MB save] Ошибка запроса постоянного хранилища:", error && error.message ? error.message : error);
            publish();
        }
    }

    refreshEstimate();
    checkPersistentState();
    if (!state.persistedAvailable || state.persistent !== true) {
        events.forEach(function (name) {
            window.addEventListener(name, requestPersistence, {
                capture: true,
                passive: true
            });
        });
    }
    publish();
})();

// ========== ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ ==========

var MB_DEATH_CINEMATIC_INPUT_EVENTS = [
    "keydown", "keyup", "keypress",
    "pointerdown", "pointerup", "pointermove", "pointercancel",
    "mousedown", "mouseup", "click", "dblclick",
    "touchstart", "touchmove", "touchend", "touchcancel",
    "wheel", "contextmenu", "dragstart"
];
if (typeof window !== "undefined") {
    window.__mbDeathCinematicActive = false;
    window.__mbPendingBossDeathCinematic = false;
    window.__mbPendingBossDeathCleanup = null;
    MB_DEATH_CINEMATIC_INPUT_EVENTS.forEach(function(eventName) {
        window.addEventListener(eventName, function(event) {
            if (window.__mbDeathCinematicActive !== true) return;
            if (event && event.cancelable) event.preventDefault();
            if (event && typeof event.stopPropagation === "function") event.stopPropagation();
            if (event && typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();
        }, true);
    });
}

// ★ ТАКАБА: ГЛОБАЛЬНЫЙ СЧЁТЧИК УВЕРЕННОСТИ ★
// Показывается во всех режимах боя: обычный, боссовый и уникальные боссы.
function isTakabaInActiveTeam() {
    try {
        return Array.isArray(team) && team.some(function(idx) {
            return myCards && myCards[idx] && myCards[idx].name === "Такаба";
        });
    } catch(e) { return false; }
}

var mbTakabaDisplayCache = { visible: null, confidenceText: null, levelText: null, width: null, background: null };
function updateTakabaConfidenceDisplay() {
    var el = document.getElementById("takabaConfidenceGlobal");
    if (!el) return;

    var visible = isTakabaInActiveTeam() && (
        (typeof currentEnemy !== "undefined" && currentEnemy) ||
        (typeof arenaActive !== "undefined" && arenaActive) ||
        (typeof livingStoneActive !== "undefined" && livingStoneActive) ||
        (typeof waystarActive !== "undefined" && waystarActive) ||
        (typeof window.rwbActive !== "undefined" && window.rwbActive)
    );

    if (!visible) {
        if (mbTakabaDisplayCache.visible !== false && el.style.display !== "none") el.style.display = "none";
        mbTakabaDisplayCache.visible = false;
        return;
    }

    var confidence = 50;
    if (typeof _superState !== "undefined" && typeof _superState.takabaConfidence === "number") {
        confidence = Math.max(0, Math.min(100, _superState.takabaConfidence));
    }

    var level = (typeof getTakabaLevel === "function") ? getTakabaLevel(confidence) :
        (confidence >= 75 ? 3 : confidence >= 50 ? 2 : 1);

    var color = level >= 3 ? "#ff4fd8" : level >= 2 ? "#f5af19" : "#aaa";
    var bar = el.querySelector(".takaba-confidence-fill");
    var text = el.querySelector(".takaba-confidence-value");
    var lvl = el.querySelector(".takaba-confidence-level");
    var confidenceText = Math.floor(confidence) + "%";
    var levelText = "УР. " + level;
    var width = confidence + "%";
    var background = "linear-gradient(90deg, #9b59b6, " + color + ")";

    // The boss renderer calls this every frame. Avoid touching the DOM unless
    // the displayed value really changed, reducing style/layout churn.
    if (text && (mbTakabaDisplayCache.confidenceText !== confidenceText || text.textContent !== confidenceText)) {
        text.textContent = confidenceText;
    }
    if (lvl && (mbTakabaDisplayCache.levelText !== levelText || lvl.textContent !== levelText)) {
        lvl.textContent = levelText;
    }
    if (bar && (mbTakabaDisplayCache.width !== width || bar.style.width !== width)) {
        bar.style.width = width;
    }
    if (bar && (mbTakabaDisplayCache.background !== background || bar.style.background !== background)) {
        bar.style.background = background;
    }
    mbTakabaDisplayCache.visible = true;
    mbTakabaDisplayCache.confidenceText = confidenceText;
    mbTakabaDisplayCache.levelText = levelText;
    mbTakabaDisplayCache.width = width;
    mbTakabaDisplayCache.background = background;
}

function ensureTakabaConfidenceDisplay() {
    var el = document.getElementById("takabaConfidenceGlobal");
    if (!el) {
        el = document.createElement("div");
        el.id = "takabaConfidenceGlobal";
        el.innerHTML =
            '<div style="font-size:11px;font-weight:900;letter-spacing:.5px;">🎭 УВЕРЕННОСТЬ ТАКАБЫ <span class="takaba-confidence-level" style="margin-left:5px;">УР. 2</span></div>' +
            '<div style="display:flex;align-items:center;gap:7px;margin-top:4px;">' +
                '<div style="height:7px;flex:1;min-width:90px;background:rgba(0,0,0,.45);border-radius:10px;overflow:hidden;border:1px solid rgba(255,255,255,.12);">' +
                    '<div class="takaba-confidence-fill" style="height:100%;width:50%;border-radius:10px;"></div>' +
                '</div>' +
                '<span class="takaba-confidence-value" style="font-size:13px;font-weight:900;">50%</span>' +
            '</div>';
        el.style.cssText =
            "position:fixed;top:14px;left:50%;transform:translateX(-50%);" +
            "z-index:99999;display:none;min-width:205px;padding:9px 12px;" +
            "border-radius:14px;background:rgba(20,10,30,.94);" +
            "border:1px solid rgba(255,105,220,.55);" +
            "box-shadow:0 4px 20px rgba(0,0,0,.45),0 0 15px rgba(255,79,216,.15);" +
            "color:#fff;font-family:Nunito,Arial,sans-serif;text-align:center;" +
            "pointer-events:none;backdrop-filter:blur(8px);";
        document.body.appendChild(el);
    }
    updateTakabaConfidenceDisplay();
}

setInterval(function() {
    try { ensureTakabaConfidenceDisplay(); } catch(e) {}
}, 1000);


const MB_SAVE_SLOT_COUNT = 5;
let mbCharacterDropPotion = null;
let mbRarityDropPotion = null;
let currentSlot = -1;
let slotData = {};
let mbLoadedSlotOwner = -1;
let mbLoadedSlotGeneration = null;
let mbSlotSwitchInProgress = false;

let arenaSettings = {
    volume: 0.20,
    musicVolume: 0.20,
    musicDisabled: false,
    soundVolume: 1.0,
    effectsOpacity: 1.0,
    graphics: (typeof navigator !== "undefined" && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)) ? "phone" : "pc",
    phoneGraphicsQuality: "high",
    autoSuper: false,
    mobileSuper: "button",
    arenaControl: "auto",
    mobileControlStyle: "dpad8",
    mobileControlPosition: "left",
    mobileControlX: 3,
    mobileControlY: 3,
    joystickSize: 100,
    joystickOpacity: 60,
    joystickPositionX: 24,
    joystickPositionY: 80,
    joystickOutsideBattleArea: false,
    joystickScreenPositionX: 14,
    joystickScreenPositionY: 80,
    joystickFixedPosition: true,
    joystickLayouts: [null, null, null],
    activeJoystickLayout: 0,
    autoSkipDefeatedBosses: false,
    hideClickTexts: false,
    fpsLimit: 60,
    showFPS: false
};

window.MBIsPhoneGraphicsMode = function () {
    return !!(arenaSettings && arenaSettings.graphics === "phone");
};
// Accessibility mode remains a persistent, explicit Settings choice.
// The per-fight "full/light graphics" prompt is a separate temporary performance profile.
var MB_REDUCED_BOSS_EFFECTS_KEY = "mbReducedBossEffectsByUser";
window.__mbBossGraphicsModeForFight = null;

window.MBGetGraphicsQuality = function() {
    if (!arenaSettings || arenaSettings.graphics !== "phone") return "pc";
    return ["low", "medium", "high"].indexOf(arenaSettings.phoneGraphicsQuality) !== -1 ? arenaSettings.phoneGraphicsQuality : "high";
};
window.MBIsMediumGraphics = function() { return window.MBGetGraphicsQuality() === "medium"; };
window.MBGetBossEffectsScale = function() {
    if (window.MBShouldReduceBossEffects && window.MBShouldReduceBossEffects()) return 0.10;
    return window.MBIsMediumGraphics && window.MBIsMediumGraphics() ? 0.68 : 1;
};
window.MBGetBossEffectsScale = function() {
    if (window.MBShouldReduceBossEffects && window.MBShouldReduceBossEffects()) return 0.10;
    return window.MBIsMediumGraphics && window.MBIsMediumGraphics() ? 0.68 : 1;
};
window.MBShouldReduceBossEffects = function() {
    // During Anti-Spiral fights, compact only the active super-VFX render pass on phones.
    // The temporary scope is set around renderSuperVisuals() and never changes gameplay ticks.
    if (window.__mbPhoneSuperVfxScope === true) return true;
    try {
        if (window.MBGetGraphicsQuality() === "low" || localStorage.getItem(MB_REDUCED_BOSS_EFFECTS_KEY) === "1") return true;
    } catch (e) { if (window.MBGetGraphicsQuality() === "low") return true; }
    return window.__mbBossGraphicsModeForFight === "light" ||
        window.__mbBossGraphicsModeForFight === "potato";
};

// Lightweight graphics should remove expensive visual layers without removing camera shake.
// Only the explicit accessibility preference suppresses shaking as well.
window.MBShouldSuppressBossShake = function() {
    try { return localStorage.getItem(MB_REDUCED_BOSS_EFFECTS_KEY) === "1"; }
    catch (e) { return false; }
};

window.MBSetBossGraphicsModeForFight = function(mode) {
    window.__mbBossGraphicsModeForFight =
        mode === "light" || mode === "potato" ? mode : (mode === "full" ? "full" : null);
};

window.MBEndBossGraphicsModeForFight = function() {
    window.__mbBossGraphicsModeForFight = null;
    var existing = document.getElementById("mbBossGraphicsChoiceOverlay");
    if (existing) existing.remove();
};

window.MBChooseBossGraphicsMode = function(bossName, onChoose) {
    if (typeof onChoose !== "function" || typeof document === "undefined" || !document.body) return;
    var existing = document.getElementById("mbBossGraphicsChoiceOverlay");
    if (existing) existing.remove();

    var overlay = document.createElement("div");
    overlay.id = "mbBossGraphicsChoiceOverlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Выбор графики для боя");
    overlay.style.cssText = [
        "position:fixed", "inset:0", "z-index:100200", "display:flex",
        "align-items:center", "justify-content:center", "padding:18px",
        "box-sizing:border-box", "background:rgba(3,4,12,.94)",
        "font-family:Arial,sans-serif", "color:#f5f5f7"
    ].join(";");

    var card = document.createElement("div");
    card.style.cssText = [
        "width:min(480px,100%)", "padding:22px", "box-sizing:border-box",
        "border:1px solid rgba(246,181,27,.45)", "border-radius:18px",
        "background:linear-gradient(145deg,#191a2b,#0b0c14)",
        "box-shadow:0 18px 55px rgba(0,0,0,.65)"
    ].join(";");

    var title = document.createElement("h2");
    title.textContent = "🎨 Выбор графики";
    title.style.cssText = "margin:0 0 8px;font-size:22px;color:#ffda79;";
    var boss = document.createElement("p");
    boss.textContent = "Босс: " + String(bossName || "Уникальный босс");
    boss.style.cssText = "margin:0 0 12px;font-weight:800;font-size:14px;";
    var desc = document.createElement("p");
    var isAntiSpiralChoice = String(bossName || "").toLowerCase().indexOf("антиспиральщик") !== -1;
    desc.textContent = isAntiSpiralChoice
        ? "Выбери графику для боя. ПК сохраняет все эффекты, телефонная снижает часть нагрузки, картошечная максимально упрощает визуальные эффекты. Механики и урон не меняются."
        : "Выбери профиль для этого боя. Лёгкая графика уменьшает тяжёлые частицы, свечение и декоративные эффекты ради FPS. Механики и урон не меняются.";
    desc.style.cssText = "margin:0 0 18px;color:#c6c3d4;font-size:13px;line-height:1.55;";

    function makeChoiceButton(label, mode, background, borderColor) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = label;
        btn.style.cssText = [
            "display:block", "width:100%", "min-height:48px", "margin-top:10px",
            "padding:12px 14px", "border-radius:12px", "border:1px solid " + borderColor,
            "background:" + background, "color:#fff", "font-size:14px",
            "font-weight:900", "cursor:pointer", "touch-action:manipulation"
        ].join(";");
        btn.addEventListener("click", function() {
            window.MBSetBossGraphicsModeForFight(mode);
            overlay.remove();
            onChoose(mode);
        });
        return btn;
    }

    card.appendChild(title);
    card.appendChild(boss);
    card.appendChild(desc);
    card.appendChild(makeChoiceButton("💻 Полные эффекты · ПК / ноутбук", "full", "linear-gradient(135deg,#3157a4,#6339a7)", "rgba(150,170,255,.65)"));
    card.appendChild(makeChoiceButton("📱 Телефонная графика · меньше эффектов", "light", "linear-gradient(135deg,#168c75,#075c70)", "rgba(80,230,200,.55)"));
    if (isAntiSpiralChoice) {
        card.appendChild(makeChoiceButton("🥔 Картошечная графика · максимум FPS", "potato", "linear-gradient(135deg,#76502a,#3f2a18)", "rgba(230,185,115,.7)"));
    }
    overlay.appendChild(card);
    document.body.appendChild(overlay);
};

function toggleReducedBossEffects(enabled) {
    var isEnabled = !!enabled;
    try {
        localStorage.setItem(MB_REDUCED_BOSS_EFFECTS_KEY, isEnabled ? "1" : "0");
    } catch (e) {}
    var checkbox = document.getElementById("reducedBossEffectsCheckbox");
    if (checkbox) checkbox.checked = isEnabled;
    if (typeof showFloatingText === "function") {
        showFloatingText(isEnabled
            ? "♿ Сниженные вспышки и тряска включены"
            : "✨ Полные визуальные эффекты восстановлены",
            isEnabled ? "#f5af19" : "#2ecc71");
    }
}
window.toggleReducedBossEffects = toggleReducedBossEffects;

// ★★★ НАСТРОЙКА БОНУСА НОВИЧКА ★★★
const NEWCOMER_BONUS_MINUTES = 20;
// Moderator access is verified from the authenticated Supabase account.

// ========== СЛОТЫ СОХРАНЕНИЙ ==========
function getSlotKey(slot) { return "cgV20_slot" + slot; }
function loadSlotMeta(slot) {
    try {
        let raw = localStorage.getItem(getSlotKey(slot) + "_meta");
        let meta = raw ? JSON.parse(raw) : null;
        if (meta && typeof meta === "object" && !Array.isArray(meta)) {
            return { nickname: typeof meta.nickname === "string" && meta.nickname ? meta.nickname : "Слот " + (slot + 1), exists: meta.exists === true };
        }
    } catch (error) {
        console.warn("[MB save] Не удалось прочитать метаданные слота:", error && error.message);
    }
    return { nickname: "Слот " + (slot + 1), exists: false };
}
function saveSlotMeta(slot, meta) { localStorage.setItem(getSlotKey(slot) + "_meta", JSON.stringify(meta)); }

// A tab may keep an old slot in memory after another tab deletes it.
// Generation + delete lock are shared through localStorage, so stale tabs cannot
// recreate the removed save through core, crafting, or cloud autosaves.
const MB_SLOT_GENERATION_KEY_PREFIX = "mb_slot_generation_v1_";
const MB_SLOT_DELETE_LOCK_KEY_PREFIX = "mb_slot_delete_lock_v1_";
const MB_SLOT_DELETE_GLOBAL_LOCK_KEY = "mb_slot_delete_global_lock_v1";
const MB_SLOT_DELETE_COOLDOWN_KEY = "mb_slot_delete_cooldown_until_v1";
const MB_SLOT_DELETE_COOLDOWN_MS = 10 * 60 * 1000;
let mbSlotDeleteCooldownUntil = 0;
function mbSlotGenerationStorageKey(slot) { return MB_SLOT_GENERATION_KEY_PREFIX + slot; }
function mbSlotDeleteLockStorageKey(slot) { return MB_SLOT_DELETE_LOCK_KEY_PREFIX + slot; }
function mbReadSlotGeneration(slot) {
    try {
        var value = Number(localStorage.getItem(mbSlotGenerationStorageKey(slot)));
        return Number.isSafeInteger(value) && value >= 0 ? value : 0;
    } catch (_error) { return 0; }
}
function mbCaptureLoadedSlotGeneration(slot) {
    if (slot !== currentSlot || !Number.isInteger(slot) || slot < 0 || slot >= MB_SAVE_SLOT_COUNT) return false;
    mbLoadedSlotGeneration = mbReadSlotGeneration(slot);
    return true;
}
function mbSlotDeleteLockIsActive(slot) {
    var key = mbSlotDeleteLockStorageKey(slot);
    try {
        var raw = localStorage.getItem(key);
        if (!raw) return false;
        var lock = JSON.parse(raw);
        var createdAt = Number(lock && lock.createdAt) || 0;
        if (!createdAt || Date.now() - createdAt > 300000) {
            localStorage.removeItem(key);
            return false;
        }
        return true;
    } catch (_error) {
        try { localStorage.removeItem(key); } catch (_ignored) {}
        return false;
    }
}
function mbSlotDeleteLockMatches(slot, token) {
    try {
        var lock = JSON.parse(localStorage.getItem(mbSlotDeleteLockStorageKey(slot)) || "null");
        return !!lock && lock.token === token;
    } catch (_error) { return false; }
}
function mbGetSlotDeleteCooldownRemaining() {
    try {
        var storedUntil = Number(localStorage.getItem(MB_SLOT_DELETE_COOLDOWN_KEY)) || 0;
        mbSlotDeleteCooldownUntil = Math.max(mbSlotDeleteCooldownUntil, storedUntil);
    } catch (_error) {}
    var remaining = Math.max(0, mbSlotDeleteCooldownUntil - Date.now());
    if (!remaining) {
        mbSlotDeleteCooldownUntil = 0;
        try { localStorage.removeItem(MB_SLOT_DELETE_COOLDOWN_KEY); } catch (_error) {}
    }
    return remaining;
}
function mbFormatSlotDeleteCooldown(remaining) {
    var totalSeconds = Math.ceil(Math.max(0, remaining) / 1000);
    var minutes = Math.floor(totalSeconds / 60);
    var seconds = totalSeconds % 60;
    return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
}
function mbGlobalSlotDeleteLockIsActive() {
    try {
        var raw = localStorage.getItem(MB_SLOT_DELETE_GLOBAL_LOCK_KEY);
        if (!raw) return false;
        var lock = JSON.parse(raw);
        var createdAt = Number(lock && lock.createdAt) || 0;
        if (!createdAt || Date.now() - createdAt > 300000) {
            localStorage.removeItem(MB_SLOT_DELETE_GLOBAL_LOCK_KEY);
            return false;
        }
        return true;
    } catch (_error) {
        try { localStorage.removeItem(MB_SLOT_DELETE_GLOBAL_LOCK_KEY); } catch (_ignored) {}
        return false;
    }
}
function mbGlobalSlotDeleteLockMatches(token) {
    try {
        var lock = JSON.parse(localStorage.getItem(MB_SLOT_DELETE_GLOBAL_LOCK_KEY) || "null");
        return !!lock && lock.token === token;
    } catch (_error) { return false; }
}
function mbRefreshSlotDeleteButtons() {
    var remaining = mbGetSlotDeleteCooldownRemaining();
    document.querySelectorAll("[data-mb-slot-delete-button]").forEach(function (button) {
        var label = button.getAttribute("data-ready-label") || "🗑 Удалить";
        button.disabled = remaining > 0;
        button.textContent = remaining > 0
            ? "⏳ КД " + mbFormatSlotDeleteCooldown(remaining)
            : label;
    });
}
function mbIsSlotGenerationCurrent(slot, generation) {
    return Number.isInteger(slot) && slot >= 0 && slot < MB_SAVE_SLOT_COUNT &&
        generation === mbReadSlotGeneration(slot) && !mbSlotDeleteLockIsActive(slot);
}
function mbIsSlotWriteAllowed(slot) {
    return Number.isInteger(slot) && slot === currentSlot && mbLoadedSlotOwner === slot &&
        mbLoadedSlotGeneration !== null &&
        mbIsSlotGenerationCurrent(slot, mbLoadedSlotGeneration) &&
        !(typeof mbSlotDeleteInProgress !== "undefined" && mbSlotDeleteInProgress);
}
window.MBIsSlotWriteAllowed = mbIsSlotWriteAllowed;

window.addEventListener("storage", function (event) {
    if (event.key === MB_SLOT_DELETE_COOLDOWN_KEY || event.key === MB_SLOT_DELETE_GLOBAL_LOCK_KEY) {
        mbRefreshSlotDeleteButtons();
    }
    if (currentSlot < 0 || event.key !== mbSlotGenerationStorageKey(currentSlot)) return;
    if (mbLoadedSlotGeneration !== null && mbReadSlotGeneration(currentSlot) !== mbLoadedSlotGeneration) {
        var invalidatedSlot = currentSlot;
        mbLoadedSlotOwner = -1;
        mbCloudSyncReadyForUser = null;
        mbCloudStatus("Слот " + (invalidatedSlot + 1) + " удалён в другой вкладке. Его старые данные больше не сохраняются.", "warning");
        window.alert("Слот " + (invalidatedSlot + 1) + " был удалён в другой вкладке. Старая копия отключена, чтобы не восстановить удалённые данные. Обнови страницу, чтобы выбрать слот заново.");
    }
});


// Compact local-slot storage fallback for browsers with a small localStorage quota.
// Plain JSON remains the preferred format; compression is used only when a write fails.
var MB_LOCAL_SAVE_PACK_PREFIX = "MBLS1:";
var MB_LOCAL_SAVE_PACK_MARKER_CODE = 0xE000;
function mbCompressLocalSaveJson(raw) {
    if (typeof raw !== "string" || raw.length < 4096) return raw;
    var markerCode = MB_LOCAL_SAVE_PACK_MARKER_CODE;
    var marker = String.fromCharCode(markerCode);
    var lastPositions = Object.create(null);
    var keyQueue = [];
    var positionQueue = [];
    var queueHead = 0;
    var parts = [];
    var length = raw.length;

    function rememberPosition(position) {
        if (position + 2 >= length) return;
        var key = raw.slice(position, position + 3);
        lastPositions[key] = position;
        keyQueue.push(key);
        positionQueue.push(position);

        while (queueHead < positionQueue.length &&
            position - positionQueue[queueHead] > 65535) {
            var oldKey = keyQueue[queueHead];
            var oldPosition = positionQueue[queueHead];
            if (lastPositions[oldKey] === oldPosition) delete lastPositions[oldKey];
            queueHead++;
        }
        if (queueHead > 8192 && queueHead * 2 > positionQueue.length) {
            keyQueue = keyQueue.slice(queueHead);
            positionQueue = positionQueue.slice(queueHead);
            queueHead = 0;
        }
    }

    function pushLiteralRange(start, end) {
        if (end <= start) return;
        var cursor = start;
        var markerAt = raw.indexOf(marker, cursor);
        while (markerAt !== -1 && markerAt < end) {
            if (markerAt > cursor) parts.push(raw.slice(cursor, markerAt));
            // offset=0 marks an escaped literal marker.
            parts.push(marker, "\u0000", marker);
            cursor = markerAt + 1;
            markerAt = raw.indexOf(marker, cursor);
        }
        if (cursor < end) parts.push(raw.slice(cursor, end));
    }

    var position = 0;
    var literalStart = 0;
    while (position < length) {
        var matchLength = 0;
        var matchDistance = 0;
        if (position + 3 < length) {
            var key = raw.slice(position, position + 3);
            var previous = lastPositions[key];
            if (previous !== undefined && position - previous <= 65535) {
                var limit = Math.min(65535, length - position);
                var candidateLength = 0;
                while (candidateLength < limit &&
                    raw.charCodeAt(previous + candidateLength) === raw.charCodeAt(position + candidateLength)) {
                    candidateLength++;
                }
                if (candidateLength >= 4) {
                    matchLength = candidateLength;
                    matchDistance = position - previous;
                }
            }
        }

        if (matchLength >= 4) {
            pushLiteralRange(literalStart, position);
            parts.push(String.fromCharCode(markerCode, matchDistance, matchLength));
            var matchEnd = position + matchLength;
            for (var p = position; p < matchEnd; p++) rememberPosition(p);
            position = matchEnd;
            literalStart = position;
        } else {
            rememberPosition(position);
            position++;
        }
    }
    pushLiteralRange(literalStart, length);

    var payload = parts.join("");
    if (payload.length + MB_LOCAL_SAVE_PACK_PREFIX.length >= raw.length) return raw;
    return MB_LOCAL_SAVE_PACK_PREFIX + payload;
}

function mbDecompressLocalSaveJson(raw) {
    if (typeof raw !== "string" || raw.indexOf(MB_LOCAL_SAVE_PACK_PREFIX) !== 0) return raw;
    var source = raw.slice(MB_LOCAL_SAVE_PACK_PREFIX.length);
    var markerCode = MB_LOCAL_SAVE_PACK_MARKER_CODE;
    var output = "";
    var position = 0;
    var literalStart = 0;

    while (position < source.length) {
        if (source.charCodeAt(position) !== markerCode) {
            position++;
            continue;
        }
        if (position > literalStart) output += source.slice(literalStart, position);
        if (position + 2 >= source.length) throw new Error("Повреждён компактный слот: неполный маркер.");

        var offset = source.charCodeAt(position + 1);
        var amount = source.charCodeAt(position + 2);
        if (offset === 0) {
            output += String.fromCharCode(amount);
        } else {
            if (offset > output.length || amount < 4) {
                throw new Error("Повреждён компактный слот: некорректная ссылка.");
            }
            var seed = output.slice(output.length - offset);
            if (!seed) throw new Error("Повреждён компактный слот: пустая ссылка.");
            var repeated = seed;
            while (repeated.length < amount) repeated += repeated;
            output += repeated.slice(0, amount);
        }
        position += 3;
        literalStart = position;
    }
    if (literalStart < source.length) output += source.slice(literalStart);
    return output;
}

function mbParseLocalSlotSave(raw) {
    if (typeof raw !== "string" || !raw) return null;
    var data = JSON.parse(mbDecompressLocalSaveJson(raw));
    return data && typeof data === "object" && !Array.isArray(data) && Array.isArray(data.myCards)
        ? data
        : null;
}

function mbWriteLocalSlotSaveText(slot, serialized) {
    var key = getSlotKey(slot);
    try {
        localStorage.setItem(key, serialized);
        return true;
    } catch (plainWriteError) {
        var compressed = mbCompressLocalSaveJson(serialized);
        if (compressed === serialized) throw plainWriteError;
        localStorage.setItem(key, compressed);
        console.info("[MB save] Слот сжат для локального хранилища.", {
            originalCharacters: serialized.length,
            storedCharacters: compressed.length
        });
        return true;
    }
}

function loadGameFromSlot(slot) {
    try {
        let raw = localStorage.getItem(getSlotKey(slot));
        if (!raw) return null;
        return mbParseLocalSlotSave(raw);
    } catch (error) {
        console.warn("[MB save] Локальное сохранение слота повреждено:", error && error.message);
        return null;
    }
}

function mbCheckpointSnapshotKey(slot) {
    return getSlotKey(slot) + "_checkpoint_progress_v1";
}
function mbReadCheckpointSnapshot(slot) {
    try {
        var raw = localStorage.getItem(mbCheckpointSnapshotKey(slot));
        var data = raw ? JSON.parse(raw) : null;
        return data && typeof data === "object" && !Array.isArray(data) ? data : null;
    } catch (_error) { return null; }
}
// A tiny independent journal protects unlocked checkpoints when the full save hits quota.
function mbPersistCheckpointSnapshot(slot) {
    if (!Number.isInteger(slot) || slot < 0 || slot >= MB_SAVE_SLOT_COUNT) return false;
    try {
        var currentRebirth = Math.max(0, Math.floor(Number(rebirthCount) || 0));
        var previous = mbReadCheckpointSnapshot(slot);
        var checkpoint = Math.max(1, Math.floor(Number(highestCheckpoint) || 1));
        var highestWave = Math.max(1, Math.floor(Number(highestWaveReached) || 1));
        if (previous && Number(previous.rebirthCount) === currentRebirth) {
            checkpoint = Math.max(checkpoint, Math.floor(Number(previous.highestCheckpoint) || 1));
            highestWave = Math.max(highestWave, Math.floor(Number(previous.highestWaveReached) || 1));
        }
        highestCheckpoint = checkpoint;
        highestWaveReached = highestWave;
        // The journal only protects checkpoint progress. Do not rewrite it with a new
        // timestamp on every combat autosave when the protected values did not change.
        if (previous &&
            Number(previous.rebirthCount) === currentRebirth &&
            Number(previous.highestCheckpoint) === checkpoint &&
            Number(previous.highestWaveReached) === highestWave) {
            return true;
        }
        localStorage.setItem(mbCheckpointSnapshotKey(slot), JSON.stringify({
            rebirthCount: currentRebirth,
            highestCheckpoint: checkpoint,
            highestWaveReached: highestWave,
            savedAt: Date.now()
        }));
        return true;
    } catch (error) {
        console.warn("[MB checkpoint] Не удалось записать отдельный журнал:", error && error.message);
        return false;
    }
}
function mbRestoreCheckpointSnapshot(slot, savedRebirthCount) {
    var snapshot = mbReadCheckpointSnapshot(slot);
    if (!snapshot || Number(snapshot.rebirthCount) !== Math.max(0, Math.floor(Number(savedRebirthCount) || 0))) return false;
    highestCheckpoint = Math.max(1, Number(highestCheckpoint) || 1, Number(snapshot.highestCheckpoint) || 1);
    highestWaveReached = Math.max(1, Number(highestWaveReached) || 1, Number(snapshot.highestWaveReached) || 1);
    return true;
}
function mbClearRecoveryArchivesForQuota() {
    var removed = 0;
    var currentRebirth = Math.max(0, Math.floor(Number(rebirthCount) || 0));
    // Extract the best checkpoint from recovery copies before discarding bulky archives.
    for (var i = 0; i < MB_SAVE_SLOT_COUNT; i++) {
        var key = getSlotKey(i) + "_recovery_backups_v1";
        try {
            var raw = localStorage.getItem(key);
            if (raw === null) continue;
            var backups = JSON.parse(raw);
            if (Array.isArray(backups)) {
                backups.forEach(function (entry) {
                    var data = entry && entry.data;
                    if (!data || Number(data.rebirthCount || 0) !== currentRebirth) return;
                    highestCheckpoint = Math.max(Number(highestCheckpoint) || 1, mbCloudCheckpointValue(data));
                    highestWaveReached = Math.max(Number(highestWaveReached) || 1, Number(data.highestWaveReached) || Number(data.wave) || 1);
                });
            }
            localStorage.removeItem(key);
            removed++;
        } catch (_error) {
            try { localStorage.removeItem(key); removed++; } catch (_ignored) {}
        }
    }
    try {
        if (currentSlot >= 0 && localStorage.getItem("crafting_data_v1_slot" + currentSlot)) {
            localStorage.removeItem("crafting_data_v1");
        }
    } catch (_error) {}
    if (removed) console.warn("[MB save] Освобождено место: удалены старые recovery-архивы после извлечения чекпоинтов", removed);
    return removed;
}
function saveGameToSlot(slot) {
    if (mbSlotDeleteInProgress || !mbIsSlotWriteAllowed(slot)) return false;
    if (slot !== currentSlot || mbLoadedSlotOwner !== slot) {
        console.error("[MB save] Заблокирована запись: данные не принадлежат целевому слоту.", {
            requestedSlot: slot, currentSlot: currentSlot, loadedSlotOwner: mbLoadedSlotOwner
        });
        return false;
    }
    if (mbCloudRecoveryPendingSlot === slot) return false;
    try {
        mbWriteLocalSlotSaveText(slot, JSON.stringify(slotData));
    } catch (error) {
        console.warn("[MB save] Обычная запись не прошла. Очищаю recovery-архивы и повторяю попытку со сжатием:", error && error.message);
        mbClearRecoveryArchivesForQuota();
        mbPersistCheckpointSnapshot(slot);
        if (slotData) {
            slotData.highestCheckpoint = highestCheckpoint;
            slotData.highestWaveReached = highestWaveReached;
        }
        try {
            mbWriteLocalSlotSaveText(slot, JSON.stringify(slotData));
        } catch (retryError) {
            console.error("[MB save] Не удалось сохранить слот даже после очистки и сжатия:", retryError && retryError.message);
            return false;
        }
    }
    // Metadata is secondary; its failure must not invalidate a successfully written save.
    try {
        let meta = loadSlotMeta(slot);
        meta.exists = true;
        meta.nickname = slotData.nickname || meta.nickname;
        saveSlotMeta(slot, meta);
    } catch (metaError) {
        console.warn("[MB save] Основное сохранение записано, но метаданные не обновились:", metaError && metaError.message);
    }
    return true;
}

// ========== ОБЛАЧНОЕ СОХРАНЕНИЕ (ОТДЕЛЬНО ДЛЯ КАЖДОГО СЛОТА) ==========
let mbCloudSyncReadyForUser = null;
let mbCloudRecoveryPendingSlot = null;
let mbCloudSyncBusy = false;
let mbSlotDeleteInProgress = false;
let mbCloudSaveTimer = null;
var MB_CLOUD_SAVE_INTERVAL_MS = 10000;
let mbCloudReloadPending = false;

function mbCanonicalCloudValue(value, root) {
    if (Array.isArray(value)) return value.map(function (item) { return mbCanonicalCloudValue(item, false); });
    if (value && typeof value === 'object') {
        var result = {};
        Object.keys(value).sort().forEach(function (key) {
            if (root && key === 'lastSaveTime') return;
            result[key] = mbCanonicalCloudValue(value[key], false);
        });
        return result;
    }
    return value;
}

function mbCloudFingerprint(value) {
    var source = JSON.stringify(mbCanonicalCloudValue(value, true));
    var h1 = 2166136261, h2 = 2246822519;
    for (var i = 0; i < source.length; i++) {
        var code = source.charCodeAt(i);
        h1 = Math.imul(h1 ^ code, 16777619);
        h2 = Math.imul(h2 ^ code, 3266489917);
    }
    return (h1 >>> 0).toString(16) + (h2 >>> 0).toString(16) + ':' + source.length;
}

// Checkpoint progress is monotonic across deaths and must not regress during cloud sync.
// AFK farm records are not real combat progress and must never unlock checkpoints.
function mbCloudCheckpointValue(data) {
    if (!mbValidateCloudSave(data)) return 1;
    var checkpoint = Math.max(1, Number(data.highestCheckpoint) || 1);
    var currentWave = Math.max(1, Number(data.wave) || 1);
    return Math.max(checkpoint, Math.floor(currentWave / 50) * 50);
}


// Remove obsolete account-to-slot mappings from older builds.
try {
    localStorage.removeItem('cgV20_cloud_slot_bindings_v1');
    localStorage.removeItem('mb_new_account_slot_transfer_user_v1');
} catch (_error) {}
function mbSaveLocalRecoveryBackup(slot, saveData, reason) {
    if (!Number.isInteger(slot) || slot < 0 || slot >= MB_SAVE_SLOT_COUNT || !mbValidateCloudSave(saveData)) return false;
    var key = getSlotKey(slot) + '_recovery_backups_v1';
    try {
        var previous = JSON.parse(localStorage.getItem(key) || '[]');
        if (!Array.isArray(previous)) previous = [];
        var fingerprint = mbCloudFingerprint(saveData);
        var duplicate = previous.find(function (entry) { return entry && entry.fingerprint === fingerprint; });
        if (duplicate) {
            try {
                localStorage.setItem(key, JSON.stringify([duplicate]));
                return true;
            } catch (_compactError) {
                localStorage.removeItem(key);
                return false;
            }
        }
        var entry = {
            savedAt: new Date().toISOString(),
            reason: String(reason || 'before-cloud-change'),
            fingerprint: fingerprint,
            data: JSON.parse(JSON.stringify(saveData))
        };
        var serialized = JSON.stringify([entry]);
        if (serialized.length > 1800000) return false;
        try {
            localStorage.setItem(key, serialized);
            return true;
        } catch (firstError) {
            // Old recovery copies are expendable; remove the bulky archive, then retry once.
            try {
                localStorage.removeItem(key);
                localStorage.setItem(key, serialized);
                return true;
            } catch (retryError) {
                console.warn('[MB cloud] Не удалось сохранить резервную копию даже после очистки старого архива:', retryError && retryError.message);
                return false;
            }
        }
    } catch (error) {
        console.warn('[MB cloud] Не удалось подготовить локальную резервную копию:', error && error.message);
        return false;
    }
}
function mbCloudMarkerKey(slot) { return getSlotKey(slot) + '_cloud_sync_meta'; }
function mbReadCloudMarker(slot) {
    try { return JSON.parse(localStorage.getItem(mbCloudMarkerKey(slot)) || 'null'); }
    catch (_error) { return null; }
}
function mbCloudStatus(message, kind) {
    if (window.MBClans && typeof window.MBClans.setCloudSaveStatus === 'function') {
        window.MBClans.setCloudSaveStatus(message, kind || 'info');
    }
}
function mbCurrentCloudUserId() {
    return window.MBClans && typeof window.MBClans.getCurrentUserId === 'function'
        ? window.MBClans.getCurrentUserId()
        : null;
}
function mbWriteCloudMarker(slot, userId, saveData, cloudRow) {
    if (!mbIsSlotWriteAllowed(slot)) return false;
    // This only records which account supplied the local copy; it does not lock the slot.
    var marker = {
        userId: userId,
        fingerprint: mbCloudFingerprint(saveData),
        updatedAt: cloudRow && cloudRow.updated_at ? cloudRow.updated_at : null,
        revision: cloudRow && cloudRow.revision ? cloudRow.revision : null,
        syncedAt: Date.now()
    };
    localStorage.setItem(mbCloudMarkerKey(slot), JSON.stringify(marker));
    return true;
}
window.MBUpdateCloudMarkerFromWorker = function (slot, userId, fingerprint, serverResult) {
    slot = Number(slot);
    if (!Number.isInteger(slot) || slot !== currentSlot ||
        !userId || mbCurrentCloudUserId() !== userId ||
        !mbIsSlotWriteAllowed(slot)) return false;
    var row = Array.isArray(serverResult) ? serverResult[0] : serverResult;
    if (!row || typeof row.updated_at !== "string" || !row.updated_at) return false;
    var currentSave = mbReadCurrentLocalSave(slot);
    if (!mbValidateCloudSave(currentSave) || mbCloudFingerprint(currentSave) !== fingerprint) return false;
    return mbWriteCloudMarker(slot, userId, currentSave, row);
};
function mbReadCurrentLocalSave(slot) {
    slot = Number.isInteger(slot) ? slot : currentSlot;
    if (slot < 0 || slot >= MB_SAVE_SLOT_COUNT) return null;
    try {
        var raw = localStorage.getItem(getSlotKey(slot));
        var data = raw ? mbParseLocalSlotSave(raw) : (slot === currentSlot && mbLoadedSlotOwner === slot ? slotData : null);
        return data && typeof data === 'object' && Array.isArray(data.myCards) ? data : null;
    } catch (_error) { return null; }
}
function mbSlotNeedsCloudRecovery(slot, meta) {
    // The old cloud-slot binding table was removed. Use only current, slot-owned
    // evidence so empty slots can open normally without a missing helper call.
    var rawExists = localStorage.getItem(getSlotKey(slot)) !== null;
    var marker = mbReadCloudMarker(slot);
    var storedOnlineSession = localStorage.getItem("mb-multiverse-battle-auth-slot-" + slot) !== null;
    return rawExists || !!(meta && meta.exists) ||
        !!(marker && marker.userId) || storedOnlineSession;
}
function mbValidateCloudSave(data) {
    return !!data && typeof data === 'object' && !Array.isArray(data) &&
        Array.isArray(data.myCards) && data.myCards.length <= 100000;
}
function mbIsStarterSave(data) {
    if (!mbValidateCloudSave(data)) return false;
    return Number(data.rebirthCount || 0) === 0 &&
        Number(data.wave || 1) <= 1 &&
        data.myCards.length <= 4 &&
        Number(data.points || 0) <= 100 &&
        !(Array.isArray(data.defeatedBosses) && data.defeatedBosses.length);
}
function mbCloudClearlyHasMoreProgress(cloudData, localData) {
    if (!mbValidateCloudSave(cloudData) || !mbValidateCloudSave(localData)) return false;
    if (mbIsStarterSave(localData) && mbCloudClearlyHasMoreProgressLegacy(cloudData, localData)) return true;

    // Protect an established cloud save from a stale or partially reset local copy.
    // The active wave is intentionally allowed to move backwards when the player
    // selects an already-unlocked checkpoint, so it must not decide save freshness.
    var cloudCards = cloudData.myCards.length;
    var localCards = localData.myCards.length;
    var cloudTeam = Array.isArray(cloudData.team) ? cloudData.team.length : 0;
    var localTeam = Array.isArray(localData.team) ? localData.team.length : 0;
    var cloudRebirth = Number(cloudData.rebirthCount || 0);
    var localRebirth = Number(localData.rebirthCount || 0);
    var cloudRecord = Number(cloudData.highestWaveReached || 0);
    var localRecord = Number(localData.highestWaveReached || 0);
    var cloudCheckpoint = mbCloudCheckpointValue(cloudData);
    var localCheckpoint = mbCloudCheckpointValue(localData);

    // Never auto-restore a cloud snapshot that would move this device backwards
    // by even one unlocked checkpoint. A conflict prompt is safer than data loss.
    if (cloudCheckpoint < localCheckpoint) return false;

    var collectionRegression = cloudCards >= localCards + 5 &&
        cloudCards >= Math.max(5, localCards * 1.5) &&
        cloudTeam >= localTeam + 2;
    var rebirthRegression = cloudRebirth > localRebirth &&
        cloudCards >= localCards && cloudTeam >= localTeam;
    var checkpointProgression = cloudCheckpoint >= localCheckpoint + 50 &&
        cloudCards >= localCards && cloudTeam >= localTeam;
    var progressionRegression = cloudCards >= localCards && cloudTeam >= localTeam &&
        (cloudRecord >= localRecord + 500 || checkpointProgression);

    return collectionRegression || rebirthRegression || progressionRegression;
}
function mbCloudClearlyHasMoreProgressLegacy(cloudData, localData) {
    if (!mbValidateCloudSave(cloudData) || !mbValidateCloudSave(localData)) return false;
    return Number(cloudData.rebirthCount || 0) > 0 ||
        Number(cloudData.wave || 1) > 1 ||
        cloudData.myCards.length > 4 ||
        Number(cloudData.points || 0) > 100 ||
        (Array.isArray(cloudData.defeatedBosses) && cloudData.defeatedBosses.length > 0) ||
        (Array.isArray(cloudData.discoveredCards) && cloudData.discoveredCards.length > 0) ||
        Number(cloudData.totalCardsObtained || 0) > 3;
}
function mbPutCloudSaveInLocalSlot(saveData, userId, cloudRow, targetSlot, allowProgressRollback) {
    targetSlot = Number.isInteger(targetSlot) ? targetSlot : currentSlot;
    if (!mbIsSlotWriteAllowed(targetSlot)) {
        mbCloudStatus("Загрузка облака остановлена: этот слот уже удалён или открыт в другой вкладке.", "warning");
        return false;
    }
    if (!mbValidateCloudSave(saveData) || targetSlot < 0 || targetSlot >= MB_SAVE_SLOT_COUNT) {
        mbCloudStatus('Облачное сохранение повреждено или несовместимо. Локальный прогресс не изменён.', 'error');
        return false;
    }
    var previousLocalSave = mbReadCurrentLocalSave(targetSlot);
    var copy = JSON.parse(JSON.stringify(saveData));
    if (previousLocalSave && !allowProgressRollback) {
        var localRebirth = Math.max(0, Number(previousLocalSave.rebirthCount) || 0);
        var incomingRebirth = Math.max(0, Number(copy.rebirthCount) || 0);
        var localCheckpoint = mbCloudCheckpointValue(previousLocalSave);
        var incomingCheckpoint = mbCloudCheckpointValue(copy);
        if (incomingRebirth < localRebirth ||
            (incomingRebirth === localRebirth && incomingCheckpoint < localCheckpoint)) {
            mbCloudStatus('Облачная копия старее локального прогресса и чекпоинтов. Локальное сохранение оставлено без изменений.', 'warning');
            return false;
        }
    }
    if (previousLocalSave && mbCloudFingerprint(previousLocalSave) !== mbCloudFingerprint(saveData)) {
        // Never replace a local save unless its recovery copy was stored successfully.
        if (!mbSaveLocalRecoveryBackup(targetSlot, previousLocalSave, 'before-cloud-download')) {
            mbCloudStatus('Облако не загружено: не удалось создать резервную копию из-за нехватки места. Локальный прогресс и чекпоинты оставлены без изменений.', 'error');
            return false;
        }
    }
    if (previousLocalSave && allowProgressRollback) {
        var oldRebirth = Math.max(0, Number(previousLocalSave.rebirthCount) || 0);
        var newRebirth = Math.max(0, Number(copy.rebirthCount) || 0);
        if (newRebirth < oldRebirth ||
            (newRebirth === oldRebirth && mbCloudCheckpointValue(copy) < mbCloudCheckpointValue(previousLocalSave))) {
            try { localStorage.removeItem(mbCheckpointSnapshotKey(targetSlot)); } catch (_error) {}
        }
    }
    // One-time cleanup of PELMESHKA's independent local checkpoint journal.
    // The cloud copy is authoritative for this account's corrected 2,000-wave record.
    if (userId === 'c9d226b1-632b-4776-8cf2-0ab2547386af') {
        var waveCleanupKey = 'mb_pelm_wave_record_cleanup_v1:' + encodeURIComponent(userId) + ':' + targetSlot;
        if (localStorage.getItem(waveCleanupKey) !== '1') {
            localStorage.setItem(mbCheckpointSnapshotKey(targetSlot), JSON.stringify({
                rebirthCount: Math.max(0, Math.floor(Number(copy.rebirthCount) || 0)),
                highestCheckpoint: Math.min(2000, Math.max(1, Math.floor(Number(copy.highestCheckpoint) || 1))),
                highestWaveReached: Math.min(2000, Math.max(1, Math.floor(Number(copy.highestWaveReached) || Number(copy.wave) || 1))),
                savedAt: Date.now()
            }));
            localStorage.setItem(waveCleanupKey, '1');
        }
    }
    mbWriteLocalSlotSaveText(targetSlot, JSON.stringify(copy));
    var meta = loadSlotMeta(targetSlot);
    meta.exists = true;
    meta.nickname = copy.nickname || meta.nickname || ('Слот ' + (targetSlot + 1));
    saveSlotMeta(targetSlot, meta);
    mbWriteCloudMarker(targetSlot, userId, copy, cloudRow);
    if (mbCloudRecoveryPendingSlot === targetSlot) mbCloudRecoveryPendingSlot = null;
    if (targetSlot === currentSlot) {
        localStorage.setItem('cgV20_lastSlot', String(targetSlot));
        // Apply the restored slot in-place. A full page reload here can restart
        // cloud recovery before the player reaches the game.
        mbCloudSyncReadyForUser = null;
        mbCloudReloadPending = false;
        try {
            selectSlot(targetSlot);
            // finishSlotLoad() emits mb:slot-ready while this sync is still busy.
            // Mark the account ready only after the in-place slot load has finished.
            mbCloudSyncReadyForUser = userId;
            mbCloudStatus('Облачное сохранение загружено. Игра продолжает работу без перезапуска.', 'success');
        } catch (error) {
            mbCloudSyncReadyForUser = null;
            mbCloudStatus('Облачная копия сохранена в слоте ' + (targetSlot + 1) + ', но игра не смогла сразу открыть её. Обнови страницу вручную.', 'warning');
            console.warn('[MB cloud] Не удалось применить облачное сохранение без перезапуска:', error && error.message ? error.message : error);
        }
    } else {
        mbCloudStatus('Облачная копия записана в слот ' + (targetSlot + 1) + '. Текущий слот не изменён.', 'success');
    }
    return true;
}
async function mbWriteCurrentSaveToCloud(localSave, userId, expectedUpdatedAt, targetSlot) {
    targetSlot = Number.isInteger(targetSlot) ? targetSlot : currentSlot;
    if (!mbIsSlotWriteAllowed(targetSlot)) return null;
    var expectedGeneration = mbLoadedSlotGeneration;
    var result = await window.MBClans.writeCloudSave(localSave, expectedUpdatedAt || null, targetSlot);
    if (!mbIsSlotGenerationCurrent(targetSlot, expectedGeneration) || mbLoadedSlotGeneration !== expectedGeneration) {
        mbCloudSyncReadyForUser = null;
        return null;
    }
    var row = { save_data: localSave, updated_at: result.updated_at, revision: result.revision };
    mbWriteCloudMarker(targetSlot, userId, localSave, row);
    mbCloudSyncReadyForUser = targetSlot === currentSlot ? userId : null;
    mbCloudStatus(
        targetSlot === currentSlot
            ? '☁️ Синхронизировано · версия ' + (result.revision || 1)
            : '☁️ Облако сохранено из слота ' + (targetSlot + 1) + '. Текущий слот не изменён.',
        'success'
    );
    return row;
}
var MB_CLOUD_CONFLICT_DECLINE_MS = 10 * 60 * 1000;
var MB_CLOUD_CONFLICT_PROMPT_LOCK_MS = 60 * 1000;
function mbCloudConflictDeclineStorageKey(userId, targetSlot) {
    // Declining a replacement mutes further replacement prompts for this account,
    // including prompts coming from another slot.
    return 'mb_cloud_conflict_declined_until_v2:' +
        encodeURIComponent(String(userId || ''));
}
function mbCloudConflictLegacyDeclineStorageKey(userId, targetSlot) {
    return 'mb_cloud_conflict_declined_until_v1:' +
        encodeURIComponent(String(userId || '')) + ':' +
        String(Number.isInteger(targetSlot) ? targetSlot : currentSlot);
}
function mbCloudConflictPromptLockStorageKey(userId) {
    return 'mb_cloud_conflict_prompt_lock_v1:' +
        encodeURIComponent(String(userId || ''));
}
function mbIsCloudConflictDeclined(key) {
    var until = 0;
    try {
        until = Number(localStorage.getItem(key) || 0);
        if (!Number.isFinite(until) || until <= Date.now()) {
            localStorage.removeItem(key);
            return false;
        }
        return true;
    } catch (_error) {
        return false;
    }
}
function mbRememberCloudConflictDecline(key) {
    try {
        localStorage.setItem(key, String(Date.now() + MB_CLOUD_CONFLICT_DECLINE_MS));
        return true;
    } catch (error) {
        console.warn('[MB cloud] Не удалось запомнить отказ от выбора версии:', error && error.message ? error.message : error);
        return false;
    }
}
function mbClearCloudConflictDecline(key) {
    try { localStorage.removeItem(key); } catch (_error) {}
}
function mbAcquireCloudConflictPromptLock(userId) {
    var key = mbCloudConflictPromptLockStorageKey(userId);
    try {
        var existing = String(localStorage.getItem(key) || '');
        var existingUntil = Number(existing.split(':')[0] || 0);
        if (existingUntil > Date.now()) return null;

        var lockValue = String(Date.now() + MB_CLOUD_CONFLICT_PROMPT_LOCK_MS) +
            ':' + Math.random().toString(36).slice(2);
        localStorage.setItem(key, lockValue);
        // Verify ownership so two tabs cannot both open the same native dialog.
        if (localStorage.getItem(key) !== lockValue) return null;
        return { key: key, value: lockValue };
    } catch (_error) {
        // Keep the prompt usable when browser storage is unavailable.
        return { key: null, value: null };
    }
}
function mbReleaseCloudConflictPromptLock(lock) {
    if (!lock || !lock.key) return;
    try {
        if (localStorage.getItem(lock.key) === lock.value) {
            localStorage.removeItem(lock.key);
        }
    } catch (_error) {}
}
function mbConfirmCloudSaveReplacement(userId, targetSlot, message) {
    var key = mbCloudConflictDeclineStorageKey(userId, targetSlot);
    var legacyKey = mbCloudConflictLegacyDeclineStorageKey(userId, targetSlot);
    var declined = mbIsCloudConflictDeclined(key);
    if (!declined && mbIsCloudConflictDeclined(legacyKey)) {
        // Migrate an active cooldown created by the previous per-slot version.
        declined = mbRememberCloudConflictDecline(key);
    }
    if (declined) {
        mbCloudSyncReadyForUser = null;
        mbCloudStatus('Запрос замены сохранения отложен после предыдущего отказа. Повторный запрос появится через 10 минут.', 'info');
        return null;
    }

    var promptLock = mbAcquireCloudConflictPromptLock(userId);
    if (!promptLock) {
        mbCloudSyncReadyForUser = null;
        mbCloudStatus('Запрос выбора сохранения уже открыт в другой вкладке. Повторный диалог не показывается.', 'info');
        return null;
    }

    var accepted;
    try {
        accepted = window.confirm(message);
    } catch (error) {
        mbReleaseCloudConflictPromptLock(promptLock);
        throw error;
    }
    if (accepted) {
        mbClearCloudConflictDecline(key);
        mbClearCloudConflictDecline(legacyKey);
    } else {
        mbRememberCloudConflictDecline(key);
        mbRememberCloudConflictDecline(legacyKey);
    }
    mbReleaseCloudConflictPromptLock(promptLock);
    return accepted;
}
async function mbResolveCloudConflict(localSave, cloudRow, userId, localFingerprint, cloudFingerprint, targetSlot) {
    var chooseCloud = mbConfirmCloudSaveReplacement(
        userId,
        targetSlot,
        'Сохранение аккаунта отличается от локального слота ' + (targetSlot + 1) + '.\\n\\n' +
        'ОК — загрузить облачную версию. Перед заменой локальная копия будет сохранена.\\n' +
        'Отмена — оставить локальный прогресс и остановить автоматическую синхронизацию.\\n\\n' +
        'Чтобы отправить локальную версию в облако, нажми «Сохранить в облако».'
    );
    if (chooseCloud === null) return;
    if (chooseCloud) {
        mbPutCloudSaveInLocalSlot(cloudRow.save_data, userId, cloudRow, targetSlot, true);
        return;
    }
    mbCloudSyncReadyForUser = null;
    mbCloudStatus('Синхронизация на паузе. Локальное и облачное сохранения не перезаписаны.', 'warning');
}
async function mbSyncCloudSave(action) {
    action = action || 'auto';
    if (mbSlotDeleteInProgress || mbCloudSyncBusy) return;
    var api = window.MBClans;
    var userId = mbCurrentCloudUserId();
    if (!api || !userId) {
        mbCloudSyncReadyForUser = null;
        mbCloudStatus('Войди в аккаунт Multiverse Battle, чтобы синхронизировать прогресс.', 'info');
        return;
    }
    if (currentSlot < 0 || currentSlot >= MB_SAVE_SLOT_COUNT) {
        mbCloudSyncReadyForUser = null;
        mbCloudStatus('Сначала открой сохранение игры — затем подключим облако.', 'info');
        return;
    }
    var targetSlot = currentSlot;
    if (!mbIsSlotWriteAllowed(targetSlot)) {
        mbCloudSyncReadyForUser = null;
        return;
    }
    var targetSlotGeneration = mbLoadedSlotGeneration;
    var retryAfterLocalChange = false;
    var selectedCheckpointAtRequest = null;
    mbCloudSyncBusy = true;
    mbCloudSyncReadyForUser = null;
    if (mbCloudSaveTimer) { clearTimeout(mbCloudSaveTimer); mbCloudSaveTimer = null; }
    mbCloudStatus('☁️ Проверяем облачное сохранение…', 'info');
    try {
        if (action !== 'download' && currentSlot === targetSlot && typeof saveAll === 'function') {
            var localFlushSucceeded = false;
            if (window.MBIsPhoneGraphicsMode && window.MBIsPhoneGraphicsMode() &&
                typeof window.MBFlushPendingPhoneSaveNow === "function") {
                localFlushSucceeded = window.MBFlushPendingPhoneSaveNow(true) === true;
            } else {
                localFlushSucceeded = saveAll(true) === true;
            }
            if (!localFlushSucceeded) {
                mbCloudStatus('Локальное сохранение не подтвердилось. Облако не будет перезаписывать прогресс старой копией.', 'warning');
                return;
            }
        }
        var localSave = mbReadCurrentLocalSave(targetSlot);
        if (!mbValidateCloudSave(localSave)) {
            mbCloudStatus('Не найдено подходящее локальное сохранение в слоте ' + (targetSlot + 1) + '.', 'warning');
            return;
        }
        var localFingerprint = mbCloudFingerprint(localSave);
        selectedCheckpointAtRequest = Math.max(0, Math.floor(Number(localSave.activeCheckpoint) || 0));
        var marker = mbReadCloudMarker(targetSlot);
        var cloudRow = await api.getCloudSave(targetSlot);

        // The cloud request is asynchronous. A player may change the selected
        // checkpoint while it is in flight. Never apply a response based on the
        // older snapshot over newer in-session state.
        if (currentSlot !== targetSlot || mbCurrentCloudUserId() !== userId) return;
        var selectedCheckpointNow = Math.max(0, Math.floor(Number(activeCheckpoint) || 0));
        var latestLocalSave = mbReadCurrentLocalSave(targetSlot);
        var latestLocalFingerprint = mbValidateCloudSave(latestLocalSave)
            ? mbCloudFingerprint(latestLocalSave)
            : null;
        if (selectedCheckpointNow !== selectedCheckpointAtRequest ||
            (latestLocalFingerprint && latestLocalFingerprint !== localFingerprint)) {
            // Persist the newest selection immediately, including on phone mode,
            // then retry after this sync releases its lock. The retry will upload
            // local state or resolve a real conflict instead of restoring stale data.
            if (selectedCheckpointNow !== selectedCheckpointAtRequest && typeof saveAll === 'function') {
                try { saveAll(true); } catch (saveError) {
                    console.warn('[MB checkpoint] Не удалось немедленно сохранить выбор перед повторной синхронизацией:', saveError && saveError.message);
                }
            }
            retryAfterLocalChange = true;
            mbCloudStatus('Во время проверки облака изменился локальный прогресс. Сохраняю новые данные и повторяю синхронизацию без отката чекпоинта.', 'warning');
            return;
        }

        var cloudFingerprint = cloudRow && mbValidateCloudSave(cloudRow.save_data)
            ? mbCloudFingerprint(cloudRow.save_data)
            : null;

        if (action === 'download') {
            if (!cloudRow) {
                mbCloudStatus('В облаке пока нет сохранения для этого аккаунта.', 'warning');
                return;
            }
            if (!mbValidateCloudSave(cloudRow.save_data)) {
                mbCloudStatus('Облачная запись повреждена или несовместима. Локальный прогресс не изменён.', 'error');
                return;
            }
            if (mbCloudRecoveryPendingSlot === targetSlot && marker && marker.userId === userId) {
                mbPutCloudSaveInLocalSlot(cloudRow.save_data, userId, cloudRow, targetSlot);
                return;
            }
            if (cloudFingerprint === localFingerprint) {
                if (mbWriteCloudMarker(targetSlot, userId, localSave, cloudRow)) {
                    mbCloudSyncReadyForUser = targetSlot === currentSlot ? userId : null;
                    mbCloudStatus('Устройство уже совпадает с облаком.', 'success');
                }
                return;
            }
            var confirmDownload = mbConfirmCloudSaveReplacement(
                userId,
                targetSlot,
                'Загрузить облачное сохранение в слот ' + (targetSlot + 1) + '? Оно заменит локальные данные только этого слота.'
            );
            if (confirmDownload === null) return;
            if (confirmDownload) {
                mbPutCloudSaveInLocalSlot(cloudRow.save_data, userId, cloudRow, targetSlot, true);
            } else {
                mbCloudStatus('Загрузка отменена. Локальный прогресс не изменён.', 'info');
            }
            return;
        }

        if (action === 'upload') {
            if (!cloudRow && marker && marker.userId && marker.userId !== userId &&
                !window.confirm('Этот локальный прогресс раньше был синхронизирован с другим аккаунтом. Перенести его в облако текущего аккаунта?')) {
                mbCloudStatus('Перенос отменён. Локальный прогресс сохранён без изменений.', 'info');
                return;
            }
            if (cloudRow && cloudFingerprint !== localFingerprint) {
                var confirmUpload = mbConfirmCloudSaveReplacement(
                    userId,
                    targetSlot,
                    'Заменить облачное сохранение этого слота прогрессом из слота ' + (targetSlot + 1) + '?'
                );
                if (confirmUpload === null) return;
                if (!confirmUpload) {
                    mbCloudStatus('Отправка отменена. Прогресс не изменён.', 'info');
                    return;
                }
            }
            await mbWriteCurrentSaveToCloud(localSave, userId, cloudRow ? cloudRow.updated_at : null, targetSlot);
            return;
        }

        if (!cloudRow) {
            if (marker && marker.userId && marker.userId !== userId) {
                mbCloudSyncReadyForUser = null;
                mbCloudStatus('У этого аккаунта пока нет облачного сохранения. Локальные данные предыдущего аккаунта оставлены на месте и не перенесены автоматически. Нажми «Сохранить в облако» только если действительно хочешь перенести этот прогресс.', 'warning');
                return;
            }
            await mbWriteCurrentSaveToCloud(localSave, userId, null, targetSlot);
            return;
        }

        if (!mbValidateCloudSave(cloudRow.save_data)) {
            mbCloudStatus('Облачная запись повреждена или несовместима. Ничего не перезаписано.', 'error');
            return;
        }

        // First login on this device has no trustworthy sync marker. The account's
        // cloud copy is authoritative; preserve this device's divergent local save
        // as a recovery backup, then restore the account copy automatically.
        if (action === 'auto' && (!marker || marker.userId !== userId)) {
            if (localFingerprint === cloudFingerprint) {
                if (mbWriteCloudMarker(targetSlot, userId, localSave, cloudRow)) {
                    mbCloudSyncReadyForUser = targetSlot === currentSlot ? userId : null;
                    mbCloudStatus('☁️ Аккаунт синхронизирован с облаком.', 'success');
                }
                return;
            }

            // A new device/account binding is not permission to discard a non-empty
            // local save. Restore cloud automatically only when it is demonstrably
            // richer; otherwise ask which version should win.
            if (mbIsStarterSave(localSave) || mbCloudClearlyHasMoreProgress(cloudRow.save_data, localSave)) {
                mbPutCloudSaveInLocalSlot(cloudRow.save_data, userId, cloudRow, targetSlot);
                return;
            }
            await mbResolveCloudConflict(localSave, cloudRow, userId, localFingerprint, cloudFingerprint, targetSlot);
            return;
        }

        // A missing local save can be recreated as a starter save by old code. Never let that
        // starter state overwrite a clearly richer cloud save during automatic sync.
        if (action === 'auto' && mbCloudClearlyHasMoreProgress(cloudRow.save_data, localSave)) {
            mbPutCloudSaveInLocalSlot(cloudRow.save_data, userId, cloudRow, targetSlot);
            mbCloudStatus('Восстановлен более полный облачный прогресс. Пустое сохранение не перезаписано.', 'success');
            return;
        }

        if (localFingerprint === cloudFingerprint) {
            if (mbWriteCloudMarker(targetSlot, userId, localSave, cloudRow)) {
                mbCloudSyncReadyForUser = targetSlot === currentSlot ? userId : null;
                mbCloudStatus('☁️ Синхронизировано с аккаунтом.', 'success');
            }
            return;
        }

        if (marker && marker.userId === userId) {
            if (localFingerprint === marker.fingerprint && cloudFingerprint !== marker.fingerprint) {
                mbPutCloudSaveInLocalSlot(cloudRow.save_data, userId, cloudRow, targetSlot);
                return;
            }
            if (cloudFingerprint === marker.fingerprint && localFingerprint !== marker.fingerprint) {
                await mbWriteCurrentSaveToCloud(localSave, userId, cloudRow.updated_at, targetSlot);
                return;
            }
        }
        await mbResolveCloudConflict(localSave, cloudRow, userId, localFingerprint, cloudFingerprint, targetSlot);
    } catch (error) {
        var message = String(error && (error.message || error.error_description) || error || 'Неизвестная ошибка');
        if (message.indexOf('cloud_save_conflict') !== -1) {
            mbCloudSyncReadyForUser = null;
            mbCloudStatus('Облако изменилось на другом устройстве. Нажми синхронизацию ещё раз и выбери версию.', 'warning');
        } else if (message.indexOf('cloud_save_regression_rejected') !== -1) {
            mbCloudSyncReadyForUser = null;
            mbCloudStatus('☁️ Облако защитило более полный прогресс от перезаписи. Локальная копия не отправлена.', 'warning');
        } else if (message.indexOf('player_cloud_saves') !== -1 || message.indexOf('write_player_cloud_save') !== -1) {
            mbCloudStatus('Таблица облачных сохранений не найдена. Проверь миграцию Supabase.', 'error');
        } else {
            mbCloudStatus('Ошибка облачной синхронизации: ' + message, 'error');
        }
    } finally {
        mbCloudSyncBusy = false;
        if (!mbIsSlotGenerationCurrent(targetSlot, targetSlotGeneration) ||
            mbLoadedSlotGeneration !== targetSlotGeneration) {
            mbCloudSyncReadyForUser = null;
        }
        if (retryAfterLocalChange && currentSlot === targetSlot && mbCurrentCloudUserId() === userId &&
            mbIsSlotWriteAllowed(targetSlot)) {
            window.setTimeout(function () { mbSyncCloudSave('auto'); }, 120);
        } else if (currentSlot !== targetSlot && mbCurrentCloudUserId()) {
            window.setTimeout(function () { mbSyncCloudSave('auto'); }, 0);
        }
    }
}
function mbScheduleCloudSave() {
    if (mbSlotDeleteInProgress) return;
    var userId = mbCurrentCloudUserId();
    if (!userId || mbCloudSyncReadyForUser !== userId || currentSlot < 0 || mbCloudSyncBusy) return;

    // Keep one pending timer instead of restarting it on every local autosave.
    // Continuous combat/input therefore produces a bounded cloud write cadence,
    // while the latest local snapshot is captured when the timer actually fires.
    if (mbCloudSaveTimer) return;
    var scheduledSlot = currentSlot;
    function runScheduledCloudSave() {
        mbCloudSaveTimer = null;
        if (currentSlot !== scheduledSlot ||
            mbCurrentCloudUserId() !== userId ||
            mbCloudSyncReadyForUser !== userId ||
            mbSlotDeleteInProgress) return;
        if (mbCloudSyncBusy) {
            mbCloudSaveTimer = window.setTimeout(runScheduledCloudSave, 500);
            return;
        }
        mbSyncCloudSave('auto');
    }
    mbCloudSaveTimer = window.setTimeout(runScheduledCloudSave, MB_CLOUD_SAVE_INTERVAL_MS);
}

var mbCloudReconnectRetryTimer = null;
function mbGetAuthenticatedCloudUserId() {
    var api = window.MBClans;
    if (api && typeof api.getAuthenticatedUserId === "function") {
        return api.getAuthenticatedUserId();
    }
    return mbCurrentCloudUserId();
}
function mbScheduleCloudReconnectRetry(delayMs, reason) {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
    var userId = mbGetAuthenticatedCloudUserId();
    var targetSlot = currentSlot;
    var targetGeneration = mbLoadedSlotGeneration;
    if (!userId || targetSlot < 0 || targetSlot >= MB_SAVE_SLOT_COUNT ||
        mbLoadedSlotOwner !== targetSlot || mbSlotDeleteInProgress) return false;
    if (mbCloudReconnectRetryTimer !== null) return true;

    var startedAt = Date.now();
    function runRetry() {
        mbCloudReconnectRetryTimer = null;
        if (typeof navigator !== "undefined" && navigator.onLine === false) return;
        if (currentSlot !== targetSlot || mbGetAuthenticatedCloudUserId() !== userId ||
            mbLoadedSlotOwner !== targetSlot || mbLoadedSlotGeneration !== targetGeneration ||
            mbSlotDeleteInProgress) return;

        if (mbCloudSyncBusy) {
            if (Date.now() - startedAt < 12000) {
                mbCloudReconnectRetryTimer = window.setTimeout(runRetry, 600);
            }
            return;
        }

        // Do not serialize a full save in the middle of a boss encounter. A
        // later visibility/online event can retry after the encounter finishes.
        if (typeof mbIsBossCombatActiveForAutosave === "function" &&
            mbIsBossCombatActiveForAutosave()) return;

        var action = mbCloudRecoveryPendingSlot === targetSlot ? "download" : "auto";
        console.info("[MB cloud] Повторная проверка синхронизации:", reason || "network/visibility");
        var api = window.MBClans;
        if (api && typeof api.resumeActiveAccountSession === "function") {
            Promise.resolve(api.resumeActiveAccountSession(reason || "network/visibility")).then(function (resumed) {
                // A successful lease refresh dispatches mb:auth-changed, which
                // starts the normal reconciliation. If the lease was already
                // valid and no refresh was needed, retain the regular fallback.
                if (resumed !== true && mbCurrentCloudUserId() === userId &&
                    currentSlot === targetSlot && mbLoadedSlotGeneration === targetGeneration) {
                    mbSyncCloudSave(action);
                }
            }).catch(function (error) {
                console.warn("[MB cloud] Foreground account-session refresh failed:",
                    error && error.message ? error.message : error);
            });
            return;
        }
        mbSyncCloudSave(action);
    }

    mbCloudReconnectRetryTimer = window.setTimeout(
        runRetry,
        Math.max(250, Math.min(5000, Number(delayMs) || 900))
    );
    return true;
}

window.addEventListener("online", function () {
    mbScheduleCloudReconnectRetry(400, "network-online");
});
window.addEventListener("pageshow", function (event) {
    if (event && event.persisted) {
        mbScheduleCloudReconnectRetry(350, "bfcache-restore");
    }
});
window.addEventListener("mb:cloud-save-worker-failed", function () {
    if (!document.hidden) mbScheduleCloudReconnectRetry(1200, "service-worker-error");
});
window.addEventListener("mb:slot-changing", function () {
    if (mbCloudReconnectRetryTimer !== null) {
        clearTimeout(mbCloudReconnectRetryTimer);
        mbCloudReconnectRetryTimer = null;
    }
});

async function mbFlushCloudSave() {
    var targetSlot = currentSlot;
    var targetUserId = mbCurrentCloudUserId();
    if (targetSlot >= 0 && targetSlot < MB_SAVE_SLOT_COUNT &&
        mbLoadedSlotOwner === targetSlot && typeof saveAll === 'function') {
        var localSaveSucceeded = false;
        if (window.MBIsPhoneGraphicsMode && window.MBIsPhoneGraphicsMode() &&
            typeof window.MBFlushPendingPhoneSaveNow === "function") {
            localSaveSucceeded = window.MBFlushPendingPhoneSaveNow(true) === true;
        } else {
            localSaveSucceeded = saveAll(true) === true;
        }
        // Never upload an older local snapshot after a failed/paused local flush.
        if (!localSaveSucceeded) {
            console.warn('[MB cloud] Cloud flush cancelled because the latest local save was not committed.');
            return false;
        }
    }
    if (mbCloudSaveTimer) { clearTimeout(mbCloudSaveTimer); mbCloudSaveTimer = null; }
    var waitStarted = Date.now();
    while (mbCloudSyncBusy && Date.now() - waitStarted < 7000) {
        await new Promise(function (resolve) { window.setTimeout(resolve, 100); });
    }
    if (mbCloudSyncBusy) return false;

    // A flush started by the old slot must never resume against the newly
    // selected slot after a tab switch or a background/visibility event.
    if (currentSlot !== targetSlot || mbCurrentCloudUserId() !== targetUserId) return false;
    if (!targetUserId || targetSlot < 0 || targetSlot >= MB_SAVE_SLOT_COUNT) return true;
    if (mbLoadedSlotOwner !== targetSlot) return false;

    await mbSyncCloudSave('auto');
    waitStarted = Date.now();
    while (mbCloudSyncBusy && Date.now() - waitStarted < 7000) {
        await new Promise(function (resolve) { window.setTimeout(resolve, 100); });
    }
    return !mbCloudSyncBusy &&
        currentSlot === targetSlot &&
        mbCurrentCloudUserId() === targetUserId &&
        mbCloudSyncReadyForUser === targetUserId;
}
window.mbFlushCloudSave = mbFlushCloudSave;

// A final local write is independent from authentication and cloud availability.
// It intentionally bypasses the normal boss-combat autosave pause on page exit.
function mbSaveLocalOnExit() {
    var targetSlot = currentSlot;
    if (targetSlot < 0 || targetSlot >= MB_SAVE_SLOT_COUNT ||
        typeof slotData === 'undefined' || !slotData ||
        mbSlotDeleteInProgress ||
        mbCloudRecoveryPendingSlot === targetSlot ||
        !mbIsSlotWriteAllowed(targetSlot)) {
        return false;
    }

    // iOS Safari can emit visibilitychange, pagehide, and beforeunload during
    // one close/reload sequence. Avoid serializing a huge collection repeatedly,
    // but do not skip a save when new state became dirty in between those events.
    var now = Date.now();
    if (mbLastExitLocalSaveSlot === targetSlot &&
        mbLastExitLocalSaveGeneration === mbLoadedSlotGeneration &&
        now - mbLastExitLocalSaveAt < 1200 &&
        window._needSave !== true) {
        return true;
    }

    if (mbPhoneSaveTimer !== null) {
        clearTimeout(mbPhoneSaveTimer);
        mbPhoneSaveTimer = null;
    }

    try {
        var saveResult = saveAll(true, true);
        var saved = saveResult === true;

        // A quota/metadata edge case can report a failed write even though the
        // current slot already contains this exact snapshot. In that case the
        // existing local copy is safe to reload from; never accept an older copy.
        if (!saved) {
            try {
                var storedRaw = localStorage.getItem(getSlotKey(targetSlot));
                var storedSnapshot = storedRaw ? mbParseLocalSlotSave(storedRaw) : null;
                // lastSaveTime is intentionally excluded: the rest of the snapshot
                // must match before an older local copy is accepted as safe.
                saved = !!storedSnapshot &&
                    mbCloudFingerprint(storedSnapshot) === mbCloudFingerprint(slotData);
            } catch (verifyError) {
                console.warn("[MB save] Не удалось проверить текущую локальную копию:", verifyError);
            }
        }

        if (!saved) {
            console.warn('[MB save] Финальное локальное сохранение при выходе не подтвердилось.');
            return false;
        }
        mbLastExitLocalSaveAt = Date.now();
        mbLastExitLocalSaveSlot = targetSlot;
        mbLastExitLocalSaveGeneration = mbLoadedSlotGeneration;
        return true;
    } catch (error) {
        console.error('[MB save] Ошибка финального локального сохранения:', error && error.message ? error.message : error);
        return false;
    }
}
window.MBSaveLocalOnExit = mbSaveLocalOnExit;

// Use multiple lifecycle hooks. All are synchronous and local-first, so the save
// does not depend on the network, account state, or an unfinished timeout.
window.addEventListener('pagehide', mbSaveLocalOnExit);
window.addEventListener('freeze', mbSaveLocalOnExit);

// iOS browsers can show only their own generic beforeunload confirmation.
// Save the active slot synchronously BEFORE triggering that confirmation. If
// the player chooses to stay, the local save is still safe; if they choose to
// reload/leave, pagehide then hands the final cloud snapshot to the Service Worker.
function mbIsIOSBrowserForExitPrompt() {
    var ua = typeof navigator !== 'undefined' ? String(navigator.userAgent || '') : '';
    var platform = typeof navigator !== 'undefined' ? String(navigator.platform || '') : '';
    var touchPoints = typeof navigator !== 'undefined' ? Number(navigator.maxTouchPoints) || 0 : 0;
    return /iPad|iPhone|iPod/i.test(ua) ||
        (platform === 'MacIntel' && touchPoints > 1);
}

function mbHandleIOSPageExitConfirmation(event) {
    if (!mbIsIOSBrowserForExitPrompt() ||
        window.__MBSkipPhoneExitConfirmation === true ||
        mbSlotDeleteInProgress ||
        currentSlot < 0 || currentSlot >= MB_SAVE_SLOT_COUNT ||
        !slotData || !mbIsSlotWriteAllowed(currentSlot)) return;

    // This write is synchronous. The browser cannot start navigation until
    // this handler returns and displays its confirmation UI.
    var localSaved = mbSaveLocalOnExit();
    if (localSaved !== true) {
        console.warn('[MB save] Не удалось подтвердить локальную запись перед перезагрузкой iPhone.');
    }

    if (event && typeof event.preventDefault === 'function') event.preventDefault();
    if (event) event.returnValue = ' ';
}

window.removeEventListener('beforeunload', mbSaveLocalOnExit);
window.addEventListener('beforeunload', mbHandleIOSPageExitConfirmation);

window.MBSkipIOSPageExitConfirmationOnce = function () {
    window.__MBSkipPhoneExitConfirmation = true;
};

/* iPhone-only restart control.
   iOS browsers do not reliably support beforeunload confirmation, so this
   in-game control asks first, commits the local save synchronously, then waits
   for the normal cloud-save pipeline before reloading. */
(function installIOSRestartControl() {
    var isIOSDevice = typeof mbIsIOSBrowserForExitPrompt === "function"
        ? mbIsIOSBrowserForExitPrompt()
        : /iPad|iPhone|iPod/i.test(typeof navigator !== "undefined" ? String(navigator.userAgent || "") : "");
    if (!isIOSDevice) return;

    var restartButton = null;
    var restartOverlay = null;
    var restartStatus = null;
    var restartConfirm = null;
    var restartCancel = null;
    var operationId = 0;
    var cloudSyncFailed = false;
    var busy = false;

    function setRestartStatus(message, isError) {
        if (!restartStatus) return;
        restartStatus.textContent = message;
        restartStatus.style.color = isError ? "#ffb2a8" : "#cbd2e2";
    }

    function canRestartCurrentSlot() {
        return typeof currentSlot === "number" &&
            currentSlot >= 0 && currentSlot < MB_SAVE_SLOT_COUNT &&
            !mbSlotDeleteInProgress &&
            mbCloudRecoveryPendingSlot !== currentSlot &&
            typeof mbIsSlotWriteAllowed === "function" &&
            mbIsSlotWriteAllowed(currentSlot);
    }

    function syncRestartButtonVisibility() {
        if (!restartButton) return;
        var ready = canRestartCurrentSlot();

        // Keep the control in a fixed position even while the slot is loading,
        // being recovered from cloud, or being switched. The dialog explains
        // why restart is temporarily unavailable instead of hiding the button.
        restartButton.style.display = "inline-flex";
        restartButton.disabled = false;
        restartButton.setAttribute("aria-disabled", "false");
        restartButton.title = ready
            ? "Сохранить прогресс и перезапустить игру"
            : "Сохранение ещё загружается или восстанавливается";

        if (restartConfirm && restartOverlay && restartOverlay.style.display === "flex" && !busy) {
            restartConfirm.disabled = !(ready || cloudSyncFailed);
            if (ready && restartConfirm.disabled === false &&
                restartStatus && /загружается|восстанавливается/i.test(restartStatus.textContent || "")) {
                setRestartStatus("Сохранение загружено. Можно перезапустить игру.", false);
            }
        }
    }

    function closeRestartDialog() {
        operationId++;
        busy = false;
        cloudSyncFailed = false;
        if (restartOverlay) restartOverlay.style.display = "none";
        if (restartConfirm) {
            restartConfirm.disabled = false;
            restartConfirm.textContent = "Сохранить и перезапустить";
        }
        if (restartCancel) restartCancel.disabled = false;
    }

    function reloadAfterSave() {
        setRestartStatus("Прогресс сохранён. Перезагружаю игру…", false);
        if (restartConfirm) restartConfirm.disabled = true;
        if (restartCancel) restartCancel.disabled = true;
        window.MBSkipIOSPageExitConfirmationOnce();
        window.setTimeout(function () {
            window.location.reload();
        }, 350);
    }

    async function confirmAndSaveRestart() {
        if (busy) return;

        if (cloudSyncFailed) {
            reloadAfterSave();
            return;
        }

        if (!canRestartCurrentSlot()) {
            setRestartStatus("Активный слот сейчас недоступен. Перезагрузка отменена.", true);
            return;
        }

        busy = true;
        var thisOperation = ++operationId;
        restartConfirm.disabled = true;
        restartCancel.disabled = false;
        setRestartStatus("Сохраняю прогресс на устройстве…", false);

        var localSaved = false;
        try {
            localSaved = mbSaveLocalOnExit() === true;
        } catch (error) {
            console.error("[MB iPhone restart] Ошибка локального сохранения:", error);
        }

        if (thisOperation !== operationId) return;

        if (!localSaved) {
            busy = false;
            restartConfirm.disabled = false;
            setRestartStatus("Локальное сохранение не подтвердилось. Перезагрузка отменена, попробуй ещё раз.", true);
            return;
        }

        setRestartStatus("Локально сохранено. Проверяю облачную синхронизацию…", false);

        var cloudResult = { ok: true };
        if (typeof mbFlushCloudSave === "function") {
            var timeoutHandle = null;
            try {
                cloudResult = await Promise.race([
                    Promise.resolve().then(function () {
                        return mbFlushCloudSave();
                    }).then(function (value) {
                        return { ok: value === true };
                    }).catch(function (error) {
                        console.warn("[MB iPhone restart] Облачная синхронизация не завершилась:", error);
                        return { ok: false, error: true };
                    }),
                    new Promise(function (resolve) {
                        timeoutHandle = window.setTimeout(function () {
                            resolve({ ok: false, timeout: true });
                        }, 15000);
                    })
                ]);
            } finally {
                if (timeoutHandle !== null) window.clearTimeout(timeoutHandle);
            }
        }

        if (thisOperation !== operationId) return;

        if (cloudResult.ok) {
            reloadAfterSave();
            return;
        }

        busy = false;
        cloudSyncFailed = true;
        restartConfirm.disabled = false;
        restartConfirm.textContent = "Перезагрузить всё равно";
        setRestartStatus(
            cloudResult.timeout
                ? "Локальный прогресс сохранён, но облако не ответило за 15 секунд. Можно остаться или перезагрузить с локальной копией."
                : "Локальный прогресс сохранён, но облачная синхронизация не подтвердилась. Можно остаться или перезагрузить с локальной копией.",
            true
        );
    }

    function installControls() {
        if (!document.body || document.getElementById("mbIOSRestartButton")) return;

        var style = document.createElement("style");
        style.id = "mb-ios-restart-style";
        style.textContent = [
            "#mbIOSRestartButton{position:fixed;top:calc(env(safe-area-inset-top,0px) + 8px);left:calc(env(safe-area-inset-left,0px) + 10px);right:auto;z-index:70000;display:none;align-items:center;gap:6px;padding:8px 11px;border:1px solid rgba(255,255,255,.2);border-radius:999px;background:rgba(18,20,34,.92);color:#fff;font:700 12px/1.1 Arial,sans-serif;box-shadow:0 3px 14px rgba(0,0,0,.35);-webkit-tap-highlight-color:transparent;touch-action:manipulation;}",
            "#mbIOSRestartButton:active{transform:scale(.97);}",
            "#mbIOSRestartOverlay{position:fixed;inset:0;z-index:999990;display:none;align-items:center;justify-content:center;padding:calc(env(safe-area-inset-top,0px) + 18px) calc(env(safe-area-inset-right,0px) + 16px) calc(env(safe-area-inset-bottom,0px) + 18px) calc(env(safe-area-inset-left,0px) + 16px);background:rgba(3,5,14,.82);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);font-family:Arial,sans-serif;color:#f5f6fb;}",
            "#mbIOSRestartOverlay .mb-ios-restart-card{width:min(420px,100%);padding:21px;border:1px solid rgba(255,255,255,.14);border-radius:18px;background:linear-gradient(155deg,#20243a,#111321);box-shadow:0 18px 55px rgba(0,0,0,.55);}",
            "#mbIOSRestartOverlay h2{margin:0 0 10px;font-size:20px;line-height:1.25;color:#fff;}",
            "#mbIOSRestartOverlay p{margin:0 0 15px;font-size:13px;line-height:1.5;color:#cbd2e2;}",
            "#mbIOSRestartOverlay .mb-ios-restart-status{min-height:18px;margin:0 0 15px;font-size:12px;line-height:1.45;}",
            "#mbIOSRestartOverlay .mb-ios-restart-actions{display:grid;grid-template-columns:1fr 1.35fr;gap:9px;}",
            "#mbIOSRestartOverlay button{min-height:43px;padding:10px 9px;border:0;border-radius:11px;font:700 13px Arial,sans-serif;touch-action:manipulation;}",
            "#mbIOSRestartOverlay button:disabled{opacity:.55;}",
            "#mbIOSRestartCancel{background:#34394c;color:#fff;}",
            "#mbIOSRestartConfirm{background:#f5b52e;color:#171717;}"
        ].join("\n");
        document.head.appendChild(style);

        restartButton = document.createElement("button");
        restartButton.id = "mbIOSRestartButton";
        restartButton.type = "button";
        restartButton.setAttribute("aria-label", "Сохранить прогресс и перезапустить игру");
        restartButton.innerHTML = "<span aria-hidden='true'>↻</span><span>Перезапуск</span>";
        document.body.appendChild(restartButton);

        restartOverlay = document.createElement("div");
        restartOverlay.id = "mbIOSRestartOverlay";
        restartOverlay.setAttribute("role", "dialog");
        restartOverlay.setAttribute("aria-modal", "true");
        restartOverlay.setAttribute("aria-labelledby", "mbIOSRestartTitle");
        restartOverlay.innerHTML =
            "<div class='mb-ios-restart-card'>" +
                "<h2 id='mbIOSRestartTitle'>Сохранить и перезапустить?</h2>" +
                "<p>Игра сначала сохранит прогресс на этом устройстве, затем проверит облачную синхронизацию и перезагрузит страницу.</p>" +
                "<p class='mb-ios-restart-status' id='mbIOSRestartStatus' role='status' aria-live='polite'>После подтверждения текущий прогресс будет записан.</p>" +
                "<div class='mb-ios-restart-actions'>" +
                    "<button type='button' id='mbIOSRestartCancel'>Отмена</button>" +
                    "<button type='button' id='mbIOSRestartConfirm'>Сохранить и перезапустить</button>" +
                "</div>" +
            "</div>";
        document.body.appendChild(restartOverlay);

        restartStatus = document.getElementById("mbIOSRestartStatus");
        restartConfirm = document.getElementById("mbIOSRestartConfirm");
        restartCancel = document.getElementById("mbIOSRestartCancel");

        restartButton.addEventListener("click", function () {
            cloudSyncFailed = false;
            restartConfirm.textContent = "Сохранить и перезапустить";
            restartConfirm.disabled = !canRestartCurrentSlot();
            restartCancel.disabled = false;
            restartOverlay.style.display = "flex";

            if (canRestartCurrentSlot()) {
                setRestartStatus("После подтверждения текущий прогресс будет записан.", false);
            } else {
                setRestartStatus(
                    "Активное сохранение ещё загружается или восстанавливается. Кнопка останется здесь, перезапуск станет доступен после завершения загрузки.",
                    true
                );
            }
            syncRestartButtonVisibility();
        });

        restartConfirm.addEventListener("click", confirmAndSaveRestart);
        restartCancel.addEventListener("click", closeRestartDialog);
        restartOverlay.addEventListener("click", function (event) {
            if (event.target === restartOverlay && !busy) closeRestartDialog();
        });
        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape" && restartOverlay.style.display === "flex" && !busy) {
                closeRestartDialog();
            }
        });

        window.addEventListener("mb:slot-ready", syncRestartButtonVisibility);
        window.addEventListener("mb:slot-changing", function () {
            if (restartOverlay) closeRestartDialog();
            syncRestartButtonVisibility();
        });
        window.addEventListener("pageshow", syncRestartButtonVisibility);
        window.addEventListener("focus", syncRestartButtonVisibility);
        document.addEventListener("visibilitychange", syncRestartButtonVisibility);
        // Some iOS browsers restore a frozen tab without delivering the same
        // slot-ready sequence as a normal page load. Recheck the state cheaply.
        window.setInterval(syncRestartButtonVisibility, 1000);
        syncRestartButtonVisibility();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", installControls, { once: true });
    } else {
        installControls();
    }
})();


// Prepare one final, account-matched local snapshot for the Service Worker.
// It is uploaded by a single server transaction when the page is actually closed.
window.MBIsCloudSyncBusy = function () { return mbCloudSyncBusy; };

window.MBBuildCloudExitSnapshot = function (localSaveAlreadyCompleted) {
    var targetSlot = currentSlot;
    var userId = mbCurrentCloudUserId();
    if (!userId ||
        targetSlot < 0 || targetSlot >= MB_SAVE_SLOT_COUNT ||
        mbLoadedSlotOwner !== targetSlot || mbSlotDeleteInProgress ||
        mbCloudRecoveryPendingSlot === targetSlot ||
        !mbIsSlotWriteAllowed(targetSlot)) return null;

    var marker = mbReadCloudMarker(targetSlot);
    // The final-save RPC now reads the latest server revision under its account
    // lock. A missing local marker must not suppress a valid save from this
    // authenticated session, but a marker belonging to another user still blocks it.
    if (marker && marker.userId !== userId) return null;

    try {
        if (localSaveAlreadyCompleted !== true && typeof saveAll === 'function') {
            // The final snapshot must include current state even during boss combat.
            if (saveAll(true, true) !== true) return null;
        }
    } catch (error) {
        console.warn('[MB cloud] Could not prepare lifecycle snapshot:', error && error.message ? error.message : error);
        return null;
    }

    if (window._needSave) return null;
    var saveData = mbReadCurrentLocalSave(targetSlot);
    if (!mbValidateCloudSave(saveData)) return null;
    var fingerprint = mbCloudFingerprint(saveData);
    return {
        saveData: saveData,
        slotIndex: targetSlot,
        fingerprint: fingerprint,
        hasChanges: !marker || fingerprint !== marker.fingerprint,
        // The exit RPC reads the latest server revision under its account lock.
        expectedUpdatedAt: marker && typeof marker.updatedAt === "string" && marker.updatedAt
            ? marker.updatedAt
            : null
    };
};

document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'hidden') {
        mbScheduleCloudReconnectRetry(500, "page-visible");
        return;
    }
    // The localStorage write is synchronous and always happens before cloud work.
    var localSaved = mbSaveLocalOnExit();
    var backgroundSaveHandedOff = false;
    if (typeof window.MBSendBackgroundCloudSave === 'function') {
        // The Service Worker owns the request lifetime; Safari may freeze this page
        // immediately after visibility becomes hidden.
        backgroundSaveHandedOff = window.MBSendBackgroundCloudSave(localSaved === true) === true;
    }
    if (!backgroundSaveHandedOff && typeof mbFlushCloudSave === 'function') {
        // Keep the normal sync as a fallback if the authenticated worker handoff
        // was unavailable (for example during the first account initialization).
        mbFlushCloudSave().catch(function (error) {
            console.warn('[MB cloud] Background sync fallback failed:', error && error.message ? error.message : error);
        });
    }
});
function mbRestoreLatestLocalRecoveryBackup() {
    if (currentSlot < 0 || currentSlot >= MB_SAVE_SLOT_COUNT) {
        mbCloudStatus('Сначала выбери слот сохранения.', 'warning');
        return;
    }
    var key = getSlotKey(currentSlot) + '_recovery_backups_v1';
    var backups;
    try { backups = JSON.parse(localStorage.getItem(key) || '[]'); } catch (_error) { backups = []; }
    if (!Array.isArray(backups)) backups = [];
    backups = backups.filter(function (entry) { return entry && mbValidateCloudSave(entry.data); });
    if (!backups.length) {
        mbCloudStatus('Резервных локальных копий пока нет. Они создаются перед загрузкой облачного сохранения.', 'warning');
        return;
    }
    var backup = backups[0];
    var dateLabel = backup.savedAt ? new Date(backup.savedAt).toLocaleString() : 'без даты';
    var cardCount = Array.isArray(backup.data.myCards) ? backup.data.myCards.length : 0;
    if (!window.confirm('Восстановить локальную копию от ' + dateLabel + ' со ' + cardCount + ' записями карт?\\n\\nТекущее локальное сохранение сначала тоже будет сохранено. Облако не будет изменяться автоматически.')) {
        mbCloudStatus('Восстановление отменено. Сохранение не изменено.', 'info');
        return;
    }
    var currentSave = mbReadCurrentLocalSave(currentSlot);
    if (currentSave) mbSaveLocalRecoveryBackup(currentSlot, currentSave, 'before-manual-restore');
    var copy = JSON.parse(JSON.stringify(backup.data));
    mbWriteLocalSlotSaveText(currentSlot, JSON.stringify(copy));
    var meta = loadSlotMeta(currentSlot);
    meta.exists = true;
    meta.nickname = copy.nickname || meta.nickname || ('Слот ' + (currentSlot + 1));
    saveSlotMeta(currentSlot, meta);
    localStorage.setItem('cgV20_lastSlot', String(currentSlot));
    localStorage.removeItem(mbCloudMarkerKey(currentSlot));
    mbCloudSyncReadyForUser = null;
    mbCloudStatus('Локальная копия восстановлена. После перезапуска сравни её с облаком.', 'success');
    // The player has already confirmed this in-game recovery/reload action.
    window.MBSkipIOSPageExitConfirmationOnce();
    window.setTimeout(function () { window.location.reload(); }, 250);
}

window.addEventListener('mb:auth-changed', function (event) {
    var detail = event && event.detail ? event.detail : {};
    var userId = detail.userId || null;
    if (!userId) {
        mbCloudSyncReadyForUser = null;
        if (mbCloudReconnectRetryTimer !== null) {
            clearTimeout(mbCloudReconnectRetryTimer);
            mbCloudReconnectRetryTimer = null;
        }
        if (mbCloudSaveTimer) { clearTimeout(mbCloudSaveTimer); mbCloudSaveTimer = null; }
        mbCloudStatus('Войди в аккаунт Multiverse Battle, чтобы подключить облачное сохранение.', 'info');
        return;
    }
    mbCloudSyncReadyForUser = null;
    if (currentSlot >= 0) mbSyncCloudSave(mbCloudRecoveryPendingSlot === currentSlot ? 'download' : 'auto');
    else mbCloudStatus('Аккаунт подключён. Выбери сохранение игры, чтобы включить облако.', 'info');
});
window.addEventListener('mb:slot-ready', function () {
    var userId = mbCurrentCloudUserId();
    if (userId) mbSyncCloudSave(mbCloudRecoveryPendingSlot === currentSlot ? 'download' : 'auto');
});
window.addEventListener('mb:cloud-save-action', function (event) {
    var action = event && event.detail ? event.detail.action : 'auto';
    if (action === 'restore-backup') {
        mbRestoreLatestLocalRecoveryBackup();
        return;
    }
    mbSyncCloudSave(action === 'download' || action === 'upload' ? action : 'auto');
});

function selectSlot(slot) {
    slot = Number(slot);
    if (!Number.isInteger(slot) || slot < 0 || slot >= MB_SAVE_SLOT_COUNT) return;
    if (currentSlot !== slot) {
        if (currentSlot >= 0 && window.MBIsPhoneGraphicsMode && window.MBIsPhoneGraphicsMode() &&
            typeof window.MBFlushPendingPhoneSaveNow === "function") {
            window.MBFlushPendingPhoneSaveNow(true);
        }
        window.dispatchEvent(new CustomEvent('mb:slot-changing', { detail: { from: currentSlot, to: slot } }));
    }
    currentSlot = slot;
    mbCaptureLoadedSlotGeneration(slot);
    let saved = loadGameFromSlot(slot);
    let meta = loadSlotMeta(slot);
    let needsRecovery = !saved && mbSlotNeedsCloudRecovery(slot, meta);
    if (needsRecovery) {
        mbCloudRecoveryPendingSlot = slot;
        initNewGame();
        slotData.nickname = meta.nickname || ('Слот ' + (slot + 1));
        window.setTimeout(function () {
            mbCloudStatus('Сохранение слота ' + (slot + 1) + ' отсутствует локально. Автосохранение заблокировано до восстановления.', 'warning');
            window.alert('В слоте ' + (slot + 1) + ' не найдено исходное сохранение. Я не буду заменять его новой игрой. Открой вкладку «Онлайн» и войди в аккаунт, привязанный к этому слоту: игра попробует восстановить облачный прогресс автоматически.');
        }, 50);
    } else {
        mbCloudRecoveryPendingSlot = null;
        if (!saved && slot === 0) {
            let oldData = localStorage.getItem("cgV20") || localStorage.getItem("cgV19") || localStorage.getItem("cgV18");
            if (oldData) {
                try {
                    let d = JSON.parse(oldData);
                    if (d.myCards && d.myCards.length > 0 && confirm("Найдено старое сохранение! Перенести в Слот 1?")) {
                        loadGameData(d);
                        slotData.nickname = meta.nickname || "Игрок";
                        mbLoadedSlotOwner = slot;
                        saveGameToSlot(slot);
                        finishSlotLoad(slot);
                        return;
                    }
                } catch (e) {}
            }
        }
        if (saved) loadGameData(saved);
        else { initNewGame(); slotData.nickname = meta.nickname; }
        slotData.nickname = slotData.nickname || meta.nickname;
        mbLoadedSlotOwner = slot;
        saveGameToSlot(slot);
    }
    if (needsRecovery) mbLoadedSlotOwner = slot;
    finishSlotLoad(slot);
}

function finishSlotLoad(slot) {
    if (slot !== currentSlot || mbLoadedSlotOwner !== slot) {
        console.error("[MB slot] Загрузка интерфейса отменена: данные относятся к другому слоту.");
        return false;
    }
    let slotScreen = document.getElementById("slotSelectScreen");
    let gameScreen = document.getElementById("gameScreen");
    if (slotScreen) slotScreen.style.display = "none";
    if (gameScreen) gameScreen.style.display = "block";
    
    let el;
    el = document.getElementById("nicknameDisplay"); if (el) el.innerText = slotData.nickname || loadSlotMeta(slot).nickname;
    localStorage.setItem("cgV20_lastSlot", slot);
    window.setTimeout(function () {
        if (window.MBClans && typeof window.MBClans.syncCardInventory === "function") {
            window.MBClans.syncCardInventory().catch(function (error) {
                console.warn("[MB online] Не удалось проверить доставку карт клана:", error);
            });
        }
    }, 1200);
    team = Array.isArray(team) ? team.filter(function(i) { return Number.isInteger(i) && i >= 0 && i < myCards.length && myCards[i]; }).slice(0, 6) : [];
    afkTeam = Array.isArray(afkTeam) ? afkTeam.filter(function(i) { return Number.isInteger(i) && i >= 0 && i < myCards.length && myCards[i]; }).slice(0, 6) : [];
    try { normalizeMainCard(); } catch (error) {
        console.error("[MB startup] Не удалось нормализовать основной отряд:", error);
        team = [];
        afkTeam = [];
        mainCardIndex = -1;
    }
    if (!shopRefreshTime || (Date.now() - shopRefreshTime) > 3600000) {
        try { refreshShop(); } catch (error) { console.error("[MB startup] refreshShop:", error); }
    } else {
        try { renderShop(); } catch (error) { console.error("[MB startup] renderShop:", error); }
    }
    try { loadArenaSettings(); } catch (error) { console.error("[MB startup] loadArenaSettings:", error); }
    try { generateEnemy(); } catch (error) { console.error("[MB startup] generateEnemy:", error); }
    try { saveAll(); } catch (error) { console.error("[MB startup] saveAll:", error); }
    try { processOfflineProgress(); } catch (error) { console.error("[MB startup] processOfflineProgress:", error); }
    if (!challenges.length || !challenges.every(function (challenge) { return challenge && challenge.questVersion === MB_CHALLENGE_VERSION; }) ||
        Date.now() - (lastChallengeReset || 0) >= MB_CHALLENGE_INTERVAL_MS) genChallenges();
    // Keep essential HUD elements independent from optional collection/card renderers.
    try { updateClaimTimer(); } catch (error) { console.error("[MB startup] initial claim timer:", error); }
    try { renderMyCards(); } catch (error) { console.error("[MB startup] renderMyCards:", error); }
    try { renderTeam(); } catch (error) {
        console.error("[MB startup] renderTeam:", error);
        window.teamDamage = 0;
        window.teamHpBonus = 0;
    }
    try { renderAfkTeam(); } catch (error) { console.error("[MB startup] renderAfkTeam:", error); }
    try { renderEnemy(); } catch (error) { console.error("[MB startup] renderEnemy:", error); }
    [
        ["renderPoints", renderPoints],
        ["renderShop", renderShop],
        ["renderUpgrades", renderUpgrades],
        ["renderActiveBuffs", renderActiveBuffs],
        ["renderDefeatHistory", renderDefeatHistory],
        ["renderFreeSpins", renderFreeSpins],
        ["renderAchievements", renderAchievements],
        ["renderChallenges", renderChallenges],
        ["renderBook", renderBook],
        ["renderCheckpoints", renderCheckpoints],
        ["renderRebirthInfo", renderRebirthInfo],
        ["renderRebirthStats", renderRebirthStats],
        ["renderEvoTab", renderEvoTab],
        ["renderGlobalStats", renderGlobalStats],
        ["renderModerControls", renderModerControls],
        ["renderSettings", renderSettings],
        ["renderSlotsInGame", renderSlotsInGame],
        ["renderDailyRewards", renderDailyRewards],
        ["renderPass", renderPass]
    ].forEach(function(step) {
        try { if (typeof step[1] === "function") step[1](); }
        catch (error) { console.error("[MB startup] " + step[0] + ":", error); }
    });
    try { if (typeof renderGachaTab === "function") renderGachaTab(); } catch (error) { console.error("[MB startup] renderGachaTab:", error); }
    try { if (typeof renderPowerPoints === "function") renderPowerPoints(); } catch (error) { console.error("[MB startup] renderPowerPoints:", error); }
    try { if (typeof renderInventory === "function") renderInventory(); } catch (error) { console.error("[MB startup] renderInventory:", error); }
    try { if (typeof renderTeamPresets === "function") renderTeamPresets(); } catch (error) { console.error("[MB startup] renderTeamPresets:", error); }
    try { updateLevelDisplay(); } catch (error) { console.error("[MB startup] updateLevelDisplay:", error); }
    try { updateFatigue(); } catch (error) { console.error("[MB startup] updateFatigue:", error); }
    try { updateRestBtn(); } catch (error) { console.error("[MB startup] updateRestBtn:", error); }
    try { setMode(mode); } catch (error) { console.error("[MB startup] setMode:", error); }
    try { updateClaimTimer(); } catch (error) { console.error("[MB startup] final claim timer:", error); }
    try { updatePlayerStats(); } catch (error) {
        console.error("[MB startup] final player stats:", error);
        mbShowSafePlayerStatsFallback();
    }
    try { updateStatusDisplay(); } catch (error) { console.error("[MB startup] updateStatusDisplay:", error); }
    el = document.getElementById("waveNumber"); if (el) el.innerText = wave;
    el = document.getElementById("afkWave"); if (el) el.innerText = wave;
    el = document.getElementById("playerHp"); if (el) el.innerText = Math.floor(playerHp);
    el = document.getElementById("playerDamage"); if (el) el.innerText = window.playerFinalDamage || 0;
    el = document.getElementById("playerMaxHp"); if (el) el.innerText = window.playerMaxHp || 100;
    el = document.getElementById("clicksToCounter"); if (el) el.innerText = Math.max(1, 3 + enemyStatuses.freezeStacks + enemyStatuses.blindStacks);
    el = document.getElementById("rewardPreview"); if (el && currentEnemy) { el.innerText = currentEnemy.isBoss ? Math.floor(wave / 2 * getStarMult()) : Math.floor(wave / 3 * getStarMult()); }
    startMainMusic();
    if (afkActive && afkTeam.length > 0) {
        afkActive = false;
        startAfk();
    } else if (afkActive && afkTeam.length === 0) {
        afkActive = false;
    }
    setTimeout(hideFreeSpinsUI, 100);
    window.dispatchEvent(new CustomEvent('mb:slot-ready'));
}

function hideFreeSpinsUI() {
    let freeSpinsBlock = document.querySelector('.free-spins');
    if (freeSpinsBlock) freeSpinsBlock.style.display = 'none';
    let useFreeSpinBtn = document.getElementById('useFreeSpinBtn');
    if (useFreeSpinBtn) useFreeSpinBtn.style.display = 'none';
}

// ========== НАСТРОЙКИ АРЕНЫ ==========
function loadArenaSettings() {
    let saved = localStorage.getItem("arenaSettings");
    if (saved) {
        try {
            let s = JSON.parse(saved);
            arenaSettings.volume = s.volume ?? 0.20;
            var savedMusicVolume = Number(s.musicVolume);
            var savedSoundVolume = Number(s.soundVolume);
            arenaSettings.musicVolume = Number.isFinite(savedMusicVolume) ? Math.max(0, Math.min(1, savedMusicVolume)) : 0.20;
            arenaSettings.musicDisabled = s.musicDisabled === true;
            arenaSettings.soundVolume = Number.isFinite(savedSoundVolume) ? Math.max(0, Math.min(1, savedSoundVolume)) : 1.0;
            arenaSettings.effectsOpacity = s.effectsOpacity ?? 1.0;
            arenaSettings.graphics = (s.graphics === "phone" || s.graphics === "pc") ? s.graphics : arenaSettings.graphics;
            arenaSettings.phoneGraphicsQuality = ["low", "medium", "high"].indexOf(s.phoneGraphicsQuality) !== -1 ? s.phoneGraphicsQuality : "high";
            arenaSettings.autoSuper = s.autoSuper ?? false;
            arenaSettings.autoSkipDefeatedBosses = s.autoSkipDefeatedBosses ?? false;
            arenaSettings.hideClickTexts = s.hideClickTexts === true;
            arenaSettings.fpsLimit = [30, 60].indexOf(Number(s.fpsLimit)) !== -1 ? Number(s.fpsLimit) : 60;
            arenaSettings.showFPS = s.showFPS === true;
            arenaSettings.mobileSuper = s.mobileSuper ?? "button";
            arenaSettings.arenaControl = s.arenaControl ?? "auto";
            arenaSettings.mobileControlStyle = s.mobileControlStyle ?? "dpad8";
            arenaSettings.mobileControlPosition = s.mobileControlPosition ?? "left";
            arenaSettings.joystickSize = s.joystickSize ?? 100;
            arenaSettings.joystickOpacity = s.joystickOpacity ?? 60;
            arenaSettings.joystickPositionX = Math.max(8, Math.min(92, Number(s.joystickPositionX ?? 24)));
            arenaSettings.joystickPositionY = Math.max(8, Math.min(92, Number(s.joystickPositionY ?? 80)));
            arenaSettings.joystickOutsideBattleArea = s.joystickOutsideBattleArea === true;
            if (arenaSettings.joystickOutsideBattleArea) {
                arenaSettings.mobileControlStyle = "analog";
                arenaSettings.joystickFixedPosition = true;
            }
            arenaSettings.joystickScreenPositionX = Math.max(0, Math.min(100, Number(s.joystickScreenPositionX ?? 14)));
            arenaSettings.joystickScreenPositionY = Math.max(0, Math.min(100, Number(s.joystickScreenPositionY ?? 80)));
            arenaSettings.joystickSize = Math.max(20, Math.min(160, Number(arenaSettings.joystickSize) || 100));
            arenaSettings.joystickFixedPosition = arenaSettings.joystickOutsideBattleArea || s.joystickFixedPosition !== false;
            arenaSettings.joystickLayouts = Array.isArray(s.joystickLayouts) ? s.joystickLayouts.slice(0, 3) : [null, null, null];
            while (arenaSettings.joystickLayouts.length < 3) arenaSettings.joystickLayouts.push(null);
            arenaSettings.activeJoystickLayout = Math.max(0, Math.min(2, Number(s.activeJoystickLayout) || 0));
        } catch(e) {}
    }
    applyArenaSettings();
}

function saveArenaSettings() { localStorage.setItem("arenaSettings", JSON.stringify(arenaSettings)); }


function refreshJoystickSettingsPreview() {
    var preview = document.getElementById("joystickSelectedPreview");
    if (!preview) return;
    var title = document.getElementById("joystickSelectedPreviewTitle");
    var note = document.getElementById("joystickSelectedPreviewNote");
    var style = arenaSettings && ["dpad8", "dpad4", "arcade", "analog"].indexOf(arenaSettings.mobileControlStyle) !== -1
        ? arenaSettings.mobileControlStyle : "dpad8";
    var size = Math.max(20, Math.min(160, Number(arenaSettings && arenaSettings.joystickSize) || 100));
    var opacity = Math.max(20, Math.min(100, Number(arenaSettings && arenaSettings.joystickOpacity) || 60));
    var names = {
        dpad8: "Кнопочный джойстик · 8 направлений",
        dpad4: "Крест · 4 направления",
        arcade: "Аркадные кнопки",
        analog: "Аналоговый джойстик"
    };
    preview.className = "mbjsp-control mbjsp-" + style;
    preview.style.transform = "scale(" + (size / 100) + ")";
    preview.style.opacity = String(opacity / 100);
    preview.setAttribute("data-control-style", style);
    if (style === "analog") {
        preview.innerHTML =
            '<div class="mbjsp-analog-base">' +
                '<span class="mbjsp-analog-arrow mbjsp-up">▲</span>' +
                '<span class="mbjsp-analog-arrow mbjsp-down">▼</span>' +
                '<span class="mbjsp-analog-arrow mbjsp-left">◀</span>' +
                '<span class="mbjsp-analog-arrow mbjsp-right">▶</span>' +
                '<div class="mbjsp-analog-knob"></div>' +
            '</div>';
    } else {
        preview.innerHTML =
            '<div class="mbjsp-label">УДЕРЖИВАЙ ДЛЯ ДВИЖЕНИЯ</div>' +
            '<div class="mbjsp-grid">' +
                '<span class="mbjsp-btn mbjsp-diagonal">↖</span><span class="mbjsp-btn" data-dir="up">▲</span><span class="mbjsp-btn mbjsp-diagonal">↗</span>' +
                '<span class="mbjsp-btn" data-dir="left">◀</span><span class="mbjsp-center">✦</span><span class="mbjsp-btn" data-dir="right">▶</span>' +
                '<span class="mbjsp-btn mbjsp-diagonal">↙</span><span class="mbjsp-btn" data-dir="down">▼</span><span class="mbjsp-btn mbjsp-diagonal">↘</span>' +
            '</div>';
    }
    var stage = preview.parentElement;
    if (stage) stage.style.height = Math.max(84, (style === "analog" ? 160 : 166) * size / 100 + 18) + "px";
    if (title) title.textContent = "Предпросмотр: " + names[style];
    if (note) {
        if (style === "analog") {
            var behavior = arenaSettings.joystickFixedPosition === false ? "Плавающий" : "Фиксированный";
            note.textContent = behavior + (arenaSettings.joystickOutsideBattleArea ? " · размещение по всему экрану" : " · размещение в боевом поле");
        } else {
            note.textContent = "Показан выбранный вариант мобильного управления";
        }
    }
}
window.refreshJoystickSettingsPreview = refreshJoystickSettingsPreview;

function applyArenaSettings() {
    if (typeof document !== "undefined" && document.body) {
        document.body.classList.toggle("phone-graphics", arenaSettings.graphics === "phone");
        document.body.classList.toggle("phone-graphics-low", arenaSettings.graphics === "phone" && arenaSettings.phoneGraphicsQuality === "low");
        document.body.classList.toggle("phone-graphics-medium", arenaSettings.graphics === "phone" && arenaSettings.phoneGraphicsQuality === "medium");
    }
    let graphicsSelect = document.getElementById("graphicsQualitySelect");
    if (graphicsSelect) graphicsSelect.value = arenaSettings.graphics || "pc";
    let phoneQualitySelect = document.getElementById("phoneGraphicsQualitySelect");
    let phoneQualityRow = document.getElementById("phoneGraphicsQualityRow");
    if (phoneQualitySelect) phoneQualitySelect.value = arenaSettings.phoneGraphicsQuality || "high";
    if (phoneQualityRow) phoneQualityRow.style.display = arenaSettings.graphics === "phone" ? "flex" : "none";
    let fpsLimitSelect = document.getElementById("fpsLimitSelect");
    if (typeof window.MBSetFPSLimit === "function") {
        arenaSettings.fpsLimit = window.MBSetFPSLimit(arenaSettings.fpsLimit || 60);
    }
    if (fpsLimitSelect) fpsLimitSelect.value = String(arenaSettings.fpsLimit || 60);
    let showFPSCheckbox = document.getElementById("showFPSCheckbox");
    if (showFPSCheckbox) showFPSCheckbox.checked = !!arenaSettings.showFPS;
    if (typeof window.MBSetFPSCounterVisible === "function") window.MBSetFPSCounterVisible(!!arenaSettings.showFPS);
    let musicDisabledCheck = document.getElementById("disableGameMusicCheckbox");
    if (musicDisabledCheck) musicDisabledCheck.checked = !!arenaSettings.musicDisabled;
    musicEnabled = !arenaSettings.musicDisabled;
    window.__mbMusicDisabled = !!arenaSettings.musicDisabled;
    window.__mbChaseMusicMuted = !!arenaSettings.musicDisabled;
    if (typeof window.MBSetMusicDisabled === "function") {
        window.MBSetMusicDisabled(!!arenaSettings.musicDisabled);
    }
    let musicSlider = document.getElementById("musicVolumeSlider");
    let musicValue = document.getElementById("musicVolumeValue");
    if (musicSlider) musicSlider.value = Math.floor(arenaSettings.musicVolume * 100);
    if (musicValue) musicValue.innerText = Math.floor(arenaSettings.musicVolume * 100) + "%";
    let soundSlider = document.getElementById("soundVolumeSlider");
    let soundValue = document.getElementById("soundVolumeValue");
    if (soundSlider) soundSlider.value = Math.floor(arenaSettings.soundVolume * 100);
    if (soundValue) soundValue.innerText = Math.floor(arenaSettings.soundVolume * 100) + "%";
    if (typeof window.MBSetAudioVolumes === "function") {
        window.MBSetAudioVolumes(arenaSettings.musicVolume, arenaSettings.soundVolume);
    }
    let volSlider = document.getElementById("arenaVolumeSlider");
    let volValue = document.getElementById("arenaVolumeValue");
    if (volSlider) volSlider.value = Math.floor(arenaSettings.volume * 100);
    if (volValue) volValue.innerText = Math.floor(arenaSettings.volume * 100) + "%";
    let effSlider = document.getElementById("arenaEffectsSlider");
    let effValue = document.getElementById("arenaEffectsValue");
    if (effSlider) effSlider.value = Math.floor(arenaSettings.effectsOpacity * 100);
    if (effValue) effValue.innerText = Math.floor(arenaSettings.effectsOpacity * 100) + "%";
    let autoCheck = document.getElementById("autoSuperCheckbox");
    if (autoCheck) autoCheck.checked = arenaSettings.autoSuper;
    let autoSkipCheck = document.getElementById("autoSkipDefeatedBossesCheckbox");
    if (autoSkipCheck) autoSkipCheck.checked = !!arenaSettings.autoSkipDefeatedBosses;
    let hideClickTextsCheck = document.getElementById("hideClickTextsCheckbox");
    if (hideClickTextsCheck) hideClickTextsCheck.checked = !!arenaSettings.hideClickTexts;
    let mobileSelect = document.getElementById("mobileSuperSelect");
    if (mobileSelect) mobileSelect.value = arenaSettings.mobileSuper;
    
    let controlSelect = document.getElementById("arenaControlSelect");
    if (controlSelect) controlSelect.value = arenaSettings.arenaControl;
    let sizeSlider = document.getElementById("joystickSizeSlider");
    let sizeValue = document.getElementById("joystickSizeValue");
    if (sizeSlider) sizeSlider.value = arenaSettings.joystickSize;
    if (sizeValue) sizeValue.innerText = arenaSettings.joystickSize + "%";
    let opSlider = document.getElementById("joystickOpacitySlider");
    let opValue = document.getElementById("joystickOpacityValue");
    if (opSlider) opSlider.value = arenaSettings.joystickOpacity;
    if (opValue) opValue.innerText = arenaSettings.joystickOpacity + "%";
    let layoutSelect = document.getElementById("mobileControlStyleSelect");
    if (layoutSelect) layoutSelect.value = arenaSettings.mobileControlStyle || "dpad8";
    let joystickBehaviorSelect = document.getElementById("joystickBehaviorSelect");
    if (joystickBehaviorSelect) joystickBehaviorSelect.value = arenaSettings.joystickFixedPosition === false ? "floating" : "fixed";
    let joystickBehaviorRow = document.getElementById("joystickBehaviorRow");
    if (joystickBehaviorRow) joystickBehaviorRow.style.display = arenaSettings.mobileControlStyle === "analog" ? "flex" : "none";
    let joystickOutsideRow = document.getElementById("joystickOutsideArenaRow");
    if (joystickOutsideRow) joystickOutsideRow.style.display = "flex";
    let joystickOutsideCheck = document.getElementById("joystickOutsideArenaCheckbox");
    if (joystickOutsideCheck) joystickOutsideCheck.checked = !!arenaSettings.joystickOutsideBattleArea;
    let joystickScreenXRow = document.getElementById("joystickScreenPositionXRow");
    let joystickScreenYRow = document.getElementById("joystickScreenPositionYRow");
    if (joystickScreenXRow) joystickScreenXRow.style.display = arenaSettings.joystickOutsideBattleArea ? "flex" : "none";
    if (joystickScreenYRow) joystickScreenYRow.style.display = arenaSettings.joystickOutsideBattleArea ? "flex" : "none";
    let joystickScreenXSlider = document.getElementById("joystickScreenPositionXSlider");
    let joystickScreenXValue = document.getElementById("joystickScreenPositionXValue");
    let joystickScreenYSlider = document.getElementById("joystickScreenPositionYSlider");
    let joystickScreenYValue = document.getElementById("joystickScreenPositionYValue");
    if (joystickScreenXSlider) joystickScreenXSlider.value = arenaSettings.joystickScreenPositionX;
    if (joystickScreenXValue) joystickScreenXValue.innerText = Math.round(arenaSettings.joystickScreenPositionX) + "%";
    if (joystickScreenYSlider) joystickScreenYSlider.value = arenaSettings.joystickScreenPositionY;
    if (joystickScreenYValue) joystickScreenYValue.innerText = Math.round(arenaSettings.joystickScreenPositionY) + "%";
    let positionSelect = document.getElementById("mobileControlPositionSelect");
    if (positionSelect) positionSelect.value = arenaSettings.mobileControlPosition || "left";
    let reducedEffectsCheck = document.getElementById("reducedBossEffectsCheckbox");
    if (reducedEffectsCheck) { try { reducedEffectsCheck.checked = localStorage.getItem(MB_REDUCED_BOSS_EFFECTS_KEY) === "1"; } catch (e) { reducedEffectsCheck.checked = false; } }

    if (typeof window.refreshJoystickSettings === 'function') window.refreshJoystickSettings();
    if (typeof window.refreshMobileBattleControlsSettings === 'function') window.refreshMobileBattleControlsSettings();
    refreshJoystickSettingsPreview();
}

function changeFPSLimit(val) {
    var limit = Number(val);
    limit = [30, 60].indexOf(limit) !== -1 ? limit : 60;
    arenaSettings.fpsLimit = typeof window.MBSetFPSLimit === "function"
        ? window.MBSetFPSLimit(limit)
        : limit;
    var fpsLimitSelect = document.getElementById("fpsLimitSelect");
    if (fpsLimitSelect) fpsLimitSelect.value = String(arenaSettings.fpsLimit);
    saveArenaSettings();
    if (typeof showFloatingText === "function") {
        showFloatingText("Ограничение FPS: " + arenaSettings.fpsLimit, "#73dcff");
    }
}
window.changeFPSLimit = changeFPSLimit;

function toggleFPSCounter(checked) {
    arenaSettings.showFPS = !!checked;
    if (typeof window.MBSetFPSCounterVisible === "function") {
        window.MBSetFPSCounterVisible(arenaSettings.showFPS);
    }
    saveArenaSettings();
}
window.toggleFPSCounter = toggleFPSCounter;

function changeGraphicsQuality(val) {
    arenaSettings.graphics = val === "phone" ? "phone" : "pc";
    applyArenaSettings();
    saveArenaSettings();
    if (typeof showFloatingText === "function") showFloatingText(arenaSettings.graphics === "phone" ? "📱 Включена лёгкая графика" : "🖥️ Включена графика ПК", "#f5af19");
}
window.changeGraphicsQuality = changeGraphicsQuality;
function changePhoneGraphicsQuality(val) {
    arenaSettings.phoneGraphicsQuality = ["low", "medium", "high"].indexOf(val) !== -1 ? val : "high";
    applyArenaSettings();
    saveArenaSettings();
    if (typeof showFloatingText === "function") {
        var labels = { low: "Низкая графика", medium: "Средняя графика", high: "Высокая графика" };
        showFloatingText("📱 " + labels[arenaSettings.phoneGraphicsQuality], "#f5af19");
    }
}
window.changePhoneGraphicsQuality = changePhoneGraphicsQuality;

function changeArenaVolume(val) { arenaSettings.volume = val / 100; document.getElementById("arenaVolumeValue").innerText = val + "%"; saveArenaSettings(); }
function changeMusicVolume(val) {
    arenaSettings.musicVolume = Math.max(0, Math.min(100, Number(val) || 0)) / 100;
    var label = document.getElementById("musicVolumeValue");
    if (label) label.innerText = Math.round(arenaSettings.musicVolume * 100) + "%";
    if (typeof window.MBSetAudioVolumes === "function") window.MBSetAudioVolumes(arenaSettings.musicVolume, arenaSettings.soundVolume);
    saveArenaSettings();
}
function toggleGameMusicDisabled(disabled) {
    arenaSettings.musicDisabled = !!disabled;
    musicEnabled = !arenaSettings.musicDisabled;
    window.__mbMusicDisabled = arenaSettings.musicDisabled;
    window.__mbChaseMusicMuted = arenaSettings.musicDisabled;

    if (typeof window.MBSetMusicDisabled === "function") {
        window.MBSetMusicDisabled(arenaSettings.musicDisabled);
    }
    if (arenaSettings.musicDisabled) {
        if (typeof stopAllMusic === "function") stopAllMusic();
    } else {
        var specialBossActive = !!(window.__mbExclusiveBossMusicOwner ||
            window.antiSpiralBossActive || window.livingStoneSuperActive ||
            window.livingStoneActive || window.waystarActive || window.rwbActive);
        if (!specialBossActive && typeof startMainMusic === "function") {
            startMainMusic();
        } else if (typeof window.MBRetryPendingChaseMusic === "function") {
            try { window.MBRetryPendingChaseMusic(); } catch (_error) {}
        }
    }

    var checkbox = document.getElementById("disableGameMusicCheckbox");
    if (checkbox) checkbox.checked = arenaSettings.musicDisabled;
    saveArenaSettings();
}
window.toggleGameMusicDisabled = toggleGameMusicDisabled;
function changeSoundVolume(val) {
    arenaSettings.soundVolume = Math.max(0, Math.min(100, Number(val) || 0)) / 100;
    var label = document.getElementById("soundVolumeValue");
    if (label) label.innerText = Math.round(arenaSettings.soundVolume * 100) + "%";
    if (typeof window.MBSetAudioVolumes === "function") window.MBSetAudioVolumes(arenaSettings.musicVolume, arenaSettings.soundVolume);
    saveArenaSettings();
}
function changeArenaEffects(val) { arenaSettings.effectsOpacity = val / 100; document.getElementById("arenaEffectsValue").innerText = val + "%"; saveArenaSettings(); }
function toggleAutoSuper(checked) { arenaSettings.autoSuper = checked; saveArenaSettings(); }
function toggleHideClickTexts(checked) {
    arenaSettings.hideClickTexts = !!checked;
    saveArenaSettings();
}
window.toggleHideClickTexts = toggleHideClickTexts;

function toggleAutoSkipDefeatedBosses(checked) {
    arenaSettings.autoSkipDefeatedBosses = !!checked;
    saveArenaSettings();
    if (typeof showFloatingText === 'function') {
        showFloatingText(arenaSettings.autoSkipDefeatedBosses ? "⏭️ Авто-пропуск повторных боссов включён" : "Авто-пропуск повторных боссов выключен", "#f5af19");
    }
}
window.toggleAutoSkipDefeatedBosses = toggleAutoSkipDefeatedBosses;
function changeMobileSuper(val) { arenaSettings.mobileSuper = val; saveArenaSettings(); }

function changeArenaControl(val) { 
    arenaSettings.arenaControl = val; 
    saveArenaSettings(); 
    if (typeof window.refreshJoystickSettings === 'function') window.refreshJoystickSettings();
    if (typeof window.refreshMobileBattleControlsSettings === 'function') window.refreshMobileBattleControlsSettings();
    if (typeof renderSettings === 'function') renderSettings();
    if (typeof showFloatingText === 'function') {
        let names = {
            "auto": "🤖 Авто (ПК — клавиатура, тел. — джойстик)",
            "touch": "👆 Следование за пальцем",
            "joystick": "🕹️ Джойстик",
            "keyboard": "⌨️ Только клавиатура"
        };
        showFloatingText("🎮 " + (names[val] || val), "#f5af19");
    }
    console.log("[SETTINGS] Управление: " + val);
}

function changeJoystickSize(val) { 
    arenaSettings.joystickSize = Math.max(20, Math.min(160, parseInt(val, 10) || 20)); 
    let el = document.getElementById("joystickSizeValue");
    if (el) el.innerText = val + "%";
    saveArenaSettings(); 
    if (typeof window.refreshJoystickSettings === 'function') window.refreshJoystickSettings();
    if (typeof window.refreshMobileBattleControlsSettings === 'function') window.refreshMobileBattleControlsSettings();
    refreshJoystickSettingsPreview();
}

function changeJoystickBehavior(val) {
    arenaSettings.joystickFixedPosition = val !== "floating";
    if (!arenaSettings.joystickFixedPosition) arenaSettings.joystickOutsideBattleArea = false;
    saveArenaSettings();
    if (typeof window.refreshJoystickSettings === "function") window.refreshJoystickSettings();
    if (typeof showFloatingText === "function") {
        showFloatingText(
            arenaSettings.joystickFixedPosition
                ? "🕹️ Фиксированный джойстик: постоянное положение"
                : "🕹️ Плавающий джойстик: появляется под пальцем",
            "#8deaff"
        );
    }
    applyArenaSettings();
    if (typeof window.refreshJoystickSettings === "function") window.refreshJoystickSettings();
}

function changeJoystickOutsideArea(checked) {
    arenaSettings.joystickOutsideBattleArea = !!checked;
    if (arenaSettings.joystickOutsideBattleArea) {
        // Вынесение за пределы арены доступно только аналоговому джойстику.
        // Включаем этот режим автоматически, чтобы опция работала прямо из настроек.
        arenaSettings.mobileControlStyle = "analog";
        arenaSettings.arenaControl = "auto";
        arenaSettings.joystickFixedPosition = true;
        var layoutSelect = document.getElementById("mobileControlStyleSelect");
        if (layoutSelect) layoutSelect.value = "analog";
        var behaviorSelect = document.getElementById("joystickBehaviorSelect");
        if (behaviorSelect) behaviorSelect.value = "fixed";
    }
    saveArenaSettings();
    applyArenaSettings();
    if (typeof window.refreshJoystickSettings === "function") window.refreshJoystickSettings();
    if (typeof showFloatingText === "function") {
        showFloatingText(arenaSettings.joystickOutsideBattleArea
            ? "🕹️ Джойстик размещается на всём экране"
            : "🕹️ Джойстик ограничен ареной", "#8deaff");
    }
}

function changeJoystickScreenPositionX(val) {
    arenaSettings.joystickScreenPositionX = Math.max(0, Math.min(100, parseInt(val, 10) || 0));
    var label = document.getElementById("joystickScreenPositionXValue");
    if (label) label.innerText = arenaSettings.joystickScreenPositionX + "%";
    saveArenaSettings();
    if (typeof window.refreshJoystickSettings === "function") window.refreshJoystickSettings();
}
function changeJoystickScreenPositionY(val) {
    arenaSettings.joystickScreenPositionY = Math.max(0, Math.min(100, parseInt(val, 10) || 0));
    var label = document.getElementById("joystickScreenPositionYValue");
    if (label) label.innerText = arenaSettings.joystickScreenPositionY + "%";
    saveArenaSettings();
    if (typeof window.refreshJoystickSettings === "function") window.refreshJoystickSettings();
}

function changeJoystickOpacity(val) { 
    arenaSettings.joystickOpacity = parseInt(val); 
    let el = document.getElementById("joystickOpacityValue");
    if (el) el.innerText = val + "%";
    saveArenaSettings(); 
    if (typeof window.refreshJoystickSettings === 'function') window.refreshJoystickSettings();
    if (typeof window.refreshMobileBattleControlsSettings === 'function') window.refreshMobileBattleControlsSettings();
    refreshJoystickSettingsPreview();
}

function changeMobileControlStyle(val) {
    arenaSettings.mobileControlStyle = ['dpad8', 'dpad4', 'arcade', 'analog'].indexOf(val) !== -1 ? val : 'dpad8';
    if (arenaSettings.mobileControlStyle !== "analog") arenaSettings.joystickOutsideBattleArea = false;
    // The mobile layout picker takes control of mobile input mode, avoiding overlapping controls.
    arenaSettings.arenaControl = 'auto';
    saveArenaSettings();
    applyArenaSettings();
    if (typeof window.showFloatingText === 'function') {
        var names = { dpad8: '8 направлений', dpad4: 'Крест: 4 направления', arcade: 'Аркадные кнопки', analog: 'Аналоговый джойстик' };
        window.showFloatingText('🎮 ' + (names[arenaSettings.mobileControlStyle] || 'Управление'), '#f5af19');
    }
}

function changeMobileControlPosition(val) {
    arenaSettings.mobileControlPosition = val === 'right' ? 'right' : 'left';
    arenaSettings.mobileControlX = val === 'right' ? 62 : 3;
    var xSlider = document.getElementById('mobileControlXSlider');
    if (xSlider) xSlider.value = arenaSettings.mobileControlX;
    var xValue = document.getElementById('mobileControlXValue');
    if (xValue) xValue.innerText = arenaSettings.mobileControlX + '%';
    saveArenaSettings();
    if (typeof window.refreshMobileBattleControlsSettings === 'function') window.refreshMobileBattleControlsSettings();
}
function changeMobileControlX(val) {
    arenaSettings.mobileControlX = Math.max(0, Math.min(85, parseInt(val, 10) || 0));
    arenaSettings.mobileControlPosition = arenaSettings.mobileControlX >= 50 ? 'right' : 'left';
    var pos = document.getElementById('mobileControlPositionSelect');
    if (pos) pos.value = arenaSettings.mobileControlPosition;
    var label = document.getElementById('mobileControlXValue');
    if (label) label.innerText = arenaSettings.mobileControlX + '%';
    saveArenaSettings();
    if (typeof window.refreshMobileBattleControlsSettings === 'function') window.refreshMobileBattleControlsSettings();
}
function changeMobileControlY(val) {
    arenaSettings.mobileControlY = Math.max(0, Math.min(55, parseInt(val, 10) || 0));
    var label = document.getElementById('mobileControlYValue');
    if (label) label.innerText = arenaSettings.mobileControlY + '%';
    saveArenaSettings();
    if (typeof window.refreshMobileBattleControlsSettings === 'function') window.refreshMobileBattleControlsSettings();
}

function resetArenaSettings() { 
    var savedJoystickLayouts = Array.isArray(arenaSettings.joystickLayouts) ? arenaSettings.joystickLayouts.slice(0, 3) : [null, null, null];
    arenaSettings = { 
        volume: 0.20, 
        musicVolume: 0.20,
        musicDisabled: false,
        soundVolume: 1.0,
        effectsOpacity: 1.0, 
        graphics: (typeof navigator !== "undefined" && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)) ? "phone" : "pc",
        autoSuper: false, 
        mobileSuper: "button",
        arenaControl: "auto",
        mobileControlStyle: "dpad8",
        mobileControlPosition: "left",
        mobileControlX: 3,
        mobileControlY: 3,
        joystickSize: 100,
        joystickOpacity: 60,
        joystickPositionX: 24,
        joystickPositionY: 80,
        joystickOutsideBattleArea: false,
        joystickScreenPositionX: 14,
        joystickScreenPositionY: 80,
        joystickFixedPosition: true,
        joystickLayouts: savedJoystickLayouts,
        activeJoystickLayout: 0,
        autoSkipDefeatedBosses: false,
        hideClickTexts: false,
        fpsLimit: 60,
        showFPS: false
    }; 
    saveArenaSettings(); 
    applyArenaSettings();
    // Reset restores the default music-on preference as well, without starting
    // the menu playlist over an active unique-boss soundtrack.
    if (typeof toggleGameMusicDisabled === "function") toggleGameMusicDisabled(false);
    if (typeof window.MBRenderJoystickPresets === 'function') window.MBRenderJoystickPresets();
    if (typeof showFloatingText === 'function') showFloatingText("🔄 Настройки сброшены", "#f5af19");
}

function renderSettings() { applyArenaSettings(); }

// The selected checkpoint is a player choice. Unlocking a newer checkpoint
// must never silently change the selected respawn point.
function mbAdvanceActiveCheckpointToHighest() {
    return false;
}

function loadGameData(d) {
    mbClearFireCharges();
    if (!d || typeof d !== "object" || Array.isArray(d)) d = {};
    // Restore the complete slot payload, including persistent mercy flags used by boss encounters.
    Object.keys(slotData).forEach(function (key) { delete slotData[key]; });
    Object.assign(slotData, d);

    // Saves without a decision-version marker predate the separate kill/spare flag.
    // Their old completion marker remains a valid legacy unlock, even if an
    // intermediate build wrote waystarOwesDebt=false into the slot.
    var legacyWaystarCompleted = d.waystarDefeatedThisRun === true ||
        d.waystarDefeatedThisRun === 1 || d.waystarDefeatedThisRun === "true";
    var savedRunHighestWave = Math.max(Number(d.wave) || 0, Number(d.highestWaveReached) || 0);
    var waystarDefeatedThisRunForLoadedRun = legacyWaystarCompleted && savedRunHighestWave >= 500;
    var mercyDecisionVersion = Number(d.waystarMercyDecisionVersion) || 0;
    var explicitWaystarMercy = d.waystarOwesDebt === true ||
        d.waystarOwesDebt === 1 || d.waystarOwesDebt === "true";
    var sparedWaystar = explicitWaystarMercy ||
        (mercyDecisionVersion < 1 && legacyWaystarCompleted);
    if (mercyDecisionVersion < 1 && legacyWaystarCompleted) {
        slotData.waystarOwesDebt = true; // migrate ambiguous legacy saves as unlocked
    }
    // New saves preserve the explicit choice, including "killed".
    slotData.waystarMercyDecisionVersion = 1;
    window.waystarDefeatedThisRun = waystarDefeatedThisRunForLoadedRun;
    slotData.waystarDefeatedThisRun = waystarDefeatedThisRunForLoadedRun;
    window.waystarOwesDebt = sparedWaystar;
    if (window.MBPatches) window.MBPatches.load(Array.isArray(d.unlockedPatches) ? d.unlockedPatches : []);
    myCards = d.myCards || [];
    // Миграция старого имени карточки без потери уже полученных экземпляров.
    myCards.forEach(function(card) {
        if (card && (card.name === "Анти-спираль" || card.name === "Анти-Спираль")) {
            card.name = "Антиспиральщик";
        }
    });
    myCards.forEach(function(card) {
        if (!card || typeof customCardTemplates === "undefined") return;
        var fireTemplate = null;
        Object.keys(customCardTemplates).some(function(rarity) {
            var match = (customCardTemplates[rarity] || []).find(function(template) {
                return template && template.name === card.name;
            });
            if (match) { fireTemplate = match; return true; }
            return false;
        });
        if (!fireTemplate) return;

        if (fireTemplate.statusAbility && fireTemplate.statusAbility.type === "fire") {
            card.statusAbility = Object.assign({}, card.statusAbility || {}, fireTemplate.statusAbility);
            delete card.statusAbility.damage;
            window._needSave = true;
        }

        var templateFireStatuses = (fireTemplate.extraStatus || []).filter(function(status) {
            return status && status.type === "fire";
        });
        if (templateFireStatuses.length) {
            var savedStatuses = Array.isArray(card.extraStatus) ? card.extraStatus.slice() : [];
            templateFireStatuses.forEach(function(templateStatus, fireIndex) {
                var savedFireIndexes = [];
                savedStatuses.forEach(function(status, statusIndex) {
                    if (status && status.type === "fire") savedFireIndexes.push(statusIndex);
                });
                var savedIndex = savedFireIndexes[fireIndex];
                if (savedIndex !== undefined) {
                    savedStatuses[savedIndex] = Object.assign({}, savedStatuses[savedIndex], templateStatus);
                    delete savedStatuses[savedIndex].damage;
                } else {
                    savedStatuses.push(Object.assign({}, templateStatus));
                }
                window._needSave = true;
            });
            card.extraStatus = savedStatuses;
        }

        var fireDescriptionMigration = {
            "Эйс": ["Поджигает врага — 5 урона каждые 2 секунды.", "Поджигает врага: 3,5% от максимального HP за 5 секунд."],
            "Альбер (Кинг)": ["Поджигает врага — 8 урона каждые 2 секунды.", "Поджигает врага: 4% от максимального HP за 5 секунд."],
            "Хоумлендер": ["поджигает врага лазерами — 10 урона/2 сек.", "поджигает врага лазерами: 7,5% от максимального HP за 5 секунд."]
        };
        var descriptionChange = fireDescriptionMigration[card.name];
        if (descriptionChange && typeof card.desc === "string" && card.desc.indexOf(descriptionChange[0]) !== -1) {
            card.desc = card.desc.replace(descriptionChange[0], descriptionChange[1]);
            window._needSave = true;
        }
    });
    // Миграция обычной формы Карса на пассивку клинков света.
    // Существующие экземпляры получают новую способность без сброса характеристик.
    myCards.forEach(function(card) {
        if (!card) return;

        if (card.name === "Карс (обычная форма)") {
            card.ability = {
                type: "critChance",
                value: 0.15,
                desc: "+15% шанс критического удара благодаря клинкам света"
            };
            card.desc = "Глава людей из колонны, мастер клинков света. Его точные и стремительные удары дают +15% шанс критического удара.";
            return;
        }

        // Энрико Пуччи (Made in Heaven): заменить старую пассивку на бесконечное накопление скорости.
        if (card.name === "Энрико Пуччи (Made in Heaven)") {
            card.ability = {
                type: "pucciTimeAcceleration",
                speedGrowth: 0.001,
                desc: "За каждую победу: +0,1% скорости. Ограничения скорости нет."
            };
            card.desc = "Финальная эволюция стенда Пуччи. Пассивка «Ускорение времени»: +0,1% скорости за победу, без ограничения скорости. SUPER: Made in Heaven длится 1 минуту 58 секунд. Скорость передвижения Пуччи постепенно растёт до +1500%, а боссы и их атаки — максимум до +40%. День и ночь сменяются всё быстрее, начиная с одного оборота солнца за секунду. Солнце и луна движутся по небу, небо мягко меняет естественные оттенки, облака и орбитальные линии ускоряются. Скорость атак Пуччи достигает +30%, наносимый урон +50%, поглощение входящего урона до 35%. С 50-й секунды доступна телепортация повторным нажатием SUPER; перезарядка 3 секунды. Через 17 секунд начинается OST Пуччи. В конце пространство схлопывается, после чего Пуччи погибает без возможности воскрешения.";
        }

        // DrinkTea2Win: always-on emergency speed passive.
        if (card.name === "DrinkTea2Win") {
            card.superAbility = {
                name: "СУПЕР-ПАССИВКА: ЧАЙНЫЙ АВАРИЙНЫЙ РЕЖИМ",
                desc: "Когда HP DrinkTea2Win опускается до 30% или ниже, его скорость повышается на 35%. При восстановлении HP выше 30% бонус отключается. Работает автоматически против обычных и уникальных боссов.",
                passive: true
            };
            card.desc = "Бодрящий напиток. За каждую победу: +0,1% HP. Снижает набор усталости на 50%. СУПЕР-ПАССИВКА «Чайный аварийный режим»: при HP 30% или ниже скорость повышается на 35%.";
        }

        // Gold Experience: life-energy burst; the autonomous companion belongs to Requiem.
        if (card.name === "Джорно Джованна (Gold Experience)") {
            card.superAbility = {
                name: "SUPER: ЖИЗНЕННАЯ ЭНЕРГИЯ",
                desc: "Всплеск жизненной энергии мгновенно восстанавливает Джорно 18% максимального HP и повышает его скорость на 25% на 6 секунд. Перезарядка 18 секунд.",
                passive: false
            };
            card.desc = "Джорно использует Gold Experience, чтобы наполнять живые организмы жизненной энергией. SUPER «Жизненная энергия»: мгновенно восстанавливает до 18% максимального HP и повышает скорость Джорно на 25% на 6 секунд. Перезарядка 18 секунд.";
        }

        // Requiem: Return to Zero is the SUPER; Golden Heart is its always-on passive companion.
        if (card.name === "Джорно Джованна (Gold Experience Requiem)") {
            card.superAbility = {
                name: "SUPER: ВОЗВРАЩЕНИЕ К НУЛЮ",
                desc: "При 100% заряда GER действует 5 секунд и получает 2 заряда. Один заряд отменяет одно обычное боевое действие босса целиком, включая серию попаданий. QTE, сюжетные события, переходы фаз и мгновенное поражение не отменяются. После успешного обнуления следующая атака Джорно наносит +50% урона. Пассивка Golden Heart: маленькое сердце с ИИ Одэна предсказывает атаки и уклоняется; при HP Джорно ниже 40% восстанавливает до 15% его максимального HP за 5 секунд раз в 40 секунд. У сердца нет отдельного HP: попадание по нему перенаправляется Джорно со снижением урона на 50%.",
                passive: false
            };
            card.desc = "Секретная Requiem-форма Джорно. ПАССИВКА: рядом постоянно сражается Golden Heart — маленькое золотое сердце размером с сердце игрока. В бою действует самостоятельно и использует ИИ Одэна: заранее анализирует траектории атак, выбирает безопасный маршрут и плавно ускоряется и тормозит при уклонении. У сердца нет собственного HP: если атака задевает его, урон перенаправляется Джорно и уменьшается на 50%. Когда HP Джорно ниже 40%, сердце подходит к нему и за 5 секунд восстанавливает до 15% максимального HP; перезарядка 40 секунд. Сердце не может погибнуть и остаётся рядом с Джорно до конца боя. В бою самостоятельно сближается с боссом, держит среднюю дистанцию и постоянно смещается вокруг цели. Каждый золотой удар кулаком наносит 0,2% максимального HP босса и сопровождается вспышками и искрами. Периодически выполняет MUDA MUDA: 30 отдельных ударов за 4 секунды, каждый наносит ещё 0,2% максимального HP босса. Дополнительная пассивка: +5% HP после победы. SUPER «Возвращение к нулю»: при 100% заряда GER получает 2 заряда на 5 секунд; каждый отменяет одно обычное действие босса, но не QTE, сюжетные события и переходы фаз. После успешного обнуления следующая атака Джорно наносит +50% урона.";
        }

        // Эта проверка должна быть отдельной: раньше она находилась внутри
        // ветки обычного Карса и поэтому никогда не выполнялась для высшей формы.
        if (card.name === "Карс (Высшее существо)") {
            card.ability = {
                type: "karsEvolutionOnWave",
                hpGrowth: 0.005,
                damageGrowth: 0.004,
                speedGrowth: 0.0001,
                maxSpeed: 12,
                desc: "За каждую победу: +0,5% HP, +0,4% урона, +0,01% скорости (макс. скорость 12)."
            };
            card.superAbility = {
                name: "ПАССИВКА: АДАПТАЦИЯ",
                desc: "Адаптация работает в боях с обычными и уникальными боссами: если Карс получает попадания с интервалом не более 2 секунд на протяжении 2 секунд, он получает +35% к скорости и 35% снижения входящего урона. Эффекты сохраняются, пока попадания продолжаются с таким интервалом, и исчезают через 2 секунды после последнего попадания. Если Карс не получает урон 8 секунд, его урон по боссу увеличивается на 50%. При HP ниже 40% восстанавливает 2% максимального HP каждые 4 секунды, пока HP не достигнет 40%.",
                passive: true
            };
            card.desc = "Совершенное существо, вобравшее способности практически всех форм жизни. Пассивка «Эволюция»: за каждую победу +0,5% HP, +0,4% урона и +0,01% скорости (макс. скорость 12). СУПЕР-ПАССИВКА «Адаптация» действует против обычных и уникальных боссов: серия попаданий с интервалом не более 2 секунд на протяжении 2 секунд даёт +35% скорости и 35% снижения входящего урона; через 2 секунды без попаданий эффекты исчезают. 8 секунд без полученного урона дают +50% урона по боссу. При HP ниже 40% Карс восстанавливает 2% максимального HP каждые 4 секунды до отметки 40%.";
        }
    }); 
    myCards.forEach(function(card) {
        if (!card || !card.name || typeof customCardTemplates === "undefined") return;
        var tpl = null;
        if (card.name === "Годжо (флешбек)") tpl = customCardTemplates["Мифическая"].find(function(t) { return t.name === card.name; });
        else if (card.name === "Годжо") tpl = customCardTemplates["Секретная"].find(function(t) { return t.name === card.name; });
        else if (card.name === "Сукуна (15 пальцев)") tpl = customCardTemplates["Легендарная"].find(function(t) { return t.name === card.name; });
        if (!tpl) return;
        card.rarity = card.name === "Годжо (флешбек)" ? "Мифическая" : (card.name === "Сукуна (15 пальцев)" ? "Легендарная" : "Секретная");
        ["damage","hp","speed","sellPrice","desc","ability","statusAbility","superAbility"].forEach(function(k) {
            if (tpl[k] !== undefined) card[k] = JSON.parse(JSON.stringify(tpl[k]));
        });
    });
    // Синхронизация только редкости у уже сохранённых карт.
    // Боевые характеристики и способности сохранённых экземпляров не меняются.
    var balanceRarityByName = {
        "Зоро (Таймскип)": "Мифическая",
        "Донкихот Дофламинго": "Мифическая",
        "Шарлотта Катакури": "Легендарная",
        "Марко (Феникс)": "Легендарная",
        "Кизару (Борсалино)": "Легендарная",
        "Шарлотта Линлин (Большая Мамочка)": "Легендарная",
        "Луччи (Пробуждение CP0)": "Легендарная",
        "Шарлотта Смуси": "Мифическая",
        "Каррот (Сулонг)": "Эпик",
        "Арлонг": "Сверх редкая",
        "ДИО Over Heaven": "Звёздная",
        "Белоус": "Звёздная",
        "Джорно Джованна (Gold Experience Requiem)": "Звёздная"
    };
    myCards.forEach(function(card) {
        if (card && card.name && balanceRarityByName[card.name]) {
            card.rarity = balanceRarityByName[card.name];
        }
        // Star characters are unique and permanently non-sellable, including old saves.
        if (card && card.rarity === "Звёздная") {
            card.preGroup = typeof card.preGroup === "string" && card.preGroup.trim() ? card.preGroup : "Секретная";
            card.unsellable = true;
            card.sellPrice = 0;
        }
    });

    // Нормализуем урон и HP уже сохранённых карт по тем же правилам, что и шаблоны.
    // Секретки используют шаг 5; остальные персонажи — ближайшее чётное значение или кратное 5.
    function mbNormalizeCharacterStat(value, rarity) {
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

    myCards.forEach(function(card) {
        if (!card) return;
        var rarity = card.rarity || "";
        if (!rarity && typeof customCardTemplates !== "undefined") {
            Object.keys(customCardTemplates).some(function(group) {
                var match = (customCardTemplates[group] || []).find(function(template) {
                    return template && template.name === card.name;
                });
                if (match) { rarity = group; return true; }
                return false;
            });
        }

        var statsChanged = false;
        ["damage", "hp"].forEach(function(stat) {
            if (!Number.isFinite(Number(card[stat])) || Number(card[stat]) <= 0) return;
            var normalized = mbNormalizeCharacterStat(Number(card[stat]), rarity);
            if (normalized !== Number(card[stat])) {
                card[stat] = normalized;
                statsChanged = true;
            }
        });
        if (!statsChanged) return;

        // Синхронизируем накопленные бонусы Карса с округлёнными характеристиками,
        // чтобы следующий прирост не возвращал старые значения.
        if (card.name === "Карс (Высшее существо)") {
            var karsTemplate = (customCardTemplates["Секретная"] || []).find(function(t) {
                return t && t.name === card.name;
            });
            var karsBaseHp = Number(card._mbKarsBaseHp) > 0
                ? Number(card._mbKarsBaseHp) : Math.max(0.000001, Number(karsTemplate && karsTemplate.hp) || 490);
            var karsBaseDamage = Number(card._mbKarsBaseDamage) > 0
                ? Number(card._mbKarsBaseDamage) : Math.max(0.000001, Number(karsTemplate && karsTemplate.damage) || 310);
            card._mbKarsBaseHp = karsBaseHp;
            card._mbKarsBaseDamage = karsBaseDamage;
            card._mbKarsHpGrowthBonus = Math.max(0, Number(card.hp) / karsBaseHp - 1);
            card._mbKarsDamageGrowthBonus = Math.max(0, Number(card.damage) / karsBaseDamage - 1);
        }

        // DrinkTea2Win тоже накапливает HP за победы. Пересчитываем бонус
        // после округления, не сбрасывая уже полученный рост.
        if (card.name === "DrinkTea2Win") {
            var teaTemplate = (customCardTemplates["Пасхалка"] || []).find(function(t) {
                return t && t.name === card.name;
            });
            var teaBaseHp = Number(card._drinkTeaBaseHp) > 0
                ? Number(card._drinkTeaBaseHp) : Math.max(0.000001, Number(teaTemplate && teaTemplate.hp) || 550);
            card._drinkTeaBaseHp = teaBaseHp;
            card._drinkTeaGrowthBonus = Math.max(0, Number(card.hp) / teaBaseHp - 1);
        }
        window._needSave = true;
    });

    if (Array.isArray(myCards)) {
        myCards.forEach(function(card) {
            if (typeof mbEnsureFiniteCardStats === "function") mbEnsureFiniteCardStats(card);
        });
    }

    // Corrupt legacy saves may contain non-array team fields or invalid card indexes.
    function mbNormalizeSavedTeamIndexes(savedTeam) {
        if (!Array.isArray(savedTeam)) return [];
        var seen = Object.create(null);
        return savedTeam.reduce(function(result, rawIndex) {
            if (rawIndex === null || rawIndex === "" || typeof rawIndex === "boolean") return result;
            var index = Number(rawIndex);
            if (!Number.isInteger(index) || index < 0 || index >= myCards.length || seen[index]) return result;
            seen[index] = true;
            if (result.length < 6) result.push(index);
            return result;
        }, []);
    }
    team = mbNormalizeSavedTeamIndexes(d.team);
    afkTeam = mbNormalizeSavedTeamIndexes(d.afkTeam); 
    points = d.points || 100; 
    wave = d.wave || 1; 
    playerHp = d.playerHp || 100; 
    activeBuffs = d.activeBuffs || {};
    mbCharacterDropPotion = d.characterDropPotion && typeof d.characterDropPotion.name === "string" && typeof d.characterDropPotion.rarity === "string" && Number(d.characterDropPotion.expiresAt) > Date.now()
        ? { name: d.characterDropPotion.name, rarity: d.characterDropPotion.rarity, expiresAt: Number(d.characterDropPotion.expiresAt), multiplier: Number(d.characterDropPotion.multiplier) === 1.5 ? 1.5 : 2 } : null;
    mbRarityDropPotion = d.rarityDropPotion && typeof d.rarityDropPotion.rarity === "string" && Number(d.rarityDropPotion.expiresAt) > Date.now()
        ? { rarity: d.rarityDropPotion.rarity, expiresAt: Number(d.rarityDropPotion.expiresAt), multiplier: Number(d.rarityDropPotion.multiplier) === 1.5 ? 1.5 : 2 } : null;
    if (activeBuffs && typeof activeBuffs === "object") delete activeBuffs["afkWavesX100"]; 
    // Never restore privileged mode from a local save. It starts disabled until the server verifies the account.
    mode = "normal";
    moderUnlocked = false; 
    defeatHistory = d.defeatHistory || []; 
    shopItems = d.shopItems || [null, null, null]; 
    shopRefreshTime = d.shopRefreshTime || null;
    lastCardClaimTime = d.lastCardClaimTime || null;
    freeSpins = d.freeSpins ?? 5; 
    lastFreeSpinReset = d.lastFreeSpinReset || null;
    fatigue = d.fatigue || 0; 
    achievements = d.achievements || achievements; 
    totalWins = d.totalWins || 0; 
    playerLevel = d.playerLevel || 1; 
    playerExp = d.playerExp || 0; 
    if (d.upgrades) { 
        for (let k in upgrades) { 
            if (d.upgrades[k]) upgrades[k] = d.upgrades[k]; 
        } 
        if (upgrades.luck) delete upgrades.luck;
    } 
    discoveredCards = d.discoveredCards || []; 
    if (!Array.isArray(discoveredCards)) discoveredCards = [];
    for (var antispiralDiscoveredIndex = 0; antispiralDiscoveredIndex < discoveredCards.length; antispiralDiscoveredIndex++) {
        if (discoveredCards[antispiralDiscoveredIndex] === "Анти-спираль" || discoveredCards[antispiralDiscoveredIndex] === "Анти-Спираль") {
            discoveredCards[antispiralDiscoveredIndex] = "Антиспиральщик";
        }
    }
    hasSukunaFingers = d.hasSukunaFingers || false; 
    sukunaTarget = d.sukunaTarget || null;
    sukunaExpireTime = d.sukunaExpireTime || 0;
    deathNoteTarget = d.deathNoteTarget; 
    skipUsed = d.skipUsed || false; 
    hasFireArtifact = d.hasFireArtifact || false; 
    hasCompoundV = d.hasCompoundV || {}; 
    usedCodes = d.usedCodes || [];
    darkSoulsGuaranteedDeaths = Math.max(0, Math.floor(Number(d.darkSoulsGuaranteedDeaths) || 0)); 
    moderUnlocked = false; 
    afkWavesCompleted = d.afkWavesCompleted || 0; 
    afkWinsCompleted = d.afkWinsCompleted || 0;
    highestCheckpoint = Math.max(1, Number(d.highestCheckpoint) || 1); 
    highestWaveReached = Math.max(1, Number(d.highestWaveReached) || Number(d.highestCheckpoint) || 1);
    starGachaUnlocked = d.starGachaUnlocked === true || highestWaveReached >= 1000;
    rebirthCount = d.rebirthCount || 0; 
    rebirthStats = d.rebirthStats || []; 
    activeCheckpoint = Math.max(0, Number(d.activeCheckpoint) || 0);
    // Restore the separate checkpoint journal only for this exact rebirth.
    // Rebirth intentionally resets checkpoints and invalidates the previous journal.
    mbRestoreCheckpointSnapshot(currentSlot, rebirthCount);
    // Recover unlocked checkpoints recorded in progress, but keep the selected
    // respawn checkpoint exactly as the player saved it.
    // Recover only from the actual game wave. highestWaveReached is a record/stat,
    // and may contain historical AFK-farm progress from older versions.
    var checkpointFromProgress = Math.floor(Math.max(1, Number(wave) || 1) / 50) * 50;
    highestCheckpoint = Math.max(highestCheckpoint, checkpointFromProgress);
    activeCheckpoint = Math.max(0, Math.min(highestCheckpoint, Math.floor(Number(activeCheckpoint) || 0))); 
    autoSellSettings = d.autoSellSettings || {}; 
    purchasedAutoSell = d.purchasedAutoSell || {}; 
    autoRest = d.autoRest || {active:false,threshold:90,purchased:false};
    window.autoDuplicateSellRules = Array.isArray(d.autoDuplicateSellRules) ? d.autoDuplicateSellRules.filter(function(rule) { return rule && (rule.mode === "rarity" || rule.mode === "card") && typeof rule.target === "string" && Number.isFinite(Number(rule.keep)) && Number(rule.keep) >= 1; }).map(function(rule) { return { mode: rule.mode, target: rule.target, keep: Math.max(1, Math.floor(Number(rule.keep) || 1)), active: rule.active !== false }; }) : []; 
    
    afkFarmUpgradeLevel = mbRestoreAfkFarmUpgradeBackup(d.afkFarmUpgradeLevel, rebirthCount);
    if (slotData) slotData.afkFarmUpgradeLevel = afkFarmUpgradeLevel;
    cosmicGarouRetainedWins = Math.max(0, Math.floor(Number(d.cosmicGarouRetainedWins) || 0));
    recentCosmicGarouTeam = Array.isArray(d.recentCosmicGarouTeam) ? d.recentCosmicGarouTeam.slice(-5).map(Boolean) : []; 
    if (d.evoProgress) evoProgress = d.evoProgress; 
    dekusNerfWaves = d.dekusNerfWaves || 0; 
    newcomerBonus = d.newcomerBonus || false; 
    newcomerBonusEnd = d.newcomerBonusEnd || 0;
    newcomerDamageBonusEnd = Number(d.newcomerDamageBonusEnd) || 0;
    totalClicks = d.totalClicks || 0; 
    totalCardsObtained = d.totalCardsObtained || 0; 
    maxPoints = d.maxPoints || points; 
    gameCompleted = d.gameCompleted || false; 
    defeatedBosses = d.defeatedBosses || []; 
    
    if (typeof window !== 'undefined') {
        window.waystarDefeatedThisRun = waystarDefeatedThisRunForLoadedRun;
        slotData.waystarDefeatedThisRun = waystarDefeatedThisRunForLoadedRun;
    }
    
    if (typeof window !== 'undefined') {
        window._level7CardId = d.level7CardId || null;
    }
    
    gachaDailyLimits = Object.assign({ common:0, rare:0, superRare:0, epic:0, mythic:0, legendary:0, secret:0, star:0 }, d.gachaDailyLimits || {});
    gachaDailyMax = Object.assign({ common:50, rare:35, superRare:25, epic:20, mythic:15, legendary:15, secret:4, star:2 }, d.gachaDailyMax || {}, { superRare:25, epic:20, mythic:15, legendary:15, secret:4, star:2 });
    legendaryGachaTokens = d.legendaryGachaTokens || 0;
    secretGachaTokens = d.secretGachaTokens || 0;
    starGachaTokens = Math.max(0, Math.floor(Number(d.starGachaTokens) || 0));
    starGachaRewardCheckedBosses = Array.isArray(d.starGachaRewardCheckedBosses)
        ? d.starGachaRewardCheckedBosses.map(Number).filter(function(w) { return Number.isFinite(w) && w > 0; })
        : (Array.isArray(defeatedBosses) ? defeatedBosses.map(Number).filter(function(w) { return w > 0 && w % 100 === 0; }) : []);
    lastGachaReset = d.lastGachaReset || null;
    gachaLimitCooldownAt = d.gachaLimitCooldownAt || null;
    // Progress from the previous build was incorrectly earned through paid gacha.
    // Start the correctly-scoped collection timer machine at level 1 once per slot.
    if (Number(d.mbCollectionTimedGachaVersion) >= 1) {
        mbCommonGachaExperience = Math.max(0, Math.min(250, Math.floor(Number(d.mbCommonGachaExperience) || 0)));
        var savedCommonGachaPity = d.mbCommonGachaPity && typeof d.mbCommonGachaPity === "object" ? d.mbCommonGachaPity : {};
        mbCommonGachaPity = {
            rare: Math.max(0, Math.min(10000, Math.floor(Number(savedCommonGachaPity.rare) || 0))),
            superRare: Math.max(0, Math.min(10000, Math.floor(Number(savedCommonGachaPity.superRare) || 0))),
            epic: Math.max(0, Math.min(10000, Math.floor(Number(savedCommonGachaPity.epic) || 0))),
            mythic: Math.max(0, Math.min(10000, Math.floor(Number(savedCommonGachaPity.mythic) || 0)))
        };
    } else {
        mbCommonGachaExperience = 0;
        mbCommonGachaPity = { rare: 0, superRare: 0, epic: 0, mythic: 0 };
        if (typeof window !== "undefined") window._needSave = true;
    }
    challenges = d.challenges || [];
    lastChallengeReset = d.lastChallengeReset || null;
    gachaAnimationActive = false;
    gachaAnimationData = null;
    afkActive = d.afkActive || false;
    afkCurrentWave = d.afkCurrentWave || 1;
    lastSaveTime = d.lastSaveTime || Date.now();
    bossSupportUsedThisFight = false;
    mainCardIndex = d.mainCardIndex ?? 0;
    mbNormalizeExclusiveTeams("main");
    slotData.nickname = d.nickname || loadSlotMeta(currentSlot).nickname;
    if (typeof setPowerPoints === 'function') setPowerPoints(d.powerPoints || 0);
    if (typeof loadInventory === 'function') loadInventory(d.inventory);
    if (typeof window.MBJeppeQuestLoad === "function") {
        window.MBJeppeQuestLoad(d.steelBallQuest || slotData.steelBallQuest || null);
    }
    
    if (typeof window.setResourcesData === 'function') window.setResourcesData(d.resources);
    if (typeof window.setEquipmentData === 'function') window.setEquipmentData(d.equipment);
    
    if (Array.isArray(myCards)) {
        for (let i = 0; i < myCards.length; i++) {
            if (myCards[i] && typeof myCards[i].mastery === 'undefined') myCards[i].mastery = 1;
            if (myCards[i] && typeof myCards[i].masteryExp === 'undefined') myCards[i].masteryExp = 0;

            // Им (Правитель): обновить базовую скорость у уже сохранённых экземпляров.
            if (myCards[i] && myCards[i].name === "Им (Правитель)") {
                myCards[i].speed = 3;
            }

            // ★ МИГРАЦИЯ ТАКАБЫ: раньше карта была Легендарной, теперь она Секретная.
            if (myCards[i] && myCards[i].name === "Такаба") {
                myCards[i].rarity = "Секретная";
                myCards[i].damage = 230;
                myCards[i].hp = 360;
                myCards[i].speed = 2.7;
                myCards[i].sellPrice = 1800;
                myCards[i].minRebirth = 3;
            }
        }
    }
    if (d.teamPresets && Array.isArray(d.teamPresets) && d.teamPresets.length === 5) {
        teamPresets = d.teamPresets;
    }
    afkTeamPresets = (Array.isArray(d.afkTeamPresets) && d.afkTeamPresets.length === 5)
        ? d.afkTeamPresets
        : [
            { name: "АФК 1", team: [] },
            { name: "АФК 2", team: [] },
            { name: "АФК 3", team: [] },
            { name: "АФК 4", team: [] },
            { name: "АФК 5", team: [] }
        ];
    if (d.dailyRewards) {
        dailyRewards.currentDay = d.dailyRewards.currentDay || 1;
        dailyRewards.lastClaimDate = d.dailyRewards.lastClaimDate || null;
        dailyRewards.claimedToday = d.dailyRewards.claimedToday || false;
        let today = getTodayDate();
        if (dailyRewards.lastClaimDate !== today) {
            dailyRewards.claimedToday = false;
        }
    }
    if (d.passData) {
        passData.currentTier = d.passData.currentTier || 1;
        passData.passExp = d.passData.passExp || 0;
        passData.claimedTiers = d.passData.claimedTiers || [];
        passData.freeStarGachaSpins = Math.max(0, Math.floor(Number(d.passData.freeStarGachaSpins) || 0));
        passData.freeSecretGachaSpins = Math.max(0, Math.floor(Number(d.passData.freeSecretGachaSpins) || 0));
        passData.freeCompoundVouchers = Math.max(0, Math.floor(Number(d.passData.freeCompoundVouchers) || 0));

        // One-time migration: keep claimed rewards attached to the reward,
        // not to its old tier number, after swapping tiers 35 and 44.
        if (d.passData.rewardSwap35_44_v1 !== true) {
            var claimedPassTiers = Array.isArray(passData.claimedTiers) ? passData.claimedTiers : [];
            var hadOldTier35 = claimedPassTiers.indexOf(35) !== -1;
            var hadOldTier44 = claimedPassTiers.indexOf(44) !== -1;
            if (hadOldTier35 && !hadOldTier44) {
                passData.claimedTiers = claimedPassTiers.filter(function(tier) { return tier !== 35; });
                passData.claimedTiers.push(44);
            } else if (hadOldTier44 && !hadOldTier35) {
                passData.claimedTiers = claimedPassTiers.filter(function(tier) { return tier !== 44; });
                passData.claimedTiers.push(35);
            }
        }
        passData.rewardSwap35_44_v1 = true;
    }
    mbLoadStatsFromSave(d);
}

function initNewGame() {
    // A genuinely empty slot must not inherit another slot's saved mercy state.
    // Keep the journal during cloud recovery, but clear it for a brand-new slot.
    if (currentSlot >= 0 && currentSlot < MB_SAVE_SLOT_COUNT && mbCloudRecoveryPendingSlot !== currentSlot) {
        try { localStorage.removeItem(mbCheckpointSnapshotKey(currentSlot)); } catch (_error) {}
    }
    slotData = {};
    window.waystarOwesDebt = false;
    myCards = []; 
    team = []; 
    afkTeam = []; 
    points = 100; 
    wave = 1; 
    playerHp = 100; 
    activeBuffs = {}; 
    mbCharacterDropPotion = null;
    mbRarityDropPotion = null;
    mode = "normal"; 
    defeatHistory = []; 
    shopItems = [null, null, null]; 
    shopRefreshTime = null;
    lastCardClaimTime = null;
    freeSpins = 5; 
    lastFreeSpinReset = null;
    fatigue = 0; 
    achievements = {
        win10:false, win50:false, win100:false, win500:false, win1000:false,
        legendaryTeam:false, secretTeam:false, level20:false, level50:false,
        rebirth3:false, rebirth5:false, allCommon:false, allRare:false,
        points10k:false, points50k:false, points100k:false,
        totalClicks1k:false, totalClicks10k:false,
        bossNoDamage:false, sellCard100:false
    }; 
    totalWins = 0; 
    playerLevel = 1; 
    playerExp = 0; 
    upgrades = {damage:{level:0,baseCost:25,increment:2,name:"💪 Сила удара",reqLevel:1},hp:{level:0,baseCost:25,increment:5,name:"❤️ Живучесть",reqLevel:1},crit:{level:0,baseCost:8,increment:0.001,name:"⚡ Крит. шанс",reqLevel:5},fatigueResist:{level:0,baseCost:10,increment:0.001,name:"💪 Сопр. усталости",reqLevel:10}}; 
    discoveredCards = []; 
    if (window.MBPatches) window.MBPatches.load([]);
    hasSukunaFingers = false; 
    sukunaTarget = null;
    sukunaExpireTime = 0;
    deathNoteTarget = null; 
    skipUsed = false; 
    hasFireArtifact = false; 
    hasCompoundV = {}; 
    usedCodes = [];
    darkSoulsGuaranteedDeaths = 0;
    moderUnlocked = false; 
    mode = "normal";
    afkWavesCompleted = 0; 
    afkWinsCompleted = 0;
    highestCheckpoint = 1; 
    highestWaveReached = 1;
    starGachaUnlocked = false;
    starGachaRewardCheckedBosses = [];
    rebirthCount = 0; 
    rebirthStats = []; 
    activeCheckpoint = 0; 
    autoSellSettings = {"Обычная":false,"Редкая":false,"Сверх редкая":false,"Эпик":false,"Мифическая":false,"Легендарная":false}; 
    purchasedAutoSell = {"Обычная":false,"Редкая":false,"Сверх редкая":false,"Эпик":false,"Мифическая":false,"Легендарная":false}; 
    autoRest = {active:false,threshold:90,purchased:false};
    window.autoDuplicateSellRules = []; 
    
    afkFarmUpgradeLevel = 0;
    if (typeof slotData !== "undefined" && slotData) slotData.afkFarmUpgradeLevel = 0;
    mbPersistAfkFarmUpgradeBackup(0, rebirthCount);
    cosmicGarouRetainedWins = 0;
    recentCosmicGarouTeam = [];
    evoProgress = {wavesSaitamaGarou:0,damageGarpKuzan:0,luffyKingUnlocked:false,sgUnlocked:false,gkUnlocked:false,sevenUnlocked:false,williamUnlocked:false,oneShotCount:0}; 
    dekusNerfWaves = 0; 
    newcomerBonus = true; 
    newcomerBonusEnd = Date.now() + 600000;
    newcomerDamageBonusEnd = Date.now() + NEWCOMER_BONUS_MINUTES * 60 * 1000;
    totalClicks = 0; 
    totalCardsObtained = 0; 
    maxPoints = 100; 
    mbResetAllStatsForNewGame();
    gameCompleted = false; 
    defeatedBosses = []; 
    
    activeBuffs["doubleStars"] = Date.now() + NEWCOMER_BONUS_MINUTES * 60 * 1000;
    
    if (typeof window !== 'undefined') window.waystarDefeatedThisRun = false;
    if (typeof window !== 'undefined') window._level7CardId = null;
    
    gachaDailyLimits = { common:0, rare:0, superRare:0, epic:0, mythic:0, legendary:0, secret:0, star:0 };
    gachaDailyMax = { common:50, rare:35, superRare:25, epic:20, mythic:15, legendary:15, secret:4, star:2 };
    mbCommonGachaExperience = 0;
    mbCommonGachaPity = { rare: 0, superRare: 0, epic: 0, mythic: 0 };
    legendaryGachaTokens = 0;
    secretGachaTokens = 0;
    starGachaTokens = 0;
    lastGachaReset = null;
    gachaLimitCooldownAt = null;
    challenges = [];
    lastChallengeReset = null;
    gachaAnimationActive = false;
    gachaAnimationData = null;
    afkActive = false;
    afkCurrentWave = 1;
    lastSaveTime = Date.now();
    bossSupportUsedThisFight = false;
    mainCardIndex = 0;
    teamPresets = [
        { name: "Пресет 1", team: [], mainIndex: 0 },
        { name: "Пресет 2", team: [], mainIndex: 0 },
        { name: "Пресет 3", team: [], mainIndex: 0 },
        { name: "Пресет 4", team: [], mainIndex: 0 },
        { name: "Пресет 5", team: [], mainIndex: 0 }
    ];
    afkTeamPresets = [
        { name: "АФК 1", team: [] },
        { name: "АФК 2", team: [] },
        { name: "АФК 3", team: [] },
        { name: "АФК 4", team: [] },
        { name: "АФК 5", team: [] }
    ];
    dailyRewards = { currentDay: 1, lastClaimDate: null, claimedToday: false };
    passData = { currentTier: 1, passExp: 0, claimedTiers: [], freeStarGachaSpins: 0, freeSecretGachaSpins: 0, freeCompoundVouchers: 0, rewardSwap35_44_v1: true };
    if (typeof setPowerPoints === 'function') setPowerPoints(0);
    if (typeof resetInventory === 'function') resetInventory();
    
    if (typeof window.setResourcesData === 'function') window.setResourcesData({});
    if (typeof window.setEquipmentData === 'function') window.setEquipmentData({ weapon: null, armor: null });
    
    if (hpDecayInterval) { clearInterval(hpDecayInterval); hpDecayInterval = null; }
    if (fireInterval) { clearInterval(fireInterval); fireInterval = null; }
    for (let i = 0; i < 3; i++) { let c = createCard(getRandomRarity()); if (c) myCards.push(c); } 
    team = [0, 1, 2]; 
    normalizeMainCard();
}

let mbPhoneSaveTimer = null;
let mbPhoneSaveFlushActive = false;
var mbLastExitLocalSaveAt = 0;
var mbLastExitLocalSaveSlot = -1;
var mbLastExitLocalSaveGeneration = null;
let mbLastExpensiveProgressCheckAt = 0;
let mbLastDirtyAutosaveAt = 0;
let mbDirtyAutosaveIdlePending = false;
// Full-slot serialization blocks the main thread. Run routine dirty saves during
// browser idle time, and never write a save while a boss encounter is in progress.
const MB_DIRTY_AUTOSAVE_INTERVAL_MS = 5000;

function mbIsBossCombatActiveForAutosave() {
    try {
        var bossEnemyAlive = typeof currentEnemy !== "undefined" &&
            currentEnemy && currentEnemy.isBoss === true && Number(currentEnemy.hp) > 0;
        if (bossEnemyAlive && typeof arenaActive !== "undefined" && arenaActive === true) return true;

        // Unique boss arenas use their own activity flags rather than the standard arena loop.
        if (typeof livingStoneActive !== "undefined" && livingStoneActive === true) return true;
        if (typeof waystarActive !== "undefined" && waystarActive === true) return true;
        if (typeof rwbActive !== "undefined" && rwbActive === true) return true;
        if (window.antiSpiralBossActive === true) return true;
        if (window.livingStoneSuperActive === true) return true;
        if (window._uniqueSuperBossId === "kaido" ||
            window.__mbExclusiveBossMusicOwner === "kaido") return true;
    } catch (error) {
        // Fail closed: an uncertain encounter state must not trigger a heavy save.
        return true;
    }
    return false;
}

function mbScheduleDirtyAutosave() {
    if (mbDirtyAutosaveIdlePending || !window._needSave ||
        mbIsBossCombatActiveForAutosave()) return;
    mbDirtyAutosaveIdlePending = true;

    const scheduledSlot = currentSlot;
    const scheduledGeneration = mbLoadedSlotGeneration;
    const runAutosave = function () {
        mbDirtyAutosaveIdlePending = false;
        // Never let a delayed save write data into a different or reloaded slot.
        if (!window._needSave ||
            currentSlot !== scheduledSlot ||
            mbLoadedSlotOwner !== scheduledSlot ||
            mbLoadedSlotGeneration !== scheduledGeneration) return;
        saveAll();
    };

    if (typeof window.requestIdleCallback === "function") {
        window.requestIdleCallback(runAutosave, { timeout: 1800 });
    } else {
        window.setTimeout(runAutosave, 180);
    }
}

function mbFlushPendingPhoneSaveNow(force) {
    // Capture this before clearing it. The previous order made hadPendingTimer
    // permanently false, hiding a queued phone save from the flush logic.
    const hadPendingTimer = mbPhoneSaveTimer !== null;
    if (mbPhoneSaveTimer !== null) {
        clearTimeout(mbPhoneSaveTimer);
        mbPhoneSaveTimer = null;
    }
    if (currentSlot < 0 || currentSlot >= MB_SAVE_SLOT_COUNT) return false;
    if (!force && !window._needSave && !hadPendingTimer) return false;
    mbPhoneSaveFlushActive = true;
    try {
        return saveAll(true) === true;
    } finally {
        mbPhoneSaveFlushActive = false;
    }
}
window.MBFlushPendingPhoneSaveNow = mbFlushPendingPhoneSaveNow;

function saveAll(forceImmediate, isExitSave) {
    // Normal autosaves remain paused during boss encounters. A page-exit save
    // is different: persist the latest local progress before the browser closes.
    if (!isExitSave && mbIsBossCombatActiveForAutosave()) {
        window._needSave = true;
        if (mbPhoneSaveTimer !== null) {
            clearTimeout(mbPhoneSaveTimer);
            mbPhoneSaveTimer = null;
        }
        return false;
    }
    if (mbSlotDeleteInProgress || currentSlot < 0) return false;
    if (!mbIsSlotWriteAllowed(currentSlot)) {
        console.error("[MB save] Автосохранение заблокировано: активный слот не владеет загруженным игровым состоянием.", {
            currentSlot: currentSlot, loadedSlotOwner: mbLoadedSlotOwner
        });
        return false;
    }
    if (mbCloudRecoveryPendingSlot === currentSlot) return;

    // Save checkpoint progress independently before attempting the large slot write.
    mbPersistCheckpointSnapshot(currentSlot);

    const phoneMode = !!(window.MBIsPhoneGraphicsMode && window.MBIsPhoneGraphicsMode());
    if (phoneMode && forceImmediate !== true && !mbPhoneSaveFlushActive) {
        window._needSave = true;
        if (mbPhoneSaveTimer === null) {
            mbPhoneSaveTimer = window.setTimeout(function () {
                mbPhoneSaveTimer = null;
                mbPhoneSaveFlushActive = true;
                try { saveAll(true); }
                finally { mbPhoneSaveFlushActive = false; }
            }, 350);
        }
        return;
    }

    if (mbPhoneSaveTimer !== null) {
        clearTimeout(mbPhoneSaveTimer);
        mbPhoneSaveTimer = null;
    }

    // Scanning every owned card for lifetime stats and title unlocks on every
    // saveAll() made combat autosaves increasingly expensive for large collections.
    // These checks do not need per-click precision; run them at most once per 10 seconds.
    const runExpensiveProgressChecks = Date.now() - mbLastExpensiveProgressCheckAt >= 10000;
    if (runExpensiveProgressChecks) {
        mbLastExpensiveProgressCheckAt = Date.now();
        if (phoneMode && typeof window.MBSyncMasteryTitleUnlocks === 'function') {
            // The phone stats reader intentionally skips this scan, so do it here once.
            window.MBSyncMasteryTitleUnlocks();
        }
        if (typeof window.MBCheckAchievementTitleUnlocks !== 'function') {
            mbStatsObserveCurrentState();
            if (!phoneMode && typeof window.MBSyncMasteryTitleUnlocks === 'function') {
                window.MBSyncMasteryTitleUnlocks();
            }
        }
    }

    slotData.myCards = myCards;
    slotData.unlockedPatches = window.MBPatches ? window.MBPatches.getUnlocked() : (slotData.unlockedPatches || []);
    slotData.team = team; 
    slotData.afkTeam = afkTeam; 
    slotData.points = points; 
    slotData.titleRewardLedger = Array.isArray(slotData.titleRewardLedger) ? slotData.titleRewardLedger : [];
    slotData.wave = wave; 
    slotData.playerHp = playerHp; 
    if (activeBuffs && typeof activeBuffs === "object") delete activeBuffs["afkWavesX100"];
    slotData.activeBuffs = activeBuffs; 
    slotData.characterDropPotion = mbCharacterDropPotion;
    slotData.rarityDropPotion = mbRarityDropPotion;
    slotData.mode = mode; 
    slotData.defeatHistory = defeatHistory; 
    slotData.shopItems = shopItems; 
    slotData.shopRefreshTime = shopRefreshTime;
    slotData.lastCardClaimTime = lastCardClaimTime;
    slotData.upgrades = upgrades; 
    slotData.freeSpins = freeSpins; 
    slotData.lastFreeSpinReset = lastFreeSpinReset;
    slotData.fatigue = fatigue; 
    slotData.achievements = achievements; 
    slotData.totalWins = totalWins; 
    slotData.playerLevel = playerLevel; 
    slotData.playerExp = playerExp; 
    slotData.discoveredCards = discoveredCards; 
    slotData.hasSukunaFingers = hasSukunaFingers; 
    slotData.sukunaTarget = sukunaTarget;
    slotData.sukunaExpireTime = sukunaExpireTime;
    slotData.deathNoteTarget = deathNoteTarget; 
    slotData.skipUsed = skipUsed; 
    slotData.hasFireArtifact = hasFireArtifact; 
    slotData.hasCompoundV = hasCompoundV; 
    slotData.usedCodes = usedCodes;
    slotData.darkSoulsGuaranteedDeaths = Math.max(0, Math.floor(Number(darkSoulsGuaranteedDeaths) || 0)); 
    // Do not persist moderator access in client-controlled save data.
    delete slotData.moderUnlocked;
    delete slotData.moderAccessVersion; 
    slotData.afkWavesCompleted = afkWavesCompleted; 
    slotData.afkWinsCompleted = afkWinsCompleted || 0;
    slotData.highestCheckpoint = highestCheckpoint; 
    slotData.highestWaveReached = highestWaveReached;
    slotData.starGachaUnlocked = starGachaUnlocked;
    slotData.rebirthCount = rebirthCount; 
    slotData.rebirthStats = rebirthStats; 
    slotData.gameStatsCurrentRebirth = gameStatsCurrentRebirth;
    slotData.gameStatsLifetime = gameStatsLifetime;
    slotData.activeCheckpoint = activeCheckpoint; 
    slotData.autoSellSettings = autoSellSettings; 
    slotData.purchasedAutoSell = purchasedAutoSell; 
    slotData.autoRest = autoRest;
    slotData.autoDuplicateSellRules = Array.isArray(window.autoDuplicateSellRules) ? window.autoDuplicateSellRules.map(function(rule) { return { mode: rule.mode, target: rule.target, keep: rule.keep, active: rule.active !== false }; }) : []; 
    delete slotData.abilityUpgradeLevel;
    slotData.afkFarmUpgradeLevel = afkFarmUpgradeLevel;
    slotData.cosmicGarouRetainedWins = cosmicGarouRetainedWins;
    slotData.recentCosmicGarouTeam = recentCosmicGarouTeam.slice(-5); 
    slotData.evoProgress = evoProgress; 
    slotData.dekusNerfWaves = dekusNerfWaves; 
    slotData.newcomerBonus = newcomerBonus; 
    slotData.newcomerBonusEnd = newcomerBonusEnd;
    slotData.newcomerDamageBonusEnd = newcomerDamageBonusEnd;
    slotData.totalClicks = totalClicks; 
    slotData.totalCardsObtained = totalCardsObtained; 
    slotData.maxPoints = maxPoints; 
    slotData.gameCompleted = gameCompleted; 
    slotData.defeatedBosses = defeatedBosses; 
    
    slotData.evolutionUnlocked = slotData.evolutionUnlocked === true ||
        (typeof defeatedBosses !== 'undefined' && Array.isArray(defeatedBosses) && defeatedBosses.includes(500)) ||
        (typeof window !== 'undefined' && window.waystarOwesDebt === true) ||
        slotData.waystarOwesDebt === true;
    slotData.waystarOwesDebt = (typeof window !== 'undefined' && window.waystarOwesDebt === true);
    slotData.waystarDefeatedThisRun = (typeof window !== 'undefined' && window.waystarDefeatedThisRun === true);
    slotData.waystarLuffyQuestActive = slotData.waystarLuffyQuestActive === true;
    slotData.waystarLuffyQuestCompleted = slotData.waystarLuffyQuestCompleted === true;
    slotData.waystarMercyDecisionVersion = 1;
    slotData.level7CardId = (typeof window !== 'undefined' && window._level7CardId) || null;
    
    slotData.gachaDailyLimits = gachaDailyLimits;
    slotData.gachaDailyMax = gachaDailyMax;
    slotData.legendaryGachaTokens = legendaryGachaTokens;
    slotData.secretGachaTokens = secretGachaTokens;
    slotData.starGachaTokens = starGachaTokens;
    slotData.starGachaRewardCheckedBosses = starGachaRewardCheckedBosses;
    slotData.lastGachaReset = lastGachaReset;
    slotData.gachaLimitCooldownAt = gachaLimitCooldownAt;
    slotData.mbCollectionTimedGachaVersion = 1;
    slotData.mbCommonGachaExperience = Math.max(0, Math.min(250, Math.floor(Number(mbCommonGachaExperience) || 0)));
    slotData.mbCommonGachaPity = {
        rare: Math.max(0, Math.min(10000, Math.floor(Number(mbCommonGachaPity && mbCommonGachaPity.rare) || 0))),
        superRare: Math.max(0, Math.min(10000, Math.floor(Number(mbCommonGachaPity && mbCommonGachaPity.superRare) || 0))),
        epic: Math.max(0, Math.min(10000, Math.floor(Number(mbCommonGachaPity && mbCommonGachaPity.epic) || 0))),
        mythic: Math.max(0, Math.min(10000, Math.floor(Number(mbCommonGachaPity && mbCommonGachaPity.mythic) || 0)))
    };
    slotData.challenges = challenges;
    slotData.lastChallengeReset = lastChallengeReset;
    slotData.afkActive = afkActive;
    slotData.afkCurrentWave = afkCurrentWave;
    slotData.lastSaveTime = Date.now();
    slotData.mainCardIndex = mainCardIndex;
    slotData.nickname = slotData.nickname || loadSlotMeta(currentSlot).nickname;
    slotData.dailyRewards = dailyRewards;
    slotData.passData = passData;
    slotData.teamPresets = teamPresets;
    slotData.afkTeamPresets = afkTeamPresets;
    if (typeof getPowerPoints === 'function') slotData.powerPoints = getPowerPoints();
    if (typeof saveInventory === 'function') slotData.inventory = saveInventory();
    if (typeof window.MBJeppeQuestPrepareSave === "function") window.MBJeppeQuestPrepareSave();
    
    if (typeof window.getResourcesData === 'function') slotData.resources = window.getResourcesData();
    if (typeof window.getEquipmentData === 'function') slotData.equipment = window.getEquipmentData();
    
    if (runExpensiveProgressChecks && typeof window.MBCheckAchievementTitleUnlocks === 'function') {
        window.MBCheckAchievementTitleUnlocks();
    }
    var localSaveSucceeded = saveGameToSlot(currentSlot);
    if (!localSaveSucceeded) {
        // Keep the dirty flag and do not send a stale snapshot to cloud.
        window._needSave = true;
        if (typeof mbCloudStatus === 'function') {
            mbCloudStatus('Локальное сохранение не записано. Проверь свободное место в хранилище браузера; облако не будет синхронизировать старые данные.', 'error');
        }
        return false;
    }
    window._needSave = false;
    // Exit saves are local-first and must not schedule background cloud/stat
    // requests that are likely to be cancelled as the page is destroyed.
    if (!isExitSave && window.MBClans && typeof window.MBClans.syncGameStats === "function") {
        window.MBClans.syncGameStats();
    }
    if (!isExitSave && typeof mbScheduleCloudSave === 'function') mbScheduleCloudSave();
    return true;
}

// Idempotent delivery of one-time achievement-title rewards.
window.MBCanReceiveTitleRewardPoints = function () {
    try {
        var onlineUserId=window.MBClans&&typeof window.MBClans.getCurrentUserId==='function'?window.MBClans.getCurrentUserId():null;
        return !!onlineUserId&&typeof currentSlot!=='undefined'&&currentSlot>=0&&currentSlot<MB_SAVE_SLOT_COUNT&&typeof slotData!=='undefined'&&!!slotData&&typeof points!=='undefined'&&typeof saveAll==='function'&&!(typeof mbCloudRecoveryPendingSlot!=='undefined'&&mbCloudRecoveryPendingSlot===currentSlot);
    } catch (_error) { return false; }
};
window.MBGrantAchievementTitleRewards = function (reward,titleId) {
    var allowedRewards={"wave_100":{"stars":1000,"powerPoints":5,"freeSpins":0,"legendarySpins":0,"secretSpins":0},"boss_hunter":{"stars":7500,"powerPoints":100,"freeSpins":1,"legendarySpins":1,"secretSpins":0},"collector":{"stars":10000,"powerPoints":250,"freeSpins":1,"legendarySpins":0,"secretSpins":0},"champion":{"stars":15000,"powerPoints":300,"freeSpins":1,"legendarySpins":1,"secretSpins":0},"reborn":{"stars":10000,"powerPoints":200,"freeSpins":1,"legendarySpins":0,"secretSpins":0},"multiverse_legend":{"stars":100000,"powerPoints":1000,"freeSpins":2,"legendarySpins":1,"secretSpins":1},"wave_200":{"stars":3000,"powerPoints":10,"freeSpins":0,"legendarySpins":0,"secretSpins":0},"wave_300":{"stars":5000,"powerPoints":25,"freeSpins":1,"legendarySpins":0,"secretSpins":0},"wave_500":{"stars":10000,"powerPoints":50,"freeSpins":0,"legendarySpins":1,"secretSpins":0},"wave_750":{"stars":15000,"powerPoints":100,"freeSpins":1,"legendarySpins":0,"secretSpins":0},"wave_1500":{"stars":50000,"powerPoints":500,"freeSpins":0,"legendarySpins":1,"secretSpins":0},"wave_2000":{"stars":75000,"powerPoints":750,"freeSpins":2,"legendarySpins":1,"secretSpins":0},"wave_5000":{"stars":250000,"powerPoints":2500,"freeSpins":0,"legendarySpins":1,"secretSpins":1},"wave_10000":{"stars":1000000,"powerPoints":10000,"freeSpins":5,"legendarySpins":2,"secretSpins":1},"bosses_1":{"stars":1000,"powerPoints":5,"freeSpins":0,"legendarySpins":0,"secretSpins":0},"bosses_5":{"stars":2500,"powerPoints":10,"freeSpins":1,"legendarySpins":0,"secretSpins":0},"bosses_25":{"stars":5000,"powerPoints":50,"freeSpins":1,"legendarySpins":1,"secretSpins":0},"bosses_50":{"stars":10000,"powerPoints":100,"freeSpins":0,"legendarySpins":1,"secretSpins":0},"bosses_100":{"stars":25000,"powerPoints":250,"freeSpins":0,"legendarySpins":1,"secretSpins":0},"bosses_250":{"stars":100000,"powerPoints":1000,"freeSpins":1,"legendarySpins":1,"secretSpins":1},"bosses_500":{"stars":1000000,"powerPoints":10000,"freeSpins":2,"legendarySpins":2,"secretSpins":1},"wins_1":{"stars":1000,"powerPoints":5,"freeSpins":0,"legendarySpins":0,"secretSpins":0},"wins_50":{"stars":5000,"powerPoints":50,"freeSpins":1,"legendarySpins":0,"secretSpins":0},"wins_100":{"stars":15000,"powerPoints":150,"freeSpins":0,"legendarySpins":1,"secretSpins":0},"wins_250":{"stars":30000,"powerPoints":300,"freeSpins":1,"legendarySpins":1,"secretSpins":0},"wins_500":{"stars":150000,"powerPoints":1500,"freeSpins":0,"legendarySpins":1,"secretSpins":0},"wins_1000":{"stars":500000,"powerPoints":5000,"freeSpins":0,"legendarySpins":1,"secretSpins":1},"cards_100":{"stars":2500,"powerPoints":20,"freeSpins":1,"legendarySpins":0,"secretSpins":0},"cards_250":{"stars":5000,"powerPoints":50,"freeSpins":1,"legendarySpins":0,"secretSpins":0},"cards_500":{"stars":25000,"powerPoints":250,"freeSpins":1,"legendarySpins":1,"secretSpins":0},"cards_1000":{"stars":250000,"powerPoints":2500,"freeSpins":2,"legendarySpins":1,"secretSpins":1},"rebirth_1":{"stars":5000,"powerPoints":50,"freeSpins":0,"legendarySpins":0,"secretSpins":0},"rebirth_10":{"stars":15000,"powerPoints":150,"freeSpins":1,"legendarySpins":0,"secretSpins":0},"rebirth_25":{"stars":50000,"powerPoints":500,"freeSpins":0,"legendarySpins":1,"secretSpins":0},"rebirth_50":{"stars":150000,"powerPoints":1500,"freeSpins":2,"legendarySpins":1,"secretSpins":0},"rebirth_100":{"stars":500000,"powerPoints":5000,"freeSpins":0,"legendarySpins":2,"secretSpins":1},"clicks_1000":{"stars":1000,"powerPoints":5,"freeSpins":0,"legendarySpins":0,"secretSpins":0},"clicks_10000":{"stars":5000,"powerPoints":20,"freeSpins":1,"legendarySpins":0,"secretSpins":0},"clicks_50000":{"stars":15000,"powerPoints":50,"freeSpins":1,"legendarySpins":0,"secretSpins":0},"clicks_100000":{"stars":50000,"powerPoints":250,"freeSpins":0,"legendarySpins":1,"secretSpins":0},"clicks_1000000":{"stars":500000,"powerPoints":2500,"freeSpins":0,"legendarySpins":1,"secretSpins":1},"multiverse_parasite":{"stars":100000,"powerPoints":1000,"freeSpins":2,"legendarySpins":1,"secretSpins":1},"overqualified":{"stars":150000,"powerPoints":1500,"freeSpins":1,"legendarySpins":1,"secretSpins":1},"rebirth_loop":{"stars":500000,"powerPoints":5000,"freeSpins":2,"legendarySpins":1,"secretSpins":1},"card_singularity":{"stars":500000,"powerPoints":5000,"freeSpins":2,"legendarySpins":1,"secretSpins":1},"final_chairman":{"stars":2500000,"powerPoints":25000,"freeSpins":5,"legendarySpins":2,"secretSpins":1}};
    var legacyRewards={"wave_500":200,"bosses_100":350,"wins_250":400,"cards_500":500,"rebirth_25":750,"clicks_100000":300,"multiverse_legend":1000,"multiverse_parasite":2000,"overqualified":1000,"rebirth_loop":1200,"card_singularity":1500,"final_chairman":5000};
    titleId=String(titleId||'');
    if(!window.MBCanReceiveTitleRewardPoints()||!Object.prototype.hasOwnProperty.call(allowedRewards,titleId))return false;
    var ledger=Array.isArray(slotData.titleRewardLedger)?slotData.titleRewardLedger.slice():[];
    if(ledger.indexOf(titleId)!==-1)return true;
    reward=reward&&typeof reward==='object'?reward:{};
    var received={stars:Math.floor(Number(reward.stars)||0),powerPoints:Math.floor(Number(reward.powerPoints)||0),freeSpins:Math.floor(Number(reward.freeSpins)||0),legendarySpins:Math.floor(Number(reward.legendarySpins)||0),secretSpins:Math.floor(Number(reward.secretSpins)||0)};
    var expected=allowedRewards[titleId];
    var matchesNew=Object.keys(expected).every(function(key){return received[key]===expected[key];});
    var matchesLegacy=legacyRewards[titleId]===received.stars&&received.powerPoints===0&&received.freeSpins===0&&received.legendarySpins===0&&received.secretSpins===0;
    if(!matchesNew&&!matchesLegacy)return false;
    if(received.powerPoints>0&&(typeof window.getPowerPoints!=='function'||typeof window.setPowerPoints!=='function'))return false;
    points=Math.max(0,Number(points)||0)+received.stars;
    if(typeof maxPoints!=='undefined')maxPoints=Math.max(Number(maxPoints)||0,points);
    if(received.powerPoints>0)window.setPowerPoints(Math.max(0,Number(window.getPowerPoints())||0)+received.powerPoints);
    freeSpins=Math.max(0,Number(freeSpins)||0)+received.freeSpins;
    legendaryGachaTokens=Math.max(0,Number(legendaryGachaTokens)||0)+received.legendarySpins;
    secretGachaTokens=Math.max(0,Number(secretGachaTokens)||0)+received.secretSpins;
    ledger.push(titleId);slotData.titleRewardLedger=ledger;
    saveAll();
    if(typeof renderPoints==='function')renderPoints();
    if(typeof renderPowerPoints==='function')renderPowerPoints();
    if(typeof renderGachaTab==='function')renderGachaTab();
    if(typeof showFloatingText==='function')showFloatingText('🎁 Титул: +'+received.stars.toLocaleString()+' ⭐ и ресурсы!','#ffd700');
    return true;
};
window.MBGrantTitleRewardPoints = function (amount,titleId) {
    return window.MBGrantAchievementTitleRewards({stars:Number(amount)||0,powerPoints:0,freeSpins:0,legendarySpins:0,secretSpins:0},titleId);
};

// ========== ИГРОВЫЕ ПЕРЕМЕННЫЕ ==========
let myCards=[],team=[],afkTeam=[],points=100,wave=1,playerHp=100,currentEnemy=null,clicksSinceLastCounter=0,activeBuffs={},defeatHistory=[],mode="normal",shopItems=[null,null,null],shopRefreshTime=null,lastCardClaimTime=null,freeSpins=5,lastFreeSpinReset=null,fatigue=0,achievements={win10:false,win50:false,win100:false,win500:false,win1000:false,legendaryTeam:false,secretTeam:false,level20:false,level50:false,rebirth3:false,rebirth5:false,allCommon:false,allRare:false,points10k:false,points50k:false,points100k:false,totalClicks1k:false,totalClicks10k:false,bossNoDamage:false,sellCard100:false},totalWins=0,playerLevel=1,playerExp=0,resurrectedThisFight=false,firstAttackThisFight=true,hasSukunaFingers=false,sukunaTarget=null,sukunaExpireTime=0,deathNoteTarget=null,afkActive=false,afkTimer=null,afkWavesCompleted=0,afkWinsCompleted=0,afkCurrentWave=1,usedCodes=[],darkSoulsGuaranteedDeaths=0,moderUnlocked=false,discoveredCards=[],highestCheckpoint=1;
let highestWaveReached = 1;
let starGachaUnlocked = false;
let rebirthCount=0, rebirthStats=[], activeCheckpoint=0, autoSellSettings={"Обычная":false,"Редкая":false,"Сверх редкая":false,"Эпик":false,"Мифическая":false,"Легендарная":false}, purchasedAutoSell={"Обычная":false,"Редкая":false,"Сверх редкая":false,"Эпик":false,"Мифическая":false,"Легендарная":false}, autoRest={active:false,threshold:90,purchased:false};
let afkFarmUpgradeLevel=0;
var mbAfkFarmUpgradeBackupNeedsSave = false;
function mbAfkFarmUpgradeStorageKey(){
    var slot = typeof currentSlot !== "undefined" ? Number(currentSlot) : -1;
    return Number.isInteger(slot) && slot >= 0 && slot < MB_SAVE_SLOT_COUNT
        ? "cgV20_afkFarmUpgrade_slot_" + slot
        : null;
}
function mbPersistAfkFarmUpgradeBackup(level, rebirth){
    var key = mbAfkFarmUpgradeStorageKey();
    if (!key) return false;
    var safeLevel = Math.max(0, Math.min(5, Math.floor(Number(level) || 0)));
    var safeRebirth = Math.max(0, Math.floor(Number(rebirth) || 0));
    try {
        localStorage.setItem(key, JSON.stringify({ level: safeLevel, rebirthCount: safeRebirth }));
        return true;
    } catch (_error) { return false; }
}
function mbRestoreAfkFarmUpgradeBackup(savedLevel, savedRebirth){
    var level = Math.max(0, Math.min(5, Math.floor(Number(savedLevel) || 0)));
    var rebirth = Math.max(0, Math.floor(Number(savedRebirth) || 0));
    var key = mbAfkFarmUpgradeStorageKey();
    if (!key) return level;
    try {
        var raw = localStorage.getItem(key);
        if (raw) {
            var backup = JSON.parse(raw);
            if (backup && Number(backup.rebirthCount) === rebirth) {
                var backupLevel = Math.max(0, Math.min(5, Math.floor(Number(backup.level) || 0)));
                if (backupLevel > level) mbAfkFarmUpgradeBackupNeedsSave = true;
                level = Math.max(level, backupLevel);
            } else {
                // A backup from a previous rebirth must never restore old AFK upgrades.
                localStorage.removeItem(key);
            }
        }
    } catch (_error) {
        try { localStorage.removeItem(key); } catch (_ignored) {}
    }
    mbPersistAfkFarmUpgradeBackup(level, rebirth);
    return level;
}
window.addEventListener("mb:slot-ready", function () {
    if (!mbAfkFarmUpgradeBackupNeedsSave) return;
    mbAfkFarmUpgradeBackupNeedsSave = false;
    if (typeof slotData !== "undefined" && slotData) {
        slotData.afkFarmUpgradeLevel = afkFarmUpgradeLevel;
        if (typeof saveAll === "function") saveAll(true);
    }
});
const AFK_FARM_UPGRADE_COSTS=[20000,50000,75000,100000];
function getAfkFarmCost(){const nextLevel=afkFarmUpgradeLevel+1;return nextLevel===5?Math.max(1000000,Math.floor(Math.max(0,Number(points)||0)*.5)):AFK_FARM_UPGRADE_COSTS[nextLevel-1]}
function getAfkTeamPowerMultiplier() {
    return afkFarmUpgradeLevel >= 5 ? 1 : 0.8;
}
function getAfkFarmBaseTickIntervalMs() {
    return afkFarmUpgradeLevel >= 2 ? 1000 : 2000;
}
function getAfkFarmTickIntervalMs() {
    return getAfkFarmBaseTickIntervalMs();
}
function getAfkMaxOfflineSeconds() {
    return afkFarmUpgradeLevel >= 1 ? 14400 : 7200;
}
function getAfkCardDropChance(baseChance) {
    return Math.min(1, Math.max(0, Number(baseChance) || 0) * (afkFarmUpgradeLevel >= 4 ? 10 : 1));
}
function getAfkPassiveModifiers(isBoss) {
    const defaults = { dmgMult: 1, takenMult: 1, bossBonus: 0, hpMult: 1 };
    if (afkFarmUpgradeLevel < 3 || !Array.isArray(afkTeam) || !afkTeam.length) return defaults;
    const oldTeam = team, oldEnemy = currentEnemy, oldFatigue = fatigue;
    const oldBossSupport = bossSupportUsedThisFight;
    const oldZeno = window.hasZenoInTeam;
    try {
        team = afkTeam;
        currentEnemy = { isBoss: !!isBoss, hp: 1, maxHp: 1, damage: 0 };
        // Do not spend main-game fatigue while evaluating boss-support abilities.
        bossSupportUsedThisFight = true;
        return getPassiveModifiers() || defaults;
    } catch (e) {
        return defaults;
    } finally {
        team = oldTeam;
        currentEnemy = oldEnemy;
        fatigue = oldFatigue;
        bossSupportUsedThisFight = oldBossSupport;

        window.hasZenoInTeam = oldZeno;
    }
}
function getAfkFarmHitDamage(afkWave, baseDamage, enemyHp) {
    let damage = Math.max(1, Math.floor(Number(baseDamage) || 1));
    if (afkFarmUpgradeLevel < 3) return damage;
    const isBoss = Number(afkWave) % 10 === 0;
    const modifiers = getAfkPassiveModifiers(isBoss);
    damage = Math.max(1, Math.floor(damage * (Number(modifiers.dmgMult) || 1)));
    if (isBoss && Number(modifiers.bossBonus) > 0) damage = Math.floor(damage * (1 + Number(modifiers.bossBonus)));
    let oneShotChance = 0;
    let critChance = upgrades.crit.level * upgrades.crit.increment;
    for (const index of afkTeam) {
        const card = myCards[index];
        if (!card || !card.ability) continue;
        const ability = card.ability;
        if (typeof hasMasteryAbility === "function" && !hasMasteryAbility(card)) continue;
        if (ability.type === "oneShot" || (ability.type === "nonBossOneShot" && !isBoss)) oneShotChance += Math.max(0, Number(ability.chance) || 0);
        if (ability.type === "critChance") critChance += Math.max(0, Number(ability.value) || 0);
        if (ability.type === "damageMultChance" && Math.random() < Math.min(1, Math.max(0, Number(ability.chance) || 0))) {
            damage = Math.floor(damage * Math.max(1, Number(ability.mult) || 1));
        }
    }
    if (oneShotChance > 0 && Math.random() < Math.min(1, oneShotChance)) return Math.max(1, Number(enemyHp) || damage);
    if (critChance > 0 && Math.random() < Math.min(1, critChance)) damage *= 2;
    let bleedBonus = 0;
    afkTeam.forEach(index => {
        const card = myCards[index], status = card && card.statusAbility;
        if (!status || status.type !== "bleed") return;
        if (typeof hasMasteryStatus === "function" && !hasMasteryStatus(card)) return;
        bleedBonus += Math.max(0, Number(status.value) || 0);
    });
    if (bleedBonus > 0) damage = Math.floor(damage * (1 + Math.min(2, bleedBonus)));
    return Math.max(1, damage);
}
function getAfkIncomingDamageMultiplier(afkWave) {
    if (afkFarmUpgradeLevel < 3) return 1;
    const modifiers = getAfkPassiveModifiers(Number(afkWave) % 10 === 0);
    return Math.max(0.01, Number(modifiers.takenMult) || 1);
}
function getAfkTeamWinHealPercent() {
    if (afkFarmUpgradeLevel < 3) return 0;
    let heal = 0;
    if (afkTeam.some(index => {
        const card = myCards[index];
        return card && card.ability && card.ability.type === "teamHealOnWave" &&
            (typeof hasMasteryAbility !== "function" || hasMasteryAbility(card));
    })) heal = Math.max(heal, 0.02);
    if (afkTeam.some(index => {
        const card = myCards[index];
        return card && card.ability && card.ability.type === "sevenSpecial" &&
            (typeof hasMasteryAbility !== "function" || hasMasteryAbility(card));
    })) heal = Math.max(heal, 0.05);
    afkTeam.forEach(index => {
        const card = myCards[index];
        const passive = card && (card.passiveAbility || card.ability);
        if (!passive || passive.type !== "healOnWin") return;
        if (typeof hasMasteryAbility === "function" && !hasMasteryAbility(card)) return;
        heal += Math.max(0, Number(passive.percent) || 0);
    });
    if (afkTeam.some(index => myCards[index] && myCards[index].name === "ДИО Over Heaven" &&
        (typeof hasMasteryAbility !== "function" || hasMasteryAbility(myCards[index])))) heal += 0.01;
    if (afkTeam.some(index => myCards[index] && myCards[index].name === "Белоус" &&
        (typeof hasMasteryAbility !== "function" || hasMasteryAbility(myCards[index])))) heal += 0.01;
    return Math.min(0.5, heal);
}
function afkTeamCanResurrect() {
    if (afkFarmUpgradeLevel < 3) return false;
    for (const index of afkTeam) {
        const card = myCards[index];
        if (!card) continue;
        const mastered = typeof hasMasteryAbility !== "function" || hasMasteryAbility(card);
        if (mastered && card.name === "Белоус" && Math.random() < 0.03) return true;
        if (mastered && card.ability && card.ability.type === "resurrect" &&
            Math.random() < Math.min(1, Math.max(0, Number(card.ability.chance) || 0))) return true;
    }
    return false;
}
function buyAfkFarmUpgrade(){if(playerLevel<20||afkFarmUpgradeLevel>=5)return;const cost=getAfkFarmCost();if(mode!=="moder"&&points<cost)return;if(mode!=="moder")points-=cost;afkFarmUpgradeLevel++;mbPersistAfkFarmUpgradeBackup(afkFarmUpgradeLevel,rebirthCount);if(typeof slotData!=="undefined"&&slotData)slotData.afkFarmUpgradeLevel=afkFarmUpgradeLevel;if(typeof renderAfkTeam==="function")renderAfkTeam();saveAll(true);renderAfkFarmUpgrades();renderPoints();if(typeof showFloatingText==="function")showFloatingText("АФК-фарм улучшен: "+afkFarmUpgradeLevel+"/5","#2ecc71")}
function renderAfkFarmUpgrades() {
    const el = document.getElementById("afkFarmUpgradeItems");
    if (!el) return;
    const names = [
        "⏳ Лимит фарма до 4 часов",
        "⚡ Клик каждую секунду",
        "✨ Способности персонажей",
        "🎴 Шанс карт ×10",
        "🔥 100% силы команды"
    ];
    const descriptions = [
        "Максимум офлайн-фарма увеличивается с 2 до 4 часов.",
        "АФК-команда атакует каждую 1 секунду вместо 2.",
        "Пассивные боевые способности и личные эффекты карт работают во время фарма.",
        "Шанс выпадения карты за победу в АФК увеличивается в 10 раз.",
        "Снимает 20%-й штраф с урона и здоровья АФК-команды. Цена: 50% звёзд, минимум 1 000 000⭐."
    ];
    const level = Math.max(0, Math.min(5, Number(afkFarmUpgradeLevel) || 0));
    const unlocked = playerLevel >= 20;
    if (!unlocked && level === 0) {
        el.innerHTML = '<div style="padding:12px;border-radius:10px;background:rgba(0,0,0,.22);color:#aaa;font-size:12px;text-align:center;">🔒 Прокачка АФК-фарма откроется на 20 уровне игрока.</div>';
        return;
    }
    let headerStatus = unlocked ? "Прокачка доступна" : "Купленные улучшения сохранены · новые покупки с 20 уровня";
    let html = '<div style="font-size:12px;color:#aaa;margin-bottom:8px;">Уровень ' + level + '/5 · ' + headerStatus + '</div>';
    for (let i = 0; i < 5; i++) {
        const done = level > i;
        const current = level === i;
        const cost = current ? getAfkFarmCost() : 0;
        const canPay = mode === "moder" || points >= cost;
        const lockedText = !unlocked ? "🔒 Новые покупки с 20 уровня" : "🔒 Сначала предыдущий уровень";
        const price = done ? "✅ Куплено" : current ? (unlocked ? Number(cost).toLocaleString("ru-RU") + "⭐" : "🔒 Требуется 20 уровень") : lockedText;
        html += '<div class="upgrade-item" style="margin:8px 0;' + (current && unlocked ? 'border-color:rgba(46,204,113,.4);' : '') + '">';
        html += '<div style="flex:1;"><b>' + (done ? '✅ ' : (i + 1) + '. ') + names[i] + '</b><br><small>' + descriptions[i] + '</small>';
        html += (!done && current && !canPay && unlocked ? '<br><small style="color:#ff7777;">Не хватает звёзд</small>' : '') + '</div>';
        if (done) {
            html += '<span style="color:#7fffb0;font-size:11px;">Куплено</span>';
        } else if (current) {
            html += '<button class="btn btn-primary" onclick="buyAfkFarmUpgrade()" ' + (!unlocked || !canPay ? 'disabled' : '') + '>Купить · ' + price + '</button>';
        } else {
            html += '<span style="font-size:10px;color:#aaa;text-align:right;">' + price + '</span>';
        }
        html += '</div>';
    }
    el.innerHTML = html;
}
window.buyAfkFarmUpgrade=buyAfkFarmUpgrade;window.renderAfkFarmUpgrades=renderAfkFarmUpgrades;window.buyAfkFarmUpgrade=buyAfkFarmUpgrade;window.renderAfkFarmUpgrades=renderAfkFarmUpgrades;
// Diminishing returns for permanent per-victory card growth.
function mbGetDiminishingGrowthIncrement(baseGrowth, accumulatedBonus) {
    const growth = Math.max(0, Number(baseGrowth) || 0);
    const bonus = Math.max(0, Number(accumulatedBonus) || 0);
    return growth * Math.max(0.10, 1 / (1 + bonus));
}
function mbGetDiminishingGrowthBonus(baseGrowth, wins) {
    const growth = Math.max(0, Number(baseGrowth) || 0);
    const count = Math.max(0, Math.floor(Number(wins) || 0));
    let bonus = 0;
    let i = 0;
    for (; i < count && bonus < 9; i++) bonus += mbGetDiminishingGrowthIncrement(growth, bonus);
    if (i < count) bonus += (count - i) * growth * 0.10;
    return bonus;
}
window.MBGetDiminishingGrowthBonus = mbGetDiminishingGrowthBonus;

let cosmicGarouRetainedWins = 0;
let recentCosmicGarouTeam = [];
let evoProgress = { wavesSaitamaGarou:0, damageGarpKuzan:0, luffyKingUnlocked:false, sgUnlocked:false, gkUnlocked:false, sevenUnlocked:false, williamUnlocked:false, oneShotCount:0 };
let upgrades={damage:{level:0,baseCost:25,increment:2,name:"💪 Сила удара",reqLevel:1},hp:{level:0,baseCost:25,increment:5,name:"❤️ Живучесть",reqLevel:1},crit:{level:0,baseCost:8,increment:0.001,name:"⚡ Крит. шанс",reqLevel:5},fatigueResist:{level:0,baseCost:10,increment:0.001,name:"💪 Сопр. усталости",reqLevel:10}};

// Суммарный бонус улучшения. Для силы первые 25 уровней дают +2,
// следующие 25 — +3, затем +4 и так далее.
function getUpgradeTotalValue(k) {
    var upgrade = upgrades[k];
    if (!upgrade) return 0;
    var level = Math.max(0, Math.floor(Number(upgrade.level) || 0));
    if (k === "hp") {
        // Здоровье: каждые 150 уровней прибавка растёт на 1,
        // но не превышает +4 за уровень.
        var hpTotal = 0;
        for (var hpTier = 0; hpTier < Math.ceil(level / 150); hpTier++) {
            var hpCount = Math.max(0, Math.min(150, level - hpTier * 150));
            hpTotal += hpCount * Math.min(4, 1 + hpTier);
        }
        return hpTotal;
    }
    if (k !== "damage") return level * upgrade.increment;

    // Сила: первые 100 уровней дают +2 за уровень,
    // следующие 100 — +3, затем +4, +5 и так далее без затухания.
    var total = 0;
    for (var tier = 0; tier < Math.ceil(level / 100); tier++) {
        var count = Math.max(0, Math.min(100, level - tier * 100));
        total += count * (2 + tier);
    }
    return total;
}
window.getUpgradeTotalValue = getUpgradeTotalValue;

const REBIRTH_REQUIREMENTS = [
    { wave: 200,  bossName: "Живой камень" },
    { wave: 500,  bossName: "Путеводная Звезда" },
    { wave: 650,  bossName: "Король Смерти" },
    { wave: 800,  bossName: "Астарот" },
    { wave: 1000, bossName: "Император Хаоса" }
];

let enemyStatuses = { fireTicks:0, fireCharges:0, firePercent:0, fireDamage:0, poisonDamage:0, bleedMult:1.0, freezeStacks:0, shockChance:0, blindStacks:0 };
let hasFireArtifact = false, hasCompoundV = {}, skipUsed = false, dekusNerfWaves = 0, currentDialog = null;
let challenges = [], lastChallengeReset = null;
const MB_CHALLENGE_VERSION = 7;
const MB_CHALLENGE_INTERVAL_MS = 12 * 60 * 60 * 1000;
const MB_CHALLENGE_COUNT = 3;
let comboCount = 0, lastClickTime = 0, comboMultiplier = 1;
let musicEnabled = true;

// Фоновая музыка останавливается при сворачивании страницы/переключении вкладки
// и продолжается с той же позиции при возвращении. Звуковые эффекты не затрагиваются.
(function installPageMusicLifecycle() {
    if (typeof window === "undefined" || window.__mbPageMusicLifecycleInstalled) return;
    var mediaProto = typeof HTMLMediaElement !== "undefined" ? HTMLMediaElement.prototype : null;
    if (!mediaProto || typeof mediaProto.play !== "function" || typeof mediaProto.pause !== "function") return;

    window.__mbPageMusicLifecycleInstalled = true;
    window.__mbPageMusicSuspended = !!document.hidden;
    var nativePlay = mediaProto.play;
    var nativePause = mediaProto.pause;
    var mediaAudios = new Set();
    var musicAudios = new Set();
    var resumeAfterReturn = new Set();
    var audioContexts = new Set();
    var contextNativeResume = new WeakMap();
    var contextNativeSuspend = new WeakMap();
    var suspendingNow = false;

    function pageAudioIsSuspended() {
        return !!(document.hidden || window.__mbPageMusicSuspended);
    }

    function isBackgroundMusic(audio) {
        if (!audio) return false;
        if (audio.__mbBackgroundMusic === true || audio.loop === true) return true;
        var source = "";
        try {
            source = String(audio.getAttribute("src") || audio.src || audio.currentSrc || "");
        } catch (e) {}
        return /(^|\/)music\//i.test(source) || /%2fMusic%2f/i.test(source);
    }

    function registerMusic(audio) {
        if (!isBackgroundMusic(audio)) return false;
        musicAudios.add(audio);
        return true;
    }

    function trackAudioContext(context) {
        if (!context || audioContexts.has(context)) return context;
        audioContexts.add(context);
        try {
            var resumeNative = context.resume.bind(context);
            var suspendNative = typeof context.suspend === "function" ? context.suspend.bind(context) : null;
            contextNativeResume.set(context, resumeNative);
            if (suspendNative) contextNativeSuspend.set(context, suspendNative);
            context.resume = function() {
                if (pageAudioIsSuspended()) {
                    context.__mbResumeAfterPageHidden = true;
                    return Promise.resolve();
                }
                return resumeNative();
            };
        } catch (e) {}

        if (pageAudioIsSuspended() && context.state === "running") {
            context.__mbResumeAfterPageHidden = true;
            var suspend = contextNativeSuspend.get(context);
            if (suspend) {
                try {
                    var request = suspend();
                    if (request && typeof request.catch === "function") request.catch(function() {});
                } catch (e) {}
            }
        }
        return context;
    }

    function wrapAudioContextConstructor(name) {
        var NativeContext = window[name];
        if (typeof NativeContext !== "function" || NativeContext.__mbPageAudioWrapped) return;
        var WrappedContext;
        try {
            WrappedContext = new Proxy(NativeContext, {
                construct: function(target, args, newTarget) {
                    var instance = Reflect.construct(target, args, newTarget === WrappedContext ? target : newTarget);
                    return trackAudioContext(instance);
                },
                get: function(target, property) {
                    return Reflect.get(target, property, target);
                }
            });
            Object.defineProperty(WrappedContext, "__mbPageAudioWrapped", { value: true });
            window[name] = WrappedContext;
        } catch (e) {
            try {
                WrappedContext = function() {
                    var instance = Reflect.construct(NativeContext, Array.prototype.slice.call(arguments), NativeContext);
                    return trackAudioContext(instance);
                };
                WrappedContext.prototype = NativeContext.prototype;
                Object.defineProperty(WrappedContext, "__mbPageAudioWrapped", { value: true });
                window[name] = WrappedContext;
            } catch (fallbackError) {}
        }
    }

    wrapAudioContextConstructor("AudioContext");
    wrapAudioContextConstructor("webkitAudioContext");

    function trackExistingMedia() {
        try {
            document.querySelectorAll("audio,video").forEach(function(audio) {
                mediaAudios.add(audio);
                registerMusic(audio);
            });
        } catch (e) {}
    }

    function safelyPauseMusic(audio) {
        try {
            audio.__mbResumeAfterPageHidden = true;
            resumeAfterReturn.add(audio);
            nativePause.call(audio);
        } catch (e) {}
    }

    function suspendMusic() {
        window.__mbPageMusicSuspended = true;
        suspendingNow = true;
        trackExistingMedia();

        // Останавливаем все HTMLAudioElement/HTMLVideoElement, включая короткие эффекты.
        // Фоновую музыку запоминаем для продолжения, одноразовые эффекты не возобновляем.
        mediaAudios.forEach(function(audio) {
            if (!audio) return;
            if (audio.paused || audio.ended) return;
            if (registerMusic(audio)) {
                safelyPauseMusic(audio);
            } else {
                try { nativePause.call(audio); } catch (e) {}
                try { audio.currentTime = 0; } catch (e) {}
            }
        });

        // Останавливаем также синтезированные звуки арены и других боёв.
        audioContexts.forEach(function(context) {
            if (!context || context.state !== "running") return;
            context.__mbResumeAfterPageHidden = true;
            var suspend = contextNativeSuspend.get(context);
            if (!suspend) return;
            try {
                var request = suspend();
                if (request && typeof request.catch === "function") request.catch(function() {});
            } catch (e) {}
        });
        suspendingNow = false;
    }

    function resumeMusic() {
        if (document.hidden) return;
        window.__mbPageMusicSuspended = false;

        audioContexts.forEach(function(context) {
            if (!context || !context.__mbResumeAfterPageHidden || context.state === "closed") return;
            var resume = contextNativeResume.get(context);
            if (!resume) return;
            try {
                var request = resume();
                if (request && typeof request.then === "function") {
                    request.then(function() {
                        context.__mbResumeAfterPageHidden = false;
                    }).catch(function() {
                        context.__mbResumeAfterPageHidden = true;
                    });
                } else {
                    context.__mbResumeAfterPageHidden = false;
                }
            } catch (e) {
                context.__mbResumeAfterPageHidden = true;
            }
        });

        var pending = Array.from(resumeAfterReturn);
        pending.forEach(function(audio) {
            if (!audio) {
                resumeAfterReturn.delete(audio);
                return;
            }
            var source = "";
            try { source = String(audio.getAttribute("src") || audio.src || audio.currentSrc || ""); } catch (e) {}
            if (!source || audio.ended) {
                audio.__mbResumeAfterPageHidden = false;
                resumeAfterReturn.delete(audio);
                musicAudios.delete(audio);
                return;
            }
            if (!audio.paused) {
                audio.__mbResumeAfterPageHidden = false;
                resumeAfterReturn.delete(audio);
                return;
            }
            try {
                var request = nativePlay.call(audio);
                if (request && typeof request.then === "function") {
                    request.then(function() {
                        audio.__mbResumeAfterPageHidden = false;
                        resumeAfterReturn.delete(audio);
                    }).catch(function() {
                        // На некоторых мобильных браузерах возобновление разрешается
                        // только после первого касания/нажатия пользователя.
                        audio.__mbResumeAfterPageHidden = true;
                    });
                } else {
                    audio.__mbResumeAfterPageHidden = false;
                    resumeAfterReturn.delete(audio);
                }
            } catch (e) {
                audio.__mbResumeAfterPageHidden = true;
            }
        });
    }

    mediaProto.play = function() {
        mediaAudios.add(this);
        if (registerMusic(this) && pageAudioIsSuspended()) {
            this.__mbResumeAfterPageHidden = true;
            resumeAfterReturn.add(this);
            return Promise.resolve();
        }
        if (pageAudioIsSuspended()) {
            try { nativePause.call(this); } catch (e) {}
            try { this.currentTime = 0; } catch (e) {}
            return Promise.resolve();
        }
        return nativePlay.apply(this, arguments);
    };

    mediaProto.pause = function() {
        if (!suspendingNow && this.__mbResumeAfterPageHidden) {
            this.__mbResumeAfterPageHidden = false;
            resumeAfterReturn.delete(this);
        }
        return nativePause.apply(this, arguments);
    };

    window.MBRegisterBackgroundMusic = function(audio) {
        if (!audio) return audio;
        audio.__mbBackgroundMusic = true;
        mediaAudios.add(audio);
        musicAudios.add(audio);
        if (typeof window.MBMarkAudioAsMusic === "function") {
            window.MBMarkAudioAsMusic(audio);
        } else {
            audio.__mbForceMusicCategory = true;
        }
        return audio;
    };
    window.MBResumeBackgroundMusic = resumeMusic;

    document.addEventListener("visibilitychange", function() {
        if (document.hidden) suspendMusic();
        else resumeMusic();
    });
    window.addEventListener("pagehide", suspendMusic);
    window.addEventListener("blur", suspendMusic);
    window.addEventListener("focus", function() { if (!document.hidden) resumeMusic(); });
    window.addEventListener("pageshow", function() {
        if (!document.hidden) resumeMusic();
    });

    // Повторяем возобновление музыки и Web Audio после реального ввода,
    // если мобильный браузер заблокировал autoplay.
    window.addEventListener("pointerdown", resumeMusic, true);
    window.addEventListener("keydown", resumeMusic, true);
    window.addEventListener("touchstart", resumeMusic, { capture: true, passive: true });
})();
let newcomerBonus = false, newcomerBonusEnd = 0, newcomerDamageBonusEnd = 0;
let fireInterval = null;
let fireBurnInterval = null;
let fireBurnCharges = [];
let totalClicks = 0, totalCardsObtained = 0, maxPoints = 100;

/* Expanded per-rebirth and lifetime stats. defeatHistory remains a capped battle-log, not a death counter. */
let gameStatsCurrentRebirth = null, gameStatsLifetime = null, mbLastRecordedVictoryEnemy = null;
function mbStatsNewBlock(seenCards) {
 return {deaths:0,wavesCleared:0,bossesDefeated:0,cardsObtained:0,clicks:0,highestWave:1,highestCheckpoint:1,maxPoints:100,seenCardIds:(seenCards||[]).map(function(c,i){return mbStatsCardKey(c,i);}).filter(Boolean)};
}
function mbStatsCardKey(card,index) {
 if(!card||typeof card!=='object')return '';
 if(card._mbStatsCardKey)return String(card._mbStatsCardKey);
 var seed=card._mbCardUid?'uid:'+String(card._mbCardUid):(card.id!==undefined&&card.id!==null?'id:'+String(card.id):'fallback:'+String(card.name||'card')+':'+String(card.rarity||'')+':'+String(index));
 card._mbStatsCardKey='mbstat:'+seed;
 return card._mbStatsCardKey;
}
function mbStatsMigrateSeenCardKeys(block,cards) {
 if(!block||!Array.isArray(block.seenCardIds))return;
 var ids=new Set(block.seenCardIds);
 (Array.isArray(cards)?cards:[]).forEach(function(card,index){
  if(!card||typeof card!=='object')return;
  var stable=mbStatsCardKey(card,index),oldKeys=[];
  if(card._mbCardUid)oldKeys.push('uid:'+String(card._mbCardUid));
  if(card.id!==undefined&&card.id!==null)oldKeys.push('id:'+String(card.id));
  oldKeys.push('fallback:'+String(card.name||'card')+':'+String(card.rarity||'')+':'+String(index));
  if(oldKeys.some(function(key){return ids.has(key);}))ids.add(stable);
 });
 block.seenCardIds=Array.from(ids);
}
function mbStatsSafeNumber(value,fallback){var n=Number(value);return Number.isFinite(n)&&n>=0?Math.floor(n):(fallback||0);}
function mbStatsNormalizeBlock(input,fallback) {
 var source=input&&typeof input==='object'&&!Array.isArray(input)?input:{},result=Object.assign({},fallback||mbStatsNewBlock());
 ['deaths','wavesCleared','bossesDefeated','cardsObtained','clicks','highestWave','highestCheckpoint','maxPoints'].forEach(function(k){result[k]=mbStatsSafeNumber(source[k],result[k]);});
 result.highestWave=Math.max(1,result.highestWave||1);result.highestCheckpoint=Math.max(1,result.highestCheckpoint||1);
 result.seenCardIds=Array.isArray(source.seenCardIds)?source.seenCardIds.filter(function(k){return typeof k==='string';}):(result.seenCardIds||[]);
 result.deathsApproximate=source.deathsApproximate===true;result.wavesClearedApproximate=source.wavesClearedApproximate===true;result.bossesDefeatedApproximate=source.bossesDefeatedApproximate===true;result.cardsObtainedApproximate=source.cardsObtainedApproximate===true;return result;
}
function mbStatsLegacyHistoryPeak(history){var peak=1;(Array.isArray(history)?history:[]).forEach(function(e){peak=Math.max(peak,mbStatsSafeNumber(e&&e.highestWave,1));});return peak;}
function mbStatsLegacyCheckpointPeak(history){var peak=1;(Array.isArray(history)?history:[]).forEach(function(e){peak=Math.max(peak,mbStatsSafeNumber(e&&e.highestCheckpoint,1));});return peak;}
function mbLoadStatsFromSave(saved) {
 var data=saved&&typeof saved==='object'?saved:{},cards=Array.isArray(myCards)?myCards:[],keys=cards.map(mbStatsCardKey).filter(Boolean);
 var hasLifetime=!!(data.gameStatsLifetime&&typeof data.gameStatsLifetime==='object'),hasCurrent=!!(data.gameStatsCurrentRebirth&&typeof data.gameStatsCurrentRebirth==='object');
 var lf=mbStatsNewBlock(keys);lf.clicks=mbStatsSafeNumber(totalClicks,0);
 lf.highestWave=Math.max(1,mbStatsSafeNumber(highestWaveReached,1),mbStatsLegacyHistoryPeak(rebirthStats));
 lf.highestCheckpoint=Math.max(1,mbStatsSafeNumber(highestCheckpoint,1),mbStatsLegacyCheckpointPeak(rebirthStats));lf.maxPoints=mbStatsSafeNumber(maxPoints,100);lf.rebirths=mbStatsSafeNumber(rebirthCount,0);lf.cardsObtained=keys.length;
 lf.deaths=Math.max(mbStatsSafeNumber(data.totalDeaths,0),mbStatsSafeNumber(data.deathCount,0),mbStatsSafeNumber(data.deaths,0),Array.isArray(defeatHistory)?defeatHistory.length:0);
 lf.deathsApproximate=!hasLifetime;lf.wavesClearedApproximate=!hasLifetime;lf.bossesDefeatedApproximate=!hasLifetime;lf.cardsObtainedApproximate=!hasLifetime;
 lf.wavesCleared=(Array.isArray(rebirthStats)?rebirthStats:[]).reduce(function(sum,e){
  var entry=e||{},known=entry.stats&&entry.stats.wavesCleared!==undefined?entry.stats.wavesCleared:entry.totalWins;
  return sum+mbStatsSafeNumber(known,0);
 },mbStatsSafeNumber(totalWins,0));
 lf.bossesDefeated=(Array.isArray(rebirthStats)?rebirthStats:[]).reduce(function(sum,e){return sum+mbStatsSafeNumber(e&&e.stats&&e.stats.bossesDefeated,0);},Array.isArray(defeatedBosses)?defeatedBosses.length:0);
 var cf=mbStatsNewBlock(keys),previous=Array.isArray(rebirthStats)&&rebirthStats.length?rebirthStats[rebirthStats.length-1]:null;
 cf.deathsApproximate=!hasCurrent;cf.wavesClearedApproximate=!hasCurrent;cf.bossesDefeatedApproximate=!hasCurrent;cf.cardsObtainedApproximate=!hasCurrent;
 cf.clicks=Math.max(0,mbStatsSafeNumber(totalClicks,0)-mbStatsSafeNumber(previous&&previous.totalClicks,0));
 cf.highestWave=Math.max(1,mbStatsSafeNumber(highestWaveReached,1));cf.highestCheckpoint=Math.max(1,mbStatsSafeNumber(highestCheckpoint,1));cf.maxPoints=mbStatsSafeNumber(maxPoints,100);
 gameStatsLifetime=mbStatsNormalizeBlock(hasLifetime?data.gameStatsLifetime:null,lf);
 gameStatsLifetime.rebirths=Math.max(mbStatsSafeNumber(gameStatsLifetime.rebirths,0),mbStatsSafeNumber(rebirthCount,0));
 gameStatsLifetime.clicks=Math.max(gameStatsLifetime.clicks,mbStatsSafeNumber(totalClicks,0));
 gameStatsLifetime.highestWave=Math.max(gameStatsLifetime.highestWave,mbStatsLegacyHistoryPeak(rebirthStats),mbStatsSafeNumber(highestWaveReached,1));
 gameStatsLifetime.highestCheckpoint=Math.max(gameStatsLifetime.highestCheckpoint,mbStatsSafeNumber(highestCheckpoint,1));
 gameStatsCurrentRebirth=mbStatsNormalizeBlock(hasCurrent?data.gameStatsCurrentRebirth:null,cf);
 gameStatsCurrentRebirth.rebirth=mbStatsSafeNumber(rebirthCount,0);
 var storedCardCounterBeforeBaseline=mbStatsSafeNumber(gameStatsLifetime.cardsObtained,0);
 gameStatsLifetime.cardsObtained=Math.max(storedCardCounterBeforeBaseline,keys.length);
 gameStatsLifetime.cardsObtainedApproximate=gameStatsLifetime.cardsObtainedApproximate||!hasLifetime||keys.length>storedCardCounterBeforeBaseline;
 if(!hasLifetime)gameStatsLifetime.seenCardIds=keys.slice();if(!hasCurrent)gameStatsCurrentRebirth.seenCardIds=keys.slice();
 mbStatsMigrateSeenCardKeys(gameStatsLifetime,cards);mbStatsMigrateSeenCardKeys(gameStatsCurrentRebirth,cards);
 mbLastRecordedVictoryEnemy=null;mbStatsObserveCurrentState();
}
function mbResetAllStatsForNewGame(){gameStatsLifetime=mbStatsNewBlock([]);gameStatsLifetime.rebirths=0;gameStatsCurrentRebirth=mbStatsNewBlock([]);gameStatsCurrentRebirth.rebirth=0;mbLastRecordedVictoryEnemy=null;}
function mbResetStatsForNextRebirth(carriedCards){if(!gameStatsLifetime)gameStatsLifetime=mbStatsNewBlock([]);gameStatsLifetime.rebirths=Math.max(gameStatsLifetime.rebirths||0,mbStatsSafeNumber(rebirthCount,0));gameStatsCurrentRebirth=mbStatsNewBlock(carriedCards||[]);gameStatsCurrentRebirth.rebirth=mbStatsSafeNumber(rebirthCount,0);mbLastRecordedVictoryEnemy=null;}
function mbStatsRecordDeath(){if(!gameStatsCurrentRebirth)gameStatsCurrentRebirth=mbStatsNewBlock([]);if(!gameStatsLifetime)gameStatsLifetime=mbStatsNewBlock([]);gameStatsCurrentRebirth.deaths++;gameStatsLifetime.deaths++;}
function mbStatsRecordClick(){if(!gameStatsCurrentRebirth)gameStatsCurrentRebirth=mbStatsNewBlock([]);if(!gameStatsLifetime)gameStatsLifetime=mbStatsNewBlock([]);gameStatsCurrentRebirth.clicks++;gameStatsLifetime.clicks=Math.max(gameStatsLifetime.clicks||0,mbStatsSafeNumber(totalClicks,0));}
function mbStatsRecordWaveVictory(isBoss){if(!gameStatsCurrentRebirth)gameStatsCurrentRebirth=mbStatsNewBlock([]);if(!gameStatsLifetime)gameStatsLifetime=mbStatsNewBlock([]);gameStatsCurrentRebirth.wavesCleared++;gameStatsLifetime.wavesCleared++;if(isBoss){gameStatsCurrentRebirth.bossesDefeated++;gameStatsLifetime.bossesDefeated++;}mbStatsObservePeakWave(wave);}
function mbStatsObservePeakWave(value){var reached=Math.max(1,mbStatsSafeNumber(value,1));if(!gameStatsCurrentRebirth)gameStatsCurrentRebirth=mbStatsNewBlock([]);if(!gameStatsLifetime)gameStatsLifetime=mbStatsNewBlock([]);gameStatsCurrentRebirth.highestWave=Math.max(gameStatsCurrentRebirth.highestWave||1,reached);gameStatsLifetime.highestWave=Math.max(gameStatsLifetime.highestWave||1,reached);gameStatsCurrentRebirth.highestCheckpoint=Math.max(gameStatsCurrentRebirth.highestCheckpoint||1,mbStatsSafeNumber(highestCheckpoint,1));gameStatsLifetime.highestCheckpoint=Math.max(gameStatsLifetime.highestCheckpoint||1,mbStatsSafeNumber(highestCheckpoint,1));}
function mbStatsObserveCurrentState(){
 if(!gameStatsCurrentRebirth)gameStatsCurrentRebirth=mbStatsNewBlock([]);if(!gameStatsLifetime)gameStatsLifetime=mbStatsNewBlock([]);
 mbStatsObservePeakWave(Math.max(wave||1,highestWaveReached||1));gameStatsCurrentRebirth.maxPoints=Math.max(gameStatsCurrentRebirth.maxPoints||100,mbStatsSafeNumber(points,100));gameStatsLifetime.maxPoints=Math.max(gameStatsLifetime.maxPoints||100,mbStatsSafeNumber(points,100));
 gameStatsLifetime.clicks=Math.max(gameStatsLifetime.clicks||0,mbStatsSafeNumber(totalClicks,0));gameStatsLifetime.rebirths=Math.max(gameStatsLifetime.rebirths||0,mbStatsSafeNumber(rebirthCount,0));
 (Array.isArray(myCards)?myCards:[]).forEach(function(card,index){var key=mbStatsCardKey(card,index);if(!key)return;if(!gameStatsLifetime.seenCardIds.includes(key)){gameStatsLifetime.seenCardIds.push(key);gameStatsLifetime.cardsObtained++;}if(!gameStatsCurrentRebirth.seenCardIds.includes(key)){gameStatsCurrentRebirth.seenCardIds.push(key);gameStatsCurrentRebirth.cardsObtained++;}});
}
function mbStatsPublicBlock(block){var out={};Object.keys(block||{}).forEach(function(k){if(k!=='seenCardIds')out[k]=block[k];});return out;}
function mbGetOnlineStatsSnapshot(){
 mbStatsObserveCurrentState();var current=mbStatsPublicBlock(gameStatsCurrentRebirth);current.rebirth=mbStatsSafeNumber(rebirthCount,0);current.currentWave=mbStatsSafeNumber(wave,1);current.currentLevel=mbStatsSafeNumber(playerLevel,1);current.cardsOwned=Array.isArray(myCards)?myCards.length:0;current.uniqueCardsOwned=Array.isArray(myCards)?new Set(myCards.map(function(c){return c&&c.name;}).filter(Boolean)).size:0;current.currentPoints=mbStatsSafeNumber(points,0);
 var lifetime=mbStatsPublicBlock(gameStatsLifetime);lifetime.rebirths=Math.max(lifetime.rebirths||0,mbStatsSafeNumber(rebirthCount,0));lifetime.clicks=Math.max(lifetime.clicks||0,mbStatsSafeNumber(totalClicks,0));lifetime.highestWave=Math.max(lifetime.highestWave||1,mbStatsLegacyHistoryPeak(rebirthStats),mbStatsSafeNumber(highestWaveReached,1));lifetime.historicalDeathMinimum=!!lifetime.deathsApproximate;lifetime.legacyCountersPartial=!!(lifetime.wavesClearedApproximate||lifetime.bossesDefeatedApproximate);lifetime.cardsOwned=current.cardsOwned;lifetime.uniqueCardsOwned=current.uniqueCardsOwned;
 return {current_rebirth_stats:current,lifetime_stats:lifetime,rebirth_history:(Array.isArray(rebirthStats)?rebirthStats:[]).map(function(e){var copy=Object.assign({},e||{});if(copy.stats)copy.stats=mbStatsPublicBlock(copy.stats);return copy;})};
}

window.MBGameStats = { getSnapshot: mbGetOnlineStatsSnapshot };

let gameCompleted = false;
let defeatedBosses = [];
let gachaDailyLimits = { common:0, rare:0, superRare:0, epic:0, mythic:0, legendary:0, secret:0, star:0 };
let gachaDailyMax = { common:50, rare:35, superRare:25, epic:20, mythic:15, legendary:15, secret:4, star:2 };
let legendaryGachaTokens = 0;
let secretGachaTokens = 0;
let starGachaTokens = 0;
let starGachaRewardCheckedBosses = [];
let lastGachaReset = null; let gachaLimitCooldownAt = null;
// Permanent progression for the ordinary gacha machine. Rebirth deliberately does not reset it.
let mbCommonGachaExperience = 0;
let mbCommonGachaPity = { rare: 0, superRare: 0, epic: 0, mythic: 0 };
let gachaAnimationActive = false;
let gachaAnimationData = null;
let lastSaveTime = Date.now();
let bossSupportUsedThisFight = false;
let hpDecayInterval = null;
let mainCardIndex = 0;
window._needSave = false;

// ========== СОХРАНЕНИЕ ПОЛЬЗОВАТЕЛЬСКИХ СОРТИРОВОК ==========
function mbGetSortPreferenceSlotKey() {
    try {
        var slot = Number(currentSlot);
        if (Number.isInteger(slot) && slot >= 0 && slot < 5) return String(slot);
    } catch (e) {}
    return "none";
}

function mbGetSavedSortPreference(key, fallback, allowedValues) {
    try {
        if (typeof slotData === "undefined" || !slotData || mbGetSortPreferenceSlotKey() === "none") return fallback;
        var preferences = slotData.mbSortPreferences;
        var value = preferences && typeof preferences === "object" ? preferences[key] : null;
        return Array.isArray(allowedValues) && allowedValues.indexOf(value) !== -1 ? value : fallback;
    } catch (e) {
        return fallback;
    }
}

function mbSaveSortPreference(key, value, allowedValues) {
    try {
        if (typeof slotData === "undefined" || !slotData || mbGetSortPreferenceSlotKey() === "none") return false;
        if (!Array.isArray(allowedValues) || allowedValues.indexOf(value) === -1) return false;
        var preferences = slotData.mbSortPreferences;
        if (!preferences || typeof preferences !== "object" || Array.isArray(preferences)) {
            preferences = { version: 1 };
            slotData.mbSortPreferences = preferences;
        }
        if (preferences[key] === value) return true;
        preferences.version = 1;
        preferences[key] = value;
        if (typeof saveAll === "function") saveAll();
        return true;
    } catch (error) {
        console.warn("[MB SORT] Не удалось сохранить сортировку:", error);
        return false;
    }
}

function mbApplySavedSortPreference(select, key, fallback, allowedValues) {
    if (!select) return fallback;
    var slotKey = mbGetSortPreferenceSlotKey();
    if (select.getAttribute("data-mb-sort-slot") !== slotKey) {
        var savedValue = mbGetSavedSortPreference(key, fallback, allowedValues);
        select.value = savedValue;
        select.setAttribute("data-mb-sort-slot", slotKey);
    }
    return select.value;
}

window.MBGetSortPreference = mbGetSavedSortPreference;
window.MBSetSortPreference = mbSaveSortPreference;
window.MBApplySortPreference = mbApplySavedSortPreference;
window.MBGetSortPreferenceSlotKey = mbGetSortPreferenceSlotKey;

// ========== ФИЛЬТР КАРТ ==========
let cardFilter = {
    search: '',
    rarity: 'all',
    sort: 'default'
};

function getCardOverallPower(card) {
    if (!card) return 0;
    const damage = Math.max(0, Number(card.damage) || 0);
    const hp = Math.max(0, Number(card.hp) || 0);
    const speed = Math.max(0, Number(card.speed) || 0);
    const mastery = Math.max(1, Math.min(7, Number(card.mastery) || 1));
    let score = damage * 2 + hp + speed * 40;
    score *= 1 + (mastery - 1) * 0.06;
    if (card.ability) score *= 1.05;
    if (card.statusAbility) score *= 1.03;
    if (card.superAbility) score *= 1.04;
    return Math.round(score);
}
window.getCardOverallPower = getCardOverallPower;

function mbGetStrongestCardIndexes(limit) {
    return (Array.isArray(myCards) ? myCards : [])
        .map((card, index) => ({ index, power: getCardOverallPower(card) }))
        .filter(item => myCards[item.index])
        .sort((a, b) => b.power - a.power || a.index - b.index)
        .slice(0, Math.max(0, limit || 6))
        .map(item => item.index);
}
function autoBuildStrongTeam() {
    const strongest = mbGetStrongestCardIndexes(6);
    if (!strongest.length) {
        if (typeof showFloatingText === 'function') showFloatingText("Сначала получи хотя бы одну карту", "#ff6666");
        return;
    }
    team = strongest;
    mainCardIndex = 0;
    mbNormalizeExclusiveTeams("main");
    saveAll();
    if (typeof renderAll === 'function') renderAll();
    else { renderTeam(); renderMyCards(); }
    if (typeof updatePlayerStats === 'function') updatePlayerStats();
    if (typeof showFloatingText === 'function') showFloatingText("⚡ Собраны " + strongest.length + " сильнейших карт!", "#2ecc71");
}
function autoBuildStrongAfkTeam() {
    const strongest = mbGetStrongestCardIndexes(6);
    if (!strongest.length) {
        if (typeof showFloatingText === 'function') showFloatingText("Сначала получи хотя бы одну карту", "#ff6666");
        return;
    }
    afkTeam = strongest;
    mbNormalizeExclusiveTeams("afk");
    saveAll();
    if (typeof renderAll === 'function') renderAll();
    else { renderAfkTeam(); renderMyCards(); }
    if (typeof showFloatingText === 'function') showFloatingText("💤 АФК-команда собрана из " + strongest.length + " сильнейших карт!", "#2ecc71");
}
window.autoBuildStrongTeam = autoBuildStrongTeam;
window.autoBuildStrongAfkTeam = autoBuildStrongAfkTeam;

function updateCardFilter() {
    let searchEl = document.getElementById("cardSearchInput");
    let rarityEl = document.getElementById("cardRarityFilter");
    let sortEl = document.getElementById("cardSortFilter");
    if (searchEl) cardFilter.search = searchEl.value.toLowerCase().trim();
    if (rarityEl) cardFilter.rarity = rarityEl.value;
    if (sortEl) {
        cardFilter.sort = sortEl.value;
        mbSaveSortPreference("collectionCards", cardFilter.sort, [
            "default", "dmg_desc", "dmg_asc", "power_desc", "power_asc",
            "hp_desc", "speed_desc", "rarity_desc", "mastery_desc", "name_asc"
        ]);
    }
    if (typeof renderMyCards === 'function') renderMyCards();
    if (typeof sfxUITab === 'function') sfxUITab();
}

function resetCardFilter() {
    cardFilter = { search: '', rarity: 'all', sort: 'default' };
    let searchEl = document.getElementById("cardSearchInput");
    let rarityEl = document.getElementById("cardRarityFilter");
    let sortEl = document.getElementById("cardSortFilter");
    if (searchEl) searchEl.value = '';
    if (rarityEl) rarityEl.value = 'all';
    if (sortEl) sortEl.value = 'default';
    mbSaveSortPreference("collectionCards", "default", [
        "default", "dmg_desc", "dmg_asc", "power_desc", "power_asc",
        "hp_desc", "speed_desc", "rarity_desc", "mastery_desc", "name_asc"
    ]);
    if (typeof renderMyCards === 'function') renderMyCards();
    if (typeof sfxUIClose === 'function') sfxUIClose();
}

window.updateCardFilter = updateCardFilter;
window.resetCardFilter = resetCardFilter;

// ========== ПРЕСЕТЫ ОТРЯДОВ ==========
let teamPresets = [
    { name: "Пресет 1", team: [], mainIndex: 0 },
    { name: "Пресет 2", team: [], mainIndex: 0 },
    { name: "Пресет 3", team: [], mainIndex: 0 },
    { name: "Пресет 4", team: [], mainIndex: 0 },
    { name: "Пресет 5", team: [], mainIndex: 0 }
];
let afkTeamPresets = [
    { name: "АФК 1", team: [] },
    { name: "АФК 2", team: [] },
    { name: "АФК 3", team: [] },
    { name: "АФК 4", team: [] },
    { name: "АФК 5", team: [] }
];

function saveTeamPreset(slot) {
    if (slot < 0 || slot >= 5) return;
    if (!team.length) { if (typeof showFloatingText === 'function') showFloatingText("Отряд пуст!", "#ff3333"); return; }
    teamPresets[slot] = { name: teamPresets[slot].name, team: [...team], mainIndex: mainCardIndex };
    saveAll();
    if (typeof renderTeamPresets === 'function') renderTeamPresets();
    if (typeof sfxUIPreset === 'function') sfxUIPreset();
    if (typeof showFloatingText === 'function') showFloatingText("💾 " + teamPresets[slot].name + " сохранён!", "#2ecc71");
}

function loadTeamPreset(slot) {
    if (slot < 0 || slot >= 5) return;
    let p = teamPresets[slot];
    if (!p || !Array.isArray(p.team) || !p.team.length) {
        if (typeof showFloatingText === 'function') showFloatingText("Пресет пуст!", "#ff3333");
        return;
    }
    const rawTeam = p.team.slice();
    const requestedMainIndex = Math.max(0, Math.min(rawTeam.length - 1, Math.floor(Number(p.mainIndex) || 0)));
    const requestedMainCard = rawTeam[requestedMainIndex];
    team = rawTeam;
    mainCardIndex = rawTeam.indexOf(requestedMainCard);
    const moved = mbNormalizeExclusiveTeams("main");
    if (!team.length) {
        if (typeof showFloatingText === 'function') showFloatingText("Карты пресета не найдены!", "#ff3333");
        return;
    }
    saveAll();
    if (typeof renderAll === 'function') renderAll();
    updatePlayerStats();
    if (typeof sfxUIPreset === 'function') sfxUIPreset();
    const notice = moved.removedFromAfk > 0
        ? " загружен! Пересекающиеся карты перенесены из АФК."
        : " загружен!";
    if (typeof showFloatingText === 'function') showFloatingText("📥 " + p.name + notice, "#2ecc71");
}

function deleteTeamPreset(slot) {
    if (slot < 0 || slot >= 5) return;
    if (!confirm("Удалить " + teamPresets[slot].name + "?")) return;
    teamPresets[slot] = { name: "Пресет " + (slot + 1), team: [], mainIndex: 0 };
    saveAll();
    if (typeof renderTeamPresets === 'function') renderTeamPresets();
    if (typeof showFloatingText === 'function') showFloatingText("🗑️ Пресет удалён", "#ffaa00");
}

function renameTeamPreset(slot) {
    if (slot < 0 || slot >= 5) return;
    let newName = prompt("Новое имя пресета:", teamPresets[slot].name);
    if (newName === null || newName.trim() === "") return;
    teamPresets[slot].name = newName.trim();
    saveAll();
    if (typeof renderTeamPresets === 'function') renderTeamPresets();
}

window.saveTeamPreset = saveTeamPreset;
window.loadTeamPreset = loadTeamPreset;
window.deleteTeamPreset = deleteTeamPreset;
window.renameTeamPreset = renameTeamPreset;

function saveAfkTeamPreset(slot) {
    if (slot < 0 || slot >= 5) return;
    if (!afkTeam.length) {
        if (typeof showFloatingText === 'function') showFloatingText("АФК-команда пустая!", "#ff6666");
        return;
    }
    afkTeamPresets[slot] = { name: afkTeamPresets[slot]?.name || ("АФК " + (slot + 1)), team: afkTeam.slice(0, 6) };
    saveAll();
    if (typeof renderAfkTeamPresets === 'function') renderAfkTeamPresets();
    if (typeof showFloatingText === 'function') showFloatingText("💾 " + afkTeamPresets[slot].name + " сохранён!", "#2ecc71");
}
function loadAfkTeamPreset(slot) {
    if (slot < 0 || slot >= 5) return;
    const preset = afkTeamPresets[slot];
    if (!preset || !Array.isArray(preset.team) || !preset.team.length) {
        if (typeof showFloatingText === 'function') showFloatingText("АФК-пресет пуст!", "#ff6666");
        return;
    }
    afkTeam = preset.team.slice();
    const moved = mbNormalizeExclusiveTeams("afk");
    if (!afkTeam.length) {
        if (typeof showFloatingText === 'function') showFloatingText("Карты из пресета не найдены!", "#ff6666");
        return;
    }
    saveAll();
    if (typeof renderAll === 'function') renderAll();
    else if (typeof renderAfkTeam === 'function') renderAfkTeam();
    const notice = moved.removedFromMain > 0
        ? " загружен! Пересекающиеся карты перенесены из основного отряда."
        : " загружен!";
    if (typeof showFloatingText === 'function') showFloatingText("📥 " + preset.name + notice, "#2ecc71");
}
function deleteAfkTeamPreset(slot) {
    if (slot < 0 || slot >= 5) return;
    const preset = afkTeamPresets[slot];
    if (preset && preset.team && preset.team.length && !confirm("Удалить " + preset.name + "?")) return;
    afkTeamPresets[slot] = { name: "АФК " + (slot + 1), team: [] };
    saveAll();
    if (typeof renderAfkTeamPresets === 'function') renderAfkTeamPresets();
}
function renameAfkTeamPreset(slot) {
    if (slot < 0 || slot >= 5) return;
    const preset = afkTeamPresets[slot];
    if (!preset) return;
    const name = prompt("Новое имя АФК-пресета:", preset.name);
    if (name === null || !name.trim()) return;
    preset.name = name.trim().slice(0, 32);
    saveAll();
    if (typeof renderAfkTeamPresets === 'function') renderAfkTeamPresets();
}
window.saveAfkTeamPreset = saveAfkTeamPreset;
window.loadAfkTeamPreset = loadAfkTeamPreset;
window.deleteAfkTeamPreset = deleteAfkTeamPreset;
window.renameAfkTeamPreset = renameAfkTeamPreset;

// ========== UI ЗВУКИ ==========
let _uiAudioCtx = null;
function _initUIAudio() {
    // Never create WebAudio during page initialization: browsers require a user gesture.
    if (!window.__mbUserHasInteracted) return;
    if (_uiAudioCtx) {
        if (_uiAudioCtx.state === 'suspended') {
            try { _uiAudioCtx.resume().catch(function () {}); } catch(e) {}
        }
        return;
    }
    try {
        _uiAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (_uiAudioCtx.state === 'suspended') _uiAudioCtx.resume().catch(function () {});
    } catch(e) {}
}
function _unlockGameAudio() {
    window.__mbUserHasInteracted = true;
    _initUIAudio();
    try {
        if (!window.__mbExclusiveBossMusicOwner &&
            typeof currentMusic !== 'undefined' && currentMusic &&
            (typeof musicEnabled === 'undefined' || musicEnabled) &&
            (currentMusic.paused || currentMusic.ended)) {
            var p = currentMusic.play();
            if (p && typeof p.then === "function") {
                p.then(function() {
                    window.__mbMusicNeedsUserGesture = false;
                }).catch(function(error) {
                    window.__mbMusicNeedsUserGesture = !!(error && error.name === "NotAllowedError");
                    if (error && error.name !== "NotAllowedError" && error.name !== "AbortError") {
                        console.warn("[MB MUSIC] Не удалось возобновить музыку:", error);
                    }
                });
            }
        }
    } catch(e) {
        console.warn("[MB MUSIC] Ошибка повторного запуска:", e);
    }
    if (typeof window.MBRetryPendingChaseMusic === 'function') {
        try { window.MBRetryPendingChaseMusic(); } catch(e) {}
    }
}
window.MBUnlockGameAudio = _unlockGameAudio;
window.addEventListener('pointerdown', _unlockGameAudio, true);
window.addEventListener('keydown', _unlockGameAudio, true);
window.addEventListener('touchstart', _unlockGameAudio, { capture: true, passive: true });
// Резервный путь для браузеров/устройств, где pointerdown не приходит.
window.addEventListener('click', _unlockGameAudio, true);
function _playUISound(freq, type, dur, vol) {
    if (vol === undefined) vol = 0.1;
    var soundMaster = arenaSettings && Number.isFinite(Number(arenaSettings.soundVolume))
        ? Math.max(0, Math.min(1, Number(arenaSettings.soundVolume))) : 1;
    vol *= soundMaster;
    if (vol <= 0.0001) return;
    _initUIAudio();
    if (!_uiAudioCtx) return;
    try {
        let o = _uiAudioCtx.createOscillator();
        let g = _uiAudioCtx.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(freq, _uiAudioCtx.currentTime);
        g.gain.setValueAtTime(vol, _uiAudioCtx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, _uiAudioCtx.currentTime + dur);
        o.connect(g);
        g.connect(_uiAudioCtx.destination);
        o.start();
        o.stop(_uiAudioCtx.currentTime + dur);
    } catch(e) {}
}
function sfxUISell() { _playUISound(700, 'sine', 0.15, 0.08); setTimeout(function() { _playUISound(900, 'sine', 0.12, 0.06); }, 60); }
function sfxUIBuy() { _playUISound(500, 'square', 0.1, 0.06); setTimeout(function() { _playUISound(700, 'square', 0.1, 0.05); }, 50); }
function sfxUIOpen() { _playUISound(600, 'sine', 0.1, 0.05); }
function sfxUIClose() { _playUISound(400, 'sine', 0.1, 0.05); }
var _uiNotificationAudio = null;
var _foodEatAudio = null;
function _playUISoundFile(audio, path, volume) {
    if (!audio) {
        try {
            audio = new Audio(path);
            audio.preload = "auto";
            audio.volume = volume;
        } catch (e) {
            return null;
        }
    }
    // Один Audio-экземпляр на эффект: повторный вызов не создаёт наложение.
    if (!audio.paused && !audio.ended) return audio;
    try {
        audio.currentTime = 0;
        var request = audio.play();
        if (request && typeof request.catch === "function") request.catch(function () {});
    } catch (e) {}
    return audio;
}
function sfxUINotification() {
    _uiNotificationAudio = _playUISoundFile(
        _uiNotificationAudio,
        "meme_sound/notification_o14egLP.mp3",
        0.82
    );
}
function sfxFoodEat() {
    _foodEatAudio = _playUISoundFile(
        _foodEatAudio,
        "meme_sound/nom-nom-nom_gPJiWn4.mp3",
        0.78
    );
}
function sfxUIMastery() { _playUISound(600, 'sine', 0.15, 0.1); setTimeout(function() { _playUISound(800, 'sine', 0.15, 0.1); }, 80); setTimeout(function() { _playUISound(1200, 'sine', 0.25, 0.12); }, 160); }
function sfxUIPreset() { _playUISound(500, 'triangle', 0.12, 0.08); setTimeout(function() { _playUISound(800, 'triangle', 0.15, 0.08); }, 80); }
function sfxUITab() { _playUISound(500, 'sine', 0.06, 0.04); }
function sfxUIError() { _playUISound(200, 'sawtooth', 0.3, 0.1); setTimeout(function() { _playUISound(150, 'sawtooth', 0.3, 0.1); }, 100); }
function sfxUIModalOpen() { _playUISound(700, 'sine', 0.08, 0.05); setTimeout(function() { _playUISound(900, 'sine', 0.1, 0.05); }, 50); }
function sfxUIModalClose() { _playUISound(500, 'sine', 0.1, 0.05); }

window.sfxUISell = sfxUISell;
window.sfxUIBuy = sfxUIBuy;
window.sfxUIOpen = sfxUIOpen;
window.sfxUIClose = sfxUIClose;
window.sfxUINotification = sfxUINotification;
window.sfxFoodEat = sfxFoodEat;
window.sfxUIMastery = sfxUIMastery;
window.sfxUIPreset = sfxUIPreset;
window.sfxUITab = sfxUITab;
window.sfxUIError = sfxUIError;
window.sfxUIModalOpen = sfxUIModalOpen;
window.sfxUIModalClose = sfxUIModalClose;

// ========== МУЗЫКА ==========
let currentMusic = null;
let menuPlaylistActive = false;
let menuPlaylistQueue = [];
let menuPlaylistCursor = 0;
let menuPlaylistPreviousPath = null;
let menuPlaylistFailed = Object.create(null);
let musicLoadedCallbackBound = false;

// Общий плейлист меню и обычной битвы. Внутри одного круга треки не повторяются.
const MENU_MUSIC_TRACKS = [
    "music/меню.mp3",
    "music/main.mp3",
    "music/Fallen Down (Reprise).mp3",
    "music/Minecraft Volume Alpha - 11 - Mice on Venus.mp3",
    "music/C418 Sweden Minecraft Volume Alpha.mp3",
    "music/C418 Aria Math Minecraft Volume Beta.mp3",
    "music/[Official] Celeste Original Soundtrack - 02 - First Steps.mp3",
    "music/Sneaky-Adventure(chosic.com).mp3"
];

function shuffleMenuPlaylist() {
    var tracks = MENU_MUSIC_TRACKS.filter(function(path) {
        return !menuPlaylistFailed[path];
    });
    // Fisher-Yates: случайная перестановка без повторов внутри круга.
    for (var i = tracks.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var temp = tracks[i]; tracks[i] = tracks[j]; tracks[j] = temp;
    }
    // Не допускаем повтор последнего трека на стыке двух кругов.
    if (tracks.length > 1 && menuPlaylistPreviousPath && tracks[0] === menuPlaylistPreviousPath) {
        var swapIndex = 1 + Math.floor(Math.random() * (tracks.length - 1));
        var first = tracks[0]; tracks[0] = tracks[swapIndex]; tracks[swapIndex] = first;
    }
    menuPlaylistQueue = tracks;
    menuPlaylistCursor = 0;
}

function playMenuPlaylistTrack() {
    if (!menuPlaylistActive || window.__mbMusicDisabled === true || arenaSettings.musicDisabled === true) return;
    var attempts = 0;
    while (attempts < MENU_MUSIC_TRACKS.length) {
        if (menuPlaylistCursor >= menuPlaylistQueue.length) shuffleMenuPlaylist();
        if (!menuPlaylistQueue.length) break;
        var trackPath = menuPlaylistQueue[menuPlaylistCursor++];
        attempts++;
        if (menuPlaylistFailed[trackPath]) continue;
        var audio;
        try {
            audio = new Audio(trackPath);
            audio.preload = "auto";
            audio.loop = false;
            audio.volume = 1;
        } catch (error) {
            menuPlaylistFailed[trackPath] = true;
            continue;
        }
        currentMusic = audio;
        menuPlaylistPreviousPath = trackPath;
        window.__mbChaseMusicMuted = false;
        // Если загрузка трека завершилась уже после жеста пользователя,
        // повторяем play() на canplay, когда браузер разрешает запуск.
        audio.addEventListener("canplay", function() {
            if (!menuPlaylistActive || currentMusic !== audio ||
                !window.__mbUserHasInteracted || !audio.paused) return;
            try {
                var retry = audio.play();
                if (retry && typeof retry.catch === "function") {
                    retry.then(function() { window.__mbMusicNeedsUserGesture = false; })
                        .catch(function(error) {
                            window.__mbMusicNeedsUserGesture = !!(error && error.name === "NotAllowedError");
                        });
                }
            } catch (error) {}
        }, { once: true });
        audio.addEventListener("ended", function() {
            if (!menuPlaylistActive || currentMusic !== audio) return;
            playMenuPlaylistTrack();
        });
        audio.onerror = function() {
            if (!menuPlaylistActive || currentMusic !== audio) return;
            menuPlaylistFailed[trackPath] = true;
            currentMusic = null;
            console.warn("[MB MUSIC] Не удалось загрузить трек:", trackPath);
            playMenuPlaylistTrack();
        };
        try {
            var request = audio.play();
            if (request && typeof request.catch === "function") {
                request.then(function() {
                    window.__mbMusicNeedsUserGesture = false;
                }).catch(function(error) {
                    // pause() может отменить ещё не завершившийся play(). Это штатная
                    // гонка при переключении треков, а не ошибка самого аудиофайла.
                    if (!menuPlaylistActive || currentMusic !== audio) return;
                    if (error && error.name === "AbortError") return;
                    if (error && error.name === "NotAllowedError") {
                        window.__mbMusicNeedsUserGesture = true;
                        return;
                    }
                    console.error("[MB MUSIC] Не удалось воспроизвести трек:", trackPath, error);
                });
            }
        } catch (error) {}
        return;
    }
    currentMusic = null;
    menuPlaylistActive = false;
    console.warn("[MB MUSIC] Не удалось запустить ни один трек плейлиста.");
}

function initMusic() {
    if (!musicLoadedCallbackBound && typeof window.onMusicLoaded === "function") {
        musicLoadedCallbackBound = true;
        window.onMusicLoaded(function() {
            window.__mbMusicLoaderReady = true;
            if (musicEnabled && window.__mbMusicDisabled !== true) startMainMusic();
        });
    }
}

function stopAllMusic() {
    try {
        if (currentMusic) { currentMusic.pause(); currentMusic.currentTime = 0; }
    } catch (error) {}
    menuPlaylistActive = false;
    currentMusic = null;
}

function startMainMusic() {
    // The Settings mute is a hard playback lock, not a zero-volume preference.
    if (window.__mbMusicDisabled === true || arenaSettings.musicDisabled === true) {
        musicEnabled = false;
        window.__mbChaseMusicMuted = true;
        stopAllMusic();
        return;
    }
    // Не возобновляем общий плейлист, пока уникальный босс владеет музыкальным каналом.
    if (window.__mbExclusiveBossMusicOwner) return;
    musicEnabled = true;
    window.__mbChaseMusicMuted = false;
    initMusic();
    // Важно: не создавать первый Audio раньше, чем загрузчик установит
    // Audio-патч и подготовит Blob URL из Cache API.
    if (typeof window.onMusicLoaded === "function" && window.__musicLoaded !== true) {
        window.__mbMusicStartPending = true;
        return;
    }
    window.__mbMusicLoaderReady = true;
    window.__mbMusicStartPending = false;
    if (menuPlaylistActive && currentMusic) {
        try {
            var resumed = currentMusic.play();
            if (resumed && typeof resumed.catch === "function") resumed.catch(function() {});
        } catch (error) {}
        return;
    }
    menuPlaylistActive = true;
    playMenuPlaylistTrack();
}

function startBattleMusic() {
    // Обычные бои используют тот же плейлист; у уникальных боссов своя музыка.
    startMainMusic();
}

function startShopMusic() {
    // У лавки нет отдельного саундтрека.
    startMainMusic();
}

function toggleMusic() {
    toggleGameMusicDisabled(!arenaSettings.musicDisabled);
}

window.startMainMusic = startMainMusic;
window.startBattleMusic = startBattleMusic;
window.startShopMusic = startShopMusic;
window.stopAllMusic = stopAllMusic;
window.toggleMusic = toggleMusic;

// Begin as soon as the game audio manager is loaded. If autoplay is blocked,
// the first user gesture resumes currentMusic through MBUnlockGameAudio.
startMainMusic();

// ========== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ==========
function getRebirthMult() { return 1 + rebirthCount * 0.3; }
function getStarMult() {
    let mult = 1 + rebirthCount * 0.3;
    const now = Date.now();
    if (activeBuffs && activeBuffs["starsX4"] > now) mult *= 4;
    else if (newcomerBonus && now < newcomerBonusEnd) mult += 2;
    else if (activeBuffs && activeBuffs["tripleStars"] > now) mult *= 3;
    else if (activeBuffs && activeBuffs["doubleStars"] > now) mult *= 2;
    if (activeBuffs && activeBuffs["starsX10000"] > now) mult *= 10000;
    return mult;
}
function normalizeMainCard() { if (team.length === 0) { mainCardIndex = -1; } else { if (mainCardIndex < 0 || mainCardIndex >= team.length) { mainCardIndex = 0; } } }
window.normalizeMainCard = normalizeMainCard;

// A card index may belong to exactly one active squad at a time.
// preferredSide decides which squad keeps a card if an older save contains an overlap.
function mbNormalizeExclusiveTeams(preferredSide) {
    const originalMain = Array.isArray(team) ? team.slice() : [];
    const originalAfk = Array.isArray(afkTeam) ? afkTeam.slice() : [];
    const originalMainCardIndex = Number(mainCardIndex);
    const oldSelectedMainCard = Array.isArray(team) && Number.isInteger(Number(mainCardIndex)) &&
        Number(mainCardIndex) >= 0 && Number(mainCardIndex) < team.length
        ? Number(team[Number(mainCardIndex)]) : null;
    const cleanIndexes = function(source) {
        const seen = new Set();
        const result = [];
        (Array.isArray(source) ? source : []).forEach(function(value) {
            const index = typeof value === "number" ? value :
                (value !== null && value !== undefined && String(value).trim() !== "" ? Number(value) : NaN);
            if (!Number.isInteger(index) || index < 0 || index >= myCards.length || !myCards[index] || seen.has(index)) return;
            seen.add(index);
            result.push(index);
        });
        return result.slice(0, 6);
    };

    let nextMain = cleanIndexes(team);
    let nextAfk = cleanIndexes(afkTeam);
    const previousMainCount = nextMain.length;
    const previousAfkCount = nextAfk.length;
    if (preferredSide === "afk") {
        const afkSet = new Set(nextAfk);
        nextMain = nextMain.filter(function(index) { return !afkSet.has(index); });
    } else {
        const mainSet = new Set(nextMain);
        nextAfk = nextAfk.filter(function(index) { return !mainSet.has(index); });
    }

    team = nextMain.slice(0, 6);
    afkTeam = nextAfk.slice(0, 6);
    mainCardIndex = oldSelectedMainCard !== null ? team.indexOf(oldSelectedMainCard) : -1;
    normalizeMainCard();
    const arraysChanged = JSON.stringify(originalMain) !== JSON.stringify(team) ||
        JSON.stringify(originalAfk) !== JSON.stringify(afkTeam) ||
        originalMainCardIndex !== mainCardIndex;
    if (arraysChanged && typeof window !== "undefined") window._needSave = true;
    return {
        removedFromMain: previousMainCount - team.length,
        removedFromAfk: previousAfkCount - afkTeam.length
    };
}
window.MBNormalizeExclusiveTeams = mbNormalizeExclusiveTeams;
function setMainCard(idxInTeam) { if (idxInTeam >= 0 && idxInTeam < team.length) { mainCardIndex = idxInTeam; saveAll(); renderTeam(); showFloatingText("👑 Главный выбран!", "#f5af19"); } }
window.setMainCard = setMainCard;

// Возвращает true, если в коллекции уже есть хотя бы одна звёздная карта.
// Количество разных звёздных персонажей не ограничивается.
function mbHasOwnedStarCharacter(exceptCard) {
    return Array.isArray(myCards) && myCards.some(function(card) {
        return !!card && card !== exceptCard && card.rarity === "Звёздная";
    });
}
window.MBHasOwnedStarCharacter = mbHasOwnedStarCharacter;

// Проверяет именно дубликат выбранного персонажа, независимо от редкости его текущей формы.
function mbHasDuplicateStarCharacter(characterName, exceptCard) {
    const targetName = String(characterName == null ? "" : characterName).trim();
    if (!targetName || !Array.isArray(myCards)) return false;
    return myCards.some(function(card) {
        return !!card && card !== exceptCard && String(card.name || "").trim() === targetName;
    });
}
window.MBHasDuplicateStarCharacter = mbHasDuplicateStarCharacter;

// Гуррен — уникальная карта коллекции: формы развития остаются одним экземпляром.
const MB_GURREN_FORM_NAMES = new Set([
    "Гуррен",
    "Гуррен-Лаганн",
    "Арк-Гуррен-Лаганн",
    "Сверхгалактический Гуррен-Лаганн",
    "Пронзающий небеса Гуррен-Лаганн",
    "Супер Тенген Топпа Гуррен-Лаганн"
]);
function mbIsGurrenCard(card) {
    if (!card) return false;
    const name = String(card.name || "").trim();
    return card.gurrenCard === true ||
        (card.universe === "Гуррен-Лаганн" && MB_GURREN_FORM_NAMES.has(name));
}
function mbHasGurrenCard(exceptCard) {
    return Array.isArray(myCards) && myCards.some(function(card) {
        return card !== exceptCard && mbIsGurrenCard(card);
    });
}
function mbNormalizeGurrenCollection() {
    if (!Array.isArray(myCards)) return false;

    const originalCards = myCards;
    const matches = [];
    originalCards.forEach(function(card, index) {
        if (!mbIsGurrenCard(card)) return;
        const unlocked = Math.max(1, Math.min(8, Math.floor(Number(card.gurrenUnlockedLevel || card.gurrenLevel) || 1)));
        const exp = Math.max(0, Number(card.masteryExp) || 0);
        matches.push({ card: card, index: index, score: unlocked * 1000000000000 + exp });
    });

    if (matches.length === 0) return false;

    let changed = false;
    let best = matches[0];
    for (let i = 1; i < matches.length; i++) {
        if (matches[i].score > best.score) best = matches[i];
    }

    const chosen = best.card;
    const unlocked = Math.max(1, Math.min(8, Math.floor(Number(chosen.gurrenUnlockedLevel || chosen.gurrenLevel) || 1)));
    if (chosen.gurrenCard !== true) { chosen.gurrenCard = true; changed = true; }
    if (!Number.isFinite(Number(chosen.gurrenLevel)) || Number(chosen.gurrenLevel) < 1) {
        chosen.gurrenLevel = unlocked;
        changed = true;
    }
    if (!Number.isFinite(Number(chosen.gurrenUnlockedLevel)) || Number(chosen.gurrenUnlockedLevel) < 1) {
        chosen.gurrenUnlockedLevel = unlocked;
        changed = true;
    }
    if (Number(chosen.gurrenProgressionVersion) !== 1) {
        chosen.gurrenProgressionVersion = 1;
        changed = true;
    }
    if (chosen.unsellable !== true) { chosen.unsellable = true; changed = true; }

    if (matches.length === 1) return changed;

    const keepOldIndices = [];
    originalCards.forEach(function(card, index) {
        if (!mbIsGurrenCard(card) || index === best.index) keepOldIndices.push(index);
    });
    const newCards = keepOldIndices.map(function(index) { return originalCards[index]; });
    const bestNewIndex = keepOldIndices.indexOf(best.index);
    const indexMap = new Map();

    originalCards.forEach(function(card, index) {
        if (mbIsGurrenCard(card) && index !== best.index) {
            indexMap.set(index, bestNewIndex);
        } else {
            indexMap.set(index, keepOldIndices.indexOf(index));
        }
    });

    const oldTeam = Array.isArray(team) ? team.slice() : [];
    const oldAfkTeam = Array.isArray(afkTeam) ? afkTeam.slice() : [];
    const oldMainPosition = Number.isInteger(Number(mainCardIndex)) ? Number(mainCardIndex) : 0;
    const oldMainCardIndex = oldTeam[oldMainPosition];

    function remapTeam(list) {
        const result = [];
        const seen = new Set();
        list.forEach(function(oldIndex) {
            const numericIndex = Number(oldIndex);
            if (!Number.isInteger(numericIndex) || !indexMap.has(numericIndex)) return;
            const mappedIndex = indexMap.get(numericIndex);
            if (mappedIndex < 0 || !newCards[mappedIndex] || seen.has(mappedIndex)) return;
            seen.add(mappedIndex);
            result.push(mappedIndex);
        });
        return result;
    }

    myCards = newCards;
    team = remapTeam(oldTeam);
    afkTeam = remapTeam(oldAfkTeam);

    if (Number.isInteger(Number(oldMainCardIndex)) && indexMap.has(Number(oldMainCardIndex))) {
        const mappedMainCard = indexMap.get(Number(oldMainCardIndex));
        const newPosition = team.indexOf(mappedMainCard);
        mainCardIndex = newPosition >= 0 ? newPosition : 0;
    }
    if (typeof normalizeMainCard === "function") normalizeMainCard();

    changed = true;
    return changed;
}
window.MBIsGurrenCard = mbIsGurrenCard;
window.MBHasGurrenCard = mbHasGurrenCard;
window.MBNormalizeGurrenCollection = mbNormalizeGurrenCollection;

function mbGetActiveCharacterDropPotion() {
    if (!mbCharacterDropPotion || typeof mbCharacterDropPotion.name !== "string" ||
        typeof mbCharacterDropPotion.rarity !== "string" ||
        !Number.isFinite(Number(mbCharacterDropPotion.expiresAt)) ||
        Number(mbCharacterDropPotion.expiresAt) <= Date.now()) {
        mbCharacterDropPotion = null;
        return null;
    }
    return mbCharacterDropPotion;
}
function mbGetActiveRarityDropPotion() {
    if (!mbRarityDropPotion || typeof mbRarityDropPotion.rarity !== "string" ||
        !Number.isFinite(Number(mbRarityDropPotion.expiresAt)) ||
        Number(mbRarityDropPotion.expiresAt) <= Date.now()) {
        mbRarityDropPotion = null;
        return null;
    }
    return mbRarityDropPotion;
}
function mbApplyRarityDropPotion(weights) {
    const result = Object.assign({}, weights || {});
    const potion = mbGetActiveRarityDropPotion();
    if (!potion || !Object.prototype.hasOwnProperty.call(result, potion.rarity)) return result;
    const baseWeight = Number(result[potion.rarity]) || 0;
    if (baseWeight <= 0) return result;
    const multiplier = Number(potion.multiplier) === 1.5 ? 1.5 : 2;
    result[potion.rarity] = baseWeight * multiplier;
    return result;
}
function mbRollWeightedRarity(weights) {
    const adjusted = mbApplyRarityDropPotion(weights);
    let total = 0;
    Object.keys(adjusted).forEach(function(rarity) {
        const weight = Number(adjusted[rarity]);
        if (Number.isFinite(weight) && weight > 0) total += weight;
    });
    if (total <= 0) return "Обычная";
    let roll = Math.random() * total;
    for (const rarity of Object.keys(adjusted)) {
        const weight = Number(adjusted[rarity]);
        if (!Number.isFinite(weight) || weight <= 0) continue;
        roll -= weight;
        if (roll < 0) return rarity;
    }
    return Object.keys(adjusted).find(function(rarity) {
        return Number(adjusted[rarity]) > 0;
    }) || "Обычная";
}
function mbChooseDropPotionTemplate(templates, rarity) {
    if (!Array.isArray(templates) || !templates.length) return null;
    const potion = mbGetActiveCharacterDropPotion();
    const targetIndex = potion && potion.rarity === rarity
        ? templates.findIndex(function(template) { return template && template.name === potion.name; })
        : -1;
    if (targetIndex < 0) return templates[Math.floor(Math.random() * templates.length)];
    // The chosen card gets the potion multiplier; all other cards keep weight 1.
    const targetWeight = Number(potion.multiplier) === 1.5 ? 1.5 : 2;
    let roll = Math.random() * (templates.length - 1 + targetWeight);
    for (let i = 0; i < templates.length; i++) {
        const weight = i === targetIndex ? targetWeight : 1;
        roll -= weight;
        if (roll < 0) return templates[i];
    }
    return templates[targetIndex];
}

function createCard(r, options) {
    const isPreviewCard = !!(options && options.preview === true);
    // Звёздных карт может быть сколько угодно, но один и тот же персонаж не выдаётся повторно.
    // Белоус остаётся только сюжетной наградой.
    let templates = (customCardTemplates[r] || []).filter(function(t) {
        if (!t || t.name === "Белоус") return false;
        if (t.patchId && !(window.MBPatches && window.MBPatches.isUnlocked(t.patchId))) return false;
        if (t.minWave && mode !== "moder" && (Number(wave) || 1) < Number(t.minWave)) return false;
        if (t.gurrenCard === true && !isPreviewCard && mbHasGurrenCard()) return false;
        if (r === "Звёздная" && !isPreviewCard && mbHasDuplicateStarCharacter(t.name)) return false;
        return true;
    });
    if (r === "Босс") return null;
    if (r === "Звёздная" && templates.length === 0) return null;

    let template = null;
    let minRebirth = (r === "Секретная") ? 1 : 0;
    if (templates.length > 0) {
        let validTemplates = templates.filter(function(t) {
            return mode === "moder" || (t.minRebirth || minRebirth) <= rebirthCount;
        });
        if (options && options.templateName) {
            template = validTemplates.find(function(t) { return t && t.name === options.templateName; }) || null;
            if (!template) return null;
        } else if (validTemplates.length > 0) {
            template = mbChooseDropPotionTemplate(validTemplates, r);
        } else if (r === "Звёздная") {
            return null;
        } else {
            template = templates[Math.floor(Math.random() * templates.length)];
        }
    }
    if (!template) {
        let s = cardStats[r] || { damage: 5, hp: 10, sellPrice: 10, speed: 0.5 };
        return { id: Date.now() + Math.random() * 10000, name: "???", rarity: r, damage: s.damage, hp: s.hp, sellPrice: s.sellPrice, speed: s.speed || 0.5, ability: null, universe: "?", unsellable: false, minRebirth: 0, statusAbility: null, extraStatus: null, mastery: 1, masteryExp: 0 };
    }
    let s = cardStats[r] || { damage: 5, hp: 10, sellPrice: 10, speed: 0.5 };
    let n = template.name, d = template.damage ?? s.damage, hp = template.hp ?? s.hp, sp = r === "Звёздная" ? 0 : (template.sellPrice ?? s.sellPrice), spd = template.speed ?? s.speed ?? 0.5;
    let a = template.ability || null, u = template.universe || "?", uns = r === "Звёздная" || template.unsellable || false;
    if (!isPreviewCard && !discoveredCards.includes(n)) { discoveredCards.push(n); saveAll(); }
    if (!isPreviewCard) totalCardsObtained++;
    if (!isPreviewCard) {
        if (points > maxPoints) maxPoints = points;
        updateChallengeProgress("collectCards", 1);
        if (["Легендарная", "Секретная", "Звёздная"].indexOf(r) !== -1) updateChallengeProgress("rareCards", 1);
        if (r === "Мифическая") updateChallengeProgress("mythicCards", 1);
    }
    return { id: Date.now() + Math.random() * 10000, name: n, rarity: r, damage: d, hp: hp, sellPrice: sp, speed: spd, ability: a, universe: u, unsellable: uns, preGroup: r === "Звёздная" ? (template.preGroup || "Секретная") : (template.preGroup || null), patchId: template.patchId || null, minRebirth: template.minRebirth || minRebirth, statusAbility: template.statusAbility || null, extraStatus: template.extraStatus || null, superAbility: template.superAbility || null, mastery: 1, masteryExp: 0, gurrenCard: template.gurrenCard === true, gurrenLevel: template.gurrenCard === true ? Math.max(1, Math.min(8, Number(template.gurrenLevel) || 1)) : null, gurrenUnlockedLevel: template.gurrenCard === true ? 1 : null, gurrenProgressionVersion: template.gurrenCard === true ? 1 : null };
}
function getRandomRarity() { return mbRollWeightedRarity(cardWeights); }
function getBossRewardRarity(w) { let m = Math.min(3, 1 + Math.floor(w / 10) / 10), wg = { ...cardWeights }; for (let r in wg) { wg[r] *= (1 + rarities.indexOf(r) * m * 0.3); } return mbRollWeightedRarity(wg); }
function getExpNeeded(l) { return 150 * l; }
function addExp(a) { const baseExp = Number(a) || 0; const now = Date.now(); const expMultiplier = activeBuffs["tripleExp"] > now ? 3 : (activeBuffs["doubleExp"] > now ? 2 : 1); playerExp += baseExp * expMultiplier; let lu = false; while (playerExp >= getExpNeeded(playerLevel)) { playerExp -= getExpNeeded(playerLevel); playerLevel++; lu = true; points += Math.floor(50 * playerLevel * getStarMult()); if (playerLevel >= 20 && !achievements.level20) { achievements.level20 = true; points += Math.floor(500 * getStarMult()); } if (playerLevel >= 50 && !achievements.level50) { achievements.level50 = true; points += Math.floor(2000 * getStarMult()); } } if (lu) { renderUpgrades(); sfxLevelUp(); showFloatingText("🎉 УРОВЕНЬ " + playerLevel + "!", "#f5af19"); } updateLevelDisplay(); saveAll(); updateChallengeProgress("levelUp", 0); }
function updateLevelDisplay() { let el = document.getElementById("playerLevel"); if (el) el.innerText = playerLevel; el = document.getElementById("playerExp"); if (el) el.innerText = Math.floor(playerExp); let n = getExpNeeded(playerLevel); el = document.getElementById("expToNext"); if (el) el.innerText = n; el = document.getElementById("expBar"); if (el) el.style.width = (playerExp / n) * 100 + "%"; }
function isUpgradeUnlocked(k) { return upgrades[k] && playerLevel >= upgrades[k].reqLevel; }
function getRestCost() { return Math.min(200, Math.floor(30 + fatigue * 2.5)); }
function increaseFatigue(clickSpeedMultiplier = 1) { 
    if (activeBuffs["fatigueImmune"] && activeBuffs["fatigueImmune"] > Date.now()) return; 
    let resist = upgrades.fatigueResist.level * upgrades.fatigueResist.increment; 
    if (hasSukunaFingers && sukunaTarget && sukunaExpireTime > Date.now()) resist *= 4; 
    team.forEach(idx => { let cd = myCards[idx]; if (cd?.ability?.type === 'fatigueResist' && (!hasMasteryAbility || hasMasteryAbility(cd))) resist += cd.ability.value; }); 
    let baseIncrease = 2 * clickSpeedMultiplier; 
    let hungerFatigue = (typeof getHungerFatigueMult === 'function') ? getHungerFatigueMult() : 1.0;
    let increase = Math.max(0.1, baseIncrease - resist) * hungerFatigue; 
    let oldFatigue = fatigue; 
    fatigue = Math.min(100, fatigue + increase); 
    updateFatigue(); 
    updateRestBtn(); 
    checkAutoRest(); 
    if (fatigue <= 0 && oldFatigue > 0) updateChallengeProgress("fatigueZero", 1); 
}
function rest() { if (mode !== "moder" && points < getRestCost()) return; if (mode !== "moder") points -= getRestCost(); let oldFatigue = fatigue; fatigue = Math.max(0, fatigue - 40); updateFatigue(); updateRestBtn(); renderPoints(); if (fatigue <= 0 && oldFatigue > 0) updateChallengeProgress("fatigueZero", 1); }
function updateFatigue() { let el = document.getElementById("fatiguePercent"); if (el) el.innerText = fatigue.toFixed(1); el = document.getElementById("fatigueBar"); if (el) el.style.width = fatigue + "%"; }
function updateRestBtn() { let el = document.getElementById("restCost"); if (el) el.innerText = getRestCost(); }
function checkAutoRest() { if (!autoRest.active || !autoRest.purchased || rebirthCount < 3) return; if (fatigue >= autoRest.threshold) { let cost = getRestCost(); if (mode !== "moder" && points < cost) return; if (mode !== "moder") points -= cost; let oldFatigue = fatigue; fatigue = Math.max(0, fatigue - 40); updateFatigue(); updateRestBtn(); renderPoints(); if (fatigue <= 0 && oldFatigue > 0) updateChallengeProgress("fatigueZero", 1); } }
function checkAchievements() { if (totalWins >= 10 && !achievements.win10) { achievements.win10 = true; points += Math.floor(100 * getStarMult()); } if (totalWins >= 50 && !achievements.win50) { achievements.win50 = true; points += Math.floor(500 * getStarMult()); } if (totalWins >= 100 && !achievements.win100) { achievements.win100 = true; points += Math.floor(1000 * getStarMult()); } if (totalWins >= 500 && !achievements.win500) { achievements.win500 = true; points += Math.floor(5000 * getStarMult()); } if (totalWins >= 1000 && !achievements.win1000) { achievements.win1000 = true; points += Math.floor(10000 * getStarMult()); } if (rebirthCount >= 3 && !achievements.rebirth3) { achievements.rebirth3 = true; points += Math.floor(3000 * getStarMult()); } if (rebirthCount >= 5 && !achievements.rebirth5) { achievements.rebirth5 = true; points += Math.floor(5000 * getStarMult()); } if (maxPoints >= 10000 && !achievements.points10k) { achievements.points10k = true; points += Math.floor(1000 * getStarMult()); } if (maxPoints >= 50000 && !achievements.points50k) { achievements.points50k = true; points += Math.floor(3000 * getStarMult()); } if (maxPoints >= 100000 && !achievements.points100k) { achievements.points100k = true; points += Math.floor(5000 * getStarMult()); } if (totalClicks >= 1000 && !achievements.totalClicks1k) { achievements.totalClicks1k = true; points += Math.floor(500 * getStarMult()); } if (totalClicks >= 10000 && !achievements.totalClicks10k) { achievements.totalClicks10k = true; points += Math.floor(3000 * getStarMult()); } let al = team.length === 6 && team.every(i => myCards[i]?.rarity === "Легендарная"); if (al && !achievements.legendaryTeam) { achievements.legendaryTeam = true; points += Math.floor(1000 * getStarMult()); } let as = team.length === 6 && team.every(i => myCards[i]?.rarity === "Секретная"); if (as && !achievements.secretTeam) { achievements.secretTeam = true; points += Math.floor(5000 * getStarMult()); } let allCommonCheck = team.length === 6 && team.every(i => myCards[i]?.rarity === "Обычная"); if (allCommonCheck && !achievements.allCommon) { achievements.allCommon = true; points += Math.floor(100 * getStarMult()); } let allRareCheck = team.length === 6 && team.every(i => myCards[i]?.rarity === "Редкая"); if (allRareCheck && !achievements.allRare) { achievements.allRare = true; points += Math.floor(200 * getStarMult()); } saveAll(); renderAchievements(); }
function claimCardByTimer() {
    if (window.__mbCollectionCardClaimInProgress === true) return;
    const now = Date.now();
    const cooldownMs = 7200000;
    const lastClaimAt = Number(lastCardClaimTime) || 0;
    const remaining = mode === "moder" || !lastClaimAt
        ? 0
        : Math.max(0, cooldownMs - (now - lastClaimAt));

    if (remaining > 0) {
        updateClaimTimer();
        const totalMinutes = Math.ceil(remaining / 60000);
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        const waitText = hours > 0 ? hours + "ч " + minutes + "м" : minutes + "м";
        if (typeof showFloatingText === "function") {
            showFloatingText("⏳ Следующая карта будет доступна через " + waitText, "#f5af19");
        }
        return;
    }

    window.__mbCollectionCardClaimInProgress = true;
    let cardAdded = false;
    try {
        if (typeof mbGetCollectionTimedGachaWeights !== "function" ||
            typeof mbRollWeightedRarity !== "function" ||
            typeof createCard !== "function") {
            throw new Error("Система выдачи карт ещё не загрузилась.");
        }

        // This is the ONLY source that levels the collection's two-hour reward machine.
        const rarity = mbRollWeightedRarity(mbGetCollectionTimedGachaWeights());
        const card = createCard(rarity);
        if (!card) {
            throw new Error("Не удалось создать карту редкости «" + rarity + "».");
        }

        const isDuplicateCollectionCard = Array.isArray(myCards) && myCards.some(function(existingCard) {
            return existingCard && existingCard.name === card.name && existingCard.rarity === card.rarity;
        });
        const machineInfoBefore = typeof mbGetCommonGachaLevelInfo === "function"
            ? mbGetCommonGachaLevelInfo()
            : { experience: 0, level: 1, progressPercent: 0 };
        const machineProgressBefore = typeof window.MBGetCommonGachaProgress === "function"
            ? window.MBGetCommonGachaProgress()
            : { progressPercent: 0 };
        const collectionMachineLevelUp = typeof mbRegisterCollectionTimedSpin === "function"
            ? mbRegisterCollectionTimedSpin(card, isDuplicateCollectionCard)
            : 0;
        const machineInfoAfter = typeof mbGetCommonGachaLevelInfo === "function"
            ? mbGetCommonGachaLevelInfo()
            : { experience: machineInfoBefore.experience, level: machineInfoBefore.level };
        const machineProgressAfter = typeof window.MBGetCommonGachaProgress === "function"
            ? window.MBGetCommonGachaProgress()
            : { progressPercent: 0 };
        const collectionMachineXpGained = Math.max(0,
            Number(machineInfoAfter.experience) - Number(machineInfoBefore.experience));

        myCards.push(card);
        cardAdded = true;
        lastCardClaimTime = now;
        saveAll();
        updateClaimTimer();

        try {
            if (typeof renderMyCards === "function") renderMyCards();
        } catch (renderError) {
            console.error("[MB collection card] Не удалось обновить коллекцию:", renderError);
        }

        // Keep the XP delta pending until the player has finished the card reveal.
        // The card is already saved; only its visual XP feedback is delayed.
        window.__mbPendingCollectionTimedGachaXP = collectionMachineXpGained > 0
            ? {
                amount: collectionMachineXpGained,
                fromExperience: machineInfoBefore.experience,
                toExperience: machineInfoAfter.experience,
                fromLevel: machineInfoBefore.level,
                toLevel: machineInfoAfter.level,
                fromProgress: machineProgressBefore.progressPercent,
                toProgress: machineProgressAfter.progressPercent,
                levelUp: collectionMachineLevelUp > 0,
                duplicate: isDuplicateCollectionCard,
                rarity: card.rarity
            }
            : null;

        if (window.__mbPendingCollectionCardRevealTimer) {
            clearTimeout(window.__mbPendingCollectionCardRevealTimer);
            window.__mbPendingCollectionCardRevealTimer = null;
        }

        try {
            if (typeof startGachaAnimation === "function") {
                // Start revealing the card immediately. XP animation runs after "ЗАБРАТЬ".
                startGachaAnimation(card, "common", collectionMachineLevelUp, true);
            } else {
                if (typeof sfxCardObtain === "function") sfxCardObtain();
                if (typeof window.MBCompleteCollectionTimedGachaReward === "function") {
                    window.MBCompleteCollectionTimedGachaReward();
                }
            }
        } catch (animationError) {
            console.error("[MB collection card] Ошибка анимации получения:", animationError);
            if (typeof showFloatingText === "function") {
                showFloatingText("🎴 Карта получена: " + card.name, "#2ecc71");
            }
            if (typeof window.MBCompleteCollectionTimedGachaReward === "function") {
                window.MBCompleteCollectionTimedGachaReward();
            }
        }
    } catch (error) {
        console.error("[MB collection card] Ошибка получения карты:", error);
        const message = cardAdded
            ? "Карта добавлена, но произошла ошибка при сохранении или отображении."
            : "Не удалось получить карту: " + (error && error.message ? error.message : "неизвестная ошибка");
        if (typeof showFloatingText === "function") showFloatingText(message, "#ff7777");
        else if (typeof alert === "function") alert(message);
    } finally {
        window.__mbCollectionCardClaimInProgress = false;
    }
}
window.claimCardByTimer = claimCardByTimer;
function mbShowSafePlayerStatsFallback() {
    var damage = Number(window.playerFinalDamage);
    var maxHp = Number(window.playerMaxHp);
    if (!Number.isFinite(damage) || damage < 1) damage = 5;
    if (!Number.isFinite(maxHp) || maxHp < 1) maxHp = 100;
    window.playerFinalDamage = Math.floor(damage);
    window.playerMaxHp = Math.floor(maxHp);
    if (!Number.isFinite(Number(playerHp))) playerHp = maxHp;
    var damageElement = document.getElementById("playerDamage");
    var hpElement = document.getElementById("playerHp");
    var maxHpElement = document.getElementById("playerMaxHp");
    if (damageElement) damageElement.textContent = Math.floor(damage);
    if (hpElement) hpElement.textContent = Math.floor(Number(playerHp) || maxHp);
    if (maxHpElement) maxHpElement.textContent = Math.floor(maxHp);
}

function updateClaimTimer() {
    var display = document.getElementById("claimTimer");
    if (!display) return;
    var now = Date.now();
    var lastClaim = Number(lastCardClaimTime) || 0;
    var remaining = mode === "moder" || !lastClaim
        ? 0
        : Math.max(0, 7200000 - (now - lastClaim));
    display.style.display = "block";
    display.style.visibility = "visible";
    display.style.minHeight = "20px";
    display.setAttribute("role", "status");
    display.setAttribute("aria-live", "polite");
    if (remaining <= 0) {
        display.textContent = "✅ Можно получать!";
        return;
    }
    var totalSeconds = Math.ceil(remaining / 1000);
    var hours = Math.floor(totalSeconds / 3600);
    var minutes = Math.floor((totalSeconds % 3600) / 60);
    var seconds = totalSeconds % 60;
    display.textContent = "⏳ Доступно через: " +
        String(hours).padStart(2, "0") + ":" +
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0");
}
function checkFreeSpinReset() { let n = Date.now(); if (!lastFreeSpinReset) { lastFreeSpinReset = n; saveAll(); return; } let p = (n - lastFreeSpinReset) / 3600000; if (p >= 24) { let rs = Math.floor(p / 24); freeSpins += rs * 3; lastFreeSpinReset += rs * 86400000; saveAll(); } }
function useFreeSpin() { if (freeSpins <= 0) return; let c = createCard(getRandomRarity()); if (!c) return; myCards.push(c); freeSpins--; mbRecordChallengeGachaCard(c); saveAll(); renderMyCards(); renderFreeSpins(); sfxCardObtain(); }
function buySpin() { if (mode !== "moder" && points < 150) return; if (mode !== "moder") points -= 150; let c = createCard(getRandomRarity()); if (!c) return; myCards.push(c); mbRecordChallengeGachaCard(c); saveAll(); renderMyCards(); renderPoints(); sfxCardObtain(); }
function sellCard(idx) { let c = myCards[idx]; if (!c) return; if (c.rarity === "Звёздная") { if (typeof showFloatingText === "function") showFloatingText("🌟 Звёздных персонажей нельзя продавать!", "#c9eaff"); return; } if (c.unsellable) return; let requiresConfirmation = ["Мифическая", "Легендарная", "Секретная", "Босс"].includes(c.rarity); if (!requiresConfirmation) { doSellCard(idx); return; } if (confirm("⚠️ Вы точно хотите продать " + c.name + " (" + c.rarity + ")?")) doSellCard(idx); }
function doSellCard(idx) {
    let c = myCards[idx];
    if (!c || c.rarity === "Звёздная") return;
    if (typeof sfxUISell === 'function') sfxUISell(); 
    points += Math.floor((c.sellPrice || 0) * getStarMult()); 
    if (points > maxPoints) maxPoints = points; 
    totalCardsObtained--; 
    removeCard(idx);
    updateChallengeProgress("cardsSold", 1);
    if (!achievements.sellCard100 && myCards.length <= 0) { achievements.sellCard100 = true; points += Math.floor(200 * getStarMult()); saveAll(); renderAchievements(); } 
}
function removeCard(idx) { let p = team.indexOf(idx); if (p !== -1) { team.splice(p, 1); normalizeMainCard(); } p = afkTeam.indexOf(idx); if (p !== -1) afkTeam.splice(p, 1); myCards.splice(idx, 1); for (let i = 0; i < team.length; i++) if (team[i] > idx) team[i]--; for (let i = 0; i < afkTeam.length; i++) if (afkTeam[i] > idx) afkTeam[i]--; normalizeMainCard(); saveAll(); renderMyCards(); renderTeam(); renderAfkTeam(); updatePlayerStats(); mbUpdateWaystarChallengeAccess(); }
function toggleTeam(idx) { let p = team.indexOf(idx); if (p !== -1) { team.splice(p, 1); } else { if (afkTeam.includes(idx)) return; if (team.length >= 6) return; team.push(idx); } normalizeMainCard(); saveAll(); renderMyCards(); renderTeam(); updatePlayerStats(); checkAchievements(); mbUpdateWaystarChallengeAccess(); }
function toggleAfk(idx) { let p = afkTeam.indexOf(idx); if (p !== -1) afkTeam.splice(p, 1); else { if (team.includes(idx)) return; if (afkTeam.length >= 6) return; afkTeam.push(idx); } saveAll(); renderMyCards(); renderAfkTeam(); }
function countTeamDuplicates() { let counts = {}; team.forEach(idx => { let cd = myCards[idx]; if (cd) { counts[cd.name] = (counts[cd.name] || 0) + 1; } }); return counts; }

// ========== СТАТУС-ЭФФЕКТЫ ==========
function mbGetFirePercentForCard(card, status) {
    var percent = Number(status && status.percent);
    if (!(percent > 0) && card && typeof customCardTemplates !== "undefined") {
        Object.keys(customCardTemplates).some(function(rarity) {
            var template = (customCardTemplates[rarity] || []).find(function(entry) {
                return entry && entry.name === card.name;
            });
            if (!template) return false;
            var sources = [template.statusAbility].concat(template.extraStatus || []);
            var fireTemplate = sources.find(function(entry) { return entry && entry.type === "fire"; });
            if (fireTemplate) percent = Number(fireTemplate.percent) || 0;
            return true;
        });
    }
    return Number.isFinite(percent) && percent > 0 ? Math.min(8, percent) : 0;
}

function getStatusEffects() {
    let bleed = 1.0, freeze = 0, shock = 0, blind = 0, poisonDmg = 0;
    let dupes = countTeamDuplicates();
    let dupMult = {};
    for (let name in dupes) { if (dupes[name] >= 3) dupMult[name] = Math.floor(dupes[name] / 2); else dupMult[name] = 1; }

    var fireByName = Object.create(null);
    var fireCountByName = Object.create(null);
    team.forEach(idx => {
        let cd = myCards[idx];
        if (!cd) return;
        let mult = dupMult[cd.name] || 1;
        let statuses = [];
        if (typeof hasMasteryStatus === 'function' && !hasMasteryStatus(cd)) statuses = [];
        else statuses = [cd?.statusAbility, cd?.ability?.type === 'sevenSpecial' ? { type: 'blind', value: 2 } : null, ...(cd?.extraStatus || [])].filter(Boolean);

        var cardFirePercent = 0;
        statuses.forEach(sa => {
            if (sa.type === 'bleed') bleed += sa.value * mult;
            if (sa.type === 'freezeStacks') freeze += sa.value * mult;
            if (sa.type === 'shock') shock += sa.chance * mult;
            if (sa.type === 'blind') blind += sa.value * mult;
            if (sa.type === 'fire') cardFirePercent = Math.max(cardFirePercent, mbGetFirePercentForCard(cd, sa));
            if (sa.type === 'poison') poisonDmg += sa.damage * mult;
        });
        if (cardFirePercent > 0) {
            fireByName[cd.name] = Math.max(fireByName[cd.name] || 0, cardFirePercent);
            fireCountByName[cd.name] = (fireCountByName[cd.name] || 0) + 1;
        }
    });

    var firePercent = Object.keys(fireByName).reduce(function(total, name) {
        var copies = Math.max(1, fireCountByName[name] || 1);
        return total + fireByName[name] * (1 + (copies - 1) / 3);
    }, 0);
    return { bleed, freeze, shock, blind, firePercent, poisonDmg };
}

function mbUpdateFireChargeStatus() {
    if (!enemyStatuses) return;
    var active = fireBurnCharges.filter(function(charge) {
        return charge && charge.enemy === currentEnemy && charge.ticksRemaining > 0 &&
            currentEnemy && currentEnemy.hp > 0;
    });
    enemyStatuses.fireTicks = active.reduce(function(total, charge) {
        return total + Math.max(0, charge.ticksRemaining);
    }, 0);
    enemyStatuses.fireCharges = active.length;
}

function mbClearFireCharges() {
    if (fireBurnInterval) {
        clearInterval(fireBurnInterval);
        fireBurnInterval = null;
    }
    fireBurnCharges = [];
    if (typeof enemyStatuses !== "undefined" && enemyStatuses) {
        enemyStatuses.fireTicks = 0;
        enemyStatuses.fireCharges = 0;
    }
}

function mbTickFireCharges() {
    if (!currentEnemy || currentEnemy.hp <= 0 ||
        (typeof mbIsWaystarChallengeLocked === "function" && mbIsWaystarChallengeLocked())) {
        mbClearFireCharges();
        return;
    }

    while (fireBurnCharges.length &&
        (!fireBurnCharges[0] || fireBurnCharges[0].enemy !== currentEnemy ||
            fireBurnCharges[0].ticksRemaining <= 0 || fireBurnCharges[0].remainingDamage <= 0)) {
        fireBurnCharges.shift();
    }

    var totalDamage = 0;
    var charge = fireBurnCharges[0];
    if (charge) {
        var ticksLeft = Math.max(1, charge.ticksRemaining);
        var tickDamage = ticksLeft <= 1 ? charge.remainingDamage : charge.remainingDamage / ticksLeft;
        var appliedDamage = Math.min(Math.max(0, currentEnemy.hp), Math.max(0, tickDamage));
        charge.remainingDamage = Math.max(0, charge.remainingDamage - appliedDamage);
        charge.ticksRemaining -= 1;
        totalDamage = appliedDamage;
        if (charge.ticksRemaining <= 0 || charge.remainingDamage <= 0) fireBurnCharges.shift();
    }

    if (totalDamage > 0) {
        currentEnemy.hp = Math.max(0, currentEnemy.hp - totalDamage);
        showFloatingText("🔥 -" + Math.max(1, Math.floor(totalDamage)), "#ff6b6b");
        renderEnemy();
    }
    mbUpdateFireChargeStatus();
    if (typeof updateStatusDisplay === "function") updateStatusDisplay();

    if (currentEnemy.hp <= 0) {
        mbClearFireCharges();
        victory();
        return;
    }
    if (!fireBurnCharges.length && fireBurnInterval) {
        clearInterval(fireBurnInterval);
        fireBurnInterval = null;
    }
}

function mbApplyFireCharge() {
    if (!currentEnemy || currentEnemy.hp <= 0 ||
        (typeof mbIsWaystarChallengeLocked === "function" && mbIsWaystarChallengeLocked())) return;
    var activeForEnemy = fireBurnCharges.filter(function(charge) {
        return charge && charge.enemy === currentEnemy && charge.ticksRemaining > 0;
    });
    if (activeForEnemy.length >= 3) return;

    var effect = getStatusEffects();
    var percent = Math.max(0, Number(effect.firePercent) || 0);
    var maxHp = Number(currentEnemy.maxHp) > 0 ? Number(currentEnemy.maxHp) : Number(currentEnemy.hp);
    if (!(percent > 0) || !(maxHp > 0)) return;

    var totalDamage = maxHp * percent / 100;
    fireBurnCharges.push({
        enemy: currentEnemy,
        percent: percent,
        remainingDamage: totalDamage,
        ticksRemaining: 5
    });
    mbUpdateFireChargeStatus();
    if (!fireBurnInterval) fireBurnInterval = setInterval(mbTickFireCharges, 1000);
    if (typeof updateStatusDisplay === "function") updateStatusDisplay();
}

function applyStatusEffects() {
    let eff = getStatusEffects();
    enemyStatuses.bleedMult = eff.bleed;
    enemyStatuses.freezeStacks = eff.freeze;
    enemyStatuses.shockChance = eff.shock;
    enemyStatuses.blindStacks = eff.blind;
    enemyStatuses.firePercent = eff.firePercent;
    enemyStatuses.fireTicks = 0;
    enemyStatuses.fireCharges = 0;
    enemyStatuses.fireDamage = 0;
    enemyStatuses.poisonDamage = eff.poisonDmg;
}

// ========== ПАССИВНЫЕ МОДИФИКАТОРЫ ==========
function mbEnsureFiniteCardStats(card) {
    if (!card || typeof card !== "object") return false;
    var changed = false;

    // Gurren's progression owns its stats. Sync it before using any rarity fallback.
    if (card.gurrenCard === true &&
        typeof window !== "undefined" &&
        typeof window.syncGurrenCardData === "function") {
        try {
            if (window.syncGurrenCardData(card)) changed = true;
        } catch (error) {
            console.warn("[MB stats] Не удалось синхронизировать Гуррена:", error);
        }
    }

    var template = null;
    var cardName = typeof card.name === "string" ? card.name : "";
    var pools = typeof customCardTemplates !== "undefined" && customCardTemplates
        ? customCardTemplates : {};
    if (cardName) {
        var preferredRarity = typeof card.rarity === "string" ? card.rarity : "";
        if (preferredRarity && Array.isArray(pools[preferredRarity])) {
            template = pools[preferredRarity].find(function(item) {
                return item && item.name === cardName;
            }) || null;
        }
        if (!template) {
            Object.keys(pools).some(function(rarity) {
                var entries = Array.isArray(pools[rarity]) ? pools[rarity] : [];
                var match = entries.find(function(item) {
                    return item && item.name === cardName;
                });
                if (match) {
                    template = match;
                    return true;
                }
                return false;
            });
        }
    }

    var rarityStats = typeof cardStats !== "undefined" && cardStats
        ? cardStats[card.rarity] : null;

    ["damage","hp","speed"].forEach(function(stat) {
        var current = Number(card[stat]);
        if (Number.isFinite(current) && current > 0) {
            if (typeof card[stat] !== "number") {
                card[stat] = current;
                changed = true;
            }
            return;
        }

        var templateValue = template ? Number(template[stat]) : NaN;
        var fallbackValue = rarityStats ? Number(rarityStats[stat]) : NaN;
        var recovered = Number.isFinite(templateValue) && templateValue > 0
            ? templateValue
            : (Number.isFinite(fallbackValue) && fallbackValue > 0
                ? fallbackValue
                : (stat === "speed" ? 0.4 : 1));
        card[stat] = recovered;
        changed = true;
        console.warn("[MB stats] Восстановлена характеристика карты:", cardName || "(без имени)", stat, recovered);
    });

    if (changed && typeof window !== "undefined") window._needSave = true;
    return changed;
}
window.MBEnsureFiniteCardStats = mbEnsureFiniteCardStats;

function getPassiveModifiers() {
    let dm = 1.0, tm = 1.0, bb = 0, hm = 1.0;
    let ab = 1;
    const finiteValue = function(value, fallback) {
        const number = Number(value);
        return Number.isFinite(number) ? number : fallback;
    };
    let dupes = countTeamDuplicates();
    let dupMult = {};
    for (let name in dupes) {
        dupMult[name] = dupes[name] >= 3 ? Math.floor(dupes[name] / 2) : 1;
    }
    team.forEach(idx => {
        let cd = myCards[idx];
        if (!cd) return;
        let mult = finiteValue(dupMult[cd.name], 1);
        let a = cd.ability;
        if (a && typeof hasMasteryAbility === "function" && !hasMasteryAbility(cd)) a = null;
        if (a) {
            const value = finiteValue(a.value, 0);
            if (a.type === "damageAura") dm += value * ab * mult;
            if (a.type === "bossDamage") bb += value * ab * mult;
            if (a.type === "damageReduction") tm -= value * ab * mult;
            if (a.type === "hpBuff") hm += value * ab * mult;
            if (a.type === "bossSupport" && currentEnemy?.isBoss) {
                if (!bossSupportUsedThisFight) {
                    fatigue = Math.max(0, finiteValue(fatigue, 0) - 50);
                    bossSupportUsedThisFight = true;
                }
                bb += 0.15 * ab * mult;
            }
            if (a.type === "bossDoubleSelf" && currentEnemy?.isBoss) dm += 1.0 * ab * mult;
            if (a.type === "bossDouble" && currentEnemy?.isBoss) dm += 1.0 * ab * mult;
            if (a.type === "sevenSpecial") tm -= finiteValue(a.damageReduction, 0.10) * ab * mult;
            if (a.type === "bossDamage" && currentEnemy?.isBoss) {
                tm -= finiteValue(a.bossReduction, 0) * ab * mult;
            }
            if (a.type === "bossDamage" && !currentEnemy?.isBoss) {
                tm -= finiteValue(a.damageReduction, 0) * ab * mult;
            }
            if (a.type === "damageAura") tm += finiteValue(a.damageTakenMod, 0) * ab * mult;
            if (a.type === "dmgTakenIncrease") tm += value * ab * mult;
            if (a.type === "desperateStrike") {
                const threshold = finiteValue(a.threshold, 0.30);
                if (playerHp <= finiteValue(window.playerMaxHp, 100) * threshold) {
                    dm += value * ab * mult;
                }
            }
            if (a.type === "zenoCheckpoint") window.hasZenoInTeam = true;
            if (a.type === "whitebeardSpecial") { /* обрабатывается в defeat() */ }
            if (a.type === "takabaConfidence") { /* обрабатывается в supers.js */ }
        }
        const status = cd.statusAbility;
        if (status && (typeof hasMasteryStatus !== "function" || hasMasteryStatus(cd))) {
            if (status.type === "absoluteFreeze") tm -= finiteValue(status.value, 0) * ab * mult;
            if (status.type === "bossDamageAura" && currentEnemy?.isBoss) {
                bb += finiteValue(status.value, 0) * ab * mult;
            }
        }
    });
    if (dekusNerfWaves > 0) dm -= 0.30;
    if (hasSukunaFingers && sukunaTarget && sukunaExpireTime > Date.now()) dm += 0.5;

    const rebirthMultiplier = finiteValue(getRebirthMult(), 1);
    dm *= rebirthMultiplier;

    if (!Number.isFinite(dm)) dm = 1;
    if (!Number.isFinite(tm)) tm = 1;
    if (!Number.isFinite(bb)) bb = 0;
    if (!Number.isFinite(hm) || hm <= 0) hm = 1;

    return {
        dmgMult: dm,
        takenMult: Math.max(0.01, tm),
        bossBonus: bb,
        hpMult: hm
    };
}

function updatePlayerStats() {
    // Guard against corrupted/undefined save values propagating into player HP and damage.
    var safeFatigue = Number(fatigue);
    if (!Number.isFinite(safeFatigue)) {
        safeFatigue = 0;
        fatigue = 0;
    }
    safeFatigue = Math.max(0, Math.min(100, safeFatigue));
    let m;
    try {
        m = getPassiveModifiers();
    } catch (error) {
        console.error("[MB stats] Ошибка пассивных модификаторов, использую базовые значения:", error);
        m = { dmgMult: 1, hpMult: 1 };
    }
    if (!m || typeof m !== "object") m = {};
    let fm = 1 - safeFatigue / 100;
    let damageUpgrade = 0;
    try {
        damageUpgrade = Number(getUpgradeTotalValue("damage"));
    } catch (error) {
        console.error("[MB stats] Не удалось прочитать улучшение урона:", error);
    }
    if (!Number.isFinite(damageUpgrade) || damageUpgrade < 0) damageUpgrade = 0;
    let base = 5 + damageUpgrade;
    let teamDamageBonus = Number(window.teamDamage);
    if (!Number.isFinite(teamDamageBonus)) teamDamageBonus = 0;
    let total = (base + teamDamageBonus) * fm; 
    let db = 1.0;
    const buffNow = Date.now();
    if (activeBuffs["quadDamage"] && activeBuffs["quadDamage"] > buffNow) db = 4.0;
    else if (activeBuffs["tripleDamage"] && activeBuffs["tripleDamage"] > buffNow) db = 3.0;
    else if (activeBuffs["doubleDamage"] && activeBuffs["doubleDamage"] > buffNow) db = 2.0;
    else if (activeBuffs["dmg15"] && activeBuffs["dmg15"] > buffNow) db = 1.5;
    else if (activeBuffs["dmg13"] && activeBuffs["dmg13"] > buffNow) db = 1.3;
    else if (activeBuffs["dmg115"] && activeBuffs["dmg115"] > buffNow) db = 1.15; 
    let safeDamageMultiplier = Number(m.dmgMult);
    if (!Number.isFinite(safeDamageMultiplier)) safeDamageMultiplier = 1;
    let fd = Math.floor(total * safeDamageMultiplier * db);
    if (!Number.isFinite(fd)) fd = Math.floor(Math.max(1, Number(base) || 5) * db);
    let newcomerDamageBonusActive = typeof newcomerDamageBonusEnd === "number" &&
        newcomerDamageBonusEnd > Date.now() && currentSlot >= 0;
    if (newcomerDamageBonusActive) fd = Math.floor(fd * 2);
    let el = document.getElementById("playerDamage"); if (el) el.innerText = fd; 
    window.playerFinalDamage = fd; 
    let hpUpgrade = upgrades && upgrades.hp ? upgrades.hp : { level: 0, increment: 5 };
    let hpLevel = Number(hpUpgrade.level);
    let hpIncrement = Number(hpUpgrade.increment);
    if (!Number.isFinite(hpLevel) || hpLevel < 0) hpLevel = 0;
    if (!Number.isFinite(hpIncrement) || hpIncrement < 0) hpIncrement = 5;
    let baseHp = 50 + hpLevel * hpIncrement;
    let teamHpBonus = Number(window.teamHpBonus);
    if (!Number.isFinite(teamHpBonus)) teamHpBonus = 0;
    let hpMult = Number(m.hpMult);
    if (!Number.isFinite(hpMult) || hpMult <= 0) hpMult = 1;
    let totalHp = (baseHp + teamHpBonus) * fm * hpMult;
    if (hasSukunaFingers && sukunaTarget && sukunaExpireTime > Date.now()) totalHp *= 1.4; 
    let hb = 1.0;
    if (activeBuffs["tripleHp"] && activeBuffs["tripleHp"] > buffNow) hb = 3.0;
    else if (activeBuffs["doubleHp"] && activeBuffs["doubleHp"] > buffNow) hb = 2.0;
    else if (activeBuffs["hp150"] && activeBuffs["hp150"] > buffNow) hb = 1.5;
    else if (activeBuffs["hp125"] && activeBuffs["hp125"] > buffNow) hb = 1.25; 
    let hungerMult = 1.0;
    try {
        hungerMult = (typeof getHungerHpMult === "function") ? Number(getHungerHpMult()) : 1.0;
    } catch (error) {
        console.error("[MB stats] Ошибка множителя голода:", error);
    }
    if (!Number.isFinite(hungerMult) || hungerMult <= 0) hungerMult = 1.0;
    let maxHp = Math.floor(totalHp * hb * hungerMult);
    if (!Number.isFinite(maxHp) || maxHp < 1) maxHp = 1;
    if (!Number.isFinite(Number(playerHp))) playerHp = maxHp;
    if (playerHp > maxHp && !hpDecayInterval) { 
        hpDecayInterval = setInterval(() => { 
            if (playerHp > maxHp) { 
                playerHp = Math.max(maxHp, playerHp - 2); 
                let el = document.getElementById("playerHp"); 
                if (el) el.innerText = Math.floor(playerHp); 
            } else { 
                clearInterval(hpDecayInterval); 
                hpDecayInterval = null; 
            } 
        }, 1000); 
    } 
    el = document.getElementById("playerHp"); if (el) el.innerText = Math.floor(playerHp);
    el = document.getElementById("playerMaxHp"); if (el) el.innerText = maxHp;
    window.playerMaxHp = maxHp; 
}

function shouldHideClickCombatText(text) {
    const checkbox = typeof document !== "undefined"
        ? document.getElementById("hideClickTextsCheckbox")
        : null;
    const hideEnabled = !!(arenaSettings && arenaSettings.hideClickTexts) || !!(checkbox && checkbox.checked);
    if (!hideEnabled) return false;

    const value = String(text == null ? "" : text).trim();
    const isCombatText =
        /^[-−]\s*\d/.test(value) ||
        /КРИТ|ВАНШОТ|КОМБО/i.test(value) ||
        /БЕЛОУС:\s*x5/i.test(value) ||
        /💔\s*[-−]\s*\d/.test(value) ||
        /🔥\s*[-−]\s*\d/.test(value);

    // Loot and item-receipt popups: fruit, eggs, unique drops, crafted resources and purchases.
    const isItemReceipt =
        /^(?:🍎\s*.+!|🥚\s*Яйцо!|🔑\s*Ключ получен!|🪨\s*Кусок камня!|🍎\s*Куплено!)$/i.test(value) ||
        /^🎁\s*.+\sкуплено!$/i.test(value) ||
        /^🥤\s*Пасхалка:/i.test(value) ||
        /\s\+\d+$/.test(value) && !/[⭐⚡💰]/.test(value) ||
        /^[^\s]+\s+.+\s\+\d+$/u.test(value) ||
        /готово!$/i.test(value) && !/уровень|настройки/i.test(value);

    // Reward popups from victories, boss rewards, leveling and quest completion.
    const isRewardText =
        /\+\s*[\d,.]+\s*(?:⭐|⚡|очк(?:о|а|ов)?|сил(?:а|ы|у)|опыт(?:а)?|exp)/i.test(value) ||
        /\+\s*[\d,.]+\s*СИЛЫ\s+ЗА\s+БОССА/i.test(value) ||
        /^🎉\s*УРОВЕНЬ\s+\d+!/i.test(value) ||
        /^✅\s*Квест:/i.test(value);

    return isCombatText || isItemReceipt || isRewardText;
}
window.MBShouldHideClickTexts = shouldHideClickCombatText;

function showFloatingText(text, color) {
    if (shouldHideClickCombatText(text)) return;
    const area = document.getElementById('clickArea');
    if (!area) return;
    const phoneMode = arenaSettings && arenaSettings.graphics === "phone";
    // On phone graphics, skip routine per-hit damage numbers; combat math remains untouched.
    if (phoneMode && /^-\d/.test(String(text))) return;
    const active = area.querySelectorAll('.floating-text');
    const maxActive = phoneMode ? 4 : 14;
    if (active.length >= maxActive) {
        for (let i = 0; i <= active.length - maxActive; i++) active[i].remove();
    }
    const el = document.createElement('div');
    el.className = 'floating-text';
    el.textContent = text;
    el.style.color = color;
    el.style.left = Math.random() * 60 + 20 + '%';
    el.style.top = '50%';
    area.appendChild(el);
    setTimeout(() => el.remove(), phoneMode ? 650 : 1000);
}
function showModal(title, content) { 
    if (typeof window.MBCancelModalAnimations === "function") window.MBCancelModalAnimations();
    if (typeof sfxUIModalOpen === 'function') sfxUIModalOpen(); 
    let el = document.getElementById("modalContent"); 
    if (el) el.innerHTML = '<h2>' + title + '</h2><p style="margin-top:10px;white-space:pre-line;">' + content + '</p><button class="btn btn-primary" style="width:100%;padding:12px;" onclick="closeModal()">Закрыть</button>'; 
    el = document.getElementById("modalOverlay"); 
    if (el) el.style.display = "flex"; 
}
window.MBCompleteCollectionTimedGachaReward = function() {
    const pendingXp = window.__mbPendingCollectionTimedGachaXP;
    window.__mbPendingCollectionTimedGachaXP = null;

    closeModal();

    if (!pendingXp || typeof window.MBAnimateCollectionTimedGachaXP !== "function") return;
    window.requestAnimationFrame(function() {
        const collectionTab = document.getElementById("collectionTab");
        if (collectionTab && !collectionTab.classList.contains("active")) return;
        window.MBAnimateCollectionTimedGachaXP(pendingXp);
    });
};

function closeModal() {
    if (typeof window.MBCancelModalAnimations === "function") window.MBCancelModalAnimations();
    if (typeof window.MBClearPassSelectionCallbacks === "function") window.MBClearPassSelectionCallbacks();
    if (window.__mbPendingCollectionCardRevealTimer) {
        clearTimeout(window.__mbPendingCollectionCardRevealTimer);
        window.__mbPendingCollectionCardRevealTimer = null;
    }
    window.__mbGachaRevealOpen = false;
    window.__mbGachaUpgradeModalToken = (Number(window.__mbGachaUpgradeModalToken) || 0) + 1;
    if (typeof sfxUIModalClose === "function") sfxUIModalClose();
    const overlay = document.getElementById("modalOverlay");
    const modal = document.getElementById("modalContent");
    if (overlay) {
        overlay.style.display = "none";
        overlay.style.removeProperty("pointer-events");
    }
    if (modal) modal.style.removeProperty("pointer-events");
    if (typeof passHandleBatchFollowupModalClosed === "function") passHandleBatchFollowupModalClosed();
}
function startFireEffectPassive(damage, durationMs) { if (fireInterval) { clearInterval(fireInterval); fireInterval = null; } let elapsed = 0; fireInterval = setInterval(() => { if (!currentEnemy || currentEnemy.hp <= 0 || (typeof mbIsWaystarChallengeLocked === "function" && mbIsWaystarChallengeLocked())) { if (fireInterval) { clearInterval(fireInterval); fireInterval = null; } return; } currentEnemy.hp -= damage; showFloatingText("🔥 -" + damage, "#ff6b6b"); renderEnemy(); elapsed += 2000; if (elapsed >= durationMs || currentEnemy.hp <= 0) { if (fireInterval) { clearInterval(fireInterval); fireInterval = null; } if (currentEnemy && currentEnemy.hp <= 0) victory(); } }, 2000); }

// ========== ОФЛАЙН-ПРОГРЕСС ==========
function processOfflineProgress() { 
    if (!afkTeam.length) return; 
    let now = Date.now(); 
    let elapsed = Math.floor((now - lastSaveTime) / 1000); 
    if (elapsed < 10) return; 
    let maxElapsed = Math.min(elapsed, getAfkMaxOfflineSeconds());
    // Offline simulation stays on the normal interval to avoid millions of simulated ticks.
    let afkIntervalSeconds = getAfkFarmBaseTickIntervalMs() / 1000;
    let wavesCompleted = Math.floor(maxElapsed / afkIntervalSeconds); 
    if (wavesCompleted <= 0) return; 
    let simWave = afkCurrentWave || wave; 
    let simHp = playerHp; 
    let simBaseDmg = (5 + getUpgradeTotalValue('damage')) * 0.8 + (window.afkTeamDamage || 0); 
    let simMaxHp = Math.max(1, Math.floor((50 + upgrades.hp.level * upgrades.hp.increment) * 0.8 + (window.afkTeamHpBonus || 0))); 
    let earnedPoints = 0; 
    let earnedCards = 0; 
    let startWaveForPower = simWave;
    for (let w = 0; w < wavesCompleted; w++) { 
        let ehp = 50 + simWave * 12; 
        let edmg = 15 + simWave * 6; 
        const isAfkBossWave = simWave % 10 === 0;
        if (isAfkBossWave) { ehp *= 4; edmg *= 3; }
        const earlyWaveStrength = getWaveEnemyStrengthMultiplier(simWave, isAfkBossWave);
        ehp = Math.max(1, Math.floor(ehp * earlyWaveStrength));
        edmg = Math.max(1, Math.floor(edmg * earlyWaveStrength));
        const simDmg = getAfkFarmHitDamage(simWave, simBaseDmg, ehp);
        while (ehp > 0 && simHp > 0) {
            ehp -= simDmg;
            if (ehp <= 0) break;
            if (Math.random() < 0.33) simHp -= Math.floor(edmg * 0.9 * getAfkIncomingDamageMultiplier(simWave));
        }
        if (simHp <= 0) {
            if (afkTeamCanResurrect()) simHp = Math.floor(simMaxHp);
            else { simHp = Math.floor(simMaxHp * 0.8); simWave = Math.max(1, simWave - 5); continue; }
        } 
        let rew = simWave % 10 === 0 ? Math.floor(simWave / 2 * getStarMult()) : Math.floor(simWave / 3 * getStarMult()); 
        earnedPoints += rew; 
        simWave++; 
        afkWinsCompleted = (afkWinsCompleted || 0) + 1; 
        simHp = Math.min(simMaxHp, simHp + Math.floor(simMaxHp * (0.2 + getAfkTeamWinHealPercent())));
        if (simWave % 10 === 0 && Math.random() < getAfkCardDropChance(0.015)) {
            let rarity = getBossRewardRarity(simWave); 
            if (rarity !== "Босс") { let c = createCard(rarity); if (c) { myCards.push(c); earnedCards++; } } 
        } 
    } 
    if (earnedPoints > 0) { 
        points += earnedPoints; 
        if (points > maxPoints) maxPoints = points; 
        afkWavesCompleted += wavesCompleted; 
        afkCurrentWave = simWave;
        // AFK farming has its own wave counter and never changes combat progression. 
        if (typeof getPowerPerWave === 'function' && typeof getPowerPoints === 'function' && typeof setPowerPoints === 'function') {
            let powerEarned = 0;
            for (let w = startWaveForPower; w < simWave; w++) {
                powerEarned += getPowerPerWave(w);
            }
            if (powerEarned > 0) {
                setPowerPoints(getPowerPoints() + powerEarned);
                showFloatingText("⚡ +" + powerEarned + " СИЛЫ за АФК!", "#ffd700");
            }
        }
        if (typeof tryDropLoot === 'function') {
            let drops = Math.floor(wavesCompleted * 0.5);
            for (let i = 0; i < drops; i++) {
                if (Math.random() < 0.03) addItem("bone", 1);
                if (Math.random() < 0.01) addItem("raw_meat", 1);
                if (Math.random() < 0.005) addItem("coin", 1);
            }
        }
        if (typeof tryDropResources === 'function') {
            let resourceDrops = Math.floor(wavesCompleted * 0.3);
            for (let i = 0; i < resourceDrops; i++) {
                tryDropResources(simWave, false);
            }
        }
        let mins = Math.floor(elapsed / 60); 
        showFloatingText("💤 АФК: +" + earnedPoints + "⭐ за " + mins + "мин!", "#2ecc71"); 
        updateChallengeProgress("earnPoints", earnedPoints); 
        updateChallengeProgress("wins", wavesCompleted); 
        saveAll(); 
    } 
    lastSaveTime = now; 
}

// ========== ПАЛЬЦЫ СУКУНЫ ==========
function showSukunaModal(onSelected) {
    const completion = typeof onSelected === "function" ? onSelected : null;
    if (!hasSukunaFingers && mode !== "moder" && !completion) return;
    window.MBPassSelectionCallbacks.sukuna = completion;
    if (typeof window.MBCancelModalAnimations === "function") window.MBCancelModalAnimations();
    let html='<h2>🗿 Выберите героя для Пальцев Сукуны</h2><div style="max-height:300px;overflow-y:auto;">';
    const squad=Array.isArray(team)?team.map(function(idx){return myCards[idx];}).filter(Boolean):[];
    const targets=squad.length?squad:(Array.isArray(myCards)?myCards.filter(Boolean):[]);
    if(!targets.length) html+='<p style="color:#888;">Нет доступных героев. Награда останется у тебя, пока не появятся карты.</p>';
    else targets.forEach(function(cd){
        const active=sukunaTarget===cd.name && sukunaExpireTime>Date.now();
        const safe=String(cd.name).replace(/\\/g,"\\\\").replace(/'/g,"\\'");
        const call=active?"":"applySukuna('"+safe+"')";
        html+='<div class="team-select-item '+(active?"disabled":"")+'" onclick="'+call+'"><span>'+
            escapeHtml(cd.name)+'</span><span>'+(active?"✅ Активен":"▶ Выбрать")+'</span></div>';
    });
    html+='</div><button class="btn" style="width:100%;margin-top:10px;background:#e74c3c;" onclick="closeModal()">Закрыть</button>';
    const modal=document.getElementById("modalContent"); if(modal) modal.innerHTML=html;
    const overlay=document.getElementById("modalOverlay"); if(overlay) overlay.style.display="flex";
}
function applySukuna(name) {
    const completion = window.MBPassSelectionCallbacks ? window.MBPassSelectionCallbacks.sukuna : null;
    const isPassChoice = typeof completion === "function";
    if(!hasSukunaFingers && !isPassChoice) return;
    if(!Array.isArray(myCards)||!myCards.some(function(card){return card && card.name===name;})) {
        showFloatingText("Такого героя больше нет в коллекции.","#ff7777"); return;
    }
    if(isPassChoice) hasSukunaFingers=true;
    sukunaTarget=name; sukunaExpireTime=Date.now()+3600000;
    if(window.MBPassSelectionCallbacks) window.MBPassSelectionCallbacks.sukuna=null;
    saveAll(); renderAll(); updatePlayerStats(); closeModal();
    showFloatingText("🗿 Пальцы Сукуны: "+name+" усилен на 1 час!","#ff4444");
    if(isPassChoice) completion();
}
window.buySukuna = function () {
    const cost = 15000;
    if (hasSukunaFingers || (mode !== "moder" && points < cost)) return;
    if (mode !== "moder") points -= cost;
    hasSukunaFingers = true;
    saveAll();
    renderShop();
    renderPoints();
    updatePlayerStats();
    showSukunaModal();
};
// ========== ГАЧА ==========
const gachaPrices = { common: 200, rare: 400, superRare: 800, epic: 1600, mythic: 3200, legendary: 10000, secret: 20000, star: 50000 };
function resetGachaLimits() {
    gachaDailyLimits = { common:0, rare:0, superRare:0, epic:0, mythic:0, legendary:0, secret:0, star:0 };
    legendaryGachaTokens = 0;
    secretGachaTokens = 0;
    starGachaTokens = 0;
    gachaLimitCooldownAt = null;
    lastGachaReset = Date.now();
    saveAll();
}
function checkGachaReset() { let now = Date.now(); if (gachaLimitCooldownAt && now - gachaLimitCooldownAt >= 12 * 60 * 60 * 1000) { resetGachaLimits(); } }
function grantBossGachaReward(bossWave) {
    var completedWave = Math.floor(Number(bossWave) || 0);
    if (typeof defeatedBosses !== 'undefined' && Array.isArray(defeatedBosses) && completedWave > 0) {
        if (!defeatedBosses.includes(completedWave)) defeatedBosses.push(completedWave);
    }
    checkGachaReset();
    let legendaryToAdd = Math.min(2, 15 - legendaryGachaTokens);
    if (legendaryToAdd > 0) {
        legendaryGachaTokens += legendaryToAdd;
        showFloatingText("🎰 +" + legendaryToAdd + " ЛЕГЕНДАРНЫХ КРУТОК!", "#ffd700");
    }
    if (secretGachaTokens < 4 && Math.random() < 0.15) {
        secretGachaTokens++;
        showFloatingText("🎰 СЕКРЕТНАЯ КРУТКА!", "#ff00ff");
    }

    // One 10% permission roll for each first clear at wave 100, 200, 300, etc.
    // The failed result is stored too, so replaying one boss cannot reroll it.
    if (completedWave > 0 && completedWave % 100 === 0 &&
        !starGachaRewardCheckedBosses.includes(completedWave)) {
        starGachaRewardCheckedBosses.push(completedWave);
        if (starGachaTokens < 2 && Math.random() < 0.10) {
            starGachaTokens++;
            showFloatingText("🌟 ПОЛУЧЕН ТОКЕН ЗВЁЗДНОЙ КРУТКИ! (10%)", "#f3f9ff");
        }
    }
    saveAll();
    if (typeof renderGachaTab === 'function') renderGachaTab();
}
window.MBCancelGachaAnimation = function() {
    window.__mbGachaAnimationToken = (Number(window.__mbGachaAnimationToken) || 0) + 1;
    if (typeof window.__mbGachaAnimationTimer !== "undefined" && window.__mbGachaAnimationTimer !== null) {
        clearTimeout(window.__mbGachaAnimationTimer);
        window.__mbGachaAnimationTimer = null;
    }
    if (typeof gachaAnimationActive !== "undefined") gachaAnimationActive = false;
};
window.MBCancelModalAnimations = function() {
    if (typeof window.MBCancelGachaAnimation === "function") window.MBCancelGachaAnimation();
    if (typeof window.MBStopPassGachaAnimation === "function") window.MBStopPassGachaAnimation();
};

function forceStopGachaAnimation() {
    if (typeof window.MBCancelGachaAnimation === "function") window.MBCancelGachaAnimation();
    closeModal();
    gachaAnimationActive = false;
    gachaAnimationData = null;
}
function performGacha(type) {
    initAudio();
    checkGachaReset();
    if (gachaAnimationActive) forceStopGachaAnimation();

    // Pass vouchers are true free spins: they do not consume regular permits,
    // stars, or the normal daily gacha quota.
    const passFreeSpinKey = type === "star"
        ? "freeStarGachaSpins"
        : (type === "secret" ? "freeSecretGachaSpins" : null);
    const hasPassFreeSpin = !!(
        passFreeSpinKey &&
        typeof passData !== "undefined" &&
        passData &&
        Number(passData[passFreeSpinKey]) > 0
    );

    if (type === "star" && mode !== "moder" && starGachaTokens <= 0 && !hasPassFreeSpin) {
        alert("Нет разрешения на звёздную крутку. Победите босса на каждой 100-й волне: шанс получить токен — 10%.");
        return;
    }

    if (mode !== "moder") {
        if (type === "legendary" && legendaryGachaTokens <= 0) {
            alert("Нет разрешений на легендарную крутку! Победите нового босса.");
            return;
        }
        if (type === "secret" && secretGachaTokens <= 0 && !hasPassFreeSpin) {
            alert("Нет разрешений на секретную крутку! Победите нового босса.");
            return;
        }
        if (!hasPassFreeSpin && (gachaDailyLimits[type] || 0) >= (gachaDailyMax[type] || 0)) {
            alert("Дневной лимит круток этого типа исчерпан!");
            return;
        }
        if (!hasPassFreeSpin && points < (gachaPrices[type] || 0)) {
            alert("Не хватает звёзд!");
            return;
        }
    }

    let rarity = rollGachaRarity(type);
    let card = createCard(rarity);

    // Если все доступные звёздные персонажи уже собраны, звёздный результат заменяется секретным.
    if (!card && type === "star" && rarity === "Звёздная") {
        rarity = "Секретная";
        card = createCard(rarity);
    }
    if (!card) return;

    if (mode !== "moder") {
        if (hasPassFreeSpin) {
            passData[passFreeSpinKey] = Math.max(0, Math.floor(Number(passData[passFreeSpinKey]) || 0) - 1);
        } else {
            points -= gachaPrices[type];
            gachaDailyLimits[type] = (gachaDailyLimits[type] || 0) + 1;
            if (type === "legendary") legendaryGachaTokens--;
            if (type === "secret") secretGachaTokens--;
            if (type === "star") starGachaTokens--;
            if ((gachaDailyLimits[type] || 0) >= (gachaDailyMax[type] || 0) && !gachaLimitCooldownAt) {
                gachaLimitCooldownAt = Date.now();
            }
        }
    }

    myCards.push(card);
    totalCardsObtained++;
    mbRecordChallengeGachaCard(card);
    if (points > maxPoints) maxPoints = points;
    if (!discoveredCards.includes(card.name)) discoveredCards.push(card.name);
    saveAll();
    renderAll();
    if (typeof renderGachaTab === "function") renderGachaTab();
    renderPoints();
    // Paid gacha spins are completely separate from the collection's two-hour machine.
    startGachaAnimation(card, type, 0, false);
}
function mbGetCommonGachaLevelInfo() {
    const experience = Math.max(0, Math.min(250, Math.floor(Number(mbCommonGachaExperience) || 0)));
    if (experience < 40) return { level: 1, name: "Старая", experience: experience, levelStart: 0, nextExperience: 40, isMax: false };
    if (experience < 125) return { level: 2, name: "Улучшенная", experience: experience, levelStart: 40, nextExperience: 125, isMax: false };
    if (experience < 250) return { level: 3, name: "Продвинутая", experience: experience, levelStart: 125, nextExperience: 250, isMax: false };
    return { level: 4, name: "Совершенная", rarity: "Эпическая", experience: 250, levelStart: 250, nextExperience: 250, isMax: true };
}

function mbGetCommonGachaPityState() {
    if (!mbCommonGachaPity || typeof mbCommonGachaPity !== "object") {
        mbCommonGachaPity = { rare: 0, superRare: 0, epic: 0, mythic: 0 };
    }
    ["rare", "superRare", "epic", "mythic"].forEach(function(key) {
        mbCommonGachaPity[key] = Math.max(0, Math.min(10000, Math.floor(Number(mbCommonGachaPity[key]) || 0)));
    });
    return mbCommonGachaPity;
}

function mbGetCommonGachaPityBonuses() {
    const pity = mbGetCommonGachaPityState();
    return {
        "Редкая": Math.min(8, pity.rare * 0.2),
        "Сверх редкая": Math.min(6, pity.superRare * 0.1),
        "Эпик": Math.min(4, pity.epic * 0.05),
        "Мифическая": Math.min(2, pity.mythic * 0.02)
    };
}

// Called only after a successful two-hour collection card claim, never by paid gacha or card-reveal animations.
function mbRegisterCollectionTimedSpin(card, isDuplicate) {
    if (!card || !card.rarity) return 0;
    const beforeLevel = mbGetCommonGachaLevelInfo().level;
    const pity = mbGetCommonGachaPityState();
    const ranks = { "Обычная": 0, "Редкая": 1, "Сверх редкая": 2, "Эпик": 3, "Мифическая": 4, "Легендарная": 5, "Секретная": 6, "Звёздная": 7 };
    const rank = Object.prototype.hasOwnProperty.call(ranks, card.rarity) ? ranks[card.rarity] : -1;
    const thresholds = { rare: 1, superRare: 2, epic: 3, mythic: 4 };
    Object.keys(thresholds).forEach(function(key) {
        pity[key] = rank >= thresholds[key] ? 0 : Math.min(10000, pity[key] + 1);
    });

    const currentLevelInfo = mbGetCommonGachaLevelInfo();
    const experienceByRarity = {
        "Обычная": 5,
        "Редкая": 4,
        "Сверх редкая": 3,
        "Эпик": 3,
        "Мифическая": 2,
        "Легендарная": 2,
        "Секретная": 1
    };
    const hasExperienceValue = Object.prototype.hasOwnProperty.call(experienceByRarity, card.rarity);
    const xpGain = currentLevelInfo.isMax || !hasExperienceValue
        ? 0
        : experienceByRarity[card.rarity] + (isDuplicate ? 1 : 0);
    mbCommonGachaExperience = Math.min(250, currentLevelInfo.experience + xpGain);
    const afterLevel = mbGetCommonGachaLevelInfo().level;
    return afterLevel > beforeLevel ? afterLevel : 0;
}

window.MBGetCommonGachaProgress = function() {
    const levelInfo = mbGetCommonGachaLevelInfo();
    const pity = mbGetCommonGachaPityState();
    const weights = mbApplyRarityDropPotion(mbGetCollectionTimedGachaWeights());
    const total = Object.keys(weights).reduce(function(sum, rarity) {
        const value = Number(weights[rarity]);
        return sum + (Number.isFinite(value) && value > 0 ? value : 0);
    }, 0);
    const chances = {};
    Object.keys(weights).forEach(function(rarity) {
        const value = Number(weights[rarity]);
        chances[rarity] = total > 0 && Number.isFinite(value) && value > 0 ? value / total * 100 : 0;
    });
    const bonuses = mbGetCommonGachaPityBonuses();
    const progressPercent = levelInfo.isMax ? 100 :
        Math.max(0, Math.min(100, (levelInfo.experience - levelInfo.levelStart) /
            Math.max(1, levelInfo.nextExperience - levelInfo.levelStart) * 100));
    return {
        experience: levelInfo.experience,
        level: levelInfo.level,
        name: levelInfo.name,
        rarity: levelInfo.rarity || null,
        nextExperience: levelInfo.nextExperience,
        isMax: levelInfo.isMax,
        progressPercent: progressPercent,
        pity: {
            rare: pity.rare,
            superRare: pity.superRare,
            epic: pity.epic,
            mythic: pity.mythic
        },
        pityBonuses: bonuses,
        chances: chances
    };
};

window.MBFinishCommonGachaSpin = function(level) {
    const nextLevel = Math.floor(Number(level) || 0);
    closeModal();
    if (nextLevel < 2 || nextLevel > 4) return;
    window.__mbGachaRevealOpen = true;
    const upgradeModalToken = (Number(window.__mbGachaUpgradeModalToken) || 0) + 1;
    window.__mbGachaUpgradeModalToken = upgradeModalToken;
    window.setTimeout(function() {
        if (window.__mbGachaRevealOpen !== true ||
            window.__mbGachaUpgradeModalToken !== upgradeModalToken) return;
        const modal = document.getElementById("modalContent");
        const overlay = document.getElementById("modalOverlay");
        if (!modal || !overlay) return;
        const names = { 2: "Улучшенная", 3: "Продвинутая", 4: "Совершенная" };
        const visual = typeof window.MBGetCommonGachaMachineHTML === "function"
            ? window.MBGetCommonGachaMachineHTML(nextLevel)
            : '<div style="font-size:76px;text-align:center;">🎰</div>';
        modal.innerHTML =
            '<div class="mb-gacha-upgrade-scene">' +
                '<div class="mb-gacha-upgrade-kicker">ЭВОЛЮЦИЯ МЕХАНИЗМА</div>' +
                '<h2>🎉 КРУТКА УЛУЧШЕНА!</h2>' +
                '<div class="mb-gacha-upgrade-machine">' + visual + '</div>' +
                '<div class="mb-gacha-upgrade-level">УРОВЕНЬ ' + nextLevel + ' · ' + names[nextLevel] + '</div>' +
                '<p>Механизм стал мощнее. Шансы получения карты раз в 2 часа улучшены.</p>' +
                '<button class="btn btn-primary" style="width:100%;padding:12px;margin-top:14px;pointer-events:auto;" onclick="window.MBCompleteCollectionTimedGachaReward()">ПРОДОЛЖИТЬ</button>' +
            '</div>';
        overlay.style.display = "flex";
        mbSetGachaRevealPointerMode();
        window.__mbGachaRevealOpen = true;
        if (typeof sfxLevelUp === "function") sfxLevelUp();
    }, 70);
};

function mbGetGachaRarityWeights(type) {
    // Paid gacha keeps its original, independent rarity tables.
    const distributions = {
        common: { "Мифическая": 1, "Эпик": 2, "Сверх редкая": 8, "Редкая": 20, "Обычная": 69 },
        rare: { "Мифическая": 3, "Эпик": 7, "Сверх редкая": 20, "Редкая": 60, "Обычная": 10 },
        superRare: { "Легендарная": 2, "Мифическая": 5, "Эпик": 18, "Сверх редкая": 55, "Редкая": 20 },
        epic: { "Секретная": 0.2, "Легендарная": 7.8, "Мифическая": 22, "Эпик": 50, "Сверх редкая": 20 },
        mythic: { "Секретная": 0.8, "Легендарная": 29.2, "Мифическая": 50, "Эпик": 20 },
        legendary: { "Секретная": 2, "Легендарная": 78, "Мифическая": 20 },
        secret: { "Секретная": 20, "Легендарная": 80 },
        star: { "Звёздная": 10, "Секретная": 90 }
    };
    return Object.assign({}, distributions[type] || { "Обычная": 100 });
}

function mbGetCollectionTimedGachaWeights() {
    const machineLevel = mbGetCommonGachaLevelInfo().level;
    const levelDistributions = {
        1: { "Обычная": 69, "Редкая": 20, "Сверх редкая": 8, "Эпик": 2, "Мифическая": 1 },
        2: { "Обычная": 60, "Редкая": 23, "Сверх редкая": 10, "Эпик": 5, "Мифическая": 2 },
        3: { "Обычная": 52, "Редкая": 24, "Сверх редкая": 13, "Эпик": 7, "Мифическая": 4 },
        4: { "Эпик": 15, "Мифическая": 50, "Легендарная": 30, "Секретная": 5 }
    };
    const weights = Object.assign({}, levelDistributions[machineLevel] || levelDistributions[1]);
    const bonuses = mbGetCommonGachaPityBonuses();

    if (machineLevel < 4) {
        let transferredFromCommon = 0;
        Object.keys(bonuses).forEach(function(rarity) {
            const bonus = Number(bonuses[rarity]) || 0;
            weights[rarity] = (Number(weights[rarity]) || 0) + bonus;
            transferredFromCommon += bonus;
        });
        // On levels 1-3, existing pity bonuses are transferred from the Common pool.
        weights["Обычная"] = Math.max(0, (Number(weights["Обычная"]) || 0) - transferredFromCommon);
    } else {
        // Level 4 has no Common/Rare/Super Rare results. Epic pity is taken from Mythic,
        // and Mythic pity is taken from Legendary, keeping the total chance at 100%.
        const epicBonus = Number(bonuses["Эпик"]) || 0;
        const mythicBonus = Number(bonuses["Мифическая"]) || 0;
        weights["Эпик"] += epicBonus;
        weights["Мифическая"] -= epicBonus;
        weights["Мифическая"] += mythicBonus;
        weights["Легендарная"] -= mythicBonus;
    }
    return weights;
}

// Возвращает точные шансы этой крутки по той же формуле, что использует rollGachaRarity/createCard.
window.MBGetGachaOdds = function(type) {
    const adjustedWeights = mbApplyRarityDropPotion(mbGetGachaRarityWeights(type));
    const rarityPotion = mbGetActiveRarityDropPotion();
    const characterPotion = mbGetActiveCharacterDropPotion();
    const rarityPotionApplied = !!(
        rarityPotion &&
        Object.prototype.hasOwnProperty.call(adjustedWeights, rarityPotion.rarity) &&
        Number(adjustedWeights[rarityPotion.rarity]) > 0
    );
    let characterPotionApplied = false;

    const templatePools = {};
    Object.keys(adjustedWeights).forEach(function(rarity) {
        let templates = (customCardTemplates[rarity] || []).filter(function(template) {
            if (!template || !template.name || template.name === "Белоус") return false;
            if (template.patchId && !(window.MBPatches && window.MBPatches.isUnlocked(template.patchId))) return false;
            if (template.minWave && mode !== "moder" && (Number(wave) || 1) < Number(template.minWave)) return false;
            if (template.gurrenCard === true && mbHasGurrenCard()) return false;
            if (rarity === "Звёздная" && mbHasDuplicateStarCharacter(template.name)) return false;
            return true;
        });
        const minRebirth = rarity === "Секретная" ? 1 : 0;
        const validTemplates = templates.filter(function(template) {
            return mode === "moder" || (template.minRebirth || minRebirth) <= rebirthCount;
        });

        if (rarity === "Звёздная") {
            templatePools[rarity] = validTemplates;
        } else {
            // createCard falls back to the full rarity template list if rebirth filtering
            // leaves no valid templates. Mirror that behavior for displayed probabilities.
            templatePools[rarity] = validTemplates.length ? validTemplates : templates;
        }
        templatePools[rarity]._usesCharacterPotion = validTemplates.length > 0;
    });

    // If every Star card is already owned/unavailable, performGacha converts the 10% Star
    // result into a Secret card. Move that exact probability mass to Secret.
    if (type === "star" && (!templatePools["Звёздная"] || !templatePools["Звёздная"].length)) {
        adjustedWeights["Секретная"] = (Number(adjustedWeights["Секретная"]) || 0) +
            (Number(adjustedWeights["Звёздная"]) || 0);
        delete adjustedWeights["Звёздная"];
    }

    const totalWeight = Object.keys(adjustedWeights).reduce(function(total, rarity) {
        const weight = Number(adjustedWeights[rarity]);
        return total + (Number.isFinite(weight) && weight > 0 ? weight : 0);
    }, 0);
    const rows = [];

    Object.keys(adjustedWeights).forEach(function(rarity) {
        const weight = Number(adjustedWeights[rarity]);
        if (!Number.isFinite(weight) || weight <= 0 || totalWeight <= 0) return;
        const rarityChance = weight / totalWeight * 100;
        const templates = templatePools[rarity] || [];
        const cards = [];

        if (!templates.length) {
            cards.push({ name: "???", chance: rarityChance, withinRarity: 100, boosted: false });
        } else {
            const potionCanApply = !!(
                characterPotion &&
                templatePools[rarity]._usesCharacterPotion &&
                characterPotion.rarity === rarity
            );
            const targetIndex = potionCanApply
                ? templates.findIndex(function(template) { return template && template.name === characterPotion.name; })
                : -1;
            const targetWeight = Number(characterPotion && characterPotion.multiplier) === 1.5 ? 1.5 : 2;
            const templateTotal = targetIndex >= 0
                ? templates.length - 1 + targetWeight
                : templates.length;
            if (targetIndex >= 0) characterPotionApplied = true;

            const cardOddsByName = new Map();
            templates.forEach(function(template, index) {
                const cardWeight = index === targetIndex ? targetWeight : 1;
                const withinRarity = cardWeight / templateTotal * 100;
                const chance = rarityChance * cardWeight / templateTotal;
                const previous = cardOddsByName.get(template.name);
                if (previous) {
                    previous.chance += chance;
                    previous.withinRarity += withinRarity;
                    previous.boosted = previous.boosted || index === targetIndex;
                } else {
                    cardOddsByName.set(template.name, {
                        name: template.name,
                        chance: chance,
                        withinRarity: withinRarity,
                        boosted: index === targetIndex
                    });
                }
            });
            cardOddsByName.forEach(function(card) { cards.push(card); });
            cards.sort(function(a, b) { return b.chance - a.chance || a.name.localeCompare(b.name, "ru"); });
        }

        rows.push({ rarity: rarity, chance: rarityChance, cards: cards });
    });

    rows.sort(function(a, b) {
        return b.chance - a.chance || a.rarity.localeCompare(b.rarity, "ru");
    });
    return {
        type: type,
        rows: rows,
        rarityPotion: rarityPotion,
        characterPotion: characterPotion,
        rarityPotionApplied: rarityPotionApplied,
        characterPotionApplied: characterPotionApplied,
        totalWeight: totalWeight
    };
};

function rollGachaRarity(type) {
    return mbRollWeightedRarity(mbGetGachaRarityWeights(type));
}
function getRarityColor(rarity) { let colors = { "Обычная": "#ffffff", "Редкая": "#17a2b8", "Сверх редкая": "#28a745", "Эпик": "#9b59b6", "Мифическая": "#e74c3c", "Легендарная": "#ffd700", "Секретная": "#ff6b6b", "Звёздная": "#f3f9ff" }; return colors[rarity] || "#ffffff"; }
function getRarityEmoji(rarity) { let emojis = { "Обычная": "⚪", "Редкая": "🔵", "Сверх редкая": "🟢", "Эпик": "🟣", "Мифическая": "🔴", "Легендарная": "🟡", "Секретная": "💎", "Звёздная": "🌟" }; return emojis[rarity] || "❓"; }
function getCardResultHTML(card) { let rarityColor = getRarityColor(card.rarity); let rarityEmoji = getRarityEmoji(card.rarity); let cardImg = typeof getCardImage === 'function' ? getCardImage(card.name) : null; let imgHTML = cardImg ? '<img src="' + cardImg + '" style="width:100px;height:100px;border-radius:12px;object-fit:cover;margin-bottom:10px;">' : ''; return '<div style="text-align:center;">' + '<div style="font-size:64px;margin-bottom:10px;">' + rarityEmoji + '</div>' + imgHTML + '<div style="font-size:32px;font-weight:900;color:' + rarityColor + ';text-shadow: 0 0 30px ' + rarityColor + ';margin-bottom:8px;">' + card.name + '</div>' + '<div class="rarity-tag ' + rarityColors[card.rarity] + '" style="font-size:18px;padding:10px 25px;">' + card.rarity + '</div>' + '<div style="margin-top:15px;font-size:18px;">💪 ' + card.damage + ' ❤️ ' + card.hp + '</div>' + (card.ability ? '<div style="margin-top:10px;color:#f5af19;font-weight:bold;">✨ ' + card.ability.desc + '</div>' : '') + '</div>'; }
function mbSetGachaRevealPointerMode() {
    const overlay = document.getElementById("modalOverlay");
    const modal = document.getElementById("modalContent");
    if (overlay) overlay.style.setProperty("pointer-events", "none", "important");
    if (modal) {
        modal.style.setProperty("pointer-events", "none", "important");
        modal.querySelectorAll("button, a, input, select, textarea").forEach(function(element) {
            element.style.setProperty("pointer-events", "auto", "important");
        });
    }
}

function startGachaAnimation(card, type, collectionMachineLevelUp, isCollectionTimedSpin) {
    if (typeof window.MBCancelModalAnimations === "function") window.MBCancelModalAnimations();
    const token=(Number(window.__mbGachaAnimationToken)||0)+1;
    window.__mbGachaAnimationToken=token;
    window.__mbGachaAnimationTimer=null;
    const levelUp = Math.floor(Number(collectionMachineLevelUp) || 0);
    const finishAction = levelUp >= 2 && levelUp <= 4
        ? "window.MBFinishCommonGachaSpin(" + levelUp + ")"
        : "window.MBCompleteCollectionTimedGachaReward()";
    const perfectCommonReveal = isCollectionTimedSpin === true &&
        mbGetCommonGachaLevelInfo().level === 4;
    const pools={
        common:["Обычная","Редкая","Сверх редкая","Эпик","Мифическая"],
        rare:["Обычная","Редкая","Сверх редкая","Эпик","Мифическая"],
        superRare:["Редкая","Сверх редкая","Эпик","Мифическая","Легендарная"],
        epic:["Сверх редкая","Эпик","Мифическая","Легендарная","Секретная"],
        mythic:["Эпик","Мифическая","Легендарная","Секретная"],
        legendary:["Мифическая","Легендарная","Секретная"],
        secret:["Легендарная","Секретная"],
        star:["Секретная","Звёздная"]
    };
    const pool=pools[type]||["Обычная","Редкая","Сверх редкая","Эпик"];
    const previews=[];
    for(let i=0;i<8;i++){
        const fake=createCard(pool[Math.floor(Math.random()*pool.length)],{preview:true});
        if(fake) previews.push(fake);
    }
    previews.push(card);
    gachaAnimationActive=true;
    const modal=document.getElementById("modalContent");
    const overlay=document.getElementById("modalOverlay");
    if(!modal||!overlay){gachaAnimationActive=false;return;}
    window.__mbGachaRevealOpen = true;
    overlay.style.display="flex";
    mbSetGachaRevealPointerMode();
    let i=0,flashes=0,speed=80;
    function tick(){
        if(token!==window.__mbGachaAnimationToken) return;
        window.__mbGachaAnimationTimer=null;
        if(flashes>=24){
            const resultHeading = perfectCommonReveal
                ? '<div class="mb-gacha-perfect-caption">✦ СОВЕРШЕННАЯ КРУТКА ✦</div>'
                : '<h2>🎰 Выпала карта!</h2>';
            const resultCard = perfectCommonReveal
                ? '<div class="mb-gacha-perfect-reveal">' + getCardResultHTML(card) + '</div>'
                : getCardResultHTML(card);
            modal.innerHTML=resultHeading+resultCard+
                '<button class="btn btn-primary" style="width:100%;padding:12px;margin-top:15px;pointer-events:auto;" onclick="' + finishAction + '">ЗАБРАТЬ</button>';
            mbSetGachaRevealPointerMode();
            if(typeof sfxCardObtain==="function") sfxCardObtain();
            gachaAnimationActive=false;
            return;
        }
        const current=previews[i%previews.length];
        const color=getRarityColor(current.rarity);
        modal.innerHTML='<h2>🎰 Крутка...</h2><div style="text-align:center;padding:10px;">'+
            '<div style="font-size:48px;margin-bottom:10px;">🎴</div>'+
            '<div style="font-size:28px;font-weight:900;color:'+color+';text-shadow:0 0 20px '+color+';margin-bottom:8px;">'+
            escapeHtml(current.name)+'</div><div class="rarity-tag '+rarityColors[current.rarity]+
            '" style="font-size:16px;padding:8px 20px;">'+current.rarity+'</div>'+
            '<div style="margin-top:12px;font-size:16px;">💪 '+current.damage+' ❤️ '+current.hp+'</div></div>'+
            '<button class="btn" style="width:100%;padding:8px;margin-top:10px;background:#e74c3c;border:none;color:white;font-weight:bold;pointer-events:auto;" onclick="' + finishAction + '">⏭️ ПРОПУСТИТЬ</button>';
        mbSetGachaRevealPointerMode();
        i++;flashes++;
        if(flashes>16) speed+=40; else if(flashes>12) speed+=20; else if(flashes>7) speed+=10;
        window.__mbGachaAnimationTimer=setTimeout(tick,speed);
    }
    tick();
}


function getLegendaryWeaponGachaPool() {
    const recipes = typeof window !== "undefined" && Array.isArray(window.WEAPON_RECIPES)
        ? window.WEAPON_RECIPES : [];
    return recipes.filter(function(recipe) {
        return recipe && recipe.id && recipe.rarity === "Легендарная";
    });
}
window.MBGetLegendaryWeaponPool = getLegendaryWeaponGachaPool;

window.showLegendaryWeaponGachaOdds = function() {
    const pool = getLegendaryWeaponGachaPool();
    const modal = document.getElementById("modalContent");
    const overlay = document.getElementById("modalOverlay");
    if (!modal || !overlay) return;

    const chance = pool.length ? 100 / pool.length : 0;
    let html = '<div style="max-height:72vh;overflow-y:auto;color:#f5f2ff;">' +
        '<div style="font-size:10px;font-weight:900;letter-spacing:1.2px;color:#ffe29a;">ТАБЛИЦА ВЕРОЯТНОСТЕЙ</div>' +
        '<h2 style="margin:3px 0 8px;">🔫 Легендарная оружейная гача</h2>' +
        '<p style="font-size:12px;line-height:1.45;color:#c8c3d6;">Каждое доступное легендарное оружие имеет одинаковый шанс выпадения.</p>';
    if (!pool.length) {
        html += '<p style="color:#ffb4a8;">Сейчас нет доступных легендарных рецептов оружия.</p>';
    } else {
        pool.forEach(function(item) {
            const name = typeof escapeHtml === "function" ? escapeHtml(item.name) : String(item.name);
            html += '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 4px;border-bottom:1px solid rgba(255,255,255,.07);">' +
                '<span style="font-size:13px;">' + (item.icon || "🔫") + ' ' + name + '</span>' +
                '<b style="color:#ffdf83;white-space:nowrap;">' + chance.toLocaleString("ru-RU", { maximumFractionDigits: 2 }) + '%</b></div>';
        });
    }
    html += '<button type="button" class="btn" style="width:100%;margin-top:12px;" onclick="closeModal()">Закрыть</button></div>';
    modal.innerHTML = html;
    overlay.style.display = "flex";
};

function startLegendaryWeaponGachaAnimation(weapon, pool) {
    if (typeof window.MBCancelModalAnimations === "function") window.MBCancelModalAnimations();
    const token = (Number(window.__mbGachaAnimationToken) || 0) + 1;
    window.__mbGachaAnimationToken = token;
    window.__mbGachaAnimationTimer = null;
    gachaAnimationActive = true;

    const modal = document.getElementById("modalContent");
    const overlay = document.getElementById("modalOverlay");
    if (!modal || !overlay) {
        gachaAnimationActive = false;
        return;
    }
    overlay.style.display = "flex";

    const previews = pool.filter(function(item) { return item && item.id !== weapon.id; });
    const previewPool = previews.length ? previews : [weapon];
    const getSafe = function(value) {
        return typeof escapeHtml === "function" ? escapeHtml(String(value || "")) : String(value || "");
    };
    let flashes = 0;
    let speed = 65;

    function showResult() {
        if (token !== window.__mbGachaAnimationToken) return;
        window.__mbGachaAnimationTimer = null;
        gachaAnimationActive = false;
        const name = getSafe(weapon.name);
        const description = getSafe(weapon.desc || "Легендарное оружие.");
        const icon = getSafe(weapon.icon || "🔫");
        const damage = Number(weapon.damageMult);
        const stats = Number.isFinite(damage) && damage > 0
            ? '<div style="margin-top:8px;color:#d9d2c4;font-size:12px;">Множитель урона: ×' + damage.toLocaleString("ru-RU", { maximumFractionDigits: 2 }) + '</div>'
            : "";
        modal.innerHTML = '<div style="text-align:center;padding:8px 2px;">' +
            '<div style="font-size:11px;font-weight:900;letter-spacing:1.6px;color:#ffdf83;">ЛЕГЕНДАРНАЯ ОРУЖЕЙНАЯ ГАЧА</div>' +
            '<h2 style="margin:6px 0 14px;">🎉 ВЫПАЛО ЛЕГЕНДАРНОЕ ОРУЖИЕ!</h2>' +
            '<div style="width:116px;height:116px;margin:0 auto 12px;display:flex;align-items:center;justify-content:center;border-radius:22px;border:1px solid rgba(255,215,100,.7);background:radial-gradient(circle,rgba(255,215,100,.25),rgba(40,27,8,.7));box-shadow:0 0 28px rgba(255,190,50,.28);font-size:64px;">' + icon + '</div>' +
            '<div style="font-size:25px;font-weight:900;color:#ffdf83;text-shadow:0 0 18px rgba(255,190,50,.45);">' + name + '</div>' +
            '<div style="display:inline-block;margin-top:8px;padding:6px 15px;border-radius:20px;border:1px solid rgba(255,215,100,.4);background:rgba(255,190,50,.12);color:#ffe7a6;font-weight:900;font-size:12px;">🟡 ЛЕГЕНДАРНОЕ</div>' +
            '<p style="margin:12px 0 0;color:#ddd;font-size:13px;line-height:1.45;">' + description + '</p>' + stats +
            '<p style="margin:12px 0 0;color:#9be0b2;font-size:12px;">Добавлено в хранилище оружия. Надеть его можно в инвентаре.</p>' +
            '<button class="btn btn-primary" style="width:100%;padding:12px;margin-top:15px;" onclick="closeModal()">ЗАБРАТЬ</button></div>';
        if (typeof sfxCardObtain === "function") sfxCardObtain();
    }

    function tick() {
        if (token !== window.__mbGachaAnimationToken) return;
        window.__mbGachaAnimationTimer = null;
        if (flashes >= 24) {
            showResult();
            return;
        }
        const current = previewPool[Math.floor(Math.random() * previewPool.length)] || weapon;
        const icon = getSafe(current.icon || "🔫");
        const name = getSafe(current.name);
        modal.innerHTML = '<div style="text-align:center;padding:12px 4px;">' +
            '<div style="font-size:11px;font-weight:900;letter-spacing:1.4px;color:#ffdf83;">🔫 ЛЕГЕНДАРНАЯ ОРУЖЕЙНАЯ ГАЧА</div>' +
            '<h2 style="margin:7px 0 15px;">Крутка...</h2>' +
            '<div style="width:108px;height:108px;margin:0 auto 12px;display:flex;align-items:center;justify-content:center;border-radius:20px;border:1px solid rgba(255,215,100,.48);background:radial-gradient(circle,rgba(255,215,100,.18),rgba(40,27,8,.65));font-size:59px;">' + icon + '</div>' +
            '<div style="min-height:34px;font-size:23px;font-weight:900;color:#ffdf83;text-shadow:0 0 18px rgba(255,190,50,.35);">' + name + '</div>' +
            '<div style="margin-top:6px;color:#ffe7a6;font-size:12px;font-weight:800;">🟡 ЛЕГЕНДАРНОЕ ОРУЖИЕ</div>' +
            '<div style="height:5px;margin:18px 10px 0;border-radius:5px;background:rgba(255,255,255,.12);overflow:hidden;"><div style="height:100%;width:' + Math.round(flashes / 24 * 100) + '%;background:linear-gradient(90deg,#d99b35,#fff0a8);"></div></div>' +
            '</div>';
        flashes++;
        if (flashes > 18) speed += 38;
        else if (flashes > 14) speed += 17;
        else if (flashes > 10) speed += 8;
        window.__mbGachaAnimationTimer = setTimeout(tick, speed);
    }
    tick();
}

function performLegendaryWeaponGacha(fromPassReward) {
    // The weapon roulette is intentionally exclusive to the 35th Multiverse Pass reward.
    if (fromPassReward !== true) return;
    initAudio();
    if (gachaAnimationActive) {
        if (typeof showFloatingText === "function") showFloatingText("⌛ Сначала дождись завершения текущей крутки.", "#ffcc66");
        return;
    }

    const pool = getLegendaryWeaponGachaPool();
    if (!pool.length) {
        if (typeof showFloatingText === "function") showFloatingText("Легендарное оружие пока недоступно.", "#ff7777");
        return;
    }

    const storage = typeof window.getWeaponStorage === "function" ? window.getWeaponStorage() : null;
    if (!Array.isArray(storage) || typeof window.saveCraftingData !== "function") {
        if (typeof showFloatingText === "function") showFloatingText("Хранилище оружия пока недоступно.", "#ff7777");
        return;
    }

    // One free roll per claimed Pass reward. No stars, tokens, or regular gacha limits are used.
    const recipe = pool[Math.floor(Math.random() * pool.length)];
    const weapon = JSON.parse(JSON.stringify(recipe));
    weapon.uid = Date.now() + Math.random() + Math.random();
    weapon.craftedAt = Date.now();

    storage.push(weapon);
    window.saveCraftingData();
    saveAll();
    if (typeof renderInventory === "function") renderInventory();
    if (typeof updatePlayerStats === "function") updatePlayerStats();

    startLegendaryWeaponGachaAnimation(weapon, pool);
}

// ============================================================
// ГЕНЕРАЦИЯ ВРАГА
// ============================================================
function mbWasUniqueBossDefeatedForAutoSkip(bossWave) {
    if (Number(bossWave) === 500) {
        // The accepted Luffy quest is a distinct 2.0 encounter, never a repeat-boss skip.
        if (typeof mbIsWaystarLuffyQuestActive === "function" && mbIsWaystarLuffyQuestActive()) return false;
        return typeof window !== 'undefined' && window.waystarDefeatedThisRun === true;
    }
    return typeof defeatedBosses !== 'undefined' && Array.isArray(defeatedBosses) && defeatedBosses.includes(Number(bossWave));
}
function mbScheduleAutoSkipDefeatedBoss(bossWave, isUniqueBoss) {
    if (Number(bossWave) === 1000 || Number(bossWave) === 1500) return false; // Roger/Whitebeard and Anti-Spiral replays stay manual.
    if (!isUniqueBoss || !arenaSettings || arenaSettings.autoSkipDefeatedBosses !== true) return false;
    const targetWave = Number(bossWave);
    if (!mbWasUniqueBossDefeatedForAutoSkip(targetWave)) return false;
    if (window.__mbAutoSkipScheduledWave === targetWave) return true;
    const enemyAtSchedule = currentEnemy;
    window.__mbAutoSkipScheduledWave = targetWave;
    setTimeout(function() {
        if (window.__mbAutoSkipScheduledWave === targetWave) window.__mbAutoSkipScheduledWave = null;
        if (!arenaSettings || arenaSettings.autoSkipDefeatedBosses !== true) return;
        if (Number(wave) !== targetWave || !currentEnemy || currentEnemy !== enemyAtSchedule || !currentEnemy.isBoss || currentEnemy.hp <= 0) return;
        // Re-check at execution time in case a special challenge was accepted after scheduling.
        if (!mbWasUniqueBossDefeatedForAutoSkip(targetWave)) return;
        currentEnemy.hp = 0;
        if (typeof showFloatingText === 'function') showFloatingText("⏭️ Повторный босс пропущен!", "#ffaa00");
        victory();
    }, 0);
    return true;
}

// Early progression difficulty curve. Returns the remaining enemy strength multiplier.
// The assistance is strongest on rebirth 0 and fades by 20% of its base effect per rebirth.
// From rebirth 5 onward, early enemies use their normal strength.
function getWaveEnemyStrengthMultiplier(targetWave, isBossEncounter) {
    var w = Math.max(1, Math.floor(Number(targetWave) || 1));
    var rebirths = Math.max(0, Math.floor(Number(rebirthCount) || 0));
    var assistanceFactor = Math.max(0, 1 - rebirths / 5);

    if (w <= 100) {
        // On rebirth 0 regular enemies are reduced by 80%;
        // dedicated arena bosses on waves 50 and 100 are reduced by 65%.
        var baseWeakness = isBossEncounter && (w === 50 || w === 100) ? 0.65 : 0.80;
        return 1 - baseWeakness * assistanceFactor;
    }
    if (w >= 200) return 1;

    // Ease the rebirth-scaled early-game assistance out between waves 100 and 200.
    // On rebirth 0 wave 150 is about 27.4% weaker than normal.
    var remainingWeakness = 0.80 * Math.pow(12 / 35, (w - 100) / 50);
    return 1 - remainingWeakness * assistanceFactor;
}
window.MBGetWaveEnemyStrengthMultiplier = getWaveEnemyStrengthMultiplier;
window.MBAdvanceActiveCheckpointToHighest = mbAdvanceActiveCheckpointToHighest;

function generateEnemy() { 
    firstAttackThisFight = true; 
    bossSupportUsedThisFight = false; 
    if (hpDecayInterval) { clearInterval(hpDecayInterval); hpDecayInterval = null; } 
    if (fireInterval) { clearInterval(fireInterval); fireInterval = null; } 
    mbClearFireCharges();
    el = document.getElementById("dialogBox"); if (el) el.style.display = "none"; 
    currentDialog = null; 
    let world = getCurrentWorld(); 
    let isBoss = wave % 10 === 0; 
    let isUniqueBoss = (typeof bossTemplates !== 'undefined' && bossTemplates[wave] !== undefined); 
    let hp, dmg, name, dialogue = "", enemyStat = null; 
    const arenaWaves = [50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800, 850, 900, 950, 1000, 1100, 1200, 1300, 1400, 1500, 1600, 1700, 1800, 1900, 2000, 2100, 2200, 2300, 2400, 2500, 2600, 2700, 2800, 2900, 3000, 3200, 3400, 3600, 3800, 4000, 4200, 4400, 4600, 4800, 5000, 10000];

    if (isUniqueBoss) { 
        let bt = bossTemplates[wave]; 
        hp = Math.floor((50 + wave * 12) * bt.hpMult); 
        dmg = Math.floor((15 + wave * 6) * bt.dmgMult / 2); 
        name = bt.name; 
        dialogue = bt.dialogue || ""; 
        if (bt.enemyStatus) enemyStat = bt.enemyStatus; 
        showBossDialogue(dialogue); 
        sfxBossAppear(); 
        if (wave === 10000) currentDialog = finalBossResponses; 
    } else if (isBoss) { 
        hp = Math.floor((50 + wave * 12) * 2); 
        dmg = Math.floor((15 + wave * 6) * 1); 
        // Every 10th wave is a mini-boss unless this wave has a dedicated fight button.
        const hasDedicatedFightButton = arenaWaves.includes(Number(wave));
        name = hasDedicatedFightButton ? "👑 БОСС" : "⚔️ МИНИ-БОСС"; 
        hideBossDialogue(); 
    } else { 
        hp = 50 + wave * 12; 
        dmg = 15 + wave * 6; 
        name = enemyNames[Math.floor(Math.random() * enemyNames.length)]; 
        let randomStat = enemyStatusPool[Math.floor(Math.random() * enemyStatusPool.length)]; 
        if (randomStat) enemyStat = randomStat; 
        hideBossDialogue(); 
    } 
    var earlyWaveStrength = getWaveEnemyStrengthMultiplier(wave, isBoss || isUniqueBoss);
    hp = Math.max(1, Math.floor(hp * earlyWaveStrength));
    dmg = Math.max(1, Math.floor(dmg * earlyWaveStrength));
    // Any boss without a dedicated arena-fight button is presented as a mini-boss.
    if ((isBoss || isUniqueBoss) && !arenaWaves.includes(wave)) {
        name = isUniqueBoss ? "⚔️ МИНИ-БОСС: " + name : "⚔️ МИНИ-БОСС";
    }
    enemyStatuses = { fireTicks:0, fireCharges:0, firePercent:0, fireDamage:0, poisonDamage:0, bleedMult:1.0, freezeStacks:0, shockChance:0, blindStacks:0 }; 
    if (enemyStat) { 
        if (enemyStat.type === "freezeStacks") enemyStatuses.freezeStacks = enemyStat.value; 
        if (enemyStat.type === "bleed") enemyStatuses.bleedMult = 1 + enemyStat.value; 
        if (enemyStat.type === "shock") enemyStatuses.shockChance = enemyStat.chance; 
    } 
    applyStatusEffects(); 
    currentEnemy = { name, hp, maxHp:hp, damage:dmg, isBoss:isBoss||isUniqueBoss }; 

    let showArenaBtn = (isBoss || isUniqueBoss) && Number(wave) >= 50 && arenaWaves.includes(Number(wave));
    
    let btn = document.getElementById("startArenaBtn");
    let livingBtn = document.getElementById("startLivingStoneBtn");
    let livingSuperBtn = document.getElementById("startLivingStoneSuperBtn");
    if (livingSuperBtn && Number(wave) !== 2000) livingSuperBtn.style.display = "none";
    let waystarBtn = document.getElementById("startWaystarBtn");
    let skipBtn = document.getElementById("skipArenaBtn");
    let rwbBtn = document.getElementById("startRogerWB");
    let antiSpiralButtonReset = document.getElementById("startAntiSpiralBossBtn");
    if (antiSpiralButtonReset) antiSpiralButtonReset.style.display = "none";
    
    if (wave === 200 && isUniqueBoss) {
        let alreadyDefeatedStone = typeof defeatedBosses !== 'undefined' && Array.isArray(defeatedBosses) && defeatedBosses.includes(200);
        if (btn) btn.style.display = "none";
        if (livingBtn) livingBtn.style.display = alreadyDefeatedStone ? "none" : "block";
        if (waystarBtn) waystarBtn.style.display = "none";
        if (rwbBtn) rwbBtn.style.display = "none";
        if (alreadyDefeatedStone) {
            currentEnemy.hp = Math.floor(currentEnemy.hp * 0.2);
            currentEnemy.maxHp = currentEnemy.hp;
            currentEnemy.isWeakenedStone = true;
            currentEnemy.name = "🪨 Живой Камень (ослабленный)";
        }
    } 
    else if (wave === 500 && isUniqueBoss) {
        let questActive = mbIsWaystarLuffyQuestActive();
        // A Luffy 2.0 challenge is not a replay of the ordinary Waystar boss.
        let alreadyDefeatedWaystar = !questActive && (typeof window !== 'undefined' && window.waystarDefeatedThisRun === true);
        let hasWaystarLuffyTeam = mbHasWaystarLuffyTeam();
        let waystarChallengeReady = questActive && hasWaystarLuffyTeam;
        currentEnemy.__mbWaystarBaseName = currentEnemy.name;
        if (btn) btn.style.display = "none";
        if (livingBtn) livingBtn.style.display = "none";
        // Без активного квеста доступен обычный бой. Принятый квест переключает кнопку на испытание 2.0.
        if (waystarBtn) {
            let canStartWaystar = !alreadyDefeatedWaystar && (!questActive || waystarChallengeReady);
            waystarBtn.style.display = canStartWaystar ? "block" : "none";
            waystarBtn.textContent = questActive
                ? "🌟 СРАЗИТЬСЯ С ПУТЕВОДНОЙ ЗВЕЗДОЙ 2.0!"
                : "🌟 СРАЗИТЬСЯ С ПУТЕВОДНОЙ ЗВЕЗДОЙ!";
        }
        if (rwbBtn) rwbBtn.style.display = "none";
        if (!alreadyDefeatedWaystar && questActive) {
            currentEnemy.name = waystarChallengeReady
                ? "🌟 Путеводная Звезда 2.0"
                : "🔒 Испытание Луффи — нужны все 6 разных форм";
        }
        if (alreadyDefeatedWaystar) {
            currentEnemy.hp = Math.floor(currentEnemy.hp * 0.5);
            currentEnemy.maxHp = currentEnemy.hp;
            currentEnemy.isWeakenedWaystar = true;
            currentEnemy.name = "🌟 Путеводная Звезда (ослабленная)";
        }
    }
    else if (wave === 1000) {
        let alreadyDefeatedRogerWB = typeof defeatedBosses !== 'undefined' && Array.isArray(defeatedBosses) && defeatedBosses.includes(1000);
        if (btn) btn.style.display = "none";
        if (livingBtn) livingBtn.style.display = "none";
        if (waystarBtn) waystarBtn.style.display = "none";
        
        if (!rwbBtn) {
            rwbBtn = document.createElement('button');
            rwbBtn.id = "startRogerWB";
            rwbBtn.className = "btn btn-waystar-start";
            rwbBtn.style.cssText = "width:100%;padding:18px;font-size:18px;margin-bottom:10px;";
            rwbBtn.innerHTML = "👑 СРАЗИТЬСЯ С ЛЕГЕНДАМИ! 👑";
            rwbBtn.onclick = function() {
                if (typeof startRogerWhitebeardFight === 'function') {
                    startRogerWhitebeardFight();
                }
            };
            let container = document.querySelector('#fightSubTab .card') || document.body;
            if (container) container.insertBefore(rwbBtn, container.firstChild);
        }
        
        if (alreadyDefeatedRogerWB) {
            rwbBtn.style.display = "none";
            currentEnemy.hp = Math.floor(currentEnemy.hp * 0.3);
            currentEnemy.maxHp = currentEnemy.hp;
            currentEnemy.name = "👑 РОДЖЕР и БЕЛОУС (ослабленные)";
        } else {
            rwbBtn.style.display = "block";
        }
    }
    else if (Number(wave) === 1500) {
        let alreadyDefeatedAntiSpiral = typeof defeatedBosses !== 'undefined' && Array.isArray(defeatedBosses) && defeatedBosses.includes(1500);
        let antiSpiralBtn = document.getElementById("startAntiSpiralBossBtn");
        if (btn) btn.style.display = "none";
        if (livingBtn) livingBtn.style.display = "none";
        if (waystarBtn) waystarBtn.style.display = "none";
        if (rwbBtn) rwbBtn.style.display = "none";
        if (antiSpiralBtn) antiSpiralBtn.style.display = "block";
        if (alreadyDefeatedAntiSpiral) {
            currentEnemy.hp = Math.max(1, Math.floor(currentEnemy.hp * 0.2));
            currentEnemy.maxHp = currentEnemy.hp;
            currentEnemy.isWeakenedAntiSpiral = true;
            currentEnemy.name = "♾️ Антиспиральщик (ослабленный)";
        }
    }
    else if (wave === 2000 && isUniqueBoss) {
        let alreadyDefeatedSuperStone = typeof defeatedBosses !== "undefined" &&
            Array.isArray(defeatedBosses) && defeatedBosses.includes(2000);
        if (btn) btn.style.display = "none";
        if (livingBtn) livingBtn.style.display = "none";
        if (waystarBtn) waystarBtn.style.display = "none";
        if (rwbBtn) rwbBtn.style.display = "none";
        if (livingSuperBtn) livingSuperBtn.style.display = alreadyDefeatedSuperStone ? "none" : "block";
        if (alreadyDefeatedSuperStone) {
            currentEnemy.hp = Math.max(1, Math.floor(currentEnemy.hp * 0.2));
            currentEnemy.maxHp = currentEnemy.hp;
            currentEnemy.isWeakenedSuperStone = true;
            currentEnemy.name = "🪨 Живой Камень Прайм (ослабленный)";
        }
    }
    else {
        let antiSpiralBtn = document.getElementById("startAntiSpiralBossBtn");
        if (antiSpiralBtn) antiSpiralBtn.style.display = "none";
        if (livingSuperBtn) livingSuperBtn.style.display = "none";
        if (livingBtn) livingBtn.style.display = "none";
        if (waystarBtn) waystarBtn.style.display = "none";
        if (rwbBtn) rwbBtn.style.display = "none";
        if (btn) btn.style.display = showArenaBtn ? "block" : "none";
    }
    
    if (skipBtn) {
        let alreadyDefeated = isUniqueBoss && mbWasUniqueBossDefeatedForAutoSkip(wave);
        // Wave 1000 intentionally has no manual skip option.
        skipBtn.style.display = Number(wave) === 1000 ? "none" : (alreadyDefeated ? "block" : "none");
    }

    // Notify the optional first-run guide only when a real dedicated fight button exists.
    // Every-10-wave mini-bosses without a separate arena button are intentionally excluded.
    if (typeof window !== "undefined" && typeof CustomEvent === "function") {
        var mbTutorialBossButtonIds = [
            "startArenaBtn", "startLivingStoneBtn", "startWaystarBtn",
            "startRogerWB", "startAntiSpiralBossBtn", "startLivingStoneSuperBtn"
        ];
        var mbTutorialBossButton = null;
        for (var mbTutorialBossIndex = 0; mbTutorialBossIndex < mbTutorialBossButtonIds.length; mbTutorialBossIndex++) {
            var mbCandidate = document.getElementById(mbTutorialBossButtonIds[mbTutorialBossIndex]);
            if (mbCandidate && mbCandidate.style.display !== "none" &&
                window.getComputedStyle(mbCandidate).display !== "none") {
                mbTutorialBossButton = mbCandidate;
                break;
            }
        }
        if (mbTutorialBossButton) {
            window.dispatchEvent(new CustomEvent("mb:boss-available", {
                detail: {
                    wave: Number(wave) || 0,
                    buttonId: mbTutorialBossButton.id,
                    bossName: currentEnemy && currentEnemy.name ? currentEnemy.name : "Босс",
                    isUniqueBoss: !!isUniqueBoss
                }
            }));
        }
    }

    if (typeof window.MBUpdateDioMansionEntrance === "function") {
        window.MBUpdateDioMansionEntrance();
    }
    startBattleMusic(); renderEnemy(); updateStatusDisplay(); updateEnemyStatusDisplay();
    mbScheduleAutoSkipDefeatedBoss(wave, isUniqueBoss);
}
function showBossDialogue(msg) { let d = document.getElementById("bossDialogue"); if (d) { d.innerText = '«' + msg + '»'; d.style.display = "block"; } }
function hideBossDialogue() { let d = document.getElementById("bossDialogue"); if (d) d.style.display = "none"; }
function skipArenaFight() { 
    if (!currentEnemy || !currentEnemy.isBoss) return; 
    let isUniqueBoss = (typeof bossTemplates !== 'undefined' && bossTemplates[wave] !== undefined); 
    if (!isUniqueBoss) return; 
    let alreadyDefeated = mbWasUniqueBossDefeatedForAutoSkip(wave);
    if (!alreadyDefeated) return; 
    currentEnemy.isBoss = false; 
    currentEnemy.damage = Math.floor((15 + wave * 6) * 1); 
    if (typeof defeatedBosses !== 'undefined' && Array.isArray(defeatedBosses)) { 
        if (!defeatedBosses.includes(wave)) { 
            defeatedBosses.push(wave); 
        } 
    } 
    let arenaBtn = document.getElementById("startArenaBtn"); 
    if (arenaBtn) arenaBtn.style.display = "none"; 
    let livingBtn = document.getElementById("startLivingStoneBtn"); 
    if (livingBtn) livingBtn.style.display = "none"; 
    let waystarBtn = document.getElementById("startWaystarBtn"); 
    if (waystarBtn) waystarBtn.style.display = "none"; 
    let rwbBtn = document.getElementById("startRogerWB"); 
    if (rwbBtn) rwbBtn.style.display = "none"; 
    let antiSpiralBtn = document.getElementById("startAntiSpiralBossBtn");
    if (antiSpiralBtn) antiSpiralBtn.style.display = "none";
    let skipBtn = document.getElementById("skipArenaBtn"); 
    if (skipBtn) skipBtn.style.display = "none"; 
    if (typeof showFloatingText === 'function') showFloatingText("⏭️ Арена пропущена!", "#ffaa00"); 
}
function createCardFromTemplate(tm, r, options) {
    if (!tm) return null;
    if (tm.minWave && mode !== "moder" && (Number(wave) || 1) < Number(tm.minWave) && !(options && options.allowExistingGurren === true)) return null;
    if (tm.gurrenCard === true && mbHasGurrenCard() && !(options && options.allowExistingGurren === true)) return null;
    if (r === "Звёздная" && mbHasOwnedStarCharacter()) return null;
    if (tm.patchId && !(window.MBPatches && window.MBPatches.isUnlocked(tm.patchId))) return null;
    let s = cardStats[r] || { damage: 5, hp: 10, sellPrice: 0, speed: 0.5 };
    let d = tm.damage ?? s.damage, hp = tm.hp ?? s.hp;
    let sp = r === "Звёздная" ? 0 : (tm.sellPrice ?? s.sellPrice), spd = tm.speed ?? s.speed ?? 0.5;
    let n = tm.name, a = tm.ability || null, u = tm.universe || "?";
    let uns = r === "Звёздная" || tm.unsellable || false;
    if (!discoveredCards.includes(n)) { discoveredCards.push(n); saveAll(); }
    totalCardsObtained++;
    if (points > maxPoints) maxPoints = points;
    return {
        id: Date.now() + Math.random() * 10000, name: n, rarity: r, damage: d, hp: hp,
        sellPrice: sp, speed: spd, ability: a, universe: u, unsellable: uns,
        preGroup: r === "Звёздная" ? (tm.preGroup || "Секретная") : (tm.preGroup || null),
        patchId: tm.patchId || null, minRebirth: tm.minRebirth || 0,
        statusAbility: tm.statusAbility || null, extraStatus: tm.extraStatus || null,
        superAbility: tm.superAbility || null, mastery: 1, masteryExp: 0,
        gurrenCard: tm.gurrenCard === true,
        gurrenLevel: tm.gurrenCard === true ? Math.max(1, Math.min(8, Number(tm.gurrenLevel) || 1)) : null,
        gurrenUnlockedLevel: tm.gurrenCard === true ? 1 : null,
        gurrenProgressionVersion: tm.gurrenCard === true ? 1 : null
    };
}

// ========== ЭВОЛЮЦИИ ==========
function mbHasWaystarLuffyTeam() {
    const required = ["Луффи", "Луффи (2 гир)", "Луффи (Таймскип)", "Луффи (4 гир: боусман)", "Луффи (Гир 4: Снейкмен)", "Луффи: Ника, Бог Солнца"];
    if (!Array.isArray(team) || !Array.isArray(myCards) || team.length !== required.length) return false;
    const names = team.map(function(idx) {
        const name = myCards[idx] && myCards[idx].name;
        return name === "Луффи (4 гир)" ? "Луффи (4 гир: боусман)" : name;
    });
    return names.length === 6 && required.every(function(name) { return names.includes(name); }) &&
        names.every(function(name) { return required.includes(name); });
}
function mbIsWaystarLuffyQuestActive() {
    return typeof slotData !== "undefined" && !!slotData && slotData.waystarLuffyQuestActive === true;
}
function mbToggleWaystarLuffyQuest() {
    if (typeof slotData === "undefined" || !slotData) return false;
    if (typeof evoProgress !== "undefined" && evoProgress && evoProgress.luffyKingUnlocked) {
        if (typeof showFloatingText === "function") showFloatingText("✅ Квест Луффи уже завершён!", "#2ecc71");
        return true;
    }
    if (typeof waystarActive !== "undefined" && waystarActive) {
        if (typeof showFloatingText === "function") showFloatingText("Нельзя отменить квест во время боя!", "#ffaa00");
        return mbIsWaystarLuffyQuestActive();
    }
    const nextActive = !mbIsWaystarLuffyQuestActive();
    slotData.waystarLuffyQuestActive = nextActive;
    if (!nextActive) slotData.waystarLuffyQuestCompleted = false;
    if (typeof saveAll === "function") saveAll();
    if (typeof mbUpdateWaystarChallengeAccess === "function") mbUpdateWaystarChallengeAccess();
    if (typeof window !== "undefined" && typeof window.renderEvoTab === "function") window.renderEvoTab();
    if (typeof showFloatingText === "function") {
        showFloatingText(nextActive ? "👑 Квест Луффи начат! Соберите все 6 разных форм." : "Квест Луффи отменён. Проверка команды и испытание Путеводной Звезды отключены.", nextActive ? "#ffd700" : "#aaaaaa");
    }
    return nextActive;
}
function mbIsWaystarChallengeLocked() {
    return Number(wave) === 500 && currentEnemy && currentEnemy.isBoss &&
        mbIsWaystarLuffyQuestActive() &&
        !mbHasWaystarLuffyTeam();
}
function mbUpdateWaystarChallengeAccess() {
    if (Number(wave) !== 500 || !currentEnemy || !currentEnemy.isBoss) return;
    const questActive = mbIsWaystarLuffyQuestActive();
    if (!questActive && typeof window !== "undefined" && window.waystarDefeatedThisRun === true) return;
    if (!currentEnemy.__mbWaystarBaseName) currentEnemy.__mbWaystarBaseName = currentEnemy.name;
    const hasLuffyTeam = mbHasWaystarLuffyTeam();
    const ready = !questActive || hasLuffyTeam;
    const button = document.getElementById("startWaystarBtn");
    if (button) {
        button.style.display = ready && !(typeof waystarActive !== "undefined" && waystarActive) ? "block" : "none";
        button.textContent = questActive
            ? "🌟 СРАЗИТЬСЯ С ПУТЕВОДНОЙ ЗВЕЗДОЙ 2.0!"
            : "🌟 СРАЗИТЬСЯ С ПУТЕВОДНОЙ ЗВЕЗДОЙ!";
    }
    currentEnemy.name = !questActive
        ? currentEnemy.__mbWaystarBaseName
        : (hasLuffyTeam ? "🌟 Путеводная Звезда 2.0" : "🔒 Испытание Луффи — нужны все 6 разных форм");
    if (typeof renderEnemy === "function") renderEnemy();
}
if (typeof window !== "undefined") {
    window.MBHasWaystarLuffyTeam = mbHasWaystarLuffyTeam;
    window.MBIsWaystarLuffyQuestActive = mbIsWaystarLuffyQuestActive;
    window.MBToggleWaystarLuffyQuest = mbToggleWaystarLuffyQuest;
}

function checkEvolutionQuests() { 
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
    
    if (!evolutionUnlocked) return; 
    
    let tNames = team.map(idx => myCards[idx]?.name).filter(Boolean); 
    let luffyForms = ["Луффи", "Луффи (2 гир)", "Луффи (Таймскип)", "Луффи (4 гир: боусман)", "Луффи (Гир 4: Снейкмен)", "Луффи: Ника, Бог Солнца"];
    let teamLuffyForms = team.map(idx => {
        let name = myCards[idx]?.name;
        return name === "Луффи (4 гир)" ? "Луффи (4 гир: боусман)" : name;
    }).filter(Boolean);
    
    let waystarLuffyQuestQualified = (mbIsWaystarLuffyQuestActive() ||
        (typeof slotData !== "undefined" && slotData && slotData.waystarLuffyQuestCompleted === true)) &&
        typeof window !== "undefined" && window.waystarDefeatedThisRun === true;
    if (wave === 500 && waystarLuffyQuestQualified && !evoProgress.luffyKingUnlocked && currentEnemy && currentEnemy.hp <= 0) { 
        let hasAllLuffys = luffyForms.every(form => teamLuffyForms.includes(form));
        let onlySixCards = team.length === 6;
        let allAreLuffys = teamLuffyForms.length === 6 && teamLuffyForms.every(form => luffyForms.includes(form));
        if (hasAllLuffys && onlySixCards && allAreLuffys) {
            evoProgress.luffyKingUnlocked = true; 
            let template = customCardTemplates["Эволюционная"].find(t => t.name === "Луффи : Король пиратов"); 
            if (template) { 
                let c = createCardFromTemplate(template, "Эволюционная"); 
                c.unsellable = true; 
                myCards.push(c); 
                alert("🧬 Эволюция: Луффи : Король пиратов!\n\nВсе 6 форм Луффи победили Короля Пиратов!");
                sfxRebirth(); 
                saveAll(); 
            } 
        } 
    } 
    
    if (tNames.includes("Сайтама") && tNames.includes("Космический Гароу") && !evoProgress.sgUnlocked) { 
        if (evoProgress.oneShotCount >= 2000) { 
            evoProgress.sgUnlocked = true; 
            let template = customCardTemplates["Эволюционная"].find(t => t.name === "Сайтама/Гароу"); 
            if (template) { 
                let c = createCardFromTemplate(template, "Эволюционная"); 
                c.unsellable = true; 
                myCards.push(c); 
                alert("🧬 Эволюция: Сайтама/Гароу!\n\n2000 ваншотов c Сайтамой и Космическим Гароу в команде!"); 
                sfxRebirth(); 
                saveAll(); 
            } 
        } 
    } 
    
    if (tNames.includes("Молодой Гарп") && tNames.includes("Кудзан") && !evoProgress.gkUnlocked) { 
        evoProgress.damageGarpKuzan += (window.playerFinalDamage || 0); 
        if (evoProgress.damageGarpKuzan >= 1000000000) { 
            evoProgress.gkUnlocked = true; 
            let template = customCardTemplates["Эволюционная"].find(t => t.name === "Гарп/Кудзан"); 
            if (template) { 
                let c = createCardFromTemplate(template, "Эволюционная"); 
                c.unsellable = true; 
                myCards.push(c); 
                alert("🧬 Эволюция: Гарп/Кудзан!\n\n1 000 000 000 урона с Гарпом и Кудзаном!"); 
                sfxRebirth(); 
                saveAll(); 
            } 
        } 
    } 
    
    let sevenMembersNew = ["Хоумлендер", "Звёздочка", "Мреющий", "Чёрный Нуар", "Пучино", "Королева Мэйв"]; 
    if (tNames.length === 6 && sevenMembersNew.every(n => tNames.includes(n)) && !evoProgress.sevenUnlocked && playerLevel >= 20) { 
        if (sevenMembersNew.every(n => hasCompoundV[n])) { 
            evoProgress.sevenUnlocked = true; 
            let template = customCardTemplates["Эволюционная"].find(t => t.name === "Семёрка"); 
            if (template) { 
                let c = createCardFromTemplate(template, "Эволюционная"); 
                c.unsellable = true; 
                myCards.push(c); 
                alert("🧬 Эволюция: Семёрка!\n\nВся Сёмёрка с Препаратом V!"); 
                sfxRebirth(); 
                saveAll(); 
            } 
        } 
    } 
    
    if (wave === 2000 && !evoProgress.williamUnlocked && currentEnemy && currentEnemy.hp <= 0) { 
        let allCommon = team.length === 6 && team.every(idx => myCards[idx]?.rarity === "Обычная"); 
        if (allCommon) { 
            evoProgress.williamUnlocked = true; 
            let template = customCardTemplates["Эволюционная"].find(t => t.name === "Уильям Фрэнсис"); 
            if (template) { 
                let c = createCardFromTemplate(template, "Эволюционная"); 
                c.unsellable = true; 
                myCards.push(c); 
                alert("🧬 Эволюция: Уильям Фрэнсис!\n\nПобеда над боссом 2000 волны только с обычными картами!"); 
                sfxRebirth(); 
                saveAll(); 
            } 
        } 
    } 
    
    renderEvoTab(); 
}

// ============================================================
// ЗАЩИТА БОССОВ: обычные клики не должны обходить отдельный бой.
// Проверяем именно кнопки запуска, чтобы уже побеждённые боссы
// с ослабленным обычным противником и кнопкой пропуска не блокировались.
// ============================================================
var mbBossStartHintAt = 0;

function mbAutoClickerControlIsVisible(button) {
    if (!button || button.disabled) return false;
    var node = button;
    while (node && node.nodeType === 1) {
        if (node.hidden) return false;
        if (typeof window.getComputedStyle === "function") {
            var style = window.getComputedStyle(node);
            if (style.display === "none" || style.visibility === "hidden" ||
                style.visibility === "collapse") return false;
        } else if (node.style && node.style.display === "none") {
            return false;
        }
        node = node.parentElement;
    }
    var rect = button.getBoundingClientRect();
    return !!(rect && rect.width > 0 && rect.height > 0);
}

function mbHasPendingBossStart() {
    if (typeof currentEnemy === "undefined" || !currentEnemy ||
        currentEnemy.isBoss !== true || Number(currentEnemy.hp) <= 0) return false;

    // If the player already has a skip button for this defeated unique boss,
    // the premium template must leave it alone instead of fleeing to wave 50.
    var skipButtonIds = ["skipArenaBtn"];
    for (var skipIndex = 0; skipIndex < skipButtonIds.length; skipIndex++) {
        var skipButton = document.getElementById(skipButtonIds[skipIndex]);
        if (mbAutoClickerControlIsVisible(skipButton)) return false;
    }

    // Only treat an actually visible, usable dedicated fight button as a
    // blocking encounter. Buttons inside inactive tabs do not count.
    var startButtonIds = [
        "startArenaBtn",
        "startLivingStoneBtn",
        "startLivingStoneSuperBtn",
        "startWaystarBtn",
        "startRogerWB",
        "startAntiSpiralBossBtn"
    ];
    for (var i = 0; i < startButtonIds.length; i++) {
        if (mbAutoClickerControlIsVisible(document.getElementById(startButtonIds[i]))) {
            return true;
        }
    }
    return false;
}
window.MBAutoClickerHasPendingBossStart = mbHasPendingBossStart;

// ============================================================
// Всплывающий боевой текст обычных кликов
// ============================================================
function showClickCombatText(text, color) {
    if (shouldHideClickCombatText(text)) return;
    if (typeof showFloatingText === "function") showFloatingText(text, color);
}

// ============================================================
// КЛИК — с добавленной механикой Такабы
// ============================================================
function handleClick() { 
    initAudio(); 
    if (window.__mbBossTestMode && window.__mbBossTestMode.playerTeacherPhase === true) return;
    if (typeof window !== "undefined" && window.livingStoneSuperActive === true) return;
    if (typeof window.MBKaidoIsActive === 'function' && window.MBKaidoIsActive()) return;
    if (typeof arenaActive !== 'undefined' && arenaActive) return; 
    if (typeof livingStoneActive !== 'undefined' && livingStoneActive) return;
    if (typeof waystarActive !== 'undefined' && waystarActive) return;
    if (typeof rwbActive !== 'undefined' && rwbActive) return;
    if (typeof window !== 'undefined' && window.antiSpiralBossActive === true) return;
    // Не даём обычной атакой убить босса до запуска его отдельного боя.
    if (mbHasPendingBossStart()) {
        var hintNow = Date.now();
        if (hintNow - mbBossStartHintAt > 900) {
            mbBossStartHintAt = hintNow;
            if (typeof showFloatingText === "function") {
                if (mbIsWaystarChallengeLocked()) {
                    showFloatingText("🔒 Для боя нужны все 6 разных форм Луффи в отряде!", "#ffd700");
                } else {
                    showFloatingText("⚔️ Сначала начни битву с боссом!", "#ffcc66");
                }
            }
        }
        return;
    }
    if (!Number.isFinite(Number(playerHp))) {
        const fallbackHp = Number(window.playerMaxHp);
        playerHp = Number.isFinite(fallbackHp) && fallbackHp > 0 ? fallbackHp : 100;
    }
    if (playerHp <= 0) { resetGame(); return; } 
    if (!currentEnemy || currentEnemy.hp <= 0) return; 
    if (deathNoteTarget && wave === deathNoteTarget && !skipUsed) { currentEnemy.hp = 0; skipUsed = true; deathNoteTarget = null; victory(); return; } 
    totalClicks++; 
    mbStatsRecordClick();
    addPassExp(1); 
    updateChallengeProgress("totalClicksGoal", 1); 
    let now = Date.now(); 
    let clickInterval = lastClickTime ? (now - lastClickTime) / 1000 : 999; 
    lastClickTime = now; 
    let fatigueMultiplier = 1;
    // Every click inside the combo window advances the combo, including very fast clicks.
    // Extreme spam builds fatigue faster, but no longer prevents combo progress.
    if (clickInterval <= 0.65) {
        comboCount++;
        if (clickInterval < 0.1) fatigueMultiplier = 3;
    } else {
        comboCount = 1;
        comboMultiplier = 1;
    }
    updateChallengeProgress("comboPeak", comboCount);
    if (comboCount >= 50) comboMultiplier = 5;
    else if (comboCount >= 25) comboMultiplier = 3;
    else if (comboCount >= 10) comboMultiplier = 2; 
    if (comboCount === 10) showClickCombatText("⚡ КОМБО x2!", "#ffaa00"); 
    if (comboCount === 25) showClickCombatText("⚡ КОМБО x3!", "#ff8800"); 
    if (comboCount === 50) showClickCombatText("⚡ КОМБО x5!", "#ff4400"); 
    let dmg = window.playerFinalDamage || 1; 
    
    // ★★★ ТАКАБА: +% урона по уровню уверенности ★★★
    if (typeof _superState !== 'undefined' && typeof getTakabaLevel === 'function') {
        let hasTakabaMain = false;
        try {
            if (typeof team !== 'undefined' && Array.isArray(team) && typeof myCards !== 'undefined') {
                for (let ti = 0; ti < team.length; ti++) {
                    let tcd = myCards[team[ti]];
                    if (tcd && tcd.name === "Такаба") {
                        if (typeof hasMasteryAbility === 'function' && !hasMasteryAbility(tcd)) continue;
                        hasTakabaMain = true;
                        break;
                    }
                }
            }
        } catch(e) {}
        if (hasTakabaMain) {
            let takabaLvl = getTakabaLevel(_superState.takabaConfidence || 50);
            if (takabaLvl === 3) dmg = Math.floor(dmg * 1.15);
            else if (takabaLvl === 4) dmg = Math.floor(dmg * 1.30);
            else if (takabaLvl === 5) dmg = Math.floor(dmg * 1.60);
        }
    }
    
    let m = getPassiveModifiers(); 
    if (currentEnemy.isBoss) dmg = Math.floor(dmg * (1 + m.bossBonus)); 
    let cc = upgrades.crit.level * upgrades.crit.increment; 
    let oneShotChance = 0; 
    team.forEach(idx => { let cd = myCards[idx]; if (cd?.ability?.type === 'oneShot' && (typeof hasMasteryAbility === 'function' ? hasMasteryAbility(cd) : true)) { oneShotChance += cd.ability.chance * 1; } }); 
    team.forEach(idx => { let cd = myCards[idx]; if (cd?.ability?.type === 'critChance' && (typeof hasMasteryAbility === 'function' ? hasMasteryAbility(cd) : true)) cc += cd.ability.value * 1; if (cd?.ability?.type === 'damageMultChance' && Math.random() < cd.ability.chance && (typeof hasMasteryAbility === 'function' ? hasMasteryAbility(cd) : true)) dmg = Math.floor(dmg * cd.ability.mult); }); 
    
    // ★★★ БЕЛОУС: 2% шанс мгновенно x5 комбо ★★★
    team.forEach(idx => {
        let cd = myCards[idx];
        if (cd?.name === "Белоус" && (typeof hasMasteryAbility === 'function' ? hasMasteryAbility(cd) : true)) {
            if (Math.random() < 0.02) {
                comboCount = 50;
                comboMultiplier = 5;
                if (typeof showFloatingText === 'function') {
                    showClickCombatText("🌊 БЕЛОУС: x5 КОМБО!", "#88ddff");
                }
            }
        }
    });
    
    if (oneShotChance > 0 && Math.random() < oneShotChance) { dmg = currentEnemy.hp; if (team.some(idx => myCards[idx]?.name === "Сайтама") && team.some(idx => myCards[idx]?.name === "Космический Гароу")) { evoProgress.oneShotCount++; } sfxCrit(); showClickCombatText("💀 ВАНШОТ!", "#ff0000"); } else { dmg = Math.floor(dmg * comboMultiplier); if (Math.random() < cc) { dmg = Math.floor(dmg * 2); updateChallengeProgress("criticalHits", 1); sfxCrit(); showClickCombatText("💥 КРИТ! x2", "#feca57"); } else { sfxClick(); showClickCombatText("-" + dmg, "#fff"); } dmg = Math.floor(dmg * enemyStatuses.bleedMult); } 
    currentEnemy.hp -= dmg; 
    if (wave === 500 && typeof waystarActive !== 'undefined' && waystarActive && typeof waystarState !== 'undefined' && waystarState === "phase1" && typeof damageWaystarBoss === 'function') {
        damageWaystarBoss(dmg);
    }
    if (currentEnemy && currentEnemy.hp > 0) mbApplyFireCharge();
    if (typeof grantMasteryExpFromFight === 'function') grantMasteryExpFromFight(dmg, 0);
    updateChallengeProgress("bigDamage", dmg); 
    team.forEach(idx => {
        let cd = myCards[idx];
        if (!cd) return;
        const applySelfDamage = function(rawValue) {
            const ratio = Number(rawValue);
            if (!Number.isFinite(ratio) || ratio <= 0) return;
            if (!Number.isFinite(Number(playerHp))) {
                const fallbackHp = Number(window.playerMaxHp);
                playerHp = Number.isFinite(fallbackHp) && fallbackHp > 0 ? fallbackHp : 100;
            }
            const hpLoss = Math.max(1, Math.floor(playerHp * ratio));
            if (!Number.isFinite(hpLoss)) return;
            playerHp = Math.max(0, playerHp - hpLoss);
            showClickCombatText("💔 -" + hpLoss + " HP", "#ff4444");
        };
        if (cd.ability?.type === "clickDmgSelf" &&
            (typeof hasMasteryAbility !== "function" || hasMasteryAbility(cd))) {
            applySelfDamage(cd.ability.value);
        }
        if (cd.statusAbility?.type === "clickDmgSelf" &&
            (typeof hasMasteryStatus !== "function" || hasMasteryStatus(cd))) {
            applySelfDamage(cd.statusAbility.value);
        }
    }); 
    if (playerHp <= 0) { defeat(true); return; } 
    if (currentEnemy.hp <= 0) { victory(); return; } 
    clicksSinceLastCounter++; 
    let maxClicks = Math.max(1, 3 + enemyStatuses.freezeStacks + enemyStatuses.blindStacks); 
    if (clicksSinceLastCounter >= maxClicks) { 
        let enemyDamage = Number(currentEnemy.damage);
        let incomingMultiplier = Number(m.takenMult);
        if (!Number.isFinite(enemyDamage) || enemyDamage < 0) enemyDamage = 0;
        if (!Number.isFinite(incomingMultiplier) || incomingMultiplier < 0) incomingMultiplier = 1;
        let takenDmg = Math.floor(enemyDamage * incomingMultiplier);
        if (!Number.isFinite(takenDmg) || takenDmg < 0) takenDmg = 0;
        if (typeof window.gojoTryNegateIncoming === "function" && window.gojoTryNegateIncoming(takenDmg, "clicker")) takenDmg = 0;
        playerHp -= takenDmg; 
        if (typeof grantMasteryExpFromFight === 'function') grantMasteryExpFromFight(0, takenDmg);
        clicksSinceLastCounter = 0; 
        if (playerHp <= 0) { defeat(true); return; } 
    } 
    if (Math.random() < enemyStatuses.shockChance && clicksSinceLastCounter === maxClicks - 1) { clicksSinceLastCounter = 0; } 
    increaseFatigue(fatigueMultiplier); 
    renderEnemy(); 
    let el = document.getElementById("playerHp"); if (el) el.innerText = Math.floor(playerHp); 
    el = document.getElementById("clicksToCounter"); if (el) el.innerText = maxClicks - clicksSinceLastCounter; 
    updateStatusDisplay(); 
    window._needSave = true; 
}

// ============================================================
// ПОБЕДА — с абилкой Белоуса (+1% HP за волну)
// ============================================================
function victory() {
    const victoryMaxHp = Number(window.playerMaxHp);
    if (!Number.isFinite(Number(playerHp))) {
        playerHp = Number.isFinite(victoryMaxHp) && victoryMaxHp > 0 ? victoryMaxHp : 100;
    }
    mbClearFireCharges();
    let isBoss = wave % 10 === 0; 
    let karsEvolutionChanged = false;
    if (currentEnemy && mbLastRecordedVictoryEnemy !== currentEnemy) {
        mbLastRecordedVictoryEnemy = currentEnemy;
        mbStatsRecordWaveVictory(isBoss);
        recentCosmicGarouTeam.push(team.some(idx => myCards[idx] && myCards[idx].name === "Космический Гароу"));
        if (recentCosmicGarouTeam.length > 5) recentCosmicGarouTeam = recentCosmicGarouTeam.slice(-5);

        // Карс накапливает эволюцию только за уникальную победу и только пока находится в активной команде.
        team.forEach(idx => {
            const karsCard = myCards[idx];
            const karsAbility = karsCard && karsCard.ability;
            if (!karsCard || !karsAbility || karsAbility.type !== "karsEvolutionOnWave") return;
            if (typeof hasMasteryAbility === "function" && !hasMasteryAbility(karsCard)) return;

            const hpGrowth = Math.max(0, Number(karsAbility.hpGrowth) || 0);
            const damageGrowth = Math.max(0, Number(karsAbility.damageGrowth) || 0);
            const speedGrowth = Math.max(0, Number(karsAbility.speedGrowth) || 0);
            const maxSpeed = Math.max(0, Number(karsAbility.maxSpeed) || 12);

            // Базовые характеристики берём из шаблона, чтобы перенести уже
            // накопленный линейный прирост старых сохранений без потери статов.
            let karsBaseTemplate = null;
            if (typeof customCardTemplates !== "undefined" && customCardTemplates) {
                const rarities = Object.keys(customCardTemplates);
                for (let ri = 0; ri < rarities.length; ri++) {
                    const templates = customCardTemplates[rarities[ri]];
                    if (!Array.isArray(templates)) continue;
                    karsBaseTemplate = templates.find(t => t && t.name === karsCard.name) || null;
                    if (karsBaseTemplate) break;
                }
            }

            const baseHp = Number(karsCard._mbKarsBaseHp) > 0
                ? Number(karsCard._mbKarsBaseHp) : Math.max(0.000001, Number(karsBaseTemplate && karsBaseTemplate.hp) || 490);
            const baseDamage = Number(karsCard._mbKarsBaseDamage) > 0
                ? Number(karsCard._mbKarsBaseDamage) : Math.max(0.000001, Number(karsBaseTemplate && karsBaseTemplate.damage) || 310);
            const baseSpeed = Number(karsCard._mbKarsBaseSpeed) > 0
                ? Number(karsCard._mbKarsBaseSpeed) : Math.max(0.000001, Number(karsBaseTemplate && karsBaseTemplate.speed) || 2.65);

            let hpBonus = Number(karsCard._mbKarsHpGrowthBonus);
            if (!Number.isFinite(hpBonus)) {
                hpBonus = Math.max(0, (Number(karsCard.hp) || baseHp) / baseHp - 1);
            }
            let damageBonus = Number(karsCard._mbKarsDamageGrowthBonus);
            if (!Number.isFinite(damageBonus)) {
                damageBonus = Math.max(0, (Number(karsCard.damage) || baseDamage) / baseDamage - 1);
            }
            let speedBonus = Number(karsCard._mbKarsSpeedGrowthBonus);
            if (!Number.isFinite(speedBonus)) {
                speedBonus = Math.max(0, (Number(karsCard.speed) || baseSpeed) / baseSpeed - 1);
            }

            karsCard._mbKarsBaseHp = baseHp;
            karsCard._mbKarsBaseDamage = baseDamage;
            karsCard._mbKarsBaseSpeed = baseSpeed;

            if (hpGrowth > 0) {
                hpBonus += mbGetDiminishingGrowthIncrement(hpGrowth, hpBonus);
                karsCard._mbKarsHpGrowthBonus = hpBonus;
                karsCard.hp = baseHp * (1 + hpBonus);
            }
            if (damageGrowth > 0) {
                damageBonus += mbGetDiminishingGrowthIncrement(damageGrowth, damageBonus);
                karsCard._mbKarsDamageGrowthBonus = damageBonus;
                karsCard.damage = baseDamage * (1 + damageBonus);
            }
            if (speedGrowth > 0) {
                const maxSpeedBonus = Math.max(0, maxSpeed / baseSpeed - 1);
                speedBonus = Math.min(maxSpeedBonus, Math.max(0, speedBonus));
                if (speedBonus < maxSpeedBonus) {
                    speedBonus += mbGetDiminishingGrowthIncrement(speedGrowth, speedBonus);
                }
                speedBonus = Math.min(maxSpeedBonus, speedBonus);
                karsCard._mbKarsSpeedGrowthBonus = speedBonus;
                karsCard.speed = Math.min(maxSpeed, baseSpeed * (1 + speedBonus));
            }
            karsEvolutionChanged = true;
        });

        // Made in Heaven: скорость растёт на 0,1% после каждой уникальной победы, без верхнего лимита.
        team.forEach(idx => {
            const pucciCard = myCards[idx];
            const pucciAbility = pucciCard && pucciCard.ability;
            if (!pucciCard || pucciCard.name !== "Энрико Пуччи (Made in Heaven)" ||
                !pucciAbility || pucciAbility.type !== "pucciTimeAcceleration") return;
            if (typeof hasMasteryAbility === "function" && !hasMasteryAbility(pucciCard)) return;

            const speedGrowth = Math.max(0, Number(pucciAbility.speedGrowth) || 0);
            if (speedGrowth <= 0) return;
            const baseSpeed = Number.isFinite(Number(pucciCard._mbPucciBaseSpeed))
                ? Math.max(0, Number(pucciCard._mbPucciBaseSpeed)) : 3.2;
            if (!Number.isFinite(Number(pucciCard._mbPucciGrowthBonus))) {
                pucciCard._mbPucciBaseSpeed = baseSpeed;
                pucciCard._mbPucciGrowthBonus = Math.max(0, (Number(pucciCard.speed) || baseSpeed) / Math.max(0.000001, baseSpeed) - 1);
            }
            const increment = mbGetDiminishingGrowthIncrement(speedGrowth, pucciCard._mbPucciGrowthBonus);
            pucciCard._mbPucciGrowthBonus += increment;
            pucciCard._mbPucciBaseSpeed = baseSpeed;
            pucciCard.speed = baseSpeed * (1 + pucciCard._mbPucciGrowthBonus);
            karsEvolutionChanged = true;
        });
    }
    let rew = isBoss ? Math.floor(wave / 2 * getStarMult()) : Math.floor(wave / 3 * getStarMult()); 
    points += rew; 
    if (points > maxPoints) maxPoints = points; 
    totalWins++;
    // DrinkTea2Win: +0.1% к собственному HP за каждую победу.
    // Главная карта не важна: растут только карты DrinkTea2Win, находящиеся в команде.
    team.forEach(idx => {
        const drinkTeaCard = myCards[idx];
        if (drinkTeaCard && drinkTeaCard.name === "DrinkTea2Win") {
            if (!Number.isFinite(drinkTeaCard._drinkTeaBaseHp)) {
                drinkTeaCard._drinkTeaBaseHp = Number(drinkTeaCard.hp) || 0;
            }
            if (!Number.isFinite(Number(drinkTeaCard._drinkTeaGrowthBonus))) {
                const baseHp = Math.max(0.000001, Number(drinkTeaCard._drinkTeaBaseHp) || 0);
                drinkTeaCard._drinkTeaGrowthBonus = Math.max(0, (Number(drinkTeaCard.hp) || baseHp) / baseHp - 1);
            }
            const teaIncrement = mbGetDiminishingGrowthIncrement(0.001, drinkTeaCard._drinkTeaGrowthBonus);
            drinkTeaCard._drinkTeaGrowthBonus += teaIncrement;
            drinkTeaCard.hp = drinkTeaCard._drinkTeaBaseHp * (1 + drinkTeaCard._drinkTeaGrowthBonus);
        }
    });
    addExp(isBoss ? 25 : 5); 
    addPassExp(isBoss ? 25 : 5); 
    updateChallengeProgress("earnPoints", rew); 
    updateChallengeProgress("wins", 1);
    var validQuestTeamCount = Array.isArray(team) ? team.filter(function(idx){return myCards[idx];}).length : 0;
    if (validQuestTeamCount === 6) updateChallengeProgress("fullTeamWins", 1);
    if (validQuestTeamCount === 1) updateChallengeProgress("soloWins", 1);
    if (isBoss) {
        updateChallengeProgress("bossKills", 1);
        if (playerHp >= (Number(window.playerMaxHp) || 100) * 0.8) updateChallengeProgress("highHpBossWins", 1);
    } 
    if (isBoss && wave % 50 === 0) {
        updateChallengeProgress("checkpointBosses", 1);
        highestCheckpoint = Math.max(highestCheckpoint, wave);
        mbAdvanceActiveCheckpointToHighest();
        grantBossGachaReward(wave);
        saveAll();
        renderCheckpoints();
    } 
    if (typeof grantPowerForWave === 'function') grantPowerForWave(wave);
    if (isBoss && typeof grantMasteryPowerForBoss === 'function') grantMasteryPowerForBoss();
    if (typeof tryDropLoot === 'function') tryDropLoot(isBoss);
    if (isBoss) checkEvolutionQuests(); 
    if (wave === 10000 && isBoss) { gameCompleted = true; saveAll(); alert("🏆 ПОЗДРАВЛЯЕМ! Вы победили финального босса на 10000 волне!\n\nИгра пройдена! Но вы можете продолжать играть бесконечно.\n\nВсе ваши чекпоинты сохранены."); } 
    if (isBoss) { 
        if (Math.random() < 0.5) {
            let rarity = getBossRewardRarity(wave); 
            if (rarity !== "Босс") { let c = createCard(rarity); if (c) myCards.push(c); } 
        }
        renderMyCards(); 
        let hasZeno = team.some(idx => myCards[idx]?.ability?.type === 'zenoCheckpoint' && (typeof hasMasteryAbility === 'function' ? hasMasteryAbility(myCards[idx]) : true)); 
        if (hasZeno && Math.random() < 0.10) { 
            let nextCp = Math.floor(wave / 50) * 50 + 50; 
            if (nextCp > highestCheckpoint) { highestCheckpoint = nextCp; saveAll(); } 
            showFloatingText("🌀 ЗЕНО: чекпоинт " + nextCp + "!", "#9b59b6"); 
        } 
        sfxVictory(); 
    } else { sfxVictory(); } 
    if (team.some(idx => myCards[idx]?.ability?.type === 'teamHealOnWave' && (typeof hasMasteryAbility === 'function' ? hasMasteryAbility(myCards[idx]) : true))) { playerHp = Math.min(window.playerMaxHp, playerHp + window.playerMaxHp * 0.02); } 
    if (team.some(idx => myCards[idx]?.ability?.type === 'sevenSpecial' && (typeof hasMasteryAbility === 'function' ? hasMasteryAbility(myCards[idx]) : true))) { playerHp = Math.min(window.playerMaxHp, playerHp + window.playerMaxHp * 0.05); } 
    
    // ★★★ DIO OVER HEAVEN: +1% HP за волну ★★★
    if (typeof mainCardIndex !== 'undefined' && team[mainCardIndex] !== undefined) {
        const mainDio = myCards[team[mainCardIndex]];
        if (mainDio?.name === "ДИО Over Heaven") {
            playerHp = Math.min(window.playerMaxHp, playerHp + (window.playerMaxHp || 100) * 0.01);
        }
    }

    // ★★★ БЕЛОУС: +1% HP за волну ★★★
    if (typeof mainCardIndex !== 'undefined' && team[mainCardIndex] !== undefined) {
        const mainWB = myCards[team[mainCardIndex]];
        if (mainWB?.name === "Белоус") {
            playerHp = Math.min(window.playerMaxHp, playerHp + (window.playerMaxHp || 100) * 0.01);
        }
    }
    
    enemyStatuses.poisonDamage = 0;
    if (typeof window.MBUnlockDioDiaryPages34 === "function") {
        window.MBUnlockDioDiaryPages34(Number(wave));
    }
    wave++;
    if (wave > highestWaveReached) highestWaveReached = wave;
    if (typeof window.MBRefreshDioDiaryQuestButton === "function") {
        window.MBRefreshDioDiaryQuestButton();
    }
    if (typeof window.MBRefreshDioDiaryBattleButton === "function") {
        window.MBRefreshDioDiaryBattleButton();
    }
    updateChallengeProgress("waveReach", highestWaveReached);
    if (dekusNerfWaves > 0) dekusNerfWaves--; 
    increaseFatigue(); 
    clicksSinceLastCounter = 0; 
    team.forEach(idx => {
        let cd = myCards[idx];
        let passive = cd && (cd.passiveAbility || cd.ability);
        if (passive?.type === "healOnWin" && (typeof hasMasteryAbility !== "function" || hasMasteryAbility(cd))) {
            const healPercent = Number(passive.percent);
            const maxHp = Number(window.playerMaxHp);
            if (Number.isFinite(healPercent) && healPercent > 0 && Number.isFinite(maxHp) && maxHp > 0) {
                if (!Number.isFinite(Number(playerHp))) playerHp = maxHp;
                playerHp = Math.min(maxHp, playerHp + maxHp * healPercent);
            }
        }
    }); 
    checkAutoSell(); 
    generateEnemy(); 
    renderPoints(); 
    updatePlayerStats(); 
    renderTeam();
    if (karsEvolutionChanged && typeof renderMyCards === "function") renderMyCards();
    checkAchievements(); 
    saveAll(); 
}

// ============================================================
// ПОРАЖЕНИЕ — с абилкой Белоуса (3% воскрешение)
// ============================================================
// ============================================================
// СЛУЧАЙНЫЕ ЗВУКИ ПОРАЖЕНИЯ — одинаково для кликера и всех боссов
// ============================================================
var _mbDeathSoundAudio = null;
var _mbDeathSoundLastPath = "";
var _mbDeathSoundLastAt = 0;
var MB_DEATH_SOUND_PATHS = [
    "meme_sound/fart-with-reverb.mp3",
    "meme_sound/huh-cat-meme.mp3",
    "meme_sound/lego-die.mp3",
    "meme_sound/movie_1.mp3",
    "meme_sound/perdezh_YQ5l54B.mp3",
    "meme_sound/wilhelmscream.mp3",
    "meme_sound/anime-ahh.mp3",
    // Sound #8 is reserved for the monochrome boss-death cinematic.
    "meme_sound/dun-dun-dun-sound-effect-brass_8nFBccR.mp3",
    "meme_sound/notification_o14egLP.mp3",
    "meme_sound/perfect-fart.mp3",
    "meme_sound/reload-gun-sound_CpHCnmK.mp3",
    "meme_sound/roblox-death-sound-effect.mp3",
    "meme_sound/studio-audience-awwww-sound-fx.mp3",
    "meme_sound/undertakers-bell_2UwFCIe.mp3",
    "meme_sound/windows-xp-critical-error-full-version.mp3"
];
var _mbDarkSoulsDeathAudio = null;
var _mbDeathCinematicState = null;

function mbFinishDeathCinematic(state) {
    if (!state || _mbDeathCinematicState !== state) return;
    if (state.overlay && state.overlay.parentNode) state.overlay.parentNode.removeChild(state.overlay);
    _mbDeathCinematicState = null;
    window.__mbDeathCinematicActive = false;

    // Run normal defeat cleanup only after the overlay has faded away.
    var onFinish = state.onFinish;
    state.onFinish = null;
    if (typeof onFinish === "function") {
        window.setTimeout(function() {
            try { onFinish(); } catch (error) {
                console.error("[MB DEATH CINEMATIC] Ошибка продолжения поражения:", error);
            }
        }, 0);
    }
}

function mbShowDeathCinematic(variant) {
    try {
        if (!document.body || window.__mbDeathCinematicActive === true) return false;

        // The death screen must sit exactly over the live boss arena.
        var arenaOverlay = document.getElementById("arenaOverlay");
        var arenaCanvas = document.getElementById("arenaCanvas");
        if (!arenaOverlay || !arenaCanvas || window.getComputedStyle(arenaOverlay).display === "none") return false;

        var arenaRect = arenaCanvas.getBoundingClientRect();
        if (!arenaRect || arenaRect.width < 40 || arenaRect.height < 60) return false;

        if (!document.getElementById("mbDeathCinematicStyle")) {
            var style = document.createElement("style");
            style.id = "mbDeathCinematicStyle";
            style.textContent = [
                "#mbDeathCinematicOverlay {",
                " position:fixed;inset:auto;z-index:1000002;display:flex;align-items:center;justify-content:center;",
                " overflow:hidden;border-radius:12px;box-sizing:border-box;opacity:0;pointer-events:none;",
                " background:rgba(0,0,0,.10);",
                " -webkit-backdrop-filter:grayscale(.72) brightness(.66) contrast(1.05);",
                " backdrop-filter:grayscale(.72) brightness(.66) contrast(1.05);",
                " transition:opacity .82s ease;",
                " }",
                "#mbDeathCinematicOverlay.mb-visible { opacity:1; }",
                "#mbDeathCinematicOverlay.mb-hiding { opacity:0; }",
                "#mbDeathCinematicOverlay .mb-death-cinematic-band {",
                " position:absolute;left:0;right:0;top:40%;height:20%;display:flex;align-items:center;justify-content:center;",
                " background:linear-gradient(90deg,rgba(0,0,0,0),rgba(0,0,0,.72) 12%,rgba(0,0,0,.78) 50%,rgba(0,0,0,.72) 88%,rgba(0,0,0,0));",
                " opacity:0;transform:scaleY(.88);transition:opacity .9s ease,transform .9s ease;",
                " }",
                "#mbDeathCinematicOverlay.mb-visible .mb-death-cinematic-band { opacity:1;transform:scaleY(1); }",
                "#mbDeathCinematicOverlay .mb-death-cinematic-title {",
                " margin:0;padding:0 .12em;max-width:100%;box-sizing:border-box;",
                " color:#a51b26;font-family:Georgia,'Times New Roman',serif;font-weight:500;",
                " letter-spacing:.12em;text-align:center;white-space:nowrap;text-transform:uppercase;",
                " text-shadow:0 1px 2px rgba(0,0,0,.95),0 0 12px rgba(95,0,0,.42);",
                " opacity:0;transform:translateY(5px);transition:opacity .95s ease .12s,transform .95s ease .12s;",
                " }",
                "#mbDeathCinematicOverlay.mb-visible .mb-death-cinematic-title { opacity:1;transform:translateY(0); }",
                "#mbDeathCinematicOverlay.mb-monochrome .mb-death-cinematic-title {",
                " color:#f0f0f0;text-shadow:0 1px 3px #000,0 0 18px rgba(255,255,255,.2);",
                " }",
                "@media(prefers-reduced-motion:reduce){#mbDeathCinematicOverlay,#mbDeathCinematicOverlay *{transition:none!important;}}"
            ].join("\n");
            (document.head || document.documentElement).appendChild(style);
        }

        var overlay = document.createElement("div");
        overlay.id = "mbDeathCinematicOverlay";
        overlay.className = variant === "monochrome" ? "mb-monochrome" : "mb-dark-souls";
        overlay.setAttribute("role", "alert");
        overlay.setAttribute("aria-label", "YOU DIED");
        overlay.style.left = Math.round(arenaRect.left) + "px";
        overlay.style.top = Math.round(arenaRect.top) + "px";
        overlay.style.width = Math.round(arenaRect.width) + "px";
        overlay.style.height = Math.round(arenaRect.height) + "px";

        var band = document.createElement("div");
        band.className = "mb-death-cinematic-band";
        var title = document.createElement("div");
        title.className = "mb-death-cinematic-title";
        title.textContent = "YOU DIED";
        title.style.fontSize = Math.round(Math.max(21, Math.min(52, arenaRect.width * 0.125))) + "px";
        band.appendChild(title);
        overlay.appendChild(band);

        var state = {
            overlay: overlay,
            hideTimer: null,
            removeTimer: null,
            onFinish: null
        };
        _mbDeathCinematicState = state;
        window.__mbDeathCinematicActive = true;
        document.body.appendChild(overlay);

        var revealCinematic = function() {
            if (_mbDeathCinematicState === state) overlay.classList.add("mb-visible");
        };
        if (typeof window.MBRequestAnimationFrameDirect === "function") {
            window.MBRequestAnimationFrameDirect(revealCinematic);
        } else if (typeof window.requestAnimationFrame === "function") {
            window.requestAnimationFrame(revealCinematic);
        } else {
            window.setTimeout(revealCinematic, 16);
        }
        state.hideTimer = setTimeout(function() {
            if (_mbDeathCinematicState !== state) return;
            overlay.classList.remove("mb-visible");
            overlay.classList.add("mb-hiding");
            state.removeTimer = setTimeout(function() {
                mbFinishDeathCinematic(state);
            }, 850);
        }, 5150);
        return true;
    } catch (error) {
        console.warn("[MB DEATH CINEMATIC] Ошибка показа:", error);
        return false;
    }
}


function mbPlayDeathCinematicSound(soundPath, eventLabel) {
    try {
        var soundMaster = typeof arenaSettings !== "undefined" && arenaSettings &&
            Number.isFinite(Number(arenaSettings.soundVolume))
            ? Math.max(0, Math.min(1, Number(arenaSettings.soundVolume))) : 1;
        if (soundMaster <= 0.001) return true;

        if (!_mbDarkSoulsDeathAudio) {
            _mbDarkSoulsDeathAudio = new Audio();
            _mbDarkSoulsDeathAudio.preload = "auto";
        } else {
            _mbDarkSoulsDeathAudio.pause();
        }

        var source = typeof window.MBGetAudioPlaybackSource === "function"
            ? window.MBGetAudioPlaybackSource(soundPath) : soundPath;
        source = source || soundPath;
        _mbDarkSoulsDeathAudio.src = source;
        _mbDarkSoulsDeathAudio.volume = Math.min(1, Math.max(0.75, soundMaster));
        _mbDarkSoulsDeathAudio.currentTime = 0;
        _mbDarkSoulsDeathAudio.load();

        var playback = _mbDarkSoulsDeathAudio.play();
        if (playback && typeof playback.catch === "function") {
            playback.catch(function(error) {
                if (source !== soundPath) {
                    try {
                        _mbDarkSoulsDeathAudio.pause();
                        _mbDarkSoulsDeathAudio.src = soundPath;
                        _mbDarkSoulsDeathAudio.currentTime = 0;
                        _mbDarkSoulsDeathAudio.volume = soundMaster;
                        var retry = _mbDarkSoulsDeathAudio.play();
                        if (retry && typeof retry.catch === "function") retry.catch(function() {});
                    } catch (retryError) {}
                } else {
                    console.warn("[MB " + eventLabel + "] Не удалось запустить звук:", error);
                }
            });
        }
        return true;
    } catch (error) {
        console.warn("[MB " + eventLabel + "] Ошибка проигрывания:", error);
        return false;
    }
}

window.MBShowMonochromeDeath = function() {
    var overlayShown = mbShowDeathCinematic("monochrome");
    if (overlayShown) {
        mbPlayDeathCinematicSound("meme_sound/baby-laughing-meme_1.mp3", "MONOCHROME DEATH");
    }
    return overlayShown;
};

window.MBShowDarkSoulsDeath = function() {
    var overlayShown = mbShowDeathCinematic("dark-souls");
    if (overlayShown) {
        mbPlayDeathCinematicSound("meme_sound/Dark Souls  You Died  Sound Effect.mp3", "DARK SOULS DEATH");
    }
    return overlayShown;
};

window.MBPlayRandomDeathSound = function() {
    try {
        var now = Date.now();
        if (now - _mbDeathSoundLastAt < 1000) return false;

        var soundMaster = arenaSettings && Number.isFinite(Number(arenaSettings.soundVolume))
            ? Math.max(0, Math.min(1, Number(arenaSettings.soundVolume))) : 1;
        if (soundMaster <= 0.001) return false;

        var choices = MB_DEATH_SOUND_PATHS.filter(function(path) {
            return path !== _mbDeathSoundLastPath;
        });
        if (!choices.length) choices = MB_DEATH_SOUND_PATHS;
        var chosen = choices[Math.floor(Math.random() * choices.length)];
        if (!chosen) return false;

        _mbDeathSoundLastAt = now;
        _mbDeathSoundLastPath = chosen;

        if (!_mbDeathSoundAudio) {
            _mbDeathSoundAudio = new Audio();
            _mbDeathSoundAudio.preload = "auto";
        } else {
            _mbDeathSoundAudio.pause();
        }

        var source = typeof window.MBGetAudioPlaybackSource === "function"
            ? window.MBGetAudioPlaybackSource(chosen) : chosen;
        source = source || chosen;
        _mbDeathSoundAudio.src = source;
        _mbDeathSoundAudio.volume = Math.min(1, Math.max(0.75, soundMaster));
        _mbDeathSoundAudio.currentTime = 0;

        var playback = _mbDeathSoundAudio.play();
        if (playback && typeof playback.catch === "function") {
            playback.catch(function(error) {
                if (source !== chosen) {
                    try {
                        _mbDeathSoundAudio.pause();
                        _mbDeathSoundAudio.src = chosen;
                        _mbDeathSoundAudio.currentTime = 0;
                        var retry = _mbDeathSoundAudio.play();
                        if (retry && typeof retry.catch === "function") retry.catch(function() {});
                    } catch (retryError) {}
                } else {
                    console.warn("[MB DEATH SOUND] Не удалось запустить звук:", error);
                }
            });
        }
        return true;
    } catch (error) {
        console.warn("[MB DEATH SOUND] Ошибка проигрывания:", error);
        return false;
    }
};

function mbIsDeathCinematicTrainingMode() {
    try {
        return !!window.__mbBossTestMode || window.__mbGERTrainingMode === true ||
            (typeof isJoystickTrainingMode === "function" && isJoystickTrainingMode());
    } catch (error) {
        return !!window.__mbBossTestMode || window.__mbGERTrainingMode === true;
    }
}

window.MBMarkBossDeathForCinematic = function(onCleanup) {
    if (window.__mbPucciCollapseForcedDeath === true || mbIsDeathCinematicTrainingMode()) return false;
    window.__mbPendingBossDeathCleanup = typeof onCleanup === "function" ? onCleanup : null;
    window.__mbPendingBossDeathCinematic = true;
    return true;
};

function defeat(isOrdinaryBattle) { 
    mbClearFireCharges();
    var resumeAfterDeathCinematic = window.__mbDeathCinematicDefeatResume === true;
    if (resumeAfterDeathCinematic) window.__mbDeathCinematicDefeatResume = false;
    var pendingBossDeathCinematic = !resumeAfterDeathCinematic && window.__mbPendingBossDeathCinematic === true;
    var pendingBossDeathCleanup = !resumeAfterDeathCinematic && typeof window.__mbPendingBossDeathCleanup === "function"
        ? window.__mbPendingBossDeathCleanup : null;
    if (!resumeAfterDeathCinematic) {
        window.__mbPendingBossDeathCinematic = false;
        window.__mbPendingBossDeathCleanup = null;
    }
    var pucciForcedDeath = window.__mbPucciCollapseForcedDeath === true;
    if (pucciForcedDeath) window.__mbPucciCollapseForcedDeath = false;
    if (hpDecayInterval) { clearInterval(hpDecayInterval); hpDecayInterval = null; } 
    if (fireInterval) { clearInterval(fireInterval); fireInterval = null; }
    if (wave > highestWaveReached) highestWaveReached = wave;
    
    // ★★★ БЕЛОУС: 3% шанс воскрешения ★★★
    if (!resumeAfterDeathCinematic && !pucciForcedDeath && !resurrectedThisFight) {
        for (let idx of team) {
            let cd = myCards[idx];
            if (cd?.name === "Белоус" && Math.random() < 0.03) {
                if (pendingBossDeathCleanup) { try { pendingBossDeathCleanup(); } catch (cleanupError) {} pendingBossDeathCleanup = null; }
                playerHp = window.playerMaxHp || 100;
                resurrectedThisFight = true;
                if (typeof sfxAbility === 'function') sfxAbility();
                if (typeof showFloatingText === 'function') {
                    showFloatingText("🌊 БЕЛОУС ВОСКРЕШАЕТ!", "#88ddff");
                }
                renderEnemy();
                updatePlayerStats();
                return;
            }
        }
    }
    
    if (!resumeAfterDeathCinematic && !pucciForcedDeath && !resurrectedThisFight) { for (let idx of team) { let cd = myCards[idx]; if (cd?.ability?.type === 'resurrect' && Math.random() < cd.ability.chance * 1 && (typeof hasMasteryAbility === 'function' ? hasMasteryAbility(cd) : true)) { if (pendingBossDeathCleanup) { try { pendingBossDeathCleanup(); } catch (cleanupError) {} pendingBossDeathCleanup = null; } playerHp = window.playerMaxHp || 100; resurrectedThisFight = true; sfxAbility(); showFloatingText("✨ Воскрешение!", "#2ecc71"); renderEnemy(); updatePlayerStats(); return; } } } 
    // Only boss-arena defeat markers may trigger this scene. Ordinary menu-side
    // defeats must never launch a cinematic over the main game screen.
    var bossDeathCinematicEligible = !resumeAfterDeathCinematic && !pucciForcedDeath &&
        !mbIsDeathCinematicTrainingMode() && pendingBossDeathCinematic;
    var deathCinematicTriggered = resumeAfterDeathCinematic;
    var hasGuaranteedDarkSoulsDeath = Number(darkSoulsGuaranteedDeaths) > 0;
    if (bossDeathCinematicEligible) {
        if (hasGuaranteedDarkSoulsDeath) {
            if (typeof window.MBShowDarkSoulsDeath === "function") {
                try {
                    deathCinematicTriggered = window.MBShowDarkSoulsDeath() === true;
                    if (deathCinematicTriggered) {
                        darkSoulsGuaranteedDeaths = Math.max(0, Number(darkSoulsGuaranteedDeaths) - 1);
                    }
                } catch (darkSoulsError) {}
            }
        } else {
            var cinematicRoll = Math.random();
            if (cinematicRoll < 0.05 && typeof window.MBShowDarkSoulsDeath === "function") {
                try { deathCinematicTriggered = window.MBShowDarkSoulsDeath() === true; }
                catch (darkSoulsError) {}
            } else if (cinematicRoll >= 0.05 && cinematicRoll < 0.10 &&
                typeof window.MBShowMonochromeDeath === "function") {
                try { deathCinematicTriggered = window.MBShowMonochromeDeath() === true; }
                catch (monochromeError) {}
            }
        }
    }
    if (deathCinematicTriggered && !resumeAfterDeathCinematic && _mbDeathCinematicState) {
        _mbDeathCinematicState.onFinish = function() {
            if (pendingBossDeathCleanup) {
                try { pendingBossDeathCleanup(); } catch (cleanupError) {
                    console.error("[MB DEATH CINEMATIC] Ошибка остановки арены:", cleanupError);
                }
                pendingBossDeathCleanup = null;
            }
            window.__mbDeathCinematicDefeatResume = true;
            defeat(isOrdinaryBattle);
        };
        return;
    }
    if (pendingBossDeathCleanup) {
        try { pendingBossDeathCleanup(); } catch (cleanupError) {
            console.error("[MB DEATH CINEMATIC] Ошибка остановки арены:", cleanupError);
        }
        pendingBossDeathCleanup = null;
    }
    if (!deathCinematicTriggered && typeof window.MBPlayRandomDeathSound === "function") {
        try { window.MBPlayRandomDeathSound(); } catch (deathSoundError) {}
    }
    mbStatsRecordDeath();
    // Настоящее поражение сбрасывает накопленный рост у всех карт DrinkTea2Win,
    // даже если такую карту убрали из активной команды перед поражением.
    let drinkTeaGrowthReset = false;
    myCards.forEach(drinkTeaCard => {
        if (drinkTeaCard && drinkTeaCard.name === "DrinkTea2Win" &&
            Number.isFinite(drinkTeaCard._drinkTeaBaseHp)) {
            drinkTeaCard.hp = drinkTeaCard._drinkTeaBaseHp;
            delete drinkTeaCard._drinkTeaBaseHp;
            delete drinkTeaCard._drinkTeaGrowthBonus;
            drinkTeaGrowthReset = true;
        }
    });
    if (drinkTeaGrowthReset) {
        if (typeof renderTeam === "function") renderTeam();
        if (typeof updatePlayerStats === "function") updatePlayerStats();
    }
    let bonus = 0; 
    team.forEach(idx => { let cd = myCards[idx]; if (cd?.ability?.type === 'deathBonus' && (typeof hasMasteryAbility === 'function' ? hasMasteryAbility(cd) : true)) bonus += cd.ability.value; }); 
    if (bonus > 0) points += Math.floor(points * bonus); 
    if (points > maxPoints) maxPoints = points; 
    defeatHistory.unshift({ wave, hp: Math.floor(playerHp) }); 
    if (defeatHistory.length > 10) defeatHistory.pop(); 
    if (!deathCinematicTriggered) sfxDefeat(); 
    let nearestCheckpoint = Math.floor(wave / 50) * 50;
    let checkpointProgressChanged = false;
    if (nearestCheckpoint > highestCheckpoint) {
        highestCheckpoint = nearestCheckpoint;
        checkpointProgressChanged = true;
    }
    // Advance an old selected checkpoint as soon as a newer one is reached.
    if (mbAdvanceActiveCheckpointToHighest()) checkpointProgressChanged = true;
    if (checkpointProgressChanged) saveAll(); 
    playerHp = window.playerMaxHp || 100;
    const lastFiveHadGarou = recentCosmicGarouTeam.length >= 5 && recentCosmicGarouTeam.slice(-5).some(Boolean);
    const lastFiveAllHadNoGarou = recentCosmicGarouTeam.length >= 5 && recentCosmicGarouTeam.slice(-5).every(present => present === false);
    if (lastFiveAllHadNoGarou) {
        cosmicGarouRetainedWins += Math.max(0, Number(totalWins) || 0);
        if (typeof showFloatingText === "function") showFloatingText("🌌 Бафф Космического Гароу сохранён!", "#ba55d3");
    } else if (lastFiveHadGarou || recentCosmicGarouTeam.length < 5) {
        cosmicGarouRetainedWins = 0;
    }
    totalWins = 0;
    if (activeCheckpoint > 0 && activeCheckpoint <= highestCheckpoint) { wave = activeCheckpoint; clicksSinceLastCounter = 0; fatigue = Math.max(0, fatigue - 20); updateFatigue(); updateRestBtn(); resurrectedThisFight = false; generateEnemy(); saveAll(); renderEnemy(); renderDefeatHistory(); updatePlayerStats(); renderCheckpoints(); return; } 
    if (highestCheckpoint > 1) { 
        let useCp = confirm("💀 Вы погибли на волне " + wave + "!\n\nУ вас есть чекпоинт на волне " + highestCheckpoint + ".\n\nНачать с чекпоинта? (OK = Да, Отмена = с 1 волны)"); 
        if (useCp) { activeCheckpoint = highestCheckpoint; totalWins = 0; wave = highestCheckpoint; clicksSinceLastCounter = 0; fatigue = Math.max(0, fatigue - 20); updateFatigue(); updateRestBtn(); resurrectedThisFight = false; generateEnemy(); saveAll(); renderEnemy(); renderDefeatHistory(); updatePlayerStats(); renderCheckpoints(); return; } 
    } 
    wave = 1; 
    clicksSinceLastCounter = 0; 
    generateEnemy(); 
    fatigue = Math.max(0, fatigue - 20); 
    updateFatigue(); 
    updateRestBtn(); 
    resurrectedThisFight = false; 
    saveAll(); 
    renderEnemy(); 
    renderDefeatHistory(); 
    updatePlayerStats(); 
}
function resetGame() { wave = 1; playerHp = window.playerMaxHp || 100; clicksSinceLastCounter = 0; generateEnemy(); fatigue = 0; updateFatigue(); updateRestBtn(); saveAll(); renderEnemy(); }
function mbGetAutoDuplicateSellRules() {
    if (!Array.isArray(window.autoDuplicateSellRules)) window.autoDuplicateSellRules = [];
    return window.autoDuplicateSellRules.filter(function(rule) {
        return rule && rule.active !== false &&
            (rule.mode === "rarity" || rule.mode === "card") &&
            typeof rule.target === "string" && rule.target.length > 0 &&
            Number.isFinite(Number(rule.keep)) && Number(rule.keep) >= 1;
    });
}

window.mbAddDuplicateSellRule = function(ruleMode, target, keepCount) {
    if (rebirthCount < 1) return false;
    ruleMode = ruleMode === "card" ? "card" : (ruleMode === "rarity" ? "rarity" : "");
    target = String(target || "").trim();
    keepCount = Math.floor(Number(keepCount));
    if (!ruleMode || !target || !Number.isFinite(keepCount) || keepCount < 1 || keepCount > 999) return false;

    const eligible = (Array.isArray(myCards) ? myCards : []).filter(function(card) {
        return card && !card.unsellable && card.rarity !== "Звёздная";
    });
    const targetExists = ruleMode === "rarity"
        ? eligible.some(function(card) { return card.rarity === target; })
        : eligible.some(function(card) { return card.name === target; });
    if (!targetExists) return false;

    if (!Array.isArray(window.autoDuplicateSellRules)) window.autoDuplicateSellRules = [];
    const existing = window.autoDuplicateSellRules.find(function(rule) {
        return rule && rule.mode === ruleMode && rule.target === target;
    });
    if (existing) {
        existing.keep = keepCount;
        existing.active = true;
    } else {
        window.autoDuplicateSellRules.push({
            mode: ruleMode,
            target: target,
            keep: keepCount,
            active: true
        });
    }
    saveAll();
    if (typeof renderBulkSell === "function") renderBulkSell();
    return true;
};

window.mbToggleDuplicateSellRule = function(ruleIndex) {
    const rules = window.autoDuplicateSellRules;
    if (!Array.isArray(rules) || !rules[ruleIndex]) return;
    rules[ruleIndex].active = rules[ruleIndex].active === false;
    saveAll();
    if (typeof renderBulkSell === "function") renderBulkSell();
};

window.mbRemoveDuplicateSellRule = function(ruleIndex) {
    const rules = window.autoDuplicateSellRules;
    if (!Array.isArray(rules) || !rules[ruleIndex]) return;
    rules.splice(ruleIndex, 1);
    saveAll();
    if (typeof renderBulkSell === "function") renderBulkSell();
};

function checkAutoSell() {
    if (window.__mbAutoSellRunning) return;
    window.__mbAutoSellRunning = true;
    try {
    if (rebirthCount < 1 || !Array.isArray(myCards) || !myCards.length) return;

    let soldAny = false;
    for (let i = myCards.length - 1; i >= 0; i--) {
        const card = myCards[i];
        if (card && !card.unsellable && card.rarity !== "Звёздная" && autoSellSettings[card.rarity]) {
            points += Math.floor((card.sellPrice || 0) * getStarMult());
            if (points > maxPoints) maxPoints = points;
            totalCardsObtained = Math.max(0, (Number(totalCardsObtained) || 0) - 1);
            removeCard(i);
            soldAny = true;
        }
    }

    // Duplicate rules are applied per character. Higher mastery copies survive;
    // the weakest copies above the configured keep-count are sold first.
    const activeRules = mbGetAutoDuplicateSellRules();
    if (activeRules.length) {
        const duplicateGroups = new Map();
        const eligibleCards = myCards.map(function(card, index) {
            return { card: card, index: index };
        }).filter(function(entry) {
            return entry.card && !entry.card.unsellable && entry.card.rarity !== "Звёздная";
        });

        activeRules.forEach(function(rule) {
            const matchedByName = new Map();
            eligibleCards.forEach(function(entry) {
                const matches = rule.mode === "rarity"
                    ? entry.card.rarity === rule.target
                    : entry.card.name === rule.target;
                if (!matches) return;
                const name = String(entry.card.name || "");
                if (!matchedByName.has(name)) matchedByName.set(name, []);
                matchedByName.get(name).push(entry);
            });

            matchedByName.forEach(function(entries, name) {
                // Keep each rule scoped to its exact rarity/name selection.
                // If two rules overlap, combine their candidates and enforce
                // the smaller keep-count for that character.
                const keepCount = Math.max(1, Math.floor(Number(rule.keep) || 1));
                if (!duplicateGroups.has(name)) {
                    duplicateGroups.set(name, { keep: keepCount, entries: entries.slice() });
                    return;
                }
                const group = duplicateGroups.get(name);
                group.keep = Math.min(group.keep, keepCount);
                entries.forEach(function(entry) {
                    if (!group.entries.some(function(existing) { return existing.index === entry.index; })) {
                        group.entries.push(entry);
                    }
                });
            });
        });

        const sellIndexes = [];
        duplicateGroups.forEach(function(group) {
            const copies = group.entries.slice();
            if (copies.length <= group.keep) return;

            copies.sort(function(a, b) {
                const masteryA = Math.max(1, Number(a.card.mastery) || 1);
                const masteryB = Math.max(1, Number(b.card.mastery) || 1);
                if (masteryA !== masteryB) return masteryB - masteryA;

                const expA = Math.max(0, Number(a.card.masteryExp) || 0);
                const expB = Math.max(0, Number(b.card.masteryExp) || 0);
                if (expA !== expB) return expB - expA;

                const powerA = typeof getCardOverallPower === "function" ? getCardOverallPower(a.card) : 0;
                const powerB = typeof getCardOverallPower === "function" ? getCardOverallPower(b.card) : 0;
                return powerB - powerA || a.index - b.index;
            });

            copies.slice(group.keep).forEach(function(entry) {
                sellIndexes.push(entry.index);
            });
        });

        // Descending indexes keep the remaining original indexes stable as cards are removed.
        sellIndexes.sort(function(a, b) { return b - a; });
        sellIndexes.forEach(function(index) {
            const card = myCards[index];
            if (!card || card.unsellable || card.rarity === "Звёздная") return;
            points += Math.floor((card.sellPrice || 0) * getStarMult());
            if (points > maxPoints) maxPoints = points;
            totalCardsObtained = Math.max(0, (Number(totalCardsObtained) || 0) - 1);
            removeCard(index);
            soldAny = true;
        });
    }

    if (soldAny) {
        saveAll();
        renderMyCards();
        renderPoints();
    }
    } finally {
        window.__mbAutoSellRunning = false;
    }
}
function startAfk() { if (afkActive || !afkTeam.length) return; afkActive = true; afkCurrentWave = wave; let el = document.getElementById("afkStatus"); if (el) { el.innerText = "Активен"; el.className = "afk-active"; } el = document.getElementById("toggleAfkBtn"); if (el) el.innerText = "⏹ Остановить"; runAfkTick(); saveAll(); }
function stopAfk() { afkActive = false; if (afkTimer) clearTimeout(afkTimer); let el = document.getElementById("afkStatus"); if (el) { el.innerText = "Неактивен"; el.className = "afk-inactive"; } el = document.getElementById("toggleAfkBtn"); if (el) el.innerText = "▶ Запустить"; saveAll(); }
function runAfkTick() {
    if (!afkActive) return;
    const afkTeamDamageBonus = Number(window.afkTeamDamage);
    const safeAfkDamageBonus = Number.isFinite(afkTeamDamageBonus) ? afkTeamDamageBonus : 0;
    const baseAfkDamage = (5 + (Number(getUpgradeTotalValue("damage")) || 0)) * 0.8 + safeAfkDamageBonus;
    let ehp = 50 + afkCurrentWave * 12;
    let edmg = 15 + afkCurrentWave * 6;
    if (afkCurrentWave % 10 === 0) { ehp *= 4; edmg *= 3; }
    let dmg = getAfkFarmHitDamage(afkCurrentWave, baseAfkDamage, ehp);
    ehp -= dmg;
    if (typeof grantMasteryExpFromFight === 'function') grantMasteryExpFromFight(dmg, 0);
    if (ehp <= 0) { 
        let rew = afkCurrentWave % 10 === 0 ? Math.floor(afkCurrentWave / 2 * getStarMult()) : Math.floor(afkCurrentWave / 3 * getStarMult()); 
        points += rew; 
        if (points > maxPoints) maxPoints = points; 
        totalWins++; 
        addExp(afkCurrentWave % 10 === 0 ? 25 : 5); 
        addPassExp(afkCurrentWave % 10 === 0 ? 25 : 5); 
        updateChallengeProgress("earnPoints", rew); 
        updateChallengeProgress("wins", 1); 
        if (typeof grantPowerForWave === 'function') grantPowerForWave(afkCurrentWave);
        if (typeof tryDropLoot === 'function') tryDropLoot(afkCurrentWave % 10 === 0);
        if (afkCurrentWave % 10 === 0) { 
            if (typeof grantMasteryPowerForBoss === 'function') grantMasteryPowerForBoss();
            updateChallengeProgress("bossKills", 1); 
            if (Math.random() < getAfkCardDropChance(0.05)) {
                let rarity = getBossRewardRarity(afkCurrentWave); 
                if (rarity !== "Босс") { let c = createCard(rarity); if (c) myCards.push(c); } 
                renderMyCards(); 
            }
        } 
        updateChallengeProgress("afkWinsGoal", 1);
        if (afkCurrentWave % 10 === 0) updateChallengeProgress("afkBossesGoal", 1);
        afkCurrentWave++;
        afkWavesCompleted++; 
        afkWinsCompleted = (afkWinsCompleted || 0) + 1; 
        // AFK wave progress stays separate from the player's real wave record.
        let el = document.getElementById("afkWave"); 
        if (el) el.innerText = afkCurrentWave; 
        el = document.getElementById("afkWavesCompleted"); 
        if (el) el.innerText = afkWavesCompleted; 
        const afkHpLevel = Number(upgrades && upgrades.hp && upgrades.hp.level);
        const afkHpIncrement = Number(upgrades && upgrades.hp && upgrades.hp.increment);
        const safeAfkHpLevel = Number.isFinite(afkHpLevel) && afkHpLevel >= 0 ? afkHpLevel : 0;
        const safeAfkHpIncrement = Number.isFinite(afkHpIncrement) && afkHpIncrement >= 0 ? afkHpIncrement : 5;
        const afkHpBonus = Number(window.afkTeamHpBonus);
        const safeAfkHpBonus = Number.isFinite(afkHpBonus) ? afkHpBonus : 0;
        const baseAfkHeal = Math.floor((50 + safeAfkHpLevel * safeAfkHpIncrement) * 0.8 * 0.2 + safeAfkHpBonus * 0.2);
        const playerMaxHpSafe = Number(window.playerMaxHp);
        const safePlayerMaxHp = Number.isFinite(playerMaxHpSafe) && playerMaxHpSafe > 0 ? playerMaxHpSafe : 100;
        const afkHealPercent = Number(getAfkTeamWinHealPercent());
        const abilityAfkHeal = Math.floor(safePlayerMaxHp * (Number.isFinite(afkHealPercent) && afkHealPercent > 0 ? afkHealPercent : 0));
        if (!Number.isFinite(Number(playerHp))) playerHp = safePlayerMaxHp;
        playerHp = Math.min(safePlayerMaxHp, playerHp + baseAfkHeal + abilityAfkHeal); 
        // AFK farming does not consume or restore the player's combat fatigue.
        renderPoints(); 
        updatePlayerStats(); 
        checkAchievements();
        checkAutoSell();
        if (afkFarmUpgradeLevel >= 3 && typeof renderAfkTeam === "function") renderAfkTeam(); 
    } else { 
        if (Math.random() < 0.33) { 
            const afkEnemyDamage = Number(edmg);
            const afkIncomingMultiplier = Number(getAfkIncomingDamageMultiplier(afkCurrentWave));
            let takenDmg = Number.isFinite(afkEnemyDamage) && afkEnemyDamage > 0
                ? Math.floor(afkEnemyDamage * 0.9 * (Number.isFinite(afkIncomingMultiplier) && afkIncomingMultiplier >= 0 ? afkIncomingMultiplier : 1))
                : 0;
            if (!Number.isFinite(takenDmg) || takenDmg < 0) takenDmg = 0;
            if (!Number.isFinite(Number(playerHp))) {
                const fallbackHp = Number(window.playerMaxHp);
                playerHp = Number.isFinite(fallbackHp) && fallbackHp > 0 ? fallbackHp : 100;
            }
            playerHp -= takenDmg; 
            if (typeof grantMasteryExpFromFight === 'function') grantMasteryExpFromFight(0, takenDmg);
            if (playerHp <= 0) {
                if (afkTeamCanResurrect()) {
                    playerHp = Math.max(1, Math.floor(window.playerMaxHp || (50 + (window.afkTeamHpBonus || 0))));
                    if (typeof showFloatingText === "function") showFloatingText("✨ АФК-команда спасла тебя!", "#2ecc71");
                } else {
                    afkCurrentWave = 1;
                    playerHp = (50 + upgrades.hp.level * upgrades.hp.increment) * 0.8 + (window.afkTeamHpBonus || 0);
                    let el = document.getElementById("afkWave");
                    if (el) el.innerText = afkCurrentWave;
                }
            }
        }
    }
    let el = document.getElementById("playerHp");
    if (el) el.innerText = Math.floor(playerHp);
    if (afkActive) afkTimer = setTimeout(runAfkTick, getAfkFarmTickIntervalMs()); 
    saveAll(); 
}

// ========== ЧЕКПОИНТЫ ==========
function toggleCheckpoint(cp) { if (activeCheckpoint === cp) { activeCheckpoint = 0; saveAll(); renderCheckpoints(); return; } let action = confirm("🚩 Чекпоинт " + cp + " волна\n\nOK — перейти СЕЙЧАС\nОтмена — использовать при смерти"); if (action) { activeCheckpoint = cp; wave = cp; playerHp = window.playerMaxHp || 100; clicksSinceLastCounter = 0; fatigue = Math.max(0, fatigue - 30); updateFatigue(); updateRestBtn(); resurrectedThisFight = false; generateEnemy(); saveAll(); renderAll(); updatePlayerStats(); renderCheckpoints(); showFloatingText("🚩 Телепорт на волну " + cp + "!", "#ffdd00"); } else { activeCheckpoint = cp; saveAll(); renderCheckpoints(); } }

/* Internal checkpoint transition used by the premium auto-clicker template.
   It performs the same in-game state update as choosing a checkpoint manually,
   but does not open a confirmation dialog. */
window.MBAutoClickerSelectCheckpoint = function (cp) {
    cp = Math.floor(Number(cp));
    if (!Number.isFinite(cp) || cp < 50 || cp % 50 !== 0 ||
        cp > Number(highestCheckpoint || 0)) return false;

    activeCheckpoint = cp;
    wave = cp;
    playerHp = window.playerMaxHp || 100;
    clicksSinceLastCounter = 0;
    fatigue = Math.max(0, fatigue - 30);
    updateFatigue();
    updateRestBtn();
    resurrectedThisFight = false;
    generateEnemy();
    saveAll();
    renderAll();
    updatePlayerStats();
    renderCheckpoints();
    if (typeof showFloatingText === "function") {
        showFloatingText("👑 Авто-фарм: возврат на волну " + cp + "!", "#ffdd00");
    }
    return true;
};
function pickWeightedShopItem(items) {
    if (!Array.isArray(items) || !items.length) return null;
    const validItems = items.filter(function(item) { return item && typeof item === "object"; });
    if (!validItems.length) return null;
    const totalWeight = validItems.reduce(function(total, item) {
        const weight = Number(item.dropWeight);
        return total + (Number.isFinite(weight) && weight > 0 ? weight : 1);
    }, 0);
    if (totalWeight <= 0) return validItems[0];
    let roll = Math.random() * totalWeight;
    for (let i = 0; i < validItems.length; i++) {
        const rawWeight = Number(validItems[i].dropWeight);
        const weight = Number.isFinite(rawWeight) && rawWeight > 0 ? rawWeight : 1;
        roll -= weight;
        if (roll < 0) return validItems[i];
    }
    return validItems[validItems.length - 1];
}

function mbGenerateShopCardOffer() {
    const jeppeLetterChance = mode === "moder" ? 0.70 : 0.0008;
    if (typeof window.MBJeppeQuestCanOfferLetter === "function" &&
        window.MBJeppeQuestCanOfferLetter() && Math.random() < jeppeLetterChance) {
        return {
            type: "jeppeLetter",
            name: "Странное письмо от Джеппели",
            icon: "✉️",
            desc: "Старое письмо, написанное неровным почерком. Бумага испачкана, а некоторые слова практически невозможно разобрать.",
            cost: 20000,
            id: Date.now() + "_jeppe_letter_" + Math.random()
        };
    }
    let roll = Math.random();

    // Редкие артефакты могут появиться в обычных товарах на любом ребирте.
    // Вероятность на один товар: Препарат V — 1%, Пальцы Сукуны — 0,1%.
    if (roll < 0.001) {
        if (hasSukunaFingers) return null;
        return {
            type: "sukunaFingers",
            name: "Пальцы Сукуны",
            icon: "🗿",
            desc: "Выбери героя: +50% урона и +40% HP на 1 час.",
            cost: 21000,
            id: Date.now() + "_sukuna_" + Math.random()
        };
    }
    if (roll < 0.011) {
        return {
            type: "compoundV",
            name: "Препарат V",
            icon: "💉",
            desc: "Выбери героя: +20% урона и +30% HP.",
            cost: 7000,
            id: Date.now() + "_compound_v_" + Math.random()
        };
    }
    roll -= 0.011;

    // Вероятности карт на один товар: обычная 2%, редкая 1%,
    // сверхредкая 0,5%, эпик 0,25%, мифическая 0,15%,
    // легендарная 0,1%, секретная 0,07%.
    const tiers = [
        { rarity: "Секретная", limit: 0.0007, cost: 35000 },
        { rarity: "Легендарная", limit: 0.0017, cost: 10000 },
        { rarity: "Мифическая", limit: 0.0032, cost: 5000 },
        { rarity: "Эпик", limit: 0.0057, cost: 2000 },
        { rarity: "Сверх редкая", limit: 0.0107, cost: 1000 },
        { rarity: "Редкая", limit: 0.0207, cost: 550 },
        { rarity: "Обычная", limit: 0.0407, cost: 100 }
    ];
    const tier = tiers.find(function(entry) { return roll < entry.limit; });
    if (!tier) return null;
    const templates = (customCardTemplates[tier.rarity] || []).filter(function(template) {
        if (!template || !template.name || template.name === "Белоус") return false;
        if (template.patchId && !(window.MBPatches && window.MBPatches.isUnlocked(template.patchId))) return false;
        const minRebirth = Number(template.minRebirth || (tier.rarity === "Секретная" ? 1 : 0));
        return mode === "moder" || minRebirth <= rebirthCount;
    });
    if (!templates.length) return null;
    const template = templates[Math.floor(Math.random() * templates.length)];
    return {
        type: "shopCard",
        name: template.name,
        cardName: template.name,
        rarity: tier.rarity,
        universe: template.universe || "?",
        cost: tier.cost,
        id: Date.now() + "_card_" + Math.random()
    };
}
function genShopItem() {
    const cardOffer = mbGenerateShopCardOffer();
    if (cardOffer) return cardOffer;
    const roll = Math.random();
    const premiumRarity = roll < 0.03 ? "Секретная" : (roll < 0.13 ? "Легендарная" : null);
    if (premiumRarity) {
        const premiumPool = specialPotions.filter(function(item) { return item && item.rarity === premiumRarity; });
        const selectedPremium = pickWeightedShopItem(premiumPool);
        if (selectedPremium) return { ...selectedPremium, type: "buff", id: Date.now() + "_" + Math.random() };
    }
    const poolKeys = Object.keys(shopItemsPool).filter(function(key) {
        return Array.isArray(shopItemsPool[key]) && shopItemsPool[key].length > 0;
    });
    if (!poolKeys.length) return null;
    const key = poolKeys[Math.floor(Math.random() * poolKeys.length)];
    const selected = pickWeightedShopItem(shopItemsPool[key]);
    return selected ? { ...selected, id: Date.now() + "_" + Math.random() } : null;
}
function mbIsProtectedShopItem(item) {
    if (!item || typeof item !== "object") return false;
    const rarity = String(item.rarity || "").trim().toLowerCase();
    const rarityClass = String(item.rarityClass || "").trim().toLowerCase();
    const isSecret = rarity === "секретная" || rarity === "secret" || rarityClass === "secret";
    const isQuestLetter = item.type === "jeppeLetter" || item.id === "jeppe_letter" || item.itemId === "jeppe_letter";
    const isSecretPotion = item.type === "buff" && isSecret;
    const isSecretCard = (item.type === "shopCard" || item.type === "card") && isSecret;
    return isQuestLetter || isSecretPotion || isSecretCard;
}

function mbConfirmProtectedShopRefresh(items, shopLabel) {
    const protectedItems = (Array.isArray(items) ? items : []).filter(mbIsProtectedShopItem);
    if (!protectedItems.length) return true;

    const names = protectedItems.map(function(item) {
        if (item.type === "jeppeLetter" || item.id === "jeppe_letter" || item.itemId === "jeppe_letter") {
            return item.name || "Записка для квеста Джеппели";
        }
        if (item.type === "shopCard" || item.type === "card") {
            return item.cardName || item.name || "Секретная карточка";
        }
        return item.name || "Секретное зелье";
    });
    const uniqueNames = names.filter(function(name, index) { return names.indexOf(name) === index; });
    const message = "При обновлении " + (shopLabel || "лавки") + " исчезнут ценные товары:\n\n" +
        uniqueNames.map(function(name) { return "• " + name; }).join("\n") +
        "\n\nТочно обновить ассортимент?";
    if (typeof window === "undefined" || typeof window.confirm !== "function") {
        if (typeof showFloatingText === "function") {
            showFloatingText("Обновление отменено: не удалось показать подтверждение для редкого товара.", "#ff7777");
        }
        return false;
    }
    try {
        return window.confirm(message) === true;
    } catch (error) {
        console.warn("[Shop] Не удалось показать подтверждение обновления:", error);
        return false;
    }
}
if (typeof window !== "undefined") window.MBConfirmProtectedShopRefresh = mbConfirmProtectedShopRefresh;

function refreshShop(forceProtectedRefresh) {
    // Автоматическое обновление (таймер, вход в лавку, загрузка, ребирт)
    // не должно спрашивать разрешение и не должно выбрасывать редкие товары.
    // Защищённые предложения остаются на своих местах до ручного подтверждения.
    for (let i = 0; i < 3; i++) {
        if (forceProtectedRefresh === true || !mbIsProtectedShopItem(shopItems[i])) {
            shopItems[i] = genShopItem();
        }
    }
    shopRefreshTime = Date.now();
    saveAll();
    renderShop();
    return true;
}
function refreshShopNow() {
    if (mode !== "moder" && points < 1000) return;
    // Подтверждение показывается только при ручном нажатии на обновление.
    if (!mbConfirmProtectedShopRefresh(shopItems, "обычной лавки")) {
        if (typeof renderShop === "function") renderShop();
        return;
    }
    if (mode !== "moder") points -= 1000;
    refreshShop(true);
    renderPoints();
}

function clearConflictingBuff(buffId) {
    const groups = [
        ["dmg115", "dmg13", "dmg15", "doubleDamage", "tripleDamage", "quadDamage"],
        ["hp125", "hp150", "doubleHp", "tripleHp"],
        ["doubleStars", "tripleStars", "starsX4"],
        ["doubleExp", "tripleExp"]
    ];
    groups.forEach(function(group) {
        if (group.indexOf(buffId) !== -1) {
            group.forEach(function(id) { delete activeBuffs[id]; });
        }
    });
}

function stackBuff(buffId, duration) {
    if (!buffId || !Number.isFinite(Number(duration)) || Number(duration) <= 0) return;
    clearConflictingBuff(buffId);
    activeBuffs[buffId] = Date.now() + Number(duration);
    saveAll();
    renderActiveBuffs();
}

function stackBuffBundle(effects) {
    if (!Array.isArray(effects) || !effects.length) return false;
    const now = Date.now();
    const prepared = effects.map(function(effect) {
        return {
            id: effect && (effect.buffId || effect.id),
            duration: Number(effect && effect.duration)
        };
    }).filter(function(effect) {
        return typeof effect.id === "string" && effect.id &&
            Number.isFinite(effect.duration) && effect.duration > 0;
    });
    if (!prepared.length) return false;
    prepared.forEach(function(effect) {
        clearConflictingBuff(effect.id);
        activeBuffs[effect.id] = now + effect.duration;
    });
    saveAll();
    renderActiveBuffs();
    if (typeof updatePlayerStats === "function") updatePlayerStats();
    return true;
}

function mbGetDropLuckPotionOptions(selectionType) {
    if (selectionType === "characterDropLuck") {
        const choices = [];
        const seen = new Set();
        Object.keys(customCardTemplates || {}).forEach(function(rarity) {
            // Bosses and Whitebeard are not part of the regular character drop pool.
            // Show every other character, including Star cards and progression-locked cards.
            if (rarity === "Босс") return;
            (customCardTemplates[rarity] || []).forEach(function(template) {
                if (!template || !template.name || template.name === "Белоус" || seen.has(template.name)) return;
                seen.add(template.name);
                // Keep rarity internally so the chance multiplier targets the right pool.
                // Rebirth and patch locks still govern when the card can actually drop.
                choices.push({ name: template.name, rarity: rarity });
            });
        });
        return choices;
    }
    if (selectionType === "rarityDropLuck") {
        const choices = Object.keys(cardWeights || {}).filter(function(rarity) {
            return rarity !== "Босс" && rarity !== "Эволюционная" && Number(cardWeights[rarity]) > 0;
        });
        if (starGachaUnlocked && choices.indexOf("Звёздная") === -1) choices.push("Звёздная");
        return choices.map(function(rarity) { return { name: rarity, rarity: rarity }; });
    }
    return [];
}
function showDropLuckPotionSelection(shopIndex, selectionType) {
    const item = shopItems[shopIndex];
    if (!item || item.selectionType !== selectionType) return;
    if (mode !== "moder" && points < Number(item.cost || 0)) {
        if (typeof showFloatingText === "function") showFloatingText("Не хватает ⭐!", "#ff4444");
        return;
    }
    const options = mbGetDropLuckPotionOptions(selectionType);
    const isCharacter = selectionType === "characterDropLuck";
    const title = isCharacter ? "🧪 Выбор персонажа" : "🍀 Выбор редкости";
    const multiplier = Number(item.multiplier) === 1.5 ? 1.5 : 2;
    const multiplierLabel = String(multiplier).replace(".", ",");
    const description = isCharacter
        ? "Следующие 30 минут выбранный персонаж получит вес ×" + multiplierLabel + " при выпадении своей редкости. Остальные персонажи этой редкости тоже могут выпасть."
        : "Следующие 30 минут выбранная редкость получит вес ×" + multiplierLabel + " в гаче и наградах за волны. Базовые шансы остальных редкостей сохраняются.";
    let content = "";
    if (isCharacter) {
        content = '<div class="mb-drop-potion-modal">';
        content += '<div class="mb-drop-potion-heading"><div><span class="mb-drop-potion-eyebrow">ЗЕЛЬЕ ВЫБОРА ПЕРСОНАЖА</span><strong>Кого усиливаем?</strong></div><span class="mb-drop-potion-multiplier">×' + multiplierLabel + '</span></div>';
        content += '<p class="mb-drop-potion-description">' + description + '</p>';
        content += '<div class="mb-drop-potion-search-wrap"><span aria-hidden="true">⌕</span><input id="mbDropPotionSearch" class="mb-drop-potion-search" type="text" placeholder="Найти персонажа..." oninput="mbFilterDropPotionOptions()" autocomplete="off"></div>';
        content += '<div id="mbDropPotionOptionList" class="mb-drop-potion-option-list">';
        if (!options.length) {
            content += '<div class="mb-drop-potion-empty">Нет доступных персонажей.</div>';
        } else {
            options.forEach(function(option, index) {
                const chooseAction = "applyDropLuckPotion(" + shopIndex + "," + String.fromCharCode(39) + selectionType + String.fromCharCode(39) + "," + index + ")";
                content += '<button type="button" class="mb-drop-potion-option" data-search="' + escapeHtml(option.name.toLowerCase()) + '" onclick="' + chooseAction + '">';
                content += '<span class="mb-drop-potion-character-name">' + escapeHtml(option.name) + '</span></button>';
            });
        }
        content += '</div><button class="mb-drop-potion-cancel" type="button" onclick="closeModal()">Отмена</button></div>';
    } else {
        content = '<h2>' + title + '</h2><p style="margin:8px 0 12px;color:#fff;font-size:13px;line-height:1.45;">' + description + '</p>';
        content += '<div id="mbDropPotionOptionList" style="max-height:360px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;">';
        if (!options.length) {
            content += '<div style="padding:14px;color:#fff;text-align:center;">Нет доступных вариантов.</div>';
        } else {
            options.forEach(function(option, index) {
                const label = getRarityEmoji(option.rarity) + " " + option.rarity;
                const searchText = option.name + " " + option.rarity;
                const chooseAction = "applyDropLuckPotion(" + shopIndex + "," + String.fromCharCode(39) + selectionType + String.fromCharCode(39) + "," + index + ")";
                content += '<button type="button" class="team-select-item mb-drop-potion-option" data-search="' + escapeHtml(searchText.toLowerCase()) + '" onclick="' + chooseAction + '"><span style="color:#fff;">' + escapeHtml(label) + '</span><span style="color:#fff;">×' + multiplierLabel + '</span></button>';
            });
        }
        content += '</div><button class="btn" style="width:100%;margin-top:10px;background:#555;color:#fff;" onclick="closeModal()">Отмена</button>';
    }
    const modal = document.getElementById("modalContent");
    const overlay = document.getElementById("modalOverlay");
    if (modal) modal.innerHTML = content;
    if (overlay) overlay.style.display = "flex";
}
window.showDropLuckPotionSelection = showDropLuckPotionSelection;
window.mbFilterDropPotionOptions = function() {
    const input = document.getElementById("mbDropPotionSearch");
    const query = input ? input.value.trim().toLowerCase() : "";
    document.querySelectorAll(".mb-drop-potion-option").forEach(function(option) {
        const label = String(option.getAttribute("data-search") || "");
        option.style.display = !query || label.indexOf(query) !== -1 ? "flex" : "none";
    });
};
window.applyDropLuckPotion = function(shopIndex, selectionType, optionIndex) {
    const item = shopItems[shopIndex];
    if (!item || item.selectionType !== selectionType) return;
    if (mode !== "moder" && points < Number(item.cost || 0)) {
        closeModal();
        if (typeof showFloatingText === "function") showFloatingText("Не хватает ⭐!", "#ff4444");
        return;
    }
    const options = mbGetDropLuckPotionOptions(selectionType);
    const target = options[Number(optionIndex)];
    if (!target) return;
    const expiresAt = Date.now() + Math.max(1000, Number(item.duration) || 1800000);
    if (mode !== "moder") points -= Number(item.cost || 0);
    if (selectionType === "characterDropLuck") {
        const multiplier = Number(item.multiplier) === 1.5 ? 1.5 : 2;
        mbCharacterDropPotion = { name: target.name, rarity: target.rarity, expiresAt: expiresAt, multiplier: multiplier };
        if (typeof showFloatingText === "function") showFloatingText("🧪 Шанс персонажа ×" + String(multiplier).replace(".", ",") + ": " + target.name, "#d3a6ff");
    } else {
        const multiplier = Number(item.multiplier) === 1.5 ? 1.5 : 2;
        mbRarityDropPotion = { rarity: target.rarity, expiresAt: expiresAt, multiplier: multiplier };
        if (typeof showFloatingText === "function") showFloatingText("🍀 Шанс редкости ×" + String(multiplier).replace(".", ",") + ": " + target.rarity, "#d3a6ff");
    }
    shopItems[shopIndex] = null;
    closeModal();
    saveAll();
    renderShop();
    renderPoints();
    renderActiveBuffs();
    if (typeof updatePlayerStats === "function") updatePlayerStats();
    if (typeof sfxUIBuy === "function") sfxUIBuy();
};

window.buyShopItem = function (i) {
    let it = shopItems[i];
    if (!it) return;
    if (it.type === "jeppeLetter") {
        if (typeof window.MBJeppeQuestPurchaseLetter === "function") {
            window.MBJeppeQuestPurchaseLetter(i);
        }
        return;
    }
    if (it.selectionType) { showDropLuckPotionSelection(i, it.selectionType); return; }
    if (it.type === "compoundV") {
        if (rebirthCount < 4 || (mode !== "moder" && points < Number(it.cost || 7000))) return;
        showCompoundVModal(i);
        return;
    }
    if (it.type === "sukunaFingers") {
        const cost = Number(it.cost) || 21000;
        if (rebirthCount < 4 || hasSukunaFingers || (mode !== "moder" && points < cost)) return;
        if (mode !== "moder") points -= cost;
        hasSukunaFingers = true;
        shopItems[i] = null;
        saveAll();
        renderShop();
        renderPoints();
        updatePlayerStats();
        showSukunaModal();
        if (typeof sfxUIBuy === "function") sfxUIBuy();
        return;
    }
    if (mode !== "moder" && points < Number(it.cost || 0)) return;
    let purchasedCard = null;
    if (it.type === "shopCard") {
        purchasedCard = createCard(it.rarity, { templateName: it.cardName });
        if (!purchasedCard) {
            if (typeof showFloatingText === "function") showFloatingText("Эта карта сейчас недоступна.", "#ff4444");
            return;
        }
    }
    if (mode !== "moder") points -= Number(it.cost || 0);
    if (it.type === "shopCard" || it.type === "card") {
        const card = purchasedCard || createCard(it.rarity);
        if (!card) { if (mode !== "moder") points += Number(it.cost || 0); return; }
        // Карты из обычных товаров сразу выдаются с мастерством 5-го уровня.
        // Остальные источники получения карт продолжают использовать стандартный уровень 1.
        if (it.type === "shopCard") {
            card.mastery = 5;
            card.masteryExp = 0;
        }
        myCards.push(card);
        renderMyCards();
        sfxCardObtain();
    } else if (it.type === "buff") {
        if (Array.isArray(it.effects) && it.effects.length) stackBuffBundle(it.effects);
        else stackBuff(it.buffId, it.duration);
    }
    shopItems[i] = null;
    saveAll();
    renderShop();
    renderPoints();
    renderActiveBuffs();
    updatePlayerStats();
    if (typeof sfxUIBuy === "function") sfxUIBuy();
};

function showCompoundVModal(shopIndex) {
    if (typeof window.MBCancelModalAnimations === "function") window.MBCancelModalAnimations();
    const shopItem = Number.isInteger(Number(shopIndex)) &&
        shopItems[Number(shopIndex)].type === "compoundV" ? shopItems[Number(shopIndex)] : null;
    const cost = shopItem ? (Number(shopItem.cost) || 7000) : 5000;
    if (mode !== "moder" && points < cost) return;
    const indexArg = shopItem ? Number(shopIndex) : null;
    let html = '<h2>💉 Выберите героя</h2><div style="max-height:300px;overflow-y:auto;">';
    if (!team.length) {
        html += '<p style="color:#888;">Нет героев в команде.</p>';
    } else {
        team.forEach(function(idx) {
            const cd = myCards[idx];
            if (!cd) return;
            const hasV = hasCompoundV[cd.name] || false;
            const safeName = cd.name.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
            const call = hasV ? "" : "applyCompoundV('" + safeName + "'" + (indexArg === null ? "" : ", " + indexArg) + ")";
            html += '<div class="team-select-item ' + (hasV ? "disabled" : "") + '" onclick="' + call + '"><span>' +
                escapeHtml(cd.name) + '</span><span>' + (hasV ? "✅ Уже усилен" : "▶ Выбрать") + '</span></div>';
        });
    }
    html += '</div><button class="btn" style="width:100%;margin-top:10px;background:#e74c3c;" onclick="closeModal()">Отмена</button>';
    let el = document.getElementById("modalContent");
    if (el) el.innerHTML = html;
    el = document.getElementById("modalOverlay");
    if (el) el.style.display = "flex";
}
function applyCompoundV(name, shopIndex) {
    const index = Number.isInteger(Number(shopIndex)) && shopItems[Number(shopIndex)] &&
        shopItems[Number(shopIndex)].type === "compoundV" ? Number(shopIndex) : null;
    const cost = index === null ? 5000 : (Number(shopItems[index].cost) || 7000);
    if ((mode !== "moder" && points < cost) || hasCompoundV[name]) return;
    if (mode !== "moder") points -= cost;
    hasCompoundV[name] = true;
    if (index !== null) shopItems[index] = null;
    saveAll();
    renderAll();
    updatePlayerStats();
    closeModal();
    renderShop();
    renderPoints();
    if (typeof sfxUIBuy === "function") sfxUIBuy();
}
window.buyDeathNote = function () { if (rebirthCount < 4 || (mode !== "moder" && points < 500000)) return; let v = parseInt(document.getElementById("dnInput").value); if (!v || v < 1) return; if (mode !== "moder") points -= 500000; deathNoteTarget = v; skipUsed = false; saveAll(); renderShop(); renderPoints(); };
function useFireArtifact() { if (!hasFireArtifact) return; if (mode !== "moder" && points < 100000) { alert("Не хватает звёзд!"); return; } if (mode !== "moder") points -= 100000; hasFireArtifact = false; startFireEffectPassive(Math.floor(currentEnemy.maxHp / 5), 10000); saveAll(); }
function getAutoSellCost(rarity) { let idx = rarities.indexOf(rarity); return 100 * Math.pow(2, idx); }
function purchaseAutoSell(rarity) { if (rebirthCount < 1 || (mode !== "moder" && points < getAutoSellCost(rarity))) return; if (mode !== "moder") points -= getAutoSellCost(rarity); purchasedAutoSell[rarity] = true; autoSellSettings[rarity] = true; saveAll(); renderBulkSell(); renderPoints(); }
function toggleAutoSell(rarity) { if (!purchasedAutoSell[rarity]) return; autoSellSettings[rarity] = !autoSellSettings[rarity]; saveAll(); renderBulkSell(); }
function getAutoRestCost(th) { return 100 * Math.pow(2, autoRestOptions.findIndex(o => o.threshold === th)); }
function purchaseAutoRest(th) { if (rebirthCount < 3 || (mode !== "moder" && points < getAutoRestCost(th))) return; if (mode !== "moder") points -= getAutoRestCost(th); autoRest.purchased = true; autoRest.threshold = th; autoRest.active = true; saveAll(); renderAutoRest(); renderPoints(); }
function toggleAutoRest(th) { if (!autoRest.purchased || autoRest.threshold !== th) return; autoRest.active = !autoRest.active; saveAll(); renderAutoRest(); }
window.upgradeSpendPercent = window.upgradeSpendPercent || {};
window.getUpgradeSpendPercent = function (k) {
    let value = Number(window.upgradeSpendPercent[k]);
    return [1, 5, 10, 25, 50, 75, 100].includes(value) ? value : 25;
};
window.setUpgradeSpendPercent = function (k, value) {
    if (!upgrades[k]) return;
    value = Number(value);
    if (![1, 5, 10, 25, 50, 75, 100].includes(value)) return;
    window.upgradeSpendPercent[k] = value;
};
function finishUpgradePurchase(k, levelsBought, spent) {
    saveAll();
    renderUpgrades();
    renderPoints();
    updatePlayerStats();
    if (typeof sfxUIBuy === 'function') sfxUIBuy();
    if (typeof showFloatingText === "function" && levelsBought > 0) {
        let msg = "+" + levelsBought + " ур.";
        if (mode === "moder" && spent === 0) msg += " · бесплатно";
        else msg += " · потрачено " + spent.toLocaleString("ru-RU") + "⭐";
        showFloatingText(msg, "#7fffb0");
    }
}

// Покупает ровно один уровень за его текущую цену, независимо от выбранного процента.
window.buyUpgradeOne = function (k) {
    if (!isUpgradeUnlocked(k)) return;
    let u = upgrades[k];
    let cost = Math.floor(u.baseCost * (1 + u.level * 0.3));
    let spent = 0;
    if (mode !== "moder") {
        if (points < cost) {
            if (typeof showFloatingText === "function") {
                showFloatingText("Для одного уровня нужно " + cost.toLocaleString("ru-RU") + "⭐", "#ff7777");
            }
            return;
        }
        points -= cost;
        spent = cost;
    }
    u.level++;
    finishUpgradePurchase(k, 1, spent);
};

// Покупает уровни на выбранный процент текущего баланса.
window.buyUpgrade = function (k) {
    if (!isUpgradeUnlocked(k)) return;
    let u = upgrades[k];
    let levelsBought = 0;
    let spent = 0;

    // В режиме модератора сохраняем прежнее поведение: один бесплатный уровень за нажатие.
    if (mode === "moder") {
        u.level++;
        levelsBought = 1;
    } else {
        let percent = window.getUpgradeSpendPercent(k);
        let budget = Math.floor(Math.max(0, points) * percent / 100);
        while (true) {
            let cost = Math.floor(u.baseCost * (1 + u.level * 0.3));
            if (cost <= 0 || spent + cost > budget || cost > points) break;
            points -= cost;
            spent += cost;
            u.level++;
            levelsBought++;
        }
        if (levelsBought === 0) {
            if (typeof showFloatingText === "function") showFloatingText("Не хватает звёзд для выбранного процента баланса", "#ff7777");
            return;
        }
    }
    finishUpgradePurchase(k, levelsBought, spent);
};

function goToWave() { if (mode !== "moder" || !moderUnlocked) return; let w = parseInt(prompt("Введите номер волны:")); if (!w || w < 1) return; wave = w; playerHp = window.playerMaxHp || 100; generateEnemy(); saveAll(); renderAll(); }


// Safe, repeatable cleanup for obsolete Multiverse-Battle asset cache entries.
// Never touches localStorage, IndexedDB, account tokens, save slots or service workers.
async function mbRunStorageCleanup() {
    if (window.__mbStorageCleanupPromise) return window.__mbStorageCleanupPromise;

    var task = (async function() {
        var report = {
            supported: ("caches" in window),
            audioManifestLoaded: false,
            audioDeleted: 0,
            duplicateImagesDeleted: 0,
            imagesMigrated: 0,
            freedBytes: 0,
            errors: 0
        };
        if (!report.supported) return report;

        var CACHE_NAME = "mv-music-v1";
        var IMAGE_CACHE_NAME = "mb-image-assets-v1";
        var cacheNames = await caches.keys();
        var hasLegacyCache = cacheNames.indexOf(CACHE_NAME) !== -1;
        var hasImageCache = cacheNames.indexOf(IMAGE_CACHE_NAME) !== -1;
        if (!hasLegacyCache && !hasImageCache) return report;

        var activeAudioRevisions = Object.create(null);
        try {
            var manifestUrl = new URL("audio_manifest.json", document.baseURI).href;
            var manifestResponse = await fetch(manifestUrl, { cache: "no-store" });
            if (manifestResponse && manifestResponse.ok) {
                var manifest = await manifestResponse.json();
                if (manifest && Array.isArray(manifest.paths) &&
                    manifest.revisions && typeof manifest.revisions === "object") {
                    manifest.paths.forEach(function(path) {
                        var revision = manifest.revisions[path];
                        if (typeof path === "string" && revision) {
                            activeAudioRevisions[path] = String(revision);
                        }
                    });
                    report.audioManifestLoaded = Object.keys(activeAudioRevisions).length > 0;
                }
            }
        } catch (_manifestError) {}

        // The loader's discovered SHA list is a safe fallback when the local
        // manifest request is unavailable but the loader has initialized.
        if (!report.audioManifestLoaded) {
            try {
                var loadedAudio = window.loadingScreen && window.loadingScreen.AUDIO_FILES;
                if (Array.isArray(loadedAudio)) {
                    loadedAudio.forEach(function(file) {
                        if (file && file.path && file.revision) {
                            activeAudioRevisions[file.path] = String(file.revision);
                        }
                    });
                    report.audioManifestLoaded = Object.keys(activeAudioRevisions).length > 0;
                }
            } catch (_loaderManifestError) {}
        }

        var appBasePath = "/";
        try { appBasePath = new URL(".", document.baseURI).pathname || "/"; } catch (_baseError) {}

        function getRelativePath(request) {
            try {
                var url = new URL(request.url);
                var pathname = url.pathname;
                if (pathname.indexOf(appBasePath) === 0) pathname = pathname.slice(appBasePath.length);
                else pathname = pathname.replace(/^\/+/, "");
                return decodeURIComponent(pathname).replace(/^\/+/, "");
            } catch (_pathError) {
                return "";
            }
        }

        function isImagePath(path) {
            return /\.(?:png|jpe?g|gif|webp|svg|avif|ico)$/i.test(path);
        }
        function isAudioPath(path) {
            return /\.(?:mp3|wav|ogg|oga|m4a|aac|flac|opus|aiff?|wma|mp4|webm)$/i.test(path);
        }

        async function getEntrySize(cache, request) {
            try {
                var response = await cache.match(request);
                if (!response) return 0;
                var headerSize = Number(response.headers && response.headers.get("content-length"));
                if (Number.isFinite(headerSize) && headerSize > 0) return headerSize;
                return (await response.clone().blob()).size || 0;
            } catch (_sizeError) {
                return 0;
            }
        }

        var legacyCache = hasLegacyCache ? await caches.open(CACHE_NAME) : null;
        var imageCache = hasImageCache ? await caches.open(IMAGE_CACHE_NAME) : null;

        if (legacyCache) {
            // Migrate old cached images first. Delete the legacy copy only after
            // the new image cache contains it, so offline images are not lost.
            if (!imageCache) imageCache = await caches.open(IMAGE_CACHE_NAME);
            var requests = await legacyCache.keys();

            for (var i = 0; i < requests.length; i++) {
                var request = requests[i];
                var path = getRelativePath(request);
                if (!path) continue;

                try {
                    if (isImagePath(path)) {
                        var existingImage = await imageCache.match(request, { ignoreSearch: true });
                        var imageSize = await getEntrySize(legacyCache, request);

                        if (existingImage) {
                            var removedDuplicate = await legacyCache.delete(request);
                            if (removedDuplicate) {
                                report.duplicateImagesDeleted++;
                                report.freedBytes += imageSize;
                            }
                        } else {
                            var legacyResponse = await legacyCache.match(request);
                            if (legacyResponse && legacyResponse.ok && legacyResponse.type !== "opaque") {
                                await imageCache.put(request, legacyResponse.clone());
                                var removedMigratedCopy = await legacyCache.delete(request);
                                if (removedMigratedCopy) report.imagesMigrated++;
                            }
                        }
                        continue;
                    }

                    if (!isAudioPath(path) || !report.audioManifestLoaded) continue;

                    var expectedRevision = activeAudioRevisions[path] || "";
                    var requestUrl = new URL(request.url);
                    var cachedRevision = requestUrl.searchParams.get("mbrev") || "";

                    // Keep only the exact current revision. This removes old SHA
                    // versions, unversioned pre-SHA copies and audio no longer in
                    // the current manifest without touching any game save data.
                    if (!expectedRevision || cachedRevision !== expectedRevision) {
                        var audioSize = await getEntrySize(legacyCache, request);
                        var removedAudio = await legacyCache.delete(request);
                        if (removedAudio) {
                            report.audioDeleted++;
                            report.freedBytes += audioSize;
                        }
                    }
                } catch (_entryError) {
                    report.errors++;
                }
            }
        }

        try {
            if (navigator.storage && typeof navigator.storage.estimate === "function") {
                var estimate = await navigator.storage.estimate();
                report.storageUsageAfter = Number(estimate.usage) || 0;
                report.storageQuota = Number(estimate.quota) || 0;
            }
        } catch (_estimateError) {}

        return report;
    })();

    window.__mbStorageCleanupPromise = task;
    try {
        return await task;
    } finally {
        window.__mbStorageCleanupPromise = null;
    }
}

async function submitCode() {
    const input = document.getElementById("codeInput");
    const result = document.getElementById("codeResult");
    const inp = input ? input.value.trim() : "";
    const codeKey = codeList[inp] ? inp : Object.keys(codeList).find(function(key) {
        return key.toLocaleLowerCase() === inp.toLocaleLowerCase();
    });
    const cd = codeKey ? codeList[codeKey] : null;

    if (!cd) {
        if (result) result.innerHTML = "❌ Неверный код";
        return;
    }
    // DS and CLEANMB are intentionally reusable. Cache entries can become stale again after updates.
    if (cd.type !== "darkSoulsDeaths" && cd.type !== "storageCleanup" &&
        (usedCodes.includes(codeKey) || usedCodes.includes(inp))) {
        if (result) result.innerHTML = "⚠️ Код уже использован";
        return;
    }

    let successMessage = "✅ Успешно активировано!";
    switch (cd.type) {
        case "points":
            points += cd.amount;
            if (points > maxPoints) maxPoints = points;
            break;

        case "card": {
            const templates = customCardTemplates[cd.rarity] || [];
            const template = templates.find(function(item) { return item.name === cd.tpl; });
            if (template) {
                const card = createCardFromTemplate(template, cd.rarity);
                if (card) myCards.push(card);
                if (cd.points) {
                    points += cd.points;
                    if (points > maxPoints) maxPoints = points;
                }
            }
            break;
        }

        case "buff":
            stackBuff(cd.buffId, cd.duration);
            break;

        case "darkSoulsDeaths":
            darkSoulsGuaranteedDeaths = Math.max(0, Number(darkSoulsGuaranteedDeaths) || 0) + 5;
            successMessage = "✅ DS активирован! YOU DIED гарантированно появится при следующих 5 смертях в боях с боссами.";
            break;

        case "storageCleanup": {
            if (result) result.textContent = "⏳ Проверяю кэш и удаляю устаревшие копии...";
            let cleanupReport;
            try {
                cleanupReport = await mbRunStorageCleanup();
            } catch (cleanupError) {
                console.error("[MB CLEANUP] Ошибка очистки кэша:", cleanupError);
                if (result) result.textContent = "❌ Не удалось завершить очистку. Данные игры не изменены.";
                return;
            }

            if (!cleanupReport || !cleanupReport.supported) {
                if (result) result.textContent = "⚠️ В этом браузере Cache Storage недоступен. Ничего не удалено.";
                return;
            }

            var freedMb = (Math.max(0, Number(cleanupReport.freedBytes) || 0) / (1024 * 1024)).toFixed(1);
            successMessage = "✅ Кэш очищен! Удалено " + freedMb + " МБ старых копий. " +
                "Удалено старых аудиофайлов: " + cleanupReport.audioDeleted +
                ", дубликатов изображений: " + cleanupReport.duplicateImagesDeleted + ".";
            if (!cleanupReport.audioManifestLoaded) {
                successMessage += " Манифест аудио недоступен, поэтому старые аудиоверсии оставлены нетронутыми.";
            }
            if (cleanupReport.errors > 0) {
                successMessage += " Не удалось обработать записей: " + cleanupReport.errors + ".";
            }
            console.info("[MB CLEANUP] Результат:", cleanupReport);
            break;
        }

        case "gurrenReplace": {
            const secretTemplates = customCardTemplates && customCardTemplates["Секретная"];
            const gurrenTemplate = Array.isArray(secretTemplates)
                ? secretTemplates.find(function(item) {
                    return item && item.name === "Гуррен" && item.gurrenCard === true;
                })
                : null;

            if (!gurrenTemplate) {
                if (result) result.innerHTML = "❌ Не удалось найти шаблон карты Гуррен";
                return;
            }

            // Сначала схлопываем старые дубликаты, затем готовим сброс одной карты до формы 1/8.
            mbNormalizeGurrenCollection();
            const existingIndex = Array.isArray(myCards) ? myCards.findIndex(mbIsGurrenCard) : -1;

            // Разрешено создать новую копию только для замены уже существующего экземпляра.
            const freshGurren = createCardFromTemplate(
                gurrenTemplate,
                "Секретная",
                { allowExistingGurren: existingIndex >= 0 }
            );
            if (!freshGurren) {
                if (result) result.innerHTML = "❌ Не удалось создать новую карту Гуррен";
                return;
            }

            if (existingIndex >= 0) {
                // Замена в том же индексе сохраняет место карты в активном отряде.
                myCards[existingIndex] = freshGurren;
                successMessage = "✅ Гуррен заменён новой картой! Развитие сброшено до 1/8.";
            } else {
                myCards.push(freshGurren);
                successMessage = "✅ Получен Гуррен! Уровень 1/8.";
            }
            break;
        }
    }

    if (cd.type !== "darkSoulsDeaths" && cd.type !== "storageCleanup") usedCodes.push(codeKey);
    if (result) result.innerHTML = successMessage;
    saveAll();
    renderAll();
    renderActiveBuffs();
    updatePlayerStats();
}
let mbLastChallengeRenderAt = 0;
function mbChallengeRewardSummary(r, stars) {
    var p = [];
    if (stars > 0) p.push("⭐ +" + stars.toLocaleString("ru-RU") + " звёзд");
    if (r.freeSpins > 0) p.push("🎰 +" + r.freeSpins + " обычных круток");
    if (r.legendaryTokens > 0) p.push("🟡 +" + r.legendaryTokens + " легендарных круток");
    if (r.powerPoints > 0) p.push("⚡ +" + r.powerPoints + " силы");
    if (r.exp > 0) p.push("✨ +" + r.exp + " опыта игрока");
    if (r.passExp > 0) p.push("🎫 +" + r.passExp.toLocaleString("ru-RU") + " опыта пасса");
    if (r.mainCardExp > 0) p.push("👑 +" + r.mainCardExp.toLocaleString("ru-RU") + " опыта главной карты");
    return p.join(" · ");
}
function mbNormalizeChallengeReward(raw, starMultiplier) {
    raw = raw && typeof raw === "object" ? raw : {};
    return {
        stars: Math.min(50000, Math.max(0, Math.floor((Number(raw.stars) || 0) * Math.max(1, Number(starMultiplier) || 1)))),
        exp: Math.min(10000, Math.max(0, Math.floor(Number(raw.exp) || 0))),
        freeSpins: Math.min(30, Math.max(0, Math.floor(Number(raw.freeSpins) || 0))),
        legendaryTokens: Math.min(3, Math.max(0, Math.floor(Number(raw.legendaryTokens) || 0))),
        powerPoints: Math.min(1000, Math.max(0, Math.floor(Number(raw.powerPoints) || 0))),
        passExp: Math.min(10000, Math.max(0, Math.floor(Number(raw.passExp) || 0))),
        mainCardExp: Math.min(10000, Math.max(0, Math.floor(Number(raw.mainCardExp) || 0)))
    };
}
function mbGrantChallengePassExp(amount) {
    var requested = Math.min(10000, Math.max(0, Math.floor(Number(amount) || 0)));
    if (!requested || typeof addPassExp !== "function") return 0;
    var doubleActive = typeof activeBuffs !== "undefined" && activeBuffs &&
        Number(activeBuffs["doubleExp"]) > Date.now();
    var baseAmount = doubleActive ? Math.floor(requested / 2) : requested;
    if (baseAmount <= 0) return 0;
    addPassExp(baseAmount);
    return doubleActive ? Math.min(requested, baseAmount * 2) : baseAmount;
}
function mbGetChallengeMainCard() {
    try {
        if (typeof getMainCard === "function") {
            var selected = getMainCard();
            if (selected) return selected;
        }
    } catch (e) {}
    if (typeof team === "undefined" || !Array.isArray(team) || !team.length ||
        typeof myCards === "undefined" || !Array.isArray(myCards)) return null;
    var teamPosition = Number.isInteger(Number(mainCardIndex)) ? Number(mainCardIndex) : 0;
    if (teamPosition < 0 || teamPosition >= team.length) teamPosition = 0;
    return myCards[team[teamPosition]] || null;
}
function mbGrantChallengeMainCardExp(amount) {
    var exp = Math.min(10000, Math.max(0, Math.floor(Number(amount) || 0)));
    var card = mbGetChallengeMainCard();
    if (!exp || !card || Math.max(1, Number(card.mastery) || 1) >= 7) return 0;
    if (typeof addCardMasteryExp === "function") addCardMasteryExp(card, exp);
    else card.masteryExp = Math.max(0, Number(card.masteryExp) || 0) + exp;
    if (typeof renderMyCards === "function") renderMyCards();
    return exp;
}
function showChallengeCompletionNotification(ch, rewardText) {
    var questName = ch && ch.name ? ch.name : "Ежедневный квест";
    var rewardDetails = rewardText ? "🎁 НАГРАДА: " + rewardText : "🎁 Награда успешно получена.";

    // Используем точный toast-шаблон разблокировки вкладки «Эволюция» после Путеводной Звезды.
    if (typeof window !== "undefined" && typeof window.MBShowGameNotification === "function") {
        window.MBShowGameNotification("🏆 КВЕСТ ВЫПОЛНЕН", questName, rewardDetails, "🏆");
        return;
    }

    // Резервный вариант на случай, если модуль уведомлений не загрузился.
    if (typeof showFloatingText === "function") {
        showFloatingText("🏆 КВЕСТ ВЫПОЛНЕН: " + questName + (rewardText ? " · 🎁 " + rewardText : ""), "#ffd66e");
    }
    if (typeof sfxUINotification === "function") {
        try { sfxUINotification(); } catch (e) {}
    }
}
function mbGrantChallengeReward(ch) {
    var raw=ch.rewards&&typeof ch.rewards==="object"?ch.rewards:{stars:Number(ch.reward)||0};
    var mult=typeof getStarMult==="function"?Math.max(1,Number(getStarMult())||1):1;
    var r=mbNormalizeChallengeReward(raw,mult);
    var paidStars=r.stars;
    if(paidStars>0){points=Math.max(0,Number(points)||0)+paidStars;maxPoints=Math.max(Number(maxPoints)||0,points);}
    freeSpins=Math.max(0,Number(freeSpins)||0)+r.freeSpins;
    legendaryGachaTokens=Math.max(0,Number(legendaryGachaTokens)||0)+r.legendaryTokens;
    if(r.powerPoints>0&&typeof window.getPowerPoints==="function"&&typeof window.setPowerPoints==="function")
        window.setPowerPoints(Math.max(0,Number(window.getPowerPoints())||0)+r.powerPoints);
    ch.rewardClaimed=true; ch.claimedAt=Date.now();
    if(r.exp>0)addExp(r.exp);
    var grantedPassExp=mbGrantChallengePassExp(r.passExp);
    var grantedMainCardExp=mbGrantChallengeMainCardExp(r.mainCardExp);
    r.passExp=grantedPassExp;
    r.mainCardExp=grantedMainCardExp;
    var summary=mbChallengeRewardSummary(r,paidStars);
    showChallengeCompletionNotification(ch,summary);
}
function mbRecordChallengeGachaCard(card) {
    if (!card) return;
    updateChallengeProgress("gachaSpins", 1);
}
function genChallenges() {
    var pool=[
        {name:"Охота на титанов",description:"Победи 40 боссов. Обычные победы не засчитываются.",icon:"👹",tier:"rare",type:"bossKills",target:40,rewards:{"stars":35000,"exp":2500,"freeSpins":15,"legendaryTokens":1,"passExp":3500,"mainCardExp":3500}},
        {name:"Покоритель арены",description:"Одержи 250 побед в обычных или АФК-боях.",icon:"⚔️",tier:"rare",type:"wins",target:250,rewards:{"stars":25000,"exp":1800,"freeSpins":10,"legendaryTokens":1,"passExp":2500,"mainCardExp":2500}},
        {name:"Звёздный капитал",description:"Заработай 300 000 звёзд за время действия контракта.",icon:"💰",tier:"epic",type:"earnPoints",target:300000,rewards:{"stars":40000,"exp":3000,"freeSpins":15,"legendaryTokens":1,"passExp":4000,"mainCardExp":4000}},
        {name:"Разрушитель миров",description:"Нанеси суммарно 15 000 000 урона в бою.",icon:"💥",tier:"epic",type:"bigDamage",target:15000000,rewards:{"stars":50000,"exp":5000,"freeSpins":20,"legendaryTokens":2,"passExp":6500,"mainCardExp":6500}},
        {name:"Новый уровень силы",description:"Подними уровень игрока ещё на 10 уровней.",icon:"📈",tier:"rare",type:"levelUp",target:10,dynamicTarget:"playerLevel",rewards:{"stars":30000,"exp":4000,"freeSpins":12,"legendaryTokens":1,"passExp":5000,"mainCardExp":5000}},
        {name:"Искусство отдыха",description:"Восемь раз полностью обнули усталость кнопкой отдыха.",icon:"🧘",tier:"rare",type:"fatigueZero",target:8,rewards:{"stars":18000,"exp":1200,"freeSpins":8,"passExp":1800,"mainCardExp":1200}},
        {name:"Коллекционер без тормозов",description:"Получи 25 новых карт любым способом.",icon:"🎴",tier:"rare",type:"collectCards",target:25,rewards:{"stars":30000,"exp":2500,"freeSpins":12,"legendaryTokens":1,"passExp":3500,"mainCardExp":3500}},
        {name:"Пальцы мультивселенной",description:"Сделай 25 000 боевых кликов.",icon:"👆",tier:"common",type:"totalClicksGoal",target:25000,rewards:{"stars":20000,"exp":1500,"freeSpins":10,"passExp":2000,"mainCardExp":1500}},
        {name:"Крутильщик",description:"Проведи 25 успешных круток любого типа.",icon:"🎰",tier:"epic",type:"gachaSpins",target:25,rewards:{"stars":30000,"exp":2500,"freeSpins":15,"legendaryTokens":1,"passExp":3500,"mainCardExp":2500}},
        {name:"Пробуждение мастерства",description:"Повышай суммарное мастерство карт на 12 уровней.",icon:"⭐",tier:"epic",type:"masteryLevels",target:12,rewards:{"stars":40000,"exp":3500,"freeSpins":15,"legendaryTokens":1,"passExp":5000,"mainCardExp":6500,"powerPoints":20}},
        {name:"За горизонтом",description:"Продвинь личный рекорд ещё на 250 волн.",icon:"🌊",tier:"legendary",type:"waveReach",target:250,dynamicTarget:"highestWave",rewards:{"stars":50000,"exp":5000,"freeSpins":20,"legendaryTokens":2,"passExp":7500,"mainCardExp":7500}},
        {name:"Охота за редкостями",description:"Получи 10 легендарных, секретных или звёздных карт.",icon:"💎",tier:"legendary",type:"rareCards",target:10,rewards:{"stars":45000,"exp":4000,"freeSpins":18,"legendaryTokens":2,"passExp":6000,"mainCardExp":6000}},
        {name:"Комбо на пределе",description:"Достигни серии из 100 боевых кликов подряд, не прерывая комбо.",icon:"⚡",tier:"epic",type:"comboPeak",target:100,rewards:{"stars":25000,"exp":2000,"freeSpins":12,"legendaryTokens":1,"passExp":3000,"mainCardExp":2500}},
        {name:"Критическая масса",description:"Нанеси 75 критических ударов по противникам.",icon:"💥",tier:"rare",type:"criticalHits",target:75,rewards:{"stars":25000,"exp":2000,"freeSpins":12,"legendaryTokens":1,"passExp":3000,"mainCardExp":2500}},
        {name:"Шестеро в деле",description:"Одержи 25 побед в обычных боях с полным отрядом из 6 карт.",icon:"🛡️",tier:"epic",type:"fullTeamWins",target:25,rewards:{"stars":35000,"exp":2800,"freeSpins":15,"legendaryTokens":1,"passExp":4000,"mainCardExp":4000}},
        {name:"Соло-рейд",description:"Победи 15 противников, оставив в активном отряде только одну карту.",icon:"🗡️",tier:"epic",type:"soloWins",target:15,rewards:{"stars":40000,"exp":3200,"freeSpins":15,"legendaryTokens":1,"passExp":4500,"mainCardExp":4500}},
        {name:"Хранитель рубежа",description:"Победи 6 боссов на контрольных волнах, кратных 50.",icon:"🏰",tier:"legendary",type:"checkpointBosses",target:6,rewards:{"stars":50000,"exp":6000,"freeSpins":25,"legendaryTokens":3,"passExp":9000,"mainCardExp":9000,"powerPoints":35}},
        {name:"Освободи хранилище",description:"Продай 20 карт. Звёздные карты не учитываются.",icon:"♻️",tier:"common",type:"cardsSold",target:20,rewards:{"stars":15000,"exp":1000,"freeSpins":8,"passExp":1500,"mainCardExp":1000}},
        {name:"Победа почти без царапин",description:"Победи 8 боссов, сохранив не менее 80% максимального HP.",icon:"💚",tier:"legendary",type:"highHpBossWins",target:8,rewards:{"stars":50000,"exp":5000,"freeSpins":22,"legendaryTokens":2,"passExp":7500,"mainCardExp":7500}},
        {name:"Мифическая коллекция",description:"Получи 10 карт мифической редкости любым способом. Засчитываются только настоящие карты, не предпросмотр.",icon:"🌌",tier:"legendary",type:"mythicCards",target:10,rewards:{"stars":50000,"exp":10000,"freeSpins":30,"legendaryTokens":3,"passExp":10000,"mainCardExp":10000,"powerPoints":50}},
        {name:"Автопилот не спит",description:"Заверши 150 успешных волн в АФК-режиме.",icon:"🤖",tier:"rare",type:"afkWinsGoal",target:150,rewards:{"stars":25000,"exp":2000,"freeSpins":12,"legendaryTokens":1,"passExp":3000,"mainCardExp":2500}},
        {name:"АФК-боссхантер",description:"Победи 12 боссов в АФК-режиме. Обычные волны не засчитываются.",icon:"🦾",tier:"epic",type:"afkBossesGoal",target:12,rewards:{"stars":45000,"exp":4000,"freeSpins":18,"legendaryTokens":2,"passExp":6000,"mainCardExp":6000}}
    ];
    var shuffled=pool.slice();
    for(var i=shuffled.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var swap=shuffled[i];shuffled[i]=shuffled[j];shuffled[j]=swap;}
    challenges=shuffled.slice(0,MB_CHALLENGE_COUNT).map(function(template,index){
        var q=Object.assign({},template);q.id=String(Date.now())+"_"+index;q.questVersion=MB_CHALLENGE_VERSION;q.completed=false;q.rewardClaimed=false;
        q.rewards=Object.assign({},template.rewards);q.progress=0;
        if(template.dynamicTarget==="playerLevel"){q.progress=Math.max(1,Number(playerLevel)||1);q.target=q.progress+template.target;}
        else if(template.dynamicTarget==="highestWave"){q.progress=Math.max(1,Number(highestWaveReached)||Number(wave)||1);q.target=q.progress+template.target;}
        return q;
    });
    lastChallengeReset=Date.now();saveAll();renderChallenges();
}
function updateChallengeProgress(type,value) {
    if(!Array.isArray(challenges)||!challenges.length||mode==="moder")return;
    var amount=Number(value)||0,changed=false,completed=[];
    challenges.forEach(function(ch){
        if(!ch||ch.completed||ch.rewardClaimed||ch.type!==type)return;
        var old=Math.max(0,Number(ch.progress)||0),target=Math.max(1,Number(ch.target)||1),next=old;
        if(type==="levelUp")next=Math.max(old,Math.max(1,Number(playerLevel)||1));
        else if(type==="waveReach"||type==="comboPeak")next=Math.max(old,amount);
        else next=old+Math.max(0,amount);
        next=Math.min(target,Math.max(0,next));
        if(next===old)return;
        ch.progress=next;changed=true;
        if(next>=target){ch.completed=true;completed.push(ch);}
    });
    if(changed&&typeof window!=="undefined")window._needSave=true;
    completed.forEach(mbGrantChallengeReward);
    if(completed.length){
        renderChallenges();saveAll(true);renderPoints();renderFreeSpins();
        if(typeof renderGachaTab==="function")renderGachaTab();
        if(typeof renderPowerPoints==="function")renderPowerPoints();
    }else if(changed&&Date.now()-mbLastChallengeRenderAt>=1000){
        mbLastChallengeRenderAt=Date.now();if(typeof renderChallenges==="function")renderChallenges();
    }
}

function getRebirthRequirementInfo() {
    if (rebirthCount < REBIRTH_REQUIREMENTS.length) {
        return { wave: REBIRTH_REQUIREMENTS[rebirthCount].wave, bossName: REBIRTH_REQUIREMENTS[rebirthCount].bossName, isBossRequirement: true };
    }
    let extra = rebirthCount - REBIRTH_REQUIREMENTS.length;
    let reqWave = 1000 + (extra + 1) * 250;
    return { wave: reqWave, bossName: "—", isBossRequirement: false };
}

function getRebirthRequirement() { return getRebirthRequirementInfo().wave; }

function canDoRebirth() {
    let info = getRebirthRequirementInfo();
    if (info.isBossRequirement) {
        return typeof defeatedBosses !== 'undefined' && Array.isArray(defeatedBosses) && defeatedBosses.includes(info.wave);
    }
    return highestWaveReached >= info.wave;
}

function doRebirth() { 
    let reqInfo = getRebirthRequirementInfo();
    if (!canDoRebirth()) { 
        if (reqInfo.isBossRequirement) {
            alert('❌ Нужно победить босса на волне ' + reqInfo.wave + ' (' + reqInfo.bossName + ')!'); 
        } else {
            alert('❌ Нужно достигнуть волны ' + reqInfo.wave + '! Ты на ' + highestWaveReached); 
        }
        return; 
    }

    // Ребирт полностью сбрасывает покупку и настройки авто-кликера.
    if (typeof window !== "undefined" && typeof window.MBAutoClickerStop === "function") {
        window.MBAutoClickerStop();
    }
    if (typeof slotData !== "undefined" && slotData) {
        slotData.autoClicker = {
            unlocked: false,
            markersHidden: false,
            bossFarmUnlocked: false,
            activePreset: "",
            points: []
        };
    }

    if (hpDecayInterval) { clearInterval(hpDecayInterval); hpDecayInterval = null; } 
    if (fireInterval) { clearInterval(fireInterval); fireInterval = null; } 
    
    mbStatsObserveCurrentState();
    rebirthStats.push({ 
        rebirth: rebirthCount, totalWins, highestWave: highestWaveReached, highestCheckpoint: highestCheckpoint,
        totalCards: myCards.length, playerLevel, world: getWorldForWave(highestWaveReached).name, totalClicks, maxPoints,
        statsVersion: 1, stats: mbStatsPublicBlock(gameStatsCurrentRebirth)
    }); 
    
    let _level7CardSave = null;
    if (typeof window !== 'undefined' && window._level7CardId) {
        let found = myCards.find(c => c && c.id === window._level7CardId);
        if (found && (found.mastery || 1) >= 7 && found._level7Carry > 0) {
            _level7CardSave = JSON.parse(JSON.stringify(found));
            _level7CardSave._level7Carry = 0;
            console.log("[REBIRTH] Level 7 карта сохранена:", _level7CardSave.name);
        }
    }

    // Уровень развития Гуррена 8/8 даёт отдельное постоянное сохранение после ребирта.
    let _gurrenLevel8CardSave = null;
    let _gurrenLevel8Card = myCards.find(c => c && c.gurrenCard === true && Number(c.gurrenUnlockedLevel || c.gurrenLevel) >= 8);
    if (_gurrenLevel8Card) {
        _gurrenLevel8CardSave = JSON.parse(JSON.stringify(_gurrenLevel8Card));
        console.log("[REBIRTH] Гуррен 8/8 сохранён:", _gurrenLevel8CardSave.name);
    }

    let _rebirthCarriedCards = [];
    if (_level7CardSave) _rebirthCarriedCards.push(_level7CardSave);
    if (_gurrenLevel8CardSave && !_rebirthCarriedCards.some(c => c && c.id === _gurrenLevel8CardSave.id)) {
        _rebirthCarriedCards.push(_gurrenLevel8CardSave);
    }

    cosmicGarouRetainedWins = 0;
    recentCosmicGarouTeam = [];
    myCards = []; 
    team = []; 
    afkTeam = []; 
    points = 100; 
    wave = 1; 
    playerHp = 100; 
    playerLevel = 1; 
    playerExp = 0;
    afkFarmUpgradeLevel = 0;
    if (typeof slotData !== "undefined" && slotData) slotData.afkFarmUpgradeLevel = 0;
    fatigue = 0; 
    activeBuffs = {}; 
    mbCharacterDropPotion = null;
    mbRarityDropPotion = null;
    deathNoteTarget = null; 
    skipUsed = false; 
    hasFireArtifact = false; 
    hasCompoundV = {}; 
    hasSukunaFingers = false; 
    sukunaTarget = null; 
    sukunaExpireTime = 0; 
    autoSellSettings = {"Обычная":false,"Редкая":false,"Сверх редкая":false,"Эпик":false,"Мифическая":false,"Легендарная":false}; 
    purchasedAutoSell = {"Обычная":false,"Редкая":false,"Сверх редкая":false,"Эпик":false,"Мифическая":false,"Легендарная":false}; 
    autoRest = {active:false,threshold:90,purchased:false};
    window.autoDuplicateSellRules = []; 
    upgrades = {damage:{level:0,baseCost:25,increment:2,name:"💪 Сила",reqLevel:1},hp:{level:0,baseCost:25,increment:5,name:"❤️ Живучесть",reqLevel:1},crit:{level:0,baseCost:8,increment:0.001,name:"⚡ Крит",reqLevel:5},fatigueResist:{level:0,baseCost:10,increment:0.001,name:"💪 Усталость",reqLevel:10}}; 
    rebirthCount++;
    mbPersistAfkFarmUpgradeBackup(0, rebirthCount);
    if (typeof slotData !== "undefined" && slotData) slotData.afkFarmUpgradeLevel = 0;
    mbResetStatsForNextRebirth(_rebirthCarriedCards);
    highestCheckpoint = 1; 
    highestWaveReached = 1;
    mainCardIndex = 0; 
    newcomerBonus = true; 
    newcomerBonusEnd = Date.now() + 600000; 
    gameCompleted = false; 
    
    activeBuffs["doubleStars"] = Date.now() + NEWCOMER_BONUS_MINUTES * 60 * 1000;
    
    defeatedBosses = []; 
    if (typeof window !== 'undefined') window.waystarDefeatedThisRun = false;
    if (typeof slotData !== 'undefined' && slotData) {
        slotData.evolutionUnlocked = false;
        slotData.waystarDefeatedThisRun = false;
        slotData.waystarOwesDebt = false;
        // Rebirth resets the evolution path completely. Prevent a stale Luffy quest
        // from locking wave 500 into the 2.0 challenge after rebirth.
        slotData.waystarLuffyQuestActive = false;
        slotData.waystarLuffyQuestCompleted = false;
        slotData.waystarMercyDecisionVersion = 1;
    }
    if (typeof window !== 'undefined') window.waystarOwesDebt = false;
    console.log("[REBIRTH] Флаг Звезды сброшен — эволюция закрыта, бой доступен");
    
    gachaDailyLimits = { common:0, rare:0, superRare:0, epic:0, mythic:0, legendary:0, secret:0, star:0 }; 
    gachaDailyMax = { common:50, rare:35, superRare:25, epic:20, mythic:15, legendary:15, secret:4, star:2 }; 
    legendaryGachaTokens = 0; 
    secretGachaTokens = 0;
    starGachaTokens = 0; 
    starGachaRewardCheckedBosses = [];
    lastGachaReset = null; 
    challenges = []; 
    lastChallengeReset = null; 
    gachaAnimationActive = false; 
    gachaAnimationData = null; 
    afkActive = false; 
    afkCurrentWave = 1; 
    shopRefreshTime = null; 
    lastFreeSpinReset = null; 
    lastSaveTime = Date.now(); 
    bossSupportUsedThisFight = false; 
    evoProgress = {wavesSaitamaGarou:0,damageGarpKuzan:0,luffyKingUnlocked:false,sgUnlocked:false,gkUnlocked:false,sevenUnlocked:false,williamUnlocked:false,oneShotCount:0}; 
    let savedStonePiece = (typeof inventory !== 'undefined' && inventory["stone_piece"]) ? inventory["stone_piece"] : 0;
    let savedJeppeQuestItems = {};
    ["jeppe_letter", "jeppe_key"].forEach(function (itemId) {
        let amount = typeof inventory !== "undefined" ? Math.max(0, Math.floor(Number(inventory[itemId]) || 0)) : 0;
        if (amount > 0) savedJeppeQuestItems[itemId] = amount;
    });
    if (typeof resetInventory === 'function') resetInventory();
    if (savedStonePiece > 0 && typeof addItem === 'function') addItem("stone_piece", savedStonePiece);
    if (typeof addItem === 'function') {
        Object.keys(savedJeppeQuestItems).forEach(function (itemId) {
            addItem(itemId, savedJeppeQuestItems[itemId]);
        });
    }
    // Ребёрт полностью очищает материалы и любое снаряжение, включая надетое.
    if (typeof window !== 'undefined' && typeof window.clearCraftingForRebirth === 'function') {
        window.clearCraftingForRebirth();
    } else {
        if (typeof window.setResourcesData === 'function') window.setResourcesData({});
        if (typeof window.setEquipmentData === 'function') window.setEquipmentData({ weapon: null, armor: null });
    }
    resetDailyRewards();
    passData = { currentTier: 1, passExp: 0, claimedTiers: [], freeStarGachaSpins: 0, freeSecretGachaSpins: 0, freeCompoundVouchers: 0, rewardSwap35_44_v1: true };
    for (let i = 0; i < 3; i++) { let c = createCard(getRandomRarity()); if (c) myCards.push(c); } 
    
    if (_level7CardSave) {
        myCards.push(_level7CardSave);
        if (typeof window !== 'undefined') window._level7CardId = _level7CardSave.id;
        console.log("[REBIRTH] Level 7 карта восстановлена, _level7Carry теперь 0");
    } else {
        if (typeof window !== 'undefined') window._level7CardId = null;
    }

    if (_gurrenLevel8CardSave && !myCards.some(c => c && c.id === _gurrenLevel8CardSave.id)) {
        myCards.push(_gurrenLevel8CardSave);
        console.log("[REBIRTH] Гуррен 8/8 возвращён в коллекцию:", _gurrenLevel8CardSave.name);
    }

    team = [0, 1, 2]; 
    normalizeMainCard();

    sfxRebirth(); 
    refreshShop(); 
    generateEnemy(); 
    saveAll(true); 
    renderAll(); 
    startMainMusic(); 
    
    let rebirthMsg = '🔄 Ребирт ' + rebirthCount + '! Множитель x' + getRebirthMult().toFixed(1) + '\n\n🧬 Вкладка «Эволюция» остаётся открытой. Путеводную Звезду на 500-й волне нужно победить заново в этом забеге.\n\n🌟 БОНУС: Звёзды x2 на ' + NEWCOMER_BONUS_MINUTES + ' минут!';
    if (_level7CardSave) {
        if (_level7CardSave.gurrenCard === true && Number(_level7CardSave.gurrenLevel) >= 8) {
            rebirthMsg += '\n\n🌀 Гуррен "' + _level7CardSave.name + '" сохранён благодаря 8 уровню развития и останется после следующих ребиртов.';
        } else {
            rebirthMsg += '\n\n⭐ Level 7 карта "' + _level7CardSave.name + '" перешла с тобой! Следующий ребирт её потеряет.';
        }
    }
    if (_gurrenLevel8CardSave && (!_level7CardSave || _gurrenLevel8CardSave.id !== _level7CardSave.id)) {
        rebirthMsg += '\n\n🌀 Гуррен "' + _gurrenLevel8CardSave.name + '" сохранён благодаря 8 уровню развития и останется после следующих ребиртов.';
    }
    alert(rebirthMsg);
}

function mbCloseGachaRevealForNavigation() {
    if (window.__mbPendingCollectionCardRevealTimer) {
        clearTimeout(window.__mbPendingCollectionCardRevealTimer);
        window.__mbPendingCollectionCardRevealTimer = null;
    }
    if (window.__mbGachaRevealOpen === true) {
        closeModal();
        window.__mbPendingCollectionTimedGachaXP = null;
    }
}

function mbInstallGachaRevealNavigationFallback() {
    if (window.__mbGachaRevealNavigationFallbackInstalled) return;
    window.__mbGachaRevealNavigationFallbackInstalled = true;

    document.addEventListener("click", function(event) {
        if (window.__mbGachaRevealOpen !== true ||
            !Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return;

        const candidates = document.querySelectorAll(".tab-btn, .sub-tab-btn, #modeToggle > span");
        let control = null;
        for (let i = 0; i < candidates.length; i++) {
            const element = candidates[i];
            if (!element || element.getClientRects().length === 0) continue;
            const rect = element.getBoundingClientRect();
            if (event.clientX >= rect.left && event.clientX <= rect.right &&
                event.clientY >= rect.top && event.clientY <= rect.bottom) {
                control = element;
                break;
            }
        }
        if (!control) return;

        // Native events that already reached the intended control must run normally.
        if (event.target === control || (event.target && control.contains(event.target))) return;

        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();

        if (control.classList.contains("tab-btn")) {
            switchTab(control.dataset.tab);
            return;
        }
        if (control.classList.contains("sub-tab-btn")) {
            let parent = control.parentElement;
            while (parent && !parent.classList.contains("tab-content")) parent = parent.parentElement;
            if (parent) switchSubTab(control.dataset.subtab, parent.id);
            return;
        }
        if (control.matches("#modeToggle > span")) {
            mbCloseGachaRevealForNavigation();
            setMode(control.dataset.mode);
        }
    }, true);
}

mbInstallGachaRevealNavigationFallback();

function switchTab(tabName) {
    mbCloseGachaRevealForNavigation();
    if (tabName === "gerTraining" && !moderUnlocked) return;
    if (typeof sfxUITab === 'function') sfxUITab(); 
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active")); 
    let btn = document.querySelector(".tab-btn[data-tab='" + tabName + "']"); 
    if (btn) btn.classList.add("active"); 
    document.querySelectorAll(".tab-content").forEach(t => t.classList.remove("active")); 
    let tab = document.getElementById(tabName + "Tab"); 
    if (tab) tab.classList.add("active"); 
    if (tabName === "collection") { renderPass(); renderDailyRewards(); if (typeof window.MBRenderCollectionTimedGachaProgress === "function") window.MBRenderCollectionTimedGachaProgress(); } 
    if (tabName === "battle") { startBattleMusic(); } 
    else if (tabName === "shop") { 
        startShopMusic(); 
        let now = Date.now(); 
        if (!shopRefreshTime || (now - shopRefreshTime) > 3600000) { refreshShop(); } else { renderShop(); } 
        if (typeof renderGachaTab === 'function') renderGachaTab(); 
        if (typeof renderInventory === 'function') renderInventory(); 
        setTimeout(hideFreeSpinsUI, 50); 
    } else { startMainMusic(); } 
    if (tabName === "other") { renderRebirthInfo(); renderRebirthStats(); renderSettings(); renderSlotsInGame(); }
    if (typeof window !== "undefined" && typeof CustomEvent === "function") {
        window.dispatchEvent(new CustomEvent("mb:tab-changed", { detail: { tab: tabName } }));
    }
}
function switchSubTab(subtabName, parentTabId) {
    mbCloseGachaRevealForNavigation();
    if (typeof sfxUITab === 'function') sfxUITab(); 
    let parent = document.getElementById(parentTabId); 
    if (!parent) return; 
    parent.querySelectorAll(".sub-tab-btn").forEach(b => b.classList.remove("active")); 
    let subBtn = parent.querySelector(".sub-tab-btn[data-subtab='" + subtabName + "']"); 
    if (subBtn) subBtn.classList.add("active"); 
    parent.querySelectorAll(".sub-tab-content").forEach(t => t.classList.remove("active")); 
    let sub = document.getElementById(subtabName + "SubTab"); 
    if (sub) sub.classList.add("active"); 
    if (subtabName === "book") renderBook(); 
    if (subtabName === "pass") { renderPass(); renderDailyRewards(); } 
    if (subtabName === "evolution") renderEvoTab(); 
    if (subtabName === "shopItems") renderShop(); 
    if (subtabName === "inventory") { if (typeof renderInventory === 'function') renderInventory(); if (typeof renderPoints === 'function') renderPoints(); } 
    if (subtabName === "gacha") renderGachaTab(); 
    if (subtabName === "daily") renderDailyRewards(); 
    if (subtabName === "bulkSell") renderBulkSell(); 
    if (subtabName === "autoRest") { renderAutoRest(); renderBulkSell(); } 
    if (subtabName === "upgrades") renderUpgrades();
    if (subtabName === "afk") { /* AFK farm controls are now back in Battle. */ } 
    if (subtabName === "challenges") renderChallenges(); 
    if (subtabName === "checkpoint") renderCheckpoints(); 
    if (subtabName === "rebirthMain") renderRebirthInfo(); 
    if (subtabName === "rebirthStats") renderRebirthStats(); 
    if (subtabName === "slots") renderSlotsInGame(); 
    if (subtabName === "settings") renderSettings();
    if (typeof window !== "undefined" && typeof CustomEvent === "function") {
        window.dispatchEvent(new CustomEvent("mb:subtab-changed", {
            detail: { subtab: subtabName, parent: parentTabId }
        }));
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
    setTimeout(hideFreeSpinsUI, 50); 
}
function renderPoints() { 
    let displayPoints = (mode === "moder" && moderUnlocked) ? "∞" : points; 
    ['pointsAmount', 'pointsAmount2', 'pointsAmount3', 'pointsAmountBulk', 'pointsAmountRest', 'pointsAmountGacha', 'pointsAmountInv'].forEach(id => { 
        let e = document.getElementById(id); 
        if (e) e.innerText = displayPoints; 
    }); 
    let ppEl = document.getElementById("powerPointsAmountUpgrade");
    if (ppEl && typeof getPowerPoints === 'function') ppEl.innerText = getPowerPoints().toLocaleString();
}
function escapeHtml(s) { return s ? s.replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m])) : ''; }
function showSlotSelectScreen() {
    let slotScreen = document.getElementById("slotSelectScreen");
    let gameScreen = document.getElementById("gameScreen");
    if (slotScreen) slotScreen.style.display = "block";
    if (gameScreen) gameScreen.style.display = "none";
    let html = '';
    for (let i = 0; i < MB_SAVE_SLOT_COUNT; i++) {
        let meta = loadSlotMeta(i);
        html += '<div class="slot-select" onclick="showNicknamePrompt(' + i + ')">' +
            '<div style="font-size:20px;font-weight:900;">' + escapeHtml(meta.nickname) + '</div>' +
            '<div style="font-size:12px;color:#aaa;">' + (meta.exists ? 'Есть сохранение' : 'Пустой слот') + '</div>' +
            '<button class="btn" data-mb-slot-delete-button="1" data-ready-label="🗑 Удалить сохранение" style="margin-top:9px;padding:5px 12px;font-size:11px;background:#a93232;" onclick="event.stopPropagation();deleteSaveSlot(' + i + ')">🗑 Удалить сохранение</button>' +
            '</div>';
    }
    let el = document.getElementById("slotList");
    if (el) el.innerHTML = html;
    mbRefreshSlotDeleteButtons();
}
function showNicknamePrompt(slot) { let meta = loadSlotMeta(slot); let nickname = prompt("Введите ник для слота " + (slot + 1) + ":", meta.nickname); if (nickname === null) return; if (nickname.trim() === "" && !meta.exists) return; if (nickname.trim() !== "") { meta.nickname = nickname.trim(); } saveSlotMeta(slot, meta); selectSlot(slot); }
function renameSlot(slot) { let meta = loadSlotMeta(slot); let nickname = prompt("Новое имя для слота " + (slot + 1) + ":", meta.nickname); if (nickname === null) return; if (nickname.trim() === "") return; meta.nickname = nickname.trim(); saveSlotMeta(slot, meta); if (slot === currentSlot) { slotData.nickname = nickname.trim(); let el = document.getElementById("nicknameDisplay"); if (el) el.innerText = nickname.trim(); } renderSlotsInGame(); }
function renderSlotsInGame() {
    let html = '<div style="display:flex;flex-direction:column;gap:10px;">';
    for (let i = 0; i < MB_SAVE_SLOT_COUNT; i++) {
        let meta = loadSlotMeta(i);
        html += '<div class="slot-select ' + (i === currentSlot ? 'active' : '') + '">' +
            '<div style="font-size:18px;font-weight:900;">' + escapeHtml(meta.nickname) + '</div>' +
            '<div style="font-size:12px;color:#aaa;">' + (meta.exists ? 'Есть сохранение' : 'Пустой слот') + (i === currentSlot ? ' ← Текущий' : '') + '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
            '<button class="btn" style="padding:4px 12px;font-size:11px;" onclick="event.stopPropagation();switchToSlot(' + i + ')">Загрузить</button>' +
            '<button class="btn" style="padding:4px 12px;font-size:11px;background:#9b59b6;" onclick="event.stopPropagation();renameSlot(' + i + ')">✏️ Имя</button>' +
            '<button class="btn" data-mb-slot-delete-button="1" data-ready-label="🗑 Удалить" style="padding:4px 12px;font-size:11px;background:#a93232;" onclick="event.stopPropagation();deleteSaveSlot(' + i + ')">🗑 Удалить</button>' +
            '</div></div>';
    }
    html += '</div>';
    let el = document.getElementById("slotsListInGame");
    if (el) el.innerHTML = html;
    mbRefreshSlotDeleteButtons();
}
async function deleteSaveSlot(slot) {
    slot = Number(slot);
    if (!Number.isInteger(slot) || slot < 0 || slot >= MB_SAVE_SLOT_COUNT) return false;
    if (mbSlotSwitchInProgress || mbSlotDeleteInProgress) {
        alert("⏳ Сейчас уже выполняется операция со слотами. Попробуй чуть позже.");
        return false;
    }
    var cooldownRemaining = mbGetSlotDeleteCooldownRemaining();
    if (cooldownRemaining > 0) {
        alert("⏳ Удаление слотов на перезарядке. Осталось " + mbFormatSlotDeleteCooldown(cooldownRemaining) + ".\n\nКД общий для всех 5 слотов.");
        return false;
    }

    var slotKey = getSlotKey(slot);
    var deleteLockKey = mbSlotDeleteLockStorageKey(slot);
    var deleteLockToken = null;
    var globalDeleteLockToken = null;
    var marker = mbReadCloudMarker(slot);
    // An empty slot is still a valid deletion target. The same operation also
    // clears any orphaned metadata, checkpoints, and recovery sidecars.

    // Joke fields are fictional and discarded immediately. Never ask for real identity,
    // a real address, an actual birth date, or real payment details.
    var jokeQuestions = [
        "🗂️ АНКЕТА УДАЛЕНИЯ\n\n1/4. Ваше супер-пупер крутое имя.",
        "📅 2/4. Дата рождения вашего главного босса.",
        "🪐 3/4. Адрес вашей базы в другом измерении.",
        "💳 4/4. Номер карты Межгалактического банка."
    ];
    for (var q = 0; q < jokeQuestions.length; q++) {
        var answer = window.prompt(jokeQuestions[q]);
        if (answer === null) {
            alert("Анкета уничтожения отменена. Слот не изменён.");
            return false;
        }
    }
    var finalWord = window.prompt(
        "🧨 ПОСЛЕДНЯЯ ПРОВЕРКА\n\nБудет удалён слот " + (slot + 1) +
        ", его локальные резервные копии и облачная копия (если она привязана к этому аккаунту).\n\n" +
        "Это действие нельзя отменить. Напиши УДАЛИТЬ заглавными буквами:"
    );
    if (finalWord !== "УДАЛИТЬ") {
        alert("Секретный код не совпал. Удаление отменено.");
        return false;
    }

    cooldownRemaining = mbGetSlotDeleteCooldownRemaining();
    if (cooldownRemaining > 0) {
        alert("⏳ Пока ты заполнял анкету, включилась перезарядка. Осталось " + mbFormatSlotDeleteCooldown(cooldownRemaining) + ".");
        return false;
    }
    if (mbGlobalSlotDeleteLockIsActive()) {
        alert("⏳ Удаление другого слота уже выполняется в соседней вкладке. Попробуй после завершения.");
        return false;
    }
    globalDeleteLockToken = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
    try {
        localStorage.setItem(MB_SLOT_DELETE_GLOBAL_LOCK_KEY, JSON.stringify({
            token: globalDeleteLockToken,
            createdAt: Date.now()
        }));
        if (!mbGlobalSlotDeleteLockMatches(globalDeleteLockToken)) {
            throw new Error("Не удалось установить общую блокировку удаления.");
        }
    } catch (globalLockError) {
        if (mbGlobalSlotDeleteLockMatches(globalDeleteLockToken)) {
            try { localStorage.removeItem(MB_SLOT_DELETE_GLOBAL_LOCK_KEY); } catch (_ignored) {}
        }
        globalDeleteLockToken = null;
        alert("Удаление не началось: " + String(globalLockError && globalLockError.message || globalLockError));
        return false;
    }

    if (mbSlotDeleteLockIsActive(slot)) {
        if (mbGlobalSlotDeleteLockMatches(globalDeleteLockToken)) {
            localStorage.removeItem(MB_SLOT_DELETE_GLOBAL_LOCK_KEY);
        }
        globalDeleteLockToken = null;
        alert("Этот слот уже удаляется в другой вкладке. Дождись завершения операции.");
        return false;
    }
    deleteLockToken = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
    try {
        localStorage.setItem(deleteLockKey, JSON.stringify({ token: deleteLockToken, createdAt: Date.now() }));
        if (!mbSlotDeleteLockMatches(slot, deleteLockToken)) throw new Error("Не удалось заблокировать слот в других вкладках.");
    } catch (lockError) {
        try { if (mbSlotDeleteLockMatches(slot, deleteLockToken)) localStorage.removeItem(deleteLockKey); } catch (_ignored) {}
        if (globalDeleteLockToken && mbGlobalSlotDeleteLockMatches(globalDeleteLockToken)) {
            try { localStorage.removeItem(MB_SLOT_DELETE_GLOBAL_LOCK_KEY); } catch (_ignored) {}
        }
        globalDeleteLockToken = null;
        alert("Удаление не началось: " + String(lockError && lockError.message || lockError));
        return false;
    }

    mbSlotDeleteInProgress = true;
    mbSlotSwitchInProgress = true;
    var wasCurrentSlot = slot === currentSlot;
    if (wasCurrentSlot) {
        if (mbPhoneSaveTimer !== null) {
            clearTimeout(mbPhoneSaveTimer);
            mbPhoneSaveTimer = null;
        }
        window._needSave = false;
    }
    var deletedCloud = false;
    try {
        var markerUserId = marker && typeof marker.userId === "string" ? marker.userId : null;
        var activeCloudUserId = mbCurrentCloudUserId();
        var slotHasStoredOnlineIdentity = localStorage.getItem("mb-multiverse-battle-auth-slot-" + slot) !== null;
        var needsCloudDelete = !!markerUserId || (wasCurrentSlot && !!activeCloudUserId);

        // A cloud marker proves which account owns the remote slot. Never delete
        // another account's cloud data through whichever account happens to be active.
        var cloudDeletionSkippedReason = null;
        if (markerUserId && (!activeCloudUserId || markerUserId !== activeCloudUserId)) {
            cloudDeletionSkippedReason = "Облачная копия принадлежит другому аккаунту. Она оставлена нетронутой; локальный слот всё равно очищен.";
            needsCloudDelete = false;
        } else if (slotHasStoredOnlineIdentity && !markerUserId &&
            (!wasCurrentSlot || !activeCloudUserId)) {
            cloudDeletionSkippedReason = "Не удалось подтвердить владельца облачной копии. Локальный слот очищен, но облако не тронуто. Для полного удаления войди в аккаунт этого слота и удали его ещё раз.";
            needsCloudDelete = false;
        }

        if (mbCloudSaveTimer) {
            clearTimeout(mbCloudSaveTimer);
            mbCloudSaveTimer = null;
        }

        if (needsCloudDelete) {
            if (!window.MBClans || typeof window.MBClans.deleteCloudSave !== "function") {
                throw new Error("Облачное удаление ещё не подключено. Локальный слот сохранён без изменений.");
            }
            var waitStarted = Date.now();
            while (mbCloudSyncBusy && Date.now() - waitStarted < 15000) {
                await new Promise(function (resolve) { window.setTimeout(resolve, 75); });
            }
            if (mbCloudSyncBusy) {
                throw new Error("Облачная синхронизация не завершилась. Ничего не удалено, попробуй ещё раз.");
            }
            await window.MBClans.deleteCloudSave(slot);
            if (typeof window.MBClans.getCloudSave === "function") {
                var cloudAfterDelete = await window.MBClans.getCloudSave(slot);
                if (cloudAfterDelete) {
                    throw new Error("Облачная копия всё ещё существует. Локальный слот не очищен.");
                }
            }
            deletedCloud = true;
        }

        // Invalidate every other tab that loaded the previous version of this slot.
        var nextSlotGeneration = mbReadSlotGeneration(slot) + 1;
        localStorage.setItem(mbSlotGenerationStorageKey(slot), String(nextSlotGeneration));
        if (mbReadSlotGeneration(slot) !== nextSlotGeneration) {
            throw new Error("Не удалось обновить версию слота. Локальные данные не очищены.");
        }

        // Remove the base save and all save-owned sidecars: metadata, checkpoints,
        // local recovery archives, and the cloud marker. Keep account login tokens.
        var keysToRemove = [];
        for (var k = 0; k < localStorage.length; k++) {
            var key = localStorage.key(k);
            if (key === slotKey || (key && key.indexOf(slotKey + "_") === 0)) {
                keysToRemove.push(key);
            }
        }
        keysToRemove.forEach(function (key) { localStorage.removeItem(key); });
        localStorage.removeItem("crafting_data_v1_slot" + slot);

        var leftoverSlotKeys = [];
        for (var verifyIndex = 0; verifyIndex < localStorage.length; verifyIndex++) {
            var verifyKey = localStorage.key(verifyIndex);
            if (verifyKey === slotKey || (verifyKey && verifyKey.indexOf(slotKey + "_") === 0)) {
                leftoverSlotKeys.push(verifyKey);
            }
        }
        if (localStorage.getItem("crafting_data_v1_slot" + slot) !== null || leftoverSlotKeys.length) {
            throw new Error("Проверка не пройдена: часть локальных данных слота осталась. Сообщение об успешном удалении не показано.");
        }

        // The global crafting fallback contains its owning slot. Remove it only
        // when it belongs to the slot being deleted.
        try {
            var fallbackRaw = localStorage.getItem("crafting_data_v1");
            if (fallbackRaw) {
                var fallbackData = JSON.parse(fallbackRaw);
                if (fallbackData && (Number(fallbackData.slot) === slot ||
                    (!Object.prototype.hasOwnProperty.call(fallbackData, "slot") && slot === 0))) {
                    localStorage.removeItem("crafting_data_v1");
                }
            }
        } catch (_fallbackError) {}

        if (Number(localStorage.getItem("cgV20_lastSlot")) === slot) {
            localStorage.removeItem("cgV20_lastSlot");
        }
        if (mbCloudRecoveryPendingSlot === slot) mbCloudRecoveryPendingSlot = null;

        // Start one shared ten-minute cooldown only after the local deletion
        // has passed verification. Empty-slot deletions count as well.
        mbSlotDeleteCooldownUntil = Date.now() + MB_SLOT_DELETE_COOLDOWN_MS;
        try {
            localStorage.setItem(MB_SLOT_DELETE_COOLDOWN_KEY, String(mbSlotDeleteCooldownUntil));
        } catch (_cooldownError) {}
        mbRefreshSlotDeleteButtons();

        if (wasCurrentSlot) {
            if (mbPhoneSaveTimer !== null) {
                clearTimeout(mbPhoneSaveTimer);
                mbPhoneSaveTimer = null;
            }
            window._needSave = false;
            mbCloudSyncReadyForUser = null;
            currentSlot = -1;
            mbLoadedSlotOwner = -1;
            mbLoadedSlotGeneration = null;
            slotData = {};
            if (afkActive && typeof stopAfk === "function") stopAfk();
            window.dispatchEvent(new CustomEvent("mb:slot-changing", {
                detail: { from: slot, to: -1, deleted: true }
            }));
            showSlotSelectScreen();
        } else {
            if (mbCurrentCloudUserId() && typeof mbScheduleCloudSave === "function") {
                mbScheduleCloudSave();
            }
            renderSlotsInGame();
            var slotScreen = document.getElementById("slotSelectScreen");
            if (slotScreen && slotScreen.style.display !== "none") showSlotSelectScreen();
        }

        alert("🗑 Слот " + (slot + 1) + " очищен." +
            (deletedCloud ? "\nЛокальные данные и облачная копия удалены." : "\nЛокальные данные и резервные копии удалены.") +
            (cloudDeletionSkippedReason ? "\n\n⚠️ " + cloudDeletionSkippedReason : "") +
            "\n\nСледующее удаление будет доступно через 10 минут.");
        return true;
    } catch (error) {
        var message = String(error && (error.message || error.error_description) || error);
        if (typeof mbCloudStatus === "function") {
            mbCloudStatus("Удаление слота отменено: " + message, "warning");
        }
        alert("Удаление не выполнено.\n\n" + message + "\n\nЛокальное сохранение оставлено без изменений.");
        return false;
    } finally {
        mbSlotDeleteInProgress = false;
        mbSlotSwitchInProgress = false;
        if (deleteLockToken && mbSlotDeleteLockMatches(slot, deleteLockToken)) {
            try { localStorage.removeItem(deleteLockKey); } catch (_error) {}
        }
        if (globalDeleteLockToken && mbGlobalSlotDeleteLockMatches(globalDeleteLockToken)) {
            try { localStorage.removeItem(MB_SLOT_DELETE_GLOBAL_LOCK_KEY); } catch (_error) {}
        }
        if (currentSlot >= 0) renderSlotsInGame();
        mbRefreshSlotDeleteButtons();
    }
}

async function switchToSlot(slot) {
    slot = Number(slot);
    if (!Number.isInteger(slot) || slot < 0 || slot >= MB_SAVE_SLOT_COUNT || slot === currentSlot) return false;
    if (mbSlotSwitchInProgress) {
        if (typeof showFloatingText === "function") showFloatingText("⏳ Переключение слота уже выполняется.", "#f5af19");
        return false;
    }

    mbSlotSwitchInProgress = true;
    var previousSlot = currentSlot;
    var previousLoadedSlotOwner = mbLoadedSlotOwner;
    var previousLoadedSlotGeneration = mbLoadedSlotGeneration;
    var previousCloudRecoveryPendingSlot = mbCloudRecoveryPendingSlot;
    var previousSlotState = null;
    try {
        if (mbLoadedSlotOwner !== previousSlot) {
            mbCloudStatus('Переключение отменено: текущий слот ещё не загружен полностью. Повтори попытку.', 'warning');
            return false;
        }

        // Do not leave a delayed phone-mode save that could fire after the slot changes.
        if (window.MBIsPhoneGraphicsMode && window.MBIsPhoneGraphicsMode() &&
            typeof window.MBFlushPendingPhoneSaveNow === "function") {
            window.MBFlushPendingPhoneSaveNow(true);
        } else {
            saveAll(true);
        }
        try { previousSlotState = JSON.parse(JSON.stringify(slotData || {})); }
        catch (_snapshotError) { previousSlotState = null; }

        var outgoingUserId = mbCurrentCloudUserId();
        if (outgoingUserId) {
            var waitStartedAt = Date.now();
            while (mbCloudSyncBusy && currentSlot === previousSlot && Date.now() - waitStartedAt < 15000) {
                await new Promise(function (resolve) { window.setTimeout(resolve, 75); });
            }
            if (mbCloudSyncBusy || currentSlot !== previousSlot) {
                mbCloudStatus('Облачная синхронизация ещё выполняется. Повтори переключение через несколько секунд.', 'warning');
                return false;
            }
            await mbSyncCloudSave('auto');
            if (currentSlot !== previousSlot) return false;
            if (mbCloudReloadPending) return false;

            var flushStartedAt = Date.now();
            while (mbCloudSyncBusy && currentSlot === previousSlot && Date.now() - flushStartedAt < 15000) {
                await new Promise(function (resolve) { window.setTimeout(resolve, 75); });
            }
            if (mbCloudSyncBusy || currentSlot !== previousSlot || mbCloudReloadPending) {
                mbCloudStatus('Сначала дождись завершения облачной синхронизации, затем переключай слот.', 'warning');
                return false;
            }
        }

        if (currentSlot !== previousSlot || mbLoadedSlotOwner !== previousSlot) return false;
        if (mbCloudSaveTimer) { clearTimeout(mbCloudSaveTimer); mbCloudSaveTimer = null; }
        mbCloudSyncReadyForUser = null;
        window.dispatchEvent(new CustomEvent('mb:slot-changing', { detail: { from: previousSlot, to: slot } }));
        currentSlot = slot;
        mbCaptureLoadedSlotGeneration(slot);

        let saved = loadGameFromSlot(slot);
        let meta = loadSlotMeta(slot);
        let needsRecovery = !saved && mbSlotNeedsCloudRecovery(slot, meta);
        if (needsRecovery) {
            mbCloudRecoveryPendingSlot = slot;
            initNewGame();
            slotData.nickname = meta.nickname || ('Слот ' + (slot + 1));
            window.setTimeout(function () {
                if (currentSlot !== slot) return;
                mbCloudStatus('Сохранение слота ' + (slot + 1) + ' отсутствует локально. Автосохранение заблокировано до восстановления.', 'warning');
                window.alert('В слоте ' + (slot + 1) + ' не найдено исходное сохранение. Я не буду заменять его новой игрой. Войди в привязанный аккаунт во вкладке «Онлайн», чтобы восстановить облачный прогресс.');
            }, 50);
        } else {
            mbCloudRecoveryPendingSlot = null;
            if (saved) loadGameData(saved);
            else { initNewGame(); slotData.nickname = meta.nickname; }
            slotData.nickname = slotData.nickname || meta.nickname;
        }

        mbLoadedSlotOwner = slot;
        if (!needsRecovery) saveGameToSlot(slot);
        finishSlotLoad(slot);
        renderSlotsInGame();
        return true;
    } catch (error) {
        console.error("[MB slot] Не удалось переключить слот:", error && error.message ? error.message : error);
        if (currentSlot !== previousSlot) {
            var failedTargetSlot = currentSlot;
            window.dispatchEvent(new CustomEvent("mb:slot-changing", {
                detail: { from: failedTargetSlot, to: previousSlot, rollback: true }
            }));
            currentSlot = previousSlot;
            mbLoadedSlotOwner = previousLoadedSlotOwner;
            mbLoadedSlotGeneration = previousLoadedSlotGeneration;
            mbCloudRecoveryPendingSlot = previousCloudRecoveryPendingSlot;
            if (previousSlot >= 0 && previousSlotState) {
                try {
                    loadGameData(previousSlotState);
                    if (typeof window.loadCraftingFromLocalStorage === "function") {
                        window.loadCraftingFromLocalStorage();
                    }
                } catch (restoreError) {
                    console.error("[MB slot] Не удалось восстановить исходное состояние:", restoreError);
                    currentSlot = -1;
                    mbLoadedSlotOwner = -1;
                    mbLoadedSlotGeneration = null;
                    slotData = {};
                    showSlotSelectScreen();
                    mbCloudStatus("Переключение отменено. Исходный слот нужно открыть заново.", 'error');
                    return false;
                }
                finishSlotLoad(previousSlot);
            } else {
                currentSlot = -1;
                mbLoadedSlotOwner = -1;
                mbLoadedSlotGeneration = null;
                slotData = {};
                showSlotSelectScreen();
            }
        }
        mbCloudStatus('Не удалось переключить слот. Исходное сохранение восстановлено.', 'error');
        return false;
    } finally {
        mbSlotSwitchInProgress = false;
        renderSlotsInGame();
    }
}
window.MBSetModeratorAccessFromServer = function (allowed) {
    moderUnlocked = allowed === true;
    if (!moderUnlocked && mode === "moder") mode = "normal";
    var moderatorToggle = document.querySelector('.toggle span[data-mode="moder"]');
    if (moderatorToggle) moderatorToggle.style.display = moderUnlocked ? '' : 'none';
    var gerTrainingTabButton = document.querySelector('.tab-btn[data-tab="gerTraining"]');
    if (gerTrainingTabButton) gerTrainingTabButton.style.display = moderUnlocked ? '' : 'none';
    document.querySelectorAll(".toggle span").forEach(function (item) {
        item.classList.toggle("active", item.dataset.mode === mode);
    });
    renderModerControls();
    renderPoints();
    updateClaimTimer();
    if (typeof window.MBGERTrainingArenaAccessChanged === "function") {
        try { window.MBGERTrainingArenaAccessChanged(moderUnlocked); } catch (_error) {}
    }
    if (!moderUnlocked) {
        var gerTrainingPanel = document.getElementById("gerTrainingTab");
        if (gerTrainingPanel && gerTrainingPanel.classList.contains("active")) switchTab("collection");
    }
    return moderUnlocked;
};
window.MBHasModeratorAccess = function () { return moderUnlocked === true; };
function setMode(m) {
    if (m === "moder" && !moderUnlocked) return;
    mode = m;
    saveAll();
    updateClaimTimer();
    renderModerControls();
    renderPoints();
    document.querySelectorAll(".toggle span").forEach(s => s.classList.toggle("active", s.dataset.mode === m));
}

function mbNewOnlineCardUid() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
        var r = Math.random() * 16 | 0;
        var v = c === "x" ? r : (r & 3 | 8);
        return v.toString(16);
    });
}

window.MBGameCards = {
    getDiscoveredCardNames: function () {
        if (typeof currentSlot === 'undefined' || currentSlot < 0) return [];
        var names = new Set();
        if (typeof discoveredCards !== 'undefined' && Array.isArray(discoveredCards)) {
            discoveredCards.forEach(function (name) { if (typeof name === 'string' && name.trim()) names.add(name); });
        }
        if (Array.isArray(myCards)) {
            myCards.forEach(function (card) { if (card && typeof card.name === 'string' && card.name.trim()) names.add(card.name); });
        }
        return Array.from(names);
    },
    getCardsForClanExchange: function () {
        if (typeof currentSlot === "undefined" || currentSlot < 0 || !Array.isArray(myCards)) return null;
        var changed = false;
        myCards.forEach(function (card) {
            if (!card || typeof card !== "object") return;
            if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(card._mbCardUid || ""))) {
                card._mbCardUid = mbNewOnlineCardUid();
                changed = true;
            }
        });
        if (changed) saveAll();
        try { return JSON.parse(JSON.stringify(myCards)); }
        catch (_error) { return null; }
    },
    removeTransferredCard: function (uid) {
        if (typeof currentSlot === "undefined" || currentSlot < 0 || !Array.isArray(myCards)) return false;
        var index = myCards.findIndex(function (card) { return card && card._mbCardUid === uid; });
        if (index < 0) return false;
        var removed = myCards[index];
        if (window._level7CardId && removed.id === window._level7CardId) window._level7CardId = null;
        removeCard(index);
        return true;
    },
    addReceivedClanCards: function (gifts) {
        if (typeof currentSlot === "undefined" || currentSlot < 0 || !Array.isArray(myCards)) {
            return { ready: false, added: 0, cardUids: [] };
        }
        var result = { ready: true, added: 0, cardUids: [] };
        (Array.isArray(gifts) ? gifts : []).forEach(function (gift) {
            if (!gift || !gift.card_uid || !gift.card_data || typeof gift.card_data !== "object") return;
            var uid = String(gift.card_uid);
            var existing = myCards.find(function (card) { return card && card._mbCardUid === uid; });
            if (existing) {
                result.cardUids.push(uid);
                return;
            }
            var incoming;
            try { incoming = JSON.parse(JSON.stringify(gift.card_data)); }
            catch (_error) { return; }
            incoming._mbCardUid = uid;
            incoming.id = Date.now() + Math.random() * 10000;
            if (mbIsGurrenCard(incoming) && mbHasGurrenCard()) {
                result.cardUids.push(uid);
                return;
            }
            incoming.mastery = Math.max(1, Math.min(7, Math.floor(Number(incoming.mastery) || 1)));
            incoming.masteryExp = Math.max(0, Math.floor(Number(incoming.masteryExp) || 0));
            if (incoming.mastery >= 7) {
                var alreadyLevel7 = myCards.some(function (card) { return card && Number(card.mastery || 1) >= 7; });
                if (alreadyLevel7) return;
                incoming._level7 = true;
                if (typeof incoming._level7Carry === "undefined") incoming._level7Carry = 1;
                window._level7CardId = incoming.id;
            }
            myCards.push(incoming);
            if (typeof discoveredCards !== "undefined" && Array.isArray(discoveredCards) && !discoveredCards.includes(incoming.name)) discoveredCards.push(incoming.name);
            if (typeof totalCardsObtained !== "undefined") totalCardsObtained++;
            result.added++;
            result.cardUids.push(uid);
        });
        if (result.added > 0) {
            saveAll();
            if (typeof renderAll === "function") renderAll();
            if (typeof renderMyCards === "function") renderMyCards();
            if (typeof updatePlayerStats === "function") updatePlayerStats();
            if (typeof renderBook === "function") renderBook();
        }
        return result;
    }
};

function mbInstallMainNavigationHandlers() {
    if (window.__mbMainNavigationHandlersInstalled) return;
    window.__mbMainNavigationHandlersInstalled = true;

    // Delegate navigation from document so a failure elsewhere in startup
    // cannot leave the main tabs and mode switch without handlers.
    document.addEventListener("click", function(event) {
        var target = event.target;
        if (!(target instanceof Element)) target = target && target.parentElement;
        if (!target) return;

        var tabButton = target.closest(".tab-btn");
        if (tabButton) {
            if (tabButton.disabled) return;
            event.preventDefault();
            switchTab(tabButton.dataset.tab);
            return;
        }

        var subTabButton = target.closest(".sub-tab-btn");
        if (subTabButton) {
            var parent = subTabButton.parentElement;
            while (parent && !parent.classList.contains("tab-content")) {
                parent = parent.parentElement;
            }
            if (!parent || subTabButton.disabled) return;
            event.preventDefault();
            switchSubTab(subTabButton.dataset.subtab, parent.id);
            return;
        }

        var modeButton = target.closest("#modeToggle > span");
        if (modeButton) {
            event.preventDefault();
            mbCloseGachaRevealForNavigation();
            setMode(modeButton.dataset.mode);
        }
    }, true);
}

// Install independently of the large game-startup callback below.
// An unrelated startup error must not disable navigation controls.
document.addEventListener("DOMContentLoaded", mbInstallMainNavigationHandlers, { once: true });

document.addEventListener("DOMContentLoaded", function () {
    if (window.__mbEssentialHudTicker) return;
    window.__mbEssentialHudTicker = window.setInterval(function () {
        if (typeof currentSlot === "undefined" || currentSlot < 0 || window.__mbMainPeriodicTicker === true) return;
        try {
            if (typeof updateClaimTimer === "function") updateClaimTimer();
        } catch (error) {
            console.error("[MB HUD] Не удалось обновить таймер получения карты:", error);
        }
        try {
            if (typeof updatePlayerStats === "function") updatePlayerStats();
        } catch (error) {
            console.error("[MB HUD] Не удалось обновить характеристики игрока:", error);
            mbShowSafePlayerStatsFallback();
        }
    }, 1000);
}, { once: true });

document.addEventListener("DOMContentLoaded", function () {
    // Keep every visible slot-delete button in sync with the shared cooldown.
    mbRefreshSlotDeleteButtons();
    window.setInterval(mbRefreshSlotDeleteButtons, 1000);

    // Реванш с Живым Камнем Прайм после победы: основной прогресс сохранения не сбрасывается.
    (function installLivingStonePrimeRematch() {
        var oldAntiSpiralRematch = document.getElementById("antiSpiralRematchBtn");
        if (oldAntiSpiralRematch) oldAntiSpiralRematch.remove();

        let rematch = document.getElementById("livingStonePrimeRematchBtn");
        if (!rematch) {
            rematch = document.createElement("button");
            rematch.id = "livingStonePrimeRematchBtn";
            rematch.type = "button";
            rematch.textContent = "🪨 РЕВАНШ: ЖИВОЙ КАМЕНЬ ПРАЙМ";
            rematch.style.cssText = "position:fixed;z-index:99999;right:16px;bottom:18px;padding:12px 16px;border:1px solid #ff795b;border-radius:12px;background:linear-gradient(135deg,#28120e,#6b2117);color:#fff;font-weight:900;letter-spacing:.3px;box-shadow:0 0 22px #ff684b66;cursor:pointer;display:none";
            rematch.addEventListener("click", function () {
                if (!Array.isArray(defeatedBosses)) defeatedBosses = [];
                defeatedBosses = defeatedBosses.filter(function (bossWave) { return Number(bossWave) !== 2000; });
                wave = 2000;
                playerHp = window.playerMaxHp || 100;
                clicksSinceLastCounter = 0;
                resurrectedThisFight = false;
                currentEnemy = null;
                generateEnemy();
                saveAll();
                if (typeof renderAll === "function") renderAll();
                if (typeof updatePlayerStats === "function") updatePlayerStats();
                if (typeof renderCheckpoints === "function") renderCheckpoints();
                rematch.style.display = "none";
                if (typeof showFloatingText === "function") showFloatingText("🪨 ЖИВОЙ КАМЕНЬ ПРАЙМ ВЕРНУЛСЯ!", "#ff946b");
            });
            document.body.appendChild(rematch);
        }
        function syncRematchVisibility() {
            rematch.style.display = Array.isArray(defeatedBosses) && defeatedBosses.some(function (bossWave) {
                return Number(bossWave) === 2000;
            }) ? "block" : "none";
        }
        syncRematchVisibility();
        setInterval(syncRematchVisibility, 1000);
    })();
    let lastSlot = parseInt(localStorage.getItem("cgV20_lastSlot") || "-1");
    if (lastSlot >= 0 && lastSlot < MB_SAVE_SLOT_COUNT && loadSlotMeta(lastSlot).exists) {
        currentSlot = lastSlot;
        mbCaptureLoadedSlotGeneration(lastSlot);
        let saved = loadGameFromSlot(lastSlot);
        let meta = loadSlotMeta(lastSlot);
        let needsRecovery = !saved && mbSlotNeedsCloudRecovery(lastSlot, meta);
        if (needsRecovery) {
            mbCloudRecoveryPendingSlot = lastSlot;
            initNewGame();
            slotData.nickname = meta.nickname || ('Слот ' + (lastSlot + 1));
            window.setTimeout(function () {
                mbCloudStatus('Сохранение слота ' + (lastSlot + 1) + ' отсутствует локально. Автосохранение заблокировано до восстановления.', 'warning');
                window.alert('В слоте ' + (lastSlot + 1) + ' не найдено исходное сохранение. Я не буду заменять его новой игрой. Войди в привязанный аккаунт во вкладке «Онлайн», чтобы восстановить облачный прогресс.');
            }, 50);
        } else {
            mbCloudRecoveryPendingSlot = null;
            if (saved) loadGameData(saved);
            else { initNewGame(); slotData.nickname = meta.nickname; }
            slotData.nickname = slotData.nickname || meta.nickname;
            mbLoadedSlotOwner = lastSlot;
            saveGameToSlot(lastSlot);
        }
        if (needsRecovery) mbLoadedSlotOwner = lastSlot;
        finishSlotLoad(lastSlot);
        checkFreeSpinReset();
        checkGachaReset();
        updateClaimTimer();
    } else { showSlotSelectScreen(); }
    let clickArea = document.getElementById("clickArea");
    if (clickArea) clickArea.addEventListener("click", function() {
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
        if (typeof window.MBHandleDioDiaryBattleButtonClick === "function" &&
            window.MBHandleDioDiaryBattleButtonClick()) return;
        handleClick();
    });
    let clearTeamBtn = document.getElementById("clearTeamBtn"); if (clearTeamBtn) clearTeamBtn.addEventListener("click", function () { team = []; mainCardIndex = -1; normalizeMainCard(); saveAll(); renderAll(); updatePlayerStats(); });
    let clearAfkTeamBtn = document.getElementById("clearAfkTeamBtn"); if (clearAfkTeamBtn) clearAfkTeamBtn.addEventListener("click", function () { afkTeam = []; saveAll(); renderAll(); });
    let useFreeSpinBtn = document.getElementById("useFreeSpinBtn"); if (useFreeSpinBtn) useFreeSpinBtn.addEventListener("click", useFreeSpin);
    let buySpinBtn = document.getElementById("buySpinBtn"); if (buySpinBtn) buySpinBtn.addEventListener("click", buySpin);
    let claimCardBtn = document.getElementById("claimCardBtn"); if (claimCardBtn) claimCardBtn.onclick = claimCardByTimer;
    let restBtn = document.getElementById("restBtn"); if (restBtn) restBtn.addEventListener("click", rest);
    let toggleAfkBtn = document.getElementById("toggleAfkBtn"); if (toggleAfkBtn) toggleAfkBtn.addEventListener("click", function () { afkActive ? stopAfk() : startAfk(); });
    let submitCodeBtn = document.getElementById("submitCodeBtn"); if (submitCodeBtn) submitCodeBtn.addEventListener("click", submitCode);
    let doRebirthBtn = document.getElementById("doRebirthBtn"); if (doRebirthBtn) doRebirthBtn.addEventListener("click", doRebirth);
    let goWaveBtn = document.getElementById("goWaveBtn"); if (goWaveBtn) goWaveBtn.addEventListener("click", goToWave);
    let moderEl = document.querySelector('.toggle span[data-mode="moder"]'); if (moderEl && !moderUnlocked) moderEl.style.display = "none";
    setTimeout(hideFreeSpinsUI, 100);
    window.__mbMainPeriodicTicker = true;
    setInterval(function () { 
        if (currentSlot >= 0) {
            // The countdown must never be blocked by a failed stat or status calculation.
            try { updateClaimTimer(); } catch (timerError) { console.error("[MB HUD] Timer update:", timerError); }
            try { updatePlayerStats(); } catch (statsError) {
                console.error("[MB HUD] Player stats update:", statsError);
                mbShowSafePlayerStatsFallback();
            }
            try { if (typeof updateStatusDisplay === "function") updateStatusDisplay(); }
            catch (statusError) { console.error("[MB HUD] Status display update:", statusError); }
            if (typeof tickHunger === 'function') tickHunger(1);
            if (typeof tickPoison === 'function') tickPoison(1); 
            checkFreeSpinReset(); 
            checkGachaReset(); 
            if (!challenges.length || !challenges.every(function (challenge) { return challenge && challenge.questVersion === MB_CHALLENGE_VERSION; }) ||
        Date.now() - (lastChallengeReset || 0) >= MB_CHALLENGE_INTERVAL_MS) genChallenges(); 
            // Routine full-slot saves are throttled and deferred to browser idle time.
            // Critical actions still call saveAll() directly and remain immediate.
            if (window._needSave &&
                !mbIsBossCombatActiveForAutosave() &&
                Date.now() - mbLastDirtyAutosaveAt >= MB_DIRTY_AUTOSAVE_INTERVAL_MS) {
                mbLastDirtyAutosaveAt = Date.now();
                mbScheduleDirtyAutosave();
            }
            hideFreeSpinsUI();
            if (document.getElementById("inventorySubTab") && document.getElementById("inventorySubTab").classList.contains("active")) {
                if (typeof renderInventory === 'function') renderInventory();
            }
            let hpEl = document.getElementById("playerHp");
            if (hpEl) hpEl.innerText = Math.floor(playerHp);
        } 
    }, 1000);
});


// Session analytics API. Stages are grouped into 50-wave progression bands.
window.MBGetAnalyticsSnapshot = function () {
    try {
        var currentWave = Math.max(1, Math.min(1000000000, Math.floor(Number(typeof wave !== "undefined" ? wave : 1) || 1)));
        var startWave = currentWave < 50 ? 1 : 50 + Math.floor((currentWave - 50) / 50) * 50;
        var endWave = currentWave < 50 ? 49 : startWave + 49;
        var rebirths = Math.max(0, Math.min(1000000, Math.floor(Number(typeof rebirthCount !== "undefined" ? rebirthCount : 0) || 0)));
        function labelNumber(number) {
            try { return number.toLocaleString("ru-RU"); } catch (_error) { return String(number); }
        }
        return {
            stage_key: "waves_" + startWave + "_" + endWave,
            stage_label: "Волны " + labelNumber(startWave) + "–" + labelNumber(endWave),
            wave: currentWave,
            rebirth: rebirths
        };
    } catch (_error) {
        return { stage_key: "waves_1_49", stage_label: "Волны 1–49", wave: 1, rebirth: 0 };
    }
};
