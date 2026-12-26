// Gold Experience: отдельный NPC-компаньон Джорно и общая логика GER.
(function () {
    "use strict";

    var GE_CARD = "Джорно Джованна (Gold Experience)";
    var GER_CARD = "Джорно Джованна (Gold Experience Requiem)";
    var GE_LIFE_DURATION = 6000;
    var GE_LIFE_COOLDOWN = 18000;
    var GE_LIFE_HEAL = 0.18;
    var GE_LIFE_SPEED = 1.25;
    var GE_MUDA_DURATION = 4000;
    var GE_MUDA_HITS = 30;
    var GE_COMPANION_DAMAGE_RATE = 0.002;
    var GE_MUDA_SOUND = "sound/susmanz.mp3";
    var GER_DURATION = 5000;
    var GER_CHARGES = 2;
    // GER's baseline tactical execution is always at maximum intelligence.
    // Server learning changes his decisions, never his allowed skill level.
    var GER_AI_SKILL = 1;

    var GER_MODEL_PATH = "Model/Без названия7_20261105214421.png";
    var GER_DAMAGE_MODEL_PATH = "Model/Без названия7_20261105214647.png";
    var gerModelImage = null;
    var gerModelImageRequested = false;
    var gerModelImageFailed = false;
    var gerModelSpriteCanvas = null;
    var gerDamageModelImage = null;
    var gerDamageModelImageRequested = false;
    var gerDamageModelImageFailed = false;
    var gerDamageModelSpriteCanvas = null;

    var state = window.__mbGoldExperienceState || {
        active: false,
        activeUntil: 0,
        cooldownUntil: 0,
        lifeBurstUntil: 0,
        lifeBurstCooldownUntil: 0,
        lifeBurstRestoreSpeed: null,
        lifeBurstOriginalSpeed: null,
        lifeBurstContextType: null,
        x: 200,
        y: 360,
        vx: 0,
        vy: 0,
        nextAttackAt: 0,
        attackUntil: 0,
        combo: null,
        specialAttack: null,
        lastAttackType: null,
        attackType: null,
        comboCooldownUntil: 0,
        attackFrame: 0,
        lastMudaImpactAt: 0,
        lastMudaImpactX: 0,
        lastMudaImpactY: 0,
        lastMudaImpactIndex: 0,
        projectiles: [],
        seedCooldownUntil: 0,
        targetId: null,
        attackCooldown: 0,
        windup: 0,
        swingTimer: 0,
        attackAngle: 0,
        nextSeedAt: 0,
        lastSeedImpactAt: 0,
        lastSeedImpactX: 0,
        lastSeedImpactY: 0,
        nextHealAt: 0,
        healState: "idle",
        healTimer: 0,
        healCooldownUntil: 0,
        healTotal: 0,
        healRemaining: 0,
        healSide: 1,
        healStartedAt: 0,
        stunTimer: 0,
        hitFlash: 0,
        aiSkill: GER_AI_SKILL,
        moveTargetX: 200,
        moveTargetY: 360,
        wanderTimer: 42,
        dodgeCooldown: 0,
        dodgePlanTimer: 0,
        dodgeFlashTimer: 0,
        lastThreatAttack: null,
        companionMode: "guard",
        companionModeTimer: 115,
        companionSide: -1,
        companionOffsetX: 0,
        companionOffsetY: 0,
        footworkPhase: Math.random() * Math.PI * 2,
        heartSize: 15,
        isDodging: false,
        facing: -1,
        trail: [],
        charge: 0,
        gerUntil: 0,
        gerCharges: 0,
        markUntil: 0,
        markBossType: null,
        lastHitAt: 0,
        lastHealAt: 0,
        livingStoneMod: null
    };
    window.__mbGoldExperienceState = state;
    state.trainingPendingDecisions = Array.isArray(state.trainingPendingDecisions) ? state.trainingPendingDecisions : [];
    state.livingStoneMod = state.livingStoneMod && typeof state.livingStoneMod === "object"
        ? state.livingStoneMod : null;
    state.trainingRetryAt = Number(state.trainingRetryAt) || 0;
    state.trainingStartInFlight = false;
    state.trainingSessionStarted = false;
    state.punch = state.punch || null;
    state.punchEffects = Array.isArray(state.punchEffects) ? state.punchEffects : [];
    state.nextMudaAt = Number(state.nextMudaAt) || 0;
    state.punchHand = Number(state.punchHand) || 1;
    state.orbitPhase = Number(state.orbitPhase) || Math.random() * Math.PI * 2;
    state.lifeBurstUntil = Number(state.lifeBurstUntil) || 0;
    state.lifeBurstCooldownUntil = Number(state.lifeBurstCooldownUntil) || 0;
    state.trainingDamageSequence = Number(state.trainingDamageSequence) || 0;
    state.trainingDecisionSequence = Number(state.trainingDecisionSequence) || 0;
    state.trainingDamageCooldownUntil = Number(state.trainingDamageCooldownUntil) || 0;
    state.trainingLastPlayerHp = Number.isFinite(Number(state.trainingLastPlayerHp))
        ? Number(state.trainingLastPlayerHp) : null;
    state.damageModelUntil = Number(state.damageModelUntil) || 0;
    state.predictedNextAttackKey = state.predictedNextAttackKey || null;
    state.predictedNextAttackUntil = Number(state.predictedNextAttackUntil) || 0;
    state.lastResolvedTrainingAttackKey = state.lastResolvedTrainingAttackKey || null;
    state.livingStoneQteAssistAccumulatorMs = Math.max(0,
        Number(state.livingStoneQteAssistAccumulatorMs) || 0);

    var rafId = 0;
    var lastFrameAt = 0;
    var usesHybridFrameLoop = false;
    var mudaAudio = null;
    var mudaAudioStopTimer = 0;
    var mudaAudioToken = 0;
    var nulledActions = typeof WeakSet === "function" ? new WeakSet() : null;
    // GER's planner works on one immutable combat snapshot per animation frame.
    // Threat scans and route searches share it instead of repeatedly querying bosses.
    var gerAIFightSnapshot = null;
    var gerAICachedIncoming = null;
    var gerAICachedIncomingAt = 0;
    var gerAINextThreatScanAt = 0;
    var gerAINextDodgeReplanAt = 0;
    var gerAICachedBossType = null;
    var gerAICachedThreatLoad = 0;
    var gerAIPlannerQuality = 1;

    function now() {
        return (window.performance && typeof window.performance.now === "function")
            ? window.performance.now() : Date.now();
    }

    function resetGERAIPlanner() {
        gerAIFightSnapshot = null;
        gerAICachedIncoming = null;
        gerAICachedIncomingAt = 0;
        gerAINextThreatScanAt = 0;
        gerAINextDodgeReplanAt = 0;
        gerAICachedBossType = null;
        gerAICachedThreatLoad = 0;
        gerAIPlannerQuality = 1;
    }

    // Clean the dark JPG backdrop, crop to the actual emblem, and cache it as a transparent sprite.
    function prepareGERModelSprite(image) {
        if (!image || !image.naturalWidth || !image.naturalHeight) return null;
        try {
            var source = document.createElement("canvas");
            source.width = image.naturalWidth;
            source.height = image.naturalHeight;
            var sourceContext = source.getContext("2d", { willReadFrequently: true });
            if (!sourceContext) return image;
            sourceContext.drawImage(image, 0, 0);

            var frame = sourceContext.getImageData(0, 0, source.width, source.height);
            var pixels = frame.data;
            var width = source.width;
            var height = source.height;
            var pixelCount = width * height;
            var visited = new Uint8Array(pixelCount);
            var queue = new Int32Array(pixelCount);
            var queueHead = 0;
            var queueTail = 0;

            function isConnectedDarkBackdrop(index) {
                var offset = index * 4;
                var red = pixels[offset];
                var green = pixels[offset + 1];
                var blue = pixels[offset + 2];
                var luminance = red * 0.299 + green * 0.587 + blue * 0.114;
                // Wider threshold removes the brown JPG vignette, but flood-fill keeps
                // enclosed dark outlines inside the golden emblem untouched.
                // Transparent PNG pixels must not connect the border to dark pixels inside the character.
                if (pixels[offset + 3] < 24) return false;
                return luminance < 168 && red < 210 && green < 190 && blue < 160;
            }

            function enqueueBackdrop(index) {
                if (visited[index] || !isConnectedDarkBackdrop(index)) return;
                visited[index] = 1;
                queue[queueTail++] = index;
            }

            for (var x = 0; x < width; x++) {
                enqueueBackdrop(x);
                enqueueBackdrop((height - 1) * width + x);
            }
            for (var y = 1; y < height - 1; y++) {
                enqueueBackdrop(y * width);
                enqueueBackdrop(y * width + width - 1);
            }

            while (queueHead < queueTail) {
                var backdropIndex = queue[queueHead++];
                var bx = backdropIndex % width;
                var by = Math.floor(backdropIndex / width);
                if (bx > 0) enqueueBackdrop(backdropIndex - 1);
                if (bx + 1 < width) enqueueBackdrop(backdropIndex + 1);
                if (by > 0) enqueueBackdrop(backdropIndex - width);
                if (by + 1 < height) enqueueBackdrop(backdropIndex + width);
            }

            for (var i = 0; i < queueTail; i++) {
                pixels[queue[i] * 4 + 3] = 0;
            }
            sourceContext.putImageData(frame, 0, 0);

            // Find the main connected emblem silhouette so empty JPG margins and detached
            // background sparkles do not shrink the character in the arena.
            visited.fill(0);
            var largestArea = 0;
            var bounds = null;
            for (var seed = 0; seed < pixelCount; seed++) {
                if (visited[seed] || pixels[seed * 4 + 3] < 24) continue;
                queueHead = 0;
                queueTail = 0;
                queue[queueTail++] = seed;
                visited[seed] = 1;
                var minX = width, minY = height, maxX = -1, maxY = -1;
                while (queueHead < queueTail) {
                    var idx = queue[queueHead++];
                    var px = idx % width;
                    var py = Math.floor(idx / width);
                    if (px < minX) minX = px;
                    if (px > maxX) maxX = px;
                    if (py < minY) minY = py;
                    if (py > maxY) maxY = py;
                    var neighbors = [
                        px > 0 ? idx - 1 : -1,
                        px + 1 < width ? idx + 1 : -1,
                        py > 0 ? idx - width : -1,
                        py + 1 < height ? idx + width : -1
                    ];
                    for (var n = 0; n < neighbors.length; n++) {
                        var next = neighbors[n];
                        if (next < 0 || visited[next] || pixels[next * 4 + 3] < 24) continue;
                        visited[next] = 1;
                        queue[queueTail++] = next;
                    }
                }
                if (queueTail > largestArea) {
                    largestArea = queueTail;
                    bounds = { minX: minX, minY: minY, maxX: maxX, maxY: maxY };
                }
            }

            if (!bounds || largestArea < 20) return source;
            var padX = Math.max(2, Math.round((bounds.maxX - bounds.minX + 1) * 0.045));
            var padY = Math.max(2, Math.round((bounds.maxY - bounds.minY + 1) * 0.045));
            var cropX = Math.max(0, bounds.minX - padX);
            var cropY = Math.max(0, bounds.minY - padY);
            var cropRight = Math.min(width, bounds.maxX + padX + 1);
            var cropBottom = Math.min(height, bounds.maxY + padY + 1);
            var sprite = document.createElement("canvas");
            sprite.width = Math.max(1, cropRight - cropX);
            sprite.height = Math.max(1, cropBottom - cropY);
            var spriteContext = sprite.getContext("2d");
            if (!spriteContext) return source;
            spriteContext.drawImage(source, cropX, cropY, sprite.width, sprite.height,
                0, 0, sprite.width, sprite.height);
            return sprite;
        } catch (e) {
            console.warn("[GOLD EXPERIENCE] Could not prepare transparent GER sprite; using source image.", e);
            return image;
        }
    }

    function finishGERModelLoad(image) {
        if (!image || !image.naturalWidth || !image.naturalHeight) {
            gerModelImageFailed = true;
            console.warn("[GOLD EXPERIENCE] GER model image could not be loaded:", GER_MODEL_PATH);
            return null;
        }
        gerModelImage = image;
        gerModelSpriteCanvas = prepareGERModelSprite(image);
        gerModelImageFailed = false;
        return gerModelSpriteCanvas;
    }

    function getGERModelImage() {
        if (gerModelImageRequested) return gerModelSpriteCanvas;
        gerModelImageRequested = true;
        try {
            var preloaded = typeof window.getPreloadedImage === "function"
                ? window.getPreloadedImage("gerCompanionModel", encodeURI(GER_MODEL_PATH)) : null;
            if (preloaded) {
                gerModelImage = preloaded;
                if (preloaded.complete) {
                    finishGERModelLoad(preloaded);
                } else {
                    preloaded.addEventListener("load", function () {
                        finishGERModelLoad(preloaded);
                    }, { once: true });
                    preloaded.addEventListener("error", function () {
                        gerModelImageFailed = true;
                        console.warn("[GOLD EXPERIENCE] GER model image could not be loaded:", GER_MODEL_PATH);
                    }, { once: true });
                }
                return gerModelSpriteCanvas;
            }

            if (typeof window.Image !== "function") {
                gerModelImageFailed = true;
                return null;
            }
            gerModelImage = new window.Image();
            gerModelImage.decoding = "async";
            gerModelImage.onload = function () {
                finishGERModelLoad(gerModelImage);
            };
            gerModelImage.onerror = function () {
                gerModelImageFailed = true;
                console.warn("[GOLD EXPERIENCE] GER model image could not be loaded:", GER_MODEL_PATH);
            };
            gerModelImage.src = encodeURI(GER_MODEL_PATH);
            return null;
        } catch (e) {
            gerModelImageFailed = true;
            return null;
        }
    }

    function finishGERDamagedModelLoad(image) {
        if (!image || !image.naturalWidth || !image.naturalHeight) {
            gerDamageModelImageFailed = true;
            console.warn("[GOLD EXPERIENCE] GER damage model image could not be loaded:", GER_DAMAGE_MODEL_PATH);
            return null;
        }
        gerDamageModelImage = image;
        gerDamageModelSpriteCanvas = prepareGERModelSprite(image);
        gerDamageModelImageFailed = false;
        return gerDamageModelSpriteCanvas;
    }

    function getGERDamagedModelImage() {
        if (gerDamageModelImageRequested) return gerDamageModelSpriteCanvas;
        gerDamageModelImageRequested = true;
        try {
            var preloaded = typeof window.getPreloadedImage === "function"
                ? window.getPreloadedImage("gerCompanionDamageModel", encodeURI(GER_DAMAGE_MODEL_PATH)) : null;
            if (preloaded) {
                gerDamageModelImage = preloaded;
                if (preloaded.complete) {
                    finishGERDamagedModelLoad(preloaded);
                } else {
                    preloaded.addEventListener("load", function () {
                        finishGERDamagedModelLoad(preloaded);
                    }, { once: true });
                    preloaded.addEventListener("error", function () {
                        gerDamageModelImageFailed = true;
                        console.warn("[GOLD EXPERIENCE] GER damage model image could not be loaded:", GER_DAMAGE_MODEL_PATH);
                    }, { once: true });
                }
                return gerDamageModelSpriteCanvas;
            }

            if (typeof window.Image !== "function") {
                gerDamageModelImageFailed = true;
                return null;
            }
            gerDamageModelImage = new window.Image();
            gerDamageModelImage.decoding = "async";
            gerDamageModelImage.onload = function () {
                finishGERDamagedModelLoad(gerDamageModelImage);
            };
            gerDamageModelImage.onerror = function () {
                gerDamageModelImageFailed = true;
                console.warn("[GOLD EXPERIENCE] GER damage model image could not be loaded:", GER_DAMAGE_MODEL_PATH);
            };
            gerDamageModelImage.src = encodeURI(GER_DAMAGE_MODEL_PATH);
            return null;
        } catch (e) {
            gerDamageModelImageFailed = true;
            return null;
        }
    }

    function currentCard() {
        // GER training must override the RWB card resolver too; otherwise the RWB
        // encounter can expose the player's real main card instead of the test GER.
        if (window.__mbGERTrainingMode === true && window.__mbBossTestMainCard) {
            return window.__mbBossTestMainCard;
        }
        try {
            if (window.rwbActive && typeof window.getRWBMainCard === "function") {
                var rwbCard = window.getRWBMainCard();
                if (rwbCard) return rwbCard;
            }
        } catch (e) {}
        try {
            return typeof window.getMainCard === "function" ? window.getMainCard() : null;
        } catch (e) { return null; }
    }

    function isGoldExperienceMain() {
        var card = currentCard();
        return !!(card && card.name === GE_CARD);
    }

    function isGERMain() {
        var card = currentCard();
        return !!(card && card.name === GER_CARD);
    }

    function isGiornoMain() {
        var card = currentCard();
        return !!(card && (card.name === GE_CARD || card.name === GER_CARD));
    }

    function isRequiemCompanionActive() {
        return !!(isGERMain() && state.active);
    }

    function getCombat() {
        var unique = null;
        try {
            unique = typeof window.isUniqueBossActive === "function" ? window.isUniqueBossActive() : null;
        } catch (e) {}
        var arena = window.arenaActive === true;
        try { if (typeof arenaActive !== "undefined" && arenaActive === true) arena = true; } catch (e) {}
        return { unique: unique !== null && unique !== false && unique !== "kaido", bossType: unique, arena: arena, active: unique !== null && unique !== false || arena };
    }

    function getContext() {
        try {
            return typeof window.getBossContext === "function" ? window.getBossContext() : null;
        } catch (e) { return null; }
    }

    function canUseSuper(card, combat) {
        if (!card || !combat || !combat.active) return false;
        if (window.__mbBossTestMode && window.__mbBossTestAbilityMode === "passive") return false;
        if (window.__mbBossTestMode && window.__mbBossTestAbilityMode === "ultimate") return true;
        try {
            if (combat.unique) {
                return typeof window.hasMasteryUniqueSuper !== "function" || window.hasMasteryUniqueSuper(card);
            }
            return typeof window.hasMasterySuper !== "function" || window.hasMasterySuper(card);
        } catch (e) { return false; }
    }

    function toast(message, color) {
        try {
            if (typeof window.showFloatingText === "function") window.showFloatingText(message, color || "#ffe28a");
        } catch (e) {}
    }

    function addCharge(amount) {
        amount = Math.max(0, Number(amount) || 0);
        if (!amount || !isGERMain()) return;
        state.charge = Math.max(0, Math.min(100, Number(state.charge) + amount));
        updateHUD();
    }
    window.MBGERRegisterCharge = addCharge;

    function setPlayerHp(ctx, value) {
        if (!ctx || typeof ctx.setPlayerHp !== "function") return false;
        try {
            var maxHp = Math.max(1, Number(ctx.getPlayerMaxHp && ctx.getPlayerMaxHp()) || 1);
            var next = Math.max(0, Math.min(maxHp, Number(value) || 0));
            ctx.setPlayerHp(next);
            var hpEl = document.getElementById("arenaHP");
            if (hpEl) hpEl.textContent = String(Math.ceil(next));
            return true;
        } catch (e) { return false; }
    }

    function getBossPosition(ctx, playerX, playerY) {
        try {
            if (ctx && typeof ctx.getBossPosition === "function") {
                var p = ctx.getBossPosition();
                if (p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y))) {
                    return { x: Number(p.x), y: Number(p.y) };
                }
            }
        } catch (e) {}
        return { x: playerX, y: Math.max(45, playerY - 170) };
    }

    function getAttackList(ctx) {
        var list = [];
        try {
            if (ctx && typeof ctx.getAttacks === "function") {
                var attacks = ctx.getAttacks();
                if (Array.isArray(attacks)) list = list.concat(attacks);
            }
            if (ctx && typeof ctx.getBlasters === "function") {
                var blasters = ctx.getBlasters();
                if (Array.isArray(blasters)) list = list.concat(blasters);
            }
            // Some bosses keep their active attack phases outside getAttacks().
            // A dedicated threat feed lets GER see those without changing boss combat logic.
            if (ctx && typeof ctx.getCompanionThreats === "function") {
                var companionThreats = ctx.getCompanionThreats();
                if (Array.isArray(companionThreats)) list = list.concat(companionThreats);
            }
            if (ctx && (ctx.type === "stone" || ctx.type === "stoneSuper")) {
                // Both Living Stone contexts share the base attack array.
                // The normal Stone context may not expose it through getAttacks(),
                // so fetch it explicitly instead of leaving GER blind to its ring.
                if (typeof window.MBLivingStoneGERGetBaseAttacks === "function") {
                    var baseStoneAttacks = window.MBLivingStoneGERGetBaseAttacks();
                    if (Array.isArray(baseStoneAttacks)) list = list.concat(baseStoneAttacks);
                }
                if (ctx.type === "stoneSuper" &&
                    typeof window.MBGetLivingStoneSuperCompanionThreats === "function") {
                    var primeThreats = window.MBGetLivingStoneSuperCompanionThreats();
                    if (Array.isArray(primeThreats)) list = list.concat(primeThreats);
                }
            }
        } catch (e) {}
        var seenAttacks = typeof Set === "function" ? new Set() : null;
        return list.filter(function (attack, index) {
            if (!attack) return false;
            if (!seenAttacks) return list.indexOf(attack) === index;
            if (seenAttacks.has(attack)) return false;
            seenAttacks.add(attack);
            return true;
        });
    }

    function getCompanionShockwaves(ctx) {
        try {
            if (ctx && typeof ctx.getShockwaves === "function") {
                var waves = ctx.getShockwaves();
                return Array.isArray(waves) ? waves : [];
            }
        } catch (e) {}
        return [];
    }

    function getGERAIFightSnapshot(ctx) {
        if (gerAIFightSnapshot && gerAIFightSnapshot.ctx === ctx) return gerAIFightSnapshot;
        gerAIFightSnapshot = {
            ctx: ctx,
            attacks: getAttackList(ctx),
            waves: getCompanionShockwaves(ctx)
        };
        return gerAIFightSnapshot;
    }

    // Shared geometry lets the 100 lightweight training agents evaluate the exact
    // attack shapes already understood by the primary GER dodge brain.
    window.MBGERTrainingThreatAt = companionThreatAt;

    function companionShockwaveThreat(wave, x, y, frames, alert, ctx) {
        if (!wave || wave.odenHit || !(Number(wave.damage) > 0)) return null;
        var futureFrames = Math.max(0, Number(frames) || 0);
        var remainingLife = Number(wave.life);
        if (Number.isFinite(remainingLife) && remainingLife > 0 && futureFrames >= remainingLife) return null;
        var radius = Math.max(0, Number(wave.radius) || 0) +
            Math.max(0, Number(wave.speed) || 0) * futureFrames;
        var distance = Math.hypot(x - (Number(wave.x) || 0), y - (Number(wave.y) || 0));
        var bodyRadius = window.__mbGERTrainingSwarmActive
            ? Math.max(20, getCompanionSize(null) * 1.3)
            : getCompanionHitboxRadius(ctx || getContext());
        var livingStoneShockwaveMode = isLivingStoneContext(ctx || getContext());
        var alertMargin = alert ? (livingStoneShockwaveMode ? 10 : 34) : 0;
        var limit = (Number(wave.width) || 5) * 0.7 + bodyRadius + alertMargin;
        var maximumRadius = Number(wave.maxRadius);
        if (Number.isFinite(maximumRadius) && radius > maximumRadius) return null;
        return Math.abs(distance - radius) < limit
            ? { x: Number(wave.x) || 0, y: Number(wave.y) || 0, axis: "point",
                distance: Math.abs(distance - radius), attack: wave }
            : null;
    }

    function getCompanionSize(ctx) {
        var size = Math.max(7, Number(state.heartSize) || 15);
        try {
            if (ctx && typeof ctx.getHeartSize === "function") {
                var playerSize = Number(ctx.getHeartSize());
                if (Number.isFinite(playerSize) && playerSize > 0) size = playerSize;
            }
        } catch (e) {}
        // In the player-teacher stage, mirror the player's exact size (including
        // the larger Super Living Stone heart). Keep normal companion sizing intact.
        // Never clamp away a boss-specific player-size modifier: the model follows the real soul size.
        return Math.max(7, size);
    }

    function getCompanionHitboxRadius(ctx) {
        // The old stand radius was max(20, size * 1.3). Keep the same
        // size scaling but reduce the effective collision radius by 40%.
        return Math.max(12, getCompanionSize(ctx) * 0.78);
    }

    function isLivingStoneContext(ctx) {
        return !!ctx && (ctx.type === "stone" || ctx.type === "stoneSuper");
    }

    function getLivingStoneGERMod(ctx, current) {
        if (!isLivingStoneContext(ctx)) return null;
        var mod = state.livingStoneMod;
        var at = Number(current) || now();
        if (!mod || !(Number(mod.until) > at)) {
            if (mod) state.livingStoneMod = null;
            return null;
        }
        return mod;
    }

    function getLivingStoneGERDamageMultiplier(ctx, isCombo) {
        var mod = getLivingStoneGERMod(ctx);
        if (!mod) return 1;
        if (mod.type === 1) return isCombo ? 1.5 : 2;
        if (mod.type === 5) return 1.25;
        return 1;
    }

    function getLivingStoneGERAttackCooldownMultiplier(ctx) {
        var mod = getLivingStoneGERMod(ctx);
        if (!mod) return 1;
        if (mod.type === 1) return 0.9;
        if (mod.type === 2) return 0.5;
        if (mod.type === 5) return 0.85;
        return 1;
    }

    function getLivingStoneGERMudaCooldownMultiplier(ctx) {
        var mod = getLivingStoneGERMod(ctx);
        if (!mod) return 1;
        if (mod.type === 2) return 0.75;
        if (mod.type === 5) return 0.9;
        return 1;
    }

    function getCompanionMovementSpeed(ctx) {
        var playerSpeed = 4.5;
        try {
            if (ctx && typeof ctx.getHeartSpeed === "function") {
                playerSpeed = Number(ctx.getHeartSpeed()) || playerSpeed;
            }
        } catch (e) {}
        // The previous 2x speed is reduced by 1.5: GER now moves at 4/3
        // of the player's current heart speed, including temporary boosts.
        var speed = Math.max(0.25, playerSpeed) * (4 / 3);
        var mod = getLivingStoneGERMod(ctx);
        if (mod && mod.type === 3) speed *= 0.85;
        if (mod && mod.type === 5) speed *= 1.35;
        return Math.max(0.5, speed);
    }

    window.MBGetGoldExperienceRequiemPosition = function () {
        var ctx = getContext();
        if (!isRequiemCompanionActive() || !isLivingStoneContext(ctx)) return null;
        getLivingStoneGERMod(ctx);
        return { x: Number(state.x) || 200, y: Number(state.y) || 360 };
    };

    window.MBGERApplyLivingStoneMod = function (mod) {
        var ctx = getContext();
        var modId = Number(mod && mod.id);
        if (!isRequiemCompanionActive() || !isLivingStoneContext(ctx) ||
            !Number.isInteger(modId) || modId < 1 || modId > 5) return false;
        var cleanMod = mod && typeof mod === "object" ? mod : {};
        var fallback = {
            1: { name: "ДРОБОВИК", icon: "🎯", color: "#ff8800" },
            2: { name: "САМОНАВЕДЕНИЕ", icon: "🧲", color: "#00d4ff" },
            3: { name: "ЩИТ", icon: "🛡️", color: "#2ecc71" },
            4: { name: "ОТРАЖЕНИЕ", icon: "🔷", color: "#00aaff" },
            5: { name: "ПЕРЕГРУЗКА", icon: "⚡", color: "#ffd700" }
        }[modId];
        var duration = 10000;
        var pickedAt = now();
        state.livingStoneMod = {
            type: modId,
            name: String(cleanMod.name || fallback.name),
            icon: String(cleanMod.icon || fallback.icon),
            color: String(cleanMod.color || fallback.color),
            startedAt: pickedAt,
            until: pickedAt + duration,
            duration: duration
        };
        toast("GER ПОЛУЧИЛ: " + state.livingStoneMod.icon + " " + state.livingStoneMod.name, state.livingStoneMod.color);
        spawnHitEffect(state.x, state.y, state.livingStoneMod.color);
        return true;
    };

    function moveLivingStoneSceneGER(ctx, targetX, targetY, frameScale) {
        var left = 12, right = 388, top = 8, bottom = 484;
        targetX = Math.max(left, Math.min(right, Number(targetX) || state.x));
        targetY = Math.max(top, Math.min(bottom, Number(targetY) || state.y));
        var dx = targetX - state.x, dy = targetY - state.y;
        var distance = Math.hypot(dx, dy);
        var scale = Math.max(0.35, Number(frameScale) || 1);
        var maxStep = Math.max(0.35, getCompanionMovementSpeed(ctx) * scale);
        var step = Math.min(distance, maxStep);
        var oldX = state.x, oldY = state.y;
        if (distance > 0.001 && step > 0) {
            state.x += dx / distance * step;
            state.y += dy / distance * step;
        }
        state.vx = (state.x - oldX) / scale;
        state.vy = (state.y - oldY) / scale;
        state.moveTargetX = targetX;
        state.moveTargetY = targetY;
    }

    function startLivingStoneScenePunch(current, targetX, targetY, interval, color) {
        if (current < (Number(state.livingStoneSceneNextPunchAt) || 0)) return false;
        targetX = Number(targetX);
        targetY = Number(targetY);
        if (!Number.isFinite(targetX) || !Number.isFinite(targetY)) return false;
        var dx = targetX - state.x, dy = targetY - state.y;
        var angle = Math.atan2(dy, dx);
        var duration = 270;
        state.punchHand = (Number(state.punchHand) || 1) * -1;
        state.punch = {
            targetX: targetX,
            targetY: targetY,
            angle: angle,
            side: state.punchHand,
            startedAt: current,
            duration: duration,
            sceneOnly: true
        };
        state.attackUntil = current + duration;
        state.attackType = "stoneScenePunch";
        state.facing = Math.cos(angle) < 0 ? -1 : 1;
        state.livingStoneSceneNextPunchAt = current + Math.max(duration + 60, Number(interval) || 480);
        if (!Array.isArray(state.punchEffects)) state.punchEffects = [];
        state.punchEffects.push({
            x: targetX, y: targetY, startedAt: current + 85,
            duration: 210, angle: angle, heavy: true,
            color: color || "#ffe08a"
        });
        if (state.punchEffects.length > 12) state.punchEffects.splice(0, state.punchEffects.length - 12);
        return true;
    }

    function updateLivingStoneGERAnimation(ctx, sceneInfo, playerX, playerY, frameScale, current) {
        var superScene = sceneInfo && sceneInfo.superScene ? sceneInfo.superScene : null;
        var isSuperScene = !!(superScene &&
            (superScene.phase === "intro" || superScene.phase === "chase" || superScene.phase === "escape"));
        var sceneName = isSuperScene ? "super:" + superScene.phase + ":" + String(superScene.escapeStage || "") :
            (sceneInfo.finalSceneActive ? "final:" + String(sceneInfo.finalPhase || "") :
                String(sceneInfo.state || "scene"));
        if (state.livingStoneSceneKey !== sceneName) {
            state.livingStoneSceneKey = sceneName;
            state.livingStoneSceneFrame = 0;
            state.livingStoneSceneNextPunchAt = current + (sceneName.indexOf("intro") !== -1 ? 650 : 260);
            if (state.punch && state.punch.sceneOnly) state.punch = null;
            state.combo = null;
            state.specialAttack = null;
            state.attackType = null;
            state.attackUntil = 0;
            state.trail = [];
        }
        state.livingStoneSceneFrame = Math.max(0, Number(state.livingStoneSceneFrame) || 0) +
            Math.max(0.2, Number(frameScale) || 1);
        var sceneFrame = state.livingStoneSceneFrame;

        var bossX = Number(sceneInfo.bossX);
        var bossY = Number(sceneInfo.bossY);
        if (isSuperScene) {
            bossX = Number(superScene.bossX);
            bossY = Number(superScene.bossY);
        }
        if (!Number.isFinite(bossX)) bossX = 200;
        if (!Number.isFinite(bossY)) bossY = 112;
        var heartX = Number(sceneInfo.playerX);
        var heartY = Number(sceneInfo.playerY);
        if (isSuperScene) {
            heartX = Number(superScene.playerX);
            heartY = Number(superScene.playerY);
        }
        if (!Number.isFinite(heartX)) heartX = Number(playerX) || 200;
        if (!Number.isFinite(heartY)) heartY = Number(playerY) || 400;

        var goalX = heartX + 38, goalY = heartY - 18;
        var punchX = null, punchY = null, punchInterval = 480;
        var shouldPunch = false, guarding = false, running = false;

        if (isSuperScene) {
            if (superScene.phase === "intro") {
                goalX = bossX + 58;
                goalY = bossY + 54;
                shouldPunch = sceneFrame > 16;
                punchX = bossX;
                punchY = bossY + 18;
                punchInterval = 780;
            } else if (superScene.phase === "chase") {
                var lanes = [70, 200, 330];
                var lane = Math.max(0, Math.min(2, Math.round(Number(superScene.chaseLane) || 0)));
                var jumpTimer = Math.max(0, Number(superScene.jumpTimer) || 0);
                var slideTimer = Math.max(0, Number(superScene.slideTimer) || 0);
                goalX = lanes[lane] - 25;
                goalY = 414 - (jumpTimer > 0 ? 20 : 0) + (slideTimer > 0 ? 13 : 0);
                running = true;
                guarding = jumpTimer > 0 || slideTimer > 0;
            } else {
                var escapeStage = String(superScene.escapeStage || "");
                if (escapeStage === "flee" || escapeStage === "runForward") {
                    goalX = heartX - 34;
                    goalY = heartY - 18;
                    running = true;
                    guarding = true;
                } else {
                    goalX = heartX + 38;
                    goalY = heartY - 16;
                    if (escapeStage === "stoneBarrier" || escapeStage === "blackHole" ||
                        escapeStage === "prison" || escapeStage === "breakBarrier") {
                        shouldPunch = true;
                        punchX = bossX;
                        punchY = Math.max(100, Math.min(350, bossY + 36));
                        punchInterval = 520;
                    }
                    guarding = true;
                }
            }
        } else if (sceneInfo.finalSceneActive) {
            var finalPhase = String(sceneInfo.finalPhase || "");
            if (finalPhase === "cracks") {
                goalX = bossX + 58; goalY = bossY + 45;
                shouldPunch = sceneFrame > 16; punchX = bossX; punchY = bossY;
                punchInterval = 700;
            } else if (finalPhase === "blackhole_appear") {
                goalX = heartX + 36; goalY = heartY - 8;
                if (sceneInfo.finalBlackHole) {
                    punchX = Number(sceneInfo.finalBlackHole.x);
                    punchY = Number(sceneInfo.finalBlackHole.y);
                    shouldPunch = sceneFrame > 50;
                    punchInterval = 900;
                }
                guarding = true;
            } else if (finalPhase === "pull_heart") {
                goalX = heartX + 30; goalY = heartY - 10;
                guarding = true;
                if (sceneInfo.finalBlackHole) {
                    punchX = Number(sceneInfo.finalBlackHole.x);
                    punchY = Number(sceneInfo.finalBlackHole.y);
                    shouldPunch = sceneFrame > 20;
                    punchInterval = 620;
                }
            } else if (finalPhase === "heart_gone") {
                goalX = 200; goalY = 250;
                guarding = true;
            } else {
                goalX = heartX + 38; goalY = heartY - 18;
                guarding = true;
            }
        } else {
            var cinematicPhase = String(sceneInfo.qteCinematicPhase || "");
            switch (String(sceneInfo.state || "")) {
                case "opening_intro":
                    goalX = bossX + 58;
                    goalY = bossY + 54;
                    shouldPunch = sceneFrame > 128;
                    punchX = bossX;
                    punchY = bossY + 18;
                    punchInterval = 900;
                    break;
                case "restore":
                    goalX = bossX + 56;
                    goalY = bossY + 38;
                    shouldPunch = true;
                    punchX = bossX;
                    punchY = bossY;
                    punchInterval = 560;
                    break;
                case "qte_intro":
                    goalX = bossX + 58;
                    goalY = bossY + 50;
                    shouldPunch = true;
                    punchX = bossX;
                    punchY = bossY + 18;
                    punchInterval = 1450;
                    break;
                case "qte_cinematic":
                    if (cinematicPhase === "grabbed") {
                        goalX = bossX - 56;
                        goalY = bossY + 48;
                        shouldPunch = true;
                        punchX = bossX - 8;
                        punchY = bossY + 32;
                        punchInterval = 620;
                    } else if (cinematicPhase === "flying") {
                        goalX = heartX - 38;
                        goalY = heartY - 16;
                        running = true;
                        guarding = true;
                    } else if (cinematicPhase === "angry") {
                        goalX = heartX - 38;
                        goalY = heartY - 18;
                        guarding = true;
                    } else if (cinematicPhase === "running_slow" || cinematicPhase === "running_fast") {
                        var runDirection = bossX < heartX ? -1 : 1;
                        goalX = heartX + runDirection * 34;
                        goalY = heartY - 16;
                        running = true;
                        guarding = cinematicPhase === "running_fast";
                    } else if (cinematicPhase === "punch") {
                        goalX = bossX + 62;
                        goalY = bossY + 46;
                        shouldPunch = true;
                        punchX = bossX;
                        punchY = bossY + 12;
                        punchInterval = 210;
                    }
                    break;
                case "qte_punch":
                    goalX = bossX + 60;
                    goalY = bossY + 45;
                    shouldPunch = true;
                    punchX = bossX;
                    punchY = bossY + 12;
                    punchInterval = 220;
                    break;
                case "qte_finish":
                    goalX = (heartX + bossX) * 0.5 + 28;
                    goalY = (heartY + bossY) * 0.5;
                    shouldPunch = true;
                    punchX = bossX;
                    punchY = bossY + 12;
                    punchInterval = 360;
                    guarding = true;
                    break;
                case "victory":
                    goalX = bossX + 58;
                    goalY = bossY + 44;
                    shouldPunch = sceneFrame < 50;
                    punchX = bossX;
                    punchY = bossY;
                    punchInterval = 680;
                    break;
                case "defeat":
                    goalX = heartX + 38;
                    goalY = heartY - 16;
                    guarding = true;
                    break;
                default:
                    goalX = heartX + 38;
                    goalY = heartY - 18;
                    guarding = true;
                    break;
            }
        }

        moveLivingStoneSceneGER(ctx, goalX, goalY, frameScale);
        state.heartSize = getCompanionSize(ctx);
        state.isDodging = guarding || running;
        state.dodgeFlashTimer = state.isDodging ? Math.max(Number(state.dodgeFlashTimer) || 0, 5) :
            Math.max(0, (Number(state.dodgeFlashTimer) || 0) - frameScale);

        if (state.punch && state.punch.sceneOnly &&
            current - Number(state.punch.startedAt) >= Number(state.punch.duration)) {
            state.punch = null;
            if (state.attackType === "stoneScenePunch") state.attackType = null;
        }
        if (shouldPunch && punchX !== null && punchY !== null) {
            startLivingStoneScenePunch(current, punchX, punchY, punchInterval,
                isSuperScene ? "#d8f6ff" : "#ffe08a");
        }
        if (state.trail) {
            state.trail.push({ x: state.x, y: state.y, life: 9 });
            if (state.trail.length > 8) state.trail.shift();
            for (var ti = state.trail.length - 1; ti >= 0; ti--) state.trail[ti].life -= frameScale;
            while (state.trail.length && state.trail[0].life <= 0) state.trail.shift();
        }
        updatePunchEffects(frameScale);
        stopMudaMusic();
    }

    function companionSegmentDistance(px, py, x1, y1, x2, y2) {
        var dx = x2 - x1, dy = y2 - y1, length2 = dx * dx + dy * dy;
        var t = length2 > 0 ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / length2)) : 0;
        return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
    }

    function companionPredictBounceAxis(position, velocity, frames, minimum, maximum, bounceBudget) {
        var p = Number(position) || 0;
        var v = Number(velocity) || 0;
        var remaining = Math.max(0, Number(frames) || 0);
        var hits = 0;
        if (!(remaining > 0) || Math.abs(v) < 0.0001 || maximum <= minimum) {
            return { position: p + v * remaining, active: true, bounces: 0 };
        }
        var budget = Number(bounceBudget);
        if (!Number.isFinite(budget)) budget = Infinity;
        for (var iteration = 0; iteration < 32 && remaining > 0.0001; iteration++) {
            var boundary = v > 0 ? maximum : minimum;
            var untilBoundary = (boundary - p) / v;
            if (untilBoundary < 0) untilBoundary = 0;
            if (untilBoundary >= remaining) {
                p += v * remaining;
                remaining = 0;
                break;
            }
            p = boundary;
            remaining -= untilBoundary;
            hits++;
            if (hits > budget) return { position: p, active: false, bounces: hits };
            v = -v;
        }
        return { position: p, active: true, bounces: hits };
    }

    // Oden-style threat recognition, expanded for the actual attacks of every boss.
    function trainingPlayerHitbox(ctx) {
        var fight = ctx || null;
        try {
            if (!fight && typeof window.getBossContext === "function") fight = window.getBossContext();
            if (fight && typeof fight.getHeartHitbox === "function") {
                var hitbox = Number(fight.getHeartHitbox());
                if (Number.isFinite(hitbox) && hitbox >= 0) return Math.max(0, hitbox);
            }
        } catch (e) {}
        return 4;
    }

    function companionThreatAt(attack, x, y, frames, alert, ctx) {
        if (!attack || attack.dioAggroNoPlayer || attack.dioStandHitOnce ||
            attack._mbGEIgnored || attack.state === "done") return null;

        var type = String(attack.type || attack.kind || "").toLowerCase();
        if (type === "healcircle" || attack.heal === true ||
            (Number(attack.healPercent) > 0 && type !== "rainbow" && attack.oneshot !== true)) return null;
        var t = Math.max(0, Number(frames) || 0);
        var namedWarning = type.indexOf("warning") !== -1 || type.indexOf("telegraph") !== -1;
        var descriptorLife = Number(attack._mbGELifeFrames);
        if (Number.isFinite(descriptorLife) && descriptorLife >= 0 && t >= descriptorLife) return null;
        // Timed warnings become live hazards once the future sample passes their
        // countdown. Some warning effects store that countdown in timer instead.
        var timedMark = type === "mark";
        var warningValue = attack.warningTimer !== undefined && attack.warningTimer !== null
            ? Number(attack.warningTimer)
            : (attack.warning !== undefined && attack.warning !== null
                ? Number(attack.warning) : ((namedWarning || timedMark) ? Number(attack.timer) : NaN));
        var namedWarningHasTimer = (namedWarning || timedMark) &&
            attack.timer !== undefined && attack.timer !== null &&
            Number.isFinite(Number(attack.timer));
        var hasWarningClockProperty =
            (attack.warningTimer !== undefined && attack.warningTimer !== null &&
                Number.isFinite(Number(attack.warningTimer))) ||
            (attack.warning !== undefined && attack.warning !== null &&
                Number.isFinite(Number(attack.warning))) ||
            namedWarningHasTimer;
        var hasTimedWarning = Number.isFinite(warningValue) && warningValue > 0;
        var warningFrames = hasTimedWarning ? warningValue : 0;
        var telegraph = attack.state === "windup" ||
            (attack.state === "warning" && (!hasWarningClockProperty || (hasTimedWarning && t < warningFrames))) ||
            (hasTimedWarning && t < warningFrames) ||
            (namedWarning && !hasWarningClockProperty && attack.state !== "active" && attack.state !== "done");
        if (telegraph && !alert) return null;
        var body = window.__mbGERTrainingSwarmActive
            ? Math.max(20, getCompanionSize(null) * 1.3)
            : getCompanionHitboxRadius(ctx || getContext());
        // The returning arena blade follows a two-pass quadratic Bezier curve.
        // Extrapolating its last velocity as a straight line misses the return pass.
        if (attack._mbGEPathModel === "arenaReturningBlade") {
            var bladeFutureAge = (Number(attack._mbGEAgeMs) || 0) + t * 16.667;
            if (bladeFutureAge < 0 || bladeFutureAge >= 2050) return null;
            var bladeOx = Number(attack.ox) || 0, bladeOy = Number(attack.oy) || 0;
            var bladeTx = Number(attack.tx) || 0, bladeTy = Number(attack.ty) || 0;
            var bladeCurveX = Number(attack.curveX) || 0, bladeCurveY = Number(attack.curveY) || 0;
            var bladeU, bladeOne, bladeX, bladeY;
            if (bladeFutureAge <= 900) {
                bladeU = Math.max(0, Math.min(1, bladeFutureAge / 900));
                bladeOne = 1 - bladeU;
                bladeX = bladeOne * bladeOne * bladeOx +
                    2 * bladeOne * bladeU * (bladeOx + (bladeTx - bladeOx) * 0.5 + bladeCurveX) +
                    bladeU * bladeU * bladeTx;
                bladeY = bladeOne * bladeOne * bladeOy +
                    2 * bladeOne * bladeU * (bladeOy + (bladeTy - bladeOy) * 0.5 + bladeCurveY) +
                    bladeU * bladeU * bladeTy;
            } else {
                bladeU = Math.max(0, Math.min(1, (bladeFutureAge - 900) / 1150));
                bladeOne = 1 - bladeU;
                bladeX = bladeOne * bladeOne * bladeTx +
                    2 * bladeOne * bladeU * (bladeOx + (bladeTx - bladeOx) * 0.5 - bladeCurveX * 1.35) +
                    bladeU * bladeU * bladeOx;
                bladeY = bladeOne * bladeOne * bladeTy +
                    2 * bladeOne * bladeU * (bladeOy + (bladeTy - bladeOy) * 0.5 - bladeCurveY * 1.35) +
                    bladeU * bladeU * bladeOy;
            }
            var bladeDistance = Math.hypot(x - bladeX, y - bladeY);
            var bladeLimit = 34 + body + (alert ? 38 : 0);
            return bladeDistance < bladeLimit
                ? { x: bladeX, y: bladeY, axis: "point", distance: bladeDistance,
                    limit: bladeLimit, attack: attack }
                : null;
        }
        var livingStoneThreatMode = isLivingStoneContext(ctx || getContext());
        var padding = alert ? (livingStoneThreatMode ? 10 : 38) : 0;

        if (type === "predict") {
            var predictRemaining = Math.max(0, 58 - (Number(attack.timer) || 0));
            var predictDistance = Math.hypot(x - (Number(attack.x) || 0), y - (Number(attack.y) || 0));
            var predictRadius = Math.max(5, Number(attack.radius) || 27) + body + padding;
            if (attack.active !== true && t < predictRemaining) {
                return alert && predictDistance < predictRadius
                    ? { x: Number(attack.x) || 0, y: Number(attack.y) || 0,
                        axis: "point", distance: predictDistance, attack: attack }
                    : null;
            }
            if (t > predictRemaining + 1 || (attack.active === true && t > 0)) return null;
            return predictDistance < predictRadius
                ? { x: Number(attack.x) || 0, y: Number(attack.y) || 0,
                    axis: "point", distance: predictDistance, attack: attack }
                : null;
        }

        if (type === "fatetrace") {
            if (attack.phase !== "rewind" || !Array.isArray(attack.path) || attack.path.length < 2) return null;
            var tracePath = attack.path;
            var traceCurrentFrame = Number(attack._mbGECurrentFrame) || 0;
            var traceFutureFrame = traceCurrentFrame + t;
            var traceDuration = Math.max(1, Number(attack.rewindDuration) || 108);
            var traceRemaining = Math.max(0, Number(attack.timer) || 0);
            var traceProgress = Math.max(0, Math.min(1, 1 - Math.max(0, traceRemaining - t) / traceDuration));
            var traceSegmentIndex = Math.max(0, Math.min(tracePath.length - 2,
                Math.floor(traceProgress * (tracePath.length - 1))));
            var traceHotUntil = attack.hotUntil || {};
            var traceBest = null;
            for (var traceIndex = 0; traceIndex < tracePath.length - 1; traceIndex++) {
                var traceActiveUntil = Number(traceHotUntil[traceIndex]) || 0;
                var traceWillActivate = traceIndex === traceSegmentIndex ||
                    traceIndex === traceSegmentIndex + 1;
                if (traceActiveUntil <= traceFutureFrame && !traceWillActivate) continue;
                var traceStart = tracePath[traceIndex], traceEnd = tracePath[traceIndex + 1];
                if (!traceStart || !traceEnd) continue;
                var traceDistance = companionSegmentDistance(x, y,
                    Number(traceStart.x) || 0, Number(traceStart.y) || 0,
                    Number(traceEnd.x) || 0, Number(traceEnd.y) || 0);
                if (traceDistance < 7 + body + padding &&
                    (!traceBest || traceDistance < traceBest.distance)) {
                    traceBest = {
                        x: (Number(traceStart.x) + Number(traceEnd.x)) * 0.5,
                        y: (Number(traceStart.y) + Number(traceEnd.y)) * 0.5,
                        axis: "segment", distance: traceDistance, attack: attack
                    };
                }
            }
            return traceBest;
        }

        if (type === "boomerang") {
            var boomX = Number(attack.x) || 0, boomY = Number(attack.y) || 0;
            var boomVx = Number(attack.vx) || 0, boomVy = Number(attack.vy) || 0;
            var boomTimer = Math.max(0, Number(attack.timer) || 0);
            var boomTurnAt = Math.max(1, Number(attack.turnAt) || 56);
            var boomLife = Number(attack.life);
            if (Number.isFinite(boomLife) && boomLife >= 0 && t >= boomLife) return null;
            var boomBoss = null;
            try { boomBoss = ctx && typeof ctx.getBossPosition === "function" ? ctx.getBossPosition() : null; } catch (e) {}
            var boomBossX = Number(boomBoss && boomBoss.x);
            var boomBossY = Number(boomBoss && boomBoss.y);
            if (!Number.isFinite(boomBossX) || !Number.isFinite(boomBossY)) {
                boomBossX = boomX; boomBossY = boomY;
            }
            var boomSteps = Math.min(180, Math.ceil(Math.max(0, t)));
            for (var boomStep = 0; boomStep < boomSteps; boomStep++) {
                if (attack.stage === "return" || boomTimer + boomStep + 1 >= boomTurnAt) {
                    var boomDx = boomBossX - boomX, boomDy = boomBossY - boomY;
                    var boomLength = Math.max(1, Math.hypot(boomDx, boomDy));
                    boomVx += boomDx / boomLength * 0.28;
                    boomVy += boomDy / boomLength * 0.28;
                    var boomSpeed = Math.hypot(boomVx, boomVy);
                    if (boomSpeed > 5.2) {
                        boomVx = boomVx / boomSpeed * 5.2;
                        boomVy = boomVy / boomSpeed * 5.2;
                    }
                }
                boomX += boomVx;
                boomY += boomVy;
            }
            var boomDistance = Math.hypot(x - boomX, y - boomY);
            var boomRadius = Math.max(5, Number(attack.size) || 15) + body + padding;
            return boomDistance < boomRadius
                ? { x: boomX, y: boomY, axis: "point",
                    distance: boomDistance, limit: boomRadius, attack: attack }
                : null;
        }

        if (type === "mark") {
            var markX = Number(attack.x) || 0, markY = Number(attack.y) || 0;
            var markDistance = Math.hypot(x - markX, y - markY);
            var markRadius = Math.max(8, Number(attack.radius) || 26) + body + padding;
            var markDelay = attack.burst ? 0 : Math.max(0, Number(attack.timer) || 0);
            if (!attack.burst && t < markDelay) {
                return alert && markDistance < markRadius
                    ? { x: markX, y: markY, axis: "point",
                        distance: markDistance, radius: markRadius, attack: attack }
                    : null;
            }
            var markLife = attack.burst ? Math.max(0, Number(attack.life) || 0) : 18;
            if (t - markDelay >= markLife) return null;
            return markDistance < markRadius
                ? { x: markX, y: markY, axis: "point",
                    distance: markDistance, radius: markRadius, attack: attack }
                : null;
        }
        var ax = Number.isFinite(Number(attack.x)) ? Number(attack.x) : Number(attack.targetX);
        var ay = Number.isFinite(Number(attack.y)) ? Number(attack.y) : Number(attack.targetY);
        if (!Number.isFinite(ax)) ax = Number(attack.originX);
        if (!Number.isFinite(ay)) ay = Number(attack.originY);

        var velocityScale = Number(attack._mbGEVelocityScale);
        if (!Number.isFinite(velocityScale) || velocityScale <= 0) velocityScale = 1;
        var rawVx = Number(attack.vx);
        var rawVy = Number(attack.vy);
        if (!Number.isFinite(rawVx)) rawVx = Number(attack.spd) || 0;
        if (!Number.isFinite(rawVy)) rawVy = Number(attack.spdY) || 0;
        var vx = rawVx * velocityScale;
        var vy = rawVy * velocityScale;
        var declaredSpeed = Number(attack.speed);
        var predictedSpeed = Number.isFinite(declaredSpeed) && declaredSpeed > 0
            ? declaredSpeed * velocityScale : Math.hypot(vx, vy);
        var motionFrames = Math.max(0, t - warningFrames);
        if (type === "stone_spike" || type === "greenstrike" || type === "boulder") {
            motionFrames = Math.max(0, motionFrames - Math.max(0, Number(attack.delay) || 0));
        }
        var baseAx = Number.isFinite(ax) ? ax : 0;
        var baseAy = Number.isFinite(ay) ? ay : 0;
        var shiftX = 0, shiftY = 0;
        if (!telegraph && motionFrames > 0) {
            var accelX = Number(attack.accelerationX);
            if (!Number.isFinite(accelX)) accelX = Number(attack.accelX) || 0;
            var accelY = Number(attack.accelerationY);
            if (!Number.isFinite(accelY)) accelY = Number(attack.accelY) || 0;
            var gravity = Number(attack.gravity) || 0;
            accelY += gravity;

            var turnRate = Number(attack.turnRate);
            if (!Number.isFinite(turnRate)) turnRate = Number(attack.angularVelocity) || 0;
            var homing = attack.homing === true || attack.tracking === true ||
                attack.isHoming === true || type.indexOf("homing") !== -1 ||
                type.indexOf("guided") !== -1;
            var hasHomingTarget = Number.isFinite(Number(attack.targetX)) &&
                Number.isFinite(Number(attack.targetY));
            var isPlayerHoming = attack.homingTarget === "player" ||
                attack.homingTarget === "heart" || attack.targetType === "player" ||
                (type.indexOf("homing") !== -1 && !hasHomingTarget);
            if (isPlayerHoming && ctx && typeof ctx.getHeartX === "function" &&
                typeof ctx.getHeartY === "function") {
                var trackedX = Number(ctx.getHeartX());
                var trackedY = Number(ctx.getHeartY());
                if (Number.isFinite(trackedX) && Number.isFinite(trackedY)) {
                    attack = Object.assign({}, attack, { targetX: trackedX, targetY: trackedY });
                    hasHomingTarget = true;
                }
            }

            if (homing && hasHomingTarget) {
                var aimDx = Number(attack.targetX) - baseAx;
                var aimDy = Number(attack.targetY) - baseAy;
                var aimDistance = Math.hypot(aimDx, aimDy);
                var projectileSpeed = Math.max(0.1, predictedSpeed || 1);
                var travel = Math.min(Math.max(0, aimDistance), projectileSpeed * motionFrames);
                if (aimDistance > 0.001) {
                    shiftX = aimDx / aimDistance * travel;
                    shiftY = aimDy / aimDistance * travel;
                }
            } else if (Math.abs(turnRate) > 0.00001 && Math.hypot(vx, vy) > 0.001) {
                var curveSpeed = Math.max(0.1, predictedSpeed || Math.hypot(vx, vy));
                var curveAngle = Math.atan2(vy, vx);
                var curveSteps = Math.max(1, Math.min(30, Math.ceil(motionFrames / 3)));
                var curveStep = motionFrames / curveSteps;
                for (var curveIndex = 0; curveIndex < curveSteps; curveIndex++) {
                    curveAngle += turnRate * curveStep;
                    vx = Math.cos(curveAngle) * curveSpeed;
                    vy = Math.sin(curveAngle) * curveSpeed;
                    shiftX += vx * curveStep + 0.5 * accelX * curveStep * curveStep;
                    shiftY += vy * curveStep + 0.5 * accelY * curveStep * curveStep;
                    vx += accelX * curveStep;
                    vy += accelY * curveStep;
                    var acceleratedSpeed = Math.hypot(vx, vy);
                    var maxProjectileSpeed = (Number(attack.maxSpeed) || 0) * velocityScale;
                    if (maxProjectileSpeed > 0 && acceleratedSpeed > maxProjectileSpeed) {
                        vx = vx / acceleratedSpeed * maxProjectileSpeed;
                        vy = vy / acceleratedSpeed * maxProjectileSpeed;
                    }
                }
            } else {
                var bounceSize = Math.max(4, Number(attack.size) ||
                    (Number(attack.radius) > 0 ? Number(attack.radius) * 2 : 20));
                var bounceBudget = Number(attack.bouncesLeft);
                if (!Number.isFinite(bounceBudget)) {
                    var bounceCount = Math.max(0, Number(attack.bounces) || 0);
                    if (type === "plate") bounceBudget = 3 - bounceCount;
                    else if (type === "boulder") bounceBudget = 2 - bounceCount;
                    else if (type === "greenstrike" && attack.greenStyle === "ricochet") bounceBudget = 1 - bounceCount;
                    else if (type === "greenstrike" && attack.greenStyle === "verticalricochet") bounceBudget = 3 - bounceCount;
                    else bounceBudget = attack.bouncesLeft === Infinity ? Infinity : 0;
                }
                if (bounceBudget > 0 || attack.bouncesLeft === Infinity) {
                    var bounceMinX = Number.isFinite(Number(attack._mbGEBounceMinX))
                        ? Number(attack._mbGEBounceMinX) : (type === "plate" || type === "boulder" ? 15 : 4);
                    var bounceMaxX = Number.isFinite(Number(attack._mbGEBounceMaxX))
                        ? Number(attack._mbGEBounceMaxX) : (type === "plate" || type === "boulder" ? 385 : 396 - bounceSize);
                    var bounceMinY = Number.isFinite(Number(attack._mbGEBounceMinY))
                        ? Number(attack._mbGEBounceMinY) : (type === "plate" ? 75 : (type === "boulder" ? 70 : 4));
                    var bounceMaxY = Number.isFinite(Number(attack._mbGEBounceMaxY))
                        ? Number(attack._mbGEBounceMaxY) : (type === "plate" ? 475 : (type === "boulder" ? 478 : 496 - bounceSize));
                    var bouncedX = companionPredictBounceAxis(baseAx, vx, motionFrames,
                        bounceMinX, bounceMaxX, bounceBudget);
                    var remainingBounces = Math.max(0, bounceBudget - bouncedX.bounces);
                    var bouncedY = companionPredictBounceAxis(baseAy, vy, motionFrames,
                        bounceMinY, bounceMaxY, remainingBounces);
                    if (!bouncedX.active || !bouncedY.active ||
                        bouncedX.bounces + bouncedY.bounces > bounceBudget) return null;
                    shiftX = bouncedX.position - baseAx;
                    shiftY = bouncedY.position - baseAy;
                } else {
                    shiftX = vx * motionFrames + accelX * motionFrames * (motionFrames + 1) * 0.5;
                    shiftY = vy * motionFrames + accelY * motionFrames * (motionFrames + 1) * 0.5;
                }
            }
            ax = baseAx + shiftX;
            ay = baseAy + shiftY;
        }
        if (!Number.isFinite(ax)) ax = x;
        if (!Number.isFinite(ay)) ay = y;

        // Kaido's slash/roar bolts are moving circles, not infinitely tall vertical beams.
        // Their real hit radius and per-second velocity are supplied by the boss context.
        if (attack._mbGEProjectile === true) {
            var projectileHitRadius = Math.max(3, Number(attack.hitRadius) ||
                Number(attack.size) * 0.5 || 8);
            var projectileDistance = Math.hypot(x - ax, y - ay);
            return projectileDistance < projectileHitRadius + body + padding
                ? { x: ax, y: ay, axis: "point", distance: projectileDistance,
                    limit: projectileHitRadius + body + padding, attack: attack }
                : null;
        }

        // Arena bombs are harmlessly small while counting down, then expand
        // into a damaging circle over 35 frames. Predict the blast rather than
        // treating the fuse timer as projectile motion.
        if (type === "bomb") {
            var bombFuse = Number(attack.timer);
            if (!Number.isFinite(bombFuse)) return null;
            var bombMaxRadius = Math.max(18, Number(attack.maxRadius) || 40);
            var bombDistance = Math.hypot(x - ax, y - ay);
            if (bombFuse > 0 && t < bombFuse) {
                return alert && bombDistance < bombMaxRadius + body + padding
                    ? { x: ax, y: ay, axis: "point", distance: bombDistance,
                        radius: bombMaxRadius, attack: attack }
                    : null;
            }
            var bombElapsed = bombFuse > 0 ? t - bombFuse : -bombFuse + t;
            if (bombElapsed < 0 || bombElapsed >= 35) return null;
            var bombRadius = bombMaxRadius * Math.max(0, Math.min(1, bombElapsed / 35));
            return bombDistance < bombRadius + body + padding
                ? { x: ax, y: ay, axis: "point", distance: bombDistance,
                    radius: bombRadius, attack: attack }
                : null;
        }

        // Expanding filled circles are used by artillery blasts, acid pools and
        // other arena hazards. Unlike rings, every point inside the radius is unsafe.
        if (type === "expandingcircle") {
            var circleLife = Number(attack.life);
            if (Number.isFinite(circleLife) && circleLife > 0 && t >= circleLife) return null;
            var circleDistance = Math.hypot(x - ax, y - ay);
            var warningRadius = Math.max(Number(attack.warningRadius) || 0,
                Number(attack.maxRadius) || 0, Number(attack.radius) || 0);
            if (warningFrames > t) {
                return alert && circleDistance < warningRadius + body + padding
                    ? { x: ax, y: ay, axis: "point", distance: circleDistance,
                        radius: warningRadius, attack: attack }
                    : null;
            }
            var expansionElapsed = Math.max(0, t - warningFrames);
            var expansionRadius = Math.max(0, Number(attack.radius) || 0) +
                Math.max(0, Number(attack.growth) || 0) * expansionElapsed;
            var expansionMax = Number(attack.maxRadius);
            if (Number.isFinite(expansionMax) && expansionMax > 0) {
                expansionRadius = Math.min(expansionRadius, expansionMax);
            }
            return circleDistance < expansionRadius + body + padding
                ? { x: ax, y: ay, axis: "point", distance: circleDistance,
                    radius: expansionRadius, attack: attack }
                : null;
        }

        // Undertale arena squares and danger markers are stored by their top-left
        // corner and collide as rectangles, not centre-based circles.
        if (type === "square" || type === "danger") {
            var arenaSize = Math.max(4, Number(attack.size) || 20);
            var squareCenterX = ax + arenaSize * 0.5;
            var squareCenterY = ay + arenaSize * 0.5;
            if (Math.abs(x - squareCenterX) < arenaSize * 0.5 + body + padding &&
                Math.abs(y - squareCenterY) < arenaSize * 0.5 + body + padding) {
                return { x: squareCenterX, y: squareCenterY, axis: "rect",
                    distance: Math.hypot(x - squareCenterX, y - squareCenterY), attack: attack };
            }
            return null;
        }
        // Basic arena swords collide as circles with half their displayed size.
        if (type === "sword") {
            var swordDistance = Math.hypot(x - ax, y - ay);
            var swordLimit = Math.max(5, Number(attack.size) * 0.5 || 12) + body + padding;
            return swordDistance < swordLimit
                ? { x: ax, y: ay, axis: "point", distance: swordDistance,
                    limit: swordLimit, attack: attack }
                : null;
        }

        if (type === "gravity_stone" &&
            Number.isFinite(Number(attack.wellX)) && Number.isFinite(Number(attack.wellY))) {
            var wellDx = Number(attack.wellX) - ax;
            var wellDy = Number(attack.wellY) - ay;
            var wellProgress = Math.min(0.92, motionFrames / 155);
            ax += wellDx * wellProgress;
            ay += wellDy * wellProgress;
        }
        if (!Number.isFinite(ax)) ax = x;
        if (!Number.isFinite(ay)) ay = y;

        if (type === "gravity_well") {
            var wellInfluenceRadius = Math.max(180, Number(attack.maxRadius) || 0);
            var wellDistance = Math.hypot(x - ax, y - ay);
            if (wellDistance < wellInfluenceRadius + body + padding) {
                return { x: ax, y: ay, axis: "point", distance: wellDistance,
                    radius: wellInfluenceRadius, attack: attack };
            }
            return null;
        }
        if (type === "boss_dash" &&
            Number.isFinite(Number(attack.targetX)) && Number.isFinite(Number(attack.targetY))) {
            var dashDistance = companionSegmentDistance(x, y, ax, ay,
                Number(attack.targetX), Number(attack.targetY));
            var dashLimit = Math.max(24, Number(attack.size) || 42) * 0.5 + body + padding;
            if (dashDistance < dashLimit) {
                return { x: (ax + Number(attack.targetX)) * 0.5,
                    y: (ay + Number(attack.targetY)) * 0.5,
                    axis: "segment", distance: dashDistance, attack: attack };
            }
            return null;
        }

        var width = Math.max(6, Number(attack.width) || Number(attack.thickness) || 14);
        var height = Math.max(0, Number(attack.height) || Number(attack.currentHeight) || 0);
        // Every segment and path below uses the same predicted displacement as the projectile centre.
        // Delayed attacks retain their original location until their delay expires.
        var shiftX = telegraph ? 0 : (ax - baseAx);
        var shiftY = telegraph ? 0 : (ay - baseAy);

        // Antispiralshchik stores attack kinds in "kind" and warning counters in "warning".
        if (type === "sweep" || type === "barrierlaser") {
            var sweepOrientation = String(attack.orientation || "horizontal").toLowerCase();
            var sweepThickness = Math.max(12, Number(attack.thickness) || Number(attack.width) || 22);
            if (sweepOrientation === "vertical") {
                var sweepX = Number(attack.x);
                if (Number.isFinite(sweepX) && Math.abs(x - sweepX) < sweepThickness * 0.5 + body + padding) {
                    return { x: sweepX, y: y, axis: "vertical", distance: Math.abs(x - sweepX), attack: attack };
                }
            } else {
                var sweepY = Number(attack.y);
                if (Number.isFinite(sweepY) && Math.abs(y - sweepY) < sweepThickness * 0.5 + body + padding) {
                    return { x: x, y: sweepY, axis: "horizontal", distance: Math.abs(y - sweepY), attack: attack };
                }
            }
            return null;
        }
        if (type === "zonelaser") {
            var zoneHeight = Math.max(30, Number(attack.height) || 80);
            var zoneDistance = Math.max(0, Number(attack.sweepDistance) || 0) *
                Math.min(1, Math.max(0, t - warningFrames) / 30);
            var zone = String(attack.zone || "").toLowerCase();
            var inZone = zone === "lower"
                ? y >= 500 - zoneHeight - zoneDistance - body - padding
                : zone === "upper"
                    ? y <= zoneHeight + zoneDistance + body + padding
                    : false;
            if (inZone) {
                var zoneY = zone === "lower" ? 500 - zoneHeight * 0.5 : zoneHeight * 0.5;
                return { x: x, y: zoneY, axis: "horizontal", distance: Math.abs(y - zoneY), attack: attack };
            }
            return null;
        }
        // Whitebeard's Hell Fire is aimed at a fixed ground point and then
        // expands into a large blast. Its live vx/vy are zero, so generic linear
        // projectile prediction would leave GER standing in the impact zone.
        if (type === "hell_fire") {
            var fireTargetX = Number(attack.targetX);
            var fireTargetY = Number(attack.targetY);
            if (!Number.isFinite(fireTargetX) || !Number.isFinite(fireTargetY)) return null;
            if (attack.state === "flying") {
                var fireDx = fireTargetX - baseAx;
                var fireDy = fireTargetY - baseAy;
                var fireDistance = Math.max(0.001, Math.hypot(fireDx, fireDy));
                var fireSpeed = Math.max(0.1, Number(attack.speed) || 3.8);
                var fireArrival = fireDistance / fireSpeed;
                if (t >= fireArrival) {
                    var fireBlastElapsed = t - fireArrival;
                    if (fireBlastElapsed >= 50) return null;
                    var fireBlastRadius = 70 * Math.max(0, Math.min(1, fireBlastElapsed / 50));
                    var fireBlastDistance = Math.hypot(x - fireTargetX, y - fireTargetY);
                    return fireBlastDistance < fireBlastRadius + body + padding
                        ? { x: fireTargetX, y: fireTargetY, axis: "point",
                            distance: fireBlastDistance, radius: fireBlastRadius, attack: attack }
                        : null;
                }
                var fireX = baseAx + fireDx / fireDistance * fireSpeed * t;
                var fireY = baseAy + fireDy / fireDistance * fireSpeed * t;
                var fireProjectileDistance = Math.hypot(x - fireX, y - fireY);
                var fireProjectileLimit = Math.max(8, Number(attack.size) || 25) + body + padding;
                return fireProjectileDistance < fireProjectileLimit
                    ? { x: fireX, y: fireY, axis: "point",
                        distance: fireProjectileDistance, limit: fireProjectileLimit, attack: attack }
                    : null;
            }
            if (attack.state === "exploding") {
                var fireExplosionRemaining = Math.max(0, Number(attack.explosionTimer) || 0);
                if (t >= fireExplosionRemaining) return null;
                var fireExplosionRadius = 70 * Math.max(0,
                    Math.min(1, (50 - Math.max(0, fireExplosionRemaining - t)) / 50));
                var fireExplosionDistance = Math.hypot(x - ax, y - ay);
                return fireExplosionDistance < fireExplosionRadius + body + padding
                    ? { x: ax, y: ay, axis: "point",
                        distance: fireExplosionDistance, radius: fireExplosionRadius, attack: attack }
                    : null;
            }
            return null;
        }

        // Gura's marked crack zone becomes a growing damaging circle after its
        // warning. Treat the full marked radius as an early warning, then predict
        // the actual expanding hit radius frame by frame.
        if (type === "gura_crack") {
            var crackX = Number.isFinite(Number(attack.x)) ? Number(attack.x) : ax;
            var crackY = Number.isFinite(Number(attack.y)) ? Number(attack.y) : ay;
            var crackDistance = Math.hypot(x - crackX, y - crackY);
            var crackMaxRadius = Math.max(10, Number(attack.maxRadius) || 85);
            if (attack.state === "warning") {
                var crackWarningRemaining = Math.max(0, Number(attack.warningTimer) || 0);
                if (t < crackWarningRemaining) {
                    return alert && crackDistance < crackMaxRadius + body + padding
                        ? { x: crackX, y: crackY, axis: "point",
                            distance: crackDistance, radius: crackMaxRadius, attack: attack }
                        : null;
                }
                var crackActiveElapsed = t - crackWarningRemaining;
                if (crackActiveElapsed >= Math.max(1, Number(attack.maxActive) || 20)) return null;
                var crackWarningRadius = crackMaxRadius *
                    Math.max(0, Math.min(1, crackActiveElapsed /
                        Math.max(1, Number(attack.maxActive) || 20)));
                return crackDistance < crackWarningRadius * 0.85 + body + padding
                    ? { x: crackX, y: crackY, axis: "point",
                        distance: crackDistance, radius: crackWarningRadius, attack: attack }
                    : null;
            }
            if (attack.state === "active") {
                var crackActiveLimit = Math.max(1, Number(attack.maxActive) || 20);
                var crackCurrentRadius = Math.max(0, Number(attack.radius) || 0);
                var crackGrowth = crackMaxRadius / crackActiveLimit;
                var crackPredictedRadius = Math.min(crackMaxRadius, crackCurrentRadius + crackGrowth * t);
                if (t > Math.max(0, Number(attack.activeTimer) || 0)) return null;
                return crackDistance < crackPredictedRadius * 0.85 + body + padding
                    ? { x: crackX, y: crackY, axis: "point",
                        distance: crackDistance, radius: crackPredictedRadius, attack: attack }
                    : null;
            }
            return null;
        }

        if (type === "mark" || type === "well") {
            var areaRadius = Math.max(8, Number(attack.radius) || (type === "well" ? 84 : 26));
            var areaDistance = Math.hypot(x - ax, y - ay);
            var areaPadding = type === "well" ? body + (alert ? 24 : 0) : body + padding;
            if (areaDistance < areaRadius + areaPadding) {
                return { x: ax, y: ay, axis: "point", distance: areaDistance, attack: attack };
            }
            return null;
        }
        if (type === "spike") {
            var spikeX = Number(attack.x);
            var spikeHeight = Math.max(Number(attack.height) || 0, Number(attack.maxHeight) || 0);
            var spikeWidth = Math.max(12, Number(attack.width) || Number(attack.size) || 20);
            if (attack.wallSide === "left" || attack.wallSide === "right") {
                var wallExtent = Math.max(0, Number(attack.height) || 0);
                var wallLaneDistance = Math.abs(y - ay);
                var insideWall = attack.wallSide === "left"
                    ? x < wallExtent + body + padding
                    : x > 400 - wallExtent - body - padding;
                if (insideWall && wallLaneDistance < 24 + body + padding) {
                    return { x: attack.wallSide === "left" ? wallExtent * 0.5 : 400 - wallExtent * 0.5,
                        y: ay, axis: "rect", distance: wallLaneDistance, attack: attack };
                }
                return null;
            }
            var spikeTop = 500 - spikeHeight;
            if (Number.isFinite(spikeX) && Math.abs(x - spikeX) < spikeWidth * 0.5 + body + padding &&
                y >= spikeTop - body - padding) {
                return { x: spikeX, y: spikeTop, axis: "vertical", distance: Math.abs(x - spikeX), attack: attack };
            }
            return null;
        }

        // Oden's special handling for Roger and Whitebeard warnings.
        if (type === "roger_slash") {
            var rAxis = attack.direction === "horizontal" ? "horizontal" : "vertical";
            var rLine = rAxis === "horizontal" ? Number(attack.y) : Number(attack.x);
            var rLimit = (Number(attack.width) || 58) * 0.5 + body + padding + (telegraph ? 18 : 0);
            if (Number.isFinite(rLine)) {
                var rDist = rAxis === "horizontal" ? Math.abs(y - rLine) : Math.abs(x - rLine);
                if (rDist < rLimit) return { x: rAxis === "horizontal" ? x : rLine,
                    y: rAxis === "horizontal" ? rLine : y, axis: rAxis, distance: rDist, attack: attack };
            }
            return null;
        }
        if (type === "roger_cross") {
            var cAxis = attack.dir === "vertical" ? "vertical" : "horizontal";
            var cLine = cAxis === "vertical" ? Number(attack.x) : Number(attack.y);
            var cLimit = (Number(attack.width) || 78) * 0.35 + body + padding + (telegraph ? 18 : 0);
            if (Number.isFinite(cLine)) {
                var cDist = cAxis === "vertical" ? Math.abs(x - cLine) : Math.abs(y - cLine);
                if (cDist < cLimit) return { x: cAxis === "vertical" ? cLine : x,
                    y: cAxis === "vertical" ? y : cLine, axis: cAxis, distance: cDist, attack: attack };
            }
            return null;
        }
        if (type === "wb_giant_rock_warning") {
            var rockLine = Number(attack.targetX !== undefined ? attack.targetX : attack.x);
            if (Number.isFinite(rockLine) && Math.abs(x - rockLine) < 22 + body + padding) {
                return { x: rockLine, y: y, axis: "vertical", distance: Math.abs(x - rockLine), attack: attack };
            }
            return null;
        }
        if (type === "wb_combo_gate_warning") {
            var gateTargetY = Number(attack.targetY);
            for (var gi = 0; gi < 2; gi++) {
                var gateY = gateTargetY + (gi === 0 ? -24 : 24);
                if (Number.isFinite(gateY) && Math.abs(y - gateY) < 15 + body + padding) {
                    return { x: x, y: gateY, axis: "horizontal", distance: Math.abs(y - gateY), attack: attack };
                }
            }
            return null;
        }
        if (type === "wb_attack_telegraph") {
            var attackId = Number(attack.attackId), attackKind = attack.attackKind || "normal";
            var columns = Array.isArray(attack.columns) ? attack.columns : [];
            if ((attackKind === "normal" && (attackId === 0 || attackId === 5)) ||
                (attackKind === "super" && attackId === 0)) {
                for (var col = 0; col < columns.length; col++) {
                    if (Math.abs(x - Number(columns[col])) < 20 + body + padding) {
                        return { x: Number(columns[col]), y: y, axis: "vertical",
                            distance: Math.abs(x - Number(columns[col])), attack: attack };
                    }
                }
            }
            if (attackKind === "normal" && [2, 3, 7].indexOf(attackId) !== -1) {
                var targetLane = Number(attack.targetY);
                if (Number.isFinite(targetLane) && Math.abs(y - targetLane) < 18 + body + padding) {
                    return { x: x, y: targetLane, axis: "horizontal", distance: Math.abs(y - targetLane), attack: attack };
                }
            }
            if (attackKind === "normal" && attackId === 1) {
                var ox = Number(attack.originX) || Number(attack.x) || 320;
                var oy = Number(attack.originY) || Number(attack.y) || 120;
                var od = Math.hypot(x - ox, y - oy);
                if (od < 76 + body + padding) return { x: ox, y: oy, axis: "point", distance: od, attack: attack };
            }
            if (Number.isFinite(Number(attack.targetX)) &&
                Math.abs(x - Number(attack.targetX)) < 30 + body + padding) {
                return { x: Number(attack.targetX), y: Number(attack.targetY) || y,
                    axis: "vertical", distance: Math.abs(x - Number(attack.targetX)), attack: attack };
            }
            return null;
        }
        if (type === "wb_center_wave") {
            var waveY = Number(attack.y) - (Number(attack.speed) || 3.4) * t;
            var halfH = (Number(attack.height) || 92) * 0.5 + body + padding;
            if (Math.abs(x - 200) < (Number(attack.width) || 400) * 0.5 + body &&
                Math.abs(y - waveY) < halfH) {
                return { x: x, y: waveY, axis: "horizontal", distance: Math.abs(y - waveY), attack: attack };
            }
            if (telegraph && Number.isFinite(Number(attack.targetY)) &&
                Math.abs(y - Number(attack.targetY)) < halfH) {
                return { x: x, y: Number(attack.targetY), axis: "horizontal",
                    distance: Math.abs(y - Number(attack.targetY)), attack: attack };
            }
            return null;
        }
        if (type === "wb_fruit_punch" &&
            [attack.originX, attack.originY, attack.endX, attack.endY].every(function(v) { return Number.isFinite(Number(v)); })) {
            var punchDistance = companionSegmentDistance(x, y,
                Number(attack.originX), Number(attack.originY),
                Number(attack.endX), Number(attack.endY));
            var punchLimit = (Number(attack.width) || 38) * 0.5 + body + padding + (telegraph ? 16 : 0);
            if (punchDistance < punchLimit) {
                return { x: (Number(attack.originX) + Number(attack.endX)) * 0.5,
                    y: (Number(attack.originY) + Number(attack.endY)) * 0.5,
                    axis: "segment", distance: punchDistance, attack: attack };
            }
            return null;
        }
        if (type === "wb_crescent_slash") {
            if (telegraph && attack.state === "windup") {
                var low = Math.min(Number(attack.startY) || Number(attack.y) || 0,
                    Number(attack.targetY) || Number(attack.y) || 0);
                var high = Math.max(Number(attack.startY) || Number(attack.y) || 0,
                    Number(attack.targetY) || Number(attack.y) || 0);
                var warningLimit = (Number(attack.width) || 92) * 0.5 + body + padding + 14;
                if (y >= low - warningLimit && y <= high + warningLimit) {
                    var safeTop = Math.max(10, low - warningLimit - 24);
                    var safeBottom = Math.min(480, high + warningLimit + 24);
                    return { x: x, y: y, axis: "horizontal", distance: 0,
                        safeY: Math.abs(y - safeTop) <= Math.abs(y - safeBottom) ? safeTop : safeBottom,
                        attack: attack };
                }
                return null;
            }
            if (attack.state !== "flying") return null;
            var travel = Math.min(1, ((Number(attack.travelElapsed) || 0) + t) /
                Math.max(1, Number(attack.travelTime) || 90));
            var laneY = (Number(attack.startY) || Number(attack.y) || 0) +
                ((Number(attack.targetY) || Number(attack.y) || 0) -
                 (Number(attack.startY) || Number(attack.y) || 0)) * travel;
            var slashLimit = (Number(attack.width) || 92) * 0.5 + body + padding;
            if (x >= -10 && x <= 410 && Math.abs(y - laneY) < slashLimit) {
                return { x: x, y: laneY, axis: "horizontal", distance: Math.abs(y - laneY), attack: attack };
            }
            return null;
        }
        if (type === "tsunami") {
            var tsunamiY = Number(attack.y) + (Number(attack.vy) || 0) * t;
            var tsunamiHalf = (Number(attack.currentHeight) || Number(attack.height) || 150) * 0.5 + body + padding;
            var inside = attack.fromRight
                ? x >= (Number(attack.x) || 0) && x <= 400
                : x >= 0 && x <= (Number(attack.width) || 0);
            if (inside && Math.abs(y - tsunamiY) < tsunamiHalf) {
                return { x: x, y: tsunamiY, axis: "horizontal", distance: Math.abs(y - tsunamiY), attack: attack };
            }
            return null;
        }

        if (Array.isArray(attack.segments)) {
            for (var si = 0; si < attack.segments.length; si++) {
                var segment = attack.segments[si];
                if (!segment) continue;
                var segmentWidth = Math.max(6, Number(attack.width) || Number(segment.width) || 12);
                var segmentDistance = companionSegmentDistance(x, y,
                    (Number(segment.x1) || 0) + shiftX, (Number(segment.y1) || 0) + shiftY,
                    (Number(segment.x2) || 0) + shiftX, (Number(segment.y2) || 0) + shiftY);
                if (segmentDistance < segmentWidth * 0.5 + body + padding) {
                    return { x: ax, y: ay, axis: "segment", distance: segmentDistance, attack: attack };
                }
            }
        }
        var path = Array.isArray(attack.path) ? attack.path : null;
        if (path && path.length > 1) {
            for (var p = 1; p < path.length; p++) {
                var p0 = path[p - 1], p1 = path[p];
                if (!p0 || !p1) continue;
                var pd = companionSegmentDistance(x, y,
                    (Number(p0.x) || 0) + shiftX, (Number(p0.y) || 0) + shiftY,
                    (Number(p1.x) || 0) + shiftX, (Number(p1.y) || 0) + shiftY);
                if (pd < width * 0.5 + body + padding) {
                    return { x: ax, y: ay, axis: "segment", distance: pd, attack: attack };
                }
            }
        }
        if ([attack.x1, attack.y1, attack.x2, attack.y2].every(function(v) {
            return Number.isFinite(Number(v));
        })) {
            var segmentDistance = companionSegmentDistance(x, y,
                Number(attack.x1) + shiftX, Number(attack.y1) + shiftY,
                Number(attack.x2) + shiftX, Number(attack.y2) + shiftY);
            if (segmentDistance < width * 0.5 + body + padding) {
                return { x: ax, y: ay, axis: "segment", distance: segmentDistance, attack: attack };
            }
        }
        if ([attack.originX, attack.originY, attack.endX, attack.endY].every(function(v) {
            return Number.isFinite(Number(v));
        })) {
            var originSegment = companionSegmentDistance(x, y,
                Number(attack.originX) + shiftX, Number(attack.originY) + shiftY,
                Number(attack.endX) + shiftX, Number(attack.endY) + shiftY);
            if (originSegment < width * 0.5 + body + padding) {
                return { x: ax, y: ay, axis: "segment", distance: originSegment, attack: attack };
            }
        }

        var hasAnchor = [attack.x, attack.y, attack.targetX, attack.targetY,
            attack.originX, attack.originY].some(function (value) {
                return value !== undefined && value !== null && Number.isFinite(Number(value));
            });
        var hasSegment = [attack.x1, attack.y1, attack.x2, attack.y2,
            attack.originX, attack.originY, attack.endX, attack.endY].every(function (value) {
                return value !== undefined && value !== null && Number.isFinite(Number(value));
            });
        var hasPath = Array.isArray(attack.path) && attack.path.length > 1;
        if (!hasAnchor && !hasSegment && !hasPath) return null;

        var dx = x - ax, dy = y - ay;
        var distance = Math.hypot(dx, dy);
        if (type.indexOf("laser") !== -1 || type.indexOf("beam") !== -1 ||
            type.indexOf("slash") !== -1 || type.indexOf("blade") !== -1) {
            var hasAngle = Number.isFinite(Number(attack.angle));
            if (hasAngle && (attack.length || attack.range || attack.endX !== undefined || attack.endY !== undefined)) {
                var a = Number(attack.angle), ux = Math.cos(a), uy = Math.sin(a);
                var along = dx * ux + dy * uy, across = Math.abs(dx * uy - dy * ux);
                var beamLength = Math.max(60, Number(attack.length) || Number(attack.range) || 420);
                if (along >= -body - padding && along <= beamLength + body + padding &&
                    across < Math.max(12, width * 0.5 + body + padding)) {
                    return { x: ax, y: ay, axis: "segment", distance: across, attack: attack };
                }
                return null;
            }
            var horizontal = attack.direction === "horizontal" || attack.orientation === "horizontal" ||
                attack.zone === "upper" || attack.zone === "lower" || attack.horizontal === true ||
                (hasAngle && Math.abs(Math.sin(Number(attack.angle))) < 0.25);
            var lineDistance = horizontal ? Math.abs(y - ay) : Math.abs(x - ax);
            if (lineDistance < Math.max(12, (width || height || 20) * 0.5 + body + padding)) {
                return { x: ax, y: ay, axis: horizontal ? "horizontal" : "vertical",
                    distance: lineDistance, attack: attack };
            }
            return null;
        }
        if (type === "ring" || type.indexOf("shockwave") !== -1) {
            var ringRadius = Math.max(0, Number(attack.radius) || Number(attack.currentRadius) || 0);
            var ringSpeed = Number(attack.speed) || Number(attack.expansionSpeed) || Number(attack.growth) || 0;
            ringRadius = Math.max(0, ringRadius + ringSpeed * t);
            // Living Stone deletes an expanding ring as soon as it passes maxRadius.
            // Do not keep predicting a phantom ring outside its real lifetime.
            var ringMaxRadius = Number(attack.maxRadius);
            if (Number.isFinite(ringMaxRadius) && ringRadius > ringMaxRadius) return null;
            if (Math.abs(distance - ringRadius) < Math.max(10, Number(attack.thickness) * 0.5 + body + padding)) {
                return { x: ax, y: ay, axis: "point", distance: distance, radius: ringRadius, attack: attack };
            }
            return null;
        }
        if (type.indexOf("wall") !== -1 || type.indexOf("plate") !== -1 ||
            type.indexOf("gate") !== -1) {
            var halfW = Math.max(16, (width || Number(attack.size) || 28) * 0.5 + body + padding);
            var halfH = Math.max(16, (height || Number(attack.size) || 28) * 0.5 + body + padding);
            if (Math.abs(dx) < halfW && Math.abs(dy) < halfH) {
                return { x: ax, y: ay, axis: "rect", distance: distance, attack: attack };
            }
            return null;
        }
        var radius = Math.max(5, Number(attack.radius) || Number(attack.size) ||
            Math.max(width, height) * 0.5 || 12);
        var limit = radius + body + padding;
        return distance < limit
            ? { x: ax, y: ay, axis: "point", distance: distance, limit: limit, attack: attack }
            : null;
    }

    function companionShockwaveThreat(wave, x, y, frames, alert, ctx) {
        if (!wave || wave.odenHit || !(Number(wave.damage) > 0)) return null;
        var futureFrames = Math.max(0, Number(frames) || 0);
        var remainingLife = Number(wave.life);
        if (Number.isFinite(remainingLife) && remainingLife > 0 && futureFrames >= remainingLife) return null;
        var radius = Math.max(0, Number(wave.radius) || 0) +
            Math.max(0, Number(wave.speed) || 0) * futureFrames;
        var distance = Math.hypot(x - (Number(wave.x) || 0), y - (Number(wave.y) || 0));
        var bodyRadius = window.__mbGERTrainingSwarmActive
            ? Math.max(20, getCompanionSize(null) * 1.3)
            : getCompanionHitboxRadius(ctx || getContext());
        var livingStoneShockwaveMode = isLivingStoneContext(ctx || getContext());
        var alertMargin = alert ? (livingStoneShockwaveMode ? 10 : 34) : 0;
        var limit = (Number(wave.width) || 5) * 0.7 + bodyRadius + alertMargin;
        var maximumRadius = Number(wave.maxRadius);
        if (Number.isFinite(maximumRadius) && radius > maximumRadius) return null;
        return Math.abs(distance - radius) < limit
            ? { x: Number(wave.x) || 0, y: Number(wave.y) || 0, axis: "point",
                distance: Math.abs(distance - radius), attack: wave }
            : null;
    }

        window.MBGERTrainingThreatAt = function (attack, x, y, frames, alert, ctx) {
        return companionThreatAt(attack, Number(x) || 0, Number(y) || 0, Number(frames) || 0, alert === true, ctx);
    };

    // Simulates the same eased acceleration and braking used by Oden before judging a route.
    function predictCompanionRoute(ctx, targetX, targetY, futureTimes) {
        var maxTime = Math.max.apply(null, futureTimes);
        var wanted = Object.create(null);
        for (var i = 0; i < futureTimes.length; i++) wanted[futureTimes[i]] = true;
        var path = [];
        var maxSpeed = getCompanionMovementSpeed(ctx);
        var skill = Math.max(0.14, Math.min(1, Number(state.aiSkill) || 0.62));
        var steering = state.tsunamiEvading ? 0.40 : 0.24 + skill * 0.16;
        var x = Number(state.x) || 0, y = Number(state.y) || 0;
        var vx = Number(state.vx) || 0, vy = Number(state.vy) || 0;

        for (var frame = 0; frame <= maxTime; frame++) {
            if (wanted[frame]) path.push({ time: frame, x: x, y: y });
            if (frame === maxTime) break;
            var dx = targetX - x, dy = targetY - y;
            var distance = Math.hypot(dx, dy);
            var desiredSpeed = distance < 3 ? 0 : Math.min(maxSpeed, Math.max(0.45, distance * 0.22));
            var desiredVx = distance > 0 ? dx / distance * desiredSpeed : 0;
            var desiredVy = distance > 0 ? dy / distance * desiredSpeed : 0;
            vx += (desiredVx - vx) * steering;
            vy += (desiredVy - vy) * steering;
            var currentSpeed = Math.hypot(vx, vy);
            if (currentSpeed > maxSpeed) {
                vx = vx / currentSpeed * maxSpeed;
                vy = vy / currentSpeed * maxSpeed;
            }
            var nextX = x + vx, nextY = y + vy;
            x = Math.max(18, Math.min(382, nextX));
            y = Math.max(8, Math.min(482, nextY));
            if (x !== nextX) vx *= -0.18;
            if (y !== nextY) vy *= -0.18;
        }
        return path;
    }

    function getGERAIThreatBudget(threatLoad) {
        var load = Math.max(0, Number(threatLoad) || 0);
        if (load >= 120) {
            return {
                scanAttacks: 5, scanWaves: 3, planAttacks: 5, planWaves: 3,
                scanHorizon: 118, nearFrames: 8, midEnd: 28, midStep: 4, farStep: 12,
                scanInterval: 62, replanInterval: 58,
                beamWidth: 2, layers: 4, framesPerLayer: 4,
                branchOffsets: [-1.42, -0.72, 0, 0.72, 1.42],
                denseWindow: 8, riskSampleStep: 2, cpuBudgetMs: 2.4,
                allowLearning: false
            };
        }
        if (load >= 70) {
            return {
                scanAttacks: 8, scanWaves: 4, planAttacks: 8, planWaves: 4,
                scanHorizon: 150, nearFrames: 10, midEnd: 40, midStep: 4, farStep: 10,
                scanInterval: 46, replanInterval: 46,
                beamWidth: 3, layers: 5, framesPerLayer: 4,
                branchOffsets: [-1.42, -0.72, 0, 0.72, 1.42],
                denseWindow: 10, riskSampleStep: 2, cpuBudgetMs: 3.1,
                allowLearning: false
            };
        }
        if (load >= 40) {
            return {
                scanAttacks: 12, scanWaves: 6, planAttacks: 12, planWaves: 6,
                scanHorizon: 182, nearFrames: 14, midEnd: 52, midStep: 3, farStep: 8,
                scanInterval: 36, replanInterval: 38,
                beamWidth: 4, layers: 6, framesPerLayer: 5,
                branchOffsets: [-2.15, -1.42, -0.72, 0, 0.72, 1.42, 2.15],
                denseWindow: 14, riskSampleStep: 2, cpuBudgetMs: 3.8,
                allowLearning: false
            };
        }
        if (load >= 24) {
            return {
                scanAttacks: 16, scanWaves: 8, planAttacks: 16, planWaves: 8,
                scanHorizon: 220, nearFrames: 16, midEnd: 56, midStep: 2, farStep: 8,
                scanInterval: 30, replanInterval: 32,
                beamWidth: 5, layers: 7, framesPerLayer: 5,
                branchOffsets: [-2.15, -1.42, -0.72, 0, 0.72, 1.42, 2.15],
                denseWindow: 16, riskSampleStep: 2, cpuBudgetMs: 4.4,
                allowLearning: false
            };
        }
        return {
            scanAttacks: 24, scanWaves: 12, planAttacks: 24, planWaves: 12,
            scanHorizon: 282, nearFrames: 18, midEnd: 60, midStep: 2, farStep: 6,
            scanInterval: 0, replanInterval: 0,
            beamWidth: 6, layers: 10, framesPerLayer: 6,
            branchOffsets: [-2.2, -1.6, -1.0, -0.46, 0, 0.46, 1.0, 1.6, 2.2],
            denseWindow: 18, riskSampleStep: 1, cpuBudgetMs: 5.2,
            allowLearning: true
        };
    }

    function prioritizeCompanionAttacks(attacks, x, y, horizon, maxCount) {
        if (!Array.isArray(attacks) || attacks.length <= maxCount) return attacks || [];
        var ranked = [];
        for (var i = 0; i < attacks.length; i++) {
            var attack = attacks[i];
            if (!attack || attack.state === "done" || attack.dioAggroNoPlayer ||
                attack.dioStandHitOnce || attack._mbGEIgnored) continue;
            var ax = Number.isFinite(Number(attack.x)) ? Number(attack.x) : Number(attack.targetX);
            var ay = Number.isFinite(Number(attack.y)) ? Number(attack.y) : Number(attack.targetY);
            if (!Number.isFinite(ax) && Number.isFinite(Number(attack.x1)) &&
                Number.isFinite(Number(attack.x2))) ax = (Number(attack.x1) + Number(attack.x2)) * 0.5;
            if (!Number.isFinite(ay) && Number.isFinite(Number(attack.y1)) &&
                Number.isFinite(Number(attack.y2))) ay = (Number(attack.y1) + Number(attack.y2)) * 0.5;
            if (!Number.isFinite(ax) || !Number.isFinite(ay)) {
                if (Array.isArray(attack.path) && attack.path.length) {
                    ax = Number(attack.path[0] && attack.path[0].x);
                    ay = Number(attack.path[0] && attack.path[0].y);
                }
            }
            if (!Number.isFinite(ax) || !Number.isFinite(ay)) {
                ranked.push({ attack: attack, priority: -100 });
                continue;
            }
            var velocityScale = Number(attack._mbGEVelocityScale);
            if (!Number.isFinite(velocityScale) || velocityScale <= 0) velocityScale = 1;
            var speed = Math.hypot((Number(attack.vx) || 0) * velocityScale,
                (Number(attack.vy) || 0) * velocityScale);
            var declaredSpeed = Number(attack.speed);
            if (Number.isFinite(declaredSpeed) && declaredSpeed > 0) {
                speed = Math.max(speed, declaredSpeed * velocityScale);
            }
            speed += Math.hypot(Number(attack.accelerationX) || Number(attack.accelX) || 0,
                Number(attack.accelerationY) || Number(attack.accelY) || Number(attack.gravity) || 0) *
                velocityScale * Math.min(20, horizon) * 0.5;
            var radius = Math.max(Number(attack.radius) || 0, Number(attack.size) || 0,
                Number(attack.width) || 0, Number(attack.height) || 0) * 0.5;
            var type = String(attack.type || attack.kind || "").toLowerCase();
            var broadHazard = type.indexOf("laser") !== -1 || type.indexOf("beam") !== -1 ||
                type.indexOf("wall") !== -1 || type.indexOf("gate") !== -1 ||
                type.indexOf("sweep") !== -1 || type.indexOf("well") !== -1 ||
                type.indexOf("spike") !== -1 || type.indexOf("wave") !== -1 ||
                type === "boss_dash" || type === "ring" || type === "gura_crack" ||
                type === "hell_fire" || type === "tsunami";
            var reachableDistance = speed * horizon + radius + 72;
            var priority = Math.max(0, Math.hypot(x - ax, y - ay) - reachableDistance);
            if (broadHazard) priority -= (type === "ring" ? 280 : 180);
            if (attack.state === "warning" || attack.state === "windup" ||
                type.indexOf("warning") !== -1 || Number(attack.warning) > 0 ||
                Number(attack.warningTimer) > 0) priority -= 90;
            ranked.push({ attack: attack, priority: priority });
        }
        ranked.sort(function (a, b) { return a.priority - b.priority; });
        var result = [];
        for (var j = 0; j < ranked.length && result.length < maxCount; j++) {
            result.push(ranked[j].attack);
        }
        return result;
    }

    function findIncomingCompanionThreat(ctx) {
        var skill = Math.max(0.14, Math.min(1, Number(state.aiSkill) || 0.94));
        var fightSnapshot = getGERAIFightSnapshot(ctx);
        var rawThreatLoad = fightSnapshot.attacks.length + fightSnapshot.waves.length;
        gerAICachedThreatLoad = rawThreatLoad;
        var threatBudget = getGERAIThreatBudget(rawThreatLoad);
        var horizon = Math.min(Math.round(190 + skill * 92), threatBudget.scanHorizon);
        var attacks = prioritizeCompanionAttacks(fightSnapshot.attacks,
            Number(state.x) || 200, Number(state.y) || 360, horizon, threatBudget.scanAttacks);
        var waves = prioritizeCompanionAttacks(fightSnapshot.waves,
            Number(state.x) || 200, Number(state.y) || 360, horizon, threatBudget.scanWaves);
        if (!attacks.length && !waves.length) return null;

        // Reduce both prediction horizon and temporal samples automatically during
        // projectile floods. The first few frames stay dense enough for fast shots.
        var times = [0];
        for (var nearFrame = 1; nearFrame <= threatBudget.nearFrames; nearFrame++) times.push(nearFrame);
        for (var midFrame = threatBudget.nearFrames + 1;
            midFrame <= threatBudget.midEnd; midFrame += threatBudget.midStep) times.push(midFrame);
        for (var farFrame = threatBudget.midEnd + threatBudget.farStep;
            farFrame <= horizon; farFrame += threatBudget.farStep) times.push(farFrame);
        if (times[times.length - 1] !== horizon) times.push(horizon);
        var goalX = Number.isFinite(Number(state.moveTargetX)) ? Number(state.moveTargetX) : state.x;
        var goalY = Number.isFinite(Number(state.moveTargetY)) ? Number(state.moveTargetY) : state.y;
        var coastX = Math.max(18, Math.min(382, state.x + (Number(state.vx) || 0) * 9));
        var coastY = Math.max(8, Math.min(482, state.y + (Number(state.vy) || 0) * 9));
        var routes = [
            predictCompanionRoute(ctx, goalX, goalY, times),
            predictCompanionRoute(ctx, coastX, coastY, times)
        ];
        var earliest = null;
        var bestTime = Infinity;

        // Expanding rings are special: their circumference moves toward GER even
        // when neither of the ordinary predicted routes happens to sample a hit frame.
        // Detect the crossing directly from the live ring geometry.
        var directRingThreat = null;
        var currentX = Number(state.x) || 200;
        var currentY = Number(state.y) || 360;
        var gerBodyRadius = getCompanionHitboxRadius(ctx);
        for (var ringIndex = attacks.length - 1; ringIndex >= 0; ringIndex--) {
            var ring = attacks[ringIndex];
            if (!ring || String(ring.type || ring.kind || "").toLowerCase() !== "ring" ||
                ring.state === "done" || ring.dioAggroNoPlayer || ring.dioStandHitOnce) continue;
            var ringGrowth = Number(ring.growth) || Number(ring.expansionSpeed) ||
                Number(ring.speed) || 0;
            if (!(ringGrowth > 0)) continue;
            var ringX = Number(ring.x), ringY = Number(ring.y);
            if (!Number.isFinite(ringX) || !Number.isFinite(ringY)) continue;
            var ringRadius = Math.max(0, Number(ring.radius) || Number(ring.currentRadius) || 0);
            var ringMaximum = Number(ring.maxRadius);
            var ringDistance = Math.hypot(currentX - ringX, currentY - ringY);
            var ringSafety = Math.max(16,
                (Number(ring.thickness) || 18) * 0.5 + gerBodyRadius + 10);
            // Once the ring has already passed this radius, it is no longer an incoming threat.
            if (ringDistance < ringRadius - ringSafety) continue;
            if (Number.isFinite(ringMaximum) && ringDistance > ringMaximum + ringSafety) continue;
            var contactRadius = ringDistance - ringSafety;
            var contactTime = Math.max(0, (contactRadius - ringRadius) / ringGrowth);
            if (contactTime > horizon) continue;
            if (!directRingThreat || contactTime < directRingThreat.time) {
                directRingThreat = {
                    risk: {
                        x: ringX, y: ringY, axis: "point",
                        distance: Math.abs(ringDistance - ringRadius),
                        radius: ringRadius, attack: ring, ringEscape: true
                    },
                    time: contactTime,
                    attack: ring,
                    attackType: "ring",
                    predictedX: currentX,
                    predictedY: currentY,
                    ringEscape: true
                };
            }
        }

        for (var r = 0; r < routes.length; r++) {
            var route = routes[r];
            for (var a = attacks.length - 1; a >= 0; a--) {
                for (var p = 0; p < route.length; p++) {
                    var point = route[p];
                    var risk = companionThreatAt(attacks[a], point.x, point.y, point.time, true, ctx);
                    if (risk && point.time < bestTime) {
                        bestTime = point.time;
                        earliest = {
                            risk: risk, time: point.time, attack: attacks[a],
                            attackType: attacks[a].type || attacks[a].kind,
                            predictedX: point.x, predictedY: point.y
                        };
                        break;
                    }
                }
            }
            for (var w = waves.length - 1; w >= 0; w--) {
                for (var wp = 0; wp < route.length; wp++) {
                    var wavePoint = route[wp];
                    var waveRisk = companionShockwaveThreat(waves[w], wavePoint.x, wavePoint.y, wavePoint.time, true, ctx);
                    if (waveRisk && wavePoint.time < bestTime) {
                        bestTime = wavePoint.time;
                        earliest = {
                            risk: waveRisk, time: wavePoint.time, attack: waves[w],
                            attackType: "shockwave", predictedX: wavePoint.x, predictedY: wavePoint.y
                        };
                        break;
                    }
                }
            }
        }
        if (directRingThreat && (!earliest || directRingThreat.time < earliest.time)) {
            earliest = directRingThreat;
        }
        return earliest;
    }

    // High-frequency movement stays smooth while the expensive full threat scan
    // runs at an adaptive rate. Near impacts, reaction checks become much faster.
    function getScheduledIncomingThreat(ctx, current, disabled) {
        var bossType = String(ctx && ctx.type || "unknown").toLowerCase();
        if (bossType !== gerAICachedBossType) {
            gerAICachedBossType = bossType;
            gerAICachedIncoming = null;
            gerAICachedIncomingAt = 0;
            gerAINextThreatScanAt = 0;
            gerAINextDodgeReplanAt = 0;
            gerAICachedThreatLoad = 0;
            gerAIPlannerQuality = 1;
        }
        if (disabled) {
            gerAICachedIncoming = null;
            gerAICachedIncomingAt = current;
            gerAICachedThreatLoad = 0;
            gerAINextThreatScanAt = current + 48;
            return null;
        }
        if (current >= gerAINextThreatScanAt) {
            gerAICachedIncoming = findIncomingCompanionThreat(ctx);
            gerAICachedIncomingAt = current;
            var impactFrames = gerAICachedIncoming
                ? Math.max(0, Number(gerAICachedIncoming.time) || 0) : Infinity;
            var threatBudget = getGERAIThreatBudget(gerAICachedThreatLoad);
            var scanInterval = gerAICachedThreatLoad >= 120
                ? (impactFrames <= 12 ? 24 : threatBudget.scanInterval)
                : gerAICachedThreatLoad >= 40
                    ? (impactFrames <= 12 ? 20 : threatBudget.scanInterval)
                    : gerAICachedIncoming && gerAICachedIncoming.ringEscape ? 20
                        : impactFrames <= 14 ? 18
                            : impactFrames <= 36 ? 24
                                : impactFrames <= 75 ? 34
                                    : (bossType === "antispiral" || bossType === "stonesuper" ? 50 : 64);
            gerAINextThreatScanAt = current + scanInterval;
        }
        if (gerAICachedIncoming && gerAICachedIncoming.attack) {
            // Never keep dodging a projectile that the boss has already removed.
            // Descriptor-producing bosses expose their underlying action identity so
            // freshly-created wrapper objects can still be matched safely.
            var activeSnapshot = getGERAIFightSnapshot(ctx);
            gerAICachedThreatLoad = activeSnapshot.attacks.length + activeSnapshot.waves.length;
            var cachedAttack = gerAICachedIncoming.attack;
            var cachedSource = cachedAttack._mbGESourceAction || null;
            var activeHazardLists = [activeSnapshot.attacks, activeSnapshot.waves];
            var cachedStillActive = false;
            for (var activeListIndex = 0; activeListIndex < activeHazardLists.length; activeListIndex++) {
                var activeList = activeHazardLists[activeListIndex] || [];
                if (activeList.indexOf(cachedAttack) >= 0) {
                    cachedStillActive = true;
                    break;
                }
                if (!cachedSource) continue;
                for (var activeIndex = 0; activeIndex < activeList.length; activeIndex++) {
                    var activeAttack = activeList[activeIndex];
                    var cachedPart = cachedAttack._mbGEThreatPart;
                    var sameSource = activeAttack === cachedSource ||
                        activeAttack._mbGESourceAction === cachedSource;
                    var samePart = !cachedPart ||
                        activeAttack._mbGEThreatPart === cachedPart;
                    if (sameSource && samePart) {
                        cachedStillActive = true;
                        break;
                    }
                }
                if (cachedStillActive) break;
            }
            var cachedLife = Number(cachedAttack.life);
            if (!cachedStillActive || cachedAttack.state === "done" ||
                cachedAttack._mbGEIgnored || (Number.isFinite(cachedLife) && cachedLife <= 0)) {
                gerAICachedIncoming = null;
            }
        }
        if (!gerAICachedIncoming) return null;
        // Cached predictions must count down between scans; otherwise GER reacts
        // to an impact using a stale time-to-collision value.
        var elapsedFrames = Math.max(0, (current - gerAICachedIncomingAt) / 16.667);
        var liveIncoming = Object.assign({}, gerAICachedIncoming);
        liveIncoming.time = Math.max(0, (Number(gerAICachedIncoming.time) || 0) - elapsedFrames);
        return liveIncoming;
    }

    function companionTrainingHazardDistance(attack, x, y) {
        if (!attack || attack.state === "done") return Infinity;
        var ax = Number(attack.x);
        var ay = Number(attack.y);
        if (!Number.isFinite(ax)) ax = Number(attack.targetX);
        if (!Number.isFinite(ay)) ay = Number(attack.targetY);
        if (!Number.isFinite(ax) || !Number.isFinite(ay)) return Infinity;
        var radius = Math.max(0, Number(attack.radius) || 0);
        var width = Math.max(6, Number(attack.width) || Number(attack.size) || 14);
        var height = Math.max(6, Number(attack.height) || Number(attack.size) || width);
        var halfW = radius > 0 ? radius : width * 0.5;
        var halfH = radius > 0 ? radius : height * 0.5;
        var dx = Math.max(0, Math.abs(x - ax) - halfW);
        var dy = Math.max(0, Math.abs(y - ay) - halfH);
        return Math.hypot(dx, dy);
    }

    function companionTrainingContext(ctx) {
        var boss = getBossPosition(ctx, state.x, state.y);
        var bossDistance = Math.hypot(state.x - boss.x, state.y - boss.y);
        var positionBucket = "s" + companionTrainingDirection(boss.x, boss.y, state.x, state.y);
        var bossRangeBucket = bossDistance < 100 ? "close" : (bossDistance < 210 ? "mid" : "far");
        var wallDistance = Math.max(0, Math.min(
            state.x - 24, 376 - state.x, state.y - 18, 474 - state.y
        ));
        var wallBucket = wallDistance < 42 ? "edge" : (wallDistance < 92 ? "near" : "open");
        var fightSnapshot = getGERAIFightSnapshot(ctx);
        var attacks = fightSnapshot.attacks;
        var waves = fightSnapshot.waves;
        var nearestHazard = Infinity;
        var nearbyHazards = 0;
        for (var i = 0; i < attacks.length; i++) {
            var distance = companionTrainingHazardDistance(attacks[i], state.x, state.y);
            if (distance < nearestHazard) nearestHazard = distance;
            if (distance < 145) nearbyHazards++;
        }
        for (var w = 0; w < waves.length; w++) {
            var wave = waves[w];
            if (!wave || wave.odenHit) continue;
            var waveDistance = Math.abs(
                Math.hypot(state.x - (Number(wave.x) || 0), state.y - (Number(wave.y) || 0)) -
                Math.max(0, Number(wave.radius) || 0)
            );
            if (waveDistance < nearestHazard) nearestHazard = waveDistance;
            if (waveDistance < 145) nearbyHazards++;
        }
        var hazardBucket = !Number.isFinite(nearestHazard) ? "clear" :
            (nearestHazard < 58 ? "near" : (nearestHazard < 138 ? "mid" : "far"));
        return {
            positionBucket: positionBucket,
            bossRangeBucket: bossRangeBucket,
            hazardBucket: hazardBucket,
            wallBucket: wallBucket,
            bossDistance: Math.round(bossDistance),
            bossDx: Math.round(Math.max(-1, Math.min(1, (state.x - boss.x) / 200)) * 100) / 100,
            bossDy: Math.round(Math.max(-1, Math.min(1, (state.y - boss.y) / 250)) * 100) / 100,
            nearestHazardDistance: Number.isFinite(nearestHazard) ? Math.round(nearestHazard) : null,
            nearbyHazards: nearbyHazards,
            nearestWallDistance: Math.round(wallDistance)
        };
    }

    function companionRouteRiskAt(ctx, attacks, waves, x, y, frames, previousX, previousY) {
        var risk = 0;
        var hardHits = 0;
        var ringHardHits = 0;
        var hasPrevious = Number.isFinite(Number(previousX)) &&
            Number.isFinite(Number(previousY));
        var middleX = hasPrevious ? (Number(previousX) + x) * 0.5 : x;
        var middleY = hasPrevious ? (Number(previousY) + y) * 0.5 : y;
        var middleFrame = Math.max(0, (Number(frames) || 0) - 0.5);
        for (var a = attacks.length - 1; a >= 0; a--) {
            var attack = attacks[a];
            var warningRisk = companionThreatAt(attack, x, y, frames, true, ctx);
            var middleWarningRisk = hasPrevious
                ? companionThreatAt(attack, middleX, middleY, middleFrame, true, ctx) : null;
            if (!warningRisk && !middleWarningRisk) continue;
            var hardRisk = companionThreatAt(attack, x, y, frames, false, ctx);
            var middleHardRisk = hasPrevious
                ? companionThreatAt(attack, middleX, middleY, middleFrame, false, ctx) : null;
            var hitRisk = !!(hardRisk || middleHardRisk);
            var type = String(attack && (attack.type || attack.kind) || "").toLowerCase();
            var expandingRing = type === "ring" || type.indexOf("shockwave") !== -1;
            // Test the half-frame too: fast projectiles can cross GER between two
            // otherwise safe sampled positions.
            var basePenalty = hitRisk
                ? (expandingRing ? 100 : 300)
                : (expandingRing ? 22 : 62);
            var damage = Math.max(0, Number(attack.damage) || 0);
            var damageScale = damage > 0 ? Math.max(0.8, Math.min(1.65, Math.sqrt(damage / 18))) : 1;
            risk += basePenalty * damageScale;
            if (hitRisk) {
                hardHits++;
                if (expandingRing) ringHardHits++;
            }
        }
        for (var w = waves.length - 1; w >= 0; w--) {
            var waveWarning = companionShockwaveThreat(waves[w], x, y, frames, true, ctx);
            var middleWaveWarning = hasPrevious
                ? companionShockwaveThreat(waves[w], middleX, middleY, middleFrame, true, ctx) : null;
            if (!waveWarning && !middleWaveWarning) continue;
            var waveHard = companionShockwaveThreat(waves[w], x, y, frames, false, ctx);
            var middleWaveHard = hasPrevious
                ? companionShockwaveThreat(waves[w], middleX, middleY, middleFrame, false, ctx) : null;
            var waveHit = !!(waveHard || middleWaveHard);
            risk += waveHit ? 300 : 62;
            if (waveHit) hardHits++;
        }
        return { risk: Math.min(760, risk), hardHits: hardHits, ringHardHits: ringHardHits };
    }

    function chooseRingEscapeGoal(attack, startX, startY, left, right, top, bottom, bodyRadius) {
        if (!attack) return null;
        var centerX = Number(attack.x), centerY = Number(attack.y);
        if (!Number.isFinite(centerX) || !Number.isFinite(centerY)) return null;
        var dx = startX - centerX, dy = startY - centerY;
        var startRadius = Math.hypot(dx, dy);
        var baseAngle = startRadius > 0.5 ? Math.atan2(dy, dx) : 0;
        var ringRadius = Math.max(0, Number(attack.radius) || 0);
        var growth = Math.max(0, Number(attack.growth) ||
            Number(attack.expansionSpeed) || Number(attack.speed) || 0);
        var maxRadius = Number(attack.maxRadius);
        if (!Number.isFinite(maxRadius) || maxRadius <= 0) {
            maxRadius = ringRadius + growth * 90;
        }
        var safety = Math.max(20,
            (Number(attack.thickness) || 18) * 0.5 + Math.max(8, bodyRadius || 12) + 12);
        // Keep GER ahead of the expanding edge until the ring reaches its lifetime limit.
        var desiredRadius = maxRadius + safety + 14;
        var offsets = [0, -0.22, 0.22, -0.45, 0.45, -0.72, 0.72, -1.0, 1.0];
        var best = null, bestScore = -Infinity;
        for (var i = 0; i < offsets.length; i++) {
            var angle = baseAngle + offsets[i];
            var ux = Math.cos(angle), uy = Math.sin(angle);
            var rayLimit = Infinity;
            if (ux > 0.0001) rayLimit = Math.min(rayLimit, (right - centerX) / ux);
            else if (ux < -0.0001) rayLimit = Math.min(rayLimit, (left - centerX) / ux);
            if (uy > 0.0001) rayLimit = Math.min(rayLimit, (bottom - centerY) / uy);
            else if (uy < -0.0001) rayLimit = Math.min(rayLimit, (top - centerY) / uy);
            if (!Number.isFinite(rayLimit) || rayLimit <= 8) continue;
            var targetRadius = Math.max(0, Math.min(desiredRadius, rayLimit - 8));
            var targetX = Math.max(left, Math.min(right, centerX + ux * targetRadius));
            var targetY = Math.max(top, Math.min(bottom, centerY + uy * targetRadius));
            var edgeMargin = Math.min(targetX - left, right - targetX,
                targetY - top, bottom - targetY);
            var score = targetRadius - Math.abs(offsets[i]) * 24 +
                Math.min(24, Math.max(0, edgeMargin)) * 0.2;
            if (targetRadius >= maxRadius + safety) score += 12;
            if (score > bestScore) {
                bestScore = score;
                best = { x: targetX, y: targetY, radius: targetRadius,
                    centerX: centerX, centerY: centerY, safety: safety };
            }
        }
        return best;
    }

    function chooseSafeCompanionDodge(ctx, incoming) {
        var plannerStartedAt = now();
        var left = 20, right = 380, top = 12, bottom = 480;
        var livingStoneDodge = isLivingStoneContext(ctx);
        var activeLivingStoneMod = getLivingStoneGERMod(ctx);
        var shotgunFlankMode = !!(livingStoneDodge && activeLivingStoneMod && activeLivingStoneMod.type === 1);
        var preferredBossRange = shotgunFlankMode ? 54 : 86;
        var fightSnapshot = getGERAIFightSnapshot(ctx);
        var rawThreatLoad = fightSnapshot.attacks.length + fightSnapshot.waves.length;
        gerAICachedThreatLoad = rawThreatLoad;
        var threatBudget = getGERAIThreatBudget(rawThreatLoad);
        // Hard cap both projectile and shockwave work before entering route search.
        var attacks = prioritizeCompanionAttacks(
            fightSnapshot.attacks, state.x, state.y, 72, threatBudget.planAttacks
        );
        var waves = prioritizeCompanionAttacks(
            fightSnapshot.waves, state.x, state.y, 72, threatBudget.planWaves
        );
        var boss = getBossPosition(ctx, state.x, state.y);
        var goalX = Number.isFinite(Number(state.moveTargetX)) ? Number(state.moveTargetX) : boss.x;
        var goalY = Number.isFinite(Number(state.moveTargetY)) ? Number(state.moveTargetY) : boss.y;
        var startX = Number(state.x) || 200, startY = Number(state.y) || 360;
        var ringEscapeGoal = incoming && incoming.ringEscape
            ? chooseRingEscapeGoal(incoming.attack, startX, startY, left, right, top, bottom,
                getCompanionHitboxRadius(ctx))
            : null;
        if (ringEscapeGoal) {
            goalX = ringEscapeGoal.x;
            goalY = ringEscapeGoal.y;
        }
        var startBossDistance = Math.hypot(startX - boss.x, startY - boss.y);
        var currentSpeed = Math.hypot(Number(state.vx) || 0, Number(state.vy) || 0);
        var maxSpeed = getCompanionMovementSpeed(ctx);
        var urgent = !!incoming && Number(incoming.time) <= 20;
        var steering = urgent ? 0.66 : 0.24 + Math.max(0.14, Math.min(1,
            Number(state.aiSkill) || GER_AI_SKILL)) * 0.16;
        var reducedMode = false;
        try {
            reducedMode = typeof window.MBShouldReduceBossEffects === "function" &&
                window.MBShouldReduceBossEffects() === true;
        } catch (e) {}
        var quality = Math.max(0.58, Math.min(1, Number(gerAIPlannerQuality) || 1));
        var crowdedFight = rawThreatLoad >= 24;
        var beamWidth = Math.min(threatBudget.beamWidth,
            reducedMode ? 3 : Math.max(2, Math.round(threatBudget.beamWidth * quality)));
        var layers = Math.min(threatBudget.layers,
            reducedMode ? Math.max(4, threatBudget.layers - 1) :
                Math.max(4, Math.round(threatBudget.layers * quality)));
        var framesPerLayer = threatBudget.framesPerLayer;
        var plannerBudgetExceeded = false;
        var maxHorizon = layers * framesPerLayer;
        var fastestProjectile = 0;
        for (var speedIndex = 0; speedIndex < attacks.length; speedIndex++) {
            var trackedAttack = attacks[speedIndex];
            var trackedVelocityScale = Number(trackedAttack && trackedAttack._mbGEVelocityScale);
            if (!Number.isFinite(trackedVelocityScale) || trackedVelocityScale <= 0) trackedVelocityScale = 1;
            var trackedVx = (Number(trackedAttack && trackedAttack.vx) || 0) * trackedVelocityScale;
            var trackedVy = (Number(trackedAttack && trackedAttack.vy) || 0) * trackedVelocityScale;
            var trackedSpeed = Math.hypot(trackedVx, trackedVy);
            var trackedDeclaredSpeed = Number(trackedAttack && trackedAttack.speed);
            if (Number.isFinite(trackedDeclaredSpeed) && trackedDeclaredSpeed > 0) {
                trackedSpeed = Math.max(trackedSpeed, trackedDeclaredSpeed * trackedVelocityScale);
            }
            fastestProjectile = Math.max(fastestProjectile, trackedSpeed);
        }
        var branchOffsets = threatBudget.branchOffsets;
        var trainingBossKey = companionTrainingBossKey(ctx);
        var trainingAttackKey = incoming
            ? companionTrainingAttackKey(incoming.attack, incoming.attackType) : "unknown";
        var trainingApi = threatBudget.allowLearning ? window.MBGERTraining : null;
        var trainingContext = trainingApi && incoming ? companionTrainingContext(ctx) : null;
        var beam = [{
            x: startX, y: startY,
            vx: Number(state.vx) || 0, vy: Number(state.vy) || 0,
            score: 0, firstX: startX, firstY: startY,
            lastAngle: Math.atan2(goalY - startY, goalX - startX),
            hardHits: 0
        }];

        for (var layer = 0; layer < layers; layer++) {
            var expanded = [];
            var elapsedBeforeLayer = layer * framesPerLayer;
            for (var ni = 0; ni < beam.length && !plannerBudgetExceeded; ni++) {
                var node = beam[ni];
                var goalAngle = Math.atan2(goalY - node.y, goalX - node.x);
                var nodeGoalDistance = Math.hypot(goalX - node.x, goalY - node.y);
                if (nodeGoalDistance < 8) goalAngle = node.lastAngle;

                for (var bi = 0; bi < branchOffsets.length; bi++) {
                    if (expanded.length > 0 &&
                        now() - plannerStartedAt >= threatBudget.cpuBudgetMs) {
                        plannerBudgetExceeded = true;
                        break;
                    }
                    var routeAngle = goalAngle + branchOffsets[bi];
                    var waypointDistance = 76;
                    var waypointX = Math.max(left, Math.min(right,
                        node.x + Math.cos(routeAngle) * waypointDistance));
                    var waypointY = Math.max(top, Math.min(bottom,
                        node.y + Math.sin(routeAngle) * waypointDistance));
                    var x = node.x, y = node.y, vx = node.vx, vy = node.vy;
                    var localScore = node.score;
                    var localHardHits = 0;
                    var routeStartGoalDistance = nodeGoalDistance;
                    var routeStartBossDistance = Math.hypot(node.x - boss.x, node.y - boss.y);
                    var ringEscapeCenterX = incoming && incoming.ringEscape
                        ? Number(incoming.attack && incoming.attack.x) : NaN;
                    var ringEscapeCenterY = incoming && incoming.ringEscape
                        ? Number(incoming.attack && incoming.attack.y) : NaN;
                    var routeStartRingDistance = Number.isFinite(ringEscapeCenterX) &&
                        Number.isFinite(ringEscapeCenterY)
                        ? Math.hypot(node.x - ringEscapeCenterX, node.y - ringEscapeCenterY)
                        : routeStartBossDistance;
                    var routeStepDistance = 0;

                    for (var frame = 1; frame <= framesPerLayer; frame++) {
                        var dx = waypointX - x, dy = waypointY - y;
                        var distance = Math.hypot(dx, dy);
                        var desiredSpeed = distance < 3 ? 0 :
                            Math.min(maxSpeed, Math.max(0.45, distance * 0.22));
                        var desiredVx = distance > 0 ? dx / distance * desiredSpeed : 0;
                        var desiredVy = distance > 0 ? dy / distance * desiredSpeed : 0;
                        vx += (desiredVx - vx) * steering;
                        vy += (desiredVy - vy) * steering;
                        var velocity = Math.hypot(vx, vy);
                        if (velocity > maxSpeed) {
                            vx = vx / velocity * maxSpeed;
                            vy = vy / velocity * maxSpeed;
                        }
                        var previousRouteX = x, previousRouteY = y;
                        var nextX = x + vx;
                        var nextY = y + vy;
                        x = Math.max(left, Math.min(right, nextX));
                        y = Math.max(top, Math.min(bottom, nextY));
                        if (x !== nextX) vx *= -0.18;
                        if (y !== nextY) vy *= -0.18;

                        var absoluteFrame = elapsedBeforeLayer + frame;
                        var denseSampling = elapsedBeforeLayer < threatBudget.denseWindow ||
                            (fastestProjectile >= 6 && elapsedBeforeLayer < threatBudget.denseWindow * 2) ||
                            (incoming && Number(incoming.time) <= 18);
                        var checkRouteRisk = denseSampling
                            ? (threatBudget.riskSampleStep <= 1 ||
                                frame % threatBudget.riskSampleStep === 0 ||
                                frame === framesPerLayer)
                            : frame % 2 === 0;
                        if (checkRouteRisk && frame <= framesPerLayer) {
                            var danger = companionRouteRiskAt(ctx, attacks, waves, x, y,
                                absoluteFrame, previousRouteX, previousRouteY);
                            var timeWeight = 1.24 - Math.min(1, absoluteFrame / maxHorizon) * 0.38;
                            localScore -= danger.risk * timeWeight * 0.11;
                            var ringHardHits = Number(danger.ringHardHits) || 0;
                            var ordinaryHardHits = Math.max(0, danger.hardHits - ringHardHits);
                            // A ring crossing is less costly than abandoning the arena:
                            // keep full caution for bullets, lasers, walls and other hazards.
                            localHardHits += ordinaryHardHits + ringHardHits * 0.7;
                            if (ordinaryHardHits > 0) localScore -= ordinaryHardHits * 110 * timeWeight;
                            if (ringHardHits > 0) localScore -= ringHardHits * 75 * timeWeight;
                        }

                        if (incoming && incoming.ringEscape && incoming.attack) {
                            var escapeRing = incoming.attack;
                            var escapeRingRadius = Math.max(0,
                                Number(escapeRing.radius) || Number(escapeRing.currentRadius) || 0);
                            var escapeRingGrowth = Number(escapeRing.growth) ||
                                Number(escapeRing.expansionSpeed) || Number(escapeRing.speed) || 0;
                            var escapeRingMax = Number(escapeRing.maxRadius);
                            var predictedEscapeRadius = escapeRingRadius +
                                escapeRingGrowth * absoluteFrame;
                            if (Number.isFinite(escapeRingMax)) {
                                predictedEscapeRadius = Math.min(predictedEscapeRadius, escapeRingMax);
                            }
                            var escapeCenterX = Number(escapeRing.x) || 0;
                            var escapeCenterY = Number(escapeRing.y) || 0;
                            var distanceFromRingCenter = Math.hypot(
                                x - escapeCenterX, y - escapeCenterY
                            );
                            var ringEscapeSafety = Math.max(20,
                                (Number(escapeRing.thickness) || 18) * 0.5 +
                                getCompanionHitboxRadius(ctx) + 12);
                            var outerSafeRadius = predictedEscapeRadius + ringEscapeSafety;
                            // The ring expands from its center. GER must outrun its edge
                            // radially outward, not dive toward the center and cross it.
                            var behindExpandingEdge = Math.max(0,
                                outerSafeRadius - distanceFromRingCenter);
                            var clearOfExpandingEdge = Math.max(0,
                                distanceFromRingCenter - outerSafeRadius);
                            localScore -= behindExpandingEdge * 1.9;
                            localScore += Math.min(110, clearOfExpandingEdge) * 0.16;
                        }
                    }

                    var newGoalDistance = Math.hypot(goalX - x, goalY - y);
                    var newBossDistance = Math.hypot(x - boss.x, y - boss.y);
                    var progress = routeStartGoalDistance - newGoalDistance;
                    localScore += progress * 0.72;
                    localScore -= Math.max(0, Math.hypot(x - startX, y - startY) - 110) * 0.035;

                    // Avoid getting trapped against arena edges while keeping a narrow escape lane usable.
                    var edgeMargin = Math.min(x - left, right - x, y - top, bottom - y);
                    if (edgeMargin < 26) localScore -= (26 - edgeMargin) * 1.45;
                    else localScore += Math.min(22, edgeMargin - 26) * 0.045;

                    // Attack positioning is suspended while escaping an expanding ring.
                    // Otherwise the normal boss-range bonus cancels the survival route.
                    if (incoming && incoming.ringEscape) {
                        var newRingDistance = Number.isFinite(ringEscapeCenterX) &&
                            Number.isFinite(ringEscapeCenterY)
                            ? Math.hypot(x - ringEscapeCenterX, y - ringEscapeCenterY)
                            : newBossDistance;
                        localScore += (newRingDistance - routeStartRingDistance) * 0.32;
                    } else if (livingStoneDodge) {
                        localScore += (routeStartBossDistance - newBossDistance) * 0.24;
                        localScore -= Math.min(88, Math.abs(newBossDistance - preferredBossRange)) * 0.10;
                    } else {
                        localScore += (routeStartBossDistance - newBossDistance) * 0.08;
                    }

                    var turn = Math.abs(Math.atan2(Math.sin(routeAngle - node.lastAngle),
                        Math.cos(routeAngle - node.lastAngle)));
                    localScore -= turn * 2.2;
                    if (incoming && incoming.risk) {
                        var incomingType = String(incoming.attackType ||
                            (incoming.attack && (incoming.attack.type || incoming.attack.kind)) || "").toLowerCase();
                        if (incoming.ringEscape) {
                            // The radial escape score above owns this decision.
                        } else if (incomingType === "ring" || incomingType.indexOf("shockwave") !== -1) {
                            // Non-primary ring hazards are evaluated by clearance from their circumference.
                            var ringAttack = incoming.attack || {};
                            var ringCenterX = Number(ringAttack.x) || 0;
                            var ringCenterY = Number(ringAttack.y) || 0;
                            var ringNow = Math.max(0, Number(ringAttack.radius) ||
                                Number(ringAttack.currentRadius) || 0);
                            var ringGrowth = Number(ringAttack.growth) ||
                                Number(ringAttack.expansionSpeed) || Number(ringAttack.speed) || 0;
                            var predictedRingRadius = Math.max(0,
                                ringNow + ringGrowth * (elapsedBeforeLayer + framesPerLayer));
                            var ringMaximum = Number(ringAttack.maxRadius);
                            if (Number.isFinite(ringMaximum)) {
                                predictedRingRadius = Math.min(predictedRingRadius, ringMaximum);
                            }
                            var ringCenterDistance = Math.hypot(x - ringCenterX, y - ringCenterY);
                            var ringClearance = Math.abs(ringCenterDistance - predictedRingRadius);
                            localScore += Math.min(160, ringClearance) * 0.045;
                            if (ringCenterDistance < predictedRingRadius - 18) localScore += 4;
                        } else {
                            var closestIncoming = Math.hypot(x - incoming.risk.x, y - incoming.risk.y);
                            localScore += Math.min(160, closestIncoming) * 0.045;
                        }
                    }

                    var firstX = layer === 0 ? waypointX : node.firstX;
                    var firstY = layer === 0 ? waypointY : node.firstY;
                    if (layer === 0 && trainingApi && incoming) {
                        var routeDirection = companionTrainingDirection(startX, startY, waypointX, waypointY);
                        if (typeof trainingApi.getDirectionStats === "function") {
                            var directionStats = trainingApi.getDirectionStats(
                                trainingBossKey, trainingAttackKey, routeDirection
                            );
                            var directionCount = Number(directionStats && directionStats.sample_count) || 0;
                            if (directionCount >= 4) {
                                var directionSuccess = (Number(directionStats.evaded_count || 0) +
                                    Number(directionStats.blocked_count || 0) * 0.72 + 1) /
                                    (directionCount + 2);
                                localScore += (directionSuccess - 0.5) * 22 *
                                    Math.min(1, directionCount / 24);
                            }
                        }
                        if (typeof trainingApi.getContextStats === "function") {
                            var learnedContext = trainingApi.getContextStats(
                                trainingBossKey, trainingAttackKey,
                                trainingContext.positionBucket, trainingContext.hazardBucket,
                                trainingContext.wallBucket, routeDirection
                            );
                            var learnedCount = Number(learnedContext && learnedContext.sample_count) || 0;
                            if (learnedCount >= 3) {
                                var learnedSuccess = (Number(learnedContext.evaded_count || 0) +
                                    Number(learnedContext.blocked_count || 0) * 0.72 + 1) /
                                    (learnedCount + 2);
                                localScore += (learnedSuccess - 0.5) * 26 *
                                    Math.min(1, learnedCount / 12);
                            }
                        }
                    }
                    expanded.push({
                        x: x, y: y, vx: vx, vy: vy,
                        score: localScore, firstX: firstX, firstY: firstY,
                        lastAngle: routeAngle, hardHits: node.hardHits + localHardHits
                    });
                }
            }

            // Safety is the primary objective. Only compare route score after
            // retaining candidates with fewer predicted collisions.
            expanded.sort(function (a, b) {
                var hitDelta = Number(a.hardHits) - Number(b.hardHits);
                return Math.abs(hitDelta) > 0.0001 ? hitDelta : b.score - a.score;
            });
            var nextBeam = [];
            for (var ei = 0; ei < expanded.length && nextBeam.length < beamWidth; ei++) {
                var candidate = expanded[ei];
                var duplicate = false;
                for (var selected = 0; selected < nextBeam.length; selected++) {
                    if (Math.hypot(candidate.x - nextBeam[selected].x,
                        candidate.y - nextBeam[selected].y) < 13) {
                        duplicate = true;
                        break;
                    }
                }
                if (!duplicate) nextBeam.push(candidate);
            }
            if (!nextBeam.length) break;
            beam = nextBeam;
            if (plannerBudgetExceeded) break;
        }

        var planningDuration = Math.max(0, now() - plannerStartedAt);
        // Self-tuning CPU budget: if a barrage makes route search expensive, reduce
        // search breadth/depth temporarily; recover toward full intelligence when cheap.
        if (planningDuration > threatBudget.cpuBudgetMs) {
            gerAIPlannerQuality = Math.max(0.46, gerAIPlannerQuality * 0.68);
        } else if (planningDuration < threatBudget.cpuBudgetMs * 0.58) {
            gerAIPlannerQuality = Math.min(1, gerAIPlannerQuality + 0.025);
        }

        var best = null, bestScore = -Infinity;
        for (var finalIndex = 0; finalIndex < beam.length; finalIndex++) {
            var finalNode = beam[finalIndex];
            var remainingGoalDistance = Math.hypot(goalX - finalNode.x, goalY - finalNode.y);
            var finalScore = finalNode.score - remainingGoalDistance * 0.19 -
                finalNode.hardHits * 80;
            var direction = companionTrainingDirection(startX, startY,
                finalNode.firstX, finalNode.firstY);
            finalScore += Math.sin(direction * 12.9898 + finalIndex * 78.233) * 0.03;
            if (!best || finalNode.hardHits < best.hardHits - 0.0001 ||
                (Math.abs(finalNode.hardHits - best.hardHits) <= 0.0001 && finalScore > bestScore)) {
                bestScore = finalScore;
                best = finalNode;
            }
        }
        if (best) {
            return {
                x: best.firstX, y: best.firstY,
                safe: best.hardHits === 0,
                score: bestScore,
                predictedHardHits: best.hardHits,
                horizonFrames: maxHorizon
            };
        }
        return {
            x: Math.max(left, Math.min(right, goalX)),
            y: Math.max(top, Math.min(bottom, goalY)),
            safe: false, score: -Infinity
        };
    }

    function chooseCompanionGoal(ctx, playerX, playerY, boss, frameScale) {
        var playerHp = Math.max(0, Number(ctx.getPlayerHp && ctx.getPlayerHp()) || 0);
        var playerMaxHp = Math.max(1, Number(ctx.getPlayerMaxHp && ctx.getPlayerMaxHp()) || 1);
        var lowHp = playerHp / playerMaxHp < 0.45;

        if (state.healState !== "idle") {
            var healSide = Number(state.healSide) || 1;
            return {
                x: Math.max(30, Math.min(370, playerX + healSide * 43)),
                y: Math.max(28, Math.min(456, playerY - 7))
            };
        }

        var bossX = Number(boss && boss.x);
        var bossY = Number(boss && boss.y);
        if (Number.isFinite(bossX) && Number.isFinite(bossY)) {
            // Close the gap, hold striking range, and keep changing angle like an active fighter.
            var leadX = Math.max(-20, Math.min(20, (Number(boss.vx) || 0) * 5));
            var leadY = Math.max(-15, Math.min(15, (Number(boss.vy) || 0) * 5));
            var predictedX = bossX + leadX;
            var predictedY = bossY + leadY;
            var shotgunMod = isLivingStoneContext(ctx) ? getLivingStoneGERMod(ctx) : null;
            if (shotgunMod && shotgunMod.type === 1) {
                // During the Stone's shotgun phase, stay on the far side of the boss,
                // opposite Giorno's firing lane. A tiny lateral shift prevents GER
                // from becoming a stationary target without returning to the boss's front.
                var towardBossX = predictedX - playerX;
                var towardBossY = predictedY - playerY;
                var towardBossLength = Math.max(1, Math.hypot(towardBossX, towardBossY));
                var forwardX = towardBossX / towardBossLength;
                var forwardY = towardBossY / towardBossLength;
                var lateralShift = Math.sin(now() / 430 + state.orbitPhase) * 5;
                var rearDistance = 52;
                return {
                    x: Math.max(24, Math.min(376,
                        predictedX + forwardX * rearDistance - forwardY * lateralShift)),
                    y: Math.max(20, Math.min(480,
                        predictedY + forwardY * rearDistance + forwardX * lateralShift))
                };
            }
            var awayX = state.x - predictedX;
            var awayY = state.y - predictedY;
            var distance = Math.hypot(awayX, awayY);

            if (distance < 12) {
                awayX = playerX - predictedX;
                awayY = playerY - predictedY;
                distance = Math.hypot(awayX, awayY);
            }
            if (distance < 1) {
                awayX = 1;
                awayY = 0;
                distance = 1;
            }

            var angle = Math.atan2(awayY, awayX);
            angle += Math.sin(now() / 620 + state.orbitPhase) *
                (isLivingStoneContext(ctx) ? 0.18 : 0.34);
            var desiredRange = isLivingStoneContext(ctx)
                ? 86 + Math.sin(now() / 510 + state.orbitPhase * 0.7) * 6
                : 122 + Math.sin(now() / 510 + state.orbitPhase * 0.7) * 9;
            var goalX = predictedX + Math.cos(angle) * desiredRange;
            var goalY = predictedY + Math.sin(angle) * desiredRange;

            if (goalX < 28 || goalX > 372) {
                angle = Math.PI - angle;
                goalX = predictedX + Math.cos(angle) * desiredRange;
                goalY = predictedY + Math.sin(angle) * desiredRange;
            }
            if (goalY < 24 || goalY > 476) {
                angle = -angle;
                goalX = predictedX + Math.cos(angle) * desiredRange;
                goalY = predictedY + Math.sin(angle) * desiredRange;
            }
            goalX = Math.max(24, Math.min(376, goalX));
            goalY = Math.max(20, Math.min(480, goalY));

            if (lowHp) {
                goalX = goalX * 0.91 + playerX * 0.09;
                goalY = goalY * 0.91 + playerY * 0.09;
            }
            return { x: goalX, y: goalY };
        }

        // Antispiralshchik fallback: patrol near the boss, never follow Giorno.
        if (ctx.type === "antispiral") {
            var antiBoss = typeof window.getAntiSpiralBossPosition === "function"
                ? window.getAntiSpiralBossPosition() : null;
            var antiBossX = Number(antiBoss && antiBoss.x);
            var antiBossY = Number(antiBoss && antiBoss.y);
            if (Number.isFinite(antiBossX) && Number.isFinite(antiBossY)) {
                var patrolAngle = Math.atan2(state.y - antiBossY, state.x - antiBossX) +
                    Math.sin(now() / 680 + state.orbitPhase) * 0.28;
                return {
                    x: Math.max(24, Math.min(376, antiBossX + Math.cos(patrolAngle) * 122)),
                    y: Math.max(20, Math.min(480, antiBossY + Math.sin(patrolAngle) * 122))
                };
            }
        }
        // Other bosses: stay beside Giorno only when no boss target exists.
        state.companionModeTimer = Math.max(0, (Number(state.companionModeTimer) || 0) - frameScale);
        if (state.companionModeTimer <= 0) {
            state.companionSide = Math.random() < 0.5 ? -1 : 1;
            state.companionOffsetX = (Math.random() - 0.5) * 38;
            state.companionOffsetY = (Math.random() - 0.5) * 28;
            state.companionModeTimer = 80 + Math.floor(Math.random() * 70);
        }
        return {
            x: Math.max(28, Math.min(372, playerX + (Number(state.companionSide) || 1) * 42 + (Number(state.companionOffsetX) || 0))),
            y: Math.max(18, Math.min(476, playerY - 18 + (Number(state.companionOffsetY) || 0)))
        };
    }


    function cleanCompanionTrainingKey(value, maxLength) {
        var key = String(value || "unknown").toLowerCase()
            .replace(/[^a-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "");
        return (key || "unknown").slice(0, maxLength || 80);
    }

    function companionTrainingBossKey(ctx) {
        if (window.__mbGERTrainingMode === true && window.__mbGERTrainingBossKey) {
            return cleanCompanionTrainingKey(window.__mbGERTrainingBossKey, 64);
        }
        var liveType = cleanCompanionTrainingKey(ctx && ctx.type, 64);
        // Match live bosses with the stable keys used by the training arena.
        // This makes the 100-agent experience available in ordinary battles.
        var trainingKeyByLiveBoss = {
            stone: "ger_unique_200",
            waystar: "ger_unique_500",
            rwb: "ger_unique_1000",
            stonesuper: "ger_unique_2000"
        };
        return trainingKeyByLiveBoss[liveType] || liveType;
    }

    function companionTrainingAttackKey(attack, fallback) {
        var base = attack && (attack.type || attack.kind || attack.attackType) || fallback || "unknown";
        var key = String(base);
        if (attack && attack.attackKind) key += "_" + String(attack.attackKind);
        return cleanCompanionTrainingKey(key, 80);
    }

    function companionTrainingDirection(fromX, fromY, toX, toY) {
        var angle = Math.atan2(toY - fromY, toX - fromX);
        return (Math.round(angle / (Math.PI / 4)) + 8) % 8;
    }

    function updateTrainingNextAttackPrediction(attackKey, current) {
        attackKey = cleanCompanionTrainingKey(attackKey, 80);
        if (!attackKey) return;
        state.lastResolvedTrainingAttackKey = attackKey;
        var api = window.MBGERTraining;
        if (!api || typeof api.getNextAttackStats !== "function") return;
        var rows = api.getNextAttackStats(companionTrainingBossKey(getContext()), attackKey);
        if (!Array.isArray(rows) || !rows.length) return;
        var total = 0, best = null;
        for (var i = 0; i < rows.length; i++) {
            var count = Number(rows[i] && rows[i].sample_count) || 0;
            total += count;
            if (!best || count > (Number(best.sample_count) || 0)) best = rows[i];
        }
        var bestCount = Number(best && best.sample_count) || 0;
        var nextKey = cleanCompanionTrainingKey(best && best.nextAttackKey, 80);
        if (nextKey && bestCount >= 3 && total > 0 && bestCount / total >= 0.2) {
            state.predictedNextAttackKey = nextKey;
            state.predictedNextAttackUntil = (Number(current) || now()) + 6500;
        } else {
            state.predictedNextAttackKey = null;
            state.predictedNextAttackUntil = 0;
        }
    }

    function recordCompanionTrainingOutcome(data, outcome, damageTaken, reason, current) {
        // In player-teacher mode the training samples must describe the human's
        // movement, not the companion's autonomous path.
        if (window.__mbBossTestMode && window.__mbBossTestMode.playerTeacherPhase === true) return;
        if (!data || !window.MBGERTraining ||
            typeof window.MBGERTraining.recordOutcome !== "function") return;
        var payload = Object.assign({}, data);
        payload.features = Object.assign({}, data.features || {}, {
            outcomeReason: String(reason || "not_specified").slice(0, 48)
        });
        window.MBGERTraining.recordOutcome(payload, outcome, damageTaken || 0);
        if (outcome === "evaded" || outcome === "blocked" || outcome === "hit") {
            updateTrainingNextAttackPrediction(data.attackKey, current);
        }
    }

    function resolveCompanionTrainingIntercept(sourceAction, damageTaken) {
        if (!sourceAction || !Array.isArray(state.trainingPendingDecisions)) return;
        for (var i = state.trainingPendingDecisions.length - 1; i >= 0; i--) {
            var pending = state.trainingPendingDecisions[i];
            if (pending && pending.attack === sourceAction) {
                recordCompanionTrainingOutcome(
                    pending.data, "blocked", damageTaken || 0, "intercepted_by_ger", now()
                );
                state.trainingPendingDecisions.splice(i, 1);
                return;
            }
        }
    }

    function resolveCompanionTrainingOutcomes(ctx, current) {
        var pending = state.trainingPendingDecisions;
        if (!Array.isArray(pending) || !ctx) return;
        var currentHp = typeof ctx.getPlayerHp === "function" ? Number(ctx.getPlayerHp()) : NaN;
        if (Number.isFinite(currentHp)) {
            var previousHp = Number(state.trainingLastPlayerHp);
            if (Number.isFinite(previousHp) && pending.length &&
                currentHp < previousHp - 0.5 && current >= (Number(state.trainingDamageCooldownUntil) || 0)) {
                var hitIndex = -1;
                var earliestDecision = Infinity;
                for (var h = 0; h < pending.length; h++) {
                    var candidate = pending[h];
                    var damageSeqAtDecision = Number(candidate && candidate.damageSequenceAtDecision) || 0;
                    var decisionAt = Number(candidate && candidate.decisionAt) || current;
                    if (candidate && candidate.data && damageSeqAtDecision < (Number(state.trainingDamageSequence) || 0) + 1 &&
                        decisionAt < earliestDecision) {
                        hitIndex = h;
                        earliestDecision = decisionAt;
                    }
                }
                if (hitIndex >= 0) {
                    var hitEntry = pending.splice(hitIndex, 1)[0];
                    state.trainingDamageSequence = (Number(state.trainingDamageSequence) || 0) + 1;
                    state.trainingDamageCooldownUntil = current + 450;
                    recordCompanionTrainingOutcome(
                        hitEntry.data, "hit", Math.max(0, previousHp - currentHp),
                        "player_hp_dropped_during_dodge_window", current
                    );
                }
            }
            state.trainingLastPlayerHp = currentHp;
        }
        if (!pending.length) return;
        var fightSnapshot = getGERAIFightSnapshot(ctx);
        var attacks = fightSnapshot.attacks || [];
        var waves = fightSnapshot.waves || [];
        for (var i = pending.length - 1; i >= 0; i--) {
            var entry = pending[i];
            if (!entry || !entry.attack) {
                pending.splice(i, 1);
                continue;
            }
            var active = attacks.indexOf(entry.attack) >= 0 || waves.indexOf(entry.attack) >= 0;
            var stillDangerous = false;
            if (active) {
                try {
                    stillDangerous = !!companionThreatAt(entry.attack, state.x, state.y, 0, true);
                } catch (_error) {}
            }
            if (!stillDangerous && entry.safeSince === null) entry.safeSince = current;
            else if (stillDangerous) entry.safeSince = null;

            if (current >= entry.resolveAt && entry.safeSince !== null &&
                current - entry.safeSince >= 240) {
                recordCompanionTrainingOutcome(
                    entry.data, "evaded", 0, "hazard_passed_without_player_damage", current
                );
                pending.splice(i, 1);
            } else if (current >= entry.maxResolveAt) {
                recordCompanionTrainingOutcome(
                    entry.data, "unknown", 0, "hazard_not_resolved_before_timeout", current
                );
                pending.splice(i, 1);
            }
        }
    }


    function finishCompanionTrainingSession(result) {
        if (Array.isArray(state.trainingPendingDecisions)) {
            for (var i = 0; i < state.trainingPendingDecisions.length; i++) {
                var pending = state.trainingPendingDecisions[i];
                if (pending && pending.data) {
                    recordCompanionTrainingOutcome(
                        pending.data, "unknown", 0, "session_ended_before_outcome", now()
                    );
                }
            }
            state.trainingPendingDecisions = [];
        }
        if (window.MBGERTraining && typeof window.MBGERTraining.finish === "function") {
            var finishTraining = function () {
                return window.MBGERTraining.finish(result || "aborted");
            };
            // The parallel primary agents write their final per-agent scores into
            // session metadata. Do not close the shared session before that write settles.
            var swarmSave = window.__mbGERTrainingSwarmSavePromise;
            if (swarmSave && typeof swarmSave.then === "function") {
                Promise.resolve(swarmSave).catch(function (error) {
                    console.warn("[GER training] Parallel agent summary will be retried by the persistent queue:",
                        error && error.message ? error.message : error);
                }).then(finishTraining);
            } else {
                finishTraining();
            }
        }
    }


    function requestCompanionTrainingStart(ctx, current) {
        // The moderator training arena owns the single server session for teacher and swarm phases.
        if (window.__mbBossTestMode && window.__mbBossTestMode.gerTraining === true) return;
        if (!state.active || state.trainingSessionStarted || state.trainingStartInFlight ||
            current < (Number(state.trainingRetryAt) || 0)) return;
        if (!window.MBGERTraining || typeof window.MBGERTraining.start !== "function") return;

        var bossKey = companionTrainingBossKey(ctx);
        state.trainingBossKey = bossKey;
        state.trainingRetryAt = current + 4000;
        state.trainingStartInFlight = true;
        var trainingOptions = window.__mbGERTrainingOptions || {};
        Promise.resolve(window.MBGERTraining.start(bossKey, {
            arenaMode: ctx && ctx.type ? ctx.type : "unknown",
            gameVersion: "ger-dodge-training-3",
            trainingMode: window.__mbGERTrainingMode === true,
            trainingProfile: trainingOptions.trainingProfile === "unique_mix" ? "unique_mix" : "standard",
            speedMultiplier: Number(trainingOptions.speedMultiplier) || 1
        })).then(function (result) {
            if (state.active && state.trainingBossKey === bossKey && result && result.sessionId) {
                state.trainingSessionStarted = true;
                // Training memory augments tactics. It must never downgrade GER's
                // permanently maxed decision-making skill.
                state.aiSkill = GER_AI_SKILL;
            }
        }).catch(function (error) {
            console.warn("[GER training] Start retry failed:", error && error.message ? error.message : error);
        }).finally(function () {
            state.trainingStartInFlight = false;
        });
    }

    function spawnHitEffect(x, y, color) {
        try {
            if (typeof window.addWaystarShockwave === "function") {
                window.addWaystarShockwave(x, y, color || "#f7d95d", 48, 10, 2);
            } else if (typeof window.addShockwaveRing === "function") {
                window.addShockwaveRing(x, y, color || "#f7d95d", 48, 10, 2);
            }
        } catch (e) {}
    }

    function getUniqueBossTarget(ctx, targetId) {
        try {
            if (ctx && ctx.type !== "arena" && typeof window.getDioUniqueBossTarget === "function") {
                var sharedTarget = window.getDioUniqueBossTarget(ctx, targetId);
                if (sharedTarget) return sharedTarget;
            }
        } catch (e) {}
        // Kaido is not in DIO's shared target registry. His own context already
        // exposes the real boss position and HP, so GER must build its local target.
        if (ctx && ctx.type === "kaido" && typeof ctx.getBossPosition === "function") {
            try {
                var kaidoBoss = ctx.getBossPosition();
                if (kaidoBoss && Number.isFinite(Number(kaidoBoss.x)) &&
                    Number.isFinite(Number(kaidoBoss.y))) {
                    var kaidoMaxHp = Math.max(1,
                        Number(ctx.getBossMaxHp && ctx.getBossMaxHp()) || 1);
                    var kaidoHp = Math.max(0,
                        Number(ctx.getBossHp && ctx.getBossHp()) || 0);
                    return {
                        type: "kaido",
                        id: String(kaidoBoss.id || "kaido"),
                        x: Number(kaidoBoss.x),
                        y: Number(kaidoBoss.y),
                        size: Math.max(12, Number(kaidoBoss.radius) || 44),
                        hp: kaidoHp,
                        maxHp: kaidoMaxHp,
                        ref: kaidoBoss
                    };
                }
            } catch (e) {}
        }
        return null;
    }

    function stopMudaMusic() {
        mudaAudioToken++;
        if (mudaAudioStopTimer && typeof window.clearTimeout === "function") {
            window.clearTimeout(mudaAudioStopTimer);
        }
        mudaAudioStopTimer = 0;
        if (mudaAudio) {
            try {
                mudaAudio.pause();
                mudaAudio.currentTime = 0;
            } catch (e) {}
        }
    }

    function startMudaMusic() {
        stopMudaMusic();
        var token = mudaAudioToken;
        var playedBySharedAudio = false;
        try {
            if (typeof window.dioPlaySound === "function") {
                var sharedAudio = window.dioPlaySound(GE_MUDA_SOUND, 0.82);
                if (sharedAudio) {
                    mudaAudio = sharedAudio;
                    playedBySharedAudio = true;
                }
            }
        } catch (e) {}

        try {
            if (!mudaAudio) {
                mudaAudio = new Audio();
                mudaAudio.preload = "auto";
                mudaAudio.src = GE_MUDA_SOUND;
            }
            if (!playedBySharedAudio) {
                mudaAudio.pause();
                mudaAudio.currentTime = 0;
                mudaAudio.volume = 0.82;
                mudaAudio.playbackRate = 1;
                var playPromise = mudaAudio.play();
                if (playPromise && typeof playPromise.catch === "function") {
                    playPromise.catch(function () {});
                }
            }
        } catch (e) {}

        if (typeof window.setTimeout === "function") {
            mudaAudioStopTimer = window.setTimeout(function () {
                if (token === mudaAudioToken) stopMudaMusic();
            }, GE_MUDA_DURATION);
        }
    }

    function registerCompanionInterception(sourceAction) {
        if (sourceAction && sourceAction._mbGERInterceptionRegistered) return;
        if (sourceAction && typeof sourceAction === "object") sourceAction._mbGERInterceptionRegistered = true;
        resolveCompanionTrainingIntercept(sourceAction, 0);
        state.hitFlash = Math.max(Number(state.hitFlash) || 0, 8);
        state.lastHitAt = now();
        addCharge(8);
        spawnHitEffect(state.x, state.y, "#ffe887");
    }

        function applyCompanionBossDamage(ctx, target, amount) {
        if (!ctx) return false;
        var damage = Math.max(1, Math.ceil(Number(amount) || 1));
        var kaidoHpBefore = ctx.type === "kaido" && typeof ctx.getBossHp === "function"
            ? Number(ctx.getBossHp()) : NaN;

        if (target && typeof window.MBDioApplyBossDamage === "function") {
            var beforeTarget = getUniqueBossTarget(ctx, target.id) || target;
            var beforeHp = Number(beforeTarget && beforeTarget.hp);
            try {
                window.__mbGERTrainingSwarmDamageInFlight = true;
                window.MBDioApplyBossDamage(target.type, target.id, damage);
                window.__mbGERTrainingSwarmDamageInFlight = false;
                var afterTarget = getUniqueBossTarget(ctx, target.id);
                var afterHp = Number(afterTarget && afterTarget.hp);
                if (Number.isFinite(beforeHp) && Number.isFinite(afterHp) && afterHp < beforeHp) {
                    if (typeof window.showFloatingText === "function") {
                        window.showFloatingText("-" + Math.ceil(beforeHp - afterHp) + " GER", "#ffe29a");
                    }
                    return true;
                }
            } catch (e) { window.__mbGERTrainingSwarmDamageInFlight = false; }
        }

        if (typeof window.MBApplyBossDamage === "function") {
            try {
                window.__mbGERTrainingSwarmDamageInFlight = true;
                var dealt = Number(window.MBApplyBossDamage(ctx, damage, "Gold Experience Requiem")) || 0;
                window.__mbGERTrainingSwarmDamageInFlight = false;
                if (dealt > 0) return true;
            } catch (e) { window.__mbGERTrainingSwarmDamageInFlight = false; }
        }

        if (ctx.type === "kaido" && typeof ctx.damageBoss === "function") {
            var currentKaidoHp = Number(ctx.getBossHp && ctx.getBossHp());
            if (Number.isFinite(kaidoHpBefore) && Number.isFinite(currentKaidoHp) &&
                currentKaidoHp < kaidoHpBefore) return true;
            if (Number.isFinite(currentKaidoHp) && currentKaidoHp > 0) {
                try {
                    ctx.damageBoss(damage);
                    return Number(ctx.getBossHp()) < currentKaidoHp;
                } catch (e) {}
            }
            return false;
        }
        if (ctx.type === "arena") {
            var before = Number(ctx.getBossHp && ctx.getBossHp()) || 0;
            if (!(before > 0) || typeof ctx.setBossMaxHp !== "function") return false;
            try {
                ctx.setBossMaxHp(Math.max(0, before - damage));
                return Number(ctx.getBossHp()) < before;
            } catch (e) {}
        }
        return false;
    }

    function getAttackBossMaxHp(ctx, target) {
        if (ctx && ctx.type === "arena" && window.__mbGERTrainingMode === true &&
            window.__mbGERTrainingOptions && window.__mbGERTrainingOptions.trainingProfile === "unique_mix") {
            // Fixed damage reference lets the moderator's dummy HP setting control training endurance.
            return Math.max(10000, Math.min(100000000,
                Number(trainingOptions.damageReferenceHp) || 450000));
        }
        if (ctx && ctx.type === "waystar" && typeof ctx.getBossMaxHp === "function") {
            try {
                var sharedMax = Number(ctx.getBossMaxHp()) || 0;
                if (sharedMax > 0) return sharedMax;
            } catch (e) {}
        }
        var hp = Number(target && target.maxHp) || 0;
        if (!(hp > 0) && ctx && typeof ctx.getBossMaxHp === "function") {
            try { hp = Number(ctx.getBossMaxHp()) || 0; } catch (e) {}
        }
        if (!(hp > 0) && ctx && typeof ctx.getBossHp === "function") {
            try { hp = Number(ctx.getBossHp()) || 0; } catch (e) {}
        }
        return Math.max(1, hp);
    }

    function finishMudaCombo() {
        state.combo = null;
        state.attackFrame = 0;
        state.attackType = null;
        stopMudaMusic();
    }

    function beginMudaCombo(ctx, target, card) {
        if (!ctx || now() < state.comboCooldownUntil) return false;
        if (ctx.type !== "arena" && !target) return false;
        var current = now();
        var maxHp = getAttackBossMaxHp(ctx, target);
        var damagePerHit = Math.max(1, Math.ceil(maxHp * GE_COMPANION_DAMAGE_RATE *
            getLivingStoneGERDamageMultiplier(ctx, true)));
        var total = damagePerHit * GE_MUDA_HITS;
        var comboDuration = GE_MUDA_DURATION;
        var boss = target || getBossPosition(ctx, state.x, state.y);
        state.windup = 0;
        state.swingTimer = 0;
        state.punch = null;
        state.combo = {
            type: ctx.type,
            id: target ? target.id : null,
            total: total,
            damagePerHit: damagePerHit,
            hitIndex: 0,
            hitCount: GE_MUDA_HITS,
            nextHitAt: current,
            startedAt: current,
            duration: comboDuration,
            endsAt: current + comboDuration,
            x: Number(boss.x) || state.x,
            y: Number(boss.y) || state.y
        };
        state.comboCooldownUntil = current + comboDuration + 700;
        state.nextAttackAt = state.comboCooldownUntil;
        state.nextMudaAt = current + (11000 + Math.random() * 6000) *
            getLivingStoneGERMudaCooldownMultiplier(ctx);
        state.attackUntil = current + 150;
        state.attackFrame = 0;
        state.attackType = "muda";
        state.lastAttackType = "muda";
        toast("GOLD EXPERIENCE: MUDA MUDA MUDA!", "#ffe28a");
        spawnHitEffect(state.x, state.y, "#ffe28a");
        startMudaMusic();
        return true;
    }

    function beginMudaSealCombo(ctx, seal) {
        if (!ctx || ctx.type !== "antispiral" || !seal ||
            now() < state.comboCooldownUntil || state.combo) return false;
        var current = now();
        var duration = GE_MUDA_DURATION;
        state.windup = 0;
        state.swingTimer = 0;
        state.punch = null;
        state.combo = {
            type: "antispiral",
            id: null,
            antiSpiralSeal: true,
            sealIndex: Number(seal.index),
            total: 0.5 * GE_MUDA_HITS,
            damagePerHit: 0.5,
            hitIndex: 0,
            hitCount: GE_MUDA_HITS,
            nextHitAt: current,
            startedAt: current,
            duration: duration,
            endsAt: current + duration,
            x: Number(seal.x) || state.x,
            y: Number(seal.y) || state.y
        };
        state.comboCooldownUntil = current + duration + 700;
        state.nextAttackAt = state.comboCooldownUntil;
        state.nextMudaAt = current + (11000 + Math.random() * 6000) *
            getLivingStoneGERMudaCooldownMultiplier(ctx);
        state.attackUntil = current + 150;
        state.attackFrame = 0;
        state.attackType = "muda";
        state.lastAttackType = "muda";
        toast("GOLD EXPERIENCE: MUDA MUDA MUDA!", "#ffe28a");
        spawnHitEffect(state.x, state.y, "#ffe28a");
        startMudaMusic();
        return true;
    }

    function updateMudaCombo(ctx) {
        var combo = state.combo;
        if (!combo) return;
        var current = now();
        if (!ctx || ctx.type !== combo.type) {
            finishMudaCombo();
            return;
        }

        if (combo.antiSpiralSeal && ctx.type === "antispiral") {
            var sealInfo = typeof window.getAntiSpiralBossCompanionInfo === "function"
                ? window.getAntiSpiralBossCompanionInfo() : null;
            var activeSeals = sealInfo && Array.isArray(sealInfo.seals) ? sealInfo.seals : [];
            var activeSeal = null;
            for (var sealIndex = 0; sealIndex < activeSeals.length; sealIndex++) {
                if (activeSeals[sealIndex] &&
                    activeSeals[sealIndex].index === combo.sealIndex) {
                    activeSeal = activeSeals[sealIndex];
                    break;
                }
            }
            if (!activeSeal) {
                finishMudaCombo();
                if (state.antiSpiralSealTargetIndex === combo.sealIndex) {
                    state.antiSpiralSealTargetIndex = null;
                }
                return;
            }

            combo.x = Number(activeSeal.x);
            combo.y = Number(activeSeal.y);
            var sealHitInterval = (Number(combo.duration) || GE_MUDA_DURATION) / GE_MUDA_HITS;
            while (combo.hitIndex < combo.hitCount &&
                current >= combo.startedAt + combo.hitIndex * sealHitInterval) {
                var stillActiveInfo = typeof window.getAntiSpiralBossCompanionInfo === "function"
                    ? window.getAntiSpiralBossCompanionInfo() : null;
                var stillActiveSeals = stillActiveInfo && Array.isArray(stillActiveInfo.seals)
                    ? stillActiveInfo.seals : [];
                var sealStillExists = false;
                for (var activeIndex = 0; activeIndex < stillActiveSeals.length; activeIndex++) {
                    if (stillActiveSeals[activeIndex] &&
                        stillActiveSeals[activeIndex].index === combo.sealIndex) {
                        sealStillExists = true;
                        combo.x = Number(stillActiveSeals[activeIndex].x);
                        combo.y = Number(stillActiveSeals[activeIndex].y);
                        break;
                    }
                }
                if (!sealStillExists) {
                    finishMudaCombo();
                    if (state.antiSpiralSealTargetIndex === combo.sealIndex) {
                        state.antiSpiralSealTargetIndex = null;
                    }
                    return;
                }

                combo.hitIndex++;
                state.attackFrame = combo.hitIndex;
                if (typeof window.damageAntiSpiralSeal === "function") {
                    window.damageAntiSpiralSeal(combo.sealIndex, 0.5);
                }
                combo.nextHitAt = combo.startedAt + combo.hitIndex * sealHitInterval;
                state.attackUntil = current + 145;
                state.lastMudaImpactAt = current;
                state.lastMudaImpactX = combo.x + (Math.random() - 0.5) * 7;
                state.lastMudaImpactY = combo.y + (Math.random() - 0.5) * 7;
                state.lastMudaImpactIndex = combo.hitIndex;
                spawnPunchEffect(state.lastMudaImpactX, state.lastMudaImpactY,
                    Math.atan2(combo.y - state.y, combo.x - state.x), true);
            }

            if (current >= combo.endsAt) finishMudaCombo();
            return;
        }

        var target = combo.type === "arena" ? null : getUniqueBossTarget(ctx, combo.id);
        if (combo.type !== "arena" && !target) {
            finishMudaCombo();
            return;
        }
        var boss = target || getBossPosition(ctx, state.x, state.y);
        combo.x = Number(boss.x) || combo.x;
        combo.y = Number(boss.y) || combo.y;

        var hitInterval = (Number(combo.duration) || GE_MUDA_DURATION) / GE_MUDA_HITS;
        while (combo.hitIndex < combo.hitCount &&
            current >= combo.startedAt + combo.hitIndex * hitInterval) {
            var previousIndex = combo.hitIndex;
            combo.hitIndex++;
            state.attackFrame = combo.hitIndex;
            var hitDamage = Math.max(1, Number(combo.damagePerHit) ||
                Math.ceil(getAttackBossMaxHp(ctx, target) * GE_COMPANION_DAMAGE_RATE));
            applyCompanionBossDamage(ctx, target, hitDamage);
            combo.nextHitAt = combo.startedAt + combo.hitIndex * hitInterval;
            state.attackUntil = current + 145;
            state.lastMudaImpactAt = current;
            state.lastMudaImpactX = combo.x + (Math.random() - 0.5) * 7;
            state.lastMudaImpactY = combo.y + (Math.random() - 0.5) * 7;
            state.lastMudaImpactIndex = combo.hitIndex;
            spawnPunchEffect(state.lastMudaImpactX, state.lastMudaImpactY,
                Math.atan2(combo.y - state.y, combo.x - state.x), true);
        }

        if (current >= combo.endsAt) {
            finishMudaCombo();
        }
    }

    function spawnPunchEffect(x, y, angle, heavy) {
        var current = now();
        var effects = Array.isArray(state.punchEffects) ? state.punchEffects : [];
        state.punchEffects = effects;
        effects.push({
            kind: "burst", x: Number(x) || 0, y: Number(y) || 0,
            angle: Number(angle) || 0, startedAt: current,
            duration: heavy ? 300 : 220, heavy: !!heavy
        });

        var count = heavy ? 13 : 8;
        for (var i = 0; i < count; i++) {
            var a = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.45;
            var speed = (heavy ? 2.4 : 1.7) + Math.random() * (heavy ? 3.8 : 2.6);
            var life = 10 + Math.random() * 9;
            effects.push({
                kind: "spark", x: Number(x) || 0, y: Number(y) || 0,
                vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
                life: life, maxLife: life,
                size: 1.2 + Math.random() * (heavy ? 2.5 : 1.8),
                color: i % 3 === 0 ? "#fff8d8" : (i % 2 === 0 ? "#ffd66b" : "#f4a52b")
            });
        }
        if (effects.length > 110) effects.splice(0, effects.length - 110);
        spawnHitEffect(Number(x) || 0, Number(y) || 0, heavy ? "#fff0a4" : "#ffd66b");
    }

    function updatePunchEffects(frameScale) {
        var effects = state.punchEffects;
        if (!Array.isArray(effects) || !effects.length) return;
        for (var i = effects.length - 1; i >= 0; i--) {
            var effect = effects[i];
            if (!effect) {
                effects.splice(i, 1);
                continue;
            }
            if (effect.kind === "spark") {
                effect.x += (Number(effect.vx) || 0) * frameScale;
                effect.y += (Number(effect.vy) || 0) * frameScale;
                effect.vx *= Math.pow(0.91, frameScale);
                effect.vy *= Math.pow(0.91, frameScale);
                effect.life -= frameScale;
                if (effect.life <= 0) effects.splice(i, 1);
            } else if (now() - effect.startedAt >= effect.duration) {
                effects.splice(i, 1);
            }
        }
    }

    function beginCompanionPunch(ctx, target) {
        if (!ctx || state.punch || state.combo || state.attackCooldown > 0) return false;
        if (ctx.type !== "arena" && !target) return false;
        var boss = target || getBossPosition(ctx, state.x, state.y);
        var dx = Number(boss.x) - state.x;
        var dy = Number(boss.y) - state.y;
        var distance = Math.max(1, Math.hypot(dx, dy));
        if (distance < 14 || distance > 190) return false;

        var travelFrames = Math.max(3, Math.min(16, distance / 8));
        var leadX = Math.max(-2.2, Math.min(2.2, Number(boss.vx) || 0)) * travelFrames * 0.65;
        var leadY = Math.max(-1.8, Math.min(1.8, Number(boss.vy) || 0)) * travelFrames * 0.65;
        var angle = Math.atan2(dy + leadY, dx + leadX);
        var maxHp = getAttackBossMaxHp(ctx, target);

        state.punchHand = (Number(state.punchHand) || 1) * -1;
        state.punch = {
            targetType: ctx.type, targetId: target ? target.id : null,
            targetX: Number(boss.x) || state.x, targetY: Number(boss.y) || state.y,
            angle: angle, side: state.punchHand, startedAt: now(), duration: 235,
            damage: Math.max(1, Math.ceil(maxHp * GE_COMPANION_DAMAGE_RATE *
                getLivingStoneGERDamageMultiplier(ctx, false))), hitDone: false
        };
        var punchCooldown = 24 + Math.floor(Math.random() * 5);
        punchCooldown *= getLivingStoneGERAttackCooldownMultiplier(ctx);
        state.attackCooldown = Math.max(8, Math.floor(punchCooldown));
        state.attackUntil = now() + 235;
        state.attackType = "punch";
        state.lastAttackType = "punch";
        state.facing = Math.cos(angle) < 0 ? -1 : 1;
        return true;
    }

    function beginCompanionSealPunch(ctx, seal) {
        if (!ctx || ctx.type !== "antispiral" || !seal || state.punch || state.combo ||
            state.attackCooldown > 0) return false;
        var dx = Number(seal.x) - state.x;
        var dy = Number(seal.y) - state.y;
        var distance = Math.hypot(dx, dy);
        if (distance < 14 || distance > 104) return false;
        var angle = Math.atan2(dy, dx);
        state.punchHand = (Number(state.punchHand) || 1) * -1;
        state.punch = {
            targetType: "antispiral", targetId: null,
            targetX: Number(seal.x), targetY: Number(seal.y),
            angle: angle, side: state.punchHand,
            startedAt: now(), duration: 235, damage: 0.5,
            hitDone: false, antiSpiralSeal: true, sealIndex: Number(seal.index)
        };
        state.attackCooldown = 32;
        state.attackUntil = now() + 235;
        state.attackType = "sealPunch";
        state.lastAttackType = "sealPunch";
        state.facing = Math.cos(angle) < 0 ? -1 : 1;
        return true;
    }

    function updateCompanionPunch(ctx, current) {
        var punch = state.punch;
        if (!punch || !ctx) return;
        if (punch.antiSpiralSeal && ctx.type === "antispiral") {
            var sealInfo = typeof window.getAntiSpiralBossCompanionInfo === "function"
                ? window.getAntiSpiralBossCompanionInfo() : null;
            var activeSeals = sealInfo && Array.isArray(sealInfo.seals) ? sealInfo.seals : [];
            var activeSeal = null;
            for (var si = 0; si < activeSeals.length; si++) {
                if (activeSeals[si] && activeSeals[si].index === punch.sealIndex) {
                    activeSeal = activeSeals[si];
                    break;
                }
            }
            if (!activeSeal) {
                state.punch = null;
                state.attackType = null;
                state.antiSpiralSealTargetIndex = null;
                return;
            }
            punch.targetX = Number(activeSeal.x);
            punch.targetY = Number(activeSeal.y);
            punch.angle = Math.atan2(punch.targetY - state.y, punch.targetX - state.x);
            state.facing = Math.cos(punch.angle) < 0 ? -1 : 1;
            var sealElapsed = current - punch.startedAt;
            if (!punch.hitDone && sealElapsed >= 92) {
                if (typeof window.damageAntiSpiralSeal === "function") {
                    window.damageAntiSpiralSeal(punch.sealIndex, 0.5);
                }
                punch.hitDone = true;
                spawnPunchEffect(punch.targetX, punch.targetY, punch.angle, false);
            }
            if (sealElapsed >= punch.duration) {
                state.punch = null;
                if (state.attackType === "sealPunch") state.attackType = null;
            }
            return;
        }
        if (punch.targetType !== ctx.type) {
            state.punch = null;
            return;
        }

        var target = ctx.type === "arena" ? null : getUniqueBossTarget(ctx, punch.targetId);
        if (ctx.type !== "arena" && !target) target = getUniqueBossTarget(ctx);
        if (ctx.type !== "arena" && !target) {
            state.punch = null;
            state.attackType = null;
            return;
        }

        var boss = target || getBossPosition(ctx, state.x, state.y);
        punch.targetX = Number(boss.x) || punch.targetX;
        punch.targetY = Number(boss.y) || punch.targetY;
        punch.angle = Math.atan2(punch.targetY - state.y, punch.targetX - state.x);
        state.facing = Math.cos(punch.angle) < 0 ? -1 : 1;

        var elapsed = current - punch.startedAt;
        if (!punch.hitDone && elapsed >= 92) {
            applyCompanionBossDamage(ctx, target, punch.damage);
            punch.hitDone = true;
            spawnPunchEffect(
                punch.targetX + (Math.random() - 0.5) * 9,
                punch.targetY + (Math.random() - 0.5) * 9,
                punch.angle, false
            );
        }
        if (elapsed >= punch.duration) {
            state.punch = null;
            if (state.attackType === "punch") state.attackType = null;
        }
    }

    function beginCompanionHeal(ctx, playerX, playerY, playerMaxHp, current) {
        state.healState = "approach";
        state.healTimer = 300;
        state.healTotal = playerMaxHp * 0.15;
        state.healRemaining = state.healTotal;
        state.healSide = state.x <= playerX ? -1 : 1;
        state.healCooldownUntil = current + 40000;
        state.attackUntil = 0;
        state.combo = null;
        state.punch = null;
        state.specialAttack = null;
        state.attackType = null;
        state.healStartedAt = current;
        toast("GOLD EXPERIENCE REQUIEM: ЖИЗНЕННАЯ ЭНЕРГИЯ!", "#9cffaa");
        spawnHitEffect(playerX, playerY, "#9cffaa");
    }

    function updateAntiSpiralCompanionPhysics(info, playerX, playerY, frameScale, current) {
        var direction = Math.max(0, Math.min(3, Number(info.gravityDirection) || 0));
        var gravity = info.gravity || [
            { x: 0, y: 1 }, { x: -1, y: 0 },
            { x: 0, y: -1 }, { x: 1, y: 0 }
        ][direction];
        var player = info.player || {};
        var playerScale = Number(player.scaleMode) || 1;
        var superSpeed = Math.max(0.15, Number(info.superSpeed) || 1);
        var speedMultiplier = (playerScale === 0.5 ? 1.5 : (playerScale === 2 ? 0.62 : 1)) * superSpeed;
        var radius = Math.max(7, Math.min(24, Number(player.size) || Number(state.heartSize) || 12));
        var bounds = info.bounds || { left: radius, right: 400 - radius, top: 55 + radius, bottom: 488 };
        var timeScale = Math.max(0.25, Math.min(1, Number(info.timeScale) || 1));
        var platforms = Array.isArray(info.platforms) ? info.platforms : [];

        if (!state.antiSpiralPhysicsInitialized) {
            // Spawn away from Giorno. From here the stand navigates to the boss by itself.
            var sideX = -gravity.y, sideY = gravity.x;
            state.x = Math.max(bounds.left, Math.min(bounds.right, playerX + sideX * 58));
            state.y = Math.max(bounds.top, Math.min(bounds.bottom, playerY + sideY * 58));
            state.vx = 0;
            state.vy = 0;
            state.antiSpiralGrounded = false;
            state.antiSpiralPlatformIndex = null;
            state.antiSpiralJumpCooldownUntil = 0;
            state.antiSpiralPhysicsInitialized = true;
        }
        if (state.antiSpiralGravityDirection !== direction) {
            state.antiSpiralGravityDirection = direction;
            state.antiSpiralGrounded = false;
            state.antiSpiralPlatformIndex = null;
            state.antiSpiralRoutePlatformIndex = null;
        }

        // AI direction is the equivalent of a joystick vector aimed at its own combat goal.
        // Route toward real intermediate platforms when the destination is on a higher level.
        var destinationX = state.antiSpiralSealTargetIndex != null &&
            Number.isFinite(Number(state.antiSpiralSealGoalX))
            ? Number(state.antiSpiralSealGoalX) : Number(state.moveTargetX);
        var destinationY = state.antiSpiralSealTargetIndex != null &&
            Number.isFinite(Number(state.antiSpiralSealGoalY))
            ? Number(state.antiSpiralSealGoalY) : Number(state.moveTargetY);
        if (!Number.isFinite(destinationX)) destinationX = Number(info.boss && info.boss.x) || 200;
        if (!Number.isFinite(destinationY)) destinationY = Number(info.boss && info.boss.y) || 135;
        var normalX = -gravity.x, normalY = -gravity.y;
        var tangentX = -gravity.y, tangentY = gravity.x;
        var currentHeight = state.x * normalX + state.y * normalY;
        var destinationHeight = destinationX * normalX + destinationY * normalY;
        var destinationTangent = destinationX * tangentX + destinationY * tangentY;
        var routeIdentity = state.antiSpiralMugannTargetSide != null
            ? "mugann:" + Number(state.antiSpiralMugannTargetSide)
            : (state.antiSpiralSealTargetIndex != null
                ? "seal:" + Number(state.antiSpiralSealTargetIndex) : "boss");
        if (state.antiSpiralRouteIdentity !== routeIdentity) {
            state.antiSpiralRouteIdentity = routeIdentity;
            state.antiSpiralRoutePlatformIndex = null;
        }
        if (state.antiSpiralGrounded && state.antiSpiralRoutePlatformIndex != null &&
            state.antiSpiralPlatformIndex === state.antiSpiralRoutePlatformIndex) {
            state.antiSpiralRoutePlatformIndex = null;
        }

        var routePlatform = null;
        if (!state.antiSpiralGrounded && state.antiSpiralRoutePlatformIndex != null) {
            for (var ri = 0; ri < platforms.length; ri++) {
                if (platforms[ri] && platforms[ri].index === state.antiSpiralRoutePlatformIndex) {
                    routePlatform = platforms[ri];
                    break;
                }
            }
            if (!routePlatform) state.antiSpiralRoutePlatformIndex = null;
        }
        var jumpMultiplierForRoute = (playerScale === 0.5 ? 0.65 : (playerScale === 2 ? 1.3 : 1)) * superSpeed;
        var jumpVelocityForRoute = (23.2 / 1.5) * jumpMultiplierForRoute;
        var maximumJumpHeight = Math.pow(jumpVelocityForRoute, 2) / (2 * 0.32) * 0.76;
        if (state.antiSpiralGrounded && destinationHeight > currentHeight + radius * 1.6) {
            var bestRouteScore = Infinity;
            var currentTangent = state.x * tangentX + state.y * tangentY;
            for (var pi = 0; pi < platforms.length; pi++) {
                var candidate = platforms[pi];
                if (!candidate || candidate.index === state.antiSpiralPlatformIndex) continue;
                var centerX = Number(candidate.x) + Number(candidate.w) / 2;
                var centerY = Number(candidate.y) + Number(candidate.h) / 2;
                var candidateHeight = centerX * normalX + centerY * normalY;
                var heightGain = candidateHeight - currentHeight;
                if (heightGain < radius * 1.4 || heightGain > Math.min(260, maximumJumpHeight)) continue;
                if (candidateHeight > destinationHeight + radius * 1.3) continue;
                var candidateTangent = centerX * tangentX + centerY * tangentY;
                var tangentGap = Math.abs(candidateTangent - currentTangent);
                var tangentHalfWidth = Math.abs(tangentX) > 0.5
                    ? Number(candidate.w) * 0.5 : Number(candidate.h) * 0.5;
                var energy = jumpVelocityForRoute * jumpVelocityForRoute - 2 * 0.32 * heightGain;
                if (energy <= 0) continue;
                var airtime = (jumpVelocityForRoute + Math.sqrt(energy)) / 0.32;
                var tangentReach = Math.max(42, 6.2 * speedMultiplier * airtime * 0.58);
                if (tangentGap > tangentReach + tangentHalfWidth - radius * 0.35) continue;
                var remainingHeight = Math.max(0, destinationHeight - candidateHeight);
                var remainingTangent = Math.abs(destinationTangent - candidateTangent);
                var score = remainingHeight * 0.9 + tangentGap * 0.65 +
                    remainingTangent * 0.12 + Math.max(0, heightGain - maximumJumpHeight * 0.72) * 0.08;
                if (score < bestRouteScore) {
                    bestRouteScore = score;
                    routePlatform = candidate;
                }
            }
            if (routePlatform) state.antiSpiralRoutePlatformIndex = routePlatform.index;
        }

        var goalX = Number(state.moveTargetX);
        var goalY = Number(state.moveTargetY);
        if (routePlatform && destinationHeight > currentHeight + radius * 1.6) {
            goalX = Number(routePlatform.x) + Number(routePlatform.w) / 2 + normalX * (radius + 12);
            goalY = Number(routePlatform.y) + Number(routePlatform.h) / 2 + normalY * (radius + 12);
        }
        if (!Number.isFinite(goalX)) goalX = destinationX;
        if (!Number.isFinite(goalY)) goalY = destinationY;
        var dx = goalX - state.x, dy = goalY - state.y;
        var inputLength = Math.hypot(dx, dy);
        var mx = inputLength > 1 ? dx / inputLength : 0;
        var my = inputLength > 1 ? dy / inputLength : 0;

        // A jump is an explicit AI action, even when the next platform is sideways.
        var jumpDot = mx * normalX + my * normalY;
        var landingHeight = destinationHeight;
        if (routePlatform) {
            var routeCenterX = Number(routePlatform.x) + Number(routePlatform.w) / 2;
            var routeCenterY = Number(routePlatform.y) + Number(routePlatform.h) / 2;
            landingHeight = routeCenterX * normalX + routeCenterY * normalY;
        }
        var needsPlatformJump = landingHeight > currentHeight + radius * 1.6;
        if (state.antiSpiralGrounded && (needsPlatformJump || jumpDot > 0.58) &&
            current >= (Number(state.antiSpiralJumpCooldownUntil) || 0)) {
            var jumpMultiplier = (playerScale === 0.5 ? 0.65 : (playerScale === 2 ? 1.3 : 1)) * superSpeed;
            state.vx = -gravity.x * (23.2 / 1.5) * jumpMultiplier;
            state.vy = -gravity.y * (23.2 / 1.5) * jumpMultiplier;
            state.antiSpiralJumpCooldownUntil = current + 240;
            state.antiSpiralGrounded = false;
            state.antiSpiralPlatformIndex = null;
        }

        // Same active singularity pull fields as the player.
        var pullX = 0, pullY = 0;
        var pulls = Array.isArray(info.pulls) ? info.pulls : [];
        for (var wi = 0; wi < pulls.length; wi++) {
            var well = pulls[wi];
            if (!well) continue;
            var pullDx = Number(well.x) - state.x, pullDy = Number(well.y) - state.y;
            var distance = Math.max(1, Math.hypot(pullDx, pullDy));
            var pullRadius = Math.max(0, Number(well.radius) || 0);
            if (distance < pullRadius) {
                var force = 1 - distance / pullRadius;
                var pull = (0.95 + force * 1.35) * force;
                pullX += pullDx / distance * pull;
                pullY += pullDy / distance * pull;
            }
        }

        // The same gravity, acceleration, damping and speed limits used by asPlayer.
        var tangentX = -gravity.y, tangentY = gravity.x;
        var tangentInput = mx * tangentX + my * tangentY;
        var nextVx = (state.vx +
            (tangentX * tangentInput * 0.43 * speedMultiplier + gravity.x * 0.32 + pullX) * timeScale) *
            Math.pow(0.91, timeScale);
        var nextVy = (state.vy +
            (tangentY * tangentInput * 0.43 * speedMultiplier + gravity.y * 0.32 + pullY) * timeScale) *
            Math.pow(0.91, timeScale);
        var tangentLimit = 6.2 * speedMultiplier;
        var normalLimit = 24.8 * (playerScale === 0.5 ? 0.72 : (playerScale === 2 ? 1.3 : 1));
        state.vx = Math.max(gravity.x ? -normalLimit : -tangentLimit,
            Math.min(gravity.x ? normalLimit : tangentLimit, nextVx));
        state.vy = Math.max(gravity.y ? -normalLimit : -tangentLimit,
            Math.min(gravity.y ? normalLimit : tangentLimit, nextVy));

        var previousX = state.x, previousY = state.y;
        state.x += state.vx * timeScale;
        state.y += state.vy * timeScale;
        var boundaryGrounded = false;
        if (state.x < bounds.left) {
            state.x = bounds.left;
            if (direction === 1) { state.vx = 0; boundaryGrounded = true; }
            else state.vx = Math.abs(state.vx) * 0.28;
        }
        if (state.x > bounds.right) {
            state.x = bounds.right;
            if (direction === 3) { state.vx = 0; boundaryGrounded = true; }
            else state.vx = -Math.abs(state.vx) * 0.28;
        }
        if (state.y < bounds.top) {
            state.y = bounds.top;
            if (direction === 2) { state.vy = 0; boundaryGrounded = true; }
            else state.vy = Math.abs(state.vy) * 0.28;
        }
        if (state.y > bounds.bottom) {
            state.y = bounds.bottom;
            if (direction === 0) { state.vy = 0; boundaryGrounded = true; }
            else state.vy = -Math.abs(state.vy) * 0.28;
        }

        // Same directional landing checks as the player's six real platforms.
        var landed = false;
        for (var pi = 0; pi < platforms.length; pi++) {
            var platform = platforms[pi];
            if (!platform) continue;
            var overlapX = state.x + radius > platform.x && state.x - radius < platform.x + platform.w;
            var overlapY = state.y + radius > platform.y && state.y - radius < platform.y + platform.h;
            var hit = false;
            if (direction === 0 && state.vy > 0 &&
                previousY + radius <= platform.y + 3 && state.y + radius >= platform.y && overlapX) {
                state.y = platform.y - radius; state.vy = 0; hit = true;
            } else if (direction === 2 && state.vy < 0 &&
                previousY - radius >= platform.y + platform.h - 3 &&
                state.y - radius <= platform.y + platform.h && overlapX) {
                state.y = platform.y + platform.h + radius; state.vy = 0; hit = true;
            } else if (direction === 1 && state.vx < 0 &&
                previousX - radius >= platform.x + platform.w - 3 &&
                state.x - radius <= platform.x + platform.w && overlapY) {
                state.x = platform.x + platform.w + radius; state.vx = 0; hit = true;
            } else if (direction === 3 && state.vx > 0 &&
                previousX + radius <= platform.x + 3 &&
                state.x + radius >= platform.x && overlapY) {
                state.x = platform.x - radius; state.vx = 0; hit = true;
            }
            if (hit) {
                state.antiSpiralGrounded = true;
                state.antiSpiralPlatformIndex = platform.index;
                landed = true;
                break;
            }
        }
        if (!landed) {
            state.antiSpiralGrounded = boundaryGrounded;
            state.antiSpiralPlatformIndex = boundaryGrounded ? -1 : null;
        }
    }

    function updateAntiSpiralMiniCompanionPhysics(info, frameScale, current) {
        var mini = info && info.mini ? info.mini : {};
        var player = info && info.player ? info.player : { x: 200, y: 260, size: 12 };
        var bounds = mini.bounds || { left: 34, right: 366, top: 91, bottom: 466 };
        var radius = Math.max(7, Math.min(24, Number(player.size) || Number(state.heartSize) || 12));
        var margin = radius + 1;
        var left = bounds.left + margin, right = bounds.right - margin;
        var top = bounds.top + margin, bottom = bounds.bottom - margin;
        var speedMultiplier = Math.max(0.15, Math.min(3, Number(mini.speedMultiplier) || 1));
        var spheres = Array.isArray(mini.spheres) ? mini.spheres : [];
        var target = null;

        if (!state.antiSpiralMiniInitialized) {
            state.x = Math.max(left, Math.min(right, (Number(player.x) || 200) + 34));
            state.y = Math.max(top, Math.min(bottom, Number(player.y) || 260));
            state.vx = 0; state.vy = 0;
            state.antiSpiralMiniInitialized = true;
            state.antiSpiralMiniTargetIndex = null;
            state.antiSpiralPhysicsInitialized = false;
        }

        // The pocket arena contracts while its spheres stay at their original coordinates.
        // Select and approach the nearest reachable point, not the now-inaccessible sphere center.
        if (!mini.intro) {
            for (var i = 0; i < spheres.length; i++) {
                if (spheres[i] && spheres[i].index === state.antiSpiralMiniTargetIndex) {
                    target = spheres[i];
                    break;
                }
            }
            if (!target && spheres.length) {
                var nearestDistance = Infinity;
                for (var si = 0; si < spheres.length; si++) {
                    var candidate = spheres[si];
                    if (!candidate) continue;
                    var candidateX = Math.max(left, Math.min(right, Number(candidate.x) || 0));
                    var candidateY = Math.max(top, Math.min(bottom, Number(candidate.y) || 0));
                    var candidateDistance = Math.hypot(candidateX - state.x, candidateY - state.y);
                    if (candidateDistance < nearestDistance) {
                        nearestDistance = candidateDistance;
                        target = candidate;
                    }
                }
                state.antiSpiralMiniTargetIndex = target ? target.index : null;
            }
        }

        var rawGoalX = target ? Number(target.x) : (Number(player.x) || 200);
        var rawGoalY = target ? Number(target.y) : (Number(player.y) || 260);
        // Keep the waypoint inside the same radius-adjusted limits used by GER's movement.
        // This lets him collect spheres that ended up just beyond the shrinking arena edge.
        var goalX = target ? Math.max(left, Math.min(right, rawGoalX)) : rawGoalX;
        var goalY = target ? Math.max(top, Math.min(bottom, rawGoalY)) : rawGoalY;
        var dx = goalX - state.x, dy = goalY - state.y;
        var distanceToGoal = Math.hypot(dx, dy);
        var mx = distanceToGoal > 1 ? Math.max(-1, Math.min(1, dx / Math.max(24, distanceToGoal))) : 0;
        var my = distanceToGoal > 1 ? Math.max(-1, Math.min(1, dy / Math.max(24, distanceToGoal))) : 0;

        // Pocket mode shares the player's exact 2D gravity cycle and movement damping.
        var gravityIndex = Math.max(0, Math.min(4, Number(mini.gravityIndex) || 0));
        var gx = 0, gy = 0;
        if (gravityIndex === 0) gy = 0.23;
        else if (gravityIndex === 1) gy = -0.23;
        else if (gravityIndex === 2) gx = -0.23;
        else if (gravityIndex === 3) gx = 0.23;
        else {
            gx = (200 - state.x) * 0.0016;
            gy = (260 - state.y) * 0.0016;
        }
        state.vx = Math.max(-4.6 * speedMultiplier,
            Math.min(4.6 * speedMultiplier, (state.vx + mx * 0.43 * speedMultiplier + gx) * 0.965));
        state.vy = Math.max(-4.6 * speedMultiplier,
            Math.min(4.6 * speedMultiplier, (state.vy + my * 0.43 * speedMultiplier + gy) * 0.965));
        state.x += state.vx;
        state.y += state.vy;
        if (state.x < left) { state.x = left; state.vx = Math.abs(state.vx) * 0.42; }
        if (state.x > right) { state.x = right; state.vx = -Math.abs(state.vx) * 0.42; }
        if (state.y < top) { state.y = top; state.vy = Math.abs(state.vy) * 0.42; }
        if (state.y > bottom) { state.y = bottom; state.vy = -Math.abs(state.vy) * 0.42; }

        // Measure against the reachable waypoint. The original sphere can sit outside
        // the contracted bounds, so testing its raw coordinates would leave GER stuck forever.
        if (target && Math.hypot(state.x - goalX, state.y - goalY) <= 11 + radius &&
            typeof window.collectAntiSpiralMiniSphere === "function") {
            window.collectAntiSpiralMiniSphere(target.index);
            state.antiSpiralMiniTargetIndex = null;
        }
    }

    function updateCompanion(dt) {
        if (!state.active || !isGERMain()) return;
        var current = now(), ctx = getContext();
        if (!ctx || typeof ctx.getHeartX !== "function" || typeof ctx.getHeartY !== "function") return;
        // New frame, same combat snapshot for scanning, route planning and learning.
        gerAIFightSnapshot = null;
        if (!isLivingStoneContext(ctx) && state.livingStoneMod) state.livingStoneMod = null;
        requestCompanionTrainingStart(ctx, current);
        var frameScale = Math.max(0.35, Math.min(2.2, (Number(dt) || 16.667) / 16.667));
        var playerX = Number(ctx.getHeartX()) || 200;
        var playerY = Number(ctx.getHeartY()) || 400;

        // Teacher stage: GER is the player. Sync the visible stand to the real
        // boss hitbox, resolve only user-triggered attacks, and skip all companion AI.
        if (window.__mbBossTestMode && window.__mbBossTestMode.playerTeacherPhase === true) {
            var previousX = Number(state.x);
            var previousY = Number(state.y);
            if (!Number.isFinite(previousX)) previousX = playerX;
            if (!Number.isFinite(previousY)) previousY = playerY;
            state.vx = (playerX - previousX) / frameScale;
            state.vy = (playerY - previousY) / frameScale;
            state.x = playerX;
            state.y = playerY;
            state.heartSize = getCompanionSize(ctx);
            state.aiSkill = GER_AI_SKILL;
            state.isDodging = false;
            state.healState = "idle";
            state.healTimer = 0;
            state.healRemaining = 0;
            state.attackCooldown = Math.max(0, (Number(state.attackCooldown) || 0) - frameScale);
            state.hitFlash = Math.max(0, (Number(state.hitFlash) || 0) - frameScale);
            // A real HP drop means the controlled GER was hit: briefly switch to the supplied damage pose.
            if (typeof ctx.getPlayerHp === "function") {
                var teacherHpNow = Number(ctx.getPlayerHp());
                var teacherHpBefore = Number(state.trainingLastPlayerHp);
                if (Number.isFinite(teacherHpNow)) {
                    if (Number.isFinite(teacherHpBefore) && teacherHpNow < teacherHpBefore - 0.5) {
                        state.damageModelUntil = Math.max(Number(state.damageModelUntil) || 0, current + 360);
                        state.hitFlash = Math.max(Number(state.hitFlash) || 0, 14);
                        state.lastHitAt = current;
                    }
                    state.trainingLastPlayerHp = teacherHpNow;
                }
            }
            state.dodgeFlashTimer = 0;
            var teacherTarget = ctx.type === "arena" ? null :
                (getUniqueBossTarget(ctx, state.targetId) || getUniqueBossTarget(ctx));
            if (teacherTarget) state.targetId = teacherTarget.id;
            var teacherBoss = teacherTarget || getBossPosition(ctx, state.x, state.y);
            var teacherAttackDistance = Math.hypot(
                state.x - (Number(teacherBoss.x) || state.x),
                state.y - (Number(teacherBoss.y) || state.y)
            );

            // Movement stays under human control, but GER keeps its own combat brain:
            // it chooses the actual boss target and attacks whenever it reaches range.
            if (state.punch) {
                updateCompanionPunch(ctx, current);
            } else if (state.combo) {
                updateMudaCombo(ctx);
            } else if (!state.specialAttack && (ctx.type === "arena" || teacherTarget) &&
                teacherAttackDistance >= 14 && teacherAttackDistance <= 190) {
                if (current >= (Number(state.nextMudaAt) || 0) &&
                    teacherAttackDistance >= 72 && teacherAttackDistance <= 184) {
                    beginMudaCombo(ctx, teacherTarget, currentCard());
                } else if (state.attackCooldown <= 0) {
                    beginCompanionPunch(ctx, teacherTarget);
                }
            }
            updatePunchEffects(frameScale);
            if (state.trail) {
                state.trail.push({ x: state.x, y: state.y, life: 10 });
                if (state.trail.length > 9) state.trail.shift();
                for (var teacherTrail = state.trail.length - 1; teacherTrail >= 0; teacherTrail--) {
                    state.trail[teacherTrail].life -= frameScale;
                }
                while (state.trail.length && state.trail[0].life <= 0) state.trail.shift();
            }
            return;
        }

        var stoneSceneInfo = isLivingStoneContext(ctx) &&
            typeof window.MBLivingStoneGERGetSceneInfo === "function"
            ? window.MBLivingStoneGERGetSceneInfo() : null;
        if (stoneSceneInfo && stoneSceneInfo.qteActive === true &&
            typeof window.MBLivingStoneGERAssistQTEClick === "function") {
            state.livingStoneQteAssistAccumulatorMs += Math.max(0, Math.min(50, Number(dt) || 16.667));
            var assistedClicks = 0;
            while (state.livingStoneQteAssistAccumulatorMs >= 125 && assistedClicks < 1) {
                if (window.MBLivingStoneGERAssistQTEClick() !== true) {
                    state.livingStoneQteAssistAccumulatorMs = 0;
                    break;
                }
                state.livingStoneQteAssistAccumulatorMs -= 125;
                assistedClicks++;
            }
        } else {
            state.livingStoneQteAssistAccumulatorMs = 0;
        }

        if (stoneSceneInfo && stoneSceneInfo.animationActive === true) {
            updateLivingStoneGERAnimation(ctx, stoneSceneInfo, playerX, playerY, frameScale, current);
            state.dodgePlanTimer = 0;
            return;
        } else {
            if (state.punch && state.punch.sceneOnly) state.punch = null;
            if (state.livingStoneSceneKey) {
                state.livingStoneSceneKey = null;
                state.livingStoneSceneFrame = 0;
                state.livingStoneSceneNextPunchAt = 0;
                state.attackType = null;
                state.attackUntil = 0;
                state.isDodging = false;
            }
        }

        var antiInfo = ctx.type === "antispiral" &&
            typeof window.getAntiSpiralBossCompanionInfo === "function"
            ? window.getAntiSpiralBossCompanionInfo() : null;
        if (antiInfo && antiInfo.hidden) {
            state.combo = null;
            state.punch = null;
            state.specialAttack = null;
            state.attackType = null;
            state.attackUntil = 0;
            state.punchEffects = [];
            state.trail = [];
            state.vx = 0;
            state.vy = 0;
            state.isDodging = false;
            state.antiSpiralPhysicsInitialized = false;
            state.antiSpiralMiniInitialized = false;
            stopMudaMusic();
            return;
        }
        if (antiInfo && antiInfo.state === "pocketTransition" && antiInfo.pocketEntry) {
            var entryX = Number(antiInfo.pocketEntry.x) || 200;
            var entryY = Number(antiInfo.pocketEntry.y) || 260;
            var entryDx = entryX - state.x, entryDy = entryY - state.y;
            var entryDistance = Math.max(1, Math.hypot(entryDx, entryDy));
            var entrySpeed = Math.min(15, 10.5 + entryDistance * 0.025);
            state.vx += (entryDx / entryDistance * entrySpeed - state.vx) * 0.34;
            state.vy += (entryDy / entryDistance * entrySpeed - state.vy) * 0.34;
            state.x = Math.max(8, Math.min(392, state.x + state.vx * frameScale));
            state.y = Math.max(8, Math.min(492, state.y + state.vy * frameScale));
            var remainingToRift = Math.hypot(entryX - state.x, entryY - state.y);
            state.moveTargetX = entryX;
            state.moveTargetY = entryY;
            state.antiSpiralPocketScale = Math.max(0.08, Math.min(1, (remainingToRift - 7) / 76));
            state.antiSpiralPocketEntered = remainingToRift <= 14;
            state.antiSpiralMugannTargetSide = null;
            state.antiSpiralPhysicsInitialized = false;
            state.antiSpiralMiniInitialized = false;
            state.isDodging = false;
            state.punch = null;
            state.combo = null;
            state.specialAttack = null;
            state.attackType = null;
            state.attackUntil = 0;
            state.punchEffects = [];
            state.trail = state.trail || [];
            state.trail.push({ x: state.x, y: state.y, life: 10 });
            if (state.trail.length > 9) state.trail.shift();
            for (var portalTrail = state.trail.length - 1; portalTrail >= 0; portalTrail--) {
                state.trail[portalTrail].life -= frameScale;
            }
            while (state.trail.length && state.trail[0].life <= 0) state.trail.shift();
            stopMudaMusic();
            return;
        }

        if (antiInfo && antiInfo.state === "mini") {
            state.antiSpiralPocketScale = 1;
            state.antiSpiralPocketEntered = false;
            var miniPlayer = antiInfo.player || { x: playerX, y: playerY };
            playerX = Number(miniPlayer.x) || playerX;
            playerY = Number(miniPlayer.y) || playerY;
            state.heartSize = getCompanionSize(ctx);
            state.combo = null;
            state.punch = null;
            state.specialAttack = null;
            state.attackType = null;
            state.attackUntil = 0;
            state.punchEffects = [];
            state.isDodging = false;
            state.healState = "idle";
            state.healTimer = 0;
            state.healRemaining = 0;
            state.healTotal = 0;
            state.antiSpiralPhysicsInitialized = false;
            state.moveTargetX = playerX;
            state.moveTargetY = playerY;
            updateAntiSpiralMiniCompanionPhysics(antiInfo, frameScale, current);
            if (state.trail) {
                state.trail.push({ x: state.x, y: state.y, life: 10 });
                if (state.trail.length > 9) state.trail.shift();
                for (var miniTrail = state.trail.length - 1; miniTrail >= 0; miniTrail--) {
                    state.trail[miniTrail].life -= frameScale;
                }
                while (state.trail.length && state.trail[0].life <= 0) state.trail.shift();
            }
            stopMudaMusic();
            return;
        }
        if (state.antiSpiralMiniInitialized) {
            state.antiSpiralMiniInitialized = false;
            state.antiSpiralPhysicsInitialized = false;
        }
        if (antiInfo && antiInfo.state !== "fight") {
            var anchor = antiInfo.player || { x: playerX, y: playerY };
            var anchorGravity = antiInfo.gravity || { x: 0, y: 1 };
            var anchorSide = Number(state.companionSide) || 1;
            var anchorX = -anchorGravity.y * anchorSide;
            var anchorY = anchorGravity.x * anchorSide;
            state.x = Math.max(8, Math.min(392, (Number(anchor.x) || 0) + anchorX * 22));
            state.y = Math.max(8, Math.min(492, (Number(anchor.y) || 0) + anchorY * 22));
            state.vx = 0;
            state.vy = 0;
            state.combo = null;
            state.punch = null;
            state.specialAttack = null;
            state.attackType = null;
            state.attackUntil = 0;
            state.punchEffects = [];
            state.trail = [];
            state.isDodging = false;
            state.antiSpiralPhysicsInitialized = false;
            stopMudaMusic();
            return;
        }
        if (antiInfo && antiInfo.player) {
            playerX = Number(antiInfo.player.x) || playerX;
            playerY = Number(antiInfo.player.y) || playerY;
        }
        var cloneMode = !!(antiInfo && antiInfo.cloneMode);
        if (cloneMode) {
            state.combo = null;
            state.punch = null;
            state.specialAttack = null;
            state.attackType = null;
            state.attackUntil = 0;
            state.punchEffects = [];
            stopMudaMusic();
        }
        var playerHp = Math.max(0, Number(ctx.getPlayerHp && ctx.getPlayerHp()) || 0);
        var playerMaxHp = Math.max(1, Number(ctx.getPlayerMaxHp && ctx.getPlayerMaxHp()) || 1);
        var target = ctx.type === "arena" ? null : getUniqueBossTarget(ctx, state.targetId);
        if (ctx.type !== "arena" && !target) target = getUniqueBossTarget(ctx);
        if (target) state.targetId = target.id;
        var boss = target || getBossPosition(ctx, playerX, playerY);
        var activeLivingStoneMod = getLivingStoneGERMod(ctx, current);
        var livingStoneShotgunMode = !!(isLivingStoneContext(ctx) &&
            activeLivingStoneMod && activeLivingStoneMod.type === 1);

        state.heartSize = getCompanionSize(ctx);
        state.aiSkill = GER_AI_SKILL;

        if (state.healState === "idle" && current >= (Number(state.healCooldownUntil) || 0) &&
            playerHp > 0 && playerHp < playerMaxHp * 0.40 && (Number(state.stunTimer) || 0) <= 0) {
            beginCompanionHeal(ctx, playerX, playerY, playerMaxHp, current);
        }

        if (state.stunTimer > 0) {
            state.stunTimer = Math.max(0, state.stunTimer - frameScale);
            state.vx *= 0.72;
            state.vy *= 0.72;
            state.moveTargetX = state.x;
            state.moveTargetY = state.y;
        }
        if (state.dodgeCooldown > 0) state.dodgeCooldown = Math.max(0, state.dodgeCooldown - frameScale);
        if (state.dodgePlanTimer > 0) state.dodgePlanTimer = Math.max(0, state.dodgePlanTimer - frameScale);
        if (state.dodgeFlashTimer > 0) state.dodgeFlashTimer = Math.max(0, state.dodgeFlashTimer - frameScale);
        if (state.hitFlash > 0) state.hitFlash = Math.max(0, state.hitFlash - frameScale);
        if (state.attackCooldown > 0) state.attackCooldown = Math.max(0, state.attackCooldown - frameScale);
        if (state.swingTimer > 0) state.swingTimer = Math.max(0, state.swingTimer - frameScale);

        var sealTarget = null;
        if (antiInfo && !cloneMode && Array.isArray(antiInfo.seals) && antiInfo.seals.length) {
            for (var asi = 0; asi < antiInfo.seals.length; asi++) {
                if (antiInfo.seals[asi] &&
                    antiInfo.seals[asi].index === state.antiSpiralSealTargetIndex) {
                    sealTarget = antiInfo.seals[asi];
                    break;
                }
            }
            if (!sealTarget) {
                var nearestSealDistance = Infinity;
                for (var asn = 0; asn < antiInfo.seals.length; asn++) {
                    var possibleSeal = antiInfo.seals[asn];
                    if (!possibleSeal) continue;
                    var possibleDistance = Math.hypot(possibleSeal.x - state.x, possibleSeal.y - state.y);
                    if (possibleDistance < nearestSealDistance) {
                        nearestSealDistance = possibleDistance;
                        sealTarget = possibleSeal;
                    }
                }
                state.antiSpiralSealTargetIndex = sealTarget ? sealTarget.index : null;
            }
        } else {
            state.antiSpiralSealTargetIndex = null;
        }

        var mugannTarget = null;
        if (!cloneMode && state.healState === "idle" && state.stunTimer <= 0 &&
            Number(antiInfo && antiInfo.drillChargePct) < 50 &&
            antiInfo && Array.isArray(antiInfo.muganns) && antiInfo.muganns.length) {
            for (var mti = 0; mti < antiInfo.muganns.length; mti++) {
                var possibleMugann = antiInfo.muganns[mti];
                if (!possibleMugann) continue;
                if (Number(possibleMugann.side) === Number(state.antiSpiralMugannTargetSide)) {
                    mugannTarget = possibleMugann;
                    break;
                }
            }
            if (!mugannTarget) {
                var nearestMugannDistance = Infinity;
                for (var mni = 0; mni < antiInfo.muganns.length; mni++) {
                    var candidateMugann = antiInfo.muganns[mni];
                    if (!candidateMugann) continue;
                    var candidateMugannDistance = Math.hypot(
                        Number(candidateMugann.x) - state.x,
                        Number(candidateMugann.y) - state.y
                    );
                    if (candidateMugannDistance < nearestMugannDistance) {
                        nearestMugannDistance = candidateMugannDistance;
                        mugannTarget = candidateMugann;
                    }
                }
            }
            state.antiSpiralMugannTargetSide = mugannTarget ? Number(mugannTarget.side) : null;
        } else {
            state.antiSpiralMugannTargetSide = null;
        }

        var stoneModTarget = null;
        if (!cloneMode && state.healState === "idle" && state.stunTimer <= 0 &&
            isLivingStoneContext(ctx) &&
            typeof window.MBLivingStoneGetModCapsules === "function") {
            var stoneModCapsules = [];
            try { stoneModCapsules = window.MBLivingStoneGetModCapsules() || []; } catch (e) {}
            var nearestStoneModDistance = Infinity;
            if (Array.isArray(stoneModCapsules)) {
                for (var smi = 0; smi < stoneModCapsules.length; smi++) {
                    var candidateMod = stoneModCapsules[smi];
                    if (!candidateMod || !Number.isFinite(Number(candidateMod.x)) ||
                        !Number.isFinite(Number(candidateMod.y))) continue;
                    var candidateModDistance = Math.hypot(
                        Number(candidateMod.x) - state.x, Number(candidateMod.y) - state.y
                    );
                    if (candidateModDistance < nearestStoneModDistance) {
                        nearestStoneModDistance = candidateModDistance;
                        stoneModTarget = candidateMod;
                    }
                }
            }
        }

        var goal;
        if (cloneMode) {
            var cloneGravity = antiInfo.gravity || { x: 0, y: 1 };
            var cloneTangentX = -cloneGravity.y;
            var cloneTangentY = cloneGravity.x;
            var cloneSide = Number(state.companionSide) || 1;
            goal = {
                x: Math.max(18, Math.min(382, playerX + cloneTangentX * cloneSide * 20)),
                y: Math.max(8, Math.min(482, playerY + cloneTangentY * cloneSide * 20))
            };
        } else if (mugannTarget) {
            var fromMugannX = state.x - Number(mugannTarget.x);
            var fromMugannY = state.y - Number(mugannTarget.y);
            var fromMugannLength = Math.max(1, Math.hypot(fromMugannX, fromMugannY));
            var mugannApproachDistance = 60;
            goal = {
                x: Math.max(18, Math.min(382,
                    Number(mugannTarget.x) + fromMugannX / fromMugannLength * mugannApproachDistance)),
                y: Math.max(8, Math.min(482,
                    Number(mugannTarget.y) + fromMugannY / fromMugannLength * mugannApproachDistance))
            };
            state.antiSpiralSealGoalX = null;
            state.antiSpiralSealGoalY = null;
        } else if (sealTarget) {
            var fromSealX = state.x - Number(sealTarget.x);
            var fromSealY = state.y - Number(sealTarget.y);
            var fromSealLength = Math.max(1, Math.hypot(fromSealX, fromSealY));
            goal = {
                x: Math.max(18, Math.min(382, Number(sealTarget.x) + fromSealX / fromSealLength * 46)),
                y: Math.max(8, Math.min(482, Number(sealTarget.y) + fromSealY / fromSealLength * 46))
            };
            state.antiSpiralSealGoalX = Number(sealTarget.x);
            state.antiSpiralSealGoalY = Number(sealTarget.y);
        } else if (stoneModTarget) {
            goal = {
                x: Math.max(18, Math.min(382, Number(stoneModTarget.x))),
                y: Math.max(8, Math.min(482, Number(stoneModTarget.y)))
            };
            state.antiSpiralSealGoalX = null;
            state.antiSpiralSealGoalY = null;
        } else {
            goal = chooseCompanionGoal(ctx, playerX, playerY, boss, frameScale);
            state.antiSpiralSealGoalX = null;
            state.antiSpiralSealGoalY = null;
        }
        state.moveTargetX = goal.x;
        state.moveTargetY = goal.y;
        var incoming = getScheduledIncomingThreat(ctx, current, state.stunTimer > 0 || cloneMode);
        var urgentThreat = !!incoming && incoming.time <= 20;
        var threatBudget = getGERAIThreatBudget(gerAICachedThreatLoad);
        var crowdedThreatStream = gerAICachedThreatLoad >= 40;
        var newThreat = !!incoming && incoming.attack !== state.lastThreatAttack;
        // A bullet flood must not launch a new full planner pass for every new bullet.
        // Only a collision that is about to happen may bypass the replan throttle.
        var urgentNewThreat = newThreat && incoming.time <= 8;
        var canReplanDodge = current >= gerAINextDodgeReplanAt ||
            (newThreat && (!crowdedThreatStream || urgentNewThreat));
        var dodging = false;

        if (incoming && incoming.time <= Math.round(190 + state.aiSkill * 92) &&
            canReplanDodge &&
            (state.dodgeCooldown <= 0 || urgentThreat || state.healState !== "idle") &&
            (state.dodgePlanTimer <= 0 || urgentThreat || state.healState !== "idle" ||
                (newThreat && incoming.time <= 58))) {
            var safeTarget = chooseSafeCompanionDodge(ctx, incoming);
            state.moveTargetX = safeTarget.x;
            state.moveTargetY = safeTarget.y;
            state.wanderTimer = 28 + Math.floor((1 - state.aiSkill) * 12);
            state.dodgePlanTimer = incoming.ringEscape ? 2
                : Math.max(3, Math.round(incoming.time <= 18 ? 4 : 7 - state.aiSkill * 2));
            gerAINextDodgeReplanAt = incoming.ringEscape ? current + 28
                : crowdedThreatStream ? current + threatBudget.replanInterval
                    : (incoming.time <= 8 ? current + 14
                        : incoming.time <= 20 ? current + 18
                            : incoming.time <= 42 ? current + 28 : current + 46);
            state.lastThreatAttack = incoming.attack || null;
            if (newThreat && incoming.attack && Array.isArray(state.trainingPendingDecisions)) {
                var trainingAlreadyPending = state.trainingPendingDecisions.some(function (entry) {
                    return entry && entry.attack === incoming.attack;
                });
                if (!trainingAlreadyPending) {
                    var trainingAttack = incoming.attack;
                    var trainingAttackKey = companionTrainingAttackKey(trainingAttack, incoming.attackType);
                    var predictionKey = state.predictedNextAttackUntil > current
                        ? cleanCompanionTrainingKey(state.predictedNextAttackKey, 80) : null;
                    var predictionMatched = predictionKey ? predictionKey === trainingAttackKey : null;
                    if (predictionKey) {
                        state.predictedNextAttackKey = null;
                        state.predictedNextAttackUntil = 0;
                    }
                    var trainingContext = companionTrainingContext(ctx);
                    state.trainingDecisionSequence = (Number(state.trainingDecisionSequence) || 0) + 1;
                    var decisionOrder = state.trainingDecisionSequence;
                    var trainingHpBefore = typeof ctx.getPlayerHp === "function"
                        ? Number(ctx.getPlayerHp()) : null;
                    var trainingDelay = Math.max(550, (Number(incoming.time) || 0) * 16.667 + 350);
                    var phaseValue = trainingAttack.phase !== undefined ? trainingAttack.phase :
                        (trainingAttack.phaseIndex !== undefined ? trainingAttack.phaseIndex : ctx.phase);
                    state.trainingPendingDecisions.push({
                        attack: trainingAttack,
                        decisionAt: current,
                        damageSequenceAtDecision: Number(state.trainingDamageSequence) || 0,
                        data: {
                            attackKey: trainingAttackKey,
                            attackFamily: cleanCompanionTrainingKey(trainingAttack.type || trainingAttack.kind || incoming.attackType, 40),
                            bossPhase: cleanCompanionTrainingKey(phaseValue, 32),
                            timeToImpactMs: Math.max(0, Math.round((Number(incoming.time) || 0) * 16.667)),
                            heartX: state.x,
                            heartY: state.y,
                            velocityX: Number(state.vx) || 0,
                            velocityY: Number(state.vy) || 0,
                            chosenDirection: companionTrainingDirection(state.x, state.y, safeTarget.x, safeTarget.y),
                            targetX: safeTarget.x,
                            targetY: safeTarget.y,
                            features: Object.assign({}, trainingContext, {
                                routeMarkedSafe: safeTarget.safe === true,
                                aiSkill: Number(state.aiSkill) || 0,
                                urgent: !!urgentThreat,
                                playerHpBefore: Number.isFinite(trainingHpBefore) ? trainingHpBefore : null,
                                decisionOrder: decisionOrder,
                                predictedNextAttack: predictionKey,
                                predictionMatched: predictionMatched
                            })
                        },
                        resolveAt: current + trainingDelay,
                        maxResolveAt: current + trainingDelay + 6000,
                        safeSince: null
                    });
                }
            }
            state.dodgeCooldown = incoming.ringEscape ? 1 : (incoming.time <= 12
                ? Math.max(1, Math.round(4 - state.aiSkill * 2))
                : Math.max(2, Math.round(7 - state.aiSkill * 3)));
            state.dodgeFlashTimer = 17;
            dodging = true;
            spawnHitEffect(state.x, state.y, "#ffe29a");
        } else if (incoming && (state.dodgePlanTimer > 0 || current < gerAINextDodgeReplanAt)) {
            // Keep following the last safe route between planner updates.
            dodging = true;
        } else if (!incoming && state.predictedNextAttackKey &&
            current < state.predictedNextAttackUntil && state.dodgePlanTimer <= 0) {
            // A learned sequence predicts what is likely to spawn next. Move toward a
            // route with room to manoeuvre before the next telegraph appears.
            var preparationTarget = chooseSafeCompanionDodge(ctx, null);
            state.moveTargetX = preparationTarget.x;
            state.moveTargetY = preparationTarget.y;
            state.dodgePlanTimer = 30;
            gerAINextDodgeReplanAt = current + 120;
            state.lastThreatAttack = null;
        } else if (!incoming && state.dodgePlanTimer <= 0) {
            state.lastThreatAttack = null;
            if (current >= state.predictedNextAttackUntil) {
                state.predictedNextAttackKey = null;
                state.predictedNextAttackUntil = 0;
            }
        }
        state.isDodging = dodging;

        // Pursue the boss, strafe around it, and brake naturally before the next punch.
        var calm = !incoming && !dodging && state.healState === "idle";
        var driftX = calm && !livingStoneShotgunMode ? Math.sin(current / 420 + state.orbitPhase) * 2.6 : 0;
        var driftY = calm && !livingStoneShotgunMode ? Math.cos(current / 610 + state.orbitPhase) * 2.1 : 0;
        if (antiInfo) {
            // Never mix free-flight steering with the Antispiralshchik gravity controller.
            updateAntiSpiralCompanionPhysics(antiInfo, playerX, playerY, frameScale, current);
        } else {
            var toX = state.moveTargetX + driftX - state.x;
            var toY = state.moveTargetY + driftY - state.y;
            var distanceToGoal = Math.hypot(toX, toY) || 1;
            var maxSpeed = getCompanionMovementSpeed(ctx);
            var desiredSpeed = distanceToGoal < (calm ? 7 : 2)
                ? 0 : Math.min(maxSpeed, Math.max(0.45, distanceToGoal * 0.22));
            var desiredVx = toX / distanceToGoal * desiredSpeed;
            var desiredVy = toY / distanceToGoal * desiredSpeed;
            var steering = urgentThreat ? 0.68 :
                (dodging ? 0.46 : (0.14 + state.aiSkill * 0.12));
            state.vx += (desiredVx - state.vx) * steering;
            state.vy += (desiredVy - state.vy) * steering;
            var currentSpeed = Math.hypot(state.vx, state.vy);
            if (currentSpeed > maxSpeed) {
                state.vx = state.vx / currentSpeed * maxSpeed;
                state.vy = state.vy / currentSpeed * maxSpeed;
            }
            var nextX = state.x + state.vx * frameScale;
            var nextY = state.y + state.vy * frameScale;
            state.x = Math.max(18, Math.min(382, nextX));
            state.y = Math.max(8, Math.min(482, nextY));
            if (state.x !== nextX) state.vx *= -0.18;
            if (state.y !== nextY) state.vy *= -0.18;
        }

        if (mugannTarget && !dodging && state.healState === "idle" &&
            typeof window.MBAntiSpiralGERDestroyMugann === "function" &&
            window.MBAntiSpiralGERDestroyMugann(mugannTarget.side, state.x, state.y)) {
            state.antiSpiralMugannTargetSide = null;
            state.attackUntil = current + 280;
            state.attackType = "mugannPunch";
            spawnHitEffect(state.x, state.y, "#ff83aa");
        }

        if (state.trail) {
            state.trail.push({ x: state.x, y: state.y, life: 10 });
            if (state.trail.length > 9) state.trail.shift();
            for (var tr = state.trail.length - 1; tr >= 0; tr--) state.trail[tr].life -= frameScale;
            while (state.trail.length && state.trail[0].life <= 0) state.trail.shift();
        }

        if (state.healState === "approach" &&
            Math.hypot(state.x - playerX, state.y - playerY) <= 58) {
            state.healState = "channel";
            toast("GOLDEN HEART: ЛЕЧЕНИЕ · 5 СЕКУНД", "#9affc8");
        }
        if (state.healState === "channel") {
            var closeToPlayer = Math.hypot(state.x - playerX, state.y - playerY) <= 82;
            if (!closeToPlayer) {
                state.healState = "approach";
            } else if (!dodging && state.stunTimer <= 0) {
                var hpBefore = Math.max(0, Number(ctx.getPlayerHp()) || 0);
                var healStep = Math.min(Math.max(0, Number(state.healRemaining) || 0),
                    Math.max(0, Number(state.healTotal) || playerMaxHp * 0.15) / 300 * frameScale);
                if (healStep > 0) setPlayerHp(ctx, hpBefore + healStep);
                var healed = Math.max(0, Math.min(playerMaxHp, Number(ctx.getPlayerHp()) || 0) - hpBefore);
                state.healRemaining = Math.max(0, state.healRemaining - healed);
                state.healTimer = Math.max(0, state.healTimer - frameScale);
                if (state.healTimer <= 0 || state.healRemaining <= 0.001) {
                    state.healState = "idle";
                    state.healTimer = 0;
                    state.healRemaining = 0;
                    state.healTotal = 0;
                    state.healCooldownUntil = current + 40000;
                    state.companionMode = "guard";
                    state.companionModeTimer = 105;
                    toast("GOLDEN HEART: ДЕРЖИСЬ!", "#9affcf");
                }
            }
        }

        var currentTarget = ctx.type === "arena" ? null :
            (getUniqueBossTarget(ctx, state.targetId) || getUniqueBossTarget(ctx));
        var activePosition = sealTarget || currentTarget || getBossPosition(ctx, state.x, state.y);
        var attackDistance = Math.hypot(state.x - Number(activePosition.x),
            state.y - Number(activePosition.y));

        if (sealTarget && state.punch && !state.punch.antiSpiralSeal) {
            state.punch = null;
            state.combo = null;
            state.specialAttack = null;
            state.attackType = null;
            state.attackUntil = 0;
        }
        if (sealTarget && state.combo && !state.combo.antiSpiralSeal) {
            finishMudaCombo();
        }
        if (!cloneMode && state.healState === "idle" && state.stunTimer <= 0) {
            if (state.punch) {
                var keepPunchingThroughMinorRisk = livingStoneShotgunMode
                    ? attackDistance <= 122
                    : (isLivingStoneContext(ctx) && incoming &&
                        Number(incoming.time) > 10 && attackDistance <= 154);
                if (dodging && !keepPunchingThroughMinorRisk) {
                    state.punch = null;
                    if (state.attackType === "punch" || state.attackType === "sealPunch") state.attackType = null;
                } else {
                    updateCompanionPunch(ctx, current);
                }
            } else if (sealTarget && state.combo && state.combo.antiSpiralSeal) {
                updateMudaCombo(ctx);
            } else if (sealTarget) {
                state.specialAttack = null;
                if (!dodging && attackDistance >= 14 && attackDistance <= 104) {
                    if (!state.combo && current >= (Number(state.nextMudaAt) || 0)) {
                        beginMudaSealCombo(ctx, sealTarget);
                    } else if (!state.combo && state.attackCooldown <= 0) {
                        beginCompanionSealPunch(ctx, sealTarget);
                    }
                }
            } else if (state.combo) {
                updateMudaCombo(ctx);
            } else if ((!dodging || livingStoneShotgunMode) &&
                !state.specialAttack && (ctx.type === "arena" || currentTarget)) {
                if (current >= (Number(state.nextMudaAt) || 0) && attackDistance >= 20 && attackDistance <= 184) {
                    beginMudaCombo(ctx, currentTarget, currentCard());
                } else if (state.attackCooldown <= 0 && attackDistance >= 14 && attackDistance <= 190) {
                    beginCompanionPunch(ctx, currentTarget);
                }
            }
        } else {
            state.windup = 0;
            state.swingTimer = 0;
            state.punch = null;
        }

        if (cloneMode || state.healState !== "idle" || state.stunTimer > 0) {
            state.combo = null;
            state.specialAttack = null;
            state.attackType = null;
            state.punch = null;
        }
        resolveCompanionTrainingOutcomes(ctx, current);
        updatePunchEffects(frameScale);
    }

    function drawGERFist(c, x, y, angle, alpha, size) {
        c.save();
        c.translate(x, y);
        c.rotate(angle || 0);
        c.globalAlpha *= Math.max(0, Math.min(1, Number(alpha) || 1));
        var r = Number(size) || 1;
        c.shadowColor = "#ffd66d";
        c.shadowBlur = 12 * r;
        c.fillStyle = "#f8c653";
        c.strokeStyle = "#704014";
        c.lineWidth = 1.2 * r;
        c.beginPath();
        c.ellipse(0, 0, 6.1 * r, 4.7 * r, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.shadowBlur = 0;
        c.strokeStyle = "#fff0b0";
        c.lineWidth = 1.05 * r;
        for (var n = -1; n <= 1; n++) {
            c.beginPath();
            c.moveTo((n * 2.3 - 1) * r, -3.2 * r);
            c.quadraticCurveTo(n * 2.3 * r, -5.0 * r, (n * 2.3 + 1.4) * r, -2.8 * r);
            c.stroke();
        }
        c.strokeStyle = "#9a5a20";
        c.lineWidth = 1.1 * r;
        c.beginPath();
        c.moveTo(-4.1 * r, 1.2 * r);
        c.quadraticCurveTo(-2.0 * r, 4.7 * r, 1.0 * r, 3.2 * r);
        c.stroke();
        c.restore();
    }

    function drawGERArm(c, x1, y1, x2, y2, alpha, width) {
        c.save();
        c.globalAlpha *= Math.max(0, Math.min(1, Number(alpha) || 1));
        c.lineCap = "round";
        c.lineJoin = "round";
        c.strokeStyle = "#704014";
        c.lineWidth = Number(width) || 5.4;
        c.shadowColor = "#e9a936";
        c.shadowBlur = 8;
        c.beginPath();
        c.moveTo(x1, y1);
        c.lineTo(x2, y2);
        c.stroke();
        c.strokeStyle = "#f4bd4d";
        c.lineWidth = Math.max(2, (Number(width) || 5.4) - 2.2);
        c.shadowBlur = 4;
        c.beginPath();
        c.moveTo(x1, y1);
        c.lineTo(x2, y2);
        c.stroke();
        c.restore();
    }

    function drawPunchEffects(c, current) {
        var effects = state.punchEffects;
        if (!Array.isArray(effects)) return;
        for (var i = 0; i < effects.length; i++) {
            var effect = effects[i];
            if (!effect) continue;
            if (effect.kind === "spark") {
                var sparkAlpha = Math.max(0, Math.min(1, effect.life / Math.max(1, effect.maxLife)));
                c.save();
                c.globalCompositeOperation = "lighter";
                c.globalAlpha = sparkAlpha;
                c.strokeStyle = effect.color || "#ffe08a";
                c.fillStyle = effect.color || "#ffe08a";
                c.lineWidth = 1.4;
                c.shadowColor = effect.color || "#ffe08a";
                c.shadowBlur = 8;
                c.beginPath();
                c.moveTo(effect.x - effect.vx * 1.7, effect.y - effect.vy * 1.7);
                c.lineTo(effect.x, effect.y);
                c.stroke();
                c.beginPath();
                c.arc(effect.x, effect.y, Math.max(0.8, effect.size * sparkAlpha), 0, Math.PI * 2);
                c.fill();
                c.restore();
                continue;
            }

            var age = Math.max(0, current - effect.startedAt);
            var progress = Math.max(0, Math.min(1, age / Math.max(1, effect.duration)));
            var alpha = 1 - progress;
            var radius = (effect.heavy ? 7 : 5) + progress * (effect.heavy ? 34 : 25);
            c.save();
            c.globalCompositeOperation = "lighter";
            c.globalAlpha = alpha * (effect.heavy ? 0.9 : 0.75);
            c.strokeStyle = effect.heavy ? "#fff2b6" : "#ffd96d";
            c.lineWidth = effect.heavy ? 3.2 : 2.2;
            c.shadowColor = "#ffbf43";
            c.shadowBlur = effect.heavy ? 19 : 12;
            c.beginPath();
            c.arc(effect.x, effect.y, radius, 0, Math.PI * 2);
            c.stroke();
            c.strokeStyle = "#fffbe5";
            c.lineWidth = 1.2;
            c.beginPath();
            c.arc(effect.x, effect.y, radius * 0.62, effect.angle - 0.82, effect.angle + 0.82);
            c.stroke();
            for (var ray = 0; ray < 6; ray++) {
                var a = effect.angle + ray * Math.PI / 3 + progress * 0.28;
                var inner = radius * 0.55;
                var outer = radius + (effect.heavy ? 13 : 8);
                c.beginPath();
                c.moveTo(effect.x + Math.cos(a) * inner, effect.y + Math.sin(a) * inner);
                c.lineTo(effect.x + Math.cos(a) * outer, effect.y + Math.sin(a) * outer);
                c.stroke();
            }
            c.restore();
        }
    }

    function drawMudaBarrage(c, current) {
        var combo = state.combo;
        if (!combo) return;
        var elapsed = Math.max(0, current - combo.startedAt);
        var dx = combo.x - state.x;
        var dy = combo.y - state.y;
        var angle = Math.atan2(dy, dx);
        var sideAngle = angle + Math.PI / 2;

        c.save();
        c.globalCompositeOperation = "lighter";
        for (var fist = 0; fist < 3; fist++) {
            var beat = (elapsed / 118 + fist * 0.37) % 1;
            var reach = 0.28 + Math.sin(beat * Math.PI) * 0.65;
            var side = fist % 2 === 0 ? -1 : 1;
            var startX = state.x + Math.cos(sideAngle) * side * 5;
            var startY = state.y + Math.sin(sideAngle) * side * 5;
            var endX = startX + dx * Math.min(0.91, reach);
            var endY = startY + dy * Math.min(0.91, reach);
            c.globalAlpha = 0.24 + (1 - beat) * 0.27;
            c.strokeStyle = fist === 1 ? "#fff5cc" : "#ffc94f";
            c.lineWidth = 8.5 - fist * 0.8;
            c.lineCap = "round";
            c.shadowColor = "#ffbd43";
            c.shadowBlur = 16;
            c.beginPath();
            c.moveTo(startX, startY);
            c.lineTo(endX, endY);
            c.stroke();
            c.globalAlpha = 0.95;
            drawGERFist(c, endX, endY, angle, 0.8, 0.9);
        }
        c.restore();

        c.save();
        c.textAlign = "center";
        c.font = "900 12px Arial, sans-serif";
        c.lineJoin = "round";
        c.lineWidth = 4;
        c.strokeStyle = "rgba(72,34,5,.95)";
        c.shadowColor = "#ffd45c";
        c.shadowBlur = 12;
        c.strokeText("MUDA MUDA MUDA!", combo.x, combo.y - 30);
        c.fillStyle = "#fff1a8";
        c.fillText("MUDA MUDA MUDA!", combo.x, combo.y - 30);
        c.restore();
    }

    function drawGoldExperience(c) {
        if (!c || !state.active || !isGERMain()) return;
        var current = now(), ctx = getContext();
        if (ctx && ctx.type === "antispiral" &&
            typeof window.getAntiSpiralBossCompanionInfo === "function") {
            var antiInfo = window.getAntiSpiralBossCompanionInfo();
            if (antiInfo && antiInfo.hidden) return;
        }
        var isPlayerTeacher = window.__mbGERTrainingPlayerTeacherActive === true;
        var size = getCompanionSize(ctx);
        state.heartSize = size;
        var hitFlash = state.hitFlash > 0;
        var damagedModelActive = Number(state.damageModelUntil) > current;
        var standImage = damagedModelActive
            ? (getGERDamagedModelImage() || getGERModelImage())
            : getGERModelImage();
        var standImageReady = !!(standImage &&
            Number(standImage.width || standImage.naturalWidth) > 0 &&
            Number(standImage.height || standImage.naturalHeight) > 0);
        var pocketVisualScale = ctx && ctx.type === "antispiral" &&
            antiInfo && antiInfo.state === "pocketTransition"
            ? Math.max(0.08, Math.min(1, Number(state.antiSpiralPocketScale) || 1)) : 1;
        var scale = size / 15 * pocketVisualScale;
        var healing = state.healState !== "idle";
        var dodging = !!state.isDodging || state.dodgeFlashTimer > 0;
        var attacking = !!(state.combo || state.punch || current < state.attackUntil);
        var velocityX = Number(state.vx) || 0;
        var velocityY = Number(state.vy) || 0;
        var movementSpeed = Math.hypot(velocityX, velocityY);
        var movementBlend = Math.max(0, Math.min(1, movementSpeed / 5.5));
        var bob = Math.sin(current / (movementBlend > 0.18 ? 72 : 185)) *
            (0.55 + movementBlend * 1.35);
        var aimX = state.x, aimY = state.y;
        if (state.combo) {
            aimX = Number(state.combo.x) || aimX;
            aimY = Number(state.combo.y) || aimY;
        } else if (state.punch) {
            aimX = Number(state.punch.targetX) || aimX;
            aimY = Number(state.punch.targetY) || aimY;
        }
        var aimAngle = Math.atan2(aimY - state.y, aimX - state.x);
        var attackBlend = attacking ? 1 : 0;
        var idleWobble = Math.sin(current / 310) * 0.025;
        var movementTilt = Math.max(-0.24, Math.min(0.24, velocityX * 0.035));
        var attackTilt = attacking ? Math.max(-0.16, Math.min(0.16,
            Math.cos(aimAngle) * 0.13)) : 0;
        var dodgeTilt = dodging ? Math.max(-0.12, Math.min(0.12, velocityX * 0.025)) : 0;
        var spriteTilt = idleWobble + movementTilt * movementBlend + attackTilt + dodgeTilt;
        var attackPulse = state.combo
            ? Math.sin((current - state.combo.startedAt) / 72)
            : (state.punch ? Math.sin((current - state.punch.startedAt) / 58) : 0);
        var spriteStretchX = isPlayerTeacher ? 1 :
            (dodging ? 0.84 : (attacking ? 1.04 + Math.abs(attackPulse) * 0.10 : 1 + movementBlend * 0.025));
        var spriteStretchY = isPlayerTeacher ? 1 :
            (dodging ? 1.16 : (attacking ? 0.96 - Math.abs(attackPulse) * 0.035 : 1 - movementBlend * 0.015));
        var companionGravityAngle = 0;
        if (ctx && ctx.type === "antispiral" &&
            typeof window.getAntiSpiralBossCompanionInfo === "function") {
            var rotationInfo = window.getAntiSpiralBossCompanionInfo();
            if (rotationInfo && rotationInfo.state === "mini" && rotationInfo.mini) {
                companionGravityAngle = [0, Math.PI, Math.PI / 2, -Math.PI / 2, 0][
                    Math.max(0, Math.min(4, Number(rotationInfo.mini.gravityIndex) || 0))
                ];
            } else if (rotationInfo) {
                companionGravityAngle = Math.max(0, Math.min(3,
                    Number(rotationInfo.gravityDirection) || 0)) * Math.PI / 2;
            }
        }
        c.save();
        c.translate(state.x, state.y);
        c.rotate(companionGravityAngle);
        c.translate(-state.x, -state.y);

        if (!standImageReady) {
        var idleHands = [-1, 1];
        for (var handIndex = 0; handIndex < idleHands.length; handIndex++) {
            var handSide = idleHands[handIndex];
            var shoulderX = state.x + handSide * 6.3;
            var shoulderY = state.y + bob + 1.5;
            var handX = state.x + handSide * 13.5;
            var handY = state.y + bob + 5.5;
            if (!state.punch || state.punch.side !== handSide) {
                drawGERArm(c, shoulderX, shoulderY, handX, handY, 0.96, 4.8);
                drawGERFist(c, handX, handY, handSide * 0.18, 1, 0.72);
            }
        }
        }

        c.save();
        c.translate(state.x, state.y + bob);
        c.scale(scale, scale);
        c.rotate(spriteTilt);
        c.globalAlpha = hitFlash ? 0.82 : 1;
        if (!standImageReady) {
            // Keep the old compact heart fallback effects only while the model image is unavailable.
            var halo = c.createRadialGradient(0, -1, 1, 0, 0, 16);
            halo.addColorStop(0, healing ? "rgba(126,255,166,.28)" : "rgba(255,218,105,.3)");
            halo.addColorStop(1, "rgba(255,190,55,0)");
            c.fillStyle = halo;
            c.beginPath();
            c.ellipse(0, 0, 16, 13, 0, 0, Math.PI * 2);
            c.fill();

            if (dodging || healing) {
                c.strokeStyle = healing ? "#8bffbd" : "#fff0a6";
                c.lineWidth = healing ? 1.9 : 1.6;
                c.shadowColor = c.strokeStyle;
                c.shadowBlur = 13;
                c.globalAlpha *= 0.85;
                c.beginPath();
                c.ellipse(0, 0, 14 + Math.sin(current / 50) * 1.0, 10.5, 0, 0, Math.PI * 2);
                c.stroke();
                c.shadowBlur = 0;
                c.globalAlpha = hitFlash ? 0.82 : 1;
            }
        }

        if (standImageReady) {
            // In player-teacher mode, fit GER inside the same diameter as the
            // player's visible body. The outer size scale below makes this exactly
            // two player radii while preserving the model's original aspect ratio.
            var sourceWidth = standImage.width || standImage.naturalWidth;
            var sourceHeight = standImage.height || standImage.naturalHeight;
            var maxImageWidth = 15 * 2;
            var maxImageHeight = 15 * 2;
            var imageScale = Math.min(maxImageWidth / sourceWidth, maxImageHeight / sourceHeight);
            var imageWidth = sourceWidth * imageScale;
            var imageHeight = sourceHeight * imageScale;
            c.save();
            // Dodge and Muda actions deform the sprite subtly, so it reacts instead of
            // staying like a motionless badge. The original aspect ratio is preserved at rest.
            c.scale(spriteStretchX, spriteStretchY);
            if (dodging || (state.combo && Math.abs(attackPulse) > 0.82)) {
                c.save();
                c.globalAlpha = 0.20;
                c.shadowBlur = 0;
                c.translate(-velocityX * 0.85, -velocityY * 0.85);
                c.drawImage(standImage, -imageWidth / 2, -imageHeight / 2, imageWidth, imageHeight);
                c.restore();
            }
            c.globalAlpha = hitFlash ? 0.82 : 0.99;
            c.globalCompositeOperation = "source-over";
            c.shadowColor = hitFlash ? "#ffffff" : (healing ? "#8bffbd" : "#d6a83e");
            c.shadowBlur = hitFlash ? 9 : 5;
            c.drawImage(standImage, -imageWidth / 2, -imageHeight / 2, imageWidth, imageHeight);
            if (hitFlash) {
                c.save();
                c.globalCompositeOperation = "source-atop";
                c.globalAlpha = 0.48;
                c.fillStyle = "#ffffff";
                c.fillRect(-imageWidth / 2, -imageHeight / 2, imageWidth, imageHeight);
                c.restore();
            }
            c.restore();
            c.restore();
            c.restore();
        } else {
        var gradient = c.createLinearGradient(-3, -18, 5, 13);
        gradient.addColorStop(0, hitFlash ? "#fffdf0" : "#fff2b2");
        gradient.addColorStop(0.24, hitFlash ? "#fff4c9" : "#ffdf72");
        gradient.addColorStop(0.58, "#f4ad35");
        gradient.addColorStop(0.82, "#d77a1d");
        gradient.addColorStop(1, "#8e4a14");
        c.fillStyle = gradient;
        c.strokeStyle = "#65370f";
        c.lineWidth = 1.35;
        c.shadowColor = "#ffd34f";
        c.shadowBlur = attacking ? 18 : 9;
        c.beginPath();
        c.moveTo(0, 15 * 0.45);
        c.bezierCurveTo(-15 * 0.13, 15 * 0.25, -15 * 0.64, -15 * 0.05, -15 * 0.64, -15 * 0.38);
        c.bezierCurveTo(-15 * 0.64, -15 * 0.80, -15 * 0.16, -15 * 0.88, 0, -15 * 0.58);
        c.bezierCurveTo(15 * 0.16, -15 * 0.88, 15 * 0.64, -15 * 0.80, 15 * 0.64, -15 * 0.38);
        c.bezierCurveTo(15 * 0.64, -15 * 0.05, 15 * 0.13, 15 * 0.25, 0, 15 * 0.45);
        c.closePath();
        c.fill();
        c.stroke();
        c.shadowBlur = 0;

        c.save();
        c.beginPath();
        c.moveTo(0, 15 * 0.45);
        c.bezierCurveTo(-15 * 0.13, 15 * 0.25, -15 * 0.64, -15 * 0.05, -15 * 0.64, -15 * 0.38);
        c.bezierCurveTo(-15 * 0.64, -15 * 0.80, -15 * 0.16, -15 * 0.88, 0, -15 * 0.58);
        c.bezierCurveTo(15 * 0.16, -15 * 0.88, 15 * 0.64, -15 * 0.80, 15 * 0.64, -15 * 0.38);
        c.bezierCurveTo(15 * 0.64, -15 * 0.05, 15 * 0.13, 15 * 0.25, 0, 15 * 0.45);
        c.closePath();
        c.clip();
        c.strokeStyle = "rgba(255,246,190,.62)";
        c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(-12, -8);
        c.quadraticCurveTo(-9, -17, -2, -15);
        c.stroke();
        c.fillStyle = "rgba(255,255,225,.22)";
        c.beginPath();
        c.ellipse(-6.5, -9.5, 3.8, 5.2, -0.48, 0, Math.PI * 2);
        c.fill();
        c.restore();

        c.save();
        c.strokeStyle = "#27743e";
        c.lineWidth = 1.1;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(0, -7);
        c.quadraticCurveTo(0, -12, 0, -14);
        c.stroke();
        c.fillStyle = "#67df82";
        c.strokeStyle = "#286e3d";
        c.beginPath();
        c.ellipse(-3.3, -11.8, 3.5, 1.7, -0.45, 0, Math.PI * 2);
        c.ellipse(3.3, -11.8, 3.5, 1.7, 0.45, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.shadowColor = "#8dff9d";
        c.shadowBlur = 7;
        c.fillStyle = "#58d878";
        c.strokeStyle = "#236d39";
        c.lineWidth = 0.9;
        c.beginPath();
        c.moveTo(0, -4.8);
        c.lineTo(3.8, -0.8);
        c.lineTo(0, 3.2);
        c.lineTo(-3.8, -0.8);
        c.closePath();
        c.fill();
        c.stroke();
        c.shadowBlur = 0;
        c.restore();
        c.restore();
        c.restore();
        }

        if (state.punch) {
            var punch = state.punch;
            var elapsed = Math.max(0, current - punch.startedAt);
            var phase = Math.max(0, Math.min(1, elapsed / punch.duration));
            var extension = phase < 0.34
                ? phase / 0.34
                : (phase < 0.68 ? 1 : Math.max(0, 1 - (phase - 0.68) / 0.32));
            extension = extension * extension * (3 - 2 * extension);
            var dx = punch.targetX - state.x;
            var dy = punch.targetY - state.y;
            var dist = Math.max(1, Math.hypot(dx, dy));
            var angle = Math.atan2(dy, dx);
            var sideX = -Math.sin(angle) * punch.side * 4.5;
            var sideY = Math.cos(angle) * punch.side * 4.5;
            var startX = state.x + sideX * 0.7;
            var startY = state.y + sideY * 0.7;
            var reach = Math.min(104, dist * 0.84) * extension;
            var endX = state.x + Math.cos(angle) * reach + sideX;
            var endY = state.y + Math.sin(angle) * reach + sideY;
            c.save();
            c.globalCompositeOperation = "lighter";
            c.globalAlpha = 0.28 + extension * 0.54;
            c.strokeStyle = "#ffe49a";
            c.lineWidth = 7;
            c.lineCap = "round";
            c.shadowColor = "#ffc34d";
            c.shadowBlur = 16;
            c.beginPath();
            c.moveTo(endX, endY);
            c.lineTo(punch.targetX, punch.targetY);
            c.stroke();
            c.restore();
            drawGERArm(c, startX, startY, endX, endY, 1, 6.3);
            drawGERFist(c, endX, endY, angle, 1, 1.05);
        }

        if (state.combo) drawMudaBarrage(c, current);
        drawPunchEffects(c, current);

        var activeStoneMod = getLivingStoneGERMod(ctx, current);
        if (activeStoneMod) {
            var modSecondsLeft = Math.max(0, (Number(activeStoneMod.until) - current) / 1000);
            var modLabel = activeStoneMod.icon + " " + activeStoneMod.name + " " + modSecondsLeft.toFixed(1) + "с";
            c.save();
            c.globalAlpha = 0.82;
            c.strokeStyle = activeStoneMod.color;
            c.lineWidth = 2;
            c.shadowColor = activeStoneMod.color;
            c.shadowBlur = 7;
            c.beginPath();
            c.arc(state.x, state.y, size + 7, 0, Math.PI * 2);
            c.stroke();
            c.textAlign = "center";
            c.font = "bold 10px Arial, sans-serif";
            c.lineWidth = 2.5;
            c.strokeStyle = "rgba(12,10,20,.9)";
            c.strokeText(modLabel, state.x, state.y - size - 13);
            c.fillStyle = activeStoneMod.color;
            c.fillText(modLabel, state.x, state.y - size - 13);
            c.restore();
        }
    }

    window.MBGERPlayerTeacherSyncPosition = function (ctx) {
        if (!state.active || !isGERMain()) return false;
        ctx = ctx || getContext();
        if (!ctx || typeof ctx.getHeartX !== "function" || typeof ctx.getHeartY !== "function") return false;
        state.x = Number(ctx.getHeartX()) || 200;
        state.y = Number(ctx.getHeartY()) || 400;
        state.heartSize = getCompanionSize(ctx);
        return true;
    };

    window.MBGERPlayerTeacherAttack = function (kind) {
        var mode = window.__mbBossTestMode;
        if (!mode || mode.playerTeacherPhase !== true || !state.active || !isGERMain()) return false;
        var ctx = getContext();
        if (!ctx) return false;
        window.MBGERPlayerTeacherSyncPosition(ctx);
        var target = ctx.type === "arena" ? null :
            (getUniqueBossTarget(ctx, state.targetId) || getUniqueBossTarget(ctx));
        if (target) state.targetId = target.id;
        if (kind === "muda") return beginMudaCombo(ctx, target, currentCard());
        if (kind === "punch") return beginCompanionPunch(ctx, target);
        return false;
    };

    window.MBDrawGoldExperience = function(c) {
        drawGoldExperience(c || ensureLoopContext());
    };

    function ensureHud() {
        var hud = document.getElementById("mbGoldExperienceHUD");
        if (hud) return hud;
        var parent = document.getElementById("arenaOverlay") || document.body;
        hud = document.createElement("div");
        hud.id = "mbGoldExperienceHUD";
        hud.style.cssText = "display:none;width:min(390px,calc(100% - 24px));box-sizing:border-box;margin:6px auto 0;padding:7px 10px;border:1px solid rgba(235,205,94,.75);border-radius:9px;background:rgba(30,22,9,.9);color:#fff4c2;font:700 11px/1.35 Arial,sans-serif;z-index:25;pointer-events:none;text-align:left;";
        var title = document.createElement("div");
        title.id = "mbGoldExperienceHUDTitle";
        title.style.cssText = "display:flex;justify-content:space-between;gap:8px;align-items:center;";
        var bar = document.createElement("div");
        bar.id = "mbGoldExperienceHUDBar";
        bar.style.cssText = "height:7px;margin-top:5px;border-radius:8px;background:#261d0d;overflow:hidden;border:1px solid rgba(255,225,130,.25);";
        var fill = document.createElement("div");
        fill.id = "mbGoldExperienceHUDFill";
        fill.style.cssText = "height:100%;width:0%;background:linear-gradient(90deg,#b98220,#ffe27d,#75e7a2);transition:width .12s;";
        bar.appendChild(fill);
        hud.appendChild(title);
        hud.appendChild(bar);
        parent.appendChild(hud);
        return hud;
    }

    function updateHUD() {
        var combat = getCombat();
        var card = currentCard();
        var showGE = !!(combat.active && card && card.name === GE_CARD);
        var showGER = !!(combat.active && card && card.name === GER_CARD);
        var hud = ensureHud();
        var title = document.getElementById("mbGoldExperienceHUDTitle");
        var fill = document.getElementById("mbGoldExperienceHUDFill");
        var bar = document.getElementById("mbGoldExperienceHUDBar");
        if (!showGE && !showGER) {
            hud.style.display = "none";
            return;
        }
        hud.style.display = "block";
        if (showGE) {
            var t = now();
            var burstLeft = Math.max(0, state.lifeBurstUntil - t);
            var cooldownLeft = Math.max(0, state.lifeBurstCooldownUntil - t);
            title.textContent = burstLeft > 0
                ? "✦ GOLD EXPERIENCE · ЖИЗНЕННАЯ ЭНЕРГИЯ " + (burstLeft / 1000).toFixed(1) + "с"
                : cooldownLeft > 0
                    ? "✦ GOLD EXPERIENCE · ПЕРЕЗАРЯДКА " + (cooldownLeft / 1000).toFixed(1) + "с"
                    : "✦ GOLD EXPERIENCE · ЖИЗНЕННАЯ ЭНЕРГИЯ ГОТОВА";
            bar.style.display = "none";
        } else {
            var activeLeft = Math.max(0, state.gerUntil - now());
            title.textContent = activeLeft > 0
                ? "RETURN TO ZERO · " + state.gerCharges + " ЗАРЯДА · " + (activeLeft / 1000).toFixed(1) + "с"
                : "REQUIEM · ЗАРЯД " + Math.floor(state.charge) + "%";
            bar.style.display = "block";
            fill.style.width = Math.max(0, Math.min(100, state.charge)) + "%";
        }
    }

    function updateSuperButton() {
        var card = currentCard();
        var combat = getCombat();
        if (!card || !combat.active || (card.name !== GE_CARD && card.name !== GER_CARD)) {
            updateHUD();
            return;
        }
        var btn = document.getElementById("superBtn");
        var status = document.getElementById("standBuffStatus");
        if (!btn) { updateHUD(); return; }
        if (!canUseSuper(card, combat)) {
            btn.style.display = "none";
            if (status) status.style.display = "none";
            updateHUD();
            return;
        }
        btn.style.display = "block";
        btn.disabled = false;
        var current = now();
        if (card.name === GE_CARD) {
            var burstLeft = Math.max(0, state.lifeBurstUntil - current);
            var cooldownLeft = Math.max(0, state.lifeBurstCooldownUntil - current);
            btn.textContent = burstLeft > 0
                ? "✦ ЖИЗНЕННАЯ ЭНЕРГИЯ · " + (burstLeft / 1000).toFixed(1) + "с"
                : cooldownLeft > 0
                    ? "⏳ ПЕРЕЗАРЯДКА · " + (cooldownLeft / 1000).toFixed(1) + "с"
                    : "✦ SUPER: ЖИЗНЕННАЯ ЭНЕРГИЯ";
            btn.disabled = burstLeft > 0 || cooldownLeft > 0;
            btn.title = "Восстанавливает 18% максимального HP и повышает скорость Джорно на 25% на 6 секунд. Перезарядка 18 секунд.";
            if (status) {
                status.style.display = "block";
                status.textContent = "GOLD EXPERIENCE: мгновенно лечит Джорно на 18% максимального HP и ускоряет его на 25% на 6 секунд. Перезарядка 18 секунд.";
                status.style.borderColor = "#e9cb54";
            }
        } else {
            var activeLeft = Math.max(0, state.gerUntil - current);
            btn.textContent = activeLeft > 0
                ? "✦ ВОЗВРАЩЕНИЕ К НУЛЮ · " + state.gerCharges + " ЗАРЯДА"
                : state.charge >= 100
                    ? "✦ SUPER: ВОЗВРАЩЕНИЕ К НУЛЮ"
                    : "✦ REQUIEM · " + Math.floor(state.charge) + "%";
            btn.disabled = activeLeft <= 0 && state.charge < 100;
            btn.title = "При 100% заряда: 5 секунд и 2 обнуления. Золотое Сердце сопровождает Джорно, участвует в кат-сценах, уклоняется, атакует и поглощает 70% попавшего по нему урона (90% со Щитом).";
            if (status) {
                status.textContent = "";
                status.style.display = "none";
            }
        }
        var btn2 = document.getElementById("superBtn2");
        var deact = document.getElementById("superBtnDeactivate");
        if (btn2) btn2.style.display = "none";
        if (deact) deact.style.display = "none";
        updateHUD();
    }

    function restoreLifeBurstSpeed() {
        var restore = state.lifeBurstRestoreSpeed;
        var speed = state.lifeBurstOriginalSpeed;
        state.lifeBurstRestoreSpeed = null;
        state.lifeBurstOriginalSpeed = null;
        state.lifeBurstContextType = null;
        state.lifeBurstUntil = 0;
        if (typeof restore === "function" && Number.isFinite(Number(speed))) {
            try { restore(Number(speed)); } catch (e) {}
        }
    }

    function updateLifeBurst() {
        if (state.lifeBurstUntil > 0 && now() >= state.lifeBurstUntil) {
            restoreLifeBurstSpeed();
            updateSuperButton();
        }
    }

    function activateGoldExperienceLife() {
        var card = currentCard();
        var combat = getCombat();
        if (!card || card.name !== GE_CARD || !canUseSuper(card, combat)) return;
        var current = now();
        if (state.lifeBurstUntil > current) {
            toast("ЖИЗНЕННАЯ ЭНЕРГИЯ УЖЕ АКТИВНА", "#ffe28a");
            return;
        }
        if (current < state.lifeBurstCooldownUntil) {
            toast("GOLD EXPERIENCE ПЕРЕЗАРЯЖАЕТСЯ", "#ffcf79");
            return;
        }
        var ctx = getContext();
        if (!ctx || typeof ctx.getHeartSpeed !== "function" || typeof ctx.setHeartSpeed !== "function") return;
        var hp = Math.max(0, Number(ctx.getPlayerHp && ctx.getPlayerHp()) || 0);
        var maxHp = Math.max(1, Number(ctx.getPlayerMaxHp && ctx.getPlayerMaxHp()) || 1);
        if (hp > 0 && hp < maxHp) {
            var healed = Math.min(maxHp - hp, Math.floor(maxHp * GE_LIFE_HEAL));
            if (healed > 0) setPlayerHp(ctx, hp + healed);
            toast("🌱 ЖИЗНЕННАЯ ЭНЕРГИЯ · +" + Math.ceil(healed) + " HP", "#9cffaa");
        } else {
            toast("✦ GOLD EXPERIENCE: ЖИЗНЕННАЯ ЭНЕРГИЯ!", "#ffe28a");
        }
        var speed = Number(ctx.getHeartSpeed());
        if (Number.isFinite(speed) && speed > 0) {
            state.lifeBurstOriginalSpeed = speed;
            state.lifeBurstRestoreSpeed = ctx.setHeartSpeed;
            state.lifeBurstContextType = ctx.type;
            ctx.setHeartSpeed(speed * GE_LIFE_SPEED);
        }
        state.lifeBurstUntil = current + GE_LIFE_DURATION;
        state.lifeBurstCooldownUntil = current + GE_LIFE_COOLDOWN;
        try {
            if (typeof ctx.addShockwave === "function") ctx.addShockwave(ctx.getHeartX(), ctx.getHeartY(), "#ffe36b", 58, 12, 3);
        } catch (e) {}
        updateSuperButton();
        startLoop();
    }

    function ensureRequiemCompanion() {
        if (!isGERMain() || !getCombat().active) return false;
        var ctx = getContext();
        if (!ctx || typeof ctx.getHeartX !== "function" || typeof ctx.getHeartY !== "function") return false;
        if (state.active) return true;
        var current = now();
        state.active = true;
        state.trainingPendingDecisions = [];
        state.trainingRetryAt = 0;
        state.trainingStartInFlight = false;
        state.trainingSessionStarted = false;
        resetGERAIPlanner();
        state.trainingBossKey = companionTrainingBossKey(ctx);
        requestCompanionTrainingStart(ctx, current);
        state.activeUntil = Infinity;
        state.stunTimer = 0;
        state.hitFlash = 0;
        state.aiSkill = GER_AI_SKILL;
        state.trainingDamageSequence = 0;
        state.trainingDecisionSequence = 0;
        state.trainingDamageCooldownUntil = 0;
        state.trainingLastPlayerHp = typeof ctx.getPlayerHp === "function"
            ? Number(ctx.getPlayerHp()) : null;
        state.predictedNextAttackKey = null;
        state.predictedNextAttackUntil = 0;
        state.lastResolvedTrainingAttackKey = null;
        state.heartSize = getCompanionSize(ctx);
        state.x = Number(ctx.getHeartX()) || 200;
        state.y = (Number(ctx.getHeartY()) || 400) - 24;
        state.moveTargetX = state.x;
        state.moveTargetY = state.y;
        state.wanderTimer = 42;
        state.dodgeCooldown = 0;
        state.dodgePlanTimer = 0;
        state.dodgeFlashTimer = 0;
        state.lastThreatAttack = null;
        state.companionMode = "guard";
        state.companionModeTimer = 115;
        state.companionSide = -1;
        state.companionOffsetX = 0;
        state.companionOffsetY = 0;
        state.footworkPhase = Math.random() * Math.PI * 2;
        state.isDodging = false;
        state.healState = "idle";
        state.healTimer = 0;
        state.healCooldownUntil = 0;
        state.healTotal = 0;
        state.healRemaining = 0;
        state.healSide = 1;
        state.vx = 0;
        state.vy = 0;
        state.nextAttackAt = current + 950;
        state.nextMudaAt = current + 6500 + Math.random() * 3000;
        state.nextHealAt = current;
        state.healCooldownUntil = current;
        state.projectiles = [];
        state.punch = null;
        state.punchEffects = [];
        state.targetId = null;
        state.attackCooldown = 0;
        state.windup = 0;
        state.swingTimer = 0;
        state.seedCooldownUntil = current;
        state.nextSeedAt = current;
        state.attackUntil = 0;
        state.combo = null;
        state.specialAttack = null;
        state.attackType = null;
        state.lastAttackType = null;
        state.comboCooldownUntil = current + 750;
        state.attackFrame = 0;
        state.trail = [];
        toast("✦ GOLDEN HEART: Я БУДУ СРАЖАТЬСЯ РЯДОМ!", "#ffe88a");
        return true;
    }



    function clearRequiemCompanion() {
        if (!state.active) return;
        resetGERAIPlanner();
        state.livingStoneMod = null;
        state.livingStoneQteAssistAccumulatorMs = 0;
        finishCompanionTrainingSession("aborted");
        state.active = false;
        state.activeUntil = 0;
        finishMudaCombo();
        state.specialAttack = null;
        state.attackType = null;
        state.punch = null;
        state.punchEffects = [];
        state.trail = [];
        state.projectiles = [];
        state.targetId = null;
        state.windup = 0;
        state.swingTimer = 0;
        state.attackCooldown = 0;
    }

    function activateGER() {
        var card = currentCard();
        var combat = getCombat();
        if (!card || card.name !== GER_CARD || !canUseSuper(card, combat)) return;
        var current = now();
        if (current < state.gerUntil && state.gerCharges > 0) {
            toast("ВОЗВРАЩЕНИЕ К НУЛЮ УЖЕ АКТИВНО", "#ffe28a");
            return;
        }
        if (state.charge < 100) {
            toast("REQUIEM НУЖНО ЕЩЁ " + Math.ceil(100 - state.charge) + "%", "#ffe28a");
            return;
        }
        state.charge = 0;
        state.gerUntil = current + GER_DURATION;
        state.gerCharges = GER_CHARGES;
        state.markUntil = 0;
        state.markBossType = null;
        toast("✦ GER: ВОЗВРАЩЕНИЕ К НУЛЮ · 2 ЗАРЯДА", "#ffe28a");
        updateSuperButton();
        startLoop();
    }

    function originalToggleSuper() {
        if (typeof window.__mbGoldExperienceOriginalToggleSuper === "function") {
            return window.__mbGoldExperienceOriginalToggleSuper.apply(this, arguments);
        }
    }
    if (!window.__mbGoldExperienceOriginalToggleSuper && typeof window.toggleSuper === "function") {
        window.__mbGoldExperienceOriginalToggleSuper = window.toggleSuper;
    }
    window.toggleSuper = function () {
        if (isGoldExperienceMain()) return activateGoldExperienceLife();
        if (isGERMain()) return activateGER();
        return originalToggleSuper.apply(this, arguments);
    };

    var baseUpdateButton = window.updateSuperButton;
    window.updateSuperButton = function () {
        if (typeof baseUpdateButton === "function") baseUpdateButton.apply(this, arguments);
        var card = currentCard();
        if (card && (card.name === GE_CARD || card.name === GER_CARD)) {
            updateSuperButton();
            return;
        }
    };

    var baseResetSupers = window.resetAllSupers;
    window.resetAllSupers = function () {
        restoreLifeBurstSpeed();
        if (state.active) finishCompanionTrainingSession("aborted");
        state.active = false;
        state.activeUntil = 0;
        state.cooldownUntil = 0;
        state.lifeBurstCooldownUntil = 0;
        stopMudaMusic();
        state.healState = "idle";
        state.healTimer = 0;
        state.healCooldownUntil = 0;
        state.healTotal = 0;
        state.healRemaining = 0;
        state.isDodging = false;
        state.dodgeCooldown = 0;
        state.dodgePlanTimer = 0;
        state.dodgeFlashTimer = 0;
        state.trail = [];
        state.combo = null;
        state.punch = null;
        state.punchEffects = [];
        state.specialAttack = null;
        state.attackType = null;
        state.lastAttackType = null;
        state.nextAttackAt = 0;
        state.nextMudaAt = 0;
        state.nextHealAt = 0;
        state.projectiles = [];
        state.targetId = null;
        state.attackCooldown = 0;
        state.windup = 0;
        state.swingTimer = 0;
        state.gerUntil = 0;
        state.gerCharges = 0;
        state.markUntil = 0;
        state.markBossType = null;
        state.livingStoneMod = null;
        state.livingStoneQteAssistAccumulatorMs = 0;
        state.charge = 0;
        if (typeof baseResetSupers === "function") return baseResetSupers.apply(this, arguments);
    };

    var baseStandActive = window.isStandUserStandActive;
    window.isStandUserStandActive = function () {
        if (isRequiemCompanionActive()) return true;
        if (typeof baseStandActive === "function") return baseStandActive.apply(this, arguments);
        return false;
    };

    var baseStandPosition = window.getStandUserHitboxPosition;
    window.getStandUserHitboxPosition = function (ctx) {
        if (isRequiemCompanionActive()) {
            var ctx = getContext();
            return { x: state.x, y: state.y,
                radius: getCompanionHitboxRadius(ctx),
                color: "#ffe36b", stand: "Gold Experience Requiem" };
        }
        return typeof baseStandPosition === "function" ? baseStandPosition.apply(this, arguments) : null;
    };

    var baseStandFactor = window.getStandUserDamageFactor;
    window.getStandUserDamageFactor = function () {
        if (isRequiemCompanionActive()) return 0.4;
        return typeof baseStandFactor === "function" ? baseStandFactor.apply(this, arguments) : 0.4;
    };

    var baseScaleStandDamage = window.scaleStandBlockedDamage;
    window.scaleStandBlockedDamage = function (baseDamage) {
        var base = Math.max(0, Number(baseDamage) || 0);
        if (isRequiemCompanionActive()) {
            registerCompanionInterception(null);
            var activeMod = getLivingStoneGERMod(getContext());
            var remainingDamageRatio = activeMod && activeMod.type === 3 ? 0.10 : 0.30;
            return Math.max(1, Math.floor(base * remainingDamageRatio));
        }
        return typeof baseScaleStandDamage === "function"
            ? baseScaleStandDamage.apply(this, arguments)
            : Math.max(1, Math.floor(base * 0.4));
    };

    window.MBIsGoldExperienceNpcActive = function () {
        return isRequiemCompanionActive();
    };
    window.MBGoldExperienceTryStandHit = function (ctx, attack) {
        if (!window.MBIsGoldExperienceNpcActive() || !attack ||
            typeof window.dioAttackTouchesStand !== "function") return false;
        var hit = false;
        try { hit = window.dioAttackTouchesStand(ctx || getContext(), attack) === true; } catch (e) {}
        if (!hit) return false;
        attack.dioStandHitOnce = true;
        registerCompanionInterception(attack);
        return true;
    };
    window.MBGoldExperienceRedirectDamage = function (rawDamage, ctx, sourceAction) {
        if (!window.MBIsGoldExperienceNpcActive() || !sourceAction ||
            typeof sourceAction !== "object" ||
            typeof window.dioAttackTouchesStand !== "function") return null;
        if (sourceAction._mbGERStandDamageRedirected || sourceAction.dioStandHitOnce) return null;
        var hit = false;
        try { hit = window.dioAttackTouchesStand(ctx || getContext(), sourceAction) === true; } catch (e) {}
        if (!hit) return null;
        sourceAction.dioStandHitOnce = true;
        sourceAction._mbGERStandDamageRedirected = true;
        registerCompanionInterception(sourceAction);
        var activeCtx = ctx || getContext();
        var activeMod = getLivingStoneGERMod(activeCtx);
        if (activeMod && activeMod.type === 4 && !sourceAction._mbGERLivingStoneReflectAttempted) {
            sourceAction._mbGERLivingStoneReflectAttempted = true;
            if (Math.random() < 0.75 &&
                typeof window.MBLivingStoneGERReflectDamage === "function") {
                var reflectedDamage = Math.max(1, Math.floor((Number(rawDamage) || 1) * 0.75));
                if (window.MBLivingStoneGERReflectDamage(reflectedDamage) === true) {
                    toast("ОТРАЖЕНИЕ GER · -" + reflectedDamage, "#8bdfff");
                    spawnHitEffect(state.x, state.y, activeMod.color);
                }
            }
        }
        var redirectedDamageRatio = activeMod && activeMod.type === 3 ? 0.10 : 0.30;
        return Math.max(1, Math.floor((Number(rawDamage) || 1) * redirectedDamageRatio));
    };
    // true means the action was cancelled. Repeated hits from the same attack
    // object remain cancelled without spending an additional charge.
    window.MBGoldExperienceGetRedirectedDamagePercent = function (ctx) {
        var activeMod = getLivingStoneGERMod(ctx || getContext());
        return activeMod && activeMod.type === 3 ? 10 : 30;
    };
    window.MBGERTryNullifyDamage = function (damage, sourceAction, category) {
        if (!isGERMain()) return false;
        var kind = String(category || "combat").toLowerCase();
        if (kind === "qte" || kind === "story" || kind === "phase" ||
            kind === "instant" || kind === "scripted" || kind === "transition") return false;
        if (!sourceAction || typeof sourceAction !== "object") return false;
        var current = now();
        if (sourceAction && typeof sourceAction === "object" && nulledActions && nulledActions.has(sourceAction)) return true;
        if (current >= state.gerUntil || state.gerCharges <= 0) return false;

        if (sourceAction && typeof sourceAction === "object" && nulledActions) {
            try { nulledActions.add(sourceAction); } catch (e) {}
        }
        state.gerCharges = Math.max(0, state.gerCharges - 1);
        var ctx = getContext();
        state.markUntil = current + 5000;
        state.markBossType = ctx && ctx.type ? ctx.type : null;
        toast("✦ ДЕЙСТВИЕ ОБНУЛЕНО · " + state.gerCharges + " ЗАРЯДА", "#ffe28a");
        updateSuperButton();
        return true;
    };

    // A successful Return to Zero empowers only the next attack on the same boss.
    var baseBossDamageBonus = window.MBKarsApplyDamageBonus;
    if (typeof baseBossDamageBonus === "function") {
        window.MBKarsApplyDamageBonus = function (rawDamage) {
            var damage = baseBossDamageBonus.apply(this, arguments);
            if (damage > 0 && isGERMain()) addCharge(2);
            if (damage > 0 && isGERMain() && state.markUntil > now()) {
                var ctx = getContext();
                if (!state.markBossType || !ctx || ctx.type === state.markBossType) {
                    damage = Math.max(1, Math.floor(damage * 1.5));
                    state.markUntil = 0;
                    state.markBossType = null;
                    toast("✦ ЗОЛОТАЯ МЕТКА · +50% УРОНА", "#ffe28a");
                }
            }
            return damage;
        };
    }

    function ensureLoopContext() {
        var canvas = document.getElementById("arenaCanvas");
        return canvas && typeof canvas.getContext === "function" ? canvas.getContext("2d") : null;
    }

    function frame(timestamp) {
        var hybridLoopActive = usesHybridFrameLoop &&
            typeof window.MBIsHybridSimulationStep === "function";
        var simulationStep = !hybridLoopActive || window.MBIsHybridSimulationStep();
        if (hybridLoopActive && !simulationStep) return;
        if (!hybridLoopActive) rafId = 0;
        var current = hybridLoopActive ? now() : (Number(timestamp) || now());
        var dt = hybridLoopActive ? 1000 / 60 :
            (lastFrameAt ? Math.max(1, Math.min(50, current - lastFrameAt)) : 16.667);
        lastFrameAt = current;
        updateLifeBurst();
        if (isGERMain() && getCombat().active) ensureRequiemCompanion();
        else if (state.active) clearRequiemCompanion();
        if (state.active && isGERMain() && getCombat().active) {
            updateCompanion(dt);
            var shouldDraw = !hybridLoopActive ||
                typeof window.MBIsLastFixedStep !== "function" || window.MBIsLastFixedStep();
            var c = shouldDraw ? ensureLoopContext() : null;
            var activeContext = getContext();
            if (c && !(window.__mbBossTestMode && window.__mbBossTestMode.playerTeacherPhase === true) &&
                (!activeContext || (activeContext.type !== "antispiral" && activeContext.type !== "arena"))) {
                drawGoldExperience(c);
            }
        }
        if (state.gerUntil > current && isGERMain()) updateHUD();
        if (state.active || isGERMain() || state.lifeBurstUntil > current || state.markUntil > current) {
            if (!hybridLoopActive) rafId = window.requestAnimationFrame(frame);
        } else {
            if (hybridLoopActive && rafId && typeof window.MBStopHybridLoop === "function") {
                window.MBStopHybridLoop(rafId);
            }
            rafId = 0;
            usesHybridFrameLoop = false;
            lastFrameAt = 0;
        }
        updateHUD();
    }

    function startLoop() {
        if (rafId) return;
        lastFrameAt = 0;
        if (typeof window.MBStartHybridLoop === "function") {
            usesHybridFrameLoop = true;
            rafId = window.MBStartHybridLoop(frame);
        } else if (typeof window.requestAnimationFrame === "function") {
            usesHybridFrameLoop = false;
            rafId = window.requestAnimationFrame(frame);
        }
    }

    window.MBUpdateGoldExperience = function () {
        if (isGERMain() && getCombat().active) ensureRequiemCompanion();
        updateLifeBurst();
        startLoop();
        updateHUD();
    };
    window.MBDrawGoldExperience = function (targetContext) {
        if (!state.active || !isGERMain() || !getCombat().active) return false;
        var drawContext = targetContext || ensureLoopContext();
        if (!drawContext) return false;
        drawGoldExperience(drawContext);
        return true;
    };

    if (typeof window.setInterval === "function" && !window.__mbGoldExperienceUiTimer) {
        var lastRelevantUiCard = null;
        window.__mbGoldExperienceUiTimer = window.setInterval(function () {
            var card = currentCard();
            var isRelevantCard = !!(card && (card.name === GE_CARD || card.name === GER_CARD));
            if (!isRelevantCard) {
                if (state.active) clearRequiemCompanion();
                // Hide the HUD once when leaving GE/GER instead of querying and
                // rewriting the same hidden DOM every 160 ms for every other card.
                if (lastRelevantUiCard !== false) updateHUD();
                lastRelevantUiCard = false;
                return;
            }
            lastRelevantUiCard = true;
            updateLifeBurst();
            if (card.name === GER_CARD && getCombat().active) {
                ensureRequiemCompanion();
                startLoop();
            } else if (state.active && card.name !== GER_CARD) {
                clearRequiemCompanion();
            }
            updateSuperButton();
        }, 160);
    }

    document.addEventListener("visibilitychange", function () {
        if (!document.hidden && (state.active || isGERMain() || state.lifeBurstUntil > now())) startLoop();
    });

    window.addEventListener("beforeunload", function () {
        if (rafId && typeof window.cancelAnimationFrame === "function") window.cancelAnimationFrame(rafId);
        rafId = 0;
    });
})();