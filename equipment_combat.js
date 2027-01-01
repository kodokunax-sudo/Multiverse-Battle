// ============================================================
// EQUIPMENT COMBAT v2.5 — Броня работает на всех боссах
// ============================================================
// ★ ФИКС v2.5: УБРАН patchStartArena — больше НЕТ двойного
//              применения бонуса скорости брони
// ============================================================
// Патчит: applyHit (арена), damageLivingStonePlayer, applyWaystarHit, hitPlayer
// Плюс экспортирует applyArmorToBossDamage — используется боссами НАПРЯМУЮ
// ============================================================

(function() {
    'use strict';

    if (window._equipmentCombatLoaded) return;
    window._equipmentCombatLoaded = true;

    // Native DOM GIF sprites are used instead of drawing an animated GIF into
    // canvas: some mobile browsers keep returning the first GIF frame to drawImage.
    var equipmentSwordSlashOverlays = new Set();
    var equipmentSwordSlashCleanupTimer = null;

    function cleanupEquipmentSwordSlashOverlays() {
        var now = (typeof performance !== "undefined" ? performance.now() : Date.now());
        equipmentSwordSlashOverlays.forEach(function(entry) {
            if (!entry || now - entry.lastSeenAt > 180) {
                if (entry && entry.image && entry.image.parentNode) entry.image.parentNode.removeChild(entry.image);
                if (entry && entry.bullet) {
                    entry.bullet._mbSwordSlashOverlay = null;
                    entry.bullet._mbSwordSlashOverlayEntry = null;
                }
                equipmentSwordSlashOverlays.delete(entry);
            }
        });
        if (!equipmentSwordSlashOverlays.size && equipmentSwordSlashCleanupTimer !== null) {
            clearInterval(equipmentSwordSlashCleanupTimer);
            equipmentSwordSlashCleanupTimer = null;
        }
    }

    function drawAnimatedEquipmentSwordSlash(renderCtx, bullet) {
        var canvas = renderCtx && renderCtx.canvas;
        if (!canvas || !document || !document.body) return false;

        var entry = bullet._mbSwordSlashOverlayEntry;
        if (!entry || !entry.image || !entry.image.isConnected) {
            var image = document.createElement("img");
            image.src = "Model/20270101_153155.gif";
            image.alt = "";
            image.draggable = false;
            image.decoding = "async";
            image.setAttribute("aria-hidden", "true");
            image.style.position = "fixed";
            image.style.display = "block";
            image.style.pointerEvents = "none";
            image.style.padding = "0";
            image.style.margin = "0";
            image.style.border = "0";
            image.style.maxWidth = "none";
            image.style.maxHeight = "none";
            image.style.objectFit = "fill";
            image.style.transformOrigin = "center center";
            image.style.zIndex = "20";
            image.style.willChange = "left, top, transform";
            document.body.appendChild(image);

            entry = { image: image, bullet: bullet, lastSeenAt: 0 };
            bullet._mbSwordSlashOverlay = image;
            bullet._mbSwordSlashOverlayEntry = entry;
            equipmentSwordSlashOverlays.add(entry);
            if (equipmentSwordSlashCleanupTimer === null) {
                equipmentSwordSlashCleanupTimer = setInterval(cleanupEquipmentSwordSlashOverlays, 100);
            }
        }

        var rect = canvas.getBoundingClientRect();
        var canvasWidth = Math.max(1, Number(canvas.width) || 400);
        var canvasHeight = Math.max(1, Number(canvas.height) || 500);
        var matrix = typeof renderCtx.getTransform === "function" ? renderCtx.getTransform() : null;
        var localX = Number(bullet.x) || 0;
        var localY = Number(bullet.y) || 0;
        var pixelX = matrix ? matrix.a * localX + matrix.c * localY + matrix.e : localX;
        var pixelY = matrix ? matrix.b * localX + matrix.d * localY + matrix.f : localY;
        var scaleX = matrix ? Math.hypot(matrix.a, matrix.b) : 1;
        var scaleY = matrix ? Math.hypot(matrix.c, matrix.d) : 1;
        var sx = rect.width / canvasWidth;
        var sy = rect.height / canvasHeight;
        var radius = Math.max(18, Math.min(29, Number(bullet.size) || 22));
        var logicalWidth = Math.max(58, Math.min(82, radius * 3.35));
        var aspect = 255 / 283;
        var width = logicalWidth * scaleX * sx;
        var height = logicalWidth * aspect * scaleY * sy;
        var vx = Number(bullet.vx) || 0;
        var vy = Number(bullet.vy) || -1;
        var screenVx = matrix ? matrix.a * vx + matrix.c * vy : vx;
        var screenVy = matrix ? matrix.b * vx + matrix.d * vy : vy;
        var angle = Math.atan2(screenVy, screenVx) + Math.PI / 2;

        entry.image.style.left = (rect.left + pixelX * sx - width / 2) + "px";
        entry.image.style.top = (rect.top + pixelY * sy - height / 2) + "px";
        entry.image.style.width = width + "px";
        entry.image.style.height = height + "px";
        entry.image.style.transform = "rotate(" + angle + "rad)";
        entry.lastSeenAt = (typeof performance !== "undefined" ? performance.now() : Date.now());
        return true;
    }

    function getWeapon() {
        try {
            if (typeof window.getEquipmentData === 'function') {
                let eq = window.getEquipmentData();
                return eq ? eq.weapon : null;
            }
        } catch(e) {}
        return null;
    }

    // Все варианты карточки Джонни получают одинаковые бонусы оружия.
    function isJohnnyMainCard() {
        try {
            var card = typeof window.getMainCard === "function" ? window.getMainCard() : null;
            var name = String(card && card.name || "");
            return /Джонни Джостар|Johnny Joestar/i.test(name);
        } catch (_e) {
            return false;
        }
    }

    function getJohnnyTuskBossMarkState() {
        try {
            return typeof window.MBGetJohnnyTuskBossMarkState === "function"
                ? window.MBGetJohnnyTuskBossMarkState() : null;
        } catch (_e) {
            return null;
        }
    }

    // Only steel balls fired during the first five seconds of this mark inherit it.
    function applyJohnnyTuskMarkToSteelBall(bullet) {
        if (!bullet || bullet.isSteelBall !== true) return false;
        var mark = getJohnnyTuskBossMarkState();
        if (!mark) return false;
        var now = Date.now();
        if (now < Number(mark.startedAt) || now >= Number(mark.startedAt) + 5000) return false;
        bullet._mbJohnnyTuskSteelBallMarkId = Number(mark.id);
        bullet._mbJohnnyTuskSteelBallMarkExpiresAt = Number(mark.expiresAt);
        bullet._mbJohnnyTuskSteelBallMarkExpired = false;
        return true;
    }

    function isJohnnyTuskInfiniteSteelBall(bullet) {
        if (!bullet || bullet.isSteelBall !== true ||
            !(Number(bullet._mbJohnnyTuskSteelBallMarkId) > 0) ||
            bullet._mbJohnnyTuskSteelBallMarkExpired === true) return false;
        var mark = getJohnnyTuskBossMarkState();
        var matches = !!(mark &&
            Number(mark.id) === Number(bullet._mbJohnnyTuskSteelBallMarkId) &&
            Number(mark.expiresAt) === Number(bullet._mbJohnnyTuskSteelBallMarkExpiresAt) &&
            Date.now() < Number(bullet._mbJohnnyTuskSteelBallMarkExpiresAt));
        if (!matches && bullet._mbJohnnyTuskSteelBallMarkExpired !== true) {
            // The mark ending immediately disables all further ricochets for these balls.
            bullet._mbJohnnyTuskSteelBallMarkExpired = true;
            bullet.steelBallBouncesLeft = 0;
        }
        return matches;
    }

    function getSteelBallShootRate(weapon) {
        if (!weapon || (weapon.id !== "steel_ball" && weapon.isSteelBall !== true)) return null;
        return isJohnnyMainCard() ? 18 : 24;
    }
    window.MBGetSteelBallShootRate = getSteelBallShootRate;

    // ============================================================
    // ★ ЗОЛОТОЙ ШАР: отдельный навык оружия «Стальной шар» ★
    // Концентрация растёт за попадания обычного Стального шара.
    // ============================================================
    var mbSteelBallSkillState = { fightKey: "", concentration: 0, goldenBall: null, aiming: false, aimX: 200, aimY: 100, aimStartedAt: 0, slowUntil: 0, targetSelected: false };
    var mbSteelBallSkillSerial = 0;
    var mbSteelBallPointerAim = null;
    var mbSteelBallAimCanvas = null;

    function mbIsSteelBallEquipped() {
        var weapon = getWeapon();
        return !!weapon && (weapon.id === "steel_ball" || weapon.isSteelBall === true);
    }

    function mbGetSteelBallSkillAdapter() {
        var adapter = null;
        try {
            if (typeof window.MBGetWaystarSteelBallSkillState === "function") {
                adapter = window.MBGetWaystarSteelBallSkillState();
                if (adapter && Array.isArray(adapter.bullets)) return adapter;
            }
        } catch (_e) {}
        try {
            if (typeof window.MBGetLivingStoneSteelBallSkillState === "function") {
                adapter = window.MBGetLivingStoneSteelBallSkillState();
                if (adapter && Array.isArray(adapter.bullets)) return adapter;
            }
        } catch (_e) {}
        try {
            if (typeof window.MBGetRWBSteelBallSkillState === "function") {
                adapter = window.MBGetRWBSteelBallSkillState();
                if (adapter && Array.isArray(adapter.bullets)) return adapter;
            }
        } catch (_e) {}
        return null;
    }

    function mbRemoveGoldenSteelBalls(adapter) {
        if (adapter && Array.isArray(adapter.bullets)) {
            for (var i = adapter.bullets.length - 1; i >= 0; i--) {
                if (adapter.bullets[i] && adapter.bullets[i]._mbGoldenSteelBall === true) {
                    adapter.bullets.splice(i, 1);
                }
            }
        }
        mbSteelBallSkillState.goldenBall = null;
        mbSteelBallSkillState.aiming = false;
        mbSteelBallSkillState.aimStartedAt = 0;
        mbSteelBallSkillState.slowUntil = 0;
        mbSteelBallSkillState.targetSelected = false;
        mbSteelBallHideAimMarker();
    }

    function mbSteelBallEncounterEndedWithoutAdapter() {
        var key = String(mbSteelBallSkillState.fightKey || "");
        if (!key) return false;
        if (key === "waystar" || key.indexOf("waystar:") === 0) {
            return typeof window.getWaystarActive === "function" && window.getWaystarActive() === false;
        }
        if (key === "stone" || key === "stoneSuper" || key === "livingStone" ||
            key.indexOf("livingStone:") === 0 || key.indexOf("stoneSuper:") === 0) {
            if (typeof window.getLivingStoneActive === "function" && window.getLivingStoneActive() === false) return true;
            var state = typeof window.getLivingStoneState === "function" ? String(window.getLivingStoneState() || "") : "";
            return state === "victory" || state === "defeat";
        }
        if (key === "rwb" || key.indexOf("rwb:") === 0) {
            if (typeof window.getRWBActive === "function" && window.getRWBActive() === false) return true;
            var rwbState = typeof window.getRWBState === "function" ? String(window.getRWBState() || "") : "";
            return rwbState === "victory" || rwbState === "defeat" || rwbState === "done";
        }
        return false;
    }

    function mbSetSteelBallSkillFight(adapter) {
        var key = String(adapter && adapter.id || "");
        if (!key) return false;
        if (mbSteelBallSkillState.fightKey !== key) {
            mbSteelBallSkillState.fightKey = key;
            mbSteelBallSkillState.concentration = 0;
            mbSteelBallSkillState.goldenBall = null;
            mbSteelBallSkillState.aiming = false;
            mbSteelBallSkillState.aimStartedAt = 0;
            mbSteelBallSkillState.slowUntil = 0;
            mbSteelBallSkillState.targetSelected = false;
            mbSteelBallHideAimMarker();
        }
        return true;
    }

    function mbSteelBallGetAimCanvasPoint(event) {
        var target = event && event.target;
        var canvas = target && target.tagName === "CANVAS" ? target :
            (target && typeof target.closest === "function" ? target.closest("canvas") : null);
        if (!canvas || typeof canvas.getBoundingClientRect !== "function") return null;
        var rect = canvas.getBoundingClientRect();
        if (!(rect.width > 0) || !(rect.height > 0)) return null;
        var logicalWidth = Number(canvas.width) || 400;
        var logicalHeight = Number(canvas.height) || 500;
        return {
            x: Math.max(0, Math.min(logicalWidth, (Number(event.clientX) - rect.left) * logicalWidth / rect.width)),
            y: Math.max(0, Math.min(logicalHeight, (Number(event.clientY) - rect.top) * logicalHeight / rect.height)),
            clientX: Number(event.clientX) || 0,
            clientY: Number(event.clientY) || 0,
            canvas: canvas
        };
    }

    function mbSteelBallShowAimMarker(clientX, clientY, selected) {
        if (typeof document === "undefined") return;
        var marker = document.getElementById("goldenBallAimMarker");
        if (!marker) {
            marker = document.createElement("div");
            marker.id = "goldenBallAimMarker";
            marker.setAttribute("aria-hidden", "true");
            marker.style.cssText = "position:fixed;z-index:2147483000;width:30px;height:30px;margin:-15px 0 0 -15px;border:2px solid #ffe18a;border-radius:50%;box-sizing:border-box;pointer-events:none;display:none;filter:drop-shadow(0 0 5px #ffbd38);";
            marker.innerHTML = "<span style='position:absolute;left:50%;top:-7px;height:42px;width:1px;background:#ffe18a;transform:translateX(-50%);'></span><span style='position:absolute;top:50%;left:-7px;width:42px;height:1px;background:#ffe18a;transform:translateY(-50%);'></span><span style='position:absolute;left:50%;top:50%;width:4px;height:4px;background:#fff2b7;border-radius:50%;transform:translate(-50%,-50%);'></span>";
            (document.body || document.documentElement).appendChild(marker);
        }
        marker.style.left = clientX + "px";
        marker.style.top = clientY + "px";
        marker.style.borderColor = selected ? "#fff4ba" : "#ffe18a";
        marker.style.filter = selected ? "drop-shadow(0 0 8px #fff0a0)" : "drop-shadow(0 0 5px #ffbd38)";
        marker.style.display = "block";
    }

    function mbSteelBallShowAimMarkerAtPoint(x, y) {
        if (typeof document === "undefined") return;
        var canvas = mbSteelBallAimCanvas;
        if (!canvas || !canvas.parentNode || typeof canvas.getBoundingClientRect !== "function") {
            canvas = document.getElementById("arenaCanvas");
        }
        if (!canvas || typeof canvas.getBoundingClientRect !== "function") {
            mbSteelBallHideAimMarker();
            return;
        }
        var rect = canvas.getBoundingClientRect();
        if (!(rect.width > 0) || !(rect.height > 0)) {
            mbSteelBallHideAimMarker();
            return;
        }
        mbSteelBallAimCanvas = canvas;
        var logicalWidth = Number(canvas.width) || 400;
        var logicalHeight = Number(canvas.height) || 500;
        var clientX = rect.left + Math.max(0, Math.min(logicalWidth, Number(x) || 0)) * rect.width / logicalWidth;
        var clientY = rect.top + Math.max(0, Math.min(logicalHeight, Number(y) || 0)) * rect.height / logicalHeight;
        mbSteelBallShowAimMarker(clientX, clientY, mbSteelBallSkillState.targetSelected);
    }

    function mbSteelBallHideAimMarker() {
        if (typeof document === "undefined") return;
        var marker = document.getElementById("goldenBallAimMarker");
        if (marker) marker.style.display = "none";
    }

    function mbSteelBallSelectAimTarget() {
        if (mbSteelBallSkillState.targetSelected) return false;
        mbSteelBallSkillState.targetSelected = true;
        mbSteelBallShowAimMarkerAtPoint(mbSteelBallSkillState.aimX, mbSteelBallSkillState.aimY);
        if (typeof window.showFloatingText === "function") {
            try { window.showFloatingText("🎯 ЦЕЛЬ ВЫБРАНА · НАЖМИ ЕЩЁ РАЗ ДЛЯ ВЫСТРЕЛА", "#ffe18a"); } catch (_e) {}
        }
        mbUpdateSteelBallSkillUI();
        return true;
    }

    function mbSteelBallCancelAim(showMessage) {
        if (!mbSteelBallSkillState.aiming) return false;
        mbSteelBallSkillState.aiming = false;
        mbSteelBallSkillState.aimStartedAt = 0;
        mbSteelBallSkillState.slowUntil = 0;
        mbSteelBallSkillState.targetSelected = false;
        mbSteelBallHideAimMarker();
        if (showMessage && typeof window.showFloatingText === "function") {
            try { window.showFloatingText("ПРИЦЕЛ ЗОЛОТОГО ШАРА ОТМЕНЁН", "#d9c58b"); } catch (_e) {}
        }
        mbUpdateSteelBallSkillUI();
        return true;
    }

    function mbSteelBallLaunchAt(adapter, targetX, targetY) {
        var weapon = getWeapon();
        if (!adapter || !Array.isArray(adapter.bullets) ||
            !weapon || (weapon.id !== "steel_ball" && weapon.isSteelBall !== true) ||
            !mbSteelBallSkillState.aiming || !mbSteelBallSkillState.targetSelected || mbSteelBallSkillState.concentration < 100) return false;

        mbSetSteelBallSkillFight(adapter);
        if (mbSteelBallSkillState.goldenBall || adapter.bullets.some(function (bullet) {
            return bullet && bullet._mbGoldenSteelBall === true;
        })) return false;

        var x = Number(adapter.playerX), y = Number(adapter.playerY);
        if (!Number.isFinite(x)) x = 200;
        if (!Number.isFinite(y)) y = 450;
        var escapeMuzzle = null;
        try {
            if (typeof window.MBJohnnyTuskEscapeGetProjectileMuzzle === "function") {
                escapeMuzzle = window.MBJohnnyTuskEscapeGetProjectileMuzzle();
            }
        } catch (_e) {}
        if (escapeMuzzle) {
            x = Number(escapeMuzzle.x);
            y = Number(escapeMuzzle.y) + 14;
        }
        var tx = Math.max(0, Math.min(400, Number(targetX) || 0));
        var ty = Math.max(0, Math.min(500, Number(targetY) || 0));
        var dx = tx - x, dy = ty - (y - 14);
        var length = Math.hypot(dx, dy);
        if (!(length > 8)) {
            if (typeof window.showFloatingText === "function") window.showFloatingText("Выбери точку подальше от игрока", "#ffd77a");
            return false;
        }

        var speed = 13;
        var projectile = {
            x: x,
            y: y - 14,
            vx: dx / length * speed,
            vy: dy / length * speed,
            size: 13,
            life: Infinity,
            range: null,
            color: "#ffd700",
            damage: Math.max(1, 4 * (Number(weapon.damageMult) || 1)),
            isBlue: false,
            weaponId: "steel_ball",
            isPlayerProjectile: true,
            isSteelBall: true,
            _mbGoldenSteelBall: true,
            _mbGoldenBallFightKey: String(adapter.id || ""),
            _mbGoldenBallOutsideArena: false,
            steelBallBouncesLeft: 0,
            steelBallHitCooldown: 0,
            knockback: Math.max(24, Number(weapon.knockback) || 36),
            rotation: Math.random() * Math.PI * 2,
            _steelBallLastCheckX: x,
            _steelBallLastCheckY: y - 14,
            trail: []
        };
        if (typeof adapter.prepareGoldenBall === "function") {
            try { adapter.prepareGoldenBall(projectile, weapon); } catch (_e) {}
        }
        adapter.bullets.push(projectile);
        mbSteelBallSkillState.goldenBall = projectile;
        mbSteelBallSkillState.concentration = 0;
        mbSteelBallSkillState.aiming = false;
        mbSteelBallSkillState.aimStartedAt = 0;
        mbSteelBallSkillState.slowUntil = 0;
        mbSteelBallSkillState.targetSelected = false;
        mbSteelBallHideAimMarker();
        mbSteelBallSkillSerial++;
        if (typeof window.playArenaSound === "function") {
            try { window.playArenaSound(980, "triangle", 0.16, 0.18); } catch (_e) {}
        }
        if (typeof window.showFloatingText === "function") {
            try { window.showFloatingText("🟡 ЗОЛОТОЙ ШАР!", "#ffd84d"); } catch (_e) {}
        }
        mbUpdateSteelBallSkillUI();
        return true;
    }

    function mbUpdateSteelBallSkillUI() {
        if (typeof document === "undefined") return;
        var button = document.getElementById("goldenBallSkillBtn");
        var hud = document.getElementById("goldenBallSkillHud");
        var fill = document.getElementById("goldenBallConcentrationFill");
        var value = document.getElementById("goldenBallConcentrationValue");
        var adapter = mbGetSteelBallSkillAdapter();

        if (!adapter) {
            // A boss can temporarily replace its combat context during a phase hand-off.
            // Preserve the projectile and the charge unless the encounter really ended.
            if (mbSteelBallEncounterEndedWithoutAdapter()) {
                mbRemoveGoldenSteelBalls(null);
                mbSteelBallSkillState.fightKey = "";
                mbSteelBallSkillState.concentration = 0;
            }
            if (button) button.style.display = "none";
            if (hud) hud.style.display = "none";
            return;
        }

        mbSetSteelBallSkillFight(adapter);
        if (adapter.ended === true || Number(adapter.playerHp) <= 0) {
            mbRemoveGoldenSteelBalls(adapter);
            mbSteelBallSkillState.concentration = 0;
            mbSteelBallSkillState.fightKey = "";
            if (button) button.style.display = "none";
            if (hud) hud.style.display = "none";
            return;
        }

        // Boss phases can replace or empty their projectile arrays. Reattach the same
        // object every frame: it is never recreated, refunded, or reset by a phase swap.
        if (mbSteelBallSkillState.goldenBall &&
            adapter.bullets.indexOf(mbSteelBallSkillState.goldenBall) === -1) {
            mbSteelBallSkillState.goldenBall.life = Infinity;
            mbSteelBallSkillState.goldenBall._mbGoldenSteelBall = true;
            adapter.bullets.push(mbSteelBallSkillState.goldenBall);
        } else if (!mbSteelBallSkillState.goldenBall) {
            for (var existingIndex = 0; existingIndex < adapter.bullets.length; existingIndex++) {
                if (adapter.bullets[existingIndex] && adapter.bullets[existingIndex]._mbGoldenSteelBall === true) {
                    mbSteelBallSkillState.goldenBall = adapter.bullets[existingIndex];
                    break;
                }
            }
        }

        var available = mbIsSteelBallEquipped();
        if (button) button.style.display = available ? "inline-flex" : "none";
        if (hud) hud.style.display = available ? "block" : "none";
        if (!available) return;

        var charge = Math.max(0, Math.min(100, Number(mbSteelBallSkillState.concentration) || 0));
        var activeBall = !!mbSteelBallSkillState.goldenBall || adapter.bullets.some(function (bullet) {
            return bullet && bullet._mbGoldenSteelBall === true;
        });
        if (fill) fill.style.width = charge + "%";
        if (value) value.textContent = charge.toFixed(2) + "%";
        if (button) {
            button.disabled = charge < 100 || activeBall;
            var goldenAimSlowActive = mbSteelBallSkillState.aiming && Date.now() < Number(mbSteelBallSkillState.slowUntil || 0);
            button.textContent = activeBall
                ? "🟡 ЗОЛОТОЙ ШАР · АКТИВЕН"
                : (mbSteelBallSkillState.aiming
                    ? (mbSteelBallSkillState.targetSelected
                        ? "✅ ЦЕЛЬ ВЫБРАНА · НАЖМИ ЕЩЁ РАЗ"
                        : (goldenAimSlowActive ? "🎯 ПРИЦЕЛ · ЗАМЕДЛЕНИЕ ×0,5" : "🎯 ВЫБЕРИ ЦЕЛЬ НА АРЕНЕ"))
                    : (charge >= 100 ? "🟡 ЗОЛОТОЙ ШАР [F] · ГОТОВ" : "🟡 ЗОЛОТОЙ ШАР [F] · " + charge.toFixed(2) + "%"));
            button.style.background = mbSteelBallSkillState.aiming
                ? "linear-gradient(135deg,#ffe68a,#b87516)"
                : (charge >= 100 && !activeBall
                    ? "linear-gradient(135deg,#ffe68a,#b87516)"
                    : "linear-gradient(135deg,#87672d,#493516)");
            button.style.animation = charge >= 100 && !activeBall ? "superPulse 1.8s infinite" : "none";
            button.title = mbSteelBallSkillState.aiming
                ? "Первое нажатие выбирает цель, второе запускает Золотой шар. WASD / стрелки двигают прицел, Enter подтверждает, Escape отменяет. Первые 1,5 секунды время замедлено в 2 раза."
                : "Попадания обычным Стальным шаром заряжают шкалу на 5%. При 100% нажми F, выбери точку на арене и нажми ещё раз для выстрела.";
        }
    }

    window.MBUpdateSteelBallSkillUI = mbUpdateSteelBallSkillUI;
    window.MBGetGoldenSteelBall = function () { return mbSteelBallSkillState.goldenBall; };
    window.MBGetGoldenSteelBallAimState = function () {
        return mbSteelBallSkillState.aiming ? {
            slowUntil: Number(mbSteelBallSkillState.slowUntil) || 0,
            startedAt: Number(mbSteelBallSkillState.aimStartedAt) || 0,
            targetSelected: mbSteelBallSkillState.targetSelected === true
        } : null;
    };

    window.MBSteelBallRegisterConcentration = function (bullet, amount) {
        if (!bullet || bullet.isSteelBall !== true || bullet._mbGoldenSteelBall === true ||
            mbSteelBallSkillState.goldenBall || !mbIsSteelBallEquipped()) return false;
        var adapter = mbGetSteelBallSkillAdapter();
        if (!adapter || adapter.ended === true || Number(adapter.playerHp) <= 0) return false;
        mbSetSteelBallSkillFight(adapter);
        var gain = Math.max(0, Number(amount) || 5) / 20;
        // Джонни вдвое быстрее накапливает концентрацию для Золотого шара.
        if (isJohnnyMainCard()) gain *= 2;
        var previous = Number(mbSteelBallSkillState.concentration) || 0;
        mbSteelBallSkillState.concentration = Math.min(100, previous + gain);
        mbUpdateSteelBallSkillUI();
        return mbSteelBallSkillState.concentration > previous;
    };

    // Called only after the boss handler confirms that player HP actually decreased.
    window.MBSteelBallRegisterDamageTaken = function () {
        if (!mbIsSteelBallEquipped()) return false;
        var adapter = mbGetSteelBallSkillAdapter();
        if (!adapter || adapter.ended === true || !(Number(adapter.playerHp) > 0)) return false;
        mbSetSteelBallSkillFight(adapter);
        var previous = Math.max(0, Number(mbSteelBallSkillState.concentration) || 0);
        if (previous <= 0) return false;
        mbSteelBallSkillState.concentration = Math.max(0, previous - 5);
        if (mbSteelBallSkillState.aiming && mbSteelBallSkillState.concentration < 100) {
            mbSteelBallCancelAim(false);
        } else {
            mbUpdateSteelBallSkillUI();
        }
        try {
            if (typeof window.showFloatingText === "function") {
                window.showFloatingText("🟡 КОНЦЕНТРАЦИЯ -5%", "#ffb36b");
            }
        } catch (_e) {}
        return true;
    };

    window.useGoldenSteelBallSkill = function () {
        var weapon = getWeapon();
        var adapter = mbGetSteelBallSkillAdapter();
        if (!weapon || (weapon.id !== "steel_ball" && weapon.isSteelBall !== true) ||
            !adapter || adapter.ended === true || Number(adapter.playerHp) <= 0) return false;

        mbSetSteelBallSkillFight(adapter);
        if (mbSteelBallSkillState.goldenBall || mbSteelBallSkillState.concentration < 100) return false;
        if (mbSteelBallSkillState.aiming) return mbSteelBallCancelAim(true);

        var now = Date.now();
        var lastPointer = mbSteelBallPointerAim && now - mbSteelBallPointerAim.at < 1600
            ? mbSteelBallPointerAim : null;
        if (lastPointer) {
            mbSteelBallSkillState.aimX = lastPointer.x;
            mbSteelBallSkillState.aimY = lastPointer.y;
            mbSteelBallAimCanvas = lastPointer.canvas || null;
        } else {
            var bossX = Number(adapter.bossX);
            var bossY = Number(adapter.bossY);
            mbSteelBallSkillState.aimX = Number.isFinite(bossX) ? bossX : (Number(adapter.playerX) || 200);
            mbSteelBallSkillState.aimY = Number.isFinite(bossY) ? bossY : Math.max(45, (Number(adapter.playerY) || 450) - 120);
        }
        mbSteelBallSkillState.aiming = true;
        mbSteelBallSkillState.aimStartedAt = now;
        mbSteelBallSkillState.slowUntil = now + 1500;
        mbSteelBallSkillState.targetSelected = false;
        mbSteelBallShowAimMarkerAtPoint(mbSteelBallSkillState.aimX, mbSteelBallSkillState.aimY);
        if (typeof window.showFloatingText === "function") {
            try { window.showFloatingText("🎯 КОСНИСЬ АРЕНЫ ДЛЯ ВЫБОРА ЦЕЛИ · ЕЩЁ РАЗ ДЛЯ ВЫСТРЕЛА", "#ffe18a"); } catch (_e) {}
        }
        mbUpdateSteelBallSkillUI();
        return true;
    };

    if (typeof window !== "undefined" && !window.__mbGoldenSteelBallAimBound) {
        window.__mbGoldenSteelBallAimBound = true;
        window.__mbGoldenSteelBallAimHandledUntil = 0;
        window.addEventListener("click", function (event) {
            if (Date.now() > Number(window.__mbGoldenSteelBallAimHandledUntil || 0)) return;
            var target = event && event.target;
            var canvas = target && target.tagName === "CANVAS" ? target :
                (target && typeof target.closest === "function" ? target.closest("canvas") : null);
            if (!canvas) return;
            if (event.cancelable) event.preventDefault();
            if (event.stopImmediatePropagation) event.stopImmediatePropagation();
            if (event.stopPropagation) event.stopPropagation();
        }, true);

        window.addEventListener("pointermove", function (event) {
            var point = mbSteelBallGetAimCanvasPoint(event);
            if (!point) return;
            mbSteelBallPointerAim = { x: point.x, y: point.y, at: Date.now(), canvas: point.canvas };
            if (!mbSteelBallSkillState.aiming) return;
            mbSteelBallSkillState.aimX = point.x;
            mbSteelBallSkillState.aimY = point.y;
            mbSteelBallAimCanvas = point.canvas;
            mbSteelBallShowAimMarker(point.clientX, point.clientY, mbSteelBallSkillState.targetSelected);
        }, true);

        window.addEventListener("pointerdown", function (event) {
            if (!mbSteelBallSkillState.aiming || !event || (event.button !== undefined && event.button !== 0)) return;
            var point = mbSteelBallGetAimCanvasPoint(event);
            if (!point) return;
            var adapter = mbGetSteelBallSkillAdapter();
            if (!adapter || adapter.ended === true || Number(adapter.playerHp) <= 0) return;

            window.__mbGoldenSteelBallAimHandledUntil = Date.now() + 700;
            if (event.cancelable) event.preventDefault();
            if (event.stopImmediatePropagation) event.stopImmediatePropagation();
            if (event.stopPropagation) event.stopPropagation();

            mbSteelBallPointerAim = { x: point.x, y: point.y, at: Date.now(), canvas: point.canvas };
            mbSteelBallSkillState.aimX = point.x;
            mbSteelBallSkillState.aimY = point.y;
            mbSteelBallAimCanvas = point.canvas;
            mbSteelBallShowAimMarker(point.clientX, point.clientY, mbSteelBallSkillState.targetSelected);

            if (!mbSteelBallSkillState.targetSelected) {
                mbSteelBallSelectAimTarget();
                return;
            }
            mbSteelBallLaunchAt(adapter, mbSteelBallSkillState.aimX, mbSteelBallSkillState.aimY);
        }, true);

        window.addEventListener("keydown", function (event) {
            if (!mbSteelBallSkillState.aiming || !event) return;
            var key = String(event.key || "").toLowerCase();
            var step = event.shiftKey ? 26 : 14;
            var moved = false;
            if (key === "arrowup" || key === "w") { mbSteelBallSkillState.aimY -= step; moved = true; }
            if (key === "arrowdown" || key === "s") { mbSteelBallSkillState.aimY += step; moved = true; }
            if (key === "arrowleft" || key === "a") { mbSteelBallSkillState.aimX -= step; moved = true; }
            if (key === "arrowright" || key === "d") { mbSteelBallSkillState.aimX += step; moved = true; }
            if (moved) {
                mbSteelBallSkillState.aimX = Math.max(0, Math.min(400, mbSteelBallSkillState.aimX));
                mbSteelBallSkillState.aimY = Math.max(45, Math.min(500, mbSteelBallSkillState.aimY));
                if (event.cancelable) event.preventDefault();
                if (event.stopImmediatePropagation) event.stopImmediatePropagation();
                mbSteelBallShowAimMarkerAtPoint(mbSteelBallSkillState.aimX, mbSteelBallSkillState.aimY);
                return;
            }
            if (key === "enter" || key === " ") {
                if (event.cancelable) event.preventDefault();
                if (event.stopImmediatePropagation) event.stopImmediatePropagation();
                if (event.repeat) return;
                if (!mbSteelBallSkillState.targetSelected) {
                    mbSteelBallSelectAimTarget();
                    return;
                }
                var adapter = mbGetSteelBallSkillAdapter();
                if (adapter && adapter.ended !== true && Number(adapter.playerHp) > 0) {
                    mbSteelBallLaunchAt(adapter, mbSteelBallSkillState.aimX, mbSteelBallSkillState.aimY);
                }
                return;
            }
            if (key === "escape") {
                if (event.cancelable) event.preventDefault();
                if (event.stopImmediatePropagation) event.stopImmediatePropagation();
                mbSteelBallCancelAim(true);
            }
        }, true);
    }

    if (typeof window !== "undefined" && !window.__mbGoldenSteelBallKeyBound) {
        window.__mbGoldenSteelBallKeyBound = true;
        window.addEventListener("keydown", function (event) {
            if (!event || event.repeat || (String(event.code || "").toLowerCase() !== "keyf" && String(event.key || "").toLowerCase() !== "f")) return;
            var target = event.target;
            if (target && (target.isContentEditable ||
                /^(INPUT|TEXTAREA|SELECT)$/i.test(String(target.tagName || "")))) return;
            var button = document.getElementById("goldenBallSkillBtn");
            if (!button || button.style.display === "none" || button.disabled) return;
            if (event.cancelable) event.preventDefault();
            window.useGoldenSteelBallSkill();
        });
    }

    // Золотой шар не уходит вслед за игроком через разлом: все его время он
    // остаётся внутри текущих границ боя. Старые снаряды, уже оказавшиеся снаружи,
    // безопасно возвращаются к внутренней стороне ближайшей стены.
    function mbGoldenSteelBallHandleRift(bullet, bounds, radius) {
        if (!bullet || bullet._mbGoldenSteelBall !== true) return false;
        var gate = null;
        try {
            if (typeof window.MBGetJohnnyTuskEscapeState === "function") {
                gate = window.MBGetJohnnyTuskEscapeState();
            }
        } catch (_e) {}

        var effectiveBounds = gate && gate.bounds ? gate.bounds : bounds;
        var left = Number(effectiveBounds && effectiveBounds.left);
        var right = Number(effectiveBounds && effectiveBounds.right);
        var top = Number(effectiveBounds && effectiveBounds.top);
        var bottom = Number(effectiveBounds && effectiveBounds.bottom);
        if (![left, right, top, bottom].every(Number.isFinite)) return false;

        var x = Number(bullet.x), y = Number(bullet.y);
        if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
        var outsideSide = null;
        if (x < left) outsideSide = "left";
        else if (x > right) outsideSide = "right";
        else if (y < top) outsideSide = "top";
        else if (y > bottom) outsideSide = "bottom";

        var hadOutsideFlag = bullet._mbGoldenBallOutsideArena === true ||
            bullet._mbGoldenBallStuckOutside === true;
        if (!outsideSide && hadOutsideFlag) {
            outsideSide = String(bullet._mbGoldenBallOutsideSide || gate && gate.side || "");
            if (["left", "right", "top", "bottom"].indexOf(outsideSide) === -1) {
                var distances = [
                    { side: "left", distance: Math.abs(x - left) },
                    { side: "right", distance: Math.abs(right - x) },
                    { side: "top", distance: Math.abs(y - top) },
                    { side: "bottom", distance: Math.abs(bottom - y) }
                ];
                distances.sort(function(a, b) { return a.distance - b.distance; });
                outsideSide = distances[0].side;
            }
        }

        if (outsideSide) {
            var inwardSpeed = Math.max(7, Math.hypot(Number(bullet.vx) || 0, Number(bullet.vy) || 0));
            if (outsideSide === "left") {
                bullet.x = left + radius;
                bullet.vx = inwardSpeed;
            } else if (outsideSide === "right") {
                bullet.x = right - radius;
                bullet.vx = -inwardSpeed;
            } else if (outsideSide === "top") {
                bullet.y = top + radius;
                bullet.vy = inwardSpeed;
            } else if (outsideSide === "bottom") {
                bullet.y = bottom - radius;
                bullet.vy = -inwardSpeed;
            }
            bullet._mbGoldenBallOutsideArena = false;
            bullet._mbGoldenBallStuckOutside = false;
            bullet._mbGoldenBallOutsideSide = null;
            bullet.__mbJohnnyTuskGuideBaseAngle = Math.atan2(
                Number(bullet.vy) || 0, Number(bullet.vx) || 0
            );
            bullet.__mbJohnnyTuskGuided = false;
            bullet.rotation = (Number(bullet.rotation) || 0) + 0.48;
            return true;
        }

        // No aperture pass-through for this projectile. It can still be launched
        // from the hole into the arena, but an outward trajectory must ricochet.
        bullet._mbGoldenBallOutsideArena = false;
        bullet._mbGoldenBallStuckOutside = false;
        bullet._mbGoldenBallOutsideSide = null;
        return false;
    }


    function getArmorBonuses() {
        try {
            if (typeof window.getEquipmentBonuses === 'function') {
                return window.getEquipmentBonuses();
            }
        } catch(e) {}
        return { hpMult: 1, speedMult: 1, damageReduction: 0, reflectChance: 0, regen: 0 };
    }

    // ============================================================
    // ★ ЕДИНАЯ ФУНКЦИЯ: применить броню к урону ★
    // Возвращает: { dmg, blocked } — blocked = true если отражено
    // ============================================================
    function applyArmorToDamage(dmg) {
        let eq = getArmorBonuses();

        // ОТРАЖЕНИЕ
        if (eq.reflectChance > 0 && Math.random() < eq.reflectChance) {
            if (typeof showFloatingText === 'function') showFloatingText("🛡️ ОТРАЖЕНО!", "#9b59b6");
            if (typeof playArenaSound === 'function') playArenaSound(900, 'sine', 0.2, 0.25);
            return { dmg: 0, blocked: true };
        }

        // ПОГЛОЩЕНИЕ
        if (eq.damageReduction > 0) {
            dmg = Math.max(1, Math.floor(dmg * (1 - eq.damageReduction)));
        }

        return { dmg: dmg, blocked: false };
    }

    // ============================================================
    // ★ ГЛАВНАЯ ФУНКЦИЯ: стрельба оружием ★
    // ============================================================
    window.firePlayerWeapon = function(px, py, attackMode, playerHp, playerMaxHp) {
        try { mbUpdateSteelBallSkillUI(); } catch (_e) {}
        let weapon = getWeapon();
        if (!weapon) return null;

        let escapeMuzzle = null;
        try {
            if (typeof window.MBJohnnyTuskEscapeGetProjectileMuzzle === "function") {
                escapeMuzzle = window.MBJohnnyTuskEscapeGetProjectileMuzzle();
            }
        } catch (_e) {}
        if (escapeMuzzle) {
            px = Number(escapeMuzzle.x);
            py = Number(escapeMuzzle.y) + 14;
        }
        let baseShotAngle = escapeMuzzle && Number.isFinite(Number(escapeMuzzle.angle))
            ? Number(escapeMuzzle.angle)
            : -Math.PI / 2;

        let isSteelBall = weapon.id === "steel_ball" || weapon.isSteelBall === true;
        let steelBallRate = isSteelBall ? getSteelBallShootRate(weapon) : null;
        let rate = isSteelBall
            ? steelBallRate
            : (weapon.fixedShootRate === true
                ? Math.max(1, Math.floor(Number(weapon.shootRate) || 12))
                : (weapon.shootRate || 12));

        // Ярость — быстрее при низком HP. Фиксированный темп особого оружия не меняем.
        if (!isSteelBall && weapon.legendaryPerk === "rageSpeed" && playerHp !== undefined && playerMaxHp !== undefined && playerMaxHp > 0) {
            let hpRatio = playerHp / playerMaxHp;
            rate = Math.max(2, Math.floor(rate / (1 + (1 - hpRatio) * 0.25)));
        }

        let bullets = [];
        let bulletCount = weapon.bullets || 1;
        let spread = weapon.spread || 0;
        let dmgMult = weapon.damageMult || 1.0;
        let isLegendary = weapon.rarity === "Легендарная" || (weapon.id && weapon.id.indexOf("legendary") !== -1);
        let isSniper = weapon.id && weapon.id.indexOf("sniper") !== -1;
        let isSMG = weapon.id && weapon.id.indexOf("smg") !== -1;
        let isMelee = weapon.isMelee === true;

        let speed = isSteelBall ? 13 : 11;
        if (isSniper) speed = 16;
        if (isSMG) speed = 12;
        if (isMelee) speed = 8;
        if (isMelee) rate = Math.ceil(rate * 1.6);

        for (let i = 0; i < bulletCount; i++) {
            let angleOffset = bulletCount > 1 ? (i - (bulletCount - 1) / 2) * spread : 0;
            // Стальной шар стартует по диагонали, чтобы рикошеты от стен были частью атаки.
            let ang = isSteelBall
                ? (baseShotAngle + (Math.random() - 0.5) * 1.0)
                : (baseShotAngle + angleOffset);

            let bullet = {
                x: px,
                y: py - 14,
                vx: Math.cos(ang) * speed,
                vy: Math.sin(ang) * speed,
                size: isSteelBall ? 11 : (isSniper ? 7 : (isMelee ? 22 : 5)),
                life: isSteelBall ? 420 : (isMelee ? Math.max(1, Math.ceil(250 / speed)) : 120),
                range: isMelee ? 250 : null,
                color: isSteelBall ? "#39d353" : (isLegendary ? "#ffd700" : (isMelee ? "#ff8844" : "#ffdd00")),
                damage: 2 * dmgMult,
                isBlue: false,
                weaponId: weapon.id,
                isPlayerProjectile: true
            };

            if (isSteelBall) {
                bullet.isSteelBall = true;
                bullet._steelBallLastCheckX = bullet.x;
                bullet._steelBallLastCheckY = bullet.y;
                bullet.steelBallBouncesLeft = 2 + Math.floor(Math.random() * 5);
                bullet.steelBallHitCooldown = 0;
                bullet.knockback = Math.max(24, Number(weapon.knockback) || 36);
                bullet.rotation = Math.random() * Math.PI * 2;
                applyJohnnyTuskMarkToSteelBall(bullet);
            }
            if (isMelee) {
                bullet.isMeleeWave = true;
                bullet.age = 0;
                bullet.rotation = ang;
                bullet.rotSpeed = 0.1;
            }
            if (weapon.legendaryPerk === "destroyAttacks") {
                bullet.canDestroy = true;
                bullet.destroyChance = 0.08;
            }
            if (weapon.legendaryPerk === "absorb5") bullet.hasAbsorb = true;
            if (weapon.legendaryPerk === "absorb15") bullet.hasAbsorb = true;
            if (weapon.legendaryPerk === "autoAim10" && Math.random() < 0.10) {
                bullet.vx = Math.cos(baseShotAngle) * speed;
                bullet.vy = Math.sin(baseShotAngle) * speed;
            }
            if (weapon.legendaryPerk === "autoAim35" && Math.random() < 0.35) {
                bullet.vx = Math.cos(baseShotAngle) * speed;
                bullet.vy = Math.sin(baseShotAngle) * speed;
            }

            bullets.push(bullet);
        }

        return { rate: rate, bullets: bullets, fixedShootRate: weapon.fixedShootRate === true || isSteelBall };
    };

    // Считает рикошеты и попытки сбить вражеские пули касанием Стального шара.
    window.trySteelBallBulletDestruction = function(bullet, context) {
        if (!bullet || bullet.isSteelBall !== true) return false;
        var currentBallX = Number(bullet.x) || 0;
        var currentBallY = Number(bullet.y) || 0;
        var previousBallX = Number(bullet._steelBallLastCheckX);
        var previousBallY = Number(bullet._steelBallLastCheckY);
        if (!Number.isFinite(previousBallX)) previousBallX = currentBallX;
        if (!Number.isFinite(previousBallY)) previousBallY = currentBallY;
        // Сохраняем координаты каждого кадра, чтобы быстро летящие шары не пролетали сквозь пули.
        bullet._steelBallLastCheckX = currentBallX;
        bullet._steelBallLastCheckY = currentBallY;

        var ctxB = context || (typeof window.getBossContext === "function" ? window.getBossContext() : null);
        if (!ctxB || typeof window.MBGetJohnnyTuskPathHazardLists !== "function") return false;

        var lists = window.MBGetJohnnyTuskPathHazardLists(ctxB);
        if (!Array.isArray(lists) || !lists.length) return false;
        var chance = bullet._mbGoldenSteelBall === true ? 0.20 : (isJohnnyMainCard() ? 0.10 : 0.07);
        var excludedTypes = {
            laser: true, laser_warning: true, giant_laser: true, beam: true,
            roger_slash: true, roger_cross: true, tsunami: true, titan_fist: true,
            gura_crack: true, purple_crack_zone: true, gravity_well: true,
            hell_fire: true, haki_wave: true, wb_reflect_vortex: true,
            wb_center_wave: true, wb_fruit_punch: true, wb_attack_telegraph: true,
            ring: true, spike: true, wall: true, waystar_dash: true, boss_dash: true
        };
        if (!Array.isArray(bullet._steelBallCheckedHazards)) bullet._steelBallCheckedHazards = [];

        for (var listIndex = 0; listIndex < lists.length; listIndex++) {
            var hazards = lists[listIndex];
            if (!Array.isArray(hazards)) continue;
            for (var i = hazards.length - 1; i >= 0; i--) {
                var hazard = hazards[i];
                if (!hazard || typeof hazard !== "object" ||
                    hazard.isPlayerProjectile === true || hazard.isSteelBall === true ||
                    hazard.weaponId || hazard.state === "warning" ||
                    excludedTypes[String(hazard.type || "")] ||
                    bullet._steelBallCheckedHazards.indexOf(hazard) !== -1) continue;

                var vx = Number(hazard.vx), vy = Number(hazard.vy);
                if (!Number.isFinite(vx) && !Number.isFinite(vy)) continue;
                if (Math.hypot(Number.isFinite(vx) ? vx : 0, Number.isFinite(vy) ? vy : 0) < 0.05) continue;

                var hx = Number(hazard.x), hy = Number(hazard.y);
                if (!Number.isFinite(hx) || !Number.isFinite(hy)) continue;
                var hazardRadius = Number(hazard.hitRadius);
                if (!(hazardRadius > 0)) hazardRadius = Number(hazard.radius);
                // В боевых массивах size у пуль задаётся как радиус, а не диаметр.
                if (!(hazardRadius > 0)) hazardRadius = Number(hazard.size);
                hazardRadius = Math.max(3, Math.min(42, hazardRadius));
                var ballRadius = Math.max(4, Number(bullet.size) || 11);
                var segmentX = currentBallX - previousBallX;
                var segmentY = currentBallY - previousBallY;
                var segmentLengthSq = segmentX * segmentX + segmentY * segmentY;
                var segmentT = segmentLengthSq > 0
                    ? Math.max(0, Math.min(1, ((hx - previousBallX) * segmentX +
                        (hy - previousBallY) * segmentY) / segmentLengthSq))
                    : 0;
                var closestX = previousBallX + segmentX * segmentT;
                var closestY = previousBallY + segmentY * segmentT;
                if (Math.hypot(closestX - hx, closestY - hy) > hazardRadius + ballRadius) continue;

                bullet._steelBallCheckedHazards.push(hazard);
                if (Math.random() < chance) {
                    hazards.splice(i, 1);
                    if (ctxB.type === "waystar" &&
                        typeof window.MBWaystarConsumeJohnnyTuskHazard === "function") {
                        try { window.MBWaystarConsumeJohnnyTuskHazard(hazard); } catch (_e) {}
                    }
                    if (ctxB.type === "waystar" && window.MBOnlineWaystar &&
                        window.MBOnlineWaystar.active === true &&
                        typeof window.MBOnlineWaystar.onHazardConsumed === "function") {
                        try { window.MBOnlineWaystar.onHazardConsumed(hazard); } catch (_e) {}
                    }
                    if (typeof ctxB.getParticles === "function") {
                        try {
                            var particles = ctxB.getParticles();
                            if (Array.isArray(particles)) {
                                for (var pi = 0; pi < 7; pi++) {
                                    var angle = Math.random() * Math.PI * 2;
                                    var speed = 1.2 + Math.random() * 2.8;
                                    particles.push({
                                        x: hx, y: hy,
                                        vx: Math.cos(angle) * speed,
                                        vy: Math.sin(angle) * speed,
                                        life: 15, maxLife: 15,
                                        color: pi % 2 ? "#39d353" : "#b8ffc2",
                                        size: 2 + Math.random() * 2
                                    });
                                }
                            }
                        } catch (_e) {}
                    }
                    if (typeof window.playArenaSound === "function") {
                        try { window.playArenaSound(760, "triangle", 0.055, 0.055); } catch (_e) {}
                    }
                }
                // Одно касание даёт одну попытку; сам Стальной шар не удаляется.
                return true;
            }
        }
        return false;
    };

    // Считает рикошеты Стального шара о прямоугольные границы боевой арены.
    window.updateSteelBallRicochet = function(bullet, bounds) {
        if (!bullet || bullet.isSteelBall !== true) return false;
        let left = bounds && Number.isFinite(Number(bounds.left)) ? Number(bounds.left) : 8;
        let right = bounds && Number.isFinite(Number(bounds.right)) ? Number(bounds.right) : 392;
        let top = bounds && Number.isFinite(Number(bounds.top)) ? Number(bounds.top) : 8;
        let bottom = bounds && Number.isFinite(Number(bounds.bottom)) ? Number(bounds.bottom) : 492;
        let radius = Math.max(2, Number(bullet.size) || 11);
        let infiniteRicochet = bullet._mbGoldenSteelBall === true || isJohnnyTuskInfiniteSteelBall(bullet);
        if (mbGoldenSteelBallHandleRift(bullet, {left:left,right:right,top:top,bottom:bottom}, radius)) return false;
        if (bullet._mbGoldenSteelBall === true) {
            try {
                var tuskGate = typeof window.MBGetJohnnyTuskEscapeState === "function"
                    ? window.MBGetJohnnyTuskEscapeState() : null;
                if (tuskGate && tuskGate.bounds) {
                    var gateLeft = Number(tuskGate.bounds.left), gateRight = Number(tuskGate.bounds.right);
                    var gateTop = Number(tuskGate.bounds.top), gateBottom = Number(tuskGate.bounds.bottom);
                    if ([gateLeft, gateRight, gateTop, gateBottom].every(Number.isFinite)) {
                        left = gateLeft; right = gateRight; top = gateTop; bottom = gateBottom;
                    }
                }
            } catch (_e) {}
        }
        let remaining = Math.max(0, Math.floor(Number(bullet.steelBallBouncesLeft) || 0));
        try { window.trySteelBallBulletDestruction(bullet); } catch (_e) {}
        if (remaining <= 0 && !infiniteRicochet) return false;
        bullet.rotation = (Number(bullet.rotation) || 0) + 0.16;

        let bounced = false;
        if (bullet.x - radius <= left && bullet.vx < 0) {
            bullet.x = left + radius;
            bullet.vx = Math.abs(bullet.vx);
            bounced = true;
        } else if (bullet.x + radius >= right && bullet.vx > 0) {
            bullet.x = right - radius;
            bullet.vx = -Math.abs(bullet.vx);
            bounced = true;
        }
        if (bullet.y - radius <= top && bullet.vy < 0) {
            bullet.y = top + radius;
            bullet.vy = Math.abs(bullet.vy);
            bounced = true;
        } else if (bullet.y + radius >= bottom && bullet.vy > 0) {
            bullet.y = bottom - radius;
            bullet.vy = -Math.abs(bullet.vy);
            bounced = true;
        }

        if (bounced) {
            // Во время метки Tusk счётчик конечных рикошетов не расходуется.
            if (!infiniteRicochet) {
                bullet.steelBallBouncesLeft = remaining - 1;
            } else {
                // Наведение запоминает направление текущего отрезка полёта.
                // После отражения нужно начать новый отрезок, иначе наведение
                // каждый кадр возвращает шар к старому углу и сбивает рикошеты.
                bullet.__mbJohnnyTuskGuideBaseAngle = Math.atan2(
                    Number(bullet.vy) || 0,
                    Number(bullet.vx) || 0
                );
                bullet.__mbJohnnyTuskGuided = false;
            }
            bullet.rotation = (Number(bullet.rotation) || 0) + 0.32;
            if (typeof window.playArenaSound === "function") {
                try { window.playArenaSound(620, "triangle", 0.045, 0.045); } catch (_e) {}
            }
        }
        return bounced;
    };

    // Отбрасывание босса ограничено: шар заметно сбивает его с позиции,
    // но почти не подбрасывает вверх и не накапливает скорость до края арены.
    window.applyEquipmentKnockback = function(target, bullet) {
        if (!target || !bullet || bullet.isSteelBall !== true) return false;
        if (typeof window.MBSteelBallRegisterConcentration === "function") {
            try { window.MBSteelBallRegisterConcentration(bullet, 5); } catch (_e) {}
        }
        let vx = Number(bullet.vx) || 0;
        let vy = Number(bullet.vy) || 0;
        let length = Math.hypot(vx, vy);
        if (!Number.isFinite(length) || length < 0.001) return false;

        let impulse = Math.min(6.5, Math.max(24, Number(bullet.knockback) || 36) * 0.18);
        let ix = (vx / length) * impulse;
        let iy = (vy / length) * impulse * 0.24;
        target._mbEquipmentKnockbackX = Math.max(-5.5, Math.min(5.5,
            (Number(target._mbEquipmentKnockbackX) || 0) + ix));
        target._mbEquipmentKnockbackY = Math.max(-2.2, Math.min(2.2,
            (Number(target._mbEquipmentKnockbackY) || 0) + iy));
        target._mbEquipmentKnockbackOffsetX = Number(target._mbEquipmentKnockbackOffsetX) || 0;
        target._mbEquipmentKnockbackOffsetY = Number(target._mbEquipmentKnockbackOffsetY) || 0;
        return true;
    };

    // Смещает босса небольшим импульсом и возвращает его к текущей штатной траектории.
    // Возврат считается относительно движения этого же кадра, а не фиксированной точки.
    window.updateEquipmentKnockback = function(target, bounds) {
        if (!target) return false;
        let ix = Number(target._mbEquipmentKnockbackX) || 0;
        let iy = Number(target._mbEquipmentKnockbackY) || 0;
        let offsetX = Number(target._mbEquipmentKnockbackOffsetX) || 0;
        let offsetY = Number(target._mbEquipmentKnockbackOffsetY) || 0;

        if (Math.abs(ix) < 0.025 && Math.abs(iy) < 0.025 &&
            Math.abs(offsetX) < 0.08 && Math.abs(offsetY) < 0.08) {
            target._mbEquipmentKnockbackX = 0;
            target._mbEquipmentKnockbackY = 0;
            target._mbEquipmentKnockbackOffsetX = 0;
            target._mbEquipmentKnockbackOffsetY = 0;
            return false;
        }

        let left = bounds && Number.isFinite(Number(bounds.left)) ? Number(bounds.left) : 35;
        let right = bounds && Number.isFinite(Number(bounds.right)) ? Number(bounds.right) : 365;
        let top = bounds && Number.isFinite(Number(bounds.top)) ? Number(bounds.top) : 35;
        let bottom = bounds && Number.isFinite(Number(bounds.bottom)) ? Number(bounds.bottom) : 220;
        let oldX = Number.isFinite(Number(target.x)) ? Number(target.x) : 0;
        let oldY = Number.isFinite(Number(target.y)) ? Number(target.y) : 0;

        // Сильнее возвращаем по вертикали, чтобы босс не зависал у верхнего края.
        let restoreX = offsetX * 0.18;
        let restoreY = offsetY * 0.24;
        let nextX = Math.max(left, Math.min(right, oldX + ix - restoreX));
        let nextY = Math.max(top, Math.min(bottom, oldY + iy - restoreY));
        target.x = nextX;
        target.y = nextY;

        target._mbEquipmentKnockbackOffsetX = Math.max(-10, Math.min(10,
            offsetX + (nextX - oldX)));
        target._mbEquipmentKnockbackOffsetY = Math.max(-4.5, Math.min(4.5,
            offsetY + (nextY - oldY)));
        target._mbEquipmentKnockbackX = ix * 0.72;
        target._mbEquipmentKnockbackY = iy * 0.72;
        return true;
    };

    // Серый слэш — именно след резкого разреза: острый, тонкий по краям, без формы меча.
    window.drawEquipmentProjectile = function(renderCtx, bullet) {
        if (!renderCtx || !bullet) return false;
        if (bullet.isSteelBall === true) {
            var ballRadius = Math.max(7, Math.min(13, Number(bullet.size) || 11));
            renderCtx.save();
            renderCtx.translate(Number(bullet.x) || 0, Number(bullet.y) || 0);
            renderCtx.rotate(Number(bullet.rotation) || 0);
            var isGoldenSkillBall = bullet._mbGoldenSteelBall === true;
            var tuskGoldEnhanced = isJohnnyTuskInfiniteSteelBall(bullet);
            if (tuskGoldEnhanced || isGoldenSkillBall) {
                var goldGlow = renderCtx.createRadialGradient(0, 0, ballRadius * 0.35, 0, 0, ballRadius * 2.15);
                goldGlow.addColorStop(0, "rgba(255,244,183,0.72)");
                goldGlow.addColorStop(0.42, "rgba(255,194,61,0.42)");
                goldGlow.addColorStop(1, "rgba(255,174,32,0)");
                renderCtx.fillStyle = goldGlow;
                renderCtx.beginPath();
                renderCtx.arc(0, 0, ballRadius * 2.15, 0, Math.PI * 2);
                renderCtx.fill();
                renderCtx.strokeStyle = "rgba(255,224,132,0.95)";
                renderCtx.lineWidth = 1.8;
                renderCtx.beginPath();
                renderCtx.arc(0, 0, ballRadius + 2.2, 0, Math.PI * 2);
                renderCtx.stroke();
            }
            var ballGradient = renderCtx.createRadialGradient(-ballRadius * 0.32, -ballRadius * 0.38, 1, 0, 0, ballRadius);
            if (isGoldenSkillBall) {
                ballGradient.addColorStop(0, "#fffbe0");
                ballGradient.addColorStop(0.22, "#ffeaa0");
                ballGradient.addColorStop(0.5, "#e4ad27");
                ballGradient.addColorStop(0.78, "#ad7111");
                ballGradient.addColorStop(1, "#6e4306");
            } else {
                ballGradient.addColorStop(0, "#effff1");
                ballGradient.addColorStop(0.22, "#a9f5b5");
                ballGradient.addColorStop(0.5, "#36c957");
                ballGradient.addColorStop(0.78, "#168b38");
                ballGradient.addColorStop(1, "#075322");
            }
            renderCtx.fillStyle = ballGradient;
            renderCtx.beginPath();
            renderCtx.arc(0, 0, ballRadius, 0, Math.PI * 2);
            renderCtx.fill();
            renderCtx.strokeStyle = "#c8ffd2";
            renderCtx.lineWidth = 1.25;
            renderCtx.stroke();
            renderCtx.fillStyle = "rgba(240,255,242,0.9)";
            renderCtx.beginPath();
            renderCtx.ellipse(-ballRadius * 0.28, -ballRadius * 0.32, ballRadius * 0.24, ballRadius * 0.15, -0.55, 0, Math.PI * 2);
            renderCtx.fill();
            renderCtx.restore();
            return true;
        }
        if (bullet.isMeleeWave !== true) return false;

        // Use the original animated GIF as an on-screen DOM image so its native
        // four-frame animation keeps running on browsers that freeze GIFs on canvas.
        return drawAnimatedEquipmentSwordSlash(renderCtx, bullet);
    };

    // Слэш продолжает лететь после столкновения; каждый блок получает одну независимую попытку 8%.
    window.tryLegendarySwordBlockHit = function(bullet, hazards, onDestroy, onFail) {
        if (!bullet || bullet.weaponId !== "sword_l" || !Array.isArray(hazards)) return false;
        var excluded = { laser: true, laser_warning: true, giant_laser: true, roger_slash: true,
            roger_cross: true, tsunami: true, titan_fist: true, gura_crack: true,
            purple_crack_zone: true, gravity_well: true, hell_fire: true };
        if (!bullet._swordCheckedHazards) bullet._swordCheckedHazards = [];
        for (var i = hazards.length - 1; i >= 0; i--) {
            var hazard = hazards[i];
            if (!hazard || typeof hazard !== "object" || excluded[hazard.type] || hazard.state === "warning") continue;
            if (bullet._swordCheckedHazards.indexOf(hazard) !== -1) continue;
            if (!Number.isFinite(Number(hazard.x)) || !Number.isFinite(Number(hazard.y))) continue;
            var dx = (Number(bullet.x) || 0) - hazard.x, dy = (Number(bullet.y) || 0) - hazard.y;
            var radius = Math.max(5, Number(hazard.size) || Number(hazard.radius) || 12);
            if (Math.hypot(dx, dy) > radius + Math.max(4, Number(bullet.size) || 12)) continue;
            bullet._swordCheckedHazards.push(hazard);
            if (Math.random() < 0.08) {
                hazards.splice(i, 1);
                if (typeof onDestroy === "function") onDestroy(hazard);
            } else if (typeof onFail === "function") {
                onFail(hazard);
            }
            // Всегда false: вызывающий код не должен удалять сам летящий слэш.
            return false;
        }
        return false;
    };

    // ============================================================
    // ПАТЧ applyHit (для обычной арены Undertale)
    // ============================================================
    function patchApplyHit() {
        if (typeof window.applyHit !== 'function') return false;
        if (window._eqApplyHitPatched) return true;

        let original = window.applyHit;
        window.applyHit = function(dmg, msg, isOneShot) {
            let result = applyArmorToDamage(dmg);
            if (result.blocked) return;
            return original.call(this, result.dmg, msg, isOneShot);
        };
        window._eqApplyHitPatched = true;
        console.log("[EQ-COMBAT] ✅ applyHit пропатчен");
        return true;
    }

    // ============================================================
    // ★★★ УДАЛЕНО: patchStartArena() ★★★
    // ============================================================
    // Раньше эта функция умножала heartSpeed на бонус брони,
    // а battle.js делал это ЖЕ. Из-за этого скорость была завышена.
    // Теперь бонус применяется ТОЛЬКО в battle.js::startArena().
    // ============================================================

    // ============================================================
    // ПАТЧ УНИЧТОЖЕНИЯ АТАК (меч)
    // ============================================================
    function patchBulletDestruction() {
        if (typeof window.updateRWBPlayerBullets === 'function' && !window._eqRWBBulletsPatched) {
            let original = window.updateRWBPlayerBullets;
            window.updateRWBPlayerBullets = function() {
                if (typeof rwbPlayerBullets !== 'undefined' && Array.isArray(rwbPlayerBullets) && typeof rwbAttacks !== 'undefined' && typeof window.tryLegendarySwordBlockHit === 'function') {
                    for (let i = rwbPlayerBullets.length - 1; i >= 0; i--) {
                        let b = rwbPlayerBullets[i];
                        if (b.weaponId !== "sword_l") continue;
                        let hit = window.tryLegendarySwordBlockHit(b, rwbAttacks,
                            function(a) {
                                if (typeof spawnDestroyParticles === 'function') spawnDestroyParticles(a.x, a.y, a.color || "#c66bff");
                                if (typeof rwbSound === 'function') rwbSound(600, 'square', 0.15, 0.2);
                            },
                            function() { if (typeof spawnHitParticles === 'function') spawnHitParticles(b.x, b.y, "#c66bff", 2); });
                        if (hit) rwbPlayerBullets.splice(i, 1);
                    }
                }
                return original.apply(this, arguments);
            };
            window._eqRWBBulletsPatched = true;
        }
    }

    // ============================================================
    // ИНИЦИАЛИЗАЦИЯ
    // ============================================================
    function init() {
        let attempts = 0;
        let maxAttempts = 100;
        function tryPatch() {
            attempts++;
            patchApplyHit();
            patchBulletDestruction();

            // ★ patchStartArena() БОЛЬШЕ НЕ ВЫЗЫВАЕТСЯ ★
            console.log("╔════════════════════════════════════════════╗");
            console.log("║  ⚔️ EQUIPMENT COMBAT v2.5 загружено        ║");
            console.log("║  ✅ Броня работает на ВСЕХ боссах          ║");
            console.log("║  ✅ Экспорт: applyArmorToBossDamage        ║");
            console.log("║  🎯 ФИКС: скорость НЕ применяется дважды   ║");
            console.log("║     (удалён patchStartArena)               ║");
            console.log("╚════════════════════════════════════════════╝");
            return;
        }
        if (document.readyState === "complete" || document.readyState === "interactive") {
            setTimeout(tryPatch, 800);
        } else {
            document.addEventListener("DOMContentLoaded", function() { setTimeout(tryPatch, 1200); });
        }
    }

    init();

    window.getEquippedWeapon = getWeapon;
    window.getArmorBonusesPublic = getArmorBonuses;

    // ★★★ ГЛАВНЫЙ ЭКСПОРТ ДЛЯ БОССОВ ★★★
    window.applyArmorToBossDamage = applyArmorToDamage;

})();
