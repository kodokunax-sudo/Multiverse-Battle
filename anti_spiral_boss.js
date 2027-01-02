// ============================================================
// АНТИСПИРАЛЬЩИК — УНИКАЛЬНЫЙ БОСС 1500 ВОЛНЫ
// Отдельный бой по архитектуре Путеводной Звезды / Живого Камня / RWB.
// ============================================================
(function () {
    if (window._antiSpiralBossLoaded) return;
    window._antiSpiralBossLoaded = true;

    let asActive = false;
    let asGraphicsChoicePending = false;
    let asState = "idle";
    let asAnimFrame = null;
    let asCanvasRenderScale = 1;
    let asOriginalCanvasResolution = null;
    let asPotatoCanvasResolutionActive = false;
    // Full PC and phone-light profiles use native RAF, avoiding repeated full-canvas
    // renders during FPS-FIX catch-up. Simulation time is accumulated below.
    let asUsesDirectRAF = false;
    let asDirectNativeLastTimestamp = null;
    let asDirectNativeAccumulator = 0;
    const AS_DIRECT_MAX_CATCHUP_FRAMES = 12;
    const AS_DIRECT_MAX_CATCHUP_MS = (1000 / 60) * AS_DIRECT_MAX_CATCHUP_FRAMES;
    let asMusic = null;
    let asMusicSource = null;
    let asMusicFallbackTried = false;
    let asMusicFallbackSource = null;
    let asBossHp = 0;
    let asBossMaxHp = 0;
    // Keep damage based on the previous HP scale, so the +35% HP is a real durability increase.
    let asBossDamageScaleHp = 0;
    let asPlayerHp = 220;
    let asPlayerMaxHp = 220;
    let asPlayer = { x: 200, y: 430, vx: 0, vy: 0, size: 12, invuln: 0, grounded: true };
    let asSuperSpeedMult = 1;
    let asBoss = { x: 200, y: 135, size: 48, rotation: 0, pulse: 0, flash: 0 };
    const AS_ANTISPIRAL_MODEL_SCALE = 0.7;
    const AS_ANTISPIRAL_HITBOX_RADIUS = 42;
    const AS_ANTISPIRAL_HITBOX_CENTER_Y = 4;
    let asAttacks = [];
    let asParticles = [];
    // Persistent Mugann state is separate from timed attack-pattern hazards.
    let asMuganns = [];
    let asMugannBullets = [];
    let asMugannShards = [];
    let asMugannExplosions = [];
    let asLastMugannExplosionSoundAt = 0;
    let asTexts = [];
    let asKeys = Object.create(null);
    let asPointer = { down: false, x: 0, y: 0, id: null };
    let asPointerChargeMode = false;
    let asAimMode = false;
    let asAimCursor = { x: 200, y: 260 };
    let asSlowUntilReal = 0;
    let asTimeScale = 1;
    let asPreviousTimeScale = 1;
    let asGameClock = 0;
    let asLastRafTimestamp = null;
    let asClockReady = false;
    let asPlatforms = [];
    let asSeals = [];
    let asFramePlatformCache = [];
    let asFrameSafePlatformIndex = -1;
    let asLastControlUiUpdateAt = 0;
    let asDrillShots = [];
    let asChargeFrames = 0;
    let asCharging = false;
    let asLastDamageAt = 0;
    let asHeartDamageFlashUntil = 0;
    let asNextShotAt = 0;
    let asMiniCooldownUntil = 0;
    let asMiniStartedAt = 0;
    let asMiniIntroUntil = 0;
    let asMiniNextGravityAt = 0;
    let asMiniGravityIndex = 0;
    let asMiniCollected = 0;
    let asMiniSpirals = [];
    let asMiniSealActive = false;
    let asMiniSealArmed = false;
    let asMiniSealX = 200;
    let asMiniSealY = 260;
    let asMiniSealRadius = 19;
    let asMiniDeadline = 15000;
    let asMiniReturnPlayer = null;
    let asMiniLasers = [];
    let asMiniLaserHits = 0;
    let asMiniLasersEnabled = false;
    let asMiniNextLaserAt = 0;
    let asPlayerScaleMode = 1; // 0.5 = tiny, 1 = normal, 2 = giant
    let asPlayerSizeNextAt = 0;
    let asReassemblyEffectUntil = 0;
    let asBossExposed = 0;
    let asLabyrinthTimer = 0;
    let asUltimateActive = false;
    let asPatternSpawned = false;
    let asControls = null;
    let asHintElement = null;
    let asOriginalHint = "";
    let asShake = 0;
    let asFlash = 0;
    let asFlashColor = "#ffffff";
    let asFrame = 0;
    let asPattern = 0;
    let asPatternTimer = 0;
    let asPatternDraining = false;
    let asPatternVolleyCount = 0;
    let asLastArenaShift = 0;
    let asArenaWidth = 400;
    let asArenaHeight = 470;
    let asTargetWidth = 400;
    let asTargetHeight = 470;
    let asArenaLockUntil = 0;
    let asArenaWarpUntil = 0;
    let asLastArenaWarpCompact = false;
    let asCloneMode = false;
    let asClones = [];
    let asCloneUntil = 0;
    let asCloneNextShuffleAt = 0;
    let asClonePhase = "idle";
    let asCloneStageUntil = 0;
    let asGravityPull = 0.10;
    let asGravityDirection = 0; // 0 вниз, 1 влево, 2 вверх, 3 вправо
    let asGravityNextShiftAt = 0;
    let asGravityIntervalBand = -1;
    let asDreamOverlay = null;
    let asDreamWakeCount = 0;
    let asDreamEndingChoice = "";
    let asDreamChoiceSilenceMusic = false;
    let asDreamClickAudioContext = null;
    const AS_DREAM_WAKE_TAPS_REQUIRED = 15;
    let asGravityTransitionUntil = 0;
    let asBossApproachFrames = 0;
    const asGravityLabels = ["ВНИЗ", "ВЛЕВО", "ВВЕРХ", "ВПРАВО"];
    let asLastShot = 0;
    let asLastAttackSoundAt = 0;
    let asCinematicMusicTimer = null;
    let asWinPending = false;
    let asDefeatPending = false;
    let asBossDamageFlash = 0;
    let asPhase = 1;
    let asPocketDimensionClears = 0;
    let asPocketGateBlocked = false;
    let asPocketGateBlockedPhase = 0;
    let asPocketGateRedFlash = 0;
    let asPocketTransitionStart = 0;
    let asPocketTransitionDuration = 1380;
    let asPocketTransitionPlayerStart = null;
    let asCinematicStart = 0;
    let asCinematicRedHeart = { x: -25, y: 410 };
    let asCinematicArenaProgress = 0;

    // Приёмы из ТВ-финала: лабиринт, манипуляции пространством/вероятностью,
    // рукопашные атаки Грандзебомы и её финальный залп.
    const patterns = [
        "ЗАЛП АНТИСПИРАЛЬЩИКА",
        "МНОГОКРАТНЫЙ УДАР ГРАНДЗЕБОМОЙ",
        "ШТОРМ АНТИСПИРАЛЬЩИКА",
        "РАЗРЕЗ ПРОСТРАНСТВА",
        "МУЛЬТИВСЕЛЕНСКИЙ ЛАБИРИНТ",
        "МУГАНН — ТУРЕЛЬ-ПЕРЕХВАТЧИК",
        "СДВИГ ВЕРОЯТНОСТИ",
        "INFINITY BIG BANG STORM",
        "ЧЁРНАЯ КОРОНА — КРЕСТОВОЙ ЗАЛП",
        "ЗАПИСЬ СУДЬБЫ — ОТМЕНА РЕАЛЬНОСТИ",
        "ЧЕТЫРЕ ЛИКА — НАЙДИ ОРИГИНАЛ"
    ];

    function asCanvas() {
        if (typeof initArena === "function") initArena();
        return typeof canvas !== "undefined" ? canvas : document.getElementById("arenaCanvas");
    }
    function asCtx() { return typeof ctx !== "undefined" ? ctx : (asCanvas() && asCanvas().getContext("2d")); }
    function asSetPotatoRenderResolution(enabled, releaseOriginal) {
        const c = typeof document !== "undefined" ? document.getElementById("arenaCanvas") : null;
        if (!c) return;
        if (enabled) {
            if (!asOriginalCanvasResolution) {
                asOriginalCanvasResolution = {
                    width: c.width || 400,
                    height: c.height || 500,
                    imageRendering: c.style.imageRendering || ""
                };
            }
            if (!asPotatoCanvasResolutionActive) {
                c.width = 256;
                c.height = 320;
                c.style.imageRendering = "auto";
                asPotatoCanvasResolutionActive = true;
            }
            asCanvasRenderScale = 0.64;
            return;
        }
        if (!asPotatoCanvasResolutionActive) {
            if (releaseOriginal) asOriginalCanvasResolution = null;
            return;
        }
        if (asOriginalCanvasResolution) {
            c.width = asOriginalCanvasResolution.width;
            c.height = asOriginalCanvasResolution.height;
            c.style.imageRendering = asOriginalCanvasResolution.imageRendering;
        }
        asPotatoCanvasResolutionActive = false;
        asCanvasRenderScale = 1;
        try {
            const renderContext = c.getContext("2d");
            if (renderContext) renderContext.setTransform(1, 0, 0, 1, 0, 0);
        } catch (e) {}
        if (releaseOriginal) asOriginalCanvasResolution = null;
    }
    function asClockNow() {
        return Date.now() + (asClockReady ? asGameClock - performance.now() : 0);
    }
    function asPlayerHitRadius() {
        return typeof window.MBGurrenGetHitboxRadius === "function"
            ? window.MBGurrenGetHitboxRadius(asPlayer.size) : asPlayer.size;
    }
    function asPlayerTouchesCircle(x,y,radius,scale) {
        const s=Number(scale)||1,base=asPlayerHitRadius();
        return typeof window.MBGurrenHitboxTouchesCircle==="function"
            ? window.MBGurrenHitboxTouchesCircle(asPlayer.x,asPlayer.y,x,y,radius,base,s)
            : Math.hypot(asPlayer.x-x,asPlayer.y-y)<=radius+base*s;
    }
    function asPlayerTouchesSegment(x1,y1,x2,y2,width,scale) {
        const s=Number(scale)||1,base=asPlayerHitRadius();
        return typeof window.MBGurrenHitboxTouchesSegment==="function"
            ? window.MBGurrenHitboxTouchesSegment(asPlayer.x,asPlayer.y,x1,y1,x2,y2,width,base,s)
            : Math.hypot(asPlayer.x-x1,asPlayer.y-y1)<=width+base*s;
    }
    function asPlayerTouchesRect(x,y,w,h,scale) {
        const s=Number(scale)||1,base=asPlayerHitRadius();
        return typeof window.MBGurrenHitboxTouchesRect==="function"
            ? window.MBGurrenHitboxTouchesRect(asPlayer.x,asPlayer.y,x,y,w,h,base,s)
            : asPlayer.x>=x-base*s&&asPlayer.x<=x+w+base*s&&asPlayer.y>=y-base*s&&asPlayer.y<=y+h+base*s;
    }
    function asFloor() { return 500 - (445 - asArenaHeight) / 2 - asPlayerHitRadius(); }
    function asBounds() {
        var playerRadius=asPlayerHitRadius();
        return {
            left: (400 - asArenaWidth) / 2 + playerRadius,
            right: (400 + asArenaWidth) / 2 - playerRadius,
            top: 55 + (445 - asArenaHeight) / 2 + playerRadius,
            bottom: asFloor()
        };
    }
    window.MBGetAntiSpiralBossBounds = function () { return asBounds(); };
    function asInitPlatforms() {
        asPlatforms = [
            { baseX: 88,  y: 436, w: 112, h: 10, move: 0, amp: 0, phase: 0 },
            { baseX: 279, y: 379, w: 94,  h: 10, move: 1, amp: 19, phase: 1.4 },
            { baseX: 118, y: 322, w: 88,  h: 10, move: 0, amp: 0, phase: 2.2 },
            { baseX: 276, y: 265, w: 86,  h: 10, move: 1, amp: 25, phase: 3.1 },
            { baseX: 132, y: 208, w: 82,  h: 10, move: 1, amp: 17, phase: 4.4 },
            { baseX: 239, y: 151, w: 76,  h: 10, move: 0, amp: 0, phase: 5.1 }
        ];
    }
    function asInitSeals() {
        asSeals = [
            { x: 88,  y: 348, radius: 13, hp: 100, maxHp: 100, broken: false, phase: 0 },
            { x: 307, y: 247, radius: 13, hp: 100, maxHp: 100, broken: false, phase: 2.1 },
            { x: 133, y: 180, radius: 13, hp: 100, maxHp: 100, broken: false, phase: 4.2 }
        ];
    }
    function asUnbrokenSealIndex() {
        let nearestIndex = -1;
        let nearestDistance = Infinity;
        const px = asPlayer ? asPlayer.x : 200;
        const py = asPlayer ? asPlayer.y : 430;
        for (let i = 0; i < asSeals.length; i++) {
            const seal = asSeals[i];
            if (!seal || seal.broken) continue;
            const distance = Math.hypot(px - seal.x, py - seal.y);
            if (distance < nearestDistance) {
                nearestDistance = distance;
                nearestIndex = i;
            }
        }
        return nearestIndex;
    }
    function asUnbrokenSealCount() {
        let remaining = 0;
        for (let i = 0; i < asSeals.length; i++) {
            if (asSeals[i] && !asSeals[i].broken) remaining++;
        }
        return remaining;
    }
    function asDrawSeals(c, now) {
        const reduceGraphics = asFrameReduceGraphics;
        for (let i = 0; i < asSeals.length; i++) {
            const seal = asSeals[i];
            if (seal.broken) continue;
            seal.phase += .035 * asTimeScale;
            const pulse = 1 + Math.sin(asFrame * .14 + seal.phase) * .12;
            c.save(); c.translate(seal.x, seal.y);
            c.globalAlpha = .76 + Math.sin(asFrame * .11 + seal.phase) * .18;
            c.shadowColor = "#c576ff"; c.shadowBlur = asFrameNoGlow ? 0 : (asBossGlow(20));
            c.strokeStyle = "#e5c5ff"; c.lineWidth = 1.8;
            c.beginPath(); c.arc(0, 0, seal.radius * 1.75 * pulse, 0, Math.PI * 2); c.stroke();
            c.rotate(now * .0015 + seal.phase);
            c.strokeStyle = "#8ef4ff"; c.lineWidth = 2;
            c.beginPath(); c.moveTo(0, -seal.radius * pulse); c.lineTo(seal.radius * pulse, 0);
            c.lineTo(0, seal.radius * pulse); c.lineTo(-seal.radius * pulse, 0); c.closePath(); c.stroke();
            c.fillStyle = "#ae62ff"; c.beginPath(); c.arc(0, 0, 4.5 * pulse, 0, Math.PI * 2); c.fill();
            c.restore();
            c.save();
            c.fillStyle = "rgba(0,0,0,.76)"; c.fillRect(seal.x - 19, seal.y + 21, 38, 4);
            c.fillStyle = "#cf8dff"; c.fillRect(seal.x - 19, seal.y + 21, 38 * Math.max(0, seal.hp / seal.maxHp), 4);
            c.fillStyle = "#eaddff"; c.font = "bold 8px monospace"; c.textAlign = "center";
            c.fillText("ПЕЧАТЬ " + (i + 1), seal.x, seal.y + 34);
            c.restore();
        }
    }
    function asPlatformX(platform, index, now) {
        const arenaLeft = (400 - asArenaWidth) / 2;
        let center = platform.baseX;
        if (platform.move) center += Math.sin(now * 0.0012 + platform.phase) * platform.amp;
        if (asLabyrinthTimer > 0 && index > 0 && index < 5) center += Math.sin((asFrame + index * 17) * 0.14) * 14;
        const min = arenaLeft + 8 + platform.w / 2;
        const max = arenaLeft + asArenaWidth - 8 - platform.w / 2;
        return Math.max(min, Math.min(max, center));
    }
    function asPlatformGeometry(platform, index, now, out) {
        const result = out || {};
        const left = (400 - asArenaWidth) / 2, right = left + asArenaWidth;
        const top = 55 + (445 - asArenaHeight) / 2, height = asArenaHeight, bottom = top + height;
        if (asGravityDirection === 0 || asGravityDirection === 2) {
            const cx = asPlatformX(platform, index, now);
            let y = platform.y;
            if (asGravityDirection === 2) y = top + height - (platform.y - top) - platform.h;
            y = Math.max(top + 12, Math.min(bottom - platform.h - 12, y));
            result.x = cx - platform.w / 2;
            result.y = y;
            result.w = platform.w;
            result.h = platform.h;
            return result;
        }
        const slot = (index + 1) / (asPlatforms.length + 1);
        const cx = asGravityDirection === 1
            ? left + 24 + slot * (asArenaWidth - 48)
            : right - 24 - slot * (asArenaWidth - 48);
        let cy = top + 30 + ((436 - platform.y) / 285) * (height - 60);
        if (platform.move) cy += Math.sin(now * 0.0012 + platform.phase) * platform.amp;
        if (asLabyrinthTimer > 0 && index > 0 && index < 5) cy += Math.sin((asFrame + index * 17) * 0.14) * 14;
        cy = Math.max(top + platform.w / 2 + 8, Math.min(bottom - platform.w / 2 - 8, cy));
        result.x = cx - platform.h / 2;
        result.y = cy - platform.w / 2;
        result.w = platform.h;
        result.h = platform.w;
        return result;
    }
    function asSafePlatformIndex() {
        for (let i = 0; i < asAttacks.length; i++) {
            if (asAttacks[i] && asAttacks[i].kind === "bigbang") return asAttacks[i].safePlatformIndex;
        }
        return -1;
    }
    function asPlatformIsVisible(index, now) {
        if (asState === "mini") return false;
        const t = asPatternTimer;
        const safeIndex = asFrameSafePlatformIndex;
        if (asPattern === 7) {
            if (safeIndex === index) return true;
            if (t >= 26 && t <= 105) return false;
            return (index + Math.floor(t / 22)) % 4 !== 0;
        }
        if (asPattern === 3 && asPhase >= 2 && t >= 48 && t <= 104) return false;
        if (asPattern === 2) {
            if (asPhase >= 2 && t >= 62 && t <= 96) return false;
            if (t >= 25 && t <= 120 && (index + Math.floor(t / 17)) % 3 === 0) return false;
        }
        if (asPattern === 4) {
            if (asPhase >= 3 && t >= 68 && t <= 94) return false;
            if ((index + Math.floor(t / 27)) % 3 === 0) return false;
        }
        if (asPattern === 5) {
            if (asPhase >= 2 && t >= 48 && t <= 78) return false;
            if (t >= 24 && t <= 112 && (index + Math.floor(t / 23)) % 2 === 0) return false;
        }
        return true;
    }
    function asApplyLaserBarriers(previousX, previousY, bounds) {
        for (let i = 0; i < asAttacks.length; i++) {
            const a = asAttacks[i];
            if (!a || a.kind !== "barrierLaser" || a.warning > 0 || a.life <= 0) continue;
            const half = (a.thickness || 38) / 2 + asPlayerHitRadius();
            if (a.orientation === "vertical" && asPlayerTouchesRect(a.x-(a.thickness||38)/2,bounds.top,a.thickness||38,bounds.bottom-bounds.top)) {
                const side = previousX < a.x || (previousX === a.x && asBoss.x > a.x) ? -1 : 1;
                asPlayer.x = a.x + side * (half + 1);
                asPlayer.vx = 0;
            } else if (a.orientation === "horizontal" && asPlayerTouchesRect(bounds.left,a.y-(a.thickness||38)/2,bounds.right-bounds.left,a.thickness||38)) {
                const side = previousY < a.y ? -1 : 1;
                asPlayer.y = a.y + side * (half + 1);
                asPlayer.vy = 0;
            }
        }
    }
    function asUpdatePlayerSize(now) {
        if(!asPlayerSizeNextAt){asPlayerSizeNextAt=now+10000;return;}
        if(now<asPlayerSizeNextAt)return;
        asPlayerSizeNextAt=now+10000;
        const previous=asPlayerScaleMode;
        asPlayerScaleMode=Math.random()<.30?(Math.random()<.5?.5:2):1;
        asPlayer.size=12*asPlayerScaleMode;
        if(asPlayerScaleMode!==previous){
            const bounds=asBounds();
            const tuskEscapeSizePosition = typeof window.MBJohnnyTuskEscapeClampPositionForContext === "function"
                ? window.MBJohnnyTuskEscapeClampPositionForContext("antispiral",asPlayer.x,asPlayer.y,asPlayerHitRadius(),bounds) : null;
            if(tuskEscapeSizePosition){
                asPlayer.x=tuskEscapeSizePosition.x;asPlayer.y=tuskEscapeSizePosition.y;
            }else{
                asPlayer.x=Math.max(bounds.left,Math.min(bounds.right,asPlayer.x));
                asPlayer.y=Math.max(bounds.top,Math.min(bounds.bottom,asPlayer.y));
            }
            const color=asPlayerScaleMode===.5?"#62efff":asPlayerScaleMode===2?"#ff9e78":"#d7f6ff";
            const message=asPlayerScaleMode===.5?"СЖАТИЕ! МАЛЕНЬКАЯ ФОРМА":asPlayerScaleMode===2?"ГИГАНТСКАЯ ФОРМА!":"РАЗМЕР ВОССТАНОВЛЕН";
            const detail=asPlayerScaleMode===.5?"СКОРОСТЬ ↑  ПРЫЖОК ↓":asPlayerScaleMode===2?"СИЛЬНЫЙ ПРЫЖОК ↑  СКОРОСТЬ ↓":"НОРМАЛЬНАЯ ФИЗИКА";
            asText(200,112,message,color,85);
            asText(200,132,detail,color,72);
            // Give the player a brief reaction window if a size roll changes the hitbox mid-attack.
            asPlayer.invuln=Math.max(asPlayer.invuln||0,48);
            asFlash=Math.max(asFlash,6);asFlashColor=color;
            asShake=Math.max(asShake,asPlayerScaleMode===2?10:5);
            asSound(asPlayerScaleMode===.5?560:asPlayerScaleMode===2?95:300,asPlayerScaleMode===2?"sawtooth":"triangle",.28,.11);
            for(let i=0;i<26;i++){
                const angle=Math.PI*2*i/26,speed=1.3+Math.random()*3.5;
                if (true) asParticles.push({x:asPlayer.x,y:asPlayer.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:16+Math.floor(Math.random()*10),maxLife:26,color:i%3===0?"#ffffff":color,size:1.6+Math.random()*3});
            }
        }
    }
    function asTryJump() {
        if (!asActive || asState !== "fight" || !asPlayer.grounded) return;
        const gravity = [{x:0,y:1},{x:-1,y:0},{x:0,y:-1},{x:1,y:0}][asGravityDirection];
        const jumpMultiplier=(asPlayerScaleMode===.5?.65:(asPlayerScaleMode===2?1.3:1))*asSuperSpeedMult*(typeof window.getFoodMovementSpeedMultiplier === "function" ? window.getFoodMovementSpeedMultiplier() : 1);
        asPlayer.vx = -gravity.x * (23.2 / 1.5) * jumpMultiplier;
        asPlayer.vy = -gravity.y * (23.2 / 1.5) * jumpMultiplier;
        asPlayer.grounded = false;
        asPlayer.platformIndex = null;
        asText(asPlayer.x, asPlayer.y - 20, "ПРЫЖОК!", "#68dcff", 28);
        asSound(420, "sine", 0.12, 0.07);
    }
    // Кнопка выстрела включает замедленный прицел; следующий тап по арене задаёт направление бура.
    function asBeginAimMode() {
        if (!asActive || asState !== "fight") return;
        const now = asClockNow();
        if (now < asNextShotAt) { asUpdateControls(); return; }
        const sealIndex = asUnbrokenSealIndex();
        asAimCursor = sealIndex >= 0
            ? { x: asSeals[sealIndex].x, y: asSeals[sealIndex].y }
            : { x: asBoss.x, y: asBoss.y + 43 };
        asAimMode = true;
        asSlowUntilReal = performance.now() + 1500;
        asTimeScale = .5;
        if (asCloneMode) asCloneNextShuffleAt = Infinity;
        asText(200, 110, "ЗАМЕДЛЕНИЕ ×2 · 1,5 СЕКУНДЫ", "#7ef3ff", 90);
        asSound(620, "sine", .16, .06);
        asUpdateControls();
    }
    // Направление задаётся точкой нажатия. Из режима прицеливания выходим при выстреле.
    function asFireDrill(targetX, targetY) {
        if (!asActive || asState !== "fight") return;
        const now = asClockNow();
        if (now < asNextShotAt) {
            asAimMode = false;
            asUpdateControls();
            return;
        }
        const frames = asChargeFrames;
        asChargeFrames = 0;
        asCharging = false;
        var pucciAttackRate = (typeof window.MBPucciGetAttackSpeedMultiplier === "function") ? window.MBPucciGetAttackSpeedMultiplier() : 1;
        asNextShotAt = now + 1500 / Math.max(1, pucciAttackRate);
        asAimMode = false;
        asShootDrill(Math.max(8, frames), targetX, targetY);
        if (asCloneMode) asCloneNextShuffleAt = asGameClock + 950;
        asUpdateControls();
    }
    function asStartCharge() { asBeginAimMode(); }
    function asReleaseCharge() {}
    function asShootDrill(frames, aimX, aimY) {
        const charge = Math.max(0.04, Math.min(1, frames / 150));
        const sealIndex = asUnbrokenSealIndex();
        const hasAimPoint = Number.isFinite(aimX) && Number.isFinite(aimY);
        const targetX = hasAimPoint ? Math.max(0, Math.min(400, aimX)) : (sealIndex >= 0 ? asSeals[sealIndex].x : asBoss.x);
        const targetY = hasAimPoint ? Math.max(45, Math.min(500, aimY)) : (sealIndex >= 0 ? asSeals[sealIndex].y : asBoss.y + 43);
        const aimedSealIndex = hasAimPoint ? asSeals.findIndex(function(seal) {
            return seal && !seal.broken && Math.hypot(targetX-seal.x,targetY-seal.y) <= seal.radius*1.8 + 12;
        }) : sealIndex;
        const targetSeal = aimedSealIndex >= 0 ? asSeals[aimedSealIndex] : null;
        const dx = targetX - asPlayer.x;
        const dy = targetY - (asPlayer.y - 5);
        const distance = Math.max(1, Math.hypot(dx, dy));
        const heightBonus = asPlayer.y < 270 ? 1.25 : (asPlayer.y < 350 ? 1.1 : 1);
        const baseDamage = Math.max(1, Math.floor(asBossDamageScaleHp * (0.025 + 0.105 * charge * charge) * heightBonus));
        const level = charge >= 0.8 ? "МАКСИМАЛЬНЫЙ БУР" : charge >= 0.48 ? "МОЩНЫЙ БУР" : charge >= 0.18 ? "СПИРАЛЬНЫЙ БУР" : "СЛАБЫЙ БУР";
        asDrillShots.push({
            x: asPlayer.x, y: asPlayer.y - 5,
            vx: dx / distance * (7 + charge * 4.5),
            vy: dy / distance * (7 + charge * 4.5),
            charge: charge, radius: 4 + charge * 16,
            damage: baseDamage, sealDamage: Math.round(20 + charge * 90),
            targetType: targetSeal ? "seal" : "aim", sealIndex: aimedSealIndex,
            targetX: targetX, targetY: targetY, distanceMax: distance, travelled: 0,
            trail: [], life: Math.max(3, Math.ceil(distance / (7 + charge * 4.5)) + 2), phase: 0, level: level
        });
        asText(asPlayer.x, asPlayer.y - 31, targetSeal ? level + " → ПЕЧАТЬ · ОСТАЛОСЬ " + asUnbrokenSealCount() + "/3 · " + Math.round(charge * 100) + "%" : level + " · " + Math.round(charge * 100) + "%", "#74f5ff", 52);
        asShake = Math.max(asShake, 2 + charge * 7);
        asSound(250 + charge * 680, "sawtooth", 0.1 + charge * 0.32, 0.05 + charge * 0.08);
    }
    function asDrawPlatforms(c, now) {
        if (!asPlatforms.length) asInitPlatforms();
        const safeIndex = asFrameSafePlatformIndex;
        const reduceGraphics = asFrameReduceGraphics;
        asFramePlatformCache.length = asPlatforms.length;
        for (let i = 0; i < asPlatforms.length; i++) {
            let cached = asFramePlatformCache[i];
            if (!cached) {
                cached = { visible: false, geometry: { x: 0, y: 0, w: 0, h: 0 } };
                asFramePlatformCache[i] = cached;
            }
            cached.visible = asPlatformIsVisible(i, now) || i === safeIndex;
            if (!cached.visible) continue;
            const g = asPlatformGeometry(asPlatforms[i], i, now, cached.geometry);
            const safe = i === safeIndex, current = asPlayer.platformIndex === i;
            c.save();
            if (asLabyrinthTimer > 0 && i > 0 && i < 5) {
                c.globalAlpha = 0.18 + Math.abs(Math.sin(asFrame * 0.16 + i)) * 0.12;
                c.strokeStyle = "#d5a8ff"; c.lineWidth = 1.5; c.setLineDash([4, 5]);
                c.strokeRect(g.x - 4, g.y - 4, g.w + 8, g.h + 8); c.setLineDash([]);
            }
            c.shadowColor = safe ? "#76ffff" : current ? "#5adfff" : "#a65dff";
            c.shadowBlur = (asFramePhoneGraphics || asFrameNoGlow) ? 0 : asBossGlow(safe ? 24 : current ? 16 : 10);
            c.fillStyle = safe ? "rgba(104,255,255,.46)" : current ? "rgba(56,190,255,.42)" : "rgba(104,72,170,.48)";
            c.strokeStyle = safe ? "#e8ffff" : current ? "#8ef4ff" : "#bda5ff";
            c.lineWidth = safe ? 2.5 : 1.4;
            c.beginPath();
            if (asGravityDirection % 2 === 0) {
                c.moveTo(g.x + 8, g.y); c.lineTo(g.x + g.w - 8, g.y);
                c.lineTo(g.x + g.w, g.y + g.h); c.lineTo(g.x, g.y + g.h);
            } else {
                c.moveTo(g.x, g.y + 8); c.lineTo(g.x + g.w, g.y);
                c.lineTo(g.x + g.w, g.y + g.h - 8); c.lineTo(g.x, g.y + g.h);
            }
            c.closePath(); c.fill(); c.stroke();
            c.strokeStyle = "rgba(225,248,255,.46)"; c.lineWidth = 1;
            c.beginPath();
            if (asGravityDirection % 2 === 0) {
                c.moveTo(g.x + 12, g.y + g.h - 2); c.lineTo(g.x + g.w - 12, g.y + g.h - 2);
            } else {
                c.moveTo(g.x + 2, g.y + 12); c.lineTo(g.x + g.w - 2, g.y + g.h - 12);
            }
            c.stroke(); c.restore();
        }
    }
    function asCreateControls() {
        const c = asCanvas();
        if (!c || !c.parentNode) return;
        const old = document.getElementById("antiSpiralControls");
        if (old) old.remove();
        const overlay = document.getElementById("arenaOverlay");
        if (overlay) {
            const hintNodes = overlay.querySelectorAll("div");
            for (let hi = 0; hi < hintNodes.length; hi++) {
                if (hintNodes[hi].children.length === 0 && hintNodes[hi].textContent.indexOf("WASD — уклоняться") >= 0) {
                    asHintElement = hintNodes[hi];
                    asOriginalHint = hintNodes[hi].textContent;
                    asHintElement.textContent = "⌨️ WASD / ← → — движение · Z — прицел с замедлением · нажми на арену, чтобы выстрелить";
                    break;
                }
            }
        }
        const row = document.createElement("div");
        row.id = "antiSpiralControls";
        row.style.cssText = "display:flex;gap:9px;justify-content:center;align-items:stretch;flex-wrap:wrap;width:min(400px,calc(100vw - 24px));margin:7px auto 4px;z-index:5;font-family:Arial,sans-serif;";
        const buttonStyle = "flex:1;min-width:100px;min-height:43px;padding:9px 10px;border:1px solid #5bdcff;border-radius:10px;background:linear-gradient(135deg,#102b51,#241445);color:#fff;font-weight:900;font-size:11px;touch-action:none;user-select:none;-webkit-user-select:none;";
        const jump = document.createElement("button");
        jump.type = "button"; jump.textContent = "⬆ ПРЫЖОК";
        jump.style.cssText = buttonStyle;
        const drill = document.createElement("button");
        drill.type = "button"; drill.textContent = "🌀 БУР 0% · ВЫСТРЕЛ";
        drill.style.cssText = buttonStyle + "border-color:#a988ff;background:linear-gradient(135deg,#133f59,#48206e);";
        jump.addEventListener("pointerdown", function(ev) {
            ev.preventDefault();
            try { jump.setPointerCapture(ev.pointerId); } catch(e) {}
            asTryJump();
        });
        drill.addEventListener("pointerdown", function(ev) {
            ev.preventDefault();
            asBeginAimMode();
        });
        const hint = document.createElement("div");
        hint.textContent = "WASD / ← → — движение · W / ↑ / ПРОБЕЛ — прыжок · Z/X или кнопка БУР — замедлить время в 2 раза на 1,5 сек. реального времени; затем нажми на арену. Заряд растёт после 3 сек. без урона";
        hint.style.cssText = "flex-basis:100%;color:#b8eaff;text-align:center;font-size:10px;line-height:1.35;";
        row.appendChild(jump); row.appendChild(drill); row.appendChild(hint);
        c.parentNode.insertBefore(row, c.nextSibling);
        asControls = { row: row, jump: jump, drill: drill };
    }
    function asUpdateControls() {
        if (!asControls) return;
        // Button text and CSS do not need 60 DOM writes per second. Keep the
        // game simulation at 60 Hz and refresh this small HUD at 10 Hz.
        const uiNow = performance.now();
        if (asLastControlUiUpdateAt && uiNow - asLastControlUiUpdateAt < 100) return;
        asLastControlUiUpdateAt = uiNow;
        const now = asClockNow();
        const pct = Math.floor(Math.min(1, asChargeFrames / 150) * 100 + 1e-7);
        if (asAimMode) {
            asControls.drill.textContent = "🎯 ПРИЦЕЛ · НАЖМИ НА ТОЧКУ";
            asControls.drill.style.boxShadow = "0 0 22px rgba(83,238,255,.9)";
            asControls.drill.style.borderColor = "#77f7ff";
            return;
        }
        asControls.drill.style.borderColor = "#a988ff";
        const sealIndex = asUnbrokenSealIndex();
        const targetName = sealIndex >= 0 ? "ПЕЧАТИ: ОСТАЛОСЬ " + asUnbrokenSealCount() + "/3" : "АНТИСПИРАЛЬЩИК";
        const cooldownMs = Math.max(0, asNextShotAt - now);
        const damageDelayMs = Math.max(0, 3000 - (now - asLastDamageAt));
        if (cooldownMs > 0) {
            asControls.drill.textContent = "⏳ ПЕРЕЗАРЯДКА " + (cooldownMs / 1000).toFixed(1) + "с · " + pct + "%";
        } else if (damageDelayMs > 0) {
            asControls.drill.textContent = "🌀 " + targetName + " · " + pct + "% · заряд через " + (damageDelayMs / 1000).toFixed(1) + "с";
        } else {
            asControls.drill.textContent = (pct >= 100 ? "💥 МАКС. ЗАРЯД" : "🌀 ЗАРЯД " + pct + "%") + " · ВЫСТРЕЛ";
        }
        const glow = Math.min(1, pct / 100);
        asControls.drill.style.boxShadow = pct > 0
            ? "0 0 " + (5 + glow * 20) + "px rgba(72,220,255," + (0.25 + glow * 0.55) + ")"
            : "none";
        asControls.drill.style.opacity = cooldownMs > 0 ? "0.78" : "1";
    }
    function asText(x, y, text, color, life) {
        const message = String(text == null ? "" : text);
        // На каждый символ даём 0,3 секунды: 18 кадров при 60 FPS.
        // «Ты серьезно?» (12 символов) держится около 3,6 секунды.
        const readableLife = Math.max(1, message.length * 18);
        const requestedLife = Number.isFinite(Number(life)) && Number(life) > 0 ? Number(life) : 50;
        const duration = Math.max(requestedLife, readableLife);
        asTexts.push({ x:x, y:y, text:message, color:color || "#ffffff", life:duration, maxLife:duration, vy:-0.7 });
    }
    function asSound(freq, type, duration, volume) {
        try {
            if (typeof playArenaSound === "function") playArenaSound(freq, type || "sine", duration || 0.12, volume || 0.08);
        } catch(e) {}
    }
    function asFallbackMusicSource() {
        if (!asMusic || asMusicFallbackTried || !asMusicFallbackSource) return false;
        if (asMusic.src === asMusicFallbackSource) return false;
        asMusicFallbackTried = true;
        try {
            asMusic.src = asMusicFallbackSource;
            asMusic.load();
            const retry = asMusic.play();
            if (retry && typeof retry.catch === "function") {
                retry.catch(function(err) {
                    console.warn("[АНТИСПИРАЛЬЩИК] Не удалось запустить запасной музыкальный источник.", err);
                });
            }
            return true;
        } catch (err) {
            console.warn("[АНТИСПИРАЛЬЩИК] Ошибка запасного музыкального источника.", err);
            return false;
        }
    }
    function startASMusic() {
        // Как у остальных уникальных боссов: музыка босса запускается при нажатии
        // кнопки боя независимо от musicEnabled (по умолчанию этот флаг false).
        try {
            if (typeof stopAllMusic === "function") stopAllMusic();

            let source = "music/анти спираль.mp3";
            if (typeof window.getLoadedMusic === "function") {
                const loaded = window.getLoadedMusic("antispiral");
                if (loaded && loaded.url) source = loaded.url;
            }

            if (!asMusic || asMusicSource !== source) {
                try { if (asMusic) { asMusic.pause(); asMusic.src = ""; } } catch (e) {}
                asMusic = new Audio(source);
                asMusicSource = source;
                asMusic.loop = true;
                asMusic.volume = 0.45;
                asMusic.preload = "auto";
                asMusic.onerror = function() {
                    console.warn("[АНТИСПИРАЛЬЩИК] Не удалось загрузить музыку:", source);
                };
            }

            asMusic.muted = false;
            asMusic.volume = 0.45;
            asMusic.currentTime = 0;
            const request = asMusic.play();
            if (request && typeof request.catch === "function") {
                request.catch(function(err) {
                    console.warn("[АНТИСПИРАЛЬЩИК] Браузер не запустил музыку:", err);
                });
            }
        } catch (err) {
            console.warn("[АНТИСПИРАЛЬЩИК] Ошибка запуска музыки:", err);
        }
    }
    function stopASMusic() {
        try { if (asMusic) { asMusic.pause(); asMusic.currentTime = 0; } } catch(e) {}
    }
    function asPocketPhaseThreshold(phase) {
        if (phase === 1) return .75;
        if (phase === 2) return .50;
        if (phase === 3) return .25;
        return 0;
    }
    function asPocketGateHitFeedback() {
        asPocketGateBlocked = true;
        asPocketGateBlockedPhase = asPhase;
        asPocketGateRedFlash = Math.max(asPocketGateRedFlash, 24);
        asShake = Math.max(asShake, 15);
        asBossDamageFlash = 0;
        asText(asBoss.x, asBoss.y - asBoss.size - 18, "ПЕЧАТЬ ПЕРЕХОДА ЗАПЕРТА!", "#ff456b", 42);
        for (let i = 0; i < 18; i++) {
            const angle = Math.PI * 2 * i / 18;
            const speed = 1.4 + Math.random() * 3.2;
            if (true) asParticles.push({
                x: asBoss.x, y: asBoss.y + 28,
                vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                life: 15 + Math.floor(Math.random() * 8), maxLife: 23,
                color: i % 3 === 0 ? "#fff0f2" : "#ff3159", size: 2 + Math.random() * 3
            });
        }
        asSound(74, "sawtooth", .42, .16);
    }
    function asUpdatePhaseProgress(now) {
        if (!asActive || asBossMaxHp <= 0 || asPhase >= 4) {
            asPocketGateBlocked = false;
            asPocketGateBlockedPhase = 0;
            return false;
        }
        let changed = false;
        for (let guard = 0; guard < 3 && asPhase < 4; guard++) {
            const thresholdHp = asBossMaxHp * asPocketPhaseThreshold(asPhase);
            if (asBossHp > thresholdHp + .0001) {
                if (asPocketGateBlockedPhase === asPhase) {
                    asPocketGateBlocked = false;
                    asPocketGateBlockedPhase = 0;
                }
                break;
            }
            if (asPocketDimensionClears < asPhase) {
                // Hold HP at the phase boundary until this phase's pocket seal is broken.
                asBossHp = Math.max(asBossHp, thresholdHp);
                if (!asPocketGateBlocked || asPocketGateBlockedPhase !== asPhase) {
                    asPocketGateBlocked = true;
                    asPocketGateBlockedPhase = asPhase;
                    // Keep the hint local to the boss. It must never cover the arena or disturb input.
                }
                break;
            }

            asPhase++;
            changed = true;
            asPocketGateBlocked = false;
            asPocketGateBlockedPhase = 0;
            const phaseColor = asPhase >= 4 ? "#ff386f" : (asPhase >= 3 ? "#d56bff" : "#55eaff");
            asShake = Math.max(asShake, 16 + asPhase * 2);
            asFlash = Math.max(asFlash, 12);
            asFlashColor = phaseColor;
            asText(200, 116, "АНТИСПИРАЛЬЩИК — ФАЗА " + asPhase + "!", phaseColor, 100);
            asSound(asPhase >= 4 ? 58 : (asPhase >= 3 ? 78 : 105), "sawtooth", .72, .18);
            for (let burst = 0; burst < 42; burst++) {
                const angle = Math.PI * 2 * burst / 42;
                const speed = 2 + Math.random() * 5;
                if (true) asParticles.push({
                    x:asBoss.x, y:asBoss.y + 25,
                    vx:Math.cos(angle)*speed, vy:Math.sin(angle)*speed,
                    life:24+Math.floor(Math.random()*12), maxLife:36,
                    color:phaseColor, size:2+Math.random()*4
                });
            }
        }
        return changed;
    }
    function asDrawPocketGateWarning(c, now) {
        if (!asPocketGateBlocked || asState !== "fight") return;
        const bossX = Number(asBoss && asBoss.x) || 200;
        const bossY = Number(asBoss && asBoss.y) || 180;
        const bossSize = Math.max(32, Number(asBoss && asBoss.size) || 48);
        const boxW = 174;
        const boxH = 38;
        const preferLeft = bossX >= 200;
        const rawX = preferLeft ? bossX - bossSize - boxW - 9 : bossX + bossSize + 9;
        const boxX = Math.max(6, Math.min(394 - boxW, rawX));
        const boxY = Math.max(96, Math.min(448 - boxH, bossY - 17));
        const pulse = .94 + Math.sin((Number(now) || 0) * .004) * .035;
        c.save();
        c.globalAlpha = pulse;
        c.fillStyle = "rgba(12,5,24,.82)";
        c.fillRect(boxX, boxY, boxW, boxH);
        c.strokeStyle = "rgba(218,145,255,.92)";
        c.lineWidth = 1.3;
        c.shadowColor = "#bd68ff";
        c.shadowBlur = asFrameNoGlow ? 0 : (asBossGlow(7));
        c.strokeRect(boxX, boxY, boxW, boxH);
        c.shadowBlur = asFrameNoGlow ? 0 : (0);
        c.textAlign = "center";
        c.fillStyle = "#f4d8ff";
        c.font = "bold 9px monospace";
        c.fillText("ПОДОЙДИ К БОССУ", boxX + boxW / 2, boxY + 15);
        c.fillStyle = "#ffffff";
        c.font = "bold 8px monospace";
        c.fillText("СЛОМАЙ ПЕЧАТЬ → ФАЗА " + Math.min(4, asPhase + 1), boxX + boxW / 2, boxY + 29);
        c.restore();
    }

    function asBossHit(damage, message, ignoreSealShield) {
        // During the four-likeness puzzle, only a projectile that actually collides
        // with one of the visible likenesses may damage the boss.
        if (asCloneMode) return;
        var exactJohnnyTuskHit = window.__mbJohnnyTuskExactBossDamage === true;
        if(!exactJohnnyTuskHit && typeof window!=="undefined" && window.__mbBossTestMode && typeof window.MBBossTestModifyOutgoingDamage==="function") damage=window.MBBossTestModifyOutgoingDamage(damage,1);
        if (!asActive || asWinPending || asDefeatPending ||
            (asState !== "fight" && !(ignoreSealShield === true && asState === "mini")) ||
            asState === "victory") return;
        const isModerator = typeof window.MBIsModeratorModeActive === "function"
            ? window.MBIsModeratorModeActive()
            : false;
        if (asUnbrokenSealIndex() >= 0 && !isModerator && ignoreSealShield !== true) {
            asText(200, 120, "ЗАЩИТА АКТИВНА — РАЗРУШЬ 3 ПЕЧАТИ!", "#d5a6ff", 40);
            asSound(120, "sawtooth", .12, .045);
            return;
        }
        if (!exactJohnnyTuskHit) {
            if (typeof window.MBKarsApplyDamageBonus === "function") damage = window.MBKarsApplyDamageBonus(damage);
            if (typeof window.MBGurrenBoostOutgoingDamage === "function") damage = window.MBGurrenBoostOutgoingDamage(damage);
        }
        let amount = Math.max(1, Math.floor(Number(damage) || 1));
        if (isModerator) {
            asSeals.forEach(function (seal) {
                if (!seal) return;
                seal.hp = 0;
                seal.broken = true;
            });
        }

        // The boss may lose HP down to the phase threshold, but never below it
        // until the corresponding pocket-dimension seal has been earned.
        const requiresPocketSeal = !isModerator && asPhase < 4 && asPocketDimensionClears < asPhase;
        const phaseFloor = requiresPocketSeal ? asBossMaxHp * asPocketPhaseThreshold(asPhase) : 0;
        if (requiresPocketSeal && asBossHp <= phaseFloor + .0001) {
            asPocketGateHitFeedback();
            return;
        }
        if (requiresPocketSeal) amount = Math.min(amount, Math.max(0, asBossHp - phaseFloor));
        if (amount <= .0001) {
            asPocketGateHitFeedback();
            return;
        }

        const hpBefore = asBossHp;
        asBossHp = Math.max(0, asBossHp - amount);
        const appliedDamage = Math.max(1, Math.round(hpBefore - asBossHp));
        if (appliedDamage > 0 && typeof window.MBTakabaRegisterUniqueBossHit === "function") {
            window.MBTakabaRegisterUniqueBossHit(appliedDamage, "antispiral");
        }
        asUpdatePhaseProgress(asClockNow());
        const gateReached = asPocketGateBlocked && asPocketGateBlockedPhase === asPhase;
        if (gateReached) {
            asPocketGateHitFeedback();
        } else {
            asBossDamageFlash = 12;
            asShake = Math.max(asShake, 5);
            asFlash = Math.max(asFlash, 3);
            asFlashColor = "#35c9ff";
        }
        asText(asBoss.x, asBoss.y - asBoss.size - 12, "-" + appliedDamage, gateReached ? "#ff8ba4" : "#8ce8ff", 35);
        if (message && !gateReached) asText(asBoss.x, asBoss.y - asBoss.size - 28, message, "#ffffff", 35);
        for (let i = 0; i < 8; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 1 + Math.random() * 4;
            if (true) asParticles.push({x:asBoss.x,y:asBoss.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:22,maxLife:22,color:gateReached?"#ff456b":"#50d6ff",size:2+Math.random()*3});
        }
        if (!gateReached) asSound(440 + Math.random()*180, "triangle", 0.08, 0.035);
        if (asBossHp <= 0 && asPhase >= 4 && asPocketDimensionClears >= 3) asWin();
    }
    function asDamagePlayer(damage, label, sourceAction, damageCategory, standIntercepted) {
        if (typeof window.MBGurrenIsBurrowed === "function" && window.MBGurrenIsBurrowed()) return;
        if (typeof window!=="undefined" && window.__mbBossTestMode && typeof window.MBBossTestModifyIncomingDamage==="function") {
            damage=window.MBBossTestModifyIncomingDamage(damage,"antispiral");
            if(damage<=0)return;
        }
        if (typeof window.MBGurrenReduceIncomingDamage === "function") damage = window.MBGurrenReduceIncomingDamage(damage);
        if (!asActive || asPlayer.invuln > 0 || asState !== "fight" || asState === "victory" || asDefeatPending) return;
        // Boss damage is reduced by 1.5x while keeping every hit at least 1 HP.
        if (typeof _superState !== "undefined" && _superState.markBuffActive &&
            Number(_superState.markDmgReduction) > 1) {
            damage = Math.max(1, Math.floor((Number(damage) || 1) / _superState.markDmgReduction));
        }
        let amount = Math.max(1, Math.floor((Number(damage) || 1) / 1.5));
        if (sourceAction && sourceAction._mbGEStandHitFrame === asFrame && !standIntercepted) return;
        if (standIntercepted) {
            if (typeof window.MBIsGoldExperienceNpcActive === "function" && window.MBIsGoldExperienceNpcActive() &&
                typeof window.scaleStandBlockedDamage === "function") amount = window.scaleStandBlockedDamage(amount);
            else amount = Math.max(1, Math.floor(amount * 0.4));
        }
        if (typeof window.MBGERTryNullifyDamage === "function" &&
            window.MBGERTryNullifyDamage(amount, sourceAction, damageCategory || "combat")) {
            asPlayer.invuln = 42;
            asText(asPlayer.x, asPlayer.y - 22, "ВОЗВРАЩЕНИЕ К НУЛЮ!", "#ffe27a", 42);
            asSound(620, "sine", 0.12, 0.06);
            return;
        }
        if (typeof window.MBKarsProcessIncomingDamage === "function") amount = window.MBKarsProcessIncomingDamage(amount);
        if (!standIntercepted && sourceAction && typeof window.MBGoldExperienceRedirectDamage === "function") {
            var geRedirectedAmount = window.MBGoldExperienceRedirectDamage(amount, typeof getBossContext === "function" ? getBossContext() : null, sourceAction);
            if (geRedirectedAmount !== null) amount = geRedirectedAmount;
        }
        if (typeof window.MBGurrenBlockSourceAttack === "function" && window.MBGurrenBlockSourceAttack(sourceAction)) return;
        if (typeof window.MBJohnnyHorseSplitDamage === "function") {
            var horseSplit = window.MBJohnnyHorseSplitDamage(amount);
            if (horseSplit && horseSplit.applied) amount = horseSplit.playerDamage;
        }
        var avoidanceHpBefore = Math.max(0, Number(asPlayerHp) || 0);
        asPlayerHp = Math.max(0, asPlayerHp - Math.max(0, Number(amount) || 0));
        var takabaAntiHpLost = Math.max(0, avoidanceHpBefore - Math.max(0, Number(asPlayerHp) || 0));
        if (takabaAntiHpLost > 0) asHeartDamageFlashUntil = asClockNow() + 420;
        if (takabaAntiHpLost > 0 && typeof window.onTakabaDamageTaken === "function") {
            try { window.onTakabaDamageTaken(takabaAntiHpLost); } catch(e) {}
        }
        if (sourceAction && asPlayerHp < avoidanceHpBefore &&
            typeof window.MBAntiSpiralMarkAvoidanceZoneHit === "function") {
            window.MBAntiSpiralMarkAvoidanceZoneHit(sourceAction);
        }
        // Getting hit pauses recharge for 3 seconds and removes 50 percentage points:
        // 80% becomes 30%, rather than being multiplied by one half.
        asLastDamageAt = asClockNow();
        asChargeFrames = Math.max(0, asChargeFrames - 75);
        asCharging = false;
        asUpdateControls();
        const hpEl=document.getElementById("arenaHP"); if(hpEl)hpEl.innerText=Math.ceil(asPlayerHp);
        asPlayer.invuln = 42;
        asShake = Math.max(asShake, 10);
        asFlash = 10; asFlashColor = "#1f7bff";
        asText(asPlayer.x, asPlayer.y - 22, (label || "ГРАВИТАЦИОННЫЙ УДАР") + " -" + amount, "#70d9ff", 42);
        asSound(110, "sawtooth", 0.22, 0.09);
        // Contact hit: burst of luminous fragments and a pair of expanding rings.
        for(let i=0;i<26;i++){
            const angle=Math.PI*2*i/26+(Math.random()-.5)*.18, speed=1.8+Math.random()*4.6;
            if (true) asParticles.push({x:asPlayer.x,y:asPlayer.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:18+Math.floor(Math.random()*16),maxLife:34,color:i%3===0?"#ffffff":(i%2?"#69eaff":"#bd75ff"),size:1.8+Math.random()*3.5});
        }
        if(typeof window.antiSpiralAddShockwave==="function"){
            window.antiSpiralAddShockwave(asPlayer.x,asPlayer.y,"#64dbff",2,22,2);
        }
        if (asPlayerHp <= 0) asLose();
    }
    function asAddAttack(x, y, vx, vy, size, color, damage, kind) {
        asAttacks.push({x:x,y:y,vx:vx,vy:vy,spd:vx,spdY:vy,size:size||14,color:color||"#3abfff",damage:damage||12,kind:kind||"orb",life:250,phase:Math.random()*6});
        // Short, distinct launch sounds; throttle volleys so simultaneous spheres do not become deafening.
        const soundNow=Date.now();
        if(soundNow-asLastAttackSoundAt>85){
            asLastAttackSoundAt=soundNow;
            if(kind==="spiral")asSound(330+Math.random()*100,"triangle",.11,.035);
            else if(kind==="fall")asSound(175,"sawtooth",.16,.045);
            else if(kind==="orb")asSound(470+Math.random()*100,"sine",.10,.035);
            else asSound(260,"triangle",.11,.035);
        }
    }
    function asSpawnMugann() {
        const bounds = asBounds();
        const centerX = (bounds.left + bounds.right) * 0.5;
        const targetCount = asPhase >= 3 ? 2 : 1;
        const preferredSides = targetCount === 2 ? [-1, 1] : [asPlayer.x < centerX ? 1 : -1];
        const clampY = function(y) {
            return Math.max(bounds.top + 74, Math.min(bounds.bottom - 92, y));
        };
        for (let slot = 0; slot < preferredSides.length && asMuganns.length < targetCount; slot++) {
            const side = preferredSides[slot];
            if (asMuganns.some(function(existing) { return existing.side === side; })) continue;
            const x = side < 0 ? bounds.left + 32 : bounds.right - 32;
            const yOffset = targetCount === 2 ? (side < 0 ? -28 : 30) : -34;
            const y = clampY(asPlayer.y - 42 + yOffset);
            asMuganns.push({
                x:x, y:y, baseY:y, side:side,
                angle:Math.atan2(asPlayer.y-y, asPlayer.x-x),
                phase:Math.random()*Math.PI*2,
                hp:1, maxHp:1,
                fireTimer:34 + (side > 0 ? 20 : 0),
                flash:0,
                damage:asPhase>=3?18:(asPhase>=2?15:12)
            });
            asText(x, y - 48, targetCount === 2 ? "МУГАНН " + (side < 0 ? "A" : "B") : "МУГАНН", "#ffa4c3", 62);
        }
        if (asMuganns.length) {
            asText(200, 112, targetCount === 2 ? "ДВА МУГАНА ВОШЛИ В АРЕНУ!" : "МУГАНН ВОШЁЛ В АРЕНУ!", "#ffb0ca", 72);
            asSound(155, "sawtooth", .3, .09);
        }
    }

    function asMugannAddExplosion(x, y, scale, sparkCount) {
        const power = Math.max(.25, Math.min(1.8, Number(scale) || 1));
        const reduceGraphics = !!asFrameReduceGraphics;
        const phoneGraphics = !!asFramePhoneGraphics;
        const compactGraphics = reduceGraphics || phoneGraphics;
        let activeBlasts = 0;
        if (compactGraphics) {
            for (let i = 0; i < asMugannExplosions.length; i++) {
                if (asMugannExplosions[i] && asMugannExplosions[i].kind === "blast") activeBlasts++;
            }
        }
        const blastLimit = phoneGraphics ? 5 : 12;
        if (!compactGraphics || activeBlasts < blastLimit) {
            asMugannExplosions.push({
                kind: "blast", x: x, y: y, scale: power,
                rotation: Math.random() * Math.PI * 2,
                life: 26, maxLife: 26
            });
            if (asMugannExplosions.length > 72) asMugannExplosions.shift();
        }

        const requestedSparks = Number.isFinite(sparkCount) ? sparkCount : Math.round(12 + power * 9);
        const sparks = reduceGraphics
            ? Math.min(2, Math.max(0, 8 - asParticles.length))
            : (phoneGraphics ? Math.min(5, Math.max(0, 24 - asParticles.length)) : requestedSparks);
        const palette = ["#fff7dd", "#ffe06a", "#ff9b43", "#ff4e55", "#ffffff"];
        for (let i = 0; i < sparks; i++) {
            const angle = Math.PI * 2 * i / Math.max(1, sparks) + (Math.random() - .5) * .24;
            const speed = (2.1 + Math.random() * 4.6) * power;
            if (true) asParticles.push({
                x: x, y: y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                life: 14 + Math.floor(Math.random() * 13), maxLife: 27,
                color: palette[i % palette.length], size: 1.8 + Math.random() * 3.2 * power
            });
        }
        asShake = Math.max(asShake, 3.5 + power * 5.5);
        if (Date.now() - asLastMugannExplosionSoundAt > 85) {
            asLastMugannExplosionSoundAt = Date.now();
            asSound(72 + Math.random() * 38, "sawtooth", .34, .12);
        }
    }

    function asMugannDomeDistance(dome, x, y) {
        const rx = Math.max(1, Number(dome && dome.radiusX) || 62);
        const ry = Math.max(1, Number(dome && dome.radiusY) || 76);
        const dx = (x - dome.x) / rx;
        const dy = (y - dome.y) / ry;
        return dx * dx + dy * dy;
    }

    function asMugannKeepBulletInsideDome(bullet, previousX, previousY, nextX, nextY) {
        let dome = bullet.trappedDome;
        if (!dome || dome.life <= 0 || asMugannExplosions.indexOf(dome) < 0) {
            bullet.trappedDome = null;
            dome = null;
        }

        // A projectile may enter any live shell. Once inside, it is assigned to that
        // shell and cannot cross its boundary back to the outside.
        if (!dome) {
            for (let i = 0; i < asMugannExplosions.length; i++) {
                const candidate = asMugannExplosions[i];
                if (!candidate || candidate.kind !== "dome" || candidate.life <= 0) continue;
                const wasInside = asMugannDomeDistance(candidate, previousX, previousY) <= 1;
                const nowInside = asMugannDomeDistance(candidate, nextX, nextY) <= 1;
                if (wasInside || nowInside) {
                    dome = candidate;
                    bullet.trappedDome = candidate;
                    break;
                }
            }
        }
        if (!dome) return false;

        const nextDistance = asMugannDomeDistance(dome, nextX, nextY);
        if (nextDistance <= 1) return false;

        // Reflect the projectile on the inside of the elliptical barrier.
        const nxRaw = (nextX - dome.x) / (dome.radiusX * dome.radiusX);
        const nyRaw = (nextY - dome.y) / (dome.radiusY * dome.radiusY);
        const normalLength = Math.max(.0001, Math.hypot(nxRaw, nyRaw));
        const nx = nxRaw / normalLength;
        const ny = nyRaw / normalLength;
        const outwardSpeed = bullet.vx * nx + bullet.vy * ny;
        if (outwardSpeed > 0) {
            bullet.vx -= 2 * outwardSpeed * nx;
            bullet.vy -= 2 * outwardSpeed * ny;
        }

        const edgeScale = .985 / Math.sqrt(Math.max(.0001, nextDistance));
        bullet.x = dome.x + (nextX - dome.x) * edgeScale;
        bullet.y = dome.y + (nextY - dome.y) * edgeScale;
        dome.hitPulse = Math.max(Number(dome.hitPulse) || 0, 10);
        bullet.trail = [{ x: bullet.x, y: bullet.y }];

        for (let p = 0; p < 7; p++) {
            const angle = Math.atan2(ny, nx) + Math.PI + (Math.random() - .5) * 1.15;
            const speed = 1 + Math.random() * 2.4;
            if (true) asParticles.push({
                x: bullet.x, y: bullet.y,
                vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                life: 9 + Math.floor(Math.random() * 6), maxLife: 15,
                color: p % 2 ? "#fff0f8" : "#ff69a7",
                size: 1.5 + Math.random() * 2
            });
        }
        asSound(520, "sine", .055, .025);
        return true;
    }

    function asMugannKeepShardInsideDome(shard, previousX, previousY, nextX, nextY) {
        const dome = shard && shard.dome;
        if (!dome || dome.life <= 0 || asMugannExplosions.indexOf(dome) < 0) {
            if (shard) shard.dome = null;
            return false;
        }

        // Leave room for the shard's own radius so no part of the fragment crosses the shell.
        const rx = Math.max(2, dome.radiusX - Math.max(4, shard.size * .48));
        const ry = Math.max(2, dome.radiusY - Math.max(4, shard.size * .48));
        const dx = (nextX - dome.x) / rx;
        const dy = (nextY - dome.y) / ry;
        const distance = dx * dx + dy * dy;
        if (distance <= 1) return false;

        // Reflect the shard from the inside of the dome, just like a hard energy wall.
        const nxRaw = (nextX - dome.x) / (rx * rx);
        const nyRaw = (nextY - dome.y) / (ry * ry);
        const normalLength = Math.max(.0001, Math.hypot(nxRaw, nyRaw));
        const nx = nxRaw / normalLength;
        const ny = nyRaw / normalLength;
        const outwardSpeed = shard.vx * nx + shard.vy * ny;
        if (outwardSpeed > 0) {
            shard.vx -= 2 * outwardSpeed * nx;
            shard.vy -= 2 * outwardSpeed * ny;
        }

        const edgeScale = .965 / Math.sqrt(Math.max(.0001, distance));
        shard.x = dome.x + (nextX - dome.x) * edgeScale;
        shard.y = dome.y + (nextY - dome.y) * edgeScale;

        if (!shard.domeBounced) {
            shard.domeBounced = true;
            shard.domeFuse = 7 + Math.random() * 6;
            dome.hitPulse = Math.max(Number(dome.hitPulse) || 0, 13);
            for (let p = 0; p < 12; p++) {
                const angle = Math.atan2(ny, nx) + Math.PI + (Math.random() - .5) * 1.3;
                const speed = 1.2 + Math.random() * 3;
                if (true) asParticles.push({
                    x: shard.x, y: shard.y,
                    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                    life: 10 + Math.floor(Math.random() * 7), maxLife: 17,
                    color: p % 3 === 0 ? "#ffffff" : (p % 2 ? "#ff9fbd" : "#ff4e83"),
                    size: 1.8 + Math.random() * 2.6
                });
            }
            asSound(240, "sawtooth", .12, .05);
        }
        return true;
    }

    function asMugannOpenDome(x, y) {
        // A local shell, 1.5x larger than the Mugann, surrounds the exact machine hit.
        const dome = {
            kind:"dome",
            x:Number.isFinite(Number(x)) ? Number(x) : 200,
            y:Number.isFinite(Number(y)) ? Number(y) : 265,
            radiusX:62, radiusY:76,
            life:260, maxLife:260, rotation:0, hitPulse:0
        };
        asMugannExplosions.push(dome);
        if (asMugannExplosions.length > 72) asMugannExplosions.shift();
        asFlash = Math.max(asFlash, 9);
        asFlashColor = "#ffb0d1";
        asShake = Math.max(asShake, 13);
        asText(dome.x, dome.y - 86, "ЭНЕРГЕТИЧЕСКИЙ КУПОЛ!", "#ffd7eb", 64);
        asSound(58, "sawtooth", .55, .16);
        return dome;
    }

    function asMugannMakeVoxelBlocks(compactGraphics) {
        // Preserve the recognizable silhouette with fewer decorative cubes on phones.
        const rowHalfWidths = compactGraphics ? [2,3,4,4,4,3,2,1] : [3,4,5,6,6,6,5,5,4,3,2,1];
        const blocks = [];
        for (let row = 0; row < rowHalfWidths.length; row++) {
            const halfWidth = rowHalfWidths[row];
            for (let column = -halfWidth; column <= halfWidth; column++) {
                if (Math.random() < .045 && row > 1 && row < 10) continue;
                const targetX = column * 8.1 + (row % 2) * 2.2 + Math.sin(row * 1.17) * 2.8;
                const targetY = (row - 5.5) * 8.2;
                const size = 8.4 + Math.random() * 3.8;
                blocks.push({
                    fromX:(Math.random()-.5)*23,
                    fromY:(Math.random()-.5)*34,
                    targetX:targetX,
                    targetY:targetY,
                    size:size,
                    rotation:(Math.random()-.5)*.24,
                    delay:Math.random()*5.5,
                    bright:Math.random()<.19
                });
                // A few offset blocks create the layered depth visible in the reference.
                if (!compactGraphics && Math.random() < .20) {
                    blocks.push({
                        fromX:(Math.random()-.5)*25,
                        fromY:(Math.random()-.5)*36,
                        targetX:targetX+(Math.random()-.5)*5,
                        targetY:targetY+(Math.random()-.5)*5,
                        size:size*(.72+Math.random()*.18),
                        rotation:(Math.random()-.5)*.3,
                        delay:Math.random()*7,
                        bright:Math.random()<.25
                    });
                }
            }
        }
        return blocks;
    }

    function asDrawMugannVoxelBlock(c, block, x, y, scale, alpha, reduceGraphics) {
        const w = block.size * scale;
        const h = block.size * .78 * scale;
        
        c.save();
        c.translate(x, y);
        c.rotate(block.rotation);
        c.globalAlpha = alpha;
        c.lineJoin = "round";
        c.shadowColor = "#ff174f";
        c.shadowBlur = asFrameNoGlow ? 0 : (reduceGraphics ? 0 : 10);

        c.beginPath();
        c.moveTo(-w * .72, -h * .48);
        c.lineTo(0, 0);
        c.lineTo(0, h);
        c.lineTo(-w * .72, h * .52);
        c.closePath();
        c.fillStyle = block.bright ? "#3a0717" : "#17030b";
        c.fill();
        c.strokeStyle = "#ff174f";
        c.lineWidth = 1.65 * scale;
        c.stroke();

        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(w * .72, -h * .48);
        c.lineTo(w * .72, h * .52);
        c.lineTo(0, h);
        c.closePath();
        c.fillStyle = block.bright ? "#76152b" : "#430b1a";
        c.fill();
        c.strokeStyle = "#ff2858";
        c.lineWidth = 1.7 * scale;
        c.stroke();

        c.beginPath();
        c.moveTo(0, -h);
        c.lineTo(w * .72, -h * .48);
        c.lineTo(0, 0);
        c.lineTo(-w * .72, -h * .48);
        c.closePath();
        c.fillStyle = block.bright ? "#a51d3c" : "#681126";
        c.fill();
        c.strokeStyle = block.bright ? "#ff8b9e" : "#ff315f";
        c.lineWidth = 1.8 * scale;
        c.stroke();

        if (!reduceGraphics) {
            c.shadowBlur = asFrameNoGlow ? 0 : (6);
            c.strokeStyle = block.bright ? "#ffb3c2" : "rgba(255,66,103,.88)";
            c.lineWidth = Math.max(.55, scale * .9);
            c.beginPath();
            c.moveTo(-w * .48, -h * .36);
            c.lineTo(0, -h * .04);
            c.lineTo(w * .48, -h * .36);
            c.stroke();
        }
        c.restore();
    }

    function asDrawMugannVoxelTransition(c, mugann, reduceGraphics) {
        const effect=mugann.destruction;
        const elapsed=effect.elapsed;
        const centerX=mugann.x, centerY=mugann.y;
        const build=Math.max(0,Math.min(1,elapsed/19));
        c.save();
        c.globalAlpha=.16+.12*Math.sin(elapsed*.34);
        c.strokeStyle="#ff174f";
        c.lineWidth=1.5;
        c.shadowColor="#ff174f";
        c.shadowBlur=asFrameNoGlow ? 0 : (reduceGraphics?2:16);
        c.beginPath();
        c.ellipse(centerX,centerY,30+build*22,34+build*28,0,0,Math.PI*2);
        c.stroke();
        c.restore();

        for (let i=0;i<effect.blocks.length;i++) {
            const block=effect.blocks[i];
            const local=Math.max(0,Math.min(1,(elapsed-block.delay)/15));
            if(local<=0) continue;
            const eased=1-Math.pow(1-local,3);
            const x=centerX+block.fromX+(block.targetX-block.fromX)*eased;
            const y=centerY+block.fromY+(block.targetY-block.fromY)*eased;
            const scale=.12+.88*eased;
            const alpha=Math.min(1,local*1.7)*(elapsed>31?Math.max(.15,1-(elapsed-31)/8):1);
            asDrawMugannVoxelBlock(c,block,x,y,scale,alpha,reduceGraphics);
        }

        // A brief hot core flash marks the instant the cube mass finishes assembling.
        if(elapsed>17&&elapsed<29) {
            const pulse=Math.sin((elapsed-17)/12*Math.PI);
            c.save();
            c.globalAlpha=.12+pulse*.22;
            c.fillStyle="#ff315e";
            c.shadowColor="#ff174f";
            c.shadowBlur=asFrameNoGlow ? 0 : (reduceGraphics?2:22);
            c.beginPath();c.arc(centerX,centerY,15+pulse*24,0,Math.PI*2);c.fill();
            c.restore();
        }
    }

    const asMugannShardPointCache = Object.create(null);
    function asMugannShardPoints(shape) {
        if (asMugannShardPointCache[shape]) return asMugannShardPointCache[shape];
        let points;
        if (shape === "triangle") points = [[0,-1],[.9,.68],[-.9,.68]];
        else if (shape === "diamond") points = [[0,-1],[.72,0],[0,1],[-.72,0]];
        else if (shape === "square") points = [[-.72,-.72],[.72,-.72],[.72,.72],[-.72,.72]];
        else if (shape === "rectangle") points = [[-.9,-.52],[.9,-.52],[.9,.52],[-.9,.52]];
        else {
            const count = shape === "hexagon" ? 6 : (shape === "pentagon" ? 5 : 7);
            points = [];
            for (let i = 0; i < count; i++) {
                const angle = -Math.PI / 2 + i * Math.PI * 2 / count;
                const irregular = shape === "shard" && i % 2 ? .62 : 1;
                points.push([Math.cos(angle) * irregular, Math.sin(angle) * irregular]);
            }
        }
        asMugannShardPointCache[shape] = points;
        return points;
    }

    function asDrawMugannShardShape(c, shard, reduceGraphics) {
        const r = shard.size;
        const alpha = Math.min(1, Math.max(0, shard.life / 24));
        
        c.save();
        c.translate(shard.x, shard.y);
        c.rotate(shard.rotation);
        c.globalAlpha = alpha;
        c.lineJoin = "round";
        c.lineCap = "round";
        c.shadowColor = shard.glowColor;
        c.shadowBlur = asFrameNoGlow ? 0 : (reduceGraphics ? 0 : 12);

        if (shard.shape === "ring" || shard.shape === "circle") {
            c.beginPath();
            c.arc(0, 0, r * (shard.shape === "ring" ? .78 : 1), 0, Math.PI * 2);
            if (shard.shape === "circle" && !shard.outlineOnly) {
                c.globalAlpha = alpha * .25;
                c.fillStyle = shard.fillColor;
                c.fill();
                c.globalAlpha = alpha;
            }
            c.strokeStyle = shard.edgeColor;
            c.lineWidth = shard.shape === "ring" ? Math.max(1.7, r * .22) : Math.max(1.2, r * .16);
            c.stroke();
            if (!reduceGraphics && shard.shape === "ring" && r > 7) {
                c.globalAlpha *= .72;
                c.beginPath();
                c.arc(0, 0, r * .34, 0, Math.PI * 2);
                c.strokeStyle = "#ffffff";
                c.lineWidth = .85;
                c.stroke();
            }
        } else {
            const points = asMugannShardPoints(shard.shape);
            c.beginPath();
            c.moveTo(points[0][0] * r, points[0][1] * r);
            for (let i = 1; i < points.length; i++) {
                c.lineTo(points[i][0] * r, points[i][1] * r);
            }
            c.closePath();

            if (!shard.outlineOnly) {
                c.globalAlpha = alpha * .25;
                c.fillStyle = shard.fillColor;
                c.fill();
                c.globalAlpha = alpha;
            }

            if (reduceGraphics) {
                // Keep the exact silhouette and color, but draw one crisp outline
                // instead of two glowing strokes plus the internal white highlight.
                c.shadowBlur = asFrameNoGlow ? 0 : (0);
                c.strokeStyle = shard.edgeColor;
                c.lineWidth = Math.max(.85, r * .09);
                c.stroke();
            } else {
                c.strokeStyle = shard.glowColor;
                c.lineWidth = Math.max(1.3, r * .16);
                c.stroke();
                c.shadowBlur = asFrameNoGlow ? 0 : (0);
                c.strokeStyle = shard.edgeColor;
                c.lineWidth = Math.max(.75, r * .075);
                c.stroke();
                if (shard.shape === "triangle" || shard.shape === "diamond" || shard.shape === "shard") {
                    c.globalAlpha = alpha * .72;
                    c.beginPath();
                    c.moveTo(0, 0);
                    c.lineTo(points[0][0] * r * .62, points[0][1] * r * .62);
                    c.strokeStyle = "#ffffff";
                    c.lineWidth = .7;
                    c.stroke();
                }
            }
        }
        c.restore();
    }

    function asReleaseMugannFragments(mugann) {
        const effect=mugann.destruction;
        if(!effect||effect.released) return;
        effect.released=true;
        const originX=mugann.x,originY=mugann.y;
        const shapes=["triangle","triangle","diamond","ring","circle","hexagon","triangle","pentagon","rectangle","shard","ring","circle","square","diamond"];
        const palette=[
            {fill:"#ff4fc9",glow:"#ff68d7"},
            {fill:"#56dfff",glow:"#67eaff"},
            {fill:"#dfff52",glow:"#e6ff71"},
            {fill:"#a4ff6a",glow:"#adff80"},
            {fill:"#b88aff",glow:"#c19cff"},
            {fill:"#ffffff",glow:"#ffffff"},
            {fill:"#ff8ad7",glow:"#ffa4e3"}
        ];
        const count=56;
        for(let i=0;i<count;i++) {
            const angle=i*Math.PI*2/count+(Math.random()-.5)*.24;
            const speed=(effect.fullCharge?2.3:2.8)+Math.random()*(effect.fullCharge?3.5:4.7);
            const color=palette[Math.floor(Math.random()*palette.length)];
            const shape=shapes[Math.floor(Math.random()*shapes.length)];
            const size=4.8+Math.random()*7.2;
            asMugannShards.push({
                x:originX,y:originY,
                vx:Math.cos(angle)*speed,
                vy:Math.sin(angle)*speed-(Math.random()*.8),
                size:size,
                shape:shape,
                rotation:Math.random()*Math.PI*2,
                rotSpeed:(Math.random()-.5)*.19,
                life:effect.fullCharge?92+Math.floor(Math.random()*30):112+Math.floor(Math.random()*38),
                maxLife:effect.fullCharge?122:150,
                fillColor:color.fill,
                glowColor:color.glow,
                edgeColor:Math.random()<.7?"#ffffff":color.fill,
                outlineOnly:shape==="ring"||Math.random()<.34,
                damage:Math.max(4,Math.floor(mugann.damage*.42)),
                dome:effect.dome,
                domeBounced:false,
                domeFuse:0
            });
        }
        const phoneSparkCount = asFramePhoneGraphics ? 10 : 34;
        const releaseSparkCount = asFrameReduceGraphics ? 0 : phoneSparkCount;
        for(let i=0;i<releaseSparkCount;i++) {
            const angle=Math.PI*2*i/releaseSparkCount;
            const speed=1.1+Math.random()*3.8;
            const colors=["#ffffff","#ff6bd2","#67eaff","#e6ff71","#a4ff6a"];
            if (true) asParticles.push({
                x:originX,y:originY,
                vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
                life:18+Math.floor(Math.random()*15),maxLife:33,
                color:colors[i%colors.length],size:1.6+Math.random()*2.5
            });
        }
        asMugannAddExplosion(originX,originY,effect.fullCharge?1.05:.88,24);
        asText(originX,originY-28,effect.fullCharge?"МУГАНН РАСПАЛСЯ ВНУТРИ КУПОЛА!":"МУГАНН РАСПАЛСЯ!","#ffd7e5",78);
        asSound(720,"triangle",.42,.13);
        if(!asFrameReduceGraphics&&!asFramePhoneGraphics&&!effect.fullCharge&&typeof window.antiSpiralAddShockwave==="function") {
            window.antiSpiralAddShockwave(originX,originY,"#ff78a2",3,26,2.5);
        }
    }


    function asShatterMugann(index, x, y, fullCharge) {
        const mugann=asMuganns[index];
        if(!mugann||mugann.destruction) return;

        const dome=fullCharge?asMugannOpenDome(mugann.x,mugann.y):null;
        mugann.hp=0;
        mugann.fireTimer=999999;
        mugann.destruction={
            elapsed:0,
            duration:37,
            fullCharge:!!fullCharge,
            dome:dome,
            blocks:asMugannMakeVoxelBlocks(!!(asFrameReduceGraphics || asFramePhoneGraphics)),
            released:false
        };
        asFlash=Math.max(asFlash,fullCharge?9:6);
        asFlashColor=fullCharge?"#fff0f8":"#ff789f";
        asShake=Math.max(asShake,fullCharge?13:9);
        asMugannAddExplosion(mugann.x,mugann.y,.52,12);
        asSound(250,"sawtooth",.24,.08);
    }
    function asDrawMuganns(c, now) {
        const reduceGraphics = !!asFrameReduceGraphics;
        const phoneGraphics = !!asFramePhoneGraphics;
        const mugannLite = reduceGraphics || phoneGraphics;
        for (let i = asMuganns.length - 1; i >= 0; i--) {
            const mugann = asMuganns[i];
            if(mugann.destruction) {
                mugann.destruction.elapsed+=asTimeScale;
                asDrawMugannVoxelTransition(c,mugann,mugannLite);
                if(mugann.destruction.elapsed>=mugann.destruction.duration) {
                    asReleaseMugannFragments(mugann);
                    asMuganns.splice(i,1);
                }
                continue;
            }
            mugann.y = mugann.baseY + Math.sin(asFrame * .055 + mugann.phase) * 4;
            mugann.angle = Math.atan2(asPlayer.y - mugann.y, asPlayer.x - mugann.x);
            mugann.fireTimer -= asTimeScale;
            mugann.flash = Math.max(0, mugann.flash - asTimeScale);
            if (mugann.fireTimer <= 0) {
                const muzzleDistance = 25;
                const muzzleX = mugann.x + Math.cos(mugann.angle) * muzzleDistance;
                const muzzleY = mugann.y + Math.sin(mugann.angle) * muzzleDistance;
                const dx = asPlayer.x - muzzleX, dy = asPlayer.y - muzzleY;
                const distance = Math.max(1, Math.hypot(dx, dy));
                const speed = 4.0 + asPhase * .16;
                asMugannBullets.push({
                    x:muzzleX, y:muzzleY, vx:dx/distance*speed, vy:dy/distance*speed,
                    radius:7.4, life:132, damage:mugann.damage, trail:[],
                    color:"#ff287b"
                });
                mugann.fireTimer = asPhase >= 3 ? 58 : 72;
                mugann.flash = 7;
                asSound(390, "square", .12, .035);
            }

            c.save();
            c.translate(mugann.x, mugann.y);

            
                // Thin protective field around the hovering, faceless machine.
                c.globalAlpha = phoneGraphics ? .075 : (.11 + Math.abs(Math.sin(asFrame*.08+mugann.phase))*.045);
                c.strokeStyle = "#ff79a7";
                c.lineWidth = phoneGraphics ? .9 : 1.2;
                c.beginPath(); c.ellipse(0, -3, 41, 52, 0, 0, Math.PI*2); c.stroke();
    
                // Only the protective field is translucent. Restore full opacity for the Mugann itself.
                c.globalAlpha = 1;
                c.shadowBlur = asFrameNoGlow ? 0 : (0);
    
                // The unmistakable wide, flattened disc above the body.
                c.save();
                c.translate(0, -29);
                c.shadowColor = "#ff5d91";
                c.shadowBlur = asFrameNoGlow ? 0 : (mugannLite ? 0 : 12);
                c.fillStyle = "#4a4b53";
                c.strokeStyle = "#171820";
                c.lineWidth = 2.6;
                c.beginPath(); c.ellipse(0, 0, 37, 11.5, 0, 0, Math.PI*2); c.fill(); c.stroke();
                c.strokeStyle = "#d9d9df";
                c.lineWidth = 1.2;
                c.beginPath(); c.ellipse(0, -1.1, 32, 7.8, 0, Math.PI, Math.PI*2); c.stroke();
                c.strokeStyle = "#f14d80";
                c.lineWidth = 2.1;
                c.beginPath(); c.ellipse(0, 1, 36, 10.3, 0, .08, Math.PI-.08); c.stroke();
                c.beginPath(); c.ellipse(0, 1, 36, 10.3, 0, Math.PI+.08, Math.PI*2-.08); c.stroke();
                const panelCount = phoneGraphics ? 4 : (reduceGraphics ? 6 : 12);
                for (let panel = 0; panel < panelCount; panel++) {
                    const angle = panel * Math.PI*2/panelCount + mugann.phase*.08;
                    c.strokeStyle = panel%3===0 ? "#ff8fb0" : "#c94b70";
                    c.lineWidth = panel%3===0 ? 1.35 : .8;
                    c.beginPath();
                    c.moveTo(Math.cos(angle)*9, Math.sin(angle)*3.2);
                    c.lineTo(Math.cos(angle)*35, Math.sin(angle)*10.2);
                    c.stroke();
                }
                // The open-looking center of the saucer is dark and faceless.
                c.fillStyle = "#20212a";
                c.strokeStyle = "#f06a91";
                c.lineWidth = 1.4;
                c.beginPath(); c.ellipse(0, 0, 10.5, 4.1, 0, 0, Math.PI*2); c.fill(); c.stroke();
                c.restore();
    
                // Neck and central faceless core.
                c.fillStyle = "#5b303c";
                c.strokeStyle = "#f083a1";
                c.lineWidth = 1.35;
                c.beginPath();
                c.moveTo(-5,-21); c.lineTo(5,-21); c.lineTo(8,-11);
                c.lineTo(4,-7); c.lineTo(-4,-7); c.lineTo(-8,-11);
                c.closePath(); c.fill(); c.stroke();
    
                // Jagged side fins and narrow articulated arms.
                c.fillStyle = "#666873";
                c.strokeStyle = "#24232b";
                c.lineWidth = 1.7;
                c.beginPath();
                c.moveTo(-7,-12); c.lineTo(-19,-18); c.lineTo(-29,-8);
                c.lineTo(-22,1); c.lineTo(-31,12); c.lineTo(-21,17);
                c.lineTo(-10,6); c.lineTo(-5,0); c.closePath(); c.fill(); c.stroke();
                c.beginPath();
                c.moveTo(7,-12); c.lineTo(19,-18); c.lineTo(29,-8);
                c.lineTo(22,1); c.lineTo(31,12); c.lineTo(21,17);
                c.lineTo(10,6); c.lineTo(5,0); c.closePath(); c.fill(); c.stroke();
    
                // Main armor: angular red-brown body with light metallic facets.
                c.fillStyle = "#873b4a";
                c.strokeStyle = "#211d27";
                c.lineWidth = 2;
                c.beginPath();
                c.moveTo(-10,-13); c.lineTo(0,-18); c.lineTo(10,-13);
                c.lineTo(13,-2); c.lineTo(8,12); c.lineTo(0,18);
                c.lineTo(-8,12); c.lineTo(-13,-2); c.closePath(); c.fill(); c.stroke();
                c.fillStyle = "#c5c6ce";
                c.strokeStyle = "#f3dbe2";
                c.lineWidth = 1;
                c.beginPath(); c.moveTo(-8,-10); c.lineTo(-1,-14); c.lineTo(-2,1); c.lineTo(-11,5); c.closePath(); c.fill(); c.stroke();
                c.beginPath(); c.moveTo(8,-10); c.lineTo(1,-14); c.lineTo(2,1); c.lineTo(11,5); c.closePath(); c.fill(); c.stroke();
                c.fillStyle = "#3e3039";
                c.beginPath(); c.moveTo(-6,7); c.lineTo(0,2); c.lineTo(6,7); c.lineTo(0,15); c.closePath(); c.fill();
    
                // Long, pointed lower limbs like the angular panels in the reference.
                c.fillStyle = "#a74b5e";
                c.strokeStyle = "#241f29";
                c.lineWidth = 1.7;
                c.beginPath();
                c.moveTo(-7,8); c.lineTo(-14,17); c.lineTo(-16,31);
                c.lineTo(-9,26); c.lineTo(-3,14); c.closePath(); c.fill(); c.stroke();
                c.beginPath();
                c.moveTo(7,8); c.lineTo(14,17); c.lineTo(16,31);
                c.lineTo(9,26); c.lineTo(3,14); c.closePath(); c.fill(); c.stroke();
                c.fillStyle = "#d6d6dc";
                c.beginPath(); c.moveTo(-15,20); c.lineTo(-18,34); c.lineTo(-12,29); c.closePath(); c.fill(); c.stroke();
                c.beginPath(); c.moveTo(15,20); c.lineTo(18,34); c.lineTo(12,29); c.closePath(); c.fill(); c.stroke();
    
                // Thin hot-pink energy seams make it recognizably Mugann, not a generic drone.
                c.strokeStyle = "#ff6d9d";
                c.shadowColor = "#ff4f8e";
                c.shadowBlur = asFrameNoGlow ? 0 : (mugannLite ? 0 : 7);
                c.lineWidth = 1.45;
                c.beginPath();
                c.moveTo(-8,-10); c.lineTo(-2,-3); c.lineTo(0,7); c.lineTo(7,12);
                c.moveTo(8,-10); c.lineTo(2,-3); c.lineTo(0,7);
                c.moveTo(-24,-8); c.lineTo(-17,-2); c.lineTo(-12,5);
                c.moveTo(24,-8); c.lineTo(17,-2); c.lineTo(12,5);
                c.stroke();
    
                // A small directional emitter tracks the player without rotating the whole disc.
                c.save();
                c.rotate(mugann.angle);
                c.fillStyle = "#34313a";
                c.strokeStyle = "#f7b0c5";
                c.lineWidth = 1.2;
                c.beginPath();
                c.moveTo(3,-4); c.lineTo(18,-3); c.lineTo(23,0);
                c.lineTo(18,3); c.lineTo(3,4); c.closePath(); c.fill(); c.stroke();
                c.fillStyle = mugann.flash > 0 ? "#ffffff" : "#ff7ca6";
                c.shadowColor = "#ff5b93";
                c.shadowBlur = asFrameNoGlow ? 0 : (mugannLite ? 1 : 14);
                c.beginPath(); c.arc(18,0,3.2,0,Math.PI*2); c.fill();
                if (mugann.fireTimer < 17) {
                    c.globalAlpha = .12 + .12 * Math.abs(Math.sin(asFrame * .35));
                    c.strokeStyle = "#ffdce7";
                    c.lineWidth = 1.1;
                    if (!phoneGraphics) c.setLineDash([4,5]);
                    c.beginPath(); c.moveTo(24,0); c.lineTo(154,0); c.stroke();
                    if (!phoneGraphics) c.setLineDash([]);
                }
                c.restore();
    
            
            c.restore();

            // Mugann durability is intentionally hidden. Its destruction is a one-hit event.
        }

        // Ordinary aimed shots from the Mugann.
        for (let i = asMugannBullets.length - 1; i >= 0; i--) {
            const bullet = asMugannBullets[i];
            const previousX = bullet.x, previousY = bullet.y;
            bullet.trail.push({x:bullet.x,y:bullet.y});
            const trailLimit = phoneGraphics ? 2 : (reduceGraphics ? 4 : 9);
            if (bullet.trail.length > trailLimit) bullet.trail.shift();
            const nextX = bullet.x + bullet.vx * asTimeScale;
            const nextY = bullet.y + bullet.vy * asTimeScale;
            asMugannKeepBulletInsideDome(bullet, previousX, previousY, nextX, nextY);
            if (!bullet.trappedDome || asMugannDomeDistance(bullet.trappedDome, nextX, nextY) <= 1) {
                bullet.x = nextX;
                bullet.y = nextY;
            }
            bullet.life -= asTimeScale;
            if (asPlayer.invuln <= 0 && typeof window.MBImAuraTryDestroyAttack === "function" &&
                window.MBImAuraTryDestroyAttack(bullet, bullet.x, bullet.y, asPlayer.x, asPlayer.y)) {
                if (true) asParticles.push({x:bullet.x,y:bullet.y,vx:0,vy:0,life:16,maxLife:16,color:"#c77dff",size:5});
                asMugannBullets.splice(i,1);
                continue;
            }
            
                c.save();
                c.lineCap = "round";
                c.lineJoin = "round";
                // A long, saturated outer streak stays visible even with reduced effects enabled.
                for (let t = 1; t < bullet.trail.length; t++) {
                    const p0 = bullet.trail[t-1], p1 = bullet.trail[t], f = t / bullet.trail.length;
                    c.globalAlpha = .18 + f * .48;
                    c.strokeStyle = "#ff287b";
                    c.lineWidth = 2 + f * 5;
                    c.beginPath(); c.moveTo(p0.x,p0.y); c.lineTo(p1.x,p1.y); c.stroke();
                    if (!mugannLite) {
                        c.globalAlpha = .22 + f * .55;
                        c.strokeStyle = "#ffd1e1";
                        c.lineWidth = .8 + f * 1.5;
                        c.beginPath(); c.moveTo(p0.x,p0.y); c.lineTo(p1.x,p1.y); c.stroke();
                    }
                }
                // Dark rim + bright core make the projectile readable over both the arena and effects.
                c.globalAlpha = 1;
                c.fillStyle = "#ff287b";
                c.shadowColor = "#ff287b";
                c.shadowBlur = asFrameNoGlow ? 0 : (mugannLite ? 2 : 20);
                c.beginPath(); c.arc(bullet.x,bullet.y,bullet.radius+1.6,0,Math.PI*2); c.fill();
                c.shadowBlur = asFrameNoGlow ? 0 : (0);
                c.lineWidth = 1.8;
                c.strokeStyle = "#3b1027";
                c.stroke();
                c.fillStyle = "#ffffff";
                c.beginPath(); c.arc(bullet.x-1.6,bullet.y-1.6,bullet.radius*.43,0,Math.PI*2); c.fill();
                c.restore();
            

            if (asPlayerTouchesCircle(bullet.x,bullet.y,bullet.radius,.72)) {
                if (typeof window.MBUsoppBounceAttack === "function" &&
                    window.MBUsoppBounceAttack(bullet,bullet.x,bullet.y,asPlayer.x,asPlayer.y,
                        Math.max(5,Number(asPlayer.size)||8),Math.max(2,Number(bullet.radius)||5))) continue;
                asDamagePlayer(bullet.damage, "ВЫСТРЕЛ МУГАНА", bullet);
                asMugannBullets.splice(i,1);
                continue;
            }
            if (bullet.life <= 0 || bullet.x < -40 || bullet.x > 440 || bullet.y < -40 || bullet.y > 540) {
                asMugannBullets.splice(i,1);
            }
        }

        // Multicolored dimensional fragments (triangles, rings, diamonds and polygons) scatter and burst.
        for (let i = asMugannShards.length - 1; i >= 0; i--) {
            const shard = asMugannShards[i];
            const previousX = shard.x, previousY = shard.y;
            shard.vy += .055 * asTimeScale;
            const nextX = shard.x + shard.vx * asTimeScale;
            const nextY = shard.y + shard.vy * asTimeScale;
            shard.x = nextX;
            shard.y = nextY;
            if (shard.dome) asMugannKeepShardInsideDome(shard, previousX, previousY, nextX, nextY);
            shard.rotation += shard.rotSpeed * asTimeScale;
            shard.life -= asTimeScale;
            if (asPlayer.invuln <= 0 && typeof window.MBImAuraTryDestroyAttack === "function" &&
                window.MBImAuraTryDestroyAttack(shard, shard.x, shard.y, asPlayer.x, asPlayer.y)) {
                if (true) asParticles.push({x:shard.x,y:shard.y,vx:0,vy:0,life:16,maxLife:16,color:"#c77dff",size:5});
                asMugannShards.splice(i,1);
                continue;
            }

            asDrawMugannShardShape(c, shard, mugannLite);

            let hitPlayer = asPlayerTouchesCircle(shard.x,shard.y,shard.size*.72,.6);
            if (hitPlayer) {
                if (typeof window.MBUsoppBounceAttack === "function" &&
                    window.MBUsoppBounceAttack(shard,shard.x,shard.y,asPlayer.x,asPlayer.y,
                        Math.max(5,Number(asPlayer.size)||8),Math.max(2,Number(shard.size)||5))) continue;
                asDamagePlayer(shard.damage, "ОСКОЛОК МУГАНА", shard);
                asMugannAddExplosion(shard.x, shard.y, 1.05, 16);
                asMugannShards.splice(i,1);
                continue;
            }

            if (shard.dome) {
                if (shard.domeBounced) {
                    shard.domeFuse -= asTimeScale;
                    if (shard.domeFuse <= 0) {
                        asMugannAddExplosion(shard.x, shard.y, 1.0, 18);
                        asMugannShards.splice(i,1);
                        continue;
                    }
                }
                if (shard.life <= 0) {
                    asMugannAddExplosion(shard.x, shard.y, .9, 15);
                    asMugannShards.splice(i,1);
                }
                continue;
            }

            // Collisions with the arena frame or platforms trigger the fragment's burst.
            const arenaLeft = (400-asArenaWidth)/2 + 3;
            const arenaRight = (400+asArenaWidth)/2 - 3;
            const arenaTop = 55 + (445-asArenaHeight)/2 + 3;
            const arenaBottom = arenaTop + asArenaHeight - 3;
            let hitSurface = shard.x < arenaLeft || shard.x > arenaRight ||
                shard.y < arenaTop || shard.y > arenaBottom;
            if (!hitSurface) {
                for (let platformIndex = 0; platformIndex < asPlatforms.length; platformIndex++) {
                    const cachedPlatform = asFramePlatformCache[platformIndex];
                    const isSafePlatform = platformIndex === asFrameSafePlatformIndex;
                    if (cachedPlatform) {
                        if (!cachedPlatform.visible && !isSafePlatform) continue;
                    } else if (!asPlatformIsVisible(platformIndex, now) && !isSafePlatform) {
                        continue;
                    }
                    const platform = cachedPlatform
                        ? cachedPlatform.geometry
                        : asPlatformGeometry(asPlatforms[platformIndex], platformIndex, now);
                    if (shard.x + shard.size*.35 >= platform.x &&
                        shard.x - shard.size*.35 <= platform.x + platform.w &&
                        shard.y + shard.size*.35 >= platform.y &&
                        shard.y - shard.size*.35 <= platform.y + platform.h) {
                        hitSurface = true;
                        break;
                    }
                }
            }
            if (hitSurface) {
                asMugannAddExplosion(shard.x, shard.y, .88, 14);
                asMugannShards.splice(i,1);
                continue;
            }
            if (shard.life <= 0) {
                asMugannAddExplosion(shard.x, shard.y, .72, 12);
                asMugannShards.splice(i,1);
            }
        }

        // Draw the short-lived explosions and the expanding energy dome.
        for (let i = asMugannExplosions.length - 1; i >= 0; i--) {
            const effect = asMugannExplosions[i];
            effect.life -= asTimeScale;
            const progress = Math.max(0, Math.min(1, 1 - effect.life / effect.maxLife));
            const fade = Math.max(0, 1 - progress);
            c.save();
            if (effect.kind === "dome") {
                const grow = Math.min(1, progress * 7);
                const fadeOut = effect.life < 32 ? Math.max(.08, effect.life / 32) : 1;
                const pulse = Math.max(0, Number(effect.hitPulse) || 0);
                effect.hitPulse = Math.max(0, pulse - asTimeScale);
                const rx = effect.radiusX * grow;
                const ry = effect.radiusY * grow;
                const hitBoost = pulse > 0 ? .18 : 0;
                c.globalAlpha = (.12 + hitBoost) * fadeOut;
                c.fillStyle = "#ff5d9c";
                c.beginPath(); c.ellipse(effect.x,effect.y,rx,ry,0,0,Math.PI*2); c.fill();
                c.globalAlpha = (.82 + hitBoost) * fadeOut;
                c.strokeStyle = pulse > 0 ? "#fff4fb" : "#ff8fc0";
                c.lineWidth = pulse > 0 ? 4.5 : 3;
                c.shadowColor = "#ff4f98";
                c.shadowBlur = asFrameNoGlow ? 0 : (mugannLite ? 2 : 22);
                c.beginPath(); c.ellipse(effect.x,effect.y,rx,ry,0,0,Math.PI*2); c.stroke();
                c.globalAlpha = .5 * fadeOut;
                c.strokeStyle = "#fff0f8";
                c.lineWidth = 1.2;
                const ringCount = mugannLite ? 1 : 3;
                for (let ring = 1; ring <= ringCount; ring++) {
                    c.beginPath();
                    c.ellipse(effect.x,effect.y,rx*(.34+ring*.13),ry*(.34+ring*.13),0,0,Math.PI*2);
                    c.stroke();
                }
                c.globalAlpha = .3 * fadeOut;
                c.strokeStyle = "#ffb2d2";
                c.lineWidth = 1;
                const arcCount = mugannLite ? 2 : 8;
                for (let arc = 0; arc < arcCount; arc++) {
                    const angle = arc*Math.PI/4 + progress*1.7;
                    c.beginPath();
                    c.ellipse(effect.x,effect.y,rx*.74,ry*.74,angle,0,Math.PI*.72);
                    c.stroke();
                }
            } else {
                const radius = (8 + effect.scale * 54) * (1 - Math.pow(1 - progress, 2));
                const coreRadius = Math.max(1, radius * (1 - progress * .78));
                if (mugannLite) {
                    // Solid layered circles replace a fresh radial-gradient shader per blast.
                    c.globalAlpha = fade * .78;
                    c.fillStyle = "#8b263b";
                    c.beginPath(); c.arc(effect.x, effect.y, radius, 0, Math.PI * 2); c.fill();
                    c.globalAlpha = fade * .9;
                    c.fillStyle = "#ff9c4a";
                    c.beginPath(); c.arc(effect.x, effect.y, radius * .62, 0, Math.PI * 2); c.fill();
                    c.globalAlpha = fade * .9;
                    c.fillStyle = "#fff3c9";
                    c.beginPath(); c.arc(effect.x, effect.y, coreRadius * .22, 0, Math.PI * 2); c.fill();
                } else {
                    c.globalAlpha = fade;
                    const glow = c.createRadialGradient(effect.x,effect.y,0,effect.x,effect.y,radius);
                    glow.addColorStop(0,"rgba(255,255,245,.98)");
                    glow.addColorStop(.16,"rgba(255,231,143,.96)");
                    glow.addColorStop(.42,"rgba(255,132,62,.82)");
                    glow.addColorStop(.72,"rgba(255,64,76,.36)");
                    glow.addColorStop(1,"rgba(80,12,35,0)");
                    c.fillStyle = glow;
                    c.beginPath(); c.arc(effect.x,effect.y,radius,0,Math.PI*2); c.fill();
                    c.globalAlpha = fade*.94;
                    c.strokeStyle = "#ffd98a";
                    c.lineWidth = Math.max(1, 3.5*(1-progress));
                    c.shadowColor = "#ff6b45";
                    c.shadowBlur = asFrameNoGlow ? 0 : (16);
                    c.beginPath(); c.arc(effect.x,effect.y,radius*.78,0,Math.PI*2); c.stroke();
                    c.globalAlpha = fade*.78;
                    c.fillStyle = "#fff8df";
                    c.beginPath(); c.arc(effect.x,effect.y,coreRadius*.22,0,Math.PI*2); c.fill();
                    c.globalAlpha = fade*.34;
                    c.fillStyle = "#5b2639";
                    for (let puff = 0; puff < 5; puff++) {
                        const angle = puff * Math.PI * 2 / 5 + effect.rotation;
                        const px = effect.x + Math.cos(angle) * radius * .48;
                        const py = effect.y + Math.sin(angle) * radius * .48;
                        c.beginPath(); c.arc(px, py, radius * (.12 + puff * .012), 0, Math.PI * 2); c.fill();
                    }
                }
            }
            c.restore();
            if (effect.life <= 0) asMugannExplosions.splice(i,1);
        }
        c.globalAlpha = 1;
    }

    function asGravityBandForRatio(ratio) {
        if (ratio <= 0.20) return 4;
        if (ratio <= 0.25) return 3;
        if (ratio <= 0.50) return 2;
        if (ratio <= 0.75) return 1;
        return 0;
    }
    function asGravityIntervalForBand(band) {
        return [15000, 12000, 9000, 6000, 3000][Math.max(0, Math.min(4, band))];
    }
    function asUpdateGravityCadence(now, ratio) {
        const band = asGravityBandForRatio(ratio);
        if (band === asGravityIntervalBand) return;
        asGravityIntervalBand = band;
        asGravityNextShiftAt = now + asGravityIntervalForBand(band);
        if (band === 4) {
            asText(200, 96, "ФИНАЛЬНАЯ ГРАВИТАЦИЯ: КАЖДЫЕ 3 СЕКУНДЫ", "#ff568e", 130);
            asSound(68, "sawtooth", .55, .17);
        }
    }
    function asResetGravityCadence(now) {
        asGravityIntervalBand = asGravityBandForRatio(asBossMaxHp > 0 ? asBossHp / asBossMaxHp : 1);
        asGravityNextShiftAt = now + asGravityIntervalForBand(asGravityIntervalBand);
    }
    function asShiftGravity(now) {
        asGravityDirection = (asGravityDirection + 1) % 4;
        // Gravity accelerates as the boss loses HP: 15s, 12s, 9s, 6s, then 3s below 20%.
        asGravityIntervalBand = asGravityBandForRatio(asBossMaxHp > 0 ? asBossHp / asBossMaxHp : 1);
        asGravityNextShiftAt = now + asGravityIntervalForBand(asGravityIntervalBand);
        asGravityTransitionUntil = now + 1900;
        asMiniCooldownUntil = Math.max(asMiniCooldownUntil, now + 3500);
        asBossApproachFrames = 0;
        const bounds = asBounds();
        // Не телепортируем игрока: сила тяжести действительно меняет направление.
        if (asGravityDirection === 0) {
            asBoss.x = (bounds.left + bounds.right) / 2; asBoss.y = bounds.top + 32;
        } else if (asGravityDirection === 1) {
            asBoss.x = bounds.right - 28; asBoss.y = (bounds.top + bounds.bottom) / 2 - 43;
        } else if (asGravityDirection === 2) {
            asBoss.x = (bounds.left + bounds.right) / 2; asBoss.y = bounds.bottom - 125;
        } else {
            asBoss.x = bounds.left + 28; asBoss.y = (bounds.top + bounds.bottom) / 2 - 43;
        }
        const g = [{x:0,y:1},{x:-1,y:0},{x:0,y:-1},{x:1,y:0}][asGravityDirection];
        asPlayer.vx += g.x * 2.0; asPlayer.vy += g.y * 2.0;
        asPlayer.grounded = false; asPlayer.platformIndex = null;
        asBoss.flash = 0;
        // Preserve current projectiles and beams when gravity changes; let each move finish naturally.
        asAttacks.push({ kind: "gravityTell", timer: 90, color: "#ff5adf", damage: asPhase >= 3 ? 24 : 18, phase: 0 });
        asText(200, 112, "ГРАВИТАЦИЯ: " + asGravityLabels[asGravityDirection], "#83f4ff", 90);
        asText(200, 135, "НАПРАВЛЕНИЕ СИЛЫ ТЯЖЕСТИ ИЗМЕНИЛОСЬ!", "#ff9df0", 80);
        asShake = Math.max(asShake, 17);
        asFlash = Math.max(asFlash, 7); asFlashColor = "#763aff";
        asSound(95 + asGravityDirection * 55, "sawtooth", .3, .13);
    }
    function asSpawnPattern(now) {
        if (typeof window.MBIsZenoEraseActive === "function" &&
            window.MBIsZenoEraseActive("antispiral")) return;
        const damage = asPhase >= 3 ? 20 : (asPhase >= 2 ? 15 : 11);
        const floor = asFloor();
        const bounds = asBounds();
        if (asPattern === 0) {
            // Спиральный энергетический залп: между встречными потоками есть проходы.
            const base = Math.atan2(asPlayer.y - (asBoss.y + 35), asPlayer.x - asBoss.x) + now * .0018;
            const count = asPhase >= 3 ? 12 : 9;
            for (let i = 0; i < count; i++) {
                const a = base + i * Math.PI * 2 / count;
                asAddAttack(asBoss.x, asBoss.y + 35, Math.cos(a) * (2.25 + asPhase * .3), Math.sin(a) * (2.25 + asPhase * .3), 11 + (i % 3), i % 2 ? "#55d8ff" : "#bb6bff", damage, "spiral");
            }
            if (asPhase >= 2) {
                for (let i = 0; i < 4; i++) {
                    const a = base + Math.PI / 7 + i * Math.PI * 2 / 4;
                    asAddAttack(asBoss.x, asBoss.y + 35, Math.cos(a) * 2.6, Math.sin(a) * 2.6, 7, "#e4fdff", Math.max(6, damage - 4), "spiral");
                }
            }
        } else if (asPattern === 1) {
            // Руки Грандзебомы прочёсывают арену, а затем сам босс запускает преследующие снаряды.
            const firstY = Math.max(bounds.top + 95, Math.min(bounds.bottom - 28, asPlayer.y));
            asAttacks.push({ kind: "sweep", orientation: "horizontal", y: firstY, warning: 64, life: 15, color: "#ff67d8", damage: damage + 2, hit: false });
            if (asPhase >= 2) {
                asAttacks.push({ kind: "sweep", orientation: "horizontal", y: Math.max(bounds.top + 80, bounds.bottom - 82), warning: 88, life: 13, color: "#a66bff", damage: damage, hit: false });
            }
            const aimedAngle=Math.atan2(asPlayer.y-(asBoss.y+35),asPlayer.x-asBoss.x);
            const hunterCount=asPhase>=3?5:3;
            for(let h=0;h<hunterCount;h++){
                const spread=(h-(hunterCount-1)/2)*.2;
                asAddAttack(asBoss.x,asBoss.y+35,Math.cos(aimedAngle+spread)*2.35,Math.sin(aimedAngle+spread)*2.35,12,h%2?"#ff67d8":"#c18aff",damage+2,"orb");
                asAttacks[asAttacks.length-1].homing=true;
                asAttacks[asAttacks.length-1].turnRate=.045;
                asAttacks[asAttacks.length-1].maxSpeed=3.6;
            }
        } else if (asPattern === 2) {
            // Поток энергии Антиспиральщика падает по дорожкам, оставляя несколько окон.
            const left = (400 - asArenaWidth) / 2 + 18;
            const width = asArenaWidth - 36;
            const laneCount = 3;
            const safeLane = Math.floor(Math.random() * laneCount);
            for (let i = 0; i < laneCount; i++) {
                const laneX = left + width * (i + .5) / laneCount;
                if (i === safeLane || Math.abs(laneX - asPlayer.x) < 35) continue;
                asAddAttack(laneX, 58, (Math.random() - .5) * .35, 2.4 + Math.random() * .8, 13, "#5bc9ff", damage, "fall");
                if (asAttacks.length) asAttacks[asAttacks.length - 1].warning = 55;
            }
            if (asPhase >= 3) {
                asAttacks.push({ kind: "laser", orientation: "horizontal", x: 0, y: bounds.bottom - 74, warning: 45, life: 16, color: "#ff5cd6", damage: damage + 3, hit: false });
            }
        } else if (asPattern === 3) {
            asTriggerArenaWarp(now, "toggle", "РАЗРЕЗ ПРОСТРАНСТВА");
            // One clearly marked cross-cut, plus ONE secondary hazard (a sector wall OR a line).
            // Avoid stacking two barriers on top of a sweeping wall, which could close every escape route.
            const targetX=Math.max(bounds.left+22,Math.min(bounds.right-22,asPlayer.x));
            const targetY=Math.max(bounds.top+70,Math.min(bounds.bottom-55,asPlayer.y));
            asText(200,105,"РАЗРЕЗ ПРОСТРАНСТВА — УКЛОНИСЬ!","#bba0ff",72);
            asAttacks.push({kind:"laser",orientation:"vertical",x:targetX,y:0,warning:76,life:18,color:"#a978ff",damage:damage+2,hit:false});
            if(Math.random()<.58){
                const zone=Math.random()<.5?"lower":"upper";
                const zoneHeight=asPhase>=3?92:76;
                asAttacks.push({kind:"zoneLaser",zone:zone,height:zoneHeight,sweepDistance:asPhase>=3?96:76,warning:96,life:34,maxLife:34,color:zone==="lower"?"#65eaff":"#cf6bff",damage:damage+3,hit:false});
            }else{
                asAttacks.push({kind:"barrierLaser",orientation:"horizontal",x:0,y:targetY,warning:92,life:18,thickness:asPhase>=3?30:24,color:"#55dcff",damage:damage+3,hit:false});
            }
        } else if (asPattern === 4) {
            // Мультивселенский лабиринт: платформы дрожат и оставляют призрачные копии.
            if (asLabyrinthTimer <= 0) {
                asLabyrinthTimer = asPhase >= 3 ? 205 : 175;
                asText(200, 105, "МУЛЬТИВСЕЛЕНСКИЙ ЛАБИРИНТ!", "#d9b5ff", 72);
                asFlash = Math.max(asFlash, 5); asFlashColor = "#8d64ff";
                asSound(120, "sawtooth", .28, .08);
            }
            if (asPhase >= 3) {
                [-64, 64].forEach(function(offset, i) {
                    const x = Math.max(bounds.left + 24, Math.min(bounds.right - 24, asPlayer.x + offset));
                    asAttacks.push({ kind: "mark", x: x, y: Math.max(bounds.top + 75, asPlayer.y), timer: 54 + i * 12, radius: 26, damage: damage, color: i ? "#55e4ff" : "#c17aff", life: 0, hit: false });
                });
            }
        } else if (asPattern === 5) {
            // Один Муганн остаётся на арене, пока игрок не уничтожит его буром.
            asSpawnMugann();
        } else if (asPattern === 6) {
            asTriggerArenaWarp(now, "toggle", "СДВИГ ВЕРОЯТНОСТИ");
            // Сдвиг вероятности: будущие позиции помечаются до того, как пространство взорвётся.
            const count = asPhase >= 3 ? 3 : 2;
            const offsets = count === 3 ? [-75, 0, 75] : [-48, 48];
            for (let i = 0; i < count; i++) {
                const x = Math.max(bounds.left + 20, Math.min(bounds.right - 20, asPlayer.x + offsets[i]));
                asAttacks.push({ kind: "mark", x: x, y: Math.max(bounds.top + 75, Math.min(bounds.bottom - 15, asPlayer.y)), timer: 52 + i * 9, radius: 25 + asPhase * 2, damage: damage + 2, life: 0, hit: false, color: i % 2 ? "#ff66c7" : "#b46cff" });
            }
            // Персонажный приём: босс отмечает сердце и выпускает короткую веерную охоту.
            const aim=Math.atan2(asPlayer.y-(asBoss.y+38),asPlayer.x-asBoss.x);
            for(let h=-1;h<=1;h++){
                asAddAttack(asBoss.x,asBoss.y+38,Math.cos(aim+h*.24)*2.7,Math.sin(aim+h*.24)*2.7,13,h===0?"#ffffff":"#ff66c7",damage+3,"orb");
                asAttacks[asAttacks.length-1].homing=true;
                asAttacks[asAttacks.length-1].turnRate=.055;
                asAttacks[asAttacks.length-1].maxSpeed=4;
            }
        } else if (asPattern === 8) {
            asTriggerArenaWarp(now, "toggle", "ЧЁРНАЯ КОРОНА");
            // The Black Crown gives a long warning, then chooses either a broad sector wall
            // OR a horizontal cross-laser with two separated markers—never all of them at once.
            const targetX=Math.max(bounds.left+24,Math.min(bounds.right-24,asPlayer.x));
            const targetY=Math.max(bounds.top+55,Math.min(bounds.bottom-30,asPlayer.y));
            asText(200,105,"ЧЁРНАЯ КОРОНА — НАЙДИ ПРОХОД!","#ff8bf3",82);
            asShake=Math.max(asShake,6);asSound(82,"sawtooth",.28,.1);
            asAttacks.push({kind:"laser",orientation:"vertical",x:targetX,y:0,warning:82,life:16,color:"#f566ff",damage:damage+2,hit:false});
            if(Math.random()<.5){
                const zone=Math.random()<.5?"lower":"upper";
                asAttacks.push({kind:"zoneLaser",zone:zone,height:asPhase>=3?100:82,sweepDistance:asPhase>=3?98:80,warning:100,life:36,maxLife:36,color:zone==="lower"?"#61eaff":"#e05dff",damage:damage+3,hit:false});
            }else{
                asAttacks.push({kind:"laser",orientation:"horizontal",x:0,y:targetY,warning:94,life:16,color:"#62eaff",damage:damage+3,hit:false});
                for(let mark=0;mark<2;mark++){
                    const side=mark===0?-1:1;
                    asAttacks.push({
                        kind:"mark",
                        x:Math.max(bounds.left+asPlayer.size+16,Math.min(bounds.right-asPlayer.size-16,targetX+side*(asPhase>=3?72:62))),
                        y:Math.max(bounds.top+asPlayer.size+18,Math.min(bounds.bottom-asPlayer.size-18,targetY+(mark===0?-34:34))),
                        timer:88+mark*16,radius:20+asPhase,damage:damage+1,life:0,hit:false,
                        color:mark===0?"#ff67d8":"#7e79ff"
                    });
                }
            }
        } else if (asPattern === 9) {
            // Записываем 2,5 секунды, затем призрачное сердце повторяет путь в исходном направлении.
            asAttacks.push({
                kind: "fateTrace", phase: "record", timer: 150,
                path: [], damage: damage + 2, life: 0
            });
            asTriggerArenaWarp(now, "toggle", "ЗАПИСЬ СУДЬБЫ");
            asText(200, 108, "ЗАПИСЬ СУДЬБЫ — НЕ ПОВТОРЯЙ СВОЙ ПУТЬ!", "#83edff", 92);
        } else if (asPattern === 10) {
            asStartCloneHunt(now);
            asText(200, 108, "ЧЕТЫРЕ ЛИКА — УГАДАЙ ОРИГИНАЛ!", "#83edff", 105);
        } else {
            // Две галактики сжимаются в шар; затем следует Infinity Big Bang Storm.
            if (asUltimateActive || asPatternSpawned) return;
            asUltimateActive = true;
            asPatternSpawned = true;
            const playerPlatform = asPlayer.platformIndex;
            const safeIndex = playerPlatform !== null && playerPlatform >= 0 && asPlatformIsVisible(playerPlatform, now) ? playerPlatform : 0;
            asAttacks.push({ kind: "bigbang", phase: "charge", timer: 168, life: 0, color: "#d5a0ff", damage: 40 + asPhase * 5, safePlatformIndex: safeIndex, hit: false, mergePulse: 0 });
            asText(200, 105, "ДВЕ ВСЕЛЕННЫЕ — ОДИН ВЫСТРЕЛ!", "#f0caff", 96);
            asSound(68, "sawtooth", .65, .13);
            asShake = Math.max(asShake, 7);
        }
        if((asPattern===0||asPattern===2)&&Math.random()<(asPhase>=3?.22:.13)){
            const remix=Math.floor(Math.random()*2);
            if(remix===0){
                // A pair of moderately slow homing shards: dangerous but escapable.
                const aim=Math.atan2(asPlayer.y-(asBoss.y+36),asPlayer.x-asBoss.x);
                for(let h=-1;h<=1;h+=2){
                    asAddAttack(asBoss.x,asBoss.y+36,Math.cos(aim+h*.32)*2.2,Math.sin(aim+h*.32)*2.2,9,"#f0a2ff",Math.max(5,damage-3),"orb");
                    asAttacks[asAttacks.length-1].homing=true;
                    asAttacks[asAttacks.length-1].turnRate=.026;
                    asAttacks[asAttacks.length-1].maxSpeed=3.0;
                }
            }else{
                // A single delayed marker, not a second full laser wall.
                const markX=Math.max(bounds.left+asPlayer.size+18,Math.min(bounds.right-asPlayer.size-18,asPlayer.x+asPlayer.vx*8));
                const markY=Math.max(bounds.top+asPlayer.size+18,Math.min(bounds.bottom-asPlayer.size-18,asPlayer.y+asPlayer.vy*6));
                asAttacks.push({kind:"mark",x:markX,y:markY,timer:76,radius:20+asPhase,damage:damage,life:0,hit:false,color:"#68eaff"});
            }
        }
        asSound(asPattern === 1 ? 180 : (asPattern === 3 ? 125 : 300), "sawtooth", asPattern === 3 ? .22 : .14, asPattern >= 3 ? .07 : .055);
    }
    function asCloneSlots() {
        const b = asBounds();
        const w = b.right - b.left, h = b.bottom - b.top;
        return [
            { x: b.left + w * .20, y: b.top + h * .27 },
            { x: b.left + w * .80, y: b.top + h * .27 },
            { x: b.left + w * .22, y: b.top + h * .65 },
            { x: b.left + w * .78, y: b.top + h * .65 }
        ];
    }
    function asShuffleCloneTargets(now) {
        const live = asClones.filter(function(clone) { return clone.alive; });
        if (live.length < 2 || asClonePhase !== "shuffle") return;
        const slots = asCloneSlots();
        for (let i = slots.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const temp = slots[i]; slots[i] = slots[j]; slots[j] = temp;
        }
        live.forEach(function(clone, i) {
            const target = slots[i];
            clone.fromX = clone.x; clone.fromY = clone.y;
            clone.toX = target.x; clone.toY = target.y;
            clone.moveStart = now; clone.moveDuration = 310;
        });
        asCloneNextShuffleAt = now + 720 + Math.random() * 170;
        asSound(330 + Math.random() * 120, "triangle", .09, .035);
    }
    function asMoveClonesToSlots(now) {
        const live = asClones.filter(function(clone) { return clone.alive; });
        const slots = asCloneSlots();
        for (let i = slots.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const temp = slots[i]; slots[i] = slots[j]; slots[j] = temp;
        }
        live.forEach(function(clone, i) {
            const target = slots[i];
            clone.fromX = clone.x; clone.fromY = clone.y;
            clone.toX = target.x; clone.toY = target.y;
            clone.moveStart = now; clone.moveDuration = 570;
        });
        asClonePhase = "scatter";
        asCloneStageUntil = now + 570;
        asCloneNextShuffleAt = asCloneStageUntil + 350;
        asText(200, 125, "ЛИКИ РАСХОДЯТСЯ — СЛЕДИ ЗА ОРИГИНАЛОМ!", "#83eaff", 76);
        asSound(260, "sine", .18, .055);
    }
    function asStartCloneHunt(now) {
        const bounds = asBounds();
        const centerX = (bounds.left + bounds.right) / 2;
        const centerY = (bounds.top + bounds.bottom) / 2;
        const originalIndex = Math.floor(Math.random() * 4);
        // All four likenesses appear around the true boss, then converge into a tight cluster
        // in the center before spreading to their first shuffled positions.
        const startOffsets = [
            {x:-45,y:-24},{x:45,y:-24},{x:-45,y:24},{x:45,y:24}
        ];
        const centerOffsets = [
            {x:-23,y:-20},{x:23,y:-20},{x:-23,y:20},{x:23,y:20}
        ];
        asCloneMode = true;
        asCloneUntil = Infinity;
        asClonePhase = "gather";
        asCloneStageUntil = now + 620;
        asCloneNextShuffleAt = Infinity;
        asClones = startOffsets.map(function(offset, i) {
            const x = asBoss.x + offset.x;
            const y = asBoss.y + 8 + offset.y;
            const target = centerOffsets[i];
            return {
                x:x,y:y,fromX:x,fromY:y,
                toX:centerX+target.x,toY:centerY+target.y,
                moveStart:now,moveDuration:620,phase:Math.random()*Math.PI*2,
                alive:true,isOriginal:i===originalIndex,identity:i
            };
        });
        asTriggerArenaWarp(now, "toggle", "ЧЕТЫРЕ ЛИКА");
        asShake = Math.max(asShake, 7);
        asFlash = Math.max(asFlash, 5); asFlashColor = "#6bcbff";
        asText(200, 108, "ОРИГИНАЛ СОЗДАЁТ ТРИХ ЛОЖНЫХ ЛИКОВ!", "#c4a5ff", 90);
        asText(200, 128, "ОНИ СХОДЯТСЯ В ЦЕНТР...", "#7feeff", 86);
        asSound(145, "sawtooth", .32, .1);
    }
    function asUpdateCloneHunt(now) {
        if (!asCloneMode) return;
        const live = asClones.filter(function(clone) { return clone.alive; });
        // If every false likeness is gone, leave the original at its last clone position.
        // The player must still hit that visible target; the hidden center boss stays untargetable.
        if (live.length === 1 && live[0].isOriginal) {
            if (asClonePhase !== "reveal") {
                asClonePhase = "reveal";
                asCloneNextShuffleAt = Infinity;
                asText(live[0].x, live[0].y + 60, "ПОСЛЕДНИЙ ЛИК — ПОПАДИ В НЕГО!", "#8ff8ff", 78);
                asSound(640, "triangle", .24, .08);
            }
            return;
        }
        asClones.forEach(function(clone) {
            if (!clone.alive) return;
            const t = Math.max(0, Math.min(1, (now - clone.moveStart) / Math.max(1, clone.moveDuration)));
            const eased = t * t * (3 - 2 * t);
            clone.x = clone.fromX + (clone.toX - clone.fromX) * eased;
            clone.y = clone.fromY + (clone.toY - clone.fromY) * eased;
        });
        if (asClonePhase === "reveal") return;
        if (asAimMode) return;
        // If the 1.5-second aiming window ended without a shot, resume shuffling.
        if (asClonePhase === "shuffle" && asCloneNextShuffleAt === Infinity) {
            asCloneNextShuffleAt = now + 250;
        }
        if (asClonePhase === "gather" && now >= asCloneStageUntil) {
            asMoveClonesToSlots(now);
            return;
        }
        if (asClonePhase === "scatter" && now >= asCloneStageUntil) {
            asClonePhase = "shuffle";
            asCloneNextShuffleAt = now + 220;
            return;
        }
        if (asClonePhase === "shuffle" && now >= asCloneNextShuffleAt) asShuffleCloneTargets(now);
    }
    function asDrawCloneHunt(c, now) {
        const reduceGraphics = !!(asFrameReduceGraphics || asFramePhoneGraphics);
        asClones.forEach(function(clone) {
            if (!clone.alive) return;
            c.save();
            c.globalAlpha = .22 + Math.abs(Math.sin(now / 130 + clone.phase)) * .14;
            c.strokeStyle = "#8e67ff"; c.lineWidth = 1.4;
            c.shadowColor = "#a968ff"; c.shadowBlur = asFrameNoGlow ? 0 : (asBossGlow(14));
            c.beginPath(); c.ellipse(clone.x, clone.y, 39, 49.4, Math.sin(now / 700 + clone.phase) * .12, 0, Math.PI * 2); c.stroke();
            c.restore();
            asDrawAntiSpiralHead(c, clone.x, clone.y, .86 * 1.3, now + clone.phase * 120, 1);
            c.save();
            c.globalAlpha = .9; c.fillStyle = asClonePhase === "reveal" ? "#8ff8ff" : "#bdf5ff";
            c.textAlign = "center"; c.font = "bold 9px monospace";
            c.fillText(asClonePhase === "reveal" ? "ОРИГИНАЛ" : "?", clone.x, clone.y + 51);
            c.restore();
        });
        const liveCount = asClones.filter(function(clone) { return clone.alive; }).length;
        c.save();
        c.fillStyle = "rgba(2,4,18,.92)"; c.fillRect(43, 98, 314, 23);
        c.strokeStyle = "#70eaff"; c.lineWidth = 1.2; c.strokeRect(43, 98, 314, 23);
        c.fillStyle = "#d2fbff"; c.font = "bold 10px monospace"; c.textAlign = "center";
        c.fillText(liveCount + " ЛИКА · НАЙДИ НАСТОЯЩЕГО", 200, 113);
        c.restore();
    }
        function asTriggerArenaWarp(now, mode, name) {
        if (now < asArenaLockUntil) return;
        const compact = mode === "collapse" ? true : mode === "expand" ? false : !asLastArenaWarpCompact;
        asLastArenaWarpCompact = compact;
        asTargetWidth = compact ? 264 : 400;
        asTargetHeight = compact ? 342 : 470;
        asArenaWarpUntil = now + 1480;
        asArenaLockUntil = now + 3650;
        asLastArenaShift = now;
        asText(200, 128, compact ? "ПРОСТРАНСТВО СЖИМАЕТСЯ!" : "ПРОСТРАНСТВО РАСКРЫВАЕТСЯ!", compact ? "#ff8ef2" : "#79efff", 76);
        if (name) asText(200, 146, name, "#ddc7ff", 56);
        asShake = Math.max(asShake, compact ? 9 : 6);
        asFlash = Math.max(asFlash, 5); asFlashColor = compact ? "#cf69ff" : "#53dfff";
        asSound(compact ? 78 : 190, "sawtooth", .26, .09);
    }
    function asUpdateArenaWarp(now) {
        if (!asArenaWarpUntil || now < asArenaWarpUntil) return;
        asArenaWarpUntil = 0;
        asTargetWidth = 400; asTargetHeight = 470;
        asArenaLockUntil = now + 2200;
        asText(200, 150, "ГРАНИЦЫ РЕАЛЬНОСТИ ВОССТАНОВЛЕНЫ", "#83eaff", 48);
    }
    function asShiftArena(now) {
        if (!asLastArenaShift) asLastArenaShift = now;
        if (now < asArenaLockUntil || now - asLastArenaShift < 6200) return;
        asLastArenaShift = now;
        const wide = asArenaWidth < 340;
        asTargetWidth = wide ? 400 : 264;
        asTargetHeight = wide ? 470 : 342;
        asLastArenaWarpCompact = !wide;
        asText(200, 85, wide ? "ПРОСТРАНСТВО РАСКРЫВАЕТСЯ" : "ПРОСТРАНСТВО РЕЗКО СЖИМАЕТСЯ", "#67d8ff", 70);
        asShake = 7;
        asSound(wide ? 100 : 125, "sawtooth", 0.3, 0.07);
    }
    function asKeyDown(ev) {
        if (!asActive) return;
        const k = typeof window.MBGetPhysicalKey === "function" ? window.MBGetPhysicalKey(ev) : String(ev.key || "").toLowerCase();
        if (["arrowleft","arrowright","arrowup","arrowdown"," ","w","a","s","d","enter","z","x"].includes(k)) ev.preventDefault();
        if ((k === "z" || k === "x") && !asKeys[k]) asStartCharge();
        asKeys[k] = true;
        if (k === "escape" && asState === "fight" && asAimMode) {
            asAimMode = false;
            if (asCloneMode) asCloneNextShuffleAt = asGameClock + 250;
            asText(200, 110, "ПРИЦЕЛ ОТМЕНЁН", "#bbaaff", 42);
            asUpdateControls(); return;
        }
        if ((k === "escape" || k === "enter") && asState === "cinematic") { ev.preventDefault(); asFinishCinematic(true); return; }
        if (k === "escape" && asState === "intro") { asStop(); asRestoreStartButton(); }
    }
    function asKeyUp(ev) {
        const k = typeof window.MBGetPhysicalKey === "function" ? window.MBGetPhysicalKey(ev) : String(ev.key || "").toLowerCase();
        asKeys[k] = false;
        if (k === "z" || k === "x") asReleaseCharge();
    }
    function asPointerDown(ev) {
        if (!asActive) return;
        const c = asCanvas(); if (!c) return;
        const rect = c.getBoundingClientRect();
        const x = (ev.clientX - rect.left) * 400 / rect.width;
        const y = (ev.clientY - rect.top) * 500 / rect.height;
        if (asState === "intro") { asBegin(); return; }
        if (asState === "cinematic") { asFinishCinematic(true); return; }
        if (asState === "mini") {
            asPointer.down = true;
            asPointer.id = ev.pointerId;
            asPointer.x = x;
            asPointer.y = y;
            asPointer.direction = 0;
            if (c.setPointerCapture) { try { c.setPointerCapture(ev.pointerId); } catch(e) {} }
            return;
        }
        if (asState !== "fight") return;
        if (asAimMode) {
            asAimCursor = { x: x, y: y };
            asFireDrill(x, y);
            return;
        }
        if (asCloneMode) {
            for (let ci = 0; ci < asClones.length; ci++) {
                const clone = asClones[ci];
                if (clone.alive && Math.hypot(x - clone.x, y - clone.y) < 31.2) {
                    asFireDrill(x, y);
                    return;
                }
            }
        }
        // Прямое нажатие на босса тоже направляет выстрел точно в точку касания.
        if (Math.hypot(x - asBoss.x, y - (asBoss.y + AS_ANTISPIRAL_HITBOX_CENTER_Y)) < AS_ANTISPIRAL_HITBOX_RADIUS) {
            asFireDrill(x, y);
            return;
        }
        if (y > 430 && x > 150 && x < 250 && asPlayer.grounded) {
            asTryJump();
            return;
        }
        asPointer.down = true; asPointer.id = ev.pointerId; asPointer.x = x; asPointer.y = y; asPointer.direction = 0;
        if (c.setPointerCapture) { try { c.setPointerCapture(ev.pointerId); } catch(e) {} }
    }
    function asPointerMove(ev) {
        if (!asActive) return;
        const c = asCanvas(); if (!c) return;
        const rect = c.getBoundingClientRect();
        const x = (ev.clientX - rect.left) * 400 / rect.width;
        const y = (ev.clientY - rect.top) * 500 / rect.height;
        if (asAimMode) { asAimCursor = { x: x, y: y }; return; }
        if (!asPointer.down || asPointerChargeMode) return;
        asPointer.x = x;
        asPointer.y = y;
    }
    function asPointerUp(ev) {
        if (asPointer.id !== null && ev.pointerId !== undefined && ev.pointerId !== asPointer.id) return;
        if (asPointerChargeMode) {
            asPointerChargeMode = false;
            asReleaseCharge();
        }
        asPointer.down = false; asPointer.id = null; asPointer.direction = 0;
    }
    function asBind() {
        const c=asCanvas(); if(!c) return false;
        c.addEventListener("pointerdown",asPointerDown);
        c.addEventListener("pointermove",asPointerMove);
        c.addEventListener("pointerup",asPointerUp);
        c.addEventListener("pointercancel",asPointerUp);
        window.addEventListener("keydown",asKeyDown,{passive:false});
        window.addEventListener("keyup",asKeyUp);
        return true;
    }
    function asUnbind() {
        const c=asCanvas();
        if(c) {
            c.removeEventListener("pointerdown",asPointerDown);
            c.removeEventListener("pointermove",asPointerMove);
            c.removeEventListener("pointerup",asPointerUp);
            c.removeEventListener("pointercancel",asPointerUp);
        }
        window.removeEventListener("keydown",asKeyDown);
        window.removeEventListener("keyup",asKeyUp);
        asKeys=Object.create(null); asPointer.down=false; asPointer.id=null;
        asPointerChargeMode=false; asCharging=false; asChargeFrames=0;
    }
    function asBegin() {
        if(!asActive || asState==="fight") return;
        asState="fight"; asPatternTimer=0; asLastArenaShift=asGameClock;
        asGravityDirection=0; asResetGravityCadence(asGameClock);
        asLastDamageAt=asClockNow(); asNextShotAt=0; asChargeFrames=0; asCharging=false;
        asPlayer={x:200,y:asFloor(),vx:0,vy:0,size:12,invuln:0,grounded:true,platformIndex:-1};
        asText(200,250,"ПОКАЖИ СВОЮ ВОЛЮ!","#7de1ff",90);
        asSound(420,"sine",0.35,0.12);
    }
    function asDreamElement(parent, tag, text, css) {
        const el = document.createElement(tag);
        if (text !== undefined && text !== null) el.textContent = String(text);
        if (css) {
            if (/^[a-z0-9_-]+$/i.test(css)) el.className = css;
            else el.style.cssText = css;
        }
        parent.appendChild(el);
        return el;
    }
    function asDreamButton(parent, label, accent, action, fogged) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.style.cssText =
            "display:block;width:100%;min-height:52px;padding:12px 14px;margin:7px 0;" +
            "border:1px solid " + accent + ";border-radius:12px;" +
            "background:linear-gradient(145deg,rgba(39,37,67,.96),rgba(9,11,27,.98));" +
            "color:#fff;font:900 12px/1.4 Arial,sans-serif;letter-spacing:.55px;" +
            "cursor:pointer;touch-action:manipulation;opacity:" + (fogged ? ".8" : "1") + ";" +
            "filter:" + (fogged ? "blur(1.5px)" : "none") + ";" +
            "box-shadow:0 0 17px " + accent + "20;";
        button.addEventListener("click", action);
        parent.appendChild(button);
        return button;
    }
    function asCreateDreamOverlay() {
        if (asDreamOverlay && asDreamOverlay.parentNode) asDreamOverlay.remove();
        const overlay = document.createElement("div");
        overlay.id = "antiSpiralDreamEnding";
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-label", "Концовка Антиспиральщика");
        overlay.style.cssText =
            "position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;" +
            "justify-content:center;padding:14px;overflow:auto;box-sizing:border-box;" +
            "background:radial-gradient(ellipse at 50% 10%,rgba(91,86,155,.35),transparent 55%),rgba(2,3,12,.96);" +
            "backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);font-family:Arial,sans-serif;color:#fff;";
        const style = document.createElement("style");
        style.textContent =
            "#antiSpiralDreamEnding *{box-sizing:border-box}" +
            "#antiSpiralDreamEnding .as-dream-panel{width:min(780px,100%);max-height:calc(100dvh - 28px);overflow:auto;" +
            "padding:clamp(15px,3.5vw,29px);border:1px solid rgba(181,157,255,.42);border-radius:19px;" +
            "background:radial-gradient(ellipse at top,rgba(80,68,135,.34),transparent 58%),linear-gradient(145deg,rgba(11,12,29,.99),rgba(3,5,16,.995));" +
            "box-shadow:0 25px 90px rgba(0,0,0,.7),inset 0 0 36px rgba(114,83,200,.09);color:#fff}" +
            "#antiSpiralDreamEnding .as-dream-title{font-size:clamp(22px,4.7vw,34px);font-weight:1000;line-height:1.16;letter-spacing:1px;text-align:center;margin:0 0 12px;color:#e6dcff;text-shadow:0 0 23px rgba(155,117,255,.36)}" +
            "#antiSpiralDreamEnding .as-dream-copy{font-size:13px;line-height:1.7;color:#d8d7e8;margin:10px 0}" +
            "#antiSpiralDreamEnding .as-dream-status{display:flex;flex-wrap:wrap;gap:7px;justify-content:center;margin:15px 0}" +
            "#antiSpiralDreamEnding .as-dream-status span{border:1px solid rgba(165,151,236,.34);border-radius:9px;padding:8px 10px;background:rgba(22,23,48,.72);font-size:10px;font-weight:900;color:#eee6ff}" +
            "#antiSpiralDreamEnding .as-dream-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:10px 0 16px}" +
            "#antiSpiralDreamEnding .as-dream-card{min-width:0;padding:9px 7px;border:1px solid rgba(179,153,255,.34);border-radius:10px;background:linear-gradient(145deg,rgba(32,30,62,.94),rgba(9,13,32,.97));text-align:center}" +
            "#antiSpiralDreamEnding .as-dream-card-name{font-size:11px;font-weight:900;line-height:1.35;overflow-wrap:anywhere;color:#f3edff}" +
            "#antiSpiralDreamEnding .as-dream-level{font-size:9px;font-weight:900;color:#f0ceff;margin-top:6px;letter-spacing:.35px}" +
            "@media(min-width:620px){#antiSpiralDreamEnding .as-dream-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}";
        overlay.appendChild(style);
        document.body.appendChild(overlay);
        asDreamOverlay = overlay;
        return overlay;
    }
    function asReplaceDreamPanel(overlay) {
        const oldPanels = overlay.querySelectorAll(".as-dream-panel");
        oldPanels.forEach(function(oldPanel) { oldPanel.remove(); });
        const panel = document.createElement("div");
        panel.className = "as-dream-panel";
        overlay.appendChild(panel);
        return panel;
    }
    function asAnimateDreamOutcome(panel, waking) {
        const wrap = document.createElement("div");
        wrap.className = "as-dream-outcome-animation";
        wrap.style.cssText = "position:relative;width:100%;max-width:720px;height:clamp(150px,27vw,230px);margin:0 auto 16px;overflow:hidden;border-radius:14px;border:1px solid " + (waking ? "rgba(116,223,255,.55)" : "rgba(180,156,255,.45)") + ";background:linear-gradient(145deg,#07121b,#11132a 55%,#090914);box-shadow:inset 0 0 32px " + (waking ? "rgba(67,216,255,.12)" : "rgba(160,112,255,.14)") + ";";
        const canvas = document.createElement("canvas");
        canvas.width = 720; canvas.height = 230;
        canvas.style.cssText = "display:block;width:100%;height:100%;";
        wrap.appendChild(canvas);
        panel.appendChild(wrap);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        let raf = 0;
        const started = performance.now();
        function heart(x, y, scale, alpha) {
            ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); ctx.globalAlpha = alpha;
            ctx.fillStyle = "#ff315b"; ctx.shadowColor = "#ff315b"; ctx.shadowBlur = asFrameNoGlow ? 0 : (18);
            ctx.beginPath(); ctx.moveTo(0, 18); ctx.bezierCurveTo(-9, 10, -30, -4, -26, -20);
            ctx.bezierCurveTo(-23, -34, -7, -34, 0, -21); ctx.bezierCurveTo(8, -35, 25, -32, 28, -19);
            ctx.bezierCurveTo(31, -4, 9, 10, 0, 18); ctx.closePath(); ctx.fill();
            ctx.shadowBlur = asFrameNoGlow ? 0 : (0); ctx.fillStyle = "#fff4f7";
            ctx.beginPath(); ctx.ellipse(-8,-16,3,4.5,-.1,0,Math.PI*2); ctx.ellipse(8,-16,3,4.5,.1,0,Math.PI*2); ctx.fill();
            ctx.restore();
        }
        function frame(now) {
            if (!wrap.isConnected) { cancelAnimationFrame(raf); return; }
            const t = (now - started) / 1000;
            const w = canvas.width, h = canvas.height;
            ctx.clearRect(0,0,w,h);
            const glow = ctx.createRadialGradient(w*.5,h*.45,8,w*.5,h*.45,300);
            glow.addColorStop(0,waking?"rgba(62,219,255,.2)":"rgba(159,106,255,.18)");
            glow.addColorStop(1,"rgba(0,0,0,0)");
            ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
            for(let i=0;i<36;i++){
                const x=(i*137.5+t*(waking?58:13))%w, y=(i*53.7+Math.sin(t*1.4+i)*9)%h;
                ctx.fillStyle=waking?"rgba(133,239,255,.65)":"rgba(204,179,255,.52)";
                ctx.fillRect(x,y,1.5+(i%3),1.5+(i%3));
            }
            // Monitor and desk are kept in both endings to connect the dream to the player's survival-game obsession.
            ctx.fillStyle="#1b2530";ctx.strokeStyle=waking?"#78e7ff":"#9f8ad9";ctx.lineWidth=3;
            ctx.beginPath();ctx.roundRect(350,24,310,154,10);ctx.fill();ctx.stroke();
            ctx.fillStyle=waking?"#19333d":"#20233a";ctx.fillRect(361,35,288,132);
            if(waking){
                const crack = Math.min(1,t/2.2);
                ctx.strokeStyle="rgba(187,248,255,"+(.4+.6*Math.abs(Math.sin(t*5)))+")";ctx.lineWidth=1.5+crack*1.8;
                for(let i=0;i<9;i++){const x=370+i*32;ctx.beginPath();ctx.moveTo(505,91);ctx.lineTo(x,40+(i%4)*25);ctx.lineTo(x+(i%2?19:-14),163);ctx.stroke();}
                ctx.fillStyle="#c9faff";ctx.font="900 13px monospace";ctx.fillText("DREAM ERROR",405,104);
                ctx.fillStyle="#65dfff";ctx.fillText("SAVE NOT FOUND",397,126);
                const shards=22;
                for(let i=0;i<shards;i++){const a=i*2.399,dist=(t*37+i*13)%100;ctx.fillStyle="rgba(125,234,255,"+Math.max(.1,1-dist/110)+")";ctx.beginPath();ctx.moveTo(505+Math.cos(a)*dist,91+Math.sin(a)*dist);ctx.lineTo(505+Math.cos(a+.24)*(dist+8),91+Math.sin(a+.24)*(dist+8));ctx.lineTo(505+Math.cos(a-.18)*(dist+13),91+Math.sin(a-.18)*(dist+13));ctx.closePath();ctx.fill();}
                heart(175,119,1.65,.85+Math.sin(t*9)*.15);
                ctx.fillStyle="#d7fbff";ctx.font="900 13px monospace";ctx.fillText("WAKE UP",110,194);
                ctx.strokeStyle="rgba(116,223,255,.8)";ctx.beginPath();ctx.moveTo(210,122);ctx.lineTo(326,122);ctx.stroke();
                ctx.fillStyle="#75e7ff";ctx.beginPath();ctx.arc(326,122,3+Math.sin(t*8)*2,0,Math.PI*2);ctx.fill();
            }else{
                ctx.fillStyle="#9a8bff";ctx.font="900 13px monospace";ctx.fillText("PERFECT WORLD",425,87);
                ctx.fillStyle="#b8f7ce";ctx.font="900 11px monospace";ctx.fillText("SAVE: FOREVER",435,111);
                ctx.fillStyle="rgba(158,123,255,.14)";ctx.fillRect(361,35,288,132);
                heart(205,116,1.8,.7+Math.sin(t*1.8)*.2);
                // The dream gently pulls the heart toward the monitor and dims the room.
                const drift=Math.sin(t*1.3)*8;
                heart(265+drift,123,1.05,.3);
                ctx.fillStyle="rgba(6,7,20,"+(.08+.13*(.5+.5*Math.sin(t*1.1))+Math.min(.38,t*.025))+")";ctx.fillRect(0,0,w,h);
                ctx.fillStyle="#d6caff";ctx.font="900 12px monospace";ctx.fillText("STAY IN THE DREAM",85,194);
                ctx.strokeStyle="rgba(180,156,255,.7)";ctx.beginPath();ctx.moveTo(245,121);ctx.lineTo(328,121);ctx.stroke();
            }
            ctx.fillStyle="rgba(255,255,255,.8)";ctx.font="800 9px monospace";ctx.fillText(waking?"REALITY RESTORED":"DREAM LOOP ACTIVE",18,18);
            raf=requestAnimationFrame(frame);
        }
        raf=requestAnimationFrame(frame);
        wrap._stopDreamAnimation=function(){cancelAnimationFrame(raf);};
    }

    function asRenderDreamOutcome(kind) {
        const overlay = asDreamOverlay || document.getElementById("antiSpiralDreamEnding");
        if (!overlay) return;
        const panel = asReplaceDreamPanel(overlay);
        const waking = kind === "wake";
        // The soundtrack ends for either ending. Waking exposes the lie with a glitch hit;
        // staying in the dream cuts the music immediately, without the truth-reveal sound.
        if (window.ASDreamCinematic) {
            if (waking && typeof window.ASDreamCinematic.revealTruth === "function") {
                window.ASDreamCinematic.revealTruth();
            } else if (!waking && typeof window.ASDreamCinematic.stopMusic === "function") {
                window.ASDreamCinematic.stopMusic();
            }
        }
        asAnimateDreamOutcome(panel, waking);
        asDreamElement(panel, "div",
            waking ? "СБОЙ ИЛЛЮЗИИ · РЕАЛЬНОСТЬ" : "КОНЦОВКА · ПОРАЖЕНИЕ",
            "font-size:10px;font-weight:900;letter-spacing:1.8px;text-align:center;color:" +
            (waking ? "#7eeaff" : "#ff8199") + ";margin:0 0 10px;");
        asDreamElement(panel, "h1", waking ? "ТЫ ПРОСНУЛСЯ" : "ТЫ ОСТАЛСЯ ВО СНЕ",
            "font-size:clamp(24px,5vw,36px);line-height:1.14;text-align:center;margin:0 0 18px;font-weight:1000;color:" +
            (waking ? "#dcfaff" : "#ffc4d0") + ";");
        if (waking) {
            asDreamElement(panel, "p",
                "Ты проснулся. Ты искал части серверного блока, потому что без него нельзя восстановить сохранение любимой игры. Во сне Антиспиральщик показал тебе готовый результат: блок собран, сохранение возвращено, а все эволюционные карты прокачаны до 7-го уровня. Но это только иллюзия: тебе дали итог, не решив настоящую проблему, чтобы ты захотел остаться.",
                "font-size:14px;line-height:1.7;color:#e8e8f5;margin:0 0 12px;");
            asDreamElement(panel, "p",
                "В этом и обман: ты получил счастливый финал, не пройдя свой путь. В настоящем мире сохранение всё ещё потеряно, а серверный блок не собран. Антиспиральщик хотел, чтобы ты принял красивую подделку вместо настоящего решения.",
                "font-size:14px;line-height:1.7;color:#ffb2c0;margin:0 0 12px;");
            asDreamElement(panel, "p",
                "Антиспиральщик уже исчез. Перед уходом он понял, зачем ты ищешь серверный блок и почему так дорожишь своим сохранением. Возможно, это его тронуло: он оставил тебе ещё один фрагмент блока. Этот кусок настоящий и останется у тебя после возвращения.",
                "font-size:14px;line-height:1.7;color:#c9f8ff;margin:0 0 20px;");
            asDreamButton(panel, "ЗАБРАТЬ ФРАГМЕНТ И ВЕРНУТЬСЯ В ИГРУ", "#69e9ff", function() {
                if (asDreamEndingChoice !== "wake-reveal") return;
                asDreamEndingChoice = "wake-finish";
                try {
                    if (typeof defeatedBosses !== "undefined" && Array.isArray(defeatedBosses) && !defeatedBosses.includes(1500)) {
                        defeatedBosses.push(1500);
                    }
                    const alreadyAwarded = typeof slotData !== "undefined" && slotData &&
                        slotData.antiSpiralServerPieceAwarded === true;
                    if (!alreadyAwarded) {
                        if (typeof slotData !== "undefined" && slotData) {
                            // Flag first: addItem() saves automatically.
                            slotData.antiSpiralServerPieceAwarded = true;
                        }
                        if (typeof addItem === "function") {
                            addItem("server_block", 1);
                        } else if (typeof inventory !== "undefined" && inventory) {
                            inventory.server_block = Math.min(20, (Number(inventory.server_block) || 0) + 1);
                        }
                    }
                    if (typeof currentEnemy !== "undefined" && currentEnemy) currentEnemy.hp = 0;
                    if (typeof saveAll === "function") saveAll();
                } catch (e) {
                    console.error("[АНТИСПИРАЛЬЩИК] Не удалось сохранить истинную концовку:", e);
                }
                if (asDreamOverlay && asDreamOverlay.parentNode) asDreamOverlay.remove();
                asDreamOverlay = null;
                try {
                    if (typeof victory === "function") victory();
                } catch (e) {
                    console.error("[АНТИСПИРАЛЬЩИК] Ошибка перехода к победе:", e);
                }
            }, false);
        } else {
            asDreamElement(panel, "p",
                "Ты решил остаться в мире, где всё уже исправлено за тебя: серверный блок собран, сохранение любимой игры возвращено, а все эволюционные карты прокачаны. Но это только сон. Ты выбрал готовый результат вместо того, чтобы продолжить путь и добиться настоящего восстановления.",
                "font-size:14px;line-height:1.7;color:#f1dfe6;margin:0 0 12px;");
            asDreamElement(panel, "p",
                "Эта концовка засчитывается как поражение. Во сне сохранение кажется восстановленным, но в реальности оно всё ещё потеряно, а серверный блок не собран. Антиспиральщик остаётся победителем.",
                "font-size:13px;line-height:1.7;color:#ff9eaf;margin:0 0 20px;font-weight:800;");
            asDreamButton(panel, "ЗАКРЫТЬ КОНЦОВКУ", "#ff7994", function() {
                if (asDreamEndingChoice !== "stay") return;
                if (window.ASDreamCinematic && typeof window.ASDreamCinematic.stopMusic === "function") {
                    window.ASDreamCinematic.stopMusic();
                }
                if (asDreamOverlay && asDreamOverlay.parentNode) asDreamOverlay.remove();
                asDreamOverlay = null;
                asRestoreStartButton();
            }, false);
        }
    }
    function asShowDreamEnding() {
        const overlay = asCreateDreamOverlay();
        asDreamWakeCount = 0;
        asDreamEndingChoice = "dream";
        const finishCinematic = function() {
            if (!overlay.parentNode || asDreamEndingChoice !== "dream") return;
            asShowDreamChoices(overlay);
        };
        if (window.ASDreamCinematic && typeof window.ASDreamCinematic.start === "function") {
            window.ASDreamCinematic.start(overlay, finishCinematic);
        } else {
            // Нельзя блокировать концовку, если отдельный файл анимации не загрузился.
            finishCinematic();
        }
    }
    function asSilenceDreamChoiceMusic() {
        asDreamChoiceSilenceMusic = true;
        try {
            if (window.ASDreamCinematic && typeof window.ASDreamCinematic.stopMusic === "function") {
                window.ASDreamCinematic.stopMusic();
            }
        } catch (e) {}
        try {
            if (typeof window.stopAllMusic === "function") window.stopAllMusic();
        } catch (e) {}
    }

    function asPlayDreamWakeClickSound(clickCount) {
        const step = Math.max(1, Math.min(AS_DREAM_WAKE_TAPS_REQUIRED, Number(clickCount) || 1));
        const intensity = step / AS_DREAM_WAKE_TAPS_REQUIRED;
        let audioContext = asDreamClickAudioContext;
        try {
            if (!audioContext) {
                const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                if (!AudioContextClass) {
                    asSound(760 - step * 31, step < 5 ? "triangle" : step < 10 ? "square" : "sawtooth",
                        .09 + intensity * .08, .035 + intensity * .035);
                    return;
                }
                audioContext = new AudioContextClass();
                asDreamClickAudioContext = audioContext;
            }

            function playLayers() {
                if (!audioContext || audioContext.state === "closed") return;
                const now = audioContext.currentTime + .012;
                const baseFrequency = Math.max(42, 760 - step * 39 + Math.sin(step * 2.1) * step * 11);
                const waveform = step < 4 ? "triangle" : step < 7 ? "square" : step < 11 ? "sawtooth" : "square";
                const layerCount = Math.min(6, 1 + Math.floor((step - 1) / 2));

                // Early clicks are tidy little bleeps. Later ones split into detuned,
                // descending, overlapping tones with increasingly unreasonable intervals.
                for (let i = 0; i < layerCount; i++) {
                    const oscillator = audioContext.createOscillator();
                    const gain = audioContext.createGain();
                    const filter = audioContext.createBiquadFilter();
                    const delay = i * (step >= 8 ? .012 : .018);
                    const start = now + delay;
                    const oddRatio = step < 4
                        ? 1 + i * .18
                        : 0.35 + Math.abs(Math.sin(step * 1.73 + i * 2.4)) * (2.2 + step * .23);
                    const startFrequency = Math.max(35, baseFrequency * oddRatio);
                    const endFrequency = Math.max(28,
                        startFrequency * (step < 4 ? .72 : (Math.sin(step * 1.9 + i) < 0 ? .22 : 2.8 + intensity * 5)));

                    oscillator.type = waveform;
                    oscillator.frequency.setValueAtTime(startFrequency, start);
                    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + .11 + intensity * .16);
                    oscillator.detune.setValueAtTime(Math.sin(step * 2.2 + i * 4.1) * step * 5, start);

                    filter.type = step < 5 ? "lowpass" : step < 10 ? "bandpass" : "highpass";
                    filter.frequency.setValueAtTime(Math.max(120, 1800 - step * 90 + i * 240), start);
                    filter.Q.setValueAtTime(1.2 + intensity * 8, start);

                    const peak = Math.min(.105, .034 + intensity * .055) / (1 + i * .65);
                    gain.gain.setValueAtTime(.0001, start);
                    gain.gain.exponentialRampToValueAtTime(peak, start + .008);
                    gain.gain.exponentialRampToValueAtTime(.0001, start + .14 + intensity * .28);

                    oscillator.connect(filter);
                    filter.connect(gain);
                    gain.connect(audioContext.destination);
                    oscillator.start(start);
                    oscillator.stop(start + .16 + intensity * .3);
                }

                // Add more static as the dream becomes less coherent.
                if (step >= 3) {
                    const duration = .035 + intensity * .12;
                    const length = Math.max(1, Math.floor(audioContext.sampleRate * duration));
                    const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
                    const data = buffer.getChannelData(0);
                    for (let i = 0; i < length; i++) {
                        const fade = Math.pow(1 - i / length, .8);
                        data[i] = (Math.random() * 2 - 1) * fade;
                    }
                    const noise = audioContext.createBufferSource();
                    const filter = audioContext.createBiquadFilter();
                    const gain = audioContext.createGain();
                    noise.buffer = buffer;
                    filter.type = step < 7 ? "highpass" : step < 11 ? "bandpass" : "peaking";
                    filter.frequency.setValueAtTime(600 + ((step * 419) % 4200), now);
                    filter.Q.setValueAtTime(1 + intensity * 12, now);
                    gain.gain.setValueAtTime(.0001, now);
                    gain.gain.exponentialRampToValueAtTime(Math.min(.085, .018 + intensity * .067), now + .006);
                    gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
                    noise.connect(filter);
                    filter.connect(gain);
                    gain.connect(audioContext.destination);
                    noise.start(now);
                }

                // The last presses get a short, deliberately dissonant alarm stinger.
                if (step >= 11) {
                    const stinger = audioContext.createOscillator();
                    const stingerGain = audioContext.createGain();
                    stinger.type = step >= 14 ? "sawtooth" : "square";
                    stinger.frequency.setValueAtTime(step >= 15 ? 47 : 130 + (step % 3) * 83, now);
                    stinger.frequency.exponentialRampToValueAtTime(step >= 15 ? 1700 : 39, now + .19);
                    stingerGain.gain.setValueAtTime(.0001, now);
                    stingerGain.gain.exponentialRampToValueAtTime(step >= 15 ? .09 : .045, now + .012);
                    stingerGain.gain.exponentialRampToValueAtTime(.0001, now + .24);
                    stinger.connect(stingerGain);
                    stingerGain.connect(audioContext.destination);
                    stinger.start(now);
                    stinger.stop(now + .26);
                }
            }

            if (audioContext.state === "suspended") {
                audioContext.resume().then(playLayers).catch(function () {
                    asSound(760 - step * 31, step < 5 ? "triangle" : "sawtooth",
                        .1 + intensity * .08, .04 + intensity * .04);
                });
            } else {
                playLayers();
            }
        } catch (e) {
            // Keep the interaction usable even in browsers without Web Audio support.
            asSound(760 - step * 31, step < 5 ? "triangle" : "sawtooth",
                .1 + intensity * .08, .04 + intensity * .04);
        }
    }

    function asShowDreamChoices(overlay) {
        const panel = asReplaceDreamPanel(overlay);

        // Остаётся только чёрный экран и две кнопки.
        overlay.style.background = "#000";
        overlay.style.backdropFilter = "none";
        overlay.style.webkitBackdropFilter = "none";
        overlay.style.padding = "18px";
        panel.style.cssText =
            "width:100%;max-width:520px;max-height:none;overflow:visible;" +
            "margin:0;padding:0;border:0;border-radius:0;background:transparent;" +
            "box-shadow:none;color:#fff;";

        const buttons = document.createElement("div");
        buttons.style.cssText =
            "display:flex;justify-content:center;align-items:center;gap:12px;" +
            "width:100%;flex-wrap:wrap;margin:0;padding:0;";
        panel.appendChild(buttons);

        function makePlainEndingButton(label) {
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = label;
            button.style.cssText =
                "display:block;flex:1 1 190px;min-width:0;max-width:250px;" +
                "min-height:58px;padding:14px 18px;margin:0;" +
                "border:1px solid #eee;border-radius:0;background:#000;color:#fff;" +
                "box-shadow:none;text-shadow:none;filter:none;" +
                "font:700 14px/1.3 Arial,sans-serif;letter-spacing:.4px;" +
                "cursor:pointer;touch-action:manipulation;transform-origin:50% 50%;" +
                "will-change:transform,filter;";
            button.addEventListener("mouseenter", function () {
                if (!button._endingAnimation) button.style.background = "#171717";
            });
            button.addEventListener("mouseleave", function () {
                button.style.background = "#000";
            });
            buttons.appendChild(button);
            return button;
        }

        // Each click shakes both choices. The wake button grows increasingly unstable.
        function animateChoiceButton(button, intensity, seed) {
            if (!button || typeof button.animate !== "function") return;
            if (button._endingAnimation) {
                button._endingAnimation.cancel();
                button._endingAnimation = null;
            }

            const level = Math.max(1, Math.min(AS_DREAM_WAKE_TAPS_REQUIRED, intensity));
            const x = Math.round(Math.sin(level * 2.17 + seed) * (3 + level * 1.8));
            const y = Math.round(Math.cos(level * 1.63 + seed) * (2 + level * 1.2));
            const rotation = Math.round(Math.sin(level * 1.31 + seed) * (1.5 + level * 0.9) * 10) / 10;
            const skew = Math.round(Math.cos(level * 1.77 + seed) * level * 1.05 * 10) / 10;
            const scale = 1 + Math.sin(level * 1.91 + seed) * Math.min(.13, level * .009);
            const hue = (level * 47 + seed * 31) % 360;
            const blur = level >= 10 ? Math.min(1.4, (level - 9) * .2) : 0;

            const base = { transform: "translate(0,0) rotate(0deg) skewX(0deg) scale(1)", filter: "none" };
            const first = {
                transform: "translate(" + (x * .35) + "px," + (y * -.45) + "px) rotate(" + (rotation * 1.7) +
                    "deg) skewX(" + (-skew) + "deg) scale(" + (1 - (scale - 1) * .45) + ")",
                filter: "hue-rotate(" + hue + "deg) blur(" + (blur * .25) + "px)"
            };
            const glitch = {
                transform: "translate(" + (-x * 1.2) + "px," + (y * 1.4) + "px) rotate(" + (-rotation * 1.3) +
                    "deg) skewX(" + (skew * 1.4) + "deg) scale(" + (2 - scale) + ")",
                filter: "hue-rotate(" + (hue * 1.7) + "deg) blur(" + blur + "px)"
            };
            const finish = {
                transform: "translate(" + x + "px," + y + "px) rotate(" + rotation + "deg) skewX(" + skew +
                    "deg) scale(" + scale + ")",
                filter: "hue-rotate(" + hue + "deg) blur(" + blur + "px) saturate(" + (1 + level * .12) + ")"
            };
            const frames = level < 4 ? [base, first, finish] : [base, first, glitch, first, finish];
            const animation = button.animate(frames, {
                duration: 260 + level * 17,
                easing: level >= 7 ? "steps(5, end)" : "ease-out",
                fill: "forwards"
            });
            button._endingAnimation = animation;
            animation.onfinish = function () {
                if (button._endingAnimation !== animation) return;
                button.style.transform = finish.transform;
                button.style.filter = finish.filter;
                button.style.letterSpacing = (0.4 + level * .09) + "px";
                if (level >= 8) button.style.textShadow = "2px 0 #ff335f,-2px 0 #41eaff";
                animation.cancel();
                button._endingAnimation = null;
            };
        }

        // Progress is intentionally invisible: no numeric counter on the button.
        const wakeButton = makePlainEndingButton("ПРОСНУТЬСЯ");
        wakeButton.setAttribute("aria-label", "Нажми несколько раз, чтобы проснуться");
        const stayButton = makePlainEndingButton("ОСТАТЬСЯ");
        stayButton.setAttribute("aria-label", "Остаться во сне и завершить бой поражением");

        wakeButton.addEventListener("click", function () {
            if (asDreamEndingChoice !== "dream") return;
            asSilenceDreamChoiceMusic();
            asDreamWakeCount++;
            asPlayDreamWakeClickSound(asDreamWakeCount);
            animateChoiceButton(wakeButton, asDreamWakeCount, 1);
            animateChoiceButton(stayButton, Math.min(AS_DREAM_WAKE_TAPS_REQUIRED, asDreamWakeCount), 3);

            if (asDreamWakeCount >= AS_DREAM_WAKE_TAPS_REQUIRED) {
                // Show the final, strongest distortion before revealing the truth.
                asDreamEndingChoice = "wake-reveal-pending";
                setTimeout(function () {
                    if (asDreamEndingChoice !== "wake-reveal-pending") return;
                    asDreamEndingChoice = "wake-reveal";
                    asRenderDreamOutcome("wake");
                }, 540);
            }
        });

        stayButton.addEventListener("click", function () {
            if (asDreamEndingChoice !== "dream") return;
            asSilenceDreamChoiceMusic();
            asDreamEndingChoice = "stay-pending";
            animateChoiceButton(stayButton, Math.max(3, asDreamWakeCount + 1), 5);
            animateChoiceButton(wakeButton, Math.max(2, asDreamWakeCount + 1), 2);
            // Let the last movement register before swapping to the ending result.
            setTimeout(function () {
                if (asDreamEndingChoice !== "stay-pending") return;
                asDreamEndingChoice = "stay";
                asStop();
                asRenderDreamOutcome("stay");
                setTimeout(function () {
                    try {
                        // Prevent revive passives from turning this ending into a victory.
                        if (typeof resurrectedThisFight !== "undefined") resurrectedThisFight = true;
                        if (typeof playerHp !== "undefined") playerHp = 0;
                        if (typeof defeat === "function") defeat();
                    } catch (e) {
                        console.error("[АНТИСПИРАЛЬЩИК] Ошибка фиксации концовки-поражения:", e);
                    }
                }, 80);
            }, 260);
        });
    }
    function asWin() {
        if (typeof window!=="undefined" && window.__mbBossTestMode && window.__mbBossTestMode.kind==="unique" && Number(window.__mbBossTestMode.bossWave)===1500) {
            asStop();
            if(typeof window.MBBossTestFinish==="function")window.MBBossTestFinish("win",true);
            return;
        }
        if(asWinPending) return;
        if (typeof window.MBUniqueBossFightFinish === "function") window.MBUniqueBossFightFinish("anti_spiral", "win");
        asWinPending=true; asState="victory"; asAttacks=[];
        asText(200,245,"НЕВОЗМОЖНО...","#ffffff",120);
        asFlash=28; asFlashColor="#ffffff"; asShake=22;
        for(let i=0;i<70;i++){const a=Math.random()*Math.PI*2,s=1+Math.random()*7;if (true) asParticles.push({x:asBoss.x,y:asBoss.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:45,maxLife:45,color:i%2?"#54d6ff":"#b45bff",size:2+Math.random()*5});}
        asSound(740,"sine",0.75,0.16);
        setTimeout(function(){
            asStop();
            asShowDreamEnding();
        },1800);
    }
    function asLose() {
        if (typeof window!=="undefined" && window.__mbBossTestMode && window.__mbBossTestMode.kind==="unique" && Number(window.__mbBossTestMode.bossWave)===1500) {
            asStop();
            if(typeof window.MBBossTestFinish==="function")window.MBBossTestFinish("loss",true);
            return;
        }
        if(asDefeatPending) return;
        if (!window.__mbPucciCollapseForcedDeath && typeof window.MBTryMarkResurrection === "function") {
            const markRestoredHp = window.MBTryMarkResurrection(asPlayerMaxHp);
            if (markRestoredHp > 0) {
                asPlayerHp = markRestoredHp;
                asPlayer.invuln = 90;
                asDefeatPending = false;
                asCharging = false;
                asUpdateControls();
                const markHpEl = document.getElementById("arenaHP");
                if (markHpEl) markHpEl.innerText = Math.ceil(asPlayerHp);
                asText(asPlayer.x, asPlayer.y - 30, "МАРК НЕ ДАЛ ТЕБЕ УПАСТЬ!", "#ffd966", 80);
                return;
            }
        }
        if (typeof window.MBUniqueBossFightFinish === "function") window.MBUniqueBossFightFinish("anti_spiral", "death");
        if (typeof window.MBPreserveGarouChargesForUniqueBossRetry === "function") {
            window.MBPreserveGarouChargesForUniqueBossRetry("antispiral");
        }
        asDefeatPending=true; asState="defeat"; asAttacks=[];
        asText(200,245,"ТЫ НЕ УСТОЯЛ ПЕРЕД СПИРАЛЬЮ","#ff5f75",110);
        asFlash=28; asFlashColor="#ff213f"; asShake=20;
        asSound(80,"sawtooth",0.7,0.18);
        setTimeout(function(){
            var cleanupAntiSpiral = function(){
                asStop();
                if(typeof playerHp!=="undefined" && playerHp>0) asRestoreStartButton();
            };
            var deferred = typeof window.MBMarkBossDeathForCinematic==="function"
                && window.MBMarkBossDeathForCinematic(cleanupAntiSpiral);
            if(!deferred) cleanupAntiSpiral();
            if(typeof defeat==="function") defeat();
        },1500);
    }
    window.MBPucciForceAntiSpiralDefeat = function() {
        if (!asActive || asDefeatPending) return false;
        asPlayerHp = 0;
        asPlayer.hp = 0;
        asLose();
        return true;
    };
    function asRestoreStartButton() {
        if (Number(typeof wave!=="undefined"?wave:0)!==1500 || !currentEnemy || currentEnemy.hp<=0) return;
        const btn=document.getElementById("startAntiSpiralBossBtn");
        if(btn)btn.style.display="block";
    }
    function asStop() {
        if (typeof window.MBUniqueBossFightFinish === "function") window.MBUniqueBossFightFinish("anti_spiral", "abandoned");
        asGraphicsChoicePending = false;
        asPhoneAdaptiveLowGraphics = false;
        asPhoneSlowFrameStreak = 0;
        asFrameReduceGraphics = false;
        asFrameFullGraphics = false;
        asFramePhoneGraphics = false;
        asFrameMediumGraphics = false;
        asFrameNoGlow = false;
        asPerfFrameCount = 0; asPerfFrameTotalMs = 0; asPerfFrameMaxMs = 0;
        asPerfLastStats = { samples: 0, averageRenderMs: 0, maxRenderMs: 0, attacks: 0, turrets: 0, shards: 0 };
        if (typeof window.MBEndBossGraphicsModeForFight === "function") window.MBEndBossGraphicsModeForFight();
        asSetPotatoRenderResolution(false, true);
        asActive=false; asAimMode=false; asSlowUntilReal=0; asTimeScale=1; asPreviousTimeScale=1; asCloneMode=false;asClones=[];asCloneUntil=0;asCloneNextShuffleAt=0;asClonePhase="idle";asCloneStageUntil=0;asArenaLockUntil=0;asArenaWarpUntil=0; window.antiSpiralBossActive=false;
        if(asAnimFrame) asCancelRenderFrame(asAnimFrame);
        asAnimFrame=null;
        asUsesDirectRAF=false;asDirectNativeLastTimestamp=null;asDirectNativeAccumulator=0;
        asUnbind(); stopASMusic();
        asCharging=false; asChargeFrames=0; asLastDamageAt=0; asNextShotAt=0; asPointerChargeMode=false; asDrillShots=[];asMuganns=[];asMugannBullets=[];asMugannShards=[];asMugannExplosions=[];
        if(asControls && asControls.row && asControls.row.parentNode) asControls.row.parentNode.removeChild(asControls.row);
        asControls=null;
        if(asHintElement){asHintElement.textContent=asOriginalHint;asHintElement=null;asOriginalHint="";}
        if(typeof resetAllSupers==="function"){try{resetAllSupers();}catch(e){}}
        window._uniqueSuperBossId=null;
        const overlay=document.getElementById("arenaOverlay");
        if(overlay) {
            overlay.classList.remove("anti-spiral-arena");
            overlay.style.display="none";
        }
        ["superBtn","superBtn2","superBtnDeactivate","startArenaBtn","startLivingStoneBtn","startWaystarBtn","startRogerWB","startAntiSpiralBossBtn","skipBossBtn","spareBtn"].forEach(function(id){const el=document.getElementById(id);if(el)el.style.display="none";});
        if(typeof musicEnabled!=="undefined" && musicEnabled && typeof startBattleMusic==="function" && !asDreamChoiceSilenceMusic) startBattleMusic();
    }
    function asDrillImpact(x, y, charge, tint) {
        const power = Math.max(.08, Math.min(1, Number(charge) || 0));
        const color = tint || "#66efff";
        const amount = 15 + Math.floor(power * 17);
        for (let q = 0; q < amount; q++) {
            const angle = Math.PI * 2 * q / amount + Math.random() * .16;
            const speed = 1.5 + Math.random() * (2.5 + power * 4);
            if (true) asParticles.push({
                x:x, y:y, vx:Math.cos(angle)*speed, vy:Math.sin(angle)*speed,
                life:16 + Math.random()*10, maxLife:26,
                color:q%3===0?"#ffffff":(q%2?color:"#bca0ff"),
                size:1.8 + Math.random()*(1.5+power*2.2)
            });
        }
        asFlash = Math.max(asFlash, 2 + power * 2.5);
        asFlashColor = color;
        asShake = Math.max(asShake, 2 + power * 5);
        asSound(410 + power * 410, "triangle", .16 + power * .12, .06 + power * .03);
    }
    function asDamageSeal(index, damage, impactX, impactY, charge) {
        if (!asActive || asState !== "fight" || !Number.isInteger(index)) return false;
        const seal = asSeals[index];
        const amount = Math.max(0, Number(damage) || 0);
        if (!seal || seal.broken || amount <= 0) return false;
        const hitX = Number.isFinite(Number(impactX)) ? Number(impactX) : seal.x;
        const hitY = Number.isFinite(Number(impactY)) ? Number(impactY) : seal.y;
        const power = Math.max(.08, Math.min(1, Number(charge) || .08));
        asDrillImpact(hitX, hitY, power, "#a98bff");
        seal.hp = Math.max(0, seal.hp - amount);
        const damageLabel = amount % 1 ? amount.toFixed(1) : String(amount);
        asText(seal.x, seal.y - 18, "-" + damageLabel, "#e6c8ff", 30);
        asShake = Math.max(asShake, 3 + power * 5);
        for (let p = 0; p < 7; p++) {
            const ang = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 3;
            if (true) asParticles.push({
                x: seal.x, y: seal.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
                life: 20, maxLife: 20, color: "#c681ff", size: 2 + Math.random() * 2
            });
        }
        if (seal.hp <= 0) {
            seal.hp = 0;
            seal.broken = true;
            asText(seal.x, seal.y + 15, "ПЕЧАТЬ РАЗРУШЕНА!", "#8effff", 55);
            asText(200, 145, "ОСТАЛОСЬ ПЕЧАТЕЙ: " + asUnbrokenSealCount() + "/3", "#c8a9ff", 58);
            asFlash = Math.max(asFlash, 5);
            asFlashColor = "#b98aff";
            if (asUnbrokenSealIndex() < 0) {
                asText(200, 128, "ВСЕ 3 ПЕЧАТИ РАЗРУШЕНЫ — ЩИТ СНЯТ!", "#8effff", 90);
                asShake = Math.max(asShake, 10);
            }
        }
        return true;
    }
    window.damageAntiSpiralSeal = function(index, damage) {
        const sealIndex = Number(index);
        const amount = Math.min(0.5, Math.max(0, Number(damage) || 0.5));
        if (!Number.isInteger(sealIndex)) return false;
        const seal = asSeals[sealIndex];
        if (!seal) return false;
        return asDamageSeal(sealIndex, amount, seal.x, seal.y, .08);
    };

    function asDrawDrillShots(c,now) {
        const reduceGraphics = !!(asFrameReduceGraphics || asFramePhoneGraphics);
        for (let i = asDrillShots.length - 1; i >= 0; i--) {
            const shot = asDrillShots[i];
            if (shot.targetType !== "seal" && typeof window.MBJohnnyTuskGuideProjectile === "function") {
                window.MBJohnnyTuskGuideProjectile(shot, asTimeScale / 60);
            }
            const speed = Math.max(.01, Math.hypot(shot.vx, shot.vy));
            const remaining = Math.max(0, (shot.distanceMax || 0) - (shot.travelled || 0));
            const step = Math.min(speed * asTimeScale, remaining);
            shot.x += shot.vx / speed * step; shot.y += shot.vy / speed * step;
            shot.travelled = (shot.travelled || 0) + step; shot.life-=asTimeScale; shot.phase += .28*asTimeScale;
            shot.trail = shot.trail || [];
            if (true) shot.trail.push({x:shot.x,y:shot.y});
            else shot.trail.length = 0;
            const drillTrailLimit = reduceGraphics ? 4 : 11;
            if (shot.trail.length > drillTrailLimit) shot.trail.shift();
            
                // This after-image belongs to the player's drill, not the boss's projectiles.
                c.save(); c.lineCap="round"; c.lineJoin="round";
                for (let t=1;t<shot.trail.length;t++) {
                    const p0=shot.trail[t-1],p1=shot.trail[t],f=t/shot.trail.length;
                    c.globalAlpha=(.14+.62*f)*(.65+shot.charge*.45);
                    c.strokeStyle=t%3===0?"#d3a4ff":"#65f5ff";
                    c.shadowColor=c.strokeStyle;c.shadowBlur=asFrameNoGlow ? 0 : (reduceGraphics?Math.max(0,Math.min(3,(7+shot.charge*17))):(7+shot.charge*17));
                    c.lineWidth=(1.2+shot.charge*4.8)*f;
                    c.beginPath();c.moveTo(p0.x,p0.y);c.lineTo(p1.x,p1.y);c.stroke();
                }
                c.restore();
                c.save(); c.translate(shot.x,shot.y); c.rotate(Math.atan2(shot.vy,shot.vx) + Math.PI/2);
                const pulse=1+Math.sin(shot.phase*1.5)*.1;
                const radius=shot.radius*(.94+shot.charge*.18)*pulse;
                c.globalAlpha=.32;c.fillStyle="#62edff";c.shadowColor="#5eeeff";c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(32));
                c.beginPath();c.arc(0,0,radius*1.65,0,Math.PI*2);c.fill();
                c.globalAlpha=1;c.shadowColor=shot.charge>.78?"#d19aff":"#55eaff";c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(26+shot.charge*30));
                if (reduceGraphics) {
                    c.fillStyle = shot.charge > .78 ? "#a56bff" : "#30c5ff";
                } else {
                    const core=c.createLinearGradient(0,-radius*2.1,0,radius*1.1);
                    core.addColorStop(0,"#ffffff");core.addColorStop(.28,shot.charge>.78?"#f4eaff":"#c8fbff");
                    core.addColorStop(.62,"#57ecff");core.addColorStop(1,shot.charge>.78?"#a56bff":"#1687ff");
                    c.fillStyle=core;
                }
                c.beginPath();c.moveTo(0,-radius*2.05);c.lineTo(radius*.76,-radius*.16);
                c.lineTo(radius*.48,radius*.75);c.lineTo(0,radius*1.12);
                c.lineTo(-radius*.48,radius*.75);c.lineTo(-radius*.76,-radius*.16);c.closePath();c.fill();
                c.strokeStyle="#ffffff";c.lineWidth=1.7;c.stroke();
                c.strokeStyle=shot.charge>.78?"#e4baff":"#bdfcff";c.lineWidth=1.6;c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(18));
                c.beginPath();c.ellipse(0,0,radius*1.28,radius*.43,shot.phase,0,Math.PI*2);c.stroke();
                c.beginPath();c.ellipse(0,0,radius*.84,radius*.28,-shot.phase*1.35,0,Math.PI*2);c.stroke();
                c.globalAlpha=.95;c.lineWidth=1.4;
                c.beginPath();c.moveTo(-radius*1.28,0);c.lineTo(radius*1.28,0);
                c.moveTo(0,-radius*1.4);c.lineTo(0,radius*1.4);c.stroke();
                c.restore();
            

            if (asCloneMode) {
                let hitClone = null;
                for (let ci = 0; ci < asClones.length; ci++) {
                    const candidate = asClones[ci];
                    if (candidate.alive && Math.hypot(shot.x - candidate.x, shot.y - candidate.y) < 34 + shot.radius) {
                        hitClone = candidate; break;
                    }
                }
                if (hitClone) {
                    asDrillImpact(shot.x, shot.y, shot.charge, hitClone.isOriginal ? "#65efff" : "#bd83ff");
                    if (hitClone.isOriginal) {
                        asCloneMode = false; asCloneUntil = 0; asCloneNextShuffleAt = 0; asClonePhase = "idle"; asCloneStageUntil = 0; asClones = [];
                        let cloneMultiplier = asBossExposed > 0 ? 2.45 : .42;
                        if (asPlayer.y < 270) cloneMultiplier *= 1.25;
                        let cloneShotDamage = Math.max(1, Math.floor(shot.damage * cloneMultiplier));
                        let moderatorBulletDamage = window.MBGetModeratorBulletDamage(asBossMaxHp);
                        if (moderatorBulletDamage !== null) cloneShotDamage = moderatorBulletDamage;
                        asBossHit(cloneShotDamage, "ОРИГИНАЛ НАЙДЕН — УДАР ПО АНТИСПИРАЛЬЩИКУ!");
                        asBossDamageFlash = Math.max(asBossDamageFlash, 24);
                        asFlash = Math.max(asFlash, 10); asFlashColor = "#6deaff"; asShake = Math.max(asShake, 13);
                        asText(200, 132, "ВСЕ ФАЛЬШИВКИ РАССЫПАЛИСЬ!", "#8ff8ff", 76);
                        for (let q = 0; q < 28; q++) {
                            const ang = Math.PI * 2 * q / 28, speed = 1.5 + Math.random() * 4;
                            if (true) asParticles.push({x:shot.x,y:shot.y,vx:Math.cos(ang)*speed,vy:Math.sin(ang)*speed,life:24,maxLife:24,color:q%2?"#6deaff":"#bd82ff",size:2+Math.random()*3});
                        }
                        asSound(780, "triangle", .4, .13);
                    } else {
                        hitClone.alive = false;
                        asText(hitClone.x, hitClone.y + 48, "ФАЛЬШИВКА!", "#c4a5ff", 48);
                        for (let q = 0; q < 12; q++) {
                            const ang = Math.PI * 2 * q / 12, speed = 1 + Math.random() * 3;
                            if (true) asParticles.push({x:hitClone.x,y:hitClone.y,vx:Math.cos(ang)*speed,vy:Math.sin(ang)*speed,life:18,maxLife:18,color:"#9e73ff",size:2+Math.random()*2});
                        }
                        const remainingClones = asClones.filter(function(clone) { return clone.alive; });
                        if (remainingClones.length === 1 && remainingClones[0].isOriginal) {
                            asClonePhase = "reveal";
                            asCloneNextShuffleAt = Infinity;
                            asText(remainingClones[0].x, remainingClones[0].y + 60, "ПОСЛЕДНИЙ ЛИК — ПОПАДИ В НЕГО!", "#8ff8ff", 78);
                            asSound(640, "triangle", .24, .08);
                        } else {
                            asClonePhase = "shuffle";
                            asCloneNextShuffleAt = asGameClock + 420;
                        }
                        asSound(145, "sawtooth", .18, .06);
                    }
                    asDrillShots.splice(i, 1);
                    continue;
                }
            }
            if (asCloneMode) {
                if (shot.travelled >= (shot.distanceMax || Infinity) || shot.life <= 0 ||
                    shot.x < -50 || shot.x > 450 || shot.y < -50 || shot.y > 550) {
                    asDrillShots.splice(i, 1);
                }
                continue;
            }
            let mugannHit = false;
            for (let mi = asMuganns.length - 1; mi >= 0; mi--) {
                const mugann = asMuganns[mi];
                if (!mugann || mugann.destruction || Math.hypot(shot.x-mugann.x,shot.y-mugann.y) >= 24 + shot.radius) continue;
                asDrillImpact(shot.x, shot.y, shot.charge, "#baff76");
                mugann.hp = 0;
                mugann.flash = 7;
                asShake = Math.max(asShake, 3 + shot.charge * 4);
                const isTrueFullCharge = shot.charge >= 1 - 1e-6;
                asShatterMugann(mi, shot.x, shot.y, isTrueFullCharge);
                mugannHit = true;
                break;
            }
            if (mugannHit) {
                asDrillShots.splice(i,1);
                continue;
            }
            let sealHit = false;
            for (let si = 0; si < asSeals.length; si++) {
                const seal = asSeals[si];
                if (!seal || seal.broken || Math.hypot(shot.x-seal.x,shot.y-seal.y) >= seal.radius + shot.radius) continue;
                asDamageSeal(si, shot.sealDamage, shot.x, shot.y, shot.charge);
                sealHit = true;
                asDrillShots.splice(i,1);
                break;
            }
            if (sealHit) continue;
            const dx=shot.x-asBoss.x, dy=shot.y-(asBoss.y+43);
            if(Math.abs(dx)<36+shot.radius && Math.abs(dy)<57+shot.radius){
                asDrillImpact(shot.x, shot.y, shot.charge, "#65efff");
                if(asUnbrokenSealIndex()>=0){
                    asBossHit(shot.damage,"ЩИТ ПЕЧАТЕЙ БЛОКИРУЕТ УРОН");
                }else{
                    let multiplier = asBossExposed>0 ? 2.45 : .42;
                    if(asPlayer.y<270) multiplier *= 1.25;
                    const normalDamage = Math.max(1,Math.floor(shot.damage*multiplier));
                    const moderatorBulletDamage = window.MBGetModeratorBulletDamage(asBossMaxHp);
                    const damage = moderatorBulletDamage !== null ? moderatorBulletDamage : normalDamage;
                    asBossHit(damage,asBossExposed>0?"ЯДРО ПРОБИТО!":"БУР ПРОБИЛ ЗАЩИТУ");
                    if(asBossExposed>0)asShake=Math.max(asShake,9+shot.charge*8);
                }
                asDrillShots.splice(i,1);
                continue;
            }
            if(shot.travelled >= (shot.distanceMax || Infinity) || shot.life<=0 || shot.x<-50 || shot.x>450 || shot.y<-50 || shot.y>550)asDrillShots.splice(i,1);
        }
    }
    let asPhoneAdaptiveLowGraphics = false;
    let asPhoneSlowFrameStreak = 0;
    let asFrameReduceGraphics = false;
    let asFrameNoGlow = false;
    let asFrameFullGraphics = false;
    let asFramePhoneGraphics = false;
    let asFrameMediumGraphics = false;
    let asPerfFrameCount = 0;
    let asPerfFrameTotalMs = 0;
    let asPerfFrameMaxMs = 0;
    let asPerfSuperTickTotalMs = 0;
    let asPerfSuperRenderTotalMs = 0;
    let asPerfBossModelTotalMs = 0;
    let asPerfMugannTotalMs = 0;
    let asPerfAttackTotalMs = 0;
    let asPerfParticleTotalMs = 0;
    let asPerfFrameIntervalTotalMs = 0;
    let asPerfLastRafTimestamp = 0;
    let asPerfLastStats = {
        samples: 0, averageRenderMs: 0, maxRenderMs: 0,
        averageSuperTickMs: 0, averageSuperRenderMs: 0,
        averageBossModelMs: 0, averageMugannMs: 0,
        averageAttacksMs: 0, averageParticlesMs: 0,
        averageOtherMs: 0, averageFrameIntervalMs: 0,
        attacks: 0, turrets: 0, shards: 0
    };
    window.MBGetAntiSpiralPerfStats = function() {
        const perfCanvas = typeof canvas !== "undefined" && canvas
            ? canvas : document.getElementById("arenaCanvas");
        return {
            samples: asPerfLastStats.samples,
            averageRenderMs: Number(asPerfLastStats.averageRenderMs.toFixed(2)),
            maxRenderMs: Number(asPerfLastStats.maxRenderMs.toFixed(2)),
            averageSuperTickMs: Number(asPerfLastStats.averageSuperTickMs.toFixed(2)),
            averageSuperRenderMs: Number(asPerfLastStats.averageSuperRenderMs.toFixed(2)),
            averageBossModelMs: Number(asPerfLastStats.averageBossModelMs.toFixed(2)),
            averageMugannMs: Number(asPerfLastStats.averageMugannMs.toFixed(2)),
            averageAttacksMs: Number(asPerfLastStats.averageAttacksMs.toFixed(2)),
            averageParticlesMs: Number(asPerfLastStats.averageParticlesMs.toFixed(2)),
            averageOtherMs: Number(asPerfLastStats.averageOtherMs.toFixed(2)),
            averageFrameIntervalMs: Number(asPerfLastStats.averageFrameIntervalMs.toFixed(2)),
            attacks: asPerfLastStats.attacks,
            turrets: asPerfLastStats.turrets,
            shards: asPerfLastStats.shards,
            canvasWidth: Number(perfCanvas && perfCanvas.width) || 0,
            canvasHeight: Number(perfCanvas && perfCanvas.height) || 0,
            devicePixelRatio: Number(window.devicePixelRatio) || 1,
            phoneGraphics: !!(window.MBIsPhoneGraphicsMode && window.MBIsPhoneGraphicsMode()),
            phoneAdaptiveLowGraphics: !!asPhoneAdaptiveLowGraphics,
            phoneSlowFrameStreak: asPhoneSlowFrameStreak,
            graphicsQuality: window.MBGetGraphicsQuality ? window.MBGetGraphicsQuality() : "unknown",
            gifSource: asBossModelGifPhoneCache ? "reduced-cached-canvas" :
                (asBossModelGifFrame ? "decoded-frame" : (asBossModelGif ? "native-gif-image" : "loading")),
            gifWidth: asBossModelGifOriginalWidth || Number(asBossModelGif && (asBossModelGif.naturalWidth || asBossModelGif.width)) || 0,
            gifHeight: asBossModelGifOriginalHeight || Number(asBossModelGif && (asBossModelGif.naturalHeight || asBossModelGif.height)) || 0,
            gifFrameCount: asBossModelGifFrameCount,
            gifLastDecodeMs: Number(asBossModelGifDecodeMs.toFixed(2))
        };
    };

    // Mobile Canvas blur is disproportionately expensive. Keep the visual hierarchy
    // but cap glow radii by device profile without changing attacks or hitboxes.
    function asBossGlow(value) {
        if (asFrameNoGlow) return 0;
        const blur = Math.max(0, Number(value) || 0);
        if (asFrameReduceGraphics) return Math.min(3, blur);
        if (asFramePhoneGraphics) return Math.min(5, blur);
        if (asFrameMediumGraphics) return Math.min(8, blur);
        return blur;
    }
    function asDrawChargeAura(c,now) {
        if(asChargeFrames<=0)return;
        const pct=Math.min(1,asChargeFrames/150);
        const reduceGraphics = !!(asFrameReduceGraphics);
        c.save();c.translate(asPlayer.x,asPlayer.y-2);
        c.globalAlpha=.35+pct*.55;c.strokeStyle=pct>.8?"#ffffff":"#61eaff";
        c.shadowColor=pct>.8?"#c08bff":"#39d9ff";c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(8+pct*24));c.lineWidth=1.5+pct*2;
        for(let i=0;i<3;i++){
            c.beginPath();c.ellipse(0,0,14+i*5,7+i*2,now*.006*(i%2?1:-1),0,Math.PI*1.7);c.stroke();
        }
        c.restore();
        c.save();const x=asPlayer.x-23,y=asPlayer.y-30,w=46;
        c.fillStyle="rgba(0,0,0,.8)";c.fillRect(x,y,w,5);
        c.fillStyle=pct>.8?"#e8caff":"#6ef4ff";c.fillRect(x,y,w*pct,5);
        c.strokeStyle="#ffffff";c.lineWidth=.7;c.strokeRect(x,y,w,5);c.restore();
    }
    function asDrawHeart(c, forceTuskEscape) {
        var gurrenRider = typeof window.MBGurrenGetRiderPosition === "function"
            ? window.MBGurrenGetRiderPosition("antispiral") : null;
        if (gurrenRider) { asPlayer.x = gurrenRider.x; asPlayer.y = gurrenRider.y; }
        if (typeof window.MBJohnnyTuskEscapeNeedsForeground === "function" &&
            window.MBJohnnyTuskEscapeNeedsForeground("antispiral") && forceTuskEscape !== true) return;
        var tuskAntiSpiralDrawX = asPlayer.x, tuskAntiSpiralDrawY = asPlayer.y;
        if (typeof window.MBJohnnyTuskEscapeGetVisiblePlayerPosition === "function") {
            var tuskAntiSpiralDrawPosition = window.MBJohnnyTuskEscapeGetVisiblePlayerPosition(
                "antispiral", asPlayer.x, asPlayer.y, asPlayerHitRadius()
            );
            if (tuskAntiSpiralDrawPosition) {
                tuskAntiSpiralDrawX = tuskAntiSpiralDrawPosition.x;
                tuskAntiSpiralDrawY = tuskAntiSpiralDrawPosition.y;
            }
        }
        c.save();c.translate(tuskAntiSpiralDrawX,tuskAntiSpiralDrawY);
        c.rotate(asGravityDirection * Math.PI / 2);
        var gurrenLevel = typeof window.MBGurrenGetActiveLevel === "function" ? window.MBGurrenGetActiveLevel() : 1;
        var gurrenScale = typeof window.MBGurrenGetTransformScale === "function" ? window.MBGurrenGetTransformScale() : (asPlayer.size/12);
        if (gurrenLevel === 2) {
            if (typeof window.MBDrawGurrenForm2Model === "function")
                window.MBDrawGurrenForm2Model(c,0,0,12,gurrenScale,0);
            c.restore();
            return;
        }
        if (gurrenLevel === 1 && typeof window.MBDrawGurrenForm1Model === "function" &&
            window.MBDrawGurrenForm1Model(c,0,0,12,asPlayer.size/12,0)) {
            c.restore();
            return;
        }
        c.scale(asPlayer.size/12,asPlayer.size/12);
        const markCardName = typeof window.getSecretHeartMainCardName === "function" ? window.getSecretHeartMainCardName() : "";
        if ((markCardName === "Император Марк" || markCardName === "Антиспиральщик" || markCardName === "Анти-спираль" || markCardName === "Такаба" || markCardName === "Бог Усопп" || markCardName === "Деку (100%)" || markCardName === "Джонни Джостар (Tusk Act 4)") && typeof window.drawSecretHeartTexture === "function" &&
            window.drawSecretHeartTexture(c, 0, 0, 12, markCardName, {rotation:0, facingRight:asPlayer.vx >= 0, moving:Math.abs(asPlayer.vx)+Math.abs(asPlayer.vy)>0.2, damaged: asClockNow() < asHeartDamageFlashUntil})) {
            c.restore();
            return;
        }
        const reduceGraphics = !!(asFrameReduceGraphics || asFramePhoneGraphics);
        c.shadowColor="#33c7ff";c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(18));
        if (reduceGraphics) c.fillStyle = "#30c5ff";
        else {
            const g=c.createLinearGradient(-8,-10,8,9);g.addColorStop(0,"#c8f7ff");g.addColorStop(.45,"#30c5ff");g.addColorStop(1,"#0647ce");c.fillStyle=g;
        }
        c.beginPath();c.moveTo(0,7);c.bezierCurveTo(-3,4,-10,-1,-9,-6);c.bezierCurveTo(-8,-12,-2,-12,0,-7);c.bezierCurveTo(3,-12,9,-12,9,-5);c.bezierCurveTo(9,-1,3,4,0,7);c.closePath();c.fill();
        c.strokeStyle="#e6fcff";c.lineWidth=1.1;c.stroke();c.restore();
    }
    // The Antispiralshchik's canonical look: a living-black humanoid silhouette,
    // chalk-white spiral eyes and a small white mouth — not a generic energy orb.
    function asDrawSpiralEye(c, x, y, r, now, reverse) {
        c.save();
        c.strokeStyle="#f5f2ff"; c.lineWidth=Math.max(1,1.65*r/10);
        c.lineCap="round"; c.lineJoin="round";
        c.beginPath(); c.ellipse(x,y,r,r*0.9,Math.sin(now/900)*0.08,0,Math.PI*2); c.stroke();
        c.beginPath();
        const spiralSteps = (asFrameReduceGraphics || asFramePhoneGraphics) ? 36 : (asFrameMediumGraphics ? 44 : 52);
        for(let n=0;n<spiralSteps;n++){
            const q=n/(spiralSteps-1), a=(reverse?-1:1)*q*Math.PI*5.4+now*0.00025;
            const rr=(0.08+q*0.82)*r;
            const px=x+Math.cos(a)*rr, py=y+Math.sin(a)*rr*0.88;
            if(n===0)c.moveTo(px,py);else c.lineTo(px,py);
        }
        c.stroke();
        c.restore();
    }
    // Hand-drawn outline helper. The silhouette stays stable while the chalk contour
    // continuously breathes and redraws itself, matching the shifting anime linework.
    function asDrawSketchEllipse(c, cx, cy, rx, ry, now, phase, reduceGraphics) {
        const inheritedAlpha = c.globalAlpha;
        const steps = reduceGraphics ? 30 : 58;
        const passes = reduceGraphics ? 2 : 3;
        for (let pass = 0; pass < passes; pass++) {
            const passPhase = phase + pass * 1.73;
            c.beginPath();
            for (let i = 0; i <= steps; i++) {
                const a = i / steps * Math.PI * 2;
                const waveA = Math.sin(i * 1.71 + now * 0.0065 + passPhase) * (1.15 + pass * .22);
                const waveB = Math.sin(i * 3.83 - now * 0.0047 + passPhase * 1.9) * (.72 + pass * .12);
                const drift = Math.sin(a * 5 + now * 0.0022 + passPhase) * 1.05;
                const px = cx + Math.cos(a) * (rx + waveA + drift + waveB);
                const py = cy + Math.sin(a) * (ry + waveA * .72 - drift * .55 + waveB);
                if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
            }
            c.closePath();
            c.globalAlpha = inheritedAlpha * (pass === 0 ? .92 : pass === 1 ? .55 : .32);
            c.lineWidth = pass === 0 ? 1.45 : (pass === 1 ? .9 : .62);
            c.stroke();
        }
    }
    function asDrawSketchPolyline(c, points, now, phase, reduceGraphics) {
        const inheritedAlpha = c.globalAlpha;
        const passes = reduceGraphics ? 2 : 3;
        for (let pass = 0; pass < passes; pass++) {
            const passPhase = phase + pass * 2.11;
            const moved = points.map(function (p, i) {
                const wobbleX = Math.sin(i * 1.87 + now * .007 + passPhase) * (1.05 + pass * .42);
                const wobbleY = Math.cos(i * 1.43 - now * .0058 + passPhase * 1.4) * (1.15 + pass * .34);
                return [p[0] + wobbleX, p[1] + wobbleY];
            });
            c.beginPath();
            for (let i = 0; i < moved.length; i++) {
                const current = moved[i];
                const next = moved[(i + 1) % moved.length];
                const mx = (current[0] + next[0]) * .5;
                const my = (current[1] + next[1]) * .5;
                if (i === 0) c.moveTo(mx, my);
                c.quadraticCurveTo(current[0], current[1], mx, my);
            }
            c.closePath();
            c.globalAlpha = inheritedAlpha * (pass === 0 ? .96 : (pass === 1 ? .54 : .28));
            c.lineWidth = pass === 0 ? 1.35 : (pass === 1 ? .82 : .55);
            c.stroke();
        }
    }
    function asDrawAntiSpiralFigure(c, x, y, scale, now, opacity, enhancedFightBody) {
        const bob = Math.sin(now / 360) * 1.8;
        const reduceGraphics = !!(asFrameReduceGraphics || asFramePhoneGraphics);
        const baseAlpha = opacity === undefined ? 1 : opacity;
        c.save();
        c.translate(x, y + bob);
        c.scale(scale * AS_ANTISPIRAL_MODEL_SCALE, scale * AS_ANTISPIRAL_MODEL_SCALE);
        c.globalAlpha = baseAlpha;
        c.fillStyle = "#020207";
        c.strokeStyle = "#f7f5ff";
        c.lineJoin = "round";
        c.lineCap = "round";
        c.shadowColor = "#e9e4ff";
        c.shadowBlur = asFrameNoGlow ? 0 : (reduceGraphics ? 1.5 : 7);

        // Broad shoulders and a long black torso, like the reference silhouette.
        c.beginPath();
        c.moveTo(-19, -31);
        c.bezierCurveTo(-38, -30, -58, -18, -72, 1);
        c.bezierCurveTo(-88, 21, -94, 52, -88, 79);
        c.bezierCurveTo(-83, 106, -62, 129, -39, 139);
        c.bezierCurveTo(-18, 147, 18, 147, 39, 139);
        c.bezierCurveTo(62, 129, 83, 106, 88, 79);
        c.bezierCurveTo(94, 52, 88, 21, 72, 1);
        c.bezierCurveTo(58, -18, 38, -30, 19, -31);
        c.closePath();
        c.fill();

        // A few long, uneven shoulder strands give the outline the chalk-sketched look.
        c.shadowBlur = asFrameNoGlow ? 0 : (0);
        c.strokeStyle = "#f8f6ff";
        c.globalAlpha = baseAlpha * .9;
        c.lineWidth = 1.05;
        for (let side = -1; side <= 1; side += 2) {
            for (let strand = 0; strand < 8; strand++) {
                const t = strand / 7;
                const sway = Math.sin(now * .008 + strand * 1.7 + side) * 2.2;
                const sx = side * (23 + t * 9);
                const sy = -25 + t * 20;
                const ex = side * (50 + t * 38 + sway);
                const ey = 4 + t * 42 + Math.cos(now * .006 + strand) * 2.1;
                c.beginPath();
                c.moveTo(sx, sy);
                c.quadraticCurveTo(side * (39 + t * 26) + sway, sy + 18 + t * 17, ex, ey);
                c.stroke();
            }
        }

        // The contour is redrawn from several slightly different chalk lines every frame.
        const bodyContour = [
            [-19,-31],[-34,-27],[-48,-19],[-61,-9],[-72,4],[-80,20],[-86,39],
            [-90,58],[-87,77],[-80,96],[-68,114],[-53,128],[-36,138],[-18,143],
            [0,145],[18,143],[36,138],[53,128],[68,114],[80,96],[87,77],
            [90,58],[86,39],[80,20],[72,4],[61,-9],[48,-19],[34,-27],[19,-31]
        ];
        c.strokeStyle = "#f7f4ff";
        c.shadowColor = "#ffffff";
        c.shadowBlur = asFrameNoGlow ? 0 : (reduceGraphics ? 0 : 4);
        asDrawSketchPolyline(c, bodyContour, now, 1.2, reduceGraphics);

        // Large, smooth, almost featureless head.
        c.globalAlpha = baseAlpha;
        c.fillStyle = "#010105";
        c.beginPath();
        c.moveTo(-39, -18);
        c.bezierCurveTo(-52, -49, -47, -94, -21, -111);
        c.bezierCurveTo(-7, -122, 12, -123, 27, -108);
        c.bezierCurveTo(49, -88, 49, -48, 37, -17);
        c.bezierCurveTo(18, -4, -18, -4, -39, -18);
        c.closePath();
        c.fill();

        c.strokeStyle = "#fbfaff";
        c.shadowColor = "#ffffff";
        c.shadowBlur = asFrameNoGlow ? 0 : (reduceGraphics ? 0 : 5);
        asDrawSketchEllipse(c, 0, -66, 42, 53, now, 2.5, reduceGraphics);

        // Fine white scratches travel across the cheeks and down into the shoulders.
        c.shadowBlur = asFrameNoGlow ? 0 : (0);
        c.lineCap = "round";
        for (let side = -1; side <= 1; side += 2) {
            for (let mark = 0; mark < 6; mark++) {
                const sway = Math.sin(now * .009 + mark * 1.8 + side) * 1.5;
                const sx = side * (27 + mark * 1.5);
                const sy = -29 + mark * 7;
                const ex = side * (42 + mark * 2.2 + sway);
                const ey = -3 + mark * 8;
                c.strokeStyle = "#f4f1ff";
                c.globalAlpha = baseAlpha * (.76 - mark * .055);
                c.lineWidth = mark % 2 ? .72 : 1.05;
                c.beginPath();
                c.moveTo(sx, sy);
                c.quadraticCurveTo(side * (34 + mark * 2) + sway, sy + 8, ex, ey);
                c.stroke();
            }
        }

        // White spiral eyes are larger and rougher, with a constantly moving pencil stroke.
        c.globalAlpha = baseAlpha;
        asDrawSpiralEye(c, -18, -69, 10.2, now, false);
        asDrawSpiralEye(c, 18, -69, 10.2, now, true);

        // Crooked white mouth and the small pointed mark beneath it.
        c.strokeStyle = "#f6f3ff";
        c.lineWidth = 1.8;
        c.beginPath();
        c.moveTo(-10, -38);
        c.quadraticCurveTo(0, -31 + Math.sin(now * .008) * 1.1, 10, -38);
        c.stroke();
        c.fillStyle = "#fbfaff";
        c.beginPath();
        c.moveTo(-6, -27);
        c.quadraticCurveTo(0, -25, 6, -27);
        c.lineTo(0, -14);
        c.closePath();
        c.fill();

        // A few additional moving white strokes keep the black surface from feeling static.
        c.strokeStyle = "#eae6f5";
        for (let i = 0; i < 10; i++) {
            const px = Math.sin(i * 4.1 + now * .004) * (18 + (i % 3) * 7);
            const py = 16 + (i * 13) % 104;
            const drift = Math.sin(now * .009 + i * 2.3) * 3;
            c.globalAlpha = baseAlpha * (.22 + (i % 4) * .09);
            c.lineWidth = .55 + (i % 3) * .18;
            c.beginPath();
            c.moveTo(px, py);
            c.quadraticCurveTo(px + drift, py + 4, px - drift * .6, py + 9);
            c.stroke();
        }
        c.restore();

        // Only a faint violet distortion remains behind the body; no orbiting orb effect.
        c.save();
        c.globalAlpha = baseAlpha * (.075 + .025 * Math.sin(now / 170));
        c.strokeStyle = "#a04dff";
        c.lineWidth = 1.1;
        c.shadowColor = "#a04dff";
        c.shadowBlur = asFrameNoGlow ? 0 : (reduceGraphics ? 0 : 7);
        c.beginPath();
        c.ellipse(x, y + 6, 99 * scale, 143 * scale, Math.sin(now * .0002) * .025, 0, Math.PI * 2);
        c.stroke();
        c.restore();
    }
    function asDrawAntiSpiralHead(c, x, y, scale, now, opacity) {
        // Every small/alternate Antispiralshchik model reuses the same animated GIF at its old miniature size.
        const bob = Math.sin(now / 360) * 1.2;
        return asDrawAntiSpiralGif(c, x, y + bob, scale, opacity, 67);
    }
    // One shared GIF renderer is used by the boss, clones, miniature heads and cinematic shots.
    // ImageDecoder advances the GIF frame explicitly; a plain canvas drawImage(Image) can keep
    // painting only the first frame in browsers that do not expose animated GIF frames to canvas.
    let asBossModelGif = null;
    let asBossModelGifDecoder = null;
    let asBossModelGifFrame = null;
    let asBossModelGifFrameCount = 0;
    let asBossModelGifLoading = false;
    let asBossModelGifDecodeFailed = false;
    let asBossModelGifTimer = null;
    let asBossModelGifDecodeMs = 0;
    let asBossModelGifOriginalWidth = 0;
    let asBossModelGifOriginalHeight = 0;
    let asBossModelGifPhoneCache = false;
    let asBossModelGifPotatoCacheCanvas = null;
    let asBossModelGifPotatoCacheAt = 0;

    function asLoadAntiSpiralGifFallback() {
        if (asBossModelGif || typeof Image === "undefined") return;
        asBossModelGif = new Image();
        asBossModelGif.decoding = "async";
        asBossModelGif.onerror = function () {
            console.warn("[АНТИСПИРАЛЬЩИК] Не удалось загрузить резервную копию Model/20261218_231100.gif");
        };
        asBossModelGif.src = "Model/20261218_231100.gif";
    }

    async function asDecodeAntiSpiralGifFrame(frameIndex) {
        const decoder = asBossModelGifDecoder;
        if (!decoder || asBossModelGifDecodeFailed || asBossModelGifFrameCount < 1) return;
        try {
            const decodeStartedAt = performance.now();
            const result = await decoder.decode({ frameIndex: frameIndex, completeFramesOnly: true });
            asBossModelGifDecodeMs = Math.max(0, performance.now() - decodeStartedAt);
            if (decoder !== asBossModelGifDecoder || asBossModelGifDecodeFailed) {
                try { result.image.close(); } catch (e) {}
                return;
            }

            const decodedImage = result.image;
            const imageWidth = Number(decodedImage.displayWidth || decodedImage.width) || 0;
            const imageHeight = Number(decodedImage.displayHeight || decodedImage.height) || 0;
            const decodedDurationUs = Number(decodedImage.duration) || 80000;
            asBossModelGifOriginalWidth = imageWidth;
            asBossModelGifOriginalHeight = imageHeight;

            // The boss is displayed at roughly 100 CSS pixels high on phones.
            // Cache each decoded GIF frame once at a device-appropriate texture size,
            // instead of repeatedly sampling a potentially much larger VideoFrame.
            let renderFrame = decodedImage;
            const phoneCache = !!(window.MBIsPhoneGraphicsMode && window.MBIsPhoneGraphicsMode());
            const potatoCache = window.__mbBossGraphicsModeForFight === "potato";
            if ((phoneCache || potatoCache) && imageWidth > 0 && imageHeight > 0) {
                const maxTextureSide = potatoCache ? 160 : 256;
                const scale = Math.min(1, maxTextureSide / Math.max(imageWidth, imageHeight));
                const cacheCanvas = document.createElement("canvas");
                cacheCanvas.width = Math.max(1, Math.round(imageWidth * scale));
                cacheCanvas.height = Math.max(1, Math.round(imageHeight * scale));
                const cacheContext = cacheCanvas.getContext("2d");
                if (cacheContext) {
                    cacheContext.imageSmoothingEnabled = true;
                    cacheContext.imageSmoothingQuality = "medium";
                    cacheContext.drawImage(decodedImage, 0, 0, cacheCanvas.width, cacheCanvas.height);
                    renderFrame = cacheCanvas;
                    asBossModelGifPhoneCache = true;
                }
            }

            const previousFrame = asBossModelGifFrame;
            asBossModelGifFrame = renderFrame;
            if (previousFrame && previousFrame !== renderFrame && typeof previousFrame.close === "function") {
                try { previousFrame.close(); } catch (e) {}
            }
            if (renderFrame !== decodedImage && typeof decodedImage.close === "function") {
                try { decodedImage.close(); } catch (e) {}
            }

            const potatoGifMode = window.__mbBossGraphicsModeForFight === "potato";
            const delayMs = potatoGifMode
                ? Math.max(125, Math.min(1000, decodedDurationUs / 1000))
                : Math.max(24, Math.min(1000, decodedDurationUs / 1000));
            if (asBossModelGifTimer) clearTimeout(asBossModelGifTimer);
            const nextFrame = (frameIndex + 1) % asBossModelGifFrameCount;
            asBossModelGifTimer = setTimeout(function () {
                asDecodeAntiSpiralGifFrame(nextFrame);
            }, delayMs);
        } catch (error) {
            asBossModelGifDecodeFailed = true;
            asLoadAntiSpiralGifFallback();
            console.warn("[АНТИСПИРАЛЬЩИК] Ошибка покадрового декодирования GIF; используется резервная загрузка", error);
        }
    }

    function asStartAntiSpiralGif() {
        if (asBossModelGifLoading) return;
        asBossModelGifLoading = true;

        // Only start the native animated-Image fallback when ImageDecoder is unavailable.
        // On browsers with ImageDecoder, loading both paths decoded the same GIF twice.
        if (typeof ImageDecoder !== "function" || typeof fetch !== "function") {
            asLoadAntiSpiralGifFallback();
            return;
        }
        fetch("Model/20261218_231100.gif", { cache: "force-cache" })
            .then(function (response) {
                if (!response.ok) throw new Error("HTTP " + response.status);
                return response.arrayBuffer();
            })
            .then(async function (buffer) {
                const decoder = new ImageDecoder({
                    data: new Uint8Array(buffer),
                    type: "image/gif"
                });
                asBossModelGifDecoder = decoder;
                await decoder.tracks.ready;
                await decoder.completed;
                const track = decoder.tracks.selectedTrack;
                const frameCount = Math.floor(Number(track && track.frameCount) || 0);
                if (frameCount < 1) throw new Error("GIF не содержит декодируемых кадров");
                asBossModelGifFrameCount = frameCount;
                await asDecodeAntiSpiralGifFrame(0);
            })
            .catch(function (error) {
                asBossModelGifDecodeFailed = true;
                asLoadAntiSpiralGifFallback();
                console.warn("[АНТИСПИРАЛЬЩИК] Не удалось запустить анимацию GIF", error);
            });
    }

    function asDrawAntiSpiralGif(c, x, y, scale, opacity, baseHeight) {
        asStartAntiSpiralGif();
        let image = asBossModelGifFrame || asBossModelGif;
        if (!image) return false;
        const potatoGifMode = window.__mbBossGraphicsModeForFight === "potato";
        if (potatoGifMode && image && image !== asBossModelGifPotatoCacheCanvas &&
            (image !== asBossModelGif || image.complete)) {
            const sourceWidth = Number(image.displayWidth || image.naturalWidth || image.width) || 0;
            const sourceHeight = Number(image.displayHeight || image.naturalHeight || image.height) || 0;
            if (sourceWidth > 160 && sourceHeight > 0) {
                const cacheScale = Math.min(1, 160 / Math.max(sourceWidth, sourceHeight));
                const cacheWidth = Math.max(1, Math.round(sourceWidth * cacheScale));
                const cacheHeight = Math.max(1, Math.round(sourceHeight * cacheScale));
                if (!asBossModelGifPotatoCacheCanvas ||
                    asBossModelGifPotatoCacheCanvas.width !== cacheWidth ||
                    asBossModelGifPotatoCacheCanvas.height !== cacheHeight) {
                    asBossModelGifPotatoCacheCanvas = document.createElement("canvas");
                    asBossModelGifPotatoCacheCanvas.width = cacheWidth;
                    asBossModelGifPotatoCacheCanvas.height = cacheHeight;
                    asBossModelGifPotatoCacheAt = 0;
                }
                const potatoCacheContext = asBossModelGifPotatoCacheCanvas.getContext("2d");
                const cacheNow = performance.now();
                if (potatoCacheContext && (!asBossModelGifPotatoCacheAt || cacheNow - asBossModelGifPotatoCacheAt >= 125)) {
                    potatoCacheContext.imageSmoothingEnabled = true;
                    potatoCacheContext.imageSmoothingQuality = "medium";
                    potatoCacheContext.clearRect(0, 0, cacheWidth, cacheHeight);
                    potatoCacheContext.drawImage(image, 0, 0, cacheWidth, cacheHeight);
                    asBossModelGifPotatoCacheAt = cacheNow;
                }
                if (potatoCacheContext && asBossModelGifPotatoCacheAt) image = asBossModelGifPotatoCacheCanvas;
            }
        }
        const imageWidth = Number(image.displayWidth || image.naturalWidth || image.width) || 0;
        const imageHeight = Number(image.displayHeight || image.naturalHeight || image.height) || 0;
        if (!imageWidth || !imageHeight || (image === asBossModelGif && !image.complete)) return false;
        const safeScale = Math.max(.1, Math.min(1.7, Number(scale) || 1));
        // Keep every Antispiralshchik model at exactly 70% of its previous size.
        const requestedHeight = Number(baseHeight) > 0 ? Number(baseHeight) : 120;
        const drawHeight = requestedHeight * safeScale * AS_ANTISPIRAL_MODEL_SCALE;
        const drawWidth = drawHeight * (imageWidth / imageHeight);
        c.save();
        c.globalAlpha *= opacity === undefined ? 1 : opacity;
        c.translate(x, y);
        c.drawImage(image, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
        c.restore();
        return true;
    }
    function asDrawBoss(c, now) {
        var gurrenBossLock = typeof window.MBGurrenGetBossLockPosition === "function"
            ? window.MBGurrenGetBossLockPosition("antispiral") : null;
        if (gurrenBossLock) { asBoss.x = gurrenBossLock.x; asBoss.y = gurrenBossLock.y; }
        if (asCloneMode && asClones.some(function(clone) { return clone.alive; })) {
            asDrawCloneHunt(c, now);
            return;
        }
        if (asLabyrinthTimer > 0) {
            asDrawAntiSpiralHead(c, asBoss.x - 69, asBoss.y + 24, 0.58, now + 280, .22);
            asDrawAntiSpiralHead(c, asBoss.x + 69, asBoss.y + 24, 0.58, now - 360, .22);
        }
        const reduceGraphics = !!asFrameReduceGraphics;
        if (asBossExposed > 0) {
            c.save();
            c.globalAlpha = .36 + Math.sin(asFrame * .32) * .14;
            c.strokeStyle = "#e9ddff";
            c.shadowColor = "#b98cff";
            c.shadowBlur = asFrameNoGlow ? 0 : (asBossGlow(9));
            c.lineWidth = 1.7;
            c.beginPath();
            c.ellipse(asBoss.x, asBoss.y + 88, 61 + Math.sin(asFrame * .15) * 4,
                73 + Math.sin(asFrame * .15) * 4, 0, 0, Math.PI * 2);
            c.stroke();
            c.restore();
        }
        // Draw the complete reference-style silhouette during the actual boss fight.
        c.save();
        // Keep the GIF's center attached to the boss. Rotate the model around itself,
        // never the old head offset, otherwise changing gravity throws the sprite off-screen.
        c.translate(asBoss.x, asBoss.y + AS_ANTISPIRAL_HITBOX_CENTER_Y);
        c.rotate(asGravityDirection * Math.PI / 2);
        if (!asDrawAntiSpiralGif(c, 0, 0, asBoss.size / 48, 1)) {
            c.restore();
            c.save();
            c.translate(asBoss.x, asBoss.y + 70);
            c.rotate(asGravityDirection * Math.PI / 2);
            asDrawAntiSpiralFigure(c, 0, 0, 1.04 * (asBoss.size / 48), now, 1, true);
        }
        c.restore();
    }
    function asDrawUniverseSphere(c, x, y, radius, now, universe, opacity) {
        const reduce = !!(asFrameReduceGraphics || asFramePhoneGraphics);
        const alpha = opacity === undefined ? 1 : opacity;
        const warm = universe === 0;
        const deep = warm ? "#32102f" : "#101c55";
        const mid = warm ? "#a52c55" : "#126b9c";
        const bright = warm ? "#ff9c62" : "#62eaff";
        const star = warm ? "#ffe5ad" : "#e4d7ff";
        const rotation = now * (warm ? .00072 : -.00061) + (warm ? .35 : 1.9);

        c.save();
        c.translate(x, y);
        c.globalAlpha = alpha;
        if (reduce) {
            // Flat, readable planets for phone-light profile: no shader gradients or cloud texture.
            c.fillStyle = deep;
            c.beginPath(); c.arc(0, 0, radius, 0, Math.PI * 2); c.fill();
            c.save();
            c.beginPath(); c.arc(0, 0, radius, 0, Math.PI * 2); c.clip();
            c.fillStyle = mid;
            c.beginPath(); c.arc(-radius * .2, -radius * .2, radius * .76, 0, Math.PI * 2); c.fill();
            c.globalAlpha = alpha * .75;
            c.fillStyle = bright;
            for (let n = 0; n < 5; n++) {
                const angle = n * 2.399963 + rotation * .12;
                const distance = Math.sqrt((n + .5) / 5) * radius * .7;
                c.fillRect(Math.cos(angle) * distance, Math.sin(angle) * distance * .7, 1.2, 1.2);
            }
            c.restore();
            c.globalAlpha = alpha * .72;
            c.strokeStyle = star;
            c.lineWidth = 1;
            c.beginPath(); c.ellipse(0, 0, radius * 1.2, radius * .36, rotation * .22, .08, Math.PI * 1.92); c.stroke();
            c.restore();
            return;
        }
        c.globalCompositeOperation = asFrameNoGlow ? "source-over" : "lighter";
        const aura = c.createRadialGradient(0, 0, radius * .18, 0, 0, radius * 1.95);
        aura.addColorStop(0, warm ? "rgba(255,111,91,.36)" : "rgba(75,220,255,.38)");
        aura.addColorStop(.48, warm ? "rgba(198,53,112,.18)" : "rgba(67,91,255,.2)");
        aura.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = aura;
        c.fillRect(-radius * 2, -radius * 2, radius * 4, radius * 4);
        c.globalCompositeOperation = "source-over";

        c.save();
        c.beginPath();
        c.arc(0, 0, radius, 0, Math.PI * 2);
        c.clip();
        const globe = c.createRadialGradient(-radius * .34, -radius * .38, radius * .05, 0, 0, radius * 1.22);
        globe.addColorStop(0, warm ? "#ffd7a0" : "#c4fbff");
        globe.addColorStop(.17, bright);
        globe.addColorStop(.55, mid);
        globe.addColorStop(1, deep);
        c.fillStyle = globe;
        c.fillRect(-radius, -radius, radius * 2, radius * 2);

        c.globalAlpha = alpha * .38;
        c.fillStyle = warm ? "#ffcb7a" : "#7c9cff";
        for (let cloud = 0; cloud < 4; cloud++) {
            const angle = rotation * .65 + cloud * Math.PI * .5;
            const px = Math.cos(angle) * radius * .43;
            const py = Math.sin(angle) * radius * .3;
            c.beginPath();
            c.ellipse(px, py, radius * (.26 + (cloud % 2) * .08), radius * .09, angle, 0, Math.PI * 2);
            c.fill();
        }

        const starCount = reduce ? 13 : 26;
        c.fillStyle = star;
        for (let n = 0; n < starCount; n++) {
            const angle = n * 2.399963 + universe * 1.17;
            const distance = Math.sqrt((n + .5) / starCount) * radius * .88;
            const px = Math.cos(angle + rotation * .12) * distance;
            const py = Math.sin(angle + rotation * .12) * distance;
            const size = n % 6 === 0 ? 1.7 : .85;
            c.globalAlpha = alpha * (.45 + (n % 4) * .12);
            c.fillRect(px, py, size, size);
        }

        c.globalAlpha = alpha * .86;
        c.lineCap = "round";
        c.lineJoin = "round";
        const arms = reduce ? 2 : 3;
        const steps = reduce ? 28 : 52;
        for (let arm = 0; arm < arms; arm++) {
            c.beginPath();
            for (let step = 0; step <= steps; step++) {
                const p = step / steps;
                const angle = rotation + arm * (Math.PI * 2 / arms) + p * Math.PI * 3.8;
                const distance = radius * (.08 + p * .82);
                const px = Math.cos(angle) * distance;
                const py = Math.sin(angle) * distance * .7;
                if (step === 0) c.moveTo(px, py);
                else c.lineTo(px, py);
            }
            c.strokeStyle = arm % 2 === 0 ? star : bright;
            c.lineWidth = arm === 0 ? 1.55 : 1;
            c.stroke();
        }
        c.globalAlpha = alpha * .9;
        const core = c.createRadialGradient(-radius * .12, -radius * .16, 1, 0, 0, radius * .4);
        core.addColorStop(0, "#ffffff");
        core.addColorStop(.26, star);
        core.addColorStop(1, warm ? "rgba(255,140,90,0)" : "rgba(90,220,255,0)");
        c.fillStyle = core;
        c.beginPath();
        c.arc(-radius * .12, -radius * .16, radius * .4, 0, Math.PI * 2);
        c.fill();
        c.restore();

        c.globalAlpha = alpha * .82;
        c.strokeStyle = star;
        c.shadowColor = bright;
        c.shadowBlur = asFrameNoGlow ? 0 : (reduce ? 0 : 9);
        c.lineWidth = 1.25;
        c.beginPath();
        c.ellipse(0, 0, radius * 1.24, radius * .38, rotation * .22, .08, Math.PI * 1.92);
        c.stroke();
        c.restore();
    }

    function asDrawRedHeart(c,x,y,now,shot) {
        c.save();c.translate(x,y);c.shadowColor="#ff233f";
        c.shadowBlur = asFrameNoGlow ? 0 : (asBossGlow(shot ? 22 : 13));
        c.rotate(Math.sin(now/130)*.12);
        c.fillStyle=shot?"#ff4a52":"#ff203d";
        c.beginPath();c.moveTo(0,8);c.bezierCurveTo(-4,5,-12,-2,-11,-8);c.bezierCurveTo(-10,-16,-2,-15,0,-8);
        c.bezierCurveTo(3,-16,11,-15,11,-7);c.bezierCurveTo(11,-2,4,5,0,8);c.closePath();c.fill();
        c.strokeStyle="#ffdce4";c.lineWidth=1.25;c.stroke();
        c.restore();
    }
    function asDrawGalaxyBackdrop(c,now) {
        if (asFrameReduceGraphics) {
            // Preserve the space palette and moving planets without per-frame radial gradients.
            c.save();
            c.fillStyle = "#050511"; c.fillRect(0, 45, 400, 455);
            c.fillStyle = "rgba(94,45,170,.22)";
            c.beginPath(); c.ellipse(265, 205, 175, 245, 0, 0, Math.PI * 2); c.fill();
            c.save(); c.translate(255, 222); c.rotate(now * .00007);
            c.strokeStyle = "rgba(156,104,255,.34)"; c.lineWidth = 1.5;
            for (let i = 0; i < 5; i++) {
                c.beginPath(); c.ellipse(0, 0, 32 + i * 15, 9 + i * 7, .6 + i * .22, 0, Math.PI * 1.65); c.stroke();
            }
            c.restore();
            const planets = [[47,139,19,"#4053aa"],[344,113,9,"#8e4ec1"],[313,371,25,"#28285c"],[87,330,7,"#7a3eaf"]];
            for (let i = 0; i < planets.length; i++) {
                const p = planets[i];
                const x = p[0] + Math.sin(now * .00015 + i) * 9;
                const y = p[1] + Math.cos(now * .00013 + i) * 5;
                c.fillStyle = p[3]; c.beginPath(); c.arc(x, y, p[2], 0, Math.PI * 2); c.fill();
                c.strokeStyle = "rgba(200,190,255,.28)"; c.lineWidth = .8;
                c.beginPath(); c.ellipse(x, y, p[2] * 1.4, p[2] * .38, -.3, 0, Math.PI * 2); c.stroke();
            }
            for (let i = 0; i < 28; i++) {
                const x = (i * 73 + now * .012) % 400;
                const y = (i * 127 + now * .006) % 500;
                c.globalAlpha = .25 + (i % 4) * .12;
                c.fillStyle = i % 3 ? "#a9dfff" : "#d1b5ff";
                c.fillRect(x, y, 1 + (i % 3 === 0 ? 1 : 0), 1 + (i % 4 === 0 ? 1 : 0));
            }
            c.globalAlpha = 1; c.restore();
            return;
        }
        c.save();
        const nebula=c.createRadialGradient(265,205,4,265,205,270);
        nebula.addColorStop(0,"rgba(94,45,170,.45)");nebula.addColorStop(.42,"rgba(38,30,112,.26)");nebula.addColorStop(1,"rgba(0,0,0,0)");
        c.fillStyle=nebula;c.fillRect(0,45,400,455);
        c.save();c.translate(255,222);c.rotate(now*.00007);c.strokeStyle="rgba(156,104,255,.48)";c.lineWidth=1.5;
        for(let i=0;i<5;i++){c.beginPath();c.ellipse(0,0,32+i*15,9+i*7,.6+i*.22,0,Math.PI*1.65);c.stroke();}
        c.restore();
        // Moving planets to establish that the heart is travelling through space.
        [[47,139,19,"#4053aa"],[344,113,9,"#8e4ec1"],[313,371,25,"#28285c"],[87,330,7,"#7a3eaf"]].forEach(function(p,i){
            const x=p[0]+Math.sin(now*.00015+i)*9,y=p[1]+Math.cos(now*.00013+i)*5;
            const g=c.createRadialGradient(x-p[2]*.3,y-p[2]*.35,1,x,y,p[2]);g.addColorStop(0,"#bdb7ff");g.addColorStop(.3,p[3]);g.addColorStop(1,"#070713");
            c.fillStyle=g;c.beginPath();c.arc(x,y,p[2],0,Math.PI*2);c.fill();
            c.strokeStyle="rgba(200,190,255,.35)";c.lineWidth=.8;c.beginPath();c.ellipse(x,y,p[2]*1.4,p[2]*.38,-.3,0,Math.PI*2);c.stroke();
        });
        c.restore();
    }
    function asInstallArenaTheme() {
        if (document.getElementById("antiSpiralArenaThemeStyle")) return;
        const style = document.createElement("style");
        style.id = "antiSpiralArenaThemeStyle";
        style.textContent =
            "#arenaOverlay.anti-spiral-arena{box-sizing:border-box;overflow-y:auto;padding:12px 12px 18px;gap:4px;" +
            "background:radial-gradient(ellipse at 50% 18%,rgba(103,43,180,.28),transparent 54%)," +
            "radial-gradient(ellipse at 50% 82%,rgba(0,160,210,.20),transparent 58%)," +
            "linear-gradient(180deg,#070612 0%,#09091b 48%,#02040b 100%)!important;" +
            "font-family:ui-monospace,SFMono-Regular,Menlo,monospace}" +
            "#arenaOverlay.anti-spiral-arena #arenaBossName{color:#eafaff!important;text-shadow:0 0 9px rgba(73,205,255,.7),0 0 22px rgba(154,80,255,.4);letter-spacing:.8px}" +
            "#arenaOverlay.anti-spiral-arena #arenaHP,#arenaOverlay.anti-spiral-arena #arenaTimer{color:#9eeaff;text-shadow:0 0 8px rgba(41,183,255,.35)}" +
            "#arenaOverlay.anti-spiral-arena #arenaCanvas{display:block;width:min(400px,calc(100vw - 28px))!important;height:auto!important;" +
            "max-height:calc(100dvh - 220px);aspect-ratio:4/5;object-fit:contain;border:2px solid #8ceaff!important;border-radius:16px!important;" +
            "background:#03040e!important;box-shadow:0 0 0 1px rgba(170,96,255,.42),0 0 24px rgba(57,197,255,.28),0 0 54px rgba(108,70,255,.14)}" +
            "@media(max-height:650px){#arenaOverlay.anti-spiral-arena{justify-content:flex-start;padding-top:6px}" +
            "#arenaOverlay.anti-spiral-arena #arenaCanvas{max-height:calc(100dvh - 190px)}}" +
            "@media(max-width:600px){#arenaOverlay.anti-spiral-arena #arenaCanvas{box-shadow:0 0 0 1px rgba(170,96,255,.28),0 0 11px rgba(57,197,255,.16)!important}}" +
            "@media(max-width:360px){#arenaOverlay.anti-spiral-arena #arenaBossName{font-size:18px!important}}";
        document.head.appendChild(style);
    }
    let asArenaAtmosphereCacheCanvas = null;
    function asGetArenaAtmosphereCache() {
        if (asArenaAtmosphereCacheCanvas) return asArenaAtmosphereCacheCanvas;
        try {
            const surface = document.createElement("canvas");
            surface.width = 400;
            surface.height = 470;
            const b = surface.getContext("2d");
            if (!b) return null;
            const bg = b.createLinearGradient(0, 0, 400, 470);
            bg.addColorStop(0, "#070719"); bg.addColorStop(.5, "#0b0b29"); bg.addColorStop(1, "#030712");
            b.fillStyle = bg; b.fillRect(0, 0, 400, 470);
            const nebula = b.createRadialGradient(256, 197, 2, 256, 197, 288);
            nebula.addColorStop(0, "rgba(130,63,204,.28)");
            nebula.addColorStop(.48, "rgba(48,91,189,.14)");
            nebula.addColorStop(1, "rgba(0,0,0,0)");
            b.fillStyle = nebula; b.fillRect(0, 0, 400, 470);
            const cyan = b.createRadialGradient(96, 376, 1, 96, 376, 240);
            cyan.addColorStop(0, "rgba(0,193,235,.17)");
            cyan.addColorStop(1, "rgba(0,0,0,0)");
            b.fillStyle = cyan; b.fillRect(0, 0, 400, 470);
            b.strokeStyle = "rgba(91,196,255,.075)"; b.lineWidth = 1;
            for (let x = 22; x < 400; x += 44) { b.beginPath(); b.moveTo(x, 0); b.lineTo(x, 470); b.stroke(); }
            for (let y = 24; y < 470; y += 44) { b.beginPath(); b.moveTo(0, y); b.lineTo(400, y); b.stroke(); }
            asArenaAtmosphereCacheCanvas = surface;
            return surface;
        } catch (e) { return null; }
    }
    function asDrawArenaAtmosphere(c, now, left, top, width, height) {
        c.save();
        c.beginPath(); c.rect(left, top, width, height); c.clip();
        const cachedBase = asGetArenaAtmosphereCache();
        if (cachedBase) {
            c.drawImage(cachedBase, left, top, width, height);
        } else {
            c.fillStyle = "#08091c";
            c.fillRect(left, top, width, height);
        }

        const compact = asFrameReduceGraphics || asFramePhoneGraphics || asFrameMediumGraphics;
        const phoneStaticBackground = !!asFramePhoneGraphics;
        const orbitCount = (asFrameReduceGraphics || phoneStaticBackground) ? 0 : (asFrameMediumGraphics ? 4 : 6);
        if (orbitCount > 0) {
            c.save(); c.translate(200, top + height * .47); c.rotate(now * .0001);
            for (let i = 0; i < orbitCount; i++) {
                c.beginPath();
                c.ellipse(0, 0, width * (.12 + i * .075), height * (.035 + i * .022), i * .19, 0, Math.PI * 1.72);
                c.strokeStyle = "rgba(163,121,255," + (.06 + i * .014) + ")";
                c.lineWidth = 1; c.stroke();
            }
            c.restore();
        }
        const starCount = phoneStaticBackground ? 14 : (asFrameReduceGraphics ? 8 : (asFrameMediumGraphics ? 34 : 58));
        for (let i = 0; i < starCount; i++) {
            const x = left + ((i * 73 + (phoneStaticBackground ? 0 : Math.sin(now * .001 + i) * 13)) % (Math.max(1, width - 2)));
            const y = top + ((i * 127 + (phoneStaticBackground ? 0 : now * (.008 + (i % 4) * .003))) % (Math.max(1, height - 2)));
            const alpha = phoneStaticBackground ? .48 : (.22 + Math.abs(Math.sin(now / 540 + i)) * .65);
            c.globalAlpha = alpha;
            c.fillStyle = i % 5 === 0 ? "#d1b5ff" : (i % 3 === 0 ? "#a9f2ff" : "#ffffff");
            c.fillRect(x, y, i % 7 === 0 ? 2 : 1, i % 8 === 0 ? 2 : 1);
        }
        const filamentCount = (asFrameReduceGraphics || phoneStaticBackground) ? 0 : (asFrameMediumGraphics ? 4 : 8);
        if (filamentCount > 0) {
            c.save(); c.globalAlpha = .2; c.lineWidth = 1.15;
            for (let i = 0; i < filamentCount; i++) {
                const lane = i / Math.max(1, filamentCount - 1);
                const phase = (now * .035 + i * 61) % (height + 80) - 40;
                const yy = top + phase, xx = left + width * lane;
                c.strokeStyle = i % 2 ? "#66eaff" : "#c07aff";
                c.shadowColor = c.strokeStyle;
                c.shadowBlur = asFrameNoGlow ? 0 : (compact ? 0 : 8);
                c.beginPath();
                c.moveTo(xx - 14, yy - 12);
                c.quadraticCurveTo(xx + Math.sin(now / 390 + i) * 18, yy, xx + 12, yy + 15);
                c.stroke();
            }
            c.restore();
        }
        c.globalAlpha = 1;
        c.restore();
    }
    function asDrawSpeech(c, speaker, text, y, color, now) {
        const words=text.split(/\s+/);const lines=[];let line="";
        words.forEach(function(word){if(line&&(line+" "+word).length>31){lines.push(line);line=word;}else line+=(line?" ":"")+word;});
        if(line)lines.push(line);
        if(lines.length>2){lines[1]=lines.slice(1).join(" ");lines.length=2;}
        const boxH=lines.length>1?54:39;
        const isHero=speaker==="СЕРДЦЕ";
        const x=isHero?12:100,w=isHero?250:288;
        c.save();c.fillStyle="rgba(2,2,10,.91)";c.strokeStyle=color||"#ffffff";c.lineWidth=1.5;
        c.beginPath();c.roundRect(x,y,w,boxH,6);c.fill();c.stroke();
        c.fillStyle=color||"#ffffff";c.textAlign="left";c.font="bold 10px monospace";c.fillText(speaker,x+10,y+13);
        c.fillStyle="#ffffff";c.font="11px monospace";
        if(lines.length>1){c.fillText(lines[0],x+10,y+29);c.fillText(lines[1],x+10,y+43);}
        else c.fillText(lines[0],x+10,y+27);
        c.restore();
    }
    function asFinishCinematic(skipped) {
        if(!asActive||asState!=="cinematic")return;
        asState="fight";
        if (typeof window.MBUniqueBossFightStart === "function") window.MBUniqueBossFightStart("anti_spiral");
        const now=performance.now();
        asGravityDirection=0;asResetGravityCadence(asGameClock);asGravityTransitionUntil=0;asBossApproachFrames=0;
        asBoss={x:200,y:100,size:48,rotation:0,pulse:0,flash:0};
        asArenaWidth=400;asArenaHeight=470;asTargetWidth=400;asTargetHeight=470;
        asInitPlatforms();asInitSeals();
        asPlayerScaleMode=1;asPlayerSizeNextAt=now+10000;
        asPlayer={x:200,y:asFloor(),vx:0,vy:0,size:12,invuln:0,grounded:true,platformIndex:-1};
        asDrillShots=[];asChargeFrames=0;asCharging=false;asLastDamageAt=asClockNow();asNextShotAt=0;asBossExposed=0;asLabyrinthTimer=0;asUltimateActive=false;asPatternSpawned=false;
        asPattern=0;asPatternTimer=0;asLastArenaShift=now;
        asCreateControls();
        asText(200,250,skipped?"КАТСЦЕНА ПРОПУЩЕНА — БОЙ!":"ТЕБЕ КОНЕЦ!","#74e4ff",85);
        if(skipped){
            if(asCinematicMusicTimer!==null){clearTimeout(asCinematicMusicTimer);asCinematicMusicTimer=null;}
            startASMusic();
        }
        asSound(150,"sawtooth",.45,.14);
        if(typeof updateSuperButton==="function")setTimeout(updateSuperButton,80);
    }
    function asRenderCinematic(c,now) {
        const t=Math.max(0,(now-asCinematicStart)/1000);
        const reduceGraphics = asFrameReduceGraphics;
        asDrawGalaxyBackdrop(c,now);
        // Fast star streaks sell the initial flight through a deep-space panorama.
        c.save();c.globalAlpha=Math.max(0,Math.min(.65,(3.2-t)*.22));
        for(let i=0;i<36;i++){const x=(i*67+now*.09)%470-35,y=(i*113+now*.025)%500;c.strokeStyle=i%3?"#83bfff":"#e9ceff";c.lineWidth=i%5===0?1.6:.7;c.beginPath();c.moveTo(x,y);c.lineTo(x-10,y+17);c.stroke();}
        c.restore();
        // The red soul travels from the edge of the universe toward the strange figure.
        const fly=Math.min(1,t/3.1),ease=1-Math.pow(1-fly,3);
        let hx=-18+ease*117,hy=412-ease*205+Math.sin(now/170)*5;
        if(t>=3.2&&t<11.9){hx=104+Math.sin(now/280)*3;hy=208+Math.sin(now/210)*3;}
        if(t>=11.9&&t<15.45){hx=105;hy=208;}
        if(t>=15.45){const fall=Math.max(0,Math.min(1,(t-15.45)/2.35));hx=105+fall*91;hy=208+fall*310*fall;}
        asCinematicRedHeart={x:hx,y:hy};
        // The Antispiralshchik materializes without an orb or armor shell: a chalk-eyed living shadow.
        let emerge=Math.max(0,Math.min(1,(t-2.3)/1.1));
        const bossX=285,bossY=223;
        if (emerge > 0 && !asDrawAntiSpiralGif(c, bossX, bossY - 112, 1.7, Math.min(1, emerge * 1.4))) {
            asDrawAntiSpiralFigure(c, bossX, bossY, 1.7 * emerge, now, Math.min(1, emerge * 1.4));
        }
        // The three shots rush forward, strike an invisible wall, and return toward the soul.
        if(t>=11.9&&t<14.8){
            for(let i=0;i<3;i++){
                const st=t-(12.05+i*.28);
                if(st<0||st>2.25)continue;
                let sx,sy,back=0;
                if(st<.62){sx=hx+16+st*190;sy=hy-8+i*7+Math.sin(st*14+i)*4;}
                else {back=Math.min(1,(st-.62)/1.05);sx=hx+16+118*(1-back);sy=hy-8+i*7+back*34;}
                c.save();c.globalAlpha=st<.62?1:Math.max(0,1-back*.55);c.strokeStyle="#ff354b";c.lineWidth=3;c.shadowColor="#ff173d";c.shadowBlur=asFrameNoGlow ? 0 : (reduceGraphics?Math.max(0,Math.min(3,(15))):(15));
                c.beginPath();c.moveTo(sx-24,sy-4);c.lineTo(sx+2,sy+1);c.stroke();c.restore();
                c.save();c.translate(sx,sy);c.rotate(st*5);c.fillStyle="#ff263f";c.shadowColor="#ff2d48";c.shadowBlur=asFrameNoGlow ? 0 : (reduceGraphics?Math.max(0,Math.min(3,(17))):(17));
                c.beginPath();c.moveTo(0,-7);c.lineTo(7,0);c.lineTo(0,7);c.lineTo(-7,0);c.closePath();c.fill();c.restore();
            }
            // A thin reality plane catches the shots; the Antispiralshchik does not move.
            c.save();c.globalAlpha=.35+.18*Math.sin(now/42);c.strokeStyle="#c99aff";c.lineWidth=2;c.shadowColor="#ba59ff";c.shadowBlur=asFrameNoGlow ? 0 : (reduceGraphics?Math.max(0,Math.min(3,(24))):(24));
            c.beginPath();c.moveTo(224,105);c.lineTo(224,337);c.stroke();
            for(let i=0;i<4;i++){c.beginPath();c.moveTo(211+i*6,155);c.lineTo(238-i*4,180+i*20);c.stroke();}
            c.restore();
        }
        // Build the pocket arena underneath the soul, using expanding dimensional lines.
        const arena=Math.max(0,Math.min(1,(t-14.55)/1.15));
        asCinematicArenaProgress=arena;
        if(arena>0){
            const w=30+arena*390,h=18+arena*345,top=278+arena*35;
            c.save();c.globalAlpha=arena;c.strokeStyle="#7adfff";c.lineWidth=2;c.shadowColor="#7d3dff";c.shadowBlur=asFrameNoGlow ? 0 : (reduceGraphics?Math.max(0,Math.min(3,(23))):(23));
            c.fillStyle="rgba(34,13,77,.24)";c.fillRect((400-w)/2,top,w,h);c.strokeRect((400-w)/2,top,w,h);
            for(let i=0;i<7;i++){const xx=(400-w)/2+w*i/6;c.beginPath();c.moveTo(xx,top);c.lineTo(200+(xx-200)*.43,top-44*arena);c.stroke();}
            for(let i=0;i<4;i++){const yy=top+h*i/3;c.globalAlpha=arena*(.45+i*.12);c.beginPath();c.moveTo((400-w)/2,yy);c.lineTo((400+w)/2,yy);c.stroke();}
            c.restore();
            // A black hole opens underneath; the red heart drops through it.
            c.save();c.globalAlpha=arena*.8;const hole=c.createRadialGradient(200,top+8,2,200,top+8,84);hole.addColorStop(0,"#000000");hole.addColorStop(.5,"rgba(14,5,35,.9)");hole.addColorStop(1,"rgba(151,62,255,0)");
            c.fillStyle=hole;c.beginPath();c.ellipse(200,top+7,80*arena,14*arena,0,0,Math.PI*2);c.fill();c.restore();
        }
        // Caption/subtitle timing creates a silent, playable-looking anime cutscene.
        if(t<2.55){
            c.save();c.fillStyle="rgba(0,0,0,.48)";c.fillRect(13,430,374,28);c.fillStyle="#d8c8ff";c.font="bold 11px monospace";c.textAlign="center";c.fillText("ГДЕ-ТО ЗА ПРЕДЕЛАМИ ИЗВЕСТНОЙ ВСЕЛЕННОЙ...",200,448);c.restore();
        } else if(t>=4.0&&t<5.55) asDrawSpeech(c,"СЕРДЦЕ","Мне нужен блок сервера. Без него не вернуть сохранение.",72,"#ff5268",now);
        else if(t>=5.55&&t<7.0) asDrawSpeech(c,"АНТИСПИРАЛЬЩИК","Ты пересёк бесконечность ради одного сохранения?",72,"#d4c4ff",now);
        else if(t>=7.0&&t<9.35) asDrawSpeech(c,"СЕРДЦЕ","Это сохранение моей любимой игры. Я не брошу его.",72,"#ff5268",now);
        else if(t>=9.35&&t<11.0) asDrawSpeech(c,"АНТИСПИРАЛЬЩИК","И ради этого ты готов сражаться бесконечно?",72,"#d4c4ff",now);
        else if(t>=11.0&&t<12.05) asDrawSpeech(c,"СЕРДЦЕ","Я верну своё сохранение. Чего бы это ни стоило.",72,"#ff5268",now);
        else if(t>=12.05&&t<13.55) asDrawSpeech(c,"АНТИСПИРАЛЬЩИК","Тогда докажи, что твоей воли хватит.",72,"#d4c4ff",now);
        else if(t>=13.55&&t<14.75) asDrawSpeech(c,"АНТИСПИРАЛЬЩИК","Бесполезно.",72,"#d4c4ff",now);
        else if(t>=16.65&&t<18.15) asDrawSpeech(c,"АНТИСПИРАЛЬЩИК","Тебе конец.",72,"#d4c4ff",now);
        if(t>=10.7&&t<14.6){
            // Muzzle flare on the red soul before each outgoing projectile.
            c.save();c.globalAlpha=.65+.25*Math.sin(now/28);c.fillStyle="#ff223f";c.shadowColor="#ff173d";c.shadowBlur=asFrameNoGlow ? 0 : (reduceGraphics?Math.max(0,Math.min(3,(20))):(20));
            c.beginPath();c.arc(hx+13,hy,4+Math.sin(now/26)*2,0,Math.PI*2);c.fill();c.restore();
        }
        asDrawRedHeart(c,hx,hy,now,t>=10.7&&t<14.6);
        // During the fall, the camera dips while the Antispiralshchik watches from above.
        if(t>=15.45&&t<18.15){
            c.save();c.globalAlpha=Math.min(1,(t-15.45)*2);c.fillStyle="#e7d9ff";c.font="bold 10px monospace";c.textAlign="center";c.fillText("АНТИСПИРАЛЬЩИК СОЗДАЛ КАРМАННУЮ ВСЕЛЕННУЮ",200,93);c.restore();
            if (!asDrawAntiSpiralGif(c,285,196,1.15,.95)) {
                asDrawAntiSpiralFigure(c,285,196,1.15,now,.95);
            }
        }
        if(t>=18.15) asFinishCinematic(false);
    }
    function asStartBrokenReality(now) {
        if (asState !== "fight" || asPhase >= 4 || now < asMiniCooldownUntil ||
            asPocketDimensionClears >= asPhase ||
            (typeof window.MBIsZenoEraseActive === "function" &&
                window.MBIsZenoEraseActive("antispiral"))) {
            asBossApproachFrames = 0;
            return;
        }
        asMiniReturnPlayer = {
            x: asPlayer.x, y: asPlayer.y, vx: asPlayer.vx, vy: asPlayer.vy,
            grounded: asPlayer.grounded, platformIndex: asPlayer.platformIndex,
            size: asPlayer.size, scaleMode: asPlayerScaleMode
        };
        asPocketTransitionPlayerStart = {
            x: asPlayer.x, y: asPlayer.y, size: asPlayer.size || 12
        };
        asPocketTransitionStart = now;
        asPocketTransitionDuration = 1380;
        asMiniLasersEnabled = asPhase >= 2;
        asMiniLaserHits = 0;
        asMiniLasers = [];
        asMiniNextLaserAt = 0;
        asMiniGravityIndex = 0;
        asMiniCollected = 0;
        asMiniSealActive = false;
        asMiniSealArmed = false;
        asMiniSealX = 200;
        asMiniSealY = 260;
        asMiniSealRadius = 19;
        asMiniDeadline = 15000;
        asMiniSpirals = [];
        asAimMode = false;
        asCharging = false;
        asChargeFrames = 0;
        asPointerChargeMode = false;
        asBossApproachFrames = 0;
        asState = "pocketTransition";
        asAttacks = [];
        asDrillShots = [];
        asUltimateActive = false;
        asPatternSpawned = false;
        asFlash = Math.max(asFlash, 9);
        asFlashColor = "#b84cff";
        asShake = Math.max(asShake, 8);
        asSound(82, "sawtooth", 0.42, 0.12);
    }
    function asEnterBrokenReality(now) {
        if (asState !== "pocketTransition") return;
        asState = "mini";
        asMiniStartedAt = now;
        asMiniIntroUntil = now + 720;
        asMiniNextGravityAt = now + 2050;
        asMiniNextLaserAt = asMiniLasersEnabled ? now + 1900 : 0;
        asMiniCooldownUntil = now + 12000;
        asMiniSpirals = [
            { x: 62, y: 128, phase: 0, collected: false },
            { x: 132, y: 116, phase: 0.4, collected: false },
            { x: 220, y: 125, phase: 0.8, collected: false },
            { x: 331, y: 137, phase: 1.2, collected: false },
            { x: 286, y: 194, phase: 1.6, collected: false },
            { x: 172, y: 184, phase: 2, collected: false },
            { x: 76, y: 226, phase: 2.4, collected: false },
            { x: 326, y: 255, phase: 2.8, collected: false },
            { x: 203, y: 286, phase: 3.2, collected: false },
            { x: 116, y: 310, phase: 3.6, collected: false },
            { x: 55, y: 365, phase: 4, collected: false },
            { x: 151, y: 391, phase: 4.4, collected: false },
            { x: 247, y: 365, phase: 4.8, collected: false },
            { x: 345, y: 402, phase: 5.2, collected: false },
            { x: 205, y: 438, phase: 5.6, collected: false }
        ];
        asPlayer = {
            x: 200, y: 260, vx: 0, vy: 0,
            size: asMiniReturnPlayer && asMiniReturnPlayer.size || 12,
            invuln: 0, grounded: false, platformIndex: null
        };
        asKeys = Object.create(null);
        asPointer = { down: false, x: 200, y: 260, id: null, direction: 0 };
        asPointerChargeMode = false;
        asAttacks = [];
        asParticles = [];
        asPocketTransitionPlayerStart = null;
        asFlash = Math.max(asFlash, 18);
        asFlashColor = "#09000f";
        asShake = Math.max(asShake, 4);
    }
    function asDrawPocketTransition(c, now) {
        const duration = Math.max(1, asPocketTransitionDuration || 1380);
        const progress = Math.max(0, Math.min(1, (now - asPocketTransitionStart) / duration));
        const eased = 1 - Math.pow(1 - progress, 3);
        const source = asPocketTransitionPlayerStart || { x: asPlayer.x, y: asPlayer.y, size: asPlayer.size || 12 };
        const cx = Math.max(48, Math.min(352, Number(asBoss.x) || 200));
        const cy = Math.max(104, Math.min(370, (Number(asBoss.y) || 140) + 43));
        const spiral = progress * Math.PI * 5.2;
        const orbit = (1 - eased) * 58;
        asPlayer.x = source.x + (cx - source.x) * eased + Math.cos(spiral) * orbit;
        asPlayer.y = source.y + (cy - source.y) * eased + Math.sin(spiral) * orbit * .62;
        asPlayer.size = Math.max(1.7, source.size * (1 - eased * .78));

        c.save();
        c.fillStyle = "#02010a";
        c.fillRect(0, 0, 400, 500);
        asDrawGalaxyBackdrop(c, now);
        c.save();
        const edgePull = eased * 42;
        c.strokeStyle = "rgba(141,105,255," + (.18 + eased * .28) + ")";
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(12, 72); c.lineTo(cx, cy);
        c.moveTo(388, 72); c.lineTo(cx, cy);
        c.moveTo(12, 488); c.lineTo(cx, cy);
        c.moveTo(388, 488); c.lineTo(cx, cy);
        c.stroke();
        c.strokeStyle = "rgba(106,218,255,.28)";
        c.strokeRect(8 + edgePull * .22, 58 + edgePull * .22, 384 - edgePull * .44, 434 - edgePull * .44);
        c.restore();

        // The Antispiralshchik opens a rotating black-purple rift in front of himself.
        asDrawAntiSpiralHead(c, cx, cy - 35, 1.08, now, 1);
        c.save();
        c.translate(cx, cy);
        const outer = 28 + eased * 92;
        if (asFrameReduceGraphics) {
            c.fillStyle = "#020108";
            c.beginPath(); c.arc(0, 0, outer, 0, Math.PI * 2); c.fill();
            c.globalAlpha = .55;
            c.fillStyle = "#6a2aa2";
            c.beginPath(); c.arc(0, 0, outer * .62, 0, Math.PI * 2); c.fill();
            c.globalAlpha = 1;
        } else {
            const vortex = c.createRadialGradient(0, 0, 1, 0, 0, outer);
            vortex.addColorStop(0, "rgba(0,0,0,.98)");
            vortex.addColorStop(.24, "rgba(12,3,28,.98)");
            vortex.addColorStop(.58, "rgba(105,37,181,.58)");
            vortex.addColorStop(1, "rgba(122,63,255,0)");
            c.fillStyle = vortex;
            c.beginPath(); c.arc(0, 0, outer, 0, Math.PI * 2); c.fill();
        }
        c.lineWidth = 2;
        for (let ring = 0; ring < 6; ring++) {
            const r = outer * (.34 + ring * .105);
            c.save();
            c.rotate(now * (.0007 + ring * .00012) * (ring % 2 ? -1 : 1));
            c.globalAlpha = .7 - ring * .075;
            c.strokeStyle = ring % 2 ? "#79eaff" : "#d59aff";
            c.shadowColor = c.strokeStyle;
            c.shadowBlur = asFrameNoGlow ? 0 : (asFrameReduceGraphics ? 2 : 13);
            c.beginPath();
            c.ellipse(0, 0, r, r * (.34 + progress * .08), ring * .13, 0, Math.PI * 1.82);
            c.stroke();
            c.restore();
        }
        for (let ray = 0; ray < 14; ray++) {
            const a = ray * Math.PI * 2 / 14 - spiral * .22;
            const inner = 12 + eased * 16;
            c.globalAlpha = .18 + eased * .36;
            c.strokeStyle = ray % 2 ? "#8cefff" : "#f0d7ff";
            c.lineWidth = ray % 3 === 0 ? 2 : 1;
            c.beginPath();
            c.moveTo(Math.cos(a) * outer, Math.sin(a) * outer * .62);
            c.quadraticCurveTo(Math.cos(a + .7) * outer * .48, Math.sin(a + .7) * outer * .38,
                Math.cos(a + 1.8) * inner, Math.sin(a + 1.8) * inner * .62);
            c.stroke();
        }
        c.restore();

        // The player visibly spirals inward, accelerates, and shrinks into the rift.
        c.save();
        c.globalAlpha = Math.max(.18, 1 - eased * .74);
        c.translate(asPlayer.x, asPlayer.y);
        c.rotate(spiral * 1.25);
        c.strokeStyle = "#79efff";
        c.shadowColor = "#9c67ff";
        c.shadowBlur = asFrameNoGlow ? 0 : (asFrameReduceGraphics ? 2 : 14);
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(0, 0, 22 * (1 - eased * .65), 10 * (1 - eased * .65), spiral, 0, Math.PI * 1.7);
        c.stroke();
        c.restore();
        asDrawHeart(c);
        c.save();
        c.globalAlpha = Math.max(0, Math.min(.9, (progress - .68) * 2.8));
        c.fillStyle = "#02010a";
        c.fillRect(0, 0, 400, 500);
        c.restore();
        c.save();
        c.globalAlpha = .35 + .6 * Math.sin(progress * Math.PI);
        c.fillStyle = "#e9d8ff";
        c.textAlign = "center";
        c.font = "bold 10px monospace";
        c.fillText("АНТИСПИРАЛЬЩИК ВТЯГИВАЕТ ТЕБЯ В КАРМАННОЕ ИЗМЕРЕНИЕ", 200, 31);
        c.restore();
        c.restore();

        if (progress >= 1) asEnterBrokenReality(now);
    }
    function asFinishBrokenReality(success, now, laserFailure) {
        const saved = asMiniReturnPlayer || { x: 200, y: asFloor(), grounded: true, platformIndex: -1 };
        asState = "fight";
        asResetGravityCadence(now);
        asMiniCooldownUntil = now + (success ? 12000 : 15000);
        asPlayer = {
            x: Math.max(asBounds().left, Math.min(asBounds().right, saved.x)),
            y: saved.y,
            vx: 0,
            vy: saved.grounded ? 0 : Math.max(-2, Math.min(2, saved.vy || 0)),
            size: saved.size || 12,
            invuln: success ? 90 : 0,
            grounded: !!saved.grounded,
            platformIndex: saved.platformIndex
        };
        asMiniReturnPlayer = null;
        asMiniSpirals = [];
        asMiniSealActive = false;
        asMiniSealArmed = false;
        asMiniDeadline = 15000;
        asMiniLasers = [];asMiniLasersEnabled=false;asMiniLaserHits=0;asMiniNextLaserAt=0;
        asPlayerScaleMode=saved.scaleMode||1;
        asAttacks = [];
        asPatternTimer = 0;
        asPatternSpawned = false;
        asUltimateActive = false;
        asLastArenaShift = now;
        asLastDamageAt = asClockNow();
        if (success) {
            if (asPocketDimensionClears < Math.min(3, asPhase)) {
                asPocketDimensionClears++;
                asPocketGateBlocked = false;
                asPocketGateBlockedPhase = 0;
                asText(200, 132, "ПЕЧАТЬ РАЗРУШЕНА · " + asPocketDimensionClears + "/3", "#a9f7ff", 110);
            } else {
                asText(200, 132, "ПЕЧАТЬ ЭТОЙ ФАЗЫ УЖЕ РАЗРУШЕНА", "#cba9ff", 70);
            }
            const bonusDamage = Math.max(1, Math.floor(asBossDamageScaleHp * 0.10));
            if (asUnbrokenSealIndex() < 0) {
                asBossHp = Math.max(0, asBossHp - bonusDamage);
                asText(200, 110, "ОБРАТНЫЙ УДАР! -" + bonusDamage + " HP", "#86ffff", 100);
            } else {
                asText(200, 110, "ЩИТ ПЕЧАТЕЙ ОТБИЛ КОНТРУДАР!", "#cba9ff", 100);
            }
            asUpdatePhaseProgress(now);
            asBossDamageFlash = 28;
            asReassemblyEffectUntil = now + 1200;
            asFlash = 22;
            asFlashColor = "#53eaff";
            asShake = 15;
            asText(asBoss.x, asBoss.y + 88, "РЕАЛЬНОСТЬ РАЗОРВАНА", "#dfb9ff", 82);
            asSound(690, "triangle", 0.55, 0.15);
            for (let i = 0; i < 42; i++) {
                const a = Math.random() * Math.PI * 2;
                const sp = 2 + Math.random() * 5;
                if (true) asParticles.push({
                    x: asBoss.x, y: asBoss.y + 40,
                    vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
                    life: 38, maxLife: 38,
                    color: i % 2 ? "#5cecff" : "#c47cff",
                    size: 2 + Math.random() * 4
                });
            }
            if (asBossHp <= 0 && asPhase >= 4 && asPocketDimensionClears >= 3) asWin();
        } else {
            asFlash = 12;
            asFlashColor = "#4d76ff";
            const penalty = Math.max(1, Math.floor(asPlayerMaxHp * 0.10));
            asText(200, 110, laserFailure ? "3 ПОПАДАНИЯ ЛАЗЕРОВ! -" + penalty + " HP" : "ПРОВАЛ! -" + penalty + " HP", "#ff668e", 100);
            if(laserFailure)asText(200,132,"КАРМАННОЕ ИЗМЕРЕНИЕ ОТБРОСИЛО ТЕБЯ","#ff8cb1",90);
            asDamagePlayer(penalty, "ПРОВАЛ СЛОМАННОЙ РЕАЛЬНОСТИ", null, "qte");
            asSound(170, "sine", 0.35, 0.1);
        }
        asUpdateControls();
    }
    function asCollectMiniSphere(index, now) {
        if (asState !== "mini" || !Number.isInteger(index)) return false;
        const spiral = asMiniSpirals[index];
        if (!spiral || spiral.collected) return false;
        spiral.collected = true;
        asMiniCollected++;
        for (let p = 0; p < 12; p++) {
            const a = p * Math.PI / 6;
            if (true) asParticles.push({
                x: spiral.x, y: spiral.y,
                vx: Math.cos(a) * (1.5 + Math.random() * 2.3),
                vy: Math.sin(a) * (1.5 + Math.random() * 2.3),
                life: 22, maxLife: 22,
                color: p % 2 ? "#5deaff" : "#d6a0ff",
                size: 2 + Math.random() * 2
            });
        }
        asFlash = 3;
        asFlashColor = "#62eaff";
        asSound(380 + asMiniCollected * 65, "sine", 0.12, 0.07);
        if (asMiniCollected >= 15 && !asMiniSealActive) {
            asMiniSealActive = true;
            asMiniSealArmed = false;
            asMiniDeadline = 16500;
            asMiniSealX = 200;
            asMiniSealY = 260;
            asMiniSealRadius = 19;
            asText(200, 135, "ВСЕ КРУЖОЧКИ СОБРАНЫ · +1.5 СЕКУНДЫ", "#a9f7ff", 105);
            asText(200, 154, "ПЕЧАТЬ ОТКРЫЛАСЬ В ЦЕНТРЕ!", "#e3c2ff", 92);
            asFlash = Math.max(asFlash, 8);
            asFlashColor = "#b88aff";
            asShake = Math.max(asShake, 6);
            for (let p = 0; p < 30; p++) {
                const angle = Math.PI * 2 * p / 30;
                const speed = 1.2 + Math.random() * 3.2;
                if (true) asParticles.push({
                    x: asMiniSealX, y: asMiniSealY,
                    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                    life: 22 + Math.floor(Math.random() * 12), maxLife: 34,
                    color: p % 3 === 0 ? "#ffffff" : (p % 2 ? "#79eaff" : "#c68aff"),
                    size: 2 + Math.random() * 3
                });
            }
            asSound(760, "triangle", .32, .12);
        }
        return true;
    }
    window.collectAntiSpiralMiniSphere = function(index) {
        return asCollectMiniSphere(Number(index), asClockNow());
    };

    function asUpdateBrokenReality(now) {
        const elapsed = now - asMiniIntroUntil;
        asShake = Math.max(asShake, 2.4 + Math.min(5.6, elapsed / 3500) + Math.abs(Math.sin(now * 0.017)) * 2.2);
        if (now < asMiniIntroUntil) return;
        // Phase 2+ fires periodic targeting lasers inside the pocket dimension.
        if(asMiniLasersEnabled && now>=asMiniNextLaserAt){
            const progress=Math.max(0,Math.min(1,elapsed/15000));
            const left=34+progress*34,right=366-progress*34,top=91+progress*39,bottom=466-progress*43;
            const vertical=Math.random()<.68;
            asMiniLasers.push({
                orientation:vertical?"vertical":"horizontal",
                x:Math.max(left+asPlayer.size+8,Math.min(right-asPlayer.size-8,asPlayer.x)),
                y:Math.max(top+asPlayer.size+8,Math.min(bottom-asPlayer.size-8,asPlayer.y)),
                warning:48,life:30,thickness:13,hit:false,
                color:asMiniLaserHits>=2?"#ff477f":(vertical?"#ff63d5":"#62eaff")
            });
            asMiniNextLaserAt=now+(asPhase>=3?1800:2250);
            asSound(vertical?210:145,"sawtooth",.18,.07);
        }
        const laserProgress=Math.max(0,Math.min(1,elapsed/15000));
        const laserBounds={left:34+laserProgress*34,right:366-laserProgress*34,top:91+laserProgress*39,bottom:466-laserProgress*43};
        for(let i=asMiniLasers.length-1;i>=0;i--){
            const laser=asMiniLasers[i];
            if(laser.warning>0){laser.warning--;continue;}
            if(laser.life>0){
                laser.life--;
                const thickness=laser.thickness||13;
                const hit=laser.orientation==="vertical"
                    ?asPlayerTouchesRect(laser.x-thickness/2,laserBounds.top,thickness,laserBounds.bottom-laserBounds.top)
                    :asPlayerTouchesRect(laserBounds.left,laser.y-thickness/2,laserBounds.right-laserBounds.left,thickness);
                if(hit&&!laser.hit){
                    laser.hit=true;asMiniLaserHits++;
                    asShake=Math.max(asShake,7);asFlash=Math.max(asFlash,5);asFlashColor="#ff477f";
                    asSound(105,"sawtooth",.24,.1);
                    for(let p=0;p<20;p++){
                        const angle=Math.PI*2*p/20,speed=1.4+Math.random()*3.5;
                        if (true) asParticles.push({x:asPlayer.x,y:asPlayer.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:16,maxLife:16,color:p%3===0?"#ffffff":"#ff609b",size:1.8+Math.random()*3});
                    }
                    if(asMiniLaserHits>=3){
                        asFinishBrokenReality(false,now,true);
                        return;
                    }
                }
            }
            if(laser.life<=0)asMiniLasers.splice(i,1);
        }
        if (now >= asMiniNextGravityAt) {
            asMiniGravityIndex = (asMiniGravityIndex + 1) % 5;
            asMiniNextGravityAt = now + 1350;
            asSound(180 + asMiniGravityIndex * 55, "sine", 0.16, 0.055);
        }
        const leftKey = asKeys.a || asKeys.arrowleft;
        const rightKey = asKeys.d || asKeys.arrowright;
        const upKey = asKeys.w || asKeys.arrowup;
        const downKey = asKeys.s || asKeys.arrowdown;
        let mx = (rightKey ? 1 : 0) - (leftKey ? 1 : 0);
        let my = (downKey ? 1 : 0) - (upKey ? 1 : 0);
        const joy = window._joystick;
        if (joy && joy.enabled && joy.active) {
            mx = Number(joy.vectorX) || 0;
            my = Number(joy.vectorY) || 0;
        } else if (asPointer.down && !asPointerChargeMode) {
            mx = Math.max(-1, Math.min(1, (asPointer.x - asPlayer.x) / 52));
            my = Math.max(-1, Math.min(1, (asPointer.y - asPlayer.y) / 52));
        }
        let gx = 0, gy = 0;
        if (asMiniGravityIndex === 0) gy = 0.23;
        else if (asMiniGravityIndex === 1) gy = -0.23;
        else if (asMiniGravityIndex === 2) gx = -0.23;
        else if (asMiniGravityIndex === 3) gx = 0.23;
        else {
            gx = (200 - asPlayer.x) * 0.0016;
            gy = (260 - asPlayer.y) * 0.0016;
        }
        const miniSpeedMultiplier=(asPlayerScaleMode===.5?1.5:(asPlayerScaleMode===2?.62:1))*asSuperSpeedMult*
            (typeof window.getDrinkTeaEmergencySpeedMultiplier === "function" ? window.getDrinkTeaEmergencySpeedMultiplier() : 1)*
            (typeof window.getFoodMovementSpeedMultiplier === "function" ? window.getFoodMovementSpeedMultiplier() : 1);
        asPlayer.vx = Math.max(-4.6*miniSpeedMultiplier, Math.min(4.6*miniSpeedMultiplier, (asPlayer.vx + mx * 0.43*miniSpeedMultiplier + gx) * 0.965));
        asPlayer.vy = Math.max(-4.6*miniSpeedMultiplier, Math.min(4.6*miniSpeedMultiplier, (asPlayer.vy + my * 0.43*miniSpeedMultiplier + gy) * 0.965));
        asPlayer.x += asPlayer.vx;
        asPlayer.y += asPlayer.vy;
        const progress = Math.max(0, Math.min(1, elapsed / 15000));
        const bounds = {
            left: 34 + progress * 34,
            right: 366 - progress * 34,
            top: 91 + progress * 39,
            bottom: 466 - progress * 43
        };
        const miniMargin=asPlayerHitRadius()+1;
        if (asPlayer.x < bounds.left + miniMargin) { asPlayer.x = bounds.left + miniMargin; asPlayer.vx = Math.abs(asPlayer.vx) * 0.42; }
        if (asPlayer.x > bounds.right - miniMargin) { asPlayer.x = bounds.right - miniMargin; asPlayer.vx = -Math.abs(asPlayer.vx) * 0.42; }
        if (asPlayer.y < bounds.top + miniMargin) { asPlayer.y = bounds.top + miniMargin; asPlayer.vy = Math.abs(asPlayer.vy) * 0.42; }
        if (asPlayer.y > bounds.bottom - miniMargin) { asPlayer.y = bounds.bottom - miniMargin; asPlayer.vy = -Math.abs(asPlayer.vy) * 0.42; }
        for (let i = 0; i < asMiniSpirals.length; i++) {
            const spiral = asMiniSpirals[i];
            if (spiral.collected) continue;
            spiral.phase += 0.045;
            if (asPlayerTouchesCircle(spiral.x,spiral.y,11,1)) {
                asCollectMiniSphere(i, now);
                if (asState !== "mini") return;
            }
        }

        if (asMiniSealActive) {
            const sealDistance = Math.hypot(asPlayer.x - asMiniSealX, asPlayer.y - asMiniSealY);
            // Require a deliberate approach so the final collectible cannot instantly
            // complete the newly spawned center seal from the same position.
            if (!asMiniSealArmed && sealDistance > asMiniSealRadius + asPlayer.size + 20) {
                asMiniSealArmed = true;
                asText(asMiniSealX, asMiniSealY - 30, "ПЕЧАТЬ ЖДЁТ ТЕБЯ", "#d9b8ff", 55);
            } else if (asMiniSealArmed && sealDistance <= asMiniSealRadius + asPlayer.size + 3) {
                asFinishBrokenReality(true, now);
                return;
            }
        }

        if (elapsed >= asMiniDeadline) asFinishBrokenReality(false, now);
    }
    function asDrawBrokenReality(c, now) {
        const elapsed = Math.max(0, now - asMiniIntroUntil);
        const progress = Math.max(0, Math.min(1, elapsed / 15000));
        const left = 34 + progress * 34;
        const right = 366 - progress * 34;
        const top = 91 + progress * 39;
        const bottom = 466 - progress * 43;
        const reduceGraphics = !!(asFrameReduceGraphics);
        c.save();
        c.translate((Math.random() - 0.5) * asShake * 2.2, (Math.random() - 0.5) * asShake * 2.2);
        c.fillStyle = "rgba(2,0,12,.97)";
        c.fillRect(0, 0, 400, 500);
        if (reduceGraphics) {
            c.fillStyle = "#10091f"; c.fillRect(0, 0, 400, 500);
            c.fillStyle = "rgba(82,35,145,.22)";
            c.beginPath(); c.ellipse(200, 260, 210, 245, 0, 0, Math.PI * 2); c.fill();
        } else {
            const glow = c.createRadialGradient(200, 260, 5, 200, 260, 265);
            glow.addColorStop(0, "rgba(82,35,145,.58)");
            glow.addColorStop(0.6, "rgba(28,12,55,.62)");
            glow.addColorStop(1, "rgba(0,0,0,.98)");
            c.fillStyle = glow; c.fillRect(0, 0, 400, 500);
        }
        const riftLineCount = reduceGraphics ? 16 : 34;
        for (let i = 0; i < riftLineCount; i++) {
            const a = i * Math.PI * 2 / riftLineCount + now * 0.00035;
            const r = 35 + ((i * 37 + now * 0.026) % 210);
            c.globalAlpha = 0.25 + Math.abs(Math.sin(now * 0.002 + i)) * 0.35;
            c.strokeStyle = i % 2 ? "#af69ff" : "#4beaff";
            c.lineWidth = i % 5 === 0 ? 1.8 : 0.8;
            c.beginPath();
            c.moveTo(200 + Math.cos(a) * r, 260 + Math.sin(a) * r);
            c.lineTo(200 + Math.cos(a) * (r + 8), 260 + Math.sin(a) * (r + 8));
            c.stroke();
        }
        c.globalAlpha = 1;
        c.strokeStyle = "#d9a5ff";
        c.shadowColor = "#994cff";
        c.shadowBlur = asFrameNoGlow ? 0 : (reduceGraphics ? 4 : 24);
        c.lineWidth = 4;
        c.strokeRect(left, top, right - left, bottom - top);
        c.strokeStyle = "rgba(93,237,255,.75)";
        c.lineWidth = 1.2;
        c.strokeRect(left + 6, top + 6, right - left - 12, bottom - top - 12);
        c.shadowBlur = asFrameNoGlow ? 0 : (0);
        // Pocket lasers: clear warning lines first, then thick active beams with moving highlights.
        for(let i=0;i<asMiniLasers.length;i++){
            const laser=asMiniLasers[i],vertical=laser.orientation==="vertical";
            const start=vertical?top:left,end=vertical?bottom:right,coord=vertical?laser.x:laser.y;
            c.save();c.lineCap="round";c.strokeStyle=laser.color;c.shadowColor=laser.color;
            if(laser.warning>0){
                c.globalAlpha=.45+Math.abs(Math.sin(now*.025))*.38;c.shadowBlur=asFrameNoGlow ? 0 : (reduceGraphics?3:16);c.lineWidth=2.2;c.setLineDash([8,6]);
                c.beginPath();if(vertical){c.moveTo(coord,start);c.lineTo(coord,end);}else{c.moveTo(start,coord);c.lineTo(end,coord);}c.stroke();c.setLineDash([]);
                c.globalAlpha=.85;c.lineWidth=1.2;
                const tx=vertical?laser.x:asPlayer.x,ty=vertical?asPlayer.y:laser.y;
                c.beginPath();c.arc(tx,ty,14+Math.sin(now*.03)*3,0,Math.PI*2);c.stroke();
                c.beginPath();c.moveTo(tx-20,ty);c.lineTo(tx-8,ty);c.moveTo(tx+8,ty);c.lineTo(tx+20,ty);c.moveTo(tx,ty-20);c.lineTo(tx,ty-8);c.moveTo(tx,ty+8);c.lineTo(tx,ty+20);c.stroke();
            }else{
                c.globalAlpha=.27;c.shadowBlur=asFrameNoGlow ? 0 : (reduceGraphics?4:28);c.lineWidth=23;c.beginPath();if(vertical){c.moveTo(coord,start);c.lineTo(coord,end);}else{c.moveTo(start,coord);c.lineTo(end,coord);}c.stroke();
                c.globalAlpha=.92;c.shadowBlur=asFrameNoGlow ? 0 : (reduceGraphics?3:17);c.lineWidth=9;c.beginPath();if(vertical){c.moveTo(coord,start);c.lineTo(coord,end);}else{c.moveTo(start,coord);c.lineTo(end,coord);}c.stroke();
                c.globalAlpha=1;c.strokeStyle="#ffffff";c.lineWidth=1.8;c.beginPath();if(vertical){c.moveTo(coord,start);c.lineTo(coord,end);}else{c.moveTo(start,coord);c.lineTo(end,coord);}c.stroke();
                c.globalAlpha=.95;c.lineWidth=4;c.strokeStyle="#ffffff";
                const fraction=((now*.28)%100)/100;
                c.beginPath();if(vertical){const y=start+(end-start)*fraction;c.moveTo(coord-10,y);c.lineTo(coord+10,y);}else{const x=start+(end-start)*fraction;c.moveTo(x,coord-10);c.lineTo(x,coord+10);}c.stroke();
            }
            c.restore();
        }
        for (let i = 0; i < asMiniSpirals.length; i++) {
            const spiral = asMiniSpirals[i];
            if (spiral.collected) continue;
            const pulse = 1 + Math.sin(now * 0.006 + spiral.phase) * 0.13;
            c.save();
            c.translate(spiral.x, spiral.y);
            c.rotate(now * 0.0015 + spiral.phase);
            c.globalAlpha = 0.8 + Math.sin(now * 0.008 + spiral.phase) * 0.18;
            c.strokeStyle = "#9af8ff";
            c.shadowColor = "#61eaff";
            c.shadowBlur = asFrameNoGlow ? 0 : (reduceGraphics ? 3 : 17);
            c.lineWidth = 2.5;
            c.beginPath();
            c.arc(0, 0, 12 * pulse, 0, Math.PI * 1.72);
            c.stroke();
            c.strokeStyle = "#d0a2ff";
            c.beginPath();
            c.arc(0, 0, 19 * pulse, Math.PI * 0.3, Math.PI * 1.82);
            c.stroke();
            c.restore();
        }
        if (asMiniSealActive) {
            const pulse = 1 + Math.sin(now * 0.009) * 0.09;
            const spin = now * 0.0018;
            c.save();
            c.translate(asMiniSealX, asMiniSealY);
            c.globalAlpha = .86 + Math.sin(now * .006) * .1;
            c.strokeStyle = "#d6a0ff";
            c.shadowColor = "#b65cff";
            c.shadowBlur = asFrameNoGlow ? 0 : (reduceGraphics ? 4 : 24);
            c.lineWidth = 2.8;
            c.beginPath();
            c.arc(0, 0, asMiniSealRadius * 1.55 * pulse, 0, Math.PI * 2);
            c.stroke();
            c.rotate(spin);
            c.strokeStyle = "#8ff5ff";
            c.lineWidth = 2.2;
            c.beginPath();
            c.moveTo(0, -asMiniSealRadius * pulse);
            c.lineTo(asMiniSealRadius * pulse, 0);
            c.lineTo(0, asMiniSealRadius * pulse);
            c.lineTo(-asMiniSealRadius * pulse, 0);
            c.closePath();
            c.stroke();
            c.rotate(-spin * 2.1);
            c.strokeStyle = "#ffffff";
            c.lineWidth = 1.3;
            c.beginPath();
            c.arc(0, 0, asMiniSealRadius * .72, .25, Math.PI * 1.78);
            c.stroke();
            c.fillStyle = "#b86cff";
            c.beginPath();
            c.arc(0, 0, 4.2 * pulse, 0, Math.PI * 2);
            c.fill();
            c.restore();
            c.save();
            c.textAlign = "center";
            c.font = "bold 10px monospace";
            c.fillStyle = "#ecd8ff";
            c.shadowColor = "#b65cff";
            c.shadowBlur = asFrameNoGlow ? 0 : (reduceGraphics ? 2 : 10);
            c.fillText("ПЕЧАТЬ", asMiniSealX, asMiniSealY - 34);
            if (!asMiniSealArmed) {
                c.font = "bold 8px monospace";
                c.fillStyle = "#b9f5ff";
                c.fillText("ПОДОЙДИ К НЕЙ", asMiniSealX, asMiniSealY + 38);
            }
            c.restore();
        }
        for (let i = asParticles.length - 1; i >= 0; i--) {
            const p = asParticles[i];
            p.x += p.vx; p.y += p.vy;
            p.vx *= 0.96; p.vy *= 0.96; p.life--;
            c.globalAlpha = Math.max(0, p.life / p.maxLife);
            c.fillStyle = p.color;
            c.fillRect(p.x, p.y, Math.max(1, p.size * p.life / p.maxLife), Math.max(1, p.size * p.life / p.maxLife));
            if (p.life <= 0) asParticles.splice(i, 1);
        }
        c.globalAlpha = 1;
        c.save();
        c.translate(asPlayer.x, asPlayer.y);
        if (typeof window.MBGurrenGetActiveLevel === "function" && window.MBGurrenGetActiveLevel() === 1 &&
            typeof window.MBDrawGurrenForm1Model === "function" &&
            window.MBDrawGurrenForm1Model(c,0,0,12,asPlayer.size/12,0)) {
            c.restore();
        } else {
        c.scale(asPlayer.size/12,asPlayer.size/12);
        c.shadowColor = "#31dcff";
        c.shadowBlur = asFrameNoGlow ? 0 : (reduceGraphics ? 3 : 25);
        c.fillStyle = "#36dfff";
        c.beginPath();
        c.moveTo(0, 7);
        c.bezierCurveTo(-4, 4, -12, -3, -10, -9);
        c.bezierCurveTo(-8, -16, -2, -14, 0, -7);
        c.bezierCurveTo(3, -15, 11, -15, 11, -7);
        c.bezierCurveTo(11, -2, 4, 4, 0, 7);
        c.fill();
        c.strokeStyle = "#e8ffff";
        c.lineWidth = 1;
        c.stroke();
        if (typeof window.MBDrawGurrenHeadDrill === "function") window.MBDrawGurrenHeadDrill(c, 0, 0, 1);
        c.restore();
        }
        c.save();
        c.globalAlpha = 0.48 + Math.sin(now * 0.012) * 0.22;
        c.strokeStyle = "#c58aff";
        c.shadowColor = "#a54dff";
        c.shadowBlur = asFrameNoGlow ? 0 : (reduceGraphics ? 3 : 25);
        c.lineWidth = 2.3;
        c.beginPath();
        const miniVisualScale=asPlayer.size/12;
        c.ellipse(asPlayer.x, asPlayer.y, (22 + Math.sin(now * 0.009) * 4)*miniVisualScale, (17 + Math.sin(now * 0.008) * 3)*miniVisualScale, now * 0.001, 0, Math.PI * 2);
        c.stroke();
        c.restore();
        c.shadowBlur = asFrameNoGlow ? 0 : (0);
        c.globalAlpha = 1;
        c.fillStyle = "#f5eaff";
        c.textAlign = "center";
        c.font = "bold 17px monospace";
        c.fillText("СЛОМАННАЯ РЕАЛЬНОСТЬ", 200, 35);
        c.font = "bold 12px monospace";
        if (now < asMiniIntroUntil) {
            c.fillStyle = "#75eaff";
            c.fillText("ВРЕМЯ ОСТАНОВИЛОСЬ...", 200, 65);
        } else {
            const gravityLabels = ["ВНИЗ", "ВВЕРХ", "ВЛЕВО", "ВПРАВО", "К ЦЕНТРУ"];
            c.fillStyle = "#d8c4ff";
            c.fillText("ГРАВИТАЦИЯ: " + gravityLabels[asMiniGravityIndex], 200, 64);
            c.fillStyle = "#d8b8ff";
            c.fillText("ПЕЧАТЬ ПЕРЕХОДА: " + Math.min(3, asPocketDimensionClears + 1) + "/3", 200, 81);
            c.fillStyle = asMiniSealActive ? "#d9b3ff" : "#8df5ff";
            c.fillText(asMiniSealActive ? "ВСЕ КРУЖОЧКИ СОБРАНЫ · ИДИ К ЦЕНТРУ" : "СОБРАНО: " + asMiniCollected + "/15", 200, 98);
            if(asMiniLasersEnabled){c.fillStyle=asMiniLaserHits>=2?"#ff477f":"#ffb1ea";c.textAlign="right";c.font="bold 10px monospace";c.fillText("ЛАЗЕРЫ "+asMiniLaserHits+"/3",right-8,top-15);}
            c.fillStyle = "#ffffff";
            c.font = "bold 11px monospace";
            c.fillText((asMiniSealActive ? "ДО КОНЦА: " : "СОБЕРИ ВСЁ ЗА: ") + Math.max(0, ((asMiniDeadline - elapsed) / 1000)).toFixed(1) + "с", 200, 115);
        }
        c.fillStyle = "rgba(0,0,0,.72)";
        c.fillRect(42, 473, 316, 18);
        c.fillStyle = "#b9eaff";
        c.font = "10px monospace";
        c.fillText("WASD / СТРЕЛКИ / ДЖОЙСТИК — ДВИЖЕНИЕ", 200, 485);
        c.restore();
    }
    function asDrawReassemblyEffect(c, now) {
        if (now >= asReassemblyEffectUntil) return;
        const progress = 1 - Math.max(0, asReassemblyEffectUntil - now) / 1200;
        const reduceGraphics = !!(asFrameReduceGraphics);
        const shardCount = reduceGraphics ? 12 : (asFramePhoneGraphics ? 18 : (asFrameMediumGraphics ? 26 : 34));
        c.save();
        c.globalAlpha = Math.max(0, 1 - progress * 0.65);
        for (let i = 0; i < shardCount; i++) {
            const angle = i * Math.PI * 2 / shardCount + i * 0.37;
            const radius = 18 + (i % 6) * 7;
            const sx = asBoss.x + Math.cos(angle) * radius;
            const sy = asBoss.y + 43 + Math.sin(angle) * radius;
            const x = sx + (asPlayer.x - sx) * progress;
            const y = sy + (asPlayer.y - sy) * progress;
            c.fillStyle = i % 3 === 0 ? "#d8a4ff" : i % 3 === 1 ? "#5deaff" : "#ffffff";
            c.shadowColor = c.fillStyle;
            c.shadowBlur = asFrameNoGlow ? 0 : (asBossGlow(9));
            const size = 2 + (i % 4);
            c.fillRect(x, y, size, size);
        }
        c.restore();
    }
    function asRequestRenderFrame() {
        if (asUsesDirectRAF && typeof window.MBRequestAnimationFrameDirect === "function") {
            return window.MBRequestAnimationFrameDirect(asRender);
        }
        return requestAnimationFrame(asRender);
    }
    function asCancelRenderFrame(frameId) {
        if (asUsesDirectRAF && typeof window.MBCancelAnimationFrameDirect === "function") {
            window.MBCancelAnimationFrameDirect(frameId);
        } else {
            cancelAnimationFrame(frameId);
        }
    }

    function asRender(now) {
        if(!asActive) return;
        const rafNow = Number(now) || performance.now();
        let asDirectFrameElapsed = 0;
        if (asUsesDirectRAF) {
            // Run no more than one visible render per browser frame. At 90/120 Hz,
            // accumulate refresh intervals until one 60 Hz game step is due.
            // At 30/20 FPS, consume the elapsed interval in one scaled simulation step.
            if (asDirectNativeLastTimestamp === null) {
                asDirectNativeLastTimestamp = rafNow;
            } else {
                const nativeDelta = Math.max(0, rafNow - asDirectNativeLastTimestamp);
                asDirectNativeLastTimestamp = rafNow;
                asDirectNativeAccumulator = Math.min(AS_DIRECT_MAX_CATCHUP_MS, asDirectNativeAccumulator + nativeDelta);
                const targetStepMs = 1000 / 60;
                if (asDirectNativeAccumulator < targetStepMs - 0.1) {
                    asAnimFrame = asRequestRenderFrame();
                    return;
                }
                asDirectFrameElapsed = asDirectNativeAccumulator >= (1000 / 30)
                    ? asDirectNativeAccumulator
                    : targetStepMs;
                asDirectFrameElapsed = Math.min(AS_DIRECT_MAX_CATCHUP_MS, asDirectFrameElapsed);
                asDirectNativeAccumulator = Math.max(0, asDirectNativeAccumulator - asDirectFrameElapsed);
            }
        }
        // Count only frames that pass the direct renderer's internal 60 Hz simulation gate.
        if (asUsesDirectRAF && typeof window.MBRecordRenderedFrame === "function") {
            window.MBRecordRenderedFrame(rafNow);
        }
        const asPerfStartedAt = performance.now();
        const phoneGraphics = !!(window.MBIsPhoneGraphicsMode && window.MBIsPhoneGraphicsMode());
        const potatoGraphics = window.__mbBossGraphicsModeForFight === "potato";
        const asPerfFrameIntervalMs = asPerfLastRafTimestamp
            ? Math.max(0, rafNow - asPerfLastRafTimestamp) : 0;
        asPerfLastRafTimestamp = rafNow;
        // A phone can report the correct graphics mode yet still render too slowly.
        // After six consecutive slow fight frames, switch this boss to its compact VFX
        // profile for the rest of the encounter. Combat logic and hitboxes are untouched.
        if (phoneGraphics && asState === "fight" && !asPhoneAdaptiveLowGraphics) {
            if (asPerfFrameIntervalMs > 25) asPhoneSlowFrameStreak++;
            else asPhoneSlowFrameStreak = Math.max(0, asPhoneSlowFrameStreak - 1);
            if (asPhoneSlowFrameStreak >= 6) asPhoneAdaptiveLowGraphics = true;
        }
        let asPerfSuperTickFrameMs = 0;
        let asPerfSuperRenderFrameMs = 0;
        let asPerfBossModelFrameMs = 0;
        let asPerfMugannFrameMs = 0;
        let asPerfAttackFrameMs = 0;
        let asPerfParticleFrameMs = 0;
        // Full graphics retain the original visuals throughout the encounter.
        // cinematic, so selecting it cannot alter the intro animation.
        const graphicsMode = window.__mbBossGraphicsModeForFight;
        const fullGraphicsForFight = graphicsMode === "full";
        const potatoLowResolution = potatoGraphics && asState !== "mini" && asState !== "pocketTransition";
        asFrameNoGlow = potatoLowResolution;
        asSetPotatoRenderResolution(potatoLowResolution, false);
        const mediumGraphics = !!(window.MBIsMediumGraphics && window.MBIsMediumGraphics());
        const userReducedBossEffects = !fullGraphicsForFight &&
            !!(window.MBShouldReduceBossEffects && window.MBShouldReduceBossEffects());
        // Adaptive reductions apply only to the main fight. The pocket-dimension
        // sequence keeps its own renderer and visual quality unchanged.
        const reduceBossEffects = asState === "fight" &&
            (userReducedBossEffects || asPhoneAdaptiveLowGraphics || potatoGraphics);
        asFrameReduceGraphics = reduceBossEffects;
        asFrameFullGraphics = fullGraphicsForFight;
        asFramePhoneGraphics = phoneGraphics || potatoLowResolution;
        asFrameMediumGraphics = mediumGraphics;
        if (reduceBossEffects) {
            // Light mode keeps camera shake and all character models. Remove screen flashes
            // and limit only decorative particles; gameplay attacks/hazards remain untouched.
            asFlash = 0; asBossDamageFlash = 0;
            if (asParticles.length > 8) asParticles.splice(0, asParticles.length - 8);
        } else if (phoneGraphics && asParticles.length > 42) {
            asParticles.splice(0, asParticles.length - 42);
        } else if (mediumGraphics && asParticles.length > 75) {
            asParticles.splice(0, asParticles.length - 75);
        }

        if (!asClockReady || asLastRafTimestamp === null) {
            asClockReady = true; asGameClock = rafNow; asLastRafTimestamp = rafNow;
        }
        const elapsed = asUsesDirectRAF ? asDirectFrameElapsed : Math.max(0, rafNow - asLastRafTimestamp);
        asLastRafTimestamp = rafNow;
        const pucciWorldScale = window.MBPucciIsMadeInHeavenActive && window.MBPucciIsMadeInHeavenActive()
            ? window.MBPucciGetWorldTimeMultiplier() : 1;
        const asWorldSlowActive = rafNow < asSlowUntilReal;
        var takabaWorldStopped = typeof _superState !== "undefined" && _superState.takabaTimeStop === true;
        const johnnyTuskAimSlow = typeof window.MBJohnnyTuskAimSlowActive === "function" &&
            window.MBJohnnyTuskAimSlowActive();
        const asWorldTimeScale = takabaWorldStopped ? 0 : ((asWorldSlowActive || johnnyTuskAimSlow) ? .5 : 1) * pucciWorldScale;
        const asDirectFrameStep = asUsesDirectRAF
            ? Math.max(.25, Math.min(AS_DIRECT_MAX_CATCHUP_FRAMES, elapsed / (1000 / 60)))
            : 1;
        asTimeScale = asWorldTimeScale * asDirectFrameStep;
        if (asAimMode && !asWorldSlowActive) {
            asAimMode = false;
            asUpdateControls();
        }
        if (asPreviousTimeScale < pucciWorldScale * .95 && !asWorldSlowActive) asFrame = Math.round(asFrame);
        asPreviousTimeScale = asWorldTimeScale;
        asGameClock += elapsed * asWorldTimeScale;
        now = asGameClock;
        // asPlatformIsVisible is queried by drawing, movement and companion AI.
        // Resolve the attack-dependent safe platform only once per rendered frame.
        asFrameSafePlatformIndex = asSafePlatformIndex();
        const c=asCtx(); if(!c){asAnimFrame=asRequestRenderFrame();return;}
        const asPreviousFrame = asFrame;
        asFrame += asTimeScale;
        if (asState === "fight") { asShiftArena(now); asUpdateArenaWarp(now); }
        asArenaWidth += (asTargetWidth-asArenaWidth)*.055*asTimeScale;
        asArenaHeight += (asTargetHeight-asArenaHeight)*.055*asTimeScale;
        if (asState === "fight") asUpdateCloneHunt(now);
        asBoss.rotation+=.009*asTimeScale; asBoss.pulse+=.04*asTimeScale;
        if(asBoss.flash>0)asBoss.flash-=asTimeScale;
        if(asBossDamageFlash>0)asBossDamageFlash-=asTimeScale;
        if(asShake>0.2)asShake*=Math.pow(.86,asTimeScale);else asShake=0;
        if(!reduceBossEffects && asFlash>0)asFlash-=asTimeScale;
        if(asPocketGateRedFlash>0)asPocketGateRedFlash=Math.max(0,asPocketGateRedFlash-asTimeScale);
        c.save();c.setTransform(asCanvasRenderScale,0,0,asCanvasRenderScale,0,0);c.clearRect(0,0,400,500);
        c.fillStyle="#03030d";c.fillRect(0,0,400,500);
        // Keep the ambient field alive, but scale its cost to the active device profile.
        const outerStarCount = (reduceBossEffects || phoneGraphics) ? 0 : (mediumGraphics ? 30 : 55);
        if (outerStarCount > 0) {
            for(let i=0;i<outerStarCount;i++){
                const x=(i*79+Math.sin(now/1800+i)*18)%400;
                const y=(i*137+now*(.018+(i%3)*.008))%500;
                c.globalAlpha=.25+Math.abs(Math.sin(now/650+i))*.6;c.fillStyle=i%4===0?"#bb80ff":"#66dfff";
                c.fillRect(x,y,1+(i%3),1+(i%3));
            }
            c.globalAlpha=1;
        }
        if (asState === "pocketTransition") {
            asDrawPocketTransition(c, now);
            if (typeof window.MBDrawGoldExperience === "function") window.MBDrawGoldExperience(c);
            c.restore();
            asAnimFrame = asRequestRenderFrame();
            return;
        }
        if(asState==="cinematic"){
            asRenderCinematic(c,now);
            if (typeof window.MBDrawGoldExperience === "function") window.MBDrawGoldExperience(c);
            c.restore();
            asAnimFrame=asRequestRenderFrame();
            return;
        }
        if (asState === "mini") {
            asDrawBrokenReality(c, now);
            if (typeof window.MBDrawGoldExperience === "function") window.MBDrawGoldExperience(c);
            c.restore();
            asUpdateBrokenReality(now);
            asAnimFrame = asRequestRenderFrame();
            return;
        }
        const b=asBounds();c.save();c.translate((Math.random()-.5)*asShake,(Math.random()-.5)*asShake);
        const arenaLeft=(400-asArenaWidth)/2;
        c.fillStyle="rgba(0,0,0,.76)";c.fillRect(0,50,arenaLeft,450);c.fillRect(arenaLeft+asArenaWidth,50,400-(arenaLeft+asArenaWidth),450);
        const boxY=55+(445-asArenaHeight)/2;c.fillRect(arenaLeft,50,asArenaWidth,boxY-50);c.fillRect(arenaLeft,boxY+asArenaHeight,asArenaWidth,500-(boxY+asArenaHeight));
        asDrawArenaAtmosphere(c,now,arenaLeft,boxY,asArenaWidth,asArenaHeight);
        c.strokeStyle="#8ceaff";c.lineWidth=2.5;c.shadowColor="#4bbcff";c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(17));
        if (typeof window.MBJohnnyTuskEscapeStrokeBorder === "function") window.MBJohnnyTuskEscapeStrokeBorder(c,"antispiral",arenaLeft,boxY,asArenaWidth,asArenaHeight);
        else c.strokeRect(arenaLeft,boxY,asArenaWidth,asArenaHeight);
        c.shadowColor="#b36cff";c.strokeStyle="rgba(187,127,255,.58)";c.lineWidth=1;
        if (typeof window.MBJohnnyTuskEscapeStrokeBorder === "function") window.MBJohnnyTuskEscapeStrokeBorder(c,"antispiral",arenaLeft+5,boxY+5,Math.max(0,asArenaWidth-10),Math.max(0,asArenaHeight-10));
        else c.strokeRect(arenaLeft+5,boxY+5,Math.max(0,asArenaWidth-10),Math.max(0,asArenaHeight-10));
        c.shadowBlur=asFrameNoGlow ? 0 : (0);
        // Small corner brackets make this feel like a framed boss arena, not a bare canvas.
        c.strokeStyle="rgba(202,239,255,.9)";c.lineWidth=2;
        [[arenaLeft+2,boxY+2,1,1],[arenaLeft+asArenaWidth-2,boxY+2,-1,1],[arenaLeft+2,boxY+asArenaHeight-2,1,-1],[arenaLeft+asArenaWidth-2,boxY+asArenaHeight-2,-1,-1]].forEach(function(p){
            c.beginPath();c.moveTo(p[0],p[1]+p[3]*13);c.lineTo(p[0],p[1]);c.lineTo(p[0]+p[2]*13,p[1]);c.stroke();
        });
        // HUD remains upright; only models and platforms reorient.
        // HUD and phase title.
        c.fillStyle="rgba(0,0,0,.78)";c.fillRect(9,8,382,32);
        c.fillStyle="#bdefff";c.font="bold 11px monospace";c.textAlign="left";c.fillText("АНТИСПИРАЛЬЩИК  •  ФАЗА "+asPhase,15,20);
        c.fillStyle="#221a3e";c.fillRect(15,26,370,7);c.fillStyle=asBossDamageFlash?"#ffffff":"#a45cff";c.fillRect(15,26,370*Math.max(0,asBossHp/asBossMaxHp),7);
        var horseMounted=typeof window.MBJohnnyHorseIsMounted==="function"&&window.MBJohnnyHorseIsMounted();
        var asPlayerHudW=horseMounted?178:370;
        c.fillStyle="rgba(0,0,0,.8)";c.fillRect(9,43,horseMounted?184:382,18);c.fillStyle="#101c46";c.fillRect(15,49,asPlayerHudW,5);c.fillStyle="#35c9ff";c.fillRect(15,49,asPlayerHudW*Math.max(0,asPlayerHp/asPlayerMaxHp),5);
        c.fillStyle="#ffffff";c.font=horseMounted?"bold 8px monospace":"bold 9px monospace";c.fillText("HP "+Math.ceil(asPlayerHp)+"/"+asPlayerMaxHp,17,46);
        if(horseMounted&&typeof window.MBDrawJohnnyHorseHud==="function")window.MBDrawJohnnyHorseHud(c,205,43,180,18,6);
        c.fillStyle="#9df2ff";c.font="bold 10px monospace";c.textAlign="center";
        c.fillText("ГРАВИТАЦИЯ: "+asGravityLabels[asGravityDirection]+"  ·  "+Math.max(0,Math.ceil((asGravityNextShiftAt-now)/1000))+"с",200,73);
        if(now<asGravityTransitionUntil){
            const arrow=["↓","←","↑","→"][asGravityDirection];
            c.save();c.globalAlpha=.96;c.fillStyle="rgba(5,2,18,.94)";c.fillRect(42,101,316,62);
            c.strokeStyle="#ff70eb";c.lineWidth=2;c.shadowColor="#d64cff";c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(17));c.strokeRect(42,101,316,62);
            c.fillStyle="#ffb5f5";c.font="bold 25px monospace";c.textAlign="left";c.fillText(arrow,58,139);
            c.fillStyle="#ffffff";c.font="bold 13px monospace";c.textAlign="left";c.fillText("ГРАВИТАЦИЯ: "+asGravityLabels[asGravityDirection],102,125);
            c.fillStyle="#85eaff";c.font="bold 10px monospace";c.fillText("ТЯЖЕСТЬ ДЕЙСТВУЕТ В ЭТОМ НАПРАВЛЕНИИ",102,145);c.restore();
        }
        {
            c.fillStyle=asBossExposed>0?"#92ffff":"#d8ceff";c.textAlign="center";c.font="bold 10px monospace";
            c.fillText(asBossExposed>0?"ЯДРО ОТКРЫТО! "+Math.ceil(asBossExposed/60)+"с":patterns[asPattern],200,88);
            c.save();
            asDrawPlatforms(c,now);
            asDrawSeals(c,now);
            const bossModelStartedAt = performance.now();
            asDrawBoss(c,now);
            asPerfBossModelFrameMs = Math.max(0, performance.now() - bossModelStartedAt);
            const mugannStartedAt = performance.now();
            asDrawMuganns(c,now);
            asPerfMugannFrameMs = Math.max(0, performance.now() - mugannStartedAt);
            if (true) asDrawReassemblyEffect(c,now);
            // The pull is visual as well as physical.
            c.save();c.globalAlpha=.12+.05*Math.sin(now/180);c.strokeStyle="#50cfff";c.lineWidth=1;
            for(let i=0;i<5;i++){c.beginPath();c.arc(asBoss.x,asBoss.y,asBoss.size+18+i*19,0,Math.PI*2);c.stroke();}c.restore();
            if (typeof window.MBIsZenoEraseActive === "function" &&
                window.MBIsZenoEraseActive("antispiral")) asAttacks.length = 0;
            const attackLayerStartedAt = performance.now();
            for(let i=asAttacks.length-1;i>=0;i--){
                const a=asAttacks[i];
                const previousAttackX = Number(a.x) || 0;
                const previousAttackY = Number(a.y) || 0;
                if (a && a.kind === "fateTrace") a._mbGECurrentFrame = asFrame;
                if (!a.dioStandHitOnce && typeof window.dioAttackTouchesStand === "function" &&
                    typeof window.isStandUserStandActive === "function" && window.isStandUserStandActive()) {
                    var asStandCtx=typeof getBossContext==="function"?getBossContext():null;
                    if(asStandCtx && window.dioAttackTouchesStand(asStandCtx,a)) {
                        a.dioStandHitOnce=true;
                        a._mbGEStandHitFrame=asFrame;
                        asDamagePlayer(a.damage||12,"УДАР ПО GOLD EXPERIENCE",a,"combat",true);
                    }
                }
                if(a.kind==="fateTrace"){
                    const path=a.path||[];
                    if(a.phase==="record"){
                        path.push({x:asPlayer.x,y:asPlayer.y});
                        a.timer-=asTimeScale;
                        c.save();
                        if(path.length>1){
                            c.globalAlpha=.34;c.strokeStyle="#a76dff";c.lineWidth=2;
                            c.shadowColor="#8b5dff";c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(9));c.beginPath();
                            c.moveTo(path[0].x,path[0].y);
                            for(let p=1;p<path.length;p++)c.lineTo(path[p].x,path[p].y);
                            c.stroke();
                            c.globalAlpha=.76;c.fillStyle="#66eaff";c.shadowColor="#57dfff";c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(12));
                            const tail=path[path.length-1];c.beginPath();c.arc(tail.x,tail.y,3.5,0,Math.PI*2);c.fill();
                        }
                        c.restore();
                        c.save();c.fillStyle="rgba(3,5,18,.88)";c.fillRect(56,98,288,22);
                        c.strokeStyle="#7eeaff";c.lineWidth=1;c.strokeRect(56,98,288,22);
                        c.fillStyle="#aaf6ff";c.font="bold 10px monospace";c.textAlign="center";
                        c.fillText("ЗАПИСЬ СУДЬБЫ · "+Math.max(0,(a.timer/60)).toFixed(1)+"с",200,112);c.restore();
                        if(a.timer<=0&&path.length>2){
                            a.phase="rewind";a.rewindDuration=108;a.timer=a.rewindDuration;
                            a.hotUntil=Object.create(null);a.lastHitAt=0;a.lastHotIndex=-1;
                            asText(200,132,"ОТМЕНА РЕАЛЬНОСТИ!","#da9bff",64);
                            asSound(180,"sawtooth",.3,.1);asShake=Math.max(asShake,5);
                        }
                    }else if(a.phase==="rewind"){
                        a.timer-=asTimeScale;
                        const progress=Math.max(0,Math.min(1,1-a.timer/a.rewindDuration));
                        const index=Math.max(0,Math.min(path.length-1,Math.floor(progress*(path.length-1))));
                        const segment=Math.max(0,Math.min(path.length-2,index));
                        if(path.length>1){
                            a.hotUntil[segment]=asFrame+38;
                            if(segment<path.length-2)a.hotUntil[segment+1]=asFrame+30;
                        }
                        c.save();
                        c.globalAlpha=.20;c.strokeStyle="#a46bff";c.lineWidth=2;c.beginPath();
                        c.moveTo(path[0].x,path[0].y);for(let p=1;p<path.length;p++)c.lineTo(path[p].x,path[p].y);c.stroke();
                        c.lineCap="round";c.lineJoin="round";c.shadowColor="#ba62ff";c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(17));
                        for(let seg=0;seg<path.length-1;seg++){
                            if((a.hotUntil[seg]||0)<=asFrame)continue;
                            const p1=path[seg],p2=path[seg+1];
                            c.globalAlpha=.32;c.strokeStyle="#d34cff";c.lineWidth=13;
                            c.beginPath();c.moveTo(p1.x,p1.y);c.lineTo(p2.x,p2.y);c.stroke();
                            c.globalAlpha=.95;c.strokeStyle="#f5b7ff";c.lineWidth=2.4;
                            c.beginPath();c.moveTo(p1.x,p1.y);c.lineTo(p2.x,p2.y);c.stroke();
                            if(asPlayerTouchesSegment(p1.x,p1.y,p2.x,p2.y,7)&&asFrame>=(a.lastHitAt||0)){
                                asDamagePlayer(a.damage||12,"СЛЕД ОТМЕНЁННОЙ СУДЬБЫ",a);
                                a.lastHitAt=asFrame+35;
                            }
                        }
                        const ghost=path[index]||path[0];
                        c.globalAlpha=.95;c.shadowColor="#63edff";c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(25));c.fillStyle="#73f3ff";
                        c.beginPath();c.moveTo(ghost.x,ghost.y+8);
                        c.bezierCurveTo(ghost.x-15,ghost.y-1,ghost.x-12,ghost.y-13,ghost.x-5,ghost.y-13);
                        c.bezierCurveTo(ghost.x-1,ghost.y-13,ghost.x,ghost.y-9,ghost.x,ghost.y-7);
                        c.bezierCurveTo(ghost.x+5,ghost.y-17,ghost.x+15,ghost.y-10,ghost.x+12,ghost.y-3);
                        c.bezierCurveTo(ghost.x+10,ghost.y+2,ghost.x+4,ghost.y+6,ghost.x,ghost.y+8);c.fill();
                        c.strokeStyle="#ffffff";c.lineWidth=1.5;c.stroke();c.restore();
                        c.save();c.fillStyle="rgba(3,5,18,.88)";c.fillRect(54,98,292,22);
                        c.strokeStyle="#d68aff";c.strokeRect(54,98,292,22);
                        c.fillStyle="#f0d5ff";c.font="bold 10px monospace";c.textAlign="center";
                        c.fillText("ПОВТОР ТВОЕГО ПУТИ · УЙДИ СО СЛЕДА",200,112);c.restore();
                        if(a.timer<=0){
                            a.phase="node";a.timer=180;
                            a.node={x:path[path.length-1].x,y:path[path.length-1].y};
                            a.safePoint=path[Math.max(0,Math.min(path.length-1,Math.floor(path.length*.46)))]||path[0];
                            a.hotUntil=Object.create(null);
                            asText(200,132,"УЗЕЛ ПАРАДОКСА — ДОБЕРИСЬ ДО НЕГО!","#7ff6ff",100);
                            asSound(720,"sine",.25,.09);asFlash=Math.max(asFlash,5);asFlashColor="#62eaff";
                        }
                    }else if(a.phase==="node"){
                        a.timer-=asTimeScale;
                        c.save();
                        c.globalAlpha=.18;c.strokeStyle="#ad6cff";c.lineWidth=2;c.setLineDash([4,7]);c.beginPath();
                        c.moveTo(path[0].x,path[0].y);for(let p=1;p<path.length;p++)c.lineTo(path[p].x,path[p].y);c.stroke();c.setLineDash([]);
                        const node=a.node||path[0],pulse=1+Math.sin(asFrame*.24)*.18;
                        c.globalAlpha=.9;c.shadowColor="#5fefff";c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(30));c.strokeStyle="#d7fcff";c.lineWidth=2.2;
                        c.beginPath();c.arc(node.x,node.y,12*pulse,0,Math.PI*2);c.stroke();
                        c.globalAlpha=.34;c.fillStyle="#4be7ff";c.beginPath();c.arc(node.x,node.y,10*pulse,0,Math.PI*2);c.fill();
                        c.globalAlpha=1;c.strokeStyle="#ffffff";c.lineWidth=2;
                        c.beginPath();c.moveTo(node.x-18,node.y);c.lineTo(node.x-5,node.y);c.moveTo(node.x+5,node.y);c.lineTo(node.x+18,node.y);
                        c.moveTo(node.x,node.y-18);c.lineTo(node.x,node.y-5);c.moveTo(node.x,node.y+5);c.lineTo(node.x,node.y+18);c.stroke();c.restore();
                        c.save();c.fillStyle="rgba(3,5,18,.9)";c.fillRect(48,98,304,22);
                        c.strokeStyle="#67edff";c.strokeRect(48,98,304,22);
                        c.fillStyle="#c5fbff";c.font="bold 10px monospace";c.textAlign="center";
                        c.fillText("УЗЕЛ ПАРАДОКСА · "+Math.max(0,Math.ceil(a.timer/60))+"с",200,112);c.restore();
                        if(asPlayerTouchesCircle(node.x,node.y,15,1)){
                            const safe=a.safePoint||path[Math.floor(path.length*.46)]||{x:200,y:asFloor()};
                            const limits=asBounds();
                            asPlayer.x=Math.max(limits.left,Math.min(limits.right,safe.x));
                            asPlayer.y=Math.max(limits.top,Math.min(limits.bottom,safe.y));
                            asPlayer.vx=0;asPlayer.vy=0;asPlayer.grounded=false;asPlayer.platformIndex=null;
                            asPlayer.invuln=Math.max(asPlayer.invuln||0,90);
                            asText(200,109,"ПАРАДОКСАЛЬНЫЙ КОНТРУДАР!","#86ffff",88);
                            asText(200,130,"ТЕЛЕПОРТ · НЕУЯЗВИМОСТЬ 1,5 СЕКУНДЫ","#b8faff",86);
                            const counterDamage=Math.max(1,Math.floor(asBossDamageScaleHp*.05));
                            asBossHit(counterDamage,"ПАРАДОКСАЛЬНЫЙ КОНТРУДАР");
                            asReassemblyEffectUntil=now+900;asBossDamageFlash=Math.max(asBossDamageFlash,24);
                            asFlash=Math.max(asFlash,13);asFlashColor="#53eaff";asShake=Math.max(asShake,12);
                            for(let q=0;q<30;q++){
                                const ang=Math.PI*2*q/30,sp=1.5+Math.random()*4;
                                if (true) asParticles.push({x:safe.x,y:safe.y,vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp,life:30,maxLife:30,color:q%2?"#64edff":"#c17aff",size:2+Math.random()*3});
                            }
                            asSound(760,"triangle",.48,.14);
                            asAttacks.splice(i,1);
                            continue;
                        }
                        if(a.timer<=0){
                            asText(200,120,"УЗЕЛ ИСЧЕЗ — ПАРАДОКС УПУЩЕН","#ad8bff",52);
                            asAttacks.splice(i,1);
                        }
                    }
                    continue;
                }
                if(a.kind==="bigbang"){
                    const bounds=asBounds();
                    const cx=asBoss.x,cy=asBoss.y+38;
                    const beamPoints=function(angle){
                        const dx=Math.cos(angle),dy=Math.sin(angle);
                        let distance=Infinity;
                        if(dx>0)distance=Math.min(distance,(bounds.right-cx)/dx);
                        else if(dx<0)distance=Math.min(distance,(bounds.left-cx)/dx);
                        if(dy>0)distance=Math.min(distance,(bounds.bottom-cy)/dy);
                        else if(dy<0)distance=Math.min(distance,(bounds.top-cy)/dy);
                        if(!Number.isFinite(distance)||distance<0)distance=360;
                        distance=Math.max(60,distance);
                        return {x1:cx,y1:cy,x2:cx+dx*distance,y2:cy+dy*distance};
                    };
                    if(a.phase==="charge"){
                        a.timer-=asTimeScale;
                        const t=Math.max(0,Math.min(1,1-a.timer/168));
                        const gatherRaw=Math.max(0,Math.min(1,(t-.16)/.78));
                        const gather=gatherRaw*gatherRaw*(3-2*gatherRaw);
                        const edgeRoom=Math.max(42,Math.min(148,Math.min(cx-bounds.left,bounds.right-cx)+28));
                        const separation=edgeRoom*(1-gather*.91);
                        const leftX=cx-separation;
                        const rightX=cx+separation;
                        const leftY=cy-43+Math.sin(asFrame*.065)*9;
                        const rightY=cy-43+Math.sin(asFrame*.065+Math.PI)*9;
                        const sphereRadius=(31+Math.sin(asFrame*.075)*3)*(1-gather*.1);
                        c.save();
                        c.globalCompositeOperation="lighter";

                        // Two visibly different universes approach from opposite sides of the arena.
                        asDrawUniverseSphere(c,leftX,leftY,sphereRadius,now,0,1-gather*.12);
                        asDrawUniverseSphere(c,rightX,rightY,sphereRadius,now,1,1-gather*.12);

                        // Their separate streams bend inward and braid into one central point.
                        for(let sideIndex=0;sideIndex<2;sideIndex++){
                            const side=sideIndex===0?-1:1;
                            const sx=sideIndex===0?leftX:rightX;
                            const sy=sideIndex===0?leftY:rightY;
                            const streamColor=sideIndex===0?"#ff9b72":"#77eaff";
                            const streamStrandCount = 3;
                            for(let strand=0;strand<streamStrandCount;strand++){
                                const offset=(strand-1)*9;
                                c.globalAlpha=.3+gather*.42;
                                c.strokeStyle=streamColor;
                                c.lineWidth=strand===1?2.5:1.2;
                                c.beginPath();
                                c.moveTo(sx,sy+offset);
                                c.bezierCurveTo(
                                    cx+side*separation*.62,cy-66+offset+Math.sin(asFrame*.07+strand)*10,
                                    cx+side*separation*.2,cy+35+offset,
                                    cx+side*(4+strand*1.5),cy
                                );
                                c.stroke();
                            }
                        }

                        // The merged core becomes a tiny white singularity surrounded by both colors.
                        const coreRadius=6+t*7+gather*17;
                        c.globalAlpha=.72+gather*.28;
                        if (reduceBossEffects || phoneGraphics) {
                            c.fillStyle = "#7d55b8";
                            c.beginPath(); c.arc(cx,cy,coreRadius*2.25,0,Math.PI*2); c.fill();
                            c.globalAlpha = .9;
                            c.fillStyle = "#fff4d8";
                            c.beginPath(); c.arc(cx,cy,coreRadius*.42,0,Math.PI*2); c.fill();
                        } else {
                            const halo=c.createRadialGradient(cx,cy,1,cx,cy,coreRadius*2.25);
                            halo.addColorStop(0,"#ffffff");
                            halo.addColorStop(.18,"#fff4d8");
                            halo.addColorStop(.42,"#d4a0ff");
                            halo.addColorStop(.68,"rgba(63,216,255,.62)");
                            halo.addColorStop(1,"rgba(57,42,170,0)");
                            c.fillStyle=halo;
                            c.beginPath();c.arc(cx,cy,coreRadius*2.25,0,Math.PI*2);c.fill();
                        }

                        c.save();
                        c.translate(cx,cy);
                        c.rotate(asFrame*.08);
                        c.strokeStyle="#fff6e8";c.lineWidth=1.5;c.globalAlpha=.8;
                        const convergenceRingCount = 4;
                        for(let ring=0;ring<convergenceRingCount;ring++){
                            c.beginPath();
                            c.ellipse(0,0,coreRadius*(1.15+ring*.38),coreRadius*(.28+ring*.1),ring*.34,0,Math.PI*1.88);
                            c.stroke();
                        }
                        c.restore();

                        // A final convergence pulse marks the instant the two universes become one.
                        if(gather>.84){
                            const pulse=(gather-.84)/.16;
                            c.globalAlpha=.18+pulse*.45;
                            c.strokeStyle="#ffffff";c.lineWidth=1.5+pulse*2;
                            c.beginPath();c.arc(cx,cy,coreRadius*(1.8+pulse*1.8),0,Math.PI*2);c.stroke();
                            const convergenceRayCount = 12;
                            for(let ray=0;ray<convergenceRayCount;ray++){
                                const angle=ray*Math.PI/6+asFrame*.025;
                                const length=coreRadius*(1.7+pulse*2.2);
                                c.globalAlpha=.15+pulse*.34;
                                c.beginPath();
                                c.moveTo(cx+Math.cos(angle)*coreRadius*.75,cy+Math.sin(angle)*coreRadius*.75);
                                c.lineTo(cx+Math.cos(angle)*length,cy+Math.sin(angle)*length);
                                c.stroke();
                            }
                        }
                        c.restore();
                        if(a.timer<=0){
                            a.phase="aim";a.timer=42;a.angle=Math.atan2(asPlayer.y-cy,asPlayer.x-cx);a.locked=false;
                            asText(200,110,"ДВЕ ВСЕЛЕННЫЕ СЛИТЫ — INFINITY BIG BANG STORM!","#a7f7ff",104);
                            asFlash=Math.max(asFlash,6);asFlashColor="#d8c6ff";
                            asShake=Math.max(asShake,12);
                            asSound(130,"sawtooth",.52,.14);
                        }
                    }else if(a.phase==="aim"){
                        a.timer-=asTimeScale;
                        // Первую часть прицеливания луч следует за игроком. Последние 20 кадров направление зафиксировано.
                        if(a.timer>20||!a.locked){
                            a.angle=Math.atan2(asPlayer.y-cy,asPlayer.x-cx);
                            if(a.timer<=20&&!a.locked){
                                a.locked=true;
                                asText(200,132,"ЛУЧ ЗАФИКСИРОВАН — УХОДИ С ЛИНИИ!","#ffffff",56);
                                asSound(520,"triangle",.3,.08);
                            }
                        }
                        const line=beamPoints(a.angle||0);
                        a.x1=line.x1;a.y1=line.y1;a.x2=line.x2;a.y2=line.y2;
                        a.width=66;a.state="warning";
                        c.save();c.lineCap="round";
                        c.globalAlpha=a.locked?.34:.2;c.strokeStyle="#a66bff";c.lineWidth=66;
                        c.setLineDash(a.locked?[15,8]:[8,10]);
                        c.beginPath();c.moveTo(line.x1,line.y1);c.lineTo(line.x2,line.y2);c.stroke();
                        c.globalAlpha=a.locked?.9:.6;c.strokeStyle="#e9e0ff";c.lineWidth=3;
                        c.beginPath();c.moveTo(line.x1,line.y1);c.lineTo(line.x2,line.y2);c.stroke();
                        c.setLineDash([]);
                        c.globalAlpha=.95;c.fillStyle="#ffffff";c.font="bold 10px monospace";c.textAlign="center";
                        c.fillText(a.locked?"НАВЕДЕНИЕ ЗАФИКСИРОВАНО":"ЛАЗЕР НАВОДИТСЯ",200,Math.max(62,cy-24));
                        c.restore();
                        if(a.timer<=0){
                            a.phase="blast";a.life=20;a.hit=false;
                            asText(200,110,"INFINITY BIG BANG STORM!","#ffffff",60);
                            asFlash=Math.max(asFlash,5);asFlashColor="#d8c6ff";asShake=Math.max(asShake,10);
                            asSound(58,"sawtooth",.62,.16);
                        }
                    }else{
                        a.life-=asTimeScale;
                        const line=beamPoints(a.angle||0);
                        const beamWidth=62;
                        a.x1=line.x1;a.y1=line.y1;a.x2=line.x2;a.y2=line.y2;
                        a.width=beamWidth;a.state="active";
                        c.save();c.lineCap="round";
                        c.globalAlpha=.26;c.strokeStyle="#a15cff";c.lineWidth=beamWidth+28;
                        c.beginPath();c.moveTo(line.x1,line.y1);c.lineTo(line.x2,line.y2);c.stroke();
                        c.globalAlpha=.68;c.strokeStyle="#bf92ff";c.lineWidth=beamWidth;
                        c.beginPath();c.moveTo(line.x1,line.y1);c.lineTo(line.x2,line.y2);c.stroke();
                        c.globalAlpha=.98;c.strokeStyle="#ffffff";c.lineWidth=15;
                        c.beginPath();c.moveTo(line.x1,line.y1);c.lineTo(line.x2,line.y2);c.stroke();
                        c.globalAlpha=1;c.strokeStyle="#ffffff";c.lineWidth=2;
                        c.beginPath();c.moveTo(line.x1,line.y1);c.lineTo(line.x2,line.y2);c.stroke();

                        // Two colored universe-streams remain braided inside the final shot.
                        const dx=line.x2-line.x1,dy=line.y2-line.y1;
                        const length=Math.max(1,Math.hypot(dx,dy));
                        const nx=-dy/length,ny=dx/length;
                        for(let stream=0;stream<2;stream++){
                            c.globalAlpha=.82;
                            c.strokeStyle=stream===0?"#ffb17e":"#74eaff";
                            c.lineWidth=2.4;
                            c.beginPath();
                            for(let step=0;step<=44;step++){
                                const p=step/44;
                                const wave=Math.sin(p* Math.PI*13-asFrame*.24+stream*Math.PI)*Math.sin(p*Math.PI)*13;
                                const px=line.x1+dx*p+nx*wave;
                                const py=line.y1+dy*p+ny*wave;
                                if(step===0)c.moveTo(px,py);else c.lineTo(px,py);
                            }
                            c.stroke();
                        }
                        c.restore();

                        // Урон только при фактическом пересечении широкой линии. Никакого урона по всей арене.
                        if(!a.hit){
                            if(asPlayerTouchesSegment(line.x1,line.y1,line.x2,line.y2,beamWidth/2,.72)){
                                asDamagePlayer(a.damage,"INFINITY BIG BANG STORM",a);
                                a.hit=true;
                            }
                        }
                        if(a.life<=0){
                            asBossExposed=220;
                            asUltimateActive=false;
                            asText(asBoss.x,asBoss.y+87,"ЯДРО ОТКРЫТО — ЗАРЯДИ БУР!","#8effff",86);
                            asAttacks.splice(i,1);
                        }
                    }
                    continue;
                }
                if(a.kind==="sweep"){
                    if(a.warning>0){
                        a.warning-=asTimeScale;
                        c.save();c.globalAlpha=.35+Math.abs(Math.sin(asFrame*.3))*.38;c.strokeStyle=a.color;c.shadowColor=a.color;c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(15));c.lineWidth=2;
                        c.setLineDash([9,6]);c.beginPath();c.moveTo(b.left,a.y);c.lineTo(b.right,a.y);c.stroke();c.setLineDash([]);
                        c.fillStyle="#ffffff";c.font="bold 10px monospace";c.textAlign="center";c.fillText("УДАР РУКОЙ — ПРЫГАЙ!",200,a.y-7);c.restore();
                    }else{
                        a.life-=asTimeScale;
                        c.save();c.globalAlpha=.28;c.strokeStyle=a.color;c.shadowColor=a.color;c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(25));c.lineWidth=30;c.beginPath();c.moveTo(b.left,a.y);c.lineTo(b.right,a.y);c.stroke();
                        c.globalAlpha=.95;c.lineWidth=8;c.beginPath();c.moveTo(b.left,a.y);c.lineTo(b.right,a.y);c.stroke();
                        c.globalAlpha=1;c.strokeStyle="#ffffff";c.lineWidth=1.5;c.beginPath();c.moveTo(b.left,a.y);c.lineTo(b.right,a.y);c.stroke();c.restore();
                        if(!a.hit && asPlayerTouchesSegment(b.left,a.y,b.right,a.y,20)){asDamagePlayer(a.damage,"УДАР ГРАНДЗЕБОМОЙ",a);a.hit=true;}
                        if(a.life<=0)asAttacks.splice(i,1);
                    }
                    continue;
                }
                if(a.kind==="gravityTell"){
                    if(a.timer>0){
                        a.timer-=asTimeScale;
                        const wb=asBounds(), side=asGravityDirection, cx=(wb.left+wb.right)/2, cy=(wb.top+wb.bottom)/2;
                        const lineX=side===1?wb.left+9:wb.right-9;
                        const lineY=side===2?wb.top+9:wb.bottom-9;
                        c.save();c.globalAlpha=.64+Math.abs(Math.sin(asFrame*.42))*.34;
                        c.strokeStyle=a.color;c.shadowColor=a.color;c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(25));c.lineWidth=3;
                        c.setLineDash([10,6]);c.beginPath();
                        if(side%2===0){c.moveTo(wb.left+5,lineY);c.lineTo(wb.right-5,lineY);}
                        else{c.moveTo(lineX,wb.top+5);c.lineTo(lineX,wb.bottom-5);}
                        c.stroke();c.setLineDash([]);
                        for(let k=-2;k<=2;k++){
                            c.beginPath();
                            if(side===0){const x=cx+k*48;c.moveTo(x-8,wb.bottom-24);c.lineTo(x,wb.bottom-11);c.lineTo(x+8,wb.bottom-24);}
                            else if(side===1){const y=cy+k*62;c.moveTo(wb.left+25,y-8);c.lineTo(wb.left+11,y);c.lineTo(wb.left+25,y+8);}
                            else if(side===2){const x=cx+k*48;c.moveTo(x-8,wb.top+24);c.lineTo(x,wb.top+11);c.lineTo(x+8,wb.top+24);}
                            else {const y=cy+k*62;c.moveTo(wb.right-25,y-8);c.lineTo(wb.right-11,y);c.lineTo(wb.right-25,y+8);}
                            c.stroke();
                        }
                        c.fillStyle="#ffffff";c.font="bold 11px monospace";c.textAlign="center";
                        const textY=side===2?wb.top+39:side===0?wb.bottom-36:cy-14;
                        c.fillText("ВНИМАНИЕ: УДАР СО СТОРОНЫ "+asGravityLabels[side]+"!",200,textY);
                        c.fillStyle=a.color;c.font="bold 10px monospace";
                        c.fillText("АТАКА ЧЕРЕЗ "+Math.max(1,Math.ceil(a.timer/60))+"...",200,textY+16);
                        c.restore();continue;
                    }
                    const wb=asBounds(), count=4;
                    for(let gi=0;gi<count;gi++){
                        const t=gi/(count-1);
                        let x,y,vx,vy;
                        if(asGravityDirection===0){x=wb.left+22+(wb.right-wb.left-44)*t;y=wb.bottom-13;vx=(gi-(count-1)/2)*1.05;vy=-3.5-Math.random()*.7;}
                        else if(asGravityDirection===1){x=wb.left+13;y=wb.top+22+(wb.bottom-wb.top-44)*t;vx=3.5+Math.random()*.7;vy=(gi-(count-1)/2)*1.05;}
                        else if(asGravityDirection===2){x=wb.left+22+(wb.right-wb.left-44)*t;y=wb.top+13;vx=(gi-(count-1)/2)*1.05;vy=3.5+Math.random()*.7;}
                        else{x=wb.right-13;y=wb.top+22+(wb.bottom-wb.top-44)*t;vx=-3.5-Math.random()*.7;vy=(gi-(count-1)/2)*1.05;}
                        asAddAttack(x,y,vx,vy,11,gi%2?"#ff60d9":"#6deaff",a.damage,"orb");
                    }
                    asShake=Math.max(asShake,9);asSound(105,"sawtooth",.24,.1);asAttacks.splice(i,1);continue;
                }
                if(a.kind==="fall" && typeof a.warning==="number" && a.warning>0){
                    a.warning-=asTimeScale;
                    const wb=asBounds();
                    c.save();c.globalAlpha=.42+Math.abs(Math.sin(asFrame*.42))*.48;
                    c.strokeStyle="#ff68d9";c.shadowColor="#ff46c8";c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(16));c.lineWidth=2;
                    c.setLineDash([6,6]);c.beginPath();c.moveTo(a.x,wb.top+7);c.lineTo(a.x,wb.bottom-7);c.stroke();c.setLineDash([]);
                    c.fillStyle="#ffffff";c.font="bold 9px monospace";c.textAlign="center";
                    c.fillText("ОПАСНОСТЬ",a.x,wb.top+21);
                    c.fillStyle="#ff9de9";c.fillText("УДАР ЧЕРЕЗ "+Math.max(1,Math.ceil(a.warning/60))+"...",a.x,wb.top+33);
                    c.restore();continue;
                }
                if(a.kind==="mark"){
                    if(!a.burst){
                        a.timer=Math.max(0,a.timer-asTimeScale);
                        const pulse=1+Math.sin(asFrame*.22)*.12;
                        c.save();c.globalAlpha=.45+Math.abs(Math.sin(asFrame*.17))*.35;c.translate(a.x,a.y);
                        c.strokeStyle=a.color;c.shadowColor=a.color;c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(14));c.lineWidth=1.8;
                        c.beginPath();c.arc(0,0,a.radius*pulse,0,Math.PI*2);c.stroke();
                        c.beginPath();c.arc(0,0,a.radius*.62,0,Math.PI*2);c.stroke();
                        c.beginPath();c.moveTo(-a.radius-7,0);c.lineTo(-a.radius*.48,0);c.moveTo(a.radius*.48,0);c.lineTo(a.radius+7,0);
                        c.moveTo(0,-a.radius-7);c.lineTo(0,-a.radius*.48);c.moveTo(0,a.radius*.48);c.lineTo(0,a.radius+7);c.stroke();
                        c.fillStyle="#fff1fb";c.font="bold 10px monospace";c.textAlign="center";c.fillText(String(Math.max(1,Math.ceil(a.timer/60))),0,4);
                        c.restore();
                        if(a.timer<=0){
                            a.burst=true;a.life=18;asShake=Math.max(asShake,5);
                            asSound(95,"sawtooth",.2,.07);
                            for(let p=0;p<12;p++){const ang=p*Math.PI/6;if (true) asParticles.push({x:a.x,y:a.y,vx:Math.cos(ang)*3.2,vy:Math.sin(ang)*3.2,life:20,maxLife:20,color:a.color,size:2+Math.random()*2});}
                        }
                    }
                    if(a.burst){
                        const t=1-a.life/18;const radius=a.radius*(.6+t*.8);
                        c.save();c.globalAlpha=Math.max(.08,a.life/18);c.strokeStyle=a.color;c.fillStyle=a.color;c.shadowColor=a.color;c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(20));c.lineWidth=3;
                        c.beginPath();c.arc(a.x,a.y,radius,0,Math.PI*2);c.stroke();
                        c.globalAlpha=Math.max(.04,a.life/18)*.28;c.beginPath();c.arc(a.x,a.y,radius*.72,0,Math.PI*2);c.fill();c.restore();
                        if(!a.hit&&asPlayerTouchesCircle(a.x,a.y,a.radius,1)){asDamagePlayer(a.damage,"КОЛЛАПС ВЕРОЯТНОСТИ",a);a.hit=true;}
                        a.life-=asTimeScale;if(a.life<=0)asAttacks.splice(i,1);
                    }
                    continue;
                }
                if(a.kind==="well"){
                    if(!a.burst){
                        if((a.warning||0)>0){
                            a.warning-=asTimeScale;
                            const charge=1-a.warning/(a.warningMax||78);
                            const pulse=1+Math.sin(asFrame*.32)*.12;
                            c.save();c.translate(a.x,a.y);
                            c.globalAlpha=.5+Math.abs(Math.sin(asFrame*.24))*.42;
                            c.strokeStyle=a.color;c.shadowColor=a.color;c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(24));c.lineWidth=2.2;
                            const chargedWellRingCount = 4;
                            for(let ring=0;ring<chargedWellRingCount;ring++){
                                const radius=(a.radius*.48+ring*13+charge*17)*pulse;
                                c.beginPath();c.ellipse(0,0,radius,radius*.56,asFrame*.025*(ring%2?1:-1),0,Math.PI*2);c.stroke();
                            }
                            c.setLineDash([5,5]);c.beginPath();c.arc(0,0,a.pullRadius*(.22+charge*.12),0,Math.PI*2);c.stroke();c.setLineDash([]);
                            c.fillStyle="#05030c";c.beginPath();c.arc(0,0,8+charge*9,0,Math.PI*2);c.fill();
                            for(let p=0;p<10;p++){
                                const ang=p*Math.PI*2/10+asFrame*.04;
                                const rr=a.radius*.72+Math.sin(asFrame*.13+p)*5;
                                c.fillStyle=p%2?a.color:"#ffffff";c.beginPath();c.arc(Math.cos(ang)*rr,Math.sin(ang)*rr*.55,1.5+charge,0,Math.PI*2);c.fill();
                            }
                            c.restore();
                            const warningBounds=asBounds();
                            c.save();c.fillStyle="rgba(4,2,16,.88)";c.fillRect(62,warningBounds.top+12,276,34);
                            c.strokeStyle=a.color;c.lineWidth=1.5;c.shadowColor=a.color;c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(12));c.strokeRect(62,warningBounds.top+12,276,34);
                            c.fillStyle="#ffffff";c.font="bold 11px monospace";c.textAlign="center";
                            c.fillText("⚠ ЧЁРНАЯ ДЫРА ЗАРЯЖАЕТСЯ",200,warningBounds.top+26);
                            c.fillStyle=a.color;c.font="bold 10px monospace";
                            c.fillText("ДО ВКЛЮЧЕНИЯ: "+Math.max(1,Math.ceil(a.warning/60))+"...",200,warningBounds.top+39);c.restore();
                            if(a.warning<=0){
                                asShake=Math.max(asShake,13);asFlash=Math.max(asFlash,9);asFlashColor=a.color;asSound(55,"sawtooth",.48,.16);
                                for(let q=0;q<34;q++){const ang=Math.PI*2*q/34,sp=1.5+Math.random()*5;if (true) asParticles.push({x:a.x,y:a.y,vx:Math.cos(ang)*sp,vy:Math.sin(ang)*sp,life:28+Math.floor(Math.random()*22),maxLife:50,color:q%3===0?"#ffffff":a.color,size:2+Math.random()*3});}
                                if(typeof window.antiSpiralAddShockwave==="function")window.antiSpiralAddShockwave(a.x,a.y,a.color,4,30,3);
                            }
                            continue;
                        }
                        a.timer=Math.max(0,a.timer-asTimeScale);
                        const pulse=1+Math.sin(asFrame*.16)*.1;
                        c.save();c.translate(a.x,a.y);
                        if (reduceBossEffects || phoneGraphics) {
                            c.globalAlpha = .55;
                            c.fillStyle = "#05030b";
                            c.beginPath(); c.arc(0, 0, a.pullRadius * .56, 0, Math.PI * 2); c.fill();
                            c.globalAlpha = .88;
                            c.fillStyle = a.color;
                            c.beginPath(); c.arc(0, 0, a.radius * 1.4, 0, Math.PI * 2); c.fill();
                        } else {
                            const distortion=c.createRadialGradient(0,0,2,0,0,a.pullRadius*.56);
                            distortion.addColorStop(0,"rgba(0,0,0,.98)");distortion.addColorStop(.32,"rgba(4,2,18,.8)");distortion.addColorStop(.68,a.color+"22");distortion.addColorStop(1,"rgba(0,0,0,0)");
                            c.globalAlpha=.7;c.fillStyle=distortion;c.beginPath();c.arc(0,0,a.pullRadius*.56,0,Math.PI*2);c.fill();
                            c.globalAlpha=.92;c.shadowColor=a.color;c.shadowBlur=asFrameNoGlow ? 0 : (32);
                            const glow=c.createRadialGradient(0,0,2,0,0,a.radius*1.4);
                            glow.addColorStop(0,"rgba(5,4,20,.96)");glow.addColorStop(.42,a.color);glow.addColorStop(1,"rgba(5,4,20,0)");
                            c.fillStyle=glow;c.beginPath();c.arc(0,0,a.radius*1.4,0,Math.PI*2);c.fill();
                        }
                        c.strokeStyle=a.color;c.lineWidth=1.5;
                        const singularityRingCount = reduceBossEffects ? 2 : (phoneGraphics ? 4 : (mediumGraphics ? 5 : 7));
                        for(let ring=0;ring<singularityRingCount;ring++){c.globalAlpha=.24+ring*.075;c.lineWidth=ring<2?2.4:1.3;c.beginPath();c.ellipse(0,0,a.radius*pulse+ring*10,a.radius*.38+ring*5,asFrame*.012*(ring%2?1:-1),0,Math.PI*2);c.stroke();}
                        c.globalAlpha=.95;c.strokeStyle="#e9e1ff";c.lineWidth=2.4;c.beginPath();c.arc(0,0,12+Math.sin(asFrame*.2)*4,0,Math.PI*2);c.stroke();
                        c.fillStyle="#000000";c.beginPath();c.arc(0,0,a.radius*.38,0,Math.PI*2);c.fill();
                        c.strokeStyle="#ffffff";c.globalAlpha=.7;c.lineWidth=1;c.beginPath();c.arc(0,0,a.radius*.38+3,0,Math.PI*2);c.stroke();
                        if (!reduceBossEffects && !phoneGraphics) for(let p=0;p<18;p++){const ang=asFrame*.035+p*Math.PI*2/18,rr=a.radius*.55+Math.sin(asFrame*.08+p)*8;c.globalAlpha=.55+Math.abs(Math.sin(asFrame*.1+p))*.4;c.fillStyle=p%3===0?"#ffffff":a.color;c.beginPath();c.arc(Math.cos(ang)*rr,Math.sin(ang)*rr*.48,1.4+(p%3)*.45,0,Math.PI*2);c.fill();}
                        c.restore();
                        if(a.timer<=0){
                            a.burst=true;a.life=28;asShake=Math.max(asShake,8);
                            asSound(70,"sawtooth",.35,.11);
                            const count=asPhase>=3?16:12;
                            for(let p=0;p<count;p++){const ang=p*Math.PI*2/count;asAddAttack(a.x,a.y,Math.cos(ang)*(3.1+asPhase*.25),Math.sin(ang)*(3.1+asPhase*.25),10,p%2?a.color:"#7feaff",a.damage,"orb");}
                        }
                    }else{
                        const t=1-a.life/28;
                        c.save();c.globalAlpha=Math.max(0,a.life/28);c.strokeStyle=a.color;c.shadowColor=a.color;c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(18));c.lineWidth=2;
                        c.beginPath();c.arc(a.x,a.y,12+t*a.radius,0,Math.PI*2);c.stroke();
                        c.restore();a.life-=asTimeScale;if(a.life<=0)asAttacks.splice(i,1);
                    }
                    continue;
                }
                if(a.kind==="zoneLaser"){
                    const bounds=asBounds();
                    const height=Math.min(a.height||96,bounds.bottom-bounds.top-12);
                    const travel=a.sweepDistance||96;
                    const startTop=a.zone==="upper"?bounds.top+5:bounds.bottom-height-5;
                    if(a.warning>0){
                        a.warning-=asTimeScale;
                        const warnPulse=.32+Math.abs(Math.sin(asFrame*.28))*.32;
                        c.save();
                        c.fillStyle=a.color;c.globalAlpha=.075+warnPulse*.08;c.fillRect(bounds.left,startTop,bounds.right-bounds.left,height);
                        c.strokeStyle=a.color;c.shadowColor=a.color;c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(18));c.lineWidth=2;c.setLineDash([10,6]);
                        c.globalAlpha=.6+warnPulse*.35;c.strokeRect(bounds.left,startTop,bounds.right-bounds.left,height);c.setLineDash([]);
                        // Preview the zone's destination so the safe platforms are readable early.
                        const endTop=a.zone==="upper"?Math.min(bounds.bottom-height,startTop+travel):Math.max(bounds.top,startTop-travel);
                        c.globalAlpha=.24;c.strokeStyle="#ffffff";c.lineWidth=1.2;c.strokeRect(bounds.left,endTop,bounds.right-bounds.left,height);
                        c.fillStyle="#ffffff";c.font="bold 10px monospace";c.textAlign="center";
                        c.globalAlpha=.95;
                        c.fillText(a.zone==="lower"?"НИЖНИЙ СЕКТОР: ПРЫГАЙ НА ПЛАТФОРМЫ":"ВЕРХНИЙ СЕКТОР ЗАКРЫВАЕТСЯ",200,Math.max(bounds.top+15,Math.min(bounds.bottom-6,startTop+height*.5)));
                        c.restore();
                        if(a.warning<=0&&!a.activated){
                            a.activated=true;asShake=Math.max(asShake,10);asFlash=Math.max(asFlash,5);asFlashColor=a.color;
                            asSound(a.zone==="lower"?72:96,"sawtooth",.32,.12);
                            // The full-width wall ignites from both edges with a shower of sparks.
                            for(let spark=0;spark<28;spark++){
                                const x=bounds.left+(bounds.right-bounds.left)*spark/27;
                                [startTop,startTop+height].forEach(function(y,edge){
                                    if (true) asParticles.push({x:x,y:y,vx:(Math.random()-.5)*2.8,vy:(edge===0?-1:1)*(1+Math.random()*3),life:15,maxLife:15,color:spark%3===0?"#ffffff":a.color,size:1.5+Math.random()*3});
                                });
                            }
                        }
                    }else{
                        a.life-=asTimeScale;
                        const progress=Math.max(0,Math.min(1,1-a.life/(a.maxLife||42)));
                        const zoneTop=a.zone==="upper"
                            ?Math.min(bounds.bottom-height-2,startTop+travel*progress)
                            :Math.max(bounds.top+2,startTop-travel*progress);
                        c.save();
                        if (reduceBossEffects || phoneGraphics) {
                            c.fillStyle = a.color;
                            c.globalAlpha = .42;
                            c.fillRect(bounds.left, zoneTop, bounds.right - bounds.left, height);
                        } else {
                            const grad=c.createLinearGradient(0,zoneTop,0,zoneTop+height);
                            grad.addColorStop(0,"rgba(0,0,0,0)");grad.addColorStop(.18,a.color+"55");grad.addColorStop(.5,a.color+"99");grad.addColorStop(.82,a.color+"55");grad.addColorStop(1,"rgba(0,0,0,0)");
                            c.fillStyle=grad;c.shadowColor=a.color;c.shadowBlur=asFrameNoGlow ? 0 : (28);c.fillRect(bounds.left,zoneTop,bounds.right-bounds.left,height);
                        }
                        c.globalAlpha=.48;c.fillStyle=a.color;c.fillRect(bounds.left,zoneTop+height*.12,bounds.right-bounds.left,height*.76);
                        // Multiple moving filaments make it read as an enormous energized wall, not a thin line.
                        c.globalAlpha=.8;c.lineWidth=2;c.strokeStyle="#ffffff";c.shadowColor=a.color;c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(18));
                        const wallStripeCount = reduceBossEffects ? 2 : (phoneGraphics ? 4 : (mediumGraphics ? 5 : 7));
                        for(let stripe=0;stripe<wallStripeCount;stripe++){
                            const sy=zoneTop+((asFrame*4+stripe*29)%(Math.max(1,height)));
                            c.globalAlpha=.3+(stripe%3)*.18;c.beginPath();c.moveTo(bounds.left,sy);c.lineTo(bounds.right,sy+Math.sin(asFrame*.12+stripe)*2);c.stroke();
                        }
                        c.globalAlpha=.95;c.strokeStyle=a.color;c.lineWidth=3;
                        c.beginPath();c.moveTo(bounds.left,zoneTop);c.lineTo(bounds.right,zoneTop);c.moveTo(bounds.left,zoneTop+height);c.lineTo(bounds.right,zoneTop+height);c.stroke();
                        c.globalAlpha=.9;c.strokeStyle="#ffffff";c.lineWidth=1.4;
                        c.beginPath();c.moveTo(bounds.left,zoneTop+2);c.lineTo(bounds.right,zoneTop+2);c.moveTo(bounds.left,zoneTop+height-2);c.lineTo(bounds.right,zoneTop+height-2);c.stroke();
                        if(Math.floor(asFrame / 4) > Math.floor(asPreviousFrame / 4)){
                            for(let p=0;p<5;p++){
                                const x=bounds.left+Math.random()*(bounds.right-bounds.left);
                                if (true) asParticles.push({x:x,y:zoneTop+(p%2?height:0),vx:(Math.random()-.5)*2.2,vy:(Math.random()-.5)*2.2,life:10,maxLife:10,color:p%2?"#ffffff":a.color,size:1.5+Math.random()*2.5});
                            }
                        }
                        c.restore();
                        const overlaps=asPlayerTouchesRect(bounds.left,zoneTop,bounds.right-bounds.left,height,1);
                        if(overlaps&&!a.hit){asDamagePlayer(a.damage,a.zone==="lower"?"ВОСХОДЯЩИЙ СУПЕРЛАЗЕР":"ПАДАЮЩАЯ СТЕНА СВЕТА",a);a.hit=true;}
                        if(a.life<=0)asAttacks.splice(i,1);
                    }
                    continue;
                }
                if(a.kind==="laser" || a.kind==="barrierLaser"){
                    const barrier=a.kind==="barrierLaser";
                    const beamWidth=barrier?(a.thickness||38):23;
                    const bounds=asBounds();
                    const vertical=a.orientation==="vertical";
                    const lineStart=vertical?bounds.top+5:bounds.left;
                    const lineEnd=vertical?bounds.bottom-2:bounds.right;
                    const lineCoord=vertical?a.x:a.y;
                    if(a.warning>0){
                        a.warning-=asTimeScale;
                        c.save();c.globalAlpha=(barrier ? .45 : .35)+Math.abs(Math.sin(asFrame*.25))*.25;c.strokeStyle=a.color;c.shadowColor=a.color;c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(barrier?22:11));c.lineWidth=barrier?4:2;
                        c.setLineDash([7,6]);c.beginPath();
                        if(vertical){c.moveTo(lineCoord,lineStart);c.lineTo(lineCoord,lineEnd);}
                        else{c.moveTo(lineStart,lineCoord);c.lineTo(lineEnd,lineCoord);}
                        c.stroke();c.setLineDash([]);
                        c.globalAlpha=.85;c.fillStyle="#ffffff";c.font="bold 10px monospace";c.textAlign="center";
                        c.fillText(barrier?"БАРЬЕР — НЕ ПРИБЛИЖАЙСЯ":"!",vertical?lineCoord:(bounds.left+bounds.right)/2,vertical?lineStart+10:lineCoord-7);c.restore();
                    }else{
                        a.life-=asTimeScale;
                        c.save();
                        
                            c.strokeStyle=a.color;c.shadowColor=a.color;c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(barrier?34:20));c.lineCap="round";
                            c.globalAlpha=barrier ? .3 : .27;c.lineWidth=beamWidth;c.beginPath();if(vertical){c.moveTo(lineCoord,lineStart);c.lineTo(lineCoord,lineEnd);}else{c.moveTo(lineStart,lineCoord);c.lineTo(lineEnd,lineCoord);}c.stroke();
                            c.globalAlpha=.95;c.lineWidth=barrier?Math.max(8,beamWidth*.3):8;c.beginPath();if(vertical){c.moveTo(lineCoord,lineStart);c.lineTo(lineCoord,lineEnd);}else{c.moveTo(lineStart,lineCoord);c.lineTo(lineEnd,lineCoord);}c.stroke();
                            c.globalAlpha=1;c.strokeStyle="#ffffff";c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(barrier?16:10));c.lineWidth=barrier?2.8:1.8;c.beginPath();if(vertical){c.moveTo(lineCoord,lineStart);c.lineTo(lineCoord,lineEnd);}else{c.moveTo(lineStart,lineCoord);c.lineTo(lineEnd,lineCoord);}c.stroke();
                            c.strokeStyle="#ffffff";c.shadowColor=a.color;c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(24));c.lineWidth=barrier?5:3;
                            for(let pulse=0;pulse<3;pulse++){
                                const fraction=((asFrame*3.5+pulse*53)%100)/100;
                                c.globalAlpha=.25+.6*Math.abs(Math.sin(asFrame*.17+pulse));
                                c.beginPath();
                                if(vertical){const py=lineStart+(lineEnd-lineStart)*fraction;c.moveTo(lineCoord-12,py);c.lineTo(lineCoord+12,py);}
                                else{const px=lineStart+(lineEnd-lineStart)*fraction;c.moveTo(px,lineCoord-12);c.lineTo(px,lineCoord+12);}
                                c.stroke();
                            }
                        
                        c.restore();
                        const hit=vertical
                            ?asPlayerTouchesRect(lineCoord-beamWidth/2,lineStart,beamWidth,lineEnd-lineStart)
                            :asPlayerTouchesRect(lineStart,lineCoord-beamWidth/2,lineEnd-lineStart,beamWidth);
                        if(hit&&!a.hit){asDamagePlayer(a.damage,barrier?"ЛАЗЕРНЫЙ БАРЬЕР":"РАЗРЕЗ РЕАЛЬНОСТИ",a);a.hit=true;}
                        if(a.life<=0)asAttacks.splice(i,1);
                    }
                    continue;
                }
                if(a.homing){
                    const dx=asPlayer.x-a.x,dy=asPlayer.y-a.y,dist=Math.max(1,Math.hypot(dx,dy));
                    const speed=Math.min(a.maxSpeed||3.6,Math.hypot(a.vx,a.vy)+.025);
                    const targetX=dx/dist*speed,targetY=dy/dist*speed,turn=a.turnRate||.045;
                    a.vx+=(targetX-a.vx)*turn*asTimeScale;a.vy+=(targetY-a.vy)*turn*asTimeScale;
                }else{
                    if(typeof a.spd==="number")a.vx=a.spd;
                    if(typeof a.spdY==="number")a.vy=a.spdY;
                }
                a.x+=a.vx*asTimeScale;a.y+=a.vy*asTimeScale;a.life-=asTimeScale;a.phase+=.1*asTimeScale;
                if (asPlayer.invuln <= 0 && typeof window.MBImAuraTryDestroyAttack === "function" &&
                    window.MBImAuraTryDestroyAttack(a, a.x, a.y, asPlayer.x, asPlayer.y)) {
                    if (true) asParticles.push({x:a.x,y:a.y,vx:0,vy:0,life:16,maxLife:16,color:"#c77dff",size:5});
                    asAttacks.splice(i,1);
                    continue;
                }
                
                    c.save();c.globalAlpha=a.homing?.72:.48;c.strokeStyle=a.color;c.shadowColor=a.color;c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(a.homing?22:14));c.lineWidth=a.homing?4:2.5;
                    c.beginPath();c.moveTo(a.x-a.vx*(a.homing?7:4),a.y-a.vy*(a.homing?7:4));c.lineTo(a.x+a.vx*1.5,a.y+a.vy*1.5);c.stroke();c.restore();
                    if(Math.floor(asFrame / 3) > Math.floor(asPreviousFrame / 3) && (a.homing||a.kind==="fall"||a.kind==="spiral")){
                        if (true) asParticles.push({x:a.x,y:a.y,vx:-a.vx*.18+(Math.random()-.5)*.7,vy:-a.vy*.18+(Math.random()-.5)*.7,life:12,maxLife:12,color:a.color,size:a.homing?2.8:1.8});
                    }
                    c.save();c.translate(a.x,a.y);c.rotate(a.phase);c.shadowColor=a.color;c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(a.homing?26:17));c.fillStyle=a.color;
                    if(a.kind==="ground"){
                    c.globalAlpha=.88;c.fillRect(-a.size,-a.size*.42,a.size*2,a.size*.84);
                    c.strokeStyle="#e1fbff";c.lineWidth=1;c.strokeRect(-a.size,-a.size*.42,a.size*2,a.size*.84);
                    c.beginPath();c.moveTo(-a.size*.72,0);c.lineTo(a.size*.72,0);c.stroke();
                }else if(a.kind==="fall"){
                    c.strokeStyle=a.color;c.globalAlpha=.68;c.lineWidth=3;c.beginPath();c.moveTo(0,-a.size*.5);c.lineTo(-a.vx*5,-a.vy*7);c.stroke();
                    c.globalAlpha=1;c.beginPath();c.arc(0,0,a.size*(1+Math.sin(a.phase)*.08),0,Math.PI*2);c.fill();
                    c.strokeStyle="#f1fdff";c.lineWidth=1;c.stroke();
                }else if(a.kind==="spiral"){
                    c.beginPath();c.moveTo(0,-a.size);c.lineTo(a.size*.56,0);c.lineTo(0,a.size);c.lineTo(-a.size*.56,0);c.closePath();c.fill();
                    c.strokeStyle="#effcff";c.lineWidth=1;c.stroke();
                    c.beginPath();c.arc(0,0,a.size*.35,0,Math.PI*2);c.stroke();
                }else{
                    c.beginPath();c.arc(0,0,a.size*(1+Math.sin(a.phase)*.08),0,Math.PI*2);c.fill();c.strokeStyle="#f1fdff";c.lineWidth=1;c.stroke();
                }
                    if(a.kind==="orb"||a.homing){
                        c.globalAlpha=.74;c.strokeStyle="#ffffff";c.lineWidth=1.1;c.shadowColor=a.color;c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(18));
                        c.beginPath();c.arc(0,0,a.size*1.42+Math.sin(a.phase*1.7)*1.4,a.phase*.7,a.phase*.7+Math.PI*1.55);c.stroke();
                    }
                    c.restore();
                
                if(asPlayerTouchesCircle(a.x,a.y,a.size,.75) ||
                    asPlayerTouchesSegment(previousAttackX, previousAttackY, a.x, a.y, Math.max(2, Number(a.size) || 5) * .75)){
                    if(typeof window.MBUsoppBounceAttack==="function"&&
                        window.MBUsoppBounceAttack(a,a.x,a.y,asPlayer.x,asPlayer.y,
                            Math.max(5,Number(asPlayer.size)||8),Math.max(2,Number(a.size)||5))) continue;
                    asDamagePlayer(a.damage,"СИНГУЛЯРНОСТЬ",a);asAttacks.splice(i,1);continue;
                }
                if(a.life<=0||a.x<-80||a.x>480||a.y<-80||a.y>580)asAttacks.splice(i,1);
            }
            asPerfAttackFrameMs = Math.max(0, performance.now() - attackLayerStartedAt);
            const particleLayerStartedAt = performance.now();
            for(let i=asParticles.length-1;i>=0;i--){
                const p=asParticles[i];p.x+=p.vx*asTimeScale;p.y+=p.vy*asTimeScale;p.vx*=Math.pow(.97,asTimeScale);p.vy*=Math.pow(.97,asTimeScale);p.life-=asTimeScale;
                c.globalAlpha=Math.max(0,p.life/p.maxLife);c.fillStyle=p.color;c.beginPath();c.arc(p.x,p.y,Math.max(.1,p.size*p.life/p.maxLife),0,Math.PI*2);c.fill();
                if(p.life<=0)asParticles.splice(i,1);
            }
            asDrawDrillShots(c,now);
            c.globalAlpha=1;asDrawHeart(c);
            asDrawChargeAura(c,now);
            asPerfParticleFrameMs = Math.max(0, performance.now() - particleLayerStartedAt);
            c.globalAlpha=1;
            c.restore();
        }
        // Floating text, effects, and existing character super visuals.
        for(let i=asTexts.length-1;i>=0;i--){const t=asTexts[i];t.y+=t.vy*asTimeScale;t.life-=asTimeScale;c.globalAlpha=Math.max(0,t.life/t.maxLife);c.fillStyle=t.color;c.shadowColor=t.color;c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(8));c.textAlign="center";c.font="bold 12px monospace";c.fillText(t.text,t.x,t.y);if(t.life<=0)asTexts.splice(i,1);}
        c.globalAlpha=1;c.restore();
        asDrawPocketGateWarning(c, now);
        if(!reduceBossEffects && asFlash>0){c.save();c.globalAlpha=asFlash/35;c.fillStyle=asFlashColor;c.fillRect(0,0,400,500);c.restore();}
        if(asPocketGateRedFlash>0){
            c.save();
            c.globalAlpha=Math.min(.48, (asPocketGateRedFlash / 24) * .48);
            c.fillStyle="#ff123e";
            c.fillRect(0,0,400,500);
            c.restore();
        }
        if(asState==="fight"){
            if(typeof tickSupers==="function") {
                const superTickStartedAt = performance.now();
                try{tickSupers(Math.min(0.25, Math.max(0, elapsed / 1000)));}catch(e){}
                asPerfSuperTickFrameMs = Math.max(0, performance.now() - superTickStartedAt);
            }
            if(typeof renderSuperVisuals==="function") {
                const superRenderStartedAt = performance.now();
                const previousPhoneSuperScope = window.__mbPhoneSuperVfxScope;
                if (phoneGraphics) window.__mbPhoneSuperVfxScope = true;
                c.save();
                try { renderSuperVisuals(c); }
                catch(e) {}
                finally {
                    c.restore();
                    if (previousPhoneSuperScope === undefined) delete window.__mbPhoneSuperVfxScope;
                    else window.__mbPhoneSuperVfxScope = previousPhoneSuperScope;
                }
                asPerfSuperRenderFrameMs = Math.max(0, performance.now() - superRenderStartedAt);
            }
            if(typeof window.drawJoystick==="function"){try{window.drawJoystick();}catch(e){}}
        }
        if (asAimMode) {
            c.save(); c.setTransform(asCanvasRenderScale,0,0,asCanvasRenderScale,0,0);
            const ax = Math.max(0, Math.min(400, asAimCursor.x));
            const ay = Math.max(45, Math.min(500, asAimCursor.y));
            c.globalAlpha = .9; c.strokeStyle = "#76f4ff"; c.lineWidth = 1.6;
            c.shadowColor = "#53edff"; c.shadowBlur=asFrameNoGlow ? 0 : (asBossGlow(14));
            c.setLineDash([5,5]); c.beginPath(); c.moveTo(asPlayer.x, asPlayer.y-5); c.lineTo(ax,ay); c.stroke(); c.setLineDash([]);
            c.beginPath(); c.arc(ax,ay,10+Math.sin(asFrame*.22)*1.5,0,Math.PI*2); c.stroke();
            c.beginPath(); c.moveTo(ax-17,ay); c.lineTo(ax-5,ay); c.moveTo(ax+5,ay); c.lineTo(ax+17,ay);
            c.moveTo(ax,ay-17); c.lineTo(ax,ay-5); c.moveTo(ax,ay+5); c.lineTo(ax,ay+17); c.stroke();
            c.fillStyle = "rgba(1,8,20,.9)"; c.fillRect(92,78,216,19);
            c.strokeStyle = "#76f4ff"; c.strokeRect(92,78,216,19);
            c.fillStyle = "#c4fbff"; c.font = "bold 10px monospace"; c.textAlign = "center";
            c.fillText("ВРЕМЯ ×0,5 · КАСАНИЕ ДЛЯ ВЫСТРЕЛА",200,91);
            c.restore();
        }
        // Physics / input are stepped here, after rendering so the click hitbox stays aligned.
        if(asState==="fight"){
            asUpdatePlayerSize(now);
            if(asGravityNextShiftAt && now>=asGravityNextShiftAt)asShiftGravity(now);
            const left=asKeys.a||asKeys.arrowleft,right=asKeys.d||asKeys.arrowright;
            const up=asKeys.w||asKeys.arrowup,down=asKeys.s||asKeys.arrowdown;
            let mx=(right?1:0)-(left?1:0),my=(down?1:0)-(up?1:0);
            const joy=window._joystick;
            if(joy&&joy.enabled&&joy.active&&(joy.enabled||joy.mobileDpadActive)){mx=Number(joy.vectorX)||0;my=Number(joy.vectorY)||0;}
            else if(asPointer.down&&!asPointerChargeMode){mx=Math.max(-1,Math.min(1,(asPointer.x-asPlayer.x)/52));my=Math.max(-1,Math.min(1,(asPointer.y-asPlayer.y)/52));}
            const gravity=[{x:0,y:1},{x:-1,y:0},{x:0,y:-1},{x:1,y:0}][asGravityDirection];
            let pullX=0,pullY=0;
            for(let wi=0;wi<asAttacks.length;wi++){
                const w=asAttacks[wi];if(!w||w.kind!=="well"||w.burst||w.timer<=0||(w.warning||0)>0)continue;
                const dx=w.x-asPlayer.x,dy=w.y-asPlayer.y,dist=Math.max(1,Math.hypot(dx,dy));
                if(dist<w.pullRadius){const f=1-dist/w.pullRadius;const pull=(.95+f*1.35);pullX+=dx/dist*pull*f;pullY+=dy/dist*pull*f;}
            }
            const jumpDot=mx*(-gravity.x)+my*(-gravity.y);
            const joyJump=!!(joy&&joy.enabled&&joy.active&&((Number(joy.vectorX)||0)*(-gravity.x)+(Number(joy.vectorY)||0)*(-gravity.y)>.62));
            if(asPlayer.grounded&&(asKeys[" "]||jumpDot>.58||joyJump)){
                    const jumpMultiplier=(asPlayerScaleMode===.5?.65:(asPlayerScaleMode===2?1.3:1))*asSuperSpeedMult;
                asPlayer.vx=-gravity.x*(23.2/1.5)*jumpMultiplier;asPlayer.vy=-gravity.y*(23.2/1.5)*jumpMultiplier;
                asPlayer.grounded=false;asPlayer.platformIndex=null;
                asText(asPlayer.x,asPlayer.y-20,"ПРЫЖОК!","#68dcff",28);
            }
            // Гравитация действует по реальному вектору, а не поворотом всей сцены.
            // Steering only affects the surface tangent; up/down cannot provide endless thrust against gravity.
            const tangentX=-gravity.y,tangentY=gravity.x;
            const sizeSpeedMultiplier=(asPlayerScaleMode===.5?1.5:(asPlayerScaleMode===2?.62:1))*asSuperSpeedMult*(typeof window.getFoodMovementSpeedMultiplier === "function" ? window.getFoodMovementSpeedMultiplier() : 1);
            const tangentInput=mx*tangentX+my*tangentY;
            const tangentLimit=6.2*sizeSpeedMultiplier, normalLimit=24.8*(asPlayerScaleMode===.5?.72:(asPlayerScaleMode===2?1.3:1));
            const bounds=asBounds();
            const physicsSubsteps=Math.max(1,Math.ceil(Math.min(AS_DIRECT_MAX_CATCHUP_FRAMES,Math.max(0,asTimeScale))));
            const physicsStepScale=asTimeScale/physicsSubsteps;
            for(let physicsStep=0;physicsStep<physicsSubsteps;physicsStep++){
                const px=asPlayer.x,py=asPlayer.y,r=asPlayer.size;
                const nextVx=(asPlayer.vx+(tangentX*tangentInput*.43*sizeSpeedMultiplier+gravity.x*.32+pullX)*physicsStepScale)*Math.pow(.91,physicsStepScale);
                const nextVy=(asPlayer.vy+(tangentY*tangentInput*.43*sizeSpeedMultiplier+gravity.y*.32+pullY)*physicsStepScale)*Math.pow(.91,physicsStepScale);
                asPlayer.vx=Math.max(gravity.x?-normalLimit:-tangentLimit,Math.min(gravity.x?normalLimit:tangentLimit,nextVx));
                asPlayer.vy=Math.max(gravity.y?-normalLimit:-tangentLimit,Math.min(gravity.y?normalLimit:tangentLimit,nextVy));
                asPlayer.x+=asPlayer.vx*physicsStepScale;asPlayer.y+=asPlayer.vy*physicsStepScale;
                let boundaryGrounded=false;
                var tuskSkipLeft = typeof window.MBJohnnyTuskEscapeShouldSkipBoundary === "function" &&
                    window.MBJohnnyTuskEscapeShouldSkipBoundary("antispiral","left",asPlayer.x,asPlayer.y,r,bounds);
                var tuskSkipRight = typeof window.MBJohnnyTuskEscapeShouldSkipBoundary === "function" &&
                    window.MBJohnnyTuskEscapeShouldSkipBoundary("antispiral","right",asPlayer.x,asPlayer.y,r,bounds);
                var tuskSkipTop = typeof window.MBJohnnyTuskEscapeShouldSkipBoundary === "function" &&
                    window.MBJohnnyTuskEscapeShouldSkipBoundary("antispiral","top",asPlayer.x,asPlayer.y,r,bounds);
                var tuskSkipBottom = typeof window.MBJohnnyTuskEscapeShouldSkipBoundary === "function" &&
                    window.MBJohnnyTuskEscapeShouldSkipBoundary("antispiral","bottom",asPlayer.x,asPlayer.y,r,bounds);
                if(asPlayer.x<bounds.left&&!tuskSkipLeft){asPlayer.x=bounds.left;if(asGravityDirection===1){asPlayer.vx=0;boundaryGrounded=true;}else asPlayer.vx=Math.abs(asPlayer.vx)*.28;}
                if(asPlayer.x>bounds.right&&!tuskSkipRight){asPlayer.x=bounds.right;if(asGravityDirection===3){asPlayer.vx=0;boundaryGrounded=true;}else asPlayer.vx=-Math.abs(asPlayer.vx)*.28;}
                if(asPlayer.y<bounds.top&&!tuskSkipTop){asPlayer.y=bounds.top;if(asGravityDirection===2){asPlayer.vy=0;boundaryGrounded=true;}else asPlayer.vy=Math.abs(asPlayer.vy)*.28;}
                if(asPlayer.y>bounds.bottom&&!tuskSkipBottom){asPlayer.y=bounds.bottom;if(asGravityDirection===0){asPlayer.vy=0;boundaryGrounded=true;}else asPlayer.vy=-Math.abs(asPlayer.vy)*.28;}
                asApplyLaserBarriers(px,py,bounds);
                let landed=false;
                for(let i=0;i<asPlatforms.length;i++){
                    if(!asPlatformIsVisible(i,now))continue;
                    const g=asPlatformGeometry(asPlatforms[i],i,now);
                    const ox=asPlayer.x+r>g.x&&asPlayer.x-r<g.x+g.w,oy=asPlayer.y+r>g.y&&asPlayer.y-r<g.y+g.h;
                    let hit=false;
                    if(asGravityDirection===0&&asPlayer.vy>0&&py+r<=g.y+3&&asPlayer.y+r>=g.y&&ox){asPlayer.y=g.y-r;asPlayer.vy=0;hit=true;}
                    else if(asGravityDirection===2&&asPlayer.vy<0&&py-r>=g.y+g.h-3&&asPlayer.y-r<=g.y+g.h&&ox){asPlayer.y=g.y+g.h+r;asPlayer.vy=0;hit=true;}
                    else if(asGravityDirection===1&&asPlayer.vx<0&&px-r>=g.x+g.w-3&&asPlayer.x-r<=g.x+g.w&&oy){asPlayer.x=g.x+g.w+r;asPlayer.vx=0;hit=true;}
                    else if(asGravityDirection===3&&asPlayer.vx>0&&px+r<=g.x+3&&asPlayer.x+r>=g.x&&oy){asPlayer.x=g.x-r;asPlayer.vx=0;hit=true;}
                    if(hit){asPlayer.grounded=true;asPlayer.platformIndex=i;landed=true;break;}
                }
                if(!landed){asPlayer.grounded=boundaryGrounded;asPlayer.platformIndex=boundaryGrounded?-1:null;}
                // Tusk Act 4 keeps the Anti-Spiral player under the same outside-depth
                // limit as the other arenas instead of letting this custom physics loop
                // either stop at its old wall or drift without bounds.
                var tuskEscapeAntiPosition = typeof window.MBJohnnyTuskEscapeClampPositionForContext === "function"
                    ? window.MBJohnnyTuskEscapeClampPositionForContext("antispiral", asPlayer.x, asPlayer.y, r, bounds)
                    : null;
                if (tuskEscapeAntiPosition) {
                    asPlayer.x = tuskEscapeAntiPosition.x;
                    asPlayer.y = tuskEscapeAntiPosition.y;
                }
            }
            const gurrenRider = typeof window.MBGurrenGetRiderPosition === "function"
                ? window.MBGurrenGetRiderPosition("antispiral") : null;
            if (gurrenRider) {
                asPlayer.x = gurrenRider.x;
                asPlayer.y = gurrenRider.y;
                asPlayer.vx = 0;
                asPlayer.vy = 0;
                asPlayer.grounded = false;
                asPlayer.platformIndex = null;
            }
            asUpdatePhaseProgress(now);
            const ratio=asBossHp/asBossMaxHp;
            asUpdateGravityCadence(now, ratio);
            const chargeNow=asClockNow(),canCharge=chargeNow>=asNextShotAt&&chargeNow-asLastDamageAt>=3000;
            if(canCharge&&asChargeFrames<150)asChargeFrames=Math.min(150,asChargeFrames+asTimeScale);
            asCharging=canCharge&&asChargeFrames<150;asUpdateControls();
            if(asBossExposed>0)asBossExposed-=asTimeScale;if(asLabyrinthTimer>0)asLabyrinthTimer-=asTimeScale;
            const zenoEraseActive = typeof window.MBIsZenoEraseActive === "function" &&
                window.MBIsZenoEraseActive("antispiral");
            if (!zenoEraseActive) {
                // A pattern may stop spawning after its showcase window, but its attacks are never
                // cleared just because a timer elapsed. Wait for beams, marks, wells and projectiles to finish.
                if(!asPatternDraining){
                    asPatternTimer+=asTimeScale;
                    const duration=asPattern===7?250:(asPattern===9?450:(asPattern===10?165:178));
                    if(asPatternTimer>duration)asPatternDraining=true;
                }
                if(asPatternDraining){
                    const attacksStillRunning=asAttacks.some(function(a){return !!a;});
                    if(!attacksStillRunning&&asLabyrinthTimer<=0&&!asUltimateActive&&!asCloneMode){
                        asPatternDraining=false;asPatternTimer=0;asPattern=(asPattern+1)%patterns.length;asPatternSpawned=false;asPatternVolleyCount=0;
                        asText(200,100,patterns[asPattern],"#b8a2ff",52);
                        asSound(260+asPattern*60,"sine",.18,.06);
                    }
                }else{
                    const cadence=[42,70,58,78,92,82,76,178,64,60,60][asPattern]||58;
                    const volleyLimit=[3,1,2,1,1,1,1,1,1,1,1][asPattern]||1;
                    if(asPattern===7||asPattern===9||asPattern===10){
                        if(!asPatternSpawned&&asPatternVolleyCount<volleyLimit){asSpawnPattern(now);asPatternSpawned=true;asPatternVolleyCount++;}
                    }else if(Math.floor(asFrame / Math.max(27,cadence-asPhase*3)) >
                        Math.floor(asPreviousFrame / Math.max(27,cadence-asPhase*3)) && asPatternVolleyCount<volleyLimit){
                        asSpawnPattern(now);asPatternVolleyCount++;
                    }
                }
            }
            if(asPlayer.invuln>0)asPlayer.invuln-=asTimeScale;
            const near=Math.hypot(asPlayer.x-asBoss.x,asPlayer.y-(asBoss.y+43))<52;
            const j=window._joystick;
            const deliberate=!!(left||right||up||down||asKeys[" "]||(j&&j.enabled&&j.active&&(Math.abs(Number(j.vectorX)||0)>.12||Math.abs(Number(j.vectorY)||0)>.12))||(asPointer.down&&!asPointerChargeMode));
            if(near&&deliberate&&now>=asMiniCooldownUntil&&now>=asGravityTransitionUntil)asBossApproachFrames+=asTimeScale;else asBossApproachFrames=0;
            if(asBossApproachFrames>=8&&!asWinPending&&!asDefeatPending)asStartBrokenReality(now);
        }
        if (typeof window.MBDrawGoldExperience === "function") window.MBDrawGoldExperience(c);
        if (typeof window.MBHitboxDebugIsEnabled === "function" && window.MBHitboxDebugIsEnabled() && asState === "fight") {
            var debugPlatforms = [];
            for (var debugIndex = 0; debugIndex < asPlatforms.length; debugIndex++) {
                if (!asPlatformIsVisible(debugIndex, now)) continue;
                var debugGeometry = asPlatformGeometry(asPlatforms[debugIndex], debugIndex, now);
                if (debugGeometry) debugPlatforms.push({
                    x: debugGeometry.x, y: debugGeometry.y,
                    w: debugGeometry.w, h: debugGeometry.h,
                    label: "PLATFORM " + (debugIndex + 1)
                });
            }
            window.MBDrawHitboxOverlay(c, {
                extraRects: debugPlatforms,
                antiSpiralBounds: asBounds(),
                antiSpiralPlayerHitRadius: asPlayerHitRadius(),
                antiSpiralFrame: asFrame
            });
        }

        {
            const workMs = Math.max(0, performance.now() - asPerfStartedAt);
            asPerfFrameCount++;
            asPerfFrameTotalMs += workMs;
            asPerfSuperTickTotalMs += asPerfSuperTickFrameMs;
            asPerfSuperRenderTotalMs += asPerfSuperRenderFrameMs;
            asPerfBossModelTotalMs += asPerfBossModelFrameMs;
            asPerfMugannTotalMs += asPerfMugannFrameMs;
            asPerfAttackTotalMs += asPerfAttackFrameMs;
            asPerfParticleTotalMs += asPerfParticleFrameMs;
            asPerfFrameIntervalTotalMs += asPerfFrameIntervalMs;
            if (workMs > asPerfFrameMaxMs) asPerfFrameMaxMs = workMs;
            if (asPerfFrameCount >= 60) {
                asPerfLastStats = {
                    samples: asPerfFrameCount,
                    averageRenderMs: asPerfFrameTotalMs / asPerfFrameCount,
                    maxRenderMs: asPerfFrameMaxMs,
                    averageSuperTickMs: asPerfSuperTickTotalMs / asPerfFrameCount,
                    averageSuperRenderMs: asPerfSuperRenderTotalMs / asPerfFrameCount,
                    averageBossModelMs: asPerfBossModelTotalMs / asPerfFrameCount,
                    averageMugannMs: asPerfMugannTotalMs / asPerfFrameCount,
                    averageAttacksMs: asPerfAttackTotalMs / asPerfFrameCount,
                    averageParticlesMs: asPerfParticleTotalMs / asPerfFrameCount,
                    averageOtherMs: Math.max(0, asPerfFrameTotalMs / asPerfFrameCount -
                        asPerfSuperTickTotalMs / asPerfFrameCount -
                        asPerfSuperRenderTotalMs / asPerfFrameCount -
                        asPerfBossModelTotalMs / asPerfFrameCount -
                        asPerfMugannTotalMs / asPerfFrameCount -
                        asPerfAttackTotalMs / asPerfFrameCount -
                        asPerfParticleTotalMs / asPerfFrameCount),
                    averageFrameIntervalMs: asPerfFrameIntervalTotalMs / asPerfFrameCount,
                    attacks: asAttacks.length,
                    turrets: asMuganns.length,
                    shards: asMugannShards.length
                };
                asPerfFrameCount = 0; asPerfFrameTotalMs = 0; asPerfFrameMaxMs = 0;
                asPerfSuperTickTotalMs = 0; asPerfSuperRenderTotalMs = 0;
                asPerfBossModelTotalMs = 0; asPerfMugannTotalMs = 0;
                asPerfAttackTotalMs = 0; asPerfParticleTotalMs = 0;
                asPerfFrameIntervalTotalMs = 0;
            }
        }
        asAnimFrame=asRequestRenderFrame();
    }
    function startAntiSpiralBossFight(graphicsModeChoice) {
        if(asActive) return;
        if(Number(typeof wave!=="undefined"?wave:0)!==1500) return;
        if(typeof currentEnemy==="undefined"||!currentEnemy||currentEnemy.hp<=0) return;
        if (graphicsModeChoice !== "full" && graphicsModeChoice !== "light" && graphicsModeChoice !== "potato" &&
            typeof window.MBChooseBossGraphicsMode === "function") {
            if (asGraphicsChoicePending) return;
            asGraphicsChoicePending = true;
            window.MBChooseBossGraphicsMode("Антиспиральщик", function(mode) {
                asGraphicsChoicePending = false;
                startAntiSpiralBossFight(mode);
            });
            return;
        }
        asGraphicsChoicePending = false;
        if ((graphicsModeChoice === "full" || graphicsModeChoice === "light" || graphicsModeChoice === "potato") &&
            typeof window.MBSetBossGraphicsModeForFight === "function") {
            window.MBSetBossGraphicsModeForFight(graphicsModeChoice);
        }
        asSetPotatoRenderResolution(graphicsModeChoice === "potato", false);
        asBossModelGifPotatoCacheAt = 0;
        // All three profiles use the native RAF loop. Potato additionally uses the
        // compact visual profile while keeping simulation, damage and hitboxes intact.
        asUsesDirectRAF = (graphicsModeChoice === "full" || graphicsModeChoice === "light" || graphicsModeChoice === "potato") &&
            typeof window.MBRequestAnimationFrameDirect === "function" &&
            typeof window.MBCancelAnimationFrameDirect === "function";
        asDirectNativeLastTimestamp = asUsesDirectRAF ? performance.now() : null;
        asDirectNativeAccumulator = 0;
        asGameClock = performance.now();
        asLastRafTimestamp = asGameClock;
        asClockReady = true;
        asAimMode = false;
        asSlowUntilReal = 0; asTimeScale = 1; asPreviousTimeScale = 1;
        if(typeof currentEnemy==="undefined"||!currentEnemy||currentEnemy.hp<=0) return;
        asDreamChoiceSilenceMusic = false;
        asPhoneAdaptiveLowGraphics = false;
        asPhoneSlowFrameStreak = 0;
        asActive=true;window.antiSpiralBossActive=true;asState="cinematic";asWinPending=false;asDefeatPending=false;
        asInitPlatforms();asInitSeals();
        asFramePlatformCache.length = 0;
        asFrameSafePlatformIndex = -1;if(typeof mode!=="undefined"&&mode==="moder"){asSeals.forEach(function(seal){seal.hp=0;seal.broken=true;});}asDrillShots=[];asChargeFrames=0;asCharging=false;asLastDamageAt=asClockNow();asNextShotAt=0;asMiniCooldownUntil=0;asMiniReturnPlayer=null;asMiniSpirals=[];asReassemblyEffectUntil=0;asBossExposed=0;asLabyrinthTimer=0;asUltimateActive=false;asPatternSpawned=false;
        asCinematicStart=performance.now();asCinematicRedHeart={x:-25,y:410};asCinematicArenaProgress=0;
        asBossDamageScaleHp=Math.floor(Math.max(40000,Math.floor((Number(window.playerFinalDamage)||80)*120))*1.30);
        asBossMaxHp=Math.floor(asBossDamageScaleHp*1.35);
        asBossHp=asBossMaxHp;asPlayerMaxHp=220;asPlayerHp=asPlayerMaxHp;
        asPlayer={x:200,y:asFloor(),vx:0,vy:0,size:12,invuln:0,grounded:true,platformIndex:-1};
        asBoss={x:285,y:180,size:48,rotation:0,pulse:0,flash:0};
        asAttacks=[];asParticles=[];asMuganns=[];asMugannBullets=[];asMugannShards=[];asMugannExplosions=[];asTexts=[];asClones=[];asCloneMode=false;asCloneUntil=0;asCloneNextShuffleAt=0;asClonePhase="idle";asCloneStageUntil=0;asArenaLockUntil=0;asArenaWarpUntil=0;asLastArenaWarpCompact=false;asFrame=0;asPattern=0;asPatternTimer=0;asPatternDraining=false;asPatternVolleyCount=0;
        asArenaWidth=400;asArenaHeight=470;asTargetWidth=400;asTargetHeight=470;asLastArenaShift=asGameClock;asArenaLockUntil=0;asArenaWarpUntil=0;asLastArenaWarpCompact=false;asGravityDirection=0;asGravityNextShiftAt=0;asGravityIntervalBand=-1;
        asShake=0;asFlash=0;asBossDamageFlash=0;asPhase=1;asPocketDimensionClears=0;asPocketGateBlocked=false;asPocketGateBlockedPhase=0;asPocketGateRedFlash=0;asPocketTransitionStart=0;asPocketTransitionPlayerStart=null;asLastShot=0;asGravityPull=.10;
        asKeys=Object.create(null);asPointer={down:false,x:0,y:0,id:null};
        if(typeof arenaActive!=="undefined")arenaActive=false;
        if(typeof livingStoneActive!=="undefined")livingStoneActive=false;
        if(typeof waystarActive!=="undefined")waystarActive=false;
        window.rwbActive=false;
        ["superBtn","superBtn2","superBtnDeactivate","startArenaBtn","startLivingStoneBtn","startWaystarBtn","startRogerWB","startAntiSpiralBossBtn","skipBossBtn","spareBtn"].forEach(function(id){const el=document.getElementById(id);if(el)el.style.display="none";});
        if(asCinematicMusicTimer!==null){clearTimeout(asCinematicMusicTimer);asCinematicMusicTimer=null;}
        stopASMusic();
        if(typeof stopAllMusic==="function")stopAllMusic();
        asCinematicMusicTimer=setTimeout(function(){
            asCinematicMusicTimer=null;
            if(asActive&&asState==="cinematic")startASMusic();
        },2000);
        try {
            if(typeof initSuperState==="function")initSuperState();
            if (typeof window.MBEnsureUniqueSuperChargesForBoss === "function") {
                window.MBEnsureUniqueSuperChargesForBoss("antispiral");
            } else {
                window._uniqueSuperCharges=5;window._uniqueSuperMaxCharges=5;window._uniqueSuperBossId="antispiral";
            }
            // Super controls stay hidden until the cinematic ends.
        } catch(e) {}
        const overlay=document.getElementById("arenaOverlay");
        asInstallArenaTheme();
        if(overlay){overlay.classList.add("anti-spiral-arena");overlay.style.display="flex";}
        const name=document.getElementById("arenaBossName");if(name)name.innerText="♾️ АНТИСПИРАЛЬЩИК";
        const hp=document.getElementById("arenaHP");if(hp)hp.innerText=asPlayerHp;
        const timer=document.getElementById("arenaTimer");if(timer)timer.innerText="∞";
        if(!asBind()){
            asSetPotatoRenderResolution(false, true);
            asActive=false;window.antiSpiralBossActive=false;stopASMusic();
            asUsesDirectRAF=false;asDirectNativeLastTimestamp=null;asDirectNativeAccumulator=0;
            return;
        }
        asAnimFrame=asRequestRenderFrame();
        // The cinematic plays automatically; the player only gains control after the final fall.
    }

    window.getAntiSpiralBossCompanionInfo = function() {
        const now = asClockNow();
        const anchor = asState === "cinematic" ? asCinematicRedHeart : asPlayer;
        const gravity = [
            { x: 0, y: 1 }, { x: -1, y: 0 },
            { x: 0, y: -1 }, { x: 1, y: 0 }
        ][asGravityDirection] || { x: 0, y: 1 };
        const bounds = asBounds();
        const platforms = [];
        const pulls = [];
        const miniProgress = asState === "mini"
            ? Math.max(0, Math.min(1, (now - asMiniIntroUntil) / 15000)) : 0;
        const miniBounds = {
            left: 34 + miniProgress * 34,
            right: 366 - miniProgress * 34,
            top: 91 + miniProgress * 39,
            bottom: 466 - miniProgress * 43
        };
        const miniSpheres = asState === "mini"
            ? asMiniSpirals.map(function(spiral, index) {
                return spiral && !spiral.collected
                    ? { index: index, x: spiral.x, y: spiral.y } : null;
            }).filter(Boolean)
            : [];

        const seals = asState === "fight"
            ? asSeals.map(function(seal, index) {
                return seal && !seal.broken
                    ? { index: index, x: seal.x, y: seal.y, radius: seal.radius, hp: seal.hp, maxHp: seal.maxHp }
                    : null;
            }).filter(Boolean)
            : [];

        if (asState === "fight") {
            const safeIndex = asFrameSafePlatformIndex;
            for (let i = 0; i < asPlatforms.length; i++) {
                if (!asPlatformIsVisible(i, now) && i !== safeIndex) continue;
                const geometry = asPlatformGeometry(asPlatforms[i], i, now);
                platforms.push({
                    x: geometry.x, y: geometry.y,
                    w: geometry.w, h: geometry.h, index: i
                });
            }
            for (let i = 0; i < asAttacks.length; i++) {
                const attack = asAttacks[i];
                if (!attack || attack.kind !== "well" || attack.burst ||
                    attack.timer <= 0 || (attack.warning || 0) > 0) continue;
                pulls.push({
                    x: Number(attack.x) || 0,
                    y: Number(attack.y) || 0,
                    radius: Math.max(0, Number(attack.pullRadius) || 0)
                });
            }
        }

        return {
            active: !!asActive,
            state: asState,
            hidden: asState !== "fight" && asState !== "cinematic" && asState !== "mini" && asState !== "pocketTransition",
            cloneMode: asState === "fight" && !!asCloneMode,
            clonePhase: asClonePhase,
            drillChargePct: Math.max(0, Math.min(100, asChargeFrames / 150 * 100)),
            muganns: asState === "fight" ? asMuganns.map(function(mugann) {
                return mugann && !mugann.destruction
                    ? { side: Number(mugann.side) || 0, x: Number(mugann.x) || 0, y: Number(mugann.y) || 0 }
                    : null;
            }).filter(Boolean) : [],
            pocketEntry: asState === "pocketTransition" ? {
                x: Math.max(48, Math.min(352, Number(asBoss.x) || 200)),
                y: Math.max(104, Math.min(370, (Number(asBoss.y) || 140) + 43))
            } : null,
            player: {
                x: Number(anchor && anchor.x) || 0,
                y: Number(anchor && anchor.y) || 0,
                vx: Number(anchor && anchor.vx) || 0,
                vy: Number(anchor && anchor.vy) || 0,
                grounded: !!(anchor && anchor.grounded),
                platformIndex: anchor && anchor.platformIndex != null ? Number(anchor.platformIndex) : null,
                size: Number(anchor && anchor.size) || 12,
                scaleMode: asPlayerScaleMode
            },
            gravity: gravity,
            gravityDirection: asGravityDirection,
            gravityPull: asGravityPull,
            superSpeed: asSuperSpeedMult,
            bounds: {
                left: bounds.left, right: bounds.right,
                top: bounds.top, bottom: bounds.bottom
            },
            platforms: platforms,
            seals: seals,
            pulls: pulls,
            mini: asState === "mini" ? {
                intro: now < asMiniIntroUntil,
                gravityIndex: asMiniGravityIndex,
                bounds: miniBounds,
                spheres: miniSpheres,
                seal: asMiniSealActive ? { x: asMiniSealX, y: asMiniSealY, radius: asMiniSealRadius, armed: asMiniSealArmed } : null,
                timeRemaining: Math.max(0, (asMiniDeadline - Math.max(0, now - asMiniIntroUntil)) / 1000),
                speedMultiplier: (asPlayerScaleMode === .5 ? 1.5 : (asPlayerScaleMode === 2 ? .62 : 1)) * asSuperSpeedMult
            } : null,
            timeScale: asTimeScale
        };
    };
    window.MBAntiSpiralGERDestroyMugann = function(side, gerX, gerY) {
        if (!asActive || asState !== "fight" || asChargeFrames >= 75) return false;
        const x = Number(gerX), y = Number(gerY);
        if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
        const index = asMuganns.findIndex(function(mugann) {
            return mugann && !mugann.destruction && Number(mugann.side) === Number(side);
        });
        if (index < 0) return false;
        const mugann = asMuganns[index];
        if (Math.hypot(x - mugann.x, y - mugann.y) > 68) return false;
        asShatterMugann(index, mugann.x, mugann.y, false);
        asText(mugann.x, mugann.y + 66, "GER УНИЧТОЖИЛ МУГАНН!", "#b8faff", 72);
        return true;
    };
    window.startAntiSpiralBossFight = startAntiSpiralBossFight;
    window.stopAntiSpiralBossFight = asStop;
    window.getAntiSpiralBossActive = function(){return asActive;};
    window.getAntiSpiralBossState = function(){return asState;};
    window.getAntiSpiralBossPlayer = function(){return asPlayer;};
    window.getAntiSpiralBossTarget = function(){
        return {
            x: Number(asBoss.x) || 200,
            y: (Number(asBoss.y) || 135) + AS_ANTISPIRAL_HITBOX_CENTER_Y,
            size: AS_ANTISPIRAL_HITBOX_RADIUS,
            hp: asBossHp,
            maxHp: asBossMaxHp,
            ref: asBoss
        };
    };
    window.getAntiSpiralBossPosition = function(){return {x:Number(asBoss.x)||200,y:Number(asBoss.y)||135,id:"antispiral"};};
    window.getAntiSpiralBossAttacks = function(){return asAttacks;};
    window.getAntiSpiralBossMugannBullets = function(){return asMugannBullets;};
    window.getAntiSpiralBossMugannShards = function(){return asMugannShards;};
    window.getAntiSpiralBossParticles = function(){return asParticles;};
    window.getAntiSpiralBossHp = function(){return asBossHp;};
    window.getAntiSpiralBossMaxHp = function(){return asBossMaxHp;};
    window.setAntiSpiralBossHp = function(v){
        if(asCloneMode) return;
        if(asActive && asState==="fight" && asUnbrokenSealIndex()>=0){
            asText(200,120,"ЩИТ ПЕЧАТЕЙ БЛОКИРУЕТ УРОН!","#cba9ff",40);
            return;
        }
        asBossHp=Math.max(0,Math.min(asBossHp,Number(v)||0));
        asUpdatePhaseProgress(asClockNow());
        if(asBossHp<=0 && asPhase>=4 && asPocketDimensionClears>=3)asWin();
    };
    window.healAntiSpiralBoss = function(amount){
        if(!asActive || asState!=="fight") return 0;
        var before=Math.max(0,Number(asBossHp)||0);
        var heal=Math.max(0,Math.floor(Number(amount)||0));
        if(!heal || before<=0) return 0;
        asBossHp=Math.min(Math.max(before,Number(asBossMaxHp)||before),before+heal);
        asUpdatePhaseProgress(asClockNow());
        if(asBoss) asBoss.flash=Math.max(Number(asBoss.flash)||0,4);
        asText(asBoss.x,asBoss.y- asBoss.size-18,"+"+(asBossHp-before)+" HP","#78ffce",40);
        return asBossHp-before;
    };
    window.getAntiSpiralBossSpeedMult = function(){return asSuperSpeedMult;};
    window.setAntiSpiralBossSpeedMult = function(v){asSuperSpeedMult=Math.max(.15,Math.min(3,Number(v)||1));};
    window.getAntiSpiralPlayerHp = function(){return asPlayerHp;};
    window.setAntiSpiralPlayerHp = function(v){asPlayerHp=Math.max(0,Math.min(asPlayerMaxHp,Number(v)||0));const hpEl=document.getElementById("arenaHP");if(hpEl)hpEl.innerText=Math.ceil(asPlayerHp);if(asPlayerHp<=0)asLose();};
    window.getAntiSpiralPlayerMaxHp = function(){return asPlayerMaxHp;};
    window.antiSpiralAddShake = function(v){asShake=Math.max(asShake||0,Number(v)||0);};
    window.antiSpiralAddFlash = function(v,color){asFlash=Math.max(asFlash||0,Number(v)||0);if(color)asFlashColor=color;};
    window.antiSpiralAddShockwave = function(x,y,color,speed,life,width){
        for(let i=0;i<16;i++){const a=i*Math.PI/8;if (true) asParticles.push({x:x,y:y,vx:Math.cos(a)*(speed||3),vy:Math.sin(a)*(speed||3),life:life||24,maxLife:life||24,color:color||"#55cfff",size:Math.max(1,width||2)});}
    };
    window.damageAntiSpiralBoss = asBossHit;
    window.MBAntiSpiralClearBossAttacks = function() {
        asAttacks.length = 0;
        asClones = [];
        asCloneMode = false;
        asCloneUntil = 0;
        asCloneNextShuffleAt = 0;
        asClonePhase = "idle";
        asCloneStageUntil = 0;
        asUltimateActive = false;
        asPatternSpawned = false;
        asPatternDraining = false;
        asPatternTimer = 0;
        asPatternVolleyCount = 0;
        asMiniLasers.length = 0;
        if (asState === "mini") asMiniNextLaserAt = asClockNow() + 3000;
    };
    window.antiSpiralSpawnText = asText;
    window.antiSpiralPlaySound = asSound;
    console.log("[АНТИСПИРАЛЬЩИК] Уникальный бой 1500-й волны загружен.");
})();