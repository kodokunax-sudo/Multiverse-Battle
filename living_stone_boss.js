// ============================================================
// ЖИВОЙ КАМЕНЬ - БОСС 200 ВОЛНЫ v8.0
// + ЭКСПОРТ damageLivingStonePlayer (для брони)
// ★ v8.0: ФИКС СУПЕРОВ (Гароу стоп, Антиспиральщик, урон, заморозка)
// ============================================================

let livingStoneActive = false;
let livingStoneOpeningIntroFrame = 0;
const LIVING_STONE_OPENING_INTRO_FRAMES = 390;
let livingStoneState = "phase1";
let livingStoneBoss = { x: 200, y: 100, size: 40, vx: 0.8, rotation: 0 };
let livingStonePlayer = { x: 200, y: 400 };
let livingStoneBossHp = 0;
let livingStoneBossMaxHp = 0;
let livingStonePlayerHp = 150;
let livingStonePlayerMaxHp = 150;
let livingStonePlayerBaseMaxHp = 150;
let livingStoneSuperMaxHpCutHits = 0;
let livingStoneAttacks = [];
let livingStoneEncounterGeneration = 0;
let livingStoneAttackSequence = 0;
let livingStoneBullets = [];
let livingStoneParticles = [];
let livingStoneTexts = [];
let livingStoneAttackTimer = 0;
let livingStoneAttackType = 0;
let livingStoneTypeTimer = 0;
let livingStoneShootTimer = 0;
let livingStoneInvulnTimer = 0;
let livingStoneHeartDamageFlashUntil = 0;
let livingStoneShake = 0;
let livingStoneScreenFlash = 0;
let livingStoneScreenFlashColor = "#ffffff";
let livingStoneBossFlash = 0;
let livingStoneAnimFrame = null;
let livingStoneUsesHybridFPS = false;
let livingStoneBgParticles = [];
let livingStoneSpaceStars = [];
let livingStoneRestoreCount = 0;
let livingStoneRestoring = false;

let lsSpeedMult = 0.5;
let activeGravityWell = false;
let lsMobileMode = false;
let lsPerfMult = 1.0;
let qteClickTarget = 100;

let lsTouchActive = false, lsTouchId = null, lsTouchX = 0, lsTouchY = 0;

let qteBullets = [], qtePunches = [], qteActive = false, qteClicks = 0;
let qteTimerRef = null, qteStartDelayTimer = null, qteEndTimer = null, qteBarrageInterval = null;

let qteCinematicActive = false, qteCinematicPhase = "idle", qteCinematicTimer = 0;
let qtePlayerVel = { x: 0, y: 0 }, qtePlayerAngry = false, qtePlayerTrail = [];
let qteBossArm = null, qtePunchImpact = null, qteCinematicShake = 0, qteCinematicTexts = [];
let qteBossDamageLevel = 0, qteBossShake = 0;

let qteShockwaves = [], qteLightningBolts = [], qteSlashMarks = [], qteSparks = [];
let qteScreenDistort = 0, qteFlashBursts = [];
let chainExplosionsQueue = [];

let stoneTexturePoints = [];
let stoneTexturePhase2 = [];

let finalSceneActive = false;
let finalScenePhase = "idle";
let finalSceneTimer = 0;
let finalBlackHole = null;
let finalCracksLevel = 0;
let finalHeartVel = { x: 0, y: 0 };
let finalHeartVisible = true;
let finalLaughOffset = 0;
let finalDialogIndex = 0;
let finalTexts = [];
let finalTextTimer = 0;
let finalSceneEndTimer = 0;

let lsModCapsules = [];
let lsModCapsuleSequence = 0;
let lsHealDrops = [];
let lsHealNextSpawnAt = 0;
const LS_HEAL_SPAWN_INTERVAL_MS = 10000;
let lsModSpawnTimer = 0;
let lsModSpawnInterval = 25 * 60;
let lsActiveMod = null;
let lsModDuration = 10 * 60;
let lsPlayerVelocity = { x: 0, y: 0 };
let lsAutoFireSkip = 0;
let lsShotgunSkip = 0;

let lsSupersInitialized = false;

// ★ Базовая скорость игрока (для Анти-спирали) ★
const LS_BASE_SPEED_PHASE1 = 3.0;
const LS_BASE_SPEED_PHASE2 = 4.5;

const LS_MODS = [
    { id: 1, name: "ДРОБОВИК", icon: "🎯", color: "#ff8800", desc: "3 пульки веером (очень быстрые!)" },
    { id: 2, name: "САМОНАВЕДЕНИЕ", icon: "🧲", color: "#00d4ff", desc: "Быстрая стрельба + слабое наведение" },
    { id: 3, name: "ЩИТ", icon: "🛡️", color: "#2ecc71", desc: "-50% урона, -15% скорости" },
    { id: 4, name: "ОТРАЖЕНИЕ", icon: "🔷", color: "#00aaff", desc: "75% шанс отразить в босса" },
    { id: 5, name: "ПЕРЕГРУЗКА", icon: "⚡", color: "#ffd700", desc: "+35% скорости, +25% урона" }
];

let qteMusic = null;
let qteMusicBlobUrl = null;
let qteMusicPreloaded = false;
let qteMusicReady = false;
let qteMusicStartOffset = 30;
let qteMusicPaths = [
    "music/стендзи хер ай реалзайз.mp3",
    "music/standing_here_i_realize.mp3",
    "music/standing_here.mp3",
    "music/qte.mp3"
];

function _disableCtxShadows(c) {
    if (!c) return;
    try {
        let _blur = 0;
        let _color = 'rgba(0,0,0,0)';
        Object.defineProperty(c, 'shadowBlur', {
            get: function() { return _blur; },
            set: function(v) { _blur = 0; },
            configurable: true
        });
        Object.defineProperty(c, 'shadowColor', {
            get: function() { return _color; },
            set: function(v) { _color = 'rgba(0,0,0,0)'; },
            configurable: true
        });
        console.log("[LS] LITE MODE: тени отключены");
    } catch(e) {}
}

function generateStoneTextures() {
    stoneTexturePoints = [];
    stoneTexturePhase2 = [];
    for (var i = 0; i < 40; i++) {
        stoneTexturePoints.push({
            type: "spot", angle: Math.random() * Math.PI * 2,
            dist: Math.random() * 0.7, size: 2 + Math.random() * 5,
            alpha: 0.15 + Math.random() * 0.25
        });
    }
    for (var i = 0; i < 10; i++) {
        stoneTexturePoints.push({
            type: "vein",
            a1: Math.random() * Math.PI * 2, a2: Math.random() * Math.PI * 2, a3: Math.random() * Math.PI * 2,
            r1: 0.2 + Math.random() * 0.2, r2: 0.5 + Math.random() * 0.15, r3: 0.65 + Math.random() * 0.15,
            w: 1 + Math.random() * 2, alpha: 0.3 + Math.random() * 0.3
        });
    }
    for (var i = 0; i < 25; i++) {
        stoneTexturePoints.push({
            type: "grain", angle: Math.random() * Math.PI * 2,
            dist: Math.random() * 0.75, size: 1 + Math.random() * 2,
            alpha: 0.2 + Math.random() * 0.3
        });
    }
    for (var i = 0; i < 35; i++) {
        stoneTexturePhase2.push({
            type: "burn", angle: Math.random() * Math.PI * 2,
            dist: Math.random() * 0.7, size: 4 + Math.random() * 8,
            alpha: 0.3 + Math.random() * 0.4
        });
    }
    for (var i = 0; i < 15; i++) {
        stoneTexturePhase2.push({
            type: "crack",
            a1: Math.random() * Math.PI * 2, a2: Math.random() * Math.PI * 2, a3: Math.random() * Math.PI * 2,
            r1: 0.1 + Math.random() * 0.2, r2: 0.5 + Math.random() * 0.15, r3: 0.7 + Math.random() * 0.15,
            w: 1 + Math.random() * 2, alpha: 0.6 + Math.random() * 0.3
        });
    }
    for (var i = 0; i < 20; i++) {
        stoneTexturePhase2.push({
            type: "glow", angle: Math.random() * Math.PI * 2,
            dist: 0.2 + Math.random() * 0.5, size: 3 + Math.random() * 6,
            alpha: 0.3 + Math.random() * 0.4
        });
    }
}

function preloadQTEMusic() {
    // Предзагрузка скачивает только байты трека. Не создаём Audio и не
    // вызываем play() до реальной сцены Живого Камня: iOS Safari не всегда
    // применяет программную volume=0 и может начать играть трек после первого
    // касания по странице.
    if (qteMusicPreloaded) return;
    qteMusicPreloaded = true;
    var tryFetchIndex = 0;
    function tryFetch() {
        if (tryFetchIndex >= qteMusicPaths.length) return;
        var path = qteMusicPaths[tryFetchIndex++];
        fetch(path, { method: 'GET' })
            .then(function(r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.blob(); })
            .then(function(blob) {
                if (qteMusicBlobUrl && qteMusicBlobUrl.indexOf("blob:") === 0) {
                    try { URL.revokeObjectURL(qteMusicBlobUrl); } catch(e) {}
                }
                qteMusicBlobUrl = URL.createObjectURL(blob);
                console.log("[LS] Музыка предзагружена без запуска:", path);
            })
            .catch(function() { tryFetch(); });
    }
    tryFetch();
}
preloadQTEMusic();
generateStoneTextures();

// ============================================================
// ★★★ ИНИЦИАЛИЗАЦИЯ СУПЕРОВ ДЛЯ КАМНЯ ★★★
// ============================================================
function initLSSupers(bossId) {
    bossId = bossId || "stone";
    if (typeof initSuperState === 'function') {
        initSuperState();
    }
    if (typeof window !== 'undefined') {
        if (typeof window.MBEnsureUniqueSuperChargesForBoss === "function") {
            window.MBEnsureUniqueSuperChargesForBoss(bossId);
        } else {
            window._uniqueSuperCharges = 3;
            window._uniqueSuperMaxCharges = 3;
            window._uniqueSuperBossId = bossId;
        }
    }
    // ★ ФИКС: сбрасываем множитель скорости к базовому ★
    lsSpeedMult = 0.5;
    lsSupersInitialized = true;
    console.log("[LS] ✅ Суперы инициализированы (3 заряда), lsSpeedMult = " + lsSpeedMult);
    if (typeof updateSuperButton === 'function') {
        setTimeout(updateSuperButton, 100);
    }
}

// ★★★ ФИКС: Заморозка атак суперами ★★★
function lsIsTimeStopped() {
    if (typeof _superState === 'undefined') return false;
    return _superState.garouTimeStop === true || _superState.dioTimeStop > 0 || _superState.dioTeleportStop > 0 ||
        _superState.takabaTimeStop === true || _superState.antispiralFrozen === true;
}
function lsIsZenoEraseActive() {
    return typeof window.MBIsZenoEraseActive === "function" &&
        (window.MBIsZenoEraseActive("stone") || window.MBIsZenoEraseActive("stoneSuper"));
}
function lsIsPlayerFrozen() {
    if (typeof _superState === 'undefined') return false;
    // ZA WARUDO freezes the world, not DIO/the player.
    return (_superState.dioTimeStopWindupUntil || 0) > performance.now() ||
        (typeof window.dioIsKnifeWindupActive==="function" && window.dioIsKnifeWindupActive()) ||
        _superState.garouTimeStop === true || _superState.takabaTimeStop === true || _superState.usoppStunTimer > 0;
}

// ★★★ ФИКС: Применение супер-множителей урона ★★★
function lsApplySuperDmgMult(baseDmg) {
    var dmg = baseDmg;
    if (typeof _superState !== 'undefined') {
        if (_superState.nikaActive && _superState.nikaDmgMult > 1) dmg = Math.floor(dmg * _superState.nikaDmgMult);
        if (_superState.dekusActive && _superState.dekusDmgMult > 1) dmg = Math.floor(dmg * _superState.dekusDmgMult);
        if (_superState.allmightBuffTimer > 0 && _superState.allmightDmgMult > 1) dmg = Math.floor(dmg * _superState.allmightDmgMult);
        if (_superState.kaidoBuffActive && _superState.kaidoDmgBonus > 1) dmg = Math.floor(dmg * _superState.kaidoDmgBonus);
        if (_superState.dandyDmgBuff && _superState.dandyDmgBuff.timer > 0) dmg = Math.floor(dmg * _superState.dandyDmgBuff.mult);
        if (_superState.markBuffActive && _superState.markDmgBonus > 1) dmg = Math.floor(dmg * _superState.markDmgBonus);
        if (_superState.garpHakiActive) dmg = Math.floor(dmg * 1.25);
        if (_superState.allmightDebuffActive && _superState.allmightDebuffDmgMult < 1) dmg = Math.floor(dmg * _superState.allmightDebuffDmgMult);
    }
    return Math.max(1, dmg);
}

// ========== СТАРТ ==========
function startLivingStoneFight(graphicsModeChoice) {
    if (typeof defeatedBosses !== 'undefined' && Array.isArray(defeatedBosses) && defeatedBosses.includes(200)) {
        if (typeof showFloatingText === 'function') {
            showFloatingText("⏭️ Живой Камень уже побеждён! Бей его кликами.", "#ffaa00");
        }
        return;
    }
    if (graphicsModeChoice !== "full" && graphicsModeChoice !== "light" &&
        typeof window.MBChooseBossGraphicsMode === "function") {
        window.MBChooseBossGraphicsMode("Живой Камень", function(mode) {
            startLivingStoneFight(mode);
        });
        return;
    }
    if ((graphicsModeChoice === "full" || graphicsModeChoice === "light") &&
        typeof window.MBSetBossGraphicsModeForFight === "function") {
        window.MBSetBossGraphicsModeForFight(graphicsModeChoice);
    }
    // Heavy decorative effects scale down only when the player picks the lightweight profile.
    lsMobileMode = !!(window.MBShouldReduceBossEffects && window.MBShouldReduceBossEffects());
    lsPerfMult = window.MBGetBossEffectsScale ? window.MBGetBossEffectsScale() : (lsMobileMode ? 0.12 : 1.0);
    _startLivingStoneFightInternal();
}

function _startLivingStoneFightInternal() {
    livingStoneEncounterGeneration++;
    livingStoneAttackSequence = 0;
    if (typeof window.MBUniqueBossFightStart === "function") window.MBUniqueBossFightStart("living_stone");
    livingStoneActive = true;
    livingStoneState = "opening_intro";
    livingStoneOpeningIntroFrame = 0;
    livingStoneBossMaxHp = 78400;
    livingStoneBossHp = livingStoneBossMaxHp;
    livingStoneBoss = { x: 200, y: 490, size: 10, vx: 0, rotation: 0 };
    livingStonePlayer = { x: 200, y: 535 };
    livingStonePlayerHp = 150;
    livingStonePlayerMaxHp = 150;
    livingStonePlayerBaseMaxHp = 150;
    livingStoneSuperMaxHpCutHits = 0;
    livingStoneInvulnTimer = 0;
    livingStoneAttacks = []; livingStoneBullets = []; livingStoneParticles = []; livingStoneTexts = [];
    livingStoneAttackTimer = 0; livingStoneAttackType = 0; livingStoneTypeTimer = 400;
    livingStoneShootTimer = 0; livingStoneShake = 0; livingStoneScreenFlash = 0; livingStoneBossFlash = 0;
    livingStoneRestoreCount = 0; livingStoneRestoring = false; activeGravityWell = false;
    qteBullets = []; qtePunches = []; qteActive = false; qteClicks = 0;
    qteBossDamageLevel = 0; qteBossShake = 0; qteCinematicActive = false; qteCinematicPhase = "idle";
    qtePlayerVel = { x: 0, y: 0 }; qtePlayerAngry = false; qtePlayerTrail = [];
    qteBossArm = null; qtePunchImpact = null; qteCinematicShake = 0; qteCinematicTexts = [];
    qteShockwaves = []; qteLightningBolts = []; qteSlashMarks = []; qteSparks = []; qteFlashBursts = [];
    qteScreenDistort = 0; chainExplosionsQueue = [];
    finalSceneActive = false; finalScenePhase = "idle"; finalSceneTimer = 0;
    finalBlackHole = null; finalCracksLevel = 0;
    finalHeartVel = { x: 0, y: 0 }; finalHeartVisible = true; finalLaughOffset = 0;
    finalDialogIndex = 0; finalTexts = []; finalTextTimer = 0; finalSceneEndTimer = 0;
    lsTouchActive = false; lsTouchId = null;
    lsModCapsules = [];
    lsHealDrops = [];
    lsHealNextSpawnAt = 0;
    lsModSpawnTimer = 0;
    lsActiveMod = null;
    lsPlayerVelocity = { x: 0, y: 0 };
    lsAutoFireSkip = 0;
    lsShotgunSkip = 0;
    // ★ ФИКС: базовый множитель скорости ★
    lsSpeedMult = 0.5;
    initLivingStoneBgParticles();
    initLivingStoneSpaceStars();
    preloadQTEMusic();
    if (typeof stopAllMusic === 'function') stopAllMusic();
    
    initLSSupers();
    
    ['superBtn', 'superBtn2', 'superBtnDeactivate', 'startArenaBtn', 'skipBossBtn', 'spareBtn', 'startLivingStoneBtn'].forEach(function(id) {
        var el = document.getElementById(id);
        if (el) el.style.display = "none";
    });
    
    var overlay = document.getElementById("arenaOverlay");
    if (overlay) overlay.style.display = "flex";
    var bossNameEl = document.getElementById("arenaBossName");
    if (bossNameEl) bossNameEl.innerText = "ЖИВОЙ КАМЕНЬ";
    var arenaHpEl = document.getElementById("arenaHP");
    if (arenaHpEl) arenaHpEl.innerText = livingStonePlayerHp;
    var timerEl = document.getElementById("arenaTimer");
    if (timerEl) timerEl.innerText = "∞";
    
    if (typeof initArena === 'function') initArena();
    if (typeof canvas === 'undefined' || !canvas) return;
    if (typeof arenaActive !== 'undefined') arenaActive = false;
    
    if (lsMobileMode && typeof ctx !== 'undefined' && ctx) {
        _disableCtxShadows(ctx);
    }
    
    canvas.addEventListener("click", handleQTEClick);
    canvas.addEventListener("touchstart", handleLSTouchStart);
    canvas.addEventListener("touchmove", handleLSTouchMove);
    canvas.addEventListener("touchend", handleLSTouchEnd);
    canvas.addEventListener("touchcancel", handleLSTouchEnd);
    
    if (livingStoneAnimFrame) {
        if (livingStoneUsesHybridFPS && typeof window.MBStopHybridLoop === "function") window.MBStopHybridLoop(livingStoneAnimFrame);
        else cancelAnimationFrame(livingStoneAnimFrame);
    }
    livingStoneUsesHybridFPS = typeof window.MBStartHybridLoop === "function";
    livingStoneAnimFrame = livingStoneUsesHybridFPS
        ? window.MBStartHybridLoop(livingStoneRenderLoop)
        : requestAnimationFrame(livingStoneRenderLoop);
    
    if (typeof playArenaSound === 'function') {
        playArenaSound(60, 'sawtooth', 1.5, 0.2);
        setTimeout(function() { playArenaSound(50, 'sawtooth', 1.5, 0.15); }, 300);
    }
}

function stopLivingStoneFight() {
    livingStoneEncounterGeneration++;
    if (typeof window.MBUniqueBossFightFinish === "function") window.MBUniqueBossFightFinish("living_stone", "abandoned");
    if (typeof window.MBEndBossGraphicsModeForFight === "function") window.MBEndBossGraphicsModeForFight();
    livingStoneActive = false;
    if (typeof window.MBStopWaystarCompanion === "function") {
        try { window.MBStopWaystarCompanion(); } catch(e) {}
    }
    if (typeof window.MBStopLivingStoneChaseMusic === "function") {
        try { window.MBStopLivingStoneChaseMusic(); } catch(e) {}
    }
    
    if (typeof resetAllSupers === 'function') {
        try { resetAllSupers(); } catch(e) {}
    }
    lsSupersInitialized = false;
    if (typeof window !== 'undefined') {
        window._uniqueSuperBossId = null;
    }
    // ★ ФИКС: сброс множителя скорости ★
    lsSpeedMult = 0.5;
    
    if (livingStoneAnimFrame) {
        if (livingStoneUsesHybridFPS && typeof window.MBStopHybridLoop === "function") window.MBStopHybridLoop(livingStoneAnimFrame);
        else cancelAnimationFrame(livingStoneAnimFrame);
        livingStoneAnimFrame = null;
    }
    livingStoneUsesHybridFPS = false;
    livingStoneAttacks = []; livingStoneBullets = []; livingStoneParticles = []; livingStoneTexts = [];
    qteBullets = []; qtePunches = []; qtePlayerTrail = []; qteCinematicTexts = [];
    qteShockwaves = []; qteLightningBolts = []; qteSlashMarks = []; qteSparks = []; qteFlashBursts = [];
    chainExplosionsQueue = []; activeGravityWell = false;
    lsModCapsules = []; lsHealDrops = []; lsHealNextSpawnAt = 0; lsActiveMod = null;
    stopQTEMusic();
    if (qteTimerRef) { clearTimeout(qteTimerRef); qteTimerRef = null; }
    if (qteStartDelayTimer) { clearTimeout(qteStartDelayTimer); qteStartDelayTimer = null; }
    if (qteEndTimer) { clearTimeout(qteEndTimer); qteEndTimer = null; }
    if (qteBarrageInterval) { clearInterval(qteBarrageInterval); qteBarrageInterval = null; }
    if (typeof canvas !== 'undefined' && canvas) {
        canvas.removeEventListener("click", handleQTEClick);
        canvas.removeEventListener("touchstart", handleLSTouchStart);
        canvas.removeEventListener("touchmove", handleLSTouchMove);
        canvas.removeEventListener("touchend", handleLSTouchEnd);
        canvas.removeEventListener("touchcancel", handleLSTouchEnd);
    }
    var overlay = document.getElementById("arenaOverlay");
    if (overlay) overlay.style.display = "none";
    if (typeof startBattleMusic === 'function') startBattleMusic();
}

function handleLSTouchStart(ev) {
    if (!livingStoneActive) return;
    if (livingStoneState === "opening_intro") {
        ev.preventDefault();
        finishLivingStoneOpeningIntro();
        return;
    }
    if (livingStoneState === "qte_punch" && qteActive) {
        ev.preventDefault();
        for (var i = 0; i < ev.touches.length; i++) handleQTEClick(ev.touches[i]);
        return;
    }
    if ((livingStoneState === "phase1" || livingStoneState === "phase2") && !finalSceneActive) {
        ev.preventDefault();
        if (ev.touches.length > 0 && !lsTouchActive) {
            lsTouchActive = true; lsTouchId = ev.touches[0].identifier;
            var rect = canvas.getBoundingClientRect();
            lsTouchX = ev.touches[0].clientX - rect.left;
            lsTouchY = ev.touches[0].clientY - rect.top;
        }
    }
}

function handleLSTouchMove(ev) {
    if (!livingStoneActive || !lsTouchActive) return;
    if (livingStoneState !== "phase1" && livingStoneState !== "phase2") return;
    if (finalSceneActive) return;
    ev.preventDefault();
    for (var i = 0; i < ev.touches.length; i++) {
        if (ev.touches[i].identifier === lsTouchId) {
            var rect = canvas.getBoundingClientRect();
            lsTouchX = ev.touches[i].clientX - rect.left;
            lsTouchY = ev.touches[i].clientY - rect.top;
            break;
        }
    }
}

function handleLSTouchEnd(ev) {
    if (!livingStoneActive || !lsTouchActive) return;
    var still = false;
    for (var i = 0; i < ev.touches.length; i++) if (ev.touches[i].identifier === lsTouchId) { still = true; break; }
    if (!still) { lsTouchActive = false; lsTouchId = null; }
}

function initLivingStoneBgParticles() {
    livingStoneBgParticles = [];
    var bgCount = lsMobileMode ? 15 : 50;
    for (var i = 0; i < bgCount; i++) {
        livingStoneBgParticles.push({
            x: Math.random() * 400, y: Math.random() * 500,
            size: 0.5 + Math.random() * 2, speed: 0.05 + Math.random() * 0.2,
            alpha: 0.1 + Math.random() * 0.4,
            type: Math.random() > 0.7 ? "rock" : "dust"
        });
    }
}

function initLivingStoneSpaceStars() {
    livingStoneSpaceStars = [];
    var count = lsMobileMode ? 30 : 92;
    for (var i = 0; i < count; i++) {
        livingStoneSpaceStars.push({
            x: Math.random() * 400,
            y: Math.random() * 500,
            size: 0.45 + Math.random() * 1.45,
            alpha: 0.25 + Math.random() * 0.7,
            drift: (Math.random() - 0.5) * 0.035,
            speed: 0.025 + Math.random() * 0.11,
            phase: Math.random() * Math.PI * 2,
            tint: Math.random() > 0.78 ? "#a8d7ff" : (Math.random() > 0.55 ? "#d9c9ff" : "#ffffff")
        });
    }
}

function drawLivingStoneSpaceBackground(c, now, reduced) {
    if (!livingStoneSpaceStars.length) initLivingStoneSpaceStars();
    var bg = c.createLinearGradient(0, 0, 0, 500);
    bg.addColorStop(0, "#030713");
    bg.addColorStop(0.48, "#080d25");
    bg.addColorStop(1, "#02040d");
    c.fillStyle = bg;
    c.fillRect(0, 0, 400, 500);

    if (!reduced) {
        var nebulaA = c.createRadialGradient(85, 155, 4, 85, 155, 220);
        nebulaA.addColorStop(0, "rgba(47,94,190,.30)");
        nebulaA.addColorStop(0.5, "rgba(40,48,135,.16)");
        nebulaA.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = nebulaA; c.fillRect(0, 0, 300, 390);

        var nebulaB = c.createRadialGradient(330, 310, 5, 330, 310, 190);
        nebulaB.addColorStop(0, "rgba(120,43,150,.22)");
        nebulaB.addColorStop(0.55, "rgba(54,34,120,.12)");
        nebulaB.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = nebulaB; c.fillRect(130, 120, 270, 380);
    }

    // Далёкая планета на заднем плане.
    c.save();
    c.translate(326, 132);
    if (!reduced) {
        c.strokeStyle = "rgba(156,190,255,.38)";
        c.lineWidth = 3;
        c.beginPath(); c.ellipse(0, 0, 61, 17, -0.28, 0, Math.PI * 2); c.stroke();
    }
    var planet = c.createRadialGradient(-15, -18, 3, 0, 0, 48);
    planet.addColorStop(0, "#9ab5e8");
    planet.addColorStop(0.35, "#425c9b");
    planet.addColorStop(0.78, "#1c2a52");
    planet.addColorStop(1, "#080d20");
    c.fillStyle = planet;
    c.beginPath(); c.arc(0, 0, 39, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "rgba(190,213,255,.28)";
    c.lineWidth = 1;
    c.beginPath(); c.arc(0, 0, 39, -1.05, 1.05); c.stroke();
    c.restore();

    for (var i = 0; i < livingStoneSpaceStars.length; i++) {
        var star = livingStoneSpaceStars[i];
        star.y += star.speed;
        star.x += star.drift;
        if (star.y > 505) { star.y = -4; star.x = Math.random() * 400; }
        if (star.x < -4) star.x = 404;
        else if (star.x > 404) star.x = -4;
        var pulse = 0.62 + Math.abs(Math.sin(now * 0.0014 + star.phase)) * 0.38;
        c.globalAlpha = star.alpha * pulse;
        c.fillStyle = star.tint;
        c.beginPath(); c.arc(star.x, star.y, star.size, 0, Math.PI * 2); c.fill();
        if (!reduced && star.size > 1.35) {
            c.globalAlpha *= 0.55;
            c.fillRect(star.x - 3.2, star.y - 0.45, 6.4, 0.9);
            c.fillRect(star.x - 0.45, star.y - 3.2, 0.9, 6.4);
        }
    }
    c.globalAlpha = 1;
}

function spawnLivingStoneText(x, y, text, color, life) {
    if (livingStoneTexts.length >= 7) livingStoneTexts.shift();
    livingStoneTexts.push({ x: x, y: y, text: text, color: color, life: life || 60, vy: -0.3, vx: 0 });
}
function spawnCinematicText(x, y, text, color, life, size) {
    qteCinematicTexts.push({ x: x, y: y, text: text, color: color, life: life || 60, maxLife: life || 60, size: size || 24, vy: -0.2 });
}
function spawnLivingStoneParticles(x, y, count, color, speed) {
    var reduced = !!(window.MBShouldReduceBossEffects && window.MBShouldReduceBossEffects());
    var scale = window.MBGetBossEffectsScale ? window.MBGetBossEffectsScale() : (reduced ? 0.10 : lsPerfMult);
    var n = Math.max(0, Math.floor(count * scale));
    var particleCap = reduced ? 28 : 150;
    if (livingStoneParticles.length >= particleCap) return;
    n = Math.min(n, particleCap - livingStoneParticles.length);
    for (var i = 0; i < n; i++) {
        var angle = Math.random() * Math.PI * 2, spd = speed * (0.5 + Math.random());
        livingStoneParticles.push({
            x: x, y: y, vx: Math.cos(angle) * spd, vy: Math.sin(angle) * spd,
            life: 30 + Math.random() * 20, maxLife: 50, color: color, size: 1 + Math.random() * 3
        });
    }
}

function createExplosion(x, y, damage) {
    spawnLivingStoneParticles(x, y, 15, "#ffcc00", 6);
    spawnLivingStoneParticles(x, y, 10, "#ff4400", 5);
    spawnLivingStoneParticles(x, y, 8, "#ffffff", 4);
    livingStoneShake = Math.max(livingStoneShake, 10);
    var dxP = livingStonePlayer.x - x, dyP = livingStonePlayer.y - y;
    var distP = Math.sqrt(dxP * dxP + dyP * dyP);
    var explosionAction = {type:"explosion",x:x,y:y,radius:40,chainRadius:110,damage:damage};
    var explosionStandHit = false;
    if (livingStoneInvulnTimer <= 0 && typeof window.isStandUserStandActive === "function" &&
        window.isStandUserStandActive() && typeof window.dioAttackTouchesStand === "function") {
        var explosionCtx = typeof getBossContext === "function" ? getBossContext() : null;
        try { explosionStandHit = !!(explosionCtx && window.dioAttackTouchesStand(explosionCtx, explosionAction)); } catch (e) {}
    }
    if (explosionStandHit) {
        explosionAction.dioStandHitOnce = true;
        var explosionRedirectDamage = typeof window.scaleStandBlockedDamage === "function"
            ? window.scaleStandBlockedDamage(Math.max(1, Math.floor(damage * 0.5)))
            : Math.max(1, Math.floor(damage * 0.25));
        damageLivingStonePlayer(explosionRedirectDamage, explosionAction);
    } else if ((typeof window.MBGurrenHitboxTouchesCircle==="function" ? window.MBGurrenHitboxTouchesCircle(livingStonePlayer.x,livingStonePlayer.y,x,y,40,0) : distP<40+(typeof window.MBGurrenGetHitboxRadius==="function"?window.MBGurrenGetHitboxRadius(0):0)) && livingStoneInvulnTimer <= 0) {
        damageLivingStonePlayer(Math.floor(damage * 0.5), explosionAction);
    }
    var chainRadius = 110; // Цепная детонация достаёт вдвое дальше.
    for (var i = livingStoneAttacks.length - 1; i >= 0; i--) {
        var a = livingStoneAttacks[i];
        if (a.type === "falling_star") {
            var dx = a.x - x, dy = a.y - y;
            var dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < chainRadius && dist > 5) {
                chainExplosionsQueue.push({ x: a.x, y: a.y, delay: 5, damage: damage });
                spawnLivingStoneParticles(a.x, a.y, 8, "#ffdd00", 4);
                livingStoneAttacks.splice(i, 1);
            }
        }
    }
    if (typeof playArenaSound === 'function') playArenaSound(120 + Math.random() * 80, 'square', 0.25, 0.15);
}

function updateChainExplosions() {
    for (var i = chainExplosionsQueue.length - 1; i >= 0; i--) {
        var e = chainExplosionsQueue[i];
        e.delay--;
        if (e.delay <= 0) {
            createExplosion(e.x, e.y, e.damage);
            chainExplosionsQueue.splice(i, 1);
        }
    }
}

function spawnMegaImpact(x, y) {
    var waveCount = lsMobileMode ? 2 : 4;
    var allWaves = [
        { r: 250, life: 40, color: "#ffffff", width: 8 },
        { r: 200, life: 35, color: "#ffdd00", width: 6 },
        { r: 180, life: 30, color: "#ff4400", width: 5 },
        { r: 320, life: 50, color: "rgba(255,255,255,0.5)", width: 3 }
    ];
    for (var w = 0; w < waveCount; w++) {
        var wave = allWaves[w];
        qteShockwaves.push({ x: x, y: y, radius: 10, maxRadius: wave.r, life: wave.life, maxLife: wave.life, color: wave.color, width: wave.width });
    }
    var lCount = lsMobileMode ? 3 : 8;
    for (var i = 0; i < lCount; i++) {
        var angle = (i / lCount) * Math.PI * 2 + Math.random() * 0.3;
        var length = 150 + Math.random() * 100;
        var points = [], steps = 6;
        for (var k = 0; k <= steps; k++) {
            var t = k / steps;
            points.push({ x: x + Math.cos(angle) * length * t + (Math.random() - 0.5) * 30, y: y + Math.sin(angle) * length * t + (Math.random() - 0.5) * 30 });
        }
        qteLightningBolts.push({ points: points, life: 25, maxLife: 25, color: i % 2 === 0 ? "#ffffff" : "#ffdd00", width: 3 + Math.random() * 3 });
    }
    var slashCount = lsMobileMode ? 2 : 6;
    for (var i = 0; i < slashCount; i++) {
        qteSlashMarks.push({
            x: x + (Math.random() - 0.5) * 80, y: y + (Math.random() - 0.5) * 80,
            angle: Math.random() * Math.PI * 2, length: 60 + Math.random() * 60,
            life: 30, maxLife: 30, width: 4 + Math.random() * 4
        });
    }
    var sparkCount = lsMobileMode ? 30 : 100;
    for (var i = 0; i < sparkCount; i++) {
        var a3 = Math.random() * Math.PI * 2, spd = 8 + Math.random() * 18;
        qteSparks.push({
            x: x, y: y, vx: Math.cos(a3) * spd, vy: Math.sin(a3) * spd,
            life: 40 + Math.random() * 30, maxLife: 70,
            color: ["#ffffff", "#ffdd00", "#ff4400", "#ff2222"][Math.floor(Math.random() * 4)],
            size: 2 + Math.random() * 4, trail: []
        });
    }
    var flashCount = lsMobileMode ? 2 : 5;
    for (var i = 0; i < flashCount; i++) {
        qteFlashBursts.push({
            x: x + (Math.random() - 0.5) * 60, y: y + (Math.random() - 0.5) * 60,
            size: 30 + Math.random() * 40, life: 20, maxLife: 20
        });
    }
    qteScreenDistort = lsMobileMode ? 0 : 30;
    qteCinematicShake = 60;
    livingStoneScreenFlash = 40;
    livingStoneScreenFlashColor = "#ffffff";
}

