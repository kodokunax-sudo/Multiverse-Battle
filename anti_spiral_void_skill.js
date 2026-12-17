// АНТИСПИРАЛЬЩИК — активный навык «БЕЗДНА».
// Самостоятельная система карты. Скрипт босса 1500-й волны не меняется.
(function () {
    "use strict";

    var CARD_NAMES = { "Антиспиральщик": true, "Анти-спираль": true };
    var COOLDOWN = 20000, DURATION = 3000, PULSE = 1000;
    var TOTAL_REDUCTION = 0.60, ERASE_AT = 0.10;
    var DIMENSIONS = ["size", "radius", "width", "height", "thickness", "length", "maxRadius", "w", "h"];
    var cooldownUntil = 0, field = null, tickTimer = null, renderFrame = 0, overlayCanvas = null;

    function now() { return Date.now(); }
    function mainCard() {
        try {
            if (typeof getSuperMainCardForCurrentFight === "function") {
                var c = getSuperMainCardForCurrentFight();
                if (c) return c;
            }
            return typeof getMainCard === "function" ? getMainCard() : null;
        } catch (e) { return null; }
    }
    function isCard() { var c = mainCard(); return !!(c && CARD_NAMES[c.name]); }
    function context() {
        try { return typeof getBossContext === "function" ? getBossContext() : null; }
        catch (e) { return null; }
    }
    function addArray(out, arr) {
        if (Array.isArray(arr) && out.indexOf(arr) < 0) out.push(arr);
    }

    function attackArrays(ctx) {
        var out = [];
        if (!ctx) return out;
        if (ctx.type === "arena") {
            if (typeof attacks !== "undefined") addArray(out, attacks);
            addArray(out, window.__mbGERUniqueTrainingAttacks);
            if (typeof arenaBlasters !== "undefined") addArray(out, arenaBlasters);
        } else if (ctx.type === "stone") {
            if (typeof livingStoneAttacks !== "undefined") addArray(out, livingStoneAttacks);
            if (typeof livingStoneBullets !== "undefined") addArray(out, livingStoneBullets);
            if (typeof qteBullets !== "undefined") addArray(out, qteBullets);
        } else if (ctx.type === "stoneSuper") {
            if (typeof livingStoneAttacks !== "undefined") addArray(out, livingStoneAttacks);
            if (typeof livingStoneBullets !== "undefined") addArray(out, livingStoneBullets);
            if (typeof window.getLivingStoneSuperAttacks === "function") addArray(out, window.getLivingStoneSuperAttacks());
        } else if (ctx.type === "waystar") {
            if (typeof waystarAttacks !== "undefined") addArray(out, waystarAttacks);
            if (typeof waystarEnemyBullets !== "undefined") addArray(out, waystarEnemyBullets);
            if (typeof waystarBombs !== "undefined") addArray(out, waystarBombs);
            if (typeof waystarShockwaves !== "undefined") addArray(out, waystarShockwaves);
            if (typeof waystarLightningBolts !== "undefined") addArray(out, waystarLightningBolts);
            if (typeof waystarSlashMarks !== "undefined") addArray(out, waystarSlashMarks);
            if (typeof waystarFlashBursts !== "undefined") addArray(out, waystarFlashBursts);
        } else if (ctx.type === "rwb") {
            if (typeof window.getRWBAttacks === "function") addArray(out, window.getRWBAttacks());
            if (typeof window.getRWBShockwaves === "function") addArray(out, window.getRWBShockwaves());
        } else if (ctx.type === "antispiral") {
            if (typeof window.getAntiSpiralBossAttacks === "function") addArray(out, window.getAntiSpiralBossAttacks());
            if (typeof window.getAntiSpiralBossMugannBullets === "function") addArray(out, window.getAntiSpiralBossMugannBullets());
        }
        try { if (ctx.getAttacks) addArray(out, ctx.getAttacks()); } catch (e) {}
        try { if (ctx.getBlasters) addArray(out, ctx.getBlasters()); } catch (e) {}
        try { if (ctx.getShockwaves) addArray(out, ctx.getShockwaves()); } catch (e) {}
        return out;
    }

    function centerOf(a) {
        if (!a || typeof a !== "object") return null;
        var type = String(a.type || a.kind || "").toLowerCase(), x, y, bound = 0;
        if (isFinite(Number(a.x1)) && isFinite(Number(a.y1)) &&
            isFinite(Number(a.x2)) && isFinite(Number(a.y2))) {
            x = (Number(a.x1) + Number(a.x2)) / 2;
            y = (Number(a.y1) + Number(a.y2)) / 2;
            bound = Math.hypot(Number(a.x2) - Number(a.x1), Number(a.y2) - Number(a.y1)) / 2;
        } else {
            x = Number(a.x !== undefined ? a.x : a.cx);
            y = Number(a.y !== undefined ? a.y : a.cy);
            var orientation = String(a.orientation || "").toLowerCase();
            // Для линейных атак учитываем всю линию, даже если объект хранит
            // только координату её оси, а не обе конечные точки.
            if (/zone.?laser/.test(type)) {
                x = 200;
                y = String(a.zone || "").toLowerCase() === "upper" ? 95 : 405;
                bound = Math.max(200, Number(a.height) || 0);
            } else if (orientation === "vertical" && isFinite(x)) {
                y = 250;
                bound = Math.max(bound, 250);
            } else if (orientation === "horizontal" && isFinite(y)) {
                x = 200;
                bound = Math.max(bound, 200);
            } else {
                if (!isFinite(x) && isFinite(y) && /sweep|laser|beam|line/.test(type)) { x = 200; bound = 200; }
                if (!isFinite(y) && isFinite(x) && /sweep|laser|beam|line/.test(type)) { y = 250; bound = 250; }
            }
            if (!isFinite(x) || !isFinite(y)) return null;
            var w = Number(a.width || a.w || a.size || (Number(a.radius) > 0 ? Number(a.radius) * 2 : 0)) || 0;
            var h = Number(a.height || a.h || a.size || (Number(a.radius) > 0 ? Number(a.radius) * 2 : 0)) || 0;
            var length = Number(a.length) || 0;
            if (/square|rect|block|wall|platform/.test(type)) {
                x += w / 2; y += h / 2; bound = Math.max(bound, Math.hypot(w / 2, h / 2));
            } else bound = Math.max(bound, Number(a.radius) || 0, w / 2, h / 2, length / 2);
        }
        return { x: x, y: y, bound: bound };
    }

    function dimensions(a) {
        var out = {};
        for (var i = 0; i < DIMENSIONS.length; i++) {
            var key = DIMENSIONS[i], n = Number(a[key]);
            if (isFinite(n) && n > 0) out[key] = n;
        }
        return out;
    }

    function inField(a, f) {
        var p = centerOf(a);
        return !!(p && Math.hypot(p.x - f.x, p.y - f.y) <= f.radius + p.bound);
    }

    function eraseTarget(target, arrays) {
        for (var i = 0; i < arrays.length; i++) {
            var arr = arrays[i];
            for (var j = arr.length - 1; j >= 0; j--) if (arr[j] === target) arr.splice(j, 1);
        }
        target._mbAntiVoidErased = true;
        target.destroyed = true;
        target.active = false;
        if ("life" in target) target.life = 0;
        if ("timer" in target) target.timer = 0;
        if ("hit" in target) target.hit = true;
    }

    function pulse(ctx, f, pulseTime) {
        var arrays = attackArrays(ctx), seen = new Set(), targets = [];
        for (var i = 0; i < arrays.length; i++) {
            for (var j = 0; j < arrays[i].length; j++) {
                var a = arrays[i][j];
                if (!a || typeof a !== "object" || seen.has(a) || a._mbAntiVoidErased) continue;
                seen.add(a);
                if (Object.keys(dimensions(a)).length && inField(a, f)) targets.push(a);
            }
        }

        f.lastAffectedCount = targets.length;
        f.pulseStartedAt = pulseTime;
        f.pulseCount++;
        if (!targets.length) return;

        // Один импульс уменьшает суммарный размер всех целей на 60%.
        // При двух целях каждая получает -30%, при трёх -20% и т.д.
        var factor = Math.max(0, 1 - TOTAL_REDUCTION / targets.length);
        for (var k = 0; k < targets.length; k++) {
            var target = targets[k];
            if (!target._mbAntiVoidOriginalDimensions) target._mbAntiVoidOriginalDimensions = dimensions(target);
            var original = target._mbAntiVoidOriginalDimensions, maxRatio = 0;
            for (var d = 0; d < DIMENSIONS.length; d++) {
                var key = DIMENSIONS[d];
                if (!(original[key] > 0) || !(Number(target[key]) > 0)) continue;
                target[key] = Math.max(0.01, Number(target[key]) * factor);
                maxRatio = Math.max(maxRatio, Number(target[key]) / original[key]);
            }
            if (maxRatio <= ERASE_AT) eraseTarget(target, arrays);
        }
    }

    function ensureCanvas() {
        if (overlayCanvas && overlayCanvas.isConnected) return overlayCanvas;
        var root = document.getElementById("arenaOverlay");
        if (!root) return null;
        overlayCanvas = document.createElement("canvas");
        overlayCanvas.id = "antiSpiralVoidOverlayCanvas";
        overlayCanvas.width = 400;
        overlayCanvas.height = 500;
        overlayCanvas.style.cssText = "position:fixed;display:block;pointer-events:none;z-index:3;border:0;border-radius:9px;";
        root.appendChild(overlayCanvas);
        return overlayCanvas;
    }

    function nebula(c, x, y, r, color, alpha) {
        var g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)");
        c.globalAlpha = alpha; c.fillStyle = g;
        c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
        c.globalAlpha = 1;
    }

    function drawField() {
        renderFrame = 0;
        if (!field) {
            if (overlayCanvas && overlayCanvas.parentNode) overlayCanvas.parentNode.removeChild(overlayCanvas);
            overlayCanvas = null;
            return;
        }
        var gameCanvas = document.getElementById("arenaCanvas"), visual = ensureCanvas();
        if (!gameCanvas || !visual) { renderFrame = requestAnimationFrame(drawField); return; }
        var rect = gameCanvas.getBoundingClientRect();
        if (!(rect.width > 0 && rect.height > 0)) { renderFrame = requestAnimationFrame(drawField); return; }

        visual.style.left = (rect.left + 3) + "px";
        visual.style.top = (rect.top + 3) + "px";
        visual.style.width = Math.max(1, rect.width - 6) + "px";
        visual.style.height = Math.max(1, rect.height - 6) + "px";

        var c = visual.getContext("2d");
        if (!c) { renderFrame = requestAnimationFrame(drawField); return; }
        var t = now(), f = field, fade = Math.max(0, Math.min(1, (f.endsAt - t) / 260));
        var x = f.x, y = f.y, r = f.radius;
        c.clearRect(0, 0, 400, 500);
        c.save(); c.globalAlpha = fade;
        c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip();

        var base = c.createRadialGradient(x - r * 0.15, y - r * 0.18, r * 0.04, x, y, r);
        base.addColorStop(0, "rgba(11,14,48,0.74)");
        base.addColorStop(0.48, "rgba(16,7,48,0.63)");
        base.addColorStop(1, "rgba(1,8,28,0.42)");
        c.fillStyle = base; c.fillRect(x - r, y - r, r * 2, r * 2);

        c.globalCompositeOperation = "lighter";
        nebula(c, x - r * 0.28, y - r * 0.16, r * 0.62, "rgba(82,55,255,0.42)", 0.58);
        nebula(c, x + r * 0.28, y + r * 0.22, r * 0.58, "rgba(0,190,255,0.34)", 0.52);
        nebula(c, x + r * 0.05, y - r * 0.38, r * 0.34, "rgba(255,45,190,0.26)", 0.42);

        // Звёзды мерцают по фиксированным траекториям.
        for (var i = 0; i < 42; i++) {
            var a = i * 2.399963 + 0.7;
            var dist = Math.sqrt((i + 0.5) / 42) * r * 0.86;
            var sx = x + Math.cos(a) * dist, sy = y + Math.sin(a) * dist;
            var twinkle = 0.42 + 0.48 * (0.5 + 0.5 * Math.sin(t / 170 + i * 1.73));
            c.globalAlpha = fade * twinkle;
            c.fillStyle = i % 4 === 0 ? "#d7caff" : (i % 3 === 0 ? "#8deeff" : "#ffffff");
            c.beginPath(); c.arc(sx, sy, i % 9 === 0 ? 1.7 : (i % 3 === 0 ? 1.15 : 0.7), 0, Math.PI * 2); c.fill();
        }

        // Три закрученные спиральные нити.
        c.globalAlpha = fade * 0.62; c.lineCap = "round";
        for (var arm = 0; arm < 3; arm++) {
            c.beginPath();
            for (var step = 0; step <= 110; step++) {
                var q = step / 110, spiralR = 3 + q * r * 0.78;
                var angle = q * Math.PI * 3.1 + arm * (Math.PI * 2 / 3) + t / 1050;
                var px = x + Math.cos(angle) * spiralR, py = y + Math.sin(angle) * spiralR;
                if (step === 0) c.moveTo(px, py); else c.lineTo(px, py);
            }
            c.strokeStyle = arm === 0 ? "rgba(130,115,255,0.72)" : (arm === 1 ? "rgba(75,220,255,0.54)" : "rgba(255,95,220,0.45)");
            c.lineWidth = Math.max(1, r * 0.045);
            c.shadowColor = arm === 0 ? "#766bff" : (arm === 1 ? "#45dfff" : "#ff58d8");
            c.shadowBlur = 9; c.stroke();
        }
        c.shadowBlur = 0;

        var core = c.createRadialGradient(x, y, 1, x, y, r * 0.28);
        core.addColorStop(0, "rgba(0,0,8,0.88)");
        core.addColorStop(0.62, "rgba(3,5,22,0.65)");
        core.addColorStop(1, "rgba(5,8,30,0)");
        c.globalAlpha = fade; c.fillStyle = core;
        c.beginPath(); c.arc(x, y, r * 0.3, 0, Math.PI * 2); c.fill();
        c.restore();

        // Светящийся край поля и вращающийся внешний контур.
        c.save(); c.globalAlpha = fade * 0.86;
        var edge = c.createLinearGradient(x - r, y - r, x + r, y + r);
        edge.addColorStop(0, "#8d7cff"); edge.addColorStop(0.48, "#62dfff"); edge.addColorStop(1, "#e65bd1");
        c.strokeStyle = edge; c.lineWidth = 2.2; c.shadowColor = "#8c78ff"; c.shadowBlur = 15;
        c.beginPath(); c.arc(x, y, r - 1.5, 0, Math.PI * 2); c.stroke();
        c.setLineDash([5, 8]); c.lineDashOffset = -t / 48;
        c.globalAlpha = fade * 0.5; c.lineWidth = 1.3;
        c.beginPath(); c.arc(x, y, r * 0.91, 0, Math.PI * 2); c.stroke();
        c.setLineDash([]); c.restore();

        // Расходящееся кольцо каждого импульса.
        var age = t - f.pulseStartedAt;
        if (age >= 0 && age < 720) {
            var progress = age / 720;
            c.save(); c.globalAlpha = fade * (1 - progress) * 0.9;
            c.strokeStyle = "#d9faff"; c.shadowColor = "#8a8aff"; c.shadowBlur = 18;
            c.lineWidth = 4 - progress * 2;
            c.beginPath(); c.arc(x, y, Math.max(1, r * progress), 0, Math.PI * 2); c.stroke();
            c.restore();
        }
        renderFrame = requestAnimationFrame(drawField);
    }

    function updateButton() {
        var btn = document.getElementById("antiSpiralVoidSkillBtn");
        if (!btn) return;
        var ctx = context();
        var visible = isCard() && !!ctx && !(window.__mbBossTestMode && window.__mbBossTestAbilityMode === "passive");
        btn.style.display = visible ? "block" : "none";
        if (!visible) return;

        var left = Math.max(0, cooldownUntil - now());
        btn.disabled = left > 0;
        btn.style.animation = left > 0 ? "none" : "superPulse 2s infinite";
        btn.style.background = left > 0
            ? "linear-gradient(135deg,#25243f,#343052)"
            : "linear-gradient(135deg,#17152f,#49328e,#087c9c)";
        btn.style.border = "1px solid rgba(147,204,255,.82)";
        btn.style.boxShadow = left > 0 ? "none" : "0 0 14px rgba(90,180,255,.35)";
        btn.textContent = field
            ? "🌌 БЕЗДНА · " + Math.max(0, Math.ceil((field.endsAt - now()) / 1000)) + "с"
            : (left > 0 ? "⏳ БЕЗДНА (" + Math.ceil(left / 1000) + "с)" : "🌌 БЕЗДНА [R]");

        var hint = document.getElementById("arenaSkillHint");
        if (hint) hint.textContent = "⌨️ E: СЖАТИЕ ПРОСТРАНСТВА · R: БЕЗДНА";
    }

    function stopField(resetCooldown) {
        field = null;
        if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
        if (renderFrame) { cancelAnimationFrame(renderFrame); renderFrame = 0; }
        if (overlayCanvas && overlayCanvas.parentNode) overlayCanvas.parentNode.removeChild(overlayCanvas);
        overlayCanvas = null;
        if (resetCooldown) cooldownUntil = 0;
        updateButton();
    }

    function tick() {
        if (!field) { stopField(false); return; }
        var ctx = context();
        if (!ctx || !isCard() || ctx.type !== field.contextType) { stopField(true); return; }
        var t = now();
        while (field.pulseCount < 3 && t >= field.nextPulseAt && field.nextPulseAt < field.endsAt) {
            pulse(ctx, field, field.nextPulseAt);
            field.nextPulseAt += PULSE;
            try { if (ctx.playSound) ctx.playSound(170, "sine", 0.16, 0.055); } catch (e) {}
        }
        if (t >= field.endsAt) { stopField(false); return; }
        updateButton();
    }

    function useAntiSpiralVoidSkill() {
        var ctx = context();
        if (!isCard() || !ctx) {
            if (typeof showFloatingText === "function") showFloatingText("«БЕЗДНА» доступна главной карте Антиспиральщика только в бою.", "#ff7777");
            return false;
        }
        var t = now(), left = cooldownUntil - t;
        if (left > 0) {
            if (typeof showFloatingText === "function") showFloatingText("⏳ БЕЗДНА: " + Math.ceil(left / 1000) + "с", "#a9a0ff");
            return false;
        }
        if (field) return false;

        var playerSize = 14;
        try { playerSize = Math.max(8, Number(ctx.getHeartSize()) || 14); } catch (e) {}
        var radius = Math.max(88, Math.min(384, playerSize * 8));
        var x = Number(ctx.getHeartX()), y = Number(ctx.getHeartY());
        if (!isFinite(x) || !isFinite(y)) return false;

        cooldownUntil = t + COOLDOWN;
        field = {
            x: x, y: y, radius: radius, startedAt: t, endsAt: t + DURATION,
            nextPulseAt: t + PULSE, pulseStartedAt: t, pulseCount: 0,
            lastAffectedCount: 0, contextType: ctx.type
        };

        // Первый удар сразу; ещё два импульса проходят через 1 и 2 секунды.
        pulse(ctx, field, t);
        try {
            if (ctx.spawnFloatingText) ctx.spawnFloatingText(x, y - radius - 12, "БЕЗДНА!", "#a8d7ff");
            if (ctx.playSound) ctx.playSound(120, "sine", 0.24, 0.08);
        } catch (e) {}

        if (!tickTimer) tickTimer = setInterval(tick, 35);
        if (!renderFrame) renderFrame = requestAnimationFrame(drawField);
        updateButton();
        return true;
    }

    window.useAntiSpiralVoidSkill = useAntiSpiralVoidSkill;
    window.MBAntiSpiralVoidSkill = useAntiSpiralVoidSkill;

    if (typeof window.updateSuperButton === "function" && !window.updateSuperButton._mbVoidWrapped) {
        var originalUpdate = window.updateSuperButton;
        var wrappedUpdate = function () {
            var result = originalUpdate.apply(this, arguments);
            updateButton();
            return result;
        };
        wrappedUpdate._mbVoidWrapped = true;
        window.updateSuperButton = wrappedUpdate;
    }
    if (typeof window.resetAllSupers === "function" && !window.resetAllSupers._mbVoidWrapped) {
        var originalReset = window.resetAllSupers;
        var wrappedReset = function () {
            stopField(true);
            return originalReset.apply(this, arguments);
        };
        wrappedReset._mbVoidWrapped = true;
        window.resetAllSupers = wrappedReset;
    }

    setInterval(updateButton, 180);
    if (document.readyState === "complete" || document.readyState === "interactive") setTimeout(updateButton, 0);
    else document.addEventListener("DOMContentLoaded", updateButton, { once: true });
})();