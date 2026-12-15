// ============================================================
// MODERATOR HITBOX DEBUG — toggle with Y (verified moderator access)
// Draws existing collision regions over the active boss canvas.
// It never changes collision rules or game state.
// ============================================================
(function () {
    "use strict";
    if (window.__MBHitboxDebugLoaded) return;
    window.__MBHitboxDebugLoaded = true;

    var enabled = false;
    var COLORS = {
        player: "#39eaff",
        stand: "#c78cff",
        active: "#ff476f",
        warning: "#ffd166",
        utility: "#63f5a5",
        label: "#fff2f5"
    };

    function authorized() {
        try {
            return typeof window.MBHasModeratorAccess === "function" &&
                window.MBHasModeratorAccess() === true;
        } catch (e) {
            return false;
        }
    }

    function isEditable(target) {
        if (!target) return false;
        var tag = String(target.tagName || "").toLowerCase();
        return tag === "input" || tag === "textarea" || tag === "select" ||
            target.isContentEditable === true ||
            (typeof target.closest === "function" &&
             !!target.closest('input, textarea, select, [contenteditable="true"]'));
    }

    function onKeyDown(event) {
        if (!event || event.repeat || isEditable(event.target)) return;
        if (event.code !== "KeyY" && String(event.key || "").toLowerCase() !== "y") return;
        if (event.ctrlKey || event.altKey || event.metaKey) return;
        if (!authorized()) return;
        enabled = !enabled;
        event.preventDefault();
        event.stopPropagation();
        if (typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();
        if (typeof window.showFloatingText === "function") {
            window.showFloatingText(
                enabled ? "🟩 ХИТБОКСЫ ВКЛЮЧЕНЫ · Y — выключить" : "⬛ ХИТБОКСЫ ВЫКЛЮЧЕНЫ",
                enabled ? "#45ff9a" : "#b9b9c8"
            );
        }
    }

    window.addEventListener("keydown", onKeyDown, true);

    function number(value, fallback) {
        var n = Number(value);
        return Number.isFinite(n) ? n : fallback;
    }

    function drawCircle(ctx, x, y, radius, label, color, dashed, filled) {
        radius = Math.max(0.75, number(radius, 0));
        if (radius <= 0) return;
        ctx.save();
        ctx.beginPath();
        ctx.arc(number(x, 0), number(y, 0), radius, 0, Math.PI * 2);
        ctx.strokeStyle = color || COLORS.active;
        ctx.lineWidth = 1.7;
        ctx.globalAlpha = 0.94;
        if (dashed && typeof ctx.setLineDash === "function") ctx.setLineDash([5, 4]);
        if (filled) {
            ctx.fillStyle = color || COLORS.active;
            ctx.globalAlpha = 0.10;
            ctx.fill();
            ctx.globalAlpha = 0.95;
        }
        ctx.stroke();
        if (typeof ctx.setLineDash === "function") ctx.setLineDash([]);
        if (label) drawLabel(ctx, x, y - radius - 3, label, color);
        ctx.restore();
    }

    function drawRect(ctx, x, y, width, height, label, color, dashed, filled) {
        x = number(x, 0); y = number(y, 0);
        width = Math.max(0.5, number(width, 0));
        height = Math.max(0.5, number(height, 0));
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, width, height);
        ctx.strokeStyle = color || COLORS.active;
        ctx.lineWidth = 1.7;
        ctx.globalAlpha = 0.94;
        if (dashed && typeof ctx.setLineDash === "function") ctx.setLineDash([5, 4]);
        if (filled) {
            ctx.fillStyle = color || COLORS.active;
            ctx.globalAlpha = 0.09;
            ctx.fill();
            ctx.globalAlpha = 0.94;
        }
        ctx.stroke();
        if (typeof ctx.setLineDash === "function") ctx.setLineDash([]);
        if (label) drawLabel(ctx, x + 2, y - 3, label, color);
        ctx.restore();
    }

    function drawLine(ctx, x1, y1, x2, y2, width, label, color, dashed) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(number(x1, 0), number(y1, 0));
        ctx.lineTo(number(x2, 0), number(y2, 0));
        ctx.strokeStyle = color || COLORS.active;
        ctx.lineWidth = Math.max(1, number(width, 1));
        ctx.lineCap = "round";
        ctx.globalAlpha = 0.92;
        if (dashed && typeof ctx.setLineDash === "function") ctx.setLineDash([6, 4]);
        ctx.stroke();
        if (typeof ctx.setLineDash === "function") ctx.setLineDash([]);
        if (label) drawLabel(ctx, x1, y1 - 5, label, color);
        ctx.restore();
    }

    function drawLabel(ctx, x, y, label, color) {
        ctx.save();
        ctx.font = "9px monospace";
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";
        ctx.fillStyle = color || COLORS.label;
        ctx.globalAlpha = 0.95;
        ctx.shadowColor = "#000";
        ctx.shadowBlur = 3;
        ctx.fillText(String(label).slice(0, 25), number(x, 0), number(y, 0));
        ctx.restore();
    }

    function isWarning(a) {
        var state = String(a && a.state || "").toLowerCase();
        return state === "warning" || state === "windup" || state === "aiming" ||
            state === "charging" || Number(a && a.warningTimer) > 0 ||
            Number(a && a.warning) > 0;
    }

    function drawAnnulus(ctx, x, y, radius, halfWidth, label, color, dashed) {
        radius = Math.max(0, number(radius, 0));
        halfWidth = Math.max(0.5, number(halfWidth, 0));
        drawCircle(ctx, x, y, radius + halfWidth, label, color, dashed, false);
        if (radius > halfWidth) {
            drawCircle(ctx, x, y, radius - halfWidth, "", color, dashed, false);
        }
    }

    function drawPlayerMarker(ctx, x, y, label) {
        ctx.save();
        ctx.strokeStyle = COLORS.player;
        ctx.fillStyle = COLORS.player;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.98;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x - 7, y); ctx.lineTo(x + 7, y);
        ctx.moveTo(x, y - 7); ctx.lineTo(x, y + 7);
        ctx.stroke();
        drawLabel(ctx, x + 9, y - 5, label || "PLAYER CENTER", COLORS.player);
        ctx.restore();
    }

    function drawAttack(ctx, a, bossType, playerRadius, playerSize, index, opts) {
        if (!a || typeof a !== "object") return;
        opts = opts || {};
        var type = String(a.type || a.kind || "attack").toLowerCase();
        var state = String(a.state || "").toLowerCase();
        var warning = isWarning(a);
        var color = warning ? COLORS.warning : COLORS.active;
        var label = type + (Number(a.damage) > 0 ? " " + Math.round(Number(a.damage)) : "");
        var x = number(a.x, 0), y = number(a.y, 0);

        // NORMAL ARENA: use the exact same branches and offsets as renderArena().
        if (bossType === "arena") {
            // These attacks are currently redirected to the stand and cannot hit the player.
            if (a.dioAggroNoPlayer === true) return;
            if (type === "bomb") {
                if (a.hit === true) return;
                var timer = number(a.timer, 1);
                var bombFrozen = false;
                try {
                    if (typeof window.dioShouldFreezeEntity === "function") bombFrozen = window.dioShouldFreezeEntity(a) === true;
                    else if (typeof dioShouldFreezeEntity === "function") bombFrozen = dioShouldFreezeEntity(a) === true;
                } catch (e) {}
                if (timer <= 0 && timer > -35 && !bombFrozen) {
                    var progress = Math.abs(timer) / 35;
                    var explosionRadius = Math.max(1, number(a.maxRadius, 40) * progress);
                    drawCircle(ctx, x, y, explosionRadius + playerRadius,
                        label + " active", COLORS.active, false, false);
                } else if (timer > 0) {
                    drawCircle(ctx, x, y, Math.max(11, 11 + Math.abs(Math.sin(timer * 0.45)) * 4),
                        label + " fuse · no damage yet", COLORS.warning, true, false);
                }
                return;
            }
            if (type === "circle" || type === "rainbow" || type === "healCircle") {
                drawCircle(ctx, x, y, Math.max(0.1, (Number(a.radius) || 10) - 2) + playerRadius,
                    label, COLORS.active, false, false);
                return;
            }
            if (type === "sword") {
                if (!Number.isFinite(Number(a.size))) return;
                drawCircle(ctx, x, y, playerRadius + Number(a.size) / 2,
                    label, COLORS.active, false, false);
                return;
            }
            // Every other arena attack uses the same square AABB test.
            var arenaSize = Number(a.size) || 20;
            drawRect(ctx, x - playerRadius, y - playerRadius,
                arenaSize + playerRadius * 2, arenaSize + playerRadius * 2,
                label + " · AABB", COLORS.active, false, false);
            return;
        }

        // LIVING STONE: player expansion differs by native attack family.
        if (bossType === "stone" || bossType === "stoneSuper") {
            if (type === "reflected" || type === "gravity_well") return;
            if (type === "predict") {
                var predictRadius = number(a.radius, 0) +
                    (typeof window.MBGurrenGetHitboxRadius === "function" ? window.MBGurrenGetHitboxRadius(14) : 14);
                // The attack is a one-frame strike. Show its exact future area as a dashed telegraph.
                drawCircle(ctx, x, y, predictRadius, label + (a.active === true ? "" : " telegraph"),
                    a.active === true ? COLORS.active : COLORS.warning, a.active !== true, false);
                return;
            }
            if (type === "plate" || type === "greenstrike" || type === "boulder") {
                var ls2Radius = number(a.size, 12) +
                    (typeof window.MBGurrenGetHitboxRadius === "function" ? window.MBGurrenGetHitboxRadius(9) : 9);
                var ls2Delayed = number(a.delay, 0) > 0;
                if (Number.isFinite(Number(a.x)) && Number.isFinite(Number(a.y))) {
                    drawCircle(ctx, x, y, ls2Radius,
                        label + (ls2Delayed ? " telegraph" : ""),
                        ls2Delayed ? COLORS.warning : COLORS.active, ls2Delayed, false);
                }
                return;
            }
            if (type === "boomerang") {
                var boomerangRadius = number(a.size, 12) +
                    (typeof window.MBGurrenGetHitboxRadius === "function" ? window.MBGurrenGetHitboxRadius(9) : 9);
                drawCircle(ctx, x, y, boomerangRadius, label, color, false, false);
                return;
            }
            if (type === "ring") {
                var stonePh = typeof window.MBGurrenGetHitboxRadius === "function"
                    ? window.MBGurrenGetHitboxRadius(6) : playerRadius;
                drawAnnulus(ctx, x, y, number(a.radius, 0),
                    number(a.thickness, 18) / 2 + stonePh, label, color, false);
                return;
            }
            if (type === "spike") {
                var spikePh = typeof window.MBGurrenGetHitboxRadius === "function"
                    ? window.MBGurrenGetHitboxRadius(6) : playerRadius;
                var spikeWarning = number(a.warningTimer, 0) > 0;
                var spikeHeight = spikeWarning ? number(a.maxHeight, number(a.height, 0)) : number(a.height, 0);
                if (spikeHeight <= 10) return;
                drawRect(ctx, x - 30 - spikePh, 500 - spikeHeight,
                    60 + spikePh * 2, spikeHeight,
                    label + (spikeWarning ? " telegraph" : ""),
                    spikeWarning ? COLORS.warning : COLORS.active, spikeWarning, false);
                return;
            }
            if (type === "laser_warning") {
                var warningPh = typeof window.MBGurrenGetHitboxRadius === "function"
                    ? window.MBGurrenGetHitboxRadius(6) : playerRadius;
                drawRect(ctx, x - number(a.width, 12) / 2 - warningPh, 0,
                    number(a.width, 12) + warningPh * 2, 500,
                    label + " telegraph", COLORS.warning, true, false);
                return;
            }
            if (type === "laser") {
                var laserPh = typeof window.MBGurrenGetHitboxRadius === "function"
                    ? window.MBGurrenGetHitboxRadius(6) : playerRadius;
                drawRect(ctx, x - number(a.width, 12) / 2 - laserPh, 0,
                    number(a.width, 12) + laserPh * 2, 500,
                    label, COLORS.active, false, false);
                return;
            }
            if (type === "rock" || type === "homing" || type === "orb" ||
                type === "falling_star" || type === "gravity_stone") {
                var stoneSize = type === "gravity_stone" ? number(a.size, 12) : number(a.size, 8);
                var stoneRadius = stoneSize + (typeof window.MBGurrenGetHitboxRadius === "function"
                    ? window.MBGurrenGetHitboxRadius(6) : playerRadius);
                drawCircle(ctx, x, y, stoneRadius, label, color, false, false);
                return;
            }
            // Do not guess a circle for attacks whose collision routine has no player hit test.
            return;
        }

        // WAYSTAR: every radius expansion is specific to the attack's actual test.
        if (bossType === "waystar") {
            var hitbox8 = Math.max(0, number(opts.waystarPlayerHitRadius, 8));
            // Phase-two invader bullets have no type field and use a rectangular player AABB.
            if (!a.type && a.vy !== undefined && a.size !== undefined) {
                var invaderHalfW = Math.max(14, hitbox8);
                var invaderHalfH = Math.max(16, hitbox8);
                drawRect(ctx, x - invaderHalfW, y - invaderHalfH,
                    invaderHalfW * 2, invaderHalfH * 2,
                    "INVADER BULLET · AABB", COLORS.active, false, false);
                return;
            }
            var hitbox10 = typeof window.MBGurrenGetHitboxRadius === "function"
                ? window.MBGurrenGetHitboxRadius(10) : 10;
            var hitbox0 = typeof window.MBGurrenGetHitboxRadius === "function"
                ? window.MBGurrenGetHitboxRadius(0) : 0;
            if (type === "laser") {
                if (a.hit === true || (state !== "active" && state !== "warning")) return;
                var laserHalf = number(a.width, 20) / 2 + hitbox8;
                drawRect(ctx, x - laserHalf, 0, laserHalf * 2, 500,
                    label + (state === "active" ? "" : " telegraph"),
                    state === "active" ? COLORS.active : COLORS.warning, state !== "active", false);
                return;
            }
            if (type === "giant_laser") {
                if (a.hit === true || (state !== "active" && state !== "warning")) return;
                var angle = number(a.angle, 0);
                drawLine(ctx, x - Math.cos(angle) * 650, y - Math.sin(angle) * 650,
                    x + Math.cos(angle) * 650, y + Math.sin(angle) * 650,
                    number(a.width, 18) + hitbox10 * 2,
                    label + (state === "active" ? "" : " telegraph"),
                    state === "active" ? COLORS.active : COLORS.warning, state !== "active");
                return;
            }
            if (type === "bomb" || a.exploded === true) {
                // The explosion deals contact damage only on the frame it is created.
                if (a.exploded !== true || number(a.explosionTimer, 0) < 20) return;
                drawCircle(ctx, x, y, number(a.radius, 32) + hitbox0,
                    label, COLORS.active, false, false);
                return;
            }
            if (type === "waystar_dash") {
                drawCircle(ctx, x, y, 25 + hitbox0, label, COLORS.active, false, false);
                return;
            }
            if (type === "meteor" || type === "spiral" || type === "star_rain" ||
                type === "shotgun_bullet") {
                drawCircle(ctx, x, y, number(a.size, 8) + hitbox8, label, color, false, false);
                return;
            }
            // Waystar's shockwaves are visual-only; they have no player collision check.
            return;
        }

        // ROGER / WHITEBEARD: use each attack's own balance multiplier and margin.
        if (bossType === "rwb") {
            if (a.hit === true || state === "done") return;
            var playerRwbSize = Math.max(1, number(opts.rwbPlayerSize, playerSize || 12));
            var rwbMult = Math.max(0, number(opts.rwbHitboxMult, 1));
            var rwbBonus = Math.max(0, number(opts.rwbSuperHitboxBonus, 4));
            if (type === "wb_reflect_vortex" || type === "wb_center_wave" ||
                type === "hell_fire" || type === "wb_giant_rock_warning" ||
                type === "wb_attack_telegraph" || type === "wb_combo_gate_warning") return;
            if (type === "wb_fruit_punch") {
                if (state !== "active" && state !== "warning") return;
                drawLine(ctx, a.originX, a.originY, a.endX, a.endY,
                    number(a.width, 14) + 14,
                    label + (state === "active" ? "" : " telegraph"),
                    state === "active" ? COLORS.active : COLORS.warning, state !== "active");
                return;
            }
            if (type === "wb_crescent_slash") {
                if (state === "flying") {
                    var slashHalf = number(a.width, 92) / 2 + playerRwbSize * 0.45;
                    drawRect(ctx, 0, y - slashHalf, 400, slashHalf * 2, label, COLORS.active, false, false);
                } else if (state === "windup") {
                    var warnSlashHalf = number(a.width, 92) / 2 + playerRwbSize * 0.45;
                    drawRect(ctx, 0, number(a.startY, y) - warnSlashHalf,
                        400, warnSlashHalf * 2, label + " telegraph", COLORS.warning, true, false);
                }
                return;
            }
            if (type === "tsunami") {
                var waveHalf = number(a.currentHeight, number(a.height, 100)) / 2 + 6;
                var waveLeft = a.fromRight ? x : 0;
                var waveWidth = a.fromRight ? Math.max(0, 400 - x) : Math.max(0, number(a.width, 400));
                drawRect(ctx, waveLeft, y - waveHalf, waveWidth, waveHalf * 2,
                    label, COLORS.active, false, false);
                return;
            }
            if (type === "giant_rock" || type === "titan_fist") {
                if (type === "titan_fist" && state !== "falling") return;
                var giantRadius = number(a.size, 16) * 0.7 * rwbMult + rwbBonus;
                drawCircle(ctx, x, y, giantRadius, label, COLORS.active, false, false);
                return;
            }
            if (type === "rock") {
                var rockRadius = number(a.size, 16) * 0.75 * rwbMult + rwbBonus;
                drawCircle(ctx, x, y, rockRadius, label, COLORS.active, false, false);
                return;
            }
            if (type === "fire_piece") {
                var fireRadius = number(a.size, 7) * 0.7 * rwbMult + Math.max(2, rwbBonus - 1);
                drawCircle(ctx, x, y, fireRadius, label, COLORS.active, false, false);
                return;
            }
            if (type === "haki_wave") {
                var hakiHalf = number(a.size, 12) * 0.6 + 4;
                drawRect(ctx, x - hakiHalf, y - hakiHalf, hakiHalf * 2, hakiHalf * 2,
                    label, COLORS.active, false, false);
                return;
            }
            if (type === "roger_slash" || type === "roger_cross") {
                if (state !== "active") {
                    if (state === "warning") {
                        var warningHalf = number(a.width, 20) / 2 * 0.7 + 4;
                        if (type === "roger_slash" ? a.direction === "horizontal" : a.dir !== "vertical") {
                            drawRect(ctx, 0, y - warningHalf, 400, warningHalf * 2,
                                label + " telegraph", COLORS.warning, true, false);
                        } else {
                            drawRect(ctx, x - warningHalf, 0, warningHalf * 2, 500,
                                label + " telegraph", COLORS.warning, true, false);
                        }
                    }
                    return;
                }
                var slashBand = number(a.width, 20) / 2 * 0.7 + 4;
                var horizontalRwb = type === "roger_slash" ? a.direction === "horizontal" : a.dir !== "vertical";
                if (horizontalRwb) drawRect(ctx, 0, y - slashBand, 400, slashBand * 2, label, COLORS.active, false, false);
                else drawRect(ctx, x - slashBand, 0, slashBand * 2, 500, label, COLORS.active, false, false);
                return;
            }
            if (type === "gura_crack") {
                if (state !== "active") {
                    if (state === "warning") drawCircle(ctx, x, y, number(a.maxRadius, 0), label + " telegraph", COLORS.warning, true, false);
                    return;
                }
                drawCircle(ctx, x, y, number(a.radius, 0) * 0.85 + 4, label, COLORS.active, false, false);
                return;
            }
            if (type === "wb_reflected_bullet") {
                drawCircle(ctx, x, y, number(a.size, 8) + playerRwbSize * 0.65,
                    label, COLORS.active, false, false);
                return;
            }
            // Default RWB projectile collision: size * .75 * BALANCE multiplier + current super bonus.
            if (a.size !== undefined || a.isHoming) {
                drawCircle(ctx, x, y, number(a.size, 12) * 0.75 * rwbMult + rwbBonus,
                    label, COLORS.active, false, false);
            }
            return;
        }

        // ANTI-SPIRAL: line, sweep, mark and projectile collisions use different radii.
        if (bossType === "antispiral") {
            var antiRadius = Math.max(1, number(opts.antiSpiralPlayerHitRadius, playerRadius || 12));
            if (type === "sweep") {
                if (a.hit === true) return;
                if (number(a.warning, 0) > 0) {
                    var sweepBounds = opts.antiSpiralBounds || {left:0,right:400};
                    drawRect(ctx, sweepBounds.left, y - 20, sweepBounds.right - sweepBounds.left,
                        40, label + " telegraph", COLORS.warning, true, false);
                } else {
                    var activeBounds = opts.antiSpiralBounds || {left:0,right:400};
                    var sweepHalf = 20 + antiRadius;
                    drawRect(ctx, activeBounds.left, y - sweepHalf,
                        activeBounds.right - activeBounds.left, sweepHalf * 2,
                        label, COLORS.active, false, false);
                }
                return;
            }
            if (a.hit === true) return;
            if (type === "beam" || (a.x1 !== undefined && a.y1 !== undefined &&
                a.x2 !== undefined && a.y2 !== undefined)) {
                if (state === "warning" || number(a.warning, 0) > 0) return;
                var beamWidth = number(a.width, 62);
                drawLine(ctx, a.x1, a.y1, a.x2, a.y2,
                    beamWidth + antiRadius * 1.44, label, COLORS.active, false);
                return;
            }
            if (type === "laser" || type === "barrierlaser") {
                if (a.hit === true) return;
                var laserBounds = opts.antiSpiralBounds || {left:0,right:400,top:55,bottom:500};
                var isBarrier = type === "barrierlaser";
                var laserBand = (isBarrier ? number(a.thickness, 38) : 23) / 2 + antiRadius;
                var verticalLaser = a.orientation === "vertical";
                var laserIsWarning = number(a.warning, 0) > 0 || state === "warning";
                if (verticalLaser) {
                    drawRect(ctx, x - laserBand, laserBounds.top + 5, laserBand * 2,
                        laserBounds.bottom - laserBounds.top - 7,
                        label + (laserIsWarning ? " telegraph" : ""),
                        laserIsWarning ? COLORS.warning : COLORS.active, laserIsWarning, false);
                } else {
                    drawRect(ctx, laserBounds.left, y - laserBand,
                        laserBounds.right - laserBounds.left, laserBand * 2,
                        label + (laserIsWarning ? " telegraph" : ""),
                        laserIsWarning ? COLORS.warning : COLORS.active, laserIsWarning, false);
                }
                return;
            }
            if (type === "zonelaser") {
                if (a.hit === true) return;
                var zoneBounds = opts.antiSpiralBounds || {left:0,right:400,top:55,bottom:500};
                var zoneHeight = Math.min(number(a.height, 96), zoneBounds.bottom - zoneBounds.top - 12);
                var zoneTravel = number(a.sweepDistance, 96);
                var zoneStartTop = a.zone === "upper" ? zoneBounds.top + 5 : zoneBounds.bottom - zoneHeight - 5;
                var zoneIsWarning = number(a.warning, 0) > 0;
                var zoneTop = zoneIsWarning ? zoneStartTop : (a.zone === "upper"
                    ? Math.min(zoneBounds.bottom - zoneHeight - 2,
                        zoneStartTop + zoneTravel * Math.max(0, Math.min(1, 1 - number(a.life, 0) / number(a.maxLife, 42))))
                    : Math.max(zoneBounds.top + 2,
                        zoneStartTop - zoneTravel * Math.max(0, Math.min(1, 1 - number(a.life, 0) / number(a.maxLife, 42)))));
                drawRect(ctx, zoneBounds.left, zoneTop, zoneBounds.right - zoneBounds.left, zoneHeight,
                    label + (zoneIsWarning ? " telegraph" : ""),
                    zoneIsWarning ? COLORS.warning : COLORS.active, zoneIsWarning, false);
                return;
            }
            if (type === "fatetrace") {
                if (String(a.phase || "") !== "rewind" || !Array.isArray(a.path)) return;
                var traceFrame = number(opts.antiSpiralFrame, -1);
                var hotSegments = a.hotUntil || {};
                for (var traceIndex = 0; traceIndex < a.path.length - 1; traceIndex++) {
                    if (number(hotSegments[traceIndex], 0) <= traceFrame) continue;
                    var traceStart = a.path[traceIndex], traceEnd = a.path[traceIndex + 1];
                    if (!traceStart || !traceEnd) continue;
                    drawLine(ctx, traceStart.x, traceStart.y, traceEnd.x, traceEnd.y,
                        (antiRadius + 7) * 2, "FATE TRACE", COLORS.active, false);
                }
                return;
            }
            if (type === "mark") {
                if (a.hit === true) return;
                if (!a.burst) {
                    drawCircle(ctx, x, y, number(a.radius, 0), label + " telegraph", COLORS.warning, true, false);
                    return;
                }
                drawCircle(ctx, x, y, number(a.radius, 0) + antiRadius,
                    label, COLORS.active, false, false);
                return;
            }
            if (type === "collapse") {
                if (a.burst !== true) return;
                drawCircle(ctx, x, y, number(a.radius, 0) + antiRadius,
                    label, COLORS.active, false, false);
                return;
            }
            if (type === "well" || type === "gravitytell" || type === "bigbang") return;
            if (type === "fall" && number(a.warning, 0) > 0) {
                var antiBounds = opts.antiSpiralBounds || {top:55,bottom:500};
                drawLine(ctx, x, antiBounds.top, x, antiBounds.bottom,
                    2, label + " telegraph", COLORS.warning, true);
                return;
            }
            // Mugann shot has its own radius coefficient; ordinary Anti-Spiral shots use .75.
            if (a.radius !== undefined && type.indexOf("mugann") >= 0) {
                drawCircle(ctx, x, y, number(a.radius, 4) + antiRadius * 0.72,
                    label, COLORS.active, false, false);
                return;
            }
            if (a.size !== undefined) {
                drawCircle(ctx, x, y, number(a.size, 8) + antiRadius * 0.75,
                    label, COLORS.active, false, false);
            } else if (a.radius !== undefined && a.damage > 0) {
                drawCircle(ctx, x, y, number(a.radius, 4) + antiRadius * 0.72,
                    label, COLORS.active, false, false);
            }
            return;
        }
    }

    function getArray(context, name) {
        try {
            if (context && typeof context[name] === "function") {
                var value = context[name]();
                return Array.isArray(value) ? value : [];
            }
        } catch (e) {}
        return [];
    }

    window.MBHitboxDebugIsEnabled = function () {
        // A temporary server verification failure hides the overlay, but does not
        // erase the user's toggle. It becomes visible again when access is confirmed.
        return enabled === true && authorized();
    };

    window.MBDrawHitboxOverlay = function (ctx, options) {
        if (!enabled || !authorized() || !ctx) return;
        try {
            var context = typeof window.getBossContext === "function" ? window.getBossContext() : null;
            if (!context) return;
            var bossType = String(context.type || "arena");
            var playerX = typeof context.getHeartX === "function" ? number(context.getHeartX(), 200) : 200;
            var playerY = typeof context.getHeartY === "function" ? number(context.getHeartY(), 400) : 400;
            var playerRadius = typeof context.getHeartHitbox === "function" ? Math.max(1, number(context.getHeartHitbox(), 6)) : 6;
            if ((bossType === "stone" || bossType === "stoneSuper") &&
                typeof window.MBGurrenGetHitboxRadius === "function") {
                playerRadius = Math.max(1, number(window.MBGurrenGetHitboxRadius(6), playerRadius));
            }
            var playerSize = typeof context.getHeartSize === "function" ? Math.max(1, number(context.getHeartSize(), playerRadius * 2)) : playerRadius * 2;
            var opts = options && typeof options === "object" ? options : {};
            var attacks = getArray(context, "getAttacks");
            var blasters = getArray(context, "getBlasters");
            var shockwaves = getArray(context, "getShockwaves");

            ctx.save();
            ctx.globalAlpha = 1;
            if (bossType === "arena" || bossType === "stone") {
                var stablePlayerRadius = bossType === "stone"
                    ? (typeof window.MBGurrenGetHitboxRadius === "function" ? window.MBGurrenGetHitboxRadius(6) : playerRadius)
                    : playerRadius;
                drawCircle(ctx, playerX, playerY, stablePlayerRadius, "PLAYER r=" + stablePlayerRadius,
                    COLORS.player, false, false);
            } else {
                drawPlayerMarker(ctx, playerX, playerY, "PLAYER CENTER · attack-specific radius");
            }

            if (typeof window.getDioStandPosition === "function") {
                var stand = window.getDioStandPosition(context);
                if (stand && Number.isFinite(Number(stand.x)) && Number.isFinite(Number(stand.y))) {
                    drawCircle(ctx, stand.x, stand.y, Math.max(2, number(stand.radius, 7)),
                        "STAND", COLORS.stand, false, true);
                }
            }

            var drawnAttackObjects = new Set();
            function drawAttackOnce(attack, index) {
                if (!attack || typeof attack !== "object" || drawnAttackObjects.has(attack)) return;
                drawnAttackObjects.add(attack);
                drawAttack(ctx, attack, bossType, playerRadius, playerSize, index, opts);
            }
            attacks.forEach(drawAttackOnce);
            if (Array.isArray(opts.extraAttacks)) {
                opts.extraAttacks.forEach(function (attack, index) {
                    drawAttackOnce(attack, "extra-" + index);
                });
            }

            blasters.forEach(function (blaster) {
                if (!blaster) return;
                var angle = number(blaster.angle, 0);
                var beamHalf = Math.max(1, number(blaster.width, 12) / 2) + playerRadius;
                var length = 800;
                drawLine(ctx, blaster.x, blaster.y,
                    number(blaster.x, 0) + Math.cos(angle) * length,
                    number(blaster.y, 0) + Math.sin(angle) * length,
                    beamHalf * 2, "BLASTER", blaster.state === "aiming" ? COLORS.warning : COLORS.active,
                    blaster.state === "aiming" || blaster.state === "charging");
            });

            shockwaves.forEach(function (wave) {
                if (!wave || wave.hit === true || number(wave.damage, 0) <= 0) return;
                if (bossType !== "rwb" || wave.canDestroy !== true) return;
                var half = number(wave.width, 6) * 0.7 + 4;
                drawAnnulus(ctx, wave.x, wave.y, number(wave.radius, 0), half,
                    "SHOCKWAVE", COLORS.active, false);
            });

            if (Array.isArray(opts.extraRects)) {
                opts.extraRects.forEach(function (rect) {
                    if (!rect) return;
                    drawRect(ctx, rect.x, rect.y, rect.w, rect.h,
                        rect.label || "SOLID", COLORS.utility, !!rect.warning, false);
                });
            }

            ctx.save();
            ctx.fillStyle = "#fff";
            ctx.font = "bold 10px monospace";
            ctx.textAlign = "left";
            ctx.shadowColor = "#000";
            ctx.shadowBlur = 4;
            ctx.fillText("HITBOX DEBUG · Y OFF · " + bossType + " · " + attacks.length + " attacks", 7, 14);
            ctx.restore();
            ctx.restore();
        } catch (error) {
            try { ctx.restore(); } catch (e) {}
            if (window.console && typeof console.warn === "function") console.warn("[HITBOX-DEBUG]", error);
        }
    };

    console.log("[HITBOX-DEBUG] Verified moderator overlay ready. Press Y to toggle (no moderator-mode switch needed).");
})();