// ========== СТРЕЛЬБА ==========
function livingStoneShoot() {
    var baseSpeed = 7 * lsSpeedMult;
    var bulletSize = 4;
    var bulletDamage = 250;
    var modId = lsActiveMod ? lsActiveMod.type : 0;

    // Усиления не должны подменять экипированное оружие обычными пулями.
    // Сначала всегда пробуем выстрелить текущим оружием, а модификатор накладываем поверх.
    if (typeof window.firePlayerWeapon === 'function') {
        let result = window.firePlayerWeapon(livingStonePlayer.x, livingStonePlayer.y, "normal", livingStonePlayerHp, livingStonePlayerMaxHp);
        if (result && Array.isArray(result.bullets) && result.bullets.length) {
            var weaponBullets = result.bullets;

            // Дробовик расширяет разброс текущего оружия, не заменяя его снаряды.
            if (modId === 1 && !weaponBullets.some(function (bullet) { return bullet && bullet.isMeleeWave === true; })) {
                lsShotgunSkip++;
                if (lsShotgunSkip % 2 !== 0) return;
                var fanCount = Math.max(3, weaponBullets.length);
                var fanBullets = [];
                for (var fanIndex = 0; fanIndex < fanCount; fanIndex++) {
                    var sourceBullet = weaponBullets[fanIndex % weaponBullets.length];
                    var fanBullet = Object.assign({}, sourceBullet);
                    var sourceVx = Number(sourceBullet.vx) || 0;
                    var sourceVy = Number(sourceBullet.vy) || -1;
                    var sourceSpeed = Math.sqrt(sourceVx * sourceVx + sourceVy * sourceVy) || 1;
                    var sourceAngle = Math.atan2(sourceVy, sourceVx);
                    var fanOffset = (fanCount <= 1 ? 0 : (fanIndex / (fanCount - 1) - 0.5) * 0.7);
                    fanBullet.vx = Math.cos(sourceAngle + fanOffset) * sourceSpeed;
                    fanBullet.vy = Math.sin(sourceAngle + fanOffset) * sourceSpeed;
                    fanBullets.push(fanBullet);
                }
                weaponBullets = fanBullets;
            }

            for (var i = 0; i < weaponBullets.length; i++) {
                var b = weaponBullets[i];
                if (!b || typeof b !== "object") continue;

                // Самонаведение усиливает выбранное оружие, но не стирает его свойства/perks.
                if (modId === 2 && b.isMeleeWave !== true) {
                    b.homing = true;
                    b.homingSpeed = Math.max(0.05, Number(b.homingSpeed) || 0.05);
                }
                // Перегрузка усиливает и размер, и урон снарядов экипированного оружия.
                if (modId === 5) b.size = Math.max(1, Number(b.size) || 4) * 1.25;
                var weaponDamage = bulletDamage * ((Number(b.damage) || 2) / 2);
                if (modId === 5) weaponDamage *= 1.25;
                b.damage = lsApplySuperDmgMult(weaponDamage);
                livingStoneBullets.push(b);
            }
            if (typeof playArenaSound === 'function') playArenaSound(900, 'square', 0.05, 0.02);
            return;
        }
    }

    if (modId === 5) bulletSize *= 1.25;

    if (modId === 1) {
        lsShotgunSkip++;
        if (lsShotgunSkip % 2 !== 0) return;
    }

    var bulletsToSpawn = [];
    var startX = livingStonePlayer.x;
    var startY = livingStonePlayer.y - 8;

    if (modId === 1) {
        var shotgunSpeed = baseSpeed * 4;
        var spreadAngles = [-0.35, 0, 0.35];
        for (var i = 0; i < 3; i++) {
            var ang = -Math.PI / 2 + spreadAngles[i];
            var vx = Math.cos(ang) * shotgunSpeed;
            var vy = Math.sin(ang) * shotgunSpeed;
            bulletsToSpawn.push({
                x: startX, y: startY, vx: vx, vy: vy,
                size: bulletSize, damage: bulletDamage, life: 120, homing: false, reflect: false
            });
        }
    } else if (modId === 2) {
        var dx = livingStoneBoss.x - startX;
        var dy = livingStoneBoss.y - startY;
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        bulletsToSpawn.push({
            x: startX, y: startY,
            vx: (dx / len) * baseSpeed,
            vy: (dy / len) * baseSpeed,
            size: bulletSize, damage: bulletDamage, life: 180, homing: true, homingSpeed: 0.05, reflect: false
        });
    } else {
        bulletsToSpawn.push({
            x: startX, y: startY, vx: 0, vy: -baseSpeed,
            size: bulletSize, damage: bulletDamage, life: 120, homing: false, reflect: false
        });
    }

    for (var i = 0; i < bulletsToSpawn.length; i++) {
        livingStoneBullets.push(bulletsToSpawn[i]);
    }

    if (typeof playArenaSound === 'function') playArenaSound(900, 'square', 0.05, 0.02);
}

// ========== АТАКИ БОССА ==========
function livingStoneProjectileLife(baseLife) {
    // Projectile velocity follows the player's speed multiplier, so its lifetime
    // must compensate when the player is slowed. 0.5 is the encounter's default.
    var speed = Math.max(0.05, Math.abs(Number(lsSpeedMult) || 0.5));
    var base = Math.max(1, Number(baseLife) || 1);
    return Math.max(Math.ceil(base), Math.ceil(base * 0.5 / speed));
}

function livingStoneSpawnAttack() {
    if (lsIsZenoEraseActive()) return;
    var encounterToken = livingStoneEncounterGeneration;
    // Never delete projectiles that are already travelling. Pause a new volley only
    // when the arena is genuinely saturated; active shots must reach the player or leave the field.
    if (livingStoneAttacks.length > 72) return;
    var type = livingStoneAttackType;
    var isPhase2 = (livingStoneState === "phase2");
    var isPrimeAfterChase = typeof window !== "undefined" &&
        window.livingStoneSuperActive === true && window.__mbLS2AfterChase === true;
    var speedMult = (isPhase2 ? 1.4 : 1.0) * lsSpeedMult;
    var dmgMult = isPhase2 ? 1.3 : 1.0;
    
    if (type === 0) {
        var count = isPhase2 ? 5 : 3;
        for (var i = 0; i < count; i++) {
            livingStoneAttacks.push({
                type: "rock", x: 30 + Math.random() * 340, y: -20,
                vx: (Math.random() - 0.5) * 1.2 * lsSpeedMult,
                vy: (2.2 + Math.random() * 1.2) * speedMult,
                size: 14, rotation: 0, rotSpeed: (Math.random() - 0.5) * 0.1,
                damage: Math.floor(8 * dmgMult)
            });
        }
    } else if (type === 1) {
        livingStoneAttacks.push({
            type: "ring", x: livingStoneBoss.x, y: livingStoneBoss.y,
            radius: 10, maxRadius: 320, growth: 2.0 * speedMult,
            damage: Math.floor(7 * dmgMult), thickness: 18, color: "#8B7355"
        });
    } else if (type === 2) {
        var count2 = isPhase2 ? 12 : 8;
        for (var i = 0; i < count2; i++) {
            var angle = (i / count2) * Math.PI * 2;
            livingStoneAttacks.push({
                type: "orb", x: livingStoneBoss.x, y: livingStoneBoss.y,
                vx: Math.cos(angle) * 2.2 * speedMult, vy: Math.sin(angle) * 2.2 * speedMult,
                size: 8, damage: Math.floor(6 * dmgMult), life: livingStoneProjectileLife(200), color: "#a08060"
            });
        }
    } else if (type === 3) {
        var count3 = isPhase2 ? 3 : 2;
        for (var i = 0; i < count3; i++) {
            var angle = Math.random() * Math.PI * 2;
            livingStoneAttacks.push({
                type: "homing", x: livingStoneBoss.x, y: livingStoneBoss.y,
                vx: Math.cos(angle) * 1.2 * lsSpeedMult, vy: Math.sin(angle) * 1.2 * lsSpeedMult,
                size: 11, damage: Math.floor(8 * dmgMult), life: livingStoneProjectileLife(350), color: "#8B7355"
            });
        }
    } else if (type === 4) {
        var laserX = 60 + Math.random() * 280;
        livingStoneAttacks.push({ type: "laser_warning", x: laserX, y: 0, width: 40, timer: Math.floor(60 / lsSpeedMult), damage: Math.floor(10 * dmgMult) });
    } else if (type === 5) {
        var countV = isPhase2 ? 10 : 7;
        var baseAngle = Math.PI * 0.5;
        for (var i = 0; i < countV; i++) {
            var offset = (i - countV / 2) * 0.18;
            livingStoneAttacks.push({
                type: "orb", x: livingStoneBoss.x, y: livingStoneBoss.y,
                vx: Math.cos(baseAngle + offset) * 2.5 * speedMult,
                vy: Math.sin(baseAngle + offset) * 2.5 * speedMult,
                size: 7, damage: Math.floor(5 * dmgMult), life: livingStoneProjectileLife(200), color: "#c09070"
            });
        }
    } else if (type === 6) {
        var countR = isPhase2 ? 10 : 6;
        for (var i = 0; i < countR; i++) {
            livingStoneAttacks.push({
                type: "rock", x: Math.random() * 400, y: -20 - Math.random() * 100,
                vx: (Math.random() - 0.5) * 0.8 * lsSpeedMult,
                vy: (3.0 + Math.random() * 1.0) * speedMult,
                size: 10 + Math.random() * 6, rotation: 0, rotSpeed: (Math.random() - 0.5) * 0.15,
                damage: Math.floor(6 * dmgMult)
            });
        }
    }
    
    if (type === 7) {
        var spiralCount = isPhase2 ? (isPrimeAfterChase ? 12 : 24) : 16;
        for (var i = 0; i < spiralCount; i++) {
            var baseAngle = (i / spiralCount) * Math.PI * 2;
            var delay = i * Math.floor(60 / lsSpeedMult);
            (function(ang, dly, token) {
                setTimeout(function() {
                    if (token !== livingStoneEncounterGeneration || !livingStoneActive || lsIsZenoEraseActive() ||
                        (livingStoneState !== "phase1" && livingStoneState !== "phase2")) return;
                    livingStoneAttacks.push({
                        type: "orb", x: livingStoneBoss.x, y: livingStoneBoss.y,
                        vx: Math.cos(ang) * 2.0 * speedMult, vy: Math.sin(ang) * 2.0 * speedMult,
                        size: 7, damage: Math.floor(5 * dmgMult), life: livingStoneProjectileLife(250), color: "#ff8800"
                    });
                }, dly);
            })(baseAngle, delay, encounterToken);
        }
    }

    if (type === 8 && !activeGravityWell) {
        activeGravityWell = true;
        var wellX = 100 + Math.random() * 200, wellY = 150 + Math.random() * 200, wellDur = 300;
        var wellId = ++livingStoneAttackSequence;
        livingStoneAttacks.push({
            type: "gravity_well", id: wellId, x: wellX, y: wellY,
            radius: 45, maxRadius: 55, life: wellDur, maxLife: wellDur,
            pulse: 0, damage: 0, hit: false, hitCooldown: 0
        });
        var stoneCount = isPhase2 ? (isPrimeAfterChase ? 9 : 14) : 10;
        for (var i = 0; i < stoneCount; i++) {
            var angle = (i / stoneCount) * Math.PI * 2 + Math.random() * 0.3;
            var spawnDist = 250 + Math.random() * 80;
            livingStoneAttacks.push({
                type: "gravity_stone", x: wellX + Math.cos(angle) * spawnDist, y: wellY + Math.sin(angle) * spawnDist,
                vx: 0, vy: 0, wellX: wellX, wellY: wellY,
                size: 10 + Math.random() * 6, rotation: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 0.2, damage: Math.floor(7 * dmgMult),
                pullSpeed: 0, maxPullSpeed: (3.5 + Math.random() * 1.5) * speedMult,
                life: livingStoneProjectileLife(250), color: "#8B7355"
            });
        }
        setTimeout(function() {
            if (encounterToken !== livingStoneEncounterGeneration || !livingStoneActive) return;
            var wellIndex = -1, well = null;
            for (var k = livingStoneAttacks.length - 1; k >= 0; k--) {
                if (livingStoneAttacks[k].type === "gravity_well" && livingStoneAttacks[k].id === wellId) {
                    wellIndex = k;
                    well = livingStoneAttacks[k];
                    break;
                }
            }
            // A timeout may only detonate the exact well that created it.
            if (wellIndex < 0 || !well) return;
            livingStoneAttacks.splice(wellIndex, 1);
            for (var j = 0; j < 12; j++) {
                var ang = (j / 12) * Math.PI * 2;
                livingStoneAttacks.push({
                    type: "orb", x: well.x, y: well.y,
                    vx: Math.cos(ang) * 3.5 * speedMult, vy: Math.sin(ang) * 3.5 * speedMult,
                    size: 9, damage: Math.floor(9 * dmgMult), life: livingStoneProjectileLife(200), color: "#ffcc00"
                });
            }
            activeGravityWell = false;
            livingStoneShake = 15; livingStoneScreenFlash = 10; livingStoneScreenFlashColor = "#ffcc00";
            if (typeof playArenaSound === 'function') playArenaSound(80, 'square', 0.6, 0.3);
        }, Math.floor(1500 / lsSpeedMult));
    }

    if (type === 9) {
        // Звёздный дождь стал реже вдвое: 14→7, 20→10, 9→5.
        var rainCount = Math.ceil((isPhase2 ? (isPrimeAfterChase ? 9 : 20) : 14) * 0.5);
        for (var i = 0; i < rainCount; i++) {
            var rx = 20 + Math.random() * 360;
            var delay = i * Math.floor(80 / lsSpeedMult);
            (function(x2, dly, token) {
                setTimeout(function() {
                    if (token !== livingStoneEncounterGeneration || !livingStoneActive || lsIsZenoEraseActive() ||
                        (livingStoneState !== "phase1" && livingStoneState !== "phase2")) return;
                    livingStoneAttacks.push({
                        type: "falling_star", x: x2, y: -30,
                        vx: (Math.random() - 0.5) * 0.5 * lsSpeedMult,
                        vy: (3.5 + Math.random() * 1.5) * speedMult,
                        size: 8 + Math.random() * 5,
                        rotation: Math.random() * Math.PI * 2,
                        rotSpeed: (Math.random() - 0.5) * 0.2,
                        damage: Math.floor(6 * dmgMult),
                        life: livingStoneProjectileLife(250), trail: [],
                        color: Math.random() > 0.5 ? "#ffcc00" : "#ff8800"
                    });
                }, dly);
            })(rx, delay, encounterToken);
        }
        if (typeof playArenaSound === 'function') playArenaSound(180, 'sine', 0.8, 0.15);
    }
    
    if (type === 10 && isPhase2) {
        for (var i = 0; i < 5; i++) {
            var x = 30 + i * 85 + Math.random() * 30;
            livingStoneAttacks.push({
                type: "spike", x: x, y: 500, height: 0,
                maxHeight: 60 + Math.random() * 40,
                warningTimer: Math.floor(45 / lsSpeedMult),
                damage: Math.floor(12 * dmgMult), color: "#5a4030"
            });
        }
    } else if (type === 11 && isPhase2) {
        var isVertical = Math.random() > 0.5;
        if (isVertical) {
            var gapCenter = livingStonePlayer.y, gapSize = 90;
            var startX = Math.random() > 0.5 ? -30 : 430;
            var dirX = startX < 0 ? 4 * speedMult : -4 * speedMult;
            for (var i = 10; i < 490; i += 30) {
                if (Math.abs(i - gapCenter) < gapSize / 2) continue;
                livingStoneAttacks.push({ type: "rock", x: startX, y: i, vx: dirX, vy: 0, size: 22, rotation: 0, rotSpeed: 0.05, damage: Math.floor(9 * dmgMult) });
            }
        } else {
            var gapCenter2 = livingStonePlayer.x, gapSize2 = 90;
            var startY = Math.random() > 0.5 ? -30 : 530;
            var dirY = startY < 0 ? 3.0 * speedMult : -3.0 * speedMult;
            for (var i = 10; i < 390; i += 30) {
                if (Math.abs(i - gapCenter2) < gapSize2 / 2) continue;
                livingStoneAttacks.push({ type: "rock", x: i, y: startY, vx: 0, vy: dirY, size: 22, rotation: 0, rotSpeed: 0.05, damage: Math.floor(9 * dmgMult) });
            }
        }
    } else if (type === 12 && isPhase2) {
        var laserX2 = 100 + Math.random() * 200;
        livingStoneAttacks.push({ type: "laser_warning", x: laserX2, y: 0, width: 70, timer: Math.floor(50 / lsSpeedMult), damage: Math.floor(15 * dmgMult) });
        for (var i = 0; i < 4; i++) {
            livingStoneAttacks.push({
                type: "rock", x: Math.random() * 400, y: -20,
                vx: (Math.random() - 0.5) * 1.0 * lsSpeedMult,
                vy: (2.8 + Math.random() * 1.0) * speedMult,
                size: 12, rotation: 0, rotSpeed: 0.08, damage: Math.floor(7 * dmgMult)
            });
        }
    } else if (type === 13 && isPhase2 && isPrimeAfterChase) {
        // CROSS FRACTURE: twin stone walls with a readable safe gap.
        var gapY = Math.max(82, Math.min(418, livingStonePlayer.y + (livingStonePlayer.y < 250 ? 28 : -28)));
        var gapX = Math.max(75, Math.min(325, livingStonePlayer.x + (livingStonePlayer.x < 200 ? 58 : -58)));
        for (var wy = 34; wy <= 466; wy += 43) {
            if (Math.abs(wy - gapY) < 54) continue;
            livingStoneAttacks.push({
                type: "rock", x: -24, y: wy, vx: 4.0 * speedMult, vy: 0,
                size: 16, rotation: 0, rotSpeed: 0.07, damage: Math.floor(10 * dmgMult)
            });
            livingStoneAttacks.push({
                type: "rock", x: 424, y: wy, vx: -4.0 * speedMult, vy: 0,
                size: 16, rotation: 0, rotSpeed: -0.07, damage: Math.floor(10 * dmgMult)
            });
        }
        for (var wx = 28; wx <= 372; wx += 48) {
            if (Math.abs(wx - gapX) < 61) continue;
            livingStoneAttacks.push({
                type: "falling_star", x: wx, y: -45 - (wx % 3) * 18,
                vx: (gapX - wx) * 0.008, vy: 3.2 * speedMult,
                size: 9, rotation: 0, rotSpeed: 0.06, damage: Math.floor(8 * dmgMult),
                life: livingStoneProjectileLife(230), trail: [], color: "#b9f6ff"
            });
        }
    } else if (type === 14 && isPhase2 && isPrimeAfterChase) {
        // METEOR HUNT: falling stars lead the player's last position.
        var predictedX = Math.max(34, Math.min(366, livingStonePlayer.x + (livingStonePlayer.x - livingStoneBoss.x) * 0.34));
        for (var meteor = 0; meteor < 5; meteor++) {
            var mx = Math.max(18, Math.min(382, predictedX + (meteor - 2) * 39 + (Math.random() - 0.5) * 16));
            var meteorY = -34 - meteor * 34;
            var meteorVy = (3.8 + Math.random() * 0.55) * speedMult;
            livingStoneAttacks.push({
                type: "falling_star", x: mx, y: meteorY,
                vx: (livingStonePlayer.x - mx) * 0.006 + (Math.random() - 0.5) * 0.22,
                vy: meteorVy,
                size: 10 + Math.random() * 3, rotation: Math.random() * Math.PI * 2,
                rotSpeed: 0.08, damage: Math.floor(8 * dmgMult),
                // Every meteor gets enough lifetime to reach the arena instead of vanishing mid-air.
                life: Math.ceil((535 - meteorY) / Math.max(0.1, meteorVy)) + 18,
                trail: [], color: meteor % 2 ? "#9deeff" : "#ffe0a0"
            });
        }
    } else if (type === 15 && isPhase2 && isPrimeAfterChase) {
        // FAULTLINE: staggered spike rows leave one shifting corridor.
        var firstGap = Math.max(1, Math.min(6, Math.round(livingStonePlayer.x / 52)));
        for (var row = 0; row < 2; row++) {
            var gap = Math.max(1, Math.min(6, firstGap + (row === 0 ? 0 : (livingStonePlayer.x < 200 ? 1 : -1))));
            for (var spikeIndex = 0; spikeIndex < 8; spikeIndex++) {
                if (spikeIndex === gap) continue;
                livingStoneAttacks.push({
                    type: "spike", x: 26 + spikeIndex * 49, y: 500, height: 0,
                    maxHeight: 62 + Math.random() * 28,
                    warningTimer: Math.floor(24 / lsSpeedMult) + row * 32,
                    damage: Math.floor(11 * dmgMult), color: row === 0 ? "#5a4030" : "#9a5734"
                });
            }
        }
    } else if (type === 16 && isPhase2 && isPrimeAfterChase) {
        // TWO OPEN LANES: two warned laser columns leave a clear route through the arena.
        var safeLane = Math.max(0, Math.min(2, Math.round(livingStonePlayer.x / 200)));
        var beamLanes = [66, 200, 334];
        for (var beam = 0; beam < beamLanes.length; beam++) {
            if (beam === safeLane) continue;
            livingStoneAttacks.push({
                type: "laser_warning", x: beamLanes[beam], y: 0, width: 42,
                timer: Math.floor(42 / lsSpeedMult), damage: Math.floor(12 * dmgMult)
            });
        }
    } else if (type === 17 && isPhase2 && isPrimeAfterChase) {
        // DOUBLE PRESS: two moving rock walls with different safe vertical corridors.
        var firstSafeY = Math.max(92, Math.min(408, livingStonePlayer.y));
        var secondSafeY = Math.max(92, Math.min(408, firstSafeY < 250 ? firstSafeY + 112 : firstSafeY - 112));
        var fromLeft = Math.random() > 0.5;
        for (var wallY = 42; wallY <= 458; wallY += 54) {
            if (Math.abs(wallY - firstSafeY) >= 62) {
                livingStoneAttacks.push({
                    type: "rock", x: fromLeft ? -28 : 428, y: wallY,
                    vx: fromLeft ? 3.5 * speedMult : -3.5 * speedMult, vy: 0,
                    size: 17, rotation: 0, rotSpeed: fromLeft ? 0.06 : -0.06,
                    damage: Math.floor(9 * dmgMult)
                });
            }
            if (Math.abs(wallY - secondSafeY) >= 62) {
                livingStoneAttacks.push({
                    type: "rock", x: fromLeft ? 428 : -28, y: wallY,
                    vx: fromLeft ? -3.8 * speedMult : 3.8 * speedMult, vy: 0,
                    size: 15, rotation: 0, rotSpeed: fromLeft ? -0.06 : 0.06,
                    damage: Math.floor(9 * dmgMult)
                });
            }
        }
    } else if (type === 18 && isPhase2 && isPrimeAfterChase) {
        // SHATTERED HUNT: a compact spread of shards that turns toward the player's movement.
        var huntAngle = Math.atan2(livingStonePlayer.y - livingStoneBoss.y, livingStonePlayer.x - livingStoneBoss.x);
        for (var shard = 0; shard < 5; shard++) {
            var shardAngle = huntAngle + (shard - 2) * 0.19;
            livingStoneAttacks.push({
                type: "homing", x: livingStoneBoss.x, y: livingStoneBoss.y,
                vx: Math.cos(shardAngle) * 1.1 * speedMult,
                vy: Math.sin(shardAngle) * 1.1 * speedMult,
                size: 10, damage: Math.floor(9 * dmgMult), life: livingStoneProjectileLife(310), color: "#b7e8ef"
            });
        }
    }
}

// ========== ОБНОВЛЕНИЯ ==========
// ★★★ ФИКС: используем lsSpeedMult как множитель, garouTimeStop блокирует движение ★★★
function updateLivingStonePlayer() {
    if (window.__mbLS2RageFinaleActive === true) return;
    if (livingStoneState === "opening_intro" || livingStoneState === "restore" || livingStoneState === "qte_intro" || 
        livingStoneState === "qte_cinematic" || livingStoneState === "qte_punch" || 
        livingStoneState === "qte_finish" || finalSceneActive) return;
    if (typeof window !== "undefined" && typeof window.MBGurrenGetRiderPosition === "function") {
        var gurrenContextType = window.livingStoneSuperActive ? "stoneSuper" : "stone";
        var gurrenRider = window.MBGurrenGetRiderPosition(gurrenContextType);
        if (gurrenRider) {
            var gurrenOldX = livingStonePlayer.x, gurrenOldY = livingStonePlayer.y;
            livingStonePlayer.x = gurrenRider.x;
            livingStonePlayer.y = gurrenRider.y;
            if (typeof lsPlayerVelocity !== "undefined" && lsPlayerVelocity) {
                lsPlayerVelocity.x = livingStonePlayer.x - gurrenOldX;
                lsPlayerVelocity.y = livingStonePlayer.y - gurrenOldY;
            }
            return;
        }
    }
    if (typeof window !== "undefined" && window.livingStoneSuperActive &&
        typeof window.MBJohnnyTuskEscapeIsOutside === "function" &&
        window.MBJohnnyTuskEscapeIsOutside() &&
        (window.__mbLS2GreenPhase || "normal") !== "normal") {
        // После выхода за границу не возвращаем игрока в центр при смене фаз босса.
        return;
    }
    if (typeof window !== "undefined" && window.livingStoneSuperActive) {
        var superPhase = window.__mbLS2GreenPhase || "normal";
        if (superPhase === "escape" && window.__mbLS2EscapeControls !== true) {
            var escapeHeart = window.__mbLS2EscapeHeartPos;
            if (escapeHeart) {
                livingStonePlayer.x = Number(escapeHeart.x)||200;
                livingStonePlayer.y = Number(escapeHeart.y)||400;
            }
            return;
        }
        if (superPhase === "chase") {
            var chaseLane = Math.max(0,Math.min(2,Number(window.__mbLS2ChaseLane)||0));
            livingStonePlayer.x = [70,200,330][chaseLane];
            var jumpTimer = Math.max(0,Number(window.__mbLS2ChaseJumpTimer)||0);
            livingStonePlayer.y = 410 - (jumpTimer>0 ? Math.sin((1-jumpTimer/28)*Math.PI)*25 : 0);
            return;
        }
        if (superPhase === "gravity") {
            var fromX = Number(window.__mbLS2GravityFromX);
            var fromY = Number(window.__mbLS2GravityFromY);
            if (!Number.isFinite(fromX)) fromX = livingStonePlayer.x;
            if (!Number.isFinite(fromY)) fromY = livingStonePlayer.y;
            var t = Math.max(0, Math.min(1, (Number(window.__mbLS2PhaseFrames)||0) / 95));
            var ease = t * t * (3 - 2 * t);
            livingStonePlayer.x = fromX + (200 - fromX) * ease;
            livingStonePlayer.y = fromY + (398 - fromY) * ease;
            return;
        }
        if (superPhase === "green") {
            livingStonePlayer.x = 200;
            livingStonePlayer.y = 398;
            return;
        }
    }
    if (typeof keys === 'undefined') return;

    // ★ ФИКС: гароу-стоп и оглушение ★
    if (lsIsPlayerFrozen()) return;

    var mx = 0, my = 0;
    var baseSpeed = (livingStoneState === "phase2") ? LS_BASE_SPEED_PHASE2 : LS_BASE_SPEED_PHASE1;
    // ★ ФИКС: скорость через lsSpeedMult (Антиспиральщик меняет его) ★
    var speed = baseSpeed * lsSpeedMult * 2 *
        (typeof window.getDrinkTeaEmergencySpeedMultiplier === "function" ? window.getDrinkTeaEmergencySpeedMultiplier() : 1) *
        (typeof window.getFoodMovementSpeedMultiplier === "function" ? window.getFoodMovementSpeedMultiplier() : 1); // *2 потому что базовый lsSpeedMult был 0.5
    if (lsActiveMod && lsActiveMod.type === 3) speed *= 0.85;
    if (lsActiveMod && lsActiveMod.type === 5) speed *= 1.35;
    
    var invert = (typeof _superState !== 'undefined' && _superState.invertControls);
    
    if (lsTouchActive) {
        var tx = lsTouchX - livingStonePlayer.x, ty = lsTouchY - livingStonePlayer.y;
        var dist = Math.sqrt(tx * tx + ty * ty);
        if (dist > 5) {
            mx = tx / dist; my = ty / dist;
            if (dist > 50) speed *= 1.3;
        }
    } else {
        if (keys.w || keys.up) my -= 1;
        if (keys.s || keys.down) my += 1;
        if (keys.a || keys.left) mx -= 1;
        if (keys.d || keys.right) mx += 1;
        if (mx !== 0 && my !== 0) { mx *= 0.707; my *= 0.707; }
    }
    if (invert) { mx = -mx; my = -my; }
    var oldX = livingStonePlayer.x, oldY = livingStonePlayer.y;
    livingStonePlayer.x += mx * speed;
    livingStonePlayer.y += my * speed;
    var tuskEscapeContextType = window.livingStoneSuperActive === true ? "stoneSuper" : "stone";
    var tuskEscapeBounds = window.livingStoneSuperActive === true
        ? {left:20,right:380,top:35,bottom:480}
        : {left:16,right:384,top:80,bottom:484};
    var tuskEscapeStonePosition = typeof window.MBJohnnyTuskEscapeClampPositionForContext === "function"
        ? window.MBJohnnyTuskEscapeClampPositionForContext(tuskEscapeContextType,
            livingStonePlayer.x, livingStonePlayer.y, Number(livingStonePlayer.size) || 12,
            tuskEscapeBounds) : null;
    if (tuskEscapeStonePosition) {
        livingStonePlayer.x = tuskEscapeStonePosition.x;
        livingStonePlayer.y = tuskEscapeStonePosition.y;
    } else {
        livingStonePlayer.x = Math.max(16, Math.min(384, livingStonePlayer.x));
        livingStonePlayer.y = Math.max(80, Math.min(484, livingStonePlayer.y));
    }
    if (typeof window !== "undefined" && window.livingStoneSuperActive === true &&
        window.__mbLS2GreenPhase === "escape" && window.__mbLS2EscapeStage === "breakBarrier") {
        var prisonCenter = window.__mbLS2EscapePrisonCenter || {x:200,y:410};
        var prisonDx = livingStonePlayer.x - prisonCenter.x;
        var prisonDy = livingStonePlayer.y - prisonCenter.y;
        var prisonDistance = Math.sqrt(prisonDx*prisonDx+prisonDy*prisonDy) || 1;
        if (prisonDistance > 28) {
            livingStonePlayer.x = prisonCenter.x + prisonDx/prisonDistance*28;
            livingStonePlayer.y = prisonCenter.y + prisonDy/prisonDistance*28;
        }
    }
    lsPlayerVelocity.x = livingStonePlayer.x - oldX;
    lsPlayerVelocity.y = livingStonePlayer.y - oldY;
}

function updateLivingStoneBoss() {
    // During the Prime's rage cinematic, the finale controller owns the boss transform.
    if (window.__mbLS2RageFinaleActive === true) return;
    var gurrenBossLock = typeof window.MBGurrenGetBossLockPosition === "function"
        ? window.MBGurrenGetBossLockPosition(window.livingStoneSuperActive === true ? "stoneSuper" : "stone") : null;
    if (gurrenBossLock && livingStoneBoss) {
        livingStoneBoss.x = gurrenBossLock.x;
        livingStoneBoss.y = gurrenBossLock.y;
        return;
    }
    if (livingStoneState !== "phase1" && livingStoneState !== "phase2") return;
    if (finalSceneActive || lsIsZenoEraseActive()) return;
    // ★ ФИКС: гароу-стоп ★
    if (lsIsTimeStopped()) return;
    if (typeof dioShouldFreezeEntity === 'function' && dioShouldFreezeEntity(livingStoneBoss)) return;
    if (typeof window !== "undefined" && window.livingStoneSuperActive &&
        typeof window.MBUpdateLivingStoneSuperBossMovement === "function") {
        try {
            if (window.MBUpdateLivingStoneSuperBossMovement()) {
                if (typeof window.updateEquipmentKnockback === "function") {
                    window.updateEquipmentKnockback(livingStoneBoss, {left:65,right:335,top:70,bottom:150});
                }
                return;
            }
        } catch(e) {}
    }
    var speedMult = ((livingStoneState === "phase2") ? 1.8 : 1.0) * lsSpeedMult;
    livingStoneBoss.x += livingStoneBoss.vx * speedMult;
    if (livingStoneBoss.x < 80 || livingStoneBoss.x > 320) livingStoneBoss.vx *= -1;
    livingStoneBoss.rotation += 0.01 * speedMult;
    if (typeof window.updateEquipmentKnockback === "function") {
        window.updateEquipmentKnockback(livingStoneBoss, {left:65,right:335,top:70,bottom:150});
    }
}

