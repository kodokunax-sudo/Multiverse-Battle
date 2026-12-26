/* Living Stone chase: a full three-lane runner with trains, roof routes and power-ups. */
(function () {
    "use strict";

    var active = false, superMode = false, startedAt = 0, lastAt = 0, elapsed = 0;
    var lane = 1, laneVisual = 1, jumpLeft = 0, slideLeft = 0;
    var obstacles = [], coins = [], particles = [], powerups = [], roofObstacles = [], debris = [];
    var spawnClock = 0, powerupClock = 0, roofSpawnClock = 0, trackOffset = 0, distance = 0, coinCount = 0, score = 0;
    var trainRideLeft = 0, trainRideLane = 1, trainDropLeft = 0, trainRideTotal = 1.95;
    var trainRideTravel = 0, trainCarSpacing = 0.30, trainCarCount = 7, trainRideSpeed = 0.48;
    var trainRideStartZ = 0.93;
    var TRAIN_DEPTH_MIN = -0.42, TRAIN_DEPTH_MAX = 1.15;
    var TRAIN_LIFT_START_Z = 0.28, TRAIN_LIFT_END_Z = 1.12;
    var trainRideLanes = [{lane:1,offset:0}], trainRideVisualLeft = 0;
    var trainTransferHopLeft = 0, trainTransferHopTotal = 0.28;
    var trainBoardingLeft = 0, trainBoardingDuration = 0.38, trainBoardingStartY = 422;
    var trainDropStartY = 422, trainDropTotal = 0.42;
    var trainRideObstacle = null;
    var jumpTotal = 0.78, jumpBaseHeight = 78, jumpHeightCurrent = 0, slideTotal = 0.72, slidePose = 0;
    var magnetLeft = 0, superJumpLeft = 0, jetpackLeft = 0, hoverboardCharges = 0, hoverboardLeft = 0, boardGuardLeft = 0;
    var starAid = false, starGuard = false, nextGuard = 0, nextStrike = 0;
    var hitGraceLeft = 0, carImpactFlash = 0;
    var carDiveLeft = 0, carDiveCooldown = 0, carDiveDuration = 0.46, carDiveOffset = 0;
    var chaseLives = 3, chaseFailed = false, chaseFailTimer = 0, combo = 0;
    var starFlash = 0, damageFlash = 0, callback = null, music = null;
    var musicKeepAlive = false;
    var retryBound = false, reduced = false, lastHud = -1;
    var pointerStart = null, oldTouchAction = "";
    var introElapsed = 0, introDuration = 0, introFinished = false;
    var DURATION = 116000;
    var LANE_COUNT = 3;

    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
    function clock() { return typeof performance !== "undefined" ? performance.now() : Date.now(); }
    function debt() {
        try {
            var hasSlot = typeof slotData !== "undefined" && slotData;
            var hasExplicitMercy = hasSlot &&
                Object.prototype.hasOwnProperty.call(slotData, "waystarOwesDebt");
            var savedValue = hasSlot ? slotData.waystarOwesDebt : false;
            // Explicit false means she was killed. Do not let the generic
            // encounter-completed marker turn that into a rescue.
            if (hasExplicitMercy) {
                return savedValue === true || savedValue === 1 || savedValue === "true";
            }
            if (window.waystarOwesDebt === true) return true;
            // Compatibility for pre-mercy saves; game.js migrates these.
            var legacyValue = hasSlot ? slotData.waystarDefeatedThisRun : false;
            return window.waystarDefeatedThisRun === true ||
                legacyValue === true || legacyValue === 1 || legacyValue === "true";
        } catch (e) { return false; }
    }

    function musicAllowed() {
        // The Waystar rescue theme is part of this story sequence. It plays even
        // when ordinary background music defaults to muted; the music toggle can still mute it.
        return window.__mbChaseMusicMuted !== true;
    }
    function message(txt, color) {
        if (typeof spawnLivingStoneText === "function") spawnLivingStoneText(200, 300, txt, color, 100);
    }
    function removeMusicRetry() {
        if (!retryBound) return;
        window.removeEventListener("pointerdown", retryMusic, true);
        window.removeEventListener("keydown", retryMusic, true);
        window.removeEventListener("touchstart", retryMusic, true);
        retryBound = false;
    }
    function retryMusic() {
        if ((!active && !musicKeepAlive) || !music || !musicAllowed()) return;
        try {
            var p = music.play();
            if (p && p.then) p.then(removeMusicRetry).catch(function () {});
            else removeMusicRetry();
        } catch (e) {}
    }
    function stopMusic(preserveSession) {
        removeMusicRetry();
        musicKeepAlive = preserveSession === true;
        window.__mbLivingStoneChaseMusicPersistent = preserveSession === true;
        if (!music) return;
        try { music.pause(); music.currentTime = 0; music.removeAttribute("src"); music.load(); } catch (e) {}
        music = null;
    }
    function startMusic() {
        var preserveSession = window.__mbLivingStoneChaseMusicPersistent === true;
        stopMusic(preserveSession);
        // Super Prime owns one dedicated OST for the entire boss encounter.
        // Never start the Waystar rescue track while the Prime soundtrack lock is active.
        if (superMode || window.__mbExclusiveBossMusicOwner === "living_stone_super" || !musicAllowed()) return;
        var trackPath = starAid ? "music/помощь звезды.mp3" :
            (superMode ? "music/Trap.mp3" : null);
        if (!trackPath) return;
        try {
            if (typeof stopAllMusic === "function") stopAllMusic();
            music = new Audio(trackPath);
            music.preload = "auto";
            music.loop = true;
            music.volume = 0.78;
            music.playsInline = true;
            music.onerror = function () {
                console.error("[LS CHASE] Не удалось загрузить " + trackPath);
            };
            var p = music.play();
            if (p && p.catch) {
                p.catch(function () {
                    if ((!active && !musicKeepAlive) || retryBound) return;
                    retryBound = true;
                    window.addEventListener("pointerdown", retryMusic, true);
                    window.addEventListener("keydown", retryMusic, true);
                    window.addEventListener("touchstart", retryMusic, { capture: true, passive: true });
                });
            }
        } catch (e) {
            console.error("[LS CHASE] Ошибка запуска музыки:", e);
            music = null;
        }
    }

    function laneX(value, depth) {
        return 200 + (value - 1) * (8 + depth * 127);
    }
    function depthY(depth) {
        return 190 + Math.pow(clamp(depth, 0, 1.08), 1.68) * 260;
    }
    function trainRoofPlaneY(z) {
        var depth = clamp(Number(z) || 0, TRAIN_DEPTH_MIN, TRAIN_DEPTH_MAX);
        var trainScale = depth < 0 ? Math.max(0.075, 0.18 + depth * 0.26) : 0.18 + depth * 1.36;
        var baseY = depth < 0 ? 190 + depth * 42 : 190 + Math.pow(depth, 1.68) * 260;
        return baseY - 76 * trainScale;
    }
    function trainRouteOffset(laneIndex) {
        for(var routeIndex=0;routeIndex<trainRideLanes.length;routeIndex++){
            if(trainRideLanes[routeIndex].lane===laneIndex) return Number(trainRideLanes[routeIndex].offset)||0;
        }
        return 0;
    }
    function trainRiderY() {
        return trainRoofPlaneY(trainRideStartZ + trainRouteOffset(trainRideLane)) - 17;
    }
    function trainRoofObstacleY(z,laneIndex) {
        return trainRoofPlaneY(clamp(Number(z)+trainRouteOffset(laneIndex),0,1.08));
    }
    function resetArrays() {
        obstacles.length = 0;
        coins.length = 0;
        particles.length = 0;
        powerups.length = 0;
        roofObstacles.length = 0;
        debris.length = 0;
        trainRideObstacle = null;
        trainRideTravel = 0;
        trainRideSpeed = 0.48;
        trainRideStartZ = 0.93;
        trainRideLanes = [{lane:1,offset:0}];
        trainRideVisualLeft = 0;
        trainTransferHopLeft = 0;
        trainBoardingLeft = 0;
        trainBoardingStartY = 422;
        trainDropLeft = 0;
        trainDropStartY = 422;
        trainDropTotal = 0.42;
        roofSpawnClock = 0;
    }

    function bindControls() {
        window.addEventListener("keydown", onKeyDown, true);
        if (canvas && canvas.addEventListener) {
            oldTouchAction = canvas.style.touchAction || "";
            canvas.style.touchAction = "none";
            canvas.addEventListener("pointerdown", onPointerDown, { passive: false });
            canvas.addEventListener("pointerup", onPointerUp, { passive: false });
            canvas.addEventListener("pointercancel", onPointerCancel, { passive: false });
        }
    }
    function unbindControls() {
        window.removeEventListener("keydown", onKeyDown, true);
        if (canvas && canvas.removeEventListener) {
            canvas.removeEventListener("pointerdown", onPointerDown);
            canvas.removeEventListener("pointerup", onPointerUp);
            canvas.removeEventListener("pointercancel", onPointerCancel);
            canvas.style.touchAction = oldTouchAction;
        }
        pointerStart = null;
    }
    function onKeyDown(ev) {
        if (!active || !introFinished || !ev) return;
        var key = String(ev.key || "").toLowerCase();
        if (key === "arrowleft" || key === "a") {
            ev.preventDefault(); moveLane(-1);
        } else if (key === "arrowright" || key === "d") {
            ev.preventDefault(); moveLane(1);
        } else if (key === "arrowup" || key === "w" || key === " " || key === "spacebar") {
            ev.preventDefault(); if (!ev.repeat) jump();
        } else if (key === "arrowdown" || key === "s") {
            ev.preventDefault(); if (!ev.repeat) slide();
        }
    }
    function isChaseModerator() {
        try {
            return superMode && typeof window.MBIsModeratorModeActive === "function" &&
                window.MBIsModeratorModeActive() === true;
        } catch (e) { return false; }
    }
    function skipForModerator() {
        if (!active || !superMode || !isChaseModerator()) return false;
        message("МОДЕРАТОР ПРОПУСТИЛ ПОГОНЮ", "#aeeaff");
        // finish(true) runs the exact same callback as a completed chase,
        // so Prime restores its phase-two HP and starts the ally normally.
        finish(true);
        return true;
    }
    function onPointerDown(ev) {
        if (!active || !ev) return;
        // The moderator button works with mouse, pen and touch, including during the intro.
        if (isChaseModerator() && canvas && typeof canvas.getBoundingClientRect === "function") {
            var rect = canvas.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
                var px = (ev.clientX - rect.left) * 400 / rect.width;
                var py = (ev.clientY - rect.top) * 500 / rect.height;
                if (px >= 300 && px <= 396 && py >= 57 && py <= 89) {
                    if (ev.cancelable) ev.preventDefault();
                    if (ev.stopPropagation) ev.stopPropagation();
                    if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
                    skipForModerator();
                    return;
                }
            }
        }
        if (!introFinished) return;
        if (ev.pointerType === "touch" || ev.pointerType === "pen") {
            pointerStart = { x: ev.clientX, y: ev.clientY, id: ev.pointerId };
            if (ev.cancelable) ev.preventDefault();
        }
    }
    function onPointerUp(ev) {
        if (!active || !introFinished || !pointerStart || !ev || ev.pointerId !== pointerStart.id) return;
        var dx = ev.clientX - pointerStart.x, dy = ev.clientY - pointerStart.y;
        pointerStart = null;
        if (ev.cancelable) ev.preventDefault();
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
        if (Math.abs(dx) > Math.abs(dy)) moveLane(dx < 0 ? -1 : 1);
        else if (dy < 0) jump();
        else slide();
    }
    function onPointerCancel() { pointerStart = null; }

    function leaveTrainRide(dropDuration) {
        if (trainRideObstacle) {
            trainRideObstacle.mounted = false;
            trainRideObstacle.z = 1.14;
            trainRideObstacle = null;
        }
        trainDropStartY = livingStonePlayer && isFinite(Number(livingStonePlayer.y))
            ? Number(livingStonePlayer.y) : trainRiderY();
        trainRideLeft = 0;
        trainBoardingLeft = 0;
        trainDropTotal = Math.max(0.18, Number(dropDuration) || 0.42);
        trainDropLeft = trainDropTotal;

        // The player's landing and the train's departure are separate timelines.
        // Keep every carriage visible until the rear edge of the last wagon clears the scene.
        var lastCarClearZ = TRAIN_DEPTH_MAX + (trainCarCount - 1) * trainCarSpacing + trainCarSpacing * 0.5;
        var remainingDistance = 0;
        for (var routeIndex = 0; routeIndex < trainRideLanes.length; routeIndex++) {
            var routeFrontZ = trainRideStartZ + trainRideTravel + (Number(trainRideLanes[routeIndex].offset) || 0);
            remainingDistance = Math.max(remainingDistance, lastCarClearZ - routeFrontZ);
        }
        trainRideVisualLeft = Math.max(0, remainingDistance) / Math.max(0.15, trainRideSpeed);

        if (trainRideVisualLeft <= 0) {
            trainRideTravel = 0;
            trainRideStartZ = 0.93;
            trainRideLanes = [{ lane: trainRideLane, offset: 0 }];
        }
        trainTransferHopLeft = 0;
        roofObstacles.length = 0;
        roofSpawnClock = 0;
    }
    function moveLane(dir){
        var next=clamp(lane+dir,0,LANE_COUNT-1);if(next===lane)return;
        if(trainRideLeft>0||trainBoardingLeft>0){
            var adjacent=trainRideLanes.some(function(route){return route.lane===next;});
            lane=next;
            if(adjacent){
                trainRideLane=next;trainTransferHopLeft=trainTransferHopTotal;
                if(typeof playArenaSound==="function")playArenaSound(230,"triangle",.055,.026);
            }else{
                leaveTrainRide(.46);
                if(typeof playArenaSound==="function")playArenaSound(180,"triangle",.08,.04);
            }
            return;
        }
        lane=next;
    }
    function jump() {
        if (jetpackLeft > 0) return;
        if (jumpLeft <= 0 && slideLeft <= 0) {
            jumpTotal = superJumpLeft > 0 ? 1.16 : 0.78;
            jumpBaseHeight = superJumpLeft > 0 ? 132 : 78;
            jumpLeft = jumpTotal;
            if (typeof playArenaSound === "function") playArenaSound(420, "triangle", 0.06, 0.03);
        }
    }
    function slide() {
        // DOWN becomes a spacecraft dive during the Waystar rescue section.
        if (starAid && introFinished) {
            if (jetpackLeft > 0 || carDiveCooldown > 0 || carDiveLeft > 0) return;
            carDiveLeft = carDiveDuration;
            carDiveCooldown = 0.82;
            carImpactFlash = Math.max(carImpactFlash, 6);
            if (typeof playArenaSound === "function") playArenaSound(125, "sawtooth", 0.13, 0.055);
            message("РЫВОК ВНИЗ!", "#aeeaff");
            return;
        }
        if (jetpackLeft > 0 || slideLeft > 0 || jumpLeft > 0.08) return;
        slideLeft = slideTotal;
        if (typeof playArenaSound === "function") playArenaSound(160, "triangle", 0.06, 0.035);
    }
    function addPowerup(whichLane, type, z) {
        powerups.push({ lane: whichLane, type: type, z: z || 0, spin: Math.random() * 6, collected: false });
    }
    function collectPowerup(item) {
        item.collected = true;
        if (item.type === "magnet") {
            magnetLeft = Math.max(magnetLeft, 12);
            message("МАГНИТ · 12 СЕК: ТЯНЕТ МОНЕТЫ СО ВСЕХ ПОЛОС, ОЧКИ ЗА МОНЕТЫ x3", "#ffe58a");
        } else if (item.type === "boots") {
            superJumpLeft = Math.max(superJumpLeft, 14);
            message("БОТИНКИ · 14 СЕК: ПРЫЖОК ВЫШЕ НА 70% И ДЛИТСЯ ДОЛЬШЕ", "#9dffce");
        } else if (item.type === "jetpack") {
            jetpackLeft = Math.max(jetpackLeft, 8);
            message("РАНЕЦ · 8 СЕК: ЛЕТИШЬ НАД ПРЕПЯТСТВИЯМИ И СОБИРАЕШЬ МОНЕТЫ ВЕЗДЕ", "#bcefff");
        } else if (item.type === "board") {
            hoverboardCharges = Math.min(3, hoverboardCharges + 2);
            message("ЩИТ · +2 ЗАРЯДА: КАЖДЫЙ ЗАРЯД ПОГЛОЩАЕТ ОДНО СТОЛКНОВЕНИЕ", "#d7b7ff");
        }
        if (typeof playArenaSound === "function") playArenaSound(1160, "sine", 0.15, 0.07);
        if (typeof spawnLivingStoneParticles === "function")
            spawnLivingStoneParticles(livingStonePlayer.x, livingStonePlayer.y, 16, "#ffe58a", 4);
    }

    function addObstacle(whichLane, type, z) {
        // "sign" was only a duplicate skin of the same low beam. Keep one canonical slide obstacle.
        if (type === "sign") type = "beam";
        obstacles.push({
            lane: whichLane, type: type, z: z || 0,
            resolved: false, hit: false, phase: Math.random() * Math.PI * 2
        });
    }
    function hasLiveTrainInLane(whichLane) {
        return obstacles.some(function (ob) {
            if (ob.type !== "train" || ob.mounted || ob.lane !== whichLane) return false;
            var rearClearZ = ob.z - (trainCarCount - 1) * trainCarSpacing - trainCarSpacing * 0.5;
            return rearClearZ <= TRAIN_DEPTH_MAX;
        });
    }
    function spawnPattern() {
        if (trainRideLeft > 0 || trainBoardingLeft > 0) return;
        var spawnLanes = [0, 1, 2].filter(function (v) {
            return !(trainRideLeft > 0 && v === trainRideLane);
        });
        if (!spawnLanes.length) return;
        var firstLane = spawnLanes[Math.floor(Math.random() * spawnLanes.length)];
        var types = ["train", "barrier", "beam", "crate", "gap"];
        var pick = types[Math.floor(Math.random() * types.length)];
        if (pick === "train" && hasLiveTrainInLane(firstLane)) pick = "barrier";
        addObstacle(firstLane, pick, 0);

        // Multi-lane patterns leave at least one readable escape route.
        if (Math.random() < 0.38 && spawnLanes.length > 1) {
            var otherSpawnLanes = spawnLanes.filter(function (v) { return v !== firstLane; });
            var secondLane = otherSpawnLanes[Math.floor(Math.random() * otherSpawnLanes.length)];
            var secondTypes = ["train", "crate", "barrier", "beam"];
            var secondType = secondTypes[Math.floor(Math.random() * secondTypes.length)];
            if (secondType === "train" && hasLiveTrainInLane(secondLane)) secondType = "crate";
            addObstacle(secondLane, secondType, 0.045);
        }
        // Coins form straight lines and gentle lane-changing arcs.
        var openLanes = spawnLanes.filter(function (v) {
            return !obstacles.some(function (o) { return o.z < 0.12 && o.lane === v; });
        });
        if (openLanes.length && Math.random() < 0.9) {
            var coinLane = openLanes[Math.floor(Math.random() * openLanes.length)];
            for (var i = 0; i < 6; i++) {
                var coinLineLane = coinLane;
                if (i >= 3 && Math.random() < 0.25) coinLineLane = clamp(coinLane + (Math.random() < 0.5 ? -1 : 1), 0, 2);
                coins.push({ lane: coinLineLane, z: -0.2 - i * 0.105, spin: Math.random() * 6, collected: false, height: i % 3 === 1 ? 34 : 0 });
            }
        }
    }
    function damageRunner(x, y) {
        if (!active || chaseFailed || boardGuardLeft > 0 || hitGraceLeft > 0) return;
        damageFlash = 24;

        if (hoverboardCharges > 0) {
            hoverboardCharges--;
            hoverboardLeft = 0.75;
            boardGuardLeft = 0.9;
            hitGraceLeft = 0.78;
            if (typeof spawnLivingStoneParticles === "function")
                spawnLivingStoneParticles(x, y, 30, "#9deaff", 6);
            message("ДОСКА РАЗБИЛАСЬ! ТЫ УЦЕЛЕЛ!", "#bcefff");
            if (typeof playArenaSound === "function") playArenaSound(260, "sawtooth", 0.18, 0.08);
            return;
        }

        // Waystar's guard fully absorbs the hit. It must not consume one of the player's lives.
        if (starAid && starGuard) {
            starGuard = false;
            nextGuard = elapsed + 6800;
            hitGraceLeft = 0.86;
            starFlash = 34;
            if (typeof spawnLivingStoneParticles === "function")
                spawnLivingStoneParticles(livingStonePlayer.x, livingStonePlayer.y, 24, "#9deaff", 5);
            message("ПУТЕВОДНАЯ ЗВЕЗДА ОТРАЗИЛА УДАР! ЖИЗНИ СОХРАНЕНЫ", "#aeeaff");
            if (typeof playArenaSound === "function") playArenaSound(980, "sine", 0.18, 0.11);
            return;
        }

        chaseLives = Math.max(0, chaseLives - 1);
        hitGraceLeft = 0.86;
        if (typeof spawnLivingStoneParticles === "function")
            spawnLivingStoneParticles(x, y, 12, "#ff734f", 4);
        message("СТОЛКНОВЕНИЕ! ОСТАЛОСЬ ЖИЗНЕЙ: " + chaseLives, "#ff967d");
        if (typeof playArenaSound === "function") playArenaSound(110, "sawtooth", 0.22, 0.1);
        combo = 0;
        if (chaseLives <= 0) {
            chaseFailed = true;
            chaseFailTimer = 0.72;
            message("ТРЕТЬЕ ПОПАДАНИЕ! ПОГОНЯ ПРОВАЛЕНА!", "#ff514b");
        }
    }

    function failChase() {
        if (!active) return;
        finish(false);
    }
    function update(now) {
        if (!active) return;
        if (!livingStoneActive) {
            console.warn("[LS CHASE] stopped because Living Stone encounter is no longer active");
            stop(); return;
        }
        if (livingStoneState !== "chase") {
            console.warn("[LS CHASE] stopped because encounter state changed:", livingStoneState, "Star aid:", starAid);
            stop(); return;
        }
        now = Number(now) || clock();
        var dt = clamp((now - lastAt) / 1000, 0.001, 0.05);
        lastAt = now;
        if (!introFinished) {
            introElapsed = Math.min(introDuration, introElapsed + dt * 1000);
            livingStonePlayer.x = 200;
            livingStonePlayer.y = 422;
            livingStoneBoss.x = 200 + Math.sin(introElapsed / 210) * (starAid ? 7 : 12);
            livingStoneBoss.y = 145 - easeOut(introElapsed / 1550) * 35 + Math.sin(introElapsed / 90) * 2;
            livingStoneBoss.rotation += dt * 1.2;
            livingStoneBoss.size = 42 + Math.min(2, introElapsed / 1200);
            if (introElapsed >= introDuration) {
                introFinished = true;
                startedAt = now;
                lastAt = now;
                elapsed = 0;
                livingStonePlayer.x = laneX(1, 0.92);
                livingStonePlayer.y = 422;
                livingStoneBoss.x = 200;
                livingStoneBoss.y = 108;
                livingStoneBoss.vx = starAid ? -1.25 : 1.15;
                message(starAid ? "ПУТЕВОДНАЯ ЗВЕЗДА: ДЕРЖИСЬ КРЕПЧЕ!" : "КАМЕНЬ: ПОКА-А-А!", starAid ? "#bcefff" : "#ff9a72");
            }
            return;
        }
        elapsed = clamp(now - startedAt, 0, DURATION);
        if (chaseFailed) {
            chaseFailTimer -= dt;
            if (chaseFailTimer <= 0) failChase();
            return;
        }
        var difficulty = elapsed / DURATION;
        var speed = starAid ? 0.31 + difficulty * 0.12 : 0.38 + difficulty * 0.16;
        trainRideSpeed = speed * 1.18;
        if (hitGraceLeft > 0) hitGraceLeft = Math.max(0, hitGraceLeft - dt);
        if (carImpactFlash > 0) carImpactFlash = Math.max(0, carImpactFlash - dt * 60);
        if (carDiveCooldown > 0) carDiveCooldown = Math.max(0, carDiveCooldown - dt);
        if (carDiveLeft > 0) {
            carDiveLeft = Math.max(0, carDiveLeft - dt);
            var diveProgress = 1 - carDiveLeft / carDiveDuration;
            carDiveOffset = Math.sin(diveProgress * Math.PI) * 42;
        } else carDiveOffset = 0;
        updateDebris(dt);
        if (starAid && !starGuard && elapsed >= nextGuard) {
            starGuard = true;
            nextGuard = elapsed + 8000;
            message("ПУТЕВОДНАЯ ЗВЕЗДА СНОВА ГОТОВА ТЕБЯ ЗАЩИТИТЬ", "#aeeaff");
        }
        distance += speed * dt;
        score += speed * dt * 120;
        trackOffset = (trackOffset + dt * (0.55 + difficulty * 0.38)) % 1;

        if (magnetLeft > 0) magnetLeft = Math.max(0, magnetLeft - dt);
        if (superJumpLeft > 0) superJumpLeft = Math.max(0, superJumpLeft - dt);
        if (jetpackLeft > 0) jetpackLeft = Math.max(0, jetpackLeft - dt);
        if (hoverboardLeft > 0) hoverboardLeft = Math.max(0, hoverboardLeft - dt);
        if (boardGuardLeft > 0) boardGuardLeft = Math.max(0, boardGuardLeft - dt);
        if (trainBoardingLeft > 0) {
            trainBoardingLeft = Math.max(0, trainBoardingLeft - dt);
        } else if (trainRideLeft > 0) {
            var trainAdvance = trainRideSpeed * dt;
            trainRideTravel += trainAdvance;
            trainRideLeft = Math.max(0, trainRideLeft - trainAdvance);
            if (trainRideLeft <= 0) leaveTrainRide(0.52);
        } else if (trainRideVisualLeft > 0) {
            // Continue moving the train after the runner dismounts. The wagons do not
            // vanish just because the player's short landing animation has finished.
            trainRideVisualLeft = Math.max(0, trainRideVisualLeft - dt);
            trainRideTravel += trainRideSpeed * dt;
            if (trainRideVisualLeft <= 0) {
                trainRideTravel = 0;
                trainRideStartZ = 0.93;
                trainRideLanes = [{ lane: trainRideLane, offset: 0 }];
            }
        }
        if (trainDropLeft > 0) {
            trainDropLeft = Math.max(0, trainDropLeft - dt);
        }
        if(trainTransferHopLeft>0)trainTransferHopLeft=Math.max(0,trainTransferHopLeft-dt);
        laneVisual += (lane - laneVisual) * Math.min(1, dt * 13);
        if (jumpLeft > 0) jumpLeft = Math.max(0, jumpLeft - dt);
        if (slideLeft > 0) slideLeft = Math.max(0, slideLeft - dt);
        var jumpProgress = jumpLeft > 0 ? 1 - jumpLeft / Math.max(0.01, jumpTotal) : 1;
        var jumpHeight = jumpLeft > 0 ? Math.sin(jumpProgress * Math.PI) * jumpBaseHeight : 0;
        var trainTransferHeight = trainTransferHopLeft > 0
            ? Math.sin((1-trainTransferHopLeft/trainTransferHopTotal)*Math.PI)*24 : 0;
        jumpHeightCurrent = jumpHeight;
        slidePose += ((slideLeft > 0 ? 1 : 0) - slidePose) * Math.min(1, dt * 18);
        livingStonePlayer.x = laneX(laneVisual, 0.92);
        if (trainBoardingLeft > 0) {
            var boardProgress = 1 - trainBoardingLeft / trainBoardingDuration;
            boardProgress = boardProgress * boardProgress * (3 - 2 * boardProgress);
            livingStonePlayer.y = trainBoardingStartY + (trainRiderY() - trainBoardingStartY) * boardProgress;
        } else if (jetpackLeft > 0) {
            livingStonePlayer.y = 270 + Math.sin(elapsed * 0.009) * 12;
        } else if (trainRideLeft > 0) {
            livingStonePlayer.y = trainRiderY() - jumpHeight - trainTransferHeight;
        } else if (trainDropLeft > 0) {
            var dropProgress = 1 - trainDropLeft / Math.max(0.18, trainDropTotal);
            dropProgress = dropProgress * dropProgress * (3 - 2 * dropProgress);
            livingStonePlayer.y = trainDropStartY + (422 - trainDropStartY) * dropProgress - jumpHeight;
        } else if (starAid && introFinished) {
            livingStonePlayer.y = 422 - jumpHeight + carDiveOffset - Math.abs(Math.sin(elapsed * 0.023)) * 1.2;
        } else {
            var slideOffset = slideLeft > 0 ? 15 : 0;
            livingStonePlayer.y = 422 - jumpHeight + slideOffset - Math.abs(Math.sin(elapsed * 0.023)) * 2.2;
        }

        if (elapsed >= 1900) {
            spawnClock += dt;
            var spawnInterval = starAid ? 1.34 - difficulty * 0.18 : 1.02 - difficulty * 0.12;
            if (spawnClock >= spawnInterval) {
                spawnClock -= spawnInterval;
                spawnPattern();
            }
            powerupClock += dt;
            if (powerupClock >= 12 && powerups.length < 2) {
                powerupClock = 0;
                var powerLane = Math.floor(Math.random() * 3);
                var powerTypes = ["magnet", "boots", "jetpack", "board"];
                addPowerup(powerLane, powerTypes[Math.floor(Math.random() * powerTypes.length)], -0.06);
            }
        } else {
            spawnClock = 0;
            powerupClock = 0;
        }

        // Start roof traffic only after the character has actually landed on the train.
        if (trainRideLeft > 0 && trainBoardingLeft <= 0) {
            roofSpawnClock += dt;
            var roofSpawnInterval = superMode ? 0.72 : 0.86;
            if (roofSpawnClock >= roofSpawnInterval && roofObstacles.length < 3) {
                roofSpawnClock = 0;
                var roofLane = trainRideLanes[Math.floor(Math.random() * trainRideLanes.length)].lane;
                var roofType = "roofCrate";
                var roofZ = -0.04;
                var roofCoinZ = -0.32;
                if (superMode) {
                    // Prime roof interactions: jump over cargo, duck under beams, or clear roof gaps.
                    var roofTypeRoll = Math.random();
                    roofType = roofTypeRoll < 0.34 ? "roofCrate" :
                        (roofTypeRoll < 0.67 ? "roofBeam" : "roofGap");
                    roofZ = 0.10;
                    roofCoinZ = 0.04;
                } else {
                    var ordinaryRoofTypes = ["roofCrate", "roofBeam", "roofGap"];
                    roofType = ordinaryRoofTypes[Math.floor(Math.random() * ordinaryRoofTypes.length)];
                }
                roofObstacles.push({ lane: roofLane, type: roofType, z: roofZ,
                    resolved: false, spin: Math.random() * 6 });
                if (Math.random() < (superMode ? 0.30 : 0.24)) {
                    roofObstacles.push({ lane: trainRideLanes[Math.floor(Math.random() * trainRideLanes.length)].lane,
                        type: "roofCoin", z: roofCoinZ, resolved: false, spin: Math.random() * 6 });
                }
            }
        } else if (trainRideLeft <= 0) {
            roofSpawnClock = 0;
        }

        var hitLineZ = 0.93;
        for (var i = obstacles.length - 1; i >= 0; i--) {
            var ob = obstacles[i];
            if (ob.mounted) {
                ob.z = hitLineZ;
                continue;
            }
            var previousZ = ob.z;
            ob.z += speed * dt;
            var crossedPlayerLine = previousZ < hitLineZ && ob.z >= hitLineZ;
            var trainBoardWindow = ob.type === "train" && ob.z >= hitLineZ - 0.15 && ob.z <= hitLineZ + 0.035;
            if (!ob.resolved && (crossedPlayerLine || trainBoardWindow)) {
                var sameLane = Math.abs(laneVisual - ob.lane) < 0.42;
                if (ob.type === "train") {
                    var canBoardTrain = sameLane && jetpackLeft <= 0 && trainRideLeft <= 0 &&
                        trainBoardWindow && jumpHeight >= 28;
                    if (canBoardTrain) {
                        trainBoardingStartY = livingStonePlayer.y;
                        trainBoardingLeft = trainBoardingDuration;
                        trainRideTravel = 0;
                        trainRideStartZ = ob.z;
                        trainRideVisualLeft = 0;
                        trainRideLeft = trainRideTotal;
                        trainRideLane = ob.lane;
                        var adjacentTrainLane = ob.lane === 0 ? 1 : (ob.lane === 2 ? 1 : (Math.random() < 0.5 ? 0 : 2));
                        trainRideLanes = [{lane:ob.lane,offset:0},{lane:adjacentTrainLane,offset:0}];
                        lane = ob.lane; laneVisual = ob.lane;
                        jumpLeft = 0; jumpHeightCurrent = 0; jumpTotal = 0.78;
                        trainRideObstacle = ob;
                        ob.mounted = true;
                        ob.resolved = true;
                        ob.z = hitLineZ;
                        score += 800; combo++;
                        message("ЗАПРЫГИВАЙ НА КРЫШУ! +800", "#ffe7a1");
                        if (typeof playArenaSound === "function") playArenaSound(720, "triangle", 0.18, 0.07);
                    } else if (crossedPlayerLine) {
                        if (sameLane && jetpackLeft <= 0 && trainRideLeft <= 0) {
                            ob.hit = true;
                            damageRunner(laneX(ob.lane, 0.96), 416);
                        }
                        ob.resolved = true;
                    }
                } else if (crossedPlayerLine) {
                    if (sameLane && jetpackLeft <= 0 && trainRideLeft <= 0) {
                        var cleared = false;
                        if (starAid && introFinished && ob.type === "beam") {
                            ob.smashed = true;
                            spawnBeamDebris(ob);
                            carImpactFlash = 14;
                            score += 260 + (carDiveLeft > 0 ? 180 : 0); combo++;
                            if (typeof spawnLivingStoneParticles === "function")
                                spawnLivingStoneParticles(laneX(ob.lane, 0.93), depthY(0.93) - 30, 22, "#9deaff", 5);
                            if (typeof playArenaSound === "function") playArenaSound(220, "square", 0.11, 0.055);
                            cleared = true;
                        } else if (ob.type === "barrier" || ob.type === "gap" || ob.type === "crate") {
                            cleared = jumpHeight >= 34;
                        } else if (ob.type === "beam") {
                            cleared = slidePose >= 0.52;
                        }
                        if (!cleared) {
                            ob.hit = true;
                            damageRunner(laneX(ob.lane, 0.96), 416);
                        }
                    }
                    ob.resolved = true;
                }
            }
            var trainTailPassed = ob.type === "train" &&
            ob.z - (trainCarCount - 1) * trainCarSpacing - trainCarSpacing * 0.5 > TRAIN_DEPTH_MAX;
            if (!ob.mounted && (ob.type === "train" ? trainTailPassed : ob.z > 1.13)) {
                obstacles.splice(i, 1);
            }
        }

        for (var ri = roofObstacles.length - 1; ri >= 0; ri--) {
            var roof = roofObstacles[ri];
            var roofPreviousZ = roof.z;
            roof.z += speed * 1.18 * dt;
            var roofCrossedPlayerLine = roofPreviousZ < hitLineZ && roof.z >= hitLineZ;
            if (!roof.resolved && roofCrossedPlayerLine && trainRideLeft > 0 && trainBoardingLeft <= 0) {
                var onRoofLane = Math.abs(laneVisual - roof.lane) < 0.48;
                if (onRoofLane && roof.type === "roofCoin") {
                    coinCount++; score += 100; combo++;
                } else if (onRoofLane) {
                    var roofCleared = jetpackLeft > 0 ||
                        (roof.type === "roofBeam"
                            ? (starAid ? carDiveLeft > 0 : slidePose >= 0.52)
                            : jumpHeight >= 32);
                    if (!roofCleared) {
                        damageRunner(laneX(laneVisual, 0.96), livingStonePlayer.y);
                        roof.hit = true;
                    }
                }
                roof.resolved = true;
            }
            if (roof.z > 1.12 || trainRideLeft <= 0) roofObstacles.splice(ri, 1);
        }

        for (var pi = powerups.length - 1; pi >= 0; pi--) {
            var pickup = powerups[pi];
            pickup.z += speed * dt;
            pickup.spin += dt * 6;
            if (!pickup.collected && pickup.z >= 0.82 && pickup.z <= 1.02 &&
                (Math.abs(laneVisual - pickup.lane) < 0.48 || (jetpackLeft > 0 && Math.abs(laneVisual - pickup.lane) <= 2.1))) {
                collectPowerup(pickup);
            }
            if (pickup.z > 1.13 || pickup.collected) powerups.splice(pi, 1);
        }

        for (var ci = coins.length - 1; ci >= 0; ci--) {
            var coin = coins[ci];
            coin.z += speed * dt;
            coin.spin += dt * 8;
            var sameCoinLane = Math.abs(laneVisual - coin.lane) < 0.48;
            var magnetReach = magnetLeft > 0 || jetpackLeft > 0;
            var withinPickup = coin.z >= 0.82 && coin.z <= 1.04;
            if (!coin.collected && withinPickup && (sameCoinLane || (magnetReach && Math.abs(laneVisual - coin.lane) <= 2.1))) {
                coin.collected = true;
                var earned = 1;
                coinCount += earned;
                score += 100 * (magnetLeft > 0 ? 3 : 1);
                combo++;
                if (typeof playArenaSound === "function") playArenaSound(1250, "sine", 0.07, 0.045);
                if (typeof spawnLivingStoneParticles === "function")
                    spawnLivingStoneParticles(livingStonePlayer.x, livingStonePlayer.y - 20, 5, "#ffdc76", 2);
            }
            if (coin.z > 1.13 || coin.collected) coins.splice(ci, 1);
        }

        // The Living Stone stays on the same route and visibly gains on the runner.
        var fleeProgress = clamp(elapsed / 1550, 0, 1);
        fleeProgress = fleeProgress * fleeProgress * (3 - 2 * fleeProgress);
        livingStoneBoss.x = 200 + Math.sin(elapsed * 0.0017) * 18;
        livingStoneBoss.y = 151 - fleeProgress * 32 + Math.sin(elapsed * 0.0031) * 5;
        livingStoneBoss.size = 43 + Math.sin(elapsed * 0.009) * 1.4;
        livingStoneBoss.rotation += dt * (0.28 + difficulty * 0.35);
        if (superMode) window.__mbLS2PhaseFrames = elapsed / (1000 / 60);
        if (starAid && elapsed >= nextStrike) {
            nextStrike += 7600;
            starFlash = 28;
            if (typeof spawnLivingStoneParticles === "function") {
                spawnLivingStoneParticles(livingStoneBoss.x, livingStoneBoss.y + 15, 15, "#9deaff", 4);
            }
            if (typeof playArenaSound === "function") playArenaSound(1080, "sine", 0.18, 0.08);
        }
        if (starFlash > 0) starFlash = Math.max(0, starFlash - dt * 60);
        if (damageFlash > 0) damageFlash = Math.max(0, damageFlash - dt * 60);

        var remain = Math.max(0, Math.ceil((DURATION - elapsed) / 1000));
        if (remain !== lastHud) {
            lastHud = remain;
            var timer = document.getElementById("arenaTimer");
            if (timer) timer.textContent = "00:" + String(remain).padStart(2, "0");
        }
        if (elapsed >= DURATION) finish();
    }

    function polygon(c, pts, fill, stroke, width) {
        c.beginPath();
        c.moveTo(pts[0][0], pts[0][1]);
        for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
        c.closePath();
        if (fill) { c.fillStyle = fill; c.fill(); }
        if (stroke) { c.strokeStyle = stroke; c.lineWidth = width || 1; c.stroke(); }
    }
    function drawTunnel(c, now) {
        c.fillStyle = "#07051b"; c.fillRect(0,0,400,500);
        var sky=c.createLinearGradient(0,0,0,218);
        sky.addColorStop(0,"#02030d"); sky.addColorStop(.32,"#10104a");
        sky.addColorStop(.68,"#352078"); sky.addColorStop(.9,"#a21b91"); sky.addColorStop(1,"#ff3c9d");
        c.fillStyle=sky; c.fillRect(0,0,400,218);
        for(var star=0;star<76;star++){
            var sx=(star*97+19)%400, sy=(star*43+Math.floor(star/4)*11)%174;
            var tw=.35+((star*13+Math.floor(now/460))%7)*.08;
            c.fillStyle="rgba(170,220,255,"+tw+")"; c.fillRect(sx,sy,star%9===0?2:1,star%9===0?2:1);
        }
        // Large red-orange striped sunset.
        c.save(); c.beginPath(); c.arc(200,116,59,0,Math.PI*2); c.clip();
        var sun=c.createLinearGradient(0,54,0,180);
        sun.addColorStop(0,"#ff2528"); sun.addColorStop(.44,"#ff3c30");
        sun.addColorStop(.78,"#ff8b35"); sun.addColorStop(1,"#ffe35a");
        c.fillStyle=sun; c.fillRect(130,54,140,126);
        c.fillStyle="rgba(20,8,39,.88)";
        var stripeY=77;
        for(var band=0;band<12;band++){
            var bandHeight=band<4?2:(band<8?3:4);
            c.fillRect(128,stripeY,144,bandHeight); stripeY+=bandHeight+(band<5?7:5);
        }
        c.restore();
        c.strokeStyle="rgba(255,88,78,.72)"; c.lineWidth=1;
        c.beginPath(); c.arc(200,116,59,0,Math.PI*2); c.stroke();
        var glow=c.createLinearGradient(0,174,0,207);
        glow.addColorStop(0,"rgba(255,41,165,0)"); glow.addColorStop(.45,"rgba(255,42,174,.88)");
        glow.addColorStop(1,"rgba(40,229,255,.12)");
        c.fillStyle=glow; c.fillRect(0,174,400,33);
        c.fillStyle="#ff45be"; c.fillRect(0,187,400,2);
        c.fillStyle="rgba(80,249,255,.55)"; c.fillRect(0,191,400,1);
        var floor=c.createLinearGradient(0,190,0,500);
        floor.addColorStop(0,"#160c3c"); floor.addColorStop(.42,"#09082b"); floor.addColorStop(1,"#020716");
        c.fillStyle=floor; c.fillRect(0,190,400,310);
        c.save(); c.strokeStyle="#25f6e8"; c.lineWidth=1.15;
        c.shadowColor="#12eaff"; c.shadowBlur=reduced?0:7;
        for(var vertical=-6;vertical<=6;vertical++){
            c.beginPath(); c.moveTo(200,190); c.lineTo(200+vertical*64,500); c.stroke();
        }
        c.shadowBlur=0;
        for(var row=0;row<13;row++){
            var z=(row/13+trackOffset*.34)%1, lineY=190+Math.pow(z,1.58)*310;
            c.globalAlpha=.34+z*.66; c.lineWidth=.7+z*1.25;
            c.beginPath(); c.moveTo(0,lineY); c.lineTo(400,lineY); c.stroke();
        }
        c.globalAlpha=1; c.restore();
        c.save(); c.globalAlpha=.32; c.strokeStyle="#ff4bcb"; c.lineWidth=1;
        for(var scan=0;scan<5;scan++){
            var scanY=208+((scan*61+trackOffset*90)%285);
            c.beginPath(); c.moveTo(200-(scanY-190)*.58,scanY); c.lineTo(200+(scanY-190)*.58,scanY); c.stroke();
        }
        c.restore();
    }

    function drawCoin(c, item) {
        var z = clamp(item.z, 0, 1.05), x = laneX(item.lane, z), y = depthY(z) - (10 + z * 13);
        var r = 3 + z * 9;
        c.save();
        c.translate(x, y); c.rotate(item.spin);
        c.globalAlpha = 0.55 + z * 0.45;
        c.shadowColor = "#ffd66b"; c.shadowBlur = reduced ? 0 : 10;
        c.fillStyle = "#ffc94d"; c.strokeStyle = "#fff0a8"; c.lineWidth = 1 + z;
        c.beginPath(); c.ellipse(0, 0, r * 0.72, r, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        c.shadowBlur = 0; c.fillStyle = "#fff4c4"; c.font = "bold " + Math.max(5, r) + "px sans-serif";
        c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("✦", 0, 0.5);
        c.restore();
    }
    function trainRoundRectPath(c,x,y,w,h,r) {
        var radius=Math.min(Math.abs(Number(r)||0),Math.abs(w)*.5,Math.abs(h)*.5);
        c.beginPath();
        c.moveTo(x+radius,y);c.lineTo(x+w-radius,y);
        c.quadraticCurveTo(x+w,y,x+w,y+radius);
        c.lineTo(x+w,y+h-radius);c.quadraticCurveTo(x+w,y+h,x+w-radius,y+h);
        c.lineTo(x+radius,y+h);c.quadraticCurveTo(x,y+h,x,y+h-radius);
        c.lineTo(x,y+radius);c.quadraticCurveTo(x,y,x+radius,y);c.closePath();
    }
    function trainCarProjection(lane, z) {
        return primeTrainProjection(lane, z);
    }
    function trainPoly(c,p,fill,stroke,width){
        c.beginPath();for(var i=0;i<p.length;i++){if(i===0)c.moveTo(p[i][0],p[i][1]);else c.lineTo(p[i][0],p[i][1]);}
        c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width||1;c.stroke();}
    }
    function drawTrainCarSegment(c,lane,z,kind){
        var h=trainCarSpacing*.5,far=trainCarProjection(lane,z-h),near=trainCarProjection(lane,z+h);
        var accent=lane===0?"#d66b50":(lane===2?"#d1a64d":"#459bab");
        var sideA=c.createLinearGradient(far.x-far.body,far.top,near.x-near.body,near.bottom);
        sideA.addColorStop(0,"#86979d");sideA.addColorStop(.55,"#536b75");sideA.addColorStop(1,"#243943");
        var sideB=c.createLinearGradient(far.x+far.body,far.top,near.x+near.body,near.bottom);
        sideB.addColorStop(0,"#657a83");sideB.addColorStop(.6,"#344b56");sideB.addColorStop(1,"#172832");
        c.save();
        trainPoly(c,[[far.x-far.body,far.bottom],[near.x-near.body,near.bottom],[near.x-near.roof*.82,near.top+7*near.scale],[far.x-far.roof*.82,far.top+7*far.scale]],sideA,"#aab8bd",near.scale);
        trainPoly(c,[[far.x+far.body,far.bottom],[near.x+near.body,near.bottom],[near.x+near.roof*.82,near.top+7*near.scale],[far.x+far.roof*.82,far.top+7*far.scale]],sideB,"#83979f",near.scale);
        var roof=c.createLinearGradient(far.x,far.top,near.x,near.top);
        roof.addColorStop(0,"#e0e8eb");roof.addColorStop(.45,"#a0b0b6");roof.addColorStop(1,"#536b75");
        trainPoly(c,[[far.x-far.roof,far.top+5*far.scale],[near.x-near.roof,near.top+5*near.scale],[near.x,near.top-2*near.scale],[near.x+near.roof,near.top+5*near.scale],[far.x+far.roof,far.top+5*far.scale],[far.x,far.top-2*far.scale]],roof,"#eef3f4",near.scale);
        c.strokeStyle="rgba(255,255,255,.55)";c.lineWidth=near.scale;c.beginPath();c.moveTo(far.x,far.top);c.lineTo(near.x,near.top);c.stroke();
        c.strokeStyle=accent;c.lineWidth=3*near.scale;c.beginPath();
        c.moveTo(far.x-far.body*.96,far.bottom-27*far.scale);c.lineTo(near.x-near.body*.96,near.bottom-27*near.scale);
        c.moveTo(far.x+far.body*.96,far.bottom-27*far.scale);c.lineTo(near.x+near.body*.96,near.bottom-27*near.scale);c.stroke();
        for(var w=0;w<3;w++){
            var p=trainCarProjection(lane,z-h+trainCarSpacing*(.2+w*.28)),top=p.top+15*p.scale,bottom=p.bottom-24*p.scale;
            trainPoly(c,[[p.x-p.body*.97,top],[p.x-p.body*.43,top+2*p.scale],[p.x-p.body*.43,bottom],[p.x-p.body*.97,bottom]],"#102b3a","#c3d0d5",.65*p.scale);
            trainPoly(c,[[p.x+p.body*.43,top+2*p.scale],[p.x+p.body*.97,top],[p.x+p.body*.97,bottom],[p.x+p.body*.43,bottom]],"#102b3a","#9db0b8",.65*p.scale);
            c.fillStyle="rgba(146,221,240,.55)";c.fillRect(p.x-p.body*.91,top+3*p.scale,p.body*.17,2*p.scale);c.fillRect(p.x+p.body*.74,top+3*p.scale,p.body*.17,2*p.scale);
        }
        var hatch=trainCarProjection(lane,z),hw=7*hatch.scale;
        trainPoly(c,[[hatch.x-hw,hatch.top+19*hatch.scale],[hatch.x-hw*.7,hatch.top+14*hatch.scale],[hatch.x+hw*.7,hatch.top+14*hatch.scale],[hatch.x+hw,hatch.top+19*hatch.scale]],"#405966","#d5e0e3",.6*hatch.scale);
        var end=kind==="tail"?far:near;
        if(kind==="engine"||kind==="tail"){
            trainPoly(c,[[end.x-end.body*.92,end.bottom],[end.x+end.body*.92,end.bottom],[end.x+end.roof*.98,end.top+3*end.scale],[end.x-end.roof*.98,end.top+3*end.scale]],"#263e49","#d8e2e5",1.1*end.scale);
            if(kind==="engine"){
                trainPoly(c,[[end.x-end.roof*.62,end.top+10*end.scale],[end.x-end.roof*.42,end.top+4*end.scale],[end.x+end.roof*.42,end.top+4*end.scale],[end.x+end.roof*.62,end.top+10*end.scale],[end.x+end.roof*.53,end.top+29*end.scale],[end.x-end.roof*.53,end.top+29*end.scale]],"#103044","#c0d8df",end.scale);
                c.fillStyle="#fff0ae";c.shadowColor="#ffe7a0";c.shadowBlur=reduced?0:8*end.scale;
            }else{
                trainPoly(c,[[end.x-end.roof*.5,end.top+13*end.scale],[end.x+end.roof*.5,end.top+13*end.scale],[end.x+end.body*.52,end.bottom-15*end.scale],[end.x-end.body*.52,end.bottom-15*end.scale]],"#172b36","#b7c8ce",end.scale);
                c.fillStyle="#ff4c49";c.shadowColor="#ff3535";c.shadowBlur=reduced?0:9*end.scale;
            }
            for(var lamp=-1;lamp<=1;lamp+=2){c.beginPath();c.arc(end.x+lamp*end.body*.66,end.bottom-12*end.scale,4*end.scale,0,Math.PI*2);c.fill();}
            c.shadowBlur=0;
        }else{
            c.fillStyle="#101b22";c.fillRect(near.x-5*near.scale,near.bottom-2*near.scale,10*near.scale,3*near.scale);
        }
        c.restore();
    }
    // Prime-specific perspective keeps every wagon independent and connected to one rail bed.
    function primeTrainProjection(laneIndex, z) {
        var raw = Number(z);
        if (!Number.isFinite(raw)) raw = 0;
        var d = clamp(raw, TRAIN_DEPTH_MIN, TRAIN_DEPTH_MAX);
        var scale = d < 0 ? Math.max(0.075, 0.18 + d * 0.26) : 0.18 + d * 1.36;
        var baseY = d < 0 ? 190 + d * 42 : 190 + Math.pow(d, 1.68) * 260;
        return {
            x: laneX(laneIndex, Math.max(0, d)), top: baseY - 76 * scale,
            bottom: baseY - 2 * scale, body: 36 * scale, roof: 27 * scale,
            scale: scale, depth: d, baseY: baseY
        };
    }
    function primeTrainPath(c, points) {
        c.beginPath();
        for (var i = 0; i < points.length; i++) {
            if (i === 0) c.moveTo(points[i][0], points[i][1]);
            else c.lineTo(points[i][0], points[i][1]);
        }
        c.closePath();
    }
    function primeTrainClip(c, points) { primeTrainPath(c, points); c.clip(); }

    function drawPrimeTrainTrack(c, laneIndex, frontZ) {
        var rearZ = Math.max(TRAIN_DEPTH_MIN, frontZ - (trainCarCount - 1) * trainCarSpacing - 0.20);
        var nearZ = Math.min(TRAIN_DEPTH_MAX, frontZ + 0.20);
        if (nearZ < rearZ) return;
        c.save();
        var sleeperStep = reduced ? 0.12 : 0.075;
        for (var z = rearZ; z <= nearZ; z += sleeperStep) {
            var p = primeTrainProjection(laneIndex, z);
            var half = p.body * 1.32 + p.scale * 2;
            var y = p.bottom + 2.3 * p.scale;
            var thick = Math.max(0.8, 3.2 * p.scale);
            trainPoly(c, [[p.x-half,y-thick],[p.x+half,y-thick],
                [p.x+half*.94,y+thick],[p.x-half*.94,y+thick]],
                "#332e2c", "#9b8b77", Math.max(.55,.8*p.scale));
            c.strokeStyle = "rgba(226,210,180,.62)";
            c.lineWidth = Math.max(.45,.75*p.scale);
            c.beginPath(); c.moveTo(p.x-half*.72,y-.2*thick); c.lineTo(p.x+half*.72,y-.2*thick); c.stroke();
        }
        for (var side = -1; side <= 1; side += 2) {
            c.beginPath();
            var first = true;
            var railStep = reduced ? 0.06 : 0.035;
            for (var rz = rearZ; rz <= nearZ + .001; rz += railStep) {
                var rp = primeTrainProjection(laneIndex, rz);
                var rx = rp.x + side * rp.body * .73;
                var ry = rp.bottom + 1.1 * rp.scale;
                if (first) { c.moveTo(rx,ry); first = false; } else c.lineTo(rx,ry);
            }
            var railScale = primeTrainProjection(laneIndex, (rearZ + nearZ) * 0.5).scale;
            c.strokeStyle = "#10191f"; c.lineWidth = Math.max(1.15, 4.2 * railScale); c.lineCap = "round"; c.stroke();
            c.strokeStyle = "#a9c0c8"; c.lineWidth = Math.max(0.55, 1.65 * railScale); c.stroke();
            c.strokeStyle = "rgba(91,240,235,.76)"; c.lineWidth = Math.max(0.35, 0.7 * railScale); c.stroke();
        }
        c.restore();
    }

    function drawPrimeTrainSideDetails(c,laneIndex,z,h,side,accent,carIndex){
        var far=primeTrainProjection(laneIndex,z-h),near=primeTrainProjection(laneIndex,z+h);
        var sidePts=side<0
            ? [[far.x-far.body,far.bottom],[near.x-near.body,near.bottom],
               [near.x-near.roof*.82,near.top+7*near.scale],[far.x-far.roof*.82,far.top+7*far.scale]]
            : [[far.x+far.body,far.bottom],[near.x+near.body,near.bottom],
               [near.x+near.roof*.82,near.top+7*near.scale],[far.x+far.roof*.82,far.top+7*far.scale]];
        c.save();primeTrainClip(c,sidePts);

        // Layer A: enamel base, lower armored skirt and panel seams.
        var skirt=c.createLinearGradient(0,near.bottom-23*near.scale,0,near.bottom);
        skirt.addColorStop(0,"rgba(9,24,31,0)");
        skirt.addColorStop(.28,"rgba(7,20,27,.28)");
        skirt.addColorStop(1,"rgba(3,13,19,.82)");
        c.fillStyle=skirt;
        c.fillRect(Math.min(far.x,near.x)-far.body*1.2,Math.min(far.top,near.top),
            Math.abs(near.x-far.x)+2*(far.body+near.body),Math.max(1,near.bottom-far.top));

        var panelCount=reduced?2:4;
        for(var rib=0;rib<=panelCount;rib++){
            var t=(rib+1)/(panelCount+2);
            var p=primeTrainProjection(laneIndex,z-h+2*h*t);
            var outerX=p.x+side*p.body*.96,innerX=p.x+side*p.roof*.84;
            var topY=p.top+8*p.scale,bottomY=p.bottom-2*p.scale;
            c.strokeStyle=rib%2===0?"rgba(225,244,242,.28)":"rgba(7,20,28,.36)";
            c.lineWidth=Math.max(.55,1.05*p.scale);
            c.beginPath();c.moveTo(innerX,topY);c.lineTo(outerX,bottomY);c.stroke();
        }
        c.strokeStyle="rgba(232,248,244,.46)";
        c.lineWidth=Math.max(.7,1.3*near.scale);
        c.beginPath();
        c.moveTo(far.x+side*far.body*.96,far.bottom-13*far.scale);
        c.lineTo(near.x+side*near.body*.96,near.bottom-13*near.scale);c.stroke();
        c.strokeStyle=accent;c.lineWidth=Math.max(1.1,3*near.scale);
        c.beginPath();
        c.moveTo(far.x+side*far.body*.98,far.bottom-8*far.scale);
        c.lineTo(near.x+side*near.body*.98,near.bottom-8*near.scale);c.stroke();

        // Layer B: window frame, recessed gasket, glass and reflection.
        var windowStops=reduced?[.5]:[.24,.76];
        for(var wi=0;wi<windowStops.length;wi++){
            var p=primeTrainProjection(laneIndex,z-h+2*h*windowStops[wi]);
            var windowAlpha = clamp((p.scale - 0.14) / 0.10, 0, 1);
            if (windowAlpha <= 0.01) continue;
            c.save();
            c.globalAlpha *= windowAlpha;
            var top=p.top+16*p.scale,bottom=p.bottom-30*p.scale;
            var width=p.body*.27;
            var left=side<0?p.x-p.body*.88:p.x+p.body*.61;
            var frame=Math.max(.65,1.4*p.scale);
            trainRoundRectPath(c,left,top,width,Math.max(1.5,bottom-top),2.5*p.scale);
            c.fillStyle="#b4c6c9";c.fill();
            trainRoundRectPath(c,left+frame,top+frame,Math.max(.8,width-2*frame),
                Math.max(1,bottom-top-2*frame),1.7*p.scale);
            c.fillStyle="#0a202d";c.fill();
            trainRoundRectPath(c,left+frame*1.7,top+frame*1.7,
                Math.max(.5,width-frame*3.4),Math.max(.6,bottom-top-frame*3.4),1.2*p.scale);
            var glass=c.createLinearGradient(left,top,left+width,bottom);
            glass.addColorStop(0,"#3a849a");glass.addColorStop(.42,"#153a50");glass.addColorStop(1,"#071d2d");
            c.fillStyle=glass;c.fill();
            c.beginPath();
            c.moveTo(left+width*.16,top+3*p.scale);
            c.lineTo(left+width*.37,top+3*p.scale);
            c.lineTo(left+width*.22,bottom-4*p.scale);
            c.lineTo(left+width*.13,bottom-4*p.scale);
            c.closePath();c.fillStyle="rgba(191,248,255,.34)";c.fill();
            c.strokeStyle="rgba(195,250,255,.62)";c.lineWidth=Math.max(.5,.8*p.scale);c.stroke();
            c.strokeStyle="rgba(4,18,26,.82)";c.lineWidth=Math.max(.55,.9*p.scale);
            c.beginPath();c.moveTo(left+width*.5,top+frame);c.lineTo(left+width*.5,bottom-frame);c.stroke();
            c.restore();
        }

        // Layer C: a recessed door, separated from the window texture.
        var door=primeTrainProjection(laneIndex,z);
        var doorAlpha = clamp((door.scale - 0.18) / 0.18, 0, 1);
        if (!reduced && doorAlpha > 0.01) {
            c.save();
            c.globalAlpha *= doorAlpha;
            var doorX=side<0?door.x-door.body*.47:door.x+door.body*.12;
            var doorY=door.top+17*door.scale,doorW=door.body*.30;
            var doorH=Math.max(2,door.bottom-doorY-10*door.scale);
            trainRoundRectPath(c,doorX,doorY,doorW,doorH,2.2*door.scale);
            c.fillStyle="#142d38";c.fill();c.strokeStyle="#d0e0e1";
            c.lineWidth=Math.max(.7,1.25*door.scale);c.stroke();
            trainRoundRectPath(c,doorX+2*door.scale,doorY+2*door.scale,
                Math.max(1,doorW-4*door.scale),Math.max(1,doorH-4*door.scale),1.2*door.scale);
            c.fillStyle="#294955";c.fill();
            c.strokeStyle="rgba(211,239,235,.5)";c.lineWidth=Math.max(.45,.7*door.scale);
            c.beginPath();c.moveTo(doorX+doorW*.5,doorY+2*door.scale);
            c.lineTo(doorX+doorW*.5,doorY+doorH-2*door.scale);c.stroke();
            c.fillStyle="#edcf8e";
            c.fillRect(doorX+doorW*.78,doorY+doorH*.52,
                Math.max(.7,1.7*door.scale),Math.max(1,3.6*door.scale));
            c.restore();
        }

        // Layer D: small carriage number plate at the very top of this wall.
        var badge=primeTrainProjection(laneIndex,z+h*.04);
        var badgeAlpha = clamp((badge.scale - 0.45) / 0.20, 0, 1);
        if (!reduced && badgeAlpha > 0.01) {
            c.save();
            c.globalAlpha *= badgeAlpha;
            var bw=14*badge.scale,bh=7*badge.scale;
            var bx=side<0?badge.x-badge.body*.86:badge.x+badge.body*.55;
            var by=badge.bottom-7.2*badge.scale;
            c.fillStyle="rgba(5,18,25,.94)";c.fillRect(bx,by,bw,bh);
            c.strokeStyle="rgba(173,246,242,.9)";
            c.lineWidth=Math.max(.5,.7*badge.scale);c.strokeRect(bx,by,bw,bh);
            c.fillStyle="#e5fffa";c.font="900 "+Math.max(4,4.8*badge.scale)+"px Arial";
            c.textAlign="center";c.textBaseline="middle";
            c.fillText(String(carIndex+1).padStart(2,"0"),bx+bw/2,by+bh/2);
            c.restore();
        }
        c.restore();
    }
    function drawPrimeTrainCarSegment(c,laneIndex,z,kind,carIndex){
        var gap=Math.min(.018,trainCarSpacing*.10),h=trainCarSpacing*.5-gap;
        var far=primeTrainProjection(laneIndex,z-h),near=primeTrainProjection(laneIndex,z+h);
        var center=primeTrainProjection(laneIndex,z);
        var leftPts=[[far.x-far.body,far.bottom],[near.x-near.body,near.bottom],
            [near.x-near.roof*.82,near.top+7*near.scale],[far.x-far.roof*.82,far.top+7*far.scale]];
        var rightPts=[[far.x+far.body,far.bottom],[near.x+near.body,near.bottom],
            [near.x+near.roof*.82,near.top+7*near.scale],[far.x+far.roof*.82,far.top+7*far.scale]];
        var roofPts=[[far.x-far.roof,far.top+5*far.scale],[near.x-near.roof,near.top+5*near.scale],
            [near.x,near.top-2*near.scale],[near.x+near.roof,near.top+5*near.scale],
            [far.x+far.roof,far.top+5*far.scale],[far.x,far.top-2*far.scale]];
        var leftGrad=c.createLinearGradient(far.x-far.body,far.top,near.x-near.body,near.bottom);
        leftGrad.addColorStop(0,"#b5c8c9");leftGrad.addColorStop(.34,"#647f86");
        leftGrad.addColorStop(.72,"#38535d");leftGrad.addColorStop(1,"#1a303a");
        var rightGrad=c.createLinearGradient(far.x+far.body,far.top,near.x+near.body,near.bottom);
        rightGrad.addColorStop(0,"#829ba1");rightGrad.addColorStop(.48,"#455f68");rightGrad.addColorStop(1,"#203943");

        // Layer 0: ground shadow and structural underframe.
        c.save();
        c.fillStyle="rgba(0,0,0,.30)";
        c.beginPath();c.ellipse(center.x,center.bottom+3*center.scale,center.body*1.18,5.5*center.scale,0,0,Math.PI*2);c.fill();
        trainPoly(c,[[far.x-far.body*.80,far.bottom-1.5*far.scale],
            [near.x-near.body*.80,near.bottom-1.5*near.scale],
            [near.x+near.body*.80,near.bottom-1.5*near.scale],
            [far.x+far.body*.80,far.bottom-1.5*far.scale]],
            "#17252c","#080f14",Math.max(.7,1.2*near.scale));
        c.restore();

        // Layer 1: bogies and wheels below the body.
        c.save();
        var bogieCount=reduced?1:2;
        for(var bogie=0;bogie<bogieCount;bogie++){
            var t=bogieCount===1?.5:bogie;
            var bp=primeTrainProjection(laneIndex,z-h*.52+h*1.04*t);
            var beamY=bp.bottom+1.3*bp.scale;
            c.strokeStyle="#0d171d";c.lineWidth=Math.max(1,4.5*bp.scale);
            c.beginPath();c.moveTo(bp.x-bp.body*.76,beamY);c.lineTo(bp.x+bp.body*.76,beamY);c.stroke();
            for(var wheelSide=-1;wheelSide<=1;wheelSide+=2){
                var wx=bp.x+wheelSide*bp.body*.82,wy=bp.bottom+2.1*bp.scale;
                var wr=Math.max(1.1,4.4*bp.scale);
                c.fillStyle="#0c1419";c.strokeStyle="#b3c4c6";
                c.lineWidth=Math.max(.55,.9*bp.scale);
                c.beginPath();c.arc(wx,wy,wr,0,Math.PI*2);c.fill();c.stroke();
                c.fillStyle="#607c83";c.beginPath();c.arc(wx,wy,wr*.42,0,Math.PI*2);c.fill();
                c.fillStyle="#c8d7d5";c.beginPath();c.arc(wx,wy,wr*.14,0,Math.PI*2);c.fill();
            }
        }
        c.restore();

        // Layer 2: far wall first, then the camera-facing wall. Every wall clips its own textures.
        var nearSide=laneIndex===2?-1:1,farSide=-nearSide;
        var farPts=farSide<0?leftPts:rightPts,nearPts=nearSide<0?leftPts:rightPts;
        var farGrad=farSide<0?leftGrad:rightGrad,nearGrad=nearSide<0?leftGrad:rightGrad;
        trainPoly(c,farPts,farGrad,"#b8c9ca",Math.max(.65,.9*near.scale));
        drawPrimeTrainSideDetails(c,laneIndex,z,h,farSide,"#419fa5",carIndex);
        trainPoly(c,nearPts,nearGrad,"#d7e5e3",Math.max(.8,1.15*near.scale));
        drawPrimeTrainSideDetails(c,laneIndex,z,h,nearSide,"#65eee0",carIndex);

        // Layer 3: roof skin and isolated top-mounted equipment.
        var roofGrad=c.createLinearGradient(far.x,far.top,near.x,near.top);
        roofGrad.addColorStop(0,"#e4eeee");roofGrad.addColorStop(.48,"#91a9af");roofGrad.addColorStop(1,"#526d76");
        trainPoly(c,roofPts,roofGrad,"#f0fbf8",Math.max(.7,1.1*near.scale));
        c.save();primeTrainClip(c,roofPts);
        c.strokeStyle="rgba(21,53,63,.76)";c.lineWidth=Math.max(.7,1.1*near.scale);
        var roofLineCount=reduced?1:3;
        for(var roofLine=1;roofLine<=roofLineCount;roofLine++){
            var rp=primeTrainProjection(laneIndex,z-h+2*h*(roofLine/(roofLineCount+1)));
            c.beginPath();c.moveTo(rp.x-rp.roof*.76,rp.top+5*rp.scale);
            c.lineTo(rp.x+rp.roof*.76,rp.top+5*rp.scale);c.stroke();
        }
        var panelW=center.roof*.42,panelY=center.top+8*center.scale;
        for(var panelSide=-1;panelSide<=1;panelSide+=2){
            var panelX=center.x+panelSide*center.roof*.27;
            trainRoundRectPath(c,panelX-panelW*.5,panelY,panelW,10*center.scale,1.5*center.scale);
            c.fillStyle="#526c73";c.fill();
            c.strokeStyle="rgba(236,250,246,.75)";c.lineWidth=Math.max(.5,.75*center.scale);c.stroke();
            c.strokeStyle="rgba(14,39,47,.8)";c.lineWidth=Math.max(.45,.6*center.scale);
            c.beginPath();c.moveTo(panelX-panelW*.32,panelY+5*center.scale);
            c.lineTo(panelX+panelW*.32,panelY+5*center.scale);c.stroke();
        }
        var hatchW=center.scale*7.2;
        trainPoly(c,[[center.x-hatchW,center.top+19*center.scale],
            [center.x-hatchW*.72,center.top+13*center.scale],
            [center.x+hatchW*.72,center.top+13*center.scale],
            [center.x+hatchW,center.top+19*center.scale]],
            "#405a63","#e3f2ef",Math.max(.6,.8*center.scale));
        c.restore();

        // Layer 4: end caps and lights are painted last, away from window textures.
        var end=kind==="tail"?far:near;
        if(kind==="engine"||kind==="tail"){
            trainPoly(c,[[end.x-end.body*.92,end.bottom],[end.x+end.body*.92,end.bottom],
                [end.x+end.roof*.96,end.top+4*end.scale],[end.x-end.roof*.96,end.top+4*end.scale]],
                kind==="engine"?"#24434c":"#1a2b32","#d6e7e6",Math.max(.7,1.15*end.scale));
            if(kind==="engine"){
                trainRoundRectPath(c,end.x-8*end.scale,end.top+8*end.scale,16*end.scale,11*end.scale,2*end.scale);
                c.fillStyle="#0b2737";c.fill();c.strokeStyle="#bfe5e6";c.lineWidth=Math.max(.55,.85*end.scale);c.stroke();
                c.fillStyle="rgba(177,246,248,.55)";
                c.fillRect(end.x-5*end.scale,end.top+10*end.scale,3*end.scale,6*end.scale);
                c.strokeStyle="#a9c9cf";c.lineWidth=Math.max(.55,.8*end.scale);
                for(var grill=-2;grill<=2;grill++){
                    c.beginPath();c.moveTo(end.x+grill*2.4*end.scale,end.top+22*end.scale);
                    c.lineTo(end.x+grill*2.4*end.scale,end.top+31*end.scale);c.stroke();
                }
                c.fillStyle="#fff0ae";c.shadowColor="#ffe7a0";c.shadowBlur=reduced?0:8*end.scale;
                for(var lamp=-1;lamp<=1;lamp+=2){
                    c.beginPath();c.arc(end.x+lamp*end.roof*.64,end.bottom-10*end.scale,3.5*end.scale,0,Math.PI*2);c.fill();
                }
            }else{
                c.fillStyle="#ff514d";c.shadowColor="#ff3535";c.shadowBlur=reduced?0:8*end.scale;
                for(var tailLamp=-1;tailLamp<=1;tailLamp+=2){
                    c.beginPath();c.arc(end.x+tailLamp*end.roof*.62,end.bottom-9*end.scale,3.3*end.scale,0,Math.PI*2);c.fill();
                }
            }
            c.shadowBlur=0;
        }
        c.restore();
    }
    function drawPrimeTrainCouplers(c,laneIndex,frontZ){
        c.save();
        for(var link=0;link<trainCarCount-1;link++){
            var p=primeTrainProjection(laneIndex,frontZ-(link+.5)*trainCarSpacing);
            if (p.depth < TRAIN_DEPTH_MIN || p.depth > TRAIN_DEPTH_MAX) continue;
            var y=p.bottom-1.1*p.scale;
            c.strokeStyle="#0b151b";c.lineWidth=Math.max(1,5.2*p.scale);
            c.beginPath();c.moveTo(p.x-7*p.scale,y);c.lineTo(p.x+7*p.scale,y);c.stroke();
            c.strokeStyle="#bac9c7";c.lineWidth=Math.max(.55,1.2*p.scale);
            c.beginPath();c.moveTo(p.x-6*p.scale,y-.4*p.scale);c.lineTo(p.x+6*p.scale,y-.4*p.scale);c.stroke();
        }
        c.restore();
    }
    function drawPrimeTrainFormation(c, routes) {
        var cars = [];
        for (var r = 0; r < routes.length; r++) {
            var route = routes[r];
            drawPrimeTrainTrack(c, route.lane, route.frontZ);
            drawPrimeTrainCouplers(c, route.lane, route.frontZ);
            for (var car = trainCarCount - 1; car >= 0; car--) {
                var carZ = route.frontZ - car * trainCarSpacing;
                if (carZ + trainCarSpacing * 0.5 < TRAIN_DEPTH_MIN ||
                    carZ - trainCarSpacing * 0.5 > TRAIN_DEPTH_MAX) continue;
                cars.push({
                    lane: route.lane,
                    z: carZ,
                    car: car,
                    kind: car === 0 ? "engine" : (car === trainCarCount - 1 ? "tail" : "car")
                });
            }
        }
        // Paint distant cars first, independent of which parallel rail they occupy.
        cars.sort(function (a, b) { return a.z - b.z; });
        for (var i = 0; i < cars.length; i++) {
            drawPrimeTrainCarSegment(c, cars[i].lane, cars[i].z, cars[i].kind, cars[i].car);
        }
    }
    function drawPrimeTrainConsist(c, laneIndex, frontZ) {
        drawPrimeTrainFormation(c, [{ lane: laneIndex, frontZ: frontZ }]);
    }

    function drawTrainBoardingLift(c, laneIndex, z, progress) {
        var depth = Number(z);
        if (!Number.isFinite(depth) || depth < TRAIN_LIFT_START_Z || depth > TRAIN_LIFT_END_Z) return;
        var p = primeTrainProjection(laneIndex, depth);
        var scale = p.scale;
        var fadeIn = clamp((depth - TRAIN_LIFT_START_Z) / 0.14, 0, 1);
        var fadeOut = clamp((TRAIN_LIFT_END_Z - depth) / 0.14, 0, 1);
        var t = easeOut(clamp(Number(progress) || 0, 0, 1));
        var x = p.x;
        var topY = p.top + 3 * scale;
        var baseY = p.bottom - 2 * scale;
        var lowDeckY = baseY - 5 * scale;
        var highDeckY = topY + 2 * scale;
        var deckY = lowDeckY + (highDeckY - lowDeckY) * t;
        var halfW = Math.max(3.5, p.roof * 0.72);
        var railOffset = halfW * 0.82;
        var dark = superMode ? "#112e35" : "#18262e";
        var metal = superMode ? "#79e9dc" : "#c3d0d3";
        var glow = superMode ? "#8ffff0" : "#f4c779";

        c.save();
        c.globalAlpha *= Math.min(fadeIn, fadeOut);
        // Two fixed guide rails belong to the locomotive frame; the moving deck rides between them.
        c.lineCap = "round";
        c.strokeStyle = "#10191f";
        c.lineWidth = Math.max(1.2, 4.2 * scale);
        c.beginPath();
        c.moveTo(x - railOffset, topY);
        c.lineTo(x - railOffset, baseY);
        c.moveTo(x + railOffset, topY);
        c.lineTo(x + railOffset, baseY);
        c.stroke();
        c.strokeStyle = metal;
        c.lineWidth = Math.max(0.65, 1.35 * scale);
        c.beginPath();
        c.moveTo(x - railOffset + scale, topY + scale);
        c.lineTo(x - railOffset + scale, baseY - scale);
        c.moveTo(x + railOffset - scale, topY + scale);
        c.lineTo(x + railOffset - scale, baseY - scale);
        c.stroke();

        // Telescopic pistons show the lift moving instead of a detached triangular ramp.
        c.strokeStyle = dark;
        c.lineWidth = Math.max(1.1, 3.1 * scale);
        c.beginPath();
        c.moveTo(x - railOffset * 0.55, baseY - 3 * scale);
        c.lineTo(x - railOffset * 0.55, deckY + 2 * scale);
        c.moveTo(x + railOffset * 0.55, baseY - 3 * scale);
        c.lineTo(x + railOffset * 0.55, deckY + 2 * scale);
        c.stroke();
        c.strokeStyle = glow;
        c.lineWidth = Math.max(0.55, 1.05 * scale);
        c.beginPath();
        c.moveTo(x - railOffset * 0.55, baseY - 4 * scale);
        c.lineTo(x - railOffset * 0.55, deckY + 2 * scale);
        c.moveTo(x + railOffset * 0.55, baseY - 4 * scale);
        c.lineTo(x + railOffset * 0.55, deckY + 2 * scale);
        c.stroke();

        var deckGrad = c.createLinearGradient(x, deckY - 2 * scale, x, deckY + 5 * scale);
        deckGrad.addColorStop(0, superMode ? "#d8fff6" : "#e1e9eb");
        deckGrad.addColorStop(0.42, metal);
        deckGrad.addColorStop(1, dark);
        trainPoly(c, [
            [x - halfW, deckY],
            [x + halfW, deckY],
            [x + halfW + 2.8 * scale, deckY + 3.2 * scale],
            [x - halfW + 2.8 * scale, deckY + 3.2 * scale]
        ], deckGrad, "#f0fffc", Math.max(0.65, 1.05 * scale));
        c.strokeStyle = glow;
        c.lineWidth = Math.max(0.75, 1.5 * scale);
        c.beginPath();
        c.moveTo(x - halfW * 0.72, deckY + 1.1 * scale);
        c.lineTo(x + halfW * 0.72, deckY + 1.1 * scale);
        c.stroke();

        // Small side lamps make the moving platform readable without obscuring the carriage.
        c.fillStyle = glow;
        for (var side = -1; side <= 1; side += 2) {
            c.beginPath();
            c.arc(x + side * (halfW + 1.5 * scale), deckY + 1.4 * scale,
                Math.max(0.8, 1.8 * scale), 0, Math.PI * 2);
            c.fill();
        }
        c.restore();
    }
    function drawTrain(c,x,y,s,z,laneIndex){
        if(superMode) drawPrimeTrainConsist(c,laneIndex,Number(z)||0);
        else {
            for(var car=trainCarCount-1;car>=0;car--){
                var carZ=Number(z||0)-car*trainCarSpacing;
                if (carZ + trainCarSpacing * 0.5 < TRAIN_DEPTH_MIN ||
                    carZ - trainCarSpacing * 0.5 > TRAIN_DEPTH_MAX) continue;
                drawTrainCarSegment(c,laneIndex,carZ,car===0?"engine":(car===trainCarCount-1?"tail":"car"));
            }
        }
        drawTrainBoardingLift(c, laneIndex, Number(z) || 0, 0);
    }
    function drawMountedTrainConsist(c, now) {
        if (trainRideLeft <= 0 && trainRideVisualLeft <= 0) return;
        var routes = [];
        for (var r = 0; r < trainRideLanes.length; r++) {
            var route = trainRideLanes[r];
            routes.push({
                lane: route.lane,
                frontZ: trainRideStartZ + trainRideTravel + (Number(route.offset) || 0)
            });
        }
        if (superMode) {
            drawPrimeTrainFormation(c, routes);
        } else {
            var cars = [];
            for (var ri = 0; ri < routes.length; ri++) {
                for (var car = trainCarCount - 1; car >= 0; car--) {
                    var carZ = routes[ri].frontZ - car * trainCarSpacing;
                    if (carZ + trainCarSpacing * 0.5 < TRAIN_DEPTH_MIN ||
                        carZ - trainCarSpacing * 0.5 > TRAIN_DEPTH_MAX) continue;
                    cars.push({
                        lane: routes[ri].lane,
                        z: carZ,
                        car: car,
                        kind: car === 0 ? "engine" : (car === trainCarCount - 1 ? "tail" : "car")
                    });
                }
            }
            cars.sort(function (a, b) { return a.z - b.z; });
            for (var ci = 0; ci < cars.length; ci++) {
                drawTrainCarSegment(c, cars[ci].lane, cars[ci].z, cars[ci].kind);
            }
        }

        // Keep the lift visible throughout the actual boarding motion.
        if (trainBoardingLeft > 0) {
            var liftProgress = 1 - trainBoardingLeft / Math.max(0.01, trainBoardingDuration);
            drawTrainBoardingLift(c, trainRideLane, trainRideStartZ, liftProgress);
        }
    }

    function drawPrimeChaseRock(c,x,y,s) {
        c.save();c.fillStyle="rgba(0,0,0,.42)";c.beginPath();c.ellipse(x,y-2*s,29*s,7*s,0,0,Math.PI*2);c.fill();
        var g=c.createLinearGradient(x-23*s,y-48*s,x+24*s,y+3*s);
        g.addColorStop(0,"#c0ab8e");g.addColorStop(.32,"#81745f");g.addColorStop(.72,"#4b4038");g.addColorStop(1,"#211d1b");
        c.fillStyle=g;c.strokeStyle="#201a17";c.lineWidth=1.7*s;c.beginPath();
        c.moveTo(x-25*s,y-8*s);c.lineTo(x-22*s,y-34*s);c.lineTo(x-7*s,y-46*s);c.lineTo(x+8*s,y-42*s);
        c.lineTo(x+26*s,y-26*s);c.lineTo(x+23*s,y-5*s);c.lineTo(x+8*s,y+1*s);c.lineTo(x-17*s,y+1*s);c.closePath();c.fill();c.stroke();
        c.fillStyle="rgba(224,205,174,.34)";c.beginPath();c.moveTo(x-22*s,y-34*s);c.lineTo(x-7*s,y-46*s);
        c.lineTo(x+8*s,y-42*s);c.lineTo(x+2*s,y-25*s);c.lineTo(x-16*s,y-20*s);c.closePath();c.fill();
        c.strokeStyle="rgba(255,105,47,.9)";c.lineWidth=1.25*s;c.shadowColor="#ff5527";c.shadowBlur=reduced?0:5*s;
        c.beginPath();c.moveTo(x-10*s,y-34*s);c.lineTo(x-4*s,y-25*s);c.lineTo(x-12*s,y-16*s);c.lineTo(x-4*s,y-7*s);c.stroke();
        c.beginPath();c.moveTo(x+12*s,y-34*s);c.lineTo(x+6*s,y-26*s);c.lineTo(x+13*s,y-19*s);c.stroke();c.shadowBlur=0;c.restore();
    }
    function drawPrimeChaseObstacle(c,ob,x,y,s) {
        if(ob.type==="train"){
            drawTrain(c,x,y,s,ob.z,ob.lane);
            if (ob.z >= TRAIN_LIFT_START_Z && ob.z <= TRAIN_LIFT_END_Z) {
                var cueAlpha = Math.min(
                    clamp((ob.z - TRAIN_LIFT_START_Z) / 0.14, 0, 1),
                    clamp((TRAIN_LIFT_END_Z - ob.z) / 0.13, 0, 1)
                );
                var cueProjection = primeTrainProjection(ob.lane, ob.z);
                var cueX = cueProjection.x;
                var cueY = cueProjection.bottom + 2 * cueProjection.scale;
                var cueScale = cueProjection.scale;
                c.save();c.globalAlpha=cueAlpha;
                c.fillStyle="rgba(5,22,31,.92)";c.strokeStyle="#8dfff0";c.lineWidth=1.4*cueScale;
                c.fillRect(cueX-49*cueScale,cueY-89*cueScale,98*cueScale,18*cueScale);
                c.strokeRect(cueX-49*cueScale,cueY-89*cueScale,98*cueScale,18*cueScale);
                c.fillStyle="#e4fff9";c.font="900 "+Math.max(7,9*cueScale)+"px Arial";c.textAlign="center";c.textBaseline="middle";
                c.fillText("↑ ПРЫГАЙ НА ВАГОН",cueX,cueY-80*cueScale);
                c.strokeStyle="#73fff0";c.lineWidth=1.2*cueScale;
                c.beginPath();c.moveTo(cueX,cueY-67*cueScale);c.lineTo(cueX,cueY-59*cueScale);c.lineTo(cueX-4*cueScale,cueY-63*cueScale);
                c.moveTo(cueX,cueY-59*cueScale);c.lineTo(cueX+4*cueScale,cueY-63*cueScale);c.stroke();c.restore();
            }
            return;
        }
        if(ob.type==="gap"){
            c.save();c.shadowColor="#ff5c35";c.shadowBlur=reduced?0:12*s;c.fillStyle="#08090e";c.strokeStyle="#e98754";c.lineWidth=2*s;
            c.beginPath();c.ellipse(x,y-3*s,31*s,11*s,0,0,Math.PI*2);c.fill();c.stroke();
            c.strokeStyle="rgba(255,187,115,.78)";c.lineWidth=1.2*s;c.beginPath();c.ellipse(x,y-3*s,21*s,6*s,-.08,0,Math.PI*2);c.stroke();
            c.strokeStyle="rgba(255,92,42,.72)";c.lineWidth=1.1*s;
            for(var f=0;f<5;f++){var a=f*Math.PI*2/5;c.beginPath();c.moveTo(x+Math.cos(a)*25*s,y-3*s+Math.sin(a)*8*s);c.lineTo(x+Math.cos(a)*39*s,y-3*s+Math.sin(a)*13*s);c.stroke();}
            c.restore();return;
        }
        if(ob.type==="barrier"){
            c.save();c.fillStyle="rgba(0,0,0,.35)";c.beginPath();c.ellipse(x,y-s,31*s,6*s,0,0,Math.PI*2);c.fill();
            c.fillStyle="#342a25";c.strokeStyle="#171311";c.lineWidth=2*s;c.beginPath();
            c.moveTo(x-27*s,y-18*s);c.lineTo(x-22*s,y-30*s);c.lineTo(x+22*s,y-30*s);c.lineTo(x+27*s,y-18*s);
            c.lineTo(x+24*s,y-2*s);c.lineTo(x-24*s,y-2*s);c.closePath();c.fill();c.stroke();
            var m=c.createLinearGradient(x,y-31*s,x,y-3*s);m.addColorStop(0,"#d1a16c");m.addColorStop(.4,"#9d6342");m.addColorStop(1,"#513126");
            c.fillStyle=m;c.strokeStyle="#e2bb8b";c.lineWidth=1.1*s;c.beginPath();c.moveTo(x-23*s,y-26*s);
            c.lineTo(x+23*s,y-26*s);c.lineTo(x+21*s,y-8*s);c.lineTo(x-21*s,y-8*s);c.closePath();c.fill();c.stroke();
            c.save();c.beginPath();c.rect(x-20*s,y-24*s,40*s,13*s);c.clip();c.fillStyle="rgba(255,222,158,.9)";
            for(var st=-2;st<4;st++){c.save();c.translate(x+st*15*s,y-24*s);c.rotate(.68);c.fillRect(-3*s,0,5*s,24*s);c.restore();}
            c.restore();c.fillStyle="#281b17";c.fillRect(x-18*s,y-5*s,36*s,4*s);c.restore();return;
        }
        if(ob.type==="beam"){
            c.save();c.shadowColor="#100d0b";c.shadowBlur=reduced?0:8*s;c.fillStyle="#3c3028";c.strokeStyle="#1d1714";c.lineWidth=1.8*s;
            c.fillRect(x-29*s,y-60*s,7*s,59*s);c.strokeRect(x-29*s,y-60*s,7*s,59*s);
            c.fillRect(x+22*s,y-60*s,7*s,59*s);c.strokeRect(x+22*s,y-60*s,7*s,59*s);
            c.fillStyle="#9e6845";c.strokeStyle="#edbb82";c.lineWidth=1.6*s;c.beginPath();
            c.moveTo(x-36*s,y-63*s);c.lineTo(x-31*s,y-74*s);c.lineTo(x+31*s,y-74*s);c.lineTo(x+36*s,y-63*s);
            c.lineTo(x+31*s,y-55*s);c.lineTo(x-31*s,y-55*s);c.closePath();c.fill();c.stroke();
            c.save();c.beginPath();c.rect(x-31*s,y-70*s,62*s,12*s);c.clip();c.fillStyle="#f1ca83";
            for(var w=-3;w<6;w++){c.save();c.translate(x+w*18*s,y-72*s);c.rotate(.75);c.fillRect(-3*s,0,7*s,18*s);c.restore();}
            c.restore();c.fillStyle="#fff0d4";c.font="900 "+Math.max(6,9*s)+"px Arial";c.textAlign="center";c.fillText("ПРИГНИСЬ",x,y-80*s);c.restore();return;
        }
        drawPrimeChaseRock(c,x,y,s);
    }

    function drawObstacle(c, ob) {
        if (ob.smashed) return;
        if (trainRideLeft > 0 || ob.mounted) return;
        var z = clamp(ob.z, 0, 1.05), x = laneX(ob.lane, z), y = depthY(z);
        var s = 0.18 + z * 1.36;
        c.save();
        if (superMode) {
            drawPrimeChaseObstacle(c,ob,x,y,s);
            c.restore();
            return;
        }
        if (ob.type === "train") {
            drawTrain(c, x, y, s, ob.z, ob.lane);
        } else if (ob.type === "barrier") {
            c.shadowColor = "#ff9a4e"; c.shadowBlur = reduced ? 0 : 8 * s;
            polygon(c, [[x - 26*s, y - 16*s], [x + 26*s, y - 16*s], [x + 23*s, y], [x - 23*s, y]], "#bc613d", "#ffd09b", 1.5*s);
            c.fillStyle = "#f0d0a5";
            for (var b = -1; b <= 1; b++) c.fillRect(x + b * 15*s - 3*s, y - 12*s, 6*s, 5*s);
        } else if (ob.type === "beam") {
            c.shadowColor = "#f4b75f";
            c.shadowBlur = reduced ? 0 : 9*s;
            c.fillStyle = "#765746";
            c.fillRect(x - 31*s, y - 67*s, 62*s, 11*s);
            c.fillStyle = "#d4a56d";
            c.fillRect(x - 31*s, y - 67*s, 62*s, 3*s);
            c.fillStyle = "#4a3b36";
            c.fillRect(x - 27*s, y - 58*s, 5*s, 48*s);
            c.fillRect(x + 22*s, y - 58*s, 5*s, 48*s);
            c.fillStyle = "#fff0d4";
            c.font = "bold " + Math.max(6, 9*s) + "px Arial";
            c.textAlign = "center"; c.fillText("ПРИГНИСЬ", x, y - 73*s);
        } else if (ob.type === "gap") {
            c.shadowColor = "#ff6b41"; c.shadowBlur = reduced ? 0 : 12*s;
            c.fillStyle = "#080b10"; c.strokeStyle = "#e37c48"; c.lineWidth = 2*s;
            c.beginPath(); c.ellipse(x, y - 2*s, 29*s, 10*s, 0, 0, Math.PI*2); c.fill(); c.stroke();
            c.strokeStyle = "rgba(255,194,117,.65)"; c.lineWidth = 1*s;
            c.beginPath(); c.ellipse(x, y - 2*s, 18*s, 6*s, 0, 0, Math.PI*2); c.stroke();
        } else {
            c.shadowColor = "#17110e"; c.shadowBlur = reduced ? 0 : 9*s;
            polygon(c, [[x - 22*s, y - 36*s], [x - 8*s, y - 44*s], [x + 24*s, y - 32*s],
                [x + 22*s, y], [x - 24*s, y]], "#777067", "#c4b59f", 1.5*s);
            polygon(c, [[x - 22*s, y - 36*s], [x - 8*s, y - 44*s], [x + 24*s, y - 32*s],
                [x + 5*s, y - 25*s]], "#a49a8b", "#d4c2a8", 1*s);
            c.strokeStyle = "rgba(40,30,24,.8)"; c.lineWidth = 1.4*s;
            c.beginPath(); c.moveTo(x - 10*s, y - 28*s); c.lineTo(x - 2*s, y - 11*s);
            c.lineTo(x + 9*s, y - 22*s); c.stroke();
        }
        c.restore();
    }

    function spawnBeamDebris(ob) {
        var z=clamp(ob.z,0,1.05), x=laneX(ob.lane,z), y=depthY(z), scale=.18+z*1.36;
        var chunks=[
            {x:x-27*scale,y:y-34*scale,w:6*scale,h:48*scale,color:"#70513d"},
            {x:x+22*scale,y:y-34*scale,w:6*scale,h:48*scale,color:"#8a6548"},
            {x:x-22*scale,y:y-62*scale,w:22*scale,h:10*scale,color:"#b57b4c"},
            {x:x,y:y-64*scale,w:22*scale,h:10*scale,color:"#d19a5d"},
            {x:x+22*scale,y:y-62*scale,w:22*scale,h:10*scale,color:"#a86f49"}
        ];
        for(var i=0;i<chunks.length;i++){
            var p=chunks[i];
            debris.push({x:p.x,y:p.y,w:p.w,h:p.h,color:p.color,
                vx:i<2?(i===0?-1:1)*(85+Math.random()*65):(Math.random()-.5)*240,
                vy:-150-Math.random()*190,rotation:(Math.random()-.5)*.3,
                spin:(Math.random()-.5)*13,gravity:460,life:1.15+Math.random()*.45});
        }
    }
    function updateDebris(dt) {
        for(var i=debris.length-1;i>=0;i--){
            var p=debris[i]; p.vy+=p.gravity*dt; p.x+=p.vx*dt; p.y+=p.vy*dt;
            p.rotation+=p.spin*dt; p.life-=dt;
            if(p.life<=0||p.y>560) debris.splice(i,1);
        }
    }
    function drawDebris(c,p) {
        c.save(); c.translate(p.x,p.y); c.rotate(p.rotation);
        c.globalAlpha=clamp(p.life/.28,0,1); c.fillStyle=p.color;
        c.strokeStyle="#f6b66e"; c.lineWidth=1.5;
        c.fillRect(-p.w/2,-p.h/2,p.w,p.h); c.strokeRect(-p.w/2,-p.h/2,p.w,p.h);
        c.fillStyle="rgba(255,222,160,.52)"; c.fillRect(-p.w/2,-p.h/2,p.w,Math.max(1,p.h*.16));
        c.restore();
    }
    function easeOut(value) {
        var t=clamp(value,0,1);
        return 1-Math.pow(1-t,3);
    }
    function drawBubble(c, x, y, text, accent, width) {
        width = width || 250;
        var h = 42;
        c.save();
        c.fillStyle = "rgba(5,12,22,.92)";
        c.strokeStyle = accent || "#d5e9ff";
        c.lineWidth = 2;
        c.beginPath();
        var left = x - width / 2, top = y - h / 2, right = x + width / 2, bottom = y + h / 2, radius = 10;
        c.moveTo(left + radius, top);
        c.lineTo(right - radius, top); c.quadraticCurveTo(right, top, right, top + radius);
        c.lineTo(right, bottom - radius); c.quadraticCurveTo(right, bottom, right - radius, bottom);
        c.lineTo(left + radius, bottom); c.quadraticCurveTo(left, bottom, left, bottom - radius);
        c.lineTo(left, top + radius); c.quadraticCurveTo(left, top, left + radius, top);
        c.closePath();
        c.fill(); c.stroke();
        c.fillStyle = "#ffffff";
        c.font = "900 12px Arial,sans-serif";
        c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText(text, x, y);
        c.restore();
    }
    function drawWaystarCar(c,x,y,progress,now) {
        progress=clamp(progress,0,1); if(progress<=.01)return;
        var steering=clamp(lane-laneVisual,-1,1)*.1;
        var dive=clamp(carDiveOffset/44,0,1), hover=Math.sin(now/95)*2.1;
        c.save(); c.globalAlpha=progress; c.translate(x,y+hover);
        c.rotate(steering+dive*.17+Math.sin(now/160)*.018);
        c.scale(.72+progress*.28,.72+progress*.28);
        // Twin plasma thrusters make the starship hover. It has no wheels.
        var aura=c.createRadialGradient(0,18,3,0,18,62);
        aura.addColorStop(0,"rgba(63,244,255,.42)"); aura.addColorStop(.5,"rgba(74,115,255,.16)");
        aura.addColorStop(1,"rgba(74,115,255,0)");
        c.fillStyle=aura; c.beginPath(); c.ellipse(0,17,57,42,0,0,Math.PI*2); c.fill();
        for(var engine=-1;engine<=1;engine+=2){
            var len=20+Math.sin(now/48+engine)*5+dive*22;
            var flame=c.createLinearGradient(0,18,0,18+len);
            flame.addColorStop(0,"#f5ffff"); flame.addColorStop(.28,"#5af5ff"); flame.addColorStop(1,"rgba(68,86,255,0)");
            c.fillStyle=flame; c.beginPath(); c.moveTo(engine*13-5,17); c.lineTo(engine*13,17+len); c.lineTo(engine*13+5,17); c.closePath(); c.fill();
        }
        var wing=c.createLinearGradient(-44,-12,44,17);
        wing.addColorStop(0,"#2768bf"); wing.addColorStop(.48,"#b4fbff"); wing.addColorStop(1,"#4b69d5");
        c.fillStyle=wing; c.strokeStyle="#d8ffff"; c.lineWidth=2.2;
        c.beginPath(); c.moveTo(0,-18); c.lineTo(42,-4); c.lineTo(34,13); c.lineTo(15,7);
        c.lineTo(9,30); c.lineTo(0,23); c.lineTo(-9,30); c.lineTo(-15,7); c.lineTo(-34,13); c.lineTo(-42,-4); c.closePath();
        c.fill(); c.stroke();
        var hull=c.createLinearGradient(-20,-45,20,34);
        hull.addColorStop(0,"#fff"); hull.addColorStop(.22,"#b9ffff"); hull.addColorStop(.55,"#4ca9e8"); hull.addColorStop(1,"#1c397f");
        c.fillStyle=hull; c.strokeStyle="#efffff"; c.lineWidth=2.4;
        c.beginPath(); c.moveTo(0,-48); c.quadraticCurveTo(13,-31,16,-10); c.lineTo(12,20);
        c.quadraticCurveTo(7,32,0,35); c.quadraticCurveTo(-7,32,-12,20); c.lineTo(-16,-10);
        c.quadraticCurveTo(-13,-31,0,-48); c.closePath(); c.fill(); c.stroke();
        c.fillStyle="rgba(4,22,65,.92)"; c.strokeStyle="#9ffaff"; c.lineWidth=1.5;
        c.beginPath(); c.moveTo(0,-33); c.quadraticCurveTo(11,-24,9,-8);
        c.quadraticCurveTo(0,-1,-9,-8); c.quadraticCurveTo(-11,-24,0,-33); c.closePath(); c.fill(); c.stroke();
        c.save(); c.translate(0,-14); c.rotate(now/360);
        c.shadowColor="#fff4a3"; c.shadowBlur=reduced?0:16; c.fillStyle="#fff4a3";
        c.beginPath();
        for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,r=i%2===0?7:3,sx=Math.cos(a)*r,sy=Math.sin(a)*r;if(i===0)c.moveTo(sx,sy);else c.lineTo(sx,sy);}
        c.closePath(); c.fill(); c.restore();
        c.fillStyle="#8cffff"; c.shadowColor="#52f4ff"; c.shadowBlur=reduced?0:10;
        c.fillRect(-31,-2,7,3); c.fillRect(24,-2,7,3); c.shadowBlur=0;
        c.strokeStyle="rgba(144,255,255,.8)"; c.lineWidth=1.3;
        for(var streak=0;streak<3;streak++){
            var offset=(now/28+streak*19)%46; c.globalAlpha=progress*(.25+dive*.55);
            c.beginPath(); c.moveTo(-19+streak*19,30+offset*.25); c.lineTo(-25+streak*19,37+offset*.55); c.stroke();
        }
        c.restore();
    }

    function drawActualRunnerHeart(c, x, y, mounted, sliding, airborne, jetpack) {
        if (typeof drawLivingStonePlayer !== "function") return;
        var oldX = livingStonePlayer.x, oldY = livingStonePlayer.y;
        var oldMounted = window.__mbLivingStoneStarMounted;
        livingStonePlayer.x = x; livingStonePlayer.y = y;
        if (mounted) window.__mbLivingStoneStarMounted = true;
        c.save();
        c.translate(x, y);
        if (sliding) {
            var slideEase = slidePose * slidePose * (3 - 2 * slidePose);
            c.rotate(-0.13 * slideEase);
            c.scale(1 + 0.58 * slideEase, 1 - 0.58 * slideEase);
            c.translate(0, 5 * slideEase);
        } else if (airborne) {
            c.rotate(-0.12);
            c.scale(0.94, 1.08);
        } else if (jetpack) {
            c.rotate(Math.sin(clock() / 110) * 0.045);
            c.scale(1.04, 0.96);
        }
        c.translate(-x, -y);
        try { drawLivingStonePlayer(); }
        finally {
            c.restore();
            livingStonePlayer.x = oldX; livingStonePlayer.y = oldY;
            window.__mbLivingStoneStarMounted = oldMounted;
        }
    }
    function drawRoofObstacle(c, item, now) {
        var z = clamp(item.z, 0, 1.05);
        var routeZ = clamp(z + trainRouteOffset(item.lane),0,1.08);
        var x = laneX(item.lane, routeZ);
        var y = trainRoofObstacleY(z,item.lane);
        var scale = 0.18 + routeZ * 1.36;
        c.save();
        if (item.type === "roofBeam" && superMode) {
            c.fillStyle="#30251f";c.strokeStyle="#edbb82";c.lineWidth=1.8*scale;c.beginPath();
            c.moveTo(x-36*scale,y-22*scale);c.lineTo(x-31*scale,y-32*scale);c.lineTo(x+31*scale,y-32*scale);
            c.lineTo(x+36*scale,y-22*scale);c.lineTo(x+31*scale,y-13*scale);c.lineTo(x-31*scale,y-13*scale);c.closePath();c.fill();c.stroke();
            c.save();c.beginPath();c.rect(x-29*scale,y-29*scale,58*scale,13*scale);c.clip();c.fillStyle="#f4ce91";
            for(var rb=-3;rb<5;rb++){c.save();c.translate(x+rb*17*scale,y-30*scale);c.rotate(.72);c.fillRect(-2*scale,0,5*scale,18*scale);c.restore();}
            c.restore();c.fillStyle="#fff0c4";c.font="900 "+Math.max(6,9*scale)+"px Arial";c.textAlign="center";c.fillText("ПРИГНИСЬ",x,y-36*scale);
        } else if (item.type === "roofBeam") {
            c.fillStyle = "#a34f42"; c.strokeStyle = "#ffd0a0"; c.lineWidth = 2;
            c.fillRect(x - 34 * scale, y - 25 * scale, 68 * scale, 9 * scale);
            c.strokeRect(x - 34 * scale, y - 25 * scale, 68 * scale, 9 * scale);
            c.fillStyle = "#fff0c4"; c.font = "bold " + Math.max(6, 9 * scale) + "px Arial";
            c.textAlign = "center"; c.fillText("ПРИГНИСЬ", x, y - 30 * scale);
        } else if (item.type === "roofCrate" && superMode) {
            var crateW=27*scale,crateH=23*scale;
            c.shadowColor="#061018";c.shadowBlur=reduced?0:7*scale;
            c.fillStyle="#70482e";c.strokeStyle="#e5bd84";c.lineWidth=1.5*scale;
            c.fillRect(x-crateW,y-crateH,crateW*2,crateH);
            c.strokeRect(x-crateW,y-crateH,crateW*2,crateH);
            c.fillStyle="#98663d";
            for(var plank=-1;plank<=1;plank++)c.fillRect(x-crateW+2*scale,y-crateH+(plank+1)*7*scale,crateW*2-4*scale,3*scale);
            c.strokeStyle="#f4d7a6";c.lineWidth=2*scale;c.strokeRect(x-5*scale,y-crateH,10*scale,crateH);
            c.fillStyle="#f3d9ad";c.font="900 "+Math.max(6,8*scale)+"px Arial";c.textAlign="center";c.fillText("ГРУЗ",x,y-9*scale);
        } else if (item.type === "roofGap" && superMode) {
            c.shadowColor="#ff8c56";c.shadowBlur=reduced?0:8*scale;
            c.fillStyle="#273840";c.strokeStyle="#8ffff0";c.lineWidth=2*scale;
            trainRoundRectPath(c,x-27*scale,y-24*scale,54*scale,28*scale,4*scale);c.fill();c.stroke();
            c.fillStyle="rgba(2,7,13,.97)";
            trainRoundRectPath(c,x-19*scale,y-19*scale,38*scale,18*scale,2*scale);c.fill();
            c.strokeStyle="rgba(255,174,105,.9)";c.lineWidth=1.2*scale;
            c.beginPath();c.moveTo(x-15*scale,y-10*scale);c.lineTo(x+15*scale,y-10*scale);c.stroke();
        } else if (item.type === "roofCoin") {
            c.translate(x, y - 12 * scale); c.rotate(item.spin);
            c.fillStyle = "#ffd45e"; c.strokeStyle = "#fff4bd"; c.lineWidth = 2;
            c.shadowColor = "#ffd45e"; c.shadowBlur = reduced ? 0 : 12 * scale;
            c.beginPath(); c.arc(0, 0, 8 * scale, 0, Math.PI * 2); c.fill(); c.stroke();
            c.restore(); return;
        } else {
            c.shadowColor = "#0c1118"; c.shadowBlur = reduced ? 0 : 8;
            polygon(c, [[x - 25*scale,y], [x - 18*scale,y - 28*scale], [x + 22*scale,y - 31*scale],
                [x + 28*scale,y]], item.type === "roofGap" ? "#101820" : "#78634e",
                item.type === "roofGap" ? "#ffb37d" : "#e7d0b0", 2 * scale);
        }
        c.restore();
    }
    function drawPowerup(c, item) {
        var z = clamp(item.z, 0, 1.05), x = laneX(item.lane, z), y = depthY(z) - 20 - z * 12;
        var r = 8 + z * 8;
        var colors = { magnet: "#ffcf65", boots: "#9dffce", jetpack: "#9deaff", board: "#d7b7ff" };
        var letters = { magnet: "M", boots: "↑", jetpack: "✦", board: "◆" };
        var labels = { magnet: "МАГНИТ", boots: "БОТИНКИ", jetpack: "РАНЕЦ", board: "ЩИТ" };
        var color = colors[item.type] || "#ffffff";
        c.save(); c.translate(x, y); c.rotate(Math.sin(item.spin) * 0.12);
        c.shadowColor = color; c.shadowBlur = reduced ? 0 : 15;
        c.fillStyle = "rgba(6,13,22,.94)"; c.strokeStyle = color; c.lineWidth = 2;
        c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill(); c.stroke();
        c.shadowBlur = 0; c.fillStyle = "#ffffff"; c.font = "900 " + Math.max(9, r) + "px Arial";
        c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(letters[item.type] || "?", 0, 1);
        c.fillStyle = color; c.font = "900 " + Math.max(6, 7 + z * 2) + "px Arial";
        c.textBaseline = "top"; c.fillText(labels[item.type] || "УСИЛЕНИЕ", 0, r + 5);
        c.restore();
    }
    function drawActivePowerupFx(c, x, y, now) {
        if (jetpackLeft > 0) {
            c.save();
            c.globalAlpha = 0.85;
            c.strokeStyle = "#9deaff"; c.lineWidth = 3;
            c.shadowColor = "#72dcff"; c.shadowBlur = reduced ? 0 : 12;
            for (var side = -1; side <= 1; side += 2) {
                c.beginPath(); c.moveTo(x + side * 8, y + 12);
                c.lineTo(x + side * 10 + Math.sin(now / 40 + side) * 3, y + 45 + Math.abs(Math.sin(now / 31 + side * 2)) * 8);
                c.stroke();
            }
            c.restore();
        }
        if (superJumpLeft > 0) {
            c.save();
            c.globalAlpha = 0.75;
            c.strokeStyle = "#a8ffc8"; c.lineWidth = 2;
            c.shadowColor = "#70ffab"; c.shadowBlur = reduced ? 0 : 10;
            for (var boot = -1; boot <= 1; boot += 2) {
                c.beginPath();
                c.moveTo(x + boot * 13, y + 13);
                c.lineTo(x + boot * 18, y + 22 + Math.sin(now / 75) * 3);
                c.lineTo(x + boot * 9, y + 24);
                c.stroke();
            }
            c.restore();
        }
        if (hoverboardCharges > 0 || hoverboardLeft > 0) {
            c.save(); c.translate(x, y + 24);
            c.rotate(Math.sin(now / 90) * 0.08);
            c.fillStyle = "#3e86c7"; c.strokeStyle = "#d6f4ff"; c.lineWidth = 2;
            c.shadowColor = "#8cddff"; c.shadowBlur = reduced ? 0 : 10;
            c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(0, -9, 26, 0);
            c.quadraticCurveTo(0, 12, -26, 0); c.fill(); c.stroke();
            c.restore();
        }
        if (magnetLeft > 0) {
            c.save(); c.globalAlpha = 0.45;
            c.strokeStyle = "#ffd76e"; c.lineWidth = 1.5;
            c.beginPath(); c.arc(x, y, 34 + Math.sin(now / 80) * 3, 0, Math.PI * 2); c.stroke();
            c.restore();
        }
    }
    function drawJumpCue(c, x, y, now) {
        if (jumpLeft <= 0) return;
        var ratio = clamp(jumpHeightCurrent / Math.max(1, jumpBaseHeight), 0, 1);
        c.save();
        c.globalAlpha = 0.72 + ratio * 0.2;
        c.strokeStyle = "#aeeaff";
        c.lineWidth = 2;
        c.shadowColor = "#6fdcff";
        c.shadowBlur = reduced ? 0 : 9;
        c.beginPath();
        c.ellipse(x, y + 16, 17 + ratio * 7, 5 + ratio * 2, 0, 0, Math.PI * 2);
        c.stroke();
        c.shadowBlur = 0;
        c.fillStyle = "#e6fbff";
        c.font = "900 9px Arial";
        c.textAlign = "center";
        c.fillText("↑ ПРЫЖОК", x, y - 25 - Math.sin(now / 75) * 2);
        c.restore();
    }
    function draw(c) {
        if (!active || !c) return;
        var now = clock();
        c.save();
        drawTunnel(c, now);

        // Distant dust and light streaks add speed without heavy particle work.
        for (var d = 0; d < 9; d++) {
            var depth = (d * 0.137 + trackOffset * 0.42) % 1;
            var y = 120 + depth * 330;
            var x = (d * 67 + elapsed * (18 + d * 1.8)) % 430 - 15;
            c.fillStyle = "rgba(235,192,139," + (0.08 + depth * 0.16) + ")";
            c.fillRect(x, y, 1 + depth * 2, 2 + depth * 6);
        }
        var sorted = obstacles.slice().sort(function (a, b) { return a.z - b.z; });
        for (var o = 0; o < sorted.length; o++) drawObstacle(c, sorted[o]);
        if (trainRideLeft > 0 || trainRideVisualLeft > 0) drawMountedTrainConsist(c, now);
        for (var di = 0; di < debris.length; di++) drawDebris(c, debris[di]);
        for (var ci = 0; ci < coins.length; ci++) drawCoin(c, coins[ci]);
        for (var pui = 0; pui < powerups.length; pui++) drawPowerup(c, powerups[pui]);

        // The base arena renderer draws the original textured Living Stone model.
        // This runner only reads its position, so the boss is never duplicated or given limbs.
        var stoneX = livingStoneBoss.x;
        var stoneY = livingStoneBoss.y;
        if (!starAid && !introFinished && introElapsed < introDuration) {
            drawBubble(c, stoneX, stoneY - 62, "ПОЙМАЙ МЕНЯ!", "#ff9b79", 174);
        }

        var px = livingStonePlayer.x, py = livingStonePlayer.y;
        if (trainRideLeft > 0) {
            // The mounted train in "obstacles" is the actual platform beneath the runner.
            for (var rhi = 0; rhi < roofObstacles.length; rhi++) drawRoofObstacle(c, roofObstacles[rhi], now);
        }
        var introStar = !introFinished && starAid;
        var introT = introElapsed;
        if (starAid) {
            var arrival = easeOut((introT - 380) / 1200);
            var starX = -44 + (px + 44) * arrival;
            var starY = 300 + (py - 332) * arrival - Math.sin(arrival * Math.PI) * 34;
            var morph = introFinished ? 1 : easeOut((introT - 2450) / 1450);
            var carY = py + 12;
            var trainMounted = trainRideLeft > 0 || trainDropLeft > 0;
            if (!trainMounted) drawWaystarCar(c, px, carY, morph, now);
            if (introStar && morph < 0.98 && typeof window.MBDrawWaystarCompanion === "function") {
                var starSize = 34 * (1 - morph * 0.5);
                window.MBDrawWaystarCompanion(starX, starY, starSize);
                if (introT > 1150 && introT < 3300) {
                    drawBubble(c, clamp(starX + 100, 175, 265), starY - 70,
                        "Я ПРИШЛА ВЕРНУТЬ ДОЛГ!", "#aeeaff", 232);
                }
                if (introT > 2600 && introT < 3900) {
                    c.save();
                    c.globalAlpha = 1 - morph;
                    c.strokeStyle = "rgba(184,242,255,.88)";
                    c.lineWidth = 2;
                    c.shadowColor = "#9deaff";
                    c.shadowBlur = reduced ? 0 : 16;
                    for (var ray = 0; ray < 8; ray++) {
                        var ra = now / 170 + ray * Math.PI / 4;
                        c.beginPath();
                        c.moveTo(starX + Math.cos(ra) * 16, starY + Math.sin(ra) * 16);
                        c.lineTo(px + Math.cos(ra) * 58, carY + Math.sin(ra) * 58);
                        c.stroke();
                    }
                    c.restore();
                }
            }
            // After the transformation, the car itself is Waystar. Do not draw a second floating Star model.
            var jumpProgress = introFinished ? 1 : easeOut((introT - 3650) / 1050);
            var jumpArc = introStar ? Math.sin(jumpProgress * Math.PI) * 56 : 0;
            var heroY = trainMounted ? py : (introFinished ? py - 5 : py - (introStar ? jumpArc + jumpProgress * 8 : 8));
            if (introStar && introT < 3650) heroY = py;
            c.save();
            c.globalAlpha = 0.38;
            c.fillStyle = "#05080b";
            c.beginPath(); c.ellipse(px, 441, 24, 5, 0, 0, Math.PI * 2); c.fill();
            c.restore();
            drawActualRunnerHeart(c, px, heroY, true, slideLeft > 0, jumpLeft > 0, jetpackLeft > 0);
            drawJumpCue(c, px, heroY, now);
            if (introStar && introT >= 3650 && introT < 5100) {
                c.save();
                c.globalAlpha = 0.7;
                c.strokeStyle = "#e7fbff";
                c.lineWidth = 2;
                c.beginPath();
                c.moveTo(px - 3, heroY + 5);
                c.quadraticCurveTo(px - 28, heroY - 18, px - 14, py + 20);
                c.stroke();
                c.restore();
                if (introT > 4200) drawBubble(c, px, py - 100, "ЗАПРЫГНУЛ! ПОЕХАЛИ!", "#b4ecff", 210);
            }
        } else {
            c.save();
            c.globalAlpha = jumpLeft > 0 ? 0.24 : 0.42;
            c.fillStyle = "#05080b";
            c.beginPath(); c.ellipse(laneX(laneVisual, 0.98), 439, 19 + (jumpLeft > 0 ? 10 : 0), 5, 0, 0, Math.PI*2); c.fill();
            c.restore();
            drawActualRunnerHeart(c, px, py, false, slideLeft > 0, jumpLeft > 0, jetpackLeft > 0);
            drawJumpCue(c, px, py, now);

            if (!introFinished && introElapsed > 450) {
                drawBubble(c, 200, 325, "ЛАДНО... ДОГОНЮ САМ.", "#ffb7a2", 214);
            }
        }

        if (jetpackLeft > 0 || magnetLeft > 0 || hoverboardCharges > 0 || hoverboardLeft > 0) {
            drawActivePowerupFx(c, px, py, now);
        }
        if (trainRideLeft > 0) {
            c.save();
            c.fillStyle = "rgba(255,225,145,.95)";
            c.font = "900 10px Arial"; c.textAlign = "center";
            c.fillText("НА КРЫШЕ ПОЕЗДА!", px, py - 34);
            c.restore();
        }
        // A visible low-to-ground squash, forward lean and dust trail makes the down-swipe readable.
        if (slidePose > 0.05) {
            c.save();
            c.globalAlpha = 0.48 * slidePose;
            c.strokeStyle = "#c9e6f3"; c.lineWidth = 2;
            for (var sl = 0; sl < 4; sl++) {
                var sx = px - 30 - sl * 8;
                var sy = py + 8 + sl * 5;
                c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx - 23 - sl * 4, sy + 2); c.stroke();
            }
            c.fillStyle = "rgba(205,224,234,.65)";
            for (var dust = 0; dust < 5; dust++) {
                var dx = px - 24 - dust * 9;
                var dy = py + 18 + Math.sin(now / 35 + dust) * 7;
                c.beginPath(); c.arc(dx, dy, 2 + (dust % 2), 0, Math.PI * 2); c.fill();
            }
            c.restore();
        }
        if (starAid) {
            c.save();
            c.strokeStyle = starGuard ? "rgba(255,226,143,.9)" : "rgba(255,214,115,.28)";
            c.lineWidth = 2;
            c.beginPath(); c.arc(px, py + 3, 25 + Math.sin(now / 110) * 3, 0, Math.PI*2); c.stroke();
            if (starFlash > 0) {
                c.strokeStyle = "rgba(255,230,140," + Math.min(1, starFlash / 9) + ")";
                c.lineWidth = 3; c.shadowColor = "#ffcf52"; c.shadowBlur = reduced ? 0 : 12;
                c.beginPath(); c.moveTo(px + 20, py - 8); c.lineTo(livingStoneBoss.x, livingStoneBoss.y + 20); c.stroke();
            }
            c.restore();
        }

        // Timer, progress and small coin counter.
        var remain = Math.max(0, DURATION - elapsed);
        var totalSec = Math.floor(remain / 1000);
        var min = Math.floor(totalSec / 60), sec = totalSec % 60;
        var cs = Math.floor(remain % 1000 / 10);
        c.save();
        c.fillStyle = "rgba(8,13,19,.82)"; c.fillRect(108, 12, 184, 34);
        c.strokeStyle = starAid ? "#f2cf70" : "#bd8060"; c.lineWidth = 1.5; c.strokeRect(108, 12, 184, 34);
        c.textAlign = "center"; c.textBaseline = "middle";
        c.fillStyle = "#ffe7bd"; c.font = "bold 16px monospace";
        c.fillText(String(min).padStart(2, "0") + ":" + String(sec).padStart(2, "0") + ":" + String(cs).padStart(2, "0"), 200, 29);
        c.fillStyle = "rgba(0,0,0,.55)"; c.fillRect(108, 51, 184, 5);
        c.fillStyle = starAid ? "#f7cf70" : "#ee8056"; c.fillRect(108, 51, 184 * (elapsed / DURATION), 5);
        c.fillStyle = "rgba(8,13,19,.86)"; c.fillRect(126, 61, 148, 25);
        c.strokeStyle = starAid ? "#9deaff" : "#ee8056"; c.lineWidth = 1; c.strokeRect(126, 61, 148, 25);
        c.textAlign = "center"; c.textBaseline = "middle"; c.font = "bold 10px monospace"; c.fillStyle = "#e8f1ff";
        c.fillText("ЖИЗНИ", 163, 73);
        c.font = "bold 17px sans-serif"; c.fillStyle = "#ff6262";
        c.fillText("♥".repeat(chaseLives) + "♡".repeat(3 - chaseLives), 226, 73);
        if (isChaseModerator()) {
            c.fillStyle = "rgba(6,34,48,.94)";
            c.fillRect(300, 57, 96, 32);
            c.strokeStyle = "#7ceaff"; c.lineWidth = 1.6;
            c.strokeRect(300, 57, 96, 32);
            c.fillStyle = "#baf5ff"; c.font = "900 9px Arial";
            c.textAlign = "center"; c.textBaseline = "middle";
            c.fillText("ПРОПУСТИТЬ", 348, 68);
            c.fillStyle = "#e8fbff"; c.font = "bold 8px Arial";
            c.fillText("ПОГОНЮ", 348, 79);
        }
        c.textAlign = "left"; c.textBaseline = "alphabetic"; c.font = "bold 11px monospace"; c.fillStyle = "#ffe7b0";
        c.fillText("✦ " + coinCount + "   SCORE " + Math.floor(score), 14, 27);
        c.textAlign = "right"; c.fillStyle = "#e5d8cc";
        c.fillText(starAid ? "ПУТЕВОДНАЯ ЗВЕЗДА РЯДОМ" : "КАМЕНЬ ДОГОНЯЕТ", 386, 27);
        var activeLabels = [];
        if (magnetLeft > 0) activeLabels.push("МАГНИТ " + Math.ceil(magnetLeft) + "с");
        if (superJumpLeft > 0) activeLabels.push("БОТИНКИ " + Math.ceil(superJumpLeft) + "с");
        if (jetpackLeft > 0) activeLabels.push("РАНЕЦ " + Math.ceil(jetpackLeft) + "с");
        if (hoverboardCharges > 0) activeLabels.push("ЩИТ x" + hoverboardCharges);
        c.fillStyle = "rgba(5,12,22,.88)"; c.fillRect(8, 448, 384, 23);
        c.strokeStyle = "rgba(171,211,230,.56)"; c.lineWidth = 1; c.strokeRect(8, 448, 384, 23);
        c.textAlign = "center"; c.textBaseline = "middle"; c.font = "bold 9px Arial";
        c.fillStyle = activeLabels.length ? "#f5f5f5" : "#b8c9d5";
        c.fillText(activeLabels.length ? activeLabels.join("  •  ") : "УСИЛЕНИЯ: МАГНИТ · БОТИНКИ · РАНЕЦ · ЩИТ", 200, 460);
        c.textAlign = "center"; c.font = "bold 10px monospace"; c.fillStyle = "rgba(255,255,255,.82)";
        c.fillText(starAid ? "← / → ПОЛОСА     ↑ ПРЫЖОК     ↓ РЫВОК ВНИЗ" : "← / → ПОЛОСА     ↑ ПРЫЖОК     ↓ ПОДКАТ", 200, 486);
        if (elapsed < 4600) {
            var introAlpha = 1 - Math.max(0, elapsed - 2600) / 2000;
            c.globalAlpha = clamp(introAlpha, 0, 1);
            c.fillStyle = "rgba(4,10,18,.86)";
            c.fillRect(42, 91, 316, 48);
            c.strokeStyle = starAid ? "#9deaff" : "#ee8056";
            c.lineWidth = 1.5; c.strokeRect(42, 91, 316, 48);
            c.textAlign = "center"; c.textBaseline = "middle";
            c.fillStyle = starAid ? "#c9f1ff" : "#ffd1c3";
            c.font = "bold 10px monospace";
            c.fillText(starAid ? "ПУТЕВОДНАЯ ЗВЕЗДА" : "КАМЕНЬ УБЕГАЕТ!", 200, 105);
            c.fillStyle = "#ffffff"; c.font = "bold 13px Arial,sans-serif";
            c.fillText(starAid ? "Я ПРИШЛА ВЕРНУТЬ ДОЛГ!" : "ТЕБЕ ПРИДЁТСЯ БЕЖАТЬ САМОМУ!", 200, 125);
            c.textBaseline = "alphabetic";
        }
        c.restore();

        if (damageFlash > 0) {
            c.fillStyle = "rgba(255,65,45," + (damageFlash / 45) + ")";
            c.fillRect(0, 0, 400, 500);
        }
        c.restore();
    }

    function finish(success) {
        if (!active) return;
        active = false;
        introFinished = false;
        trainRideLeft = 0; trainRideObstacle = null; trainDropLeft = 0;
        trainRideTravel = 0; trainBoardingLeft = 0; trainDropStartY = 422; trainBoardingStartY = 422; magnetLeft = 0; superJumpLeft = 0; jetpackLeft = 0;
        hoverboardCharges = 0; hoverboardLeft = 0; boardGuardLeft = 0; slidePose = 0; jumpHeightCurrent = 0; hitGraceLeft = 0; carImpactFlash = 0;
        carDiveLeft = 0; carDiveCooldown = 0; carDiveOffset = 0;
        unbindControls();
        resetArrays();
        if (success !== false && starAid && music && musicAllowed()) {
            musicKeepAlive = true;
            window.__mbLivingStoneChaseMusicPersistent = true;
        } else {
            stopMusic(false);
        }
        window.__mbLivingStoneChaseActive = false;
        window.__mbLivingStoneChaseStarAid = false;
        var wasSuperMode = superMode;
        superMode = false;
        if (wasSuperMode) window.__mbLS2RunnerActive = false;
        var name = document.getElementById("arenaBossName");
        if (name) name.textContent = wasSuperMode ? "🪨 ЖИВОЙ КАМЕНЬ ПРАЙМ" : "ЖИВОЙ КАМЕНЬ";
        var timer = document.getElementById("arenaTimer");
        if (timer) timer.textContent = "∞";
        livingStonePlayer.x = 200; livingStonePlayer.y = wasSuperMode ? 410 : 398;
        livingStoneBoss.x = 200; livingStoneBoss.y = wasSuperMode ? 108 : 110;
        livingStoneBoss.size = wasSuperMode ? 44 : 40;
        livingStoneBoss.vx = wasSuperMode ? (starAid ? -1.25 : 1.15) : 1.5;
        livingStoneBoss.rotation = 0;
        livingStoneAttacks = []; livingStoneBullets = []; livingStoneAttackTimer = 0;
        livingStoneTypeTimer = wasSuperMode ? 160 : 180; livingStoneInvulnTimer = 30;
        livingStoneState = wasSuperMode ? "phase2" : "phase1";
        if (wasSuperMode) {
            window.__mbLS2RunnerActive = false;
            window.__mbLS2PhaseFrames = 0;
            if (success === false) {
                window.__mbLS2GreenPhase = "normal";
                window.__mbLS2AfterChase = false;
            }
        } else {
            try { if (typeof startBattleMusic === "function") startBattleMusic(); } catch (e) {}
        }
        var done = callback; callback = null;
        if (success === false) {
            console.warn("[LS CHASE] Three lives lost; ending the Living Stone attempt.");
            if (wasSuperMode && typeof window.MBLivingStoneSuperNativeDefeat === "function") {
                window.MBLivingStoneSuperNativeDefeat();
            } else if (typeof livingStoneDefeat === "function") {
                livingStoneDefeat();
            }
            return;
        }
        console.log("[LS CHASE] 116-second runner complete; transition to phase 2. Coins:", coinCount);
        if (typeof done === "function") {
            try { done(); } catch (e) { console.error("[LS CHASE] phase transition error", e); }
        }
    }
    function start(options) {
        options = options || {};
        var requestedSuperMode = options.superMode === true;
        // A leftover ordinary chase may still be active from an earlier encounter.
        // Stop that session before starting Prime's chase, otherwise its old Waystar
        // music/configuration survives because of the early active-session return.
        if (active && requestedSuperMode && !superMode) stop();
        if (active) return true;
        if (typeof livingStoneActive === "undefined" || !livingStoneActive ||
            (typeof window !== "undefined" &&
             ((!requestedSuperMode && window.livingStoneSuperActive) ||
              (!requestedSuperMode && window.__mbBossTestMode)))) return false;
        if (requestedSuperMode && !window.livingStoneSuperActive) return false;

        superMode = requestedSuperMode;
        // The vehicle/rescue sequence belongs to Prime only, never to ordinary Stone.
        starAid = requestedSuperMode && (options.starAid === true || debt());
        chaseLives = 3; chaseFailed = false; chaseFailTimer = 0;
        callback = typeof options.onComplete === "function" ? options.onComplete : null;
        reduced = !!(window.MBShouldReduceBossEffects && window.MBShouldReduceBossEffects());
        startedAt = clock(); lastAt = startedAt; elapsed = 0;
        lane = 1; laneVisual = 1; jumpLeft = 0; slideLeft = 0; slidePose = 0;
        spawnClock = 0; powerupClock = 0; roofSpawnClock = 0; trackOffset = 0; distance = 0; coinCount = 0; score = 0; combo = 0; lastHud = -1;
        trainRideLeft = 0; trainRideLane = 1; trainRideObstacle = null; trainDropLeft = 0;
        trainRideTravel = 0; trainRideSpeed = 0.48; trainRideStartZ = 0.93; trainBoardingLeft = 0; trainBoardingStartY = 422; trainDropStartY = 422; trainDropTotal = 0.42;
        jumpTotal = 0.78; jumpBaseHeight = 78; jumpHeightCurrent = 0;
        magnetLeft = 0; superJumpLeft = 0; jetpackLeft = 0; hoverboardCharges = 0; hoverboardLeft = 0; boardGuardLeft = 0;
        hitGraceLeft = 0; carImpactFlash = 0; carDiveLeft = 0; carDiveCooldown = 0; carDiveOffset = 0;
        starGuard = starAid; nextGuard = 7000; nextStrike = 4400;
        starFlash = 0; damageFlash = 0;
        introElapsed = 0;
        introDuration = starAid ? 5450 : 2750;
        introFinished = false;
        resetArrays();

        livingStoneState = "chase";
        finalSceneActive = false;
        qteActive = false; qteCinematicActive = false;
        qteBullets = []; qtePunches = []; qtePlayerTrail = [];
        livingStoneAttacks = []; livingStoneBullets = []; chainExplosionsQueue = [];
        lsModCapsules = []; lsActiveMod = null;
        livingStonePlayer.x = laneX(1, 0.92); livingStonePlayer.y = 422;
        livingStoneBoss.x = 200; livingStoneBoss.y = 160; livingStoneBoss.size = 34;
        window.__mbLivingStoneChaseActive = true;
        window.__mbLivingStoneChaseStarAid = starAid;
        if (superMode) {
            window.__mbLS2RunnerActive = true;
            window.__mbLS2GreenPhase = "chase";
            window.__mbLS2PhaseFrames = 0;
            window.__mbLS2ChaseStarAid = starAid;
        }
        bindControls();

        if (typeof stopQTEMusic === "function") { try { stopQTEMusic(); } catch (e) {} }
        if (starAid || superMode) {
            // Prime chase music reflects the player's old Waystar mercy decision.
            startMusic();
        } else {
            try { if (typeof startBattleMusic === "function") startBattleMusic(); } catch (e) {}
        }
        var name = document.getElementById("arenaBossName");
        if (name) name.textContent = superMode
            ? (starAid ? "ПОГОНЯ • ПРАЙМ И ПУТЕВОДНАЯ ЗВЕЗДА" : "ПОГОНЯ • ЖИВОЙ КАМЕНЬ ПРАЙМ")
            : (starAid ? "ПОГОНЯ • ЖИВОЙ КАМЕНЬ И ПУТЕВОДНАЯ ЗВЕЗДА" : "ПОГОНЯ • ЖИВОЙ КАМЕНЬ");
        var timer = document.getElementById("arenaTimer");
        if (timer) timer.textContent = starAid ? "ПУТЕВОДНАЯ ЗВЕЗДА В ПУТИ..." : "КАМЕНЬ УБЕГАЕТ...";
        active = true;
        console.log("[LS CHASE] animated chase intro started; Waystar car:", starAid);
        return true;
    }
    function stop() {
        if (!active && !music) return;
        active = false;
        introFinished = false;
        introElapsed = 0;
        trainRideLeft = 0; trainRideObstacle = null; trainDropLeft = 0; magnetLeft = 0; superJumpLeft = 0; jetpackLeft = 0;
        hoverboardCharges = 0; hoverboardLeft = 0; boardGuardLeft = 0; slidePose = 0; jumpHeightCurrent = 0; hitGraceLeft = 0; carImpactFlash = 0;
        carDiveLeft = 0; carDiveCooldown = 0; carDiveOffset = 0;
        unbindControls();
        resetArrays();
        stopMusic();
        window.__mbLivingStoneChaseActive = false;
        window.__mbLivingStoneChaseStarAid = false;
        if (superMode) window.__mbLS2RunnerActive = false;
        superMode = false;
        callback = null;
    }

    window.MBStartLivingStoneChase = start;
    window.MBSkipLivingStoneChase = skipForModerator;
    window.MBUpdateLivingStoneChase = update;
    window.MBDrawLivingStoneChase = draw;
    window.MBStopLivingStoneChase = stop;
    window.MBIsLivingStoneChaseActive = function () { return active; };
    window.MBHasLivingStoneWaystarAid = debt;
    window.MBRetryPendingChaseMusic = retryMusic;
    window.MBStartLivingStoneChaseMusic = startMusic;
    window.MBStopLivingStoneChaseMusic = stopMusic;
})();