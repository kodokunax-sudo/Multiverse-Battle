// ========== СУПЕР-СПОСОБНОСТИ v20.0 ==========
// ★ ПОЛНАЯ ПОДДЕРЖКА УНИКАЛЬНЫХ БОССОВ ★
// Работает на: арене Undertale, Живом Камне, Путеводной Звезде, Роджере vs Белоусе
// ★ v20.0 — ДОБАВЛЕН БЕЛОУС:
//   - СУПЕР: "ГУРА-ГУРА: КОНЕЦ МИРА" — заморозка атак + урон 15% + цунами
//   - ПАССИВКА: 10% поглощение урона + 2% HP/5сек (при 4★+)
//   - Экспорт applyWhitebeardPassiveReduction для боссов

// ============================================================
// ★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★
// ★★★         ⚙️  НАСТРОЙКИ ЗАРЯДОВ SUPER — МЕНЯЙ ЗДЕСЬ!                ★★★
// ★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★
// ============================================================

const SUPER_DEFAULT_CHARGES = 3;

const SUPER_CHARGES_PER_BOSS = {
    'stone':      3,
    'stoneSuper': 3,
    'waystar':    3,
    'rwb':        5,
    'antispiral': 5,
    'kaido':      3,
};

const SUPER_CHARGES_PER_HERO = {
    "Сайтама":                  5,
    "Космический Гароу":        5,
    "Луффи: Ника, Бог Солнца":  3,
    "Борос":                    4,
    "Бог Усопп":                3,
    "Зено":                     1,
    "Анти-спираль":             3,
    "Антиспиральщик":             3,
    "Молодой Гарп":             3,
    "Им (Правитель)":           3,
    "Космический Дэнди":        10,
    "Кайдо":                    2,
    "Император Марк":           -1,
    "Деку (100%)":              4,
    "Всемогущий (прайм)":       1,
};

// Moderator player bullets deal a fixed 5% of the target boss's maximum HP.
window.MBIsModeratorModeActive = function() {
    try {
        return !window.__mbBossTestMode &&
            typeof mode !== "undefined" && mode === "moder" &&
            typeof moderUnlocked !== "undefined" && moderUnlocked === true;
    } catch (e) { return false; }
};
window.MBGetModeratorBulletDamage = function(maxHp) {
    if (!window.MBIsModeratorModeActive()) return null;
    var hp = Number(maxHp);
    if (!isFinite(hp) || hp <= 0) return null;
    return Math.max(1, Math.ceil(hp * 0.05));
};

const SUPER_CHARGES_HERO_PER_BOSS = {
    // 'stone': { "Сайтама": 5, "Зено": 2 },
    // 'waystar': { "Сайтама": 2 },
    // 'rwb': { "Кайдо": 3 },
};

// ============================================================
// КОНЕЦ НАСТРОЕК
// ============================================================

var DEKU_EARTH_SHATTER_MAX_USES = 3;
var DEKU_DASH_SMASH_MAX_USES = 5;

let _superState = {
    fists: [], rings: [],
    dekusActive: false, dekusOriginalSpeed: 1.2, dekusDmgMult: 1, dekusParticles: false,
    dekuEarthShatterReady: false, dekuDashSmashReady: false,
    dekuEarthShatterCooldown: 0, dekuDashSmashCooldown: 0,
    dekuEarthShatterUsesRemaining: DEKU_EARTH_SHATTER_MAX_USES,
    dekuDashSmashUsesRemaining: DEKU_DASH_SMASH_MAX_USES,
    dekuSmashActive: false, dekuSmashBlackoutTimer: 0, dekuSmashSequenceTimer: 0, dekuFists: [],
    originalHeartSpeed: 1.2, originalGlobalSpeedMod: 1.0,
    borosHeal: null, borosParticles: false,
    usoppInvuln: false, usoppStunTimer: 0,
    nikaActive: false, nikaHitboxOriginal: 4, nikaSizeOriginal: 14, nikaDmgMult: 1, nikaSpeedBonus: 1,
    positionHistory: [], garouLastHistorySample: 0, garouMarker: null, garouInvulnTimer: 0, garouTimeStop: false,
    garpChargeTimer: 0, garpImpactActive: false, garpImpactRadius: 0, garpImpactX: 0, garpImpactY: 0,
    garpHakiActive: false, garpHakiTimer: 0,
    imAuraActive: false, imSpeedPenalty: false,
    antispiralActive: false, antispiralOrigHitbox: 4, antispiralOrigSize: 14, antispiralOrigSpeed: 1.2, antispiralShrinkAttacks: false,
    antispiralFrozen: false,
    dandyLightnings: false, dandyInvuln: false, dandyDmgBuff: null, dandyShield: null, dandyVulnerable: null, dandyDoubleTargets: false, dandyRoulette: null,
    dandyDarkness: 0, dandyAura: 0, dandyLava: 0, dandyAutoRevive: false,
    kaidoDrinking: false, kaidoBuffActive: false, kaidoDmgReduction: false, kaidoDmgBonus: 1, kaidoSpeedBonus: 1, invertControls: false, kaidoScream: false,
    markResurrectCharges: 2,
    markBuffActive: false, markBuffTimer: 0, markDmgReduction: 1, markDmgBonus: 1, markSpeedBonus: 1,
    markWingsActive: false, markWingAnimTime: 0,
    karsAdaptationInitialized: false,
    karsAdaptationLastDamageAt: 0,
    karsAdaptationStreakStartAt: 0,
    karsAdaptationActive: false,
    karsDamageBonusActive: false,
    karsRegenNextAt: 0,
    karsSpeedApplied: false,
    karsSpeedBossType: null,
    karsAdaptationBossType: null,
    allmightPermaSlow: false, allmightDmgMult: 1, allmightBuffTimer: 0, allmightOrigSize: 14, allmightOrigHitbox: 4, allmightShockwave: 0,
    allmightDebuffActive: false, allmightDebuffTimer: 0, allmightDebuffDmgMult: 1,
    allmightHurricane: false, allmightHurricaneTimer: 0, allmightHurricaneAngle: 0,
    screenShakeAmount: 0, screenFlashWhite: 0,
    zenoEraseUntil: 0, zenoEraseBossType: null,
    realityCracks: [], comicTexts: [], earthCracks: [],
    dekuDash: null, dekuExplosions: [], dekuSmashStartedAt: 0,
    // ★ БЕЛОУС ★
    whitebeardCharging: false,
    whitebeardChargeTimer: 0,
    whitebeardX: 0,
    whitebeardY: 0,
    whitebeardTimeStop: false,
    whitebeardTsunami: false,
    whitebeardTsunamiY: 0,
    whitebeardTsunamiTimer: 0,
    // ★ БЕЛОУС: две отдельные аренные активки (УДАР -> ЦУНАМИ)
    whitebeardSkillCooldown: 0,
    whitebeardSkillWindow: 0,
    whitebeardSkillMode: "strike",
    whitebeardTsunamiUsed: false,
    whitebeardTsunamiPending: 0,
    whitebeardSkillTsunamiActive: false,
    whitebeardSkillTsunamiY: 540,
    whitebeardSkillTsunamiHitId: 0,

    // ★★★ DIO OVER HEAVEN ★★★
    dioEnergy: 0,
    dioEnergyLastBossHp: null,
    dioEnergyBossType: null,
    dioTimeStop: 0,
    dioTimeStopStartedAt: 0,
    dioTeleportStop: 0,
    dioHistory: [],
    dioAggroTimer: 0,
    dioStandFlash: 0,
    dioStandX: 0,
    dioStandY: 0,
    dioStandTarget: null,
    dioSkillCooldowns: { timeStop: 0, heal: 0, teleport: 0, aggro: 0, muda: 0 },
    dioKnives: [], dioPendingBossDamage: [], dioMudaActive: false, dioMudaMode: null,
    dioMudaStartedAt: 0, dioMudaTargetType: null, dioMudaTargetId: null, dioMudaHitIndex: 0,
    dioMudaTotalDamage: 0, dioMudaStandX: null, dioMudaStandY: null, dioMudaLastHitAt: 0,
    dioMudaImpactX: 0, dioMudaImpactY: 0, dioStandAttackUntil: 0,
    dioStandAttackSourceX: 0, dioStandAttackSourceY: 0, dioStandAttackX: 0, dioStandAttackY: 0,
    gurrenTransformed: false, gurrenActiveLevel: 0, gurrenContextType: null,
    gurrenOriginalSize: null, gurrenOriginalHitbox: null, gurrenOriginalSpeed: null,
    gurrenForm2YShift: 0,
    gurrenBurrowUntil: 0, gurrenStoneUntil: 0, gurrenStoneCharges: 0, gurrenDrillReadyAt: 0,
    gurrenDrill: null, gurrenTrailStones: [], gurrenDigParticles: [], gurrenInputKeys: {}, gurrenInputBound: false,
    gurrenAutoDrills: [], gurrenAutoDrillReadyAt: 0,
    gurrenDrillCharge: null, gurrenThrownDrill: null, gurrenDrillVisual: null, gurrenDrillImpact: null, gurrenDrillJet: null, gurrenThrowReadyAt: 0,
    gurrenArkShip: null, gurrenArkShots: [], gurrenArkReadyAt: 0, gurrenArkPilotMode: false,
    johnnyTuskProjectile: null, johnnyTuskMark: null, johnnyTuskAim: null, johnnyTuskCooldownUntil: 0,
    johnnyTuskEscape: null, johnnyTuskEscapeCooldownUntil: 0,
    johnnyTuskChargeBossId: null,
    johnnyTuskNailUsesRemaining: 2,
    johnnyTuskEscapeUsesRemaining: 3
};

window.MBGurrenGetRiderPosition = function(contextType) {
    var jet = _superState && _superState.gurrenDrillJet;
    if (!jet || jet.contextType !== contextType) return null;
    if (!_superState.gurrenThrownDrill && !_superState.gurrenDrillImpact) return null;
    var x = Number(jet.x), y = Number(jet.y);
    if (!isFinite(x) || !isFinite(y)) return null;
    return { x: x, y: y };
};
window.MBGurrenGetBossLockPosition = function(contextType) {
    var impact = _superState && _superState.gurrenDrillImpact;
    if (!impact || !impact.uniqueHoming || impact.contextType !== contextType) return null;
    // Удерживаем босса на месте и во время постепенного входа бура, и во время серии ударов.
    // impact.x/y всегда содержат центр босса, а не позицию самой модели бура.
    return { x: Number(impact.x) || 0, y: Number(impact.y) || 0, id: impact.targetId || null };
};

function mbZenoEraseNow() {
    return typeof performance !== "undefined" && typeof performance.now === "function"
        ? performance.now() : Date.now();
}
window.MBIsZenoEraseActive = function (bossType) {
    var until = Number(_superState && _superState.zenoEraseUntil) || 0;
    if (!(until > mbZenoEraseNow())) return false;
    var activeType = _superState && _superState.zenoEraseBossType;
    return !bossType || !activeType || activeType === bossType;
};

let _superCooldowns = {};
let _activeSuperName = null;
let _superLastTick = 0;
let _allmightHurricaneReady = false;
let _allmightHurricaneCooldown = 0;

if (typeof window._uniqueSuperCharges === 'undefined') window._uniqueSuperCharges = SUPER_DEFAULT_CHARGES;
if (typeof window._uniqueSuperMaxCharges === 'undefined') window._uniqueSuperMaxCharges = SUPER_DEFAULT_CHARGES;
if (typeof window._uniqueSuperBossId === 'undefined') window._uniqueSuperBossId = null;

window._heroSuperCharges = window._heroSuperCharges || {};
window.__mbGarouChargesAfterUniqueDeath = window.__mbGarouChargesAfterUniqueDeath || null;

// ============================================================
// ФУНКЦИИ ПОЛУЧЕНИЯ ЛИМИТОВ
// ============================================================
function getBossChargeLimit(bossId) {
    if (!bossId) return SUPER_DEFAULT_CHARGES;
    return SUPER_CHARGES_PER_BOSS[bossId] || SUPER_DEFAULT_CHARGES;
}

function getSharedSuperChargeLimit(bossId) {
    return Math.max(
        getBossChargeLimit(bossId),
        getHeroChargeLimit("Деку (100%)", bossId)
    );
}

function getHeroChargeLimit(heroName, bossId) {
    if (bossId && SUPER_CHARGES_HERO_PER_BOSS[bossId] &&
        SUPER_CHARGES_HERO_PER_BOSS[bossId][heroName] !== undefined) {
        return SUPER_CHARGES_HERO_PER_BOSS[bossId][heroName];
    }
    if (SUPER_CHARGES_PER_HERO[heroName] !== undefined) {
        return SUPER_CHARGES_PER_HERO[heroName];
    }
    return getBossChargeLimit(bossId);
}

function getEffectiveHeroChargeLimit(heroName, bossId) {
    var bossLimit = getBossChargeLimit(bossId);
    var heroLimit = getHeroChargeLimit(heroName, bossId);
    if (heroLimit === -1) return bossLimit;
    if (heroName === "Деку (100%)") return heroLimit;
    return Math.min(bossLimit, heroLimit);
}

function getHeroCurrentCharges(heroName) {
    if (window._heroSuperCharges[heroName] === undefined) return null;
    return window._heroSuperCharges[heroName];
}

function setHeroCurrentCharges(heroName, value) {
    window._heroSuperCharges[heroName] = value;
}

function canHeroUseSuper(heroName, bossId) {
    var current = getHeroCurrentCharges(heroName);
    if (current === null) {
        var limit = getEffectiveHeroChargeLimit(heroName, bossId);
        setHeroCurrentCharges(heroName, limit);
        return limit > 0;
    }
    return current > 0;
}

function consumeHeroCharge(heroName, bossId) {
    var current = getHeroCurrentCharges(heroName);
    if (current === null) {
        var limit = getEffectiveHeroChargeLimit(heroName, bossId);
        setHeroCurrentCharges(heroName, Math.max(0, limit - 1));
        return;
    }
    if (current > 0) setHeroCurrentCharges(heroName, current - 1);
}

function resetJohnnyTuskSkillChargesForBoss(bossId) {
    if (!bossId || !_superState) return;
    _superState.johnnyTuskChargeBossId = String(bossId);
    _superState.johnnyTuskNailUsesRemaining = MB_JOHNNY_TUSK_NAIL_MAX_USES;
    _superState.johnnyTuskEscapeUsesRemaining = MB_JOHNNY_TUSK_ESCAPE_MAX_USES;
}

function ensureJohnnyTuskSkillChargesForBoss(bossId) {
    if (!bossId || !_superState) return null;
    var bossKey = String(bossId);
    if (_superState.johnnyTuskChargeBossId !== bossKey ||
        !Number.isFinite(Number(_superState.johnnyTuskNailUsesRemaining)) ||
        !Number.isFinite(Number(_superState.johnnyTuskEscapeUsesRemaining))) {
        resetJohnnyTuskSkillChargesForBoss(bossKey);
    }
    return {
        nail: Math.max(0, Math.min(MB_JOHNNY_TUSK_NAIL_MAX_USES,
            Math.floor(Number(_superState.johnnyTuskNailUsesRemaining) || 0))),
        escape: Math.max(0, Math.min(MB_JOHNNY_TUSK_ESCAPE_MAX_USES,
            Math.floor(Number(_superState.johnnyTuskEscapeUsesRemaining) || 0)))
    };
}

function resetHeroCharges(bossId) {
    window._heroSuperCharges = {};
    var bossLimit = getBossChargeLimit(bossId);
    var sharedLimit = getSharedSuperChargeLimit(bossId);
    window._uniqueSuperCharges = sharedLimit;
    window._uniqueSuperMaxCharges = sharedLimit;
    resetJohnnyTuskSkillChargesForBoss(bossId);

    for (var heroName in SUPER_CHARGES_PER_HERO) {
        var limit = getEffectiveHeroChargeLimit(heroName, bossId);
        window._heroSuperCharges[heroName] = limit;
    }

    // После смерти в уникальном боссе сохраняем только оставшиеся заряды Гароу
    // для повторной попытки против того же босса. Временные эффекты всё равно очищаются.
    var garouCarry = window.__mbGarouChargesAfterUniqueDeath;
    if (garouCarry && garouCarry.bossId === String(bossId)) {
        var garouName = "Космический Гароу";
        var garouLimit = getEffectiveHeroChargeLimit(garouName, bossId);
        var savedCharges = Number(garouCarry.charges);
        if (isFinite(savedCharges)) {
            window._heroSuperCharges[garouName] = Math.min(garouLimit, Math.max(0, Math.floor(savedCharges)));
        }
        window.__mbGarouChargesAfterUniqueDeath = null;
    }

    console.log("[SUPER] Сброс зарядов для босса " + bossId + " (лимит босса: " + bossLimit + ")");
}

function startUniqueSuperChargeSession(bossId) {
    if (!bossId || (typeof window !== "undefined" && window.__mbBossTestMode)) return false;
    window._uniqueSuperBossId = bossId;
    resetHeroCharges(bossId);
    window._uniqueSuperChargeSessionStartedAt = Date.now();
    return true;
}

function ensureUniqueSuperChargesForBoss(bossId) {
    if (!bossId || (typeof window !== "undefined" && window.__mbBossTestMode)) return;
    if (window._uniqueSuperBossId !== bossId) {
        startUniqueSuperChargeSession(bossId);
    }
    if (typeof window._uniqueSuperCharges !== "number" || !isFinite(window._uniqueSuperCharges)) {
        window._uniqueSuperCharges = getSharedSuperChargeLimit(bossId);
    }
    if (typeof window._uniqueSuperMaxCharges !== "number" || !isFinite(window._uniqueSuperMaxCharges)) {
        window._uniqueSuperMaxCharges = getSharedSuperChargeLimit(bossId);
    }
}

function canConsumeUniqueSuperCharge(heroName, bossId, quiet) {
    if (!bossId || (typeof window !== "undefined" && window.__mbBossTestMode)) return true;
    ensureUniqueSuperChargesForBoss(bossId);
    var current = getHeroCurrentCharges(heroName);
    if (current === null) {
        current = getEffectiveHeroChargeLimit(heroName, bossId);
        setHeroCurrentCharges(heroName, current);
    }
    var shared = Number(window._uniqueSuperCharges);
    if (current > 0 && shared > 0) return true;
    if (!quiet && typeof showFloatingText === "function") {
        if (current <= 0) {
            var limit = getEffectiveHeroChargeLimit(heroName, bossId);
            showFloatingText("❌ " + heroName + ": заряды SUPER закончились (" + limit + "/" + limit + ")", "#ff3333");
        } else {
            showFloatingText("❌ Общие заряды SUPER закончились!", "#ff3333");
        }
    }
    return false;
}

function consumeUniqueSuperCharge(heroName, bossId) {
    if (!canConsumeUniqueSuperCharge(heroName, bossId, false)) return false;
    if (!bossId || (typeof window !== "undefined" && window.__mbBossTestMode)) return true;
    var current = getHeroCurrentCharges(heroName);
    if (current === null) current = getEffectiveHeroChargeLimit(heroName, bossId);
    setHeroCurrentCharges(heroName, Math.max(0, Number(current) - 1));
    window._uniqueSuperCharges = Math.max(0, Number(window._uniqueSuperCharges) - 1);
    return true;
}

window.MBEnsureUniqueSuperChargesForBoss = ensureUniqueSuperChargesForBoss;
window.MBStartUniqueSuperChargeSession = startUniqueSuperChargeSession;
window.MBCanConsumeUniqueSuperCharge = canConsumeUniqueSuperCharge;
window.MBConsumeUniqueSuperCharge = consumeUniqueSuperCharge;

window.MBPreserveGarouChargesForUniqueBossRetry = function(bossId) {
    try {
        var garouName = "Космический Гароу";
        var activeMainCard = null;
        if (window.rwbActive && typeof window.getRWBMainCard === "function") {
            try { activeMainCard = window.getRWBMainCard(); } catch (e) {}
        }
        if (!activeMainCard && typeof getMainCard === "function") {
            try { activeMainCard = getMainCard(); } catch (e) {}
        }
        // Не переносим заряд Гароу, если в этом бою главным персонажем был кто-то другой.
        if (!activeMainCard || activeMainCard.name !== garouName) return false;

        var charges = window._heroSuperCharges && window._heroSuperCharges[garouName];
        if (typeof charges !== "number" || !isFinite(charges)) return false;
        var resolvedBossId = String(bossId || window._uniqueSuperBossId || "");
        if (!resolvedBossId) return false;

        window.__mbGarouChargesAfterUniqueDeath = {
            bossId: resolvedBossId,
            charges: Math.max(0, Math.floor(charges))
        };
        return true;
    } catch (e) {
        return false;
    }
};

// ============================================================
// ОПРЕДЕЛЕНИЕ АКТИВНОГО УНИКАЛЬНОГО БОССА
// ============================================================
function isUniqueBossActive() {
    try {
        if (typeof window.MBKaidoIsActive === "function" && window.MBKaidoIsActive()) return "kaido";
        if (typeof window !== "undefined" && window.livingStoneSuperActive) return "stoneSuper";
        if (typeof waystarActive !== 'undefined' && waystarActive) return 'waystar';
        if (typeof livingStoneActive !== 'undefined' && livingStoneActive) return 'stone';
        if (typeof window.rwbActive !== 'undefined' && window.rwbActive) return 'rwb';
        if (typeof window.getAntiSpiralBossActive === "function" && window.getAntiSpiralBossActive()) return "antispiral";
    } catch(e) {}
    return null;
}

// ============================================================
// ★★★ ЕДИНЫЙ КОНТЕКСТ БОССА ★★★
// ============================================================
window.MBApplyBossDamage = function(ctx, amount, source) {
    if (!ctx) return 0;
    var damage = window.__mbGERTrainingSwarmActive === true
        ? Math.max(0, Number(amount) || 0)
        : Math.max(1, Math.floor(Number(amount) || 1));
    if (ctx.type === "arena") {
        var before = Math.max(0, Number(ctx.getBossHp && ctx.getBossHp()) || 0);
        if (!(before > 0)) return 0;
        if (typeof window.MBKarsApplyDamageBonus === "function") damage = window.MBKarsApplyDamageBonus(damage);
        if (!(damage > 0)) return 0;
        if (typeof ctx.setBossMaxHp === "function") ctx.setBossMaxHp(Math.max(0, before - damage));
        return Math.max(0, before - Number(ctx.getBossHp && ctx.getBossHp()));
    }
    if (ctx.type === "kaido" && typeof ctx.damageBoss === "function") {
        return Math.max(0, Number(ctx.damageBoss(damage)) || 0);
    }
    try {
        var target = typeof window.getDioUniqueBossTarget === "function"
            ? window.getDioUniqueBossTarget(ctx) : null;
        if (!target || typeof window.MBDioApplyBossDamage !== "function") return 0;
        window.MBDioApplyBossDamage(target.type, target.id, damage);
        return damage;
    } catch (e) { return 0; }
};

function getBossContext() {
    var bossType = isUniqueBossActive();
    if (bossType === "kaido") return window.MBKaidoGetContext();

    // ★ SUPER-ЖИВОЙ КАМЕНЬ: контекст должен работать и вне тестового режима ★
    if (bossType === "stoneSuper") {
        return {
            type: "stoneSuper",
            getHeartX: function() { var h=window.getLivingStoneSuperHeart?window.getLivingStoneSuperHeart():null; return h?Number(h.x)||200:200; },
            setHeartX: function(v) { var h=window.getLivingStoneSuperHeart?window.getLivingStoneSuperHeart():null; if(window.setLivingStoneSuperHeartPosition)window.setLivingStoneSuperHeartPosition(v,h?Number(h.y)||366:366); },
            getHeartY: function() { var h=window.getLivingStoneSuperHeart?window.getLivingStoneSuperHeart():null; return h?Number(h.y)||366:366; },
            setHeartY: function(v) { var h=window.getLivingStoneSuperHeart?window.getLivingStoneSuperHeart():null; if(window.setLivingStoneSuperHeartPosition)window.setLivingStoneSuperHeartPosition(h?Number(h.x)||200:200,v); },
            getHeartSize: function() { return Math.max(5, Number(_superState.stoneSuperHeartSize)||13); },
            setHeartSize: function(v) { _superState.stoneSuperHeartSize=Math.max(5,Math.min(50,Number(v)||13)); },
            getHeartHitbox: function() { return Math.max(2, Number(_superState.stoneSuperHeartHitbox)||6); },
            setHeartHitbox: function(v) { _superState.stoneSuperHeartHitbox=Math.max(2,Math.min(60,Number(v)||6)); },
            getHeartSpeed: function() {
                var base=(typeof livingStoneState!=="undefined"&&livingStoneState==="phase2")?4.5:3;
                return (typeof lsSpeedMult!=="undefined"?lsSpeedMult:0.5)*base*2;
            },
            setHeartSpeed: function(v) {
                var base=(typeof livingStoneState!=="undefined"&&livingStoneState==="phase2")?4.5:3;
                if(typeof lsSpeedMult!=="undefined"&&base>0)lsSpeedMult=Math.max(0.1,Math.min(4,(Number(v)||base)/(base*2)));
            },
            getAttacks: function() { return window.getLivingStoneSuperAttacks?window.getLivingStoneSuperAttacks():[]; },
            getBlasters: function() { return []; },
            getParticles: function() { return window.getLivingStoneSuperParticles?window.getLivingStoneSuperParticles():[]; },
            getBossMaxHp: function() { return window.getLivingStoneSuperBossMaxHp?window.getLivingStoneSuperBossMaxHp():1; },
            setBossMaxHp: function(v) {
                if(!window.setLivingStoneSuperBossHp)return;
                var current=window.getLivingStoneSuperBossHp?Number(window.getLivingStoneSuperBossHp())||0:0;
                window.setLivingStoneSuperBossHp(Math.min(current,Math.max(1,Number(v)||1)));
            },
            getBossHp: function() { return window.getLivingStoneSuperBossHp?window.getLivingStoneSuperBossHp():0; },
            getBossPosition: function() { var p=window.getLivingStoneSuperBossPosition?window.getLivingStoneSuperBossPosition():{x:200,y:130}; return {x:p.x,y:p.y,id:"stoneSuper"}; },
            damageBoss: function(amount) {
                return typeof window.MBApplyBossDamage === "function" &&
                    window.MBApplyBossDamage(this, amount, "Gold Experience") > 0;
            },
            getPlayerHp: function() { var h=window.getLivingStoneSuperHeart?window.getLivingStoneSuperHeart():null; return h?Number(h.hp)||0:0; },
            setPlayerHp: function(v) { if(window.setLivingStoneSuperPlayerHp)window.setLivingStoneSuperPlayerHp(v); },
            getPlayerMaxHp: function() { var h=window.getLivingStoneSuperHeart?window.getLivingStoneSuperHeart():null; return h?Number(h.maxHp)||180:180; },
            addShake: function(v) { _superState.screenShakeAmount=Math.max(Number(_superState.screenShakeAmount)||0,Number(v)||0); },
            addFlash: function(v,color) { if(color)_superState.screenFlashColor=color; _superState.screenFlashWhite=Math.max(Number(_superState.screenFlashWhite)||0,Number(v)||0); },
            addFlashWhite: function(v) { _superState.screenFlashWhite=Math.max(Number(_superState.screenFlashWhite)||0,Number(v)||0); },
            spawnFloatingText: function(x,y,text,color) { if(typeof showFloatingText==="function")showFloatingText(text,color||"#fff"); },
            playSound: function(f,t,d,v) { if(typeof playArenaSound==="function")playArenaSound(f,t,d,v); },
            addShockwave: function(x,y,color,speed,life,width) { if(typeof addShockwaveRing==="function")addShockwaveRing(x,y,color,speed,life,width); },
            clampHeart: function() {},
            isDodgePhase: function() { return false; }
        };
    }

    // ★ UNDERTALE ARENA ★
    if (!bossType) {
        if (typeof arenaActive !== 'undefined' && arenaActive) {
            return {
                type: 'arena',
                getHeartX: function() { return heart.x; },
                setHeartX: function(v) { heart.x = v; },
                getHeartY: function() { return heart.y; },
                setHeartY: function(v) { heart.y = v; },
                getHeartSize: function() { return heart.size; },
                setHeartSize: function(v) { heart.size = v; },
                getHeartHitbox: function() { return heart.hitbox; },
                setHeartHitbox: function(v) { heart.hitbox = v; },
                getHeartSpeed: function() { return heartSpeed; },
                setHeartSpeed: function(v) { heartSpeed = v; },
                getAttacks: function() {
                    var extra = Array.isArray(window.__mbGERUniqueTrainingAttacks) ? window.__mbGERUniqueTrainingAttacks : [];
                    return extra.length ? attacks.concat(extra) : attacks;
                },
                getCompanionThreats: function() {
                    return typeof window.MBArenaGetCompanionThreats === "function"
                        ? window.MBArenaGetCompanionThreats() : [];
                },
                getBlasters: function() { return arenaBlasters; },
                getParticles: function() { return arenaParticles; },
                getBossMaxHp: function() { return (typeof arenaBossOriginalMaxHP !== "undefined" && arenaBossOriginalMaxHP > 0) ? arenaBossOriginalMaxHP : arenaBossMaxHP; },
                setBossMaxHp: function(v) { arenaBossMaxHP = v; },
                getBossHp: function() { return arenaBossMaxHP; },
                getBossPosition: function() {
                    return window.__mbGERTrainingMode && window.__mbGERTrainingOptions && window.__mbGERTrainingOptions.trainingProfile === "unique_mix"
                        ? { x:200, y:128, vx:0, vy:0 }
                        : { x:200, y:175 };
                },
                damageBoss: function(amount) {
                    return typeof window.MBApplyBossDamage === "function" &&
                        window.MBApplyBossDamage(this, amount, "Gold Experience") > 0;
                },
                getPlayerHp: function() { return arenaHP; },
                setPlayerHp: function(v) { arenaHP = window.__mbJoystickTrainingMode ? arenaMaxHP : v; },
                getPlayerMaxHp: function() { return arenaMaxHP; },
                addShake: function(v) { arenaShake = Math.max(arenaShake || 0, v); },
                addFlash: function(v, color) { screenFlash = v; if (color) screenFlashColor = color; },
                addFlashWhite: function(v) { _superState.screenFlashWhite = v; },
                spawnFloatingText: function(x, y, text, color) { if (typeof spawnFloatingText === 'function') spawnFloatingText(x, y, text, color); },
                playSound: function(f, t, d, v) { if (typeof playArenaSound === 'function') playArenaSound(f, t, d, v); },
                addShockwave: function(x, y, color, speed, life, width) { addShockwaveRing(x, y, color, speed, life, width); },
                clampHeart: function() { if (typeof clampHeart === 'function') clampHeart(); },
                isDodgePhase: function() { return typeof arenaPhase !== 'undefined' && arenaPhase === "dodge"; }
            };
        }
        return null;
    }

    // ★ WAYSTAR ★
    if (bossType === 'waystar') {
        return {
            type: 'waystar',
            getHeartX: function() { return waystarPlayer.x; },
            setHeartX: function(v) { waystarPlayer.x = Math.max(16, Math.min(384, v)); },
            getHeartY: function() { return waystarPlayer.y; },
            setHeartY: function(v) { waystarPlayer.y = Math.max(80, Math.min(484, v)); },
            getHeartSize: function() { return Number(_superState.gurrenWaystarSize) || 12; },
            setHeartSize: function(v) { _superState.gurrenWaystarSize = Math.max(5, Math.min(30, Number(v) || 12)); },
            getHeartHitbox: function() { return Number(_superState.gurrenWaystarHitbox) || 6; },
            setHeartHitbox: function(v) { _superState.gurrenWaystarHitbox = Math.max(2, Math.min(60, Number(v) || 6)); },
            getHeartSpeed: function() {
                var mult = (typeof waystarPlayerSpeedMult !== 'undefined') ? waystarPlayerSpeedMult : 1.0;
                return 4 * mult;
            },
            setHeartSpeed: function(v) {
                if (typeof waystarPlayerSpeedMult !== 'undefined') {
                    waystarPlayerSpeedMult = v / 4;
                }
            },
            getAttacks: function() {
                var list = Array.isArray(waystarAttacks) ? waystarAttacks.slice() : [];
                if (typeof waystarEnemyBullets !== "undefined" && Array.isArray(waystarEnemyBullets)) {
                    list = list.concat(waystarEnemyBullets);
                }
                // A bomb is a damaging hazard during its explosion, not during its fuse.
                if (typeof waystarBombs !== "undefined" && Array.isArray(waystarBombs)) {
                    waystarBombs.forEach(function (bomb) {
                        if (bomb && bomb.exploded && Number(bomb.explosionTimer) > 0) list.push(bomb);
                    });
                }
                // The dash lives outside waystarAttacks, so expose its current position.
                var dash = typeof waystarDash !== "undefined" ? waystarDash : null;
                if (dash && !dash.hit) {
                    var progress = Math.max(0, Math.min(1,
                        (Number(dash.progress) || 0) / Math.max(1, Number(dash.duration) || 1)));
                    var dashHazard = window.__mbGERTrainingWaystarDashHazard;
                    if (!dashHazard) {
                        dashHazard = { type: "waystar_dash", size: 26, radius: 26, state: "active", _mbTrainingSynthetic: true };
                        window.__mbGERTrainingWaystarDashHazard = dashHazard;
                    }
                    var dashDuration = Math.max(1, Number(dash.duration) || 1);
                    var dashVx = (Number(dash.targetX) - Number(dash.startX)) / dashDuration;
                    var dashVy = (Number(dash.targetY) - Number(dash.startY)) / dashDuration;
                    dashHazard.x = Number(dash.startX) + (Number(dash.targetX) - Number(dash.startX)) * progress;
                    dashHazard.y = Number(dash.startY) + (Number(dash.targetY) - Number(dash.startY)) * progress;
                    // GER needs the dash's future position, not only the current sprite point.
                    dashHazard.vx = dashVx;
                    dashHazard.vy = dashVy;
                    dashHazard.radius = 25;
                    dashHazard.hitRadius = 25;
                    dashHazard.size = 50;
                    dashHazard.life = Math.max(1, dashDuration - (Number(dash.progress) || 0));
                    dashHazard.damage = Number(dash.damage) || 20;
                    list.push(dashHazard);
                } else {
                    window.__mbGERTrainingWaystarDashHazard = null;
                }
                return list;
            },
            getShockwaves: function() { return waystarShockwaves; },
            getBlasters: function() { return []; },
            getParticles: function() { return waystarParticles; },
            getBossMaxHp: function() {
                // In phase 2, percentage supers should damage the combined fragment HP pool.
                if (waystarState === "phase2" && Array.isArray(window.waystarPieces) && window.waystarPieces.length) {
                    return window.waystarPieces.reduce(function (sum, piece) { return sum + Math.max(0, Number(piece && piece.maxHp) || 0); }, 0);
                }
                return waystarBossMaxHp;
            },
            setBossMaxHp: function(v) {
                var requested = Number(v);
                if (!isFinite(requested)) return;
                if (waystarState === "phase2" && Array.isArray(window.waystarPieces) && window.waystarPieces.length) {
                    var pieces = window.waystarPieces;
                    var maxPool = pieces.reduce(function (sum, piece) { return sum + Math.max(0, Number(piece && piece.maxHp) || 0); }, 0);
                    var currentPool = pieces.reduce(function (sum, piece) { return sum + (piece && piece.alive ? Math.max(0, Number(piece.hp) || 0) : 0); }, 0);
                    var targetPool = Math.max(0, Math.min(maxPool, requested));
                    var remainingDamage = Math.max(0, Math.floor(currentPool - Math.min(currentPool, targetPool)));
                    var actualDamage = remainingDamage;
                    for (var i = 0; i < pieces.length && remainingDamage > 0; i++) {
                        var piece = pieces[i];
                        if (!piece || !piece.alive) continue;
                        var take = Math.min(Math.max(0, Number(piece.hp) || 0), remainingDamage);
                        piece.hp = Math.max(0, (Number(piece.hp) || 0) - take);
                        remainingDamage -= take;
                        if (piece.hp <= 0) {
                            piece.alive = false;
                            if (typeof window.spawnWaystarParticles === "function") window.spawnWaystarParticles(piece.x, piece.y, 8, "#ff00ff", 4);
                        }
                    }
                    window.waystarPiecesAlive = pieces.filter(function (piece) { return piece && piece.alive; }).length;
                    if (actualDamage > 0 && window.MBOnlineWaystar && window.MBOnlineWaystar.active) {
                        window.MBOnlineWaystar.onBossDamage(actualDamage, "phase2");
                    }
                    return;
                }

                // A super asks to cap HP at a value derived from max HP; do not mutate max HP itself.
                var maxHp = Math.max(0, Number(waystarBossMaxHp) || 0);
                var beforeHp = Math.max(0, Number(waystarBossHp) || 0);
                var targetHp = Math.max(0, Math.min(maxHp, requested));
                if (waystarState === "phase1" &&
                    !(window.MBOnlineWaystar && window.MBOnlineWaystar.active && window.MBOnlineWaystar.simpleBossMode)) {
                    targetHp = Math.max(maxHp * 0.5, targetHp);
                }
                waystarBossHp = Math.min(beforeHp, targetHp);
                var dealt = Math.max(0, Math.floor(beforeHp - waystarBossHp));
                if (dealt > 0 && waystarState === "phase3" &&
                    typeof window.MBCheckWaystarRage === "function") {
                    window.MBCheckWaystarRage();
                }
                if (dealt > 0 && window.MBOnlineWaystar && window.MBOnlineWaystar.active) {
                    window.MBOnlineWaystar.onBossDamage(dealt, waystarState);
                }
                var isSimpleCoopBoss = waystarState === "phase1" &&
                    window.MBOnlineWaystar && window.MBOnlineWaystar.active && window.MBOnlineWaystar.simpleBossMode;
                if ((waystarState === "phase3" || isSimpleCoopBoss) && waystarBossHp <= 0 &&
                    (!window.MBOnlineWaystar || !window.MBOnlineWaystar.active ||
                        typeof window.MBOnlineWaystar.isLeader !== "function" || window.MBOnlineWaystar.isLeader()) &&
                    typeof window.waystarVictory === "function" && !window.waystarFinalActive) {
                    window.waystarVictory();
                }
            },
            getBossHp: function() {
                if (waystarState === "phase2" && Array.isArray(window.waystarPieces)) {
                    return window.waystarPieces.reduce(function (sum, piece) { return sum + (piece && piece.alive ? Math.max(0, Number(piece.hp) || 0) : 0); }, 0);
                }
                return waystarBossHp;
            },
            getBossPosition: function() {
                var b=waystarState==="phase3"?waystarSmallBoss:waystarBoss;
                if(waystarBoss2 && waystarBoss2.active===true && Math.hypot(waystarBoss2.x-waystarPlayer.x,waystarBoss2.y-waystarPlayer.y)<Math.hypot(b.x-waystarPlayer.x,b.y-waystarPlayer.y)) b=waystarBoss2;
                var id=b===waystarBoss2?"waystarBoss2":(b===waystarSmallBoss?"waystarSmallBoss":"waystarBoss");
                return {x:Number(b&&b.x)||200,y:Number(b&&b.y)||110,id:id};
            },
            damageBoss: function(amount) {
                return typeof window.MBApplyBossDamage === "function" &&
                    window.MBApplyBossDamage(this, amount, "Gold Experience") > 0;
            },
            getPlayerHp: function() { return waystarPlayerHp; },
            setPlayerHp: function(v) { waystarPlayerHp = v; },
            getPlayerMaxHp: function() { return waystarPlayerMaxHp; },
            addShake: function(v) { waystarShake = Math.max(waystarShake || 0, v); },
            addFlash: function(v, color) { waystarScreenFlash = v; if (color) waystarScreenFlashColor = color; },
            addFlashWhite: function(v) { waystarScreenFlash = Math.max(waystarScreenFlash, v); waystarScreenFlashColor = "#ffffff"; },
            spawnFloatingText: function(x, y, text, color) { if (typeof spawnFloatingText === 'function') spawnFloatingText(x, y, text, color); },
            playSound: function(f, t, d, v) { if (typeof wsPlaySound === 'function') wsPlaySound(f, t, d, v); },
            addShockwave: function(x, y, color, speed, life, width) { if (typeof addWaystarShockwave === 'function') addWaystarShockwave(x, y, color, speed, life, width); },
            clampHeart: function() {},
            isDodgePhase: function() { return false; }
        };
    }

    // ★ LIVING STONE ★
    if (bossType === 'stone') {
        return {
            type: 'stone',
            getHeartX: function() { return livingStonePlayer.x; },
            setHeartX: function(v) { livingStonePlayer.x = Math.max(16, Math.min(384, v)); },
            getHeartY: function() { return livingStonePlayer.y; },
            setHeartY: function(v) { livingStonePlayer.y = Math.max(80, Math.min(484, v)); },
            getHeartSize: function() { return Number(_superState.gurrenStoneSize) || 11; },
            setHeartSize: function(v) { _superState.gurrenStoneSize = Math.max(5, Math.min(30, Number(v) || 11)); },
            getHeartHitbox: function() { return Number(_superState.gurrenStoneHitbox) || 6; },
            setHeartHitbox: function(v) { _superState.gurrenStoneHitbox = Math.max(2, Math.min(60, Number(v) || 6)); },
            getHeartSpeed: function() {
                var base = (typeof livingStoneState !== 'undefined' && livingStoneState === "phase2") ? 4.5 : 3.0;
                return base * (typeof lsSpeedMult !== 'undefined' ? lsSpeedMult : 0.5) * 2;
            },
            setHeartSpeed: function(v) {
                var base = (typeof livingStoneState !== 'undefined' && livingStoneState === "phase2") ? 4.5 : 3.0;
                if (base > 0 && typeof lsSpeedMult !== 'undefined') lsSpeedMult = v / (base * 2);
            },
            getAttacks: function() { return livingStoneAttacks; },
            getBlasters: function() { return []; },
            getParticles: function() { return livingStoneParticles; },
            getBossMaxHp: function() { return livingStoneBossMaxHp; },
            setBossMaxHp: function(v) { livingStoneBossMaxHp = v; },
            getBossHp: function() { return livingStoneBossHp; },
            getBossPosition: function() { return {x:Number(livingStoneBoss&&livingStoneBoss.x)||200,y:Number(livingStoneBoss&&livingStoneBoss.y)||110,id:"stone"}; },
            damageBoss: function(amount) {
                return typeof window.MBApplyBossDamage === "function" &&
                    window.MBApplyBossDamage(this, amount, "Gold Experience") > 0;
            },
            getPlayerHp: function() { return livingStonePlayerHp; },
            setPlayerHp: function(v) { livingStonePlayerHp = v; },
            getPlayerMaxHp: function() { return livingStonePlayerMaxHp; },
            addShake: function(v) { livingStoneShake = Math.max(livingStoneShake || 0, v); },
            addFlash: function(v, color) { livingStoneScreenFlash = v; if (color) livingStoneScreenFlashColor = color; },
            addFlashWhite: function(v) { livingStoneScreenFlash = Math.max(livingStoneScreenFlash, v); livingStoneScreenFlashColor = "#ffffff"; },
            spawnFloatingText: function(x, y, text, color) { if (typeof spawnLivingStoneText === 'function') spawnLivingStoneText(x, y, text, color, 60); },
            playSound: function(f, t, d, v) { if (typeof playArenaSound === 'function') playArenaSound(f, t, d, v); },
            addShockwave: function(x, y, color, speed, life, width) { addShockwaveRing(x, y, color, speed, life, width); },
            clampHeart: function() {},
            isDodgePhase: function() { return false; }
        };
    }

    // ★★★ RWB (РОДЖЕР/БЕЛОУС) ★★★
    if (bossType === 'rwb') {
        return {
            type: 'rwb',
            getHeartX: function() { var p = window.getRWBPlayer ? window.getRWBPlayer() : null; return p ? p.x : 200; },
            setHeartX: function(v) { var p = window.getRWBPlayer ? window.getRWBPlayer() : null; if (p) p.x = Math.max(16, Math.min(384, v)); },
            getHeartY: function() { var p = window.getRWBPlayer ? window.getRWBPlayer() : null; return p ? p.y : 400; },
            setHeartY: function(v) { var p = window.getRWBPlayer ? window.getRWBPlayer() : null; if (p) p.y = Math.max(0, Math.min(484, v)); },
            getHeartSize: function() { var p = window.getRWBPlayer ? window.getRWBPlayer() : null; return p ? (Number(p.size) || 12) : 12; },
            setHeartSize: function(v) { var p = window.getRWBPlayer ? window.getRWBPlayer() : null; if (p) p.size = Math.max(4, Math.min(30, Number(v) || 12)); },
            getHeartHitbox: function() { var p = window.getRWBPlayer ? window.getRWBPlayer() : null; return p ? (Number(p.hitbox) || (Number(p.size) || 12) * 0.5) : 6; },
            setHeartHitbox: function(v) { var p = window.getRWBPlayer ? window.getRWBPlayer() : null; if (p) p.hitbox = Math.max(2, Math.min(60, Number(v) || 6)); },
            getHeartSpeed: function() {
                if (typeof window.getRWBBaseSpeed === 'function' && typeof window.getRWBSpeedMult === 'function') {
                    return window.getRWBBaseSpeed() * window.getRWBSpeedMult();
                }
                return 4.5;
            },
            setHeartSpeed: function(v) {
                if (typeof window.getRWBBaseSpeed === 'function' && typeof window.setRWBSpeedMult === 'function') {
                    var base = window.getRWBBaseSpeed();
                    if (base > 0) window.setRWBSpeedMult(v / base);
                }
            },
            getAttacks: function() { return (typeof window.getRWBAttacks === 'function') ? window.getRWBAttacks() : []; },
            getShockwaves: function() { return (typeof window.getRWBShockwaves === 'function') ? window.getRWBShockwaves() : []; },
            getBlasters: function() { return []; },
            getParticles: function() { return (typeof window.getRWBParticles === 'function') ? window.getRWBParticles() : []; },
            getBossMaxHp: function() {
                var active = (typeof window.getRWBActiveBoss === 'function') ? window.getRWBActiveBoss() : null;
                if (active && Number(active.maxHp) > 0) return Number(active.maxHp);
                // RWB starts with two simultaneous targets. Their combined HP is the
                // training health pool until the surviving fighter enters super phase.
                var targets = (typeof window.getRWBTargets === 'function') ? (window.getRWBTargets() || []) : [];
                return targets.reduce(function(sum, target) {
                    return sum + Math.max(0, Number(target && target.maxHp) || 0);
                }, 0);
            },
            // Для RWB getBossMaxHp() — это максимальный HP, а setBossMaxHp()
            // используется супер-способностями как "нанести процент от max HP".
            // Поэтому уменьшаем текущий HP, не ломая реальный maxHp босса.
            setBossMaxHp: function(v) {
                var b = (typeof window.getRWBActiveBoss === 'function') ? window.getRWBActiveBoss() : null;
                if (b) b.hp = Math.max(0, Math.min(b.hp, v));
            },
            getBossHp: function() {
                var active = (typeof window.getRWBActiveBoss === 'function') ? window.getRWBActiveBoss() : null;
                if (active) return Math.max(0, Number(active.hp) || 0);
                // In phase one there is no single active boss. Count both Roger and Whitebeard.
                var targets = (typeof window.getRWBTargets === 'function') ? (window.getRWBTargets() || []) : [];
                return targets.reduce(function(sum, target) {
                    return sum + Math.max(0, Number(target && target.hp) || 0);
                }, 0);
            },
            getBossPosition: function() { return window.MBRWBCompanionTargetPosition ? window.MBRWBCompanionTargetPosition() : {x:200,y:110}; },
            damageBoss: function(amount) {
                return typeof window.MBApplyBossDamage === "function" &&
                    window.MBApplyBossDamage(this, amount, "Gold Experience") > 0;
            },
            getPlayerHp: function() { var p = window.getRWBPlayer ? window.getRWBPlayer() : null; return p ? p.hp : 250; },
            setPlayerHp: function(v) { var p = window.getRWBPlayer ? window.getRWBPlayer() : null; if (p) p.hp = v; },
            getPlayerMaxHp: function() { var p = window.getRWBPlayer ? window.getRWBPlayer() : null; return p ? p.maxHp : 250; },
            addShake: function(v) { if (typeof window.rwbAddShake === 'function') window.rwbAddShake(v); },
            addFlash: function(v, color) { if (typeof window.rwbAddFlash === 'function') window.rwbAddFlash(v, color); },
            addFlashWhite: function(v) { if (typeof window.rwbAddFlashWhite === 'function') window.rwbAddFlashWhite(v); },
            spawnFloatingText: function(x, y, text, color) { if (typeof window.spawnFloatingText === 'function') window.spawnFloatingText(x, y, text, color); },
            playSound: function(f, t, d, v) { if (typeof window.rwbSound === 'function') window.rwbSound(f, t, d, v); },
            addShockwave: function(x, y, color, speed, life, width) { if (typeof window.rwbAddShockwave === 'function') window.rwbAddShockwave(x, y, color, speed, life, width); },
            clampHeart: function() {},
            isDodgePhase: function() { return false; }
        };
    }

    // ★ АНТИ-СПИРАЛЬ — УНИКАЛЬНЫЙ БОСС 1500 ★
    if (bossType === 'antispiral') {
        return {
            type: 'antispiral',
            getHeartX: function() { var p=window.getAntiSpiralBossPlayer&&window.getAntiSpiralBossPlayer(); return p?p.x:200; },
            setHeartX: function(v) { var p=window.getAntiSpiralBossPlayer&&window.getAntiSpiralBossPlayer(); if(p)p.x=Math.max(14,Math.min(386,Number(v)||200)); },
            getHeartY: function() { var p=window.getAntiSpiralBossPlayer&&window.getAntiSpiralBossPlayer(); return p?p.y:430; },
            setHeartY: function(v) { var p=window.getAntiSpiralBossPlayer&&window.getAntiSpiralBossPlayer(); if(p)p.y=Math.max(65,Math.min(486,Number(v)||430)); },
            getHeartSize: function() { var p=window.getAntiSpiralBossPlayer&&window.getAntiSpiralBossPlayer(); return p?p.size:12; },
            setHeartSize: function(v) { var p=window.getAntiSpiralBossPlayer&&window.getAntiSpiralBossPlayer(); if(p)p.size=Math.max(5,Math.min(40,Number(v)||12)); },
            getHeartHitbox: function() { var p=window.getAntiSpiralBossPlayer&&window.getAntiSpiralBossPlayer(); return p?(Number(p.hitbox)||6):6; },
            setHeartHitbox: function(v) { var p=window.getAntiSpiralBossPlayer&&window.getAntiSpiralBossPlayer(); if(p)p.hitbox=Math.max(2,Math.min(60,Number(v)||6)); },
            getHeartSpeed: function() { return 3.5*(window.getAntiSpiralBossSpeedMult?window.getAntiSpiralBossSpeedMult():1); },
            setHeartSpeed: function(v) { if(window.setAntiSpiralBossSpeedMult)window.setAntiSpiralBossSpeedMult((Number(v)||3.5)/3.5); },
            getAttacks: function() {
                var list=window.getAntiSpiralBossAttacks?window.getAntiSpiralBossAttacks().slice():[];
                if(typeof window.getAntiSpiralBossMugannBullets==="function"){var mugann=window.getAntiSpiralBossMugannBullets();if(Array.isArray(mugann))list=list.concat(mugann);}
                return list;
            },
            getBlasters: function() { return []; },
            getParticles: function() { return window.getAntiSpiralBossParticles?window.getAntiSpiralBossParticles():[]; },
            getBossMaxHp: function() { return window.getAntiSpiralBossMaxHp?window.getAntiSpiralBossMaxHp():1; },
            setBossMaxHp: function(v) { if(window.setAntiSpiralBossHp)window.setAntiSpiralBossHp(v); },
            getBossHp: function() { return window.getAntiSpiralBossHp?window.getAntiSpiralBossHp():0; },
            getBossPosition: function() { var p=window.getAntiSpiralBossPosition?window.getAntiSpiralBossPosition():{x:200,y:135}; return {x:p.x,y:p.y,id:"antispiral"}; },
            damageBoss: function(amount) {
                return typeof window.MBApplyBossDamage === "function" &&
                    window.MBApplyBossDamage(this, amount, "Gold Experience") > 0;
            },
            getPlayerHp: function() { return window.getAntiSpiralPlayerHp?window.getAntiSpiralPlayerHp():0; },
            setPlayerHp: function(v) { if(window.setAntiSpiralPlayerHp)window.setAntiSpiralPlayerHp(v); },
            getPlayerMaxHp: function() { return window.getAntiSpiralPlayerMaxHp?window.getAntiSpiralPlayerMaxHp():220; },
            addShake: function(v) { if(window.antiSpiralAddShake)window.antiSpiralAddShake(v); },
            addFlash: function(v,color) { if(window.antiSpiralAddFlash)window.antiSpiralAddFlash(v,color); },
            addFlashWhite: function(v) { if(window.antiSpiralAddFlash)window.antiSpiralAddFlash(v,"#ffffff"); },
            spawnFloatingText: function(x,y,text,color) { if(window.antiSpiralSpawnText)window.antiSpiralSpawnText(x,y,text,color); },
            playSound: function(f,t,d,v) { if(window.antiSpiralPlaySound)window.antiSpiralPlaySound(f,t,d,v); },
            addShockwave: function(x,y,color,speed,life,width) { if(window.antiSpiralAddShockwave)window.antiSpiralAddShockwave(x,y,color,speed,life,width); },
            clampHeart: function() {},
            isDodgePhase: function() { return false; }
        };
    }

    return null;
}

// Общий сборщик всех изменяемых атак для пяти типов уникальных боссов.
window.MBAntiSpiralGetAttackArrays = function(ctxB) {
    var out = [];
    function add(arr) {
        if (Array.isArray(arr) && out.indexOf(arr) < 0) out.push(arr);
    }
    if (!ctxB) return out;

    try {
        if (ctxB.type === "arena") {
            if (typeof attacks !== "undefined") add(attacks);
            if (typeof arenaBlasters !== "undefined") add(arenaBlasters);
            add(window.__mbGERUniqueTrainingAttacks);
        } else if (ctxB.type === "stone" || ctxB.type === "stoneSuper") {
            if (typeof livingStoneAttacks !== "undefined") add(livingStoneAttacks);
            if (typeof livingStoneBullets !== "undefined") add(livingStoneBullets);
            if (typeof qteBullets !== "undefined") add(qteBullets);
            if (typeof window.getLivingStoneSuperAttacks === "function") add(window.getLivingStoneSuperAttacks());
        } else if (ctxB.type === "waystar") {
            if (typeof waystarAttacks !== "undefined") add(waystarAttacks);
            if (typeof waystarEnemyBullets !== "undefined") add(waystarEnemyBullets);
            if (typeof waystarBombs !== "undefined") add(waystarBombs);
            if (typeof waystarShockwaves !== "undefined") add(waystarShockwaves);
            if (typeof waystarLightningBolts !== "undefined") add(waystarLightningBolts);
            if (typeof waystarSlashMarks !== "undefined") add(waystarSlashMarks);
            if (typeof waystarFlashBursts !== "undefined") add(waystarFlashBursts);
        } else if (ctxB.type === "rwb") {
            if (typeof window.getRWBAttacks === "function") add(window.getRWBAttacks());
            if (typeof window.getRWBShockwaves === "function") add(window.getRWBShockwaves());
        } else if (ctxB.type === "antispiral") {
            if (typeof window.getAntiSpiralBossAttacks === "function") add(window.getAntiSpiralBossAttacks());
            if (typeof window.getAntiSpiralBossMugannBullets === "function") add(window.getAntiSpiralBossMugannBullets());
        }
    } catch (e) {}

    // Antispiral's branch above has already added its two live attack arrays.
    // Calling ctxB.getAttacks() here would allocate and iterate a duplicate copy
    // on every Void/attack-compression scan.
    if (ctxB.type !== "antispiral") {
        try { if (ctxB.getAttacks) add(ctxB.getAttacks()); } catch (e) {}
        try { if (ctxB.getBlasters) add(ctxB.getBlasters()); } catch (e) {}
        try { if (ctxB.getShockwaves) add(ctxB.getShockwaves()); } catch (e) {}
    }
    return out;
};

var _mbAntiSpiralCompressedAttackStates = new Map();
var _mbAntiSpiralCompressFreezeUntil = 0;
var _mbAntiSpiralDimensionKeys = ["size", "radius", "width", "height", "thickness", "length", "maxRadius", "w", "h", "scale"];
var _mbAntiSpiralVelocityKeys = ["spd", "spdX", "spdY", "vx", "vy", "speed", "speedX", "speedY", "velocityX", "velocityY"];

function mbApplyAntiSpiralAttackCompression(ctxB) {
    if (!ctxB || typeof window.MBAntiSpiralGetAttackArrays !== "function") return;
    var arrays = window.MBAntiSpiralGetAttackArrays(ctxB);
    var wallGroups = new Set();
    for (var wi = 0; wi < arrays.length; wi++) {
        var wallList = arrays[wi];
        for (var wj = 0; wj < wallList.length; wj++) {
            var wallBlock = wallList[wj];
            if (wallBlock && wallBlock._mbWallAttackGroup) wallGroups.add(wallBlock._mbWallAttackGroup);
        }
    }
    wallGroups.forEach(function(group) {
        if (typeof window.MBExpandWallAttackPassage === "function") {
            window.MBExpandWallAttackPassage(group, "super", 0.30);
        }
    });

    var seen = new Set();
    var t = Date.now();

    for (var i = 0; i < arrays.length; i++) {
        var list = arrays[i];
        for (var j = 0; j < list.length; j++) {
            var a = list[j];
            if (!a || typeof a !== "object" || seen.has(a)) continue;
            seen.add(a);
            var state = _mbAntiSpiralCompressedAttackStates.get(a);
            if (!state) {
                state = { original: Object.create(null), applied: Object.create(null), frozen: false };
                var voidSlow = a._mbAntiVoidSlowState;
                var isWallBlock = !!a._mbWallAttackGroup;
                // Для стеновой атаки меняем ширину безопасного прохода выше,
                // сами блоки сохраняют исходные размеры.
                if (!isWallBlock) {
                    for (var d = 0; d < _mbAntiSpiralDimensionKeys.length; d++) {
                        var dk = _mbAntiSpiralDimensionKeys[d];
                        var dim = Number(a[dk]);
                        if (isFinite(dim) && dim > 0) {
                            state.original[dk] = dim;
                            a[dk] = dim * 0.7;
                            state.applied[dk] = a[dk];
                        }
                    }
                }
                for (var v = 0; v < _mbAntiSpiralVelocityKeys.length; v++) {
                    var vk = _mbAntiSpiralVelocityKeys[v];
                    var speed = Number(a[vk]);
                    if (!isFinite(speed)) continue;
                    var baseSpeed = voidSlow && voidSlow.base && Object.prototype.hasOwnProperty.call(voidSlow.base, vk)
                        ? Number(voidSlow.base[vk]) : speed;
                    if (!isFinite(baseSpeed)) baseSpeed = speed;
                    state.original[vk] = baseSpeed;
                    var compressedSpeed = baseSpeed * 0.7;
                    if (voidSlow && voidSlow.base && Object.prototype.hasOwnProperty.call(voidSlow.base, vk)) {
                        voidSlow.base[vk] = compressedSpeed;
                        compressedSpeed *= 0.7;
                        if (voidSlow.applied) voidSlow.applied[vk] = compressedSpeed;
                    }
                    if (t < _mbAntiSpiralCompressFreezeUntil) compressedSpeed = 0;
                    a[vk] = compressedSpeed;
                    state.applied[vk] = compressedSpeed;
                }
                _mbAntiSpiralCompressedAttackStates.set(a, state);
            } else if (state.frozen && t >= _mbAntiSpiralCompressFreezeUntil) {
                state.frozen = false;
                for (var vk2 = 0; vk2 < _mbAntiSpiralVelocityKeys.length; vk2++) {
                    var key2 = _mbAntiSpiralVelocityKeys[vk2];
                    if (!Object.prototype.hasOwnProperty.call(state.original, key2)) continue;
                    var currentVoid = a._mbAntiVoidSlowState;
                    var restoredSpeed = Number(state.original[key2]) * 0.7;
                    if (currentVoid && currentVoid.base && Object.prototype.hasOwnProperty.call(currentVoid.base, key2)) {
                        currentVoid.base[key2] = Number(state.original[key2]) * 0.7;
                        restoredSpeed = currentVoid.base[key2] * 0.7;
                        if (currentVoid.applied) currentVoid.applied[key2] = restoredSpeed;
                    }
                    a[key2] = restoredSpeed;
                    state.applied[key2] = restoredSpeed;
                }
            }
        }
    }

    // Пока длится стартовый импульс, останавливаем и новые, и уже существующие снаряды.
    if (t < _mbAntiSpiralCompressFreezeUntil) {
        _mbAntiSpiralCompressedAttackStates.forEach(function(state, a) {
            state.frozen = true;
            for (var k = 0; k < _mbAntiSpiralVelocityKeys.length; k++) {
                var key = _mbAntiSpiralVelocityKeys[k];
                if (!Object.prototype.hasOwnProperty.call(state.original, key)) continue;
                a[key] = 0;
                state.applied[key] = 0;
            }
        });
    }
}

function mbRestoreAntiSpiralAttackCompression() {
    _mbAntiSpiralCompressedAttackStates.forEach(function(state, a) {
        if (!a || typeof a !== "object") return;
        var voidSlow = a._mbAntiVoidSlowState;
        Object.keys(state.original).forEach(function(key) {
            if (_mbAntiSpiralVelocityKeys.indexOf(key) >= 0 &&
                voidSlow && voidSlow.base && Object.prototype.hasOwnProperty.call(voidSlow.base, key)) {
                // «БЕЗДНА» ещё активна: возвращаем её базовую скорость без множителя SUPER.
                var base = Number(state.original[key]);
                voidSlow.base[key] = base;
                var slowed = base * 0.7;
                if (voidSlow.applied) voidSlow.applied[key] = slowed;
                a[key] = slowed;
                return;
            }
            var current = Number(a[key]);
            var applied = Number(state.applied[key]);
            if (isFinite(current) && isFinite(applied) && Math.abs(current - applied) < 0.000001) {
                a[key] = state.original[key];
            }
        });
    });
    _mbAntiSpiralCompressedAttackStates.clear();
    _mbAntiSpiralCompressFreezeUntil = 0;
}

// Единая точка урона для способностей: уважает нативную логику фаз каждого босса.
function applyBossDamageToContext(ctxB, rawDamage, source) {
    if (!ctxB || typeof ctxB.getBossHp !== "function") return 0;
    if (window.__mbJoystickTrainingMode && ctxB.type === "arena") return 0;
    var damage = Math.max(0, Math.floor(Number(rawDamage) || 0));
    if (!damage) return 0;
    var before = Math.max(0, Number(ctxB.getBossHp()) || 0);
    if (before <= 0) return 0;
    var testMode = typeof window !== "undefined" && window.__mbBossTestMode;
    function modifyTestDamage(value) {
        if (testMode && typeof window.MBBossTestModifyOutgoingDamage === "function") {
            try { return Math.max(0, Number(window.MBBossTestModifyOutgoingDamage(value, 1)) || 0); } catch (e) {}
        }
        return value;
    }

    if (ctxB.type === "arena") {
        if (typeof window.MBKarsApplyDamageBonus === "function") damage = window.MBKarsApplyDamageBonus(damage);
        damage = modifyTestDamage(damage);
        if (!damage) return 0;
        arenaBossMaxHP = Math.max(0, (Number(arenaBossMaxHP) || 0) - damage);
        var dealtArena = Math.max(0, before - arenaBossMaxHP);
        if (arenaBossMaxHP <= 0 && typeof winArena === "function") winArena();
        return dealtArena;
    }
    if (ctxB.type === "kaido") {
        if (typeof window.MBKarsApplyDamageBonus === "function") damage = window.MBKarsApplyDamageBonus(damage);
        damage = modifyTestDamage(damage);
        return damage > 0 && typeof ctxB.damageBoss === "function" ? ctxB.damageBoss(damage) : 0;
    }
    if (ctxB.type === "waystar") {
        if (typeof window.MBKarsApplyDamageBonus === "function") damage = window.MBKarsApplyDamageBonus(damage);
        damage = modifyTestDamage(damage);
        if (!damage) return 0;
        ctxB.setBossMaxHp(Math.max(0, before - damage));
        return Math.max(0, before - (Number(ctxB.getBossHp()) || 0));
    }
    if (ctxB.type === "stone") {
        if (typeof damageLivingStone !== "function") return 0;
        damageLivingStone(damage);
        return Math.max(0, before - (Number(ctxB.getBossHp()) || 0));
    }
    if (ctxB.type === "stoneSuper") {
        if (typeof window.damageLivingStoneSuperBoss !== "function") return 0;
        window.damageLivingStoneSuperBoss(damage);
        return Math.max(0, before - (Number(ctxB.getBossHp()) || 0));
    }
    if (ctxB.type === "rwb") {
        if (typeof window.MBKarsApplyDamageBonus === "function") damage = window.MBKarsApplyDamageBonus(damage);
        var activeRwb = typeof window.getRWBActiveBoss === "function" ? window.getRWBActiveBoss() : null;
        if (!activeRwb && typeof window.getRWBTargets === "function") {
            var targets = (window.getRWBTargets() || []).filter(function(b) { return b && Number(b.hp) > 0; });
            var player = typeof window.getRWBPlayer === "function" ? window.getRWBPlayer() : null;
            targets.sort(function(a, b) {
                var da = player ? Math.hypot((a.x || 0) - player.x, (a.y || 0) - player.y) : 0;
                var db = player ? Math.hypot((b.x || 0) - player.x, (b.y || 0) - player.y) : 0;
                return da - db;
            });
            activeRwb = targets[0] || null;
        }
        if (!activeRwb) return 0;
        damage = modifyTestDamage(damage);
        if (!damage) return 0;
        // rwbApplySuperDamage only accepts the second phase. During the opening
        // two-boss phase, damage the selected living target directly so the native
        // updateDuel() can trigger its normal super-form transition.
        var rwbPhase = (typeof window.getRWBState === "function") ? window.getRWBState() : "";
        if (rwbPhase === "fight2" && typeof window.rwbApplySuperDamage === "function") {
            return window.rwbApplySuperDamage(damage, source || "SUPER");
        }
        var beforeRwb = Math.max(0, Number(activeRwb.hp) || 0);
        activeRwb.hp = Math.max(0, beforeRwb - damage);
        activeRwb.hitFlash = 10;
        if (activeRwb.id === "whitebeard") activeRwb.damageFlashTimer = 10;
        if (typeof window.rwbAddShockwave === "function") window.rwbAddShockwave(activeRwb.x, activeRwb.y, "#ffffff", 7, 24, 4);
        if (typeof window.rwbAddFlashWhite === "function") window.rwbAddFlashWhite(3);
        return Math.max(0, beforeRwb - activeRwb.hp);
    }
    if (ctxB.type === "antispiral") {
        if (typeof window.damageAntiSpiralBoss !== "function") return 0;
        window.damageAntiSpiralBoss(damage, source || "SUPER");
        return Math.max(0, before - (Number(ctxB.getBossHp()) || 0));
    }

    damage = modifyTestDamage(damage);
    if (damage && typeof ctxB.setBossMaxHp === "function") {
        ctxB.setBossMaxHp(Math.max(0, before - damage));
        return Math.max(0, before - (Number(ctxB.getBossHp()) || 0));
    }
    return 0;
}
window.MBApplyBossDamage = applyBossDamageToContext;

function clearZenoBossAttacks(ctxB) {
    if (!ctxB) return;
    if (ctxB.type === "kaido" && typeof window.MBKaidoClearAttacks === "function") {
        window.MBKaidoClearAttacks();
    } else if (ctxB.type === "waystar" && typeof window.MBWaystarClearBossAttacks === "function") {
        window.MBWaystarClearBossAttacks();
    } else if ((ctxB.type === "stone" || ctxB.type === "stoneSuper") &&
        typeof window.MBLivingStoneClearBossAttacks === "function") {
        window.MBLivingStoneClearBossAttacks();
    } else if (ctxB.type === "rwb" && typeof window.MBRWBClearBossAttacks === "function") {
        window.MBRWBClearBossAttacks();
    } else if (ctxB.type === "antispiral" && typeof window.MBAntiSpiralClearBossAttacks === "function") {
        window.MBAntiSpiralClearBossAttacks();
    }

    var arrays = [];
    try { if (typeof ctxB.getAttacks === "function") arrays.push(ctxB.getAttacks()); } catch (e) {}
    try { if (typeof ctxB.getBlasters === "function") arrays.push(ctxB.getBlasters()); } catch (e) {}
    try { if (typeof ctxB.getShockwaves === "function") arrays.push(ctxB.getShockwaves()); } catch (e) {}
    arrays.forEach(function (arr) {
        if (Array.isArray(arr)) arr.length = 0;
    });
}

function applyZenoEraseDamage(ctxB) {
    if (!ctxB) return 0;

    var testMode = typeof window !== "undefined" && window.__mbBossTestMode;
    function applyTestModifier(value) {
        if (testMode && typeof window.MBBossTestModifyOutgoingDamage === "function") {
            try { return Math.max(0, Number(window.MBBossTestModifyOutgoingDamage(value, 1)) || 0); } catch (e) {}
        }
        return value;
    }

    // In the first RWB phase there is no rwbActiveBoss yet: Roger and Whitebeard
    // are both targets. Handle them before reading the single-active-boss HP API.
    if (ctxB.type === "rwb") {
        var targets = typeof window.getRWBTargets === "function"
            ? (window.getRWBTargets() || []) : [];
        if (!targets.length && typeof window.getRWBActiveBoss === "function") {
            var activeTarget = window.getRWBActiveBoss();
            if (activeTarget) targets = [activeTarget];
        }
        var totalDealt = 0;
        for (var i = 0; i < targets.length; i++) {
            var target = targets[i];
            if (!target || !(Number(target.hp) > 0)) continue;
            var targetMaxHp = Math.max(0, Number(target.maxHp) || Number(target.hp) || 0);
            if (!(targetMaxHp > 0)) continue;
            var targetDamage = applyTestModifier(Math.max(1, Math.floor(targetMaxHp * 0.10)));
            if (!(targetDamage > 0)) continue;

            var dealt = 0;
            if (typeof window.rwbApplyZenoEraseDamage === "function") {
                dealt = Number(window.rwbApplyZenoEraseDamage(target.id, targetDamage)) || 0;
            } else {
                var beforeTarget = Math.max(0, Number(target.hp) || 0);
                target.hp = Math.max(0, beforeTarget - targetDamage);
                target.hitFlash = 12;
                dealt = beforeTarget - target.hp;
            }
            totalDealt += Math.max(0, dealt);
        }
        return totalDealt;
    }

    if (typeof ctxB.getBossHp !== "function") return 0;
    var maxHp = Math.max(0, Number(ctxB.getBossMaxHp && ctxB.getBossMaxHp()) || 0);
    var before = Math.max(0, Number(ctxB.getBossHp()) || 0);
    if (!(maxHp > 0) || !(before > 0)) return 0;
    var baseDamage = Math.max(1, Math.floor(maxHp * 0.10));

    if (ctxB.type === "waystar" && typeof waystarState !== "undefined" &&
        waystarState === "phase1" && typeof window.damageWaystarBoss === "function") {
        var phaseOneDamage = applyTestModifier(baseDamage);
        if (!(phaseOneDamage > 0)) return 0;
        window.damageWaystarBoss(phaseOneDamage);
        return Math.max(0, before - (Number(ctxB.getBossHp()) || 0));
    }

    if (ctxB.type === "antispiral" && typeof window.damageAntiSpiralBoss === "function") {
        // Zeno's erasure bypasses the seal shield instead of being silently absorbed by it.
        var antiDamage = applyTestModifier(baseDamage);
        if (!(antiDamage > 0)) return 0;
        window.damageAntiSpiralBoss(antiDamage, "Зено: СТИРАНИЕ", true);
        return Math.max(0, before - (Number(ctxB.getBossHp()) || 0));
    }

    return applyBossDamageToContext(ctxB, baseDamage, "Зено: СТИРАНИЕ");
}

function healBossInContext(ctxB, rawHeal) {
    if (!ctxB) return 0;
    if (window.__mbJoystickTrainingMode && ctxB.type === "arena") return 0;
    var amount = Math.max(0, Math.floor(Number(rawHeal) || 0));
    if (!amount) return 0;
    if (ctxB.type === "arena") {
        var oldArena = Math.max(0, Number(arenaBossMaxHP) || 0);
        var maxArena = Math.max(oldArena, Number(arenaBossOriginalMaxHP) || oldArena);
        arenaBossMaxHP = Math.min(maxArena, oldArena + amount);
        return arenaBossMaxHP - oldArena;
    }
    if (ctxB.type === "waystar") {
        if (typeof waystarState !== "undefined" && waystarState === "phase2" && Array.isArray(window.waystarPieces)) {
            var remaining = amount, healed = 0;
            window.waystarPieces.forEach(function(piece) {
                if (!piece || !piece.alive || remaining <= 0) return;
                var old = Math.max(0, Number(piece.hp) || 0);
                var max = Math.max(old, Number(piece.maxHp) || old);
                var add = Math.min(remaining, Math.max(0, max - old));
                piece.hp = old + add; remaining -= add; healed += add;
            });
            return healed;
        }
        var beforeWaystar = Math.max(0, Number(waystarBossHp) || 0);
        var maxWaystar = Math.max(beforeWaystar, Number(waystarBossMaxHp) || beforeWaystar);
        waystarBossHp = Math.min(maxWaystar, beforeWaystar + amount);
        return waystarBossHp - beforeWaystar;
    }
    if (ctxB.type === "stone") {
        var beforeStone = Math.max(0, Number(livingStoneBossHp) || 0);
        var maxStone = Math.max(beforeStone, Number(livingStoneBossMaxHp) || beforeStone);
        livingStoneBossHp = Math.min(maxStone, beforeStone + amount);
        return livingStoneBossHp - beforeStone;
    }
    if (ctxB.type === "stoneSuper") {
        var beforeSuper = Math.max(0, Number(ctxB.getBossHp()) || 0);
        var maxSuper = Math.max(beforeSuper, Number(ctxB.getBossMaxHp()) || beforeSuper);
        if (typeof window.setLivingStoneSuperBossHp !== "function") return 0;
        window.setLivingStoneSuperBossHp(Math.min(maxSuper, beforeSuper + amount));
        return Math.max(0, Number(ctxB.getBossHp()) || 0) - beforeSuper;
    }
    if (ctxB.type === "rwb") {
        var activeRwb = typeof window.getRWBActiveBoss === "function" ? window.getRWBActiveBoss() : null;
        if (!activeRwb && typeof window.getRWBTargets === "function") {
            var rwbTargets = (window.getRWBTargets() || []).filter(function(b) { return b && Number(b.hp) > 0; });
            var rwbPlayer = typeof window.getRWBPlayer === "function" ? window.getRWBPlayer() : null;
            rwbTargets.sort(function(a,b) {
                return (rwbPlayer ? Math.hypot((a.x||0)-rwbPlayer.x,(a.y||0)-rwbPlayer.y) : 0) -
                       (rwbPlayer ? Math.hypot((b.x||0)-rwbPlayer.x,(b.y||0)-rwbPlayer.y) : 0);
            });
            activeRwb = rwbTargets[0] || null;
        }
        if (!activeRwb) return 0;
        var beforeRwb = Math.max(0, Number(activeRwb.hp) || 0);
        var maxRwb = Math.max(beforeRwb, Number(activeRwb.maxHp) || beforeRwb);
        activeRwb.hp = Math.min(maxRwb, beforeRwb + amount);
        if (typeof window.rwbAddFlash === "function") window.rwbAddFlash(3, "#77ffbb");
        return activeRwb.hp - beforeRwb;
    }
    if (ctxB.type === "antispiral" && typeof window.healAntiSpiralBoss === "function") {
        return window.healAntiSpiralBoss(amount);
    }
    if (typeof ctxB.healBoss === "function") return ctxB.healBoss(amount) || 0;
    return 0;
}
window.MBHealBoss = healBossInContext;

// Космический Дэнди использует адаптеры контекста на уникальных аренах,
// чтобы эффекты из его рулетки не обращались к отсутствующим arena-only globals.
function runDandyBossEffect(ctxB, eff, category) {
    var name = String(eff && eff.name || "КОСМИЧЕСКАЯ УДАЧА");
    var cx = Number(ctxB.getHeartX()) || 200, cy = Number(ctxB.getHeartY()) || 250;
    var color = category === "good" ? "#55ff9b" : category === "bad" ? "#ff5b72" : "#ffd66b";
    function text(msg, col) { try { ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY()-30, msg || name, col || color); } catch(e) {} }
    function flash(power, col) { try { if(ctxB.addFlash)ctxB.addFlash(power||5,col||color); if(ctxB.addFlashWhite)ctxB.addFlashWhite(Math.max(1,Math.floor((power||5)*.55))); } catch(e) {} }
    function shake(power) { try { if(ctxB.addShake)ctxB.addShake(power||10); } catch(e) {} }
    function wave(col, amount) { try { if(ctxB.addShockwave)ctxB.addShockwave(ctxB.getHeartX(),ctxB.getHeartY(),col||color,220,0.7,Math.max(2,amount||5)); } catch(e) {} }
    function maxBossHp() { try { return Math.max(1,Number(ctxB.getBossMaxHp())||1); } catch(e) { return 1; } }
    function maxPlayerHp() { try { return Math.max(1,Number(ctxB.getPlayerMaxHp())||1); } catch(e) { return 1; } }
    function playerHp() { try { return Math.max(0,Number(ctxB.getPlayerHp())||0); } catch(e) { return 0; } }
    function setPlayerHp(v) { try { if(ctxB.setPlayerHp)ctxB.setPlayerHp(Math.max(0,Math.min(maxPlayerHp(),Number(v)||0))); } catch(e) {} }
    function damageBoss(fraction, source) {
        var amount=Math.max(1,Math.floor(maxBossHp()*fraction));
        return typeof window.MBApplyBossDamage==="function" ? window.MBApplyBossDamage(ctxB,amount,source||("Дэнди: "+name)) : 0;
    }
    function healBoss(fraction) {
        return typeof window.MBHealBoss==="function" ? window.MBHealBoss(ctxB,Math.max(1,Math.floor(maxBossHp()*fraction))) : 0;
    }
    function attacks() {
        var result=[];
        try { var a=ctxB.getAttacks(); if(Array.isArray(a))result.push(a); } catch(e) {}
        try { var b=ctxB.getBlasters?ctxB.getBlasters():[]; if(Array.isArray(b)&&result.indexOf(b)<0)result.push(b); } catch(e) {}
        return result;
    }
    function clearAttacks(keepBombs) {
        attacks().forEach(function(list) {
            for(var i=list.length-1;i>=0;i--) {
                var a=list[i]||{};
                if(a.type==="rainbow")continue;
                var isBomb=a.type==="bomb"||a.kind==="bomb"||/bomb/i.test(String(a.type||a.kind||""));
                if(keepBombs&&isBomb)continue;
                list.splice(i,1);
            }
        });
    }
    function withSpeed(mult, duration) {
        var old;
        try { old=Number(ctxB.getHeartSpeed())||1; ctxB.setHeartSpeed(Math.max(.05,old*mult)); } catch(e) { old=1; }
        flash(3,color);
        setTimeout(function() {
            var now=(typeof getBossContext==="function")?getBossContext():null;
            if(!now||now.type!==ctxB.type)return;
            try { ctxB.setHeartSpeed(old); } catch(e) {}
        },duration);
    }
    function withHeartScale(sizeMult, hitboxMult, duration) {
        var oldSize=13, oldHit=6;
        try { oldSize=Number(ctxB.getHeartSize())||13; ctxB.setHeartSize(oldSize*sizeMult); } catch(e) {}
        try { oldHit=Number(ctxB.getHeartHitbox())||6; ctxB.setHeartHitbox(oldHit*hitboxMult); } catch(e) {}
        flash(4,color);
        setTimeout(function() {
            var now=(typeof getBossContext==="function")?getBossContext():null;
            if(!now||now.type!==ctxB.type)return;
            try { ctxB.setHeartSize(oldSize); } catch(e) {}
            try { ctxB.setHeartHitbox(oldHit); } catch(e) {}
        },duration);
    }
    function healPlayer(fraction) { var before=playerHp();setPlayerHp(before+Math.floor(maxPlayerHp()*fraction));return playerHp()-before; }
    function damagePlayer(fraction) { var before=playerHp();setPlayerHp(before-Math.max(1,Math.floor(maxPlayerHp()*fraction)));return before-playerHp(); }
    function scaleAttacks(mult,duration) {
        var snapshots=[];
        attacks().forEach(function(list){list.forEach(function(a){
            if(!a||typeof a!=="object"||a.type==="rainbow")return;
            var snap={obj:a};
            ["vx","vy","spd","spdY","velocityX","velocityY"].forEach(function(k){if(typeof a[k]==="number"){snap[k]=a[k];a[k]*=mult;}});
            if(Object.keys(snap).length>1)snapshots.push(snap);
        });});
        flash(4,color);
        if(duration>0)setTimeout(function(){
            var now=(typeof getBossContext==="function")?getBossContext():null;
            if(!now||now.type!==ctxB.type)return;
            snapshots.forEach(function(snap){Object.keys(snap).forEach(function(k){if(k!=="obj")snap.obj[k]=snap[k];});});
        },duration);
    }
    function pullOrPush(power, direction) {
        attacks().forEach(function(list){list.forEach(function(a){
            if(!a||typeof a!=="object"||a.type==="rainbow"||!isFinite(Number(a.x))||!isFinite(Number(a.y)))return;
            var dx=ctxB.getHeartX()-a.x,dy=ctxB.getHeartY()-a.y,d=Math.hypot(dx,dy)||1;
            var sign=direction==="push"?-1:1;
            a.vx=(Number(a.vx)||Number(a.spd)||0)+sign*dx/d*power;
            a.vy=(Number(a.vy)||Number(a.spdY)||0)+sign*dy/d*power;
            if(typeof a.spd==="number")a.spd=a.vx;
            if(typeof a.spdY==="number")a.spdY=a.vy;
        });});
    }

    // Direct damage/healing outcomes are routed through the boss-specific handlers.
    if (name === "-25% HP БОССА") { damageBoss(.25); wave("#ffdd00",9); flash(8,color); return; }
    if (name === "РЫВОК ДЕКУ") { damageBoss(.06); clearAttacks(false); wave("#44ff44",8); shake(12); return; }
    if (name === "РАЗЛОМ ДЕКУ") { for(var di=0;di<4;di++)damageBoss(.02);clearAttacks(false);wave("#44ff44",10);shake(16);return; }
    if (name === "ГАЛАКТИЧЕСКИЙ УДАР") { damageBoss(.08);clearAttacks(false);wave("#8844ff",12);shake(24);return; }
    if (name === "СТИРАНИЕ ЗЕНО") { damageBoss(.10);clearAttacks(false);flash(18,"#ff00ff");wave("#ff00ff",10);return; }
    if (name === "+30% HP БОССА") { var bh=healBoss(.30);text("БОСС ВОССТАНОВИЛ "+bh+" HP","#ff6878");flash(6,"#ff4455");return; }

    if (name === "ПОЛНОЕ ИСЦЕЛЕНИЕ") { setPlayerHp(maxPlayerHp());clearAttacks(false);flash(9,"#44ff44");wave("#44ff44",8);return; }
    if (name === "СВЯТОЕ БЛАГОСЛОВЕНИЕ") { healPlayer(.50);flash(9,"#ffffcc");wave("#ffffcc",8);return; }
    if (name === "ПОТЕРЯ 25% HP") { damagePlayer(.25);flash(12,"#ff0000");shake(15);return; }
    if (name === "РЕГЕНЕРАЦИЯ (5с)" || name === "РЕГЕН БОРОСА (5с)") {
        var regenMs=name==="РЕГЕН БОРОСА (5с)"?1000:500, regenAmount=name==="РЕГЕН БОРОСА (5с)" ? 0.06 : 0.03, ticks=Math.floor(5000/regenMs), done=0;
        var timer=setInterval(function(){var now=(typeof getBossContext==="function")?getBossContext():null;if(!now||now.type!==ctxB.type||done>=ticks){clearInterval(timer);return;}healPlayer(regenAmount);done++;},regenMs);
        flash(6,"#66ff66");return;
    }
    if (name === "ВАМПИРИЗМ (6с)") {
        var vampDone=0, vampTimer=setInterval(function(){var now=(typeof getBossContext==="function")?getBossContext():null;if(!now||now.type!==ctxB.type||vampDone>=12){clearInterval(vampTimer);return;}healPlayer(.015);vampDone++;},500);
        _superState.vampirism=6;flash(7,"#ff0044");return;
    }
    if (name === "ЯРОСТЬ КАЙДО (8с)") {
        var oldBonus=Number(_superState.kaidoDmgBonus)||1;
        _superState.kaidoBuffActive=true;_superState.kaidoDmgReduction=true;_superState.kaidoDmgBonus=1.8;
        healPlayer(.08);withSpeed(1.5,8000);flash(10,"#ff4500");
        setTimeout(function(){var now=(typeof getBossContext==="function")?getBossContext():null;if(!now||now.type!==ctxB.type)return;_superState.kaidoBuffActive=false;_superState.kaidoDmgReduction=false;_superState.kaidoDmgBonus=oldBonus;},8000);return;
    }
    if (name === "ТРОЙНОЙ УРОН (4с)") { _superState.dandyVulnerable={mult:3,timer:4};flash(6,"#ff2222");return; }
    if (name === "НЕУЯЗВИМОСТЬ (4с)" || name === "УЛЬТРА-ИНСТИНКТ (3с)" || name === "НЕУЯЗВИМОСТЬ УСОППА (3с)") {
        _superState.dandyInvuln=true;_superState.usoppInvuln=true;var invMs=name==="НЕУЯЗВИМОСТЬ УСОППА (3с)"?3000:name==="УЛЬТРА-ИНСТИНКТ (3с)"?3000:4000;
        withSpeed(name==="УЛЬТРА-ИНСТИНКТ (3с)"?3:1,invMs);flash(9,"#ffff00");
        setTimeout(function(){var now=(typeof getBossContext==="function")?getBossContext():null;if(!now||now.type!==ctxB.type)return;_superState.dandyInvuln=false;_superState.usoppInvuln=false;},invMs);return;
    }

    if (name === "ОЧИСТКА АТАК" || name === "ГЛОБАЛЬНЫЙ ЩИТ") { clearAttacks(false);flash(8,"#00ffcc");wave("#00ffcc",12);return; }
    if (name === "ВЗРЫВ ВСЕХ БОМБ") {
        attacks().forEach(function(list){list.forEach(function(a){if(a&&(a.type==="bomb"||a.kind==="bomb")){a.timer=0;a.life=0;}});});
        flash(7,"#ff8800");wave("#ff8800",8);return;
    }
    if (name === "УДВОЕНИЕ АТАК") {
        attacks().forEach(function(list){var count=list.length;for(var i=0;i<count&&list.length<120;i++){var a=list[i];if(a&&a.type!=="rainbow"&&a.type!=="bomb"&&a.kind!=="bomb"){var clone={};Object.keys(a).forEach(function(k){clone[k]=a[k];});clone.x=(Number(a.x)||0)+(Math.random()-.5)*22;clone.y=(Number(a.y)||0)+(Math.random()-.5)*22;clone.hit=false;list.push(clone);}}});
        flash(7,"#ff8800");wave("#ff8800",8);return;
    }
    if (name === "ЧЕРНАЯ ДЫРА" || name === "МАГНИТ АТАК") { pullOrPush(6,"pull");flash(8,"#7755ff");wave("#111111",14);return; }
    if (name === "УРАГАН ВСЕМОГУЩЕГО") { pullOrPush(7,"push");flash(7,"#00ffff");wave("#00ffff",12);return; }
    if (name === "ЗАМЕДЛЕНИЕ АТАК (6с)") { scaleAttacks(.3,6000);flash(6,"#aaaaff");return; }
    if (name === "ЗАМОРОЗКА АТАК") { scaleAttacks(.2,3000);flash(8,"#88ccff");return; }
    if (name === "ОСТАНОВКА ВРЕМЕНИ (2с)") { scaleAttacks(.01,2000);flash(14,"#ffffff");return; }
    if (name === "УСКОРЕНИЕ АТАК x2 (8с)") { scaleAttacks(2,8000);flash(6,"#ff8800");return; }
    if (name === "СКОРОСТЬ x2 (6с)") { withSpeed(2,6000);return; }
    if (name === "СКОРОСТЬ x0.3 (8с)") { withSpeed(.3,8000);return; }
    if (name === "ПРОКЛЯТИЕ СКОРОСТИ") { withSpeed(.6,8000);return; }
    if (name === "МИНИ-СЕРДЦЕ (5с)" || name === "НЕВИДИМОСТЬ (3с)") { withHeartScale(.45,.45,name==="МИНИ-СЕРДЦЕ (5с)"?5000:3000);return; }
    if (name === "ХИТБОКС x3 (6с)") { withHeartScale(1,3,6000);return; }
    if (name === "ВСЕМОГУЩИЙ (10с)") { withHeartScale(2,2,10000);_superState.allmightDmgMult=3;setTimeout(function(){var now=(typeof getBossContext==="function")?getBossContext():null;if(now&&now.type===ctxB.type)_superState.allmightDmgMult=1;},10000);flash(10,"#ffd700");return; }
    if (name === "НИКА (6с)") { withHeartScale(2,2,6000);_superState.nikaActive=true;_superState.nikaDmgMult=1.5;withSpeed(1.3,6000);setTimeout(function(){var now=(typeof getBossContext==="function")?getBossContext():null;if(now&&now.type===ctxB.type){_superState.nikaActive=false;_superState.nikaDmgMult=1;}},6000);return; }
    if (name === "ПУЛЬС") {
        var pulseCount=0,baseSize=Number(ctxB.getHeartSize())||13,pulseTimer=setInterval(function(){var now=(typeof getBossContext==="function")?getBossContext():null;if(!now||now.type!==ctxB.type||pulseCount>=10){clearInterval(pulseTimer);try{ctxB.setHeartSize(baseSize);}catch(e){}return;}try{ctxB.setHeartSize(pulseCount%2?baseSize:baseSize*1.4);}catch(e){}pulseCount++;},200);
        flash(4,color);return;
    }
    if (name === "ТЕЛЕПОРТ В ЦЕНТР" || name === "СЛУЧАЙНЫЙ ТЕЛЕПОРТ" || name === "ТЕЛЕПОРТ ГАРОУ") {
        var tx=name==="ТЕЛЕПОРТ В ЦЕНТР"?200:(name==="ТЕЛЕПОРТ ГАРОУ"&&_superState.positionHistory&&_superState.positionHistory.length?_superState.positionHistory[0].x:40+Math.random()*320);
        var ty=name==="ТЕЛЕПОРТ В ЦЕНТР"?330:(name==="ТЕЛЕПОРТ ГАРОУ"&&_superState.positionHistory&&_superState.positionHistory.length?_superState.positionHistory[0].y:100+Math.random()*320);
        try{ctxB.setHeartX(tx);ctxB.setHeartY(ty);if(ctxB.clampHeart)ctxB.clampHeart();}catch(e){}
        flash(8,"#00ffff");wave("#00ffff",8);return;
    }
    if (name === "ГРАВИТАЦИЯ (4с)") {
        var oldY=Number(ctxB.getHeartY())||300;try{ctxB.setHeartY(465);if(ctxB.clampHeart)ctxB.clampHeart();}catch(e){}
        setTimeout(function(){var now=(typeof getBossContext==="function")?getBossContext():null;if(!now||now.type!==ctxB.type)return;try{ctxB.setHeartY(oldY);if(ctxB.clampHeart)ctxB.clampHeart();}catch(e){}},4000);
        flash(6,"#8888ff");return;
    }
    if (name === "ТЕНЕВОЕ ПРАВЛЕНИЕ (6с)" || name === "СЖАТИЕ АНТИ-СПИРАЛИ (6с)") {
        _superState.imAuraActive=name==="ТЕНЕВОЕ ПРАВЛЕНИЕ (6с)";
        if(name==="СЖАТИЕ АНТИ-СПИРАЛИ (6с)"){_superState.antispiralActive=true;withHeartScale(.7,.7,6000);withSpeed(.7,6000);scaleAttacks(.7,6000);}
        setTimeout(function(){var now=(typeof getBossContext==="function")?getBossContext():null;if(!now||now.type!==ctxB.type)return;_superState.imAuraActive=false;_superState.antispiralActive=false;_superState.antispiralShrinkAttacks=false;},6000);
        flash(8,"#aaddff");return;
    }
    if (name === "100% ДЕКУ (8с)") { _superState.dekusActive=true;_superState.dekusDmgMult=2;withSpeed(3,8000);setTimeout(function(){var now=(typeof getBossContext==="function")?getBossContext():null;if(!now||now.type!==ctxB.type)return;_superState.dekusActive=false;_superState.dekusDmgMult=1;},8000);flash(8,"#44ff44");return; }

    // Effects that are visual or only meaningful on the ordinary arena still get a
    // useful, non-crashing boss equivalent rather than writing arena-only variables.
    if (category === "good") { healPlayer(.05);clearAttacks(false);withSpeed(1.15,4000);wave("#44ff99",8); }
    else if (category === "bad") { if(Math.random()<.5)damagePlayer(.05);else healBoss(.05);scaleAttacks(1.3,3500);shake(12); }
    else { flash(6,color);if(Math.random()<.35){try{ctxB.setHeartX(40+Math.random()*320);ctxB.setHeartY(100+Math.random()*320);if(ctxB.clampHeart)ctxB.clampHeart();}catch(e){}}wave(color,6); }
}
 
// ====== ВСПОМОГАТЕЛЬНЫЕ ======
function drawHakiLightning(x, y, maxDist, alpha, widthMod, customColor) {
    if (widthMod === undefined) widthMod = 1;
    if (customColor === undefined) customColor = "#ff0000";
    if (!ctx) return;
    ctx.save(); ctx.globalAlpha = alpha;
    var angle = Math.random() * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(x, y);
    var cx = x, cy = y;
    var steps = 4 + Math.floor(Math.random() * 5);
    for (var i = 0; i < steps; i++) { angle += (Math.random() - 0.5) * 2.0; cx += Math.cos(angle) * (maxDist / steps); cy += Math.sin(angle) * (maxDist / steps); ctx.lineTo(cx, cy); }
    ctx.strokeStyle = customColor; ctx.lineWidth = 6 * widthMod; ctx.shadowColor = customColor; ctx.shadowBlur = 20; ctx.stroke();
    ctx.strokeStyle = "#000000"; ctx.lineWidth = 2 * widthMod; ctx.shadowBlur = 0; ctx.stroke(); ctx.restore();
}

function addShockwaveRing(x, y, color, speed, maxLife, width) {
    if (width === undefined) width = 4;
    _superState.rings.push({ x: x, y: y, radius: 10, color: color, speed: speed, life: maxLife, maxLife: maxLife, width: width });
}

function drawLightningBolt(x1, y1, x2, y2, color, alpha, width, innerColor) {
    if (width === undefined) width = 2;
    if (!ctx) return;
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.strokeStyle = color; ctx.lineWidth = width * alpha;
    ctx.shadowColor = innerColor ? innerColor : color; ctx.shadowBlur = innerColor ? 15 * alpha : 12 * alpha;
    ctx.beginPath(); ctx.moveTo(x1, y1);
    var segments = 5, pts = [];
    for (var i = 1; i < segments; i++) { var t = i / segments; pts.push({ x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 15, y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 15 }); }
    for (var p of pts) ctx.lineTo(p.x, p.y);
    ctx.lineTo(x2, y2); ctx.stroke();
    if (innerColor) { ctx.strokeStyle = innerColor; ctx.lineWidth = (width * 0.4) * alpha; ctx.shadowBlur = 0; ctx.beginPath(); ctx.moveTo(x1, y1); for (var p of pts) ctx.lineTo(p.x, p.y); ctx.lineTo(x2, y2); ctx.stroke(); }
    ctx.restore();
}

function drawSaitamaArm(f, hx, hy, hSize) {
    if (!ctx || !f || f.owner !== "Сайтама") return;

    // Плечо крепится справа от сердечка, как рука персонажа, а не выходит из его центра.
    var start = {
        x: hx + Math.max(7, (Number(hSize) || 14) * 0.78),
        y: hy - Math.max(1, (Number(hSize) || 14) * 0.12)
    };
    var end = { x: f.x, y: f.y + f.size * 0.38 };
    var dx = end.x - start.x;
    var dy = end.y - start.y;
    var length = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / length;
    var ny = dx / length;

    // В начале локоть собран, затем рука распрямляется вместе с движением кулака.
    var punchProgress = Math.max(0, Math.min(1, (Number(f.age) || 0) / 13));
    var sway = Math.sin(performance.now() / 155 + (f.armPhase || 0)) * (1.2 + (1 - punchProgress) * 2.2);
    var bend = (1 - punchProgress) * Math.min(23, Math.max(8, length * 0.09)) + sway;
    var elbow = {
        x: start.x + dx * 0.51 + nx * bend,
        y: start.y + dy * 0.51 + ny * bend
    };
    var upperC1 = {
        x: start.x + dx * 0.2 + nx * bend * 0.34,
        y: start.y + dy * 0.2 + ny * bend * 0.34
    };
    var upperC2 = {
        x: elbow.x - dx * 0.17 + nx * bend * 0.22,
        y: elbow.y - dy * 0.17 + ny * bend * 0.22
    };
    var lowerC1 = {
        x: elbow.x + dx * 0.16 - nx * bend * 0.18,
        y: elbow.y + dy * 0.16 - ny * bend * 0.18
    };
    var lowerC2 = {
        x: end.x - dx * 0.2 - nx * bend * 0.08,
        y: end.y - dy * 0.2 - ny * bend * 0.08
    };
    var baseWidth = Math.max(9, Math.min(16, (Number(hSize) || 14) * 0.88));
    var alpha = f.life > 10 ? 1 : Math.max(0, f.life / 10);

    function drawSuitSegment(from, to, c1, c2, width, highlightOffset) {
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, to.x, to.y);
        ctx.strokeStyle = "#815000";
        ctx.lineWidth = width + 5;
        ctx.shadowColor = "#e7a900";
        ctx.shadowBlur = 8;
        ctx.stroke();

        var gradient = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
        gradient.addColorStop(0, "#fff39a");
        gradient.addColorStop(0.24, "#ffdc45");
        gradient.addColorStop(0.62, "#ffc51b");
        gradient.addColorStop(1, "#e99b00");
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, to.x, to.y);
        ctx.strokeStyle = gradient;
        ctx.lineWidth = width;
        ctx.shadowBlur = 2;
        ctx.stroke();

        var tx = to.x - from.x;
        var ty = to.y - from.y;
        var segmentLength = Math.sqrt(tx * tx + ty * ty) || 1;
        var lightX = -ty / segmentLength * highlightOffset;
        var lightY = tx / segmentLength * highlightOffset;
        ctx.beginPath();
        ctx.moveTo(from.x + lightX, from.y + lightY);
        ctx.bezierCurveTo(
            c1.x + lightX, c1.y + lightY,
            c2.x + lightX, c2.y + lightY,
            to.x + lightX, to.y + lightY
        );
        ctx.strokeStyle = "rgba(255, 255, 210, 0.82)";
        ctx.lineWidth = Math.max(1.5, width * 0.2);
        ctx.shadowBlur = 0;
        ctx.stroke();

        // Короткие поперечные складки повторяют изгиб рукава.
        for (var k = 1; k <= 2; k++) {
            var t = k / 3;
            var u = 1 - t;
            var px = u*u*u*from.x + 3*u*u*t*c1.x + 3*u*t*t*c2.x + t*t*t*to.x;
            var py = u*u*u*from.y + 3*u*u*t*c1.y + 3*u*t*t*c2.y + t*t*t*to.y;
            var vx = 3*u*u*(c1.x-from.x) + 6*u*t*(c2.x-c1.x) + 3*t*t*(to.x-c2.x);
            var vy = 3*u*u*(c1.y-from.y) + 6*u*t*(c2.y-c1.y) + 3*t*t*(to.y-c2.y);
            var tangentLength = Math.sqrt(vx*vx + vy*vy) || 1;
            var foldX = -vy / tangentLength;
            var foldY = vx / tangentLength;
            ctx.beginPath();
            ctx.moveTo(px - foldX * width * 0.25, py - foldY * width * 0.25);
            ctx.lineTo(px + foldX * width * 0.25, py + foldY * width * 0.25);
            ctx.strokeStyle = "rgba(153, 94, 0, 0.42)";
            ctx.lineWidth = 1.4;
            ctx.stroke();
        }
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Округлая плечевая часть костюма закрывает место крепления руки к сердечку.
    var shoulderR = baseWidth * 0.78;
    var shoulderGrad = ctx.createRadialGradient(
        start.x - shoulderR * 0.28, start.y - shoulderR * 0.36, 1,
        start.x, start.y, shoulderR * 1.35
    );
    shoulderGrad.addColorStop(0, "#fff8bf");
    shoulderGrad.addColorStop(0.48, "#ffdc43");
    shoulderGrad.addColorStop(1, "#d98a00");
    ctx.beginPath();
    ctx.ellipse(start.x, start.y, shoulderR * 0.95, shoulderR * 0.82, Math.atan2(dy, dx), 0, Math.PI * 2);
    ctx.fillStyle = shoulderGrad;
    ctx.strokeStyle = "#815000";
    ctx.lineWidth = 2;
    ctx.shadowColor = "#e7a900";
    ctx.shadowBlur = 7;
    ctx.fill();
    ctx.stroke();

    // Плечо и предплечье остаются двумя отдельными, подвижными частями.
    drawSuitSegment(start, elbow, upperC1, upperC2, baseWidth * 1.02, 2.1);
    drawSuitSegment(elbow, end, lowerC1, lowerC2, baseWidth * 0.9, 1.7);

    // Локоть соединяет сегменты, но не выглядит отдельным круглым шарниром.
    var jointR = baseWidth * 0.42;
    var jointGrad = ctx.createRadialGradient(
        elbow.x - jointR * 0.3, elbow.y - jointR * 0.35, 1,
        elbow.x, elbow.y, jointR * 1.25
    );
    jointGrad.addColorStop(0, "#fff3a0");
    jointGrad.addColorStop(0.55, "#ffcf2d");
    jointGrad.addColorStop(1, "#bd7800");
    ctx.beginPath();
    ctx.ellipse(elbow.x, elbow.y, jointR * 0.9, jointR * 0.72, Math.atan2(dy, dx), 0, Math.PI * 2);
    ctx.fillStyle = jointGrad;
    ctx.strokeStyle = "#815000";
    ctx.lineWidth = 1.7;
    ctx.fill();
    ctx.stroke();

    // Жёлтая манжета переходит в красную перчатку.
    ctx.beginPath();
    ctx.moveTo(end.x - nx * baseWidth * 0.58, end.y - ny * baseWidth * 0.58);
    ctx.lineTo(end.x + nx * baseWidth * 0.58, end.y + ny * baseWidth * 0.58);
    ctx.strokeStyle = "#b97800";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(end.x - nx * baseWidth * 0.42, end.y - ny * baseWidth * 0.42);
    ctx.lineTo(end.x + nx * baseWidth * 0.42, end.y + ny * baseWidth * 0.42);
    ctx.strokeStyle = "rgba(255, 245, 180, 0.95)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
}
function drawFist(f) {
    if (!ctx) return;
    var alpha = f.life > 10 ? 1 : f.life / 10;
    ctx.save(); ctx.globalAlpha = alpha;
    if (f.owner === "Сайтама") { var gradFire = ctx.createLinearGradient(f.x, f.y, f.x, f.y + 100); gradFire.addColorStop(0, "rgba(255,100,0,0.8)"); gradFire.addColorStop(0.5, "rgba(255,200,0,0.4)"); gradFire.addColorStop(1, "rgba(255,0,0,0)"); ctx.fillStyle = gradFire; ctx.beginPath(); ctx.moveTo(f.x - f.size/2, f.y); ctx.lineTo(f.x, f.y + 120); ctx.lineTo(f.x + f.size/2, f.y); ctx.closePath(); ctx.fill(); }
    ctx.translate(f.x, f.y); var s = f.size;
    if (f.owner === "Сайтама") {
        ctx.scale(1.3, 1.3);

        // Масштабная золотая аура вокруг летящего кулака.
        var punchAge = Math.max(0, Number(f.age) || 0);
        var glowRadius = s * 2.85;
        var glow = ctx.createRadialGradient(0, -s * 0.18, s * 0.12, 0, -s * 0.18, glowRadius);
        glow.addColorStop(0, "rgba(255,255,225,0.82)");
        glow.addColorStop(0.18, "rgba(255,230,110,0.48)");
        glow.addColorStop(0.48, "rgba(255,160,20,0.22)");
        glow.addColorStop(1, "rgba(255,95,0,0)");
        ctx.save();
        ctx.globalAlpha *= 0.86;
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, -s * 0.18, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        // Два пульсирующих кольца давления, расходящихся от кулака.
        var ringPhase = (punchAge % 20) / 20;
        for (var ring = 0; ring < 2; ring++) {
            var phase = (ringPhase + ring * 0.5) % 1;
            var radius = s * (1.05 + phase * 2.05);
            ctx.beginPath();
            ctx.ellipse(0, -s * 0.12, radius * 0.9, radius * 1.18, 0, 0, Math.PI * 2);
            ctx.strokeStyle = ring === 0
                ? "rgba(255,248,190," + ((1 - phase) * 0.9) + ")"
                : "rgba(255,135,20," + ((1 - phase) * 0.72) + ")";
            ctx.lineWidth = Math.max(2, s * (0.075 - phase * 0.035));
            ctx.shadowColor = "#ffd23f";
            ctx.shadowBlur = 18 * (1 - phase);
            ctx.stroke();
        }

        // Длинные расходящиеся шлейфы позади удара.
        ctx.lineCap = "round";
        for (var ray = 0; ray < 9; ray++) {
            var spread = (ray - 4) / 4;
            var rayStartX = spread * s * 0.78;
            var rayStartY = s * (0.35 + Math.abs(spread) * 0.12);
            var rayEndX = spread * s * (1.25 + (ray % 3) * 0.16);
            var rayEndY = s * (1.65 + (ray % 4) * 0.31);
            ctx.beginPath();
            ctx.moveTo(rayStartX, rayStartY);
            ctx.quadraticCurveTo(rayStartX * 1.2, rayStartY + s * 0.48, rayEndX, rayEndY);
            ctx.strokeStyle = ray % 3 === 0 ? "rgba(255,255,220,0.9)" :
                (ray % 2 ? "rgba(255,205,55,0.82)" : "rgba(255,105,20,0.75)");
            ctx.lineWidth = ray % 3 === 0 ? 4.5 : 2.5;
            ctx.shadowColor = "#ffb52e";
            ctx.shadowBlur = 13;
            ctx.stroke();
        }

        // Короткие боковые всплески энергии вокруг перчатки.
        for (var spark = 0; spark < 6; spark++) {
            var angle = (spark / 6) * Math.PI * 2 + punchAge * 0.055;
            var inner = s * 0.62;
            var outer = s * (1.0 + (spark % 2) * 0.28);
            ctx.beginPath();
            ctx.moveTo(Math.cos(angle) * inner, -s * 0.2 + Math.sin(angle) * inner);
            ctx.lineTo(Math.cos(angle) * outer, -s * 0.2 + Math.sin(angle) * outer);
            ctx.strokeStyle = spark % 2 ? "rgba(255,255,220,0.95)" : "rgba(255,176,35,0.9)";
            ctx.lineWidth = 3;
            ctx.shadowColor = "#fff0a0";
            ctx.shadowBlur = 12;
            ctx.stroke();
        }
        ctx.restore();
    }
    ctx.shadowColor = f.owner === "Гарп" ? "#4444ff" : "#ff0000"; ctx.shadowBlur = f.owner === "Гарп" ? 40 : 50;
    if (f.owner === "Гарп") { for (var i = 0; i < 15; i++) { ctx.fillStyle = "rgba(255, 255, 255, " + (Math.random() * 0.8) + ")"; ctx.beginPath(); ctx.arc((Math.random() - 0.5) * s * 2, (Math.random() - 0.5) * s * 2.4, 1 + Math.random() * 2, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = "#1111aa"; ctx.fillRect(-s, -s * 1.2, s * 2, s * 2.4); ctx.fillStyle = "#3333ff"; ctx.fillRect(-s * 0.6, -s * 1.2, s * 0.3, s * 2.4); ctx.fillRect(s * 0.3, -s * 1.2, s * 0.3, s * 2.4); ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4; }
    else { ctx.fillStyle = "#cc0000"; ctx.fillRect(-s, -s * 1.2, s * 2, s * 2.4); ctx.fillStyle = "#ff3333"; ctx.fillRect(-s * 0.7, -s * 1.2, s * 0.4, s * 2.4); ctx.fillRect(s * 0.3, -s * 1.2, s * 0.4, s * 2.4); ctx.fillStyle = "#880000"; ctx.fillRect(-s, s * 0.8, s * 2, s * 0.4); ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4; }
    ctx.shadowBlur = 0; ctx.strokeRect(-s, -s * 1.2, s * 2, s * 2.4);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold " + (s * 0.5) + "px monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.shadowColor = "#000"; ctx.shadowBlur = 6; ctx.fillText(f.owner === "Гарп" ? "ГАЛАКТИКА" : "УДАР", 0, 0); ctx.restore();
}

function drawCircleMarker(x, y, color, alpha, radius) {
    if (radius === undefined) radius = 25;
    if (!ctx) return;
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.shadowColor = color; ctx.shadowBlur = 20;
    ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    var pulse = 1 + Math.sin(performance.now() / 100) * 0.3;
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 6 * pulse, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

function drawGarouTrail() {
    var mainCard = getMainCard();
    if (!mainCard || mainCard.name !== "Космический Гароу") return;
    var history = _superState.positionHistory;
    if (!ctx || !history || history.length < 2) return;
    ctx.save();
    // Рисуем каждый второй сегмент простым штрихом: без градиента,
    // размытия и случайных искр на каждом кадре.
    ctx.lineCap = "round";
    for (var i = 2; i < history.length; i += 2) {
        var p1 = history[i - 2], p2 = history[i];
        var alpha = Math.max(0, 1 - (performance.now() - p2.time) / 2200);
        if (alpha <= 0) continue;
        ctx.globalAlpha = alpha * 0.42;
        ctx.strokeStyle = "#8b45ad";
        ctx.lineWidth = Math.max(1, 4 * alpha);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
    }
    ctx.restore();
}

function drawBeerBottle(x, y, alpha, isDrinking) {
    if (!ctx) return;
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y - 30);
    if (isDrinking) { var tilt = Math.abs(Math.sin(performance.now() / 150)) * (Math.PI / 2.5); ctx.rotate(tilt); if (Math.random() < 0.25) { _superState.rings.push({x: x + 15, y: y - 30, radius: 2, color: "#D2691E", speed: 0.5, life: 15, maxLife: 15, width: 2}); } }
    ctx.fillStyle = "rgba(0,0,0,0.3)"; ctx.fillRect(-6, -12, 14, 22); ctx.fillStyle = "#8B4513"; ctx.fillRect(-8, -15, 16, 28); ctx.fillStyle = "#D2691E"; ctx.fillRect(-6, -20, 12, 8); ctx.fillStyle = "#FFD700"; ctx.fillRect(-5, -24, 10, 6); ctx.fillStyle = "#FFD700"; ctx.fillRect(-6, -5, 12, 10); ctx.fillStyle = "#000"; ctx.font = "bold 6px monospace"; ctx.textAlign = "center"; ctx.fillText("BEER", 0, 2); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.strokeRect(-8, -15, 16, 28);
    for (var i = 0; i < 3; i++) { var bx = -4 + Math.random() * 10, by = -10 - Math.random() * 10; ctx.fillStyle = "#fff"; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(bx, by, 1.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
}

function drawAllMightHeart(hx, hy, size) {
    if (!ctx) return;
    ctx.save(); ctx.translate(hx, hy - 2);
    var pulse = 1.0 + Math.abs(Math.sin(performance.now() / 140)) * 0.15;
    var glowGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, size * 4.5); glowGrad.addColorStop(0, 'rgba(0, 100, 255, 0.8)'); glowGrad.addColorStop(0.4, 'rgba(255, 215, 0, 0.6)'); glowGrad.addColorStop(0.7, 'rgba(255, 0, 0, 0.5)'); glowGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glowGrad; ctx.beginPath(); ctx.arc(0, 2, size * 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.scale(pulse, pulse);
    var heartGrad = ctx.createLinearGradient(0, -size, 0, size); heartGrad.addColorStop(0, '#0055ff'); heartGrad.addColorStop(0.5, '#ffd700'); heartGrad.addColorStop(1, '#ff0000');
    ctx.fillStyle = heartGrad; ctx.shadowColor = "#ffffff"; ctx.shadowBlur = 20; var hs = size * 0.8;
    ctx.beginPath(); ctx.arc(-hs/2, -hs/3, hs/2, Math.PI, 0); ctx.arc(hs/2, -hs/3, hs/2, Math.PI, 0); ctx.lineTo(0, hs); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = Math.sin(performance.now()/50) > 0 ? "#ffffff" : "#ffaaaa"; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
}

// ====== DIO OVER HEAVEN ======
function isDioOverHeavenCard(card) {
    return !!(card && (card.name === "ДИО Over Heaven" || card.dioGiftVariant === true));
}

function isDioOverHeavenMain() {
    try {
        var c = getMainCard();
        var testUltimate = typeof window !== "undefined" && window.__mbBossTestMode &&
            window.__mbBossTestAbilityMode === "ultimate";
        return !!(isDioOverHeavenCard(c) &&
            (testUltimate || typeof hasMasteryAbility !== "function" || hasMasteryAbility(c)));
    } catch(e) { return false; }
}
window.isDioOverHeavenCard = isDioOverHeavenCard;
window.isDioOverHeavenMain = isDioOverHeavenMain;

// ====== ОПИСАНИЯ СПОСОБНОСТЕЙ ======
const superAbilities = {
    "Деку (100%)": { name: "ПОЛНОЕ 100% ПОКРЫТИЕ", cooldown: 5000, toggleable: true, duration: Infinity,
        onActivate() {
            var ctxB = getBossContext();
            _superState.dekusActive = true;
            _superState.dekusOriginalSpeed = ctxB ? ctxB.getHeartSpeed() : 1.2;
            _superState.dekusDmgMult = 2;
            _superState.dekusParticles = true;
            if (ctxB) ctxB.setHeartSpeed(_superState.dekusOriginalSpeed * 3);
            _superState.screenShakeAmount = 15;
            _superState.dekuEarthShatterCooldown = Math.max(0, Number(_superState.dekuEarthShatterCooldown) || 0);
            _superState.dekuDashSmashCooldown = Math.max(0, Number(_superState.dekuDashSmashCooldown) || 0);
            _superState.dekuEarthShatterUsesRemaining = Math.max(0, Math.min(DEKU_EARTH_SHATTER_MAX_USES, Math.floor(Number(_superState.dekuEarthShatterUsesRemaining))));
            _superState.dekuDashSmashUsesRemaining = Math.max(0, Math.min(DEKU_DASH_SMASH_MAX_USES, Math.floor(Number(_superState.dekuDashSmashUsesRemaining))));
            if (!Number.isFinite(_superState.dekuEarthShatterUsesRemaining)) _superState.dekuEarthShatterUsesRemaining = DEKU_EARTH_SHATTER_MAX_USES;
            if (!Number.isFinite(_superState.dekuDashSmashUsesRemaining)) _superState.dekuDashSmashUsesRemaining = DEKU_DASH_SMASH_MAX_USES;
            _superState.dekuEarthShatterReady = _superState.dekuEarthShatterCooldown <= 0 && _superState.dekuEarthShatterUsesRemaining > 0;
            _superState.dekuDashSmashReady = _superState.dekuDashSmashCooldown <= 0 && _superState.dekuDashSmashUsesRemaining > 0;
            if (ctxB) {
                addShockwaveRing(ctxB.getHeartX(), ctxB.getHeartY(), "#44ff44", 400, 0.5);
                ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 30, "100%!!!", "#44ff44");
            }
        },
        onDeactivate() {
            var ctxB = getBossContext();
            if (ctxB) ctxB.setHeartSpeed(_superState.dekusOriginalSpeed);
            _superState.rwbHeartSize = 12;
    _superState.rwbHeartHitbox = 6;
    _superState.dekusActive = false;
            _superState.dekusDmgMult = 1;
            _superState.dekusParticles = false;
            // Перезарядки «Разлома» и «Рывка» живут отдельно от режима 100%.
            // Выключение покрытия не сбрасывает их готовность и оставшееся время.
            _superState.dekuDash = null;
            _superState.earthCracks = [];
            _superState.dekuExplosions = [];
            _superState.dekuSmashActive = false;
            _superState.dekuFists = [];
            _superState.dekuSmashBlackoutTimer = 0;
            _superState.dekuSmashSequenceTimer = 0;
            if (typeof restoreArenaTimer === 'function') restoreArenaTimer();
            _superState.screenShakeAmount = 0;
        },
        onTick(dt) {
            if (_superState.dekusActive) {
                var ctxB = getBossContext();
                if (ctxB) {
                    var drain = ctxB.getPlayerMaxHp() * 0.02 * dt;
                    ctxB.setPlayerHp(Math.max(0, ctxB.getPlayerHp() - drain));
                }
            }
        }
    },
    "Сайтама": { name: "ОБЫЧНЫЙ УДАР", cooldown: 12000, toggleable: false, duration: 0, onActivate() {
        var ctxB = getBossContext();
        if (!ctxB) return;
        var willOneshot = Math.random() < 0.01;
        _superState.fists.push({ x: ctxB.getHeartX(), y: ctxB.getHeartY() - 30, vx: 0, vy: -3.5 / 1.5, size: 70, life: 150, color: "#ff2222", willOneshot: willOneshot, oneshotChecked: false, pathWidth: 120, owner: "Сайтама", age: 0, armPhase: Math.random() * Math.PI * 2 });
        _superState.screenShakeAmount = 25;
        _superState.screenFlashWhite = 3;
        addShockwaveRing(ctxB.getHeartX(), ctxB.getHeartY(), "#ff0000", 350, 0.6);
        for (var i = 0; i < 20; i++) { var ang = (i / 20) * Math.PI * 2; ctxB.getParticles().push({ x: ctxB.getHeartX(), y: ctxB.getHeartY(), vx: Math.cos(ang) * 12, vy: Math.sin(ang) * 12, life: 15, maxLife: 15, color: "#ffaa00", size: 3 }); }
        if (typeof sfxWhoosh === 'function') sfxWhoosh();
        ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 40, "УДАР!", "#ff0000");
    }, onTick() {} },
    "Борос": { name: "РЕГЕНЕРАЦИЯ", cooldown: 20000, toggleable: false, duration: 5000, onActivate() {
        var ctxB = getBossContext();
        if (!ctxB) return;
        _superState.borosHeal = { active: true, healPerSec: ctxB.getPlayerMaxHp() * 0.06, elapsed: 0, totalDuration: 5 };
        _superState.borosParticles = true;
        var curSpd = ctxB.getHeartSpeed();
        ctxB.setHeartSpeed(curSpd * 0.7);
        addShockwaveRing(ctxB.getHeartX(), ctxB.getHeartY(), "#66ff66", 200, 0.8);
        ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 30, "РЕГЕН!", "#66ff66");
    }, onDeactivate() {
        var ctxB = getBossContext();
        if (_superState.borosHeal) {
            if (ctxB) {
                var curSpd = ctxB.getHeartSpeed();
                ctxB.setHeartSpeed(curSpd / 0.7);
            }
            _superState.borosHeal = null;
            _superState.borosParticles = false;
        }
        _superState.screenFlashWhite = 5;
    }, onTick(dt) {
        if (_superState.borosHeal && _superState.borosHeal.active) {
            var ctxB = getBossContext();
            if (ctxB) {
                var h = _superState.borosHeal.healPerSec * dt;
                ctxB.setPlayerHp(Math.min(ctxB.getPlayerMaxHp(), ctxB.getPlayerHp() + h));
                _superState.borosHeal.elapsed += dt;
                if (_superState.borosHeal.elapsed >= _superState.borosHeal.totalDuration) { this.onDeactivate(); startCooldown("Борос", this.cooldown); }
            }
        }
    } },
    "Бог Усопп": { name: "ЛОЖЬ СТАНОВИТСЯ ПРАВДОЙ", cooldown: 25000, toggleable: false, duration: 6000, onActivate() {
        var ctxB = getBossContext();
        _superState.usoppInvuln = true;
        if (ctxB) ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 30, "НЕУЯЗВИМ!", "#ffff00");
    }, onDeactivate() {
        var ctxB = getBossContext();
        _superState.usoppInvuln = false;
        _superState.usoppStunTimer = 1;
        if (ctxB) ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 30, "ОГЛУШЕНИЕ!", "#ff8800");
    }, onTick(dt) {} },
    "Луффи: Ника, Бог Солнца": { name: "ОСВОБОЖДЕНИЕ", cooldown: 25000, toggleable: true, duration: Infinity, onActivate() {
        var ctxB = getBossContext();
        _superState.nikaActive = true;
        _superState.nikaHitboxOriginal = ctxB ? ctxB.getHeartHitbox() : 4;
        _superState.nikaSizeOriginal = ctxB ? ctxB.getHeartSize() : 14;
        if (ctxB) {
            ctxB.setHeartHitbox(ctxB.getHeartHitbox() * 2);
            ctxB.setHeartSize(ctxB.getHeartSize() * 2);
            ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 40, "НИКА!", "#ffffff");
        }
        _superState.nikaDmgMult = 1.5;
        _superState.nikaSpeedBonus = 1.3;
        if (ctxB) {
            var curSpd = ctxB.getHeartSpeed();
            ctxB.setHeartSpeed(curSpd * 1.3);
        }
        _superState.screenFlashWhite = 8;
        if (ctxB) addShockwaveRing(ctxB.getHeartX(), ctxB.getHeartY(), "#ffffff", 500, 0.8);
    }, onDeactivate() {
        var ctxB = getBossContext();
        _superState.nikaActive = false;
        if (ctxB) {
            ctxB.setHeartHitbox(_superState.nikaHitboxOriginal);
            ctxB.setHeartSize(_superState.nikaSizeOriginal);
            var curSpd = ctxB.getHeartSpeed();
            ctxB.setHeartSpeed(curSpd / 1.3);
        }
        _superState.nikaDmgMult = 1;
    }, onTick(dt) {} },
    "Космический Гароу": { name: "ПОТОК ВСЕЛЕННОЙ", cooldown: 30000, toggleable: false, duration: 0, onActivate() {
        var ctxB = getBossContext();
        if (!ctxB) return;
        var now = performance.now();
        var target = null;
        for (var i = _superState.positionHistory.length - 1; i >= 0; i--) { if (now - _superState.positionHistory[i].time >= 2000) { target = _superState.positionHistory[i]; break; } }
        if (!target && _superState.positionHistory.length > 0) target = _superState.positionHistory[0];

        _superState.garouTimeStop = true;
        setTimeout(function() {
            _superState.garouTimeStop = false;
            console.log("[SUPER] Время снова пошло");
        }, 500);

        if (target) {
            addShockwaveRing(ctxB.getHeartX(), ctxB.getHeartY(), "#ba55d3", 250, 0.6, 6);
            // Компактный всплеск: меньше объектов частиц и короче их жизнь.
            for(var i=0; i<5; i++) { var ang = Math.random() * Math.PI*2; var sp = 2 + Math.random()*3; ctxB.getParticles().push({ x: ctxB.getHeartX(), y: ctxB.getHeartY(), vx: Math.cos(ang)*sp, vy: Math.sin(ang)*sp, life: 14, maxLife: 14, color: "#4b0082", size: 2 }); }
            _superState.garouMarker = { x: target.x, y: target.y, alpha: 1.0, time: now };
            ctxB.setHeartX(target.x);
            ctxB.setHeartY(target.y);
            addShockwaveRing(ctxB.getHeartX(), ctxB.getHeartY(), "#ff8800", 300, 0.5, 6);
            _superState.garouInvulnTimer = 1.0;
            _superState.screenShakeAmount = 15;
            ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 30, "ТЕЛЕПОРТ!", "#ff8800");
        }
        _superState.positionHistory = [];
        console.log("[SUPER] ⏸️ ВРЕМЯ ОСТАНОВЛЕНО на 0.5 сек");
    }, onTick(dt) {} },
    "Зено": { name: "СТИРАНИЕ", cooldown: 45000, toggleable: false, duration: 0, onActivate() {
        var ctxB = getBossContext();
        if (!ctxB) return;
        _superState.screenFlashWhite = 20;
        if (ctxB.type && ctxB.type !== "arena") {
            _superState.zenoEraseUntil = mbZenoEraseNow() + 3000;
            _superState.zenoEraseBossType = ctxB.type;
        } else {
            _superState.zenoEraseUntil = 0;
            _superState.zenoEraseBossType = null;
        }
        clearZenoBossAttacks(ctxB);
        applyZenoEraseDamage(ctxB);
        _superState.realityCracks = [];
        for (var i = 0; i < 8; i++) { _superState.realityCracks.push({ x1: Math.random() * 400, y1: Math.random() * 500, x2: Math.random() * 400, y2: Math.random() * 500, life: 1.5 }); }
        if (typeof sfxArenaVictory === 'function') sfxArenaVictory();
        ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 30,
            ctxB.type === "rwb" ? "СТЁРТО! −10% ВСЕМ" : "СТЁРТО! −10% HP", "#ff00ff");
    }, onTick() {} },
    "Анти-спираль": { name: "СЖАТИЕ ПРОСТРАНСТВА", cooldown: 10000, toggleable: false, duration: 0, onActivate(durationMs) {
        var ctxB = getBossContext();
        if (!ctxB) return;
        _superState.antispiralDurationUntil = Date.now() + Math.max(100, Number(durationMs) || 100);
        _superState.antispiralActive = true;
        _superState.antispiralOrigHitbox = ctxB.getHeartHitbox();
        _superState.antispiralOrigSize = ctxB.getHeartSize();
        _superState.antispiralOrigSpeed = ctxB.getHeartSpeed();
        ctxB.setHeartHitbox(ctxB.getHeartHitbox() * 0.7);
        ctxB.setHeartSize(ctxB.getHeartSize() * 0.7);
        ctxB.setHeartSpeed(_superState.antispiralOrigSpeed * 0.7);
        _mbAntiSpiralCompressedAttackStates = new Map();
        _mbAntiSpiralCompressFreezeUntil = Date.now() + 500;
        mbApplyAntiSpiralAttackCompression(ctxB);
        _superState.antispiralShrinkAttacks = true;
        _superState.antispiralFrozen = true;
        setTimeout(function() {
            if (!_superState.antispiralActive) return;
            _superState.antispiralFrozen = false;
            mbApplyAntiSpiralAttackCompression(getBossContext());
        }, 510);
        ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 30, "ПРОСТРАНСТВО СЖАТО!", "#aaddff");
    }, onDeactivate() {
        var ctxB = getBossContext();
        _superState.antispiralActive = false;
        _superState.antispiralDurationUntil = 0;
        _superState.antispiralShrinkAttacks = false;
        _superState.antispiralFrozen = false;
        if (ctxB) {
            ctxB.setHeartHitbox(_superState.antispiralOrigHitbox);
            ctxB.setHeartSize(_superState.antispiralOrigSize);
            ctxB.setHeartSpeed(_superState.antispiralOrigSpeed);
        }
        mbRestoreAntiSpiralAttackCompression();
    }, onTick(dt) {
        if (!_superState.antispiralActive) return;
        var ctxB = getBossContext();
        if (ctxB) mbApplyAntiSpiralAttackCompression(ctxB);
    } },
    "Молодой Гарп": { name: "ГАЛАКТИЧЕСКИЙ УДАР", cooldown: 30000, toggleable: false, duration: 0, onActivate() {
        var ctxB = getBossContext();
        if (ctxB) {
            _superState.originalHeartSpeed = ctxB.getHeartSpeed();
            var curSpd = ctxB.getHeartSpeed();
            ctxB.setHeartSpeed(curSpd * 0.3);
        }
        _superState.garpChargeTimer = 1.2;
        _superState.screenShakeAmount = 12;
        if (ctxB) ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 40, "ЗАРЯДКА ХАКИ...", "#ff0000");
    }, onTick(dt) {} },
    "Им (Правитель)": { name: "ТЕНЕВОЕ ПРАВЛЕНИЕ", cooldown: 30000, toggleable: true, duration: Infinity, onActivate() {
        var ctxB = getBossContext();
        _superState.imAuraActive = true;
        _superState.imSpeedPenalty = true;
        if (ctxB) {
            var curSpd = ctxB.getHeartSpeed();
            ctxB.setHeartSpeed(curSpd * 0.8);
        }
        if (ctxB) ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 30, "ТЬМА!", "#800080");
    }, onDeactivate() {
        var ctxB = getBossContext();
        _superState.imAuraActive = false;
        _superState.imSpeedPenalty = false;
        if (ctxB) {
            var curSpd = ctxB.getHeartSpeed();
            ctxB.setHeartSpeed(curSpd / 0.8);
        }
    }, onTick(dt) {} },
    "Космический Дэнди": { name: "КОСМИЧЕСКАЯ УДАЧА", cooldown: 20000, toggleable: false, duration: 0, onActivate() {
        var ctxB = getBossContext();
        if (!ctxB) return;
        _superState.dandyRoulette = { time: performance.now(), duration: 1500, result: null, spinAngle: 0 };
        for (var i = 0; i < 10; i++) { ctxB.getParticles().push({ x: ctxB.getHeartX() + (Math.random()-0.5)*40, y: ctxB.getHeartY() - 40, vx: (Math.random()-0.5)*1, vy: -1 - Math.random(), life: 20, maxLife: 20, color: "#ffd700", size: 2, isQuestionMark: true }); }
        setTimeout(function() {
            _superState.dandyRoulette.result = { name: "???" };
            var roll = Math.random();
            if (roll < 0.40) { var eff = DANDY_GOOD[Math.floor(Math.random() * DANDY_GOOD.length)]; if(ctxB.type==="arena")eff.apply();else runDandyBossEffect(ctxB,eff,"good"); _superState.dandyRoulette.result = { name: eff.name, good: true }; ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 40, eff.name + "!", "#44ff44"); }
            else if (roll < 0.60) { var eff = DANDY_NEUTRAL[Math.floor(Math.random() * DANDY_NEUTRAL.length)]; if(ctxB.type==="arena")eff.apply();else runDandyBossEffect(ctxB,eff,"neutral"); _superState.dandyRoulette.result = { name: eff.name, good: null }; ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 40, eff.name + "!", "#ffd700"); }
            else { var eff = DANDY_BAD[Math.floor(Math.random() * DANDY_BAD.length)]; if(ctxB.type==="arena")eff.apply();else runDandyBossEffect(ctxB,eff,"bad"); _superState.dandyRoulette.result = { name: eff.name, good: false }; _superState.screenShakeAmount = 8; ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 40, eff.name + "!", "#ff4444"); }
            setTimeout(function() { _superState.dandyRoulette = null; }, 1000);
        }, 1500);
    }, onTick() {} },
    "Кайдо": { name: "ДЫХАНИЕ РАЗРУШЕНИЯ", cooldown: 25000, toggleable: false, duration: 0, onActivate() {
        var ctxB = getBossContext();
        if (!ctxB) return;
        _superState.kaidoDrinking = true;
        var curSpd = ctxB.getHeartSpeed();
        ctxB.setHeartSpeed(curSpd * 0.5);
        ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 30, "ГЛОТОК...", "#D2691E");
        setTimeout(function() {
            _superState.kaidoDrinking = false;
            var curSpd2 = ctxB.getHeartSpeed();
            ctxB.setHeartSpeed(curSpd2 / 0.5);
            _superState.kaidoBuffActive = true;
            _superState.kaidoDmgReduction = true;
            _superState.kaidoSpeedBonus = 1.5;
            var curSpd3 = ctxB.getHeartSpeed();
            ctxB.setHeartSpeed(curSpd3 * 1.5);
            _superState.kaidoDmgBonus = 1.8;
            _superState.invertControls = true;
            _superState.kaidoScream = true;
            _superState.screenShakeAmount = 25;
            ctxB.setPlayerHp(Math.min(ctxB.getPlayerMaxHp(), ctxB.getPlayerHp() + ctxB.getPlayerMaxHp() * 0.1));
            ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 40, "ЯРОСТЬ!!!", "#ff4444");
            setTimeout(function() { _superState.kaidoScream = false; }, 500);
            setTimeout(function() {
                _superState.kaidoBuffActive = false;
                _superState.kaidoDmgReduction = false;
                var curSpd4 = ctxB.getHeartSpeed();
                ctxB.setHeartSpeed(curSpd4 / 1.5);
                _superState.kaidoSpeedBonus = 1;
                _superState.kaidoDmgBonus = 1;
                _superState.invertControls = false;
                var curSpd5 = ctxB.getHeartSpeed();
                ctxB.setHeartSpeed(curSpd5 * 0.5);
                ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 30, "ПОХМЕЛЬЕ...", "#8B4513");
                setTimeout(function() { var curSpd6 = ctxB.getHeartSpeed(); ctxB.setHeartSpeed(curSpd6 / 0.5); }, 3000);
            }, 10000);
        }, 2000);
    }, onTick() {} },
    "Император Марк": { name: "ПАССИВНАЯ", cooldown: 0, toggleable: false, duration: 0, onActivate() {}, onTick() {} },
    "Всемогущий (прайм)": { name: "СИМВОЛ МИРА", cooldown: 60000, toggleable: false, duration: 0, onActivate() {
        var ctxB = getBossContext();
        if (!ctxB) return;
        _superState.allmightOrigHitbox = ctxB.getHeartHitbox();
        _superState.allmightOrigSize = ctxB.getHeartSize();
        ctxB.setHeartHitbox(ctxB.getHeartHitbox() * 2);
        ctxB.setHeartSize(ctxB.getHeartSize() * 2);
        _superState.allmightDmgMult = 3;
        _superState.allmightBuffTimer = 15;
        _superState.allmightShockwave = 0;
        _superState.screenFlashWhite = 20;
        ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 50, "СИМВОЛ МИРА!!!", "#ffd700");
        _superState.allmightDebuffActive = false;
        _superState.allmightDebuffTimer = 0;
        _superState.allmightDebuffDmgMult = 1;
        _allmightHurricaneReady = true;
        _allmightHurricaneCooldown = 0;
        var phrases = ["DETROIT!", "TEXAS!", "CAROLINA!", "UNITED STATES!"];
        var phraseDelay = 0;
        phrases.forEach(function(p) {
            setTimeout(function() {
                if (_superState.allmightBuffTimer > 0) {
                    _superState.comicTexts.push({ text: p + " SMASH!", x: 50 + Math.random()*300, y: 100 + Math.random()*250, alpha: 1.0, scale: 1.5 + Math.random()*0.5, angle: (Math.random()-0.5)*0.3, color: Math.random() > 0.5 ? "#ffd700" : "#ff3333" });
                    _superState.screenShakeAmount = 15;
                }
            }, phraseDelay);
            phraseDelay += 3000;
        });
        setTimeout(function() {
            ctxB.setHeartHitbox(_superState.allmightOrigHitbox);
            ctxB.setHeartSize(_superState.allmightOrigSize);
            _superState.allmightDmgMult = 1;
            ctxB.setPlayerHp(Math.max(1, ctxB.getPlayerHp() - Math.floor(ctxB.getPlayerMaxHp() * 0.3)));
            _superState.allmightPermaSlow = true;
            var curSpd = ctxB.getHeartSpeed();
            ctxB.setHeartSpeed(curSpd / 3);
            _superState.allmightDebuffActive = true;
            _superState.allmightDebuffDmgMult = 0.5;
            _allmightHurricaneReady = false;
            _superState.allmightHurricane = false;
            ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 40, "ИСТОЩЕНИЕ НАВСЕГДА!", "#ff0000");
        }, 15000);
    }, onTick() {} },
    // ★★★ БЕЛОУС ★★★
    "Белоус_УДАЛЁН": { 
        name: "ГУРА-ГУРА: КОНЕЦ МИРА", 
        cooldown: 40000, 
        toggleable: false, 
        duration: 0, 
        onActivate() {
            var ctxB = getBossContext();
            if (!ctxB) return;
            
            var hx = ctxB.getHeartX();
            var hy = ctxB.getHeartY();
            
            // ФАЗА 1: ЗАРЯДКА
            _superState.whitebeardCharging = true;
            _superState.whitebeardChargeTimer = 30;
            _superState.whitebeardX = hx;
            _superState.whitebeardY = hy;
            
            for (var i = 0; i < 12; i++) {
                _superState.rings.push({
                    x: hx, y: hy,
                    radius: 20 + i * 3,
                    color: "#aa00ff",
                    speed: 0,
                    life: 30, maxLife: 30,
                    width: 2
                });
            }
            
            _superState.screenShakeAmount = 8;
            if (typeof playArenaSound === 'function') playArenaSound(80, 'sawtooth', 0.5, 0.2);
            else if (typeof wsPlaySound === 'function') wsPlaySound(80, 'sawtooth', 0.5, 0.2);
            
            ctxB.spawnFloatingText(hx, hy - 50, "ГУРА-ГУРА...", "#aa00ff");
            console.log("[SUPER] 🌊 Белоус: зарядка");
            
            // ФАЗА 2: УДАР (через 0.5 сек)
            setTimeout(function() {
                if (!_superState.whitebeardCharging) return;
                _superState.whitebeardCharging = false;
                
                var ctxB2 = getBossContext();
                if (!ctxB2) return;
                
                _superState.whitebeardTimeStop = true;
                setTimeout(function() { _superState.whitebeardTimeStop = false; }, 800);
                
                _superState.screenShakeAmount = 60;
                _superState.screenFlashWhite = 25;
                
                for (var i = 0; i < 20; i++) {
                    var ang = (i / 20) * Math.PI * 2 + Math.random() * 0.3;
                    var len = 150 + Math.random() * 150;
                    _superState.realityCracks.push({
                        x1: hx, y1: hy,
                        x2: hx + Math.cos(ang) * len,
                        y2: hy + Math.sin(ang) * len,
                        life: 2.0
                    });
                }
                
                var bossMaxHp = Math.max(0, Number(ctxB2.getBossMaxHp()) || 0);
                var dmg1 = Math.max(1, Math.floor(bossMaxHp * 0.12));
                applyBossDamageToContext(ctxB2, dmg1, "Белоус: Гура-Гура");
                
                var atk = ctxB2.getAttacks();
                for (var ai = 0; ai < atk.length; ai++) {
                    var a = atk[ai];
                    if (a.spd !== undefined) a.spd *= -3;
                    if (a.spdY !== undefined) a.spdY *= -3;
                    if (a.vx !== undefined) a.vx *= -3;
                    if (a.vy !== undefined) a.vy *= -3;
                }
                
                addShockwaveRing(hx, hy, "#aa00ff", 800, 1.2, 10);
                addShockwaveRing(hx, hy, "#ffffff", 500, 0.8, 6);
                
                for (var pi = 0; pi < 60; pi++) {
                    var ang2 = Math.random() * Math.PI * 2;
                    var spd2 = 8 + Math.random() * 15;
                    ctxB2.getParticles().push({
                        x: hx, y: hy,
                        vx: Math.cos(ang2) * spd2,
                        vy: Math.sin(ang2) * spd2,
                        life: 40, maxLife: 40,
                        color: pi % 3 === 0 ? "#ffffff" : (pi % 3 === 1 ? "#aa00ff" : "#ff66ff"),
                        size: 3 + Math.random() * 4
                    });
                }
                
                if (typeof playArenaSound === 'function') {
                    playArenaSound(60, 'sawtooth', 1.5, 0.5);
                    setTimeout(function() { playArenaSound(40, 'sawtooth', 1.2, 0.4); }, 200);
                } else if (typeof wsPlaySound === 'function') {
                    wsPlaySound(60, 'sawtooth', 1.5, 0.5);
                    setTimeout(function() { wsPlaySound(40, 'sawtooth', 1.2, 0.4); }, 200);
                }
                
                ctxB2.spawnFloatingText(hx, hy - 60, "КОНЕЦ МИРА!!!", "#aa00ff");
                ctxB2.spawnFloatingText(hx, hy - 40, "-" + dmg1 + " HP БОССУ!", "#ff66ff");
                
                console.log("[SUPER] 🌊 Белоус: удар! Урон: " + dmg1);
                
                // ФАЗА 3: ЦУНАМИ (через 0.8 сек)
                setTimeout(function() {
                    var ctxB3 = getBossContext();
                    if (!ctxB3) return;
                    
                    _superState.whitebeardTsunami = true;
                    _superState.whitebeardTsunamiY = 520;
                    _superState.whitebeardTsunamiTimer = 0;
                    
                    var bossMaxHp3 = Math.max(0, Number(ctxB3.getBossMaxHp()) || 0);
                    var dmg2 = Math.max(1, Math.floor(bossMaxHp3 * 0.03));
                    applyBossDamageToContext(ctxB3, dmg2, "Белоус: Цунами");
                    
                    ctxB3.spawnFloatingText(hx, hy - 30, "-" + dmg2 + " HP (ВОЛНА)!", "#00ccff");
                    
                    if (typeof playArenaSound === 'function') playArenaSound(500, 'sine', 1.0, 0.3);
                    else if (typeof wsPlaySound === 'function') wsPlaySound(500, 'sine', 1.0, 0.3);
                    
                    console.log("[SUPER] 🌊 Белоус: цунами!");
                }, 800);
                
            }, 500);
        }, 
        onTick(dt) {
            if (_superState.whitebeardCharging) {
                _superState.whitebeardChargeTimer -= dt * 60;
                if (_superState.whitebeardChargeTimer < 0) _superState.whitebeardChargeTimer = 0;
            }
            if (_superState.whitebeardTsunami) {
                _superState.whitebeardTsunamiTimer++;
            }
        }
    }
};

// Текущее имя карты в data.js; сохраняем её существующий SUPER под обоими именами.
superAbilities["Антиспиральщик"] = superAbilities["Анти-спираль"];

/* ===== PATCH: THE BOYS — ACTIVE SUPERS ===== */
function registerBoysSuper(cardName, cfg) {
    superAbilities[cardName] = {
        name: cfg.name, cooldown: cfg.cooldown, toggleable: false, duration: 0,
        onActivate: function () {
            var ctxB = getBossContext(); if (!ctxB) return;
            var x = ctxB.getHeartX(), y = ctxB.getHeartY();
            var attacks = ctxB.getAttacks ? ctxB.getAttacks() : [];
            var blasters = ctxB.getBlasters ? ctxB.getBlasters() : [];
            function clearSome(list, fraction) {
                if (!Array.isArray(list) || fraction <= 0 || !list.length) return;
                var eligible = [];
                for (var e = 0; e < list.length; e++) {
                    if (list[e] && list[e].type !== "rainbow") eligible.push(e);
                }
                var count = Math.min(eligible.length, Math.ceil(eligible.length * Math.min(1, fraction)));
                for (var i = 0; i < count; i++) {
                    var eligibleNow = [];
                    for (var j = 0; j < list.length; j++) {
                        if (list[j] && list[j].type !== "rainbow") eligibleNow.push(j);
                    }
                    if (!eligibleNow.length) break;
                    var pick = fraction >= 1 ? eligibleNow.length - 1 : Math.floor(Math.random() * eligibleNow.length);
                    var index = eligibleNow[pick];
                    var item = list[index], particles = ctxB.getParticles ? ctxB.getParticles() : null;
                    if (item && Array.isArray(particles)) particles.push({x:Number(item.x)||x,y:Number(item.y)||y,vx:(Math.random()-.5)*4,vy:(Math.random()-.5)*4,life:14,maxLife:14,color:cfg.color,size:4});
                    list.splice(index,1);
                }
            }
            clearSome(attacks,cfg.clear||0); clearSome(blasters,cfg.clear||0);
            var current=Math.max(0,Number(ctxB.getBossHp())||0), max=Math.max(current,Number(ctxB.getBossMaxHp())||current);
            if(current>0&&cfg.damage>0) applyBossDamageToContext(ctxB, Math.max(1,Math.floor(max*cfg.damage)), cardName+" — "+cfg.name);
            if(cfg.heal>0&&ctxB.getPlayerMaxHp&&ctxB.setPlayerHp&&ctxB.getPlayerHp){
                var maxPlayer=Math.max(1,Number(ctxB.getPlayerMaxHp())||1), curPlayer=Math.max(0,Number(ctxB.getPlayerHp())||0);
                ctxB.setPlayerHp(Math.min(maxPlayer,curPlayer+Math.floor(maxPlayer*cfg.heal)));
            }
            if(ctxB.addFlash)ctxB.addFlash(8,cfg.color);
            if(ctxB.addFlashWhite&&cfg.whiteFlash)ctxB.addFlashWhite(cfg.whiteFlash);
            if(ctxB.addShake)ctxB.addShake(cfg.shake||12);
            if(ctxB.addShockwave)ctxB.addShockwave(x,y,cfg.color,cfg.waveSpeed||220,.65,4);
            if(ctxB.spawnFloatingText)ctxB.spawnFloatingText(x,y-38,cfg.callout,cfg.color);
            notifyWaystarSuperAction(cardName+" — "+cfg.name);
        }
    };
}


// ============================================================
// ★★★ БЕЛОУС: ПАССИВКА — 10% ПОГЛОЩЕНИЕ УРОНА ★★★
// ============================================================
function applyWhitebeardPassiveReduction(dmg) {
    if (!dmg || dmg <= 0) return dmg;
    try {
        if (isWhitebeardMainActive()) {
            return Math.max(1, Math.floor(dmg * 0.9));
        }
    } catch(e) {}
    return dmg;
}
window.applyWhitebeardPassiveReduction = applyWhitebeardPassiveReduction;

// ============================================================
// ★★★ БЕЛОУС: ПАССИВКА — РЕГЕН 2% HP КАЖДЫЕ 5 СЕК ★★★
// ============================================================
if (typeof window._whitebeardRegenTimer === 'undefined') window._whitebeardRegenTimer = 0;

function tickWhitebeardRegen(dt) {
    try {
        if (!isWhitebeardMainActive()) {
            window._whitebeardRegenTimer = 0;
            return;
        }
        
        window._whitebeardRegenTimer += dt;
        if (window._whitebeardRegenTimer >= 5) {
            window._whitebeardRegenTimer = 0;
            
            var ctxB = getBossContext();
            if (!ctxB) return;
            
            var maxHp = ctxB.getPlayerMaxHp();
            var curHp = ctxB.getPlayerHp();
            if (curHp >= maxHp) return;
            
            var heal = Math.floor(maxHp * 0.02);
            ctxB.setPlayerHp(Math.min(maxHp, curHp + heal));
            
            ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 25, "+" + heal + " 🌊", "#66ccff");
            
            for (var i = 0; i < 8; i++) {
                var ang = (i / 8) * Math.PI * 2;
                ctxB.getParticles().push({
                    x: ctxB.getHeartX() + Math.cos(ang) * 20,
                    y: ctxB.getHeartY() + Math.sin(ang) * 20,
                    vx: Math.cos(ang) * 1.5,
                    vy: Math.sin(ang) * 1.5 - 1,
                    life: 30, maxLife: 30,
                    color: "#66ccff", size: 3
                });
            }
            
            if (typeof playArenaSound === 'function') {
                playArenaSound(600, 'sine', 0.15, 0.05);
            }
        }
    } catch(e) {}
}
window.tickWhitebeardRegen = tickWhitebeardRegen;

// ============================================================
// Общий перехват вражеских снарядов аурой Има для отдельных циклов уникальных боссов.
window.MBImAuraTryDestroyAttack = function(attack, attackX, attackY, playerX, playerY) {
    if (!attack || typeof _superState === "undefined" || !_superState.imAuraActive) return false;
    if (attack._mbImAuraChecked) return false;
    var type = String(attack.type || attack.kind || "");
    if (type === "reflected" || type === "wb_reflected_bullet" ||
        attack.owner === "player" || attack.team === "player" || attack.friendly === true) return false;
    if (/_warning$|_telegraph$/.test(type) ||
        attack.state === "warning" || attack.state === "windup" || attack.state === "telegraph") return false;
    var ax = Number(attackX), ay = Number(attackY);
    var px = Number(playerX), py = Number(playerY);
    if (!Number.isFinite(ax) || !Number.isFinite(ay) ||
        !Number.isFinite(px) || !Number.isFinite(py)) return false;
    if (Math.hypot(ax - px, ay - py) >= 70) return false;

    // Ровно одна попытка на снаряд за всё время его существования.
    attack._mbImAuraChecked = true;
    return Math.random() < 0.5;
};

// ★ БОГ УСОПП: отражение вражеских снарядов при неуязвимости ★
// Координаты атаки передаются по её фактическому центру; offset сохраняет
// исходную систему координат прямоугольных снарядов (x/y как левый верхний угол).
window.MBUsoppBounceAttack = function(attack, attackX, attackY, playerX, playerY,
    playerRadius, attackRadius, offsetX, offsetY) {
    if (!attack || typeof _superState === "undefined" || !_superState.usoppInvuln) return false;
    // Отражение не должно срабатывать на замороженные атаки во время других стоп-эффектов.
    if (_superState.garouTimeStop === true || _superState.takabaTimeStop === true ||
        _superState.antispiralFrozen === true ||
        Number(_superState.dioTimeStop) > 0 || Number(_superState.dioTeleportStop) > 0) return false;
    try {
        if (typeof window.dioShouldFreezeEntity === "function" && window.dioShouldFreezeEntity(attack)) return false;
    } catch (e) {}
    var type = String(attack.type || attack.kind || "").toLowerCase();
    if (type === "reflected" || type === "wb_reflected_bullet" || type === "healcircle" ||
        attack.owner === "player" || attack.team === "player" || attack.friendly === true) return false;
    if (/_warning$|_telegraph$/.test(type) ||
        attack.state === "warning" || attack.state === "windup" || attack.state === "telegraph") return false;

    var bounceNow = Date.now();
    // Не переотражаем один и тот же снаряд несколько кадров подряд при контакте.
    if (attack._mbUsoppWallBounceAt && bounceNow - attack._mbUsoppWallBounceAt < 100) return true;
    var ax = Number(attackX), ay = Number(attackY);
    var px = Number(playerX), py = Number(playerY);
    if (!Number.isFinite(ax) || !Number.isFinite(ay) ||
        !Number.isFinite(px) || !Number.isFinite(py)) return false;

    var nx = ax - px, ny = ay - py;
    var distance = Math.hypot(nx, ny);
    if (distance < 0.001) {
        var fallbackVx = Number(attack.vx !== undefined ? attack.vx : attack.spd) || 0;
        var fallbackVy = Number(attack.vy !== undefined ? attack.vy : attack.spdY) || 0;
        var fallbackSpeed = Math.hypot(fallbackVx, fallbackVy);
        if (fallbackSpeed > 0.001) { nx = -fallbackVx / fallbackSpeed; ny = -fallbackVy / fallbackSpeed; }
        else { nx = 0; ny = -1; }
        distance = 0.001;
    } else {
        nx /= distance;
        ny /= distance;
    }

    var hasVx = "vx" in attack, hasVy = "vy" in attack;
    var hasSpd = "spd" in attack, hasSpdY = "spdY" in attack;
    var hasSpeedAngle = "speed" in attack && "angle" in attack && Number.isFinite(Number(attack.speed));
    var vx = 0, vy = 0, hasVelocity = false;
    var hasTargetVelocity = false, targetDistance = 0;

    if (hasVx || hasVy) {
        vx = Number(attack.vx) || 0;
        vy = Number(attack.vy) || 0;
        hasVelocity = Math.hypot(vx, vy) > 0.001;
    }
    if (!hasVelocity && (hasSpd || hasSpdY)) {
        vx = Number(attack.spd) || 0;
        vy = Number(attack.spdY) || 0;
        hasVelocity = Math.hypot(vx, vy) > 0.001;
    }
    if (!hasVelocity && hasSpeedAngle) {
        var speed = Number(attack.speed) || 0;
        var angle = Number(attack.angle) || 0;
        vx = Math.cos(angle) * speed;
        vy = Math.sin(angle) * speed;
        hasVelocity = speed > 0.001;
    }
    // Целевые снаряды (например, летящий адский огонь Роджера) хранят
    // конечную точку вместо vx/vy. Для них восстанавливаем направление полёта.
    if (!hasVelocity && attack.state === "flying" &&
        Number.isFinite(Number(attack.targetX)) && Number.isFinite(Number(attack.targetY)) &&
        (Number(attack.speed) > 0 || Number(attack.homingSpeed) > 0)) {
        var targetDx = Number(attack.targetX) - ax;
        var targetDy = Number(attack.targetY) - ay;
        targetDistance = Math.hypot(targetDx, targetDy);
        if (targetDistance > 0.001) {
            var targetSpeed = Number(attack.speed) || Number(attack.homingSpeed) || 0;
            vx = targetDx / targetDistance * targetSpeed;
            vy = targetDy / targetDistance * targetSpeed;
            hasVelocity = true;
            hasTargetVelocity = true;
        }
    }

    if (hasVelocity) {
        var dot = vx * nx + vy * ny;
        // Отражаем только летящий в игрока снаряд. Если он уже отходит,
        // оставляем направление и лишь выталкиваем его за границу хитбокса.
        if (dot < -0.0001) {
            var reflectedVx = vx - 2 * dot * nx;
            var reflectedVy = vy - 2 * dot * ny;
            if (hasVx) attack.vx = reflectedVx;
            if (hasVy) attack.vy = reflectedVy;
            if (hasSpd) attack.spd = reflectedVx;
            if (hasSpdY) attack.spdY = reflectedVy;
            if (hasSpeedAngle) {
                attack.speed = Math.hypot(reflectedVx, reflectedVy);
                attack.angle = Math.atan2(reflectedVy, reflectedVx);
            }
            if ("angle" in attack && !hasSpeedAngle &&
                (hasVx || hasVy || hasSpd || hasSpdY)) {
                attack.angle = Math.atan2(reflectedVy, reflectedVx);
            }
            if (hasTargetVelocity) {
                var reflectedTargetSpeed = Math.hypot(reflectedVx, reflectedVy);
                if (reflectedTargetSpeed > 0.001) {
                    attack._mbUsoppReflectedTargetVx = reflectedVx / reflectedTargetSpeed;
                    attack._mbUsoppReflectedTargetVy = reflectedVy / reflectedTargetSpeed;
                }
            }
        }

        // Учитываем смещение центра, чтобы квадратные снаряды не телепортировались
        // внутрь хитбокса после отражения.
        if (typeof attack.x === "number" && typeof attack.y === "number") {
            var separation = Math.max(2, Number(playerRadius) || 0) +
                Math.max(0, Number(attackRadius) || 0) + 2;
            attack.x = px + nx * separation - (Number(offsetX) || 0);
            attack.y = py + ny * separation - (Number(offsetY) || 0);
            if (hasTargetVelocity && attack._mbUsoppReflectedTargetVx !== undefined) {
                var redirectDistance = Math.max(120, Math.min(320, targetDistance || 180));
                attack.targetX = attack.x + attack._mbUsoppReflectedTargetVx * redirectDistance;
                attack.targetY = attack.y + attack._mbUsoppReflectedTargetVy * redirectDistance;
                delete attack._mbUsoppReflectedTargetVx;
                delete attack._mbUsoppReflectedTargetVy;
            }
        }
    }

    attack._mbUsoppWallBounceAt = bounceNow;
    if (!attack._mbUsoppBounceSoundAt || bounceNow - attack._mbUsoppBounceSoundAt > 140) {
        attack._mbUsoppBounceSoundAt = bounceNow;
        try {
            if (typeof window.playArenaSound === "function") window.playArenaSound(720, "square", 0.08, 0.12);
        } catch (e) {}
    }
    return true;
};

// ★ КАРС (ВЫСШЕЕ СУЩЕСТВО): АДАПТАЦИЯ В БОССОВЫХ БОЯХ ★
// Серия попаданий в течение 3 сек. (интервал не более 2 сек.): +35% скорости и 35% снижения входящего урона.
// Адаптация держится до 8 сек. без полученного урона, затем сменяется на +50% исходящего урона.
// Ниже 40% HP: +2% максимального HP каждые 4 сек. до отметки 40%.
// ============================================================
function isKarsSupremeMainActive() {
    try {
        var card = typeof getMainCard === "function" ? getMainCard() : null;
        if (typeof getSecretHeartMainCardName === "function" &&
            getSecretHeartMainCardName() === "Карс (Высшее существо)") return true;
        return !!(card && card.name === "Карс (Высшее существо)" &&
            card.superAbility && card.superAbility.passive === true);
    } catch (e) { return false; }
}

function getKarsAdaptationNow() {
    return typeof performance !== "undefined" && typeof performance.now === "function"
        ? performance.now() : Date.now();
}

function clearKarsAdaptationState() {
    if (typeof _superState === "undefined") return;
    _superState.karsAdaptationInitialized = false;
    _superState.karsAdaptationLastDamageAt = 0;
    _superState.karsAdaptationStreakStartAt = 0;
    _superState.karsAdaptationActive = false;
    _superState.karsDamageBonusActive = false;
    _superState.karsRegenNextAt = 0;
    _superState.karsSpeedApplied = false;
    _superState.karsSpeedBossType = null;
    _superState.karsAdaptationBossType = null;
}

window.MBResetKarsAdaptation = function() {
    // Boss start/stop routines already restore their native movement speed.
    // Only clear timers here; reverting a speed value after the next boss has
    // initialized could otherwise divide that boss' fresh base speed by 1.35.
    clearKarsAdaptationState();
};

function tickKarsAdaptation(ctxB) {
    if (typeof _superState === "undefined") return;
    var now = getKarsAdaptationNow();
    var activeBossType = ctxB && ctxB.type ? String(ctxB.type) : null;

    // Не переносим накопленную адаптацию из одного боя в другой.
    if (_superState.karsAdaptationInitialized && activeBossType &&
        _superState.karsAdaptationBossType &&
        _superState.karsAdaptationBossType !== activeBossType) {
        _superState.karsAdaptationInitialized = false;
        _superState.karsAdaptationLastDamageAt = 0;
        _superState.karsAdaptationStreakStartAt = 0;
        _superState.karsAdaptationActive = false;
        _superState.karsDamageBonusActive = false;
        _superState.karsRegenNextAt = 0;
        _superState.karsSpeedApplied = false;
        _superState.karsSpeedBossType = null;
    }

    if (!isKarsSupremeMainActive()) {
        if (_superState.karsSpeedApplied && ctxB &&
            (!_superState.karsSpeedBossType || ctxB.type === _superState.karsSpeedBossType) &&
            typeof ctxB.getHeartSpeed === "function" && typeof ctxB.setHeartSpeed === "function") {
            var oldSpeed = Number(ctxB.getHeartSpeed()) || 0;
            if (oldSpeed > 0) ctxB.setHeartSpeed(oldSpeed / 1.35);
        }
        clearKarsAdaptationState();
        return;
    }

    if (!_superState.karsAdaptationInitialized) {
        _superState.karsAdaptationInitialized = true;
        _superState.karsAdaptationLastDamageAt = now;
        _superState.karsAdaptationStreakStartAt = 0;
        _superState.karsAdaptationActive = false;
        _superState.karsDamageBonusActive = false;
        _superState.karsRegenNextAt = 0;
        _superState.karsSpeedApplied = false;
        _superState.karsSpeedBossType = null;
        _superState.karsAdaptationBossType = activeBossType;
    } else if (activeBossType && !_superState.karsAdaptationBossType) {
        _superState.karsAdaptationBossType = activeBossType;
    }

    var lastHitAt = Number(_superState.karsAdaptationLastDamageAt) || now;
    var streakStart = Number(_superState.karsAdaptationStreakStartAt) || 0;
    var sinceHit = Math.max(0, now - lastHitAt);
    var damageBonusReady = sinceHit >= 8000;

    // Серия должна длиться 3 секунды с интервалами между попаданиями не более 2 секунд.
    // После активации защита и скорость не спадают от паузы в 2 секунды:
    // они остаются до момента, когда 8 секунд без урона включат бонус урона.
    if (damageBonusReady) {
        _superState.karsAdaptationActive = false;
        _superState.karsAdaptationStreakStartAt = 0;
    } else if (!_superState.karsAdaptationActive) {
        if (streakStart > 0 && now - streakStart >= 3000 && sinceHit <= 2000) {
            _superState.karsAdaptationActive = true;
        } else if (sinceHit > 2000) {
            _superState.karsAdaptationStreakStartAt = 0;
        }
    }
    _superState.karsDamageBonusActive = damageBonusReady;

    if (ctxB && typeof ctxB.getHeartSpeed === "function" &&
        typeof ctxB.setHeartSpeed === "function") {
        if (_superState.karsSpeedApplied && _superState.karsSpeedBossType &&
            _superState.karsSpeedBossType !== ctxB.type) {
            _superState.karsSpeedApplied = false;
        }
        if (_superState.karsAdaptationActive && !_superState.karsSpeedApplied) {
            var currentSpeed = Number(ctxB.getHeartSpeed()) || 0;
            if (currentSpeed > 0) {
                ctxB.setHeartSpeed(currentSpeed * 1.35);
                _superState.karsSpeedApplied = true;
                _superState.karsSpeedBossType = ctxB.type;
            }
        } else if (!_superState.karsAdaptationActive && _superState.karsSpeedApplied) {
            var boostedSpeed = Number(ctxB.getHeartSpeed()) || 0;
            if (boostedSpeed > 0) ctxB.setHeartSpeed(boostedSpeed / 1.35);
            _superState.karsSpeedApplied = false;
            _superState.karsSpeedBossType = null;
        }
    }

    if (ctxB && typeof ctxB.getPlayerHp === "function" &&
        typeof ctxB.getPlayerMaxHp === "function" && typeof ctxB.setPlayerHp === "function") {
        var maxHp = Math.max(1, Number(ctxB.getPlayerMaxHp()) || 1);
        var currentHp = Math.max(0, Number(ctxB.getPlayerHp()) || 0);
        var capHp = maxHp * 0.40;
        if (currentHp > 0 && currentHp < capHp) {
            if (!(Number(_superState.karsRegenNextAt) > 0)) {
                _superState.karsRegenNextAt = now + 4000;
            } else if (now >= _superState.karsRegenNextAt) {
                var healAmount = Math.max(1, Math.floor(maxHp * 0.02));
                var healedHp = Math.min(capHp, currentHp + healAmount);
                var actualHeal = Math.max(0, healedHp - currentHp);
                if (actualHeal > 0) {
                    ctxB.setPlayerHp(healedHp);
                    var hpEl = document.getElementById("arenaHP");
                    if (hpEl) hpEl.innerText = Math.ceil(healedHp);
                    if (typeof ctxB.spawnFloatingText === "function") {
                        ctxB.spawnFloatingText(
                            typeof ctxB.getHeartX === "function" ? ctxB.getHeartX() : 200,
                            (typeof ctxB.getHeartY === "function" ? ctxB.getHeartY() : 400) - 24,
                            "+" + Math.ceil(actualHeal) + " HP · АДАПТАЦИЯ", "#a8ff83"
                        );
                    }
                }
                _superState.karsRegenNextAt = healedHp < capHp ? now + 4000 : 0;
            }
        } else {
            _superState.karsRegenNextAt = 0;
        }
    }
}
window.MBKarsAdaptationTick = tickKarsAdaptation;

function isKarsSupremeBaseReductionActive() {
    try {
        var card = typeof getMainCard === "function" ? getMainCard() : null;
        if (card) {
            return card.name === "Карс (Высшее существо)" &&
                (typeof hasMasteryAbility !== "function" || hasMasteryAbility(card));
        }
        return typeof getSecretHeartMainCardName === "function" &&
            getSecretHeartMainCardName() === "Карс (Высшее существо)";
    } catch (e) { return false; }
}

window.MBKarsProcessIncomingDamage = function(rawDamage) {
    var damage = Math.max(0, Number(rawDamage) || 0);
    if (damage <= 0 || !isKarsSupremeMainActive()) return damage;

    if (typeof _superState === "undefined") return damage;

    // Сначала синхронизируем тип текущего боя, чтобы первое попадание
    // нового босса не терялось при сбросе адаптации между боями.
    var ctxB = typeof getBossContext === "function" ? getBossContext() : null;
    tickKarsAdaptation(ctxB);

    var now = getKarsAdaptationNow();
    if (!_superState.karsAdaptationInitialized) {
        _superState.karsAdaptationInitialized = true;
        _superState.karsAdaptationLastDamageAt = now;
    }

    var previousHitAt = Number(_superState.karsAdaptationLastDamageAt) || 0;
    var adaptationWasActive = !!_superState.karsAdaptationActive;
    var damageBonusWasActive = !!_superState.karsDamageBonusActive;
    if (damageBonusWasActive ||
        (!adaptationWasActive && (!previousHitAt || now - previousHitAt > 2000 ||
            !(Number(_superState.karsAdaptationStreakStartAt) > 0)))) {
        _superState.karsAdaptationStreakStartAt = now;
        _superState.karsAdaptationActive = false;
    }
    // Попадание сбрасывает таймер бонуса урона, но уже полученная адаптация остаётся.
    _superState.karsAdaptationLastDamageAt = now;
    _superState.karsDamageBonusActive = false;

    tickKarsAdaptation(ctxB);
    // Условное снижение адаптации применяется к каждому попаданию в активной серии.
    return _superState.karsAdaptationActive ? Math.max(1, Math.floor(damage * 0.65)) : damage;
};


window.MBJohnnyTuskGuideProjectile = function(projectile, deltaSeconds, options) {
    var mark = _superState && _superState.johnnyTuskMark;
    if (!mark || !projectile || typeof projectile !== "object") return false;
    if (Date.now() >= Number(mark.expiresAt || 0)) {
        _superState.johnnyTuskMark = null;
        return false;
    }
    if ((options && options.skip === true) ||
        projectile.reflected === true || projectile.isReflected === true ||
        projectile.isEnemy === true || projectile.isBossProjectile === true ||
        projectile.targetType === "seal" || projectile.targetSeal === true ||
        projectile.noBossHoming === true) return false;

    var ctxB = typeof getBossContext === "function" ? getBossContext() : null;
    if (!ctxB || String(ctxB.type || "") !== String(mark.bossType || "")) return false;
    var target = mbJohnnyTuskGetBossTarget(ctxB, mark.targetId);
    if (!target || (mark.targetId && String(target.id || "") !== String(mark.targetId))) return false;

    var x = Number(projectile.x), y = Number(projectile.y);
    var vx = Number(projectile.vx), vy = Number(projectile.vy);
    if (!Number.isFinite(x) || !Number.isFinite(y) ||
        !Number.isFinite(vx) || !Number.isFinite(vy)) return false;
    var speed = Math.hypot(vx, vy);
    if (!(speed > 0.001)) return false;

    var targetX = Number(target.x), targetY = Number(target.y);
    if (!Number.isFinite(targetX) || !Number.isFinite(targetY)) return false;
    var toX = targetX - x, toY = targetY - y;
    var distance = Math.hypot(toX, toY);
    if (!(distance > Math.max(5, Number(target.size || target.radius) || 10))) return false;

    // The correction is capped at 30% of the original flight direction.
    // Do not steer 30% of the remaining error every frame: that compounds into 100% lock-on.
    var markKey = Number(mark.expiresAt) || 0;
    if (projectile.__mbJohnnyTuskGuideMarkAt !== markKey ||
        !Number.isFinite(Number(projectile.__mbJohnnyTuskGuideBaseAngle))) {
        projectile.__mbJohnnyTuskGuideMarkAt = markKey;
        projectile.__mbJohnnyTuskGuideBaseAngle = Math.atan2(vy, vx);
    }
    var baseAngle = Number(projectile.__mbJohnnyTuskGuideBaseAngle);
    var targetAngle = Math.atan2(toY, toX);
    var angleError = Math.atan2(
        Math.sin(targetAngle - baseAngle),
        Math.cos(targetAngle - baseAngle)
    );
    // Always use 30% of the bearing offset from the original shot direction.
    var nextAngle = baseAngle + angleError * 0.30;
    projectile.vx = Math.cos(nextAngle) * speed;
    projectile.vy = Math.sin(nextAngle) * speed;
    if ("angle" in projectile) projectile.angle = nextAngle;
    if ("dirX" in projectile) projectile.dirX = Math.cos(nextAngle);
    if ("dirY" in projectile) projectile.dirY = Math.sin(nextAngle);
    projectile.__mbJohnnyTuskGuided = true;
    return true;
};

// Метка Tusk управляет наведением снарядов и рикошетами, но не усиливает урон.
window.MBJohnnyTuskBoostMarkedDamage = function(bossType, targetId, rawDamage) {
    return Math.max(0, Number(rawDamage) || 0);
};

window.MBKarsApplyDamageBonus = function(rawDamage) {
    var damage = Math.max(0, Number(rawDamage) || 0);
    if (damage <= 0 || typeof _superState === "undefined") return damage;
    if (isKarsSupremeMainActive()) {
        var ctxB = typeof getBossContext === "function" ? getBossContext() : null;
        tickKarsAdaptation(ctxB);
        damage = _superState.karsDamageBonusActive ? Math.max(1, Math.floor(damage * 1.5)) : damage;
    }
    if (_superState.johnnyTuskMark && typeof window.MBJohnnyTuskBoostMarkedDamage === "function") {
        var markContext = typeof getBossContext === "function" ? getBossContext() : null;
        if (markContext && markContext.type !== "rwb" && markContext.type !== "kaido") {
            damage = window.MBJohnnyTuskBoostMarkedDamage(markContext.type, null, damage);
        }
    }
    return damage;
};

// Компактная панель пассивки Карса. Используется в обычной арене и в рендерах уникальных боссов.
window.MBDrawKarsBuffHud = function(targetCtx, startY) {
    if (!targetCtx || typeof _superState === "undefined" || !isKarsSupremeMainActive()) return;
    var ctxB = typeof getBossContext === "function" ? getBossContext() : null;
    if (!ctxB) return;

    var now = getKarsAdaptationNow();
    var lastHitAt = Number(_superState.karsAdaptationLastDamageAt);
    if (!Number.isFinite(lastHitAt) || lastHitAt <= 0 || !_superState.karsAdaptationInitialized) lastHitAt = now;
    var sinceHit = Math.max(0, (now - lastHitAt) / 1000);
    var streakStart = Number(_superState.karsAdaptationStreakStartAt) || 0;
    var adaptationActive = !!_superState.karsAdaptationActive && sinceHit < 8.0;
    var streakRunning = streakStart > 0 && sinceHit <= 2.0 && !adaptationActive;
    var streakProgress = streakRunning ? Math.min(3, Math.max(0, (now - streakStart) / 1000)) : 0;

    // Четыре короткие строки вместо большого списка подписей.
    var rows = [];
    rows.push({
        text: adaptationActive ? "ЗАЩ -35%  |  СКОР +35%" : "ЗАЩ нет  |  СКОР обычная",
        color: adaptationActive ? "#d9c4ff" : "#b9bfce"
    });
    if (adaptationActive) {
        rows.push({
            text: "АДАПТАЦИЯ: активна · " + Math.max(0, 8 - sinceHit).toFixed(1) + "с",
            color: "#e1caff"
        });
    } else if (streakRunning) {
        rows.push({
            text: "СЕРИЯ: " + streakProgress.toFixed(1) + "/3.0с",
            color: "#ffdb91"
        });
    } else if (_superState.karsDamageBonusActive) {
        rows.push({ text: "АДАПТАЦИЯ: готова к новой серии", color: "#b9bfce" });
    } else {
        rows.push({ text: "СЕРИЯ: нужна · 3.0с", color: "#b9bfce" });
    }

    rows.push({
        text: _superState.karsDamageBonusActive
            ? "УРОН БОССУ: +50% АКТИВЕН"
            : (adaptationActive ? "УРОН БОССУ: +50% далее" : "УРОН БОССУ: +50% через " + Math.max(0, 8 - sinceHit).toFixed(1) + "с"),
        color: "#ffe38a"
    });

    var hp = null, maxHp = null;
    try {
        if (typeof ctxB.getPlayerHp === "function" && typeof ctxB.getPlayerMaxHp === "function") {
            hp = Number(ctxB.getPlayerHp());
            maxHp = Number(ctxB.getPlayerMaxHp());
        }
    } catch (e) {}
    if (Number.isFinite(hp) && Number.isFinite(maxHp) && maxHp > 0 && hp > 0 && hp < maxHp * 0.4) {
        var regenAt = Number(_superState.karsRegenNextAt) || 0;
        var regenWait = regenAt > 0 ? Math.max(0, (regenAt - now) / 1000).toFixed(1) + "с" : "скоро";
        rows.push({ text: "РЕГЕН: +2%/4с · тик " + regenWait, color: "#a6f5ad" });
    } else {
        rows.push({ text: "РЕГЕН: +2%/4с при HP<40%", color: "#a6f5ad" });
    }

    var x = 10, y = Math.max(50, Number(startY) || 52);
    var paddingX = 6, paddingY = 4, title = "КАРС · АДАПТАЦИЯ";
    var titleFont = "800 9px Arial, Helvetica, sans-serif";
    var rowFont = "700 8px Arial, Helvetica, sans-serif";
    var titleHeight = 14, rowHeight = 10, maxWidth = 0;

    targetCtx.save();
    targetCtx.textAlign = "left";
    targetCtx.textBaseline = "middle";
    targetCtx.font = rowFont;
    for (var i = 0; i < rows.length; i++) {
        maxWidth = Math.max(maxWidth, targetCtx.measureText(rows[i].text).width);
    }
    targetCtx.font = titleFont;
    maxWidth = Math.max(maxWidth, targetCtx.measureText(title).width);
    var boxWidth = Math.ceil(maxWidth + paddingX * 2 + 3);
    var boxY = y - 4;
    var boxHeight = paddingY * 2 + titleHeight + rows.length * rowHeight + 2;

    targetCtx.fillStyle = "rgba(8, 6, 18, 0.92)";
    targetCtx.fillRect(x, boxY, boxWidth, boxHeight);
    targetCtx.fillStyle = "#aa68e8";
    targetCtx.fillRect(x, boxY, 2, boxHeight);
    targetCtx.strokeStyle = "rgba(190, 145, 245, 0.78)";
    targetCtx.lineWidth = 1;
    targetCtx.strokeRect(x + 0.5, boxY + 0.5, boxWidth - 1, boxHeight - 1);

    targetCtx.font = titleFont;
    targetCtx.fillStyle = "#ead7ff";
    targetCtx.fillText(title, x + paddingX, y + 3);
    targetCtx.strokeStyle = "rgba(208, 174, 255, 0.22)";
    targetCtx.beginPath();
    targetCtx.moveTo(x + paddingX, y + 10);
    targetCtx.lineTo(x + boxWidth - paddingX, y + 10);
    targetCtx.stroke();

    targetCtx.font = rowFont;
    for (var ri = 0; ri < rows.length; ri++) {
        targetCtx.fillStyle = rows[ri].color;
        targetCtx.fillText(rows[ri].text, x + paddingX, y + titleHeight + ri * rowHeight + 4);
    }
    targetCtx.restore();
};

// Единый таймер обновляет адаптацию во всех типах боёв, даже когда в этот
// момент игрок не получает урон и не стреляет: скорость спадает вовремя,
// бонус урона включается через 8 секунд, а лечение идёт каждые 4 секунды.
if (typeof window !== "undefined" && typeof window.setInterval === "function" &&
    !window.__mbKarsAdaptationInterval) {
    window.__mbKarsAdaptationInterval = window.setInterval(function() {
        try {
            var activeContext = typeof getBossContext === "function" ? getBossContext() : null;
            if (activeContext) {
                tickKarsAdaptation(activeContext);
            } else if (typeof _superState !== "undefined" &&
                (_superState.karsAdaptationInitialized || _superState.karsAdaptationActive ||
                 _superState.karsDamageBonusActive || _superState.karsSpeedApplied ||
                 Number(_superState.karsRegenNextAt) > 0)) {
                clearKarsAdaptationState();
            }
        } catch (e) {}
    }, 100);
}

function restoreArenaTimer() {
    if (typeof arenaDodgeTimerInterval !== 'undefined' && arenaDodgeTimerInterval) clearInterval(arenaDodgeTimerInterval);
    if (typeof arenaActive !== 'undefined' && arenaActive) {
        arenaDodgeTimerInterval = setInterval(function() {
            if (typeof arenaPhase !== 'undefined' && arenaPhase === "dodge" && typeof arenaActive !== 'undefined' && arenaActive) {
                if (typeof arenaDodgeTimer !== 'undefined') { arenaDodgeTimer--; if (arenaDodgeTimer <= 0) arenaDodgeTimer = 0; }
                if (typeof updateDodgeTimerDisplay === 'function') updateDodgeTimerDisplay();
            }
        }, 1000);
    }
}

function triggerDekuSmash() {
    var ctxB = getBossContext();
    if (!ctxB) return;

    // ★ РАЗЛОМ ДЕКУ — визуальная атака уже описана ниже в renderSuperVisuals():
    // большие зелёно-красные кулаки, взрывы и трещины.
    // Раньше здесь включался только флаг dekuSmashActive, но сами кулаки
    // в dekuFists никогда не создавались — поэтому атака была невидимой.
    var hx = ctxB.getHeartX();
    var hy = ctxB.getHeartY();

    _superState.dekuSmashActive = true;
    _superState.dekuSmashStartedAt = performance.now();
    _superState.dekuSmashBlackoutTimer = 60;
    _superState.dekuSmashSequenceTimer = 150;
    _superState.dekuFists = [];
    _superState.dekuExplosions = [];
    _superState.earthCracks = [];

    _superState.originalHeartSpeed = ctxB.getHeartSpeed();
    _superState.originalGlobalSpeedMod = (typeof arenaGlobalSpeedMod !== 'undefined') ? arenaGlobalSpeedMod : 1.0;

    // Замедление сердца во время самого Разлома.
    ctxB.setHeartSpeed(_superState.originalHeartSpeed / 3);
    if (typeof arenaGlobalSpeedMod !== 'undefined') arenaGlobalSpeedMod = 0.33;

    // ★ Создаём волну ударов вокруг сердца.
    // delay — момент появления каждого кулака в существующей sequence-системе.
    var fistCount = 9;
    for (var fi = 0; fi < fistCount; fi++) {
        var angle = (fi / fistCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
        var distance = 75 + Math.random() * 115;
        var fx = Math.max(20, Math.min(380, hx + Math.cos(angle) * distance));
        var fy = Math.max(45, Math.min(475, hy + Math.sin(angle) * distance));
        _superState.dekuFists.push({
            x: fx,
            y: fy,
            radius: 30 + Math.random() * 10,
            delay: 12 + fi * 14 + Math.random() * 8,
            active: false,
            angle: angle
        });
    }

    // ★ Центральный удар — появляется последним и выглядит мощнее.
    _superState.dekuFists.push({
        x: hx,
        y: hy,
        radius: 48,
        delay: 138,
        active: false,
        angle: 0
    });

    // ★ Земля/арена трескается в момент запуска.
    for (var ci = 0; ci < 14; ci++) {
        var crackAngle = (ci / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.18;
        _superState.earthCracks.push({
            x: hx,
            y: hy,
            angle: crackAngle,
            length: 35 + Math.random() * 80,
            life: 1.4
        });
    }

    // Начальная вспышка и кольцо удара.
    _superState.dekuExplosions.push({
        x: hx,
        y: hy,
        life: 0.55,
        maxLife: 0.55
    });
    addShockwaveRing(hx, hy, "#44ff44", 520, 0.7, 6);
    _superState.screenShakeAmount = 22;
    _superState.screenFlashWhite = 4;

    if (typeof playArenaSound === 'function') {
        playArenaSound(80, 'sawtooth', 2.0, 0.3);
    }
}

function activateDekuEarthShatter() {
    if (!_superState.dekusActive) return false;
    if (Number(_superState.dekuEarthShatterUsesRemaining) <= 0) return false;
    if (!_superState.dekuEarthShatterReady || Number(_superState.dekuEarthShatterCooldown) > 0) return false;
    var ctxB = getBossContext();
    if (!ctxB) return false;
    _superState.dekuEarthShatterUsesRemaining = Math.max(0, Number(_superState.dekuEarthShatterUsesRemaining) - 1);
    _superState.dekuEarthShatterReady = false;
    _superState.dekuEarthShatterCooldown = 25;
    triggerDekuSmash();
    var dmg = Math.max(1, Math.floor(ctxB.getBossMaxHp() * 0.12));
    applyBossDamageToContext(ctxB, dmg, "Деку: Разлом");
    ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 40, "РАЗЛОМ ДЕКУ!", "#44ff44");
    notifyWaystarSuperAction("Деку (100%) — РАЗЛОМ");
    return true;
}

var _mbWaystarDashUiLockState = false;
function mbIsWaystarPhase2DashLocked() {
    return typeof waystarActive !== "undefined" && waystarActive === true &&
        typeof waystarState !== "undefined" && waystarState === "phase2";
}
function mbBlockWaystarPhase2Dash() {
    if (!mbIsWaystarPhase2DashLocked()) return false;
    if (typeof showFloatingText === "function") {
        showFloatingText("ПУТЕВОДНАЯ ЗВЕЗДА ЗАПРЕЩАЕТ РЫВКИ ВО ВТОРОЙ ФАЗЕ!", "#aeeaff");
    }
    return true;
}

function activateDekuDashSmash() {
    if (mbBlockWaystarPhase2Dash()) return false;
    if (!_superState.dekusActive) return false;
    if (Number(_superState.dekuDashSmashUsesRemaining) <= 0) return false;
    if (!_superState.dekuDashSmashReady || Number(_superState.dekuDashSmashCooldown) > 0) return false;
    var ctxB = getBossContext();
    if (!ctxB) return false;
    _superState.dekuDashSmashUsesRemaining = Math.max(0, Number(_superState.dekuDashSmashUsesRemaining) - 1);
    _superState.dekuDashSmashReady = false;
    _superState.dekuDashSmashCooldown = 20;
    var dx = 0, dy = 0;
    if (typeof keys !== 'undefined') {
        if (keys.w || keys.up) dy = -1;
        if (keys.s || keys.down) dy = 1;
        if (keys.a || keys.left) dx = -1;
        if (keys.d || keys.right) dx = 1;
    }
    if (dx === 0 && dy === 0) { var ang = Math.random() * Math.PI * 2; dx = Math.cos(ang); dy = Math.sin(ang); }
    var len = Math.sqrt(dx*dx + dy*dy) || 1; dx /= len; dy /= len;
    _superState.dekuDash = { startX: ctxB.getHeartX(), startY: ctxB.getHeartY(), dirX: dx, dirY: dy, distance: 200, traveled: 0, trail: [], life: 0.4 };
    var dmg = Math.max(1, Math.floor(ctxB.getBossMaxHp() * 0.08));
    applyBossDamageToContext(ctxB, dmg, "Деку: Рывок-сокрушение");
    var dashWidth = 60;
    var atk = ctxB.getAttacks();
    for (var i = atk.length - 1; i >= 0; i--) {
        var a = atk[i];
        var ax = a.x + (a.size || a.radius || 20) / 2;
        var ay = a.y + (a.size || a.radius || 20) / 2;
        var t = ((ax - ctxB.getHeartX()) * dx + (ay - ctxB.getHeartY()) * dy) / (dx*dx + dy*dy);
        if (t > 0 && t < 200) {
            var projX = ctxB.getHeartX() + dx * t;
            var projY = ctxB.getHeartY() + dy * t;
            if (Math.sqrt((ax - projX)*(ax - projX) + (ay - projY)*(ay - projY)) < dashWidth) {
                atk.splice(i, 1);
                ctxB.getParticles().push({ x: ax, y: ay, vx: (Math.random()-0.5)*8, vy: (Math.random()-0.5)*8, life: 20, maxLife: 20, color: "#44ff44", size: 3 });
            }
        }
    }
    _superState.screenShakeAmount = 15;
    addShockwaveRing(ctxB.getHeartX(), ctxB.getHeartY(), "#44ff44", 400, 0.5, 5);
    ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 30, "РЫВОК! -8%", "#44ff44");
    notifyWaystarSuperAction("Деку (100%) — РЫВОК");
    return true;
}

function deactivateDeku100() {
    if (!_superState.dekusActive) return;
    var ab = superAbilities["Деку (100%)"];
    if (ab.onDeactivate) ab.onDeactivate();
    _activeSuperName = null;
    startCooldown("Деку (100%)", ab.cooldown);
    updateSuperButton();
}

function activateAllmightHurricane() {
    if (!_allmightHurricaneReady) return;
    if (_allmightHurricaneCooldown > 0) return;
    var ctxB = getBossContext();
    if (!ctxB) return;
    _superState.allmightHurricane = true;
    _superState.allmightHurricaneTimer = 2.0;
    _superState.allmightHurricaneAngle = 0;
    _allmightHurricaneCooldown = 5.0;
    var hurricaneRadius = 150;
    var atk = ctxB.getAttacks();

    for (var a of atk) {
        var ax = a.x + (a.size || a.radius || 20) / 2;
        var ay = a.y + (a.size || a.radius || 20) / 2;
        var dist = Math.hypot(ax - ctxB.getHeartX(), ay - ctxB.getHeartY());
        if (dist < hurricaneRadius) {
            var dx = ax - ctxB.getHeartX();
            var dy = ay - ctxB.getHeartY();
            var d = Math.sqrt(dx*dx + dy*dy) || 1;
            if (a.spd !== undefined) a.spd += (dx / d) * 8 + (dy / d) * 4;
            if (a.spdY !== undefined) a.spdY += (dy / d) * 8 - (dx / d) * 4;
            if (a.vx !== undefined) a.vx += (dx / d) * 8 + (dy / d) * 4;
            if (a.vy !== undefined) a.vy += (dy / d) * 8 - (dx / d) * 4;
        }
    }
    addShockwaveRing(ctxB.getHeartX(), ctxB.getHeartY(), "#00ffff", 400, 0.5, 6);
    _superState.screenShakeAmount = 15;
    ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 40, "УРАГАН!", "#00ffff");
    console.log("[SUPER] 🌪️ Ураган Всемогущего активирован на", ctxB.type);
    notifyWaystarSuperAction("Всемогущий — УРАГАН");
}



function getMainCard() {
    if (typeof window !== "undefined" && window.__mbBossTestMode && window.__mbBossTestMainCard) return window.__mbBossTestMainCard;
    if (typeof team !== 'undefined' && typeof mainCardIndex !== 'undefined' && team.length > 0) {
        var idx = team[mainCardIndex];
        if (typeof myCards !== 'undefined' && idx >= 0 && idx < myCards.length) return myCards[idx];
    }
    return null;
}

function isWhitebeardMainActive() {
    try {
        if (typeof getMainCard !== "function") return false;
        var card = getMainCard();
        var testUltimate = typeof window !== "undefined" && window.__mbBossTestMode &&
            window.__mbBossTestAbilityMode === "ultimate";
        return !!(card && card.name === "Белоус" &&
            (testUltimate || typeof hasMasteryAbility !== "function" || hasMasteryAbility(card)));
    } catch(e) {}
    return false;
}

function clearWhitebeardSkillState() {
    _superState.whitebeardSkillCooldown = 0;
    _superState.whitebeardSkillWindow = 0;
    _superState.whitebeardSkillMode = "strike";
    _superState.whitebeardTsunamiUsed = false;
    _superState.whitebeardTsunamiPending = 0;
    _superState.whitebeardSkillTsunamiActive = false;
    _superState.whitebeardSkillTsunamiY = 540;
    _superState.whitebeardSkillTsunamiHitId = 0;
}

function whitebeardSkillStrike() {
    if ((!arenaActive && !isUniqueBossActive()) || !isWhitebeardMainActive()) return;
    if (typeof arenaPhase !== "undefined" && arenaPhase === "attack" && !(window.__mbBossTestMode && window.__mbBossTestAbilityMode === "ultimate")) {
        if (typeof showFloatingText === "function") showFloatingText("⚔️ СНАЧАЛА ЗАКОНЧИ АТАКУ!", "#ffdd00");
        return;
    }
    if (_superState.whitebeardSkillCooldown > 0) {
        if (typeof showFloatingText === "function") showFloatingText("⏳ УДАР: " + Math.ceil(_superState.whitebeardSkillCooldown) + "с", "#ffaa00");
        return;
    }
    var c = getBossContext();
    if (!c) return;

    var hx = c.getHeartX(), hy = c.getHeartY();
    _superState.whitebeardSkillCooldown = 30;
    _superState.whitebeardSkillWindow = 20;
    _superState.whitebeardSkillMode = "tsunami";
    _superState.whitebeardTsunamiUsed = false;
    _superState.whitebeardTsunamiPending = 0;

    var atk = c.getAttacks();
    for (var i = 0; i < atk.length; i++) {
        var a = atk[i];
        var ax = (a.x || 0) + (a.size || a.radius || 20) / 2;
        var ay = (a.y || 0) + (a.size || a.radius || 20) / 2;
        var dx = ax - hx, dy = ay - hy;
        var dist = Math.sqrt(dx * dx + dy * dy) || 1;
        var push = 8 + Math.max(0, 120 - Math.min(120, dist)) / 15;
        var nx = dx / dist, ny = dy / dist;
        if (a.spd !== undefined) a.spd += nx * push;
        if (a.spdY !== undefined) a.spdY += ny * push;
        if (a.vx !== undefined) a.vx += nx * push;
        if (a.vy !== undefined) a.vy += ny * push;
        if (a._whitebeardPushTimer === undefined) a._whitebeardPushTimer = 0.18;
    }

    if (c.addShockwave) {
        c.addShockwave(hx, hy, "#00ccff", 850, 0.8, 10);
        c.addShockwave(hx, hy, "#ffffff", 520, 0.55, 5);
    } else {
        addShockwaveRing(hx, hy, "#00ccff", 850, 0.8, 10);
        addShockwaveRing(hx, hy, "#ffffff", 520, 0.55, 5);
    }
    var wbParticles = c.getParticles ? c.getParticles() : [];
    for(var pi=0;pi<70;pi++){var pa=Math.random()*Math.PI*2,pr=30+Math.random()*180;wbParticles.push({x:hx,y:hy,vx:Math.cos(pa)*pr/18,vy:Math.sin(pa)*pr/18,life:42,maxLife:42,color:pi%2?"#66ddff":"#ffffff",size:2+Math.random()*5});}
    if(c.spawnFloatingText)c.spawnFloatingText(hx,hy-40,"💥 ГУРА-ГУРА! АТАКИ ОТБРОШЕНЫ!","#66ddff");
    _superState.screenShakeAmount = 22;
    _superState.screenFlashWhite = 5;
    if (c.spawnFloatingText) c.spawnFloatingText(hx,hy-20,"👊 ГУРА-ГУРА: УДАР В СТОРОНЫ!","#66ddff");
    if (c.playSound) c.playSound(95,"square",0.45,0.25);
}

function whitebeardSkillTsunami() {
    if ((!arenaActive && !isUniqueBossActive()) || !isWhitebeardMainActive()) return;
    if (typeof arenaPhase !== "undefined" && arenaPhase === "attack" && !(window.__mbBossTestMode && window.__mbBossTestAbilityMode === "ultimate")) {
        if (typeof showFloatingText === "function") showFloatingText("⚔️ СНАЧАЛА ЗАКОНЧИ АТАКУ!", "#ffdd00");
        return;
    }
    if (_superState.whitebeardSkillWindow <= 0 || _superState.whitebeardSkillMode !== "tsunami") return;
    if (_superState.whitebeardTsunamiUsed || _superState.whitebeardTsunamiPending > 0 || _superState.whitebeardSkillTsunamiActive) return;

    _superState.whitebeardTsunamiUsed = true;
    _superState.whitebeardTsunamiPending = 1.5;
    if (typeof showFloatingText === "function") showFloatingText("🌊 ЦУНАМИ ЗАРЯЖАЕТСЯ... 1.5с", "#66ddff");
    if (typeof playArenaSound === "function") playArenaSound(180, "sine", 0.4, 0.12);
}

function useWhitebeardSkill() {
    if ((!arenaActive && !isUniqueBossActive()) || !isWhitebeardMainActive()) return;
    if (typeof arenaPhase !== "undefined" && arenaPhase === "attack" && !(window.__mbBossTestMode && window.__mbBossTestAbilityMode === "ultimate")) {
        if (typeof showFloatingText === "function") showFloatingText("⚔️ СНАЧАЛА ЗАКОНЧИ АТАКУ!", "#ffdd00");
        return;
    }
    if (_superState.whitebeardSkillWindow > 0 && _superState.whitebeardSkillMode === "tsunami") {
        whitebeardSkillTsunami();
    } else {
        whitebeardSkillStrike();
    }
    notifyWaystarSuperAction("Белоус — Гура-Гура");
}

function updateWhitebeardSkill(dt) {
    var uniqueActive = isUniqueBossActive();
    if (!arenaActive && !uniqueActive) return;
    if (!isWhitebeardMainActive()) {
        _superState.whitebeardSkillWindow = 0;
        _superState.whitebeardSkillMode = "strike";
        _superState.whitebeardTsunamiUsed = false;
        _superState.whitebeardTsunamiPending = 0;
        _superState.whitebeardSkillTsunamiActive = false;
        return;
    }

    if (_superState.whitebeardSkillCooldown > 0)
        _superState.whitebeardSkillCooldown = Math.max(0, _superState.whitebeardSkillCooldown - dt);

    if (_superState.whitebeardSkillWindow > 0) {
        _superState.whitebeardSkillWindow = Math.max(0, _superState.whitebeardSkillWindow - dt);
        if (_superState.whitebeardSkillWindow <= 0) {
            _superState.whitebeardSkillMode = "strike";
            _superState.whitebeardTsunamiUsed = false;
            _superState.whitebeardTsunamiPending = 0;
        }
    }

    if (_superState.whitebeardTsunamiPending > 0) {
        _superState.whitebeardTsunamiPending = Math.max(0, _superState.whitebeardTsunamiPending - dt);
        if (_superState.whitebeardTsunamiPending <= 0) {
            _superState.whitebeardSkillTsunamiActive = true;
            _superState.whitebeardSkillTsunamiY = 540;
            _superState.whitebeardSkillTsunamiHitId++;
            if (typeof showFloatingText === "function") showFloatingText("🌊 ЦУНАМИ!!!", "#00ddff");
            _superState.screenShakeAmount = 12;
            if (typeof playArenaSound === "function") playArenaSound(420, "sine", 0.9, 0.18);
        }
    }

    if (_superState.whitebeardSkillTsunamiActive) {
        _superState.whitebeardSkillTsunamiY -= 125 * dt;
        var c = getBossContext();
        if (c) {
            var atk = c.getAttacks();
            var waveY = _superState.whitebeardSkillTsunamiY;
            for (var i = 0; i < atk.length; i++) {
                var a = atk[i];
                if (a._wbTsunamiHitId === _superState.whitebeardSkillTsunamiHitId) continue;
                var ay = (a.y || 0) + (a.size || a.radius || 20) / 2;
                if (Math.abs(ay - waveY) < 65) {
                    a._wbTsunamiHitId = _superState.whitebeardSkillTsunamiHitId;
                    if (a.spd !== undefined) a.spd *= 0.45;
                    if (a.spdY !== undefined) a.spdY *= 0.45;
                    if (a.vx !== undefined) a.vx *= 0.45;
                    if (a.vy !== undefined) a.vy *= 0.45;
                    var ax = (a.x || 0) + (a.size || a.radius || 20) / 2;
                    var dx = ax - 200;
                    var dy = ay - waveY;
                    var len = Math.sqrt(dx * dx + dy * dy) || 1;
                    if (a.vy !== undefined) a.vy -= 3 + Math.random() * 2;
                    if (a.spdY !== undefined) a.spdY -= 3 + Math.random() * 2;
                    c.getParticles().push({x:ax,y:ay,vx:(Math.random()-.5)*6,vy:-2-Math.random()*4,life:24,maxLife:24,color:"#66ddff",size:3+Math.random()*3});
                }
            }
        }
        if (_superState.whitebeardSkillTsunamiY < -80) {
            _superState.whitebeardSkillTsunamiActive = false;
        }
    }

    updateWhitebeardSkillButton();
}

function updateWhitebeardSkillButton() {
    var btn = document.getElementById("whitebeardSkillBtn");
    if (!btn) return;
    var uniqueBoss = isUniqueBossActive();
    if ((!arenaActive && !uniqueBoss) || !isWhitebeardMainActive() || uniqueBoss === "rwb") {
        btn.style.display = "none";
        btn.disabled = false;
        return;
    }

    btn.style.display = "block";
    btn.style.width = "auto";
    btn.style.minWidth = "190px";
    btn.style.boxSizing = "border-box";
    btn.style.padding = "8px 18px";
    btn.style.fontSize = "14px";
    btn.style.whiteSpace = "nowrap";

    if (typeof arenaPhase !== "undefined" && arenaPhase === "attack" && !(window.__mbBossTestMode && window.__mbBossTestAbilityMode === "ultimate")) {
        btn.disabled = true;
        btn.textContent = "⚔️ ЗАКОНЧИ АТАКУ";
        btn.style.background = "#555";
        btn.style.animation = "none";
        return;
    }

    if (_superState.whitebeardTsunamiPending > 0) {
        btn.disabled = true;
        btn.textContent = "⏳ ЦУНАМИ (" + _superState.whitebeardTsunamiPending.toFixed(1) + "с)";
        btn.style.background = "#555";
        btn.style.animation = "none";
        return;
    }

    if (_superState.whitebeardSkillWindow > 0 && _superState.whitebeardSkillMode === "tsunami") {
        if (_superState.whitebeardTsunamiUsed) {
            btn.disabled = true;
            btn.textContent = "✅ ЦУНАМИ ЗАПУЩЕНО";
            btn.style.background = "linear-gradient(135deg,#0b5,#00aaff)";
            btn.style.animation = "none";
        } else {
            btn.disabled = false;
            btn.textContent = "🌊 БЕЛОУС: ЦУНАМИ (" + Math.ceil(_superState.whitebeardSkillWindow) + "с)";
            btn.style.background = "linear-gradient(135deg,#00ccff,#0066aa)";
            btn.style.animation = "superPulse 2s infinite";
        }
        return;
    }

    if (_superState.whitebeardSkillCooldown > 0) {
        btn.disabled = true;
        btn.textContent = "⏳ БЕЛОУС: УДАР (" + Math.ceil(_superState.whitebeardSkillCooldown) + "с)";
        btn.style.background = "#555";
        btn.style.animation = "none";
        return;
    }

    btn.disabled = false;
    btn.textContent = "💥 БЕЛОУС: УДАР";
    btn.style.background = "linear-gradient(135deg,#00ccff,#0066aa)";
    btn.style.animation = "superPulse 2s infinite";
}

window.isWhitebeardMainActive = isWhitebeardMainActive;

function notifyWaystarSuperAction(superName) {
    try {
        var api = (typeof window !== 'undefined') ? window.MBOnlineWaystar : null;
        if (api && api.active && typeof api.onSuperAction === 'function') {
            api.onSuperAction(String(superName || 'SUPER').slice(0, 48));
        }
    } catch (_error) {}
}

function isWaystarNikaSuperForced() {
    return typeof window !== "undefined" &&
        window.__mbWaystarForceNikaSuper === true &&
        !!window.__mbWaystarNikaCard;
}
function getSuperMainCardForCurrentFight() {
    return isWaystarNikaSuperForced() ? window.__mbWaystarNikaCard : getMainCard();
}



const GURREN_FORM1_SPRITE = {
    path: "Model/Gurren.png",
    preloadKey: "gurrenForm1Model",
    image: null,
    loading: false,
    failed: false
};
function getGurrenForm1Sprite() {
    var entry=GURREN_FORM1_SPRITE;
    if(entry.failed)return null;
    if(entry.image&&entry.image.complete&&entry.image.naturalWidth>0)return entry.image;
    if(!entry.image&&!entry.loading){
        entry.loading=true;
        try{
            var preloaded=typeof window.getPreloadedImage==="function"
                ?window.getPreloadedImage(entry.preloadKey,encodeURI(entry.path)):null;
            var img=preloaded||new Image();
            entry.image=img;
            var onLoaded=function(){
                entry.loading=false;
                if(!img.naturalWidth){
                    entry.failed=true;entry.image=null;
                    console.warn("[GURREN] Не удалось загрузить модель первой формы:",entry.path);
                }
            };
            var onFailed=function(){
                entry.failed=true;entry.loading=false;entry.image=null;
                console.warn("[GURREN] Не удалось загрузить модель первой формы:",entry.path);
            };
            if(!preloaded){
                img.onload=onLoaded;img.onerror=onFailed;img.src=encodeURI(entry.path);
            }else if(img.complete){
                entry.loading=false;
                if(!img.naturalWidth){entry.failed=true;entry.image=null;}
            }else{
                img.addEventListener("load",onLoaded,{once:true});
                img.addEventListener("error",onFailed,{once:true});
            }
        }catch(e){
            entry.failed=true;entry.loading=false;entry.image=null;
            console.warn("[GURREN] Ошибка инициализации модели:",e);
        }
    }
    return entry.image&&entry.image.complete&&entry.image.naturalWidth>0?entry.image:null;
}
function drawGurrenForm1Sprite(ctx,cx,cy,heartSize,scale,rotation,alpha) {
    // Во время подкопа модель полностью уходит под поверхность.
    if (typeof mbGurrenIsBurrowed === "function" && mbGurrenIsBurrowed()) return true;
    if(!ctx)return false;
    var img=getGurrenForm1Sprite();
    if(!img)return false;
    var size=Math.max(8,Number(heartSize)||14);
    var modelScale=Math.max(0.65,Math.min(3,Number(scale)||1));
    var maxW=Math.max(22,size*2.85*modelScale);
    var maxH=Math.max(26,size*3.35*modelScale);
    var fit=Math.min(maxW/img.naturalWidth,maxH/img.naturalHeight);
    var w=img.naturalWidth*fit,h=img.naturalHeight*fit;
    ctx.save();
    ctx.translate(Number(cx)||0,Number(cy)||0);
    ctx.rotate(Number(rotation)||0);
    if(Number.isFinite(Number(alpha)))ctx.globalAlpha*=Math.max(0,Math.min(1,Number(alpha)));
    var potato=!!(window.MBShouldReduceBossEffects&&window.MBShouldReduceBossEffects());
    if(!potato){ctx.shadowColor="#e94339";ctx.shadowBlur=5;}
    ctx.drawImage(img,-w/2,-h/2,w,h);
    ctx.restore();
    return true;
}
window.MBDrawGurrenForm1Model=drawGurrenForm1Sprite;

const GURREN_FORM2_SPRITE = {
    path: "Model/Lagann!.png",
    preloadKey: "gurrenForm2Model",
    image: null,
    loading: false,
    failed: false
};
function getGurrenForm2Sprite() {
    var entry=GURREN_FORM2_SPRITE;
    if(entry.failed)return null;
    if(entry.image&&entry.image.complete&&entry.image.naturalWidth>0)return entry.image;
    if(!entry.image&&!entry.loading){
        entry.loading=true;
        try{
            var preloaded=typeof window.getPreloadedImage==="function"
                ?window.getPreloadedImage(entry.preloadKey,encodeURI(entry.path)):null;
            var img=preloaded||new Image();
            entry.image=img;
            var onLoaded=function(){
                entry.loading=false;
                if(!img.naturalWidth){
                    entry.failed=true;entry.image=null;
                    console.warn("[GURREN] Не удалось загрузить модель второй формы:",entry.path);
                }
            };
            var onFailed=function(){
                entry.failed=true;entry.loading=false;entry.image=null;
                console.warn("[GURREN] Не удалось загрузить модель второй формы:",entry.path);
            };
            if(!preloaded){
                img.onload=onLoaded;img.onerror=onFailed;img.src=encodeURI(entry.path);
            }else if(img.complete){
                entry.loading=false;
                if(!img.naturalWidth){entry.failed=true;entry.image=null;}
            }else{
                img.addEventListener("load",onLoaded,{once:true});
                img.addEventListener("error",onFailed,{once:true});
            }
        }catch(e){
            entry.failed=true;entry.loading=false;entry.image=null;
            console.warn("[GURREN] Ошибка инициализации модели второй формы:",e);
        }
    }
    return entry.image&&entry.image.complete&&entry.image.naturalWidth>0?entry.image:null;
}
function drawGurrenForm2Sprite(ctx,cx,cy,heartSize,scale,rotation,alpha) {
    // Единая проверка скрывает модель во всех аренах, включая прямой рендер уникальных боссов.
    if (typeof mbGurrenIsBurrowed === "function" && mbGurrenIsBurrowed()) return true;
    if(!ctx)return false;
    var img=getGurrenForm2Sprite();
    if(!img)return false;
    var size=Math.max(8,Number(heartSize)||14);
    var modelScale=Math.max(0.65,Math.min(3,Number(scale)||1));
    // Дополнительные 30% к размерам модели.
    var maxW=Math.max(22,size*2.85*modelScale*1.30);
    var maxH=Math.max(26,size*3.35*modelScale*1.30);
    var fit=Math.min(maxW/img.naturalWidth,maxH/img.naturalHeight);
    var w=img.naturalWidth*fit,h=img.naturalHeight*fit;
    var now=typeof performance!=="undefined"&&performance.now?performance.now():Date.now();
    var idleBob=Math.sin(now/235)*1.15;
    var idleTilt=Math.sin(now/410)*0.016;
    ctx.save();
    // Лаганн стоит выше точки столкновения; лёгкое движение делает мех живым.
    ctx.translate(Number(cx)||0,(Number(cy)||0)-size*modelScale*0.78*1.30+20+idleBob);
    ctx.rotate((Number(rotation)||0)+idleTilt);
    if(Number.isFinite(Number(alpha)))ctx.globalAlpha*=Math.max(0,Math.min(1,Number(alpha)));
    var potato=!!(window.MBShouldReduceBossEffects&&window.MBShouldReduceBossEffects());
    if(!potato){ctx.shadowColor="#e94339";ctx.shadowBlur=5;}
    ctx.drawImage(img,-w/2,-h/2,w,h);
    ctx.restore();
    return true;
}
window.MBDrawGurrenForm2Model=drawGurrenForm2Sprite;


function isGurrenMainCard(card) {
    var selected = card || (typeof getMainCard === "function" ? getMainCard() : null);
    return !!(selected && selected.gurrenCard === true);
}
function bindGurrenInput() {
    if (_superState.gurrenInputBound || typeof window.addEventListener !== "function") return;
    _superState.gurrenInputBound = true;
    window.addEventListener("keydown", function(ev) {
        var key = String(ev.key || "").toLowerCase();
        if (key === "w" || key === "a" || key === "s" || key === "d" || key === "arrowup" || key === "arrowdown" || key === "arrowleft" || key === "arrowright") _superState.gurrenInputKeys[key] = true;
    }, true);
    window.addEventListener("keyup", function(ev) {
        var key = String(ev.key || "").toLowerCase();
        if (key in _superState.gurrenInputKeys) _superState.gurrenInputKeys[key] = false;
    }, true);
    window.addEventListener("blur", function() {
        Object.keys(_superState.gurrenInputKeys).forEach(function(key) { _superState.gurrenInputKeys[key] = false; });
    });
}
bindGurrenInput();

function getGurrenStonePositions() {
    if (!_superState.gurrenTransformed || !Array.isArray(_superState.gurrenTrailStones)) return [];
    var now = Date.now();
    _superState.gurrenTrailStones = _superState.gurrenTrailStones.filter(function(stone) { return stone && Number(stone.expiresAt) > now; });
    _superState.gurrenStoneCharges = _superState.gurrenTrailStones.length;
    return _superState.gurrenTrailStones;
}
window.MBGurrenGetStonePositions = getGurrenStonePositions;

const GURREN_COMBAT_FORM_MAX = 3; // В бою доступны Гуррен, Гуррен-Лаганн и Арк-Гуррен-Лаганн.
function mbGurrenSelectedLevel() {
    var card=typeof getMainCard==="function"?getMainCard():null;
    if(!card||card.gurrenCard!==true)return 1;
    var unlocked=Math.max(1,Math.min(GURREN_COMBAT_FORM_MAX,Math.floor(Number(card.gurrenUnlockedLevel)||1)));
    return Math.max(1,Math.min(unlocked,Math.floor(Number(card.gurrenLevel)||1)));
}
function mbGurrenMaxUnlockedLevel() {
    var card=typeof getMainCard==="function"?getMainCard():null;
    return card&&card.gurrenCard===true?Math.max(1,Math.min(GURREN_COMBAT_FORM_MAX,Math.floor(Number(card.gurrenUnlockedLevel)||1))):1;
}
function mbGurrenActiveLevel() {
    return _superState&&_superState.gurrenTransformed
        ? Math.max(1,Math.min(GURREN_COMBAT_FORM_MAX,Math.floor(Number(_superState.gurrenActiveLevel)||1))) : 0;
}
function mbGurrenIsEmpowered() {
    var card=typeof getMainCard==="function"?getMainCard():null;
    return !!(_superState&&_superState.gurrenTransformed&&card&&card.gurrenCard===true);
}
function mbGurrenIsLevelTwo() {
    return mbGurrenIsEmpowered() && mbGurrenActiveLevel() >= 2;
}
window.MBGurrenGetTransformScale = function() {
    var level=mbGurrenActiveLevel();
    return level>=3?4:(level>=2?2.5:1.5);
};
window.MBGurrenGetSelectedLevel = mbGurrenSelectedLevel;
window.MBGurrenGetActiveLevel = mbGurrenActiveLevel;
function mbJohnnyHorseMountedNow() {
    var horseState = typeof window !== "undefined" ? window.__mbStandUserState : null;
    return !!(horseState &&
        horseState.johnnyHorseCardName === "Джонни Джостар (Tusk Act 4)" &&
        horseState.johnnyHorseMounted === true);
}
window.MBJohnnyHorseIsMounted = mbJohnnyHorseMountedNow;
window.MBJohnnyHorseScaleHitbox = function(radius) {
    var base = Math.max(0, Number(radius) || 0);
    // Для лошади это вертикальная полуось вытянутого хитбокса, а не круг вокруг центра.
    return mbJohnnyHorseMountedNow() ? base * 2.0 : base;
};
window.MBGurrenGetHitboxRadius = function(fallback) {
    var base=Math.max(0,Number(fallback)||0);
    if(_superState&&_superState.gurrenTransformed&&mbGurrenActiveLevel()===2){
        // Компактный хитбокс второй формы: без прежнего увеличения радиуса в 1.5 раза.
        // Центр оставляем на позиции игрока: верхний рог/антенна остаются вне хитбокса.
        var bodyRadius=(Number(_superState.gurrenOriginalSize)||14)*4.65*0.85*0.8;
        base = Math.max(base,bodyRadius);
    }
    return typeof window.MBJohnnyHorseScaleHitbox === "function"
        ? window.MBJohnnyHorseScaleHitbox(base)
        : base;
};
window.MBGurrenGetHitboxOffsetY = function() {
    if(!_superState||!_superState.gurrenTransformed||mbGurrenActiveLevel()!==2)return 0;
    var baseSize=Math.max(8,Number(_superState.gurrenOriginalSize)||14);
    var modelScale=2.5;
    var idleBob=Math.sin((typeof performance!=="undefined"&&performance.now?performance.now():Date.now())/235)*1.15;
    // The arena draws the heart at y-2, then offsets the mech sprite upward.
    return -2-baseSize*modelScale*0.78*1.30+20+idleBob;
};

var _mbGurrenHitboxPointCache={key:"",points:null};
function mbGurrenHitboxPointSegmentDistanceSq(px,py,ax,ay,bx,by){
 var dx=bx-ax,dy=by-ay,den=dx*dx+dy*dy,u=den?Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/den)):0;
 var qx=ax+u*dx,qy=ay+u*dy,ex=px-qx,ey=py-qy;return ex*ex+ey*ey;
}
function mbGurrenHitboxPointInPolygon(x,y,p){
 var inside=false;for(var i=0,j=p.length-1;i<p.length;j=i++){var a=p[i],b=p[j];if(((a.y>y)!==(b.y>y))&&(x<(b.x-a.x)*(y-a.y)/(b.y-a.y||0.000001)+a.x))inside=!inside;}return inside;
}
function mbGurrenHitboxSegmentsIntersect(a,b,c,d){
 function o(p,q,r){return(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);}
 function on(p,q,r){return Math.abs(o(p,q,r))<0.0001&&r.x>=Math.min(p.x,q.x)-0.0001&&r.x<=Math.max(p.x,q.x)+0.0001&&r.y>=Math.min(p.y,q.y)-0.0001&&r.y<=Math.max(p.y,q.y)+0.0001;}
 var a1=o(a,b,c),a2=o(a,b,d),a3=o(c,d,a),a4=o(c,d,b);
 if(((a1>0&&a2<0)||(a1<0&&a2>0))&&((a3>0&&a4<0)||(a3<0&&a4>0)))return true;
 return on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);
}
function mbGurrenHitboxSegmentDistanceSq(a,b,c,d){
 if(mbGurrenHitboxSegmentsIntersect(a,b,c,d))return 0;
 return Math.min(mbGurrenHitboxPointSegmentDistanceSq(a.x,a.y,c.x,c.y,d.x,d.y),mbGurrenHitboxPointSegmentDistanceSq(b.x,b.y,c.x,c.y,d.x,d.y),mbGurrenHitboxPointSegmentDistanceSq(c.x,c.y,a.x,a.y,b.x,b.y),mbGurrenHitboxPointSegmentDistanceSq(d.x,d.y,a.x,a.y,b.x,b.y));
}
function mbGurrenHitboxGetPoints(px,py,fallback,shapeScale){
 var scale=Math.max(0.05,Math.min(2,Number(shapeScale)||1));
 var cx=Number(px)||0,baseRadius=Math.max(0,Number(fallback)||0)*scale;
 if(mbJohnnyHorseMountedNow()&&baseRadius>0.001){
  // Лошадь занимает длинный горизонтальный силуэт: капсула вдвое длиннее прежнего круглого хитбокса.
  var horseRadius=baseRadius,halfBody=horseRadius*1.05;
  var horseKey=["johnny-horse",Math.round(cx*4)/4,Math.round((Number(py)||0)*4)/4,horseRadius].join("|");
  if(_mbGurrenHitboxPointCache.key===horseKey&&_mbGurrenHitboxPointCache.points)return _mbGurrenHitboxPointCache.points;
  var horsePoints=[],capSteps=16;
  for(var hr=0;hr<=capSteps;hr++){
   var rightAngle=-Math.PI/2+Math.PI*hr/capSteps;
   horsePoints.push({x:cx+halfBody+Math.cos(rightAngle)*horseRadius,y:(Number(py)||0)+Math.sin(rightAngle)*horseRadius});
  }
  for(var hl=0;hl<=capSteps;hl++){
   var leftAngle=Math.PI/2+Math.PI*hl/capSteps;
   horsePoints.push({x:cx-halfBody+Math.cos(leftAngle)*horseRadius,y:(Number(py)||0)+Math.sin(leftAngle)*horseRadius});
  }
  _mbGurrenHitboxPointCache={key:horseKey,points:horsePoints};return horsePoints;
 }
 if(!_superState||!_superState.gurrenTransformed||mbGurrenActiveLevel()!==2)return null;
 var r=Math.max(Math.max(0,Number(fallback)||0),(Number(_superState.gurrenOriginalSize)||14)*4.65*0.85*0.8)*scale;
 var cy=(Number(py)||0)+(typeof window.MBGurrenGetHitboxOffsetY==="function"?(Number(window.MBGurrenGetHitboxOffsetY())||0):0),key=["gurren",Math.round(cx*4)/4,Math.round(cy*4)/4,r].join("|");
 if(_mbGurrenHitboxPointCache.key===key&&_mbGurrenHitboxPointCache.points)return _mbGurrenHitboxPointCache.points;
 var pts=[],n=48;
 for(var i=0;i<n;i++){var t=i*Math.PI*2/n,s=Math.sin(t),c=Math.cos(t),hx=16*s*s*s,hy=13*c-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t);pts.push({x:cx+hx/16*r,y:cy+((-hy-2.5)/14.5)*(r*0.9)});}
 _mbGurrenHitboxPointCache={key:key,points:pts};return pts;
}
function mbGurrenHitboxPointPolygonDistanceSq(x,y,p){
 if(mbGurrenHitboxPointInPolygon(x,y,p))return 0;var best=Infinity;
 for(var i=0;i<p.length;i++){var a=p[i],b=p[(i+1)%p.length];best=Math.min(best,mbGurrenHitboxPointSegmentDistanceSq(x,y,a.x,a.y,b.x,b.y));}return best;
}
window.MBGurrenGetHitboxPoints=function(x,y,r,scale){return mbGurrenHitboxGetPoints(x,y,r,scale);};
window.MBGurrenHitboxTouchesCircle=function(px,py,cx,cy,ar,fr,scale){
 var shapeScale=Math.max(0.05,Math.min(2,Number(scale)||1)),r=Math.max(0,Number(ar)||0),p=mbGurrenHitboxGetPoints(px,py,fr,shapeScale);
 if(!p)return Math.hypot((Number(px)||0)-(Number(cx)||0),(Number(py)||0)-(Number(cy)||0))<=r+Math.max(0,Number(fr)||0)*shapeScale;
 return mbGurrenHitboxPointPolygonDistanceSq(Number(cx)||0,Number(cy)||0,p)<=r*r;
};
window.MBGurrenHitboxTouchesSegment=function(px,py,x1,y1,x2,y2,w,fr,scale){
 var shapeScale=Math.max(0.05,Math.min(2,Number(scale)||1)),r=Math.max(0,Number(w)||0),p=mbGurrenHitboxGetPoints(px,py,fr,shapeScale);
 if(!p){var f=Math.max(0,Number(fr)||0)*shapeScale;return mbGurrenHitboxPointSegmentDistanceSq(Number(px)||0,Number(py)||0,Number(x1)||0,Number(y1)||0,Number(x2)||0,Number(y2)||0)<=(r+f)*(r+f);}
 var a={x:Number(x1)||0,y:Number(y1)||0},b={x:Number(x2)||0,y:Number(y2)||0};
 if(mbGurrenHitboxPointInPolygon(a.x,a.y,p)||mbGurrenHitboxPointInPolygon(b.x,b.y,p))return true;
 for(var i=0;i<p.length;i++)if(mbGurrenHitboxSegmentDistanceSq(a,b,p[i],p[(i+1)%p.length])<=r*r)return true;return false;
};
window.MBGurrenHitboxTouchesRect=function(px,py,x,y,w,h,fr,scale){
 var shapeScale=Math.max(0.05,Math.min(2,Number(scale)||1)),l=Math.min(Number(x)||0,(Number(x)||0)+(Number(w)||0)),r=Math.max(Number(x)||0,(Number(x)||0)+(Number(w)||0));
 var t=Math.min(Number(y)||0,(Number(y)||0)+(Number(h)||0)),b=Math.max(Number(y)||0,(Number(y)||0)+(Number(h)||0)),p=mbGurrenHitboxGetPoints(px,py,fr,shapeScale);
 if(!p){var rad=Math.max(0,Number(fr)||0)*shapeScale,nx=Math.max(l,Math.min(r,Number(px)||0)),ny=Math.max(t,Math.min(b,Number(py)||0));return Math.hypot((Number(px)||0)-nx,(Number(py)||0)-ny)<=rad;}
 for(var i=0;i<p.length;i++)if(p[i].x>=l&&p[i].x<=r&&p[i].y>=t&&p[i].y<=b)return true;
 var cs=[{x:l,y:t},{x:r,y:t},{x:r,y:b},{x:l,y:b}];for(var c=0;c<4;c++)if(mbGurrenHitboxPointInPolygon(cs[c].x,cs[c].y,p))return true;
 for(var e=0;e<p.length;e++){var a=p[e],q=p[(e+1)%p.length];for(var k=0;k<4;k++)if(mbGurrenHitboxSegmentsIntersect(a,q,cs[k],cs[(k+1)%4]))return true;}return false;
};
window.MBGurrenHitboxTouchesRing=function(px,py,cx,cy,rr,th,fr,scale){
 var shapeScale=Math.max(0.05,Math.min(2,Number(scale)||1)),r=Math.max(0,Number(rr)||0),h=Math.max(0,Number(th)||0)/2,p=mbGurrenHitboxGetPoints(px,py,fr,shapeScale);
 if(!p)return Math.abs(Math.hypot((Number(px)||0)-(Number(cx)||0),(Number(py)||0)-(Number(cy)||0))-r)<=h+Math.max(0,Number(fr)||0)*shapeScale;
 var x=Number(cx)||0,y=Number(cy)||0,mn=Math.sqrt(mbGurrenHitboxPointPolygonDistanceSq(x,y,p)),mx=0;
 for(var i=0;i<p.length;i++)mx=Math.max(mx,Math.hypot(p[i].x-x,p[i].y-y));return mn<=r+h&&mx>=Math.max(0,r-h);
};
window.MBGurrenGetHitboxBounds=function(x,y,fr){
 var p=mbGurrenHitboxGetPoints(x,y,fr);if(!p){var r=Math.max(0,Number(fr)||0),cx=Number(x)||0,cy=Number(y)||0;return{left:cx-r,right:cx+r,top:cy-r,bottom:cy+r};}
 var b={left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity};for(var i=0;i<p.length;i++){b.left=Math.min(b.left,p[i].x);b.right=Math.max(b.right,p[i].x);b.top=Math.min(b.top,p[i].y);b.bottom=Math.max(b.bottom,p[i].y);}return b;
};

function mbGurrenSetForm2PositionOffset(ctxB,active){
    if(!ctxB||typeof ctxB.getHeartY!=="function"||typeof ctxB.setHeartY!=="function")return;
    var current=Math.max(0,Number(_superState.gurrenForm2YShift)||0);
    if(active){
        if(current>0)return;
        var before=Number(ctxB.getHeartY());
        if(!Number.isFinite(before))return;
        ctxB.setHeartY(before-20);
        var after=Number(ctxB.getHeartY());
        _superState.gurrenForm2YShift=Math.max(0,before-(Number.isFinite(after)?after:before));
    }else if(current>0){
        var y=Number(ctxB.getHeartY());
        if(Number.isFinite(y))ctxB.setHeartY(y+current);
        _superState.gurrenForm2YShift=0;
    }
}
function mbGurrenReduceIncomingDamage(amount) {
    var value=Math.max(0,Number(amount)||0);
    if(value<=0)return 0;
    if(typeof window.MBGurrenArkCoverDamage==="function" && window.MBGurrenArkCoverDamage(value)) return 0;
    var charge=_superState&&_superState.gurrenDrillCharge;
    if(charge&&Date.now()<Number(charge.fireAt||0)){
        // Во время сборки бура поглощается 80% входящего урона.
        return Math.max(0,Math.floor(value*0.20));
    }
    if (!mbGurrenIsEmpowered()) return value;
    var level=mbGurrenActiveLevel();
    if(level>=3) return Math.max(1,Math.floor(value*0.40)); // Арк: 60% поглощения.
    if(level>=2) return Math.max(1,Math.floor(value*0.75)); // Гуррен-Лаганн: 25% поглощения.
    return Math.max(1,Math.floor(value*0.30)); // Гуррен: 70% поглощения.
}
function mbGurrenBoostOutgoingDamage(amount) {
    var value=Math.max(0,Number(amount)||0);
    if (!mbGurrenIsEmpowered() || value <= 0) return value;
    // После установки корабля игрок сохраняет модель и мобильность второй формы,
    // но его личный бонус урона отключён. У Арка тоже нет бонуса прямого урона.
    if(_superState.gurrenArkPilotMode || mbGurrenActiveLevel()>=3) return value;
    return Math.max(1,Math.floor(value*(mbGurrenActiveLevel()>=2?1.75:1.10)));
}
function mbGurrenBlockSourceAttack(sourceAction) {
    if(!mbGurrenIsEmpowered()||!sourceAction||typeof sourceAction!=="object"||sourceAction._mbGurrenBlocked)return false;
    var stones=getGurrenStonePositions();
    if(!stones.length)return false;

    // Уникальные боссы применяют разный урон через отдельные damage-handler'ы,
    // поэтому их атаки не проходят через общий покадровый перехват обычной арены.
    // Здесь каждый оставшийся камень работает как один гарантированный заряд защиты.
    var stone=stones[0];
    var index=_superState.gurrenTrailStones.indexOf(stone);
    if(index>=0)_superState.gurrenTrailStones.splice(index,1);
    _superState.gurrenStoneCharges=_superState.gurrenTrailStones.length;
    sourceAction._mbGurrenBlocked=true;

    var ctxB=typeof getBossContext==="function"?getBossContext():null;
    if(ctxB&&typeof ctxB.spawnFloatingText==="function"){
        try{ctxB.spawnFloatingText(stone.x,stone.y-18,"🪨 КАМЕНЬ РАЗБИТ!","#e7c39a");}catch(e){}
    }
    if(typeof showFloatingText==="function")showFloatingText("🪨 КАМЕНЬ РАЗБИТ!","#e7c39a");
    return true;
}
window.MBGurrenReduceIncomingDamage=mbGurrenReduceIncomingDamage;
window.MBGurrenBoostOutgoingDamage=mbGurrenBoostOutgoingDamage;
window.MBGurrenBlockSourceAttack=mbGurrenBlockSourceAttack;

function mbGurrenIsBurrowed() {
    return !!(_superState &&
        _superState.gurrenTransformed === true &&
        Number(_superState.gurrenBurrowUntil) > Date.now());
}
window.MBGurrenIsBurrowed = mbGurrenIsBurrowed;



function getGurrenSteeringDirection(ctxB, dash) {
    var keys = _superState.gurrenInputKeys || {};
    var dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
    var dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
    if (dx || dy) {
        var length = Math.hypot(dx, dy) || 1;
        return {x:dx/length,y:dy/length,controlled:true};
    }
    var joy = window._joystick;
    if (joy && joy.enabled && joy.active) {
        dx = Number(joy.vectorX) || 0; dy = Number(joy.vectorY) || 0;
        var jl = Math.hypot(dx,dy);
        if (jl > 0.15) return {x:dx/jl,y:dy/jl,controlled:true};
    }
    if (typeof joystickActive !== "undefined" && joystickActive && typeof heart !== "undefined") {
        dx = joystickX - heart.x; dy = joystickY - heart.y;
        var al = Math.hypot(dx,dy);
        if (al > 5) return {x:dx/al,y:dy/al,controlled:true};
    }
    if (typeof lsTouchActive !== "undefined" && lsTouchActive && typeof livingStonePlayer !== "undefined") {
        dx = lsTouchX - livingStonePlayer.x; dy = lsTouchY - livingStonePlayer.y;
        var ll = Math.hypot(dx,dy);
        if (ll > 5) return {x:dx/ll,y:dy/ll,controlled:true};
    }
    if (typeof waystarTouchActive !== "undefined" && waystarTouchActive && typeof waystarPlayer !== "undefined") {
        dx = waystarTouchX - waystarPlayer.x; dy = waystarTouchY - waystarPlayer.y;
        if (typeof waystarState !== "undefined" && waystarState === "phase2") dy = 0;
        var wl = Math.hypot(dx,dy);
        if (wl > 5) return {x:dx/wl,y:dy/wl,controlled:true};
    }
    var observedX = Number(ctxB.getHeartX()) || 0, observedY = Number(ctxB.getHeartY()) || 0;
    var touchDx = observedX - dash.lastX, touchDy = observedY - dash.lastY;
    if (Math.hypot(touchDx,touchDy) > 0.7) {
        var tl = Math.hypot(touchDx,touchDy) || 1;
        return {x:touchDx/tl,y:touchDy/tl,controlled:true};
    }
    return {x:dash.dirX,y:dash.dirY,controlled:false};
}

function tickGurrenDrill(ctxB, dt) {
    var dash = _superState.gurrenDrill;
    var now = Date.now();
    var particleDt = Math.min(0.05,Math.max(0.001,Number(dt)||0.016));
    var dirtParticles = Array.isArray(_superState.gurrenDigParticles) ? _superState.gurrenDigParticles : (_superState.gurrenDigParticles=[]);
    for (var pi=dirtParticles.length-1;pi>=0;pi--) {
        var dust=dirtParticles[pi];
        dust.life-=particleDt;
        dust.x+=dust.vx*60*particleDt; dust.y+=dust.vy*60*particleDt;
        dust.vy+=9*particleDt; dust.vx*=Math.pow(0.975,particleDt*60);
        dust.rotation+=dust.spin*particleDt;
        if(dust.life<=0)dirtParticles.splice(pi,1);
    }
    if (!dash || !dash.active || !_superState.gurrenTransformed) return;
    if (now >= dash.endsAt) {
        _superState.gurrenDrill = null;
        _superState.gurrenBurrowUntil = 0;
        updateSuperButton();
        return;
    }
    var direction = getGurrenSteeringDirection(ctxB,dash);
    dash.dirX = direction.x; dash.dirY = direction.y;
    var currentX = Number(ctxB.getHeartX()) || dash.lastX;
    var currentY = Number(ctxB.getHeartY()) || dash.lastY;
    var baseSpeed = Math.max(1,Number(dash.originalSpeed)||1);
    // Regular player movement gives one base step while steering is held.
    // The dash supplies the second step. With no input it propels at 2x by itself.
    var extraSpeed = direction.controlled ? baseSpeed : baseSpeed*2;
    var dtSafe = Math.min(0.05,Math.max(0.001,Number(dt)||0.016));
    var step = extraSpeed*60*dtSafe;
    ctxB.setHeartX(currentX+dash.dirX*step);
    ctxB.setHeartY(currentY+dash.dirY*step);
    if(typeof ctxB.clampHeart==="function")ctxB.clampHeart();
    var nextX=Number(ctxB.getHeartX())||0,nextY=Number(ctxB.getHeartY())||0;
    dash.distance+=Math.hypot(nextX-dash.lastX,nextY-dash.lastY);
    var targets=[42,100,158];
    while(dash.placed<3&&dash.distance>=targets[dash.placed]){
        var behind=Math.max(0,dash.distance-targets[dash.placed]);
        _superState.gurrenTrailStones.push({x:nextX-dash.dirX*behind,y:nextY-dash.dirY*behind,radius:11,expiresAt:now+8000,index:dash.placed});
        dash.placed++;
    }
    _superState.gurrenStoneCharges=_superState.gurrenTrailStones.length;
    // Комья земли вылетают вокруг игрока, который проходит под поверхностью.
    var lowEffects=!!(window.MBShouldReduceBossEffects&&window.MBShouldReduceBossEffects());
    var particleCap=lowEffects?18:42;
    if(now>=Number(dash.nextDustAt||0)&&dirtParticles.length<particleCap){
        var burst=lowEffects?2:4;
        for(var di=0;di<burst&&dirtParticles.length<particleCap;di++){
            var angle=Math.random()*Math.PI*2, kick=1.2+Math.random()*3.4;
            dirtParticles.push({x:nextX+Math.cos(angle)*(5+Math.random()*9),y:nextY+Math.sin(angle)*(4+Math.random()*7),
                vx:Math.cos(angle)*kick-dash.dirX*1.3,vy:Math.sin(angle)*kick-1.6,
                size:2.5+Math.random()*4.5,life:0.22+Math.random()*0.22,maxLife:0.44,
                rotation:Math.random()*Math.PI*2,spin:(Math.random()-0.5)*7,
                color:["#79502f","#a87545","#c49a68","#57402d"][Math.floor(Math.random()*4)]});
        }
        dash.nextDustAt=now+(lowEffects?75:42);
    }
    if(now>=Number(dash.nextSoundAt||0)&&typeof playArenaSound==="function"){
        playArenaSound(55+Math.random()*18,"sawtooth",0.16,0.045);
        playArenaSound(105+Math.random()*30,"triangle",0.10,0.025);
        dash.nextSoundAt=now+245;
    }
    dash.lastX=nextX;dash.lastY=nextY;
}

function mbGurrenAutoTargetList(ctxB) {
    var list=[];
    try { list=ctxB&&typeof ctxB.getAttacks==="function"?ctxB.getAttacks():[]; } catch(e) { list=[]; }
    if(!Array.isArray(list))list=[];
    if(ctxB&&ctxB.type==="stone"&&typeof livingStoneBullets!=="undefined"&&Array.isArray(livingStoneBullets))list=list.concat(livingStoneBullets);
    return list;
}
function mbGurrenAutoTargetVelocity(a) {
    if (!a || typeof a !== "object") return {x:0,y:0,speed:0};
    function readVelocity(keys) {
        for (var i=0;i<keys.length;i++) {
            var raw=a[keys[i]];
            if (raw!==undefined && raw!==null && raw!=="" && Number.isFinite(Number(raw))) return Number(raw);
        }
        return 0;
    }
    // Разные боевые системы используют разные имена для одной и той же скорости.
    var vx=readVelocity(["vx","spd","speedX","velX","dx"]);
    var vy=readVelocity(["vy","spdY","speedY","velY","dy"]);
    var speed=Math.hypot(vx,vy);
    // Поддержка снарядов, у которых скорость задана числом и углом.
    if(speed<=0.08) {
        var scalar=Number(a.speed), angle=Number(a.angle);
        if(Number.isFinite(scalar)&&Number.isFinite(angle)&&Math.abs(scalar)>0.08) {
            vx=Math.cos(angle)*scalar;
            vy=Math.sin(angle)*scalar;
            speed=Math.hypot(vx,vy);
        }
    }
    return {x:vx,y:vy,speed:speed};
}
function mbGurrenIsAutoTarget(a,includeBlocks) {
    if (!a || typeof a!=="object" || !Number.isFinite(Number(a.x)) || !Number.isFinite(Number(a.y))) return false;
    if (a.oneshot || a.dioAggroNoPlayer || a.hit || a.destroyed || a._mbGurrenAutoDestroyed ||
        a.indestructible || a.unbreakable || a.noDrill) return false;
    if (a.state==="warning" || a.state==="done" || Number(a.warningTimer)>0 || Number(a.warning)>0) return false;
    var kind=String(a.type||a.kind||a.shape||"").toLowerCase();
    if (/wall|barrier|laser|beam|field|zone|mark|trace|platform|floor|heal|warning|telegraph|dome|bomb|explosion/.test(kind)) return false;
    // The thrown Gurren drill can also smash stationary destructible blocks.
    if(includeBlocks&&(/^(block|brick|crate|cube|box|rect|square)$/.test(kind)||a.isBlock===true||a.destructible===true))return true;
    return mbGurrenAutoTargetVelocity(a).speed>0.08;
}
function mbGurrenRemoveAutoTarget(ctxB,target) {
    if (!target) return false;
    var arrays=[];
    function add(arr) { if(Array.isArray(arr)&&arrays.indexOf(arr)<0)arrays.push(arr); }
    var type=ctxB&&ctxB.type;
    if (type==="arena") {
        if(typeof attacks!=="undefined")add(attacks);
        add(window.__mbGERUniqueTrainingAttacks);
    } else if (type==="stone") {
        if(typeof livingStoneAttacks!=="undefined")add(livingStoneAttacks);
        if(typeof livingStoneBullets!=="undefined")add(livingStoneBullets);
    } else if (type==="stoneSuper") {
        if(typeof window.getLivingStoneSuperAttacks==="function")add(window.getLivingStoneSuperAttacks());
    } else if (type==="waystar") {
        if(typeof waystarAttacks!=="undefined")add(waystarAttacks);
        if(typeof waystarEnemyBullets!=="undefined")add(waystarEnemyBullets);
    } else if (type==="antispiral") {
        if(typeof window.getAntiSpiralBossAttacks==="function")add(window.getAntiSpiralBossAttacks());
        if(typeof window.getAntiSpiralBossMugannBullets==="function")add(window.getAntiSpiralBossMugannBullets());
    } else if (type==="rwb") {
        if(typeof window.getRWBAttacks==="function")add(window.getRWBAttacks());
    }
    var removed=false;
    arrays.forEach(function(arr){var at=arr.indexOf(target);if(at>=0){arr.splice(at,1);removed=true;}});
    target._mbGurrenAutoDestroyed=true;
    target.destroyed=true;
    target.hit=true;
    target.life=0;
    return removed;
}
function tickGurrenAutoDrills(ctxB,dt) {
    var activeLevel=mbGurrenActiveLevel();
    if (!mbGurrenIsEmpowered() || activeLevel<2 || _superState.gurrenArkPilotMode) {
        _superState.gurrenAutoDrills=[];
        _superState.gurrenAutoDrillReadyAt=0;
        return;
    }
    var now=Date.now();
    var drills=Array.isArray(_superState.gurrenAutoDrills)?_superState.gurrenAutoDrills:(_superState.gurrenAutoDrills=[]);
    var list=mbGurrenAutoTargetList(ctxB);
    var launchInterval=activeLevel>=3?1000:1500;
    if (now>=Number(_superState.gurrenAutoDrillReadyAt||0)) {
        var hx=Number(ctxB.getHeartX())||0, hy=Number(ctxB.getHeartY())||0;
        var nearest=null, nearestDist=Infinity;
        for(var ti=0;ti<list.length;ti++){
            var candidate=list[ti];
            if(!mbGurrenIsAutoTarget(candidate)||candidate._mbGurrenArkTargeted)continue;
            var dist=Math.hypot((Number(candidate.x)||0)-hx,(Number(candidate.y)||0)-hy);
            if(dist<nearestDist){nearest=candidate;nearestDist=dist;}
        }
        if(nearest){
            drills.push({x:hx,y:hy-9,target:nearest,angle:0,life:2.5,trail:[]});
            if(typeof playArenaSound==="function")playArenaSound(360,"triangle",0.12,0.045);
        }
        _superState.gurrenAutoDrillReadyAt=now+launchInterval;
    }
    var dtSafe=Math.min(0.06,Math.max(0.001,Number(dt)||0.016));
    for(var i=drills.length-1;i>=0;i--){
        var drill=drills[i], target=drill.target;
        if(!target||target._mbGurrenAutoDestroyed||list.indexOf(target)<0){drills.splice(i,1);continue;}
        var tx=Number(target.x)||0, ty=Number(target.y)||0;
        var dx=tx-drill.x, dy=ty-drill.y, dist=Math.hypot(dx,dy)||1;
        var radius=Math.max(5,Number(target.radius)||((Number(target.size)||12)*0.45));
        var step=520*dtSafe;
        drill.trail=drill.trail||[];
        drill.trail.push({x:drill.x,y:drill.y});
        if(drill.trail.length>5)drill.trail.shift();
        drill.angle=Math.atan2(dy,dx)+Math.PI/2;
        if(dist<=step+radius+4){
            mbGurrenRemoveAutoTarget(ctxB,target);
            var particles=typeof ctxB.getParticles==="function"?ctxB.getParticles():null;
            if(Array.isArray(particles))for(var p=0;p<8;p++){var ang=Math.random()*Math.PI*2;var sp=1.2+Math.random()*2.8;particles.push({x:tx,y:ty,vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp,life:15,maxLife:15,color:p%2?"#ffd17a":"#e7f4ff",size:2+Math.random()*2});}
            if(typeof ctxB.addShake==="function")ctxB.addShake(3);
            if(typeof playArenaSound==="function")playArenaSound(185,"square",0.13,0.055);
            drills.splice(i,1);
            continue;
        }
        drill.x+=dx/dist*step;
        drill.y+=dy/dist*step;
        drill.life-=dtSafe;
        if(drill.life<=0)drills.splice(i,1);
    }
}


// ============================================================
// АРК-ГУРРЕН-ЛАГАНН: корабль-укрытие и шесть независимых пушек.
// Корабль остаётся отдельной сущностью на арене, пока его HP не опустится до нуля.
// ============================================================
function mbGurrenArkShipForContext(ctxB) {
    var ship=_superState&&_superState.gurrenArkShip;
    if(!ship||!(Number(ship.hp)>0))return null;
    if(ctxB&&ship.contextType&&ctxB.type&&ship.contextType!==ctxB.type)return null;
    return ship;
}
function mbGurrenArkClearShots() {
    var shots=Array.isArray(_superState.gurrenArkShots)?_superState.gurrenArkShots:[];
    shots.forEach(function(shot){if(shot&&shot.target)shot.target._mbGurrenArkTargeted=false;});
    _superState.gurrenArkShots=[];
}
function mbGurrenArkApplyShipDamage(amount,ctxB,reason) {
    var ship=mbGurrenArkShipForContext(ctxB);
    if(!ship)return false;
    var damage=Math.max(1,Math.min(ship.maxHp*0.25,Math.floor(Number(amount)||1)));
    ship.hp=Math.max(0,ship.hp-damage);
    ship.lastHitAt=Date.now();
    if(ship.hp<=0){
        var sx=ship.x,sy=ship.y;
        _superState.gurrenArkShip=null;
        mbGurrenArkClearShots();
        if(ctxB&&typeof ctxB.spawnFloatingText==="function")ctxB.spawnFloatingText(sx,sy-62,"АРК УНИЧТОЖЕН!","#ff604f");
        if(ctxB&&typeof ctxB.addShake==="function")ctxB.addShake(18);
        if(ctxB&&typeof ctxB.addFlash==="function")ctxB.addFlash(7,"#ff4d3d");
        if(typeof playArenaSound==="function")playArenaSound(48,"sawtooth",0.5,0.2);
        updateSuperButton();
    }else if(Date.now()-Number(ship.lastDamageTextAt||0)>650){
        ship.lastDamageTextAt=Date.now();
        if(ctxB&&typeof ctxB.spawnFloatingText==="function")ctxB.spawnFloatingText(ship.x,ship.y-57,"АРК -"+Math.ceil(damage)+" HP","#ffb06d");
    }
    return true;
}
window.MBGurrenArkCoverDamage=function(amount){
    var ctxB=typeof getBossContext==="function"?getBossContext():null;
    var ship=mbGurrenArkShipForContext(ctxB);
    if(!ship||!ctxB||typeof ctxB.getHeartX!=="function"||typeof ctxB.getHeartY!=="function")return false;
    var px=Number(ctxB.getHeartX())||0,py=Number(ctxB.getHeartY())||0;
    // Центральная открытая площадка-кабина: на ней игрок может стоять и укрываться.
    if(Math.abs(px-ship.x)>54||py<ship.y-58||py>ship.y-20)return false;
    mbGurrenArkApplyShipDamage(amount,ctxB,"player cover");
    return true;
};
function mbGurrenArkProjectilePoint(projectile) {
    var kind=String(projectile.type||projectile.kind||"").toLowerCase();
    var x=Number(projectile.x)||0,y=Number(projectile.y)||0;
    var radius=Math.max(5,Number(projectile.radius)||0);
    if(kind!=="circle"&&kind!=="rainbow"&&kind!=="orb"&&kind!=="bullet"&&kind!=="shot"){
        var size=Math.max(8,Number(projectile.size)||Number(projectile.width)||16);
        x+=size*0.5;y+=Math.max(0,Number(projectile.height)||size)*0.5;
        radius=Math.max(radius,size*0.38);
    }
    return {x:x,y:y,radius:radius||7};
}
function mbGurrenArkBulletHitsShip(projectile,ship) {
    if(!projectile||!ship||projectile.hit||projectile.destroyed||projectile.oneshot||projectile.dioAggroNoPlayer)return false;
    var kind=String(projectile.type||projectile.kind||"").toLowerCase();
    if(/wall|laser|beam|field|zone|mark|trace|platform|floor|heal|warning|telegraph|dome|bomb|explosion|barrier/.test(kind))return false;
    if(!mbGurrenIsAutoTarget(projectile))return false;
    var point=mbGurrenArkProjectilePoint(projectile);
    var halfW=ship.width*0.5,top=ship.y-39,bottom=ship.y+43;
    return point.x+point.radius>=ship.x-halfW&&point.x-point.radius<=ship.x+halfW&&
        point.y+point.radius>=top&&point.y-point.radius<=bottom;
}
function mbGurrenArkSpawnBurst(ctxB,x,y,color) {
    var particles=null;
    try{particles=ctxB&&typeof ctxB.getParticles==="function"?ctxB.getParticles():null;}catch(e){}
    if(!Array.isArray(particles))return;
    var cap=window.MBShouldReduceBossEffects&&window.MBShouldReduceBossEffects()?90:180;
    for(var i=0;i<8&&particles.length<cap;i++){
        var angle=Math.random()*Math.PI*2,speed=1.5+Math.random()*3.2;
        particles.push({x:x,y:y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:16,maxLife:16,color:color||"#ffb34e",size:2+Math.random()*2.5});
    }
}
function tickGurrenArkShip(ctxB,dt) {
    var ship=mbGurrenArkShipForContext(ctxB);
    if(!ship){
        if(_superState.gurrenArkShip&&ctxB&&_superState.gurrenArkShip.contextType&&ctxB.type!==_superState.gurrenArkShip.contextType){
            _superState.gurrenArkShip=null;mbGurrenArkClearShots();_superState.gurrenArkReadyAt=0;
        }
        return;
    }
    var now=Date.now(),dtSafe=Math.min(0.08,Math.max(0.001,Number(dt)||0.016));
    var targets=mbGurrenAutoTargetList(ctxB);
    // Вражеские пули, попавшие в корпус корабля, расходуют его HP вместо HP игрока.
    for(var ai=targets.length-1;ai>=0;ai--){
        var incoming=targets[ai];
        if(!mbGurrenArkBulletHitsShip(incoming,ship))continue;
        var point=mbGurrenArkProjectilePoint(incoming);
        var dmg=Number(incoming.damage)||Number(incoming.dmg)||Number(incoming.power)||Math.max(6,ship.maxHp*0.035);
        mbGurrenRemoveAutoTarget(ctxB,incoming);
        mbGurrenArkApplyShipDamage(dmg,ctxB,"projectile");
        mbGurrenArkSpawnBurst(ctxB,point.x,point.y,"#ff815d");
        if(!_superState.gurrenArkShip)return;
    }

    var guns=ship.cannons||[];
    var shots=Array.isArray(_superState.gurrenArkShots)?_superState.gurrenArkShots:(_superState.gurrenArkShots=[]);
    // Каждая пушка имеет собственный интервал 0,5–2 секунды и свой target lock.
    for(var gi=0;gi<guns.length;gi++){
        var gun=guns[gi];
        if(now<Number(gun.nextFireAt||0))continue;
        var muzzleX=ship.x+gun.offsetX,muzzleY=ship.y+gun.offsetY;
        var target=null,targetDist=Infinity;
        for(var ti=0;ti<targets.length;ti++){
            var candidate=targets[ti];
            if(!mbGurrenIsAutoTarget(candidate)||candidate._mbGurrenArkTargeted)continue;
            var point=mbGurrenArkProjectilePoint(candidate);
            var dist=Math.hypot(point.x-muzzleX,point.y-muzzleY);
            if(dist<targetDist&&dist<310){target=candidate;targetDist=dist;}
        }
        var boss=null;
        if(!target&&typeof ctxB.getBossPosition==="function"){
            try{boss=ctxB.getBossPosition();}catch(e){}
        }
        if(target){
            target._mbGurrenArkTargeted=true;
            var tp=mbGurrenArkProjectilePoint(target);
            gun.angle=Math.atan2(tp.y-muzzleY,tp.x-muzzleX);
            shots.push({x:muzzleX,y:muzzleY,target:target,targetKind:"projectile",gunIndex:gi,angle:gun.angle,speed:560,life:2.2});
        }else if(boss&&Number.isFinite(Number(boss.x))&&Number.isFinite(Number(boss.y))){
            gun.angle=Math.atan2(Number(boss.y)-muzzleY,Number(boss.x)-muzzleX);
            shots.push({x:muzzleX,y:muzzleY,targetKind:"boss",gunIndex:gi,angle:gun.angle,speed:560,life:2.2});
        }
        gun.nextFireAt=now+500+Math.random()*1500;
        gun.flashUntil=now+130;
        if(typeof playArenaSound==="function")playArenaSound(105+gi*13,"square",0.1,0.045);
    }

    for(var si=shots.length-1;si>=0;si--){
        var shot=shots[si],tx=0,ty=0;
        if(shot.targetKind==="projectile"){
            if(!shot.target||shot.target._mbGurrenAutoDestroyed||targets.indexOf(shot.target)<0||!mbGurrenIsAutoTarget(shot.target)){
                if(shot.target)shot.target._mbGurrenArkTargeted=false;
                shots.splice(si,1);continue;
            }
            var bulletPoint=mbGurrenArkProjectilePoint(shot.target);
            tx=bulletPoint.x;ty=bulletPoint.y;
        }else{
            var bossPos=null;
            try{bossPos=typeof ctxB.getBossPosition==="function"?ctxB.getBossPosition():null;}catch(e){}
            if(!bossPos){shots.splice(si,1);continue;}
            tx=Number(bossPos.x)||0;ty=Number(bossPos.y)||0;
        }
        var dx=tx-shot.x,dy=ty-shot.y,dist=Math.hypot(dx,dy)||1;
        shot.angle=Math.atan2(dy,dx);
        var step=shot.speed*dtSafe;
        if(dist<=step+(shot.targetKind==="projectile"?mbGurrenArkProjectilePoint(shot.target).radius+5:18)){
            if(shot.targetKind==="projectile"){
                var target=shot.target;
                var hitPoint=mbGurrenArkProjectilePoint(target);
                mbGurrenRemoveAutoTarget(ctxB,target);
                target._mbGurrenArkTargeted=false;
                mbGurrenArkSpawnBurst(ctxB,hitPoint.x,hitPoint.y,"#ffe28a");
            }else{
                var maxHp=typeof ctxB.getBossMaxHp==="function"?Number(ctxB.getBossMaxHp())||0:0;
                var damage=Math.max(1,Math.floor(maxHp*0.0018));
                if(typeof window.MBApplyBossDamage==="function")window.MBApplyBossDamage(ctxB,damage,"Арк-Гуррен-Лаганн: пушка "+(shot.gunIndex+1));
                else if(typeof ctxB.damageBoss==="function")ctxB.damageBoss(damage);
                mbGurrenArkSpawnBurst(ctxB,tx,ty,"#ffbf63");
            }
            shots.splice(si,1);continue;
        }
        shot.x+=dx/dist*step;shot.y+=dy/dist*step;shot.life-=dtSafe;
        if(shot.life<=0){
            if(shot.target)shot.target._mbGurrenArkTargeted=false;
            shots.splice(si,1);
        }
    }
}
function renderGurrenArkShip(ctx,ship) {
    if(!ctx||!ship)return;
    var now=Date.now(),hpRatio=Math.max(0,Math.min(1,ship.hp/Math.max(1,ship.maxHp)));
    ctx.save();ctx.translate(ship.x,ship.y);
    // Реальная форма корабля: вытянутый корпус, палуба, рубка, двигатели и шесть турелей.
    ctx.save();ctx.globalAlpha=0.28;ctx.fillStyle="#000";ctx.beginPath();ctx.ellipse(0,43,148,19,0,0,Math.PI*2);ctx.fill();ctx.restore();
    ctx.save();ctx.globalCompositeOperation="lighter";ctx.shadowColor="#e44b36";ctx.shadowBlur=18;
    ctx.fillStyle="rgba(226,67,48,.22)";ctx.beginPath();ctx.moveTo(-138,5);ctx.lineTo(-96,-25);ctx.lineTo(91,-25);ctx.lineTo(140,4);ctx.lineTo(119,31);ctx.lineTo(-118,31);ctx.closePath();ctx.fill();ctx.restore();
    var hull=ctx.createLinearGradient(0,-24,0,48);
    hull.addColorStop(0,"#aebac7");hull.addColorStop(.24,"#526274");hull.addColorStop(.68,"#263343");hull.addColorStop(1,"#111923");
    ctx.fillStyle=hull;ctx.strokeStyle="#d8e6ee";ctx.lineWidth=2.2;
    ctx.beginPath();ctx.moveTo(-142,4);ctx.lineTo(-111,-24);ctx.lineTo(101,-24);ctx.lineTo(143,3);ctx.lineTo(121,31);ctx.lineTo(87,43);ctx.lineTo(-91,43);ctx.lineTo(-125,29);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#9f2432";ctx.strokeStyle="#ff8d72";ctx.lineWidth=1.7;
    ctx.beginPath();ctx.moveTo(-133,8);ctx.lineTo(-105,27);ctx.lineTo(110,27);ctx.lineTo(136,7);ctx.lineTo(120,32);ctx.lineTo(89,42);ctx.lineTo(-91,42);ctx.lineTo(-121,30);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#f1b94c";ctx.strokeStyle="#5b3b27";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(-104,-24);ctx.lineTo(98,-24);ctx.lineTo(86,-11);ctx.lineTo(-88,-11);ctx.closePath();ctx.fill();ctx.stroke();
    // Central bridge/cabin stays transparent enough for the heart to remain visible above it.
    ctx.fillStyle="#25364b";ctx.strokeStyle="#d4e5ef";ctx.lineWidth=1.8;
    ctx.beginPath();ctx.moveTo(-38,-31);ctx.lineTo(31,-31);ctx.lineTo(48,-8);ctx.lineTo(34,5);ctx.lineTo(-34,5);ctx.lineTo(-48,-8);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#74d9ed";ctx.globalAlpha=.78;
    ctx.beginPath();ctx.moveTo(-28,-26);ctx.lineTo(23,-26);ctx.lineTo(34,-9);ctx.lineTo(-34,-9);ctx.closePath();ctx.fill();ctx.globalAlpha=1;
    // Wing stripes and engine glow.
    ctx.fillStyle="#e9b64e";ctx.beginPath();ctx.moveTo(-119,0);ctx.lineTo(-91,-11);ctx.lineTo(-70,-5);ctx.lineTo(-102,12);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(119,0);ctx.lineTo(91,-11);ctx.lineTo(70,-5);ctx.lineTo(102,12);ctx.closePath();ctx.fill();
    for(var engine=-1;engine<=1;engine++){
        var ex=engine*55;
        ctx.fillStyle="#171e2b";ctx.strokeStyle="#8196aa";ctx.lineWidth=1.3;ctx.fillRect(ex-13,31,26,13);ctx.strokeRect(ex-13,31,26,13);
        ctx.fillStyle="#56dff5";ctx.shadowColor="#57dcff";ctx.shadowBlur=10;
        ctx.beginPath();ctx.ellipse(ex,45+Math.sin(now/75+engine)*2,6,9,0,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
    }
    // Six physically separated cannon turrets.
    (ship.cannons||[]).forEach(function(gun,index){
        var gx=gun.offsetX,gy=gun.offsetY;
        ctx.save();ctx.translate(gx,gy);ctx.rotate(Number(gun.angle)||-Math.PI/2);
        if(Number(gun.flashUntil)>now){
            ctx.globalCompositeOperation="lighter";ctx.fillStyle="#fff4b8";ctx.shadowColor="#ff9a49";ctx.shadowBlur=20;
            ctx.beginPath();ctx.arc(18,0,7,0,Math.PI*2);ctx.fill();
        }
        ctx.fillStyle="#1a2431";ctx.strokeStyle="#b6c4ce";ctx.lineWidth=1.4;
        ctx.fillRect(-8,-7,16,14);ctx.strokeRect(-8,-7,16,14);
        ctx.fillStyle=index%2?"#b73a42":"#d7a64d";ctx.fillRect(-4,-4,9,8);
        ctx.fillStyle="#d6e0e8";ctx.strokeStyle="#101821";ctx.lineWidth=1;
        ctx.fillRect(2,-3,27,6);ctx.strokeRect(2,-3,27,6);
        ctx.restore();
    });
    ctx.restore();

    // Moving cannon shells are rendered separately from the hull.
    var shots=Array.isArray(_superState.gurrenArkShots)?_superState.gurrenArkShots:[];
    ctx.save();ctx.globalCompositeOperation="lighter";
    shots.forEach(function(shot){
        ctx.save();ctx.translate(shot.x,shot.y);ctx.rotate(shot.angle||0);
        ctx.shadowColor="#ff9b48";ctx.shadowBlur=14;ctx.fillStyle="#fff0bd";
        ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-5,-4);ctx.lineTo(-2,0);ctx.lineTo(-5,4);ctx.closePath();ctx.fill();
        ctx.strokeStyle="#e34e3d";ctx.lineWidth=2;ctx.stroke();ctx.restore();
    });
    ctx.restore();

    // Ship HP bar and numeric readout.
    var barW=126,barY=ship.y+54;
    ctx.save();ctx.globalAlpha=.95;ctx.fillStyle="rgba(8,13,20,.88)";ctx.fillRect(ship.x-barW/2-3,barY-5,barW+6,18);
    ctx.fillStyle="#4a1b22";ctx.fillRect(ship.x-barW/2,barY,barW,8);
    ctx.fillStyle=hpRatio>.45?"#48d99a":"#ff5a49";ctx.fillRect(ship.x-barW/2,barY,barW*hpRatio,8);
    ctx.strokeStyle="#edf6fa";ctx.lineWidth=1;ctx.strokeRect(ship.x-barW/2,barY,barW,8);
    ctx.fillStyle="#fff";ctx.font="bold 9px monospace";ctx.textAlign="center";ctx.fillText("АРК "+Math.ceil(ship.hp)+" / "+Math.ceil(ship.maxHp),ship.x,barY+17);
    ctx.restore();
}
function useGurrenArkInstallSkill() {
    if(!isGurrenMainCard()||!_superState.gurrenTransformed||mbGurrenActiveLevel()!==3){
        if(typeof showFloatingText==="function")showFloatingText("Арк доступен только в третьей форме.","#ff7777");
        return false;
    }
    var ctxB=typeof getBossContext==="function"?getBossContext():null;
    if(!ctxB)return false;
    if(mbGurrenArkShipForContext(ctxB)){
        if(typeof showFloatingText==="function")showFloatingText("Арк уже установлен на арене!","#ffb347");
        return false;
    }
    var now=Date.now(),readyAt=Math.max(0,Number(_superState.gurrenArkReadyAt)||0);
    if(now<readyAt){
        if(typeof showFloatingText==="function")showFloatingText("Арк перезаряжается: "+Math.ceil((readyAt-now)/1000)+"с","#ffb347");
        updateSuperButton();return false;
    }
    var maxPlayerHp=typeof ctxB.getPlayerMaxHp==="function"?Number(ctxB.getPlayerMaxHp())||100:100;
    var maxShipHp=Math.max(300,Math.min(1200,Math.floor(maxPlayerHp*3)));
    var cx=Number(ctxB.getHeartX())||200,cy=Number(ctxB.getHeartY())||300;
    var shipX=Math.max(150,Math.min(250,cx));
    var shipY=Math.max(128,Math.min(412,cy+28));
    var offsets=[-105,-63,-21,21,63,105];
    var guns=offsets.map(function(offset,index){
        return {offsetX:offset,offsetY:-20+(index%2)*7,nextFireAt:now+500+Math.random()*1500,angle:-Math.PI/2,flashUntil:0};
    });
    _superState.gurrenArkShip={
        x:shipX,y:shipY,width:282,height:92,hp:maxShipHp,maxHp:maxShipHp,
        createdAt:now,contextType:ctxB.type||"arena",lastHitAt:0,lastDamageTextAt:0,cannons:guns
    };
    _superState.gurrenArkShots=[];
    _superState.gurrenArkReadyAt=now+30000;

    // После запуска Арка игрок остаётся в облике Гуррен-Лаганна,
    // но получает только скорость и поглощение урона второй формы.
    var baseSize=Number(_superState.gurrenOriginalSize)||Number(ctxB.getHeartSize())/4||14;
    var baseHitbox=Number(_superState.gurrenOriginalHitbox)||Number(ctxB.getHeartHitbox&&ctxB.getHeartHitbox())/4||6;
    var baseSpeed=Number(_superState.gurrenOriginalSpeed)||Number(ctxB.getHeartSpeed())/0.70||1.2;
    // Размер и бонус урона Арка снимаются: остаются только скорость и поглощение.
    ctxB.setHeartSize(baseSize);
    if(typeof ctxB.setHeartHitbox==="function")ctxB.setHeartHitbox(baseHitbox);
    ctxB.setHeartSpeed(baseSpeed*1.15);
    window._currentHeartSpeed=baseSpeed*1.15;
    _superState.gurrenActiveLevel=2;
    _superState.gurrenArkPilotMode=true;
    _superState.gurrenAutoDrills=[];
    _superState.gurrenAutoDrillReadyAt=0;
    ctxB.setHeartX(shipX);
    ctxB.setHeartY(shipY-44);
    if(typeof ctxB.clampHeart==="function")ctxB.clampHeart();
    if(typeof ctxB.addShake==="function")ctxB.addShake(18);
    if(typeof ctxB.addFlash==="function")ctxB.addFlash(9,"#d44a3b");
    if(typeof ctxB.spawnFloatingText==="function")ctxB.spawnFloatingText(shipX,shipY-66,"🚀 АРК-ГУРРЕН-ЛАГАНН УСТАНОВЛЕН!","#ffd17a");
    if(typeof playArenaSound==="function"){playArenaSound(82,"sawtooth",0.28,0.12);playArenaSound(160,"triangle",0.38,0.1);}
    mbGurrenPlayTransformSound(2);
    updateSuperButton();
    return true;
}


function mbGurrenDistanceToSegment(px,py,x1,y1,x2,y2) {
    var dx=x2-x1,dy=y2-y1;
    var lengthSq=dx*dx+dy*dy;
    if(lengthSq<=0.0001)return Math.hypot(px-x1,py-y1);
    var t=Math.max(0,Math.min(1,((px-x1)*dx+(py-y1)*dy)/lengthSq));
    return Math.hypot(px-(x1+dx*t),py-(y1+dy*t));
}
function mbGurrenDrillBurst(ctxB,x,y,strong) {
    var particles=null;
    try { particles=ctxB&&typeof ctxB.getParticles==="function"?ctxB.getParticles():null; } catch(e) {}
    if(!Array.isArray(particles))return;
    var reduced=!!(window.MBShouldReduceBossEffects&&window.MBShouldReduceBossEffects());
    var count=strong?(reduced?18:42):7;
    var cap=reduced?90:180;
    for(var i=0;i<count&&particles.length<cap;i++){
        var angle=Math.random()*Math.PI*2;
        var speed=(strong?2.2:1.2)+Math.random()*(strong?4.2:2.6);
        particles.push({
            x:x,y:y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
            life:strong?22:14,maxLife:strong?22:14,
            color:i%3===0?"#57eaff":(i%2?"#ffd18a":"#f2f6ff"),
            size:strong?2.5+Math.random()*2.5:1.8+Math.random()*1.8
        });
    }
}
function mbGurrenDrillCrackScreen(ctxB,x,y) {
    // Только визуальная трещина стекла: без взрыва, частиц, вспышки и дополнительной тряски.
    if(!Array.isArray(_superState.realityCracks))_superState.realityCracks=[];
    var centerX=Math.max(0,Math.min(400,Number(x)||200));
    var centerY=Math.max(0,Math.min(500,Number(y)||250));
    var crackCount=20;
    for(var i=0;i<crackCount;i++){
        var angle=(i/crackCount)*Math.PI*2+(Math.random()-0.5)*0.20;
        var length=180+Math.random()*260;
        var endX=Math.max(0,Math.min(400,centerX+Math.cos(angle)*length));
        var endY=Math.max(0,Math.min(500,centerY+Math.sin(angle)*length));
        _superState.realityCracks.push({
            x1:centerX,y1:centerY,x2:endX,y2:endY,life:1.7
        });
    }
}

function useGurrenDrillThrowSkill() {
    if (mbBlockWaystarPhase2Dash()) return false;
    if(!isGurrenMainCard()||!_superState.gurrenTransformed||mbGurrenActiveLevel()<2){
        if(typeof showFloatingText==="function")showFloatingText("Бур доступен только в форме Гуррен-Лаганн.","#ff7777");
        return false;
    }
    var ctxB=typeof getBossContext==="function"?getBossContext():null;
    if(!ctxB)return false;
    var now=Date.now(),readyAt=Math.max(0,Number(_superState.gurrenThrowReadyAt)||0);
    if(readyAt>now||_superState.gurrenDrillCharge||_superState.gurrenThrownDrill){
        if(typeof showFloatingText==="function")showFloatingText("Бур перезаряжается: "+Math.ceil(Math.max(0,readyAt-now)/1000)+"с","#ffb347");
        updateSuperButton();return false;
    }
    var x=Number(ctxB.getHeartX())||0,y=Number(ctxB.getHeartY())||0;
    var bossPos=null;
    try { bossPos=typeof ctxB.getBossPosition==="function"?ctxB.getBossPosition():null; } catch(e) {}
    var hasBossTarget=!!(bossPos&&Number.isFinite(Number(bossPos.x))&&Number.isFinite(Number(bossPos.y)));
    var dx=0,dy=-1;
    if(hasBossTarget){
        dx=Number(bossPos.x)-x;dy=Number(bossPos.y)-y;
        var length=Math.hypot(dx,dy)||1;dx/=length;dy/=length;
    }
    var angle=Math.atan2(dy,dx);
    mbRestartGurrenDrillGif();
    var contextType=ctxB.type||"arena";
    _superState.gurrenDrillVisual={x:x+dx*64,y:y+dy*64,angle:angle+Math.PI/2,contextType:contextType};
    _superState.gurrenDrillCharge={
        startedAt:now,fireAt:now+1300,
        x:x,y:y,dirX:dx,dirY:dy,angle:angle+Math.PI/2,
        targetBoss:hasBossTarget,targetX:hasBossTarget?Number(bossPos.x):x,
        targetY:hasBossTarget?Number(bossPos.y):y,
        uniqueHoming:contextType!=="arena"&&hasBossTarget,
        contextType:contextType,lastSoundAt:0
    };
    _superState.gurrenThrowReadyAt=now+20000;
    if(typeof ctxB.addShake==="function")ctxB.addShake(4);
    if(typeof ctxB.addFlash==="function")ctxB.addFlash(2,"#a52d40");
    if(typeof ctxB.spawnFloatingText==="function")ctxB.spawnFloatingText(x,y-54,"🌀 СПИРАЛЬНАЯ ЭНЕРГИЯ!","#ffb06d");
    if(typeof playArenaSound==="function"){
        playArenaSound(72,"sawtooth",0.24,0.09);
        playArenaSound(115,"triangle",0.22,0.08);
    }
    updateSuperButton();
    return true;
}
function tickGurrenThrownDrill(ctxB,dt) {
    var impact=_superState.gurrenDrillImpact;
    if(impact){
        if(!ctxB||ctxB.type!==impact.contextType){
            _superState.gurrenDrillImpact=null;
            _superState.gurrenDrillJet=null;
        }else{
            var gifPlayer=typeof _mbGurrenGifPlayer!=="undefined"?_mbGurrenGifPlayer:null;
            var gifComplete=!gifPlayer||gifPlayer.finished||gifPlayer.failed;
            if(impact.uniqueHoming){
                var entryDuration=Math.max(1,Number(impact.entryDuration)||950);
                var entryStartedAt=Number(impact.entryStartedAt)||performance.now();
                var entryLinear=Math.max(0,Math.min(1,(performance.now()-entryStartedAt)/entryDuration));
                var entryProgress=entryLinear*entryLinear*(3-2*entryLinear);
                var entryStartX=Number(impact.entryStartX);
                var entryStartY=Number(impact.entryStartY);
                var entryEndX=Number(impact.entryEndX);
                var entryEndY=Number(impact.entryEndY);
                if(!Number.isFinite(entryStartX))entryStartX=Number(impact.drillX)||Number(impact.x)||0;
                if(!Number.isFinite(entryStartY))entryStartY=Number(impact.drillY)||Number(impact.y)||0;
                if(!Number.isFinite(entryEndX))entryEndX=entryStartX;
                if(!Number.isFinite(entryEndY))entryEndY=entryStartY;
                impact.entryProgress=entryProgress;
                impact.drillX=entryStartX+(entryEndX-entryStartX)*entryProgress;
                impact.drillY=entryStartY+(entryEndY-entryStartY)*entryProgress;
                var entryDistance=Math.max(0,Number(impact.entryDistance)||0);
                impact.playerX=Number(impact.playerStartX)+(Number(impact.dirX)||0)*entryDistance*entryProgress;
                impact.playerY=Number(impact.playerStartY)+(Number(impact.dirY)||0)*entryDistance*entryProgress;
                _superState.gurrenDrillVisual={
                    x:impact.drillX,y:impact.drillY,
                    angle:Number(impact.angle)||Math.atan2(Number(impact.dirY)||0,Number(impact.dirX)||1)+Math.PI/2,
                    contextType:impact.contextType
                };
            }
            var entryComplete=!impact.uniqueHoming||Number(impact.entryProgress)>=0.999;
            if(!impact.explosionStarted&&entryComplete&&(!impact.waitForGif||gifComplete)){
                impact.waitForGif=false;
                impact.explosionStarted=true;
                impact.startedAt=performance.now();
                // Финальный взрыв начинается только после последнего кадра GIF.
                mbGurrenDrillBurst(ctxB,impact.x,impact.y,true);
                if(typeof ctxB.addShake==="function")ctxB.addShake(impact.uniqueHoming?26:16);
                if(typeof ctxB.addFlash==="function")ctxB.addFlash(11,"#eaffff");
                if(typeof ctxB.spawnFloatingText==="function")ctxB.spawnFloatingText(impact.x,impact.y-48,"🌀 ГИГА-ДРЕЛЬ ВГРЫЗАЕТСЯ! 10 УДАРОВ","#c7f7ff");
                if(typeof playArenaSound==="function"){
                    playArenaSound(72,"sawtooth",0.32,0.17);
                    playArenaSound(145,"triangle",0.34,0.13);
                    playArenaSound(310,"sawtooth",0.22,0.09);
                    playArenaSound(640,"sine",0.3,0.07);
                }
            }
            if(impact.uniqueHoming){
                if(typeof ctxB.setHeartX==="function")ctxB.setHeartX(impact.playerX);
                if(typeof ctxB.setHeartY==="function")ctxB.setHeartY(impact.playerY);
                if(typeof ctxB.addShake==="function"&&impact.explosionStarted)ctxB.addShake(13+Math.sin(performance.now()/34)*3);
                _superState.gurrenDrillJet={
                    x:impact.playerX,y:impact.playerY,dirX:impact.dirX,dirY:impact.dirY,contextType:impact.contextType
                };
            }
            if(impact.explosionStarted){
                var impactElapsed=Math.max(0,performance.now()-(Number(impact.startedAt)||0));
                while(impact.hitsDone<impact.hitCount&&impactElapsed>=(impact.hitsDone+1)*impact.hitInterval){
                    var hitIndex=impact.hitsDone++;
                    var hitAmount=Math.floor(impact.totalDamage*(hitIndex+1)/impact.hitCount)-
                        Math.floor(impact.totalDamage*hitIndex/impact.hitCount);
                    var remainingBossHp=typeof ctxB.getBossHp==="function"?Math.max(0,Number(ctxB.getBossHp())||0):1;
                    if(hitAmount>0&&remainingBossHp>0){
                        var applied=typeof window.MBApplyBossDamage==="function"
                            ?(Number(window.MBApplyBossDamage(ctxB,hitAmount,"Гуррен-Лаганн: Гига-бур, удар "+(hitIndex+1)+"/10"))||0)
                            :(typeof ctxB.damageBoss==="function"&&ctxB.damageBoss(hitAmount)?hitAmount:0);
                        if(applied>0){
                            if(typeof ctxB.addShake==="function")ctxB.addShake(impact.uniqueHoming?15:8);
                            if(hitIndex%2===0)mbGurrenDrillBurst(ctxB,impact.x,impact.y,false);
                            if(typeof playArenaSound==="function")
                                playArenaSound(155+hitIndex*24,"sawtooth",0.065,0.035);
                        }
                    }
                }
                if(impactElapsed>=Math.max(1,Number(impact.duration)||1180)){
                    _superState.gurrenDrillImpact=null;
                    _superState.gurrenDrillJet=null;
                }
            }
        }
    }
    var currentDrillImpact=_superState.gurrenDrillImpact;
    var gurrenDrillAttackActive=!!(
        _superState.gurrenDrillCharge||
        _superState.gurrenThrownDrill||
        (currentDrillImpact&&!currentDrillImpact.explosionStarted)
    );
    // Повтор последних кадров нужен только до начала взрыва. На взрыве фиксируем текущий кадр.
    if(_mbGurrenGifPlayer&&(!gurrenDrillAttackActive||
        (currentDrillImpact&&currentDrillImpact.explosionStarted))){
        _mbGurrenGifPlayer.tailLooping=false;
    }
    if(_superState.gurrenDrillVisual&&_mbGurrenGifPlayer.finished&&!gurrenDrillAttackActive){
        _superState.gurrenDrillVisual=null;
    }
    var charge=_superState.gurrenDrillCharge;
    if(charge){
        if(!ctxB||ctxB.type!==charge.contextType||!_superState.gurrenTransformed||mbGurrenActiveLevel()<2){
            _superState.gurrenDrillCharge=null;
            _superState.gurrenDrillVisual=null;
        }else{
            // The mech plants its feet and holds the exact position during the 1.5s charge.
            if(typeof ctxB.setHeartX==="function")ctxB.setHeartX(charge.x);
            if(typeof ctxB.setHeartY==="function")ctxB.setHeartY(charge.y);
            var bossDuringCharge=null;
            try { bossDuringCharge=typeof ctxB.getBossPosition==="function"?ctxB.getBossPosition():null; } catch(e) {}
            if(bossDuringCharge&&Number.isFinite(Number(bossDuringCharge.x))&&Number.isFinite(Number(bossDuringCharge.y))){
                charge.targetBoss=true;
                charge.targetX=Number(bossDuringCharge.x);
                charge.targetY=Number(bossDuringCharge.y);
                var cdx=charge.targetX-charge.x,cdy=charge.targetY-charge.y;
                var clen=Math.hypot(cdx,cdy)||1;
                charge.dirX=cdx/clen;charge.dirY=cdy/clen;
                charge.angle=Math.atan2(charge.dirY,charge.dirX)+Math.PI/2;
            }
            var chargeNow=Date.now();
            if(chargeNow>=charge.fireAt){
                _superState.gurrenDrillCharge=null;
                var launchX=charge.x+charge.dirX*48;
                var launchY=charge.y+charge.dirY*48;
                // GIF уже запущена в начале зарядки. Продолжаем те же кадры при запуске бура.
                _superState.gurrenDrillJet=null;
                _superState.gurrenThrownDrill={
                    x:launchX,y:launchY,prevX:launchX,prevY:launchY,
                    dirX:charge.dirX,dirY:charge.dirY,angle:charge.angle,
                    speed:940,baseSpeed:940,
                    vx:charge.dirX*(940/60),vy:charge.dirY*(940/60),
                    hitRadius:220,destroyRadius:300,riderOffset:48,travelled:0,baseMaxDistance:1450,maxDistance:1450,
                    life:132,baseLife:132,flightElapsed:0,flightTimeMultiplier:1,trail:[],
                    uniqueHoming:!!charge.uniqueHoming,targetBoss:!!charge.targetBoss,
                    noseOffset:126,bossHit:false,contextType:charge.contextType
                };
                _superState.gurrenDrillVisual={x:launchX,y:launchY,angle:charge.angle,contextType:charge.contextType};
                if(typeof ctxB.addShake==="function")ctxB.addShake(13);
                if(typeof ctxB.addFlash==="function")ctxB.addFlash(7,"#52eaff");
                if(typeof ctxB.spawnFloatingText==="function")ctxB.spawnFloatingText(charge.x,charge.y-58,"🔥 ГИГА БУР — ВЫСТРЕЛ!","#8feaff");
                if(typeof playArenaSound==="function"){
                    playArenaSound(95,"sawtooth",0.28,0.14);
                    playArenaSound(240,"triangle",0.32,0.12);
                    playArenaSound(520,"sawtooth",0.24,0.09);
                }
                updateSuperButton();
            }else{
                if(chargeNow-Number(charge.lastSoundAt||0)>=180){
                    charge.lastSoundAt=chargeNow;
                    if(typeof playArenaSound==="function")playArenaSound(170+Math.min(260,(chargeNow-charge.startedAt)*0.20),"triangle",0.12,0.055);
                }
                return;
            }
        }
    }
    var drill=_superState.gurrenThrownDrill;
    if(!drill)return;
    if(!ctxB||ctxB.type!==drill.contextType){
        _superState.gurrenThrownDrill=null;
        _superState.gurrenDrillVisual=null;
        _superState.gurrenDrillJet=null;
        return;
    }
    var dtSafe=Math.min(0.08,Math.max(0.001,Number(dt)||0.016));
    // The lower the PLAYER's HP, the longer the drill remains in flight.
    var playerHp=typeof ctxB.getPlayerHp==="function"?Math.max(0,Number(ctxB.getPlayerHp())||0):0;
    var playerMaxHp=typeof ctxB.getPlayerMaxHp==="function"?Math.max(0,Number(ctxB.getPlayerMaxHp())||0):0;
    var playerHpRatio=playerMaxHp>0?Math.max(0,Math.min(1,playerHp/playerMaxHp)):1;
    var flightMultiplier=1+(1-playerHpRatio)*1.25;
    drill.flightTimeMultiplier=flightMultiplier;
    drill.speed=(Number(drill.baseSpeed)||940)/flightMultiplier;
    drill.maxDistance=(Number(drill.baseMaxDistance)||1450)*flightMultiplier;
    drill.flightElapsed=(Number(drill.flightElapsed)||0)+dtSafe;

    // Saitama-style projectile update: the thrown object owns its velocity and lifetime.
    // 60 frames per second are used as the movement unit; only unique-boss rider logic
    // below may move the player. The normal arena never attaches the player to the drill.
    var frameScale=dtSafe*60;
    // Lifetime is measured in frames, like Saitama's projectile.
    drill.life=Math.max(Number(drill.life)||0,(Number(drill.baseLife)||132)*flightMultiplier-drill.flightElapsed*60);
    if(drill.uniqueHoming&&typeof ctxB.getBossPosition==="function"){
        var boss=null;
        try { boss=ctxB.getBossPosition(); } catch(e) {}
        if(boss&&Number.isFinite(Number(boss.x))&&Number.isFinite(Number(boss.y))){
            var desired=Math.atan2(Number(boss.y)-drill.y,Number(boss.x)-drill.x);
            drill.dirX=Math.cos(desired);
            drill.dirY=Math.sin(desired);
            // The cone is drawn pointing upward in local space, so rotate it 90° to face the target.
            drill.angle=desired+Math.PI/2;
        }
    }
    // Recalculate velocity after homing so the projectile moves in the freshly selected direction.
    drill.vx=drill.dirX*(drill.speed/60);
    drill.vy=drill.dirY*(drill.speed/60);
    var oldX=drill.x,oldY=drill.y;
    // Same independent projectile motion pattern as Saitama's fist: x += vx, y += vy.
    var nextX=oldX+drill.vx*frameScale,nextY=oldY+drill.vy*frameScale;
    var step=Math.hypot(drill.vx,drill.vy)*frameScale;
    if(drill.uniqueHoming){
        var riderOffset=Math.max(24,Number(drill.riderOffset)||48);
        var riderX=nextX-drill.dirX*riderOffset;
        var riderY=nextY-drill.dirY*riderOffset;
        if(typeof ctxB.setHeartX==="function")ctxB.setHeartX(riderX);
        if(typeof ctxB.setHeartY==="function")ctxB.setHeartY(riderY);
        if(typeof ctxB.clampHeart==="function")ctxB.clampHeart();
        _superState.gurrenDrillJet={
            x:typeof ctxB.getHeartX==="function"?Number(ctxB.getHeartX()):riderX,
            y:typeof ctxB.getHeartY==="function"?Number(ctxB.getHeartY()):riderY,
            dirX:drill.dirX,dirY:drill.dirY,contextType:drill.contextType
        };
        if(typeof ctxB.addShake==="function")ctxB.addShake(8+Math.sin(performance.now()/42)*2.5);
    }
    drill.trail=drill.trail||[];
    drill.trail.push({x:oldX,y:oldY});
    if(drill.trail.length>8)drill.trail.shift();

    // Бур физически проходит сквозь дорожку снарядов и уничтожает каждый, которого касается.
    var list=mbGurrenAutoTargetList(ctxB);
    var removed=0;
    for(var i=list.length-1;i>=0;i--){
        var target=list[i];
        if(!mbGurrenIsAutoTarget(target,true))continue;
        var tx=Number(target.x)||0,ty=Number(target.y)||0;
        var targetRadius=Math.max(5,Number(target.radius)||((Number(target.size)||12)*0.45));
        // Отдельная широкая зона очистки снарядов и разрушаемых объектов вокруг траектории бура.
        // Не меняем hitRadius: он остаётся отдельным параметром столкновения с боссами.
        var destroyRadius=Math.max(Number(drill.hitRadius)||220,Number(drill.destroyRadius)||300);
        if(mbGurrenDistanceToSegment(tx,ty,oldX,oldY,nextX,nextY)<=destroyRadius+targetRadius){
            if(mbGurrenRemoveAutoTarget(ctxB,target)){
                removed++;
                mbGurrenDrillBurst(ctxB,tx,ty,false);
            }
        }
    }
    if(removed>0&&typeof playArenaSound==="function")playArenaSound(205,"square",0.11,0.045);

    // In a unique battle the drill homes on the boss; in the standard arena it keeps
    // flying straight forward and only hits a boss that is actually in its path.
    if(!drill.bossHit&&typeof ctxB.getBossPosition==="function"&&typeof ctxB.getBossHp==="function"){
        var bossPos=null;
        try { bossPos=ctxB.getBossPosition(); } catch(e) {}
        var bossHp=Number(ctxB.getBossHp())||0;
        if(bossPos&&bossHp>0&&Number.isFinite(Number(bossPos.x))&&Number.isFinite(Number(bossPos.y))){
            var bossRadius=(drill.uniqueHoming||drill.contextType==="arena")?52:42;
            var bossHitReach=drill.uniqueHoming?210:drill.hitRadius;
            var noseOffset=Math.max(70,Number(drill.noseOffset)||126);
            var bossCenterX=Number(bossPos.x),bossCenterY=Number(bossPos.y);
            var oldBossDistance=Math.hypot(bossCenterX-oldX,bossCenterY-oldY);
            var nextBossDistance=Math.hypot(bossCenterX-nextX,bossCenterY-nextY);
            // Для уникального босса срабатывает именно касание носиком.
            var contactDistance=bossRadius+noseOffset;
            var uniqueContactReady=!drill.uniqueHoming||oldBossDistance<=contactDistance||nextBossDistance<=contactDistance;
            var contactT=1;
            if(drill.uniqueHoming){
                if(oldBossDistance<=contactDistance)contactT=0;
                else if(nextBossDistance<oldBossDistance&&nextBossDistance<=contactDistance){
                    contactT=Math.max(0,Math.min(1,(oldBossDistance-contactDistance)/(oldBossDistance-nextBossDistance)));
                }
            }
            if(uniqueContactReady&&mbGurrenDistanceToSegment(bossCenterX,bossCenterY,oldX,oldY,nextX,nextY)<=bossRadius+bossHitReach){
                drill.bossHit=true;
                var maxHp=Math.max(0,Number(ctxB.getBossMaxHp&&ctxB.getBossMaxHp())||0);
                var amount=Math.max(1,Math.floor(maxHp*0.10));

                if(drill.contextType==="arena"&&!drill.uniqueHoming){
                    // Обычный босс получает один удар. Бур не останавливается и продолжает
                    // лететь по своей траектории, как кулак Сайтамы.
                    if(amount>0){
                        if(typeof window.MBApplyBossDamage==="function"){
                            window.MBApplyBossDamage(ctxB,amount,"Гуррен-Лаганн: Гига-бур");
                        }else if(typeof ctxB.damageBoss==="function"){
                            ctxB.damageBoss(amount);
                        }
                    }
                    mbGurrenDrillCrackScreen(ctxB,bossCenterX,bossCenterY);
                }else{
                    // Уникальные боссы сохраняют отдельное попадание, полёт игрока и серию ударов.
                    var drillContactX=oldX+(nextX-oldX)*contactT;
                    var drillContactY=oldY+(nextY-oldY)*contactT;
                    var insertionDistance=drill.uniqueHoming?Math.max(100,Math.min(150,bossRadius*2.4)):0;
                    var riderOffset=Math.max(24,Number(drill.riderOffset)||48);
                    var playerStartX=drill.uniqueHoming?drillContactX-drill.dirX*riderOffset:
                        (typeof ctxB.getHeartX==="function"?Number(ctxB.getHeartX()):nextX);
                    var playerStartY=drill.uniqueHoming?drillContactY-drill.dirY*riderOffset:
                        (typeof ctxB.getHeartY==="function"?Number(ctxB.getHeartY()):nextY);
                    var impactAngle=Number(drill.angle)||Math.atan2(drill.dirY,drill.dirX)+Math.PI/2;
                    _superState.gurrenDrillVisual={
                        x:drill.uniqueHoming?drillContactX:bossCenterX,
                        y:drill.uniqueHoming?drillContactY:bossCenterY,
                        angle:impactAngle,contextType:drill.contextType
                    };
                    _superState.gurrenDrillImpact={
                        x:bossCenterX,y:bossCenterY,
                        startedAt:0,entryStartedAt:performance.now(),entryDuration:950,
                        entryProgress:drill.uniqueHoming?0:1,
                        entryStartX:drillContactX,entryStartY:drillContactY,
                        entryEndX:drillContactX+drill.dirX*insertionDistance,
                        entryEndY:drillContactY+drill.dirY*insertionDistance,
                        drillX:drill.uniqueHoming?drillContactX:bossCenterX,
                        drillY:drill.uniqueHoming?drillContactY:bossCenterY,
                        entryDistance:insertionDistance,noseOffset:noseOffset,
                        angle:impactAngle,
                        waitForGif:!!(_mbGurrenGifPlayer&&!_mbGurrenGifPlayer.finished&&!_mbGurrenGifPlayer.failed),
                        explosionStarted:false,duration:1180,
                        totalDamage:amount,hitCount:10,hitsDone:0,hitInterval:100,
                        uniqueHoming:!!drill.uniqueHoming,targetBoss:!!drill.targetBoss,
                        dirX:drill.dirX,dirY:drill.dirY,
                        targetId:bossPos.id||null,
                        playerStartX:playerStartX,playerStartY:playerStartY,
                        playerX:playerStartX,playerY:playerStartY,
                        rotation:Math.atan2(drill.dirY,drill.dirX),
                        contextType:drill.contextType
                    };
                    if(drill.uniqueHoming){
                        if(typeof ctxB.setHeartX==="function")ctxB.setHeartX(playerStartX);
                        if(typeof ctxB.setHeartY==="function")ctxB.setHeartY(playerStartY);
                        _superState.gurrenDrillJet={
                            x:playerStartX,y:playerStartY,
                            dirX:drill.dirX,dirY:drill.dirY,contextType:drill.contextType
                        };
                    }
                    _superState.gurrenThrownDrill=null;
                    updateSuperButton();
                    return;
                }
            }
        }
    }
    drill.x=nextX;drill.y=nextY;
    _superState.gurrenDrillVisual={x:drill.x,y:drill.y,angle:drill.angle,contextType:drill.contextType};
    drill.travelled+=step;
    drill.life-=frameScale;
    if(drill.life<=0||drill.x<-50||drill.x>450||drill.y<-150||drill.y>650){
        _superState.gurrenThrownDrill=null;
        _superState.gurrenDrillJet=null;
    }
}

function deactivateGurrenForm(contextOverride, resetCooldown) {
    var ctxB=contextOverride||(typeof getBossContext==="function"?getBossContext():null);
    if(_superState.gurrenTransformed&&ctxB&&(!_superState.gurrenContextType||ctxB.type===_superState.gurrenContextType)){
        mbGurrenSetForm2PositionOffset(ctxB,false);
        if(typeof ctxB.setHeartSize==="function"&&Number.isFinite(Number(_superState.gurrenOriginalSize)))ctxB.setHeartSize(_superState.gurrenOriginalSize);
        if(typeof ctxB.setHeartHitbox==="function"&&_superState.gurrenOriginalHitbox!==null&&Number.isFinite(Number(_superState.gurrenOriginalHitbox)))ctxB.setHeartHitbox(_superState.gurrenOriginalHitbox);
        if(typeof ctxB.setHeartSpeed==="function"&&Number.isFinite(Number(_superState.gurrenOriginalSpeed))){
            ctxB.setHeartSpeed(_superState.gurrenOriginalSpeed);
            window._currentHeartSpeed=_superState.gurrenOriginalSpeed;
        }
    }
    _superState.gurrenTransformed=false;_superState.gurrenActiveLevel=0;_superState.gurrenContextType=null;
    _superState.gurrenArkPilotMode=false;
    _superState.gurrenOriginalSize=null;_superState.gurrenOriginalHitbox=null;_superState.gurrenOriginalSpeed=null;
    _superState.gurrenForm2YShift=0;
    _superState.gurrenBurrowUntil=0;_superState.gurrenDrill=null;_superState.gurrenTrailStones=[];
    _superState.gurrenDigParticles=[];
    _superState.gurrenAutoDrills=[];_superState.gurrenAutoDrillReadyAt=0;
    _superState.gurrenDrillCharge=null;
    _superState.gurrenThrownDrill=null;
    _superState.gurrenDrillVisual=null;
    _superState.gurrenDrillImpact=null;
    _superState.gurrenDrillJet=null;
    if(resetCooldown)_superState.gurrenThrowReadyAt=0;
    _superState.gurrenStoneUntil=0;_superState.gurrenStoneCharges=0;
    if(resetCooldown)_superState.gurrenDrillReadyAt=0;
}
const GURREN_TRANSFORM_SOUND_PATHS = {
    1: "sound/Gurren!.mp3",
    2: "sound/Laggan!.mp3",
    3: "sound/Ark-Gurren-Laggan.mp3",
    4: "sound/Сверхгалактический Gurren Laggan.mp3"
};
function mbGurrenPlayTransformSound(level) {
    var path=GURREN_TRANSFORM_SOUND_PATHS[Math.floor(Number(level)||0)];
    if(!path)return false;
    try {
        if(typeof window.dioPlaySound==="function") {
            var sharedAudio=window.dioPlaySound(path,0.86);
            if(sharedAudio)return true;
        }
    } catch(e) {}
    try {
        var audio=new Audio(path);
        audio.preload="auto";
        audio.volume=0.86;
        var result=audio.play();
        if(result&&typeof result.catch==="function")result.catch(function(){});
        return true;
    } catch(e) { return false; }
}

function mbGurrenApplyCombatLevel(targetLevel, contextOverride) {
    var card=typeof getMainCard==="function"?getMainCard():null;
    if(!isGurrenMainCard(card))return false;
    var ctxB=contextOverride||(typeof getBossContext==="function"?getBossContext():null);
    if(!ctxB||typeof ctxB.getHeartSize!=="function"||typeof ctxB.setHeartSize!=="function"||
        typeof ctxB.getHeartSpeed!=="function"||typeof ctxB.setHeartSpeed!=="function"){
        if(typeof showFloatingText==="function")showFloatingText("Эволюция сейчас недоступна в этом режиме боя.","#ff7777");
        return false;
    }
    if(_superState.gurrenDrill&&_superState.gurrenDrill.active){
        if(typeof showFloatingText==="function")showFloatingText("Сначала закончи буровой рывок!","#ffb347");
        return false;
    }
    if(_superState.gurrenDrillCharge){
        if(typeof showFloatingText==="function")showFloatingText("Гуррен-Лаганн собирает бур!","#ffb347");
        return false;
    }
    var maxLevel=mbGurrenMaxUnlockedLevel();
    var nextLevel=Math.max(0,Math.min(maxLevel,Math.floor(Number(targetLevel)||0)));
    var currentLevel=mbGurrenActiveLevel();
    if(nextLevel===currentLevel)return true;
    var switchNow=Date.now();
    var switchReadyAt=Number(_superState.gurrenSwitchReadyAt)||0;
    if(switchNow<switchReadyAt){
        var switchRemain=((switchReadyAt-switchNow)/1000).toFixed(1);
        if(typeof showFloatingText==="function")showFloatingText("Переключение форм: "+switchRemain+" сек.","#8edbff");
        return false;
    }
    if(nextLevel<=0){
        _superState.gurrenSwitchReadyAt=switchNow+1500;
        deactivateGurrenForm(ctxB,false);
        if(typeof ctxB.spawnFloatingText==="function")ctxB.spawnFloatingText(ctxB.getHeartX(),ctxB.getHeartY()-34,"ОБЫЧНОЕ СЕРДЕЧКО","#ffb36b");
        if(typeof sfxUIMastery==="function")sfxUIMastery();
        updateSuperButton();
        return true;
    }
    if(!_superState.gurrenTransformed){
        _superState.gurrenOriginalSize=Number(ctxB.getHeartSize())||14;
        _superState.gurrenOriginalHitbox=typeof ctxB.getHeartHitbox==="function"?Number(ctxB.getHeartHitbox()):null;
        _superState.gurrenOriginalSpeed=Number(ctxB.getHeartSpeed())||1.2;
        _superState.gurrenContextType=ctxB.type||"arena";
        _superState.gurrenTransformed=true;
    } else if(_superState.gurrenContextType&&ctxB.type&&ctxB.type!==_superState.gurrenContextType) {
        if(typeof showFloatingText==="function")showFloatingText("Сначала верни обычную форму в предыдущем бою.","#ff7777");
        return false;
    }
    _superState.gurrenSwitchReadyAt=switchNow+1500;
    _superState.gurrenArkPilotMode=false;
    mbGurrenSetForm2PositionOffset(ctxB,nextLevel===2);
    var formScale=nextLevel>=3?4:(nextLevel>=2?2.5:1.5);
    var speedBonus=nextLevel>=3?0.70:(nextLevel>=2?1.15:1.35);
    ctxB.setHeartSize(_superState.gurrenOriginalSize*formScale);
    if(typeof ctxB.setHeartHitbox==="function"&&Number.isFinite(_superState.gurrenOriginalHitbox)){
        var gurrenBodyRadius=(Number(_superState.gurrenOriginalSize)||14)*4.65*0.85*0.8;
        var formHitbox=nextLevel===2
            ?(ctxB.type==="arena"
                ?_superState.gurrenOriginalHitbox*formScale
                :Math.max(_superState.gurrenOriginalHitbox*formScale,gurrenBodyRadius))
            :_superState.gurrenOriginalHitbox*formScale;
        ctxB.setHeartHitbox(formHitbox);
    }
    ctxB.setHeartSpeed(_superState.gurrenOriginalSpeed*speedBonus);
    window._currentHeartSpeed=_superState.gurrenOriginalSpeed*speedBonus;
    _superState.gurrenActiveLevel=nextLevel;
    mbGurrenPlayTransformSound(nextLevel);
    _superState.gurrenAutoDrills=[];
    _superState.gurrenAutoDrillReadyAt=nextLevel>=3?Date.now()+1000:(nextLevel>=2?Date.now()+1500:0);
    _superState.gurrenTrailStones=[];
    _superState.gurrenStoneCharges=0;
    if(typeof ctxB.addShake==="function")ctxB.addShake(nextLevel>=2?14:9);
    if(typeof ctxB.addFlash==="function")ctxB.addFlash(nextLevel>=2?7:5,nextLevel>=2?"#52dfff":"#ff8c35");
    var formName=nextLevel>=3?"АРК-ГУРРЕН-ЛАГАНН":(nextLevel>=2?"ГУРРЕН ЛАГАНН":"ГУРРЕН");
    if(typeof ctxB.spawnFloatingText==="function")ctxB.spawnFloatingText(ctxB.getHeartX(),ctxB.getHeartY()-38,"🔥 "+formName+"!","#ffb347");
    if(typeof sfxUIMastery==="function")sfxUIMastery();
    updateSuperButton();
    return true;
}
function toggleGurrenForm() {
    var card=typeof getMainCard==="function"?getMainCard():null;
    if(!isGurrenMainCard(card))return false;
    var currentLevel=mbGurrenActiveLevel();
    var maxLevel=mbGurrenMaxUnlockedLevel();
    var targetLevel=currentLevel<=0?mbGurrenSelectedLevel():currentLevel+1;
    if(targetLevel>maxLevel){
        if(typeof showFloatingText==="function")showFloatingText("Открыты все доступные формы Гуррена!","#8edbff");
        return false;
    }
    return mbGurrenApplyCombatLevel(targetLevel);
}
function stepGurrenFormDown() {
    if(!isGurrenMainCard())return false;
    var currentLevel=mbGurrenActiveLevel();
    if(currentLevel<=0){
        if(typeof showFloatingText==="function")showFloatingText("Ты уже в обычной форме.","#ffb36b");
        return false;
    }
    return mbGurrenApplyCombatLevel(currentLevel-1);
}
function useGurrenDrillSkill() {
    if (mbBlockWaystarPhase2Dash()) return false;
    if(!isGurrenMainCard()||!_superState.gurrenTransformed){
        if(typeof showFloatingText==="function")showFloatingText("Сначала включи Спиральную форму клавишей Q.","#ff7777");
        return false;
    }
    var ctxB=typeof getBossContext==="function"?getBossContext():null;
    if(!ctxB)return false;
    var now=Date.now(),readyAt=Math.max(0,Number(_superState.gurrenDrillReadyAt)||0);
    if(readyAt>now){
        if(typeof showFloatingText==="function")showFloatingText("Бур перезаряжается: "+Math.ceil((readyAt-now)/1000)+"с","#ffb347");
        updateSuperButton();return false;
    }
    var speed=Number(ctxB.getHeartSpeed())||1.2;
    var x=Number(ctxB.getHeartX())||0,y=Number(ctxB.getHeartY())||0;
    _superState.gurrenDrill={active:true,startedAt:now,endsAt:now+1200,originalSpeed:speed,lastX:x,lastY:y,dirX:0,dirY:-1,distance:0,placed:0,nextDustAt:now,nextSoundAt:now};
    _superState.gurrenTrailStones=[];_superState.gurrenDigParticles=[];_superState.gurrenStoneCharges=0;_superState.gurrenDrillReadyAt=now+20000;
    _superState.gurrenBurrowUntil=now+1200;
    if(typeof ctxB.addShake==="function")ctxB.addShake(13);
    if(typeof ctxB.addFlash==="function")ctxB.addFlash(5,"#d18b4e");
    if(typeof ctxB.spawnFloatingText==="function")ctxB.spawnFloatingText(x,y-38,"⛏ ГУРРЕН УХОДИТ ПОД ЗЕМЛЮ!","#e6b278");
    if(typeof playArenaSound==="function"){
        playArenaSound(58,"sawtooth",0.42,0.13);
        playArenaSound(92,"triangle",0.24,0.10);
        setTimeout(function(){playArenaSound(145,"sawtooth",0.18,0.07);},95);
    }
    updateSuperButton();return true;
}
function useGurrenFormSkill() {
    if(!isGurrenMainCard()||!_superState.gurrenTransformed){
        if(typeof showFloatingText==="function")showFloatingText("Сначала включи форму клавишей Q.","#ff7777");
        return false;
    }
    var level=mbGurrenActiveLevel();
    if(level>=3)return useGurrenArkInstallSkill();
    return level>=2 ? useGurrenDrillThrowSkill() : useGurrenDrillSkill();
}
function toggleSuper() {
    var isBossTestUltimate = typeof window !== "undefined" && !!window.__mbBossTestMode &&
        window.__mbBossTestAbilityMode === "ultimate";
    if (typeof window !== "undefined" && window.__mbBossTestMode && window.__mbBossTestAbilityMode === "passive") {
        if (typeof showFloatingText === "function") showFloatingText("В тесте выбрана пассивка, а не SUPER.", "#ffaa00");
        return;
    }
    var bossType = isUniqueBossActive();
    var isUnique = bossType !== null && bossType !== "kaido";
    var isArena = bossType === "kaido" || (typeof arenaActive !== 'undefined' && arenaActive);

    if (!isUnique && !isArena) return;
    // В фазе атаки нельзя нажимать SUPER: игрок должен закончить серию кликов.
    if (isArena && typeof arenaPhase !== "undefined" && arenaPhase === "attack" && !isBossTestUltimate) {
        if (typeof showFloatingText === "function") showFloatingText("⚔️ СНАЧАЛА ЗАКОНЧИ АТАКУ!", "#ffdd00");
        return;
    }

    var forceWaystarNikaSuper = isWaystarNikaSuperForced();
    var mainCard = getSuperMainCardForCurrentFight();
    if (mainCard && mainCard.name === "Белоус" &&
        ((isUnique && bossType === "rwb") || isBossTestUltimate)) {
        try { useWhitebeardSkill(); } catch(e) {}
        updateSuperButton();
        return;
    }
    if (!mainCard) {
        if (typeof showFloatingText === 'function') showFloatingText("Нет главной карты!", "#ff3333");
        return;
    }

    if (mbJohnnyTuskIsAct4CardName(mainCard)) {
        useJohnnyTuskAct4();
        updateSuperButton();
        return;
    }

    if (isUnique && !forceWaystarNikaSuper && !(typeof window !== "undefined" && window.__mbBossTestMode)) {
        if (typeof hasMasteryUniqueSuper === 'function' && !hasMasteryUniqueSuper(mainCard)) {
            if (typeof showFloatingText === 'function') showFloatingText("Нужно мастерство 6★ для уникального босса!", "#ff3333");
            return;
        }
    } else if (!forceWaystarNikaSuper && !(typeof window !== "undefined" && window.__mbBossTestMode) &&
        typeof hasMasterySuper === 'function' && !hasMasterySuper(mainCard)) {
        if (typeof showFloatingText === 'function') showFloatingText("Нужно мастерство 5★!", "#ff3333");
        return;
    }

    // DIO Over Heaven использует собственную энергию, а не обычные заряды SUPER.
    if (isDioOverHeavenCard(mainCard)) {
        updateDioPanel();
        return;
    }
    if (mainCard.name === "Годжо (флешбек)" && typeof window.gojoUpdatePanel === "function") {
        window.gojoUpdatePanel();
        return;
    }

    if (mainCard.name === "Антиспиральщик") {
        var storedAvoids = typeof window.MBAntiSpiralGetAvoidCounter === "function"
            ? Number(window.MBAntiSpiralGetAvoidCounter()) || 0 : 0;
        if (storedAvoids <= 0) {
            if (typeof showFloatingText === "function") showFloatingText("Сначала накопи очки: уведи атаки через голубую зону и дождись их выхода!", "#8fdfff");
            updateSuperButton();
            return;
        }
        var antiSpiralCooldown = _superCooldowns[mainCard.name] || { ready: true };
        if (!antiSpiralCooldown.ready) {
            if (typeof showFloatingText === "function") showFloatingText("СЖАТИЕ ПРОСТРАНСТВА перезаряжается!", "#ffaa00");
            return;
        }
    }

    if (isUnique && !isBossTestUltimate && _activeSuperName !== mainCard.name) {
        ensureUniqueSuperChargesForBoss(bossType);
        if (!canConsumeUniqueSuperCharge(mainCard.name, bossType, false)) return;
    }

    var ab = superAbilities[mainCard.name];

    if (mainCard.name === "Всемогущий (прайм)" && _allmightHurricaneReady) {
        if (_allmightHurricaneCooldown > 0) {
            if (typeof showFloatingText === 'function') showFloatingText("⏳ Ураган: " + Math.ceil(_allmightHurricaneCooldown) + "с", "#ffaa00");
            return;
        }
        if (isUnique && !isBossTestUltimate && !consumeUniqueSuperCharge(mainCard.name, bossType)) return;
        activateAllmightHurricane();
        updateSuperButton();
        return;
    }

    if (mainCard.name === "Деку (100%)") {
        if (!_superState.dekusActive) {
            var dekuCooldown = _superCooldowns["Деку (100%)"];
            if (dekuCooldown && !dekuCooldown.ready) {
                var dekuCooldownRemaining = Math.max(0,
                    (Number(dekuCooldown.start) || Date.now()) +
                    (Number(dekuCooldown.durationMs) || Number(dekuCooldown.remaining) || 0) -
                    Date.now());
                if (dekuCooldownRemaining > 0) {
                    dekuCooldown.remaining = dekuCooldownRemaining;
                    if (typeof showFloatingText === "function") {
                        showFloatingText("⏳ 100%: перезарядка " + Math.ceil(dekuCooldownRemaining / 1000) + "с", "#ffaa00");
                    }
                    updateSuperButton();
                    return;
                }
                dekuCooldown.remaining = 0;
                dekuCooldown.ready = true;
                if (dekuCooldown.interval) clearInterval(dekuCooldown.interval);
            }
            if (isUnique && !isBossTestUltimate && !consumeUniqueSuperCharge(mainCard.name, bossType)) return;
            var abDeku = superAbilities["Деку (100%)"];
            abDeku.onActivate();
            _activeSuperName = "Деку (100%)";
            notifyWaystarSuperAction("Деку (100%)");
            updateSuperButton();
            return;
        } else {
            activateDekuEarthShatter();
            return;
        }
    }

    if (!ab) {
        if (typeof showFloatingText === 'function') showFloatingText("У этой карты нет SUPER!", "#ff3333");
        return;
    }

    if (ab.cooldown === 0 && !ab.toggleable) {
        if (typeof showFloatingText === 'function') showFloatingText("Пассивная способность — всегда активна!", "#ffaa00");
        return;
    }

    var cd = _superCooldowns[mainCard.name] || { ready: true };
    if (!cd.ready) {
        if (typeof showFloatingText === 'function') showFloatingText("SUPER на кулдауне!", "#ffaa00");
        return;
    }

    if (isUnique && !isBossTestUltimate && !ab.toggleable &&
        !consumeUniqueSuperCharge(mainCard.name, bossType)) return;

    if (mainCard.name === "Антиспиральщик") {
        var consumedAvoids = typeof window.MBAntiSpiralConsumeAvoidCounter === "function"
            ? Number(window.MBAntiSpiralConsumeAvoidCounter()) || 0 : 0;
        if (consumedAvoids <= 0) {
            if (typeof showFloatingText === "function") showFloatingText("Счётчик опустел. Накопи безопасные проходы заново!", "#8fdfff");
            updateSuperButton();
            return;
        }
        var antiSpiralDurationMs = Math.min(10000, Math.max(100, Math.round(consumedAvoids * 100)));
        ab.onActivate(antiSpiralDurationMs);
        _activeSuperName = mainCard.name;
        startCooldown(mainCard.name, ab.cooldown);
        setTimeout(function() {
            if (_activeSuperName !== mainCard.name) return;
            if (ab.onDeactivate) ab.onDeactivate();
            _activeSuperName = null;
            updateSuperButton();
        }, antiSpiralDurationMs);
        updateSuperButton();
        notifyWaystarSuperAction(mainCard.name);
        return;
    }

    if (ab.toggleable) {
        if (_activeSuperName === mainCard.name) {
            if (ab.onDeactivate) ab.onDeactivate();
            _activeSuperName = null;
            startCooldown(mainCard.name, ab.cooldown);
        } else {
            if (isUnique && !isBossTestUltimate &&
                !consumeUniqueSuperCharge(mainCard.name, bossType)) return;
            if (_activeSuperName && superAbilities[_activeSuperName] && superAbilities[_activeSuperName].onDeactivate) {
                superAbilities[_activeSuperName].onDeactivate();
            }
            ab.onActivate();
            _activeSuperName = mainCard.name;
        }
    } else {
        ab.onActivate();
        if (ab.duration > 0) {
            startCooldown(mainCard.name, ab.cooldown);
            setTimeout(function() {
                if (ab.onDeactivate) ab.onDeactivate();
                if (_activeSuperName === mainCard.name) _activeSuperName = null;
            }, ab.duration);
        } else {
            startCooldown(mainCard.name, ab.cooldown);
        }
    }
    updateSuperButton();
    notifyWaystarSuperAction(mainCard.name);
}

function startCooldown(cardName, ms) {
    var cd = _superCooldowns[cardName];
    if (cd && cd.interval) clearInterval(cd.interval);
    _superCooldowns[cardName] = { ready: false, remaining: ms, start: Date.now(), durationMs: ms };
    var interval = setInterval(function() {
        var elapsed = Date.now() - _superCooldowns[cardName].start;
        _superCooldowns[cardName].remaining = ms - elapsed;
        if (_superCooldowns[cardName].remaining <= 0) {
            clearInterval(interval);
            _superCooldowns[cardName].ready = true;
            updateSuperButton();
        } else updateSuperButton();
    }, 100);
    _superCooldowns[cardName].interval = interval;
}

function resetAllCooldowns() {
    for (var key in _superCooldowns) {
        if (_superCooldowns[key].interval) clearInterval(_superCooldowns[key].interval);
    }
    _superCooldowns = {};
    _allmightHurricaneReady = false;
    _allmightHurricaneCooldown = 0;
    _superState.dekuEarthShatterReady = false;
    _superState.dekuDashSmashReady = false;
    _superState.dekuEarthShatterCooldown = 0;
    _superState.dekuDashSmashCooldown = 0;
    _superState.dekuEarthShatterUsesRemaining = DEKU_EARTH_SHATTER_MAX_USES;
    _superState.dekuDashSmashUsesRemaining = DEKU_DASH_SMASH_MAX_USES;
    _superState.whitebeardSkillCooldown = 0;
    _superState.whitebeardSkillWindow = 0;
    _superState.whitebeardSkillMode = "strike";
    _superState.whitebeardTsunamiUsed = false;
    _superState.whitebeardTsunamiPending = 0;
    _superState.whitebeardSkillTsunamiActive = false;
    _superState.whitebeardSkillTsunamiY = 540;
    updateSuperButton();
}

// Public bridge for the dedicated SUPER icon module.
// Keep cooldown/charge data here because the underlying state is private to this file.
window.MBGetSuperIconCurrentCard = function () {
    try { return getSuperMainCardForCurrentFight() || null; }
    catch (e) { return null; }
};
window.MBGetSuperIconRuntimeState = function (characterName, buttonConfig) {
    var bossType = isUniqueBossActive();
    var isUnique = bossType !== null && bossType !== "kaido";
    var isBossTestUltimate = typeof window !== "undefined" &&
        !!window.__mbBossTestMode && window.__mbBossTestAbilityMode === "ultimate";
    if (isUnique && !isBossTestUltimate) ensureUniqueSuperChargesForBoss(bossType);
    var cooldown = _superCooldowns[characterName];
    var cooldownMs = cooldown && !cooldown.ready
        ? Math.max(0, Number(cooldown.remaining) || 0) : 0;
    var cooldownTotalMs = cooldown && Number(cooldown.durationMs) > 0
        ? Number(cooldown.durationMs) : 0;
    var nowMs = Date.now();

    if (characterName === "Джонни Джостар (Tusk Act 4)") {
        var isJohnnyEscapeButton = !!(buttonConfig && buttonConfig.stateSource === "johnnyTuskEscape");
        var isJohnnyNailButton = !buttonConfig || buttonConfig.stateSource === "johnnyTuskNail";
        if (isJohnnyEscapeButton || isJohnnyNailButton) {
            var tuskRemainingMs = isJohnnyEscapeButton
                ? Math.max(0, Number(_superState.johnnyTuskEscapeCooldownUntil || 0) - nowMs)
                : Math.max(0, Number(_superState.johnnyTuskCooldownUntil || 0) - nowMs);
            var tuskSkillCharges = isUnique && !isBossTestUltimate
                ? ensureJohnnyTuskSkillChargesForBoss(bossType) : null;
            var tuskSkillUses = tuskSkillCharges
                ? (isJohnnyEscapeButton ? tuskSkillCharges.escape : tuskSkillCharges.nail) : null;
            return {
                cooldownSeconds: Math.ceil(tuskRemainingMs / 1000),
                cooldownRemainingMs: tuskRemainingMs,
                cooldownTotalMs: isJohnnyEscapeButton
                    ? MB_JOHNNY_TUSK_ESCAPE_COOLDOWN_MS : MB_JOHNNY_TUSK_NAIL_COOLDOWN_MS,
                charges: tuskSkillUses,
                maxCharges: tuskSkillCharges
                    ? (isJohnnyEscapeButton ? MB_JOHNNY_TUSK_ESCAPE_MAX_USES : MB_JOHNNY_TUSK_NAIL_MAX_USES)
                    : null
            };
        }
    }

    // Деку: отдельные заряды и таймеры для Разлома и Рывка.
    if (characterName === "Деку (100%)" && buttonConfig) {
        if (buttonConfig.buttonId === "superBtnDeactivate") return {};
        var dekuSkillKey = buttonConfig.stateSource;
        if (dekuSkillKey === "dekuDash" || (dekuSkillKey === "dekuRift" && _superState.dekusActive)) {
            var isDekuDash = dekuSkillKey === "dekuDash";
            var dekuCooldownSeconds = Math.max(0, Number(isDekuDash
                ? _superState.dekuDashSmashCooldown : _superState.dekuEarthShatterCooldown) || 0);
            var dekuUsesRemaining = Math.max(0, Number(isDekuDash
                ? _superState.dekuDashSmashUsesRemaining : _superState.dekuEarthShatterUsesRemaining) || 0);
            var dekuMaxUses = isDekuDash ? DEKU_DASH_SMASH_MAX_USES : DEKU_EARTH_SHATTER_MAX_USES;
            var dekuCooldownMs = dekuCooldownSeconds * 1000;
            var dekuCooldownTotalMs = (isDekuDash ? 20 : 25) * 1000;
            return {
                cooldownSeconds: Math.ceil(dekuCooldownSeconds),
                cooldownRemainingMs: dekuCooldownMs,
                cooldownTotalMs: dekuCooldownTotalMs,
                charges: dekuUsesRemaining,
                maxCharges: dekuMaxUses
            };
        }
    }

    // While All Might is in hurricane mode, its icon/button belongs to the
    // separate 5-second hurricane cooldown, not the 60-second transformation cooldown.
    if (characterName === "Всемогущий (прайм)" && _allmightHurricaneReady) {
        cooldownMs = Math.max(0, Number(_allmightHurricaneCooldown) || 0) * 1000;
        cooldownTotalMs = 5000;
    }

    // These handlers own their cooldowns outside _superCooldowns.
    if (characterName === "Джорно Джованна (Gold Experience)") {
        var geState = window.__mbGoldExperienceState;
        if (geState) {
            var geCooldownMs = Math.max(0, Number(geState.lifeBurstCooldownUntil || 0) - nowMs);
            if (geCooldownMs > cooldownMs) {
                cooldownMs = geCooldownMs;
                cooldownTotalMs = 18000;
            }
        }
    } else if (characterName === "Энрико Пуччи (Made in Heaven)") {
        var pucciState = window.__mbPucciMadeInHeavenState;
        if (pucciState) {
            var pucciCooldownMs = Math.max(0, Number(pucciState.cooldownUntil || 0) - nowMs);
            if (pucciCooldownMs > cooldownMs) {
                cooldownMs = pucciCooldownMs;
                cooldownTotalMs = 45000;
            }
        }
    } else if (characterName === "Белоус" && isUnique) {
        var wbInFollowUp = _superState.whitebeardSkillWindow > 0 &&
            _superState.whitebeardSkillMode === "tsunami" &&
            !_superState.whitebeardTsunamiUsed &&
            !_superState.whitebeardSkillTsunamiActive;
        if (!wbInFollowUp) {
            var wbCooldownMs = Math.max(0, Number(_superState.whitebeardSkillCooldown || 0) * 1000);
            if (wbCooldownMs > cooldownMs) {
                cooldownMs = wbCooldownMs;
                cooldownTotalMs = 30000;
            }
        }
    }
    cooldownMs = Math.max(0, cooldownMs);
    cooldownTotalMs = Math.max(cooldownTotalMs, cooldownMs);
    var cooldownSeconds = Math.ceil(cooldownMs / 1000);
    var sharedChargeExempt = characterName === "Белоус" ||
        characterName === "Джорно Джованна (Gold Experience)" ||
        characterName === "Джорно Джованна (Gold Experience Requiem)" ||
        characterName === "Энрико Пуччи (Made in Heaven)";
    var charges = null;
    var maxCharges = null;
    var sharedCharges = null;
    var sharedMaxCharges = null;
    if (isUnique && !isBossTestUltimate && !sharedChargeExempt) {
        maxCharges = getEffectiveHeroChargeLimit(characterName, bossType);
        charges = getHeroCurrentCharges(characterName);
        if (charges === null) {
            charges = maxCharges;
            setHeroCurrentCharges(characterName, charges);
        }
        sharedCharges = Math.max(0, Number(window._uniqueSuperCharges) || 0);
        sharedMaxCharges = Math.max(0, Number(window._uniqueSuperMaxCharges) || getBossChargeLimit(bossType));
        // A use requires both a personal charge and a remaining shared boss charge.
        charges = Math.min(Math.max(0, Number(charges) || 0), sharedCharges);
    }
    return {
        cooldownSeconds: cooldownSeconds,
        cooldownRemainingMs: cooldownMs,
        cooldownTotalMs: cooldownTotalMs,
        charges: charges,
        maxCharges: maxCharges,
        sharedCharges: sharedCharges,
        sharedMaxCharges: sharedMaxCharges
    };
};

function updateSuperButton() {
    updateWhitebeardSkillButton();
    if (typeof window !== "undefined" && window.__mbBossTestMode && window.__mbBossTestAbilityMode === "passive") {
        ["superBtn","superBtn2","superBtnDeactivate","whitebeardSkillBtn","gurrenToggleBtn","gurrenBackBtn","gurrenDrillBtn"].forEach(function(id){
            var hiddenBtn=document.getElementById(id); if(hiddenBtn)hiddenBtn.style.display="none";
        });
        return;
    }
    updateJohnnyTuskEscapeButton();
    var btn = document.getElementById("superBtn");
    var btn2 = document.getElementById("superBtn2");
    var btnDeact = document.getElementById("superBtnDeactivate");
    if (!btn) return;

    var forceWaystarNikaSuper = isWaystarNikaSuperForced();
    var mainCard = getSuperMainCardForCurrentFight();
    var bossType = isUniqueBossActive();
    var isUnique = bossType !== null && bossType !== "kaido";
    var isArena = bossType === "kaido" || (typeof arenaActive !== 'undefined' && arenaActive);
    var isBossTestUltimate = typeof window !== "undefined" && !!window.__mbBossTestMode &&
        window.__mbBossTestAbilityMode === "ultimate";

    // Johnny Tusk ACT4 has two independent SUPER skills.
    if (mainCard && mbJohnnyTuskIsAct4CardName(mainCard)) {
        var tuskFightAvailable = !!(isUnique || isArena);
        var tuskNailCooldown = typeof window.MBGetJohnnyTuskCooldownRemaining === "function"
            ? Math.max(0, Number(window.MBGetJohnnyTuskCooldownRemaining()) || 0) : 0;
        var tuskNailAiming = typeof window.MBIsJohnnyTuskAiming === "function" &&
            window.MBIsJohnnyTuskAiming();
        var tuskNailChargeState = isUnique && !isBossTestUltimate
            ? ensureJohnnyTuskSkillChargesForBoss(bossType) : null;
        var tuskNailUses = tuskNailChargeState ? tuskNailChargeState.nail : null;
        var tuskNailLabel = tuskNailAiming
            ? "🎯 НОГОТЬ · ВЫБЕРИ НАПРАВЛЕНИЕ"
            : (tuskNailCooldown > 0
                ? "⏳ НОГОТЬ (" + Math.ceil(tuskNailCooldown / 1000) + "с)"
                : "🌀 НОГОТЬ");
        if (tuskNailUses !== null) tuskNailLabel += " [" + tuskNailUses + "/2]";
        btn.textContent = tuskNailLabel;
        btn.style.display = tuskFightAvailable ? "block" : "none";
        btn.disabled = !tuskFightAvailable || tuskNailCooldown > 0 ||
            (tuskNailUses !== null && tuskNailUses <= 0);
        btn.setAttribute("aria-label", tuskNailAiming ? "НОГОТЬ · ВЫБЕРИ НАПРАВЛЕНИЕ" : "НОГОТЬ");
        btn.style.background = btn.disabled
            ? "linear-gradient(135deg,#40576b,#263744)"
            : "linear-gradient(135deg,#d4bd73,#7b6333)";
        btn.style.animation = btn.disabled || tuskNailAiming ? "none" : "superPulse 2s infinite";
        // Slot 2 (R) is the arena escape ability for Johnny Tusk.
        if (btnDeact) btnDeact.style.display = "none";
        var tuskWbButton = document.getElementById("whitebeardSkillBtn");
        if (tuskWbButton) tuskWbButton.style.display = "none";
        var tuskBuffStatus = document.getElementById("standBuffStatus");
        if (tuskBuffStatus) tuskBuffStatus.style.display = "none";
        updateJohnnyTuskEscapeButton();
        return;
    }

    // Whitebeard's SUPER is a dedicated two-stage attack, not a superAbilities registry entry.
    if (isBossTestUltimate && mainCard && mainCard.name === "Белоус") {
        var testWb = _superState;
        btn.style.display = "block";
        btn.disabled = false;
        if (btn2) btn2.style.display = "none";
        if (btnDeact) btnDeact.style.display = "none";
        var testWbExtra = document.getElementById("whitebeardSkillBtn");
        if (testWbExtra) testWbExtra.style.display = "none";
        if (isArena && typeof arenaPhase !== "undefined" && arenaPhase === "attack" && !isBossTestUltimate) {
            btn.disabled = true; btn.textContent = "⚔️ ЗАКОНЧИ АТАКУ"; btn.style.background = "#555"; btn.style.animation = "none";
        } else if (testWb.whitebeardTsunamiPending > 0) {
            btn.disabled = true; btn.textContent = "⏳ ЦУНАМИ (" + testWb.whitebeardTsunamiPending.toFixed(1) + "с)"; btn.style.background = "#555"; btn.style.animation = "none";
        } else if (testWb.whitebeardSkillWindow > 0 && testWb.whitebeardSkillMode === "tsunami") {
            btn.disabled = !!testWb.whitebeardTsunamiUsed || !!testWb.whitebeardSkillTsunamiActive;
            btn.textContent = testWb.whitebeardTsunamiUsed ? "✅ ЦУНАМИ ЗАПУЩЕНО" : "🌊 SUPER: ЦУНАМИ (" + Math.ceil(testWb.whitebeardSkillWindow) + "с)";
            btn.style.background = "linear-gradient(135deg,#00ccff,#0066aa)"; btn.style.animation = btn.disabled ? "none" : "superPulse 2s infinite";
        } else if (testWb.whitebeardSkillCooldown > 0) {
            btn.disabled = true; btn.textContent = "⏳ SUPER: БЕЛОУС (" + Math.ceil(testWb.whitebeardSkillCooldown) + "с)"; btn.style.background = "#555"; btn.style.animation = "none";
        } else {
            btn.disabled = false;
            btn.textContent = "⚡ SUPER: БЕЛОУС · УДАР"; btn.style.background = "linear-gradient(135deg,#00ccff,#0066aa)"; btn.style.animation = "superPulse 2s infinite";
        }
        return;
    }

    var gurrenToggleBtn = document.getElementById("gurrenToggleBtn");
    var gurrenBackBtn = document.getElementById("gurrenBackBtn");
    var gurrenDrillBtn = document.getElementById("gurrenDrillBtn");
    if (mainCard && mainCard.gurrenCard === true && (isUnique || isArena)) {
        btn.style.display = "none";
        if (btn2) btn2.style.display = "none";
        if (btnDeact) btnDeact.style.display = "none";
        var wbHiddenForGurren = document.getElementById("whitebeardSkillBtn");
        if (wbHiddenForGurren) wbHiddenForGurren.style.display = "none";
        var activeFormLevel=mbGurrenActiveLevel();
        var skillHint=document.getElementById("arenaSkillHint");
        if(skillHint)skillHint.textContent="⌨️ Q: ФОРМА · E: НАЗАД · R: РЫВОК / БУР / АРК";
        var maxFormLevel=mbGurrenMaxUnlockedLevel();
        var startFormLevel=mbGurrenSelectedLevel();
        if (gurrenToggleBtn) {
            gurrenToggleBtn.style.display = "block";
            gurrenToggleBtn.disabled = false;
            if(activeFormLevel<=0){
                gurrenToggleBtn.textContent=startFormLevel>=3?"🚀 АРК [Q]":(startFormLevel>=2?"🔥 ЛАГАНН [Q]":"🌀 ГУРРЕН [Q]");
            }else if(activeFormLevel<maxFormLevel){
                gurrenToggleBtn.textContent="⬆ ФОРМА [Q]";
            }else{
                gurrenToggleBtn.textContent=activeFormLevel>=3?"🚀 АРК · MAX":"🔥 ФОРМА · MAX";
            }
            gurrenToggleBtn.style.background = activeFormLevel>=3
                ? "linear-gradient(135deg,#9b442f,#df9b47)"
                : (activeFormLevel>=2?"linear-gradient(135deg,#176c9a,#3a2a82)"
                : (activeFormLevel===1?"linear-gradient(135deg,#b34d23,#6f1c25)":"linear-gradient(135deg,#b74723,#e28a25)"));
        }
        if (gurrenBackBtn) {
            var nowGurren=Date.now();
            var switchReadyIn=Math.max(0,Number(_superState.gurrenSwitchReadyAt||0)-nowGurren);
            var formDashActive=!!(_superState.gurrenDrill&&_superState.gurrenDrill.active);
            var formDrillInFlight=!!_superState.gurrenThrownDrill;
            var formDrillCharging=!!_superState.gurrenDrillCharge;
            gurrenBackBtn.style.display=activeFormLevel>0?"block":"none";
            gurrenBackBtn.disabled=activeFormLevel<=0||switchReadyIn>0||formDashActive||formDrillInFlight||formDrillCharging;
            gurrenBackBtn.textContent=switchReadyIn>0?"⏳ "+(switchReadyIn/1000).toFixed(1)+"с":"⬇ НАЗАД [E]";
            gurrenBackBtn.style.background=gurrenBackBtn.disabled?"#555":"linear-gradient(135deg,#505b70,#303846)";
        }
        if (gurrenDrillBtn) {
            var useArkSkill=activeFormLevel===3;
            var useSpiralDrill=activeFormLevel===2;
            var gurrenReadyIn=useArkSkill
                ? Math.max(0,Number(_superState.gurrenArkReadyAt||0)-Date.now())
                : (useSpiralDrill
                    ? Math.max(0,Number(_superState.gurrenThrowReadyAt||0)-Date.now())
                    : Math.max(0,Number(_superState.gurrenDrillReadyAt||0)-Date.now()));
            var gurrenActive=!!(_superState.gurrenDrill&&_superState.gurrenDrill.active);
            var gurrenProjectile=!!_superState.gurrenThrownDrill;
            var gurrenCharging=!!_superState.gurrenDrillCharge;
            var arkAlreadyPlaced=!!mbGurrenArkShipForContext(getBossContext());
            gurrenDrillBtn.style.display=activeFormLevel>0?"block":"none";
            var waystarDashUiLocked=mbIsWaystarPhase2DashLocked()&&activeFormLevel<3;
            gurrenDrillBtn.disabled=waystarDashUiLocked||activeFormLevel<=0||gurrenReadyIn>0||
                (useArkSkill?arkAlreadyPlaced:(useSpiralDrill?(gurrenProjectile||gurrenCharging):gurrenActive));
            if(waystarDashUiLocked){
                gurrenDrillBtn.textContent="⛔ РЫВКИ ЗАПРЕЩЕНЫ";
                gurrenDrillBtn.style.background="#555";
            }else if(useArkSkill){
                gurrenDrillBtn.textContent=arkAlreadyPlaced?"✅ АРК ПОСТАВЛЕН"
                    :(gurrenReadyIn>0?"⏳ АРК "+Math.ceil(gurrenReadyIn/1000)+"с":"🚀 АРК [R]");
                gurrenDrillBtn.style.background=gurrenDrillBtn.disabled?"#555":"linear-gradient(135deg,#9b442f,#df9b47)";
            }else if(useSpiralDrill){
                gurrenDrillBtn.textContent=gurrenCharging?"🌀 СБОРКА..."
                    :(gurrenProjectile?"🌀 БУР ЛЕТИТ"
                    :(gurrenReadyIn>0?"⏳ БУР "+Math.ceil(gurrenReadyIn/1000)+"с":"🌀 БУР [R]"));
                gurrenDrillBtn.style.background=gurrenDrillBtn.disabled?"#555":"linear-gradient(135deg,#176c9a,#3a2a82)";
            }else{
                gurrenDrillBtn.textContent=gurrenActive
                    ?"⛏ РЫВОК ×2 · "+Math.max(0,(_superState.gurrenDrill.endsAt-Date.now())/1000).toFixed(1)+"с"
                    :(gurrenReadyIn>0?"⏳ РЫВОК "+Math.ceil(gurrenReadyIn/1000)+"с":"⛏ РЫВОК [R]");
                gurrenDrillBtn.style.background=gurrenDrillBtn.disabled?"#555":"linear-gradient(135deg,#8b6037,#c58c4c)";
            }
            gurrenDrillBtn.style.animation=gurrenDrillBtn.disabled?"none":"superPulse 2s infinite";
        }
        return;
    }
    if (gurrenToggleBtn) gurrenToggleBtn.style.display = "none";
    if (gurrenBackBtn) gurrenBackBtn.style.display = "none";
    var defaultSkillHint=document.getElementById("arenaSkillHint");
    if(defaultSkillHint)defaultSkillHint.textContent="⚡ Навыки: 1 E · 2 R · 3 F · 4 G · 5 C | Q — переключаемый навык";
    if (gurrenDrillBtn) gurrenDrillBtn.style.display = "none";
    if (_superState.gurrenTransformed) deactivateGurrenForm(getBossContext(), false);

    if (!isUnique && !isArena) {
        btn.style.display = "none";
        if (btn2) btn2.style.display = "none";
        if (btnDeact) btnDeact.style.display = "none";
        return;
    }

    if (isUnique && bossType === "rwb") {
        btn.style.display = "block";
        if (btn2) btn2.style.display = "none";
        if (btnDeact) btnDeact.style.display = "none";
        var wbBtnRwb = document.getElementById("whitebeardSkillBtn");
        if (wbBtnRwb) wbBtnRwb.style.display = "none";
        // Белоус не имеет отдельной записи superAbilities: его цепочка
        // УДАР -> ЦУНАМИ обслуживается той же оригинальной кнопкой SUPER.
        if (mainCard && mainCard.name === "Белоус") {
            var stWb = _superState;
            btn.disabled = false;
            if (stWb.whitebeardTsunamiPending > 0) {
                btn.textContent = "⏳ ЦУНАМИ (" + stWb.whitebeardTsunamiPending.toFixed(1) + "с)";
                btn.style.background = "#555";
                btn.style.animation = "none";
                btn.disabled = true;
            } else if (stWb.whitebeardSkillWindow > 0 && stWb.whitebeardSkillMode === "tsunami") {
                if (stWb.whitebeardTsunamiUsed) {
                    btn.textContent = "✅ ЦУНАМИ ЗАПУЩЕНО";
                    btn.style.background = "linear-gradient(135deg,#0b5,#00aaff)";
                    btn.style.animation = "none";
                    btn.disabled = true;
                } else {
                    btn.textContent = "🌊 SUPER: БЕЛОУС — ЦУНАМИ (" + Math.ceil(stWb.whitebeardSkillWindow) + "с)";
                    btn.style.background = "linear-gradient(135deg,#00ccff,#0066aa)";
                    btn.style.animation = "superPulse 2s infinite";
                }
            } else if (stWb.whitebeardSkillCooldown > 0) {
                btn.textContent = "⏳ SUPER: БЕЛОУС — УДАР (" + Math.ceil(stWb.whitebeardSkillCooldown) + "с)";
                btn.style.background = "#555";
                btn.style.animation = "none";
                btn.disabled = true;
            } else if (stWb.whitebeardSkillTsunamiActive) {
                btn.textContent = "🌊 SUPER: БЕЛОУС — ЦУНАМИ ИДЁТ";
                btn.style.background = "linear-gradient(135deg,#0b5,#00aaff)";
                btn.style.animation = "none";
                btn.disabled = true;
            } else {
                btn.textContent = "⚡ SUPER: БЕЛОУС";
                btn.style.background = "linear-gradient(135deg,#00ccff,#0066aa)";
                btn.style.animation = "superPulse 2s infinite";
            }
            return;
        }
        // Для остальных карт ниже работает обычный универсальный рендер
        // названия их настоящего SUPER.
    }

    if (!mainCard) {
        btn.style.display = "none";
        if (btn2) btn2.style.display = "none";
        if (btnDeact) btnDeact.style.display = "none";
        updateDioPanel();
        return;
    }

    if (isBossTestUltimate && mainCard && mainCard.name === "Годжо (флешбек)" && typeof window.gojoUpdatePanel === "function") {
        btn.style.display = "none";
        if (btn2) btn2.style.display = "none";
        if (btnDeact) btnDeact.style.display = "none";
        var testWbSkill = document.getElementById("whitebeardSkillBtn"); if (testWbSkill) testWbSkill.style.display = "none";
        window.gojoUpdatePanel();
        return;
    }

    if (isDioOverHeavenCard(mainCard)) {
        btn.style.display = "none";
        if (btn2) btn2.style.display = "none";
        if (btnDeact) btnDeact.style.display = "none";
        var wbDio = document.getElementById("whitebeardSkillBtn");
        if (wbDio) wbDio.style.display = "none";
        updateDioPanel();
        return;
    }

    if (isUnique && !forceWaystarNikaSuper && !(typeof window !== "undefined" && window.__mbBossTestMode)) {
        if (typeof hasMasteryUniqueSuper === 'function' && !hasMasteryUniqueSuper(mainCard)) {
            btn.style.display = "none";
            if (btn2) btn2.style.display = "none";
            if (btnDeact) btnDeact.style.display = "none";
            return;
        }
    } else if (!forceWaystarNikaSuper && !(typeof window !== "undefined" && window.__mbBossTestMode) &&
        typeof hasMasterySuper === 'function' && !hasMasterySuper(mainCard)) {
        btn.style.display = "none";
        if (btn2) btn2.style.display = "none";
        if (btnDeact) btnDeact.style.display = "none";
        return;
    }    if (isUnique) {
        btn.style.display = "block";
        if (btn2) btn2.style.display = "none";
        if (btnDeact) btnDeact.style.display = "none";

        if (!isBossTestUltimate) ensureUniqueSuperChargesForBoss(bossType);
        var heroLimit = isBossTestUltimate ? 999 : getEffectiveHeroChargeLimit(mainCard.name, bossType);
        var heroCurrent = isBossTestUltimate ? 999 : getHeroCurrentCharges(mainCard.name);
        if (!isBossTestUltimate && heroCurrent === null) {
            setHeroCurrentCharges(mainCard.name, heroLimit);
            heroCurrent = heroLimit;
        }

        var sharedCurrentCharges = isBossTestUltimate ? 999 : Math.max(0, Number(window._uniqueSuperCharges) || 0);
        var availableHeroCharges = isBossTestUltimate ? 999 : Math.min(Math.max(0, Number(heroCurrent) || 0), sharedCurrentCharges);
        var chargesText = isBossTestUltimate ? "[ТЕСТ]" : "[" + availableHeroCharges + "/" + heroLimit + "]";
        btn.disabled = false;

        if (mainCard.name === "Деку (100%)") {
            if (!_superState.dekusActive) {
                var cdDeku = _superCooldowns["Деку (100%)"];
                if (cdDeku && !cdDeku.ready) {
                    var secDeku = Math.ceil(Math.max(0, Number(cdDeku.remaining) || 0) / 1000);
                    btn.disabled = true;
                    btn.textContent = "⏳ 100% (" + secDeku + "с) " + chargesText;
                    btn.style.background = "#555";
                    btn.style.animation = "none";
                } else {
                    btn.disabled = false;
                    btn.textContent = "💚 100% " + chargesText;
                    btn.style.background = "linear-gradient(135deg, #44ff44, #00aa00)";
                    btn.style.animation = "superPulse 2s infinite";
                }
            } else {
                btn.disabled = false;
                btn.textContent = "💥 РАЗЛОМ " + chargesText;
                btn.style.background = "linear-gradient(135deg, #ff8800, #ff4400)";
                btn.style.animation = "superPulse 2s infinite";
                if (btn2) { btn2.style.display = "block"; btn2.textContent = "💨 РЫВОК"; btn2.style.background = "linear-gradient(135deg, #44ff44, #00ffff)"; btn2.style.animation = "superPulse 2s infinite"; }
                if (btnDeact) btnDeact.style.display = "block";
            }
            return;
        }

        if (mainCard.name === "Всемогущий (прайм)" && _allmightHurricaneReady) {
            btn.disabled = _allmightHurricaneCooldown > 0;
            if (_allmightHurricaneCooldown > 0) {
                btn.textContent = "🌪️ УРАГАН (" + Math.ceil(_allmightHurricaneCooldown) + "с) " + chargesText;
                btn.style.background = "#555";
                btn.style.animation = "none";
            } else {
                btn.textContent = "🌪️ УРАГАН " + chargesText;
                btn.style.background = "linear-gradient(135deg, #00ffff, #0088ff)";
                btn.style.animation = "superPulse 2s infinite";
            }
            return;
        }

        if (!superAbilities[mainCard.name]) { btn.style.display = "none"; return; }

        var abU = superAbilities[mainCard.name];
        if (abU.cooldown === 0 && !abU.toggleable) {
            btn.textContent = "⚡ " + abU.name + " (пассив)";
            btn.style.background = "#555";
            btn.style.animation = "none";
            return;
        }

        var cdU = _superCooldowns[mainCard.name];
        if (_activeSuperName === mainCard.name) {
            btn.textContent = "⏹ " + abU.name + " [АКТИВЕН] " + chargesText;
            btn.style.background = "#ff4444";
            btn.style.animation = "none";
        } else if (cdU && !cdU.ready) {
            var secU = Math.ceil(cdU.remaining / 1000);
            btn.textContent = "⏳ " + abU.name + " (" + secU + "с) " + chargesText;
            btn.style.background = "#555";
            btn.style.animation = "none";
            btn.disabled = true;
        } else if (availableHeroCharges <= 0) {
            btn.textContent = availableHeroCharges <= 0 ? "❌ ЗАРЯДЫ КОНЧИЛИСЬ " + chargesText : "❌ ОБЩИЕ ЗАРЯДЫ КОНЧИЛИСЬ";
            btn.style.background = "#333";
            btn.style.animation = "none";
            btn.disabled = true;
        } else {
            btn.textContent = "⚡ " + abU.name + " " + chargesText;
            btn.style.background = "linear-gradient(135deg, #f5af19, #f12711)";
            btn.style.animation = "superPulse 2s infinite";
            btn.disabled = false;
        }
        return;
    }

    if (mainCard.name === "Деку (100%)") {
        if (!_superState.dekusActive) {
            btn.style.display = "block";
            if (btn2) btn2.style.display = "none";
            if (btnDeact) btnDeact.style.display = "none";
            var cd = _superCooldowns["Деку (100%)"];
            if (cd && !cd.ready) {
                var sec = Math.ceil(Math.max(0, Number(cd.remaining) || 0) / 1000);
                btn.disabled = true;
                btn.textContent = "⏳ 100% (" + sec + "с)";
                btn.style.background = "#555";
                btn.style.animation = "none";
            } else {
                btn.disabled = false;
                btn.textContent = "💚 100%";
                btn.style.background = "linear-gradient(135deg, #44ff44, #00aa00)";
                btn.style.animation = "superPulse 2s infinite";
            }
        } else {
            btn.style.display = "block";
            var dekuRiftUses = Math.max(0, Math.min(DEKU_EARTH_SHATTER_MAX_USES, Number(_superState.dekuEarthShatterUsesRemaining) || 0));
            var dekuDashUses = Math.max(0, Math.min(DEKU_DASH_SMASH_MAX_USES, Number(_superState.dekuDashSmashUsesRemaining) || 0));
            btn.disabled = Number(_superState.dekuEarthShatterCooldown) > 0 || !_superState.dekuEarthShatterReady || dekuRiftUses <= 0;
            if (btn2) btn2.style.display = "block";
            if (btnDeact) btnDeact.style.display = "block";
            if (_superState.dekuEarthShatterCooldown > 0) {
                btn.textContent = "⏳ РАЗЛОМ (" + Math.ceil(_superState.dekuEarthShatterCooldown) + "с) · " + dekuRiftUses + "/" + DEKU_EARTH_SHATTER_MAX_USES;
                btn.style.background = "#555";
                btn.style.animation = "none";
            } else if (dekuRiftUses <= 0) {
                btn.textContent = "❌ РАЗЛОМ · 0/" + DEKU_EARTH_SHATTER_MAX_USES;
                btn.style.background = "#333";
                btn.style.animation = "none";
            } else {
                btn.textContent = "💥 РАЗЛОМ · " + dekuRiftUses + "/" + DEKU_EARTH_SHATTER_MAX_USES;
                btn.style.background = "linear-gradient(135deg, #ff8800, #ff4400)";
                btn.style.animation = "superPulse 2s infinite";
            }
            if (btn2) {
                var waystarDashUiLocked=mbIsWaystarPhase2DashLocked();
                btn2.disabled=waystarDashUiLocked || Number(_superState.dekuDashSmashCooldown) > 0 ||
                    !_superState.dekuDashSmashReady || dekuDashUses <= 0;
                if(waystarDashUiLocked){
                    btn2.textContent="⛔ РЫВОК ЗАПРЕЩЁН";
                    btn2.style.background="#555";
                    btn2.style.animation="none";
                }else if (_superState.dekuDashSmashCooldown > 0) {
                    btn2.textContent = "⏳ РЫВОК (" + Math.ceil(_superState.dekuDashSmashCooldown) + "с) · " + dekuDashUses + "/" + DEKU_DASH_SMASH_MAX_USES;
                    btn2.style.background = "#555";
                    btn2.style.animation = "none";
                } else if (dekuDashUses <= 0) {
                    btn2.textContent = "❌ РЫВОК · 0/" + DEKU_DASH_SMASH_MAX_USES;
                    btn2.style.background = "#333";
                    btn2.style.animation = "none";
                } else {
                    btn2.textContent = "💨 РЫВОК · " + dekuDashUses + "/" + DEKU_DASH_SMASH_MAX_USES;
                    btn2.style.background = "linear-gradient(135deg, #44ff44, #00ffff)";
                    btn2.style.animation = "superPulse 2s infinite";
                }
            }
        }
        return;
    }
    if (btn2) btn2.style.display = "none";
    if (btnDeact) btnDeact.style.display = "none";
    if (mainCard.name === "Всемогущий (прайм)" && _allmightHurricaneReady) {
        btn.style.display = "block";
        btn.disabled = _allmightHurricaneCooldown > 0;
        if (_allmightHurricaneCooldown > 0) {
            btn.textContent = "🌪️ УРАГАН (" + Math.ceil(_allmightHurricaneCooldown) + "с)";
            btn.style.background = "#555";
            btn.style.animation = "none";
        } else {
            btn.textContent = "🌪️ УРАГАН";
            btn.style.background = "linear-gradient(135deg, #00ffff, #0088ff)";
            btn.style.animation = "superPulse 2s infinite";
        }
        return;
    }
    if (!superAbilities[mainCard.name]) { btn.style.display = "none"; return; }
    var ab = superAbilities[mainCard.name];
    if (ab.cooldown === 0 && !ab.toggleable) { btn.style.display = "none"; return; }
    btn.style.display = "block";
    var cd = _superCooldowns[mainCard.name];
    if (_activeSuperName === mainCard.name) {
        btn.textContent = "⏹ " + ab.name + " (АКТИВЕН)";
        btn.style.background = "#ff4444";
        btn.style.animation = "none";
    } else if (cd && !cd.ready) {
        var sec = Math.ceil(cd.remaining / 1000);
        btn.textContent = "⏳ " + ab.name + " (" + sec + "с)";
        btn.style.background = "#555";
        btn.style.animation = "none";
    } else {
        btn.textContent = "⚡ " + ab.name;
        btn.style.background = "linear-gradient(135deg, #f5af19, #f12711)";
        btn.style.animation = "superPulse 2s infinite";
    }
}

function resetAllSupers() {
    _superState.johnnyTuskProjectile = null;
    _superState.johnnyTuskMark = null;
    _superState.johnnyTuskAim = null;
    _superState.johnnyTuskCooldownUntil = 0;
    // Clear the DOM sprite immediately: death can defer stopArena for a cinematic.
    mbJohnnyTuskEscapeHideExternalPlayer();
    _superState.johnnyTuskEscape = null;
    _superState.johnnyTuskEscapeCooldownUntil = 0;
    if (typeof window.gojoReset === "function") window.gojoReset();
    var ctxB = getBossContext();
    deactivateGurrenForm(ctxB, true);
    if (_activeSuperName && superAbilities[_activeSuperName] && superAbilities[_activeSuperName].onDeactivate) {
        superAbilities[_activeSuperName].onDeactivate();
    }
    _activeSuperName = null;

    if (ctxB) {
        if (_superState.nikaActive) {
            ctxB.setHeartHitbox(_superState.nikaHitboxOriginal);
            ctxB.setHeartSize(_superState.nikaSizeOriginal);
        }
        if (_superState.antispiralActive) {
            ctxB.setHeartHitbox(_superState.antispiralOrigHitbox);
            ctxB.setHeartSize(_superState.antispiralOrigSize);
        }
        if (_superState.antispiralActive && _superState.antispiralOrigSpeed) {
            ctxB.setHeartSpeed(_superState.antispiralOrigSpeed);
        }
    }

    _superState.dekusActive = false;
    _superState.dekusDmgMult = 1;
    _superState.dekusParticles = false;
    _superState.dekuEarthShatterReady = false;
    _superState.dekuDashSmashReady = false;
    _superState.dekuEarthShatterCooldown = 0;
    _superState.dekuDashSmashCooldown = 0;
    _superState.dekuSmashActive = false;
    _superState.dekuFists = [];
    _superState.dekuSmashBlackoutTimer = 0;
    _superState.dekuSmashSequenceTimer = 0;
    if (typeof restoreArenaTimer === 'function') restoreArenaTimer();
    _superState.borosHeal = null;
    _superState.borosParticles = false;
    _superState.usoppInvuln = false;
    _superState.usoppStunTimer = 0;
    _superState.nikaActive = false;
    _superState.nikaDmgMult = 1;
    _superState.positionHistory = [];
    _superState.garouMarker = null;
    _superState.garouInvulnTimer = 0;
    _superState.garouTimeStop = false;
    _superState.garpChargeTimer = 0;
    _superState.garpImpactActive = false;
    _superState.garpHakiActive = false;
    _superState.garpHakiTimer = 0;
    _superState.antispiralActive = false;
    _superState.antispiralShrinkAttacks = false;
    _superState.antispiralFrozen = false;
    _superState.imAuraActive = false;
    _superState.imSpeedPenalty = false;
    _superState.kaidoDrinking = false;
    _superState.kaidoBuffActive = false;
    _superState.kaidoDmgReduction = false;
    _superState.kaidoDmgBonus = 1;
    _superState.kaidoSpeedBonus = 1;
    _superState.invertControls = false;
    _superState.kaidoScream = false;
    _superState.allmightDmgMult = 1;
    _superState.allmightBuffTimer = 0;
    _superState.allmightShockwave = 0;
    _superState.allmightDebuffActive = false;
    _superState.allmightDebuffTimer = 0;
    _superState.allmightDebuffDmgMult = 1;
    _superState.allmightHurricane = false;
    _superState.allmightHurricaneTimer = 0;
    _superState.allmightHurricaneAngle = 0;
    _superState.markBuffActive = false;
    _superState.markBuffTimer = 0;
    _superState.markWingsActive = false;
    _superState.markWingAnimTime = 0;
    _superState.markDmgReduction = 1;
    _superState.markDmgBonus = 1;
    _superState.markSpeedBonus = 1;
    _superState.dandyLightnings = false;
    _superState.dandyInvuln = false;
    _superState.dandyDmgBuff = null;
    _superState.dandyShield = null;
    _superState.dandyVulnerable = null;
    _superState.dandyDoubleTargets = false;
    _superState.dandyRoulette = null;
    _superState.dandyDarkness = 0;
    _superState.dandyAura = 0;
    _superState.dandyLava = 0;
    _superState.dandyAutoRevive = false;
    _superState.fists = [];
    _superState.rings = [];
    _superState.realityCracks = [];
    _superState.earthCracks = [];
    _superState.dekuExplosions = [];
    _superState.dekuDash = null;
    _superState.comicTexts = [];
    _superState.screenShakeAmount = 0;
    _superState.screenFlashWhite = 0;
    _allmightHurricaneReady = false;
    _allmightHurricaneCooldown = 0;
    // ★ БЕЛОУС ★
    _superState.whitebeardCharging = false;
    _superState.whitebeardChargeTimer = 0;
    _superState.whitebeardTimeStop = false;
    _superState.whitebeardTsunami = false;
    _superState.whitebeardTsunamiY = 0;
    _superState.whitebeardTsunamiTimer = 0;
    clearWhitebeardSkillState();
    var btnDeact = document.getElementById("superBtnDeactivate");
    if (btnDeact) btnDeact.style.display = "none";
    resetAllCooldowns();
}

function initSuperState() {
    if (typeof window.MBResetKarsAdaptation === "function") window.MBResetKarsAdaptation();
    var ctxB = getBossContext();
    var savedHeartSpeed = ctxB ? ctxB.getHeartSpeed() : 1.2;
    console.log("[SUPER] initSuperState: сохраняем heartSpeed = " + savedHeartSpeed.toFixed(2));

    _activeSuperName = null;
    resetAllSupers();

    if (ctxB) ctxB.setHeartSpeed(savedHeartSpeed);
    if (typeof window !== 'undefined') window._currentHeartSpeed = savedHeartSpeed;
    console.log("[SUPER] initSuperState: восстановили heartSpeed = " + savedHeartSpeed.toFixed(2));

    _superState.markResurrectCharges = 2;
    _superState.dioEnergy = 0;
    _superState.dioEnergyLastBossHp = null;
    _superState.dioEnergyBossType = null;
    _superState.dioTimeStop = 0;
    _superState.dioTeleportStop = 0;
    _superState.dioAggroTimer = 0;
    _superState.dioHistory = [];
    _superState.dioSkillCooldowns = { timeStop: 0, heal: 0, teleport: 0, aggro: 0, muda: 0 };
    _superState.dioKnives=[];_superState.dioPendingBossDamage=[];_superState.dioMudaActive=false;_superState.dioMudaMode=null;
    _superState.dioMudaStartedAt=0;_superState.dioMudaTargetType=null;_superState.dioMudaTargetId=null;_superState.dioMudaHitIndex=0;_superState.dioMudaTotalDamage=0;
    _superState.dioMudaStandX=null;_superState.dioMudaStandY=null;_superState.dioMudaLastHitAt=0;_superState.dioStandAttackUntil=0;
    _superLastTick = performance.now();
    updateSuperButton();
}


/* ============================================================
   SECRET HEART TEXTURES
   Только визуальный слой. НИКОГДА не меняет hitbox/physics.
   ============================================================ */
function getSecretHeartMainCardName() {
    try {
        if (typeof window !== "undefined" && window.rwbActive && typeof getRWBMainCard === "function") {
            var rwbCard = getRWBMainCard();
            if (rwbCard && rwbCard.name) return rwbCard.name;
        }
    } catch (e) {}
    try {
        if (typeof getMainCard === "function") {
            var c = getMainCard();
            if (c && c.name) return c.name;
        }
    } catch (e) {}
    try {
        if (typeof getRWBMainCard === "function") {
            var c2 = getRWBMainCard();
            if (c2 && c2.name) return c2.name;
        }
    } catch (e) {}
    return "";
}
window.getSecretHeartMainCardName = getSecretHeartMainCardName;

// Shared Mark revive entry point. Each fight calls it from its own defeat handler.
window.MBTryMarkResurrection = function(maxHp) {
    try {
        if (typeof window === "undefined" || window.__mbBossTestMode) return 0;
        if (typeof _superState === "undefined" || Number(_superState.markResurrectCharges) <= 0) return 0;

        var activeBoss = typeof isUniqueBossActive === "function" ? isUniqueBossActive() : null;
        var selectedCard = null;
        if (activeBoss === "rwb" && typeof getRWBMainCard === "function") {
            try { selectedCard = getRWBMainCard(); } catch (e) {}
        }
        if (!selectedCard && typeof getMainCard === "function") {
            try { selectedCard = getMainCard(); } catch (e) {}
        }
        if (!selectedCard && getSecretHeartMainCardName() === "Император Марк") {
            selectedCard = { name: "Император Марк" };
        }
        if (!selectedCard || selectedCard.name !== "Император Марк") return 0;

        var hpMax = Number(maxHp);
        if (!Number.isFinite(hpMax) || hpMax <= 0) hpMax = 200;
        var restoredHp = Math.max(1, Math.ceil(hpMax * 0.25));
        _superState.markResurrectCharges = Math.max(0, Math.floor(Number(_superState.markResurrectCharges) - 1));

        var bossContext = typeof getBossContext === "function" ? getBossContext() : null;
        if (!_superState.markBuffActive && bossContext &&
            typeof bossContext.getHeartSpeed === "function" &&
            typeof bossContext.setHeartSpeed === "function") {
            var speedBefore = Number(bossContext.getHeartSpeed()) || 0;
            if (speedBefore > 0) bossContext.setHeartSpeed(speedBefore * 2);
        }

        _superState.markBuffActive = true;
        _superState.markBuffTimer = 5;
        _superState.markDmgReduction = 3;
        _superState.markDmgBonus = 1.5;
        _superState.markSpeedBonus = 2;
        _superState.markWingsActive = true;
        _superState.markWingAnimTime = 0;
        _superState.screenFlashWhite = Math.max(Number(_superState.screenFlashWhite) || 0, 30);

        if (bossContext && typeof bossContext.addFlashWhite === "function") {
            try { bossContext.addFlashWhite(30); } catch (e) {}
        }
        if (bossContext && typeof bossContext.spawnFloatingText === "function") {
            var hx = typeof bossContext.getHeartX === "function" ? bossContext.getHeartX() : 200;
            var hy = typeof bossContext.getHeartY === "function" ? bossContext.getHeartY() : 400;
            bossContext.spawnFloatingText(hx, hy - 28,
                "МАРК: ВОСКРЕШЕНИЕ! (" + _superState.markResurrectCharges + ")", "#ffd966");
        } else if (typeof spawnFloatingText === "function" && typeof heart !== "undefined" && heart) {
            spawnFloatingText(heart.x, heart.y - 28,
                "МАРК: ВОСКРЕШЕНИЕ! (" + _superState.markResurrectCharges + ")", "#ffd966");
        }
        console.log("[MARK] Revived in " + (activeBoss || "arena") + "; HP=" + restoredHp);
        return restoredHp;
    } catch (e) {
        console.warn("[MARK] Resurrection failed safely:", e);
        return 0;
    }
};

// Symmetrical feathered wings, active only during the five-second revive buff.
window.drawMarkWingsOverlay = function(targetCtx, size) {
    try {
        if (!targetCtx || typeof _superState === "undefined" ||
            !_superState.markBuffActive || !_superState.markWingsActive) return false;
        var s = Math.max(5, Number(size) || 12);
        var now = typeof performance !== "undefined" ? performance.now() : Date.now();
        var flap = Math.sin(now / 115) * 0.075;
        targetCtx.save();
        function drawWing(side) {
            targetCtx.save();
            targetCtx.translate(side * s * 0.48, -s * 0.08);
            targetCtx.scale(side, 1);
            targetCtx.rotate(flap);
            var wingGrad = targetCtx.createLinearGradient(0, -s * 0.78, s * 1.35, s * 0.48);
            wingGrad.addColorStop(0, "#fffef4");
            wingGrad.addColorStop(0.52, "#ffe7a0");
            wingGrad.addColorStop(1, "#c98b34");
            targetCtx.fillStyle = wingGrad;
            targetCtx.strokeStyle = "#fff5d2";
            targetCtx.lineWidth = Math.max(0.65, s * 0.07);
            targetCtx.shadowColor = "#ffd66b";
            targetCtx.shadowBlur = Math.max(2, s * 0.28);
            targetCtx.beginPath();
            targetCtx.moveTo(0, s * 0.12);
            targetCtx.bezierCurveTo(s * 0.18, -s * 0.36, s * 0.78, -s * 0.95, s * 1.48, -s * 0.78);
            targetCtx.bezierCurveTo(s * 1.44, -s * 0.37, s * 1.16, s * 0.04, s * 0.83, s * 0.34);
            targetCtx.bezierCurveTo(s * 0.48, s * 0.56, s * 0.14, s * 0.36, 0, s * 0.12);
            targetCtx.closePath();
            targetCtx.fill();
            targetCtx.shadowBlur = 0;
            targetCtx.stroke();
            targetCtx.strokeStyle = "rgba(153,101,35,.82)";
            targetCtx.lineWidth = Math.max(0.5, s * 0.04);
            for (var f = 0; f < 4; f++) {
                var t = f / 3;
                targetCtx.beginPath();
                targetCtx.moveTo(s * (0.12 + t * 0.12), s * (0.12 + t * 0.025));
                targetCtx.quadraticCurveTo(s * (0.55 + t * 0.12), -s * (0.25 + t * 0.09),
                    s * (1.17 + t * 0.06), -s * (0.61 - t * 0.06));
                targetCtx.stroke();
            }
            targetCtx.restore();
        }
        drawWing(-1);
        drawWing(1);
        targetCtx.restore();
        return true;
    } catch (e) { return false; }
};

// Mark's heart is a dedicated pixel sprite, not a card/avatar portrait.
window.drawMarkPixelHeart = function(targetCtx, size) {
    if (!targetCtx) return false;
    var s = Math.max(5, Number(size) || 12);
    var pixels = [
        "..DDD...DDD..",
        ".DRRRD.DRRRD.",
        "DRRRRRDRRRRRD",
        "RRRRRRRRRRRRR",
        "RRRBBBGGBBRRR",
        ".RRBBBGBBRRR.",
        "..RRRGGGRRR..",
        "...RRRGGRR...",
        "....RRRRR....",
        ".....RRR.....",
        "......R......"
    ];
    var cell = (s * 2.05) / 13;
    var left = -cell * 6.5;
    var top = -cell * 5.5;
    var palette = {
        "D": "#671a2c", "R": "#d92e42", "r": "#ff6977",
        "B": "#2859a8", "b": "#173b78", "G": "#ffd66a", "W": "#fff4d2"
    };
    targetCtx.save();
    targetCtx.shadowColor = "#e63248";
    targetCtx.shadowBlur = Math.max(1, s * 0.42);
    for (var y = 0; y < pixels.length; y++) {
        for (var x = 0; x < 13; x++) {
            var ch = pixels[y].charAt(x);
            if (!ch || ch === ".") continue;
            targetCtx.fillStyle = palette[ch] || "#d92e42";
            targetCtx.fillRect(left + x * cell, top + y * cell, cell + 0.12, cell + 0.12);
        }
    }
    targetCtx.shadowBlur = 0;
    targetCtx.fillStyle = "#fff0b0";
    targetCtx.fillRect(-cell * 0.5, -cell * 2.3, cell, cell * 1.2);
    targetCtx.fillStyle = "#ffd66a";
    targetCtx.fillRect(-cell * 1.5, -cell * 1.1, cell, cell * 1.1);
    targetCtx.fillRect(cell * 0.5, -cell * 1.1, cell, cell * 1.1);
    targetCtx.fillStyle = "rgba(255,255,255,.75)";
    targetCtx.fillRect(-cell * 4.2, -cell * 3.1, cell * 1.3, cell * 1.3);
    targetCtx.restore();
    return true;
};

// DOM-слой для главной карты «Антиспиральщик».
// HTMLImageElement сохраняет штатное воспроизведение GIF, в отличие от копирования
// анимированного GIF в canvas, где в некоторых браузерах остаётся только первый кадр.
var mbAntiSpiralHeartOverlay = null;
var mbAntiSpiralHeartOverlayLastSeenAt = 0;
var mbAntiSpiralHeartOverlayHideTimer = null;
function drawAntiSpiralMainHeartGif(targetCtx, size, options) {
    if (!targetCtx || !targetCtx.canvas || typeof document === "undefined" ||
        !document.body || typeof targetCtx.getTransform !== "function") return false;
    try {
        var canvas = targetCtx.canvas;
        if (typeof canvas.getBoundingClientRect !== "function" || !canvas.width || !canvas.height) return false;

        if (!mbAntiSpiralHeartOverlay) {
            var overlay = document.createElement("img");
            overlay.src = "Model/20261219_175325.gif";
            overlay.alt = "";
            overlay.setAttribute("aria-hidden", "true");
            overlay.draggable = false;
            overlay.style.position = "fixed";
            overlay.style.zIndex = "2147483000";
            overlay.style.pointerEvents = "none";
            overlay.style.transform = "translate(-50%, -50%)";
            overlay.style.objectFit = "contain";
            overlay.style.display = "none";
            overlay.style.margin = "0";
            overlay.style.padding = "0";
            overlay.style.border = "0";
            overlay.style.filter = "none";
            overlay.style.boxShadow = "none";
            document.body.appendChild(overlay);
            mbAntiSpiralHeartOverlay = overlay;
        }

        var image = mbAntiSpiralHeartOverlay;
        if (!image.complete || !image.naturalWidth || !image.naturalHeight) {
            image.style.display = "none";
            return false;
        }

        var matrix = targetCtx.getTransform();
        var rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return false;

        var heartSize = Math.max(4, Number(size) || 11);
        var maxSide = heartSize * 2.0;
        var canvasScaleX = rect.width / canvas.width;
        var canvasScaleY = rect.height / canvas.height;
        var transformScaleX = Math.hypot(matrix.a, matrix.b) || 1;
        var transformScaleY = Math.hypot(matrix.c, matrix.d) || 1;

        image.style.left = (rect.left + matrix.e * canvasScaleX) + "px";
        image.style.top = (rect.top + matrix.f * canvasScaleY) + "px";
        // Наследуем обычный наклон сердца при движении игрока.
        var heartAngle = Math.atan2(matrix.b, matrix.a);
        var movementAngle = Number(options && options.movementRotation) || 0;
        image.style.transform = "translate(-50%, -50%) rotate(" + (heartAngle + movementAngle) + "rad)";
        image.style.width = (maxSide * transformScaleX * canvasScaleX) + "px";
        image.style.height = (maxSide * transformScaleY * canvasScaleY) + "px";
        image.style.display = "block";

        // Не переключаем display:none на каждом кадре: это может сбрасывать GIF на первый кадр.
        mbAntiSpiralHeartOverlayLastSeenAt = Date.now();
        if (mbAntiSpiralHeartOverlayHideTimer === null) {
            var hideWhenHeartStops = function() {
                if (!mbAntiSpiralHeartOverlay) {
                    mbAntiSpiralHeartOverlayHideTimer = null;
                    return;
                }
                if (Date.now() - mbAntiSpiralHeartOverlayLastSeenAt >= 140) {
                    mbAntiSpiralHeartOverlay.style.display = "none";
                    mbAntiSpiralHeartOverlayHideTimer = null;
                    return;
                }
                mbAntiSpiralHeartOverlayHideTimer = window.setTimeout(hideWhenHeartStops, 100);
            };
            mbAntiSpiralHeartOverlayHideTimer = window.setTimeout(hideWhenHeartStops, 140);
        }
        return true;
    } catch (e) {
        if (mbAntiSpiralHeartOverlay) mbAntiSpiralHeartOverlay.style.display = "none";
        return false;
    }
}

// Кэш двух состояний сердца Такабы. Изображения рисуются в canvas без дополнительных эффектов.
var mbTakabaHeartNormalImage = null;
var mbTakabaHeartDamagedImage = null;
function drawTakabaHeartImage(targetCtx, size, damaged) {
    if (!targetCtx || typeof Image === "undefined") return false;
    try {
        var image = damaged ? mbTakabaHeartDamagedImage : mbTakabaHeartNormalImage;
        if (!image) {
            image = new Image();
            image.src = damaged
                ? "Model/Без названия14_20261219182807.png"
                : "Model/Без названия14_20261219182414.png";
            if (damaged) mbTakabaHeartDamagedImage = image;
            else mbTakabaHeartNormalImage = image;
        }
        if (!image.complete || !image.naturalWidth || !image.naturalHeight) return false;
        var imageSide = Math.max(9, Math.max(4, Number(size) || 11) * 2.35);
        targetCtx.save();
        try {
            targetCtx.shadowBlur = 0;
            targetCtx.drawImage(image, -imageSide / 2, -imageSide / 2, imageSide, imageSide);
        } finally {
            targetCtx.restore();
        }
        return true;
    } catch (e) {
        return false;
    }
}

var mbGodUsoppHeartImage = null;
function drawGodUsoppHeartImage(targetCtx, size) {
    if (!targetCtx || typeof Image === "undefined") return false;
    try {
        if (!mbGodUsoppHeartImage) {
            mbGodUsoppHeartImage = new Image();
            mbGodUsoppHeartImage.src = "Model/Без названия16_20261219200331.png";
        }
        var image = mbGodUsoppHeartImage;
        if (!image.complete || !image.naturalWidth || !image.naturalHeight) return false;
        var imageSide = Math.max(9, Math.max(4, Number(size) || 11) * 2.35);
        targetCtx.save();
        try {
            targetCtx.shadowBlur = 0;
            targetCtx.drawImage(image, -imageSide / 2, -imageSide / 2, imageSide, imageSide);
        } finally {
            targetCtx.restore();
        }
        return true;
    } catch (e) {
        return false;
    }
}

// Деку 100% использует отдельный PNG-спрайт сердца, как и Бог Усопп.
var mbDeku100HeartImage = null;
function drawDeku100HeartImage(targetCtx, size) {
    if (!targetCtx || typeof Image === "undefined") return false;
    try {
        if (!mbDeku100HeartImage) {
            mbDeku100HeartImage = new Image();
            mbDeku100HeartImage.src = "Model/Без названия19_20261221011537.png";
        }
        var image = mbDeku100HeartImage;
        if (!image.complete || !image.naturalWidth || !image.naturalHeight) return false;
        var imageSide = Math.max(9, Math.max(4, Number(size) || 11) * 2.35);
        targetCtx.save();
        try {
            targetCtx.shadowBlur = 0;
            targetCtx.drawImage(image, -imageSide / 2, -imageSide / 2, imageSide, imageSide);
        } finally {
            targetCtx.restore();
        }
        return true;
    } catch (e) {
        return false;
    }
}

// Джонни использует отдельную PNG-модель; направление меняется по той же схеме, что у Деку.
var mbJohnnyGroundHeartImage = null;
function drawJohnnyGroundHeartImage(targetCtx, size) {
    if (!targetCtx || typeof Image === "undefined") return false;
    try {
        if (!mbJohnnyGroundHeartImage) {
            mbJohnnyGroundHeartImage = new Image();
            mbJohnnyGroundHeartImage.src = "Model/Без названия27_20261230201734.png";
        }
        var image = mbJohnnyGroundHeartImage;
        if (!image.complete || !image.naturalWidth || !image.naturalHeight) return false;
        var imageHeight = Math.max(9, Math.max(4, Number(size) || 11) * 2.35);
        var imageWidth = imageHeight * (image.naturalWidth / image.naturalHeight);
        targetCtx.save();
        try {
            targetCtx.shadowBlur = 0;
            targetCtx.drawImage(image, -imageWidth / 2, -imageHeight / 2, imageWidth, imageHeight);
        } finally {
            targetCtx.restore();
        }
        return true;
    } catch (e) {
        return false;
    }
}

var mbJohnnyHorseHeartImage = null;
function drawJohnnyHorseHeartImage(targetCtx, size, motionOptions) {
    if (!targetCtx || typeof Image === "undefined") return false;
    try {
        if (!mbJohnnyHorseHeartImage) {
            mbJohnnyHorseHeartImage = new Image();
            mbJohnnyHorseHeartImage.src = "Model/Без названия28_20261231152155.png";
        }
        var image = mbJohnnyHorseHeartImage;
        if (!image.complete || !image.naturalWidth || !image.naturalHeight) return false;
        // Модель лошади ровно в 2 раза больше обычной модели сердца.
        var imageHeight = Math.max(9, Math.max(4, Number(size) || 11) * 2.35 * 2.0);
        var imageWidth = imageHeight * (image.naturalWidth / image.naturalHeight);
        var moving = !!(motionOptions && motionOptions.moving);
        var clock = typeof performance !== "undefined" && performance.now ? performance.now() : Date.now();
        var gaitPhase = clock / 155;
        var lift = moving ? Math.max(2, Math.max(4, Number(size) || 11) * 0.42) *
            (0.5 - 0.5 * Math.cos(gaitPhase * 2)) : 0;
        var tilt = moving ? Math.sin(gaitPhase) * 0.055 : 0;
        targetCtx.save();
        try {
            targetCtx.translate(0, -lift);
            targetCtx.rotate(tilt);
            if (moving) {
                var stretch = 1 + Math.max(0, Math.sin(gaitPhase * 2)) * 0.018;
                targetCtx.scale(1 / stretch, stretch);
            }
            targetCtx.shadowBlur = 0;
            targetCtx.imageSmoothingEnabled = true;
            if ("imageSmoothingQuality" in targetCtx) targetCtx.imageSmoothingQuality = "high";
            targetCtx.drawImage(image, -imageWidth / 2, -imageHeight / 2, imageWidth, imageHeight);
        } finally {
            targetCtx.restore();
        }
        return true;
    } catch (e) {
        return false;
    }
}

function isJohnnyHorseHeartCardName(name) {
    return String(name || "") === "Джонни Джостар (Tusk Act 4)";
}

// Общая анимация движения для пользовательских PNG/GIF-моделей в разных аренах.
// Каждая canvas-арена хранит собственную последнюю позицию игрока.
var mbSecretHeartMotionByCanvas = typeof WeakMap !== "undefined" ? new WeakMap() : null;
function mbGetSecretHeartMotion(targetCtx, x, y) {
    var fallback = { moving: false, movementRotation: 0, facingRight: false };
    try {
        if (!targetCtx || !targetCtx.canvas || !mbSecretHeartMotionByCanvas) return fallback;
        var px = Number(x), py = Number(y);
        // В большинстве уникальных арен сердце уже перенесено в локальную точку (0, 0).
        // Тогда реальная позиция берётся из матрицы canvas. Роджер/Белоус передают x/y напрямую.
        if (!(Math.abs(px) > 1 || Math.abs(py) > 1) && typeof targetCtx.getTransform === "function") {
            var matrix = targetCtx.getTransform();
            px = Number(matrix.e) || 0;
            py = Number(matrix.f) || 0;
        }
        if (!Number.isFinite(px) || !Number.isFinite(py)) return fallback;

        var canvas = targetCtx.canvas;
        var state = mbSecretHeartMotionByCanvas.get(canvas);
        if (!state) {
            state = { x: px, y: py, facingRight: false };
            mbSecretHeartMotionByCanvas.set(canvas, state);
            return fallback;
        }
        var dx = px - state.x;
        var dy = py - state.y;
        var distance = Math.hypot(dx, dy);
        state.x = px;
        state.y = py;

        // Сохраняем взгляд при движении по вертикали и после полной остановки.
        if (dx > 0.2) state.facingRight = true;
        else if (dx < -0.2) state.facingRight = false;

        var moving = distance > 0.35 && distance < 100;
        var movementRotation = 0;
        if (moving) {
            movementRotation = Math.max(-0.2, Math.min(0.2,
                (dx / distance) * 0.18 - (dy / distance) * 0.07));
        }
        return {
            moving: moving,
            movementRotation: movementRotation,
            facingRight: !!state.facingRight
        };
    } catch (e) {
        return fallback;
    }
}

function drawSecretHeartTexture(targetCtx, x, y, size, cardName, options) {
    if (!targetCtx) return false;
    var detectedMotion = mbGetSecretHeartMotion(targetCtx, x, y);
    options = Object.assign({}, options || {});
    if (typeof options.moving !== "boolean") options.moving = detectedMotion.moving;
    if (typeof options.movementRotation !== "number") options.movementRotation = detectedMotion.movementRotation;
    if (typeof options.facingRight !== "boolean") options.facingRight = detectedMotion.facingRight;
    // Подменяем любой общий рендер обычного сердца на модель Лаганна во второй форме.
    var gurrenForm2Active = typeof _superState !== "undefined" &&
        _superState && _superState.gurrenTransformed === true &&
        Number(_superState.gurrenActiveLevel) === 2;
    if (gurrenForm2Active && typeof window !== "undefined" &&
        typeof window.MBDrawGurrenForm2Model === "function") {
        var gurrenScale = typeof window.MBGurrenGetTransformScale === "function"
            ? window.MBGurrenGetTransformScale() : 2.5;
        var gurrenBaseSize = Number(_superState.gurrenOriginalSize);
        if (!Number.isFinite(gurrenBaseSize) || gurrenBaseSize <= 0) gurrenBaseSize = Math.max(8, Number(size) || 14);
        var modelDrawn=window.MBDrawGurrenForm2Model(
            targetCtx, x, y, gurrenBaseSize, gurrenScale,
            options && Number(options.rotation) || 0
        );
        if(!modelDrawn && typeof window.MBDrawGurrenLagannMech==="function")
            window.MBDrawGurrenLagannMech(targetCtx,x,y,true);
        return true;
    }
    var n = cardName || getSecretHeartMainCardName();
    var known = {
        "Такаба":1, "Луффи: Ника, Бог Солнца":1, "Космический Гароу":1,
        "Сайтама":1, "Борос":1, "Бог Усопп":1, "Зено":1, "Анти-спираль":1, "Антиспиральщик":1,
        "Молодой Гарп":1, "Им (Правитель)":1, "Космический Дэнди":1, "Кайдо":1,
        "Император Марк":1, "Деку (100%)":1, "Всемогущий (прайм)":1, "Белоус":1, "ДИО Over Heaven":1, "ДИО (кастрированный)":1,
        "Джонни Джостар (Tusk Act 4)":1
    };
    if (!known[n]) return false;

    var ctx0 = targetCtx;
    var s = Math.max(4, Number(size) || 11);
    var now = (typeof performance !== "undefined" ? performance.now() : Date.now());
    var isAntiSpiralHeart = n === "Анти-спираль" || n === "Антиспиральщик";
    var pulse = isAntiSpiralHeart ? 1 : 1 + Math.sin(now / 140) * 0.035;
    var rot = options && options.rotation ? options.rotation : 0;

    function heartPath(ctx, h) {
        ctx.beginPath();
        ctx.moveTo(0, h * 0.72);
        ctx.bezierCurveTo(-h * 1.35, -h * 0.15, -h * 0.72, -h * 1.08, 0, -h * 0.30);
        ctx.bezierCurveTo(h * 0.72, -h * 1.08, h * 1.35, -h * 0.15, 0, h * 0.72);
        ctx.closePath();
    }
    function fillHeart(ctx, h, fill, stroke, line, shadow) {
        ctx.fillStyle = fill;
        if (shadow) { ctx.shadowColor = shadow; ctx.shadowBlur = h * 1.2; }
        heartPath(ctx, h); ctx.fill();
        ctx.shadowBlur = 0;
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = line || 1.2; heartPath(ctx, h); ctx.stroke(); }
    }
    function dot(ctx, px, py, r, color) {
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    }

    // Небольшая походка для PNG-персонажей: шаг, вертикальный отскок и наклон корпуса.
    function withSpriteMotion(mirrorX, drawFn) {
        var moving = !!(options && options.moving);
        var movementRotation = Number(options && options.movementRotation) || 0;
        var phase = now / 105;
        var stride = Math.sin(phase);
        var bob = moving
            ? (0.5 + 0.5 * Math.sin(phase * 2)) * s * 0.10
            : Math.sin(now / 420) * s * 0.025;
        var lean = moving
            ? Math.max(-0.18, Math.min(0.18, movementRotation * 0.24))
            : Math.sin(now / 680) * 0.025;
        var scaleX = moving ? 1 + stride * 0.022 : 1 + Math.sin(now / 620) * 0.008;
        var scaleY = moving ? 1 - stride * 0.028 : 1 - Math.sin(now / 620) * 0.008;
        ctx0.save();
        try {
            ctx0.translate(0, -bob);
            ctx0.rotate(lean);
            if (mirrorX) ctx0.scale(-1, 1);
            ctx0.scale(scaleX, scaleY);
            drawFn();
        } finally {
            ctx0.restore();
        }
    }

    ctx0.save();
    ctx0.translate(x, y);
    ctx0.rotate(rot);
    ctx0.scale(pulse, pulse);

    /* Общая аура — небольшая и не влияет на физический размер. */
    ctx0.shadowBlur = 0;

    if (n === "Такаба") {
        withSpriteMotion(false, function () {
            if (!drawTakabaHeartImage(ctx0, s, !!(options && options.damaged))) {
                /* Векторный вариант остаётся только на время загрузки PNG. */
                fillHeart(ctx0, s, "#f5d928", "#e53935", 2.2, "#ff3333");
                ctx0.save();
                ctx0.beginPath(); heartPath(ctx0, s); ctx0.clip();
                ctx0.fillStyle = "#287bd6"; ctx0.fillRect(-s * 1.5, -s * 1.5, s * 0.95, s * 3);
                ctx0.restore();
                ctx0.strokeStyle = "#e53935"; ctx0.lineWidth = Math.max(1.8, s * 0.18); heartPath(ctx0, s); ctx0.stroke();
                dot(ctx0, -s * 0.22, -s * 0.15, s * 0.11, "#ffffff");
                dot(ctx0, s * 0.22, -s * 0.15, s * 0.11, "#ffffff");
                ctx0.strokeStyle = "#e53935"; ctx0.lineWidth = 1.2;
                ctx0.beginPath(); ctx0.arc(0, s * 0.02, s * 0.24, 0, Math.PI); ctx0.stroke();
            }
        });
    } else if (n === "Луффи: Ника, Бог Солнца") {
        /* Ника: белый костюм + соломенная шляпа сверху. */
        fillHeart(ctx0, s, "#fffdf2", "#f0f0e0", 1.8, "#ffffff");
        ctx0.save();
        ctx0.fillStyle="#c99235"; ctx0.strokeStyle="#7d541d"; ctx0.lineWidth=Math.max(1,s*.10);
        ctx0.beginPath(); ctx0.ellipse(0,-s*.83,s*.72,s*.18,0,0,Math.PI*2); ctx0.fill(); ctx0.stroke();
        ctx0.fillStyle="#e43d32"; ctx0.fillRect(-s*.53,-s*.87,s*1.06,s*.10);
        ctx0.beginPath(); ctx0.ellipse(0,-s*.88,s*1.02,s*.20,0,0,Math.PI*2); ctx0.fill();
        ctx0.strokeStyle="#ffffff"; ctx0.lineWidth=s*.09;
        ctx0.beginPath(); ctx0.arc(0,s*.12,s*.30,0,Math.PI); ctx0.stroke();
        ctx0.restore();
    } else if (n === "Космический Гароу") {
        fillHeart(ctx0, s, "#171329", "#8f52ff", 1.6, "#9c4dff");
        ctx0.save(); ctx0.beginPath(); heartPath(ctx0,s); ctx0.clip();
        for (var g=0;g<13;g++) {
            var gx=Math.sin(g*91.7)*s*.85, gy=Math.cos(g*47.3)*s*.8;
            dot(ctx0,gx,gy,(g%3===0?1.2:.7),g%2?"#6fe7ff":"#ffffff");
        }
        ctx0.restore();
        ctx0.strokeStyle="#d88cff"; ctx0.lineWidth=1.1; ctx0.beginPath(); ctx0.arc(0,0,s*.58,0.2,Math.PI*1.55); ctx0.stroke();
    } else if (n === "Сайтама") {
        /* Сайтама: круглая лысая голова, жёлтый костюм и белый плащ.
           Плащ логично находится ЗА телом, а не выглядит второй головой. */
        ctx0.save();
        ctx0.fillStyle="#f8f8f8"; ctx0.strokeStyle="#cfcfcf"; ctx0.lineWidth=Math.max(1,s*.08);
        ctx0.beginPath();
        ctx0.moveTo(-s*.58,-s*.45);
        ctx0.quadraticCurveTo(-s*1.15,s*.05,-s*.78,s*.88);
        ctx0.quadraticCurveTo(-s*.38,s*1.15,0,s*1.04);
        ctx0.quadraticCurveTo(s*.38,s*1.15,s*.78,s*.88);
        ctx0.quadraticCurveTo(s*1.15,s*.05,s*.58,-s*.45);
        ctx0.closePath(); ctx0.fill(); ctx0.stroke();
        ctx0.restore();
        ctx0.save();
        ctx0.fillStyle="#f4c52b"; ctx0.strokeStyle="#d49e15"; ctx0.lineWidth=Math.max(1,s*.09);
        ctx0.beginPath(); ctx0.arc(0,-s*.02,s*.72,0,Math.PI*2); ctx0.fill(); ctx0.stroke();
        ctx0.fillStyle="#222";
        ctx0.fillRect(-s*.68,s*.42,s*1.36,s*.12);
        ctx0.fillStyle="#d9a51d"; ctx0.beginPath(); ctx0.arc(0,s*.48,s*.15,0,Math.PI*2); ctx0.fill();
        dot(ctx0,-s*.22,-s*.08,s*.045,"#222"); dot(ctx0,s*.22,-s*.08,s*.045,"#222");
        ctx0.restore();
    } else if (n === "Борос") {
        /* Борос: светлая/белая броня с характерными фиолетовыми прожилками. */
        fillHeart(ctx0,s,"#fbfbff","#8e63d8",1.8,"#c9a8ff");
        ctx0.save(); ctx0.beginPath(); heartPath(ctx0,s); ctx0.clip();
        ctx0.strokeStyle="#7040b8"; ctx0.lineWidth=Math.max(1.3,s*.105);
        ctx0.beginPath();
        ctx0.moveTo(-s*1.1,-s*.55); ctx0.quadraticCurveTo(-s*.45,-s*.05,0,-s*.42); ctx0.quadraticCurveTo(s*.45,-s*.05,s*1.1,-s*.55);
        ctx0.moveTo(-s*1.05,s*.42); ctx0.quadraticCurveTo(-s*.35,s*.02,0,s*.48); ctx0.quadraticCurveTo(s*.35,s*.02,s*1.05,s*.42);
        ctx0.stroke();
        ctx0.fillStyle="#a879e6"; ctx0.beginPath(); ctx0.arc(0,0,s*.18,0,Math.PI*2); ctx0.fill();
        ctx0.restore();
    } else if (n === "Бог Усопп") {
        // Исходная картинка смотрит влево. При движении вправо отражаем её,
        // при движении влево сохраняем оригинальное направление.
        withSpriteMotion(!!(options && options.facingRight), function () {
            if (!drawGodUsoppHeartImage(ctx0, s)) {
                /* Старый вариант остаётся запасным, пока PNG загружается. */
                fillHeart(ctx0,s,"#f28a25","#b94e15",1.8,"#ff9b38");
                ctx0.save(); ctx0.beginPath(); heartPath(ctx0,s); ctx0.clip();
                ctx0.fillStyle="#d96818"; ctx0.fillRect(-s*1.4,-s*.12,s*2.8,s*.18);
                ctx0.fillStyle="#f2bd91";
                ctx0.beginPath(); ctx0.arc(-s*.18,-s*.30,s*.30,0,Math.PI*2); ctx0.fill();
                ctx0.fillStyle="#f2bd91";
                ctx0.beginPath();
                ctx0.moveTo(-s*.02,-s*.30);
                ctx0.lineTo(s*.92,-s*.18);
                ctx0.lineTo(s*.18,-s*.02);
                ctx0.lineTo(-s*.02,-s*.30);
                ctx0.fill();
                ctx0.strokeStyle="#7b3e20"; ctx0.lineWidth=Math.max(1,s*.055);
                ctx0.stroke();
                ctx0.fillStyle="#5a2b1c";
                ctx0.beginPath(); ctx0.ellipse(-s*.38,-s*.62,s*.34,s*.16,0,0,Math.PI*2); ctx0.fill();
                ctx0.restore();
            }
        });
    } else if (n === "Молодой Гарп") {
        /* Молодой Гарп: белая форма + длинный сине-серый плащ + синие узоры. */
        ctx0.save();
        ctx0.fillStyle="#8faedb"; ctx0.strokeStyle="#456da8"; ctx0.lineWidth=Math.max(1,s*.07);
        ctx0.beginPath();
        ctx0.moveTo(-s*.58,-s*.60); ctx0.lineTo(-s*1.08,s*.92);
        ctx0.quadraticCurveTo(0,s*1.30,s*1.08,s*.92);
        ctx0.lineTo(s*.58,-s*.60); ctx0.closePath(); ctx0.fill(); ctx0.stroke();
        ctx0.restore();
        fillHeart(ctx0,s,"#fafafa","#456da8",1.8,"#91b7f0");
        ctx0.save(); ctx0.beginPath(); heartPath(ctx0,s); ctx0.clip();
        ctx0.strokeStyle="#24589e"; ctx0.lineWidth=Math.max(1,s*.075);
        ctx0.beginPath();
        ctx0.moveTo(-s*.8,-s*.35); ctx0.lineTo(s*.8,-s*.35);
        ctx0.moveTo(-s*.85,0); ctx0.lineTo(s*.85,0);
        ctx0.moveTo(-s*.7,s*.35); ctx0.lineTo(s*.7,s*.35);
        ctx0.stroke();
        ctx0.strokeStyle="#6d94cc"; ctx0.lineWidth=Math.max(1,s*.055);
        ctx0.beginPath(); ctx0.moveTo(-s*.5,-s*.62); ctx0.lineTo(0,-s*.08); ctx0.lineTo(s*.5,-s*.62); ctx0.stroke();
        ctx0.restore();
    } else if (n === "Космический Дэнди") {
        /* Космический Дэнди: минимум деталей — только фирменный огромный помпадур. */
        fillHeart(ctx0,s,"#e5a06c","#743b28",1.5,"#ff9b58");
        ctx0.save();
        ctx0.fillStyle="#df493d"; ctx0.strokeStyle="#7c211e"; ctx0.lineWidth=Math.max(1,s*.07);
        ctx0.beginPath();
        ctx0.moveTo(-s*.48,-s*.52);
        ctx0.bezierCurveTo(-s*.82,-s*1.28,-s*.18,-s*1.62,0,-s*.88);
        ctx0.bezierCurveTo(s*.22,-s*1.58,s*.82,-s*1.22,s*.48,-s*.50);
        ctx0.bezierCurveTo(s*.20,-s*.76,-s*.18,-s*.76,-s*.48,-s*.52);
        ctx0.closePath(); ctx0.fill(); ctx0.stroke();
        ctx0.restore();
        } else if (n === "Зено") {
        fillHeart(ctx0, s, "#7666e8", "#bfe9ff", 1.8, "#57dfff");
        ctx0.save(); ctx0.beginPath(); heartPath(ctx0,s); ctx0.clip();
        ctx0.fillStyle="#a9f1ff"; ctx0.globalAlpha=.35; ctx0.fillRect(-s*1.3,-s*1.3,s*.6,s*2.6); ctx0.globalAlpha=1; ctx0.restore();
        ctx0.strokeStyle="#dffaff"; ctx0.lineWidth=1; heartPath(ctx0,s); ctx0.stroke();
    } else if (n === "Анти-спираль" || n === "Антиспиральщик") {
        // Пока GIF загружается, используем прежний вариант сердца без визуального скачка.
        if (!drawAntiSpiralMainHeartGif(ctx0, s, options)) {
            fillHeart(ctx0, s, "#09090f", "#ff4fc8", 2, null);
            ctx0.strokeStyle="#7d36ff"; ctx0.lineWidth=Math.max(1,s*.12);
            ctx0.beginPath();
            for(var t=0;t<Math.PI*4.5;t+=.18){var rr2=s*.08+t*s*.045;var xx=Math.cos(t)*rr2, yy=Math.sin(t)*rr2; if(t===0)ctx0.moveTo(xx,yy);else ctx0.lineTo(xx,yy);}
            ctx0.stroke();
            dot(ctx0,0,0,s*.09,"#ffffff");
        }
    } else if (n === "Молодой Гарп") {
        /* Молодой Гарп: белая форма, длинный плащ с холодно-синим оттенком и синие узоры. */
        ctx0.save();
        ctx0.fillStyle="#9bbcf2"; ctx0.strokeStyle="#4773bd"; ctx0.lineWidth=1.2;
        ctx0.beginPath(); ctx0.moveTo(-s*.55,-s*.55); ctx0.lineTo(-s*1.05,s*.95); ctx0.quadraticCurveTo(0,s*1.18,s*1.05,s*.95); ctx0.lineTo(s*.55,-s*.55); ctx0.closePath(); ctx0.fill(); ctx0.stroke();
        ctx0.restore();
        fillHeart(ctx0, s, "#f8f8f8", "#4773bd", 1.8, "#9dbfff");
        ctx0.save(); ctx0.beginPath(); heartPath(ctx0,s); ctx0.clip();
        ctx0.strokeStyle="#2457a6"; ctx0.lineWidth=s*.11;
        for(var gp=-1;gp<=1;gp++){ctx0.beginPath();ctx0.moveTo(-s*.85,gp*s*.34);ctx0.lineTo(s*.85,gp*s*.34);ctx0.stroke();}
        ctx0.strokeStyle="#6b94d8"; ctx0.lineWidth=s*.07;
        ctx0.beginPath();ctx0.moveTo(-s*.5,-s*.55);ctx0.lineTo(0,-s*.05);ctx0.lineTo(s*.5,-s*.55);ctx0.stroke();
        ctx0.restore();
    } else if (n === "Им (Правитель)") {
        fillHeart(ctx0, s, "#17131d", "#5f3a77", 1.8, "#5b008c");
        ctx0.fillStyle="#c41e3a"; ctx0.beginPath(); ctx0.arc(-s*.25,-s*.08,s*.11,0,Math.PI*2);ctx0.arc(s*.25,-s*.08,s*.11,0,Math.PI*2);ctx0.fill();
        ctx0.strokeStyle="#9b5cff";ctx0.lineWidth=1.2;ctx0.beginPath();ctx0.moveTo(-s*.55,-s*.62);ctx0.lineTo(0,-s*1.0);ctx0.lineTo(s*.55,-s*.62);ctx0.stroke();
    } else if (n === "Космический Дэнди") {
        /* Space Dandy: главное — фирменная высокая pompadour-прическа. */
        fillHeart(ctx0, s, "#e8a06a", "#7a3d27", 1.6, "#ff9b55");
        ctx0.save();
        ctx0.fillStyle="#e54a3c"; ctx0.strokeStyle="#7d201d"; ctx0.lineWidth=Math.max(1,s*.08);
        ctx0.beginPath(); ctx0.moveTo(-s*.55,-s*.55);
        ctx0.bezierCurveTo(-s*.75,-s*1.2,-s*.2,-s*1.5,0,-s*.88);
        ctx0.bezierCurveTo(s*.18,-s*1.58,s*.82,-s*1.22,s*.55,-s*.48);
        ctx0.bezierCurveTo(s*.38,-s*.78,-s*.2,-s*.82,-s*.55,-s*.55);
        ctx0.closePath(); ctx0.fill(); ctx0.stroke();
        ctx0.restore();
    } else if (n === "Кайдо") {
        fillHeart(ctx0, s, "#3569b8", "#b98bff", 1.8, "#315cff");
        ctx0.save();ctx0.beginPath();heartPath(ctx0,s);ctx0.clip();
        ctx0.strokeStyle="rgba(180,220,255,.7)";ctx0.lineWidth=1;
        for(var ky=-1;ky<=1;ky++)for(var kx=-1;kx<=1;kx++){ctx0.beginPath();ctx0.arc(kx*s*.42,ky*s*.35,s*.18,0,Math.PI);ctx0.stroke();}
        ctx0.restore();
        ctx0.strokeStyle="#eee";ctx0.lineWidth=s*.13;ctx0.beginPath();ctx0.moveTo(-s*.52,-s*.55);ctx0.lineTo(-s*.78,-s*1.0);ctx0.moveTo(s*.52,-s*.55);ctx0.lineTo(s*.78,-s*1.0);ctx0.stroke();
    } else if (n === "Император Марк") {
        if (typeof window.drawMarkWingsOverlay === "function") window.drawMarkWingsOverlay(ctx0, s);
        if (typeof window.drawMarkPixelHeart === "function") window.drawMarkPixelHeart(ctx0, s);
        else fillHeart(ctx0, s, "#d92e42", "#671a2c", 1.8, "#ff4c4c");
    } else if (isJohnnyHorseHeartCardName(n)) {
        var johnnyHorseState = typeof window !== "undefined" ? window.__mbStandUserState : null;
        var johnnyMounted = !!(johnnyHorseState &&
            johnnyHorseState.johnnyHorseCardName === n &&
            johnnyHorseState.johnnyHorseMounted === true);
        if (johnnyMounted) {
            // Модель верхом увеличена в 2 раза от обычного размера и зеркалится наоборот относительно пешей.
            ctx0.save();
            if (options && options.facingRight) ctx0.scale(-1, 1);
            if (!drawJohnnyHorseHeartImage(ctx0, s, options)) {
                fillHeart(ctx0, s, "#e8edf2", "#b99d54", 1.6, "#d4bd73");
            }
            ctx0.restore();
        } else {
            // На земле Джонни использует указанную модель. Разворот совпадает с логикой Деку.
            ctx0.save();
            if (!(options && options.facingRight)) ctx0.scale(-1, 1);
            if (!drawJohnnyGroundHeartImage(ctx0, s)) {
                fillHeart(ctx0, s, "#e8edf2", "#b99d54", 1.6, "#8fc6ed");
            }
            ctx0.restore();
        }
    } else if (n === "Деку (100%)") {
        // Без походки Усоппа: только разворот модели в противоположную
        // сторону относительно горизонтального направления движения.
        ctx0.save();
        if (!(options && options.facingRight)) ctx0.scale(-1, 1);
        if (!drawDeku100HeartImage(ctx0, s)) {
            // Старый вариант остаётся видимым, пока PNG загружается.
            fillHeart(ctx0,s,"#29a84a","#63ff7b",1.8,"#28ff58");
            ctx0.save();
            ctx0.translate(0,-s*.03);
            ctx0.globalAlpha=.82;
            fillHeart(ctx0,s/1.5,"#858b91","#c8ccd0",1.1,"#777");
            ctx0.restore();
            ctx0.save(); ctx0.beginPath(); heartPath(ctx0,s); ctx0.clip();
            ctx0.strokeStyle="#baffc4"; ctx0.lineWidth=Math.max(1,s*.09);
            for(var dl=0;dl<7;dl++){var da=dl*.91+.2;ctx0.beginPath();ctx0.moveTo(Math.cos(da)*s*.05,Math.sin(da)*s*.05);ctx0.lineTo(Math.cos(da)*s*.9,Math.sin(da)*s*.9);ctx0.stroke();}
            ctx0.restore();
        }
        ctx0.restore();
        } else if (n === "Всемогущий (прайм)") {
        fillHeart(ctx0, s, "#2b58c9", "#ffd42a", 2, "#ffe45c");
        ctx0.save();ctx0.beginPath();heartPath(ctx0,s);ctx0.clip();
        ctx0.fillStyle="#c92232";ctx0.fillRect(-s*1.4,s*.08,s*2.8,s*.35);
        ctx0.fillStyle="#ffd42a";ctx0.beginPath();ctx0.moveTo(0,-s*.55);ctx0.lineTo(s*.18,-s*.1);ctx0.lineTo(s*.55,-s*.1);ctx0.lineTo(s*.25,s*.15);ctx0.lineTo(s*.35,s*.55);ctx0.lineTo(0,s*.3);ctx0.lineTo(-s*.35,s*.55);ctx0.lineTo(-s*.25,s*.15);ctx0.lineTo(-s*.55,-s*.1);ctx0.lineTo(-s*.18,-s*.1);ctx0.closePath();ctx0.fill();
        ctx0.restore();
    } else if (n === "ДИО Over Heaven" || n === "ДИО (кастрированный)") {
        /* DIO OH: бело-золотой TWOH, корона и фиолетовая аура. */
        ctx0.save();
        ctx0.shadowColor="#d8c8ff"; ctx0.shadowBlur=s*2.4;
        fillHeart(ctx0,s,"#f7f7ff","#d9c36a",1.8,"#b89cff");
        ctx0.fillStyle="#e4c95f"; ctx0.strokeStyle="#fff0a0"; ctx0.lineWidth=Math.max(1,s*.10);
        ctx0.beginPath();
        ctx0.moveTo(-s*.72,-s*.78); ctx0.lineTo(-s*.45,-s*1.18); ctx0.lineTo(0,-s*.82);
        ctx0.lineTo(s*.45,-s*1.18); ctx0.lineTo(s*.72,-s*.78); ctx0.closePath(); ctx0.fill(); ctx0.stroke();
        ctx0.fillStyle="#7b4dba";
        ctx0.beginPath();ctx0.arc(-s*.30,-s*.05,s*.13,0,Math.PI*2);ctx0.fill();
        ctx0.beginPath();ctx0.arc(s*.30,-s*.05,s*.13,0,Math.PI*2);ctx0.fill();
        ctx0.strokeStyle="#e4c95f";ctx0.lineWidth=s*.09;
        ctx0.beginPath();ctx0.moveTo(-s*.42,s*.28);ctx0.quadraticCurveTo(0,s*.55,s*.42,s*.28);ctx0.stroke();
        ctx0.restore();
    } else if (n === "Белоус") {
        /* Белая капитанская шапка за сердцем + красная лента + усы. */
        ctx0.save();
        ctx0.fillStyle="#f8f8f8";ctx0.strokeStyle="#cfcfcf";ctx0.lineWidth=1.2;
        ctx0.beginPath();ctx0.ellipse(0,-s*.88,s*1.05,s*.30,0,0,Math.PI*2);ctx0.fill();ctx0.stroke();
        ctx0.fillStyle="#d43b3b";ctx0.fillRect(-s*.55,-s*.98,s*1.1,s*.13);
        ctx0.restore();
        fillHeart(ctx0,s,"#fffdf7","#d7d7d7",1.6,"#ffffff");
        ctx0.strokeStyle="#222";ctx0.lineWidth=Math.max(1,s*.12);
        ctx0.beginPath();ctx0.moveTo(-s*.05,s*.02);ctx0.quadraticCurveTo(-s*.42,-s*.2,-s*.65,-s*.05);ctx0.moveTo(s*.05,s*.02);ctx0.quadraticCurveTo(s*.42,-s*.2,s*.65,-s*.05);ctx0.stroke();
        ctx0.strokeStyle="#b82e35";ctx0.lineWidth=s*.08;ctx0.beginPath();ctx0.moveTo(-s*.75,s*.58);ctx0.lineTo(s*.75,s*.58);ctx0.stroke();
    }

    ctx0.restore();
    return true;
}
window.drawSecretHeartTexture = drawSecretHeartTexture;

function mbUsoppTickReflectedProjectiles(ctxB) {
    if (!ctxB || typeof _superState === "undefined" || !_superState.usoppInvuln ||
        typeof window.MBUsoppBounceAttack !== "function") return;
    var px = Number(ctxB.getHeartX()), py = Number(ctxB.getHeartY());
    if (!Number.isFinite(px) || !Number.isFinite(py)) return;
    var playerRadius = 8;
    try {
        playerRadius = Math.max(4, Number(ctxB.getHeartHitbox()) || 8);
        if (typeof window.MBGurrenGetHitboxRadius === "function") {
            playerRadius = Math.max(playerRadius, Number(window.MBGurrenGetHitboxRadius(0)) || 0);
        }
    } catch (e) {}
    var lists = [];
    try { if (ctxB.getAttacks) lists.push(ctxB.getAttacks()); } catch (e) {}
    try { if (ctxB.getBlasters) lists.push(ctxB.getBlasters()); } catch (e) {}
    try { if (ctxB.getShockwaves) lists.push(ctxB.getShockwaves()); } catch (e) {}
    var seen = new Set();
    for (var li = 0; li < lists.length; li++) {
        var list = lists[li];
        if (!Array.isArray(list)) continue;
        for (var i = 0; i < list.length; i++) {
            var a = list[i];
            if (!a || typeof a !== "object" || seen.has(a)) continue;
            seen.add(a);
            var type = String(a.type || a.kind || "").toLowerCase();
            if (/warning|telegraph|laser|beam|wall|barrier|shockwave|ring|zone|bomb|explosion/.test(type)) continue;
            var hasMotion = ("vx" in a) || ("vy" in a) || ("spd" in a) || ("spdY" in a) ||
                ("speed" in a && "angle" in a);
            if (!hasMotion) continue;
            var ax = Number(a.x), ay = Number(a.y);
            if (!Number.isFinite(ax) || !Number.isFinite(ay)) continue;
            var offsetX = 0, offsetY = 0;
            if (type === "square" || type === "danger" || type === "rect" || type === "rectangle") {
                var aw = Math.max(1, Number(a.width) || Number(a.size) || 16);
                var ah = Math.max(1, Number(a.height) || Number(a.size) || aw);
                offsetX = aw / 2; offsetY = ah / 2;
            }
            var cx = ax + offsetX, cy = ay + offsetY;
            var radius = Math.max(2, Number(a.radius) || Number(a.size) / 2 ||
                Number(a.width) / 2 || 5);
            if (Math.hypot(cx - px, cy - py) > playerRadius + radius + 3) continue;
            window.MBUsoppBounceAttack(a, cx, cy, px, py, playerRadius, radius, offsetX, offsetY);
        }
    }
}


function mbJohnnyTuskGetBossTarget(ctxB, preferredId) {
    if (!ctxB) return null;
    if (ctxB.type === "kaido") {
        var kaidoPos = typeof ctxB.getBossPosition === "function" ? ctxB.getBossPosition() : null;
        if (!kaidoPos) return null;
        return {
            type: "kaido",
            id: "kaido",
            x: Number(kaidoPos.x) || 200,
            y: Number(kaidoPos.y) || 120,
            size: Number(kaidoPos.radius) || 42,
            hp: typeof ctxB.getBossHp === "function" ? Number(ctxB.getBossHp()) || 0 : 0,
            maxHp: typeof ctxB.getBossMaxHp === "function" ? Number(ctxB.getBossMaxHp()) || 1 : 1,
            ref: kaidoPos
        };
    }
    if (typeof window.getDioUniqueBossTarget === "function") {
        try {
            var uniqueTarget = window.getDioUniqueBossTarget(ctxB, preferredId);
            if (uniqueTarget) return uniqueTarget;
        } catch (e) {}
    }
    if (typeof ctxB.getBossPosition === "function") {
        var bossPos = ctxB.getBossPosition();
        if (bossPos) return {
            type: ctxB.type,
            id: String(bossPos.id || ctxB.type || "boss"),
            x: Number(bossPos.x) || 200,
            y: Number(bossPos.y) || 120,
            size: Number(bossPos.radius || bossPos.size) || 34,
            hp: typeof ctxB.getBossHp === "function" ? Number(ctxB.getBossHp()) || 0 : 0,
            maxHp: typeof ctxB.getBossMaxHp === "function" ? Number(ctxB.getBossMaxHp()) || 1 : 1,
            ref: bossPos
        };
    }
    return null;
}

function mbJohnnyTuskDistanceToSegment(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1;
    var lengthSq = dx * dx + dy * dy;
    if (lengthSq <= 0.0001) return Math.hypot(px - x1, py - y1);
    var t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lengthSq));
    return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
}

var mbJohnnyTuskAimKeys = Object.create(null);
var mbJohnnyTuskPointerAim = null;
if (!window.__mbJohnnyTuskAimInputInstalled) {
    window.__mbJohnnyTuskAimInputInstalled = true;
    window.addEventListener("keydown", function (ev) {
        var key = String(ev && ev.key || "").toLowerCase();
        var aim = _superState && _superState.johnnyTuskAim;
        if (aim) {
            var step = ev && ev.shiftKey ? 26 : 14;
            var moved = false;
            if (key === "arrowup" || key === "w") { aim.y -= step; moved = true; }
            if (key === "arrowdown" || key === "s") { aim.y += step; moved = true; }
            if (key === "arrowleft" || key === "a") { aim.x -= step; moved = true; }
            if (key === "arrowright" || key === "d") { aim.x += step; moved = true; }
            if (moved) {
                aim.x = Math.max(0, Math.min(400, aim.x));
                aim.y = Math.max(45, Math.min(500, aim.y));
                if (ev.preventDefault) ev.preventDefault();
                if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
                return;
            }
            if (key === "enter" || key === " ") {
                if (ev.preventDefault) ev.preventDefault();
                if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
                if (ev.repeat) return;
                if (!aim.targetSelected) {
                    aim.targetSelected = true;
                    if (typeof showFloatingText === "function") {
                        showFloatingText("🎯 ЦЕЛЬ ВЫБРАНА · НАЖМИ ENTER ЕЩЁ РАЗ ДЛЯ ВЫСТРЕЛА", "#7ef3ff");
                    }
                    if (typeof updateSuperButton === "function") updateSuperButton();
                    return;
                }
                confirmJohnnyTuskAim(aim.x, aim.y);
                return;
            }
            if (key === "escape") {
                if (ev.preventDefault) ev.preventDefault();
                if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
                cancelJohnnyTuskAim(true);
                return;
            }
        }
        if (key === "arrowup" || key === "arrowdown" || key === "arrowleft" || key === "arrowright" ||
            key === "w" || key === "a" || key === "s" || key === "d") mbJohnnyTuskAimKeys[key] = true;
    }, true);
    window.addEventListener("keyup", function (ev) {
        var key = String(ev && ev.key || "").toLowerCase();
        if (key in mbJohnnyTuskAimKeys) mbJohnnyTuskAimKeys[key] = false;
    }, true);
    window.addEventListener("blur", function () {
        Object.keys(mbJohnnyTuskAimKeys).forEach(function (key) { mbJohnnyTuskAimKeys[key] = false; });
    });
    function rememberJohnnyPointerAim(ev) {
        var target = ev && ev.target;
        var canvas = target && target.tagName === "CANVAS" ? target :
            (target && typeof target.closest === "function" ? target.closest("canvas") : null);
        if (!canvas || typeof canvas.getBoundingClientRect !== "function") return;
        var rect = canvas.getBoundingClientRect();
        if (!(rect.width > 0) || !(rect.height > 0)) return;
        var logicalWidth = Number(canvas.width) || 400;
        var logicalHeight = Number(canvas.height) || 500;
        var pointerX = (Number(ev.clientX) - rect.left) * logicalWidth / rect.width;
        var pointerY = (Number(ev.clientY) - rect.top) * logicalHeight / rect.height;
        mbJohnnyTuskPointerAim = { x: pointerX, y: pointerY, at: Date.now() };
        var activeAim = _superState && _superState.johnnyTuskAim;
        if (activeAim) {
            activeAim.x = Math.max(0, Math.min(400, pointerX));
            activeAim.y = Math.max(45, Math.min(500, pointerY));
            if (ev.type === "pointerdown") {
                if (ev.cancelable && ev.preventDefault) ev.preventDefault();
                if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
                if (!activeAim.targetSelected) {
                    activeAim.targetSelected = true;
                    if (typeof showFloatingText === "function") {
                        showFloatingText("🎯 ЦЕЛЬ ВЫБРАНА · НАЖМИ ЕЩЁ РАЗ ДЛЯ ВЫСТРЕЛА", "#7ef3ff");
                    }
                    if (typeof updateSuperButton === "function") updateSuperButton();
                    return;
                }
                confirmJohnnyTuskAim(activeAim.x, activeAim.y);
            }
        }
    }
    window.addEventListener("pointermove", rememberJohnnyPointerAim, true);
    window.addEventListener("pointerdown", rememberJohnnyPointerAim, true);
}

function mbJohnnyTuskGetAimDirection(ctxB, projectile) {
    var x = Number(ctxB.getHeartX()) || 0;
    var y = Number(ctxB.getHeartY()) || 0;
    var keyX = (mbJohnnyTuskAimKeys.arrowright || mbJohnnyTuskAimKeys.d ? 1 : 0) -
        (mbJohnnyTuskAimKeys.arrowleft || mbJohnnyTuskAimKeys.a ? 1 : 0);
    var keyY = (mbJohnnyTuskAimKeys.arrowdown || mbJohnnyTuskAimKeys.s ? 1 : 0) -
        (mbJohnnyTuskAimKeys.arrowup || mbJohnnyTuskAimKeys.w ? 1 : 0);
    if (keyX || keyY) {
        var keyLength = Math.hypot(keyX, keyY) || 1;
        return { x: keyX / keyLength, y: keyY / keyLength };
    }
    if (mbJohnnyTuskPointerAim && Date.now() - mbJohnnyTuskPointerAim.at < 2800) {
        var pointerDx = mbJohnnyTuskPointerAim.x - x;
        var pointerDy = mbJohnnyTuskPointerAim.y - y;
        var pointerLength = Math.hypot(pointerDx, pointerDy);
        if (pointerLength > 4) return { x: pointerDx / pointerLength, y: pointerDy / pointerLength };
    }
    if (projectile && Number.isFinite(Number(projectile.dirX)) && Number.isFinite(Number(projectile.dirY))) {
        return { x: Number(projectile.dirX), y: Number(projectile.dirY) };
    }
    var boss = mbJohnnyTuskGetBossTarget(ctxB);
    if (boss) {
        var dx = Number(boss.x) - x, dy = Number(boss.y) - y;
        var length = Math.hypot(dx, dy) || 1;
        return { x: dx / length, y: dy / length };
    }
    return { x: 0, y: -1 };
}

function mbJohnnyTuskSpawnImpact(ctxB, x, y, color, count) {
    if (!ctxB || typeof ctxB.getParticles !== "function") return;
    var particles = ctxB.getParticles();
    if (!Array.isArray(particles)) return;
    var total = Math.max(4, Math.min(14, Number(count) || 8));
    for (var i = 0; i < total; i++) {
        var angle = Math.PI * 2 * i / total + Math.random() * 0.18;
        var speed = 1.8 + Math.random() * 3.8;
        particles.push({
            x: x, y: y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
            life: 22 + Math.floor(Math.random() * 12), maxLife: 34,
            color: color || "#f6d46f", size: 2 + Math.random() * 2
        });
    }
}

function mbJohnnyTuskGetPathHazardLists(ctxB) {
    var lists = [];
    var seen = [];
    function add(list) {
        if (!Array.isArray(list) || seen.indexOf(list) !== -1) return;
        seen.push(list);
        lists.push(list);
    }
    if (!ctxB) return lists;

    var type = String(ctxB.type || "");
    // Collect the arrays that the boss update loop itself mutates.
    // Several getAttacks() implementations return concat/slice snapshots, so
    // splicing those arrays only removes a visual copy and leaves the real bullet alive.
    if (type === "stone" || type === "stoneSuper") {
        try { if (typeof livingStoneAttacks !== "undefined") add(livingStoneAttacks); } catch (e) {}
        try { if (typeof livingStoneBullets !== "undefined") add(livingStoneBullets); } catch (e) {}
        try { if (typeof qteBullets !== "undefined") add(qteBullets); } catch (e) {}
        if (type === "stoneSuper") {
            try { if (typeof window.getLivingStoneSuperBossBullets === "function") add(window.getLivingStoneSuperBossBullets()); } catch (e) {}
            try { if (typeof window.getLivingStoneSuperBossUniqueAttacks === "function") add(window.getLivingStoneSuperBossUniqueAttacks()); } catch (e) {}
            try { if (typeof window.getLivingStoneSuperAttacks === "function") add(window.getLivingStoneSuperAttacks()); } catch (e) {}
        }
    } else if (type === "waystar") {
        try { if (typeof waystarAttacks !== "undefined") add(waystarAttacks); } catch (e) {}
        try { if (typeof waystarEnemyBullets !== "undefined") add(waystarEnemyBullets); } catch (e) {}
        try { if (typeof waystarBombs !== "undefined") add(waystarBombs); } catch (e) {}
        try { if (typeof waystarShockwaves !== "undefined") add(waystarShockwaves); } catch (e) {}
        try { if (typeof waystarLightningBolts !== "undefined") add(waystarLightningBolts); } catch (e) {}
        try { if (typeof waystarSlashMarks !== "undefined") add(waystarSlashMarks); } catch (e) {}
        try {
            var waystarSnapshot = typeof ctxB.getAttacks === "function" ? ctxB.getAttacks() : [];
            if (Array.isArray(waystarSnapshot)) {
                for (var wi = 0; wi < waystarSnapshot.length; wi++) {
                    var wh = waystarSnapshot[wi];
                    if (wh && wh.type === "waystar_dash") add([wh]);
                }
            }
        } catch (e) {}
    } else if (type === "rwb") {
        try { if (typeof window.getRWBAttacks === "function") add(window.getRWBAttacks()); } catch (e) {}
        try { if (typeof window.getRWBShockwaves === "function") add(window.getRWBShockwaves()); } catch (e) {}
    } else if (type === "antispiral") {
        try { if (typeof window.getAntiSpiralBossAttacks === "function") add(window.getAntiSpiralBossAttacks()); } catch (e) {}
        try { if (typeof window.getAntiSpiralBossMugannBullets === "function") add(window.getAntiSpiralBossMugannBullets()); } catch (e) {}
        try { if (typeof window.getAntiSpiralBossMugannShards === "function") add(window.getAntiSpiralBossMugannShards()); } catch (e) {}
    } else if (type === "kaido") {
        try {
            if (typeof window.MBKaidoGetJohnnyTuskHazardArrays === "function") {
                var kaidoLists = window.MBKaidoGetJohnnyTuskHazardArrays();
                if (Array.isArray(kaidoLists)) kaidoLists.forEach(add);
            }
        } catch (e) {}
        try { if (typeof ctxB.getAttacks === "function") add(ctxB.getAttacks()); } catch (e) {}
    } else {
        try { if (typeof ctxB.getAttacks === "function") add(ctxB.getAttacks()); } catch (e) {}
        try { if (typeof ctxB.getBlasters === "function") add(ctxB.getBlasters()); } catch (e) {}
        try { if (typeof ctxB.getShockwaves === "function") add(ctxB.getShockwaves()); } catch (e) {}
    }
    return lists;
}

window.MBGetJohnnyTuskPathHazardLists = function(ctxB) {
    try {
        var activeContext = ctxB || (typeof getBossContext === "function" ? getBossContext() : null);
        return mbJohnnyTuskGetPathHazardLists(activeContext);
    } catch (_e) {
        return [];
    }
};

window.MBIsJohnnyTuskBossMarkActive = function(bossType) {
    var mark = _superState && _superState.johnnyTuskMark;
    if (!mark) return false;
    var expiresAt = Number(mark.expiresAt) || 0;
    if (Date.now() >= expiresAt) {
        _superState.johnnyTuskMark = null;
        return false;
    }
    var ctxB = typeof getBossContext === "function" ? getBossContext() : null;
    if (!ctxB || String(ctxB.type || "") !== String(mark.bossType || "")) return false;
    if (bossType && String(bossType) !== String(mark.bossType || "")) return false;
    return true;
};

window.MBGetJohnnyTuskBossMarkState = function(bossType) {
    var mark = _superState && _superState.johnnyTuskMark;
    if (!mark) return null;
    var now = Date.now();
    var expiresAt = Number(mark.expiresAt) || 0;
    if (!(expiresAt > now)) {
        _superState.johnnyTuskMark = null;
        return null;
    }
    var ctxB = typeof getBossContext === "function" ? getBossContext() : null;
    if (!ctxB || String(ctxB.type || "") !== String(mark.bossType || "")) return null;
    if (bossType && String(bossType) !== String(mark.bossType || "")) return null;
    var startedAt = Number(mark.startedAt) || 0;
    if (!(startedAt > 0)) return null;
    return {
        id: startedAt,
        startedAt: startedAt,
        expiresAt: expiresAt,
        bossType: String(mark.bossType || "")
    };
};

function mbJohnnyTuskSegmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
    var epsilon = 1e-8;
    function orient(px, py, qx, qy, rx, ry) {
        var value = (qx - px) * (ry - py) - (qy - py) * (rx - px);
        return value > epsilon ? 1 : (value < -epsilon ? -1 : 0);
    }
    function onSegment(px, py, qx, qy, rx, ry) {
        return qx <= Math.max(px, rx) + epsilon && qx >= Math.min(px, rx) - epsilon &&
            qy <= Math.max(py, ry) + epsilon && qy >= Math.min(py, ry) - epsilon;
    }
    var o1 = orient(ax, ay, bx, by, cx, cy);
    var o2 = orient(ax, ay, bx, by, dx, dy);
    var o3 = orient(cx, cy, dx, dy, ax, ay);
    var o4 = orient(cx, cy, dx, dy, bx, by);
    if (o1 !== o2 && o3 !== o4) return true;
    if (o1 === 0 && onSegment(ax, ay, cx, cy, bx, by)) return true;
    if (o2 === 0 && onSegment(ax, ay, dx, dy, bx, by)) return true;
    if (o3 === 0 && onSegment(cx, cy, ax, ay, dx, dy)) return true;
    if (o4 === 0 && onSegment(cx, cy, bx, by, dx, dy)) return true;
    return false;
}

function mbJohnnyTuskSegmentToSegmentDistance(ax, ay, bx, by, cx, cy, dx, dy) {
    if (mbJohnnyTuskSegmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy)) return 0;
    return Math.min(
        mbJohnnyTuskDistanceToSegment(ax, ay, cx, cy, dx, dy),
        mbJohnnyTuskDistanceToSegment(bx, by, cx, cy, dx, dy),
        mbJohnnyTuskDistanceToSegment(cx, cy, ax, ay, bx, by),
        mbJohnnyTuskDistanceToSegment(dx, dy, ax, ay, bx, by)
    );
}

function mbJohnnyTuskDestroyOnPath(ctxB, list, x1, y1, x2, y2, projectile, consumedHazards) {
    if (!Array.isArray(list)) return 0;
    var destroyed = 0;
    for (var i = list.length - 1; i >= 0; i--) {
        var hazard = list[i];
        if (!hazard || typeof hazard !== "object") continue;
        if (consumedHazards && consumedHazards.indexOf(hazard) !== -1) {
            list.splice(i, 1);
            continue;
        }

        var hx = Number(hazard.x), hy = Number(hazard.y);
        var hx1 = Number(hazard.x1), hy1 = Number(hazard.y1);
        var hx2 = Number(hazard.x2), hy2 = Number(hazard.y2);
        var radius = Number(hazard.hitRadius);
        if (!(radius > 0)) radius = Number(hazard.radius);
        if (!(radius > 0)) radius = Number(hazard.size) * 0.5;
        if (!(radius > 0)) radius = Number(hazard.width) * 0.5;
        if (!(radius > 0)) radius = 8;
        radius = Math.max(4, Math.min(42, radius));

        var pathDistance = Infinity;
        var impactX = Number.isFinite(hx) ? hx : x1;
        var impactY = Number.isFinite(hy) ? hy : y1;
        if ([hx1, hy1, hx2, hy2].every(Number.isFinite)) {
            pathDistance = mbJohnnyTuskSegmentToSegmentDistance(
                x1, y1, x2, y2, hx1, hy1, hx2, hy2
            );
            impactX = (hx1 + hx2) * 0.5;
            impactY = (hy1 + hy2) * 0.5;
            radius += Math.max(1, Number(hazard.width) || 0) * 0.5;
        } else if (Number.isFinite(hx) && Number.isFinite(hy)) {
            pathDistance = mbJohnnyTuskDistanceToSegment(hx, hy, x1, y1, x2, y2);
        } else if (Number.isFinite(hx) && Number.isFinite(Number(hazard.width))) {
            pathDistance = mbJohnnyTuskDistanceToSegment(hx, 250, x1, y1, x2, y2);
            radius = Math.max(radius, Number(hazard.width) * 0.5);
            impactX = hx;
            impactY = 250;
        } else if (Number.isFinite(hy) && Number.isFinite(Number(hazard.height))) {
            pathDistance = mbJohnnyTuskDistanceToSegment(200, hy, x1, y1, x2, y2);
            radius = Math.max(radius, Number(hazard.height) * 0.5);
            impactX = 200;
            impactY = hy;
        } else {
            continue;
        }

        if (pathDistance > projectile.radius + radius) continue;
        if (ctxB && ctxB.type === "waystar" &&
            typeof window.MBWaystarConsumeJohnnyTuskHazard === "function") {
            try { window.MBWaystarConsumeJohnnyTuskHazard(hazard); } catch (e) {}
        }
        list.splice(i, 1);
        if (consumedHazards) consumedHazards.push(hazard);
        if (ctxB && ctxB.type === "waystar" && window.MBOnlineWaystar &&
            window.MBOnlineWaystar.active === true &&
            typeof window.MBOnlineWaystar.onHazardConsumed === "function") {
            try { window.MBOnlineWaystar.onHazardConsumed(hazard); } catch (e) {}
        }
        mbJohnnyTuskSpawnImpact(ctxB, impactX, impactY, hazard.color || "#f6d46f", 6);
        destroyed++;
    }
    return destroyed;
}

function mbJohnnyTuskApplyBossHit(ctxB, target) {
    if (!ctxB || !target) return false;
    var bossType = String(ctxB.type || "");
    var activeUniqueType = typeof isUniqueBossActive === "function" ? isUniqueBossActive() : null;
    var isUnique = activeUniqueType !== null && activeUniqueType !== false &&
        typeof activeUniqueType !== "undefined" && activeUniqueType !== "kaido";
    // Молодой Кайдо не расходует заряд уникального босса, но получает метку Tusk.
    var isMarkableBoss = isUnique || bossType === "kaido";
    var maxHp = Number(target.maxHp);
    if (!Number.isFinite(maxHp) || maxHp <= 0) {
        maxHp = typeof ctxB.getBossMaxHp === "function" ? Number(ctxB.getBossMaxHp()) : 0;
    }
    if (!Number.isFinite(maxHp) || maxHp <= 0) return false;
    // The nail always deals exactly 5% of the target's maximum HP, not 5% plus character passives.
    var damage = Math.max(1, Math.floor(maxHp * 0.05));
    var beforeHp = Number(target.hp);
    if (!Number.isFinite(beforeHp) && typeof ctxB.getBossHp === "function") beforeHp = Number(ctxB.getBossHp());
    var previousExactDamageFlag = window.__mbJohnnyTuskExactBossDamage === true;
    window.__mbJohnnyTuskExactBossDamage = true;
    try {
        if (bossType === "waystar" && typeof window.MBWaystarApplyUniqueBossDamage === "function") {
            window.MBWaystarApplyUniqueBossDamage(damage, target.ref);
        } else if (bossType === "kaido" && typeof window.MBKaidoApplyJohnnyTuskDamage === "function") {
            window.MBKaidoApplyJohnnyTuskDamage(damage);
        } else if (bossType === "kaido" && typeof ctxB.damageBoss === "function") {
            ctxB.damageBoss(damage);
        } else if (bossType === "arena" && typeof window.MBApplyBossDamage === "function") {
            window.MBApplyBossDamage(ctxB, damage, "Johnny Tusk Act 4");
        } else if (typeof window.MBDioApplyBossDamage === "function") {
            window.MBDioApplyBossDamage(bossType, target.id, damage);
        } else if (target.ref && typeof target.ref.hp === "number") {
            target.ref.hp = Math.max(0, target.ref.hp - damage);
        } else {
            return false;
        }
    } finally {
        window.__mbJohnnyTuskExactBossDamage = previousExactDamageFlag;
    }
    var afterHp = target.ref && typeof target.ref.hp === "number" ? Number(target.ref.hp) : NaN;
    if (!Number.isFinite(afterHp)) {
        var afterTarget = mbJohnnyTuskGetBossTarget(ctxB, target.id);
        afterHp = afterTarget ? Number(afterTarget.hp) : NaN;
    }
    if (!Number.isFinite(afterHp) && typeof ctxB.getBossHp === "function") afterHp = Number(ctxB.getBossHp());
    var applied = Number.isFinite(beforeHp) && Number.isFinite(afterHp) && afterHp < beforeHp - 0.01;
    if (applied && isMarkableBoss) {
        var markStartedAt = Date.now();
        _superState.johnnyTuskMark = {
            bossType: bossType,
            targetId: String(target.id || bossType),
            startedAt: markStartedAt,
            expiresAt: markStartedAt + 10000
        };
        if (typeof showFloatingText === "function") showFloatingText("∞ МЕТКА · 5С ЗОЛОТЫЕ ШАРЫ · ПУЛИ ДОВОРАЧИВАЮТ НА 30%", "#f7d56d");
    }
    return applied;
}

function cancelJohnnyTuskAim(showMessage) {
    var wasAiming = !!(_superState && _superState.johnnyTuskAim);
    if (!wasAiming) return false;
    _superState.johnnyTuskAim = null;
    if (showMessage && typeof showFloatingText === "function") showFloatingText("ПРИЦЕЛ ОТМЕНЁН", "#b8d9e8");
    if (typeof updateSuperButton === "function") updateSuperButton();
    return true;
}
window.MBCancelJohnnyTuskAim = cancelJohnnyTuskAim;
window.MBIsJohnnyTuskAiming = function () { return !!(_superState && _superState.johnnyTuskAim); };
// Aim mode slows compatible boss simulations to 0.5x for the first 1.5 seconds.
// This is shared by the Tusk nail and the Steel Ball Golden Ball.
window.MBJohnnyTuskAimSlowActive = function () {
    var now = Date.now();
    var tuskAim = _superState && _superState.johnnyTuskAim;
    if (tuskAim && now < Number(tuskAim.slowUntil || 0)) return true;
    var goldenAim = typeof window.MBGetGoldenSteelBallAimState === "function"
        ? window.MBGetGoldenSteelBallAimState() : null;
    return !!(goldenAim && now < Number(goldenAim.slowUntil || 0));
};
var mbJohnnyTuskSlowFrameFlip = false;
window.MBJohnnyTuskShouldSkipSimulationFrame = function () {
    if (!window.MBJohnnyTuskAimSlowActive()) {
        mbJohnnyTuskSlowFrameFlip = false;
        return false;
    }
    mbJohnnyTuskSlowFrameFlip = !mbJohnnyTuskSlowFrameFlip;
    return mbJohnnyTuskSlowFrameFlip;
};

function confirmJohnnyTuskAim(targetX, targetY) {
    var aim = _superState && _superState.johnnyTuskAim;
    if (!aim) return false;
    var ctxB = typeof getBossContext === "function" ? getBossContext() : null;
    if (!ctxB || ctxB.type !== aim.contextType || !isJohnnyAct4CurrentMain()) {
        _superState.johnnyTuskAim = null;
        if (typeof updateSuperButton === "function") updateSuperButton();
        return false;
    }
    var card = typeof getMainCard === "function" ? getMainCard() : null;
    if (!card || String(card.name || "") !== "Джонни Джостар (Tusk Act 4)") {
        cancelJohnnyTuskAim(false);
        return false;
    }
    var bossType = typeof isUniqueBossActive === "function" ? isUniqueBossActive() : null;
    var isUnique = bossType !== null && bossType !== "kaido";
    if (isUnique && !aim.testUltimate) {
        var nailCharges = ensureJohnnyTuskSkillChargesForBoss(bossType);
        var nailUses = nailCharges ? nailCharges.nail : 0;
        if (nailUses <= 0) {
            if (typeof showFloatingText === "function") showFloatingText("❌ Заряды навыка «Ноготь» закончились (0/2)!", "#ff3333");
            _superState.johnnyTuskAim = null;
            if (typeof updateSuperButton === "function") updateSuperButton();
            return false;
        }
        _superState.johnnyTuskNailUsesRemaining = nailUses - 1;
    }

    var x = Number(ctxB.getHeartX()) || 200;
    var y = Number(ctxB.getHeartY()) || 400;
    var tx = Math.max(0, Math.min(400, Number(targetX) || 0));
    var ty = Math.max(0, Math.min(500, Number(targetY) || 0));
    var dx = tx - x, dy = ty - y;
    var length = Math.hypot(dx, dy);
    if (!(length > 4)) {
        var fallback = mbJohnnyTuskGetAimDirection(ctxB);
        dx = fallback.x;
        dy = fallback.y;
        length = Math.hypot(dx, dy) || 1;
    }
    _superState.johnnyTuskAim = null;
    _superState.johnnyTuskProjectile = {
        x: x, y: y, previousX: x, previousY: y,
        dirX: dx / length, dirY: dy / length,
        speed: 560, radius: 11, distance: 0, maxDistance: 760,
        contextType: ctxB.type, trail: [], rotation: 0, destroyed: 0
    };
    _superState.johnnyTuskCooldownUntil = Date.now() + MB_JOHNNY_TUSK_NAIL_COOLDOWN_MS;
    mbJohnnyTuskPointerAim = { x: tx, y: ty, at: Date.now() };
    if (typeof ctxB.addShake === "function") ctxB.addShake(7);
    if (typeof ctxB.addFlash === "function") ctxB.addFlash(3, "#f5d477");
    if (typeof ctxB.spawnFloatingText === "function") ctxB.spawnFloatingText(x, y - 34, "∞ НОГОТЬ!", "#f4d36f");
    if (typeof playArenaSound === "function") {
        playArenaSound(190, "sawtooth", 0.22, 0.11);
        playArenaSound(420, "triangle", 0.3, 0.09);
    }
    if (typeof updateSuperButton === "function") updateSuperButton();
    return true;
}

function useJohnnyTuskAct4() {
    var card = typeof getMainCard === "function" ? getMainCard() : null;
    if (!mbJohnnyTuskIsAct4CardName(card)) return false;
    if (_superState.johnnyTuskAim) return cancelJohnnyTuskAim(true);

    var bossType = typeof isUniqueBossActive === "function" ? isUniqueBossActive() : null;
    var isUnique = bossType !== null && bossType !== "kaido";
    var testUltimate = !!(window.__mbBossTestMode && window.__mbBossTestAbilityMode === "ultimate");
    var ctxB = typeof getBossContext === "function" ? getBossContext() : null;
    if (!ctxB) return false;
    if (ctxB.type === "arena" && typeof arenaActive !== "undefined" && arenaActive &&
        typeof arenaPhase !== "undefined" && arenaPhase === "attack" && !testUltimate) {
        if (typeof showFloatingText === "function") showFloatingText("⚔️ СНАЧАЛА ЗАКОНЧИ АТАКУ!", "#ffdd00");
        return false;
    }
    if (!testUltimate) {
        var hasMastery = isUnique
            ? (typeof hasMasteryUniqueSuper !== "function" || hasMasteryUniqueSuper(card))
            : (typeof hasMasterySuper !== "function" || hasMasterySuper(card));
        if (!hasMastery) {
            if (typeof showFloatingText === "function") showFloatingText(isUnique ? "Нужно мастерство 6★ для уникального босса!" : "Нужно мастерство 5★!", "#ff3333");
            return false;
        }
    }
    var now = Date.now();
    var cooldownRemaining = Math.max(0, Number(_superState.johnnyTuskCooldownUntil) - now);
    if (cooldownRemaining > 0) {
        if (typeof showFloatingText === "function") showFloatingText("Ноготь перезаряжается: " + Math.ceil(cooldownRemaining / 1000) + "с", "#f2cd72");
        return false;
    }
    if (_superState.johnnyTuskProjectile) {
        if (typeof showFloatingText === "function") showFloatingText("Бесконечное вращение уже летит!", "#f2cd72");
        return false;
    }
    if (isUnique && !testUltimate) {
        var nailCharges = ensureJohnnyTuskSkillChargesForBoss(bossType);
        if (!nailCharges || nailCharges.nail <= 0) {
            if (typeof showFloatingText === "function") showFloatingText("❌ Навык «Ноготь» можно использовать только 2 раза за бой!", "#ff3333");
            return false;
        }
    }

    var boss = mbJohnnyTuskGetBossTarget(ctxB);
    var x = Number(ctxB.getHeartX()) || 200;
    var y = Number(ctxB.getHeartY()) || 400;
    var startX = boss ? Number(boss.x) : x;
    var startY = boss ? Number(boss.y) : y - 120;
    if (mbJohnnyTuskPointerAim && now - mbJohnnyTuskPointerAim.at < 1600) {
        startX = mbJohnnyTuskPointerAim.x;
        startY = mbJohnnyTuskPointerAim.y;
    }
    _superState.johnnyTuskAim = {
        x: Math.max(0, Math.min(400, startX)),
        y: Math.max(45, Math.min(500, startY)),
        contextType: ctxB.type,
        bossType: bossType,
        testUltimate: testUltimate,
        startedAt: now,
        slowUntil: now + 1500,
        targetSelected: false
    };
    if (typeof ctxB.spawnFloatingText === "function") {
        ctxB.spawnFloatingText(x, y - 34, "🎯 КОСНИСЬ АРЕНЫ, ЧТОБЫ ВЫБРАТЬ НАПРАВЛЕНИЕ", "#7ef3ff");
    }
    if (typeof playArenaSound === "function") playArenaSound(620, "sine", 0.16, 0.06);
    if (typeof updateSuperButton === "function") updateSuperButton();
    return true;
}
window.MBUseJohnnyTuskAct4 = useJohnnyTuskAct4;
window.MBGetJohnnyTuskCooldownRemaining = function () {
    return Math.max(0, Number(_superState.johnnyTuskCooldownUntil) - Date.now());
};

function tickJohnnyTuskAimMode(ctxB) {
    var aim = _superState && _superState.johnnyTuskAim;
    if (!aim) return;
    if (!ctxB || ctxB.type !== aim.contextType || !isJohnnyAct4CurrentMain()) {
        cancelJohnnyTuskAim(false);
    }
}

function tickJohnnyTuskProjectile(ctxB, dt) {
    var mark = _superState.johnnyTuskMark;
    if (mark && Date.now() >= Number(mark.expiresAt || 0)) _superState.johnnyTuskMark = null;
    var projectile = _superState.johnnyTuskProjectile;
    if (!projectile) return;
    if (!ctxB || ctxB.type !== projectile.contextType ||
        !isJohnnyAct4CurrentMain()) {
        _superState.johnnyTuskProjectile = null;
        return;
    }
    var step = Math.max(0, Math.min(0.06, Number(dt) || 0)) * projectile.speed;
    projectile.previousX = projectile.x;
    projectile.previousY = projectile.y;
    projectile.x += projectile.dirX * step;
    projectile.y += projectile.dirY * step;
    projectile.distance += step;
    projectile.rotation += dt * 24;
    projectile.trail.push({ x: projectile.x, y: projectile.y });
    if (projectile.trail.length > 12) projectile.trail.shift();

    var hazardLists = mbJohnnyTuskGetPathHazardLists(ctxB);
    var consumedHazards = [];
    for (var hazardListIndex = 0; hazardListIndex < hazardLists.length; hazardListIndex++) {
        projectile.destroyed += mbJohnnyTuskDestroyOnPath(ctxB, hazardLists[hazardListIndex],
            projectile.previousX, projectile.previousY, projectile.x, projectile.y, projectile, consumedHazards);
    }

    var boss = mbJohnnyTuskGetBossTarget(ctxB);
    if (boss && projectile.distance > 34) {
        var bossRadius = Math.max(16, Math.min(76, Number(boss.size || boss.radius) || 32));
        var distanceToBoss = mbJohnnyTuskDistanceToSegment(
            Number(boss.x) || 0, Number(boss.y) || 0,
            projectile.previousX, projectile.previousY, projectile.x, projectile.y
        );
        if (distanceToBoss <= projectile.radius + bossRadius * 0.72) {
            var bossHit = mbJohnnyTuskApplyBossHit(ctxB, boss);
            if (bossHit) {
                mbJohnnyTuskSpawnImpact(ctxB, Number(boss.x) || projectile.x, Number(boss.y) || projectile.y, "#ffe18a", 14);
                if (typeof ctxB.addShake === "function") ctxB.addShake(13);
                if (typeof ctxB.addFlash === "function") ctxB.addFlash(7, "#fff0a8");
            } else {
                mbJohnnyTuskSpawnImpact(ctxB, projectile.x, projectile.y, "#f4d36f", 8);
                if (typeof ctxB.spawnFloatingText === "function") ctxB.spawnFloatingText(projectile.x, projectile.y - 22, "ВРАЩЕНИЕ ОТБИТО!", "#e3d5a5");
            }
            _superState.johnnyTuskProjectile = null;
            if (typeof updateSuperButton === "function") updateSuperButton();
            return;
        }
    }
    if (projectile.distance >= projectile.maxDistance ||
        projectile.x < -24 || projectile.x > 424 || projectile.y < -24 || projectile.y > 524) {
        _superState.johnnyTuskProjectile = null;
    }
}

function mbJohnnyTuskIsAct4CardName(value) {
    var name = typeof value === "string" ? value : String(value && value.name || "");
    return /(?:Джонни\s+Джостар|Johnny\s+Joestar)/i.test(name) &&
        /Tusk\s*Act\s*[- ]?\s*4/i.test(name);
}
function isJohnnyAct4CurrentMain() {
    var candidates = [];
    try { if (typeof getMainCard === "function") candidates.push(getMainCard()); } catch (e) {}
    try { if (typeof getSuperMainCardForCurrentFight === "function") candidates.push(getSuperMainCardForCurrentFight()); } catch (e) {}
    try { if (typeof window.getMainCard === "function") candidates.push(window.getMainCard()); } catch (e) {}
    try {
        if (typeof window.getSecretHeartMainCardName === "function") {
            candidates.push(window.getSecretHeartMainCardName());
        }
    } catch (e) {}
    try {
        if (typeof team !== "undefined" && Array.isArray(team) &&
            typeof myCards !== "undefined" && Array.isArray(myCards) &&
            typeof mainCardIndex === "number" && mainCardIndex >= 0 && mainCardIndex < team.length) {
            candidates.push(myCards[team[mainCardIndex]]);
        }
    } catch (e) {}
    return candidates.some(mbJohnnyTuskIsAct4CardName);
}

var MB_JOHNNY_TUSK_NAIL_COOLDOWN_MS = 25000;
var MB_JOHNNY_TUSK_NAIL_MAX_USES = 2;
var MB_JOHNNY_TUSK_ESCAPE_COOLDOWN_MS = 20000;
var MB_JOHNNY_TUSK_ESCAPE_MAX_USES = 3;
var MB_JOHNNY_TUSK_ESCAPE_OPENING_MS = 780;
var MB_JOHNNY_TUSK_OUTSIDE_LIMIT_MS = 4000;
var MB_JOHNNY_TUSK_ACT3_TELEPORT_WINDUP_MS = 500;
var MB_JOHNNY_TUSK_OUTSIDE_DEPTH = 600;
var MB_JOHNNY_TUSK_ESCAPE_GATE_HALF = 48;

function mbJohnnyTuskEscapeGetContext() {
    var context = typeof getBossContext === "function" ? getBossContext() : null;
    if (!context) return null;
    var bossType = isUniqueBossActive();
    if (bossType !== null) return context;
    if (typeof arenaActive !== "undefined" && arenaActive) return context;
    return null;
}

function mbJohnnyTuskEscapeGetBounds(ctxB, radius) {
    if (!ctxB) return null;
    var r = Math.max(4, Number(radius) || 12);
    var type = String(ctxB.type || "arena");

    if (type === "antispiral" && typeof window.MBGetAntiSpiralBossBounds === "function") {
        try {
            var antiBounds = window.MBGetAntiSpiralBossBounds();
            if (antiBounds && Number.isFinite(Number(antiBounds.left)) &&
                Number.isFinite(Number(antiBounds.right)) &&
                Number.isFinite(Number(antiBounds.top)) &&
                Number.isFinite(Number(antiBounds.bottom))) {
                return {
                    left: Number(antiBounds.left),
                    right: Number(antiBounds.right),
                    top: Number(antiBounds.top),
                    bottom: Number(antiBounds.bottom)
                };
            }
        } catch (e) {}
    }

    if (type === "kaido") return { left: r, right: 400 - r, top: 32 + r, bottom: 478 - r };
    if (type === "stoneSuper") return { left: 20, right: 380, top: 35, bottom: 480 };
    if (type === "rwb") return { left: 16, right: 384, top: 0, bottom: 484 };
    if (type === "waystar" || type === "stone") return { left: 16, right: 384, top: 80, bottom: 484 };

    if (type === "arena" && typeof arenaCurrentWave !== "undefined" && arenaCurrentWave === 1500) {
        return {
            left: (400 - antiSpiralArenaWidth) / 2 + r,
            right: (400 + antiSpiralArenaWidth) / 2 - r,
            top: 55 + (445 - antiSpiralArenaHeight) / 2 + r,
            bottom: 500 - (445 - antiSpiralArenaHeight) / 2 - r
        };
    }
    return { left: r, right: 400 - r, top: r, bottom: 500 - r };
}

function mbJohnnyTuskEscapeClamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function mbJohnnyTuskEscapeIsOutsideSide(side, x, y, bounds) {
    if (side === "left") return x < bounds.left;
    if (side === "right") return x > bounds.right;
    if (side === "top") return y < bounds.top;
    return y > bounds.bottom;
}

function mbJohnnyTuskEscapeIsInsideSide(side, x, y, bounds) {
    // Re-entry must land inside the arena span, not jump across the whole field
    // and accidentally count as a crossing through the opposite wall.
    if (side === "left" || side === "right") {
        return x >= bounds.left && x <= bounds.right;
    }
    return y >= bounds.top && y <= bounds.bottom;
}

function mbJohnnyTuskEscapeIsWithinGate(state, side, x, y, radius) {
    var half = Math.max(0, MB_JOHNNY_TUSK_ESCAPE_GATE_HALF - Math.max(4, Number(radius) || 10));
    var tangent = side === "left" || side === "right" ? y : x;
    return Math.abs(tangent - Number(state.gateCenter || 0)) <= half;
}

// Синхронизируем визуальную анимацию и коллизию даже если tickSupers
// пропустил кадр: как только 780 мс прошли, проход действительно открыт.
function mbJohnnyTuskEscapeEnsureOpen(state) {
    if (state && state.phase === "opening" &&
        Date.now() - Number(state.startedAt || 0) >= MB_JOHNNY_TUSK_ESCAPE_OPENING_MS) {
        state.phase = "open";
    }
}

// Если игрок подходит к другой стороне, Tusk переносит проём к ней.
// Это сохраняет один проход, но не заставляет игрока угадывать заранее выбранное направление.
function mbJohnnyTuskEscapeRetargetGate(state, x, y, bounds, radius) {
    if (!state || state.phase !== "open" || !bounds) return;
    var r = Math.max(4, Number(radius) || 10);
    var threshold = r + 16;
    var candidates = [
        { side:"left", distance:x - bounds.left, center:y, min:bounds.top + MB_JOHNNY_TUSK_ESCAPE_GATE_HALF + r, max:bounds.bottom - MB_JOHNNY_TUSK_ESCAPE_GATE_HALF - r },
        { side:"right", distance:bounds.right - x, center:y, min:bounds.top + MB_JOHNNY_TUSK_ESCAPE_GATE_HALF + r, max:bounds.bottom - MB_JOHNNY_TUSK_ESCAPE_GATE_HALF - r },
        { side:"top", distance:y - bounds.top, center:x, min:bounds.left + MB_JOHNNY_TUSK_ESCAPE_GATE_HALF + r, max:bounds.right - MB_JOHNNY_TUSK_ESCAPE_GATE_HALF - r },
        { side:"bottom", distance:bounds.bottom - y, center:x, min:bounds.left + MB_JOHNNY_TUSK_ESCAPE_GATE_HALF + r, max:bounds.right - MB_JOHNNY_TUSK_ESCAPE_GATE_HALF - r }
    ];
    candidates.sort(function(a,b){ return a.distance - b.distance; });
    var nearest = candidates[0];
    if (!nearest || nearest.distance > threshold || nearest.side === state.side) return;
    state.side = nearest.side;
    state.gateCenter = mbJohnnyTuskEscapeClamp(nearest.center, nearest.min, nearest.max);
    state.bounds = bounds;
}

function mbJohnnyTuskEscapeReopenGate(state) {
    if (!state) return;
    state.phase = "open";
    state.escapedAt = 0;
    state.returnStartedAt = 0;
    state.returnPosition = null;
    state.returnLockX = null;
    state.returnLockY = null;
    if (typeof updateSuperButton === "function") updateSuperButton();
}

function mbJohnnyTuskEscapeTryMarkExited(state, side, x, y, bounds, radius) {
    if (!state || state.side !== side || !bounds) return false;
    var outside = mbJohnnyTuskEscapeIsOutsideSide(side, x, y, bounds);
    var inside = mbJohnnyTuskEscapeIsInsideSide(side, x, y, bounds);
    var withinGate = mbJohnnyTuskEscapeIsWithinGate(state, side, x, y, radius);

    if (state.phase === "open") {
        if (!outside || !withinGate) return false;
        state.phase = "escaped";
        state.escapedAt = Date.now();
        if (typeof updateSuperButton === "function") updateSuperButton();
        return true;
    }

    if (state.phase === "escaped") {
        // Once outside, the player may move along the exterior side of the wall.
        // Re-entry is a separate crossing and is accepted only through the same gap.
        if (outside) return true;
        if (inside && withinGate) {
            mbJohnnyTuskEscapeReopenGate(state);
            return true;
        }
    }

    if (state.phase === "returning") return outside;
    return false;
}

window.MBJohnnyTuskEscapeClampPositionForContext = function (contextType, x, y, radius, bounds) {
    var state = _superState && _superState.johnnyTuskEscape;
    if (!state || state.contextType !== String(contextType || "") || !isJohnnyAct4CurrentMain()) return null;

    var b = bounds || state.bounds;
    if (!b) return null;
    var r = Math.max(4, Number(radius) || 10);
    var px = Number(x), py = Number(y);
    if (!Number.isFinite(px) || !Number.isFinite(py)) return null;

    state.bounds = b;
    mbJohnnyTuskEscapeEnsureOpen(state);
    mbJohnnyTuskEscapeRetargetGate(state, px, py, b, r);

    if (state.phase === "returning") {
        return {
            x: Number.isFinite(Number(state.returnLockX)) ? Number(state.returnLockX) : px,
            y: Number.isFinite(Number(state.returnLockY)) ? Number(state.returnLockY) : py
        };
    }

    if (state.phase === "escaped") {
        var side = state.side;
        var outerInset = Math.max(2, r * 0.7);
        var withinGate = mbJohnnyTuskEscapeIsWithinGate(state, side, px, py, r);
        var outside = mbJohnnyTuskEscapeIsOutsideSide(side, px, py, b);
        var inside = mbJohnnyTuskEscapeIsInsideSide(side, px, py, b);

        if (side === "left" || side === "right") {
            py = mbJohnnyTuskEscapeClamp(py, b.top + r, b.bottom - r);
            if (outside) {
                px = side === "left"
                    ? mbJohnnyTuskEscapeClamp(px, -MB_JOHNNY_TUSK_OUTSIDE_DEPTH, b.left - 0.5)
                    : mbJohnnyTuskEscapeClamp(px, b.right + 0.5, 400 + MB_JOHNNY_TUSK_OUTSIDE_DEPTH);
            } else if (inside && withinGate) {
                mbJohnnyTuskEscapeReopenGate(state);
                px = mbJohnnyTuskEscapeClamp(px, b.left, b.right);
            } else {
                // Не даём войти сквозь невидимую часть стены.
                px = side === "left" ? b.left - 0.5 : b.right + 0.5;
            }
        } else {
            px = mbJohnnyTuskEscapeClamp(px, b.left + r, b.right - r);
            if (outside) {
                py = side === "top"
                    ? mbJohnnyTuskEscapeClamp(py, -MB_JOHNNY_TUSK_OUTSIDE_DEPTH, b.top - 0.5)
                    : mbJohnnyTuskEscapeClamp(py, b.bottom + 0.5, 500 + MB_JOHNNY_TUSK_OUTSIDE_DEPTH);
            } else if (inside && withinGate) {
                mbJohnnyTuskEscapeReopenGate(state);
                py = mbJohnnyTuskEscapeClamp(py, b.top, b.bottom);
            } else {
                py = side === "top" ? b.top - 0.5 : b.bottom + 0.5;
            }
        }
        return { x: px, y: py };
    }

    if (mbJohnnyTuskEscapeTryMarkExited(state, state.side, px, py, b, r)) {
        return { x: px, y: py };
    }

    // До пересечения и после повторного входа все стороны остаются физическими стенами.
    return {
        x: mbJohnnyTuskEscapeClamp(px, b.left, b.right),
        y: mbJohnnyTuskEscapeClamp(py, b.top, b.bottom)
    };
};

window.MBJohnnyTuskEscapeShouldSkipBoundary = function (contextType, side, x, y, radius, bounds) {
    var state = _superState && _superState.johnnyTuskEscape;
    if (!state || state.contextType !== String(contextType || "") || !isJohnnyAct4CurrentMain()) return false;

    var b = bounds || state.bounds;
    if (!b) return false;
    mbJohnnyTuskEscapeEnsureOpen(state);
    mbJohnnyTuskEscapeRetargetGate(state, Number(x) || 0, Number(y) || 0, b, Math.max(4, Number(radius) || 10));
    if (String(side || "") !== state.side) return false;
    var edge = String(side || "");
    var px = Number(x) || 0, py = Number(y) || 0;
    var outside = mbJohnnyTuskEscapeIsOutsideSide(edge, px, py, b);
    var inside = mbJohnnyTuskEscapeIsInsideSide(edge, px, py, b);
    var withinGate = mbJohnnyTuskEscapeIsWithinGate(state, edge, px, py, Math.max(4, Number(radius) || 10));

    if (state.phase === "open") {
        if (!outside || !withinGate) return false;
        state.phase = "escaped";
        state.escapedAt = Date.now();
        if (typeof updateSuperButton === "function") updateSuperButton();
        return true;
    }
    if (state.phase === "escaped") {
        if (outside) return true;
        if (inside && withinGate) {
            mbJohnnyTuskEscapeReopenGate(state);
            return true;
        }
    }
    if (state.phase === "returning") return outside;
    return false;
};

window.MBJohnnyTuskEscapeIsOutside = function () {
    var state = _superState && _superState.johnnyTuskEscape;
    return !!(state && (state.phase === "escaped" || state.phase === "returning") && isJohnnyAct4CurrentMain());
};

// Active Tusk Act 4 escape redirects player-fired projectiles through the exact gap.
window.MBJohnnyTuskEscapeGetProjectileMuzzle = function () {
    var state = _superState && _superState.johnnyTuskEscape;
    if (!state || state.phase !== "escaped" || !isJohnnyAct4CurrentMain() || !state.bounds) return null;
    var context = typeof getBossContext === "function" ? getBossContext() : null;
    if (!context || String(context.type || "") !== String(state.contextType || "")) return null;
    var playerX = Number(context.getHeartX && context.getHeartX());
    var playerY = Number(context.getHeartY && context.getHeartY());
    if (!Number.isFinite(playerX) || !Number.isFinite(playerY) ||
        !mbJohnnyTuskEscapeIsOutsideSide(state.side, playerX, playerY, state.bounds)) return null;
    var bounds = state.bounds;
    var center = Number(state.gateCenter);
    if (!Number.isFinite(center)) return null;
    if (state.side === "left") return { x: Number(bounds.left), y: center, angle: 0, side: "left" };
    if (state.side === "right") return { x: Number(bounds.right), y: center, angle: Math.PI, side: "right" };
    if (state.side === "top") return { x: center, y: Number(bounds.top), angle: Math.PI / 2, side: "top" };
    if (state.side === "bottom") return { x: center, y: Number(bounds.bottom), angle: -Math.PI / 2, side: "bottom" };
    return null;
};

window.MBGetJohnnyTuskEscapeUiState = function () {
    var state = _superState && _superState.johnnyTuskEscape;
    var context = mbJohnnyTuskEscapeGetContext();
    return {
        available: !!(isJohnnyAct4CurrentMain() && context),
        active: !!state,
        phase: state ? state.phase : "",
        escaped: !!(state && (state.phase === "escaped" || state.phase === "returning")),
        returning: !!(state && state.phase === "returning"),
        cooldownMs: Math.max(0, Number(_superState.johnnyTuskEscapeCooldownUntil || 0) - Date.now())
    };
};

// Read-only gate data used by the persistent Golden Steel Ball projectile.
window.MBGetJohnnyTuskEscapeState = function () {
    var state = _superState && _superState.johnnyTuskEscape;
    if (!state) return null;
    return {
        phase: String(state.phase || ""),
        side: String(state.side || ""),
        gateCenter: Number(state.gateCenter) || 0,
        gateHalf: MB_JOHNNY_TUSK_ESCAPE_GATE_HALF,
        bounds: state.bounds ? {
            left: Number(state.bounds.left), right: Number(state.bounds.right),
            top: Number(state.bounds.top), bottom: Number(state.bounds.bottom)
        } : null
    };
};

// Обычная текстовая кнопка второго навыка. Слот 2 соответствует клавише R.
function updateJohnnyTuskEscapeButton() {
    var button = document.getElementById("superBtn2");
    if (!button) return;

    var ui = window.MBGetJohnnyTuskEscapeUiState();
    var context = mbJohnnyTuskEscapeGetContext();
    var bossType = isUniqueBossActive();
    var show = !!(isJohnnyAct4CurrentMain() && context &&
        (bossType !== null || (typeof arenaActive !== "undefined" && arenaActive)));
    var uniqueMastery = bossType !== null && bossType !== "kaido";
    var testUltimate = !!(window.__mbBossTestMode && window.__mbBossTestAbilityMode === "ultimate");
    var card = getSuperMainCardForCurrentFight();
    var hasMastery = true;

    if (!testUltimate && uniqueMastery && typeof hasMasteryUniqueSuper === "function") {
        hasMastery = !!hasMasteryUniqueSuper(card);
    } else if (!testUltimate && typeof hasMasterySuper === "function") {
        hasMastery = !!hasMasterySuper(card);
    }

    var cooldown = Math.max(0, Number(ui.cooldownMs) || 0);
    var phaseAttack = bossType === null && typeof arenaPhase !== "undefined" && arenaPhase === "attack";
    var escapeChargeState = uniqueMastery && !testUltimate
        ? ensureJohnnyTuskSkillChargesForBoss(bossType) : null;
    var escapeUses = escapeChargeState ? escapeChargeState.escape : null;

    // Не оставляем на R рисунок от иконки другого персонажа.
    button.classList.remove("mb-super-icon", "mb-super-icon-cooldown", "mb-super-icon-empty", "mb-super-icon-ready");
    var oldArt = button.querySelector(".mb-super-icon-art");
    if (oldArt && oldArt.parentNode) oldArt.parentNode.removeChild(oldArt);
    button.style.removeProperty("--mb-super-icon-image");
    button.setAttribute("data-mb-skill-slot", "2");
    button.style.setProperty("display", show && hasMastery ? "inline-flex" : "none", "important");
    button.style.setProperty("visibility", show && hasMastery ? "visible" : "hidden", "important");
    button.style.setProperty("pointer-events", show && hasMastery ? "auto" : "none", "important");
    button.style.width = "auto";
    button.style.height = "auto";
    button.style.minWidth = "150px";
    button.style.minHeight = "42px";
    button.style.flex = "0 0 auto";
    button.style.padding = "8px 14px";
    button.style.boxSizing = "border-box";
    button.style.color = "#fff";
    button.style.fontSize = "13px";
    button.style.lineHeight = "1.2";
    button.style.whiteSpace = "normal";
    var escapeLabel = ui.returning ? "🌀 TUSK ACT 3 · ТЕЛЕПОРТ" :
        (ui.escaped ? "↗ ВНЕ АРЕНЫ" :
            (ui.active ? "🚪 ПРОХОД ОТКРЫТ" : "🌀 РАЗРЫВ АРЕНЫ [R]"));
    if (cooldown > 0) escapeLabel += " (" + Math.ceil(cooldown / 1000) + "с)";
    if (escapeUses !== null) escapeLabel += " [" + escapeUses + "/3]";
    button.textContent = escapeLabel;
    button.disabled = !show || !hasMastery || ui.active || cooldown > 0 || phaseAttack ||
        (escapeUses !== null && escapeUses <= 0);
    button.setAttribute("aria-label", "РАЗРЫВ АРЕНЫ [R]");
    button.title = "Перезарядка: 20 секунд. В бою с уникальным боссом можно использовать 3 раза. Через 4 секунды снаружи Tusk Act 3 телепортирует Джонни обратно.";
    button.style.background = ui.active
        ? "linear-gradient(135deg,#3b668a,#263c58)"
        : "linear-gradient(135deg,#3477a5,#203b63)";
    button.style.animation = button.disabled ? "none" : "superPulse 2s infinite";
}
window.MBUpdateJohnnyTuskEscapeButton = updateJohnnyTuskEscapeButton;

function mbJohnnyTuskEscapePlaySound() {
    try {
        if (!window.__mbJohnnyTuskEscapeAudio) {
            window.__mbJohnnyTuskEscapeAudio = new Audio("sound/tusk-chimimi.mp3");
            window.__mbJohnnyTuskEscapeAudio.preload = "auto";
        }
        var audio = window.__mbJohnnyTuskEscapeAudio;
        audio.pause();
        audio.currentTime = 0;
        var volume = 1;
        if (typeof arenaSettings !== "undefined" && arenaSettings) {
            if (Number.isFinite(Number(arenaSettings.volume))) volume *= Math.max(0, Math.min(1, Number(arenaSettings.volume)));
            if (Number.isFinite(Number(arenaSettings.soundVolume))) volume *= Math.max(0, Math.min(1, Number(arenaSettings.soundVolume)));
        }
        audio.volume = volume;
        var play = audio.play();
        if (play && play.catch) play.catch(function () {});
    } catch (e) {}
}

function useJohnnyTuskEscape() {
    var card = getSuperMainCardForCurrentFight();
    var context = mbJohnnyTuskEscapeGetContext();
    if (!mbJohnnyTuskIsAct4CardName(card) || !context ||
        typeof context.getHeartX !== "function" || typeof context.getHeartY !== "function") return false;

    var bossType = isUniqueBossActive();
    var uniqueMastery = bossType !== null && bossType !== "kaido";
    var testUltimate = !!(window.__mbBossTestMode && window.__mbBossTestAbilityMode === "ultimate");
    if (!testUltimate && uniqueMastery && typeof hasMasteryUniqueSuper === "function" && !hasMasteryUniqueSuper(card)) {
        if (typeof showFloatingText === "function") showFloatingText("Нужно мастерство 6★ для уникального босса!", "#ff3333");
        return false;
    }
    if (!testUltimate && !uniqueMastery && typeof hasMasterySuper === "function" && !hasMasterySuper(card)) {
        if (typeof showFloatingText === "function") showFloatingText("Нужно мастерство 5★!", "#ff3333");
        return false;
    }
    if (bossType === null && typeof arenaPhase !== "undefined" && arenaPhase === "attack" && !testUltimate) return false;
    if (uniqueMastery && !testUltimate) {
        var escapeCharges = ensureJohnnyTuskSkillChargesForBoss(bossType);
        if (!escapeCharges || escapeCharges.escape <= 0) {
            if (typeof showFloatingText === "function") showFloatingText("❌ Разрыв арены можно использовать только 3 раза за бой!", "#ff3333");
            return false;
        }
    }
    if (_superState.johnnyTuskEscape ||
        Date.now() < Number(_superState.johnnyTuskEscapeCooldownUntil || 0)) return false;

    var radius = Math.max(4, Number(context.getHeartSize && context.getHeartSize()) || 12);
    var bounds = mbJohnnyTuskEscapeGetBounds(context, radius);
    if (!bounds) return false;

    var x = Number(context.getHeartX()) || 200;
    var y = Number(context.getHeartY()) || 400;
    var sides = [
        { side: "left", distance: Math.abs(x - bounds.left) },
        { side: "right", distance: Math.abs(bounds.right - x) },
        { side: "top", distance: Math.abs(y - bounds.top) },
        { side: "bottom", distance: Math.abs(bounds.bottom - y) }
    ];

    // Во второй фазе Путеводной звезды движение только горизонтальное.
    if (context.type === "waystar" && typeof waystarState !== "undefined" && waystarState === "phase2") {
        sides = sides.filter(function (entry) {
            return entry.side === "left" || entry.side === "right";
        });
    }

    sides.sort(function (a, b) { return a.distance - b.distance; });
    var side = sides[0].side;
    var gateCenter = side === "left" || side === "right"
        ? mbJohnnyTuskEscapeClamp(
            y,
            bounds.top + MB_JOHNNY_TUSK_ESCAPE_GATE_HALF + radius,
            bounds.bottom - MB_JOHNNY_TUSK_ESCAPE_GATE_HALF - radius
        )
        : mbJohnnyTuskEscapeClamp(
            x,
            bounds.left + MB_JOHNNY_TUSK_ESCAPE_GATE_HALF + radius,
            bounds.right - MB_JOHNNY_TUSK_ESCAPE_GATE_HALF - radius
        );

    var now = Date.now();
    if (uniqueMastery && !testUltimate) {
        _superState.johnnyTuskEscapeUsesRemaining = Math.max(0,
            Number(_superState.johnnyTuskEscapeUsesRemaining) - 1);
    }
    _superState.johnnyTuskEscape = {
        contextType: String(context.type || "arena"),
        phase: "opening",
        side: side,
        gateCenter: gateCenter,
        startedAt: now,
        bounds: bounds,
        playerRadius: radius
    };
    _superState.johnnyTuskEscapeCooldownUntil = now + MB_JOHNNY_TUSK_ESCAPE_COOLDOWN_MS;
    mbJohnnyTuskEscapePlaySound();
    if (typeof updateSuperButton === "function") updateSuperButton();
    return true;
}
window.MBUseJohnnyTuskEscape = useJohnnyTuskEscape;

function mbJohnnyTuskEscapeGetReturnPosition(state, context) {
    var bounds = state && state.bounds;
    if (!bounds || !context) return null;
    var radius = Math.max(4, Number(state.playerRadius) || 12);
    var inset = radius + 8;
    var x = Number(context.getHeartX());
    var y = Number(context.getHeartY());
    if (!Number.isFinite(x)) x = 200;
    if (!Number.isFinite(y)) y = 400;

    if (state.side === "left") {
        x = bounds.left + inset;
        y = mbJohnnyTuskEscapeClamp(Number(state.gateCenter) || y, bounds.top + radius + 2, bounds.bottom - radius - 2);
    } else if (state.side === "right") {
        x = bounds.right - inset;
        y = mbJohnnyTuskEscapeClamp(Number(state.gateCenter) || y, bounds.top + radius + 2, bounds.bottom - radius - 2);
    } else if (state.side === "top") {
        x = mbJohnnyTuskEscapeClamp(Number(state.gateCenter) || x, bounds.left + radius + 2, bounds.right - radius - 2);
        y = bounds.top + inset;
    } else {
        x = mbJohnnyTuskEscapeClamp(Number(state.gateCenter) || x, bounds.left + radius + 2, bounds.right - radius - 2);
        y = bounds.bottom - inset;
    }
    return { x: x, y: y };
}

function mbJohnnyTuskEscapeFinishTeleport(state, context) {
    if (!state || !context || typeof context.setHeartX !== "function" ||
        typeof context.setHeartY !== "function") return false;
    var target = state.returnPosition || mbJohnnyTuskEscapeGetReturnPosition(state, context);
    if (!target) return false;

    try {
        context.setHeartX(target.x);
        context.setHeartY(target.y);
        if (typeof context.clampHeart === "function") context.clampHeart();
    } catch (e) {
        return false;
    }

    _superState.johnnyTuskEscape = null;
    if (typeof context.addFlash === "function") context.addFlash(9, "#f18bd1");
    if (typeof context.addShake === "function") context.addShake(7);
    if (typeof context.spawnFloatingText === "function") {
        context.spawnFloatingText(target.x, target.y - 28, "TUSK ACT 3 · ТЕЛЕПОРТАЦИЯ", "#f7a5dc");
    }
    if (typeof updateSuperButton === "function") updateSuperButton();
    return true;
}

function tickJohnnyTuskEscape(context) {
    var state = _superState && _superState.johnnyTuskEscape;
    if (!state) return;
    if (!context || String(context.type || "arena") !== state.contextType || !isJohnnyAct4CurrentMain()) {
        _superState.johnnyTuskEscape = null;
        return;
    }

    var now = Date.now();
    if (state.phase === "opening" && now - state.startedAt >= MB_JOHNNY_TUSK_ESCAPE_OPENING_MS) {
        state.phase = "open";
    }

    if (state.phase === "escaped") {
        var escapedAt = Number(state.escapedAt) || now;
        var elapsed = Math.max(0, now - escapedAt);
        // ACT3 начинает появляться за полсекунды до конца лимита,
        // чтобы телепортация завершилась ровно через 4 секунды снаружи.
        if (elapsed >= MB_JOHNNY_TUSK_OUTSIDE_LIMIT_MS - MB_JOHNNY_TUSK_ACT3_TELEPORT_WINDUP_MS) {
            state.phase = "returning";
            state.returnStartedAt = now;
            state.returnLockX = Number(context.getHeartX()) || 200;
            state.returnLockY = Number(context.getHeartY()) || 400;
            state.returnPosition = mbJohnnyTuskEscapeGetReturnPosition(state, context);
            if (typeof context.spawnFloatingText === "function") {
                context.spawnFloatingText(
                    Number(context.getHeartX()) || 200,
                    (Number(context.getHeartY()) || 400) - 30,
                    "TUSK ACT 3 · ВОЗВРАЩЕНИЕ",
                    "#f7a5dc"
                );
            }
        }
    }

    if (state.phase === "returning" &&
        now - Number(state.returnStartedAt || now) >= MB_JOHNNY_TUSK_ACT3_TELEPORT_WINDUP_MS) {
        mbJohnnyTuskEscapeFinishTeleport(state, context);
    }
}

window.MBJohnnyTuskEscapeStrokeBorder = function (ctx, contextType, x, y, width, height) {
    if (!ctx) return;
    var state = _superState && _superState.johnnyTuskEscape;
    if (!state || state.contextType !== String(contextType || "") ||
        !isJohnnyAct4CurrentMain() ||
        ["opening", "open", "escaped", "returning"].indexOf(state.phase) < 0) {
        ctx.strokeRect(x, y, width, height);
        return;
    }

    var progress = state.phase === "opening"
        ? Math.max(0, Math.min(1, (Date.now() - state.startedAt) / MB_JOHNNY_TUSK_ESCAPE_OPENING_MS))
        : 1;
    progress = progress * progress * (3 - 2 * progress);
    var halfGap = MB_JOHNNY_TUSK_ESCAPE_GATE_HALF * progress;
    if (halfGap < 0.5) {
        ctx.strokeRect(x, y, width, height);
        return;
    }

    var left = x, right = x + width, top = y, bottom = y + height;
    var center = Number(state.gateCenter) || 0;
    ctx.beginPath();

    // Участки стены не просто исчезают: Tusk физически оттягивает их концы в стороны.
    var pushApart = 13 * progress;
    function horizontalLine(edgeY, gapActive) {
        if (gapActive) {
            var gapCenter = Math.max(left + halfGap + pushApart, Math.min(right - halfGap - pushApart, center));
            ctx.moveTo(left, edgeY);
            ctx.lineTo(gapCenter - halfGap - pushApart, edgeY);
            ctx.moveTo(gapCenter + halfGap + pushApart, edgeY);
            ctx.lineTo(right, edgeY);
        } else {
            ctx.moveTo(left, edgeY);
            ctx.lineTo(right, edgeY);
        }
    }

    function verticalLine(edgeX, gapActive) {
        if (gapActive) {
            var gapCenter = Math.max(top + halfGap + pushApart, Math.min(bottom - halfGap - pushApart, center));
            ctx.moveTo(edgeX, top);
            ctx.lineTo(edgeX, gapCenter - halfGap - pushApart);
            ctx.moveTo(edgeX, gapCenter + halfGap + pushApart);
            ctx.lineTo(edgeX, bottom);
        } else {
            ctx.moveTo(edgeX, top);
            ctx.lineTo(edgeX, bottom);
        }
    }

    horizontalLine(top, state.side === "top");
    horizontalLine(bottom, state.side === "bottom");
    verticalLine(left, state.side === "left");
    verticalLine(right, state.side === "right");
    ctx.stroke();
};

// Для арен без видимой рамки показываем только два коротких фрагмента
// существующей границы около прохода. Полную новую рамку не создаём.
function mbJohnnyTuskEscapeDrawLocalBoundary(ctx, state, progress) {
    var visibleFrameContexts = {
        arena: true,
        waystar: true,
        stone: true,
        stoneSuper: true,
        antispiral: true,
        rwb: true
    };
    if (visibleFrameContexts[state.contextType]) return;

    var b = state.bounds;
    if (!b) return;
    var gap = MB_JOHNNY_TUSK_ESCAPE_GATE_HALF * progress;
    if (gap < 2) return;

    var spread = 13 * progress;
    var tangentX = state.side === "top" || state.side === "bottom" ? 1 : 0;
    var tangentY = tangentX ? 0 : 1;
    var edgeX = state.side === "left" ? b.left :
        state.side === "right" ? b.right : Number(state.gateCenter) || 0;
    var edgeY = state.side === "top" ? b.top :
        state.side === "bottom" ? b.bottom : Number(state.gateCenter) || 0;
    var segmentLength = 28;
    var centerX = state.side === "left" || state.side === "right" ? edgeX : Number(state.gateCenter) || 0;
    var centerY = state.side === "top" || state.side === "bottom" ? edgeY : Number(state.gateCenter) || 0;

    ctx.save();
    ctx.globalAlpha = 0.5 + progress * 0.45;
    ctx.lineCap = "square";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#77eaff";
    ctx.shadowColor = "#48dfff";
    ctx.shadowBlur = 9;
    ctx.beginPath();
    ctx.moveTo(centerX - tangentX * (gap + spread + 5), centerY - tangentY * (gap + spread + 5));
    ctx.lineTo(centerX - tangentX * (gap + spread + segmentLength), centerY - tangentY * (gap + spread + segmentLength));
    ctx.moveTo(centerX + tangentX * (gap + spread + 5), centerY + tangentY * (gap + spread + 5));
    ctx.lineTo(centerX + tangentX * (gap + spread + segmentLength), centerY + tangentY * (gap + spread + segmentLength));
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.globalAlpha *= 0.8;
    ctx.strokeStyle = "#f4d58c";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(centerX - tangentX * (gap + 5), centerY - tangentY * (gap + 5));
    ctx.lineTo(centerX - tangentX * (gap + segmentLength), centerY - tangentY * (gap + segmentLength));
    ctx.moveTo(centerX + tangentX * (gap + 5), centerY + tangentY * (gap + 5));
    ctx.lineTo(centerX + tangentX * (gap + segmentLength), centerY + tangentY * (gap + segmentLength));
    ctx.stroke();
    ctx.restore();
}

// Модель Tusk Act 4 имеет размер 1,5 обычного сердца.
// Розовые руки рисуются отдельно и анимированно отталкивают края прохода.
function mbJohnnyTuskEscapeDrawStand(ctx, state, progress) {
    var image = null;
    var imagePath = "Model/Без названия29_20270101151713.png";
    try {
        if (typeof window.getPreloadedImage === "function") {
            image = window.getPreloadedImage("tuskAct4Model", imagePath);
        } else {
            if (!window.__mbJohnnyTuskAct4EscapeImage) {
                window.__mbJohnnyTuskAct4EscapeImage = new Image();
                window.__mbJohnnyTuskAct4EscapeImage.src = imagePath;
            }
            image = window.__mbJohnnyTuskAct4EscapeImage;
        }
    } catch (e) {
        return;
    }
    if (!image || !image.complete || !(image.naturalWidth > 0) || !(image.naturalHeight > 0)) return;

    var b = state.bounds;
    if (!b || state.phase === "escaped" || state.phase === "returning") return;

    var edgeX = 0, edgeY = 0, inwardX = 0, inwardY = 0;
    var tangentX = 0, tangentY = 0, rotation = 0;
    if (state.side === "left") {
        edgeX = b.left; edgeY = state.gateCenter; inwardX = 1; tangentY = 1; rotation = -Math.PI / 2;
    } else if (state.side === "right") {
        edgeX = b.right; edgeY = state.gateCenter; inwardX = -1; tangentY = 1; rotation = Math.PI / 2;
    } else if (state.side === "top") {
        edgeX = state.gateCenter; edgeY = b.top; inwardY = 1; tangentX = 1;
    } else {
        edgeX = state.gateCenter; edgeY = b.bottom; inwardY = -1; tangentX = 1; rotation = Math.PI;
    }

    var approach = 22;
    var centerX = edgeX + inwardX * approach;
    var centerY = edgeY + inwardY * approach;
    var heartRadius = Math.max(8, Number(state.playerRadius) || 12);
    var maxDimension = heartRadius * 3; // диаметр обычного сердца × 1,5
    var ratio = image.naturalWidth / image.naturalHeight;
    var drawWidth = maxDimension;
    var drawHeight = drawWidth / ratio;
    if (drawHeight > maxDimension) {
        drawHeight = maxDimension;
        drawWidth = drawHeight * ratio;
    }

    var bob = Math.sin(Date.now() / 95) * 1.1;
    centerX += inwardX * bob;
    centerY += inwardY * bob;
    var reach = 9 + progress * (MB_JOHNNY_TUSK_ESCAPE_GATE_HALF - 8);
    var shoulderOffset = Math.min(7, drawWidth * 0.18);
    var shoulder1X = centerX - tangentX * shoulderOffset + inwardX * 1;
    var shoulder1Y = centerY - tangentY * shoulderOffset + inwardY * 1;
    var shoulder2X = centerX + tangentX * shoulderOffset + inwardX * 1;
    var shoulder2Y = centerY + tangentY * shoulderOffset + inwardY * 1;
    var hand1X = edgeX - tangentX * reach + inwardX * 2;
    var hand1Y = edgeY - tangentY * reach + inwardY * 2;
    var hand2X = edgeX + tangentX * reach + inwardX * 2;
    var hand2Y = edgeY + tangentY * reach + inwardY * 2;
    var armWave = Math.sin(Date.now() / 70) * 1.5;

    ctx.save();
    ctx.globalAlpha = 0.98;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.shadowColor = "#e95aa9";
    ctx.shadowBlur = 7;

    function drawArm(sx, sy, hx, hy, sign) {
        var endX = hx + tangentX * sign * armWave;
        var endY = hy + tangentY * sign * armWave;
        var c1x = sx + tangentX * sign * 13 + inwardX * 7;
        var c1y = sy + tangentY * sign * 13 + inwardY * 7;
        var c2x = endX - tangentX * sign * 8 + inwardX * 4;
        var c2y = endY - tangentY * sign * 8 + inwardY * 4;

        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.bezierCurveTo(c1x, c1y, c2x, c2y, endX, endY);
        ctx.strokeStyle = "#852957";
        ctx.lineWidth = 8;
        ctx.stroke();
        ctx.strokeStyle = "#f08bc0";
        ctx.lineWidth = 5.6;
        ctx.stroke();
        ctx.strokeStyle = "#ffd0e8";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Кисть с короткими пальцами, упирающимися в раздвигаемый край.
        ctx.save();
        ctx.translate(endX, endY);
        ctx.rotate(Math.atan2(tangentY * sign, tangentX * sign));
        ctx.fillStyle = "#f49acb";
        ctx.strokeStyle = "#8b315f";
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.ellipse(0, 0, 6, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.lineWidth = 1.6;
        for (var finger = -1; finger <= 1; finger++) {
            ctx.beginPath();
            ctx.moveTo(2, finger * 2.2);
            ctx.lineTo(7 + Math.max(0, progress - 0.5) * 3, finger * 3.3);
            ctx.stroke();
        }
        ctx.restore();
    }

    // Руки рисуются позади модели, ладони доходят до концов раздвигаемой стены.
    drawArm(shoulder1X, shoulder1Y, hand1X, hand1Y, -1);
    drawArm(shoulder2X, shoulder2Y, hand2X, hand2Y, 1);

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(rotation);
    var scale = 1 + Math.sin(Date.now() / 110) * 0.018;
    ctx.scale(scale, scale);
    ctx.shadowColor = "#f07dbb";
    ctx.shadowBlur = 8;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(image, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
    ctx.restore();
    ctx.restore();
}
function mbJohnnyTuskEscapeDrawAct3Teleport(ctx, state, ctxB) {
    var image = null;
    var imagePath = "Model/Без названия29_20270101154329.png";
    try {
        if (typeof window.getPreloadedImage === "function") {
            image = window.getPreloadedImage("tuskAct3Model", imagePath);
        } else {
            if (!window.__mbJohnnyTuskAct3TeleportImage) {
                window.__mbJohnnyTuskAct3TeleportImage = new Image();
                window.__mbJohnnyTuskAct3TeleportImage.src = imagePath;
            }
            image = window.__mbJohnnyTuskAct3TeleportImage;
        }
    } catch (e) {
        return;
    }
    if (!image || !image.complete || !(image.naturalWidth > 0) || !(image.naturalHeight > 0)) return;

    var playerX = Number(ctxB.getHeartX()) || 200;
    var playerY = Number(ctxB.getHeartY()) || 400;
    var visiblePosition = window.MBJohnnyTuskEscapeGetVisiblePlayerPosition(
        state.contextType, playerX, playerY, Number(ctxB.getHeartSize && ctxB.getHeartSize()) || 12
    );
    if (visiblePosition) {
        playerX = visiblePosition.x;
        playerY = visiblePosition.y;
    }
    var elapsed = Math.max(0, Date.now() - Number(state.returnStartedAt || Date.now()));
    var progress = Math.max(0, Math.min(1, elapsed / MB_JOHNNY_TUSK_ACT3_TELEPORT_WINDUP_MS));
    var fadeIn = Math.min(1, progress * 5);
    var pulse = 1 + Math.sin(Date.now() / 55) * 0.045;
    var standX = playerX + (state.side === "left" || state.side === "top" ? 27 : -27);
    var standY = playerY + (state.side === "top" ? 12 : (state.side === "bottom" ? -12 : -3));

    var maxWidth = 42;
    var maxHeight = 58;
    var ratio = image.naturalWidth / image.naturalHeight;
    var drawWidth = maxWidth;
    var drawHeight = drawWidth / ratio;
    if (drawHeight > maxHeight) {
        drawHeight = maxHeight;
        drawWidth = drawHeight * ratio;
    }

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.35 + progress * 0.3;
    ctx.strokeStyle = "#ee91d4";
    ctx.shadowColor = "#f36ac6";
    ctx.shadowBlur = 14;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(playerX, playerY, 12 + progress * 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha *= 0.75;
    ctx.beginPath();
    ctx.arc(playerX, playerY, 20 + progress * 9, -Date.now() / 160, -Date.now() / 160 + Math.PI * 1.55);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.96 * fadeIn;
    ctx.shadowColor = "#ec89d2";
    ctx.shadowBlur = 9;
    ctx.translate(standX, standY);
    ctx.scale(pulse, pulse);
    ctx.drawImage(image, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
    ctx.restore();
}

window.MBJohnnyTuskEscapeNeedsForeground = function (contextType) {
    var state = _superState && _superState.johnnyTuskEscape;
    if (!state || state.contextType !== String(contextType || "") ||
        !isJohnnyAct4CurrentMain() || (state.phase !== "escaped" && state.phase !== "returning")) return false;
    var context = typeof getBossContext === "function" ? getBossContext() : null;
    if (!context || context.type !== state.contextType) return false;
    var x = Number(context.getHeartX()), y = Number(context.getHeartY()), b = state.bounds;
    return !!(b && mbJohnnyTuskEscapeIsOutsideSide(state.side, x, y, b));
};

// Рисует Джонни последним поверх затемняющих слоёв внешней области.
window.MBJohnnyTuskEscapeGetVisiblePlayerPosition = function (contextType, x, y, radius) {
    var state = _superState && _superState.johnnyTuskEscape;
    if (!state || state.contextType !== String(contextType || "") ||
        (state.phase !== "escaped" && state.phase !== "returning")) return { x: x, y: y };
    var px = Number(x), py = Number(y);
    if (!Number.isFinite(px) || !Number.isFinite(py)) return null;
    // The player is rendered at the real world position. A separate transparent
    // DOM canvas extends beyond the arena canvas so the sprite is not clipped.
    return { x: px, y: py };
};
function mbJohnnyTuskEscapeHideExternalPlayer() {
    var overlay = window.__mbJohnnyTuskEscapeExternalCanvas;
    if (overlay) overlay.style.display = "none";
}

window.MBDrawJohnnyTuskEscapeExternalPlayer = function (context) {
    var state = _superState && _superState.johnnyTuskEscape;
    var isEscaped = !!(state && (state.phase === "escaped" || state.phase === "returning") &&
        isJohnnyAct4CurrentMain());
    if (!isEscaped) {
        mbJohnnyTuskEscapeHideExternalPlayer();
        return false;
    }

    var ctxB = context || (typeof getBossContext === "function" ? getBossContext() : null);
    if (!ctxB || String(ctxB.type || "") !== String(state.contextType || "")) {
        mbJohnnyTuskEscapeHideExternalPlayer();
        return false;
    }

    var arenaCanvas = document.getElementById("arenaCanvas");
    if (!arenaCanvas || !arenaCanvas.getBoundingClientRect) {
        mbJohnnyTuskEscapeHideExternalPlayer();
        return false;
    }
    var rect = arenaCanvas.getBoundingClientRect();
    var logicalWidth = Number(arenaCanvas.width) || 400;
    var logicalHeight = Number(arenaCanvas.height) || 500;
    var clientWidth = Number(arenaCanvas.clientWidth) || logicalWidth;
    var clientHeight = Number(arenaCanvas.clientHeight) || logicalHeight;
    var borderScaleX = rect.width / (Number(arenaCanvas.offsetWidth) || rect.width);
    var borderScaleY = rect.height / (Number(arenaCanvas.offsetHeight) || rect.height);
    var scaleX = clientWidth / logicalWidth * borderScaleX;
    var scaleY = clientHeight / logicalHeight * borderScaleY;
    if (!(rect.width > 0) || !(rect.height > 0) || !(scaleX > 0) || !(scaleY > 0)) {
        mbJohnnyTuskEscapeHideExternalPlayer();
        return false;
    }

    var x = Number(ctxB.getHeartX()), y = Number(ctxB.getHeartY());
    var size = Math.max(5, Number(ctxB.getHeartSize && ctxB.getHeartSize()) || 12);
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
        mbJohnnyTuskEscapeHideExternalPlayer();
        return false;
    }

    var overlay = window.__mbJohnnyTuskEscapeExternalCanvas;
    if (!overlay) {
        overlay = document.createElement("canvas");
        overlay.id = "mbJohnnyTuskEscapeExternalCanvas";
        overlay.setAttribute("aria-hidden", "true");
        overlay.style.position = "fixed";
        overlay.style.pointerEvents = "none";
        overlay.style.margin = "0";
        overlay.style.padding = "0";
        overlay.style.border = "0";
        overlay.style.borderRadius = "0";
        overlay.style.background = "transparent";
        overlay.style.boxShadow = "none";
        overlay.style.maxWidth = "none";
        overlay.style.maxHeight = "none";
        overlay.style.transform = "none";
        overlay.style.zIndex = "2147483000";
        document.body.appendChild(overlay);
        window.__mbJohnnyTuskEscapeExternalCanvas = overlay;
    }

    var logicalOverlaySize = 64;
    var dpr = Math.max(1, Math.min(3, Number(window.devicePixelRatio) || 1));
    var cssWidth = logicalOverlaySize * scaleX;
    var cssHeight = logicalOverlaySize * scaleY;
    var backingWidth = Math.max(1, Math.round(cssWidth * dpr));
    var backingHeight = Math.max(1, Math.round(cssHeight * dpr));
    if (overlay.width !== backingWidth) overlay.width = backingWidth;
    if (overlay.height !== backingHeight) overlay.height = backingHeight;

    var contentLeft = rect.left + (Number(arenaCanvas.clientLeft) || 0) * borderScaleX;
    var contentTop = rect.top + (Number(arenaCanvas.clientTop) || 0) * borderScaleY;
    overlay.style.left = (contentLeft + x * scaleX - cssWidth / 2) + "px";
    overlay.style.top = (contentTop + y * scaleY - cssHeight / 2) + "px";
    overlay.style.width = cssWidth + "px";
    overlay.style.height = cssHeight + "px";
    overlay.style.display = "block";

    var overlayCtx = overlay.getContext("2d");
    if (!overlayCtx) {
        mbJohnnyTuskEscapeHideExternalPlayer();
        return false;
    }
    overlayCtx.setTransform(dpr * scaleX, 0, 0, dpr * scaleY,
        dpr * logicalOverlaySize / 2 * scaleX,
        dpr * logicalOverlaySize / 2 * scaleY);
    overlayCtx.clearRect(-logicalOverlaySize / 2, -logicalOverlaySize / 2,
        logicalOverlaySize, logicalOverlaySize);
    overlayCtx.save();
    overlayCtx.globalAlpha = 1;
    overlayCtx.globalCompositeOperation = "source-over";
    overlayCtx.shadowColor = "#ff91d2";
    overlayCtx.shadowBlur = 8;
    overlayCtx.strokeStyle = "rgba(255,224,246,.98)";
    overlayCtx.lineWidth = 1.6;
    overlayCtx.beginPath();
    overlayCtx.arc(0, 0, size + 2.5, 0, Math.PI * 2);
    overlayCtx.stroke();

    var drawn = false;
    if (typeof window.drawSecretHeartTexture === "function") {
        try {
            drawn = window.drawSecretHeartTexture(overlayCtx, 0, 0, size,
                "Джонни Джостар (Tusk Act 4)", {
                    rotation: 0,
                    facingRight: state.side !== "right",
                    moving: true,
                    damaged: false
                }) !== false;
        } catch (_e) {}
    }
    if (!drawn) {
        overlayCtx.shadowColor = "#ff79bf";
        overlayCtx.shadowBlur = 8;
        overlayCtx.fillStyle = "#ff9bcf";
        overlayCtx.strokeStyle = "#ffe4f2";
        overlayCtx.lineWidth = 1.4;
        overlayCtx.beginPath();
        overlayCtx.moveTo(0, size * 0.62);
        overlayCtx.bezierCurveTo(-size * 0.28, size * 0.35, -size, -size * 0.1, -size * 0.78, -size * 0.62);
        overlayCtx.bezierCurveTo(-size * 0.55, -size * 1.05, -size * 0.12, -size * 0.93, 0, -size * 0.48);
        overlayCtx.bezierCurveTo(size * 0.14, -size * 0.95, size * 0.75, -size * 1.04, size * 0.9, -size * 0.52);
        overlayCtx.bezierCurveTo(size * 1.08, -size * 0.02, size * 0.28, size * 0.42, 0, size * 0.62);
        overlayCtx.closePath();
        overlayCtx.fill();
        overlayCtx.stroke();
    }
    if (typeof window.MBDrawGurrenHeadDrill === "function" &&
        typeof _superState !== "undefined" && _superState.gurrenTransformed) {
        try { window.MBDrawGurrenHeadDrill(overlayCtx, 0, 0, 1); } catch (_e) {}
    }
    overlayCtx.restore();
    return true;
};


window.MBDrawJohnnyTuskEscapePlayerOverlay = function (targetCtx, contextType) {
    if (!targetCtx || !window.MBJohnnyTuskEscapeNeedsForeground(contextType)) return false;
    var context = typeof getBossContext === "function" ? getBossContext() : null;
    if (!context || context.type !== String(contextType || "")) return false;
    var x = Number(context.getHeartX()), y = Number(context.getHeartY());
    var size = Math.max(5, Number(context.getHeartSize && context.getHeartSize()) || 12);
    var visiblePosition = window.MBJohnnyTuskEscapeGetVisiblePlayerPosition(
        contextType, x, y, size
    );
    if (!visiblePosition) return false;
    x = visiblePosition.x;
    y = visiblePosition.y;

    targetCtx.save();
    targetCtx.globalAlpha = 1;
    targetCtx.globalCompositeOperation = "source-over";
    targetCtx.shadowColor = "#ff91d2";
    targetCtx.shadowBlur = 10;
    targetCtx.strokeStyle = "rgba(255,224,246,.98)";
    targetCtx.lineWidth = 1.6;
    targetCtx.beginPath();
    targetCtx.arc(x, y, size + 2.5, 0, Math.PI * 2);
    targetCtx.stroke();

    targetCtx.translate(x, y);
    var drawn = false;
    if (typeof window.drawSecretHeartTexture === "function") {
        try {
            drawn = window.drawSecretHeartTexture(
                targetCtx, 0, 0, size, "Джонни Джостар (Tusk Act 4)",
                { rotation: 0, damaged: false, moving: false, facingRight: true }
            ) !== false;
        } catch (e) {}
    }
    if (!drawn) {
        targetCtx.shadowColor = "#ff79bf";
        targetCtx.shadowBlur = 9;
        targetCtx.fillStyle = "#ff9bcf";
        targetCtx.strokeStyle = "#ffe4f2";
        targetCtx.lineWidth = 1.4;
        targetCtx.beginPath();
        targetCtx.moveTo(0, size * 0.62);
        targetCtx.bezierCurveTo(-size * 0.28, size * 0.35, -size, -size * 0.1, -size * 0.78, -size * 0.62);
        targetCtx.bezierCurveTo(-size * 0.55, -size * 1.05, -size * 0.12, -size * 0.93, 0, -size * 0.48);
        targetCtx.bezierCurveTo(size * 0.14, -size * 0.95, size * 0.75, -size * 1.04, size * 0.9, -size * 0.52);
        targetCtx.bezierCurveTo(size * 1.08, -size * 0.02, size * 0.28, size * 0.42, 0, size * 0.62);
        targetCtx.closePath();
        targetCtx.fill();
        targetCtx.stroke();
    }
    targetCtx.restore();
    return true;
};

function renderJohnnyTuskEscape(targetCtx, ctxB) {
    if (!targetCtx || !ctxB) return;
    var state = _superState && _superState.johnnyTuskEscape;
    if (!state || state.contextType !== String(ctxB.type || "") ||
        !isJohnnyAct4CurrentMain()) {
        mbJohnnyTuskEscapeHideExternalPlayer();
        return;
    }

    if (state.phase === "escaped" || state.phase === "returning") {
        window.MBDrawJohnnyTuskEscapeExternalPlayer(ctxB);
    } else {
        mbJohnnyTuskEscapeHideExternalPlayer();
    }

    if (state.phase === "returning") {
        mbJohnnyTuskEscapeDrawLocalBoundary(targetCtx, state, 1);
        mbJohnnyTuskEscapeDrawAct3Teleport(targetCtx, state, ctxB);
        return;
    }
    if (state.phase === "escaped") {
        mbJohnnyTuskEscapeDrawLocalBoundary(targetCtx, state, 1);
        return;
    }

    var progress = state.phase === "opening"
        ? Math.max(0, Math.min(1, (Date.now() - state.startedAt) / MB_JOHNNY_TUSK_ESCAPE_OPENING_MS))
        : 1;
    progress = progress * progress * (3 - 2 * progress);

    mbJohnnyTuskEscapeDrawLocalBoundary(targetCtx, state, progress);
    mbJohnnyTuskEscapeDrawStand(targetCtx, state, progress);
}

function renderJohnnyTuskEffects(targetCtx, ctxB) {
    if (!targetCtx || !ctxB) return;
    var aim = _superState.johnnyTuskAim;
    if (aim && aim.contextType === ctxB.type) {
        var aimX = Math.max(0, Math.min(400, Number(aim.x) || 0));
        var aimY = Math.max(45, Math.min(500, Number(aim.y) || 45));
        var heartX = Number(ctxB.getHeartX()) || 200;
        var heartY = Number(ctxB.getHeartY()) || 400;
        var progress = Math.max(0, Math.min(1, (Date.now() - Number(aim.startedAt || Date.now())) / 1500));
        targetCtx.save();
        targetCtx.globalCompositeOperation = "lighter";
        targetCtx.globalAlpha = 0.82;
        targetCtx.strokeStyle = "#76f4ff";
        targetCtx.shadowColor = "#53edff";
        targetCtx.shadowBlur = 12;
        targetCtx.lineWidth = 1.6;
        targetCtx.setLineDash([5, 5]);
        targetCtx.beginPath();
        targetCtx.moveTo(heartX, heartY);
        targetCtx.lineTo(aimX, aimY);
        targetCtx.stroke();
        targetCtx.setLineDash([]);
        var reticlePulse = 1 + Math.sin(performance.now() / 75) * 0.08;
        targetCtx.beginPath();
        targetCtx.arc(aimX, aimY, 11 * reticlePulse, 0, Math.PI * 2);
        targetCtx.stroke();
        targetCtx.beginPath();
        targetCtx.moveTo(aimX - 18, aimY); targetCtx.lineTo(aimX - 5, aimY);
        targetCtx.moveTo(aimX + 5, aimY); targetCtx.lineTo(aimX + 18, aimY);
        targetCtx.moveTo(aimX, aimY - 18); targetCtx.lineTo(aimX, aimY - 5);
        targetCtx.moveTo(aimX, aimY + 5); targetCtx.lineTo(aimX, aimY + 18);
        targetCtx.stroke();
        targetCtx.globalAlpha = 0.95;
        targetCtx.fillStyle = "rgba(1,8,20,.9)";
        targetCtx.fillRect(92, 78, 216, 19);
        targetCtx.strokeStyle = "#76f4ff";
        targetCtx.strokeRect(92, 78, 216, 19);
        targetCtx.fillStyle = "#c4fbff";
        targetCtx.font = "bold 10px monospace";
        targetCtx.textAlign = "center";
        var slowActive = Date.now() < Number(aim.slowUntil || 0);
        var aimHint = aim.targetSelected
            ? "ЦЕЛЬ ВЫБРАНА · НАЖМИ ЕЩЁ РАЗ ДЛЯ ВЫСТРЕЛА"
            : (slowActive ? "ЗАМЕДЛЕНИЕ ×0,5 · ВЫБЕРИ ЦЕЛЬ" : "ПРИЦЕЛ · ВЫБЕРИ ТОЧКУ ВЫСТРЕЛА");
        targetCtx.fillText(aimHint, 200, 91);
        targetCtx.fillStyle = "rgba(118,244,255,.32)";
        targetCtx.fillRect(92, 100, 216 * progress, 2);
        targetCtx.restore();
    }
    var projectile = _superState.johnnyTuskProjectile;
    if (projectile && projectile.contextType === ctxB.type) {
        targetCtx.save();
        targetCtx.globalCompositeOperation = "lighter";
        for (var i = 1; i < projectile.trail.length; i++) {
            var alpha = i / projectile.trail.length;
            targetCtx.globalAlpha = alpha * 0.52;
            targetCtx.strokeStyle = "#f4d36f";
            targetCtx.lineWidth = 2 + alpha * 5;
            targetCtx.beginPath();
            targetCtx.moveTo(projectile.trail[i - 1].x, projectile.trail[i - 1].y);
            targetCtx.lineTo(projectile.trail[i].x, projectile.trail[i].y);
            targetCtx.stroke();
        }
        targetCtx.globalAlpha = 1;
        targetCtx.save();
        targetCtx.translate(projectile.x, projectile.y);
        targetCtx.rotate(Math.atan2(projectile.dirY, projectile.dirX) + Math.PI / 2);
        targetCtx.rotate(projectile.rotation);

        // Голубая спираль вокруг ногтя: концентрические кольца и закрученная внутренняя линия.
        // Вращается вместе с самим снарядом, не меняя его хитбокс и траекторию.
        targetCtx.save();
        targetCtx.translate(0, -3);
        targetCtx.globalCompositeOperation = "lighter";
        targetCtx.globalAlpha = 0.88;
        targetCtx.strokeStyle = "#70efff";
        targetCtx.lineWidth = 2.2;
        targetCtx.shadowColor = "#42cfff";
        targetCtx.shadowBlur = 7;
        targetCtx.beginPath();
        targetCtx.ellipse(0, 0, 15, 11.5, 0, 0, Math.PI * 2);
        targetCtx.stroke();

        targetCtx.globalAlpha = 0.62;
        targetCtx.strokeStyle = "#438dff";
        targetCtx.lineWidth = 1.7;
        targetCtx.beginPath();
        targetCtx.ellipse(0, 0, 10.5, 7.8, Math.PI / 5, 0, Math.PI * 2);
        targetCtx.stroke();

        targetCtx.globalAlpha = 0.96;
        targetCtx.strokeStyle = "#b8ffff";
        targetCtx.lineWidth = 2.3;
        targetCtx.shadowBlur = 5;
        targetCtx.beginPath();
        for (var spiralStep = 0; spiralStep <= 48; spiralStep++) {
            var spiralT = spiralStep / 48;
            var spiralAngle = spiralT * Math.PI * 3.35 - projectile.rotation * 0.32;
            var spiralRadius = 1.2 + spiralT * 11.2;
            var spiralX = Math.cos(spiralAngle) * spiralRadius;
            var spiralY = Math.sin(spiralAngle) * spiralRadius * 0.76;
            if (spiralStep === 0) targetCtx.moveTo(spiralX, spiralY);
            else targetCtx.lineTo(spiralX, spiralY);
        }
        targetCtx.stroke();

        // Тонкий золотистый сегмент связывает спираль с эффектом Бесконечного вращения.
        targetCtx.globalAlpha = 0.84;
        targetCtx.strokeStyle = "#ffc56b";
        targetCtx.lineWidth = 1.6;
        targetCtx.shadowColor = "#ffb84d";
        targetCtx.shadowBlur = 4;
        targetCtx.beginPath();
        targetCtx.ellipse(0, 0, 17.2, 13.2, projectile.rotation * 0.12, -0.85, 0.9);
        targetCtx.stroke();

        // Небольшие золотые искры по краю спирали.
        for (var spiralSpark = 0; spiralSpark < 3; spiralSpark++) {
            var sparkAngle = projectile.rotation * 0.28 + spiralSpark * Math.PI * 2 / 3;
            var sparkX = Math.cos(sparkAngle) * 17;
            var sparkY = Math.sin(sparkAngle) * 12.5;
            targetCtx.globalAlpha = 0.9;
            targetCtx.fillStyle = "#ffe17b";
            targetCtx.beginPath();
            targetCtx.moveTo(sparkX, sparkY - 2.8);
            targetCtx.lineTo(sparkX + 1.5, sparkY);
            targetCtx.lineTo(sparkX, sparkY + 2.8);
            targetCtx.lineTo(sparkX - 1.5, sparkY);
            targetCtx.closePath();
            targetCtx.fill();
        }
        targetCtx.restore();

        targetCtx.shadowColor = "#ffe68d";
        targetCtx.shadowBlur = 16;
        var nailGradient = targetCtx.createLinearGradient(-5, 0, 5, 0);
        nailGradient.addColorStop(0, "#73502a");
        nailGradient.addColorStop(0.45, "#fff2b0");
        nailGradient.addColorStop(1, "#b98236");
        targetCtx.fillStyle = nailGradient;
        targetCtx.strokeStyle = "#fff9d6";
        targetCtx.lineWidth = 1.4;
        targetCtx.beginPath();
        targetCtx.moveTo(0, -22);
        targetCtx.lineTo(5, -5);
        targetCtx.lineTo(3.5, 14);
        targetCtx.lineTo(-3.5, 14);
        targetCtx.lineTo(-5, -5);
        targetCtx.closePath();
        targetCtx.fill();
        targetCtx.stroke();
        targetCtx.strokeStyle = "#d89b3e";
        targetCtx.lineWidth = 2;
        targetCtx.beginPath();
        targetCtx.moveTo(-4, 9);
        targetCtx.quadraticCurveTo(4, 4, -2, -2);
        targetCtx.quadraticCurveTo(4, -8, 0, -18);
        targetCtx.stroke();
        targetCtx.restore();
        targetCtx.restore();
    }
    var mark = _superState.johnnyTuskMark;
    if (mark && mark.bossType === ctxB.type && Date.now() < Number(mark.expiresAt || 0)) {
        var markedBoss = mbJohnnyTuskGetBossTarget(ctxB, mark.targetId);
        if (markedBoss) {
            var pulse = 1 + Math.sin(performance.now() / 90) * 0.08;
            var radius = Math.max(20, Math.min(80, Number(markedBoss.size || markedBoss.radius) || 34)) * pulse;
            targetCtx.save();
            targetCtx.globalCompositeOperation = "lighter";
            targetCtx.strokeStyle = "#ffe48a";
            targetCtx.shadowColor = "#ffca52";
            targetCtx.shadowBlur = 13;
            targetCtx.lineWidth = 2.5;
            targetCtx.globalAlpha = 0.88;
            targetCtx.beginPath();
            targetCtx.arc(Number(markedBoss.x) || 0, Number(markedBoss.y) || 0, radius + 8, 0, Math.PI * 2);
            targetCtx.stroke();
            targetCtx.globalAlpha = 0.6;
            targetCtx.setLineDash([6, 4]);
            targetCtx.beginPath();
            targetCtx.arc(Number(markedBoss.x) || 0, Number(markedBoss.y) || 0, radius + 15, -performance.now() / 380, -performance.now() / 380 + Math.PI * 1.6);
            targetCtx.stroke();
            targetCtx.setLineDash([]);
            targetCtx.restore();
        }
    }
}

function tickSupers(deltaSeconds) {
    try { if (typeof window.MBUpdateSteelBallSkillUI === "function") window.MBUpdateSteelBallSkillUI(); } catch (_e) {}
    var ctxB = getBossContext();
    if (!ctxB) {
        mbJohnnyTuskEscapeHideExternalPlayer();
        _superState.johnnyTuskProjectile = null;
        _superState.johnnyTuskMark = null;
        _superState.johnnyTuskAim = null;
        _superState.johnnyTuskEscape = null;
            mbJohnnyTuskSlowFrameFlip = false;
        if(_superState.gurrenArkShip){_superState.gurrenArkShip=null;mbGurrenArkClearShots();}
        _superState.gurrenArkReadyAt=0;
        return;
    }
    if (typeof window.MBKarsAdaptationTick === "function") {
        try { window.MBKarsAdaptationTick(ctxB); } catch (e) {}
    }
    // Усопп отталкивает движущиеся снаряды до выполнения проверок столкновений.
    try { mbUsoppTickReflectedProjectiles(ctxB); } catch (e) {}
    if (!ctx) return;

    var now = performance.now();
    var hasExplicitDelta = arguments.length > 0 && Number.isFinite(Number(deltaSeconds));
    var dt = hasExplicitDelta
        ? Math.max(0, Number(deltaSeconds))
        : (now - _superLastTick) / 1000;
    if (hasExplicitDelta) {
        dt = Math.min(0.25, dt);
    } else {
        if (dt <= 0) dt = 0.016;
        if (dt > 0.1) dt = 0.1;
    }
    _superLastTick = now;
    tickGurrenDrill(ctxB, dt);
    tickGurrenArkShip(ctxB, dt);
    tickGurrenAutoDrills(ctxB, dt);
    tickGurrenThrownDrill(ctxB, dt);
    tickJohnnyTuskAimMode(ctxB);
    tickJohnnyTuskProjectile(ctxB, dt);
    tickJohnnyTuskEscape(ctxB);

    // ★ DIO OVER HEAVEN: энергия, кулдауны, время, история позиции.
    updateDioSkillCooldowns(dt);
    updateDioHistory(ctxB);
    dioTrackBossDamage(ctxB);
    updateDioAggressiveBlocks(ctxB);
    updateDioStandZone(ctxB);
    updateDioPanel();
    if (typeof window.gojoTick === "function") window.gojoTick(dt, ctxB);

    // ★ БЕЛОУС: реген + активки
    tickWhitebeardRegen(dt);
    updateWhitebeardSkill(dt);

    if (_activeSuperName && superAbilities[_activeSuperName] && superAbilities[_activeSuperName].onTick) superAbilities[_activeSuperName].onTick(dt);
    if (_superState.borosHeal && _superState.borosHeal.active && superAbilities["Борос"] && superAbilities["Борос"].onTick) superAbilities["Борос"].onTick(dt);

    if (_superState.dekuEarthShatterCooldown > 0) {
        _superState.dekuEarthShatterCooldown = Math.max(0, _superState.dekuEarthShatterCooldown - dt);
        _superState.dekuEarthShatterReady = _superState.dekuEarthShatterCooldown <= 0 && _superState.dekuEarthShatterUsesRemaining > 0;
        updateSuperButton();
    }
    if (_superState.dekuDashSmashCooldown > 0) {
        _superState.dekuDashSmashCooldown = Math.max(0, _superState.dekuDashSmashCooldown - dt);
        _superState.dekuDashSmashReady = _superState.dekuDashSmashCooldown <= 0 && _superState.dekuDashSmashUsesRemaining > 0;
        updateSuperButton();
    }
    var waystarPhase2DashLocked=mbIsWaystarPhase2DashLocked();
    if(waystarPhase2DashLocked!==_mbWaystarDashUiLockState){
        _mbWaystarDashUiLockState=waystarPhase2DashLocked;
        if(typeof updateSuperButton==="function")updateSuperButton();
    }
    if (waystarPhase2DashLocked) {
        // Любой уже начатый рывок обрывается при входе во вторую фазу с 60 осколками.
        _superState.dekuDash = null;
        if (_superState.gurrenDrill && _superState.gurrenDrill.active) {
            _superState.gurrenDrill = null;
            _superState.gurrenBurrowUntil = 0;
            _superState.gurrenTrailStones = [];
            _superState.gurrenDigParticles = [];
            _superState.gurrenStoneCharges = 0;
        }
        if(_superState.gurrenDrillCharge&&_superState.gurrenDrillCharge.contextType==="waystar"){
            _superState.gurrenDrillCharge=null;
            _superState.gurrenDrillVisual=null;
        }
        if(_superState.gurrenThrownDrill&&_superState.gurrenThrownDrill.contextType==="waystar"){
            _superState.gurrenThrownDrill=null;
            _superState.gurrenDrillVisual=null;
            _superState.gurrenDrillJet=null;
        }
        var waystarGurrenImpact=_superState.gurrenDrillImpact;
        if(waystarGurrenImpact&&waystarGurrenImpact.contextType==="waystar"&&waystarGurrenImpact.uniqueHoming){
            if(waystarGurrenImpact.explosionStarted){
                // Уже попавший бур завершает серию ударов, но больше не тащит игрока к цели.
                waystarGurrenImpact.uniqueHoming=false;
                _superState.gurrenDrillJet=null;
            }else{
                _superState.gurrenDrillImpact=null;
                _superState.gurrenDrillVisual=null;
                _superState.gurrenDrillJet=null;
            }
        }
    }
    if (_superState.dekuDash) {
        _superState.dekuDash.life -= dt;
        if (_superState.dekuDash.life <= 0) { _superState.dekuDash = null; }
        else {
            var speed = _superState.dekuDash.distance / 0.4;
            var moveX = _superState.dekuDash.dirX * speed * dt;
            var moveY = _superState.dekuDash.dirY * speed * dt;
            ctxB.setHeartX(ctxB.getHeartX() + moveX);
            ctxB.setHeartY(ctxB.getHeartY() + moveY);
            _superState.dekuDash.trail.push({ x: ctxB.getHeartX(), y: ctxB.getHeartY(), life: 0.3 });
            ctxB.clampHeart();
            var dashWidth = 60;
            var atk = ctxB.getAttacks();
            for (var i = atk.length - 1; i >= 0; i--) {
                var a = atk[i];
                var ax = a.x + (a.size || a.radius || 20) / 2;
                var ay = a.y + (a.size || a.radius || 20) / 2;
                var dist = Math.sqrt((ax - ctxB.getHeartX())*(ax - ctxB.getHeartX()) + (ay - ctxB.getHeartY())*(ay - ctxB.getHeartY()));
                if (dist < dashWidth) {
                    atk.splice(i, 1);
                    ctxB.getParticles().push({ x: ax, y: ay, vx: (Math.random()-0.5)*8, vy: (Math.random()-0.5)*8, life: 20, maxLife: 20, color: "#44ff44", size: 3 });
                }
            }
        }
    }
    for (var i = _superState.dekuExplosions.length - 1; i >= 0; i--) {
        _superState.dekuExplosions[i].life -= dt;
        if (_superState.dekuExplosions[i].life <= 0) _superState.dekuExplosions.splice(i, 1);
    }
    if (_allmightHurricaneReady && _allmightHurricaneCooldown > 0) {
        _allmightHurricaneCooldown -= dt;
        if (_allmightHurricaneCooldown < 0) _allmightHurricaneCooldown = 0;
        updateSuperButton();
    }

    if (_superState.dekuSmashActive) {
        if (_superState.dekuSmashBlackoutTimer > 0) { _superState.dekuSmashBlackoutTimer--; }
        if (_superState.dekuSmashSequenceTimer > 0) {
            _superState.dekuSmashSequenceTimer--;
            for (var i = 0; i < _superState.dekuFists.length; i++) {
                var fist = _superState.dekuFists[i];
                if (!fist.active && _superState.dekuSmashSequenceTimer <= (150 - fist.delay)) {
                    fist.active = true;
                    var atk2 = ctxB.getAttacks();
                    for (var j = atk2.length - 1; j >= 0; j--) {
                        var a2 = atk2[j];
                        var dx2 = a2.x - fist.x;
                        var dy2 = a2.y - fist.y;
                        if (Math.sqrt(dx2*dx2 + dy2*dy2) < fist.radius + 35) {
                            atk2.splice(j, 1);
                            for (var k = 0; k < 6; k++) {
                                ctxB.getParticles().push({ x: a2.x, y: a2.y, vx: (Math.random()-0.5)*15, vy: (Math.random()-0.5)*15, life: 30, maxLife: 30, color: "#50c878", size: 4+Math.random()*4 });
                            }
                        }
                    }
                    _superState.screenShakeAmount = Math.max(_superState.screenShakeAmount, 20);
                }
            }
        }
        if (_superState.dekuSmashSequenceTimer <= 0 && _superState.dekuSmashBlackoutTimer <= 0) {
            _superState.dekuSmashActive = false;
            _superState.dekuFists = [];
            ctxB.setHeartSpeed(_superState.originalHeartSpeed);
            if (typeof arenaGlobalSpeedMod !== 'undefined') arenaGlobalSpeedMod = _superState.originalGlobalSpeedMod;
            if (typeof restoreArenaTimer === 'function') restoreArenaTimer();
        }
    }

    updateSuperLogic(dt);
    updateSuperButton();
}

function updateSuperLogic(dt) {
    var ctxB = getBossContext();
    if (!ctxB) return;
    var mainCard = getMainCard();
    if (_superState.screenShakeAmount > 0) { _superState.screenShakeAmount *= 0.88; if (_superState.screenShakeAmount < 0.15) _superState.screenShakeAmount = 0; }
    if (_superState.screenFlashWhite > 0) _superState.screenFlashWhite -= dt * 25;
    for (var i = _superState.rings.length - 1; i >= 0; i--) {
        var r = _superState.rings[i];
        r.radius += r.speed * dt;
        r.life -= dt;
        if (r.life <= 0) _superState.rings.splice(i, 1);
    }
    for (var i = _superState.realityCracks.length - 1; i >= 0; i--) {
        _superState.realityCracks[i].life -= dt;
        if (_superState.realityCracks[i].life <= 0) _superState.realityCracks.splice(i, 1);
    }
    for (var i = _superState.earthCracks.length - 1; i >= 0; i--) {
        _superState.earthCracks[i].life -= dt;
        if (_superState.earthCracks[i].life <= 0) _superState.earthCracks.splice(i, 1);
    }
    if (_superState.dekuDash && _superState.dekuDash.trail) {
        for (var i = _superState.dekuDash.trail.length - 1; i >= 0; i--) {
            _superState.dekuDash.trail[i].life -= dt;
            if (_superState.dekuDash.trail[i].life <= 0) _superState.dekuDash.trail.splice(i, 1);
        }
    }
    for (var i = _superState.comicTexts.length - 1; i >= 0; i--) {
        _superState.comicTexts[i].alpha -= dt * 0.8;
        _superState.comicTexts[i].y -= dt * 10;
        if (_superState.comicTexts[i].alpha <= 0) _superState.comicTexts.splice(i, 1);
    }
    if (_superState.allmightHurricane) {
        _superState.allmightHurricaneTimer -= dt;
        _superState.allmightHurricaneAngle += dt * 25;
        if (_superState.allmightHurricaneTimer <= 0) _superState.allmightHurricane = false;
    }
    if (_superState.garpChargeTimer > 0) {
        _superState.garpChargeTimer -= dt;
        if (_superState.garpChargeTimer <= 0) {
            _superState.garpChargeTimer = 0;
            ctxB.setHeartSpeed(_superState.originalHeartSpeed || 1.2);
            _superState.garpImpactActive = true;
            _superState.garpImpactRadius = 0;
            _superState.garpImpactX = ctxB.getHeartX();
            _superState.garpImpactY = ctxB.getHeartY();
            var bossMaxHp = Math.max(0, Number(ctxB.getBossMaxHp()) || 0);
            applyBossDamageToContext(ctxB, Math.max(1, Math.floor(bossMaxHp * 0.10)), "Молодой Гарп: Галактический удар");
            _superState.screenShakeAmount = 45;
            _superState.screenFlashWhite = 15;
            ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 40, "ГАЛАКТИЧЕСКИЙ УДАР!!!", "#8844ff");
            if (typeof sfxArenaVictory === 'function') sfxArenaVictory();
            _superState.garpHakiActive = true;
            _superState.garpHakiTimer = 9.0;
            var curSpd = ctxB.getHeartSpeed();
            ctxB.setHeartSpeed(curSpd * 1.25);
            ctxB.spawnFloatingText(ctxB.getHeartX(), ctxB.getHeartY() - 30, "ХАКИ!", "#ff4444");
        }
    }
    if (_superState.garpImpactActive) {
        _superState.garpImpactRadius += dt * 700;
        if (_superState.garpImpactRadius > 250) _superState.garpImpactActive = false;
        var atk3 = ctxB.getAttacks();
        for (var j = atk3.length - 1; j >= 0; j--) {
            var a = atk3[j];
            var ax = a.x + (a.size || a.radius || 20) / 2;
            var ay = a.y + (a.size || a.radius || 20) / 2;
            if (Math.hypot(ax - _superState.garpImpactX, ay - _superState.garpImpactY) < _superState.garpImpactRadius) {
                atk3.splice(j, 1);
                ctxB.getParticles().push({ x: ax, y: ay, vx: (Math.random()-0.5)*12, vy: (Math.random()-0.5)*12, life: 25, maxLife: 25, color: "#8844ff", size: 4 });
            }
        }
    }
    if (_superState.garpHakiActive) {
        _superState.garpHakiTimer -= dt;
        if (_superState.garpHakiTimer <= 0) {
            _superState.garpHakiActive = false;
            var curSpd = ctxB.getHeartSpeed();
            ctxB.setHeartSpeed(curSpd / 1.25);
        }
    }
    if (_superState.allmightDebuffActive) {
        _superState.allmightDebuffTimer -= dt;
        if (_superState.allmightDebuffTimer <= 0) _superState.allmightDebuffActive = false;
    }
    if (_superState.markBuffActive) {
        _superState.markBuffTimer -= dt;
        if (_superState.markBuffTimer <= 0) {
            _superState.markBuffActive = false;
            _superState.markWingsActive = false;
            _superState.markWingAnimTime = 0;
            var curS = ctxB.getHeartSpeed();
            ctxB.setHeartSpeed(curS / _superState.markSpeedBonus);
            _superState.markDmgReduction = 1;
            _superState.markDmgBonus = 1;
            _superState.markSpeedBonus = 1;
        }
    }
    if (mainCard && mainCard.name === "Космический Гароу") {
        var now = performance.now();
        // Записываем след не каждый кадр, а максимум 10 раз в секунду.
        if (now - (_superState.garouLastHistorySample || 0) >= 100) {
            _superState.positionHistory.push({ time: now, x: ctxB.getHeartX(), y: ctxB.getHeartY() });
            _superState.garouLastHistorySample = now;
        }
        // Для телепорта достаточно истории чуть длиннее двух секунд.
        while (_superState.positionHistory.length > 0 && now - _superState.positionHistory[0].time > 2400) _superState.positionHistory.shift();
    }
    if (_superState.usoppStunTimer > 0) {
        _superState.usoppStunTimer -= dt;
        if (_superState.usoppStunTimer < 0) _superState.usoppStunTimer = 0;
    }
    if (_superState.garouInvulnTimer > 0) {
        _superState.garouInvulnTimer -= dt;
        if (_superState.garouInvulnTimer < 0) _superState.garouInvulnTimer = 0;
    }
    if (_superState.allmightBuffTimer > 0) {
        _superState.allmightBuffTimer -= dt;
        if (_superState.allmightBuffTimer < 0) _superState.allmightBuffTimer = 0;
    }
    if (_superState.allmightShockwave > 0) _superState.allmightShockwave -= dt;
    if (_superState.dandyDmgBuff) { _superState.dandyDmgBuff.timer -= dt; if (_superState.dandyDmgBuff.timer <= 0) _superState.dandyDmgBuff = null; }
    if (_superState.dandyShield) { _superState.dandyShield.timer -= dt; if (_superState.dandyShield.timer <= 0) _superState.dandyShield = null; }
    if (_superState.dandyVulnerable) { _superState.dandyVulnerable.timer -= dt; if (_superState.dandyVulnerable.timer <= 0) _superState.dandyVulnerable = null; }
    if (_superState.dandyDarkness > 0) { _superState.dandyDarkness -= dt; if (_superState.dandyDarkness < 0) _superState.dandyDarkness = 0; }
    if (_superState.dandyAura > 0) { _superState.dandyAura -= dt; if (_superState.dandyAura < 0) _superState.dandyAura = 0; }
    if (_superState.dandyLava > 0) { _superState.dandyLava -= dt; if (_superState.dandyLava < 0) _superState.dandyLava = 0; }
    if (_superState.garouMarker) { var elapsed = (performance.now() - _superState.garouMarker.time) / 1000; if (elapsed > 1.5) _superState.garouMarker = null; else _superState.garouMarker.alpha = 1 - elapsed / 1.5; }
    if (_superState.dekusParticles) {
        if (Math.random() < 0.2) {
            for (var i = 0; i < 3; i++) {
                var angle = Math.random() * Math.PI * 2;
                var dist = 20 + Math.random() * 30;
                ctxB.getParticles().push({ x: ctxB.getHeartX() + Math.cos(angle) * 5, y: ctxB.getHeartY() + Math.sin(angle) * 5, endX: ctxB.getHeartX() + Math.cos(angle) * dist, endY: ctxB.getHeartY() + Math.sin(angle) * dist, vx: 0, vy: 0, life: 18, maxLife: 18, color: "#428770", innerColor: "#00FFA9", isLightning: true, width: 4 });
            }
        }
    }
    if (_superState.borosParticles) {
        for (var i = 0; i < 3; i++) ctxB.getParticles().push({ x: ctxB.getHeartX() + (Math.random() - 0.5) * 50, y: ctxB.getHeartY() + (Math.random() - 0.5) * 50, vx: (Math.random() - 0.5) * 2, vy: -2 - Math.random() * 3, life: 35, maxLife: 35, color: "#66ff66", size: 3 + Math.random() * 5 });
    }
    if (_superState.dandyLightnings) {
        for (var i = 0; i < 4; i++) {
            var angle = Math.random() * Math.PI * 2;
            var dist = 25 + Math.random() * 40;
            ctxB.getParticles().push({ x: ctxB.getHeartX() + Math.cos(angle) * 10, y: ctxB.getHeartY() + Math.sin(angle) * 10, endX: ctxB.getHeartX() + Math.cos(angle) * dist, endY: ctxB.getHeartY() + Math.sin(angle) * dist, vx: 0, vy: 0, life: 20, maxLife: 20, color: "#ffff00", isLightning: true });
        }
    }
    if (_superState.allmightBuffTimer > 0) {
        _superState.allmightShockwave += dt;
        if (_superState.allmightShockwave >= 1.0) {
            _superState.allmightShockwave -= 1.0;
            _superState.rings.push({ x: ctxB.getHeartX(), y: ctxB.getHeartY(), radius: 10, color: "rgba(255, 215, 0, 0.8)", speed: 15, life: 25, maxLife: 25, width: 4 });
            var atk4 = ctxB.getAttacks();
            for (var a of atk4) {
                var dx = (a.x + (a.size || 20) / 2) - ctxB.getHeartX();
                var dy = (a.y + (a.size || 20) / 2) - ctxB.getHeartY();
                var dist = Math.sqrt(dx * dx + dy * dy) || 1;
                if (a.spd !== undefined) a.spd += (dx / dist) * 3;
                if (a.spdY !== undefined) a.spdY += (dy / dist) * 3;
                if (a.vx !== undefined) a.vx += (dx / dist) * 3;
                if (a.vy !== undefined) a.vy += (dy / dist) * 3;
            }
        }
    }
    for (var i = _superState.fists.length - 1; i >= 0; i--) {
        var f = _superState.fists[i];
        f.x += f.vx;
        f.y += f.vy;
        f.age = (Number(f.age) || 0) + 1;
        f.life--;
        if (f.life % 3 === 0 && f.life > 0) ctxB.getParticles().push({ x: f.x + (Math.random() - 0.5) * f.size, y: f.y + (Math.random() - 0.5) * f.size, vx: 0, vy: 0, life: 15, maxLife: 15, color: "#ffdc45", size: 5 + Math.random() * 5 });
        var pathWidth = f.pathWidth || 120;
        var atk5 = ctxB.getAttacks();
        for (var j = atk5.length - 1; j >= 0; j--) {
            var a = atk5[j];
            var ax = a.x + (a.size || a.radius || 20) / 2;
            var ay = a.y + (a.size || a.radius || 20) / 2;
            if (Math.abs(ax - f.x) < pathWidth / 2 && Math.abs(ay - f.y) < f.size + 20) {
                _superState.screenShakeAmount = Math.max(_superState.screenShakeAmount, 10);
                addShockwaveRing(ax, ay, "#ffaa00", 200, 0.3, 2);
                for (var p = 0; p < 20; p++) ctxB.getParticles().push({ x: ax, y: ay, vx: (Math.random() - 0.5) * 15, vy: (Math.random() - 0.5) * 15, life: 25, maxLife: 25, color: "#ffaa00", size: 2 + Math.random() * 6 });
                atk5.splice(j, 1);
                if (typeof sfxBounce === 'function') sfxBounce();
            }
        }
        if (f.willOneshot && !f.oneshotChecked && ctxB.getBossHp() > 0) {
            f.oneshotChecked = true;
            applyBossDamageToContext(ctxB, Math.max(1, Number(ctxB.getBossHp()) || 1), "Сайтама: обычный удар (редкий ваншот)");
            _superState.screenFlashWhite = 20;
            _superState.screenShakeAmount = 50;
            for (var p = 0; p < 100; p++) ctxB.getParticles().push({ x: f.x, y: f.y, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, life: 40, maxLife: 40, color: "#ffffff", size: 3 + Math.random() * 8 });
            if (typeof sfxArenaVictory === 'function') sfxArenaVictory();
            if (typeof winArena === 'function' && ctxB.type === 'arena') winArena();
            _superState.fists.splice(i, 1);
            break;
        }
        if (f.life <= 0 || f.y < -150 || f.y > 650 || f.x < -50 || f.x > 450) _superState.fists.splice(i, 1);
    }

    // ★ БЕЛОУС: анимация цунами ★
    if (_superState.whitebeardTsunami) {
        _superState.whitebeardTsunamiY -= 8;
        
        var ctxBTsunami = getBossContext();
        if (ctxBTsunami) {
            var atkTsunami = ctxBTsunami.getAttacks();
            for (var i = atkTsunami.length - 1; i >= 0; i--) {
                var aT = atkTsunami[i];
                if (Math.abs((aT.y || 0) - _superState.whitebeardTsunamiY) < 80) {
                    ctxBTsunami.getParticles().push({
                        x: aT.x, y: aT.y,
                        vx: (Math.random() - 0.5) * 10,
                        vy: (Math.random() - 0.5) * 10,
                        life: 20, maxLife: 20,
                        color: "#00ccff", size: 4
                    });
                    atkTsunami.splice(i, 1);
                }
            }
        }
        
        if (_superState.whitebeardTsunamiY < -60) {
            _superState.whitebeardTsunami = false;
        }
    }
}

function renderGurrenLagannMech(ctx,x,y,forceFallback) {
    var modelScale=typeof window.MBGurrenGetTransformScale==="function"?window.MBGurrenGetTransformScale():2.5;
    if(!forceFallback && typeof window.MBDrawGurrenForm2Model==="function" &&
       window.MBDrawGurrenForm2Model(ctx,x,y,14,modelScale,0)) return true;
    ctx.save();
    ctx.translate(x,y);
    // Keep the character compact. The giant silhouette belongs to the thrown drill, not the mech.
    ctx.scale(0.92,0.92);

    // Legs and heavy yellow feet.
    ctx.fillStyle="#202a36";ctx.strokeStyle="#090e16";ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(-17,20);ctx.lineTo(-8,23);ctx.lineTo(-10,43);ctx.lineTo(-22,47);ctx.lineTo(-27,39);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(17,20);ctx.lineTo(8,23);ctx.lineTo(10,43);ctx.lineTo(22,47);ctx.lineTo(27,39);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#cf3040";ctx.strokeStyle="#111722";ctx.lineWidth=2.5;
    ctx.beginPath();ctx.moveTo(-22,32);ctx.lineTo(-11,30);ctx.lineTo(-10,43);ctx.lineTo(-23,47);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(22,32);ctx.lineTo(11,30);ctx.lineTo(10,43);ctx.lineTo(23,47);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#e9b64e";ctx.strokeStyle="#262d35";ctx.lineWidth=2.5;
    ctx.beginPath();ctx.moveTo(-22,43);ctx.lineTo(-33,49);ctx.lineTo(-30,54);ctx.lineTo(-7,54);ctx.lineTo(-9,47);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(22,43);ctx.lineTo(33,49);ctx.lineTo(30,54);ctx.lineTo(7,54);ctx.lineTo(9,47);ctx.closePath();ctx.fill();ctx.stroke();

    // Waist and side armor.
    ctx.fillStyle="#282f3a";ctx.strokeStyle="#0d131e";ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(-20,11);ctx.lineTo(-27,20);ctx.lineTo(-22,34);ctx.lineTo(-9,30);ctx.lineTo(0,34);ctx.lineTo(9,30);ctx.lineTo(22,34);ctx.lineTo(27,20);ctx.lineTo(20,11);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#e7ae42";
    ctx.beginPath();ctx.moveTo(-23,17);ctx.lineTo(-31,22);ctx.lineTo(-25,38);ctx.lineTo(-19,32);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(23,17);ctx.lineTo(31,22);ctx.lineTo(25,38);ctx.lineTo(19,32);ctx.closePath();ctx.fill();ctx.stroke();

    // Wide red chest with dark central armor and ivory vents.
    var torso=ctx.createLinearGradient(-24,0,24,0);
    torso.addColorStop(0,"#8d1728");torso.addColorStop(.28,"#ee3c4b");torso.addColorStop(.56,"#b51f32");torso.addColorStop(1,"#681827");
    ctx.fillStyle=torso;ctx.strokeStyle="#0c121c";ctx.lineWidth=3.5;
    ctx.beginPath();ctx.moveTo(-16,-23);ctx.lineTo(16,-23);ctx.lineTo(23,-10);ctx.lineTo(18,19);ctx.lineTo(0,28);ctx.lineTo(-18,19);ctx.lineTo(-23,-10);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#151c27";
    ctx.beginPath();ctx.moveTo(-19,-18);ctx.lineTo(-8,-23);ctx.lineTo(0,-12);ctx.lineTo(8,-23);ctx.lineTo(19,-18);ctx.lineTo(13,2);ctx.lineTo(0,15);ctx.lineTo(-13,2);ctx.closePath();ctx.fill();
    ctx.fillStyle="#e9e7dc";ctx.strokeStyle="#a4a8ae";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(-8,-7);ctx.lineTo(0,-12);ctx.lineTo(8,-7);ctx.lineTo(7,9);ctx.lineTo(0,15);ctx.lineTo(-7,9);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#353d49";
    ctx.fillRect(-3,-7,6,17);
    ctx.fillStyle="#f5f0e2";
    ctx.beginPath();ctx.moveTo(-7,17);ctx.lineTo(0,21);ctx.lineTo(7,17);ctx.lineTo(5,23);ctx.lineTo(0,26);ctx.lineTo(-5,23);ctx.closePath();ctx.fill();

    // Broad shoulder plates and red arms.
    ctx.fillStyle="#202833";ctx.strokeStyle="#090e17";ctx.lineWidth=3.5;
    ctx.beginPath();ctx.moveTo(-20,-23);ctx.lineTo(-36,-30);ctx.lineTo(-47,-21);ctx.lineTo(-42,-5);ctx.lineTo(-22,0);ctx.lineTo(-15,-12);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(20,-23);ctx.lineTo(36,-30);ctx.lineTo(47,-21);ctx.lineTo(42,-5);ctx.lineTo(22,0);ctx.lineTo(15,-12);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#d72c40";ctx.strokeStyle="#111923";ctx.lineWidth=2.5;
    ctx.beginPath();ctx.moveTo(-36,-18);ctx.lineTo(-48,-14);ctx.lineTo(-44,5);ctx.lineTo(-31,10);ctx.lineTo(-24,-3);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(36,-18);ctx.lineTo(48,-14);ctx.lineTo(44,5);ctx.lineTo(31,10);ctx.lineTo(24,-3);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#303b49";ctx.strokeStyle="#0c131e";ctx.lineWidth=2.5;
    ctx.beginPath();ctx.moveTo(-46,0);ctx.lineTo(-36,4);ctx.lineTo(-33,20);ctx.lineTo(-43,25);ctx.lineTo(-52,17);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(46,0);ctx.lineTo(36,4);ctx.lineTo(33,20);ctx.lineTo(43,25);ctx.lineTo(52,17);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#e9d8c8";
    ctx.beginPath();ctx.moveTo(-51,16);ctx.lineTo(-43,20);ctx.lineTo(-40,27);ctx.lineTo(-48,30);ctx.lineTo(-55,24);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(51,16);ctx.lineTo(43,20);ctx.lineTo(40,27);ctx.lineTo(48,30);ctx.lineTo(55,24);ctx.closePath();ctx.fill();ctx.stroke();

    // Helmet, horn crest and broad signature red glasses.
    ctx.fillStyle="#232b37";ctx.strokeStyle="#070d16";ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(-13,-31);ctx.lineTo(-11,-43);ctx.lineTo(0,-50);ctx.lineTo(11,-43);ctx.lineTo(13,-31);ctx.lineTo(9,-20);ctx.lineTo(-9,-20);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#b91f32";ctx.beginPath();ctx.moveTo(-10,-34);ctx.lineTo(-6,-45);ctx.lineTo(0,-48);ctx.lineTo(7,-43);ctx.lineTo(10,-34);ctx.closePath();ctx.fill();
    ctx.strokeStyle="#e7b648";ctx.lineWidth=4;ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(-7,-44);ctx.lineTo(-12,-54);ctx.lineTo(-19,-57);ctx.moveTo(7,-44);ctx.lineTo(12,-54);ctx.lineTo(19,-57);ctx.stroke();
    ctx.fillStyle="#e7b648";ctx.beginPath();ctx.moveTo(-19,-57);ctx.lineTo(-24,-52);ctx.lineTo(-14,-51);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(19,-57);ctx.lineTo(24,-52);ctx.lineTo(14,-51);ctx.closePath();ctx.fill();

    var lenses=ctx.createLinearGradient(0,-34,0,-19);
    lenses.addColorStop(0,"#101a29");lenses.addColorStop(.5,"#030811");lenses.addColorStop(1,"#344356");
    ctx.fillStyle=lenses;ctx.strokeStyle="#ff3449";ctx.lineWidth=3.2;
    ctx.beginPath();ctx.moveTo(-17,-34);ctx.lineTo(-7,-38);ctx.lineTo(-1,-33);ctx.lineTo(-2,-22);ctx.lineTo(-10,-20);ctx.lineTo(-18,-25);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(17,-34);ctx.lineTo(7,-38);ctx.lineTo(1,-33);ctx.lineTo(2,-22);ctx.lineTo(10,-20);ctx.lineTo(18,-25);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#f13b50";
    ctx.beginPath();ctx.moveTo(-16,-34);ctx.lineTo(-23,-42);ctx.lineTo(-11,-38);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(16,-34);ctx.lineTo(23,-42);ctx.lineTo(11,-38);ctx.closePath();ctx.fill();
    ctx.strokeStyle="#ffd2b0";ctx.lineWidth=1.2;
    ctx.beginPath();ctx.moveTo(-2,-32);ctx.lineTo(0,-29);ctx.lineTo(2,-32);ctx.stroke();
    ctx.strokeStyle="rgba(176,238,255,.9)";ctx.lineWidth=1.1;
    ctx.beginPath();ctx.moveTo(-14,-31);ctx.lineTo(-10,-34);ctx.moveTo(14,-31);ctx.lineTo(10,-34);ctx.stroke();

    ctx.restore();
    return true;
}
window.MBDrawGurrenLagannMech=renderGurrenLagannMech;
// GIF нельзя рисовать через обычный Image: canvas получает только первый кадр,
// а у этой анимации первые четыре кадра полностью прозрачные.
// ImageDecoder декодирует реальные GIF-кадры, которые мы поочерёдно рисуем на активный canvas.
var _mbGurrenGifPlayer = {
    decoder: null,
    frameCount: 0,
    frameIndex: -1,
    frame: null,
    frameDuration: 30,
    nextFrameAt: 0,
    decoding: false,
    loading: false,
    failed: false,
    promise: null,
    generation: 0,
    startedAt: 0,
    finished: false,
    tailLooping: false
};
function mbGetGurrenDrillGifBlob(){
    var path="Model/20261213_174022.gif";
    var entry=window.__loadedImages&&window.__loadedImages.gurrenDrillModel;
    if(entry&&entry.blob)return Promise.resolve(entry.blob);
    if(window.caches&&typeof window.caches.open==="function"){
        return window.caches.open("mv-music-v1").then(function(cache){
            return cache.match(path);
        }).then(function(response){
            if(response)return response.blob();
            return fetch(path,{cache:"force-cache"}).then(function(result){
                if(!result.ok)throw new Error("HTTP "+result.status+" при загрузке GIF бура");
                return result.blob();
            });
        });
    }
    return fetch(path,{cache:"force-cache"}).then(function(response){
        if(!response.ok)throw new Error("HTTP "+response.status+" при загрузке GIF бура");
        return response.blob();
    });
}
function mbDecodeGurrenDrillFrame(index){
    var player=_mbGurrenGifPlayer;
    if(!player.decoder||player.decoding||player.failed)return;
    player.decoding=true;
    var generation=player.generation;
    player.decoder.decode({frameIndex:index,completeFramesOnly:true}).then(function(result){
        var nextFrame=result&&result.image;
        if(!nextFrame)throw new Error("Декодер вернул пустой кадр");
        if(generation!==player.generation){
            if(typeof nextFrame.close==="function")nextFrame.close();
            return;
        }
        var previous=player.frame;
        player.frame=nextFrame;
        player.frameIndex=index;
        player.frameDuration=Number(nextFrame.duration)>0
            ?Math.max(16,Math.min(250,Number(nextFrame.duration)/1000)):30;
        player.nextFrameAt=performance.now()+player.frameDuration;
        player.decoding=false;
        if(previous&&previous!==nextFrame&&typeof previous.close==="function")previous.close();
        if(player.restartPending){
            player.restartPending=false;
            if(player.frame&&typeof player.frame.close==="function")player.frame.close();
            player.frame=null;
            player.frameIndex=3;
            mbDecodeGurrenDrillFrame(Math.min(4,Math.max(0,player.frameCount-1)));
        }
    }).catch(function(error){
        if(generation!==player.generation)return;
        player.decoding=false;
        player.failed=true;
        console.error("[GURREN DRILL] Ошибка декодирования GIF:",error);
    });
}
function mbEnsureGurrenDrillGifDecoder(){
    var player=_mbGurrenGifPlayer;
    if(player.decoder||player.failed)return Promise.resolve(!!player.decoder);
    if(player.promise)return player.promise;
    player.loading=true;
    player.promise=(async function(){
        try{
            if(typeof window.ImageDecoder!=="function")
                throw new Error("ImageDecoder недоступен в этом браузере");
            if(!await window.ImageDecoder.isTypeSupported("image/gif"))
                throw new Error("Браузер не поддерживает покадровое декодирование GIF");
            var blob=await mbGetGurrenDrillGifBlob();
            var bytes=await blob.arrayBuffer();
            var decoder=new window.ImageDecoder({data:bytes,type:"image/gif"});
            await decoder.tracks.ready;
            var track=decoder.tracks.selectedTrack;
            var frameCount=track?Number(track.frameCount)||0:0;
            if(frameCount<1)throw new Error("В GIF не найдено кадров");
            player.decoder=decoder;
            player.frameCount=frameCount;
            player.failed=false;
            player.loading=false;
            // Первые четыре кадра исходной GIF пустые. Начинаем с первого видимого.
            var firstVisibleFrame=Math.min(4,Math.max(0,frameCount-1));
            console.log("[GURREN DRILL] GIF decoder ready:",frameCount,"кадров; старт с кадра",firstVisibleFrame);
            mbDecodeGurrenDrillFrame(firstVisibleFrame);
            return true;
        }catch(error){
            player.loading=false;
            player.failed=true;
            console.error("[GURREN DRILL] Не удалось запустить GIF:",error);
            return false;
        }
    })();
    return player.promise;
}
function mbRestartGurrenDrillGif(){
    var player=_mbGurrenGifPlayer;
    player.finished=false;
    player.tailLooping=false;
    player.startedAt=performance.now();
    player.nextFrameAt=0;
    if(player.frame&&typeof player.frame.close==="function")player.frame.close();
    player.frame=null;
    player.frameIndex=3;
    if(player.decoder&&player.decoding){
        player.restartPending=true;
    }else if(player.decoder){
        player.restartPending=false;
        mbDecodeGurrenDrillFrame(Math.min(4,Math.max(0,player.frameCount-1)));
    }else{
        player.restartPending=false;
        mbEnsureGurrenDrillGifDecoder();
    }
}
function renderGurrenAnimeDrill(drawCtx,x,y,angle,scale,spin,holdFinishedFrame){
    if(!drawCtx||typeof drawCtx.drawImage!=="function")return false;
    var player=_mbGurrenGifPlayer;
    if(!player.decoder&&!player.failed)mbEnsureGurrenDrillGifDecoder();
    var now=performance.now();
    var currentImpact=_superState&&_superState.gurrenDrillImpact;
    var attackActive=!!(_superState&&(
        _superState.gurrenDrillCharge||
        _superState.gurrenThrownDrill||
        (currentImpact&&!currentImpact.explosionStarted)
    ));
    var tailLoopAllowed=attackActive&&!(currentImpact&&currentImpact.explosionStarted);
    if(!tailLoopAllowed)player.tailLooping=false;
    if(player.decoder&&player.frameCount>0&&!player.decoding&&player.frame&&now>=player.nextFrameAt&&
        (!player.finished||(player.tailLooping&&tailLoopAllowed))){
        var nextIndex=player.frameIndex+1;
        if(player.finished&&player.tailLooping&&tailLoopAllowed){
            // После первого прохода крутим только последние три кадра до завершения всей атаки.
            var tailStart=Math.max(0,player.frameCount-3);
            if(nextIndex>=player.frameCount||nextIndex<tailStart)nextIndex=tailStart;
            mbDecodeGurrenDrillFrame(nextIndex);
        }else if(nextIndex>=player.frameCount){
            // Первый проход GIF закончен. Сигнал finished запускает финальную часть атаки,
            // а визуально последние три кадра продолжают повторяться, пока атака активна.
            player.finished=true;
            var attackTailStart=Math.max(0,player.frameCount-3);
            if(tailLoopAllowed&&player.frameCount>0){
                player.tailLooping=true;
                mbDecodeGurrenDrillFrame(attackTailStart);
            }else{
                player.tailLooping=false;
                player.nextFrameAt=0;
            }
        }else{
            mbDecodeGurrenDrillFrame(nextIndex);
        }
    }
    // После завершения атаки цикл прекращается; при активной атаке удерживаем её последние кадры.
    if(!player.frame||(player.finished&&!holdFinishedFrame&&!(player.tailLooping&&tailLoopAllowed)))return false;
    var sizeScale=Math.max(0.65,Math.min(1.6,Number(scale)||1));
    var width=364*sizeScale,height=width*(360/528);
    drawCtx.save();
    // Для тонкого рисунка GIF включаем качественное сглаживание и убираем внешние фильтры.
    // Это не меняет исходные кадры, размеры или геометрию модели.
    drawCtx.imageSmoothingEnabled=true;
    if ("imageSmoothingQuality" in drawCtx) drawCtx.imageSmoothingQuality="high";
    if ("webkitImageSmoothingEnabled" in drawCtx) drawCtx.webkitImageSmoothingEnabled=true;
    drawCtx.filter="none";
    drawCtx.globalCompositeOperation="source-over";
    drawCtx.globalAlpha=1;
    // Сдвигаем модель немного вправо на экране и не вращаем её при наведении/полёте.
    drawCtx.translate((Number(x)||0)+24,Number(y)||0);
    drawCtx.rotate(Number(angle)||0);
    // Слабое свечение не должно размывать чёрные контуры рисунка.
    drawCtx.shadowColor="#64eaff";
    drawCtx.shadowBlur=window.MBShouldReduceBossEffects&&window.MBShouldReduceBossEffects()?1:2.5;
    drawCtx.drawImage(player.frame,-width/2,-height/2,width,height);
    drawCtx.restore();
    return true;
}

function renderGurrenDrillFlightEffects(drawCtx,drill){
    if(!drawCtx||!drill)return false;
    var dx=Number(drill.dirX)||1,dy=Number(drill.dirY)||0;
    var dirLength=Math.hypot(dx,dy)||1;dx/=dirLength;dy/=dirLength;
    var angle=Math.atan2(dy,dx),now=performance.now();
    var reduced=!!(window.MBShouldReduceBossEffects&&window.MBShouldReduceBossEffects());
    var pulse=0.82+Math.sin(now/42)*0.18;
    drawCtx.save();
    drawCtx.translate(Number(drill.x)||0,Number(drill.y)||0);
    drawCtx.rotate(angle);
    drawCtx.globalCompositeOperation="lighter";
    drawCtx.lineCap="round";
    drawCtx.lineJoin="round";
    drawCtx.globalAlpha=1;
    if("filter" in drawCtx)drawCtx.filter="none";

    // Long energy wake behind the drill, tapering away from its nose.
    var wake=drawCtx.createLinearGradient(-260,0,-18,0);
    wake.addColorStop(0,"rgba(42,190,255,0)");
    wake.addColorStop(0.24,"rgba(48,185,255,0.12)");
    wake.addColorStop(0.58,"rgba(55,225,255,0.48)");
    wake.addColorStop(0.86,"rgba(255,168,67,0.72)");
    wake.addColorStop(1,"rgba(255,245,190,0.05)");
    drawCtx.strokeStyle=wake;
    drawCtx.lineWidth=reduced?10:17;
    drawCtx.shadowColor="#48dfff";
    drawCtx.shadowBlur=reduced?5:15;
    drawCtx.beginPath();
    drawCtx.moveTo(-258,0);
    drawCtx.bezierCurveTo(-190,-10*pulse,-108,10*pulse,-22,0);
    drawCtx.stroke();

    // Twisting spiral ribbons give the flight a fast rotating-energy look.
    var ribbons=reduced?1:3;
    for(var ribbon=0;ribbon<ribbons;ribbon++){
        drawCtx.beginPath();
        for(var step=0;step<=18;step++){
            var t=step/18;
            var px=-226+t*205;
            var amplitude=(reduced?8:11)+t*5;
            var phase=now*0.014+ribbon*Math.PI*2/3;
            var py=Math.sin(t*Math.PI*3.1+phase)*amplitude;
            if(step===0)drawCtx.moveTo(px,py);
            else drawCtx.lineTo(px,py);
        }
        drawCtx.strokeStyle=ribbon===1?"rgba(255,205,116,0.8)":"rgba(105,231,255,0.82)";
        drawCtx.lineWidth=ribbon===1?2.1:1.7;
        drawCtx.shadowColor=ribbon===1?"#ffb65c":"#58eaff";
        drawCtx.shadowBlur=reduced?3:8;
        drawCtx.globalAlpha=(0.62+0.18*Math.sin(now/35+ribbon))*pulse;
        drawCtx.stroke();
    }

    // Fast parallel streaks rush backwards from the drill.
    var streaks=reduced?3:8;
    drawCtx.shadowBlur=reduced?2:6;
    for(var streak=0;streak<streaks;streak++){
        var travel=(now*0.42+streak*31)%220;
        var sx=-30-travel;
        var sy=Math.sin(now/48+streak*2.1)*(reduced?7:13);
        drawCtx.globalAlpha=(0.28+0.18*Math.sin(now/29+streak))*pulse;
        drawCtx.strokeStyle=streak%3===0?"#fff0bd":(streak%2?"#ffad5c":"#9cefff");
        drawCtx.lineWidth=streak%3===0?2.2:1.25;
        drawCtx.beginPath();
        drawCtx.moveTo(sx,sy);
        drawCtx.lineTo(sx-26-(streak%3)*12,sy*0.45);
        drawCtx.stroke();
    }

    // Small sparks peel away from the wake.
    var sparks=reduced?3:7;
    for(var spark=0;spark<sparks;spark++){
        var sparkPhase=(now*0.19+spark*37)%235;
        var sparkX=-26-sparkPhase;
        var sparkY=Math.sin(now/31+spark*1.8)*(reduced?12:20);
        var sparkSize=reduced?1.5:2+(spark%3)*0.55;
        drawCtx.globalAlpha=0.45+0.35*Math.sin(now/22+spark*2);
        drawCtx.fillStyle=spark%2?"#ffe1a0":"#a8f4ff";
        drawCtx.shadowColor=drawCtx.fillStyle;
        drawCtx.shadowBlur=reduced?2:7;
        drawCtx.beginPath();
        drawCtx.arc(sparkX,sparkY,sparkSize,0,Math.PI*2);
        drawCtx.fill();
    }
    drawCtx.restore();
    return true;
}
function renderGurrenDrillJet(drawCtx,jet){
    if(!drawCtx||!jet)return false;
    var dx=Number(jet.dirX)||0,dy=Number(jet.dirY)||-1;
    var length=Math.hypot(dx,dy)||1;dx/=length;dy/=length;
    var angle=Math.atan2(dy,dx);
    var now=performance.now();
    // Турбина пульсирует и колышется, как реактивное синее пламя.
    var pulse=0.82+Math.sin(now/34)*0.18;
    var wave=Math.sin(now/19);
    var wave2=Math.sin(now/27+1.4);
    var reduced=!!(window.MBShouldReduceBossEffects&&window.MBShouldReduceBossEffects());
    drawCtx.save();
    drawCtx.translate((Number(jet.x)||0)-dx*15,(Number(jet.y)||0)-dy*15);
    drawCtx.rotate(angle);
    drawCtx.globalCompositeOperation="lighter";
    drawCtx.globalAlpha=1;
    drawCtx.lineCap="round";
    drawCtx.lineJoin="round";
    if("filter" in drawCtx)drawCtx.filter="none";

    // Внешний факел: глубокий синий у основания переходит в яркий голубой.
    var outer=drawCtx.createLinearGradient(-116,0,14,0);
    outer.addColorStop(0,"rgba(20,75,255,0)");
    outer.addColorStop(0.18,"rgba(24,92,255,0.42)");
    outer.addColorStop(0.46,"rgba(31,157,255,0.78)");
    outer.addColorStop(0.76,"rgba(65,218,255,0.96)");
    outer.addColorStop(1,"rgba(220,252,255,0.42)");
    drawCtx.save();
    drawCtx.globalAlpha=pulse;
    drawCtx.fillStyle=outer;
    drawCtx.shadowColor="#168dff";
    drawCtx.shadowBlur=reduced?10:25;
    drawCtx.beginPath();
    drawCtx.moveTo(12,-10);
    drawCtx.quadraticCurveTo(-15,-27+wave*3,-45,-15+wave2*3);
    drawCtx.quadraticCurveTo(-78,-25+wave*5,-116+wave*9,0);
    drawCtx.quadraticCurveTo(-78,24-wave2*5,-45,15-wave*3);
    drawCtx.quadraticCurveTo(-13,25-wave*3,12,10);
    drawCtx.closePath();
    drawCtx.fill();
    drawCtx.restore();

    // Подвижные языки пламени разной длины создают живое мерцание.
    var flameCount=reduced?1:3;
    for(var flame=0;flame<flameCount;flame++){
        var phase=now/17+flame*2.15;
        var flicker=Math.sin(phase)*9;
        var flutter=Math.cos(phase*0.73)*5;
        var offset=(flame-1)*4;
        var flameLength=(flame===1?94:76)+flicker;
        var flameGrad=drawCtx.createLinearGradient(-flameLength,0,10,0);
        flameGrad.addColorStop(0,"rgba(32,112,255,0)");
        flameGrad.addColorStop(0.28,"rgba(38,155,255,0.55)");
        flameGrad.addColorStop(0.7,"rgba(70,220,255,0.94)");
        flameGrad.addColorStop(1,"rgba(239,255,255,0.98)");
        drawCtx.save();
        drawCtx.globalAlpha=(0.66+0.18*Math.sin(phase))*pulse;
        drawCtx.fillStyle=flameGrad;
        drawCtx.shadowColor="#50dfff";
        drawCtx.shadowBlur=reduced?6:16;
        drawCtx.beginPath();
        drawCtx.moveTo(9,-4+offset);
        drawCtx.quadraticCurveTo(-17,-13+offset+flutter,-42+flicker,-7+offset);
        drawCtx.quadraticCurveTo(-61+flicker,offset+flutter,-flameLength,flutter*0.55+offset);
        drawCtx.quadraticCurveTo(-66+flicker,10+offset,-34+flicker,8+offset);
        drawCtx.quadraticCurveTo(-9,8+offset,9,4+offset);
        drawCtx.closePath();
        drawCtx.fill();
        drawCtx.restore();
    }

    // Бело-голубое горячее ядро турбины.
    drawCtx.save();
    drawCtx.globalAlpha=0.72+0.2*pulse;
    drawCtx.strokeStyle="#e9fdff";
    drawCtx.lineWidth=reduced?2.8:4;
    drawCtx.shadowColor="#9af3ff";
    drawCtx.shadowBlur=reduced?6:14;
    drawCtx.beginPath();
    drawCtx.moveTo(-2,0);
    drawCtx.quadraticCurveTo(-23,wave*3,-54-Math.sin(now/23)*12,0);
    drawCtx.stroke();

    // Тонкие скоростные полосы тоже двигаются и остаются в холодной палитре.
    if(!reduced){
        for(var streak=0;streak<6;streak++){
            var side=(streak-2.5)*3.3;
            var streakWave=Math.sin(now/22+streak*1.7);
            drawCtx.globalAlpha=0.34+0.24*Math.sin(now/24+streak*1.3);
            drawCtx.strokeStyle=streak%3===0?"#ffffff":(streak%2?"#58dfff":"#438cff");
            drawCtx.lineWidth=streak%3===0?1.8:1.35;
            drawCtx.beginPath();
            drawCtx.moveTo(-7,side*0.35);
            drawCtx.quadraticCurveTo(-31,-side*1.7+streakWave*3,-66-Math.sin(now/17+streak)*18,side*1.5);
            drawCtx.stroke();
        }
    }
    drawCtx.restore();
    drawCtx.restore();
    return true;
}
function mbFinishGurrenDrillGif(){
    var player=_mbGurrenGifPlayer;
    if(!player)return;
    player.finished=true;
    player.tailLooping=false;
    player.generation++;
    player.decoding=false;
    player.nextFrameAt=0;
    if(player.frame&&typeof player.frame.close==="function")player.frame.close();
    player.frame=null;
}
function renderGurrenDrillImpact(drawCtx,impact){
    if(!drawCtx||!impact)return false;
    if(!impact.explosionStarted){
        if(!impact.uniqueHoming)return true;
        var now=performance.now();
        var dx=Number(impact.dirX)||0,dy=Number(impact.dirY)||0;
        var noseOffset=Math.max(70,Number(impact.noseOffset)||126);
        var tipX=(Number(impact.drillX)||0)+dx*noseOffset;
        var tipY=(Number(impact.drillY)||0)+dy*noseOffset;
        var pulse=0.8+Math.sin(now/38)*0.2;
        drawCtx.save();
        drawCtx.translate(tipX,tipY);
        drawCtx.globalCompositeOperation="lighter";
        drawCtx.globalAlpha=0.72+0.25*pulse;
        drawCtx.strokeStyle="#d8fbff";
        drawCtx.lineWidth=2;
        drawCtx.shadowColor="#64eaff";
        drawCtx.shadowBlur=window.MBShouldReduceBossEffects&&window.MBShouldReduceBossEffects()?4:10;
        drawCtx.beginPath();
        drawCtx.arc(0,0,6+3*pulse,0,Math.PI*2);
        drawCtx.stroke();
        for(var spark=0;spark<4;spark++){
            var sparkAngle=now*0.006+spark*Math.PI/2;
            var sparkLength=8+5*Math.sin(now/25+spark);
            drawCtx.strokeStyle=spark%2?"#ffe0a0":"#ffffff";
            drawCtx.beginPath();
            drawCtx.moveTo(Math.cos(sparkAngle)*5,Math.sin(sparkAngle)*5);
            drawCtx.lineTo(Math.cos(sparkAngle)*sparkLength,Math.sin(sparkAngle)*sparkLength);
            drawCtx.stroke();
        }
        drawCtx.restore();
        return true;
    }
    var elapsed=Math.max(0,performance.now()-(Number(impact.startedAt)||0));
    var duration=Math.max(1,Number(impact.duration)||1050);
    if(elapsed>=duration)return false;
    var progress=Math.max(0,Math.min(1,elapsed/duration));
    var fade=Math.pow(1-progress,1.35);
    var reduced=!!(window.MBShouldReduceBossEffects&&window.MBShouldReduceBossEffects());
    var rayCount=reduced?12:24;
    drawCtx.save();
    drawCtx.translate(Number(impact.x)||0,Number(impact.y)||0);
    drawCtx.globalCompositeOperation="lighter";
    drawCtx.globalAlpha=1;
    drawCtx.lineCap="round";
    drawCtx.lineJoin="round";
    if("filter" in drawCtx)drawCtx.filter="none";

    // Тройная ударная волна: холодное спиральное ядро, белый контур и золотой след.
    for(var ring=0;ring<3;ring++){
        var delay=ring*95;
        var ringProgress=Math.max(0,Math.min(1,(elapsed-delay)/(duration-delay)));
        if(elapsed<delay||ringProgress>=1)continue;
        var radius=14+ringProgress*(ring===0?122:(ring===1?101:82));
        drawCtx.save();
        drawCtx.globalAlpha=(1-ringProgress)*fade*(ring===2?0.72:0.9);
        drawCtx.strokeStyle=ring===1?"#ffffff":(ring===2?"#ffd98a":"#55eaff");
        drawCtx.lineWidth=(1-ringProgress)*(ring===0?7:4)+0.8;
        drawCtx.shadowColor=drawCtx.strokeStyle;
        drawCtx.shadowBlur=reduced?5:15;
        drawCtx.beginPath();
        drawCtx.arc(0,0,radius,0,Math.PI*2);
        drawCtx.stroke();
        drawCtx.restore();
    }

    // Вспышка в центре попадания.
    var flash= Math.max(0,1-elapsed/230);
    if(flash>0){
        var glow=drawCtx.createRadialGradient(0,0,2,0,0,18+flash*58);
        glow.addColorStop(0,"rgba(255,255,255,1)");
        glow.addColorStop(0.22,"rgba(190,250,255,0.98)");
        glow.addColorStop(0.58,"rgba(69,211,255,0.58)");
        glow.addColorStop(1,"rgba(69,211,255,0)");
        drawCtx.globalAlpha=flash;
        drawCtx.fillStyle=glow;
        drawCtx.beginPath();
        drawCtx.arc(0,0,18+flash*58,0,Math.PI*2);
        drawCtx.fill();
    }

    // Лучи энергии расходятся от точки удара.
    drawCtx.save();
    drawCtx.globalAlpha=fade*0.88;
    drawCtx.shadowBlur=reduced?4:11;
    for(var ray=0;ray<rayCount;ray++){
        var angle=(Math.PI*2*ray/rayCount)+(Number(impact.rotation)||0)+elapsed*0.00042;
        var inner=12+progress*12;
        var length=(reduced?42:66)+(Math.sin(ray*2.17+elapsed*0.012)*0.5+0.5)*(reduced?25:58);
        var outer=inner+length*(0.35+progress*0.65);
        drawCtx.strokeStyle=ray%4===0?"#ffffff":(ray%3===0?"#ffd58b":"#6beaff");
        drawCtx.lineWidth=ray%4===0?2.8:1.5;
        drawCtx.shadowColor=drawCtx.strokeStyle;
        drawCtx.beginPath();
        drawCtx.moveTo(Math.cos(angle)*inner,Math.sin(angle)*inner);
        drawCtx.lineTo(Math.cos(angle)*outer,Math.sin(angle)*outer);
        drawCtx.stroke();
    }
    drawCtx.restore();

    // Три вращающиеся дуги создают ощущение спирального разрыва.
    if(!reduced){
        drawCtx.save();
        drawCtx.globalAlpha=fade*0.82;
        drawCtx.lineWidth=3.2;
        for(var arc=0;arc<3;arc++){
            var arcRadius=34+arc*17+progress*28;
            var arcStart=elapsed*0.0032+arc*Math.PI*2/3;
            drawCtx.strokeStyle=arc===1?"#fff0bd":"#66eaff";
            drawCtx.shadowColor=drawCtx.strokeStyle;
            drawCtx.shadowBlur=12;
            drawCtx.beginPath();
            drawCtx.arc(0,0,arcRadius,arcStart,arcStart+1.55);
            drawCtx.stroke();
        }
        drawCtx.restore();
    }

    // Крупные световые осколки, разлетающиеся от центра.
    var shardCount=reduced?6:12;
    drawCtx.save();
    drawCtx.globalAlpha=fade*0.9;
    for(var shard=0;shard<shardCount;shard++){
        var shardAngle=(Math.PI*2*shard/shardCount)+0.24+elapsed*0.00075;
        var shardDistance=24+progress*72;
        var shardSize=(reduced?5:8)*(1-progress*0.35);
        var sx=Math.cos(shardAngle)*shardDistance;
        var sy=Math.sin(shardAngle)*shardDistance;
        drawCtx.fillStyle=shard%3===0?"#fff4c9":(shard%2?"#7ceaff":"#ffbd70");
        drawCtx.shadowColor=drawCtx.fillStyle;
        drawCtx.shadowBlur=reduced?3:8;
        drawCtx.beginPath();
        drawCtx.moveTo(sx+Math.cos(shardAngle)*shardSize*1.8,sy+Math.sin(shardAngle)*shardSize*1.8);
        drawCtx.lineTo(sx+Math.cos(shardAngle+2.35)*shardSize,sy+Math.sin(shardAngle+2.35)*shardSize);
        drawCtx.lineTo(sx+Math.cos(shardAngle-2.35)*shardSize,sy+Math.sin(shardAngle-2.35)*shardSize);
        drawCtx.closePath();
        drawCtx.fill();
    }
    drawCtx.restore();

    // Последнее бело-голубое ядро постепенно схлопывается.
    var coreRadius=Math.max(1,17*(1-progress)*0.72);
    drawCtx.globalAlpha=fade;
    drawCtx.shadowColor="#7aeaff";
    drawCtx.shadowBlur=reduced?4:13;
    drawCtx.fillStyle="#eaffff";
    drawCtx.beginPath();
    drawCtx.arc(0,0,coreRadius,0,Math.PI*2);
    drawCtx.fill();
    drawCtx.restore();
    return true;
}
function renderGurrenBurrowVisuals(targetCtx, context) {
    if (!targetCtx || !_superState) return false;
    var visualContext = context || (typeof getBossContext === "function" ? getBossContext() : null);
    if (!visualContext) return false;
    var hx = Number(visualContext.getHeartX()) || 0;
    var hy = Number(visualContext.getHeartY()) || 0;
    var hSize = Number(visualContext.getHeartSize()) || 12;
    var drew = false;

    var gurrenStones = getGurrenStonePositions(visualContext);
    if (gurrenStones.length) {
        targetCtx.save();
        targetCtx.globalCompositeOperation = "lighter";
        gurrenStones.forEach(function (stone, index) {
            targetCtx.save();
            targetCtx.translate(stone.x, stone.y);
            targetCtx.rotate(Math.sin(performance.now() / 520 + index * 1.7) * 0.12);
            targetCtx.shadowColor = "#d5a26c";
            targetCtx.shadowBlur = 12;
            var rock = targetCtx.createLinearGradient(-12, -9, 12, 9);
            rock.addColorStop(0, "#f3d09a");
            rock.addColorStop(0.45, "#9d7650");
            rock.addColorStop(1, "#49382b");
            targetCtx.fillStyle = rock;
            targetCtx.strokeStyle = "#ffe0aa";
            targetCtx.lineWidth = 1.5;
            targetCtx.beginPath();
            targetCtx.moveTo(-11, -3); targetCtx.lineTo(-5, -10); targetCtx.lineTo(6, -8);
            targetCtx.lineTo(12, -1); targetCtx.lineTo(7, 9); targetCtx.lineTo(-5, 8); targetCtx.closePath();
            targetCtx.fill(); targetCtx.stroke();
            targetCtx.strokeStyle = "rgba(255,235,195,.8)";
            targetCtx.lineWidth = 1.3;
            targetCtx.beginPath(); targetCtx.moveTo(-5, -5); targetCtx.lineTo(3, 4); targetCtx.stroke();
            targetCtx.restore();
        });
        targetCtx.restore();
        drew = true;
    }

    var dirtParticles = Array.isArray(_superState.gurrenDigParticles) ? _superState.gurrenDigParticles : [];
    if (dirtParticles.length) {
        targetCtx.save();
        targetCtx.globalCompositeOperation = "source-over";
        dirtParticles.forEach(function (piece) {
            var alpha = Math.max(0,Math.min(1,piece.life/Math.max(0.01,piece.maxLife)));
            targetCtx.save();
            targetCtx.translate(piece.x,piece.y);
            targetCtx.rotate(piece.rotation);
            targetCtx.globalAlpha = alpha;
            targetCtx.fillStyle = piece.color;
            targetCtx.strokeStyle = "rgba(235,195,145,.65)";
            targetCtx.lineWidth = 0.8;
            targetCtx.shadowColor = "#9c6a3d";
            targetCtx.shadowBlur = 4;
            targetCtx.beginPath();
            targetCtx.moveTo(-piece.size,-piece.size*0.25);
            targetCtx.lineTo(-piece.size*0.25,-piece.size);
            targetCtx.lineTo(piece.size,piece.size*0.1);
            targetCtx.lineTo(piece.size*0.2,piece.size*0.8);
            targetCtx.lineTo(-piece.size*0.8,piece.size*0.55);
            targetCtx.closePath();
            targetCtx.fill();
            targetCtx.stroke();
            targetCtx.restore();
        });
        targetCtx.restore();
        drew = true;
    }

    var activeBurrow = _superState.gurrenDrill;
    if (activeBurrow && activeBurrow.active && Number(activeBurrow.endsAt) > Date.now()) {
        var burrowTime = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
        var burrowScale = Math.max(0.8,Math.min(1.65,hSize/12));
        var burrowAngle = burrowTime * 0.0045;
        var burrowReduced = !!(window.MBShouldReduceBossEffects && window.MBShouldReduceBossEffects());
        targetCtx.save();
        targetCtx.translate(hx,hy+Math.max(5,hSize*0.55));
        targetCtx.globalCompositeOperation = "lighter";
        for (var burrowRing=0;burrowRing<2;burrowRing++) {
            targetCtx.save();
            targetCtx.rotate(burrowAngle*(burrowRing===0?1:-0.72)+burrowRing*0.8);
            targetCtx.globalAlpha = 0.72-burrowRing*0.16;
            targetCtx.strokeStyle = burrowRing===0 ? "#e5b879" : "#8a5634";
            targetCtx.shadowColor = targetCtx.strokeStyle;
            targetCtx.shadowBlur = burrowReduced ? 2 : 7;
            targetCtx.lineWidth = (burrowRing===0?3.2:2.2)*burrowScale;
            targetCtx.beginPath();
            targetCtx.ellipse(0,0,(24+burrowRing*9)*burrowScale,(7+burrowRing*3)*burrowScale,
                0,burrowRing*0.8,Math.PI*1.72+burrowRing*0.8);
            targetCtx.stroke();
            targetCtx.restore();
        }
        var dirtClods = burrowReduced ? 5 : 8;
        for (var dirtClod=0;dirtClod<dirtClods;dirtClod++) {
            var clodAngle = burrowAngle*1.35 + dirtClod*Math.PI*2/dirtClods;
            var clodRadius = (22+Math.sin(burrowTime*0.012+dirtClod)*5)*burrowScale;
            var clodX = Math.cos(clodAngle)*clodRadius;
            var clodY = Math.sin(clodAngle)*clodRadius*0.34;
            targetCtx.globalAlpha = 0.78;
            targetCtx.fillStyle = dirtClod%2 ? "#b17b49" : "#e0b47a";
            targetCtx.beginPath();
            targetCtx.arc(clodX,clodY,burrowScale*(2.2+(dirtClod%3)*0.8),0,Math.PI*2);
            targetCtx.fill();
        }
        targetCtx.restore();
        drew = true;
    }
    return drew;
}
window.MBDrawGurrenBurrowVisuals = renderGurrenBurrowVisuals;

function renderSuperVisuals(renderContext) {
    // Не отключаем весь слой супер-эффектов на телефоне: ключевые визуалы способностей должны оставаться видимыми.
    // Более тяжёлые декоративные слои ограничиваются отдельно в рендерерах соответствующих боссов.
    if (!ctx && !renderContext) return;
    var drillDrawContext = renderContext && typeof renderContext.drawImage === "function" ? renderContext : ctx;
    var ctxB = getBossContext();
    if (!ctxB) return;
    var hx = ctxB.getHeartX();
    var hy = ctxB.getHeartY();
    var hSize = ctxB.getHeartSize();
    renderJohnnyTuskEffects(drillDrawContext, ctxB);
    renderJohnnyTuskEscape(drillDrawContext, ctxB);

    // Рисуем эффекты Гуррена на canvas текущего боя, в том числе в уникальных аренах.
    renderGurrenBurrowVisuals(drillDrawContext,ctxB);

    var arkShip=mbGurrenArkShipForContext(ctxB);
    if(arkShip)renderGurrenArkShip(ctx,arkShip);
    // Модель второй формы теперь рисуется вместо сердца в рендерере игрока.

    var chargeVisual=_superState.gurrenDrillCharge;
    if(chargeVisual){
        var chargeX=hx+chargeVisual.dirX*64;
        var chargeY=hy+chargeVisual.dirY*64;
        var chargeAngle=Math.atan2(chargeVisual.dirY,chargeVisual.dirX)+Math.PI/2;
        renderGurrenAnimeDrill(drillDrawContext,chargeX,chargeY,chargeAngle,chargeVisual.uniqueHoming?1.25:2.5,0);
    }
    var thrownDrill=_superState.gurrenThrownDrill;
    if(thrownDrill){
        renderGurrenDrillFlightEffects(drillDrawContext,thrownDrill);
        renderGurrenAnimeDrill(drillDrawContext,thrownDrill.x,thrownDrill.y,thrownDrill.angle||0,thrownDrill.uniqueHoming?1.25:2.5,0);
    }
    var drillVisual=_superState.gurrenDrillVisual;
    var drillImpact=_superState.gurrenDrillImpact;
    var holdDrillFrame=!!drillImpact;
    if(!chargeVisual&&!thrownDrill&&drillVisual&&(!_mbGurrenGifPlayer.finished||holdDrillFrame||_mbGurrenGifPlayer.tailLooping)&&
        (!drillVisual.contextType||drillVisual.contextType===ctxB.type)){
        renderGurrenAnimeDrill(drillDrawContext,drillVisual.x,drillVisual.y,drillVisual.angle||0,drillImpact&&drillImpact.uniqueHoming?1.25:2.5,0,holdDrillFrame);
    }
    if(drillImpact&&(!drillImpact.contextType||drillImpact.contextType===ctxB.type)){
        if(!renderGurrenDrillImpact(drillDrawContext,drillImpact))_superState.gurrenDrillImpact=null;
    }
    var drillJet=_superState.gurrenDrillJet;
    if(drillJet&&(!drillJet.contextType||drillJet.contextType===ctxB.type))
        renderGurrenDrillJet(drillDrawContext,drillJet);
    var autoDrills=Array.isArray(_superState.gurrenAutoDrills)?_superState.gurrenAutoDrills:[];
    if(autoDrills.length){
        ctx.save();ctx.globalCompositeOperation="lighter";
        autoDrills.forEach(function(drill){
            if(!drill)return;
            (drill.trail||[]).forEach(function(point,index){ctx.globalAlpha=(index+1)/(Math.max(1,drill.trail.length+1))*.35;ctx.fillStyle="#ffc06c";ctx.beginPath();ctx.arc(point.x,point.y,1.4,0,Math.PI*2);ctx.fill();});
            ctx.globalAlpha=1;ctx.save();ctx.translate(drill.x,drill.y);ctx.rotate(drill.angle||0);ctx.shadowColor="#ffd18a";ctx.shadowBlur=10;
            var autoGrad=ctx.createLinearGradient(-4,0,4,-14);autoGrad.addColorStop(0,"#7b583d");autoGrad.addColorStop(.45,"#e4e9ef");autoGrad.addColorStop(1,"#fff");
            ctx.fillStyle=autoGrad;ctx.strokeStyle="#a7472d";ctx.lineWidth=1;
            ctx.beginPath();ctx.moveTo(-3.2,4);ctx.lineTo(-2,-3);ctx.lineTo(0,-13);ctx.lineTo(2,-3);ctx.lineTo(3.2,4);ctx.closePath();ctx.fill();ctx.stroke();
            ctx.strokeStyle="#c65a39";ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(-2.4,3);ctx.quadraticCurveTo(2,-1,-1,-5);ctx.quadraticCurveTo(2,-9,0,-12);ctx.stroke();ctx.restore();
        });
        ctx.restore();
    }

    renderDioVisuals(ctxB);
    if(ctxB.type!=="arena"&&typeof window.dioRenderPlayerAndStand==="function")window.dioRenderPlayerAndStand(ctxB);
    else if(typeof window.dioRenderSkillEffects==="function")window.dioRenderSkillEffects(ctxB);
    if (typeof window.gojoRenderVisuals === "function") window.gojoRenderVisuals(ctxB);

    // ★ ТАКАБА: шутка и комедийные модели рисуются в canvas текущего уникального босса.
    var takabaDrawCtx = drillDrawContext;
    if (ctxB.type !== "arena" && takabaDrawCtx &&
        (_superState.takabaRandomEventTimer > 0 || _superState.takabaJokeActive)) {
        takabaDrawCtx.save();
        if (_superState.takabaBgColor) {
            takabaDrawCtx.globalAlpha = _superState.takabaJokeActive ? 0.16 : 0.10;
            takabaDrawCtx.fillStyle = _superState.takabaBgColor;
            takabaDrawCtx.fillRect(0, 0, 400, 500);
        }

        var ta = [];
        try {
            ta = ctxB.getAttacks ? ctxB.getAttacks() : [];
            if (!Array.isArray(ta)) ta = [];
        } catch (_takabaAttackError) { ta = []; }

        if (_superState.takabaBallMode) {
            takabaDrawCtx.font = "16px sans-serif";
            takabaDrawCtx.textAlign = "center";
            for (var ti = 0; ti < Math.min(24, ta.length); ti++) {
                var tv = ta[ti];
                if (!tv || !Number.isFinite(Number(tv.x)) || !Number.isFinite(Number(tv.y))) continue;
                takabaDrawCtx.globalAlpha = 0.9;
                takabaDrawCtx.fillText("🎈", Number(tv.x), Number(tv.y) + 5);
            }
        }

        if (_superState.takabaDuckMode) {
            takabaDrawCtx.font = "20px sans-serif";
            takabaDrawCtx.textAlign = "center";
            var duckOffsets = [[-32,-18],[30,-28],[-22,25],[27,30]];
            for (var di = 0; di < duckOffsets.length; di++) {
                takabaDrawCtx.globalAlpha = 0.85;
                takabaDrawCtx.fillText("🦆", hx + duckOffsets[di][0], hy + duckOffsets[di][1]);
            }
        }

        if (_superState.takabaRainbowTrail) {
            var trail = window.__mbTakabaUniqueTrail || (window.__mbTakabaUniqueTrail = []);
            trail.push({x:hx,y:hy});
            if (trail.length > 12) trail.shift();
            for (var tr = 1; tr < trail.length; tr++) {
                takabaDrawCtx.globalAlpha = (tr / trail.length) * 0.55;
                takabaDrawCtx.strokeStyle = "hsl(" + ((performance.now() / 7 + tr * 32) % 360) + ",100%,60%)";
                takabaDrawCtx.lineWidth = 2 + tr * 0.35;
                takabaDrawCtx.beginPath();
                takabaDrawCtx.moveTo(trail[tr-1].x, trail[tr-1].y);
                takabaDrawCtx.lineTo(trail[tr].x, trail[tr].y);
                takabaDrawCtx.stroke();
            }
        } else if (window.__mbTakabaUniqueTrail) {
            window.__mbTakabaUniqueTrail.length = 0;
        }

        if (_superState.takabaRandomColors) {
            takabaDrawCtx.save();
            takabaDrawCtx.globalAlpha = 0.8;
            for (var ci = 0; ci < Math.min(18, ta.length); ci++) {
                var ca = ta[ci];
                if (!ca || !Number.isFinite(Number(ca.x)) || !Number.isFinite(Number(ca.y))) continue;
                var cr = Math.max(5, Math.min(22, Number(ca.size || ca.radius || 9)));
                takabaDrawCtx.strokeStyle = "hsl(" + ((performance.now() / 5 + ci * 41) % 360) + ",100%,65%)";
                takabaDrawCtx.lineWidth = 2;
                takabaDrawCtx.beginPath();
                takabaDrawCtx.arc(Number(ca.x), Number(ca.y), cr + 3, 0, Math.PI * 2);
                takabaDrawCtx.stroke();
            }
            takabaDrawCtx.restore();
        }

        if (_superState.takabaLaughText) {
            takabaDrawCtx.font = "bold 14px monospace";
            takabaDrawCtx.textAlign = "center";
            for (var li = 0; li < 5; li++) {
                takabaDrawCtx.globalAlpha = 0.25 + 0.15 * Math.sin(performance.now() / 120 + li);
                takabaDrawCtx.fillStyle = "#ff66ff";
                takabaDrawCtx.fillText("ХА-ХА-ХА", 55 + li * 75, 55 + Math.sin(performance.now() / 180 + li) * 18);
            }
        }

        if (_superState.takabaJokeActive && _superState.takabaCurrentJoke) {
            var jokeText = String(_superState.takabaCurrentJoke);
            var jokeWords = jokeText.split(/\s+/);
            var jokeLines = [], jokeLine = "";
            takabaDrawCtx.font = "bold 14px Arial, sans-serif";
            for (var wi = 0; wi < jokeWords.length; wi++) {
                var candidate = jokeLine ? jokeLine + " " + jokeWords[wi] : jokeWords[wi];
                if (jokeLine && takabaDrawCtx.measureText(candidate).width > 306) {
                    jokeLines.push(jokeLine);
                    jokeLine = jokeWords[wi];
                } else jokeLine = candidate;
            }
            if (jokeLine) jokeLines.push(jokeLine);
            var jokeBoxH = 48 + Math.min(4, jokeLines.length) * 19;
            var jokeBoxY = Math.max(105, Math.min(500 - jokeBoxH - 18, hy - jokeBoxH / 2));
            takabaDrawCtx.globalAlpha = 0.97;
            takabaDrawCtx.fillStyle = "rgba(35, 7, 42, 0.96)";
            takabaDrawCtx.fillRect(22, jokeBoxY, 356, jokeBoxH);
            takabaDrawCtx.strokeStyle = "#ff8cff";
            takabaDrawCtx.lineWidth = 3;
            takabaDrawCtx.strokeRect(22, jokeBoxY, 356, jokeBoxH);
            takabaDrawCtx.fillStyle = "#ffffff";
            takabaDrawCtx.textAlign = "center";
            takabaDrawCtx.font = "900 17px Arial, sans-serif";
            takabaDrawCtx.fillText("🎭 ШУТКА ТАКАБЫ", 200, jokeBoxY + 22);
            takabaDrawCtx.font = "bold 14px Arial, sans-serif";
            for (var wli = 0; wli < Math.min(4, jokeLines.length); wli++) {
                takabaDrawCtx.fillText(jokeLines[wli], 200, jokeBoxY + 45 + wli * 19);
            }
        }
        takabaDrawCtx.restore();
    }

    if (_superState.realityCracks.length > 0) {
        ctx.save();
        ctx.strokeStyle = "rgba(0, 255, 255, 0.9)";
        ctx.lineWidth = 3;
        ctx.shadowColor = "#00ffff";
        ctx.shadowBlur = 10;
        _superState.realityCracks.forEach(function(cr) {
            ctx.globalAlpha = cr.life;
            ctx.beginPath();
            ctx.moveTo(cr.x1, cr.y1);
            var cx = cr.x1, cy = cr.y1;
            for(var i=1; i<=4; i++) {
                var t = i / 4;
                cx = cr.x1 + (cr.x2 - cr.x1) * t + (Math.random()-0.5)*40;
                cy = cr.y1 + (cr.y2 - cr.y1) * t + (Math.random()-0.5)*40;
                ctx.lineTo(cx, cy);
            }
            ctx.stroke();
        });
        ctx.restore();
    }
    // ★ РАЗЛОМ ДЕКУ: усиленный VFX-слой поверх существующей атаки.
    if (_superState.dekuSmashActive) {
        ctx.save();
        var dNow = performance.now();
        var dAge = Math.max(0, (dNow - (_superState.dekuSmashStartedAt || dNow)) / 1000);
        var pulse = 1 + Math.sin(dNow / 45) * 0.12;
        var power = Math.min(1, dAge / 0.35);
        ctx.globalCompositeOperation = "lighter";

        // Огромные энергетические кольца.
        for (var dr = 0; dr < 4; dr++) {
            var rr = (45 + dr * 24) + ((dAge * (260 + dr * 55)) % 310);
            ctx.globalAlpha = Math.max(0, 0.75 - rr / 430);
            ctx.strokeStyle = dr % 2 ? "#baffff" : "#44ff44";
            ctx.lineWidth = 2 + (3 - dr) * 0.8;
            ctx.shadowColor = "#44ff44";
            ctx.shadowBlur = 18;
            ctx.beginPath();
            ctx.arc(hx, hy, rr * pulse, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Молнии от центра к краям.
        ctx.shadowColor = "#428770";
        ctx.shadowBlur = 18;
        for (var dl = 0; dl < 16; dl++) {
            var da = (dl / 16) * Math.PI * 2 + dNow / 900;
            var dl1 = 30 + (dl % 3) * 8;
            var dl2 = 145 + (dl % 4) * 34;
            ctx.globalAlpha = 0.45 + 0.35 * Math.abs(Math.sin(dNow / 90 + dl));
            ctx.strokeStyle = dl % 3 === 0 ? "#00FFA9" : "#428770";
            ctx.lineWidth = 1.5 + Math.random() * 2;
            ctx.beginPath();
            ctx.moveTo(hx + Math.cos(da) * dl1, hy + Math.sin(da) * dl1);
            var mx = hx + Math.cos(da) * (dl1 + dl2 * 0.5) + (Math.random() - 0.5) * 28;
            var my = hy + Math.sin(da) * (dl1 + dl2 * 0.5) + (Math.random() - 0.5) * 28;
            ctx.lineTo(mx, my);
            ctx.lineTo(hx + Math.cos(da) * (dl1 + dl2), hy + Math.sin(da) * (dl1 + dl2));
            ctx.stroke();
        }

        // Светящийся центр перед финальным ударом.
        var coreR = (18 + Math.sin(dNow / 70) * 5) * (1 + power * 1.8);
        var core = ctx.createRadialGradient(hx, hy, 0, hx, hy, coreR * 2.8);
        core.addColorStop(0, "rgba(255,255,255,0.95)");
        core.addColorStop(0.18, "rgba(170,255,170,0.9)");
        core.addColorStop(0.55, "rgba(68,255,68,0.35)");
        core.addColorStop(1, "rgba(68,255,68,0)");
        ctx.fillStyle = core;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(hx, hy, coreR * 2.8, 0, Math.PI * 2);
        ctx.fill();

        // Финальный вертикальный разлом.
        if (dAge > 1.15) {
            var fp = Math.min(1, (dAge - 1.15) / 0.45);
            ctx.globalAlpha = 0.8 * (1 - Math.max(0, fp - 0.75) / 0.25);
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 4 + fp * 8;
            ctx.shadowColor = "#428770";
            ctx.shadowBlur = 28;
            ctx.beginPath();
            ctx.moveTo(hx, hy - 230 * fp);
            ctx.lineTo(hx + Math.sin(dNow / 35) * 12, hy + 230 * fp);
            ctx.stroke();
            ctx.strokeStyle = "#00FFA9";
            ctx.lineWidth = 12 + fp * 10;
            ctx.globalAlpha *= 0.35;
            ctx.stroke();
        }
        ctx.restore();
    }

    if (_superState.dekuSmashActive && _superState.dekuFists.length > 0) {
        ctx.save();
        for (var i = 0; i < _superState.dekuFists.length; i++) {
            var fist = _superState.dekuFists[i];
            if (!fist.active) continue;
            ctx.save();
            ctx.translate(fist.x, fist.y);
            ctx.shadowColor = "#ff0000";
            ctx.shadowBlur = 25;
            ctx.fillStyle = "#110000";
            ctx.beginPath();
            ctx.arc(0, 0, fist.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ff6600";
            ctx.beginPath();
            ctx.arc(0, 0, fist.radius * 0.75, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ffcc00";
            for(var p = -1.5; p <= 1.5; p++) {
                ctx.fillRect(p * 20 - 8, -fist.radius*0.4, 16, fist.radius*0.8);
            }
            ctx.fillRect(-fist.radius*0.6, -10, 20, 30);
            ctx.fillStyle = "#ff69b4";
            ctx.globalAlpha = 0.9;
            ctx.beginPath();
            ctx.arc(-15, -15, fist.radius * 0.35, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        // Закрываем внешний save() блока кулаков Разлома.
        // Без этого Canvas transform накапливался и камера уезжала после SUPER.
        ctx.restore();
    }
    if (_superState.dekuExplosions.length > 0) {
        ctx.save();
        _superState.dekuExplosions.forEach(function(exp) {
            var alpha = exp.life / exp.maxLife;
            var radius = 40 * (1 - alpha);
            var grad = ctx.createRadialGradient(exp.x, exp.y, 0, exp.x, exp.y, Math.max(0.1, radius));
            grad.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
            grad.addColorStop(0.3, 'rgba(68, 255, 68, 0.6)');
            grad.addColorStop(0.7, 'rgba(0, 200, 0, 0.2)');
            grad.addColorStop(1, 'rgba(0, 100, 0, 0)');
            ctx.fillStyle = grad;
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(exp.x, exp.y, Math.max(0.1, radius), 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.restore();
    }
    if (_superState.earthCracks.length > 0) {
        ctx.save();
        ctx.strokeStyle = "rgba(0, 255, 169, 0.9)";
        ctx.lineWidth = 2.5;
        ctx.shadowColor = "#428770";
        ctx.shadowBlur = 8;
        _superState.earthCracks.forEach(function(cr) {
            ctx.globalAlpha = cr.life;
            ctx.beginPath();
            var startX = cr.x;
            var startY = cr.y;
            ctx.moveTo(startX, startY);
            var endX = startX + Math.cos(cr.angle) * cr.length;
            var endY = startY + Math.sin(cr.angle) * cr.length;
            ctx.lineTo(endX, endY);
            for (var b = 0; b < 2; b++) {
                var bx = startX + (endX - startX) * (0.3 + Math.random() * 0.5);
                var by = startY + (endY - startY) * (0.3 + Math.random() * 0.5);
                var bAngle = cr.angle + (Math.random() - 0.5) * 1.2;
                var bLen = cr.length * (0.2 + Math.random() * 0.3);
                ctx.moveTo(bx, by);
                ctx.lineTo(bx + Math.cos(bAngle) * bLen, by + Math.sin(bAngle) * bLen);
            }
            ctx.stroke();
        });
        ctx.restore();
    }
    if (_superState.dekuDash && _superState.dekuDash.trail && _superState.dekuDash.trail.length > 0) {
        ctx.save();
        ctx.globalAlpha = 0.6;
        for (var t of _superState.dekuDash.trail) {
            ctx.fillStyle = "#44ff44";
            ctx.shadowColor = "#44ff44";
            ctx.shadowBlur = 15;
            ctx.beginPath();
            ctx.arc(t.x, t.y, Math.max(0.1, hSize * 0.8 * (t.life / 0.3)), 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
    for (var r of _superState.rings) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.width;
        ctx.shadowColor = r.color;
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(r.x, r.y, Math.max(0.1, r.radius), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }
    if (_superState.screenFlashWhite > 0) {
        ctx.save();
        ctx.fillStyle = "#ffffff";
        ctx.globalAlpha = Math.min(1, _superState.screenFlashWhite / 10);
        ctx.fillRect(0, 0, 400, 500);
        ctx.restore();
    }
    if (_superState.dekusActive) {
        ctx.save();
        var glowPulse = 1.0 + Math.sin(performance.now() / 60) * 0.2;
        ctx.strokeStyle = "#00FFA9";
        ctx.lineWidth = 3;
        ctx.shadowColor = "#428770";
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(hx, hy, Math.max(0.1, hSize * 1.8 * glowPulse), 0, Math.PI*2);
        ctx.stroke();
        ctx.restore();
    }
    if (_superState.garpChargeTimer > 0) {
        if (Math.random() < 0.6) drawHakiLightning(hx, hy, 90, 1.0, 1.5, "#ff0000");
        if (Math.random() < 0.4) drawHakiLightning(hx, hy, 120, 0.8, 1, "#4444ff");
        ctx.save();
        var chargePower = 1.2 - _superState.garpChargeTimer;
        ctx.translate(hx, hy);
        ctx.rotate(performance.now() / 200);
        ctx.beginPath();
        ctx.arc(0, 0, 40 + chargePower * 30, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(136, 68, 255, 0.15)";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "rgba(255, 0, 0, 0.5)";
        ctx.setLineDash([10, 15]);
        ctx.stroke();
        ctx.restore();
    }
    if (_superState.garpImpactActive) {
        var cx = _superState.garpImpactX;
        var cy = _superState.garpImpactY;
        var r = _superState.garpImpactRadius;
        var progress = r / 200;
        var alpha = 1 - Math.pow(progress, 3);
        ctx.save();
        ctx.globalAlpha = alpha;
        var grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(0.1, r));
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.1, "#ff44ff");
        grad.addColorStop(0.4, "#220088");
        grad.addColorStop(0.8, "#050022");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(0.1, r), 0, Math.PI * 2);
        ctx.fill();
        for(var i = 0; i < 30; i++) {
            var sAngle = Math.random() * Math.PI * 2;
            var sDist = Math.random() * r * 0.9;
            var sx = cx + Math.cos(sAngle + progress * 2) * sDist;
            var sy = cy + Math.sin(sAngle + progress * 2) * sDist;
            ctx.fillStyle = (Math.random() > 0.5) ? "#ffffff" : "#ffccff";
            ctx.beginPath();
            ctx.arc(sx, sy, 1 + Math.random() * 2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.strokeStyle = "#ff44ff";
        ctx.lineWidth = 15 * (1 - progress);
        ctx.shadowColor = "#ff44ff";
        ctx.shadowBlur = 30;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(0.1, r), 0, Math.PI * 2);
        ctx.stroke();
        if (Math.random() < 0.8) {
            drawHakiLightning(cx + Math.cos(Math.random()*Math.PI*2)*r, cy + Math.sin(Math.random()*Math.PI*2)*r, 80, alpha, 2, "#ff0000");
            drawHakiLightning(cx + Math.cos(Math.random()*Math.PI*2)*r, cy + Math.sin(Math.random()*Math.PI*2)*r, 100, alpha, 2, "#ff00ff");
        }
        ctx.restore();
    }
    if (_superState.garpHakiActive) {
        ctx.save();
        ctx.globalAlpha = 0.2;
        ctx.strokeStyle = "#ff0000";
        ctx.lineWidth = 4;
        ctx.shadowColor = "#ff0000";
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(hx, hy, Math.max(0.1, hSize * 2.5), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        if (Math.random() < 0.5) drawHakiLightning(hx, hy, 80, 1.0, 1.2, "#ff0000");
    }
    if (_superState.antispiralActive) {
        ctx.save();
        ctx.globalAlpha = 0.3;
        ctx.strokeStyle = "#aaddff";
        ctx.lineWidth = 3;
        ctx.shadowColor = "#aaddff";
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(hx, hy, Math.max(0.1, hSize * 3), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.15;
        ctx.beginPath();
        ctx.arc(hx, hy, Math.max(0.1, hSize * 4), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }
    if (getMainCard() && getMainCard().name === "Император Марк") {
        ctx.save();
        var wingTime = performance.now() / 180;
        var leftWingAngle = Math.sin(wingTime) * 0.25;
        var rightWingAngle = -Math.sin(wingTime) * 0.25;
        var featherGrad = ctx.createLinearGradient(0, 0, 40, 0);
        featherGrad.addColorStop(0, "rgba(255, 215, 0, 0.8)");
        featherGrad.addColorStop(0.5, "rgba(255, 140, 0, 0.6)");
        featherGrad.addColorStop(1, "rgba(255, 69, 0, 0)");
        ctx.fillStyle = featherGrad;
        ctx.shadowColor = "#ffd700";
        ctx.shadowBlur = 15;
        ctx.save();
        ctx.translate(hx - 6, hy);
        ctx.rotate(Math.PI + leftWingAngle);
        ctx.beginPath();
        ctx.ellipse(20, -5, 22, 7, 0.1, 0, Math.PI*2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(15, -12, 18, 5, 0.3, 0, Math.PI*2);
        ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.translate(hx + 6, hy);
        ctx.rotate(rightWingAngle);
        ctx.beginPath();
        ctx.ellipse(20, -5, 22, 7, -0.1, 0, Math.PI*2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(15, -12, 18, 5, -0.3, 0, Math.PI*2);
        ctx.fill();
        ctx.restore();
        ctx.restore();
        if (Math.random() < 0.05) {
            ctxB.getParticles().push({ x: hx + (Math.random()-0.5)*30, y: hy - 10, vx: (Math.random()-0.5)*1, vy: 1 + Math.random()*1.5, life: 30, maxLife: 30, color: "#ffd700", size: 2 });
        }
    }
    if (_superState.markBuffActive) {
        ctx.save();
        ctx.globalAlpha = 0.3;
        ctx.strokeStyle = "#ffd700";
        ctx.lineWidth = 4;
        ctx.shadowColor = "#ffd700";
        ctx.shadowBlur = 25;
        ctx.beginPath();
        ctx.arc(hx, hy, Math.max(0.1, hSize * 2.5), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }
    drawGarouTrail();
    var particles = ctxB.getParticles();
    for (var i = particles.length - 1; i >= 0; i--) {
        var p = particles[i];
        if (p.isLightning && p.life > 0) {
            drawLightningBolt(p.x, p.y, p.endX, p.endY, p.color, p.life / p.maxLife, p.width || 3, p.innerColor);
        }
    }
    if (_superState.fists && _superState.fists.length > 0) {
        for (var f of _superState.fists) {
            if (f.life > 0) { drawSaitamaArm(f, hx, hy, hSize); drawFist(f); }
        }
    }
    if (_superState.garouMarker && _superState.garouMarker.alpha > 0) drawCircleMarker(_superState.garouMarker.x, _superState.garouMarker.y, "#ff8800", _superState.garouMarker.alpha, 30);
    if (_superState.usoppStunTimer > 0) {
        ctx.save();
        ctx.globalAlpha = 0.8;
        ctx.shadowColor = "#ffd700";
        ctx.shadowBlur = 8;
        var stunAngle = performance.now() / 150;
        for (var i = 0; i < 4; i++) {
            var angle = (i / 4) * Math.PI * 2 + stunAngle;
            var sx = hx + Math.cos(angle) * (hSize * 1.8);
            var sy = hy + Math.sin(angle) * (hSize * 0.8) - 15;
            ctx.fillStyle = "#ffd700";
            ctx.font = "bold 14px sans-serif";
            ctx.fillText("★", sx, sy);
        }
        ctx.restore();
    }
    if (_superState.nikaActive) {
        var bounceBeat = 1.0 + Math.abs(Math.sin(performance.now() / 150)) * 0.2;
        ctx.save();
        ctx.globalAlpha = 0.2;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(hx, hy, Math.max(0.1, hSize * bounceBeat), 0, Math.PI*2);
        ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = 0.55;
        var cloudAngle = performance.now() / 800;
        ctx.translate(hx, hy);
        ctx.rotate(cloudAngle);
        for (var i = 0; i < 5; i++) {
            var angle = (i / 5) * Math.PI * 2;
            var sx = Math.cos(angle) * (hSize * 1.5);
            var sy = Math.sin(angle) * (hSize * 1.5);
            ctx.fillStyle = "#ffffff";
            ctx.shadowColor = "#eeeeee";
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(sx, sy, 7, 0, Math.PI*2);
            ctx.fill();
        }
        ctx.restore();
    }
    if (_superState.borosHeal) {
        ctx.save();
        var spiralTime = performance.now() / 200;
        var r = hSize * 2.0;
        ctx.shadowBlur = 10;
        for(var yOffset = -25; yOffset <= 25; yOffset += 5) {
            var angle1 = spiralTime + (yOffset * 0.15);
            var angle2 = spiralTime + (yOffset * 0.15) + Math.PI;
            var alpha = 1.0 - Math.abs(yOffset) / 30;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = "#66ff66";
            ctx.shadowColor = "#66ff66";
            ctx.beginPath();
            ctx.arc(hx + Math.cos(angle1)*r, hy + yOffset, 2.5, 0, Math.PI*2);
            ctx.fill();
            ctx.fillStyle = "#00ffff";
            ctx.shadowColor = "#00ffff";
            ctx.beginPath();
            ctx.arc(hx + Math.cos(angle2)*r, hy + yOffset, 2.5, 0, Math.PI*2);
            ctx.fill();
        }
        ctx.restore();
    }
    if (_superState.usoppInvuln) {
        ctx.save();
        var ghostDist = 20 + Math.sin(performance.now() / 100) * 4;
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = "rgba(255, 215, 0, 0.6)";
        ctx.beginPath();
        ctx.arc(hx - ghostDist, hy, Math.max(0.1, hSize), 0, Math.PI*2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(hx + ghostDist, hy, Math.max(0.1, hSize), 0, Math.PI*2);
        ctx.fill();
        for (var i = 0; i < 3; i++) {
            var angle = performance.now() / 500 + i * Math.PI * 2 / 3;
            var sx = hx + Math.cos(angle) * hSize * 2.5;
            var sy = hy + Math.sin(angle) * hSize * 2.5;
            ctx.fillStyle = "#ffd700";
            ctx.shadowColor = "#ffd700";
            ctx.shadowBlur = 15;
            ctx.font = "20px sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("⭐", sx, sy);
        }
        ctx.restore();
    }
    if (_superState.dandyRoulette) {
        ctx.save();
        var elapsed = performance.now() - _superState.dandyRoulette.time;
        var duration = _superState.dandyRoulette.duration;
        var isSpinning = elapsed < duration;
        var progress = isSpinning ? elapsed / duration : 1.0;
        var result = _superState.dandyRoulette.result;
        var floatY = isSpinning ? -30 * progress : -45;
        ctx.translate(hx, hy - 45 + floatY);
        if (isSpinning) { ctx.shadowBlur = 15; ctx.shadowColor = "#ffd700"; }
        var outerRot = isSpinning ? elapsed * 0.01 : 0;
        for (var i = 0; i < 12; i++) {
            var ang = (i / 12) * Math.PI * 2 + outerRot;
            var x = Math.cos(ang) * 20;
            var y = Math.sin(ang) * 20;
            ctx.fillStyle = i % 3 === 0 ? "#ff3333" : (i % 3 === 1 ? "#ffff00" : "#33ff33");
            ctx.beginPath();
            ctx.arc(x, y, 2.5, 0, Math.PI*2);
            ctx.fill();
        }
        ctx.strokeStyle = "cyan";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI*2);
        ctx.stroke();
        if (isSpinning) {
            var fastRot = elapsed * 0.03;
            for (var s = 0; s < 6; s++) {
                var ang = (s / 6) * Math.PI * 2 + fastRot;
                ctx.strokeStyle = s % 2 === 0 ? "#44ff44" : "#ff4444";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(ang)*14, Math.sin(ang)*14);
                ctx.stroke();
            }
        }
        ctx.shadowBlur = 0;
        ctx.font = "bold 8px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (isSpinning) { ctx.fillStyle = "#ffd700"; ctx.fillText("?", 0, 0); }
        else if (result) {
            ctx.fillStyle = result.good === true ? "#44ff44" : (result.good === false ? "#ff4444" : "#ffd700");
            var shortText = result.name.length > 6 ? result.name.substring(0, 4) + ".." : result.name;
            ctx.fillText(shortText, 0, 0);
        }
        ctx.restore();
    }
    if (_superState.kaidoBuffActive) {
        ctx.save();
        var shieldTime = performance.now() / 250;
        var numScales = 3;
        ctx.shadowColor = "#ff4500";
        ctx.shadowBlur = 15;
        for(var i=0; i<numScales; i++) {
            var angle = shieldTime + (i / numScales) * Math.PI * 2;
            var scaleX = hx + Math.cos(angle) * 30;
            var scaleY = hy + Math.sin(angle) * 30;
            ctx.fillStyle = "rgba(255, 69, 0, 0.85)";
            ctx.strokeStyle = "#ffd700";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(scaleX, scaleY - 6);
            ctx.lineTo(scaleX + 5, scaleY);
            ctx.lineTo(scaleX, scaleY + 6);
            ctx.lineTo(scaleX - 5, scaleY);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }
        ctx.restore();
    }
    if (_superState.imAuraActive) {
        // Тонкая пунктирная граница показывает радиус ауры, не закрывая снаряды и путь уклонения.
        ctx.save();
        var auraPulse = 0.20 + Math.sin(performance.now() / 360) * 0.045;
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = auraPulse;
        ctx.strokeStyle = "#bd72ff";
        ctx.lineWidth = 1.6;
        ctx.shadowColor = "#8c35c9";
        ctx.shadowBlur = 7;
        ctx.setLineDash([3, 13]);
        ctx.lineDashOffset = -performance.now() / 95;
        ctx.beginPath();
        ctx.arc(hx, hy, 70, 0, Math.PI * 2);
        ctx.stroke();

        // Вторая, ещё более слабая дуга добавляет глубину, но оставляет центр полностью прозрачным.
        ctx.globalAlpha = 0.10;
        ctx.lineWidth = 1;
        ctx.setLineDash([10, 25]);
        ctx.lineDashOffset = performance.now() / 150;
        ctx.beginPath();
        ctx.arc(hx, hy, 66, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
    }
    if (_superState.allmightPermaSlow) {
        ctx.save();
        ctx.globalAlpha = 0.2;
        ctx.fillStyle = "#ff0000";
        ctx.shadowColor = "#ff0000";
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(hx, hy, Math.max(0.1, hSize * 2), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    if (_superState.allmightDebuffActive) {
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = "#ff4444";
        ctx.shadowColor = "#ff0000";
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(hx, hy, Math.max(0.1, hSize * 2), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    if (_superState.garouInvulnTimer > 0) {
        ctx.save();
        ctx.globalAlpha = 0.4;
        ctx.strokeStyle = "#ffd700";
        ctx.lineWidth = 4;
        ctx.shadowColor = "#ffd700";
        ctx.shadowBlur = 25;
        ctx.beginPath();
        ctx.arc(hx, hy, Math.max(0.1, hSize * 2), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }
    if (_superState.allmightHurricane) {
        ctx.save();
        var vortexGrad = ctx.createRadialGradient(hx, hy, 10, hx, hy, 150);
        vortexGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        vortexGrad.addColorStop(0.2, 'rgba(0, 255, 255, 0.8)');
        vortexGrad.addColorStop(0.6, 'rgba(0, 150, 255, 0.4)');
        vortexGrad.addColorStop(1, 'rgba(0, 100, 200, 0)');
        ctx.fillStyle = vortexGrad;
        ctx.beginPath();
        ctx.arc(hx, hy, 150, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.7;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 4;
        ctx.shadowColor = "#00ffff";
        ctx.shadowBlur = 20;
        for (var r = 0; r < 5; r++) {
            var ringRadius = 30 + r * 25;
            var ringRotation = _superState.allmightHurricaneAngle * (1 + r * 0.5);
            var segments = 30;
            ctx.beginPath();
            for (var i = 0; i <= segments; i++) {
                var angle = (i / segments) * Math.PI * 2 + ringRotation;
                var waveOffset = Math.sin(i * 3 + _superState.allmightHurricaneAngle * 5) * 15;
                var x = hx + Math.cos(angle) * (ringRadius + waveOffset);
                var y = hy + Math.sin(angle) * (ringRadius + waveOffset) * 0.5;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.stroke();
        }
        ctx.restore();
    }
    if (_superState.allmightBuffTimer > 0) drawAllMightHeart(hx, hy, hSize);
    if (_superState.kaidoDrinking) drawBeerBottle(hx, hy, 1, true);
    if (_superState.comicTexts.length > 0) {
        _superState.comicTexts.forEach(function(t) {
            ctx.save();
            ctx.globalAlpha = t.alpha;
            ctx.translate(t.x, t.y);
            ctx.rotate(t.angle);
            ctx.scale(t.scale, t.scale);
            ctx.font = "bold 16px Impact, Arial Black, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.strokeStyle = "#000000";
            ctx.lineWidth = 4;
            ctx.strokeText(t.text, 0, 0);
            ctx.fillStyle = t.color;
            ctx.fillText(t.text, 0, 0);
            ctx.restore();
        });
    }

    // ★ БЕЛОУС: зарядка ★
    if (_superState.whitebeardCharging) {
        ctx.save();
        var chargePower = 1 - (_superState.whitebeardChargeTimer / 30);
        ctx.globalAlpha = 0.5 + Math.sin(performance.now() / 50) * 0.3;
        ctx.strokeStyle = "#aa00ff";
        ctx.lineWidth = 3 + chargePower * 3;
        ctx.shadowColor = "#aa00ff";
        ctx.shadowBlur = 30;
        ctx.beginPath();
        ctx.arc(hx, hy, 30 + chargePower * 50, 0, Math.PI * 2);
        ctx.stroke();
        
        var wbGrad = ctx.createRadialGradient(hx, hy, 0, hx, hy, 40);
        wbGrad.addColorStop(0, "rgba(255, 255, 255, " + (0.5 + chargePower * 0.5) + ")");
        wbGrad.addColorStop(0.5, "rgba(170, 0, 255, 0.6)");
        wbGrad.addColorStop(1, "rgba(170, 0, 255, 0)");
        ctx.fillStyle = wbGrad;
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(hx, hy, 40, 0, Math.PI * 2);
        ctx.fill();
        
        if (Math.random() < 0.6) {
            drawHakiLightning(hx, hy, 60 + chargePower * 40, 0.9, 1.5, "#aa00ff");
        }
        ctx.restore();
    }
    
    // ★ БЕЛОУС: цунами ★
    if (_superState.whitebeardTsunami) {
        ctx.save();
        var ty = _superState.whitebeardTsunamiY;
        var tw = 430;
        var th = 150;
        var waveT=performance.now()/180;
        ctx.shadowColor="#00ccff";
        ctx.shadowBlur=25;
        
        var tGrad = ctx.createLinearGradient(0, ty - th/2, 0, ty + th/2);
        tGrad.addColorStop(0, "#003366");
        tGrad.addColorStop(0.3, "#00aaff");
        tGrad.addColorStop(0.7, "#00ddff");
        tGrad.addColorStop(1, "#003366");
        ctx.fillStyle = tGrad;
        ctx.beginPath();
        ctx.moveTo(0, ty - th/2);
        for (var i = 0; i <= 20; i++) {
            var t = i / 20;
            var x = t * tw;
            var yTop = ty - th/2 + Math.sin(t * Math.PI * 3 + performance.now() / 100) * 12;
            ctx.lineTo(x, yTop);
        }
        for (var i = 20; i >= 0; i--) {
            var t = i / 20;
            var x = t * tw;
            var yBot = ty + th/2 + Math.sin(t * Math.PI * 3 + performance.now() / 100) * 12;
            ctx.lineTo(x, yBot);
        }
        ctx.closePath();
        ctx.fill();
        
        ctx.strokeStyle = "#003355";
        ctx.lineWidth = 5;
        ctx.stroke();
        
        ctx.fillStyle = "#ffffff";
        for (var i = 0; i <= 20; i++) {
            var t = i / 20;
            var x = t * tw;
            var yTop = ty - th/2 + Math.sin(t * Math.PI * 3 + performance.now() / 100) * 12;
            ctx.beginPath();
            ctx.arc(x, yTop, 3, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
        ctx.lineWidth = 2;
        for (var li = 0; li < 3; li++) {
            var lineOffset = -th * 0.2 + li * th * 0.2;
            ctx.beginPath();
            for (var i = 0; i <= 20; i++) {
                var t = i / 20;
                var x = t * tw;
                var y = ty + lineOffset + Math.sin(t * Math.PI * 4 + performance.now() / 100 + li) * 5;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
        }
        
        ctx.shadowBlur=0;
        ctx.strokeStyle="#ffffff";ctx.lineWidth=4;
        for(var fi=0;fi<9;fi++){var fx=20+fi*48;ctx.beginPath();ctx.arc(fx,ty-52,18+(fi%3)*5,Math.PI,Math.PI*2);ctx.stroke();}
        ctx.globalAlpha=.75;ctx.strokeStyle="#66eeff";ctx.lineWidth=7;
        for(var li2=0;li2<4;li2++){ctx.beginPath();for(var wi2=0;wi2<=30;wi2++){var wt2=wi2/30,x2=wt2*tw,y2=ty-30+li2*20+Math.sin(wt2*Math.PI*6+waveT+li2)*10;if(wi2===0)ctx.moveTo(x2,y2);else ctx.lineTo(x2,y2);}ctx.stroke();}
        ctx.globalAlpha=1;ctx.restore();
    }
    // В обычной арене панель размещается рядом с другими баффами через drawActiveBuffs().
    // В остальных боях выводим её непосредственно из общего рендера SUPER.
    if (ctxB.type !== "arena" && typeof window.MBDrawKarsBuffHud === "function") {
        try { window.MBDrawKarsBuffHud(drillDrawContext, 52); } catch (e) {}
    }
}

setInterval(function() {
    try {
        updateJohnnyTuskEscapeButton();
        var bossType = isUniqueBossActive();
        if (bossType) {
            if (window._uniqueSuperBossId !== bossType) {
                startUniqueSuperChargeSession(bossType);
                console.log("[SUPER] Новый уникальный босс: " + bossType);
                console.log("[SUPER] Лимит босса: " + getBossChargeLimit(bossType));
                console.log("[SUPER] Лимиты по персонажам:", JSON.stringify(window._heroSuperCharges));
            } else {
                ensureUniqueSuperChargesForBoss(bossType);
            }
            updateSuperButton();
        } else {
            if (window._uniqueSuperBossId !== null) {
                window._uniqueSuperBossId = null;
            }
            if (typeof arenaActive !== "undefined" && arenaActive && isJohnnyAct4CurrentMain()) updateSuperButton();
        }
    } catch(e) {}
}, 300);

function patchSuperButtons() {
    var btn = document.getElementById("superBtn");
    var btn2 = document.getElementById("superBtn2");
    var btnDeact = document.getElementById("superBtnDeactivate");

    if (btn && !btn._superPatched) {
        btn.onclick = function(e) { e.preventDefault(); e.stopPropagation(); toggleSuper(); };
        btn._superPatched = true;
    }
    if (btn2 && !btn2._superPatched) {
        btn2.onclick = function(e) {
            e.preventDefault();
            e.stopPropagation();
            var card = getSuperMainCardForCurrentFight();
            if (mbJohnnyTuskIsAct4CardName(card)) {
                if (typeof window.MBUseJohnnyTuskEscape === "function") window.MBUseJohnnyTuskEscape();
                return;
            }
            if (typeof activateDekuDashSmash === "function") activateDekuDashSmash();
        };
        btn2._superPatched = true;
    }
    var wbSkillBtn = document.getElementById("whitebeardSkillBtn");
    if (wbSkillBtn && !wbSkillBtn._wbSkillPatched) {
        wbSkillBtn.onclick = function(e) { e.preventDefault(); e.stopPropagation(); useWhitebeardSkill(); };
        wbSkillBtn._wbSkillPatched = true;
    }
    if (btnDeact && !btnDeact._superPatched) {
        btnDeact.onclick = function(e) { e.preventDefault(); e.stopPropagation(); if (typeof deactivateDeku100 === 'function') deactivateDeku100(); };
        btnDeact._superPatched = true;
    }
}

if (document.readyState === "complete" || document.readyState === "interactive") {
    setTimeout(patchSuperButtons, 100);
} else {
    document.addEventListener("DOMContentLoaded", function() { setTimeout(patchSuperButtons, 500); });
}
setInterval(patchSuperButtons, 1000);

// ========== ГОРЯЧИЕ КЛАВИШИ СПОСОБНОСТЕЙ ==========
(function () {
    if (typeof window === "undefined" || window.__mbSkillHotkeysBound) return;
    window.__mbSkillHotkeysBound = true;

    var slotKeys = { 1: "e", 2: "r", 3: "f", 4: "g", 5: "c" };
    var legacySlotIds = {
        1: ["superBtn"],
        2: ["whitebeardSkillBtn", "superBtn2"]
    };

    function getArenaRoot() {
        return document.getElementById("arenaOverlay") || document;
    }
    function isButtonUsable(button) {
        if (!button || button.disabled) return false;
        if (button.getAttribute && button.getAttribute("aria-hidden") === "true") return false;
        try {
            var style = window.getComputedStyle(button);
            if (style.display === "none" || style.visibility === "hidden") return false;
        } catch (_error) {}
        return !!(button.getClientRects && button.getClientRects().length);
    }
    function getSlotButton(slot) {
        var root = getArenaRoot();
        var marked = root.querySelectorAll('[data-mb-skill-slot="' + slot + '"]');
        for (var i = 0; i < marked.length; i++) {
            if (isButtonUsable(marked[i])) return marked[i];
        }
        var ids = legacySlotIds[slot] || [];
        for (var j = 0; j < ids.length; j++) {
            var button = document.getElementById(ids[j]);
            if (isButtonUsable(button)) return button;
        }
        return null;
    }
    function isPrimarySkillToggleable() {
        var card = typeof getMainCard === "function" ? getMainCard() : null;
        if (!card) return false;
        try {
            if (typeof window.MBIsStandUserCard === "function" && window.MBIsStandUserCard(card)) return true;
        } catch (_error) {}
        var ability = typeof superAbilities !== "undefined" && superAbilities
            ? superAbilities[card.name] : null;
        return !!(ability && ability.toggleable);
    }
    function getToggleButton() {
        var root = getArenaRoot();
        var marked = root.querySelectorAll('[data-mb-skill-toggleable="true"]');
        for (var i = 0; i < marked.length; i++) {
            if (isButtonUsable(marked[i])) return marked[i];
        }
        if (isPrimarySkillToggleable()) {
            var deactivate = document.getElementById("superBtnDeactivate");
            if (isButtonUsable(deactivate)) return deactivate;
            var primary = document.getElementById("superBtn");
            if (isButtonUsable(primary)) return primary;
        }
        return null;
    }
    function isTypingTarget(target) {
        if (!target) return false;
        if (target.isContentEditable) return true;
        if (/^(INPUT|TEXTAREA|SELECT)$/.test(String(target.tagName || "").toUpperCase())) return true;
        return typeof target.closest === "function" &&
            !!target.closest('input, textarea, select, [contenteditable="true"]');
    }
    function onSkillHotkey(ev) {
        if (!ev || ev.repeat || ev.ctrlKey || ev.altKey || ev.metaKey || isTypingTarget(ev.target)) return;
        var key = typeof window.MBGetPhysicalKey === "function"
            ? window.MBGetPhysicalKey(ev) : String(ev.key || "").toLowerCase();
        var button = null;
        if (key === "q") {
            var qMainCard = typeof getMainCard === "function" ? getMainCard() : null;
            if (qMainCard && qMainCard.name === "Джонни Джостар (Tusk Act 4)" && typeof window.toggleJohnnyHorse === "function") {
                if (ev.cancelable) ev.preventDefault();
                window.toggleJohnnyHorse();
                return;
            }
            button = getToggleButton();
        } else {
            var slot = 0;
            for (var n = 1; n <= 5; n++) {
                if (slotKeys[n] === key) { slot = n; break; }
            }
            if (!slot) return;
            // Пока переключаемый режим выключен, его запуск назначен на Q.
            // Когда режим активен и показана отдельная кнопка деактивации,
            // E снова запускает первый обычный приём (например, Разлом Деку).
            var primaryToggleFollowup = isPrimarySkillToggleable() &&
                isButtonUsable(document.getElementById("superBtnDeactivate"));
            var activeCardForHotkey = typeof getMainCard === "function" ? getMainCard() : null;
            var isGurrenHotkeyCard = !!(activeCardForHotkey && activeCardForHotkey.gurrenCard === true);
            if (slot === 1 && isPrimarySkillToggleable() && !primaryToggleFollowup && !isGurrenHotkeyCard) return;
            button = getSlotButton(slot);
            if (button && button.getAttribute("data-mb-skill-toggleable") === "true") return;
        }
        if (!isButtonUsable(button)) return;
        if (ev.cancelable) ev.preventDefault();
        button.click();
    }
    window.addEventListener("keydown", onSkillHotkey, true);
})();

// ========== ЭКСПОРТ ==========
window.toggleSuper = toggleSuper;
window.toggleGurrenForm = toggleGurrenForm;
window.stepGurrenFormDown = stepGurrenFormDown;
window.useGurrenDrillSkill = useGurrenDrillSkill;
window.useGurrenDrillThrowSkill = useGurrenDrillThrowSkill;
window.useGurrenFormSkill = useGurrenFormSkill;
window.activateDekuDashSmash = activateDekuDashSmash;
window.activateDekuEarthShatter = activateDekuEarthShatter;
window.deactivateDeku100 = deactivateDeku100;
window.activateAllmightHurricane = activateAllmightHurricane;
window.useWhitebeardSkill = useWhitebeardSkill;
window.updateWhitebeardSkillButton = updateWhitebeardSkillButton;
window.initSuperState = initSuperState;
window.tickSupers = tickSupers;
window.renderSuperVisuals = renderSuperVisuals;
window.resetAllSupers = resetAllSupers;
window.resetAllCooldowns = resetAllCooldowns;
window.getMainCard = getMainCard;
window.isUniqueBossActive = isUniqueBossActive;
window.getBossContext = getBossContext;

window.getBossChargeLimit = getBossChargeLimit;
window.getHeroChargeLimit = getHeroChargeLimit;
window.getEffectiveHeroChargeLimit = getEffectiveHeroChargeLimit;
window.getHeroCurrentCharges = getHeroCurrentCharges;
window.setHeroCurrentCharges = setHeroCurrentCharges;
window.resetHeroCharges = resetHeroCharges;
window.MBEnsureUniqueSuperChargesForBoss = ensureUniqueSuperChargesForBoss;
window.MBCanConsumeUniqueSuperCharge = canConsumeUniqueSuperCharge;
window.MBConsumeUniqueSuperCharge = consumeUniqueSuperCharge;
window.SUPER_DEFAULT_CHARGES = SUPER_DEFAULT_CHARGES;
window.SUPER_CHARGES_PER_BOSS = SUPER_CHARGES_PER_BOSS;
window.SUPER_CHARGES_PER_HERO = SUPER_CHARGES_PER_HERO;
window.SUPER_CHARGES_HERO_PER_BOSS = SUPER_CHARGES_HERO_PER_BOSS;

// ★ БЕЛОУС: ПАССИВКА — экспорт ★
window.applyWhitebeardPassiveReduction = applyWhitebeardPassiveReduction;
window.tickWhitebeardRegen = tickWhitebeardRegen;

console.log("╔════════════════════════════════════════════════════════════╗");
console.log("║  [SUPERS] v20.0 — БЕЛОУС ДОБАВЛЕН                        ║");
console.log("║  ✅ СУПЕР: ГУРА-ГУРА КОНЕЦ МИРА (заморозка + урон + цунами)║");
console.log("║  ✅ ПАССИВКА: 10% поглощение + 2% HP/5сек                 ║");
console.log("║  ✅ Всё работает на 4 уникальных боссах                   ║");
console.log("╚════════════════════════════════════════════════════════════╝");