function updateLivingStoneBullets() {
    // Let player shots travel into the Prime's stone barricade during the first escape stages.
    if (typeof window !== "undefined" && window.livingStoneSuperActive === true &&
        window.__mbLS2GreenPhase === "escape") {
        var escapeStage = window.__mbLS2EscapeStage || "";
        if (escapeStage !== "stoneBarrier" && escapeStage !== "blackHole") {
            livingStoneBullets.length = 0;return;
        }
        var escapeStopAll = lsIsTimeStopped();
        for (var escapeIndex=livingStoneBullets.length-1;escapeIndex>=0;escapeIndex--) {
            var escapeBullet=livingStoneBullets[escapeIndex];
            if(!escapeBullet||typeof escapeBullet!=="object"){
                livingStoneBullets.splice(escapeIndex,1);continue;
            }
            var bulletFrozen=escapeStopAll ||
                (typeof dioShouldFreezeEntity==="function"&&dioShouldFreezeEntity(escapeBullet));
            if(!bulletFrozen){
                if(escapeBullet.homing&&escapeBullet.homingSpeed){
                    var targetX=Number(livingStoneBoss&&livingStoneBoss.x)||200;
                    var targetY=Number(livingStoneBoss&&livingStoneBoss.y)||110;
                    var targetDx=targetX-escapeBullet.x,targetDy=targetY-escapeBullet.y;
                    var targetLen=Math.hypot(targetDx,targetDy)||1;
                    escapeBullet.vx+=(targetDx/targetLen)*escapeBullet.homingSpeed;
                    escapeBullet.vy+=(targetDy/targetLen)*escapeBullet.homingSpeed;
                }
                escapeBullet.x+=Number(escapeBullet.vx)||0;
                escapeBullet.y+=Number(escapeBullet.vy)||0;
                escapeBullet.life--;
                if (typeof window.updateSteelBallRicochet === "function") window.updateSteelBallRicochet(escapeBullet, {left:8,right:392,top:8,bottom:492});
            }
            if(bulletFrozen)continue;
            if(escapeBullet._mbGoldenSteelBall !== true && typeof window.MBLivingStoneSuperAbsorbStoneShieldBullet==="function" &&
                window.MBLivingStoneSuperAbsorbStoneShieldBullet(escapeBullet)){
                livingStoneBullets.splice(escapeIndex,1);continue;
            }
            if(escapeBullet._mbGoldenSteelBall !== true && (escapeBullet.life<=0||escapeBullet.y<-20||escapeBullet.y>520||
                escapeBullet.x<-20||escapeBullet.x>420))livingStoneBullets.splice(escapeIndex,1);
        }
        return;
    }
    // Green mode and the chase do not use the normal weapon projectile array.
    if (typeof window !== "undefined" && window.livingStoneSuperActive &&
        (window.__mbLS2GreenPhase === "gravity" || window.__mbLS2GreenPhase === "green" || window.__mbLS2GreenPhase === "chase")) {
        livingStoneBullets.length = 0;return;
    }
    // ★ ФИКС: гароу-стоп замораживает пули ★
    var stopAll = lsIsTimeStopped();

    for (var i = livingStoneBullets.length - 1; i >= 0; i--) {
        var b = livingStoneBullets[i];
        // Дефектные пустые элементы не должны останавливать RAF и финальную сцену победы.
        if (!b || typeof b !== "object") {
            livingStoneBullets.splice(i, 1);
            continue;
        }
        var bulletStopped = stopAll || (typeof dioShouldFreezeEntity === 'function' && dioShouldFreezeEntity(b));
        if (!bulletStopped) {
            if (typeof window.MBJohnnyTuskGuideProjectile === "function") window.MBJohnnyTuskGuideProjectile(b, 1 / 60);
            if (b.homing && b.homingSpeed) {
                var dxH = livingStoneBoss.x - b.x;
                var dyH = livingStoneBoss.y - b.y;
                var lenH = Math.sqrt(dxH * dxH + dyH * dyH) || 1;
                b.vx += (dxH / lenH) * b.homingSpeed;
                b.vy += (dyH / lenH) * b.homingSpeed;
                var maxSpd = 9 * lsSpeedMult;
                var curSpd = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
                if (curSpd > maxSpd) {
                    b.vx = (b.vx / curSpd) * maxSpd;
                    b.vy = (b.vy / curSpd) * maxSpd;
                }
            }
            b.x += b.vx; b.y += b.vy; b.life--;
        }

        if (bulletStopped) continue;
        if (typeof window.updateSteelBallRicochet === "function") window.updateSteelBallRicochet(b, {left:8,right:392,top:8,bottom:492});
        if (b.isSteelBall && Number(b.steelBallHitCooldown) > 0) b.steelBallHitCooldown--; // замороженные пули не попадают в босса и не исчезают до возобновления времени
        if (window.__mbLS2RageFinaleActive === true) {
            if (typeof window.MBLivingStoneSuperRageReflectBullet === "function") {
                try { window.MBLivingStoneSuperRageReflectBullet(b); } catch (rageReflectError) {}
            }
            if (b._mbGoldenSteelBall !== true && (b.life <= 0 || b.y < -40 || b.y > 540 || b.x < -40 || b.x > 440)) {
                livingStoneBullets.splice(i, 1);
            }
            continue;
        }
        if (typeof window.tryLegendarySwordBlockHit === 'function') {

            window.tryLegendarySwordBlockHit(b, livingStoneAttacks,

                function(a) { spawnLivingStoneParticles(a.x, a.y, 10, "#36ff9a", 4); },

                function() { spawnLivingStoneParticles(b.x, b.y, 2, "#36ff9a", 2); });

        }
        if (b._mbGoldenSteelBall !== true && typeof window !== "undefined" && window.livingStoneSuperActive &&
            typeof window.MBLivingStoneSuperTryDodgeBullet === "function") {
            try {
                if (window.MBLivingStoneSuperTryDodgeBullet(b)) {
                    livingStoneBullets.splice(i, 1);
                    continue;
                }
            } catch(e) {}
        }
        // Moderator's fixed 5%-of-max-HP shot works in both combat phases.
        // Keep it disabled only during the separate chase and escape sequences.
        var moderatorBonusActive = window.livingStoneSuperActive === true
            ? window.__mbLS2GreenPhase !== "chase" &&
              window.__mbLS2GreenPhase !== "escape"
            : livingStoneState === "phase1";
        var moderatorBulletDamage = moderatorBonusActive &&
            typeof window.MBGetModeratorBulletDamage === "function"
            ? window.MBGetModeratorBulletDamage(
                window.livingStoneSuperActive && typeof window.getLivingStoneSuperBossMaxHp === "function"
                    ? window.getLivingStoneSuperBossMaxHp()
                    : livingStoneBossMaxHp
            )
            : null;
        // Каменные плиты защищают только Живой Камень Прайм.
        if (b._mbGoldenSteelBall !== true && moderatorBulletDamage === null && window.livingStoneSuperActive === true &&
            typeof window.MBLivingStoneSuperAbsorbStoneShieldBullet === "function" &&
            window.MBLivingStoneSuperAbsorbStoneShieldBullet(b)) {
            livingStoneBullets.splice(i, 1);
            continue;
        }
        var dx = b.x - livingStoneBoss.x, dy = b.y - livingStoneBoss.y;
        if ((!b.isSteelBall || Number(b.steelBallHitCooldown) <= 0) && Math.sqrt(dx * dx + dy * dy) < livingStoneBoss.size + b.size) {
            if (typeof window !== "undefined" && window.livingStoneSuperActive &&
                typeof window.MBLivingStoneSuperOnBossHit === "function") {
                try { window.MBLivingStoneSuperOnBossHit(b); } catch(e) {}
            }
            var dmg = b.damage;
            if (moderatorBulletDamage !== null) {
                dmg = moderatorBulletDamage * (b._mbGoldenSteelBall === true ? 2 : 1);
            } else {
                // ★ ФИКС: супер-множители урона ★
                dmg = lsApplySuperDmgMult(dmg);
                if (lsActiveMod && lsActiveMod.type === 5) dmg = Math.floor(dmg * 1.25);
            }
            damageLivingStone(dmg);
            spawnLivingStoneParticles(b.x, b.y, 6, "#ffdd00", 3);
            if (b.isSteelBall) {
                b.steelBallHitCooldown = 18;
                if (typeof window.applyEquipmentKnockback === "function") window.applyEquipmentKnockback(livingStoneBoss, b);
            } else {
                livingStoneBullets.splice(i, 1);
            }
            continue;
        }
        if (b._mbGoldenSteelBall !== true && (b.life <= 0 || b.y < -20 || b.y > 520 || b.x < -20 || b.x > 420)) livingStoneBullets.splice(i, 1);
    }
}

function damageLivingStone(dmg) {
    if (typeof window !== "undefined" && window.livingStoneSuperActive &&
        typeof window.MBLivingStoneSuperDamage === "function") {
        window.MBLivingStoneSuperDamage(dmg);
        return;
    }
    if (livingStoneState !== "phase1" && livingStoneState !== "phase2") return;
    if (livingStoneState === "phase2" && livingStoneBossHp <= 0) return;
    if (window.__mbJohnnyTuskExactBossDamage !== true) {
        if (typeof window.MBKarsApplyDamageBonus === "function") dmg = window.MBKarsApplyDamageBonus(dmg);
        if (typeof window.MBGurrenBoostOutgoingDamage === "function") dmg = window.MBGurrenBoostOutgoingDamage(dmg);
        if (typeof window!=="undefined" && window.__mbBossTestMode && typeof window.MBBossTestModifyOutgoingDamage==="function") dmg=window.MBBossTestModifyOutgoingDamage(dmg,1);
    }
    var takabaHpBefore = Math.max(0, Number(livingStoneBossHp) || 0);
    livingStoneBossHp -= dmg;
    var takabaAppliedDamage = Math.max(0, takabaHpBefore - Math.max(0, Number(livingStoneBossHp) || 0));
    if (takabaAppliedDamage > 0 && typeof window.MBTakabaRegisterUniqueBossHit === "function") {
        window.MBTakabaRegisterUniqueBossHit(takabaAppliedDamage, "stone");
    }
    livingStoneBossFlash = 5;
    if (livingStoneBossHp <= livingStoneBossMaxHp * 0.05 && livingStoneRestoreCount === 0) { triggerRestoreScene(); return; }
    if (livingStoneBossHp <= 0 && livingStoneState === "phase2") { livingStoneBossHp = 0; livingStoneVictory(); }
}

window.MBLivingStoneGERReflectDamage = function (amount) {
    if (!livingStoneActive || finalSceneActive ||
        (livingStoneState !== "phase1" && livingStoneState !== "phase2")) return false;
    var reflected = Math.max(1, Math.floor(Number(amount) || 1));
    if (window.livingStoneSuperActive === true &&
        typeof window.MBLivingStoneSuperDamage === "function") {
        return window.MBLivingStoneSuperDamage(reflected) === true;
    }
    var before = Math.max(0, Number(livingStoneBossHp) || 0);
    damageLivingStone(reflected);
    return Math.max(0, before - Math.max(0, Number(livingStoneBossHp) || 0)) > 0;
};

window.MBLivingStoneGERGetSceneInfo = function () {
    if (!livingStoneActive) return null;
    var scriptedStates = [
        "opening_intro", "restore", "qte_intro", "qte_cinematic",
        "qte_punch", "qte_finish", "victory", "defeat"
    ];
    var animationActive = !!finalSceneActive || scriptedStates.indexOf(livingStoneState) !== -1;
    if (!animationActive && window.livingStoneSuperActive === true &&
        typeof window.MBLivingStoneSuperIsGERAnimation === "function") {
        try { animationActive = window.MBLivingStoneSuperIsGERAnimation() === true; } catch (e) {}
    }
    var superSceneInfo = null;
    if (window.livingStoneSuperActive === true) {
        var superHeart = null, superBoss = null;
        try { if (typeof window.getLivingStoneSuperHeart === "function") superHeart = window.getLivingStoneSuperHeart(); } catch (e) {}
        try { if (typeof window.getLivingStoneSuperBossTarget === "function") superBoss = window.getLivingStoneSuperBossTarget(); } catch (e) {}
        superSceneInfo = {
            phase: String(window.__mbLS2GreenPhase || "normal"),
            phaseFrames: Number(window.__mbLS2PhaseFrames) || 0,
            runnerActive: window.__mbLS2RunnerActive === true,
            chaseLane: Number(window.__mbLS2ChaseLane) || 0,
            jumpTimer: Number(window.__mbLS2ChaseJumpTimer) || 0,
            slideTimer: Number(window.__mbLS2ChaseSlideTimer) || 0,
            escapeStage: String(window.__mbLS2EscapeStage || ""),
            escapeFrame: Number(window.__mbLS2EscapeFrame) || 0,
            playerX: Number(superHeart && superHeart.x),
            playerY: Number(superHeart && superHeart.y),
            bossX: Number(superBoss && superBoss.x),
            bossY: Number(superBoss && superBoss.y)
        };
    }
    return {
        state: String(livingStoneState || ""),
        animationActive: animationActive,
        qteActive: qteActive === true && livingStoneState === "qte_punch" && !window.livingStoneSuperActive,
        openingFrame: Number(livingStoneOpeningIntroFrame) || 0,
        qteCinematicPhase: String(qteCinematicPhase || ""),
        qteCinematicTimer: Number(qteCinematicTimer) || 0,
        qteClicks: Number(qteClicks) || 0,
        qteTarget: Number(qteClickTarget) || 100,
        finalSceneActive: finalSceneActive === true,
        finalPhase: String(finalScenePhase || ""),
        finalTimer: Number(finalSceneTimer) || 0,
        finalBlackHole: finalBlackHole ? { x: Number(finalBlackHole.x) || 200, y: Number(finalBlackHole.y) || 250 } : null,
        playerX: Number(livingStonePlayer && livingStonePlayer.x),
        playerY: Number(livingStonePlayer && livingStonePlayer.y),
        bossX: Number(livingStoneBoss && livingStoneBoss.x),
        bossY: Number(livingStoneBoss && livingStoneBoss.y),
        superScene: superSceneInfo
    };
};

window.MBLivingStoneGERAssistQTEClick = function () {
    if (!livingStoneActive || window.livingStoneSuperActive === true ||
        livingStoneState !== "qte_punch" || !qteActive) return false;
    handleQTEClick(null);
    return true;
};

window.MBLivingStoneGERGetBaseAttacks = function () {
    return livingStoneActive && Array.isArray(livingStoneAttacks)
        ? livingStoneAttacks.slice() : [];
};

// ========== МОДИФИКАЦИИ ==========
function spawnLSModCapsule() {
    if (!livingStoneActive) return;
    if (livingStoneState !== "phase1" && livingStoneState !== "phase2") return;
    if (finalSceneActive) return;
    var mod = LS_MODS[Math.floor(Math.random() * LS_MODS.length)];
    var x = 60 + Math.random() * 280;
    lsModCapsules.push({
        id: ++lsModCapsuleSequence,
        x: x, y: -30,
        vy: 1.5 + Math.random() * 0.8,
        mod: mod,
        size: 18,
        rotation: 0,
        rotSpeed: 0.02,
        life: 600,
        wobble: Math.random() * Math.PI * 2
    });
    if (typeof playArenaSound === 'function') playArenaSound(600, 'sine', 0.2, 0.08);
}

function applyLSModToBoth(mod, gerPosition, capsuleX, capsuleY) {
    // Один подбор усиливает и сердце игрока, и активного GER.
    activateLSMod(mod);

    var gerApplied = false;
    if (typeof window.MBGERApplyLivingStoneMod === "function") {
        try { gerApplied = window.MBGERApplyLivingStoneMod(mod) === true; } catch (e) {}
    }

    spawnLivingStoneParticles(capsuleX, capsuleY, 20, mod.color, 5);
    if (gerApplied) {
        var gerX = gerPosition && Number.isFinite(Number(gerPosition.x))
            ? Number(gerPosition.x) : capsuleX;
        var gerY = gerPosition && Number.isFinite(Number(gerPosition.y))
            ? Number(gerPosition.y) : capsuleY;
        spawnLivingStoneText(gerX, gerY - 30,
            "GER · " + mod.icon + " " + mod.name, mod.color, 85);
    }
}

function updateLSModCapsules() {
    var gerPosition = null;
    if (typeof window.MBGetGoldExperienceRequiemPosition === "function") {
        try { gerPosition = window.MBGetGoldExperienceRequiemPosition(); } catch (e) {}
    }
    for (var i = lsModCapsules.length - 1; i >= 0; i--) {
        var c = lsModCapsules[i];
        c.y += c.vy;
        c.rotation += c.rotSpeed;
        c.wobble += 0.1;
        c.life--;

        var dx = c.x - livingStonePlayer.x;
        var dy = c.y - livingStonePlayer.y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < c.size + 12) {
            applyLSModToBoth(c.mod, gerPosition, c.x, c.y);
            lsModCapsules.splice(i, 1);
            continue;
        }

        // Подбор GER выдаёт ту же модификацию и игроку. Неважно, кто коснулся капсулы первым.
        if (gerPosition) {
            var gerDist = Math.hypot(c.x - Number(gerPosition.x), c.y - Number(gerPosition.y));
            if (gerDist < c.size + 12) {
                applyLSModToBoth(c.mod, gerPosition, c.x, c.y);
                lsModCapsules.splice(i, 1);
                continue;
            }
        }

        if (c.y > 520 || c.life <= 0) {
            lsModCapsules.splice(i, 1);
        }
    }

    lsModSpawnTimer++;
    if (lsModSpawnTimer >= lsModSpawnInterval) {
        lsModSpawnTimer = 0;
        spawnLSModCapsule();
    }
}

window.MBLivingStoneGetModCapsules = function () {
    if (!livingStoneActive || finalSceneActive ||
        (livingStoneState !== "phase1" && livingStoneState !== "phase2")) return [];
    return lsModCapsules.map(function (capsule) {
        return capsule ? {
            id: Number(capsule.id) || 0,
            x: Number(capsule.x) || 0,
            y: Number(capsule.y) || 0,
            size: Number(capsule.size) || 18,
            modId: Number(capsule.mod && capsule.mod.id) || 0
        } : null;
    }).filter(Boolean);
};

function spawnLSHealDrop() {
    if (!livingStoneActive || window.livingStoneSuperActive !== true || finalSceneActive) return;
    lsHealDrops.push({
        x: 34 + Math.random() * 332,
        y: -24,
        vy: 1.65 + Math.random() * 0.35,
        size: 13,
        wobble: Math.random() * Math.PI * 2,
        life: 360
    });
}

function updateLSHealDrops() {
    if (window.livingStoneSuperActive !== true || finalSceneActive) {
        lsHealDrops.length = 0;
        lsHealNextSpawnAt = 0;
        return;
    }
    var now = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (!lsHealNextSpawnAt) lsHealNextSpawnAt = now + LS_HEAL_SPAWN_INTERVAL_MS;
    if (now >= lsHealNextSpawnAt) {
        spawnLSHealDrop();
        lsHealNextSpawnAt = now + LS_HEAL_SPAWN_INTERVAL_MS;
    }

    for (var i = lsHealDrops.length - 1; i >= 0; i--) {
        var drop = lsHealDrops[i];
        drop.y += drop.vy;
        drop.wobble += 0.075;
        drop.life--;
        drop.x += Math.sin(drop.wobble) * 0.22;

        var dx = drop.x - livingStonePlayer.x;
        var dy = drop.y - livingStonePlayer.y;
        if (dx * dx + dy * dy < Math.pow(drop.size + 13, 2)) {
            var healAmount = 15;
            var healed = null;
            if (typeof window.MBLivingStoneSuperHealPlayer === "function") {
                healed = window.MBLivingStoneSuperHealPlayer(healAmount);
            }
            if (healed === null || typeof healed === "undefined") {
                var oldHp = livingStonePlayerHp;
                // Healing changes current HP only; reduced max HP merely caps the final value.
                livingStonePlayerHp = Math.min(livingStonePlayerMaxHp, livingStonePlayerHp + healAmount);
                healed = Math.max(0, livingStonePlayerHp - oldHp);
                var hpEl = document.getElementById("arenaHP");
                if (hpEl) hpEl.innerText = Math.ceil(livingStonePlayerHp);
            }
            if (healed > 0) {
                spawnLivingStoneParticles(drop.x, drop.y, 15, "#71ffc4", 4);
                spawnLivingStoneText(livingStonePlayer.x, livingStonePlayer.y - 34,
                    "+" + Math.ceil(healed) + " HP", "#83ffc5", 75);
                if (typeof playArenaSound === "function") {
                    playArenaSound(620, "sine", 0.13, 0.07);
                    setTimeout(function() { playArenaSound(880, "sine", 0.12, 0.045); }, 75);
                }
                lsHealDrops.splice(i, 1);
                continue;
            }
        }

        if (drop.y > 525 || drop.life <= 0) lsHealDrops.splice(i, 1);
    }
}

function drawLSHealDrop(c, drop, reduceEffects) {
    c.save();
    c.translate(drop.x, drop.y);
    c.rotate(Math.sin(drop.wobble) * 0.12);
    if (!reduceEffects) {
        var glow = c.createRadialGradient(0, 0, 2, 0, 0, 27);
        glow.addColorStop(0, "rgba(120,255,203,.55)");
        glow.addColorStop(0.55, "rgba(40,220,170,.20)");
        glow.addColorStop(1, "rgba(20,120,255,0)");
        c.fillStyle = glow;
        c.beginPath(); c.arc(0, 0, 27, 0, Math.PI * 2); c.fill();
    }
    var orb = c.createLinearGradient(-11, -12, 11, 12);
    orb.addColorStop(0, "#f2fff9");
    orb.addColorStop(0.45, "#70ffc1");
    orb.addColorStop(1, "#168eae");
    c.fillStyle = orb;
    c.strokeStyle = "#d8fff0";
    c.lineWidth = 1.8;
    c.beginPath(); c.arc(0, 0, drop.size, 0, Math.PI * 2); c.fill(); c.stroke();
    c.strokeStyle = "#064c57";
    c.lineWidth = 4;
    c.lineCap = "round";
    c.beginPath(); c.moveTo(-6, 0); c.lineTo(6, 0); c.moveTo(0, -6); c.lineTo(0, 6); c.stroke();
    c.strokeStyle = "rgba(255,255,255,.9)";
    c.lineWidth = 1.3;
    c.beginPath(); c.moveTo(-5, -8); c.lineTo(-2, -10); c.stroke();
    c.restore();
}

function activateLSMod(mod) {
    lsActiveMod = {
        type: mod.id,
        name: mod.name,
        icon: mod.icon,
        color: mod.color,
        timer: lsModDuration,
        duration: lsModDuration
    };
    spawnLivingStoneText(livingStonePlayer.x, livingStonePlayer.y - 40, mod.icon + " " + mod.name, mod.color, 100);
    if (typeof playArenaSound === 'function') {
        playArenaSound(800, 'sine', 0.15, 0.15);
        setTimeout(function() { playArenaSound(1000, 'sine', 0.15, 0.15); }, 100);
    }
}

function updateLSActiveMod() {
    if (!lsActiveMod) return;
    lsActiveMod.timer--;
    if (lsActiveMod.timer <= 0) {
        spawnLivingStoneText(livingStonePlayer.x, livingStonePlayer.y - 40, lsActiveMod.name + " ЗАКОНЧИЛСЯ", "#888888", 60);
        lsActiveMod = null;
    }
}

// ========== ПЕРВАЯ ВСТРЕЧА С ЖИВЫМ КАМНЕМ ==========
function updateLivingStoneOpeningIntro() {
    if (livingStoneState !== "opening_intro") return;
    livingStoneOpeningIntroFrame++;
    var frame = livingStoneOpeningIntroFrame;
    var rise = Math.max(0, Math.min(1, frame / 112));
    var riseEase = rise * rise * (3 - 2 * rise);

    // Камень поднимается из-под земли, а затем замирает перед игроком.
    livingStoneBoss.x = 200 + Math.sin(frame * 0.035) * (1 - riseEase) * 13;
    livingStoneBoss.y = 490 - riseEase * 382;
    livingStoneBoss.size = 10 + riseEase * 34;
    livingStoneBoss.rotation = Math.sin(frame * 0.045) * (1 - riseEase) * 0.24;
    livingStoneBoss.vx = 0;

    var heartProgress = Math.max(0, Math.min(1, (frame - 105) / 95));
    var heartEase = heartProgress * heartProgress * (3 - 2 * heartProgress);
    livingStonePlayer.x = 200 + Math.sin(frame * 0.025) * 3;
    livingStonePlayer.y = 535 - heartEase * 135;

    if (frame === 108 && typeof playArenaSound === "function") {
        playArenaSound(48, "sawtooth", 1.2, 0.18);
    }
    if (frame === 190 && typeof playArenaSound === "function") {
        playArenaSound(76, "square", 0.65, 0.14);
    }
    if (frame >= LIVING_STONE_OPENING_INTRO_FRAMES) finishLivingStoneOpeningIntro();
}

function finishLivingStoneOpeningIntro() {
    if (!livingStoneActive || livingStoneState !== "opening_intro") return;
    livingStoneState = "phase1";
    livingStoneOpeningIntroFrame = 0;
    livingStoneBoss = { x: 200, y: 108, size: 40, vx: 0.8, rotation: 0 };
    livingStonePlayer = { x: 200, y: 400 };
    livingStoneAttackTimer = 0;
    livingStoneShootTimer = 0;
    livingStoneTypeTimer = 400;
    spawnLivingStoneText(200, 225, "ЖИВОЙ КАМЕНЬ", "#dddddd", 105);
    spawnLivingStoneText(200, 260, "ПОПРОБУЙ МЕНЯ ПРОБИТЬ!", "#ffb08a", 105);
    if (typeof playArenaSound === "function") playArenaSound(92, "sawtooth", 0.45, 0.12);
}

window.MBGERTrainingTickLivingStone = function () {
    if (!window.__mbGERTrainingMode || !livingStoneActive) return;
    if (livingStoneState === "opening_intro") finishLivingStoneOpeningIntro();
    if (livingStoneState === "restore" || livingStoneState === "qte_intro" ||
        livingStoneState === "qte_cinematic" || livingStoneState === "qte_punch" ||
        livingStoneState === "qte_finish") {
        qteActive = false;
        qteCinematicActive = false;
        qteCinematicPhase = "done";
        livingStoneState = "phase2";
        livingStoneRestoring = false;
        livingStoneRestoreCount = 1;
        livingStoneBossHp = livingStoneBossMaxHp;
        livingStoneBoss = { x: 200, y: 108, size: 40, vx: 0.8, rotation: 0 };
        livingStoneAttackTimer = 0;
        livingStoneShootTimer = 0;
        livingStoneTypeTimer = 160;
        qteBullets = [];
        qtePunches = [];
    }
    // Skip the final black-hole/dialogue sequence in training. The swarm
    // detects the real zero-HP state and closes the sample after scoring.
    if (finalSceneActive) {
        finalSceneActive = false;
        finalScenePhase = "done";
        finalSceneTimer = 0;
        finalSceneEndTimer = 0;
        finalTexts = [];
        finalBlackHole = null;
        finalHeartVisible = false;
        livingStoneState = "victory";
    }
};
 
