// ============================================================
// MODERATOR HITBOX DEBUG — toggle with Y (moderator only)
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
                window.MBHasModeratorAccess() === true &&
                typeof mode !== "undefined" && mode === "moder";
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
        if (!authorized()) {
            enabled = false;
            return;
        }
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

    function drawAttack(ctx, a, bossType, playerRadius, playerSize, index) {
        if (!a || typeof a !== "object") return;
        var type = String(a.type || a.kind || "attack").toLowerCase();
        var warning = isWarning(a);
        var color = warning ? COLORS.warning : COLORS.active;
        var label = type + (Number(a.damage) > 0 ? " " + Math.round(Number(a.damage)) : "");
        var x = number(a.x, 0), y = number(a.y, 0);
        var r = Math.max(1, number(a.radius, number(a.r, number(a.size, 8))));
        var width = Math.max(1, number(a.width, number(a.thickness, r * 2)));
        var height = Math.max(1, number(a.height, r * 2));

        if (bossType === "arena") {
            if (type === "bomb") {
                if (number(a.timer, 1) <= 0) {
                    var progress = Math.min(1, Math.abs(number(a.timer, 0)) / 35);
                    drawCircle(ctx, x, y, number(a.maxRadius, 40) * progress + playerRadius, label, color, warning, true);
                } else {
                    drawCircle(ctx, x, y, Math.max(12, number(a.maxRadius, 40)) + playerRadius, label + " fuse", color, true, false);
                }
                return;
            }
            if (type === "ring") {
                var ringRadius = number(a.radius, 0);
                var ringHalf = number(a.thickness, number(a.width, 16)) / 2 + playerRadius;
                drawCircle(ctx, x, y, ringRadius + ringHalf, label, color, warning, false);
                drawCircle(ctx, x, y, Math.max(0.5, ringRadius - ringHalf), "", color, warning, false);
                return;
            }
            if (type === "circle" || type === "rainbow" || type === "healCircle") {
                drawCircle(ctx, x, y, Math.max(0.5, number(a.radius, 10) - 2) + playerRadius, label, color, warning, true);
                return;
            }
            if (type === "sword") {
                drawCircle(ctx, x, y, number(a.size, 20) / 2 + playerRadius, label, color, warning, true);
                return;
            }
            if (type === "laser" || type === "spike") {
                if (type === "laser") drawRect(ctx, x - width / 2 - playerRadius, 0, width + playerRadius * 2, 500, label, color, warning, true);
                else drawRect(ctx, x - 30 - playerRadius, 500 - number(a.height, 0), 60 + playerRadius * 2, number(a.height, 0), label, color, warning, true);
                return;
            }
            var arenaSize = Math.max(1, number(a.size, 20));
            drawRect(ctx, x - playerRadius, y - playerRadius, arenaSize + playerRadius * 2, arenaSize + playerRadius * 2, label, color, warning, true);
            return;
        }

        if (bossType === "stone" || bossType === "stoneSuper") {
            if (type === "gravity_well" || type === "reflected") return;
            if (type === "ring") {
                var stoneHalf = number(a.thickness, 18) / 2 + playerRadius;
                drawCircle(ctx, x, y, number(a.radius, 10) + stoneHalf, label, color, warning, false);
                drawCircle(ctx, x, y, Math.max(0.5, number(a.radius, 10) - stoneHalf), "", color, warning, false);
                return;
            }
            if (type === "laser") {
                drawRect(ctx, x - number(a.width, 12) / 2 - playerRadius, 0,
                    number(a.width, 12) + playerRadius * 2, 500, label, color, warning, true);
                return;
            }
            if (type === "spike") {
                if (number(a.warningTimer, 0) > 0) {
                    drawRect(ctx, x - 30 - playerRadius, 500 - number(a.height, 0),
                        60 + playerRadius * 2, number(a.height, 0), label, color, true, false);
                } else if (number(a.height, 0) > 10) {
                    drawRect(ctx, x - 30 - playerRadius, 500 - number(a.height, 0),
                        60 + playerRadius * 2, number(a.height, 0), label, color, false, true);
                }
                return;
            }
            if (type === "gravity_stone") {
                drawCircle(ctx, x, y, number(a.size, 12) + playerRadius, label, color, warning, true);
                return;
            }
            var stoneRadius = number(a.r, number(a.size, number(a.radius, 8)));
            drawCircle(ctx, x, y, stoneRadius + playerRadius, label, color, warning, true);
            if (Array.isArray(a.path) && a.path.length > 1) {
                for (var p = 1; p < a.path.length; p++) {
                    var p0 = a.path[p - 1], p1 = a.path[p];
                    if (p0 && p1) drawLine(ctx, p0.x, p0.y, p1.x, p1.y,
                        Math.max(2, number(a.width, stoneRadius * 2) + playerRadius * 2), "", color, warning);
                }
            }
            return;
        }

        if (bossType === "rwb") {
            if (a.hit === true || a.state === "done") return;
            if (type === "wb_reflect_vortex") {
                drawCircle(ctx, x, y, number(a.radius, 62), label + " area", COLORS.utility, true, false);
                return;
            }
            if (type === "wb_fruit_punch") {
                var lineActive = a.state === "active";
                drawLine(ctx, a.originX, a.originY, a.endX, a.endY,
                    number(a.width, 14) + 14, label, lineActive ? color : COLORS.warning, !lineActive);
                return;
            }
            if (type === "wb_crescent_slash") {
                var band = number(a.width, 92) / 2 + 7;
                drawRect(ctx, 0, y - band, 400, band * 2, label, color, warning || a.state !== "flying", true);
                return;
            }
            if (type === "tsunami") {
                var waveH = number(a.currentHeight, number(a.height, 100)) / 2 + 6;
                var waveX = a.fromRight ? x : 0;
                var waveW = a.fromRight ? Math.max(0, 400 - x) : Math.max(0, number(a.width, 400));
                drawRect(ctx, waveX, y - waveH, waveW, waveH * 2, label, color, warning, true);
                return;
            }
            if (type === "roger_slash" || type === "roger_cross") {
                var strip = number(a.width, 20) * 0.7 / 2 + 4;
                var horizontal = type === "roger_slash" ? a.direction === "horizontal" : a.dir !== "vertical";
                if (horizontal) drawRect(ctx, 0, y - strip, 400, strip * 2, label, color, warning || a.state !== "active", true);
                else drawRect(ctx, x - strip, 0, strip * 2, 500, label, color, warning || a.state !== "active", true);
                return;
            }
            if (type === "wb_giant_rock_warning") {
                drawCircle(ctx, number(a.targetX, x), number(a.targetY, 0), number(a.combo, false) ? 32 : 40, "rock impact", COLORS.warning, true, false);
                return;
            }
            if (type === "wb_center_wave") {
                drawRect(ctx, 0, y - 15, 400, 30, label, COLORS.warning, true, false);
                return;
            }
            if (type === "gura_crack") {
                drawCircle(ctx, x, y, number(a.radius, number(a.maxRadius, 0)) * (a.state === "active" ? 0.85 : 1) + (a.state === "active" ? 4 : 0), label, color, warning || a.state !== "active", true);
                return;
            }
            if (type === "hell_fire" && a.state !== "exploding") {
                drawCircle(ctx, number(a.targetX, x), number(a.targetY, y), number(a.size, 16), "impact", COLORS.warning, true, false);
                return;
            }
            if (type === "wb_reflected_bullet" || type === "giant_rock" || type === "rock" || type === "fire_piece" || type === "fist" || type === "blade") {
                var rwbRadius = type === "giant_rock" || type === "rock"
                    ? number(a.size, 16) * 0.75 + playerRadius
                    : number(a.size, 12) + playerSize * 0.65;
                drawCircle(ctx, x, y, rwbRadius, label, color, warning, true);
                return;
            }
            if (type === "haki_wave") {
                var hakiHalf = number(a.size, 12) * 0.6 + 4;
                drawRect(ctx, x - hakiHalf, y - hakiHalf, hakiHalf * 2, hakiHalf * 2, label, color, warning, true);
                return;
            }
            if (type === "titan_fist") {
                drawCircle(ctx, x, y, number(a.size, 32) * 0.7 + playerRadius, label, color, warning, true);
                return;
            }
            var rwbGeneric = number(a.radius, number(a.size, 12)) + playerRadius * 0.6;
            drawCircle(ctx, x, y, rwbGeneric, label, color, warning, true);
            return;
        }

        if (bossType === "waystar") {
            if (type === "laser") {
                var laserHalf = number(a.width, 20) / 2 + playerRadius;
                drawRect(ctx, x - laserHalf, 0, laserHalf * 2, 500, label, color, warning || a.state !== "active", true);
                return;
            }
            if (type === "giant_laser") {
                var angle = number(a.angle, 0);
                drawLine(ctx, x - Math.cos(angle) * 600, y - Math.sin(angle) * 600,
                    x + Math.cos(angle) * 600, y + Math.sin(angle) * 600,
                    number(a.width, 18) + playerRadius * 2, label, color, warning || a.state !== "active");
                return;
            }
            if (type === "bomb" || a.exploded === true) {
                drawCircle(ctx, x, y, number(a.radius, 32) + playerRadius, label, color, !a.exploded, true);
                return;
            }
            if (type === "waystar_dash") {
                drawCircle(ctx, x, y, number(a.radius, number(a.size, 26)) + playerRadius, label, color, warning, true);
                return;
            }
            if (type === "meteor" || type === "spiral" || type === "star_rain" || type === "shotgun_bullet" || type === "orb") {
                drawCircle(ctx, x, y, number(a.size, number(a.radius, 8)) + playerRadius, label, color, warning, true);
                return;
            }
            if (type === "ring" || type === "shockwave") {
                var wsHalf = number(a.width, number(a.thickness, 8)) / 2 + playerRadius;
                drawCircle(ctx, x, y, number(a.radius, 10) + wsHalf, label, color, warning, false);
                drawCircle(ctx, x, y, Math.max(0.5, number(a.radius, 10) - wsHalf), "", color, warning, false);
                return;
            }
            drawCircle(ctx, x, y, number(a.radius, number(a.size, 10)) + playerRadius, label, color, warning, true);
            return;
        }

        if (bossType === "antispiral") {
            if (type === "barrierLaser" || type === "laser") {
                var thickness = number(a.thickness, number(a.width, 14)) / 2 + playerRadius;
                if (a.orientation === "vertical") drawRect(ctx, x - thickness, 45, thickness * 2, 455, label, color, warning || number(a.warning, 0) > 0, true);
                else if (a.orientation === "horizontal") drawRect(ctx, 0, y - thickness, 400, thickness * 2, label, color, warning || number(a.warning, 0) > 0, true);
                else drawCircle(ctx, x, y, number(a.radius, 12) + playerRadius, label, color, warning, true);
                return;
            }
            if (type === "sectorWall" || type === "wall") {
                if (number(a.w, number(a.width, 0)) > 0 && number(a.h, number(a.height, 0)) > 0) {
                    drawRect(ctx, x, y, number(a.w, a.width), number(a.h, a.height), label, color, warning, true);
                } else {
                    drawRect(ctx, x - width / 2, y - height / 2, width, height, label, color, warning, true);
                }
                return;
            }
            if (a.orientation && (type.indexOf("beam") >= 0 || type.indexOf("barrier") >= 0)) {
                if (a.orientation === "vertical") drawRect(ctx, x - width / 2 - playerRadius, 45, width + playerRadius * 2, 455, label, color, warning, true);
                else drawRect(ctx, 0, y - height / 2 - playerRadius, 400, height + playerRadius * 2, label, color, warning, true);
                return;
            }
            if (type === "ring" || a.kind === "ring" || a.radius > 0) {
                drawCircle(ctx, x, y, number(a.radius, number(a.r, 10)) + playerRadius, label, color, warning, true);
                return;
            }
            drawCircle(ctx, x, y, number(a.radius, number(a.r, number(a.size, 8))) + playerRadius, label, color, warning, true);
            return;
        }

        if (Array.isArray(a.segments) && a.segments.length) {
            a.segments.forEach(function (segment) {
                if (!segment) return;
                drawLine(ctx, segment.x1, segment.y1, segment.x2, segment.y2,
                    number(segment.width, number(a.width, 12)) + playerRadius * 2, label, color, warning);
            });
            return;
        }
        if (Array.isArray(a.path) && a.path.length > 1) {
            for (var p = 1; p < a.path.length; p++) {
                var previous = a.path[p - 1], current = a.path[p];
                if (previous && current) drawLine(ctx, previous.x, previous.y, current.x, current.y,
                    width + playerRadius * 2, label, color, warning);
            }
            return;
        }
        if (a.x1 !== undefined && a.y1 !== undefined && a.x2 !== undefined && a.y2 !== undefined) {
            drawLine(ctx, a.x1, a.y1, a.x2, a.y2, width + playerRadius * 2, label, color, warning);
            return;
        }
        if (a.w !== undefined || a.h !== undefined || a.width !== undefined && a.height !== undefined) {
            drawRect(ctx, x - playerRadius, y - playerRadius,
                number(a.w, number(a.width, width)) + playerRadius * 2,
                number(a.h, number(a.height, height)) + playerRadius * 2,
                label, color, warning, true);
            return;
        }
        drawCircle(ctx, x, y, r + playerRadius, label, color, warning, true);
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
        if (!authorized()) enabled = false;
        return enabled === true && authorized();
    };

    window.MBDrawHitboxOverlay = function (ctx, options) {
        if (!enabled || !authorized() || !ctx) {
            if (!authorized()) enabled = false;
            return;
        }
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
            var playerLabel = "PLAYER r=" + playerRadius;
            var attacks = getArray(context, "getAttacks");
            var blasters = getArray(context, "getBlasters");
            var shockwaves = getArray(context, "getShockwaves");
            var opts = options && typeof options === "object" ? options : {};

            ctx.save();
            ctx.globalAlpha = 1;
            drawCircle(ctx, playerX, playerY, playerRadius, playerLabel, COLORS.player, false, true);

            if (typeof window.getDioStandPosition === "function") {
                var stand = window.getDioStandPosition(context);
                if (stand && Number.isFinite(Number(stand.x)) && Number.isFinite(Number(stand.y))) {
                    drawCircle(ctx, stand.x, stand.y, Math.max(2, number(stand.radius, 7)),
                        "STAND", COLORS.stand, false, true);
                }
            }

            attacks.forEach(function (attack, index) {
                drawAttack(ctx, attack, bossType, playerRadius, playerSize, index);
            });
            if (Array.isArray(opts.extraAttacks)) {
                opts.extraAttacks.forEach(function (attack, index) {
                    drawAttack(ctx, attack, bossType, playerRadius, playerSize, "extra-" + index);
                });
            }

            blasters.forEach(function (blaster) {
                if (!blaster) return;
                var angle = number(blaster.angle, 0);
                var beamWidth = number(blaster.width, 12) + playerRadius * 2;
                var length = 800;
                drawLine(ctx, blaster.x, blaster.y,
                    number(blaster.x, 0) + Math.cos(angle) * length,
                    number(blaster.y, 0) + Math.sin(angle) * length,
                    beamWidth, "BLASTER", blaster.state === "aiming" ? COLORS.warning : COLORS.active,
                    blaster.state === "aiming" || blaster.state === "charging");
            });

            shockwaves.forEach(function (wave) {
                if (!wave || wave.hit === true || number(wave.damage, 0) <= 0) return;
                var half = number(wave.width, 6) / 2 + playerRadius;
                var radius = number(wave.radius, 0);
                drawCircle(ctx, wave.x, wave.y, radius + half, "SHOCKWAVE", COLORS.active, false, false);
                drawCircle(ctx, wave.x, wave.y, Math.max(0.5, radius - half), "", COLORS.active, false, false);
            });

            if (opts.playerRect) {
                var pr = opts.playerRect;
                drawRect(ctx, number(pr.x, playerX) - number(pr.halfW, playerRadius),
                    number(pr.y, playerY) - number(pr.halfH, playerRadius),
                    number(pr.halfW, playerRadius) * 2, number(pr.halfH, playerRadius) * 2,
                    "PLAYER RECT", COLORS.player, false, true);
            }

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

    console.log("[HITBOX-DEBUG] Moderator overlay ready. Press Y to toggle.");
})();