function drawLivingStoneOpeningIntro() {
    var frame = livingStoneOpeningIntroFrame;
    var floorY = 432;
    var rise = Math.max(0, Math.min(1, frame / 112));

    // Земля и расходящиеся трещины.
    var ground = ctx.createLinearGradient(0, floorY, 0, 500);
    ground.addColorStop(0, "#34251a");
    ground.addColorStop(1, "#090706");
    ctx.fillStyle = ground;
    ctx.fillRect(0, floorY, 400, 68);
    ctx.strokeStyle = "rgba(170,119,75," + (0.28 + rise * 0.48) + ")";
    ctx.lineWidth = 2;
    for (var i = 0; i < 7; i++) {
        var side = i % 2 === 0 ? -1 : 1;
        var spread = 12 + i * 8 + rise * 22;
        ctx.beginPath();
        ctx.moveTo(200 + side * 3, floorY + 2);
        ctx.lineTo(200 + side * spread, floorY + 9 + i * 3);
        ctx.lineTo(200 + side * (spread + 8), floorY + 18 + i * 4);
        ctx.stroke();
    }

    // Пыль над ареной.
    var dustCount = lsMobileMode ? 7 : 13;
    for (var d = 0; d < dustCount; d++) {
        var dx = (d * 37 + Math.sin(frame * 0.025 + d) * 13 + 400) % 400;
        var dy = (frame * (0.8 + (d % 3) * 0.22) + d * 41) % 430;
        ctx.globalAlpha = 0.18 + (d % 4) * 0.08;
        ctx.fillStyle = d % 3 === 0 ? "#d69b6b" : "#8b715b";
        ctx.fillRect(dx, dy, d % 3 === 0 ? 3 : 2, d % 3 === 0 ? 3 : 2);
    }
    ctx.globalAlpha = 1;

    // Подсветка из трещины и сам босс используют настоящую модель Камня.
    if (frame > 60 && !lsMobileMode) {
        var glow = ctx.createRadialGradient(200, floorY - 5, 2, 200, floorY - 5, 115 + rise * 35);
        glow.addColorStop(0, "rgba(255,107,42," + (0.22 + Math.sin(frame * 0.08) * 0.05) + ")");
        glow.addColorStop(1, "rgba(255,70,20,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(65, 300, 270, 160);
    }
    if (frame > 8) drawLivingStoneBoss();
    if (frame > 100) drawLivingStonePlayer();

    // Кинематографические полосы и реплики.
    ctx.fillStyle = "rgba(0,0,0,.62)";
    ctx.fillRect(0, 0, 400, 28);
    ctx.fillRect(0, 472, 400, 28);
    var line = frame < 95
        ? "ПРОСТРАНСТВО НАЧИНАЕТ ДРОЖАТЬСЯ..."
        : frame < 190
            ? "КАМЕНЬ ПРОСЫПАЕТСЯ."
            : frame < 285
                ? "ТЫ ВСЁ-ТАКИ ДОШЁЛ ДО МЕНЯ..."
                : "ПОПРОБУЙ МЕНЯ ПРОБИТЬ!";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 12px Arial,sans-serif";
    ctx.fillStyle = "#fff1e5";
    ctx.shadowColor = "#d45b32";
    ctx.shadowBlur = lsMobileMode ? 0 : 10;
    ctx.fillText(line, 200, 452);
    ctx.shadowBlur = 0;
    ctx.font = "bold 9px Arial,sans-serif";
    ctx.fillStyle = "rgba(255,225,205,.72)";
    ctx.fillText("НАЖМИ, ЧТОБЫ ПРОПУСТИТЬ", 200, 486);
    ctx.textAlign = "start";
    ctx.textBaseline = "alphabetic";
}

// ========== СЦЕНА ВОССТАНОВЛЕНИЯ ==========
function triggerRestoreScene() {
    if (window.__mbGERTrainingMode) {
        livingStoneState = "phase2";
        livingStoneRestoring = false;
        livingStoneRestoreCount = 1;
        livingStoneBossHp = livingStoneBossMaxHp;
        livingStoneBoss = { x: 200, y: 108, size: 40, vx: 0.8, rotation: 0 };
        livingStoneAttackTimer = 0;
        livingStoneShootTimer = 0;
        livingStoneTypeTimer = 160;
        return;
    }
    livingStoneState = "restore";
    livingStoneRestoring = true;
    livingStoneRestoreCount = 1;
    spawnLivingStoneText(200, 100, "ХА-ХА-ХА!", "#ffffff", 120);
    spawnLivingStoneText(200, 140, "ТЫ ДУМАЛ Я УМРУ?", "#888888", 120);
    var healInterval = setInterval(function() {
        if (!livingStoneActive) { clearInterval(healInterval); return; }
        livingStoneBossHp = Math.min(livingStoneBossMaxHp, livingStoneBossHp + livingStoneBossMaxHp * 0.06);
        spawnLivingStoneParticles(livingStoneBoss.x + (Math.random() - 0.5) * 40, livingStoneBoss.y + (Math.random() - 0.5) * 40, 3, "#a08060", 3);
        if (livingStoneBossHp >= livingStoneBossMaxHp) { clearInterval(healInterval); livingStoneBossHp = livingStoneBossMaxHp; }
    }, Math.floor(40 / lsSpeedMult));
    if (typeof playArenaSound === 'function') {
        playArenaSound(80, 'sawtooth', 2.0, 0.25);
        setTimeout(function() { playArenaSound(100, 'sawtooth', 1.5, 0.2); }, 400);
        setTimeout(function() { playArenaSound(150, 'sawtooth', 1.2, 0.15); }, 800);
    }
    livingStoneShake = 25;
    setTimeout(function() { if (livingStoneActive) triggerMusicScene(); }, 3000);
}

// ========== СЦЕНА ВСТУПЛЕНИЯ ==========
function triggerMusicScene() {
    if (!livingStoneActive) return;
    if (window.__mbGERTrainingMode) { livingStoneState = "phase2"; livingStoneRestoring = false; return; }
    livingStoneState = "qte_intro";
    livingStoneBossHp = livingStoneBossMaxHp;
    livingStoneRestoring = false;
    livingStoneBoss.vx = 0;
    startQTEMusic();
    
    spawnCinematicText(200, 65, "STANDING HERE...", "#ffffff", 400, 28);
    for (var i = 0; i < 20; i++) {
        spawnLivingStoneParticles(
            200 + (Math.random() - 0.5) * 200,
            400 + (Math.random() - 0.5) * 60,
            1, "#ffffff", 2
        );
    }
    if (typeof playArenaSound === 'function') playArenaSound(400, 'sine', 0.6, 0.1);
    
    setTimeout(function() {
        if (!livingStoneActive) return;
        spawnCinematicText(200, 105, "I REALIZE...", "#ffdd00", 400, 26);
        livingStoneScreenFlash = 15; livingStoneScreenFlashColor = "#ffffff";
        if (typeof playArenaSound === 'function') playArenaSound(500, 'sine', 0.5, 0.12);
    }, 3000);
    
    setTimeout(function() {
        if (!livingStoneActive) return;
        spawnCinematicText(200, 145, "ТЫ НЕ СМОЖЕШЬ МЕНЯ ПРОБИТЬ", "#ff6644", 300, 22);
        spawnCinematicText(200, 180, "НИКОГДА!", "#ff2200", 300, 20);
        livingStoneScreenFlash = 10; livingStoneScreenFlashColor = "#ff0000";
        livingStoneShake = 12;
        if (typeof playArenaSound === 'function') playArenaSound(120, 'sawtooth', 0.5, 0.15);
        for (var i = 0; i < 15; i++) {
            spawnLivingStoneParticles(200 + (Math.random() - 0.5) * 100, 100, 1, "#ff3300", 3);
        }
    }, 6000);
    
    setTimeout(function() {
        if (!livingStoneActive) return;
        spawnCinematicText(200, 220, "ХА-ХА-ХА!", "#ff0000", 250, 26);
        spawnCinematicText(200, 255, "ТЫ ВСЁ РАВНО УМРЁШЬ!", "#ff4400", 250, 18);
        livingStoneShake = 18;
        livingStoneScreenFlash = 12; livingStoneScreenFlashColor = "#ff0000";
        if (typeof playArenaSound === 'function') {
            playArenaSound(100, 'sawtooth', 0.8, 0.2);
            setTimeout(function() { playArenaSound(150, 'square', 0.4, 0.15); }, 300);
        }
        for (var i = 0; i < 20; i++) {
            spawnLivingStoneParticles(200 + (Math.random() - 0.5) * 150, 100 + (Math.random() - 0.5) * 40, 1, "#ff6600", 4);
        }
    }, 8000);
    
    setTimeout(function() {
        if (!livingStoneActive) return;
        spawnCinematicText(200, 300, "ПОШЁЛ ПРОЧЬ!", "#ffffff", 200, 22);
        livingStoneScreenFlash = 20; livingStoneScreenFlashColor = "#ffffff";
        livingStoneShake = 25;
        if (typeof playArenaSound === 'function') {
            playArenaSound(80, 'sawtooth', 0.8, 0.3);
            setTimeout(function() { playArenaSound(140, 'sawtooth', 0.6, 0.25); }, 200);
        }
    }, 10000);
    
    setTimeout(function() { 
        if (livingStoneActive) triggerCinematic(); 
    }, 11000);
}

// ========== КИНЕМАТИК ==========
function triggerCinematic() {
    if (!livingStoneActive) return;
    if (window.__mbGERTrainingMode) {
        qteActive = false; qteCinematicActive = false; qteCinematicPhase = "done";
        livingStoneState = "phase2"; livingStoneRestoring = false; return;
    }
    livingStoneState = "qte_cinematic";
    qteCinematicActive = true;
    qteCinematicPhase = "grabbed";
    qteCinematicTimer = 0;
    spawnLivingStoneText(200, 200, "ТЫ СЛАБ!", "#888888", 120);
    qteBossArm = { startX: livingStoneBoss.x, startY: livingStoneBoss.y, endX: livingStonePlayer.x, endY: livingStonePlayer.y, progress: 0, duration: 1.2 };
    if (typeof playArenaSound === 'function') playArenaSound(120, 'sawtooth', 0.6, 0.3);
    setTimeout(function() {
        if (!livingStoneActive) return;
        qteCinematicPhase = "flying";
        qteCinematicShake = 30; livingStoneScreenFlash = 20; livingStoneScreenFlashColor = "#ff0000";
        if (typeof playArenaSound === 'function') { playArenaSound(80, 'square', 0.5, 0.4); setTimeout(function() { playArenaSound(40, 'sawtooth', 1.0, 0.3); }, 200); }
        spawnLivingStoneParticles(livingStonePlayer.x, livingStonePlayer.y, 30, "#ffffff", 8);
        qtePlayerVel = { x: 12, y: 8 };
        setTimeout(function() {
            if (!livingStoneActive) return;
            qteCinematicPhase = "angry";
            qteCinematicShake = 25;
            livingStonePlayer.x = 350; livingStonePlayer.y = 450; qtePlayerVel = { x: 0, y: 0 };
            spawnLivingStoneParticles(350, 450, 25, "#ff3333", 6);
            livingStoneScreenFlash = 15; livingStoneScreenFlashColor = "#ff0000";
            if (typeof playArenaSound === 'function') playArenaSound(60, 'sawtooth', 0.8, 0.3);
            qtePlayerAngry = true;
            setTimeout(function() {
                if (!livingStoneActive) return;
                qteCinematicPhase = "running_slow";
                spawnLivingStoneText(300, 400, "ХВАТИТ!", "#ff2222", 120);
                spawnLivingStoneText(300, 440, "Я ТЕБЯ РАЗОБЬЮ!", "#ff4444", 120);
                if (typeof playArenaSound === 'function') playArenaSound(100, 'square', 0.5, 0.25);
                setTimeout(function() {
                    if (!livingStoneActive) return;
                    qteCinematicPhase = "running_fast";
                    if (typeof playArenaSound === 'function') {
                        playArenaSound(200, 'square', 0.4, 0.3);
                        setTimeout(function() { playArenaSound(300, 'square', 0.3, 0.25); }, 100);
                    }
                    setTimeout(function() {
                        if (!livingStoneActive) return;
                        qteCinematicPhase = "punch";
                        spawnMegaImpact(livingStoneBoss.x, livingStoneBoss.y);
                        qtePunchImpact = { x: livingStoneBoss.x, y: livingStoneBoss.y, life: 40, maxLife: 40, size: 200 };
                        spawnLivingStoneParticles(livingStoneBoss.x, livingStoneBoss.y, 150, "#ffffff", 20);
                        spawnLivingStoneParticles(livingStoneBoss.x, livingStoneBoss.y, 80, "#ffdd00", 15);
                        spawnLivingStoneParticles(livingStoneBoss.x, livingStoneBoss.y, 60, "#ff4400", 12);
                        if (typeof playArenaSound === 'function') {
                            playArenaSound(40, 'sawtooth', 1.5, 0.5);
                            setTimeout(function() { playArenaSound(60, 'square', 0.8, 0.4); }, 200);
                            setTimeout(function() { playArenaSound(100, 'sawtooth', 1.0, 0.3); }, 400);
                        }
                        spawnLivingStoneText(200, 200, "ТЫ!", "#ffffff", 150);
                        spawnLivingStoneText(200, 240, "...ХВАТИТ!", "#ffdd00", 150);
                        setTimeout(function() {
                            if (!livingStoneActive) return;
                            qteCinematicActive = false;
                            qteCinematicPhase = "done";
                            triggerQTEStart();
                        }, 1200);
                    }, 1500);
                }, 1500);
            }, 1500);
        }, 1500);
    }, 1200);
}

// ========== QTE ==========
function triggerQTEStart() {
    if (!livingStoneActive) return;
    livingStoneState = "qte_punch";
    qteActive = true; qteClicks = 0; qteBossDamageLevel = 0; qteBossShake = 0;
    livingStoneShake = 20; livingStoneScreenFlash = 12; livingStoneScreenFlashColor = "#ffffff";
    if (typeof playArenaSound === 'function') playArenaSound(60, 'square', 0.3, 0.3);
    spawnLivingStoneText(200, 200, "100 УДАРОВ!", "#ffdd00", 180);
    spawnQTEBarrage();
    qteBarrageInterval = setInterval(function() {
        if (!qteActive || !livingStoneActive) { clearInterval(qteBarrageInterval); qteBarrageInterval = null; return; }
        spawnQTEBarrage();
    }, 400);
    qteEndTimer = setTimeout(function() {
        if (qteBarrageInterval) { clearInterval(qteBarrageInterval); qteBarrageInterval = null; }
        if (!livingStoneActive) return;
        if (qteClicks < qteClickTarget) {
            qteActive = false; livingStoneState = "qte_finish";
            spawnLivingStoneText(200, 250, "СЛИШКОМ МЕДЛЕННО!", "#ff0000", 180);
            livingStoneScreenFlash = 40; livingStoneScreenFlashColor = "#ff0000";
            if (typeof playArenaSound === 'function') playArenaSound(40, 'sawtooth', 2.0, 0.4);
            setTimeout(function() { livingStoneDefeat(); }, 1500);
            return;
        }
        triggerQTEFinish();
    }, 30000);
}

function spawnQTEBarrage() {
    var sides = ["left", "right", "top", "bottom"];
    var barrageCount = lsMobileMode ? 3 : 6;
    for (var i = 0; i < barrageCount; i++) {
        var side = sides[Math.floor(Math.random() * sides.length)];
        var startX, startY;
        if (side === "left") { startX = -20 - Math.random() * 30; startY = 50 + Math.random() * 400; }
        else if (side === "right") { startX = 420 + Math.random() * 30; startY = 50 + Math.random() * 400; }
        else if (side === "top") { startX = 50 + Math.random() * 300; startY = -20 - Math.random() * 30; }
        else { startX = 50 + Math.random() * 300; startY = 520 + Math.random() * 30; }
        var dx = livingStoneBoss.x - startX, dy = livingStoneBoss.y - startY;
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        var speed = 12 + Math.random() * 8;
        qteBullets.push({
            x: startX, y: startY, vx: (dx / len) * speed, vy: (dy / len) * speed,
            size: 4 + Math.random() * 4, life: 60,
            color: Math.random() > 0.5 ? "#ffdd00" : "#ffffff"
        });
    }
    var fromPlayer = lsMobileMode ? 1 : 3;
    for (var j = 0; j < fromPlayer; j++) {
        qteBullets.push({
            x: livingStonePlayer.x + (Math.random() - 0.5) * 30, y: livingStonePlayer.y,
            vx: (Math.random() - 0.5) * 3, vy: -15 - Math.random() * 5,
            size: 5 + Math.random() * 4, life: 60, color: "#ffffff"
        });
    }
    livingStoneShake = Math.max(livingStoneShake, 8);
}

function updateQTEBullets() {
    // ★ ФИКС: гароу-стоп ★
    var stopAll = lsIsTimeStopped();
    if (stopAll) return;

    for (var i = qteBullets.length - 1; i >= 0; i--) {
        var b = qteBullets[i];
        b.x += b.vx; b.y += b.vy; b.life--;
        var dx = b.x - livingStoneBoss.x, dy = b.y - livingStoneBoss.y;
        if (Math.sqrt(dx * dx + dy * dy) < livingStoneBoss.size) {
            spawnLivingStoneParticles(b.x, b.y, 5, b.color, 5);
            qteBullets.splice(i, 1);
            continue;
        }
        if (b.life <= 0 || b.x < -100 || b.x > 500 || b.y < -100 || b.y > 600) qteBullets.splice(i, 1);
    }
}

function handleQTEClick(ev) {
    if (livingStoneState === "opening_intro") {
        if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
        finishLivingStoneOpeningIntro();
        return;
    }
    if (livingStoneState !== "qte_punch" || !qteActive) return;
    qteClicks++;
    qteBossDamageLevel = Math.min(1, qteClicks / qteClickTarget);
    qteBossShake = 6;
    qtePunches.push({
        x: livingStoneBoss.x + (Math.random() - 0.5) * 80,
        y: livingStoneBoss.y + (Math.random() - 0.5) * 80,
        life: 12, maxLife: 12, size: 20 + Math.random() * 25, angle: Math.random() * Math.PI * 2
    });
    var clickBullets = lsMobileMode ? 2 : 4;
    for (var i = 0; i < clickBullets; i++) {
        var angle = Math.random() * Math.PI * 2;
        var startDist = 100 + Math.random() * 50;
        var sx = livingStoneBoss.x + Math.cos(angle) * startDist;
        var sy = livingStoneBoss.y + Math.sin(angle) * startDist;
        var dx = livingStoneBoss.x - sx, dy = livingStoneBoss.y - sy;
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        qteBullets.push({
            x: sx, y: sy, vx: (dx / len) * 15, vy: (dy / len) * 15,
            size: 4 + Math.random() * 3, life: 60,
            color: Math.random() > 0.5 ? "#ffdd00" : "#ffffff"
        });
    }
    livingStoneShake = Math.max(livingStoneShake, 6);
    if (typeof playArenaSound === 'function') playArenaSound(200 + Math.random() * 300, 'square', 0.08, 0.12);
    if (qteClicks >= qteClickTarget) {
        if (qteEndTimer) { clearTimeout(qteEndTimer); qteEndTimer = null; }
        if (qteBarrageInterval) { clearInterval(qteBarrageInterval); qteBarrageInterval = null; }
        triggerQTEFinish();
    }
}

function triggerQTEFinish() {
    if (!qteActive) return;
    qteActive = false;
    livingStoneState = "qte_finish";
    setTimeout(function() {
        if (!livingStoneActive) return;
        var angle = Math.atan2(livingStonePlayer.y - livingStoneBoss.y, livingStonePlayer.x - livingStoneBoss.x);
        var power = 25;
        for (var i = 0; i < 8; i++) {
            (function(idx) {
                setTimeout(function() {
                    var t = idx / 8;
                    livingStonePlayer.x += Math.cos(angle) * power * (1 - t);
                    livingStonePlayer.y += Math.sin(angle) * power * (1 - t);
                    livingStonePlayer.x = Math.max(16, Math.min(384, livingStonePlayer.x));
                    livingStonePlayer.y = Math.max(80, Math.min(484, livingStonePlayer.y));
                    spawnLivingStoneParticles(livingStonePlayer.x, livingStonePlayer.y, 5, "#ff3333", 4);
                }, idx * 50);
            })(i);
        }
        livingStoneShake = 40; livingStoneScreenFlash = 30; livingStoneScreenFlashColor = "#ff0000";
        applyLivingStonePlayerDamage(15);
        var scriptedHitHpEl = document.getElementById("arenaHP");
        if (scriptedHitHpEl) scriptedHitHpEl.innerText = Math.ceil(livingStonePlayerHp);
        if (livingStonePlayerHp <= 0) {
            livingStoneDefeat();
            return;
        }
        if (typeof playArenaSound === 'function') playArenaSound(40, 'sawtooth', 1.5, 0.4);
        spawnLivingStoneText(200, 250, "БЕСПОЛЕЗНО!", "#888888", 120);
        spawnLivingStoneText(200, 290, "ТЫ НИЧЕГО МНЕ НЕ СДЕЛАЕШЬ!", "#666666", 120);
        setTimeout(function() { if (livingStoneActive) triggerPhase2(); }, 2500);
    }, 500);
}

function triggerPhase2() {
    livingStoneState = "phase2";
    livingStoneRestoring = false;
    qtePunches = []; qteBullets = []; livingStoneAttacks = [];
    livingStoneBossMaxHp = Math.floor(livingStoneBossMaxHp / 2);
    livingStoneBossHp = livingStoneBossMaxHp;
    livingStoneBoss.vx = 1.5;
    livingStoneAttackType = 10;
    livingStoneAttackTimer = 0;
    livingStoneTypeTimer = 200;
    livingStoneInvulnTimer = 60;
    qteBossDamageLevel = 0;
    activeGravityWell = false;
    livingStoneScreenFlash = 20; livingStoneScreenFlashColor = "#ff4400"; livingStoneShake = 25;
    spawnLivingStoneText(200, 220, "ФАЗА 2", "#ff4400", 120);
    spawnLivingStoneText(200, 260, "ТЕПЕРЬ Я ЗЛОЙ!", "#ff6600", 120);
    if (typeof playArenaSound === 'function') {
        playArenaSound(80, 'sawtooth', 1.5, 0.3);
        setTimeout(function() { playArenaSound(120, 'sawtooth', 1.0, 0.25); }, 300);
    }
}

// ========== ПОБЕДА / ПОРАЖЕНИЕ ==========
function livingStoneVictory() {
    if (typeof window !== "undefined" && window.livingStoneSuperActive &&
        typeof window.MBLivingStoneSuperNativeVictory === "function") {
        window.MBLivingStoneSuperNativeVictory();
        return;
    }
    if (typeof window!=="undefined" && window.__mbBossTestMode && window.__mbBossTestMode.kind==="unique" && Number(window.__mbBossTestMode.bossWave)===200) {
        livingStoneState="victory";
        spawnLivingStoneText(200,200,"ТЕСТ: ПОБЕДА","#aaffbf",90);
        setTimeout(function(){
            // MBBossTestFinish first drains the teacher's final samples and then
            // stops this boss itself. Stopping here would invalidate getBossContext()
            // before the imitation hand-off can report its final observations.
            if(typeof window.MBBossTestFinish==="function")window.MBBossTestFinish("win",true);
            else if(livingStoneActive)stopLivingStoneFight();
        },700);
        return;
    }
    livingStoneState = "victory";
    if (typeof window.MBUniqueBossFightFinish === "function") window.MBUniqueBossFightFinish("living_stone", "win");
    if (typeof defeatedBosses !== 'undefined' && Array.isArray(defeatedBosses)) {
        if (!defeatedBosses.includes(200)) {
            defeatedBosses.push(200);
            if (typeof saveAll === 'function') saveAll();
        }
    }
    if (typeof dropLivingStoneLoot === 'function') dropLivingStoneLoot();
    spawnLivingStoneText(200, 200, "КАМЕНЬ РАЗБИТ!", "#ffffff", 180);
    livingStoneScreenFlash = 40; livingStoneScreenFlashColor = "#ffffff";
    if (typeof playArenaSound === 'function') {
        setTimeout(function() { playArenaSound(400, 'sine', 1.0, 0.15); }, 100);
        setTimeout(function() { playArenaSound(500, 'sine', 1.0, 0.15); }, 400);
        setTimeout(function() { playArenaSound(700, 'sine', 1.5, 0.2); }, 700);
    }
    for (var i = 0; i < 60; i++) {
        spawnLivingStoneParticles(
            livingStoneBoss.x + (Math.random() - 0.5) * 80,
            livingStoneBoss.y + (Math.random() - 0.5) * 80,
            1, ["#8B7355", "#a08060", "#666666"][Math.floor(Math.random() * 3)], 8
        );
    }
    setTimeout(function() {
        if (livingStoneActive) startFinalScene();
    }, 2500);
}

function livingStoneDefeat() {
    if (typeof window !== "undefined" && window.livingStoneSuperActive &&
        typeof window.MBLivingStoneSuperNativeDefeat === "function") {
        window.MBLivingStoneSuperNativeDefeat();
        return;
    }
    if (typeof window!=="undefined" && window.__mbBossTestMode && window.__mbBossTestMode.kind==="unique" && Number(window.__mbBossTestMode.bossWave)===200) {
        stopLivingStoneFight();
        if(typeof window.MBBossTestFinish==="function")window.MBBossTestFinish("loss",true);
        return;
    }
    if (!window.__mbPucciCollapseForcedDeath && typeof window.MBTryMarkResurrection === "function") {
        var markRestoredHp = window.MBTryMarkResurrection(livingStonePlayerMaxHp);
        if (markRestoredHp > 0) {
            livingStonePlayerHp = markRestoredHp;
            livingStoneInvulnTimer = 90;
            var markHpEl = document.getElementById("arenaHP");
            if (markHpEl) markHpEl.innerText = Math.ceil(livingStonePlayerHp);
            spawnLivingStoneText(livingStonePlayer.x, livingStonePlayer.y - 28,
                "МАРК ВЕРНУЛ ТЕБЯ В БОЙ!", "#ffd966", 75);
            return;
        }
    }
    if (typeof window.MBPreserveGarouChargesForUniqueBossRetry === "function") {
        window.MBPreserveGarouChargesForUniqueBossRetry("stone");
    }
    livingStoneState = "defeat";
    if (typeof window.MBUniqueBossFightFinish === "function") window.MBUniqueBossFightFinish("living_stone", "death");
    spawnLivingStoneText(200, 250, "КАМЕНЬ НЕПОБЕДИМ", "#ff0000", 180);
    livingStoneScreenFlash = 40; livingStoneScreenFlashColor = "#ff0000";
    if (typeof playArenaSound === 'function') playArenaSound(40, 'sawtooth', 2.5, 0.3);
    setTimeout(function() {
        if (typeof playerHp !== 'undefined') playerHp = 0;
        var cleanupLivingStone = function() { stopLivingStoneFight(); };
        var deferred = typeof window.MBMarkBossDeathForCinematic === "function"
            && window.MBMarkBossDeathForCinematic(cleanupLivingStone);
        if (!deferred) cleanupLivingStone();
        if (typeof defeat === 'function') defeat();
    }, 2500);
}

// ========== ФИНАЛЬНАЯ СЦЕНА ==========
function startFinalScene() {
    finalSceneActive = true;
    finalScenePhase = "cracks";
    finalSceneTimer = 0;
    finalCracksLevel = 0;
    finalBlackHole = null;
    finalHeartVel = { x: 0, y: 0 };
    finalHeartVisible = true;
    finalLaughOffset = 0;
    finalDialogIndex = 0;
    finalTexts = [];
    finalTextTimer = 0;
    finalSceneEndTimer = 0;
    stopQTEMusic();
    livingStoneAttacks = [];
    livingStoneBullets = [];
    chainExplosionsQueue = [];
    lsModCapsules = [];
    lsActiveMod = null;
    finalTexts = [
        { text: "...не может быть...", time: 90 },
        { text: "я... я не могу проиграть!", time: 90 },
        { text: "ты... ты просто...", time: 90 },
        { text: "...ха-ха-ха!", time: 60 },
        { text: "знаешь что? ИДИ СЮДА!", time: 90 }
    ];
    spawnLivingStoneText(200, 380, finalTexts[0].text, "#ffffff", 150);
    finalDialogIndex = 1;
    if (typeof playArenaSound === 'function') playArenaSound(80, 'sawtooth', 1.5, 0.3);
}

function updateFinalScene() {
    finalSceneTimer++;
    if (finalScenePhase === "cracks") {
        finalCracksLevel = Math.min(1, finalCracksLevel + 0.01);
        qteBossShake = 3;
        if (finalDialogIndex < finalTexts.length) {
            finalTextTimer++;
            if (finalTextTimer >= finalTexts[finalDialogIndex].time) {
                finalTextTimer = 0;
                spawnLivingStoneText(200, 380, finalTexts[finalDialogIndex].text, "#ffffff", 150);
                if (typeof playArenaSound === 'function') playArenaSound(100 + finalDialogIndex * 30, 'square', 0.4, 0.15);
                finalDialogIndex++;
            }
        }
        if (finalSceneTimer > 480) {
            finalScenePhase = "blackhole_appear";
            finalSceneTimer = 0;
        }
    } else if (finalScenePhase === "blackhole_appear") {
        if (!finalBlackHole) {
            finalBlackHole = {
                x: 200,
                y: 250,
                radius: 5,
                maxRadius: 80,
                progress: 0
            };
            if (typeof playArenaSound === 'function') {
                playArenaSound(60, 'sawtooth', 1.5, 0.3);
                setTimeout(function() { playArenaSound(45, 'sawtooth', 1.2, 0.25); }, 300);
            }
        }
        finalBlackHole.progress = Math.min(1, finalSceneTimer / 90);
        finalBlackHole.radius = 5 + (finalBlackHole.maxRadius - 5) * finalBlackHole.progress;
        if (finalSceneTimer > 90) { finalScenePhase = "pull_heart"; finalSceneTimer = 0; }
    } else if (finalScenePhase === "pull_heart") {
        if (finalBlackHole) {
            finalBlackHole.radius = finalBlackHole.maxRadius + Math.sin(finalSceneTimer / 15) * 5;
            var dx = finalBlackHole.x - livingStonePlayer.x;
            var dy = finalBlackHole.y - livingStonePlayer.y;
            var dist = Math.sqrt(dx * dx + dy * dy);
            if (dist > 5) {
                var pullStrength = 2.5 + finalSceneTimer * 0.04;
                livingStonePlayer.x += (dx / dist) * pullStrength;
                livingStonePlayer.y += (dy / dist) * pullStrength;
            }
            if (dist < 10 || finalSceneTimer > 240) {
                finalHeartVisible = false;
                finalScenePhase = "heart_gone";
                finalSceneTimer = 0;
                spawnLivingStoneParticles(finalBlackHole.x, finalBlackHole.y, 40, "#ffffff", 6);
                spawnLivingStoneParticles(finalBlackHole.x, finalBlackHole.y, 30, "#ff3333", 5);
                if (typeof playArenaSound === 'function') {
                    playArenaSound(200, 'square', 0.5, 0.4);
                    setTimeout(function() { playArenaSound(100, 'sawtooth', 1.5, 0.3); }, 200);
                }
            }
        }
    } else if (finalScenePhase === "heart_gone") {
        if (finalBlackHole) {
            finalBlackHole.radius *= 0.95;
            finalBlackHole.x += (200 - finalBlackHole.x) * 0.02;
            finalBlackHole.y += (250 - finalBlackHole.y) * 0.02;
            if (finalBlackHole.radius < 2 || finalSceneTimer > 120) {
                finalBlackHole = null;
                finalScenePhase = "laugh";
                finalSceneTimer = 0;
            }
        } else if (finalSceneTimer > 30) {
            finalScenePhase = "laugh";
            finalSceneTimer = 0;
        }
    } else if (finalScenePhase === "laugh") {
        finalLaughOffset = Math.sin(finalSceneTimer / 8) * 4;
        if (finalSceneTimer % 20 === 0 && finalSceneTimer < 180) {
            spawnLivingStoneText(
                200 + Math.random() * 60 - 30,
                200 + Math.random() * 20,
                ["ХА!", "ХА-ХА!", "ХА-ХА-ХА!"][Math.floor(Math.random() * 3)],
                "#ff2200", 60
            );
            if (typeof playArenaSound === 'function') playArenaSound(150 + Math.random() * 100, 'square', 0.15, 0.12);
        }
        if (finalSceneTimer > 240) { finalScenePhase = "done"; finalSceneTimer = 0; }
    } else if (finalScenePhase === "done") {
        finalSceneEndTimer++;
        if (finalSceneEndTimer > 60) {
            finalSceneActive = false;
            stopLivingStoneFight();
            if (typeof currentEnemy !== 'undefined' && currentEnemy) currentEnemy.hp = 0;
            if (typeof victory === 'function') victory();
        }
    }
}

// ========== ОБНОВЛЕНИЕ АТАК ==========
function updateLivingStoneAttacks() {
    if (window.__mbLS2RageFinaleActive === true) {
        livingStoneAttacks.length = 0;
        activeGravityWell = false;
        return;
    }
    if (lsIsZenoEraseActive()) {
        livingStoneAttacks.length = 0;
        activeGravityWell = false;
        return;
    }
    // В супер-зелёной фазе и во время побега Прайма старые атаки исчезают.
    if (typeof window !== "undefined" && window.livingStoneSuperActive &&
        (window.__mbLS2GreenPhase === "gravity" || window.__mbLS2GreenPhase === "green" || window.__mbLS2GreenPhase === "chase" || window.__mbLS2GreenPhase === "escape")) {
        livingStoneAttacks.length = 0;
        return;
    }
    // ★★★ ФИКС: гароу-стоп замораживает все атаки ★★★
    var stopAll = lsIsTimeStopped();

    for (var i = livingStoneAttacks.length - 1; i >= 0; i--) {
        var a = livingStoneAttacks[i];
        if (dioIsWindupActive() && typeof dioShouldFreezeEntity === 'function' && dioShouldFreezeEntity(a)) continue;

        // ★★★ ZA WARUDO: замораживаем атаки Камня, но не отражённые игроком снаряды ★★★
        if (stopAll && a.type !== "reflected") continue;

        if (a.type === "reflected") {
            a.x += a.vx;
            a.y += a.vy;
            a.life--;
            var dxB = a.x - livingStoneBoss.x;
            var dyB = a.y - livingStoneBoss.y;
            var distB = Math.sqrt(dxB * dxB + dyB * dyB);
            if (distB < livingStoneBoss.size + (a.size || a.radius || 10)) {
                var reflectDmg = a.reflectedDamage || a.damage || 5;
                damageLivingStone(reflectDmg);
                spawnLivingStoneParticles(a.x, a.y, 25, "#00aaff", 8);
                spawnLivingStoneParticles(a.x, a.y, 15, "#ffffff", 6);
                spawnLivingStoneText(livingStoneBoss.x, livingStoneBoss.y - 50, "-" + reflectDmg + " ОТРАЖЕНО!", "#00aaff", 70);
                livingStoneShake = 18;
                if (typeof playArenaSound === 'function') {
                    playArenaSound(400, 'square', 0.2, 0.25);
                    setTimeout(function() { playArenaSound(200, 'sawtooth', 0.3, 0.2); }, 100);
                }
                livingStoneAttacks.splice(i, 1);
                continue;
            }
            if (a.life <= 0 || a.x < -100 || a.x > 500 || a.y < -100 || a.y > 600) {
                livingStoneAttacks.splice(i, 1);
            }
            continue;
        }

        if (a.type === "rock") {
            a.x += a.vx; a.y += a.vy; a.rotation += a.rotSpeed;
            if (a.y > 520 || a.y < -150 || a.x < -100 || a.x > 500) livingStoneAttacks.splice(i, 1);
        } else if (a.type === "stone_spike") {
            if (a.delay > 0) a.delay--;
            else { a.x += a.vx; a.y += a.vy; }
            a.life--;
            if (a.life <= 0 || a.x < -35 || a.x > 435 || a.y < -35 || a.y > 535) livingStoneAttacks.splice(i, 1);
        } else if (a.type === "ring") {
            a.radius += a.growth;
            if (a.radius > a.maxRadius) livingStoneAttacks.splice(i, 1);
        } else if (a.type === "orb") {
            a.x += a.vx; a.y += a.vy; a.life--;
            if (a.life <= 0 || a.y > 520 || a.y < -20 || a.x < -20 || a.x > 420) livingStoneAttacks.splice(i, 1);
        } else if (a.type === "homing") {
            var dx = livingStonePlayer.x - a.x, dy = livingStonePlayer.y - a.y;
            var len = Math.sqrt(dx * dx + dy * dy) || 1;
            a.vx += (dx / len) * 0.12 * lsSpeedMult;
            a.vy += (dy / len) * 0.12 * lsSpeedMult;
            var spd = Math.sqrt(a.vx * a.vx + a.vy * a.vy);
            var maxSpd = 2.8 * lsSpeedMult;
            if (spd > maxSpd) { a.vx = (a.vx / spd) * maxSpd; a.vy = (a.vy / spd) * maxSpd; }
            a.x += a.vx; a.y += a.vy; a.life--;
            if (a.life <= 0 || a.y > 520 || a.y < -20 || a.x < -20 || a.x > 420) livingStoneAttacks.splice(i, 1);
        } else if (a.type === "gravity_well") {
            a.life--;
            a.pulse += 0.15;
            a.radius = a.maxRadius * (0.9 + Math.sin(a.pulse) * 0.15);
            if (a.hitCooldown > 0) a.hitCooldown--;
            var dxP = a.x - livingStonePlayer.x;
            var dyP = a.y - livingStonePlayer.y;
            var distP = Math.sqrt(dxP * dxP + dyP * dyP);
            if (distP < 180 && distP > 25) {
                var pull = 0.05 * (1 - distP / 180);
                livingStonePlayer.x += (dxP / distP) * pull * 2;
                livingStonePlayer.y += (dyP / distP) * pull * 2;
            }
            if (a.life <= 0) { activeGravityWell = false; livingStoneAttacks.splice(i, 1); }
        } else if (a.type === "gravity_stone") {
            var dx = a.wellX - a.x, dy = a.wellY - a.y;
            var dist = Math.sqrt(dx * dx + dy * dy) || 1;
            if (a.pullSpeed < a.maxPullSpeed) a.pullSpeed += 0.15 * lsSpeedMult;
            if (a.pullSpeed > a.maxPullSpeed) a.pullSpeed = a.maxPullSpeed;
            a.vx += (dx / dist) * a.pullSpeed * 0.3;
            a.vy += (dy / dist) * a.pullSpeed * 0.3;
            var spd2 = Math.sqrt(a.vx * a.vx + a.vy * a.vy);
            if (spd2 > a.maxPullSpeed) { a.vx = (a.vx / spd2) * a.maxPullSpeed; a.vy = (a.vy / spd2) * a.maxPullSpeed; }
            a.x += a.vx; a.y += a.vy; a.rotation += a.rotSpeed; a.life--;
            if (dist < 30) { spawnLivingStoneParticles(a.x, a.y, 5, "#8B7355", 3); livingStoneAttacks.splice(i, 1); }
            else if (a.life <= 0) livingStoneAttacks.splice(i, 1);
        } else if (a.type === "falling_star") {
            a.trail.push({ x: a.x, y: a.y, life: 15 });
            if (a.trail.length > 8) a.trail.shift();
            a.x += a.vx; a.y += a.vy; a.rotation += a.rotSpeed; a.life--;
            if (a.life <= 0 || a.y > 520) {
                if (a.y > 520) createExplosion(a.x, 500, a.damage);
                livingStoneAttacks.splice(i, 1);
            }
        } else if (a.type === "surface_spike") {
            if (a.hitCooldown > 0) a.hitCooldown--;
            if (a.warningTimer > 0) a.warningTimer--;
            else if (a.height < a.maxHeight) a.height = Math.min(a.maxHeight, a.height + 2.8 * lsSpeedMult);
            else {
                a.stayTimer = (a.stayTimer || 0) + 1;
                if (a.stayTimer > 42) {
                    a.height = Math.max(0, a.height - 2.8 * lsSpeedMult);
                    if (a.height <= 0) livingStoneAttacks.splice(i, 1);
                }
            }
        } else if (a.type === "spike") {
            if (a.warningTimer > 0) a.warningTimer--;
            else {
                a.height += 4 * lsSpeedMult;
                if (a.height >= a.maxHeight) {
                    a.height = a.maxHeight;
                    a.stayTimer = (a.stayTimer || 0) + 1;
                    if (a.stayTimer > 30) { a.height -= 3 * lsSpeedMult; if (a.height <= 0) livingStoneAttacks.splice(i, 1); }
                }
            }
        } else if (a.type === "laser_warning") {
            a.timer--;
            if (a.timer <= 0) {
                livingStoneAttacks.splice(i, 1);
                livingStoneAttacks.push({ type: "laser", x: a.x, y: 0, width: a.width, timer: Math.floor(25 / lsSpeedMult), damage: a.damage, hit: false });
                livingStoneShake = 12;
            }
        } else if (a.type === "laser") {
            a.timer--;
            if (a.timer <= 0) livingStoneAttacks.splice(i, 1);
        }
    }
}

function checkLivingStoneCollisions() {
    if (window.__mbLS2RageFinaleActive === true) return;
    if (lsIsZenoEraseActive() || livingStoneInvulnTimer > 0) return;
    if (livingStoneState !== "phase1" && livingStoneState !== "phase2") return;
    if (finalSceneActive) return;
    // ★ ФИКС: гароу-стоп — не проверяем столкновения ★
    if (lsIsTimeStopped()) return;
    
    var px=livingStonePlayer.x,py=livingStonePlayer.y,ph=typeof window.MBGurrenGetHitboxRadius==="function"?window.MBGurrenGetHitboxRadius(6):6;
    function lsTouchesCircle(x,y,r){return typeof window.MBGurrenHitboxTouchesCircle==="function"?window.MBGurrenHitboxTouchesCircle(px,py,x,y,r,ph):Math.hypot(px-x,py-y)<r+ph;}
    function lsTouchesRing(x,y,r,t){return typeof window.MBGurrenHitboxTouchesRing==="function"?window.MBGurrenHitboxTouchesRing(px,py,x,y,r,t,ph):Math.abs(Math.hypot(px-x,py-y)-r)<t/2+ph;}
    function lsTouchesRect(x,y,w,h){return typeof window.MBGurrenHitboxTouchesRect==="function"?window.MBGurrenHitboxTouchesRect(px,py,x,y,w,h,ph):(px>=x-ph&&px<=x+w+ph&&py>=y-ph&&py<=y+h+ph);}
    var dioStoneCtx=(typeof getBossContext==="function")?getBossContext():null;
    var dioStoneStand=(typeof window.getDioStandPosition==="function")?window.getDioStandPosition(dioStoneCtx):null;
    var shieldActive = lsActiveMod && lsActiveMod.type === 4;
    var shieldX = px, shieldY = py - 22, shieldR = 16;

    for (var i = 0; i < livingStoneAttacks.length; i++) {
        var a = livingStoneAttacks[i];
        if (a.type === "reflected") continue;
        if ((a.type === "rock" || a.type === "stone_spike" || a.type === "homing" || a.type === "orb" ||
             a.type === "falling_star" || a.type === "gravity_stone") &&
            typeof window.MBImAuraTryDestroyAttack === "function" &&
            window.MBImAuraTryDestroyAttack(a, a.x, a.y, px, py)) {
            spawnLivingStoneParticles(a.x, a.y, 10, "#c77dff", 5);
            livingStoneAttacks.splice(i, 1);
            i--;
            continue;
        }
        var dioStandHit=!!(dioStoneStand&&typeof window.dioAttackTouchesStand==="function"&&window.dioAttackTouchesStand(dioStoneCtx,a));
        var hit = false;
        if (a.type === "rock" || a.type === "stone_spike" || a.type === "homing" || a.type === "orb" || a.type === "falling_star") {
            if (a.type !== "stone_spike" || (Number(a.delay) || 0) <= 0) {
                if (lsTouchesCircle(a.x,a.y,a.size)) hit = true;
            }
        } else if (a.type === "ring") {
            if (lsTouchesRing(a.x,a.y,a.radius,a.thickness)) hit = true;
        } else if (a.type === "surface_spike" && a.warningTimer <= 0 && a.height > 8 && a.hitCooldown <= 0) {
            var surfaceBossX = Number(livingStoneBoss.x) || 200;
            var surfaceBossY = Number(livingStoneBoss.y) || 110;
            var surfaceBossSize = Number(livingStoneBoss.size) || 44;
            var surfaceBaseRadius = surfaceBossSize * 0.82;
            var surfaceTipX = surfaceBossX + Math.cos(a.angle) * (surfaceBaseRadius + a.height);
            var surfaceTipY = surfaceBossY + Math.sin(a.angle) * (surfaceBaseRadius + a.height);
            if (lsTouchesCircle(surfaceTipX, surfaceTipY, 10)) hit = true;
        } else if (a.type === "spike" && a.warningTimer <= 0 && a.height > 10) {
            if (a.wallSide === "left") {
                if (lsTouchesRect(0,a.y-24,a.height,48)) hit = true;
            } else if (a.wallSide === "right") {
                if (lsTouchesRect(400-a.height,a.y-24,a.height,48)) hit = true;
            } else if (lsTouchesRect(a.x-30,500-a.height,60,a.height)) hit = true;
        } else if (a.type === "laser") {
            if (lsTouchesRect(a.x-a.width/2,0,a.width,500)) hit = true;
        } else if (a.type === "gravity_well") {
        } else if (a.type === "gravity_stone") {
            if (lsTouchesCircle(a.x,a.y,a.size)) hit = true;
        }

        if (typeof window !== "undefined" && window.livingStoneSuperActive &&
            window.__mbLS2GreenPhase === "green" &&
            typeof window.MBLivingStoneSuperShieldBlocks === "function" &&
            window.MBLivingStoneSuperShieldBlocks(a, px, py)) {
            if (typeof spawnLivingStoneParticles === "function") spawnLivingStoneParticles(a.x || px, a.y || py, 10, "#65ff99", 4);
            if (a.type !== "ring" && a.type !== "laser" && a.type !== "gravity_well") {
                livingStoneAttacks.splice(i, 1); i--;
            }
            if (typeof window.MBPlayLivingStoneSuperShieldSound === "function") window.MBPlayLivingStoneSuperShieldSound();
            continue;
        }

        if(dioStandHit){
            a.dioStandHitOnce=true;
            var hpBeforeStandHit = livingStonePlayerHp;
            var geStoneDamage=(typeof window.MBIsGoldExperienceNpcActive==="function"&&window.MBIsGoldExperienceNpcActive()&&typeof window.scaleStandBlockedDamage==="function")?window.scaleStandBlockedDamage(Number(a.damage)||5):Math.max(1,Math.floor((Number(a.damage)||5)*.4));
            damageLivingStonePlayer(geStoneDamage,a);
            if (livingStonePlayerHp < hpBeforeStandHit && typeof spawnLivingStoneText === "function") {
                spawnLivingStoneText(livingStonePlayer.x, livingStonePlayer.y - 25, "удар по стенду. меньше урона", "#ffffff", 60);
            }
            if(a.type!=="ring"&&a.type!=="laser"&&a.type!=="gravity_well"){spawnLivingStoneParticles(a.x||px,a.y||py,8,"#fff",5);livingStoneAttacks.splice(i,1);}
            return;
        }
        if (shieldActive && !hit) {
            var shieldDx = shieldX - (a.x || px);
            var shieldDy = shieldY - (a.y || py);
            var shieldDist = Math.sqrt(shieldDx * shieldDx + shieldDy * shieldDy);
            var aSize = a.size || a.radius || 15;
            if (shieldDist < shieldR + aSize) {
                if (Math.random() < 0.75) {
                    var toBossX = livingStoneBoss.x - (a.x || px);
                    var toBossY = livingStoneBoss.y - (a.y || py);
                    var toBossLen = Math.sqrt(toBossX * toBossX + toBossY * toBossY) || 1;
                    var baseSpeed = 6 * lsSpeedMult;

                    a.type = "reflected";
                    a.reflectedDamage = a.damage || 5;
                    a.vx = (toBossX / toBossLen) * baseSpeed;
                    a.vy = (toBossY / toBossLen) * baseSpeed;
                    a.spd = a.vx;
                    a.spdY = a.vy;
                    if (a.size) a.size = Math.max(6, a.size * 0.8);
                    if (a.radius) a.radius = Math.max(6, a.radius * 0.8);
                    a.life = 200;

                    spawnLivingStoneParticles(a.x || px, a.y || py, 20, "#00aaff", 6);
                    spawnLivingStoneParticles(a.x || px, a.y || py, 10, "#ffffff", 4);
                    if (typeof playArenaSound === 'function') {
                        playArenaSound(1200, 'square', 0.1, 0.15);
                        setTimeout(function() { playArenaSound(800, 'square', 0.15, 0.12); }, 80);
                    }
                    spawnLivingStoneText(shieldX, shieldY - 25, "ОТРАЖЕНО!", "#00aaff", 60);
                    continue;
                } else {
                    spawnLivingStoneText(shieldX, shieldY - 25, "ПРОБИТ!", "#ff3333", 60);
                }
            }
        }

        if (hit && typeof window.MBUsoppBounceAttack === "function" &&
            window.MBUsoppBounceAttack(a,
                Number.isFinite(Number(a.x)) ? Number(a.x) : px,
                Number.isFinite(Number(a.y)) ? Number(a.y) : py,
                px, py, ph,
                Math.max(3, Number(a.size) || Number(a.radius) || Number(a.width) / 2 || 8))) {
            continue;
        }
        if (hit) {
            if (a.type === "surface_spike") {
                a.hitCooldown = 42;
                damageLivingStonePlayer(a.damage || 12, a);
                var spikeHitX = (Number(livingStoneBoss.x) || 200) +
                    Math.cos(a.angle) * ((Number(livingStoneBoss.size) || 44) * 0.82 + a.height);
                var spikeHitY = (Number(livingStoneBoss.y) || 110) +
                    Math.sin(a.angle) * ((Number(livingStoneBoss.size) || 44) * 0.82 + a.height);
                spawnLivingStoneParticles(spikeHitX, spikeHitY, 7, "#c9a58a", 4);
                return;
            }
            if (a.type === "falling_star") {
                var starX = a.x, starY = a.y, starDmg = a.damage;
                damageLivingStonePlayer(a.damage || 5,a);
                livingStoneAttacks.splice(i, 1);
                triggerChainExplosion(starX, starY, starDmg);
                return;
            }
            damageLivingStonePlayer(a.damage || 5,a);
            if (a.type !== "ring" && a.type !== "laser" && a.type !== "gravity_well") {
                spawnLivingStoneParticles(a.x || px, a.y || py, 8, "#ffffff", 5);
                livingStoneAttacks.splice(i, 1);
            }
            return;
        }
    }
}

function triggerChainExplosion(x, y, damage) {
    chainExplosionsQueue.push({ x: x, y: y, delay: 0, damage: damage });
}

window.MBResetLivingStoneSuperMaxHpCut = function() {
    livingStoneSuperMaxHpCutHits = 0;
};

function applyLivingStonePlayerDamage(dmg) {
    var amount = Math.max(0, Number(dmg) || 0);
    if (amount <= 0) return 0;

    var previousHp = Math.max(0, Number(livingStonePlayerHp) || 0);
    if (window.livingStoneSuperActive === true) {
        // Ровно 1% исходного максимума за каждое отдельное попадание.
        // Размер урона и текущий HP на позицию среза никак не влияют.
        var baseMax = Math.max(0, Number(livingStonePlayerBaseMaxHp) || Number(livingStonePlayerMaxHp) || 0);
        livingStoneSuperMaxHpCutHits++;
        var fixedCut = baseMax * 0.01 * livingStoneSuperMaxHpCutHits;
        livingStonePlayerMaxHp = Math.max(0, Math.round((baseMax - fixedCut) * 100) / 100);
    }
    // Полный обычный урон вычитается отдельно от максимального HP.
    livingStonePlayerHp = Math.max(0, previousHp - amount);
    if (livingStonePlayerHp < previousHp && typeof window.MBSteelBallRegisterDamageTaken === "function") {
        try { window.MBSteelBallRegisterDamageTaken(); } catch (_e) {}
    }

    if (typeof window.MBLivingStoneSuperSyncPlayerVitals === "function") {
        try {
            window.MBLivingStoneSuperSyncPlayerVitals(
                livingStonePlayerHp, livingStonePlayerMaxHp, livingStonePlayerBaseMaxHp
            );
        } catch (e) {}
    }
    return amount;
}

function damageLivingStonePlayer(dmg, sourceAction, damageCategory) {
    if (typeof window.MBGurrenIsBurrowed === "function" && window.MBGurrenIsBurrowed()) return;
    if (typeof window!=="undefined" && window.__mbBossTestMode && typeof window.MBBossTestModifyIncomingDamage==="function") {
        dmg=window.MBBossTestModifyIncomingDamage(dmg, window.livingStoneSuperActive ? "stoneSuper" : "stone");
        if(dmg<=0)return;
    }
    if (typeof window.MBGurrenReduceIncomingDamage === "function") dmg = window.MBGurrenReduceIncomingDamage(dmg);
    if (livingStoneInvulnTimer > 0) return;
    if (typeof window.gojoTryNegateIncoming === "function" && window.gojoTryNegateIncoming(dmg, "stone")) return;
    
    // ★ Уже была проверка суперов, оставляем ★
    if (typeof _superState !== 'undefined') {
        if (_superState.usoppInvuln) return;
        if (_superState.dandyInvuln) return;
        if (_superState.garouInvulnTimer > 0) return;
        if (_superState.nikaActive) dmg = Math.floor(dmg * 0.6);
        if (_superState.kaidoDmgReduction) dmg = Math.floor(dmg * 0.7);
        if (_superState.garpHakiActive) dmg = Math.floor(dmg * 0.4);
        if (_superState.dandyShield && _superState.dandyShield.timer > 0) dmg = Math.floor(dmg * _superState.dandyShield.mult);
        if (_superState.dandyVulnerable && _superState.dandyVulnerable.timer > 0) dmg = Math.floor(dmg * _superState.dandyVulnerable.mult);
        if (_superState.markBuffActive && _superState.markDmgReduction > 1) dmg = Math.floor(dmg / _superState.markDmgReduction);
    }
    
    if (lsActiveMod && lsActiveMod.type === 3) dmg = Math.floor(dmg * 0.5);
    if (lsActiveMod && lsActiveMod.type === 5) dmg = Math.floor(dmg * 0.8);
    if (typeof window !== "undefined" && window.livingStoneSuperActive &&
        window.__mbLS2GreenPhase === "green" &&
        typeof window.MBLivingStoneSuperResetGreenBlocks === "function") {
        window.MBLivingStoneSuperResetGreenBlocks();
    }
    if (typeof window.MBWaystarTryProtect === "function" && window.MBWaystarTryProtect(dmg)) return;
    if (typeof window.MBKarsProcessIncomingDamage === "function") dmg = window.MBKarsProcessIncomingDamage(dmg);
    if (sourceAction && typeof window.MBGoldExperienceRedirectDamage === "function") {
        var geRedirectedDamage = window.MBGoldExperienceRedirectDamage(dmg, typeof getBossContext === "function" ? getBossContext() : null, sourceAction);
        if (geRedirectedDamage !== null) dmg = geRedirectedDamage;
    }
    if (typeof window.MBGERTryNullifyDamage === "function" &&
        window.MBGERTryNullifyDamage(dmg, sourceAction, damageCategory || "combat")) {
        livingStoneInvulnTimer = 50;
        return;
    }
    if (typeof window.MBGurrenBlockSourceAttack === "function" && window.MBGurrenBlockSourceAttack(sourceAction)) return;
    dmg = Math.max(0, Number(dmg) || 0);
    if (dmg <= 0) return;
    if (sourceAction && typeof window.MBAntiSpiralMarkAvoidanceZoneHit === "function") {
        window.MBAntiSpiralMarkAvoidanceZoneHit(sourceAction);
    }
    if (typeof window.MBJohnnyHorseSplitDamage === "function") {
        var horseSplit = window.MBJohnnyHorseSplitDamage(dmg);
        if (horseSplit && horseSplit.applied) dmg = horseSplit.playerDamage;
    }
    var takabaStoneHpBefore = Math.max(0, Number(livingStonePlayerHp) || 0);
    applyLivingStonePlayerDamage(dmg);
    var takabaStoneHpLost = Math.max(0, takabaStoneHpBefore - Math.max(0, Number(livingStonePlayerHp) || 0));
    if (takabaStoneHpLost > 0) livingStoneHeartDamageFlashUntil = Date.now() + 420;
    if (takabaStoneHpLost > 0 && typeof window.onTakabaDamageTaken === "function") {
        try { window.onTakabaDamageTaken(takabaStoneHpLost); } catch(e) {}
    }
    livingStoneInvulnTimer = 50;
    livingStoneShake = 12; livingStoneScreenFlash = 8; livingStoneScreenFlashColor = "#ff0000";
    var hpEl = document.getElementById("arenaHP");
    if (hpEl) hpEl.innerText = Math.max(0, Math.ceil(livingStonePlayerHp));
    spawnLivingStoneParticles(livingStonePlayer.x, livingStonePlayer.y, 15, "#ff3333", 4);
    if (typeof playArenaSound === 'function') playArenaSound(60, 'sawtooth', 0.5, 0.15);
    if (livingStonePlayerHp <= 0) livingStoneDefeat();
}

// ========== МУЗЫКА ==========
function startQTEMusic() {
    if (typeof stopAllMusic === 'function') stopAllMusic();
    if (typeof initAudio === 'function') { try { initAudio(); } catch(e) {} }
    if (typeof initArenaAudio === 'function') { try { initArenaAudio(); } catch(e) {} }
    if (qteMusic && qteMusicReady) {
        qteMusic.volume = 0.6;
        try { qteMusic.currentTime = qteMusicStartOffset; } catch(e) {}
        try { qteMusic.play().catch(function() {}); } catch(e) {}
        return;
    }
    if (qteMusicBlobUrl) { playQTEMusicFromUrl(qteMusicBlobUrl); return; }
    var tryLoadIndex = 0;
    function tryLoadNext() {
        if (tryLoadIndex >= qteMusicPaths.length) return;
        var path = qteMusicPaths[tryLoadIndex++];
        fetch(path).then(function(r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.blob(); })
            .then(function(blob) { qteMusicBlobUrl = URL.createObjectURL(blob); playQTEMusicFromUrl(qteMusicBlobUrl); })
            .catch(function() { tryLoadNext(); });
    }
    tryLoadNext();
}

function playQTEMusicFromUrl(url) {
    qteMusic = new Audio(url);
    if (typeof window.MBRegisterBackgroundMusic === "function") window.MBRegisterBackgroundMusic(qteMusic);
    qteMusic.volume = 0.6;
    var seek = function() { try { qteMusic.currentTime = qteMusicStartOffset; } catch(e) {} };
    qteMusic.addEventListener('loadedmetadata', seek);
    if (qteMusic.readyState >= 1) seek();
    qteMusic.addEventListener('timeupdate', function() {
        if (!qteMusic || !qteMusic.duration) return;
        if (qteMusic.currentTime >= qteMusic.duration - 0.5) {
            try { qteMusic.currentTime = qteMusicStartOffset; } catch(e) {}
        }
    });
    qteMusic.play().then(function() { qteMusicReady = true; }).catch(function() {
        qteMusicReady = false;
        var retry = function() { try { qteMusic.play().then(function() { qteMusicReady = true; }); } catch(e) {} document.removeEventListener("click", retry); document.removeEventListener("touchstart", retry); };
        document.addEventListener("click", retry);
        document.addEventListener("touchstart", retry);
    });
}

function stopQTEMusic() {
    if (qteMusic) {
        try { qteMusic.pause(); qteMusic.currentTime = 0; } catch(e) {}
        qteMusic = null;
    }
    qteMusicReady = false;
}

// ========== КИНЕМАТИК ОБНОВЛЕНИЕ ==========
function updateCinematic() {
    if (qteCinematicPhase === "grabbed") {
        if (qteBossArm) { qteBossArm.progress += 0.02; if (qteBossArm.progress > 1) qteBossArm.progress = 1; }
    } else if (qteCinematicPhase === "flying") {
        livingStonePlayer.x += qtePlayerVel.x;
        livingStonePlayer.y += qtePlayerVel.y;
        qtePlayerVel.x *= 0.92; qtePlayerVel.y *= 0.92;
        if (Math.abs(qtePlayerVel.x) + Math.abs(qtePlayerVel.y) > 1) {
            qtePlayerTrail.push({ x: livingStonePlayer.x, y: livingStonePlayer.y, life: 30, maxLife: 30 });
        }
        livingStonePlayer.x = Math.max(16, Math.min(384, livingStonePlayer.x));
        livingStonePlayer.y = Math.max(80, Math.min(484, livingStonePlayer.y));
    } else if (qteCinematicPhase === "angry") {
        qteCinematicTimer++;
        if (Math.random() < 0.4) spawnLivingStoneParticles(livingStonePlayer.x + (Math.random() - 0.5) * 30, livingStonePlayer.y + (Math.random() - 0.5) * 30, 1, "#ff2222", 3);
    } else if (qteCinematicPhase === "running_slow") {
        var tx = livingStoneBoss.x - 55, ty = livingStoneBoss.y + 40;
        var dx = tx - livingStonePlayer.x, dy = ty - livingStonePlayer.y;
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        if (len > 3) { livingStonePlayer.x += (dx / len) * 2.5; livingStonePlayer.y += (dy / len) * 2.5; }
        qtePlayerTrail.push({ x: livingStonePlayer.x, y: livingStonePlayer.y, life: 20, maxLife: 20 });
    } else if (qteCinematicPhase === "running_fast") {
        var tx2 = livingStoneBoss.x - 55, ty2 = livingStoneBoss.y + 40;
        var dx2 = tx2 - livingStonePlayer.x, dy2 = ty2 - livingStonePlayer.y;
        var len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2) || 1;
        if (len2 > 3) { livingStonePlayer.x += (dx2 / len2) * 7; livingStonePlayer.y += (dy2 / len2) * 7; }
        qtePlayerTrail.push({ x: livingStonePlayer.x, y: livingStonePlayer.y, life: 20, maxLife: 20 });
        spawnLivingStoneParticles(livingStonePlayer.x, livingStonePlayer.y, 1, "#ff4444", 2);
    } else if (qteCinematicPhase === "punch") {
        livingStonePlayer.x = livingStoneBoss.x - 55;
        livingStonePlayer.y = livingStoneBoss.y + 40;
    }
}

function updateMegaEffects() {
    for (var i = qteShockwaves.length - 1; i >= 0; i--) {
        var sw = qteShockwaves[i];
        sw.radius = sw.maxRadius * (1 - sw.life / sw.maxLife);
        sw.life--;
        if (sw.life <= 0) qteShockwaves.splice(i, 1);
    }
    for (var i = qteLightningBolts.length - 1; i >= 0; i--) { qteLightningBolts[i].life--; if (qteLightningBolts[i].life <= 0) qteLightningBolts.splice(i, 1); }
    for (var i = qteSlashMarks.length - 1; i >= 0; i--) { qteSlashMarks[i].life--; if (qteSlashMarks[i].life <= 0) qteSlashMarks.splice(i, 1); }
    for (var i = qteSparks.length - 1; i >= 0; i--) {
        var sp = qteSparks[i];
        sp.trail.push({ x: sp.x, y: sp.y, life: 10 });
        if (sp.trail.length > 5) sp.trail.shift();
        sp.x += sp.vx; sp.y += sp.vy; sp.vx *= 0.96; sp.vy *= 0.96; sp.life--;
        if (sp.life <= 0) qteSparks.splice(i, 1);
    }
    for (var i = qteFlashBursts.length - 1; i >= 0; i--) { qteFlashBursts[i].life--; if (qteFlashBursts[i].life <= 0) qteFlashBursts.splice(i, 1); }
    if (qteScreenDistort > 0) qteScreenDistort *= 0.9;
    if (qteScreenDistort < 0.5) qteScreenDistort = 0;
    if (qteBossShake > 0) qteBossShake *= 0.88;
    if (qteBossShake < 0.3) qteBossShake = 0;
}

// ============================================================
// ★★★ ГЛАВНЫЙ РЕНДЕР-ЛУП ★★★
// ============================================================
function livingStoneRenderLoop() {
    if (!livingStoneActive) return;
    var hybridLoopActive = livingStoneUsesHybridFPS &&
        typeof window.MBIsHybridSimulationStep === "function";
    var simulationStep = !hybridLoopActive || window.MBIsHybridSimulationStep();
  if (simulationStep && typeof window.MBJohnnyTuskShouldSkipSimulationFrame === "function" &&
      window.MBJohnnyTuskShouldSkipSimulationFrame()) simulationStep = false;
    var reduceBossEffects = !!(window.MBShouldReduceBossEffects && window.MBShouldReduceBossEffects());
    var suppressBossShake = !!(window.MBShouldSuppressBossShake && window.MBShouldSuppressBossShake());
    var rageFinaleActive = window.__mbLS2RageFinaleActive === true;
    if (typeof ctx === 'undefined' || !ctx || typeof canvas === 'undefined' || !canvas) return;
    if (simulationStep) {
    if (window.__mbLS2SkinStripActive === true) {
        if (typeof window.MBUpdateLivingStoneSuperSkinStrip === "function") {
            try { window.MBUpdateLivingStoneSuperSkinStrip(); }
            catch (skinStripUpdateError) { console.error("[LS PRIME SKIN STRIP] update error:", skinStripUpdateError); }
        }
    } else {
    if (typeof window !== "undefined" && window.livingStoneSuperActive &&
        typeof window.MBUpdateLivingStoneSuperPhase === "function") {
        try { window.MBUpdateLivingStoneSuperPhase(); }
        catch(e) { console.error("[LS PRIME RAGE] update error:", e); }
    }
    // The update above can start the rage finale on this very frame.
    // Refresh the flag before reduced-mode cleanup so the opening flash survives.
    rageFinaleActive = window.__mbLS2RageFinaleActive === true;
    if (reduceBossEffects) {
        lsMobileMode = true; lsPerfMult = 0.12;
        // Lightweight graphics may trim particles, but camera shake is only disabled
        // by the player's explicit accessibility preference.
        if (suppressBossShake) {
            livingStoneShake = 0;
            qteCinematicShake = 0;
            qteBossShake = 0;
            if (typeof _superState !== "undefined") _superState.screenShakeAmount = 0;
        }
        if (!rageFinaleActive) livingStoneScreenFlash = 0;
        qteScreenDistort = 0;
        if (typeof _superState !== "undefined") _superState.screenFlashWhite = 0;
        if (livingStoneParticles.length > 16) livingStoneParticles.splice(0, livingStoneParticles.length - 16);
        if (livingStoneBgParticles.length > 12) livingStoneBgParticles.splice(0, livingStoneBgParticles.length - 12);
        if (qteShockwaves.length > 4) qteShockwaves.splice(0, qteShockwaves.length - 4);
        if (qteLightningBolts.length > 0) qteLightningBolts.length = 0;
        if (qteFlashBursts.length > 0) qteFlashBursts.length = 0;
        if (qteSparks.length > 8) qteSparks.splice(0, qteSparks.length - 8);
    } else if (window.MBIsMediumGraphics && window.MBIsMediumGraphics()) {
        if (livingStoneParticles.length > 90) livingStoneParticles.splice(0, livingStoneParticles.length - 90);
        if (livingStoneBgParticles.length > 70) livingStoneBgParticles.splice(0, livingStoneBgParticles.length - 70);
        if (qteShockwaves.length > 24) qteShockwaves.splice(0, qteShockwaves.length - 24);
        if (qteSparks.length > 45) qteSparks.splice(0, qteSparks.length - 45);
    }

    if (typeof tickSupers === 'function') {
        try { tickSupers(1 / 60); } catch(e) { console.error("[LS] tickSupers error:", e); }
    }
    
    if (livingStoneState === "opening_intro") updateLivingStoneOpeningIntro();
    updateLivingStonePlayer();
    updateLivingStoneBoss();
    // Shared 3-lane runner is used by Living Stone Prime only.
    if (typeof window.MBUpdateLivingStoneChase === "function") {
        try { window.MBUpdateLivingStoneChase(performance.now()); }
        catch (e) { console.error("[LS PRIME CHASE] update error:", e); }
    }
    if (typeof window.MBUpdateWaystarCompanion === "function") {
        try { window.MBUpdateWaystarCompanion(); }
        catch (e) { console.error("[WAYSTAR COMPANION] update error:", e); }
    }
    if (qteCinematicActive) updateCinematic();
    updateMegaEffects();
    updateChainExplosions();
    if (finalSceneActive) updateFinalScene();
    
    if (!finalSceneActive && (livingStoneState === "phase1" || livingStoneState === "phase2")) {
        updateLSModCapsules();
    }
    if (window.livingStoneSuperActive === true && !finalSceneActive &&
        (livingStoneState === "phase1" || livingStoneState === "phase2")) {
        updateLSHealDrops();
    }
    updateLSActiveMod();

    if (!finalSceneActive && (livingStoneState === "phase1" || livingStoneState === "phase2")) {
        // ★ ФИКС: не стреляем при гароу-стопе ★
        var escapeStage = typeof window !== "undefined" ? window.__mbLS2EscapeStage : "";
        var escapeCanShoot = window.livingStoneSuperActive === true &&
            window.__mbLS2GreenPhase === "escape" &&
            (escapeStage === "stoneBarrier" || escapeStage === "blackHole");
        var stopShooting = window.__mbLS2RageFinaleActive === true || lsIsPlayerFrozen() ||
            (typeof window !== "undefined" && window.livingStoneSuperActive &&
             window.__mbLS2GreenPhase && window.__mbLS2GreenPhase !== "normal" && !escapeCanShoot);
        if (!stopShooting) {
            livingStoneShootTimer++;
            var shootRate = Math.max(2, Math.floor(6 / lsSpeedMult));
            var fixedWeaponRate = false;
            if (typeof window.firePlayerWeapon === 'function') {
                var eqData = window.getEquippedWeapon && window.getEquippedWeapon();
                if (eqData && eqData.shootRate) {
                    fixedWeaponRate = eqData.fixedShootRate === true;
                    shootRate = Math.max(1, Math.floor(Number(eqData.shootRate) || 12));
                    // Для Стального шара берём динамический темп: 0,25 с у любой версии Джонни.
                    if ((eqData.id === "steel_ball" || eqData.isSteelBall === true) &&
                        typeof window.MBGetSteelBallShootRate === "function") {
                        shootRate = window.MBGetSteelBallShootRate(eqData) || shootRate;
                    }
                    if (!fixedWeaponRate && eqData.legendaryPerk === "rageSpeed" && livingStonePlayerMaxHp > 0) {
                        var weaponHpRatio = Math.max(0, Math.min(1, livingStonePlayerHp / livingStonePlayerMaxHp));
                        shootRate = Math.max(2, Math.floor(shootRate / (1 + (1 - weaponHpRatio) * 0.25)));
                    }
                    if (eqData.isMelee === true) shootRate = Math.ceil(shootRate * 1.6);
                }
            }
            // Самонаведение удваивает темп стрельбы, сохраняя базовую скорострельность оружия.
            if (!fixedWeaponRate && lsActiveMod && lsActiveMod.type === 2) shootRate = Math.max(1, Math.floor(shootRate / 2));
            var pucciAttackRate = fixedWeaponRate ? 1 : ((typeof window.MBPucciGetAttackSpeedMultiplier === "function") ? window.MBPucciGetAttackSpeedMultiplier() : 1);
            shootRate = Math.max(1, Math.floor(shootRate / Math.max(1, pucciAttackRate)));
            if (livingStoneShootTimer >= shootRate) { livingStoneShootTimer = 0; livingStoneShoot(); }
        }
        
        // ★ ФИКС: таймеры атак не идут при гароу-стопе ★
        var escapeCinematic = window.livingStoneSuperActive === true &&
            (window.__mbLS2GreenPhase === "escape" || window.__mbLS2RageFinaleActive === true);
        if (!lsIsTimeStopped() && !escapeCinematic) {
            livingStoneAttackTimer++;
            var primeAfterChase = typeof window !== "undefined" &&
                window.livingStoneSuperActive === true && window.__mbLS2AfterChase === true;
            var attackRate = Math.floor(((livingStoneState === "phase2")
                ? (primeAfterChase ? 55 : 30) : 45) / lsSpeedMult);
            if (livingStoneAttackTimer >= attackRate) { livingStoneAttackTimer = 0; livingStoneSpawnAttack(); }
            livingStoneTypeTimer--;
            if (livingStoneTypeTimer <= 0) {
                if (livingStoneState === "phase2") {
                    var allowedP2 = [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
                    // Prime's five new post-chase patterns live in its own controller, not the regular boss pool.
                    if (primeAfterChase) allowedP2.push(13, 14, 15, 16, 17, 18);
                    livingStoneAttackType = allowedP2[Math.floor(Math.random() * allowedP2.length)];
                    livingStoneTypeTimer = Math.floor(((primeAfterChase ? 145 : 200) +
                        Math.random() * (primeAfterChase ? 115 : 200)) / lsSpeedMult);
                } else {
                    livingStoneAttackType = Math.floor(Math.random() * 10);
                    livingStoneTypeTimer = Math.floor((250 + Math.random() * 250) / lsSpeedMult);
                }
                var typeNames = ["КАМНЕПАД", "КОЛЬЦО", "ОБЛОМКИ", "ГОМИНГ", "ЛАЗЕР", "ВЕЕР", "ДОЖДЬ КАМНЕЙ", "СПИРАЛЬ", "ЧЁРНАЯ ДЫРА", "НЕБЕСНЫЙ ЛИВЕНЬ", "РАЗЛОМ", "СТЕНА", "МЕГА-ЛАЗЕР", "ПЕРЕКРЁСТНЫЙ РАЗЛОМ", "МЕТЕОРНЫЙ ДОЖДЬ", "РАЗЛОМНЫЕ ШИПЫ", "ДВА ОТКРЫТЫХ КОРИДОРА", "ДВОЙНОЙ ПРЕСС", "РАЗДРОБЛЕННАЯ ОХОТА"];
                spawnLivingStoneText(200, 60, typeNames[livingStoneAttackType], "#888888", 60);
            }
        }
    }
    
    updateLivingStoneBullets();
    updateLivingStoneAttacks();
    if (!finalSceneActive) checkLivingStoneCollisions();
    if (typeof window !== "undefined" && window.livingStoneSuperActive &&
        typeof window.MBUpdateLivingStoneSuperAttacks === "function") {
        try { window.MBUpdateLivingStoneSuperAttacks(); } catch(e) {}
    }
    updateQTEBullets();
    // Restore the persistent Golden Ball after scripted phases that clear projectile arrays.
    if (typeof window.MBUpdateSteelBallSkillUI === "function") {
        try { window.MBUpdateSteelBallSkillUI(); } catch (_e) {}
    }
    
    for (var i = qtePunches.length - 1; i >= 0; i--) { qtePunches[i].life--; if (qtePunches[i].life <= 0) qtePunches.splice(i, 1); }
    for (var i = livingStoneParticles.length - 1; i >= 0; i--) {
        var p = livingStoneParticles[i];
        p.x += p.vx; p.y += p.vy; p.vx *= 0.95; p.vy *= 0.95; p.life--;
        if (p.life <= 0) livingStoneParticles.splice(i, 1);
    }
    for (var i = livingStoneTexts.length - 1; i >= 0; i--) {
        var t = livingStoneTexts[i];
        t.y += t.vy; t.life--;
        if (t.life <= 0) livingStoneTexts.splice(i, 1);
    }
    for (var i = qteCinematicTexts.length - 1; i >= 0; i--) {
        var t = qteCinematicTexts[i];
        t.y += t.vy; t.life--;
        if (t.life <= 0) qteCinematicTexts.splice(i, 1);
    }
    for (var i = qtePlayerTrail.length - 1; i >= 0; i--) { qtePlayerTrail[i].life--; if (qtePlayerTrail[i].life <= 0) qtePlayerTrail.splice(i, 1); }
    for (var i = 0; i < livingStoneBgParticles.length; i++) {
        var bp = livingStoneBgParticles[i];
        bp.y += bp.speed * lsSpeedMult;
        if (bp.y > 500) { bp.y = 0; bp.x = Math.random() * 400; }
    }
    
    if (livingStoneInvulnTimer > 0) livingStoneInvulnTimer--;
    if (livingStoneBossFlash > 0) livingStoneBossFlash--;
    if (livingStoneScreenFlash > 0) livingStoneScreenFlash--;
    if (qteCinematicShake > 0) qteCinematicShake *= 0.9;
    if (qtePunchImpact) { qtePunchImpact.life--; if (qtePunchImpact.life <= 0) qtePunchImpact = null; }

    }
    }
    // Draw once per selected display frame, but keep every gameplay update at 60 Hz.
    if (hybridLoopActive && simulationStep &&
        typeof window.MBIsLastFixedStep === "function" && !window.MBIsLastFixedStep()) return;
    
    var shakeTotal = suppressBossShake ? 0 : (livingStoneShake + qteCinematicShake);
    var sx = 0, sy = 0;
    if (shakeTotal > 0.5) {
        sx = (Math.random() - 0.5) * shakeTotal;
        sy = (Math.random() - 0.5) * shakeTotal;
        if (livingStoneShake > 0) { livingStoneShake *= 0.88; if (livingStoneShake < 0.5) livingStoneShake = 0; }
    }
    
    ctx.save();
    ctx.translate(sx, sy);
    if (qteScreenDistort > 0.5) {
        ctx.translate((Math.random() - 0.5) * qteScreenDistort, (Math.random() - 0.5) * qteScreenDistort);
        ctx.scale(1 + qteScreenDistort / 600, 1 + qteScreenDistort / 600);
    }
    ctx.clearRect(-30, -30, 460, 560);
    
    var isQTE = (livingStoneState === "qte_intro" || livingStoneState === "qte_cinematic" || 
                 livingStoneState === "qte_punch" || livingStoneState === "qte_finish");
    if (isQTE || finalSceneActive) {
        var bgGrad = ctx.createLinearGradient(0, 0, 0, 500);
        bgGrad.addColorStop(0, "#1a0505");
        bgGrad.addColorStop(0.5, "#0f0202");
        bgGrad.addColorStop(1, "#000000");
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, 400, 500);
    } else if (window.livingStoneSuperActive === true) {
        drawLivingStoneSpaceBackground(ctx, performance.now(), reduceBossEffects);
    } else {
        var bgGrad = ctx.createLinearGradient(0, 0, 0, 500);
        bgGrad.addColorStop(0, "#2a1f15");
        bgGrad.addColorStop(0.5, "#1a1208");
        bgGrad.addColorStop(1, "#0a0805");
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, 400, 500);
    }

    if (!(window.livingStoneSuperActive === true && !isQTE && !finalSceneActive)) {
        for (var i = 0; i < livingStoneBgParticles.length; i++) {
            var bp = livingStoneBgParticles[i];
            ctx.globalAlpha = bp.alpha;
            ctx.fillStyle = bp.type === "rock" ? "#5a4030" : "#a08060";
            ctx.fillRect(bp.x, bp.y, bp.size * (bp.type === "rock" ? 2 : 1), bp.size * (bp.type === "rock" ? 2 : 1));
        }
        ctx.globalAlpha = 1;
    }

    if (livingStoneState === "opening_intro") {
        drawLivingStoneOpeningIntro();
        ctx.restore();
        if (!hybridLoopActive) livingStoneAnimFrame = requestAnimationFrame(livingStoneRenderLoop);
        return;
    }
    
    if (typeof window.MBDrawJohnnyHorseLowLayer === "function") {
        try { window.MBDrawJohnnyHorseLowLayer(ctx); } catch (e) {}
    }

    if ((!reduceBossEffects || rageFinaleActive) && livingStoneScreenFlash > 0) {
        ctx.globalAlpha = livingStoneScreenFlash / 30;
        ctx.fillStyle = livingStoneScreenFlashColor;
        ctx.fillRect(0, 0, 400, 500);
        ctx.globalAlpha = 1;
    }
    
    var borderColor = "#8B7355";
    if (livingStoneState === "phase2") borderColor = "#ff4400";
    if (isQTE) borderColor = "#ff0000";
    if (finalSceneActive) borderColor = "#ff0000";
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 3;
    ctx.shadowColor = borderColor;
    ctx.shadowBlur = 15;
    var tuskStoneBorderType = window.livingStoneSuperActive === true ? "stoneSuper" : "stone";
    if (typeof window.MBJohnnyTuskEscapeStrokeBorder === "function") {
        window.MBJohnnyTuskEscapeStrokeBorder(ctx, tuskStoneBorderType, 2, 2, 396, 496);
    } else {
        ctx.strokeRect(2, 2, 396, 496);
    }
    ctx.shadowBlur = 0;
    
    for (var i = 0; i < lsModCapsules.length; i++) {
        var c = lsModCapsules[i];
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(Math.sin(c.wobble) * 0.15);
        
        var glowGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, c.size * 2);
        glowGrad.addColorStop(0, c.mod.color + "cc");
        glowGrad.addColorStop(0.5, c.mod.color + "66");
        glowGrad.addColorStop(1, c.mod.color + "00");
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(0, 0, c.size * 2, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.shadowColor = c.mod.color;
        ctx.shadowBlur = 20;
        ctx.fillStyle = c.mod.color;
        ctx.beginPath();
        for (var k = 0; k < 6; k++) {
            var ang = (k / 6) * Math.PI * 2 - Math.PI / 2;
            var px = Math.cos(ang) * c.size;
            var py = Math.sin(ang) * c.size;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        
        ctx.fillStyle = "rgba(0,0,0,0.5)";
        ctx.beginPath();
        ctx.arc(0, 0, c.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold " + (c.size * 1.1) + "px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowBlur = 8;
        ctx.fillText(c.mod.icon, 0, 2);
        
        ctx.restore();
    }

    if (window.livingStoneSuperActive === true && !finalSceneActive &&
        (livingStoneState === "phase1" || livingStoneState === "phase2")) {
        for (var hi = 0; hi < lsHealDrops.length; hi++) {
            drawLSHealDrop(ctx, lsHealDrops[hi], reduceBossEffects);
        }
    }

    if (finalSceneActive && finalBlackHole && finalScenePhase !== "laugh" && finalScenePhase !== "done") {
        ctx.save();
        var bh = finalBlackHole;
        var g = ctx.createRadialGradient(bh.x, bh.y, 0, bh.x, bh.y, bh.radius * 2);
        g.addColorStop(0, "rgba(120, 0, 200, 0.7)");
        g.addColorStop(0.5, "rgba(60, 0, 100, 0.4)");
        g.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bh.x, bh.y, bh.radius * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(180, 100, 255, 0.6)";
        ctx.lineWidth = 3;
        ctx.shadowColor = "#aa44ff";
        ctx.shadowBlur = 25;
        for (var k = 0; k < 12; k++) {
            var ang = k / 12 * Math.PI * 2 + finalSceneTimer / 30;
            ctx.beginPath();
            ctx.moveTo(bh.x + Math.cos(ang) * bh.radius * 0.4, bh.y + Math.sin(ang) * bh.radius * 0.4);
            ctx.lineTo(bh.x + Math.cos(ang) * bh.radius * 1.3, bh.y + Math.sin(ang) * bh.radius * 1.3);
            ctx.stroke();
        }
        var core = ctx.createRadialGradient(bh.x, bh.y, 0, bh.x, bh.y, bh.radius);
        core.addColorStop(0, "#000000");
        core.addColorStop(0.7, "#1a0030");
        core.addColorStop(1, "#6600aa");
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(bh.x, bh.y, bh.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#cc66ff";
        ctx.lineWidth = 2;
        ctx.shadowColor = "#cc66ff";
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(bh.x, bh.y, bh.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }
    
    for (var i = 0; i < livingStoneAttacks.length; i++) {
        var a = livingStoneAttacks[i];

        if (a.type === "reflected") {
            ctx.save();
            var size = a.size || a.radius || 10;
            var rg = ctx.createRadialGradient(a.x, a.y, 1, a.x, a.y, size * 2.5);
            rg.addColorStop(0, "rgba(200, 240, 255, 0.9)");
            rg.addColorStop(0.4, "rgba(0, 170, 255, 0.7)");
            rg.addColorStop(1, "rgba(0, 100, 200, 0)");
            ctx.fillStyle = rg;
            ctx.beginPath();
            ctx.arc(a.x, a.y, size * 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowColor = "#00d4ff";
            ctx.shadowBlur = 25;
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(a.x, a.y, size * 0.7, 0, Math.PI * 2);
            ctx.fill();
            var rot = performance.now() / 100;
            ctx.strokeStyle = "#00d4ff";
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (var k = 0; k < 3; k++) {
                var an1 = rot + (k / 3) * Math.PI * 2;
                var an2 = an1 + Math.PI * 0.6;
                ctx.arc(a.x, a.y, size * 1.2, an1, an2);
            }
            ctx.stroke();
            ctx.restore();
            continue;
        }

        if (a.type === "rock") {
            ctx.save();
            ctx.translate(a.x, a.y);
            ctx.rotate(a.rotation);
            ctx.shadowColor = "#000000";
            ctx.shadowBlur = 8;
            ctx.fillStyle = "#8B7355";
            ctx.beginPath();
            ctx.moveTo(-a.size, -a.size * 0.5);
            ctx.lineTo(a.size * 0.7, -a.size);
            ctx.lineTo(a.size, a.size * 0.3);
            ctx.lineTo(0, a.size);
            ctx.lineTo(-a.size * 0.8, a.size * 0.5);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#5a4030";
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
        } else if (a.type === "stone_spike") {
            ctx.save();
            ctx.translate(a.x, a.y);
            ctx.rotate(a.rotation || 0);
            ctx.globalAlpha = Number(a.delay) > 0 ? 0.55 : 1;
            ctx.shadowColor = "#d1b28a";
            ctx.shadowBlur = reduceBossEffects ? 4 : 12;
            ctx.fillStyle = a.color || "#a88a68";
            ctx.beginPath();
            ctx.moveTo(0, -a.size * 1.55);
            ctx.lineTo(a.size * 0.62, -a.size * 0.05);
            ctx.lineTo(a.size * 0.38, a.size * 0.78);
            ctx.lineTo(-a.size * 0.38, a.size * 0.78);
            ctx.lineTo(-a.size * 0.62, -a.size * 0.05);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#5a4030";
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.strokeStyle = "rgba(255,235,205,.8)";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(0, -a.size * 1.35);
            ctx.lineTo(-a.size * 0.18, -a.size * 0.1);
            ctx.stroke();
            ctx.restore();
        } else if (a.type === "falling_star") {
            ctx.save();
            for (var k = 0; k < a.trail.length; k++) {
                var tr = a.trail[k];
                var ta = (1 - k / a.trail.length) * 0.7;
                ctx.globalAlpha = ta;
                ctx.fillStyle = a.color;
                ctx.shadowColor = a.color;
                ctx.shadowBlur = 15;
                ctx.beginPath();
                ctx.arc(tr.x, tr.y, a.size * (1 - k / a.trail.length) * 0.7, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
            ctx.translate(a.x, a.y);
            ctx.rotate(a.rotation);
            ctx.shadowColor = a.color;
            ctx.shadowBlur = 20;
            ctx.fillStyle = a.color;
            ctx.beginPath();
            for (var p = 0; p < 5; p++) {
                var an1 = (p / 5) * Math.PI * 2 - Math.PI / 2;
                var an2 = an1 + Math.PI / 5;
                var x1 = Math.cos(an1) * a.size, y1 = Math.sin(an1) * a.size;
                var x2 = Math.cos(an2) * a.size * 0.45, y2 = Math.sin(an2) * a.size * 0.45;
                if (p === 0) ctx.moveTo(x1, y1);
                else ctx.lineTo(x1, y1);
                ctx.lineTo(x2, y2);
            }
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.shadowBlur = 0;
            ctx.beginPath();
            ctx.arc(0, 0, a.size * 0.35, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        } else if (a.type === "ring") {
            ctx.save();
            ctx.strokeStyle = a.color || "#8B7355";
            ctx.lineWidth = a.thickness;
            ctx.globalAlpha = Math.max(0, 1 - a.radius / a.maxRadius);
            ctx.shadowColor = a.color || "#8B7355";
            ctx.shadowBlur = 15;
            ctx.beginPath();
            ctx.arc(a.x, a.y, a.radius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        } else if (a.type === "orb") {
            ctx.save();
            ctx.shadowColor = a.color || "#000000";
            ctx.shadowBlur = 12;
            ctx.fillStyle = a.color || "#a08060";
            ctx.beginPath();
            ctx.arc(a.x, a.y, a.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#5a4030";
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
        } else if (a.type === "homing") {
            ctx.save();
            ctx.shadowColor = "#ff4400";
            ctx.shadowBlur = 15;
            ctx.fillStyle = a.color || "#8B7355";
            ctx.beginPath();
            ctx.arc(a.x, a.y, a.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#ff6600";
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
        } else if (a.type === "gravity_well") {
            ctx.save();
            var ps = 1 + Math.sin(a.pulse) * 0.1;
            var r = a.radius * ps;
            var g = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, r * 2);
            g.addColorStop(0, "rgba(80, 20, 120, 0.9)");
            g.addColorStop(0.3, "rgba(150, 50, 200, 0.6)");
            g.addColorStop(0.6, "rgba(80, 20, 120, 0.3)");
            g.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(a.x, a.y, r * 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowColor = "#aa44ff";
            ctx.shadowBlur = 25;
            for (var k = 0; k < 6; k++) {
                var an = a.pulse * 0.5 + (k / 6) * Math.PI * 2;
                ctx.strokeStyle = "rgba(180, 100, 255, " + (0.4 + Math.sin(a.pulse * 2 + k) * 0.3) + ")";
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(a.x + Math.cos(an) * r * 0.4, a.y + Math.sin(an) * r * 0.4);
                ctx.lineTo(a.x + Math.cos(an) * r * 1.3, a.y + Math.sin(an) * r * 1.3);
                ctx.stroke();
            }
            var cg = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, r * 0.6);
            cg.addColorStop(0, "#000000");
            cg.addColorStop(0.5, "#1a0030");
            cg.addColorStop(1, "#6600aa");
            ctx.fillStyle = cg;
            ctx.beginPath();
            ctx.arc(a.x, a.y, r * 0.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#cc66ff";
            ctx.lineWidth = 2;
            ctx.shadowColor = "#cc66ff";
            ctx.shadowBlur = 20;
            ctx.beginPath();
            ctx.arc(a.x, a.y, r * 0.6, 0, Math.PI * 2);
            ctx.stroke();
            for (var k = 0; k < 8; k++) {
                var an2 = -a.pulse * 0.8 + (k / 8) * Math.PI * 2;
                ctx.fillStyle = "#ffffff";
                ctx.shadowColor = "#aa44ff";
                ctx.shadowBlur = 15;
                ctx.beginPath();
                ctx.arc(a.x + Math.cos(an2) * r * 1.1, a.y + Math.sin(an2) * r * 1.1, 3 + Math.sin(a.pulse * 3 + k) * 1.5, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        } else if (a.type === "gravity_stone") {
            ctx.save();
            ctx.globalAlpha = 0.4;
            ctx.fillStyle = "#aa44ff";
            ctx.shadowColor = "#aa44ff";
            ctx.shadowBlur = 15;
            ctx.beginPath();
            ctx.arc(a.x - a.vx * 1.5, a.y - a.vy * 1.5, a.size * 0.7, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
            ctx.translate(a.x, a.y);
            ctx.rotate(a.rotation);
            ctx.shadowColor = "#000000";
            ctx.shadowBlur = 8;
            ctx.fillStyle = "#8B7355";
            ctx.beginPath();
            ctx.moveTo(-a.size, -a.size * 0.5);
            ctx.lineTo(a.size * 0.7, -a.size);
            ctx.lineTo(a.size, a.size * 0.3);
            ctx.lineTo(0, a.size);
            ctx.lineTo(-a.size * 0.8, a.size * 0.5);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#5a4030";
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.strokeStyle = "#cc66ff";
            ctx.lineWidth = 1.5;
            ctx.shadowColor = "#cc66ff";
            ctx.shadowBlur = 10;
            ctx.stroke();
            ctx.restore();
        } else if (a.type === "surface_spike") {
            var sbx = Number(livingStoneBoss.x) || 200, sby = Number(livingStoneBoss.y) || 110;
            var sbr = (Number(livingStoneBoss.size) || 44) * 0.82;
            var ux = Math.cos(a.angle), uy = Math.sin(a.angle), perpX = -uy, perpY = ux;
            var baseX = sbx + ux * sbr, baseY = sby + uy * sbr;
            var tipX = sbx + ux * (sbr + a.height), tipY = sby + uy * (sbr + a.height);
            ctx.save();
            if (a.warningTimer > 0) {
                ctx.globalAlpha = 0.35 + Math.abs(Math.sin(a.warningTimer * 0.34)) * 0.5;
                ctx.strokeStyle = "#ffb08a"; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(baseX, baseY, 5 + Math.sin(a.warningTimer * 0.25) * 2, 0, Math.PI * 2); ctx.stroke();
            } else if (a.height > 0) {
                var spikeWidth = 7 + Math.min(5, a.height * 0.045);
                ctx.fillStyle = "#211711";
                ctx.strokeStyle = "#d0a184";
                ctx.lineWidth = 2.2;
                ctx.shadowColor = "#ff6b35";
                ctx.shadowBlur = 7;
                ctx.beginPath();
                ctx.moveTo(baseX + perpX * spikeWidth, baseY + perpY * spikeWidth);
                ctx.lineTo(tipX, tipY);
                ctx.lineTo(baseX - perpX * spikeWidth, baseY - perpY * spikeWidth);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.shadowBlur = 0;
                ctx.strokeStyle = "rgba(255,226,203,.92)";
                ctx.lineWidth = 1.7;
                ctx.beginPath();
                ctx.moveTo(baseX + perpX * 3, baseY + perpY * 3);
                ctx.lineTo(tipX - ux * 5, tipY - uy * 5);
                ctx.stroke();
                ctx.strokeStyle = "rgba(92,55,39,.95)";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(baseX + ux * a.height * 0.42 + perpX * spikeWidth * 0.55,
                    baseY + uy * a.height * 0.42 + perpY * spikeWidth * 0.55);
                ctx.lineTo(baseX + ux * a.height * 0.52 + perpX * 1.5,
                    baseY + uy * a.height * 0.52 + perpY * 1.5);
                ctx.stroke();
            }
            ctx.restore();
        } else if (a.type === "spike") {
            var isWallSpike = a.wallSide === "left" || a.wallSide === "right";
            if (a.warningTimer > 0) {
                ctx.save();
                ctx.globalAlpha = 0.3 + Math.abs(Math.sin(a.warningTimer * 0.3)) * 0.4;
                ctx.fillStyle = "#ff4400";
                ctx.strokeStyle = "#ffffff";
                ctx.lineWidth = 1;
                if (isWallSpike) {
                    var wallX = a.wallSide === "left" ? 0 : 395;
                    ctx.fillRect(wallX, a.y - 24, 5, 48);
                    ctx.strokeRect(wallX, a.y - 24, 5, 48);
                } else {
                    ctx.fillRect(a.x - 30, 500 - 5, 60, 5);
                    ctx.strokeRect(a.x - 30, 500 - 5, 60, 5);
                }
                ctx.restore();
            } else if (a.height > 0) {
                ctx.save();
                ctx.fillStyle = a.color || "#5a4030";
                ctx.shadowColor = "#000000";
                ctx.shadowBlur = 10;
                ctx.beginPath();
                if (a.wallSide === "left") {
                    ctx.moveTo(0, a.y - 24);
                    ctx.lineTo(a.height, a.y);
                    ctx.lineTo(0, a.y + 24);
                } else if (a.wallSide === "right") {
                    ctx.moveTo(400, a.y - 24);
                    ctx.lineTo(400 - a.height, a.y);
                    ctx.lineTo(400, a.y + 24);
                } else {
                    ctx.moveTo(a.x - 30, 500);
                    ctx.lineTo(a.x, 500 - a.height);
                    ctx.lineTo(a.x + 30, 500);
                }
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = "#8B7355";
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.restore();
            }
        } else if (a.type === "laser_warning") {
            ctx.save();
            ctx.globalAlpha = 0.3 + Math.abs(Math.sin(a.timer * 0.3)) * 0.4;
            ctx.fillStyle = "#ff3333";
            ctx.fillRect(a.x - a.width / 2, 0, a.width, 500);
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1;
            ctx.strokeRect(a.x - a.width / 2, 0, a.width, 500);
            ctx.restore();
        } else if (a.type === "laser") {
            ctx.save();
            ctx.globalAlpha = Math.min(1, a.timer / 25 * lsSpeedMult);
            ctx.fillStyle = "#ffffff";
            ctx.shadowColor = "#ff4400";
            ctx.shadowBlur = 30;
            ctx.fillRect(a.x - a.width / 2, 0, a.width, 500);
            ctx.fillStyle = "#ff4400";
            ctx.fillRect(a.x - a.width / 3, 0, a.width * 2 / 3, 500);
            ctx.restore();
        }
    }
    
    for (var i = 0; i < livingStoneBullets.length; i++) {
        var b = livingStoneBullets[i];
        if (!b || typeof b !== "object") continue;
        if (typeof window.drawEquipmentProjectile === 'function' && window.drawEquipmentProjectile(ctx, b)) continue;
        ctx.save();
        var bulletColor = "#ffffff";
        if (lsActiveMod && lsActiveMod.type === 1) bulletColor = "#ff8800";
        if (lsActiveMod && lsActiveMod.type === 2) bulletColor = "#00d4ff";
        if (lsActiveMod && lsActiveMod.type === 5) bulletColor = "#ffd700";
        ctx.shadowColor = bulletColor;
        ctx.shadowBlur = 12;
        var g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.size * 2);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(0.6, bulletColor);
        g.addColorStop(1, "rgba(255,255,136,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.size * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    
    if (typeof window !== "undefined" && window.livingStoneSuperActive &&
        typeof window.MBDrawLivingStoneSuperAttacks === "function") {
        try { window.MBDrawLivingStoneSuperAttacks(ctx); } catch(e) {}
    }
    if (typeof window !== "undefined" && window.livingStoneSuperActive &&
        typeof window.MBDrawLivingStoneSuperArena === "function") {
        try { window.MBDrawLivingStoneSuperArena(ctx); } catch(e) {}
    }
    if (!isQTE || livingStoneState === "qte_punch" || livingStoneState === "qte_finish" || 
        livingStoneState === "qte_cinematic" || livingStoneState === "qte_intro" || finalSceneActive) {
        drawLivingStoneBoss();
        // Поверхность Прайма рисуется после модели, чтобы предупреждение и сами шипы
        // оставались видимыми поверх корпуса, а основания выглядели вросшими в камень.
        if (typeof window !== "undefined" && window.livingStoneSuperActive === true) {
            for (var surfaceDrawIndex = 0; surfaceDrawIndex < livingStoneAttacks.length; surfaceDrawIndex++) {
                var surfaceDrawAttack = livingStoneAttacks[surfaceDrawIndex];
                if (!surfaceDrawAttack || surfaceDrawAttack.type !== "surface_spike") continue;
                var surfaceDrawRadius = (Number(livingStoneBoss.size) || 44) * 0.82;
                var surfaceDrawUx = Math.cos(surfaceDrawAttack.angle), surfaceDrawUy = Math.sin(surfaceDrawAttack.angle);
                var surfaceDrawPx = -surfaceDrawUy, surfaceDrawPy = surfaceDrawUx;
                var surfaceDrawBaseX = livingStoneBoss.x + surfaceDrawUx * surfaceDrawRadius;
                var surfaceDrawBaseY = livingStoneBoss.y + surfaceDrawUy * surfaceDrawRadius;
                var surfaceDrawTipX = livingStoneBoss.x + surfaceDrawUx * (surfaceDrawRadius + surfaceDrawAttack.height);
                var surfaceDrawTipY = livingStoneBoss.y + surfaceDrawUy * (surfaceDrawRadius + surfaceDrawAttack.height);
                ctx.save();
                if (surfaceDrawAttack.warningTimer > 0) {
                    ctx.globalAlpha = 0.45 + Math.abs(Math.sin(surfaceDrawAttack.warningTimer * 0.34)) * 0.45;
                    ctx.strokeStyle = "#ffd0ad"; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.arc(surfaceDrawBaseX, surfaceDrawBaseY, 6, 0, Math.PI * 2); ctx.stroke();
                } else if (surfaceDrawAttack.height > 0) {
                    ctx.fillStyle = "#30221b"; ctx.strokeStyle = "#c49a7a"; ctx.lineWidth = 1.8;
                    ctx.beginPath();
                    ctx.moveTo(surfaceDrawBaseX + surfaceDrawPx * 6, surfaceDrawBaseY + surfaceDrawPy * 6);
                    ctx.lineTo(surfaceDrawTipX, surfaceDrawTipY);
                    ctx.lineTo(surfaceDrawBaseX - surfaceDrawPx * 6, surfaceDrawBaseY - surfaceDrawPy * 6);
                    ctx.closePath(); ctx.fill(); ctx.stroke();
                    ctx.strokeStyle = "rgba(255,225,198,.8)"; ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(surfaceDrawBaseX + surfaceDrawPx * 2, surfaceDrawBaseY + surfaceDrawPy * 2);
                    ctx.lineTo(surfaceDrawTipX - surfaceDrawUx * 3, surfaceDrawTipY - surfaceDrawUy * 3);
                    ctx.stroke();
                }
                ctx.restore();
            }
        }
        if (typeof window !== "undefined" && window.livingStoneSuperActive === true &&
            typeof window.MBDrawLivingStoneSuperStoneShield === "function") {
            try { window.MBDrawLivingStoneSuperStoneShield(ctx); } catch(e) {}
        }
        if (typeof window !== "undefined" && window.livingStoneSuperActive &&
            typeof window.MBDrawLivingStoneSuperBossCore === "function") {
            try { window.MBDrawLivingStoneSuperBossCore(ctx); } catch(e) {}
        }
        if (typeof window !== "undefined" && window.livingStoneSuperActive &&
            typeof window.MBDrawLivingStoneSuperDodgeStamina === "function") {
            try { window.MBDrawLivingStoneSuperDodgeStamina(ctx); } catch(e) {}
        }
    }
    if (qteBossArm && qteCinematicPhase === "grabbed") drawBossArm();
    if ((finalHeartVisible || window.__mbLS2RageFinaleActive === true) &&
        (!isQTE || livingStoneState === "qte_punch" || livingStoneState === "qte_finish" ||
         livingStoneState === "qte_cinematic" || finalSceneActive || window.__mbLS2RageFinaleActive === true)) {
        drawLivingStonePlayer();
        if (typeof window !== "undefined" && window.livingStoneSuperActive &&
            window.__mbLS2GreenPhase === "green" && typeof window.MBDrawLivingStoneSuperShield === "function") {
            try { window.MBDrawLivingStoneSuperShield(ctx); } catch(e) {}
        }
    }
    // Draw the spared Waystar as a companion during Living Stone Prime's second phase.
    // The eligibility gate inside the companion keeps her out of ordinary Living Stone.
    var primeWaystarSupportReady = typeof window !== "undefined" &&
        window.livingStoneSuperActive === true &&
        window.__mbLS2AfterChase === true &&
        window.__mbLS2RageFinaleActive !== true &&
        (window.__mbLS2GreenPhase === "normal" || window.__mbLS2GreenPhase === "green");
    if (primeWaystarSupportReady &&
        typeof window.MBDrawWaystarCompanionSupport === "function") {
        try { window.MBDrawWaystarCompanionSupport(ctx); } catch (e) {}
    }

    if (lsActiveMod && lsActiveMod.type === 4 && (livingStoneState === "phase1" || livingStoneState === "phase2") && !finalSceneActive) {
        ctx.save();
        var shieldPulse = 1 + Math.sin(performance.now() / 150) * 0.15;
        var shieldX = livingStonePlayer.x;
        var shieldY = livingStonePlayer.y - 22;
        ctx.globalAlpha = 0.6 + Math.sin(performance.now() / 200) * 0.2;
        var sg = ctx.createRadialGradient(shieldX, shieldY, 2, shieldX, shieldY, 20 * shieldPulse);
        sg.addColorStop(0, "rgba(100, 200, 255, 0.9)");
        sg.addColorStop(0.5, "rgba(0, 150, 255, 0.6)");
        sg.addColorStop(1, "rgba(0, 100, 200, 0)");
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(shieldX, shieldY, 20 * shieldPulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#00d4ff";
        ctx.lineWidth = 3;
        ctx.shadowColor = "#00d4ff";
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(shieldX, shieldY, 16, 0, Math.PI * 2);
        ctx.stroke();
        var rot = performance.now() / 500;
        for (var k = 0; k < 6; k++) {
            var an = rot + (k / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(shieldX + Math.cos(an) * 12, shieldY + Math.sin(an) * 12);
            ctx.lineTo(shieldX + Math.cos(an) * 18, shieldY + Math.sin(an) * 18);
            ctx.stroke();
        }
        ctx.restore();
    }

    for (var i = 0; i < qtePlayerTrail.length; i++) {
        var tr = qtePlayerTrail[i];
        ctx.save();
        ctx.globalAlpha = tr.life / tr.maxLife * 0.5;
        ctx.fillStyle = "#ff2222";
        ctx.shadowColor = "#ff0000";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, 8 * (tr.life / tr.maxLife), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    
    for (var i = 0; i < qteShockwaves.length; i++) {
        var sw = qteShockwaves[i];
        var progress = 1 - sw.life / sw.maxLife;
        ctx.save();
        ctx.globalAlpha = 1 - progress;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = sw.width * (1 - progress);
        ctx.shadowColor = sw.color;
        ctx.shadowBlur = 25;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }
    for (var i = 0; i < qteLightningBolts.length; i++) {
        var lb = qteLightningBolts[i];
        ctx.save();
        ctx.globalAlpha = lb.life / lb.maxLife;
        ctx.strokeStyle = lb.color;
        ctx.lineWidth = lb.width;
        ctx.shadowColor = lb.color;
        ctx.shadowBlur = 25;
        ctx.beginPath();
        for (var k = 0; k < lb.points.length; k++) {
            if (k === 0) ctx.moveTo(lb.points[k].x, lb.points[k].y);
            else ctx.lineTo(lb.points[k].x, lb.points[k].y);
        }
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = lb.width * 0.4;
        ctx.shadowBlur = 0;
        ctx.stroke();
        ctx.restore();
    }
    for (var i = 0; i < qteSlashMarks.length; i++) {
        var sm = qteSlashMarks[i];
        ctx.save();
        ctx.globalAlpha = sm.life / sm.maxLife;
        ctx.translate(sm.x, sm.y);
        ctx.rotate(sm.angle);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = sm.width * (sm.life / sm.maxLife);
        ctx.shadowColor = "#ffdd00";
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.moveTo(-sm.length / 2, 0);
        ctx.lineTo(sm.length / 2, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -sm.length / 2);
        ctx.lineTo(0, sm.length / 2);
        ctx.stroke();
        ctx.restore();
    }
    for (var i = 0; i < qteSparks.length; i++) {
        var sp = qteSparks[i];
        for (var k = 0; k < sp.trail.length; k++) {
            var tr = sp.trail[k];
            ctx.save();
            ctx.globalAlpha = (1 - k / sp.trail.length) * (sp.life / sp.maxLife) * 0.6;
            ctx.fillStyle = sp.color;
            ctx.shadowColor = sp.color;
            ctx.shadowBlur = 12;
            ctx.beginPath();
            ctx.arc(tr.x, tr.y, sp.size * (1 - k / sp.trail.length) * 0.7, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        ctx.save();
        ctx.globalAlpha = sp.life / sp.maxLife;
        ctx.fillStyle = sp.color;
        ctx.shadowColor = sp.color;
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    for (var i = 0; i < qteFlashBursts.length; i++) {
        var fb = qteFlashBursts[i];
        ctx.save();
        ctx.globalAlpha = (fb.life / fb.maxLife) * 0.8;
        var r = fb.size * (1 - fb.life / fb.maxLife + 0.3);
        var g = ctx.createRadialGradient(fb.x, fb.y, 0, fb.x, fb.y, r);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(0.5, "rgba(255,255,255,0.5)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(fb.x, fb.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    
    if (livingStoneState === "qte_punch" || window.__mbLS2RageFinaleActive === true) {
        for (var i = 0; i < qteBullets.length; i++) {
            var b = qteBullets[i];
            ctx.save();
            ctx.shadowColor = b.color;
            ctx.shadowBlur = 15;
            var g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.size * 2);
            g.addColorStop(0, "#ffffff");
            g.addColorStop(0.5, b.color);
            g.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.size * 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }
    if (livingStoneState === "qte_punch" || livingStoneState === "qte_finish" ||
        window.__mbLS2RageFinaleActive === true) {
        for (var i = 0; i < qtePunches.length; i++) {
            var p = qtePunches[i];
            ctx.save();
            ctx.globalAlpha = p.life / p.maxLife;
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 3;
            ctx.shadowColor = "#ffff00";
            ctx.shadowBlur = 20;
            for (var j = 0; j < 4; j++) {
                var an = (p.angle || 0) + j * Math.PI / 2;
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(p.x + Math.cos(an) * p.size, p.y + Math.sin(an) * p.size);
                ctx.stroke();
            }
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * 0.5 * (p.life / p.maxLife), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }
    if (qtePunchImpact) {
        var impact = qtePunchImpact;
        var progress = 1 - impact.life / impact.maxLife;
        ctx.save();
        ctx.globalAlpha = 1 - progress;
        var r = impact.size * progress;
        var g = ctx.createRadialGradient(impact.x, impact.y, 0, impact.x, impact.y, r);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(0.3, "#ffdd00");
        g.addColorStop(0.7, "#ff4400");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(impact.x, impact.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 4 * (1 - progress);
        ctx.shadowColor = "#ffffff";
        ctx.shadowBlur = 20;
        var rays = lsMobileMode ? 6 : 12;
        for (var j = 0; j < rays; j++) {
            var an = (j / rays) * Math.PI * 2 + progress;
            ctx.beginPath();
            ctx.moveTo(impact.x, impact.y);
            ctx.lineTo(impact.x + Math.cos(an) * r, impact.y + Math.sin(an) * r);
            ctx.stroke();
        }
        ctx.restore();
    }
    
    for (var i = 0; i < livingStoneParticles.length; i++) {
        var p = livingStoneParticles[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 6;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        ctx.restore();
    }
    for (var i = 0; i < livingStoneTexts.length; i++) {
        var t = livingStoneTexts[i];
        ctx.save();
        ctx.globalAlpha = Math.min(1, t.life / 30);
        ctx.font = "bold 18px monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = t.color;
        ctx.shadowColor = t.color;
        ctx.shadowBlur = 10;
        ctx.fillText(t.text, t.x, t.y);
        ctx.restore();
    }
    for (var i = 0; i < qteCinematicTexts.length; i++) {
        var t = qteCinematicTexts[i];
        ctx.save();
        ctx.globalAlpha = Math.min(1, t.life / 40);
        ctx.font = "bold " + t.size + "px Impact, Arial Black, sans-serif";
        ctx.textAlign = "center";
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = 3;
        ctx.strokeText(t.text, t.x, t.y);
        ctx.fillStyle = t.color;
        ctx.shadowColor = t.color;
        ctx.shadowBlur = 15;
        ctx.fillText(t.text, t.x, t.y);
        ctx.restore();
    }
    
    if (lsTouchActive && (livingStoneState === "phase1" || livingStoneState === "phase2") && !finalSceneActive) {
        ctx.save();
        ctx.globalAlpha = 0.3;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(lsTouchX, lsTouchY, 40, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(lsTouchX, lsTouchY, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    
    if (livingStoneState === "qte_intro" || livingStoneState === "qte_punch" || livingStoneState === "qte_finish") {
        drawQTEOverlay();
    }
    if (!isQTE && !finalSceneActive && window.__mbLS2RageFinaleActive !== true) drawLivingStoneHpBars();
    drawLSActiveModUI();
    if (typeof window !== "undefined" && window.livingStoneSuperActive &&
        typeof window.MBDrawLivingStoneSuperPhaseHud === "function") {
        try { window.MBDrawLivingStoneSuperPhaseHud(ctx); } catch(e) {}
    }
    
    if (typeof renderSuperVisuals === 'function') {
        try { renderSuperVisuals(ctx); } catch(e) { console.error("[LS] renderSuperVisuals error:", e); }
    }
    if (typeof window !== "undefined" && window.livingStoneSuperActive &&
        typeof window.MBDrawLivingStoneSuperChase === "function") {
        try { window.MBDrawLivingStoneSuperChase(ctx); } catch(e) {}
    }
    if (typeof window !== "undefined" && window.livingStoneSuperActive &&
        typeof window.MBDrawLivingStoneSuperStarAid === "function") {
        try { window.MBDrawLivingStoneSuperStarAid(ctx); } catch(e) {}
    }
    // This renderer is only active while the Prime runner is running.
    if (typeof window.MBDrawLivingStoneChase === "function") {
        try { window.MBDrawLivingStoneChase(ctx); }
        catch (e) { console.error("[LS PRIME CHASE] draw error:", e); }
    }

    
    if (lsMobileMode) {
        ctx.save();
        ctx.font = "bold 10px monospace";
        ctx.textAlign = "right";
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.fillText("LITE", 395, 495);
        ctx.restore();
    }
    if (typeof window.MBHitboxDebugIsEnabled === "function" && window.MBHitboxDebugIsEnabled()) {
        window.MBDrawHitboxOverlay(ctx, {
            extraAttacks: window.livingStoneSuperActive === true ? livingStoneAttacks : []
        });
    }
    ctx.restore();

    // Composite after restoring the base canvas state. Other renderers can no longer
    // leave a transform, clip, alpha or blend mode that hides the finale.
    if (window.__mbLS2RageFinaleActive === true) window.__mbLS2RageEffectsCanvasDrawn = false;
    if (typeof window.MBDrawLivingStoneSuperRageFinale === "function") {
        try { window.MBDrawLivingStoneSuperRageFinale(ctx); }
        catch (rageDrawError) { console.error("[LS PRIME RAGE] final composite error:", rageDrawError); }
    }

    // Independent emergency renderer: keeps the dialogue, meteor and QTE visible
    // even if an effect in the full cinematic renderer throws on a particular device.
    if (window.__mbLS2RageFinaleActive === true &&
        window.__mbLS2RageEffectsCanvasDrawn !== true) {
        ctx.save();
        if (typeof ctx.setTransform === "function") ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
        ctx.shadowBlur = 0;

        var fallbackPulse = 1 + Math.sin((Number(window.__mbLS2RageAuraPulse) || 0) * 0.8) * 0.08;
        var fallbackAura = ctx.createRadialGradient(200, 108, 12, 200, 108, 148 * fallbackPulse);
        fallbackAura.addColorStop(0, "rgba(255,80,42,.32)");
        fallbackAura.addColorStop(0.55, "rgba(235,50,30,.16)");
        fallbackAura.addColorStop(1, "rgba(255,50,20,0)");
        ctx.fillStyle = fallbackAura;
        ctx.beginPath(); ctx.arc(200, 108, 148 * fallbackPulse, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(255,126,80,.9)"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(200, 108, 62 + Math.sin((Number(window.__mbLS2RageAuraPulse) || 0) * 0.6) * 8, 0, Math.PI * 2); ctx.stroke();

        var fallbackMeteor = window.__mbLS2RageMeteor;
        if (fallbackMeteor && !window.__mbLS2RageMeteorImpacted) {
            var meteorScale = 0.55 + Math.min(1, (Number(fallbackMeteor.frame) || 0) / Math.max(1, Number(fallbackMeteor.duration) || 120)) * 1.55;
            ctx.save();
            ctx.translate(Number(fallbackMeteor.x) || 200, Number(fallbackMeteor.y) || -100);
            ctx.rotate(Number(fallbackMeteor.rotation) || 0);
            var meteorTrail = ctx.createLinearGradient(0, -180 * meteorScale, 0, 20 * meteorScale);
            meteorTrail.addColorStop(0, "rgba(255,70,28,0)");
            meteorTrail.addColorStop(.6, "rgba(255,95,37,.48)");
            meteorTrail.addColorStop(1, "rgba(255,235,178,.96)");
            ctx.fillStyle = meteorTrail;
            ctx.beginPath(); ctx.moveTo(-34 * meteorScale, 8); ctx.lineTo(-18 * meteorScale, -180 * meteorScale);
            ctx.lineTo(15 * meteorScale, -155 * meteorScale); ctx.lineTo(38 * meteorScale, 8);
            ctx.closePath(); ctx.fill();
            var meteorGradient = ctx.createRadialGradient(-12 * meteorScale, -20 * meteorScale, 2, 0, 0, 62 * meteorScale);
            meteorGradient.addColorStop(0, "#f5d4ad"); meteorGradient.addColorStop(.45, "#8a5c43"); meteorGradient.addColorStop(1, "#261814");
            ctx.fillStyle = meteorGradient; ctx.strokeStyle = "#ffe0bd"; ctx.lineWidth = 3;
            ctx.shadowColor = "#ff663d"; ctx.shadowBlur = 24;
            ctx.beginPath(); ctx.moveTo(-48*meteorScale,-18*meteorScale); ctx.lineTo(-32*meteorScale,-52*meteorScale);
            ctx.lineTo(4*meteorScale,-66*meteorScale); ctx.lineTo(48*meteorScale,-28*meteorScale);
            ctx.lineTo(42*meteorScale,24*meteorScale); ctx.lineTo(8*meteorScale,52*meteorScale);
            ctx.lineTo(-42*meteorScale,30*meteorScale); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.restore();
        }
        var fallbackWaystar = window.__mbLS2RageWaystar;
        if (fallbackWaystar && fallbackWaystar.visible &&
            fallbackWaystar.phase !== "absent" && fallbackWaystar.phase !== "gone" &&
            (Number(fallbackWaystar.alpha) || 0) > 0.01) {
            var fallbackStarX = Number(fallbackWaystar.x) || 200;
            var fallbackStarY = Number(fallbackWaystar.y) || 350;
            var fallbackStarAlpha = Math.max(0, Math.min(1, Number(fallbackWaystar.alpha)));
            var fallbackStarAbsorbing = fallbackWaystar.phase === "absorbing" ||
                fallbackWaystar.phase === "holding";
            if (fallbackWaystar.phase === "intercept" || fallbackStarAbsorbing) {
                if (fallbackWaystar.meteorX !== null && fallbackWaystar.meteorY !== null) {
                    ctx.save();
                    ctx.globalAlpha = fallbackStarAlpha * (fallbackStarAbsorbing ? 0.9 : 0.55);
                    ctx.strokeStyle = fallbackStarAbsorbing ? "#f2fdff" : "#b8ecff";
                    ctx.lineWidth = fallbackStarAbsorbing ? 4 : 2.2;
                    ctx.shadowColor = "#8bdfff";
                    ctx.shadowBlur = 14;
                    for (var fallbackBeam = 0; fallbackBeam < 4; fallbackBeam++) {
                        var fallbackBeamOffset = (fallbackBeam - 1.5) * 15;
                        ctx.beginPath();
                        ctx.moveTo(fallbackWaystar.meteorX + fallbackBeamOffset,
                            fallbackWaystar.meteorY + fallbackBeamOffset * 0.25);
                        ctx.quadraticCurveTo(
                            (fallbackWaystar.meteorX + fallbackStarX) * 0.5 +
                                Math.sin((Number(window.__mbLS2RageElapsedFrames) || 0) * 0.12 + fallbackBeam) * 28,
                            (fallbackWaystar.meteorY + fallbackStarY) * 0.5 - 28 - fallbackBeam * 6,
                            fallbackStarX + fallbackBeamOffset * 0.2, fallbackStarY
                        );
                        ctx.stroke();
                    }
                    ctx.restore();
                }
            }
            ctx.save();
            ctx.globalAlpha = fallbackStarAlpha;
            var fallbackStarGlow = ctx.createRadialGradient(
                fallbackStarX, fallbackStarY, 2, fallbackStarX, fallbackStarY,
                fallbackStarAbsorbing ? 112 : 78
            );
            fallbackStarGlow.addColorStop(0, fallbackStarAbsorbing
                ? "rgba(255,255,255,.88)" : "rgba(210,248,255,.72)");
            fallbackStarGlow.addColorStop(0.5, "rgba(115,210,255,.32)");
            fallbackStarGlow.addColorStop(1, "rgba(80,170,255,0)");
            ctx.fillStyle = fallbackStarGlow;
            ctx.beginPath();
            ctx.arc(fallbackStarX, fallbackStarY, fallbackStarAbsorbing ? 112 : 78, 0, Math.PI * 2);
            ctx.fill();
            var fallbackStarDrawn = false;
            if (typeof window.MBDrawWaystarCompanion === "function") {
                try {
                    fallbackStarDrawn = window.MBDrawWaystarCompanion(
                        fallbackStarX, fallbackStarY,
                        fallbackStarAbsorbing ? 34 : 29, ctx, fallbackStarAlpha
                    ) !== false;
                } catch (fallbackWaystarError) {
                    console.error("[LS PRIME RAGE] fallback Waystar draw error:", fallbackWaystarError);
                }
            }
            if (!fallbackStarDrawn) {
                ctx.translate(fallbackStarX, fallbackStarY);
                ctx.rotate((Number(window.__mbLS2RageElapsedFrames) || 0) * 0.025);
                ctx.shadowColor = "#a8eaff"; ctx.shadowBlur = 20;
                ctx.fillStyle = "#dff8ff"; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.5;
                ctx.beginPath();
                for (var fallbackPoint = 0; fallbackPoint < 16; fallbackPoint++) {
                    var fallbackAngle = -Math.PI / 2 + fallbackPoint * Math.PI / 8;
                    var fallbackRadius = fallbackPoint % 2 === 0 ? 29 : 11;
                    var fallbackX = Math.cos(fallbackAngle) * fallbackRadius;
                    var fallbackY = Math.sin(fallbackAngle) * fallbackRadius;
                    if (!fallbackPoint) ctx.moveTo(fallbackX, fallbackY);
                    else ctx.lineTo(fallbackX, fallbackY);
                }
                ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.shadowBlur = 0; ctx.fillStyle = "#ffffff";
                ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        }

        var emergencyMeteorFragments = Array.isArray(window.__mbLS2RageMeteorFragments)
            ? window.__mbLS2RageMeteorFragments : [];
        for (var emergencyShardIndex = 0; emergencyShardIndex < emergencyMeteorFragments.length; emergencyShardIndex++) {
            var emergencyShard = emergencyMeteorFragments[emergencyShardIndex];
            var emergencySize = Math.max(2, Number(emergencyShard.size) || 8);
            ctx.save();
            ctx.translate(Number(emergencyShard.x) || 0, Number(emergencyShard.y) || 0);
            ctx.rotate(Number(emergencyShard.rotation) || 0);
            ctx.globalAlpha = Math.max(0, Math.min(1, Number(emergencyShard.alpha) || 0));
            ctx.fillStyle = emergencyShard.color || "#80533f";
            ctx.strokeStyle = "rgba(255,220,176,.82)";
            ctx.lineWidth = Math.max(1, emergencySize * .09);
            ctx.shadowColor = "#ff9b5b";
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.moveTo(-emergencySize, -emergencySize * .28);
            ctx.lineTo(-emergencySize * .35, -emergencySize);
            ctx.lineTo(emergencySize * .72, -emergencySize * .56);
            ctx.lineTo(emergencySize, emergencySize * .3);
            ctx.lineTo(emergencySize * .12, emergencySize);
            ctx.lineTo(-emergencySize * .8, emergencySize * .48);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.restore();
        }

        if (window.__mbLS2RageMeteorImpacted) {
            var impactX = Number(window.__mbLS2RageMeteorImpactX) || 200;
            var impactPhase = Math.max(0, 1 - (Number(window.__mbLS2RageElapsedFrames) || 0) % 24 / 24);
            ctx.strokeStyle = "rgba(255,230,178,.9)"; ctx.lineWidth = 5;
            ctx.beginPath(); ctx.ellipse(impactX, 420, 60 + (1 - impactPhase) * 125, 12 + (1 - impactPhase) * 24, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = "rgba(255,104,55,.88)"; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.ellipse(impactX, 420, 38 + (1 - impactPhase) * 82, 8 + (1 - impactPhase) * 15, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.globalAlpha = .7;
            ctx.fillStyle = "rgba(255,110,56,.2)";
            ctx.beginPath(); ctx.ellipse(impactX, 426, 116, 22, 0, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 1;
        }

        var fallbackDialogue = String(window.__mbLS2RageDialogueActive ? (window.__mbLS2RageDialogueText || "") : "");
        if (fallbackDialogue) {
            var fallbackWords = fallbackDialogue.split(/\s+/), fallbackLines = [], fallbackLine = "";
            ctx.font = "900 11px Arial,sans-serif";
            for (var fd = 0; fd < fallbackWords.length; fd++) {
                var nextFallbackLine = fallbackLine ? fallbackLine + " " + fallbackWords[fd] : fallbackWords[fd];
                if (fallbackLine && ctx.measureText(nextFallbackLine).width > 338) {
                    fallbackLines.push(fallbackLine); fallbackLine = fallbackWords[fd];
                } else fallbackLine = nextFallbackLine;
            }
            if (fallbackLine) fallbackLines.push(fallbackLine);
            var fallbackBoxH = Math.min(128, 28 + fallbackLines.length * 15);
            ctx.fillStyle = "rgba(8,2,4,.97)"; ctx.fillRect(13, 245, 374, fallbackBoxH);
            ctx.strokeStyle = "#ff704c"; ctx.lineWidth = 2; ctx.strokeRect(13, 245, 374, fallbackBoxH);
            var fallbackSpeaker = String(window.__mbLS2RageDialogueSpeaker || "СУПЕР ЖИВОЙ КАМЕНЬ ПРАЙМ");
            ctx.fillStyle = fallbackSpeaker.indexOf("ЗВЕЗДА") >= 0 ? "#bfeeff" :
                (fallbackSpeaker === "ГЕРОЙ" ? "#ffe39b" : "#ffb18f");
            ctx.font = "900 9px Arial,sans-serif";
            ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(fallbackSpeaker, 22, 255);
            ctx.fillStyle = "#fff0e7"; ctx.font = "900 11px Arial,sans-serif"; ctx.textAlign = "center";
            for (var fli = 0; fli < fallbackLines.length; fli++) {
                ctx.fillText(fallbackLines[fli], 200, 267 + fli * 15);
            }
        }

        if (window.__mbLS2RagePhase === "qte") {
            var fallbackClicks = Math.max(0, Number(window.__mbLS2RageClicks) || 0);
            var fallbackSeconds = Math.max(0, Number(window.__mbLS2RageQteFramesLeft) || 0) / 60;
            ctx.fillStyle = "rgba(8,3,5,.96)"; ctx.fillRect(15, 16, 370, 55);
            ctx.strokeStyle = "#ff704d"; ctx.lineWidth = 2; ctx.strokeRect(15, 16, 370, 55);
            ctx.fillStyle = "#fff0e8"; ctx.font = "900 14px Arial,sans-serif"; ctx.textAlign = "center";
            ctx.fillText("ПОПАДАНИЯ: " + fallbackClicks + " / 100", 200, 35);
            ctx.fillStyle = "#ffb39a"; ctx.font = "900 12px Arial,sans-serif";
            ctx.fillText("ВРЕМЯ: " + fallbackSeconds.toFixed(1) + "с", 200, 55);
            var fallbackTargets = Array.isArray(window.__mbLS2RageTargets) ? window.__mbLS2RageTargets : [];
            for (var ft = 0; ft < fallbackTargets.length; ft++) {
                var t = fallbackTargets[ft];
                ctx.strokeStyle = "#fff0e7"; ctx.lineWidth = 2.5; ctx.fillStyle = "rgba(255,86,56,.22)";
                ctx.beginPath(); ctx.arc(t.x, t.y, 23, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = "#fff"; ctx.font = "900 13px Arial,sans-serif";
                ctx.fillText(String((Number(t.slot) || 0) + 1), t.x, t.y + 4);
            }
        }
        ctx.restore();
    }
    if (window.__mbLS2SkinStripActive === true &&
        typeof window.MBDrawLivingStoneSuperSkinStrip === "function") {
        try { window.MBDrawLivingStoneSuperSkinStrip(ctx); }
        catch (skinStripDrawError) { console.error("[LS PRIME SKIN STRIP] draw error:", skinStripDrawError); }
    }
    if (!hybridLoopActive) livingStoneAnimFrame = requestAnimationFrame(livingStoneRenderLoop);
}

function drawLSActiveModUI() {
    if (!lsActiveMod) return;
    ctx.save();
    var w = 180, h = 44;
    var x = 200 - w / 2;
    var y = 458;
    var progress = lsActiveMod.timer / lsActiveMod.duration;
    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.strokeStyle = lsActiveMod.color;
    ctx.lineWidth = 2;
    ctx.shadowColor = lsActiveMod.color;
    ctx.shadowBlur = 12;
    ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
    ctx.shadowBlur = 0;
    ctx.fillStyle = lsActiveMod.color + "44";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = lsActiveMod.color + "aa";
    ctx.fillRect(x, y, w * progress, h);
    ctx.font = "bold 22px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(lsActiveMod.icon, x + 8, y + h / 2);
    ctx.font = "bold 14px monospace";
    ctx.fillText(lsActiveMod.name, x + 38, y + h / 2 - 5);
    var secLeft = (lsActiveMod.timer / 60).toFixed(1);
    ctx.font = "bold 11px monospace";
    ctx.fillStyle = lsActiveMod.color;
    ctx.fillText(secLeft + "с", x + 38, y + h / 2 + 10);
    ctx.restore();
}

function drawBossArm() {
    if (!qteBossArm) return;
    var arm = qteBossArm;
    var p = arm.progress;
    var ep = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    var cx = arm.startX + (arm.endX - arm.startX) * ep;
    var cy = arm.startY + (arm.endY - arm.startY) * ep;
    ctx.save();
    ctx.shadowColor = "#000000";
    ctx.shadowBlur = 15;
    ctx.fillStyle = "#8B7355";
    ctx.strokeStyle = "#3a2818";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#a08060";
    ctx.beginPath();
    ctx.arc(cx, cy, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#5a4030";
    ctx.lineWidth = 3;
    for (var i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(cx - 20 + i * 15, cy - 20);
        ctx.lineTo(cx - 20 + i * 15, cy + 20);
        ctx.stroke();
    }
    ctx.restore();
}


function drawLivingStonePrimeChaseModel(b, shakeX, shakeY) {
    var now=performance.now(), reduced=!!(window.MBShouldReduceBossEffects&&window.MBShouldReduceBossEffects());
    var size=Math.max(28,Number(b&&b.size)||34), s=size*1.62, run=now/118;
    var bob=Math.sin(run*2)*2.8, swingL=Math.sin(run)*.34, swingR=Math.sin(run+Math.PI)*.34;
    var stepL=Math.sin(run+Math.PI/2), stepR=Math.sin(run-Math.PI/2), flash=Number(livingStoneBossFlash)>0;
    ctx.save(); ctx.translate(b.x+(shakeX||0),b.y+(shakeY||0)+bob);
    var aura=ctx.createRadialGradient(0,-s*.2,s*.12,0,-s*.05,s*2.15);
    aura.addColorStop(0,"rgba(255,83,30,.22)"); aura.addColorStop(.42,"rgba(190,43,23,.12)"); aura.addColorStop(1,"rgba(90,15,12,0)");
    ctx.fillStyle=aura; ctx.beginPath(); ctx.ellipse(0,-s*.05,s*1.7,s*1.95,0,0,Math.PI*2); ctx.fill();
    if(!reduced){ctx.save();ctx.globalAlpha=.2;ctx.strokeStyle="#ff7543";ctx.lineWidth=3;
        for(var tr=0;tr<5;tr++){var ty=-s*.72+tr*s*.48, drift=Math.sin(run*1.7+tr)*12;
            ctx.beginPath();ctx.moveTo(-s*1.12+drift,ty);ctx.lineTo(-s*1.85+drift-(now/42+tr*13)%38,ty+s*.12);ctx.stroke();}
        ctx.restore();}
    ctx.save();ctx.globalAlpha=.54;ctx.fillStyle="#08070a";ctx.beginPath();ctx.ellipse(0,s*1.47,s*.92,s*.18,0,0,Math.PI*2);ctx.fill();ctx.restore();

    function segment(ax,ay,bx,by,w,light){
        var dx=bx-ax,dy=by-ay,len=Math.sqrt(dx*dx+dy*dy),ang=Math.atan2(dy,dx)-Math.PI/2;
        ctx.save();ctx.translate((ax+bx)/2,(ay+by)/2);ctx.rotate(ang);
        var g=ctx.createLinearGradient(-w*.5,-len*.5,w*.5,len*.5);
        g.addColorStop(0,light?"#b18463":"#8e6d51");g.addColorStop(.38,light?"#6e4935":"#63432f");g.addColorStop(1,"#281b18");
        ctx.fillStyle=g;ctx.strokeStyle="#241613";ctx.lineWidth=Math.max(2,s*.055);
        ctx.beginPath();ctx.moveTo(-w*.34,-len*.52);ctx.lineTo(w*.23,-len*.57);ctx.lineTo(w*.52,-len*.20);
        ctx.lineTo(w*.43,len*.34);ctx.lineTo(w*.12,len*.55);ctx.lineTo(-w*.40,len*.39);ctx.lineTo(-w*.55,-len*.10);ctx.closePath();ctx.fill();ctx.stroke();
        ctx.fillStyle="rgba(221,174,128,.18)";ctx.beginPath();ctx.moveTo(-w*.34,-len*.52);ctx.lineTo(w*.23,-len*.57);
        ctx.lineTo(w*.04,-len*.17);ctx.lineTo(-w*.42,-len*.12);ctx.closePath();ctx.fill();
        ctx.strokeStyle="rgba(32,14,10,.72)";ctx.lineWidth=Math.max(1,s*.025);ctx.beginPath();
        ctx.moveTo(-w*.22,-len*.12);ctx.lineTo(w*.02,len*.04);ctx.lineTo(-w*.12,len*.23);ctx.stroke();ctx.restore();
    }
    function joint(x,y,r,hot){
        var g=ctx.createRadialGradient(-r*.35,-r*.42,1,0,0,r*1.2);
        g.addColorStop(0,"#b18a69");g.addColorStop(.52,"#684832");g.addColorStop(1,"#241714");
        ctx.fillStyle=g;ctx.strokeStyle="#241511";ctx.lineWidth=Math.max(2,s*.045);ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.stroke();
        if(hot){ctx.strokeStyle="rgba(255,104,39,.88)";ctx.lineWidth=Math.max(1.5,s*.035);ctx.beginPath();
            ctx.moveTo(x-r*.35,y-r*.35);ctx.lineTo(x+r*.08,y-r*.03);ctx.lineTo(x-r*.12,y+r*.36);ctx.stroke();}
    }
    function foot(x,y,side){
        ctx.save();ctx.translate(x,y);ctx.rotate(side*.1);
        var g=ctx.createLinearGradient(0,-s*.12,0,s*.22);g.addColorStop(0,"#9a7657");g.addColorStop(.55,"#4b3328");g.addColorStop(1,"#211714");
        ctx.fillStyle=g;ctx.strokeStyle="#211512";ctx.lineWidth=2.5;
        ctx.beginPath();ctx.moveTo(-s*.27,-s*.14);ctx.lineTo(s*.20,-s*.16);ctx.lineTo(s*.36,s*.02);ctx.lineTo(s*.30,s*.18);
        ctx.lineTo(-s*.35,s*.16);ctx.lineTo(-s*.43,s*.02);ctx.closePath();ctx.fill();ctx.stroke();
        for(var cl=0;cl<3;cl++){var cx=-s*.23+cl*s*.22;ctx.fillStyle="#d0a37a";ctx.beginPath();
            ctx.moveTo(cx-s*.055,s*.09);ctx.lineTo(cx,s*.28);ctx.lineTo(cx+s*.06,s*.08);ctx.closePath();ctx.fill();}
        ctx.restore();
    }
    var hipL=[-s*.34,s*.60],hipR=[s*.34,s*.60];
    var kneeL=[-s*.39+stepL*s*.16,s*1-Math.max(0,stepL)*s*.10],kneeR=[s*.39+stepR*s*.16,s-Math.max(0,stepR)*s*.10];
    var footL=[-s*.43+stepL*s*.34,s*1.39-Math.max(0,stepL)*s*.13],footR=[s*.43+stepR*s*.34,s*1.39-Math.max(0,stepR)*s*.13];
    segment(hipL[0],hipL[1],kneeL[0],kneeL[1],s*.49,false);segment(kneeL[0],kneeL[1],footL[0],footL[1],s*.40,true);
    segment(hipR[0],hipR[1],kneeR[0],kneeR[1],s*.49,false);segment(kneeR[0],kneeR[1],footR[0],footR[1],s*.40,true);
    joint(kneeL[0],kneeL[1],s*.20,true);joint(kneeR[0],kneeR[1],s*.20,true);foot(footL[0],footL[1],-1);foot(footR[0],footR[1],1);

    var shL=[-s*.72,-s*.39],shR=[s*.72,-s*.39];
    var elL=[-s*1-swingL*s*.30,s*.03+Math.cos(run)*s*.06],elR=[s*1-swingR*s*.30,s*.03+Math.cos(run+Math.PI)*s*.06];
    var fistL=[-s*1.10+swingL*s*.35,s*.49+Math.sin(run+.8)*s*.08],fistR=[s*1.10+swingR*s*.35,s*.49+Math.sin(run+Math.PI+.8)*s*.08];
    segment(shL[0],shL[1],elL[0],elL[1],s*.52,false);segment(elL[0],elL[1],fistL[0],fistL[1],s*.46,true);
    segment(shR[0],shR[1],elR[0],elR[1],s*.52,false);segment(elR[0],elR[1],fistR[0],fistR[1],s*.46,true);
    joint(shL[0],shL[1],s*.25,false);joint(shR[0],shR[1],s*.25,false);joint(elL[0],elL[1],s*.22,true);joint(elR[0],elR[1],s*.22,true);
    function stoneFist(x,y,side){
        ctx.save();ctx.translate(x,y);ctx.rotate(side*.16+Math.sin(run+side)*.04);
        var fg=ctx.createLinearGradient(-s*.23,-s*.2,s*.25,s*.22);
        fg.addColorStop(0,"#b58b66");fg.addColorStop(.42,"#765239");fg.addColorStop(1,"#271b17");
        ctx.fillStyle=fg;ctx.strokeStyle="#211410";ctx.lineWidth=Math.max(2,s*.045);
        ctx.beginPath();ctx.moveTo(-s*.25,-s*.13);ctx.lineTo(-s*.17,-s*.31);ctx.lineTo(s*.16,-s*.29);
        ctx.lineTo(s*.29,-s*.08);ctx.lineTo(s*.24,s*.20);ctx.lineTo(-s*.18,s*.24);ctx.closePath();ctx.fill();ctx.stroke();
        for(var kn=0;kn<3;kn++){var kx=-s*.13+kn*s*.13;
            ctx.fillStyle=kn===1?"#c09a73":"#98704e";ctx.beginPath();ctx.arc(kx,-s*.13,s*.075,0,Math.PI*2);ctx.fill();
            ctx.strokeStyle="#342117";ctx.lineWidth=Math.max(1,s*.02);ctx.stroke();}
        ctx.strokeStyle="rgba(255,111,48,.85)";ctx.lineWidth=Math.max(1,s*.025);ctx.shadowColor="#ff5727";ctx.shadowBlur=reduced?0:7;
        ctx.beginPath();ctx.moveTo(-s*.08,-s*.23);ctx.lineTo(s*.01,-s*.08);ctx.lineTo(-s*.05,s*.06);ctx.stroke();
        ctx.restore();
    }
    stoneFist(fistL[0],fistL[1],-1);stoneFist(fistR[0],fistR[1],1);

    var torso=ctx.createLinearGradient(-s,-s*.55,s,s*.78);
    torso.addColorStop(0,flash?"#f5d6bd":"#b68a65");torso.addColorStop(.28,flash?"#c9a48d":"#79543c");torso.addColorStop(.72,"#4d3025");torso.addColorStop(1,"#241714");
    ctx.fillStyle=torso;ctx.strokeStyle="#211411";ctx.lineWidth=Math.max(3,s*.07);ctx.beginPath();
    ctx.moveTo(-s*.70,-s*.64);ctx.lineTo(-s*.94,-s*.33);ctx.lineTo(-s*.79,s*.14);ctx.lineTo(-s*.55,s*.65);
    ctx.lineTo(-s*.22,s*.82);ctx.lineTo(s*.28,s*.82);ctx.lineTo(s*.61,s*.57);ctx.lineTo(s*.82,s*.10);
    ctx.lineTo(s*.95,-s*.31);ctx.lineTo(s*.68,-s*.65);ctx.lineTo(s*.28,-s*.80);ctx.lineTo(-s*.30,-s*.80);ctx.closePath();ctx.fill();ctx.stroke();
    function plate(points,color,edge){
        ctx.fillStyle=color;ctx.strokeStyle=edge||"rgba(32,17,13,.9)";ctx.lineWidth=Math.max(1.4,s*.035);ctx.beginPath();
        for(var i=0;i<points.length;i++){var px=points[i][0]*s,py=points[i][1]*s;if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}
        ctx.closePath();ctx.fill();ctx.stroke();
    }
    plate([[-.92,-.48],[-.64,-.83],[-.25,-.68],[-.38,-.22],[-.72,-.12]],"#9a7251","#332016");
    plate([[.92,-.48],[.64,-.83],[.25,-.68],[.38,-.22],[.72,-.12]],"#76503a","#2a1812");
    plate([[-.48,-.55],[0,-.72],[.48,-.55],[.34,-.08],[0,.10],[-.34,-.08]],"#a17a58","#362116");
    plate([[-.62,.02],[-.30,-.18],[0,.02],[-.16,.60],[-.52,.47]],"#68452f");
    plate([[.62,.02],[.30,-.18],[0,.02],[.16,.60],[.52,.47]],"#503326");
    plate([[-.18,.18],[0,.04],[.18,.18],[.23,.66],[0,.76],[-.23,.66]],"#37251f","#1a100d");
    var core=ctx.createRadialGradient(0,s*.16,1,0,s*.16,s*.48);
    core.addColorStop(0,"rgba(255,226,147,.95)");core.addColorStop(.22,"rgba(255,103,34,.82)");core.addColorStop(.62,"rgba(184,36,16,.22)");core.addColorStop(1,"rgba(100,15,9,0)");
    ctx.fillStyle=core;ctx.beginPath();ctx.ellipse(0,s*.16,s*.40,s*.47,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="rgba(255,115,49,.92)";ctx.lineWidth=Math.max(2,s*.035);ctx.shadowColor="#ff4b1f";ctx.shadowBlur=reduced?0:13;
    var cracks=[[[-.68,-.42],[-.46,-.20],[-.54,.02],[-.30,.18]],[[.67,-.38],[.43,-.18],[.56,.04],[.30,.18]],[[-.44,.46],[-.22,.31],[-.10,.53],[0,.64]],[[.44,.45],[.22,.31],[.10,.53],[0,.64]],[[-.04,-.48],[.08,-.28],[-.08,-.07],[.04,.10]]];
    for(var cr=0;cr<cracks.length;cr++){ctx.beginPath();for(var cp=0;cp<cracks[cr].length;cp++){var xx=cracks[cr][cp][0]*s,yy=cracks[cr][cp][1]*s;if(cp===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);}ctx.stroke();}
    ctx.shadowBlur=0;

    ctx.save();ctx.translate(0,-s*.96);ctx.rotate(Math.sin(run)*.035);
    var hg=ctx.createLinearGradient(-s*.52,-s*.48,s*.45,s*.48);hg.addColorStop(0,flash?"#f5e2d4":"#c29a73");hg.addColorStop(.42,"#745039");hg.addColorStop(1,"#281a16");
    ctx.fillStyle=hg;ctx.strokeStyle="#211410";ctx.lineWidth=Math.max(3,s*.06);ctx.beginPath();
    ctx.moveTo(-s*.48,-s*.20);ctx.lineTo(-s*.39,-s*.52);ctx.lineTo(-s*.10,-s*.61);ctx.lineTo(s*.06,-s*.50);
    ctx.lineTo(s*.37,-s*.47);ctx.lineTo(s*.52,-s*.12);ctx.lineTo(s*.43,s*.32);ctx.lineTo(s*.17,s*.50);
    ctx.lineTo(-s*.22,s*.46);ctx.lineTo(-s*.48,s*.22);ctx.closePath();ctx.fill();ctx.stroke();
    plate([[-.48,-.19],[-.36,-.48],[-.12,-.50],[-.20,-.12]],"#aa805c","#352117");
    plate([[.02,-.48],[.34,-.43],[.47,-.12],[.18,-.08]],"#8b6042","#2c1a14");
    plate([[-.37,-.43],[-.51,-.82],[-.16,-.58]],"#9d7654","#2a1812");
    plate([[.10,-.52],[.28,-.89],[.40,-.42]],"#795239","#241612");
    ctx.fillStyle="#220a08";ctx.beginPath();ctx.moveTo(-s*.36,-s*.13);ctx.lineTo(-s*.06,-s*.10);ctx.lineTo(-s*.10,s*.04);ctx.lineTo(-s*.34,s*.02);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(s*.06,-s*.10);ctx.lineTo(s*.36,-s*.13);ctx.lineTo(s*.34,s*.02);ctx.lineTo(s*.10,s*.04);ctx.closePath();ctx.fill();
    ctx.strokeStyle="#ff5a22";ctx.lineWidth=Math.max(2.5,s*.06);ctx.shadowColor="#ff3b18";ctx.shadowBlur=reduced?0:17;
    ctx.beginPath();ctx.moveTo(-s*.34,-s*.055);ctx.lineTo(-s*.11,-s*.025);ctx.stroke();
    ctx.beginPath();ctx.moveTo(s*.11,-s*.025);ctx.lineTo(s*.34,-s*.055);ctx.stroke();ctx.shadowBlur=0;
    ctx.fillStyle="#fff0bc";ctx.beginPath();ctx.arc(-s*.19,-s*.045,s*.035,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(s*.19,-s*.045,s*.035,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#1c100d";ctx.lineWidth=Math.max(2,s*.045);ctx.beginPath();
    ctx.moveTo(-s*.27,s*.25);ctx.lineTo(-s*.08,s*.31);ctx.lineTo(s*.08,s*.27);ctx.lineTo(s*.27,s*.23);ctx.stroke();
    ctx.fillStyle="#d3b18c";ctx.beginPath();ctx.moveTo(-s*.17,s*.27);ctx.lineTo(-s*.11,s*.42);ctx.lineTo(-s*.05,s*.29);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(s*.10,s*.29);ctx.lineTo(s*.17,s*.42);ctx.lineTo(s*.22,s*.25);ctx.closePath();ctx.fill();ctx.restore();

    ctx.save();ctx.strokeStyle="rgba(255,117,51,.88)";ctx.lineWidth=Math.max(1.4,s*.027);ctx.shadowColor="#ff5425";ctx.shadowBlur=reduced?0:8;
    ctx.beginPath();ctx.moveTo(-s*.78,-s*.29);ctx.lineTo(-s*.59,-s*.10);ctx.lineTo(-s*.67,s*.10);ctx.stroke();
    ctx.beginPath();ctx.moveTo(s*.78,-s*.29);ctx.lineTo(s*.59,-s*.10);ctx.lineTo(s*.67,s*.10);ctx.stroke();ctx.restore();
    plate([[-1.02,-.43],[-1.27,-.78],[-.76,-.66],[-.64,-.38]],"#b18a66","#251611");
    plate([[1.02,-.43],[1.27,-.78],[.76,-.66],[.64,-.38]],"#886044","#251611");

    if(!reduced){for(var dust=0;dust<6;dust++){var ph=run*1.6+dust*1.7,dx=Math.sin(ph)*s*(.72+(dust%3)*.2),dy=s*(1.22+(dust%2)*.1)+Math.cos(ph)*4;
        ctx.globalAlpha=.28+(dust%3)*.09;ctx.fillStyle=dust%2?"#c16b42":"#78604b";ctx.beginPath();ctx.arc(dx,dy,s*(.025+(dust%3)*.012),0,Math.PI*2);ctx.fill();}}
    ctx.restore();
}

function drawLivingStoneBoss() {
    var gurrenBossLock = window.__mbLS2RageFinaleActive === true ? null :
        (typeof window.MBGurrenGetBossLockPosition === "function"
            ? window.MBGurrenGetBossLockPosition(window.livingStoneSuperActive === true ? "stoneSuper" : "stone") : null);
    if (gurrenBossLock && livingStoneBoss) {
        livingStoneBoss.x = gurrenBossLock.x;
        livingStoneBoss.y = gurrenBossLock.y;
    }
    var b = livingStoneBoss;
    var pulse = 1.0 + Math.sin(performance.now() / 300) * 0.05;
    var size = b.size * pulse;
    var isPhase2 = (livingStoneState === "phase2") ||
        (typeof window !== "undefined" && window.livingStoneSuperActive === true &&
         window.__mbLS2GreenPhase === "chase");
    var isQTEPunch = (livingStoneState === "qte_punch");
    var isRageFinale = typeof window !== "undefined" &&
        window.livingStoneSuperActive === true && window.__mbLS2RageFinaleActive === true;
    var isFinal = finalSceneActive || isRageFinale;
    
    var bossShakeX = 0, bossShakeY = 0;
    if (qteBossShake > 0.5) {
        bossShakeX = (Math.random() - 0.5) * qteBossShake;
        bossShakeY = (Math.random() - 0.5) * qteBossShake;
    }
    if (isFinal && finalScenePhase === "laugh") {
        bossShakeY += finalLaughOffset;
    }
    
    var damage = isQTEPunch ? qteBossDamageLevel : 0;

    if (typeof window !== "undefined" && window.livingStoneSuperActive === true &&
        window.__mbLS2RunnerActive === true && window.__mbLS2GreenPhase === "chase") {
        drawLivingStonePrimeChaseModel(b, bossShakeX, bossShakeY);
        return;
    }

    ctx.save();
    ctx.translate(b.x + bossShakeX, b.y + bossShakeY);
    ctx.rotate(Math.sin(b.rotation) * 0.05);
    
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.35, 0, Math.PI * 2);
    ctx.fill();
    
    var grad = ctx.createRadialGradient(-size * 0.3, -size * 0.3, 1, 0, 0, size * 1.5);
    if (livingStoneBossFlash > 0) {
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(1, "#ff8800");
    } else if (isPhase2 || isFinal) {
        grad.addColorStop(0, "#c09070");
        grad.addColorStop(0.5, "#8B4a30");
        grad.addColorStop(1, "#3a1808");
    } else {
        grad.addColorStop(0, "#b89878");
        grad.addColorStop(0.5, "#8B7355");
        grad.addColorStop(1, "#4a3828");
    }
    ctx.fillStyle = grad;
    
    var sides = 8;
    ctx.beginPath();
    for (var i = 0; i < sides; i++) {
        var ang = (i / sides) * Math.PI * 2;
        var rad = size * (0.9 + Math.sin(i * 1.7) * 0.15);
        var px = Math.cos(ang) * rad;
        var py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    
    ctx.save();
    ctx.clip();
    
    var texPoints = (isPhase2 || isFinal) ? stoneTexturePhase2 : stoneTexturePoints;
    for (var i = 0; i < texPoints.length; i++) {
        var tp = texPoints[i];
        if (tp.type === "spot" || tp.type === "grain" || tp.type === "burn" || tp.type === "glow") {
            var x = Math.cos(tp.angle) * size * tp.dist;
            var y = Math.sin(tp.angle) * size * tp.dist;
            if (tp.type === "burn") ctx.fillStyle = "rgba(20, 8, 3, " + tp.alpha + ")";
            else if (tp.type === "glow") ctx.fillStyle = "rgba(255, 100, 20, " + tp.alpha + ")";
            else ctx.fillStyle = "rgba(60, 40, 25, " + tp.alpha + ")";
            ctx.beginPath();
            ctx.arc(x, y, tp.size * (size / 40), 0, Math.PI * 2);
            ctx.fill();
        } else if (tp.type === "vein" || tp.type === "crack") {
            ctx.strokeStyle = (tp.type === "crack") ? "rgba(20, 8, 3, " + tp.alpha + ")" : "rgba(60, 40, 25, " + tp.alpha + ")";
            ctx.lineWidth = tp.w;
            ctx.beginPath();
            ctx.moveTo(Math.cos(tp.a1) * size * tp.r1, Math.sin(tp.a1) * size * tp.r1);
            ctx.lineTo(Math.cos(tp.a2) * size * tp.r2, Math.sin(tp.a2) * size * tp.r2);
            ctx.lineTo(Math.cos(tp.a3) * size * tp.r3, Math.sin(tp.a3) * size * tp.r3);
            ctx.stroke();
        }
    }
    
    ctx.restore();
    
    ctx.strokeStyle = "#2a1810";
    ctx.lineWidth = 4;
    ctx.stroke();
    
    if ((isPhase2 || isFinal) && finalCracksLevel > 0) {
        ctx.strokeStyle = "#1a0808";
        ctx.lineWidth = 3;
        ctx.shadowColor = "#ff2200";
        ctx.shadowBlur = 8;
        var crackCount = 8 + Math.floor(finalCracksLevel * 8);
        for (var i = 0; i < crackCount; i++) {
            var a1 = (i / crackCount) * Math.PI * 2 + 0.3;
            // Фиксированная геометрия: трещины не перескакивают каждый кадр.
            var a2 = a1 + 0.88 + ((i * 3) % 5) * 0.075;
            var a3 = a2 + 0.62 + ((i * 7) % 4) * 0.055;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a1) * size * 0.15, Math.sin(a1) * size * 0.15);
            var mx = Math.cos(a2) * size * 0.5, my = Math.sin(a2) * size * 0.5;
            ctx.lineTo(mx, my);
            ctx.lineTo(Math.cos(a3) * size * 0.85, Math.sin(a3) * size * 0.85);
            ctx.stroke();
            if (i % 2 === 0) {
                ctx.beginPath();
                ctx.moveTo(mx, my);
                var branchAngle = a2 + 0.92 + ((i * 5) % 6) * 0.11;
                ctx.lineTo(mx + Math.cos(branchAngle) * size * 0.2, my + Math.sin(branchAngle) * size * 0.2);
                ctx.stroke();
            }
        }
        ctx.shadowBlur = 0;
    }
    
    if (isQTEPunch && damage > 0) {
        var dCracks = Math.floor(damage * 12);
        ctx.strokeStyle = "rgba(255, 100, 0, " + (0.6 + damage * 0.4) + ")";
        ctx.lineWidth = 3;
        ctx.shadowColor = "#ff4400";
        ctx.shadowBlur = 10;
        for (var i = 0; i < dCracks; i++) {
            var a3 = (i / dCracks) * Math.PI * 2 + performance.now() / 1000;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a3) * size * 0.2, Math.sin(a3) * size * 0.2);
            for (var k = 1; k <= 4; k++) {
                var t = k / 4;
                var r = size * (0.2 + t * 0.7);
                ctx.lineTo(Math.cos(a3 + (Math.random() - 0.5) * 0.3) * r, Math.sin(a3 + (Math.random() - 0.5) * 0.3) * r);
            }
            ctx.stroke();
        }
        ctx.shadowBlur = 0;
    }
    
    var eyeColor = (isPhase2 || isFinal) ? "#ff0000" : "#ffaa00";
    if (isQTEPunch) eyeColor = "#ff0000";
    ctx.fillStyle = eyeColor;
    ctx.shadowColor = eyeColor;
    ctx.shadowBlur = (isPhase2 || isFinal) ? 25 : 15;
    var eyeOX = size * 0.3, eyeOY = -size * 0.15, eyeS = size * 0.12;
    if (isFinal && finalScenePhase === "surprised") eyeS *= 1.62;
    if (isQTEPunch && damage > 0.5) eyeS *= (1 - (damage - 0.5) * 0.5);
    ctx.beginPath();
    ctx.arc(-eyeOX, eyeOY, eyeS, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(eyeOX, eyeOY, eyeS, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#000000";
    ctx.shadowBlur = 0;
    var pupOff = (isQTEPunch ? damage : 0) * size * 0.08;
    ctx.beginPath();
    ctx.arc(-eyeOX + pupOff, eyeOY, eyeS * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(eyeOX + pupOff, eyeOY, eyeS * 0.4, 0, Math.PI * 2);
    ctx.fill();
    
    if (isPhase2 || isFinal) {
        ctx.strokeStyle = "#1a0808";
        ctx.lineWidth = 8;
        ctx.lineCap = "round";
        ctx.shadowColor = "#ff0000";
        ctx.shadowBlur = 18;
        var surprised = isFinal && finalScenePhase === "surprised";
        var bSq = surprised ? 0.78 : 1 + (isQTEPunch ? damage * 0.3 : 0);
        var bY = eyeOY - size * (surprised ? 0.51 : 0.4);
        ctx.beginPath();
        ctx.moveTo(-size * 0.55 * bSq, bY - size * 0.08);
        ctx.lineTo(-size * 0.1 * bSq, bY + size * 0.12);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(size * 0.55 * bSq, bY - size * 0.08);
        ctx.lineTo(size * 0.1 * bSq, bY + size * 0.12);
        ctx.stroke();
        ctx.lineCap = "butt";
        ctx.shadowBlur = 0;
    }
    
    if (isFinal && finalScenePhase === "laugh") {
        // Широкий рот и зубы появляются только на репликах со смехом.
        ctx.fillStyle = "#1a0808";
        ctx.beginPath();
        var laughW = size * 0.6 * (1 + Math.abs(Math.sin(finalSceneTimer / 8)) * 0.15);
        var laughH = size * 0.33 * (1 + Math.abs(Math.sin(finalSceneTimer / 8)) * 0.2);
        ctx.ellipse(0, size * 0.3, laughW, laughH, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        for (var i = 0; i < 5; i++) {
            var tx = -laughW + (i + 0.5) * (laughW * 2 / 5);
            ctx.fillRect(tx - 2, size * 0.3 - laughH + 2, 4, 5);
        }
    } else if (isFinal && finalScenePhase === "surprised") {
        // Короткое немое "О" в момент последнего удара.
        ctx.fillStyle = "#160706";
        ctx.beginPath();
        ctx.ellipse(0, size * 0.34, size * 0.145, size * 0.19, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,205,185,.72)";
        ctx.beginPath();
        ctx.ellipse(0, size * 0.34, size * 0.055, size * 0.075, 0, 0, Math.PI * 2);
        ctx.fill();
    } else if ((isFinal && finalScenePhase === "talk") ||
        (isRageFinale && window.__mbLS2RageDialogueActive === true &&
            String(window.__mbLS2RageDialogueSpeaker || "СУПЕР ЖИВОЙ КАМЕНЬ ПРАЙМ").indexOf("КАМЕНЬ") >= 0)) {
        // Во время речи рот открывается и закрывается по слогам.
        var talkPulse = Math.max(0, Math.sin((isRageFinale ? performance.now() / 16 : finalSceneTimer) / 5.4));
        var talkW = size * (0.19 + talkPulse * 0.045);
        var talkH = size * (0.025 + talkPulse * 0.095);
        ctx.fillStyle = "#1a0808";
        ctx.beginPath();
        ctx.ellipse(0, size * 0.3, talkW, talkH, 0, 0, Math.PI * 2);
        ctx.fill();
        if (talkPulse > 0.72) {
            ctx.fillStyle = "rgba(255,235,219,.82)";
            ctx.fillRect(-talkW * .48, size * .3 - talkH * .45, talkW * .96, Math.max(1.2, size * .035));
        }
    } else if (isRageFinale) {
        // Tight downturned mouth: Prime stays visibly furious between phrases.
        ctx.strokeStyle = "#160706";
        ctx.lineWidth = Math.max(2.5, size * .075);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-size * .25, size * .31);
        ctx.quadraticCurveTo(0, size * .17, size * .25, size * .31);
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,95,54,.82)";
        ctx.lineWidth = Math.max(1, size * .025);
        ctx.beginPath();
        ctx.moveTo(-size * .18, size * .36);
        ctx.lineTo(size * .18, size * .36);
        ctx.stroke();
        ctx.lineCap = "butt";
    } else if (isFinal) {
        // В паузах рот закрыт, вместо постоянно открытого овала остаётся тонкая линия.
        ctx.strokeStyle = "#32170f";
        ctx.lineWidth = Math.max(1.4, size * .035);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-size * .17, size * .3);
        ctx.quadraticCurveTo(0, size * .34, size * .17, size * .3);
        ctx.stroke();
        ctx.lineCap = "butt";
    }
    
    ctx.restore();
}

function drawLivingStoneDefaultHeart(targetCtx, x, y, size, alpha) {
    var c = targetCtx || ctx;
    if (!c) return;
    var scale = Math.max(0.1, Number(size) || 11) / 11;
    c.save();
    c.translate(Number(x) || 0, Number(y) || 0);
    c.scale(scale, scale);
    c.globalAlpha *= alpha == null ? 1 : Math.max(0, Math.min(1, Number(alpha) || 0));
    var glow = c.createRadialGradient(0, 0, 1, 0, 0, 24);
    glow.addColorStop(0, "rgba(255,100,100,.62)");
    glow.addColorStop(1, "rgba(255,0,0,0)");
    c.fillStyle = glow;
    c.beginPath(); c.arc(0, 0, 24, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#ec1d2c";
    c.strokeStyle = "#ffd1d1";
    c.lineWidth = 1.5;
    c.shadowColor = "#ff1b35";
    c.shadowBlur = window.__mbLS2SkinStripActive && window.MBShouldReduceBossEffects && window.MBShouldReduceBossEffects() ? 0 : 12;
    c.beginPath();
    c.moveTo(0, 13);
    c.bezierCurveTo(-3, 10, -15, 1, -13, -7);
    c.bezierCurveTo(-12, -16, -3, -17, 0, -9);
    c.bezierCurveTo(4, -17, 13, -15, 13, -7);
    c.bezierCurveTo(15, 1, 4, 10, 0, 13);
    c.closePath();
    c.fill(); c.stroke();
    c.restore();
}
window.MBDrawLivingStoneDefaultHeart = drawLivingStoneDefaultHeart;

function drawLivingStonePlayer(forceTuskEscape) {
    if (window.__mbLS2SkinStripActive === true && forceTuskEscape !== true) return;
    if (window.__mbGERTrainingMode && forceTuskEscape !== true) return;
    var rageHeartSequence = window.__mbLS2RageFinaleActive === true;
    var gurrenRider = !rageHeartSequence && typeof window.MBGurrenGetRiderPosition === "function"
        ? window.MBGurrenGetRiderPosition(window.livingStoneSuperActive === true ? "stoneSuper" : "stone") : null;
    if (gurrenRider && livingStonePlayer) {
        livingStonePlayer.x = gurrenRider.x;
        livingStonePlayer.y = gurrenRider.y;
    }
    var p = livingStonePlayer;
    if (!rageHeartSequence && typeof window.MBJohnnyHorseIsMounted === "function" &&
        window.MBJohnnyHorseIsMounted()) return;
    var tuskEscapeContextType = window.livingStoneSuperActive === true ? "stoneSuper" : "stone";
    if (typeof window.MBJohnnyTuskEscapeNeedsForeground === "function" &&
        window.MBJohnnyTuskEscapeNeedsForeground(tuskEscapeContextType) && forceTuskEscape !== true) return;
    if (!rageHeartSequence && livingStoneInvulnTimer > 0 &&
        Math.floor(livingStoneInvulnTimer / 4) % 2 === 0 &&
        !(typeof window.MBJohnnyTuskEscapeNeedsForeground === "function" &&
          window.MBJohnnyTuskEscapeNeedsForeground(tuskEscapeContextType))) return;
    var tuskStoneDrawX = p.x, tuskStoneDrawY = p.y;
    if (typeof window.MBJohnnyTuskEscapeGetVisiblePlayerPosition === "function") {
        var tuskStoneDrawPosition = window.MBJohnnyTuskEscapeGetVisiblePlayerPosition(
            tuskEscapeContextType, p.x, p.y, Number(p.size) || 12
        );
        if (tuskStoneDrawPosition) {
            tuskStoneDrawX = tuskStoneDrawPosition.x;
            tuskStoneDrawY = tuskStoneDrawPosition.y;
        }
    }
    // During the shared Prime chase, draw the real Star only when it is not mounted as a vehicle.
    if (livingStoneState === "chase" && typeof window !== "undefined" &&
        window.__mbLivingStoneChaseStarAid === true &&
        window.__mbLivingStoneStarMounted !== true &&
        typeof window.MBDrawWaystarCompanion === "function") {
        try {
            window.MBDrawWaystarCompanion(p.x + Math.sin(performance.now() / 170) * 3, p.y + 25, 22);
        } catch (e) {}
    }
    ctx.save();
    ctx.translate(tuskStoneDrawX, tuskStoneDrawY);
    if (window.livingStoneSuperActive === true && window.__mbLS2SecretSkinStripped === true) {
        drawLivingStoneDefaultHeart(ctx, 0, 0, 11, 1);
        ctx.restore();
        return;
    }
    if (!rageHeartSequence && typeof _superState !== "undefined" && _superState.gurrenTransformed) {
        var gurrenScale = typeof window.MBGurrenGetTransformScale === "function" ? window.MBGurrenGetTransformScale() : 1.5;
        var gurrenLevel = typeof window.MBGurrenGetActiveLevel === "function" ? window.MBGurrenGetActiveLevel() : 1;
        if (gurrenLevel === 2) {
            if (typeof window.MBDrawGurrenForm2Model === "function")
                window.MBDrawGurrenForm2Model(ctx,0,0,12,gurrenScale,0);
            ctx.restore();
            return;
        }
        if (gurrenLevel === 1 && typeof window.MBDrawGurrenForm1Model === "function" &&
            window.MBDrawGurrenForm1Model(ctx,0,0,12,gurrenScale,0)) {
            ctx.restore();
            return;
        }
        ctx.scale(gurrenScale, gurrenScale);
    }
    var markCardName = typeof getSecretHeartMainCardName === "function" ? getSecretHeartMainCardName() : "";
    if ((markCardName === "Император Марк" || markCardName === "Антиспиральщик" || markCardName === "Анти-спираль" || markCardName === "Такаба" || markCardName === "Бог Усопп" || markCardName === "Деку (100%)" || markCardName === "Джонни Джостар (Tusk Act 4)") && typeof drawSecretHeartTexture === "function" &&
        drawSecretHeartTexture(ctx, 0, 0, 12, markCardName, {rotation:0, damaged: Date.now() < livingStoneHeartDamageFlashUntil})) {
        if (typeof window.MBDrawGurrenHeadDrill === "function") window.MBDrawGurrenHeadDrill(ctx, 0, 0, 1);
        ctx.restore();
        return;
    }
    var superGreen = typeof window !== "undefined" && window.livingStoneSuperActive &&
        window.__mbLS2GreenPhase === "green";
    if (superGreen) {
        var pulse = 1 + Math.sin(performance.now()/90)*0.12;
        var glow = ctx.createRadialGradient(0,0,2,0,0,32*pulse);
        glow.addColorStop(0,"rgba(105,255,151,.72)");
        glow.addColorStop(.55,"rgba(30,255,101,.27)");
        glow.addColorStop(1,"rgba(0,255,80,0)");
        ctx.fillStyle=glow; ctx.beginPath(); ctx.arc(0,0,32*pulse,0,Math.PI*2); ctx.fill();
        var heartGrad=ctx.createLinearGradient(-12,-13,12,13);
        heartGrad.addColorStop(0,"#e6ffed"); heartGrad.addColorStop(.38,"#62ff91"); heartGrad.addColorStop(1,"#087b36");
        ctx.fillStyle=heartGrad; ctx.strokeStyle="#e8fff0"; ctx.lineWidth=1.5;
        ctx.shadowColor="#3aff80"; ctx.shadowBlur=18;
        ctx.beginPath(); ctx.moveTo(0,13);
        ctx.bezierCurveTo(-3,10,-15,1,-13,-7);
        ctx.bezierCurveTo(-12,-16,-3,-17,0,-9);
        ctx.bezierCurveTo(4,-17,13,-15,13,-7);
        ctx.bezierCurveTo(15,1,4,10,0,13);
        ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.shadowBlur=0;
        ctx.fillStyle="rgba(255,255,255,.92)";
        ctx.beginPath(); ctx.ellipse(-5,-8,2.2,3.3,-.35,0,Math.PI*2); ctx.fill();
    } else {
        if (qtePlayerAngry && qteCinematicPhase === "angry") {
            var pa = 1.0 + Math.sin(performance.now() / 80) * 0.3;
            var ag = ctx.createRadialGradient(0, 0, 5, 0, 0, 40 * pa);
            ag.addColorStop(0, "rgba(255,50,50,0.8)");
            ag.addColorStop(0.5, "rgba(255,0,0,0.4)");
            ag.addColorStop(1, "rgba(255,0,0,0)");
            ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(0, 0, 40 * pa, 0, Math.PI * 2); ctx.fill();
            for (var i = 0; i < 4; i++) {
                var ang = Math.random() * Math.PI * 2;
                ctx.strokeStyle = "#ff2222"; ctx.lineWidth = 3;
                ctx.shadowColor = "#ff0000"; ctx.shadowBlur = 15;
                ctx.beginPath(); ctx.moveTo(0, 0);
                var lx = 0, ly = 0;
                for (var k = 0; k < 4; k++) {
                    ang += (Math.random() - 0.5) * 1.5;
                    lx += Math.cos(ang) * 8; ly += Math.sin(ang) * 8; ctx.lineTo(lx, ly);
                }
                ctx.stroke();
            }
        }
        var finalScale = 1;
        if (finalSceneActive && finalScenePhase === "pull_heart") finalScale = Math.max(0.2, 1 - finalSceneTimer / 240);
        ctx.scale(finalScale, finalScale);
        var secretName = (typeof getSecretHeartMainCardName === "function") ? getSecretHeartMainCardName() : "";
        if (!drawSecretHeartTexture(ctx, 0, 0, 11, secretName, {rotation:0})) {
            var gg = ctx.createRadialGradient(0, 0, 1, 0, 0, 22);
            gg.addColorStop(0, "rgba(255,100,100,0.6)"); gg.addColorStop(1, "rgba(255,0,0,0)");
            ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0,0,22,0,Math.PI*2); ctx.fill();
            ctx.fillStyle = "#ff2222"; ctx.shadowColor = "#ff0000"; ctx.shadowBlur = 10;
            var hs=11; ctx.beginPath(); ctx.moveTo(0,hs*.7);
            ctx.bezierCurveTo(-hs*1.3,-hs*.2,-hs*.7,-hs,0,-hs*.3);
            ctx.bezierCurveTo(hs*.7,-hs,hs*1.3,-hs*.2,0,hs*.7);
            ctx.closePath(); ctx.fill(); ctx.shadowBlur=0;
        }
        ctx.fill();
    }
    if (typeof window.MBDrawGurrenHeadDrill === "function") window.MBDrawGurrenHeadDrill(ctx, 0, 0, 1);
    ctx.restore();
}

function drawLivingStoneHpBars() {
    var barW = 360, barH = 14, x = 20, y = 8;
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(x - 4, y - 4, barW + 8, barH + 8);
    ctx.fillStyle = "#2a1a00";
    ctx.fillRect(x, y, barW, barH);
    var ratio = Math.max(0, livingStoneBossHp / livingStoneBossMaxHp);
    var hpW = barW * ratio;
    var hg = ctx.createLinearGradient(x, y, x, y + barH);
    if (livingStoneState === "phase2") {
        hg.addColorStop(0, "#ff8800");
        hg.addColorStop(1, "#cc2200");
    } else {
        hg.addColorStop(0, "#a08060");
        hg.addColorStop(1, "#5a4030");
    }
    ctx.fillStyle = hg;
    ctx.shadowColor = livingStoneState === "phase2" ? "#ff4400" : "#8B7355";
    ctx.shadowBlur = 10;
    ctx.fillRect(x, y, hpW, barH);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#8B7355";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, barW, barH);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.shadowColor = "#000";
    ctx.shadowBlur = 3;
    ctx.fillText(livingStoneBossHp + " / " + livingStoneBossMaxHp, x + barW / 2, y + barH - 3);
    ctx.restore();
    var y2 = 480;
    var horseMounted = typeof window.MBJohnnyHorseIsMounted === "function" && window.MBJohnnyHorseIsMounted();
    var playerBarW = horseMounted ? 174 : barW;
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(x - 4, y2 - 4, playerBarW + 8, 20);
    ctx.fillStyle = "#2a0000";
    ctx.fillRect(x, y2, playerBarW, 12);
    var baseMax = Math.max(1, Number(livingStonePlayerBaseMaxHp) || Number(livingStonePlayerMaxHp) || 1);
    var currentMax = Math.max(0, Math.min(baseMax, Number(livingStonePlayerMaxHp) || 0));
    var currentHp = Math.max(0, Math.min(currentMax, Number(livingStonePlayerHp) || 0));
    // The cut is anchored to the RIGHT edge. As max HP is reduced,
    // the cut grows right-to-left and the remaining max-HP track shortens from the right.
    var scarW = playerBarW * ((baseMax - currentMax) / baseMax);
    var remainingX = x;
    var remainingBarW = Math.max(0, barW - scarW);
    var scarX = x + remainingBarW;
    var healthRatio = currentMax > 0 ? currentHp / currentMax : 0;
    var greenW = remainingBarW * healthRatio;
    var hpColor = healthRatio > 0.3 ? "#00ff66" : "#ff3333";

    // First draw the remaining maximum-HP capacity as a full track.
    // It starts filled at encounter start and loses 1% from its RIGHT edge
    // whenever the permanent max-HP cut grows by another 1%.
    ctx.fillStyle = "#a51f2b";
    ctx.fillRect(remainingX, y2, remainingBarW, 12);

    // Current HP is the brighter layer inside that remaining capacity.
    // Taking normal damage shortens this bright fill without changing the cut track.
    ctx.fillStyle = hpColor;
    ctx.shadowColor = hpColor;
    ctx.shadowBlur = 8;
    ctx.fillRect(remainingX, y2, greenW, 12);
    ctx.shadowBlur = 0;

    // The permanently removed maximum HP grows inward from the RIGHT edge.
    if (scarW > 0.1) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(scarX, y2, scarW, 12);
        ctx.clip();
        ctx.fillStyle = "rgba(255, 70, 70, 0.28)";
        ctx.fillRect(scarX, y2, scarW, 12);
        ctx.strokeStyle = "rgba(255, 120, 110, 0.82)";
        ctx.lineWidth = 2;
        for (var hatchX = scarX - 12; hatchX < scarX + scarW + 12; hatchX += 9) {
            ctx.beginPath();
            ctx.moveTo(hatchX, y2 + 13);
            ctx.lineTo(hatchX + 15, y2 - 1);
            ctx.stroke();
        }
        ctx.restore();
    }
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y2, playerBarW, 12);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.shadowColor = "#000";
    ctx.shadowBlur = 3;
    ctx.fillText(Math.ceil(currentHp) + " / " + Math.ceil(currentMax), x + playerBarW / 2, y2 + 10);
    ctx.restore();
    if (horseMounted && typeof window.MBDrawJohnnyHorseHud === "function") window.MBDrawJohnnyHorseHud(ctx, 206, y2 - 4, 174, 16, 4);
}

function drawQTEOverlay() {
    ctx.save();
    ctx.font = "bold 28px Impact, Arial Black, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#ff0000";
    ctx.lineWidth = 4;
    ctx.shadowColor = "#ff0000";
    ctx.shadowBlur = 20;
    var tm = performance.now() / 1000;
    var sc = 1.0 + Math.sin(tm * 4) * 0.05;
    ctx.translate(200, 80);
    ctx.scale(sc, sc);
    ctx.strokeText("STANDING HERE", 0, 0);
    ctx.fillText("STANDING HERE", 0, 0);
    ctx.restore();
    ctx.save();
    ctx.font = "bold 24px Impact, Arial Black, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#ff0000";
    ctx.lineWidth = 3;
    ctx.shadowColor = "#ff0000";
    ctx.shadowBlur = 15;
    ctx.fillText("I REALIZE", 200, 115);
    ctx.restore();
    if (livingStoneState === "qte_intro") {
        ctx.save();
        ctx.font = "bold 16px monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffdd00";
        ctx.shadowColor = "#ffdd00";
        ctx.shadowBlur = 15;
        var bl = Math.floor(performance.now() / 300) % 2 === 0;
        if (bl) ctx.fillText("ПРИГОТОВЬСЯ...", 200, 460);
        ctx.restore();
    } else if (livingStoneState === "qte_punch") {
        var bW = 300, bH = 20, bX = 50, bY = 430;
        var pr = Math.min(1, qteClicks / qteClickTarget);
        ctx.save();
        ctx.fillStyle = "rgba(0,0,0,0.7)";
        ctx.fillRect(bX - 4, bY - 4, bW + 8, bH + 8);
        ctx.fillStyle = "#1a0000";
        ctx.fillRect(bX, bY, bW, bH);
        var g = ctx.createLinearGradient(bX, 0, bX + bW, 0);
        g.addColorStop(0, "#ff0000");
        g.addColorStop(0.5, "#ff4400");
        g.addColorStop(1, "#ffdd00");
        ctx.fillStyle = g;
        ctx.shadowColor = "#ff4400";
        ctx.shadowBlur = 15;
        ctx.fillRect(bX, bY, bW * pr, bH);
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.strokeRect(bX, bY, bW, bH);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 14px monospace";
        ctx.textAlign = "center";
        ctx.shadowColor = "#000";
        ctx.shadowBlur = 3;
        ctx.fillText(qteClicks + " / " + qteClickTarget, bX + bW / 2, bY + bH / 2 + 5);
        ctx.restore();
        ctx.save();
        ctx.font = "bold 22px Impact, Arial Black, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#ff0000";
        ctx.lineWidth = 3;
        ctx.shadowColor = "#ff0000";
        ctx.shadowBlur = 20;
        var bl2 = Math.floor(performance.now() / 150) % 2 === 0;
        if (bl2) ctx.fillText("НАЖИМАЙ!", 200, 470);
        ctx.restore();
    } else if (livingStoneState === "qte_finish") {
        ctx.save();
        ctx.font = "bold 24px Impact, Arial Black, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#888888";
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = 3;
        ctx.shadowColor = "#000000";
        ctx.shadowBlur = 10;
        ctx.fillText("БЕСПОЛЕЗНО...", 200, 440);
        ctx.restore();
    }
}

// Экспорт первой формы Живого Камня для сюжетной кат-сцены.
// Рендерит ту же модель, что используется у босса 200-й волны, фаза 1.
window.MBDrawLivingStoneBaseModel = function (targetCtx, now, reduced) {
    if (!targetCtx || typeof drawLivingStoneBoss !== "function") return false;
    var oldCtx = ctx;
    var oldBoss = livingStoneBoss;
    var oldState = livingStoneState;
    var oldBossFlash = livingStoneBossFlash;
    var oldFinalActive = finalSceneActive;
    var oldFinalPhase = finalScenePhase;
    var oldFinalTimer = finalSceneTimer;
    var oldCracks = finalCracksLevel;
    var oldLaugh = finalLaughOffset;
    var oldQteShake = qteBossShake;
    var oldQteDamage = qteBossDamageLevel;
    var oldSuperActive = window.livingStoneSuperActive;
    var oldGreenPhase = window.__mbLS2GreenPhase;
    var oldLock = window.MBGurrenGetBossLockPosition;
    try {
        ctx = targetCtx;
        if (typeof oldLock === "function") window.MBGurrenGetBossLockPosition = null;
        window.livingStoneSuperActive = false;
        window.__mbLS2GreenPhase = "normal";
        livingStoneBoss = { x: 200, y: 128, size: 40, vx: 0, rotation: 0 };
        livingStoneState = "phase1";
        livingStoneBossFlash = 0;
        finalSceneActive = false;
        finalScenePhase = "idle";
        finalSceneTimer = (Number(now) || 0) / 16;
        finalCracksLevel = 0;
        finalLaughOffset = 0;
        qteBossShake = 0;
        qteBossDamageLevel = 0;
        drawLivingStoneBoss();
        return true;
    } catch (e) {
        console.error("[LS FINALE] Не удалось отрисовать первую форму Живого Камня:", e);
        return false;
    } finally {
        ctx = oldCtx;
        livingStoneBoss = oldBoss;
        livingStoneState = oldState;
        livingStoneBossFlash = oldBossFlash;
        finalSceneActive = oldFinalActive;
        finalScenePhase = oldFinalPhase;
        finalSceneTimer = oldFinalTimer;
        finalCracksLevel = oldCracks;
        finalLaughOffset = oldLaugh;
        qteBossShake = oldQteShake;
        qteBossDamageLevel = oldQteDamage;
        window.livingStoneSuperActive = oldSuperActive;
        window.__mbLS2GreenPhase = oldGreenPhase;
        if (typeof oldLock === "function") window.MBGurrenGetBossLockPosition = oldLock;
    }
};

// ========== ЭКСПОРТ ==========
window.startLivingStoneFight = startLivingStoneFight;
window.stopLivingStoneFight = stopLivingStoneFight;
window.preloadQTEMusic = preloadQTEMusic;

window.getLSPlayer = function() { return livingStonePlayer; };
window.getLSPlayerHp = function() { return livingStonePlayerHp; };
window.getLSBossHp = function() { return livingStoneBossHp; };
window.getLSActive = function() { return livingStoneActive; };
window.getLSState = function() { return livingStoneState; };
window.applyArenaDamageLS = function() {};  // заглушка
window.damageLivingStonePlayer = damageLivingStonePlayer;
window.initLSSupers = initLSSupers;

// ★ ДЛЯ JOYSTICK.JS ★
window.MBGetLivingStoneSteelBallSkillState = function () {
    if (!livingStoneActive) return null;
    var stateName = String(livingStoneState || "");
    return {
        id: "livingStone:" + String(livingStoneEncounterGeneration),
        bullets: livingStoneBullets,
        playerX: Number(livingStonePlayer && livingStonePlayer.x) || 200,
        playerY: Number(livingStonePlayer && livingStonePlayer.y) || 450,
        bossX: Number(livingStoneBoss && livingStoneBoss.x),
        bossY: Number(livingStoneBoss && livingStoneBoss.y),
        playerHp: Number(livingStonePlayerHp) || 0,
        ended: !livingStoneActive || stateName === "victory" ||
            stateName === "defeat",
        prepareGoldenBall: function (projectile, weapon) {
            projectile.damage = Math.max(1, 4 * (Number(weapon && weapon.damageMult) || 1));
            if (lsActiveMod && lsActiveMod.type === 5) {
                projectile.size = Math.max(1, Number(projectile.size) || 13) * 1.25;
            }
            if (lsActiveMod && lsActiveMod.type === 2) {
                projectile.homing = true;
                projectile.homingSpeed = Math.max(0.05, Number(projectile.homingSpeed) || 0.05);
            }
            return true;
        }
    };
};
window.getLivingStoneActive = function() { return livingStoneActive; };
window.getLivingStoneState  = function() { return livingStoneState; };
window.MBLivingStoneClearBossAttacks = function() {
    livingStoneAttacks.length = 0;
    activeGravityWell = false;
};

console.log("[LIVING STONE] v8.0 + ФИКС СУПЕРОВ (Гароу стоп, Антиспиральщик, урон, заморозка)");


// Made in Heaven speeds up Living Stone enemy attack simulation.
(function () {
    if (window.__mbPucciLivingStoneTimePatch) return;
    window.__mbPucciLivingStoneTimePatch = true;
    var carries = Object.create(null);
    ["updateLivingStoneBoss", "updateLivingStoneAttacks", "updateLivingStoneBullets"].forEach(function (name) {
        var original = window[name];
        if (typeof original !== "function") return;
        window[name] = function () {
            var mult = window.MBPucciIsMadeInHeavenActive && window.MBPucciIsMadeInHeavenActive()
                ? window.MBPucciGetWorldTimeMultiplier() : 1;
            carries[name] = (carries[name] || 0) + Math.max(0, mult - 1);
            var extra = Math.floor(carries[name]);
            carries[name] -= extra;
            var result;
            for (var i = 0; i <= Math.min(10, extra); i++) result = original.apply(this, arguments);
            return result;
        };
    });
})();
