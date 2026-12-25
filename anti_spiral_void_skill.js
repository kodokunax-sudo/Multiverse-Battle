// АНТИСПИРАЛЬЩИК — активный навык «БЕЗДНА».
// Самостоятельная система карты. Скрипт босса 1500-й волны не меняется.
(function () {
    "use strict";

    var CARD_NAMES = { "Антиспиральщик": true, "Анти-спираль": true };
    var COOLDOWN = 15000, DURATION = 8000, PULSE = 1000;
    var MAX_USES_PER_FIGHT = 5, usesThisFight = 0, trackedBossType = null;
    var ATTACK_SLOW_FACTOR = 0.61; // 39% замедления, на 30% сильнее прежних 30%.
    var TOTAL_REDUCTION = 0.80, ERASE_AT = 0.10;
    var DIMENSIONS = ["size", "radius", "width", "height", "thickness", "length", "maxRadius", "w", "h"];
    var cooldownUntil = 0, field = null, tickTimer = null;
    var AVOID_COUNTER_MAX = 100, AVOID_ZONE_RADIUS_MULT = 9.6;
    var avoidCounter = 0, avoidStates = new Map(), avoidContextType = null;

    function now() { return Date.now(); }
    function mainCard() {
        try {
            if (typeof getSuperMainCardForCurrentFight === "function") {
                var c = getSuperMainCardForCurrentFight();
                if (c) return c;
            }
            if (typeof getMainCard === "function") {
                var current = getMainCard();
                if (current) return current;
            }
            if (typeof window.getSecretHeartMainCardName === "function") {
                var currentName = window.getSecretHeartMainCardName();
                if (currentName) return { name: currentName };
            }
            return null;
        } catch (e) { return null; }
    }
    function isCard() {
        var c = mainCard();
        if (c && CARD_NAMES[c.name]) return true;
        try {
            var name = typeof window.getSecretHeartMainCardName === "function"
                ? window.getSecretHeartMainCardName() : "";
            return !!CARD_NAMES[name];
        } catch (e) { return false; }
    }
    function context() {
        try { return typeof getBossContext === "function" ? getBossContext() : null; }
        catch (e) { return null; }
    }
    function addArray(out, arr) {
        if (Array.isArray(arr) && out.indexOf(arr) < 0) out.push(arr);
    }

    // Защитная проверка: игрок никогда не является целью «БЕЗДНЫ»,
    // даже если его объект случайно окажется в одном из массивов атак.
    function getPlayerObject(ctx) {
        if (!ctx) return null;
        try {
            switch (ctx.type) {
                case "arena": return typeof heart !== "undefined" ? heart : null;
                case "waystar": return typeof waystarPlayer !== "undefined" ? waystarPlayer : null;
                case "stone": return typeof livingStonePlayer !== "undefined" ? livingStonePlayer : null;
                case "stoneSuper": return typeof window.getLivingStoneSuperHeart === "function" ? window.getLivingStoneSuperHeart() : null;
                case "rwb": return typeof window.getRWBPlayer === "function" ? window.getRWBPlayer() : null;
                case "antispiral": return typeof window.getAntiSpiralBossPlayer === "function" ? window.getAntiSpiralBossPlayer() : null;
                default: return null;
            }
        } catch (e) { return null; }
    }

    function isPlayerObject(a, ctx) {
        var player = getPlayerObject(ctx);
        return !!(player && a === player);
    }

    function attackArrays(ctx) {
        if (ctx && typeof window.MBAntiSpiralGetAttackArrays === "function") {
            var shared = window.MBAntiSpiralGetAttackArrays(ctx);
            if (Array.isArray(shared)) return shared;
        }
        var out = [];
        if (!ctx) return out;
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

    function getAvoidanceZone(ctx) {
        if (!ctx || !isCard()) return null;
        var x = Number(ctx.getHeartX()), y = Number(ctx.getHeartY());
        if (!isFinite(x) || !isFinite(y)) return null;
        var size = 12;
        try { size = Math.max(5, Number(ctx.getHeartSize()) || 12); } catch (e) {}
        return { id: "blue", stamp: 0, x: x, y: y, radius: Math.max(90, Math.min(168, size * AVOID_ZONE_RADIUS_MULT)) };
    }
    function getAvoidanceZones(ctx) {
        var zones = [];
        var blueZone = getAvoidanceZone(ctx);
        if (blueZone) zones.push(blueZone);

        // «БЕЗДНА» становится второй зоной учёта на всё время существования поля.
        // Её край виден как большая граница самой Безды и отдельно считает безопасные проходы.
        if (field && ctx && field.contextType === ctx.type && field.endsAt > now()) {
            zones.push({
                id: "abyss",
                stamp: Number(field.startedAt) || 0,
                x: field.x,
                y: field.y,
                radius: field.radius
            });
        }
        return zones;
    }
    function makeAvoidanceZoneState(point, zone) {
        var rx = point.x - zone.x, ry = point.y - zone.y;
        var edge = zone.radius + Math.max(0, Math.min(14, Number(point.bound) || 0));
        var inside = rx * rx + ry * ry <= edge * edge;
        return {
            stamp: zone.stamp,
            // Если снаряд впервые обнаружен уже внутри круга, считаем,
            // что он вошёл до первого кадра наблюдения. Его безопасный выход
            // тоже должен засчитываться, особенно после увеличения радиуса зоны.
            entered: inside,
            inside: inside,
            prevX: rx,
            prevY: ry
        };
    }
    function segmentTouchesCircle(x1, y1, x2, y2, radius) {
        var dx = x2 - x1, dy = y2 - y1, lenSq = dx * dx + dy * dy;
        var t = lenSq > 0.0001 ? Math.max(0, Math.min(1, -(x1 * dx + y1 * dy) / lenSq)) : 0;
        var cx = x1 + dx * t, cy = y1 + dy * t;
        return cx * cx + cy * cy <= radius * radius;
    }
    function wasCountedInAvoidanceZone(attack, zoneId) {
        var counted = attack && attack._mbAntispiralAvoidZonesCounted;
        return !!(counted && typeof counted === "object" && counted[zoneId]);
    }
    function awardAvoidancePoint(attack, zoneId, amount) {
        if (avoidCounter >= AVOID_COUNTER_MAX || wasCountedInAvoidanceZone(attack, zoneId)) return false;
        if (attack) {
            try {
                if (!attack._mbAntispiralAvoidZonesCounted ||
                    typeof attack._mbAntispiralAvoidZonesCounted !== "object") {
                    attack._mbAntispiralAvoidZonesCounted = {};
                }
                attack._mbAntispiralAvoidZonesCounted[zoneId] = true;
            } catch (e) {}
        }
        var points = Math.max(1, Math.floor(Number(amount) || 1));
        avoidCounter = Math.min(AVOID_COUNTER_MAX, avoidCounter + points);
        updateAvoidanceHud();
        return true;
    }
    function resetAvoidanceCounter() {
        avoidCounter = 0;
        avoidStates.clear();
        avoidContextType = null;
        updateAvoidanceHud();
    }
    function updateAvoidanceHud() {
        var el = document.getElementById("antispiralAvoidCounterHud");
        if (!el) return;
        // This module is loaded for every player. Do not query the active boss
        // context at 5.5 Hz when the main card is not Anti-Spiral.
        if (!isCard()) {
            if (el.style.display !== "none") el.style.display = "none";
            return;
        }
        var ctx = context();
        var visible = !!ctx;
        var nextDisplay = visible ? "block" : "none";
        if (el.style.display !== nextDisplay) el.style.display = nextDisplay;
        if (!visible) return;
        var activeLeft = 0;
        try {
            if (typeof _superState !== "undefined" && _superState.antispiralActive)
                activeLeft = Math.max(0, (Number(_superState.antispiralDurationUntil) - now()) / 1000);
        } catch (e) {}
        var nextText = activeLeft > 0
            ? "🌀 ПРОХОДЫ " + avoidCounter + "/100 · СЖАТИЕ " + activeLeft.toFixed(1) + "с"
            : "🌀 ПРОХОДЫ " + avoidCounter + "/100 · SUPER " + (avoidCounter / 10).toFixed(1) + "с";
        if (el.textContent !== nextText) el.textContent = nextText;
    }
    function updateAvoidanceCounter() {
        // Check the selected card before resolving getBossContext() or reading
        // any projectile arrays. This timer runs 22 times per second globally.
        if (!isCard()) {
            if (avoidCounter || avoidStates.size) resetAvoidanceCounter();
            return;
        }
        var ctx = context();
        if (!ctx) return;
        if (avoidContextType !== ctx.type) {
            if (avoidContextType !== null) resetAvoidanceCounter();
            avoidContextType = ctx.type;
        }
        if (avoidCounter >= AVOID_COUNTER_MAX) {
            avoidStates.clear();
            updateAvoidanceHud();
            return;
        }

        // Во время «Сжатия пространства» каждая новая атака, входящая
        // в любую из зон, сразу приносит двойное количество очков.
        var compressionActive = typeof _superState !== "undefined" && !!_superState.antispiralActive;
        var pointsPerCompressionEntry = compressionActive ? 2 : 1;
        var zones = getAvoidanceZones(ctx);
        if (!zones.length) return;
        var activeZoneIds = new Set(zones.map(function(zone) { return zone.id; }));
        var arrays = attackArrays(ctx), seen = new Set(), t = now();
        var player = getPlayerObject(ctx);

        for (var i = 0; i < arrays.length; i++) {
            var list = arrays[i];
            for (var j = 0; j < list.length; j++) {
                var a = list[j];
                if (!a || typeof a !== "object" || seen.has(a) || a === player) continue;
                seen.add(a);

                var state = avoidStates.get(a);
                if (a._mbAntispiralAvoidZonePlayerHit) {
                    if (state) state.hit = true;
                    continue;
                }

                var p = centerOf(a);
                if (!p) continue;
                if (!state) {
                    state = { zones: {}, lastSeen: t, hit: false };
                    for (var zi = 0; zi < zones.length; zi++) {
                        var initialZoneState = makeAvoidanceZoneState(p, zones[zi]);
                        state.zones[zones[zi].id] = initialZoneState;
                        // Снаряд мог впервые появиться уже внутри зоны во время
                        // Сжатия. Считаем это попаданием в зону и начисляем ×2.
                        if (compressionActive && initialZoneState.inside) {
                            awardAvoidancePoint(a, zones[zi].id, 2);
                        }
                    }
                    avoidStates.set(a, state);
                    continue;
                }

                state.lastSeen = t;
                if (state.hit) continue;

                // Убираем состояние исчезнувшей зоны. Новая активация Бездыни
                // получает свежую геометрию, не сбрасывая уже начисленные очки.
                Object.keys(state.zones).forEach(function(zoneId) {
                    if (!activeZoneIds.has(zoneId)) delete state.zones[zoneId];
                });

                for (var zi2 = 0; zi2 < zones.length; zi2++) {
                    var zone = zones[zi2];
                    if (wasCountedInAvoidanceZone(a, zone.id)) continue;

                    var zoneState = state.zones[zone.id];
                    if (!zoneState || zoneState.stamp !== zone.stamp) {
                        state.zones[zone.id] = makeAvoidanceZoneState(p, zone);
                        continue;
                    }

                    var rx = p.x - zone.x, ry = p.y - zone.y;
                    var edge = zone.radius + Math.max(0, Math.min(14, Number(p.bound) || 0));
                    var inside = rx * rx + ry * ry <= edge * edge;
                    var crossed = segmentTouchesCircle(zoneState.prevX, zoneState.prevY, rx, ry, edge);
                    var wasOutside = !zoneState.inside;

                    if (!zoneState.entered && wasOutside && crossed) {
                        if (inside) {
                            zoneState.entered = true;
                            zoneState.inside = true;
                            if (compressionActive) {
                                awardAvoidancePoint(a, zone.id, pointsPerCompressionEntry);
                            }
                        } else {
                            awardAvoidancePoint(a, zone.id, pointsPerCompressionEntry);
                            continue;
                        }
                    } else if (zoneState.entered && zoneState.inside && !inside) {
                        // Если атака вошла до активации Сжатия, обычное очко
                        // остаётся за её завершённый безопасный проход.
                        awardAvoidancePoint(a, zone.id, 1);
                        continue;
                    } else if (zoneState.entered && inside) {
                        zoneState.inside = true;
                    } else if (!zoneState.entered) {
                        zoneState.inside = inside;
                    }

                    zoneState.prevX = rx;
                    zoneState.prevY = ry;
                }
            }
        }

        // Снаряд, исчезнувший внутри любой зоны, не считается безопасно прошедшим.
        avoidStates.forEach(function(state, attack) {
            if (!seen.has(attack) && t - state.lastSeen > 90) avoidStates.delete(attack);
        });
        updateAvoidanceHud();
    }
    window.MBAntiSpiralMarkAvoidanceZoneHit = function(attack) {
        if (!attack || typeof attack !== "object") return;
        attack._mbAntispiralAvoidZonePlayerHit = true;
        var state = avoidStates.get(attack);
        if (state) state.hit = true;
    };
    window.MBAntiSpiralGetAvoidCounter = function() { return avoidCounter; };
    window.MBAntiSpiralConsumeAvoidCounter = function() {
        var value = avoidCounter;
        avoidCounter = 0;
        avoidStates.clear();
        updateAvoidanceHud();
        return value;
    };
    window.MBAntiSpiralResetAvoidCounter = resetAvoidanceCounter;

    var VELOCITY_KEYS = ["spd", "spdX", "spdY", "vx", "vy", "speedX", "speedY", "velocityX", "velocityY"];
    function getVelocityKeys(a) {
        var keys = [];
        for (var i = 0; i < VELOCITY_KEYS.length; i++) {
            var key = VELOCITY_KEYS[i];
            if (key in a && isFinite(Number(a[key]))) keys.push(key);
        }
        // Некоторые снаряды задают направление через angle и только speed.
        if (!keys.length && "speed" in a && isFinite(Number(a.speed))) keys.push("speed");
        return keys;
    }

    function restoreSlowAttack(a) {
        if (!a || !a._mbAntiVoidSlowState) return;
        var state = a._mbAntiVoidSlowState;
        for (var i = 0; i < state.keys.length; i++) {
            var key = state.keys[i];
            if (!(key in a)) continue;
            var current = Number(a[key]), applied = Number(state.applied[key]);
            if (isFinite(current) && isFinite(applied) && Math.abs(current - applied) < 0.000001) {
                a[key] = state.base[key];
            }
        }
        try { delete a._mbAntiVoidSlowState; } catch (e) { a._mbAntiVoidSlowState = null; }
    }

    function slowAttack(a, f) {
        if (!a || typeof a !== "object" || a._mbAntiVoidErased) return false;
        if (!Object.keys(dimensions(a)).length || !inField(a, f)) return false;

        var keys = getVelocityKeys(a);
        if (!keys.length) return false;
        var state = a._mbAntiVoidSlowState;
        if (!state) {
            state = { keys: [], base: {}, applied: {} };
            a._mbAntiVoidSlowState = state;
        }

        for (var i = 0; i < keys.length; i++) {
            var key = keys[i], current = Number(a[key]);
            if (!isFinite(current)) continue;
            if (state.keys.indexOf(key) < 0) {
                state.keys.push(key);
                state.base[key] = current;
            } else if (Object.prototype.hasOwnProperty.call(state.applied, key) &&
                       Math.abs(current - state.applied[key]) > 0.000001) {
                // Если другая механика меняет скорость внутри зоны,
                // запоминаем новое значение и сохраняем её модификатор.
                state.base[key] = current;
            }
            var slowed = state.base[key] * ATTACK_SLOW_FACTOR;
            a[key] = slowed;
            state.applied[key] = slowed;
        }
        return state.keys.length > 0;
    }

    function updateAttackSlow(ctx) {
        if (!field) return;
        var arrays = attackArrays(ctx), seen = new Set();
        for (var i = 0; i < arrays.length; i++) {
            var arr = arrays[i];
            for (var j = 0; j < arr.length; j++) {
                var a = arr[j];
                if (!a || typeof a !== "object" || seen.has(a)) continue;
                seen.add(a);
                if (isPlayerObject(a, ctx)) {
                    restoreSlowAttack(a);
                    field.slowedTargets.delete(a);
                    continue;
                }
                if (slowAttack(a, field)) field.slowedTargets.add(a);
                else if (field.slowedTargets.has(a)) {
                    restoreSlowAttack(a);
                    field.slowedTargets.delete(a);
                }
            }
        }

        // Восстанавливаем скорость и у объектов, которые исчезли из массива.
        var tracked = Array.from(field.slowedTargets);
        for (var k = 0; k < tracked.length; k++) {
            if (!seen.has(tracked[k])) {
                restoreSlowAttack(tracked[k]);
                field.slowedTargets.delete(tracked[k]);
            }
        }
    }

    function restoreAllSlowedAttacks(f) {
        if (!f || !f.slowedTargets) return;
        f.slowedTargets.forEach(function (a) { restoreSlowAttack(a); });
        f.slowedTargets.clear();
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

    function playVoidPulseSound(ctx) {
        var sound = typeof window.playArenaSound === "function"
            ? window.playArenaSound
            : (ctx && typeof ctx.playSound === "function" ? ctx.playSound : null);
        if (!sound) return;
        try {
            // Тяжёлый низкий удар, за которым следуют резкий пробой и яркий верхний хвост.
            sound(38, "sawtooth", 0.72, 0.32);
            sound(58, "sawtooth", 0.56, 0.24);
            setTimeout(function () { try { sound(118, "square", 0.34, 0.16); } catch (e) {} }, 55);
            setTimeout(function () { try { sound(310, "triangle", 0.22, 0.10); } catch (e) {} }, 105);
        } catch (e) {}
    }

    function pulse(ctx, f, pulseTime) {
        var arrays = attackArrays(ctx), seen = new Set(), targets = [], wallGroups = new Set();
        for (var i = 0; i < arrays.length; i++) {
            for (var j = 0; j < arrays[i].length; j++) {
                var a = arrays[i][j];
                if (!a || typeof a !== "object" || seen.has(a) || a._mbAntiVoidErased) continue;
                seen.add(a);
                if (isPlayerObject(a, ctx)) continue;
                if (a._mbWallAttackGroup) {
                    if (inField(a, f)) wallGroups.add(a._mbWallAttackGroup);
                    continue;
                }
                if (Object.keys(dimensions(a)).length && inField(a, f)) targets.push(a);
            }
        }

        f.pulseStartedAt = pulseTime;
        f.pulseCount++;
        playVoidPulseSound(ctx);
        f.impactTargets = [];

        // Стена не сжимается: каждый импульс постепенно расширяет её безопасный проход.
        wallGroups.forEach(function(group) {
            var progress = Math.min(1, f.pulseCount / 8);
            if (typeof window.MBExpandWallAttackPassage === "function") {
                window.MBExpandWallAttackPassage(group, "void", TOTAL_REDUCTION * progress);
            }
            var liveBlock = null;
            for (var ai = 0; ai < arrays.length && !liveBlock; ai++) {
                for (var aj = 0; aj < arrays[ai].length; aj++) {
                    if (arrays[ai][aj] && arrays[ai][aj]._mbWallGroupId === group.id) {
                        liveBlock = arrays[ai][aj];
                        break;
                    }
                }
            }
            if (liveBlock) {
                var blockSize = Math.max(5, Math.min(24, Number(liveBlock.size) || 8));
                f.impactTargets.push({
                    x: group.vertical ? Number(liveBlock.x) + blockSize / 2 : Number(group.center),
                    y: group.vertical ? Number(group.center) : Number(liveBlock.y) + blockSize / 2,
                    size: Math.max(blockSize, Math.min(24, Number(group.currentGapSize) * 0.12))
                });
            }
        });

        var affectedCount = targets.length + wallGroups.size;
        f.lastAffectedCount = affectedCount;
        if (!affectedCount) {
            f.impactStartedAt = 0;
            f.impactStrength = 0;
            f.impactTargetCount = 0;
            return;
        }

        // Импульс прицельно бьёт по отдельным целям и одновременно раскрывает проход в стене.
        var impactStrength = 1 / Math.sqrt(Math.max(1, affectedCount));
        f.impactStartedAt = pulseTime;
        f.impactStrength = impactStrength;
        f.impactTargetCount = affectedCount;
        for (var hitIndex = 0; hitIndex < targets.length; hitIndex++) {
            var hitPoint = centerOf(targets[hitIndex]);
            if (hitPoint) {
                f.impactTargets.push({
                    x: hitPoint.x,
                    y: hitPoint.y,
                    size: Math.max(5, Math.min(24, Number(hitPoint.bound) || 8))
                });
            }
        }
        try {
            if (ctx.addShake) ctx.addShake(22 * impactStrength);
        } catch (e) {}

        // Обычные цели уменьшаются от исходного размера; блоки стен в этот список не входят.
        for (var k = 0; k < targets.length; k++) {
            var target = targets[k];
            if (target._mbAntiVoidReductionToken !== f.reductionToken) {
                target._mbAntiVoidOriginalDimensions = dimensions(target);
                target._mbAntiVoidRemovedDimensions = {};
                target._mbAntiVoidReductionToken = f.reductionToken;
            }
            var original = target._mbAntiVoidOriginalDimensions;
            var removed = target._mbAntiVoidRemovedDimensions;
            var maxRatio = 0;
            for (var d = 0; d < DIMENSIONS.length; d++) {
                var key = DIMENSIONS[d];
                if (!(original[key] > 0) || !(Number(target[key]) > 0)) continue;
                var pulseReduction = original[key] * (TOTAL_REDUCTION / Math.max(1, targets.length));
                removed[key] = Math.min(original[key], (Number(removed[key]) || 0) + pulseReduction);
                target[key] = Math.max(0.01, original[key] - removed[key]);
                maxRatio = Math.max(maxRatio, Number(target[key]) / original[key]);
            }
            if (maxRatio <= ERASE_AT) eraseTarget(target, arrays);
        }
    }

    function isPhoneGraphics() {
        try { return !!(window.MBIsPhoneGraphicsMode && window.MBIsPhoneGraphicsMode()); }
        catch (e) { return false; }
    }
    function isCompactGraphics() {
        try {
            return isPhoneGraphics() ||
                !!(window.MBIsMediumGraphics && window.MBIsMediumGraphics()) ||
                !!(window.MBShouldReduceBossEffects && window.MBShouldReduceBossEffects());
        } catch (e) { return isPhoneGraphics(); }
    }
    function nebula(c, x, y, r, color, alpha) {
        if (!(r > 0)) return;
        c.save();
        c.globalCompositeOperation = "screen";
        c.globalAlpha = alpha;
        if (isCompactGraphics()) c.fillStyle = color;
        else {
            var g = c.createRadialGradient(x, y, 0, x, y, r);
            g.addColorStop(0, color);
            g.addColorStop(1, "rgba(0,0,0,0)");
            c.fillStyle = g;
        }
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
        c.restore();
    }

    function drawAvoidanceZone(c, ctxB, frameTime) {
        var zone = getAvoidanceZone(ctxB);
        if (!zone || !c) return;
        var active = typeof _superState !== "undefined" && _superState.antispiralActive;
        var compact = isCompactGraphics();
        var t = Number(frameTime) || now();
        c.save();
        if (!compact) {
            var glow = c.createRadialGradient(zone.x, zone.y, zone.radius * 0.48, zone.x, zone.y, zone.radius * 1.08);
            glow.addColorStop(0, "rgba(90,175,255,0)");
            glow.addColorStop(0.78, active ? "rgba(92,184,255,0.012)" : "rgba(92,184,255,0.035)");
            glow.addColorStop(1, "rgba(92,184,255,0)");
            c.fillStyle = glow;
            c.beginPath(); c.arc(zone.x, zone.y, zone.radius * 1.08, 0, Math.PI * 2); c.fill();
        }
        c.globalAlpha = active ? 0.13 : 0.28;
        c.strokeStyle = "#8fcfff"; c.lineWidth = 1;
        c.setLineDash([5, 8]); c.lineDashOffset = -t / 100;
        c.beginPath(); c.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2); c.stroke();
        c.setLineDash([]);
        c.globalAlpha = active ? 0.10 : 0.18;
        c.strokeStyle = "#d9f3ff";
        c.beginPath(); c.arc(zone.x, zone.y, zone.radius - 3, 0, Math.PI * 2); c.stroke();
        c.restore();
    }

    // Отрисовка вызывается из renderArena: эффект находится внутри игрового
    // canvas и поэтому всегда остаётся позади атак, игрока и интерфейса.
    function drawFieldOnArena(c, frameTime) {
        if (!field || !c) return;
        var t = Number(frameTime) || now();
        var f = field;
        var fade = Math.max(0, Math.min(1, (f.endsAt - t) / 280));
        if (fade <= 0) return;

        var x = f.x, y = f.y, r = f.radius;
        var compact = isCompactGraphics();
        var phone = isPhoneGraphics();
        c.save();
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.clip();

        c.globalAlpha = fade;
        if (compact) c.fillStyle = "rgba(12,28,66,0.12)";
        else {
            var atmosphere = c.createRadialGradient(x, y, r * 0.04, x, y, r);
            atmosphere.addColorStop(0, "rgba(5,8,24,0.12)");
            atmosphere.addColorStop(0.52, "rgba(13,25,62,0.10)");
            atmosphere.addColorStop(0.86, "rgba(20,54,94,0.055)");
            atmosphere.addColorStop(1, "rgba(15,35,70,0)");
            c.fillStyle = atmosphere;
        }
        c.fillRect(x - r, y - r, r * 2, r * 2);
        if (!compact) {
            nebula(c, x - r * 0.27, y - r * 0.15, r * 0.57, "rgba(78,75,210,0.15)", fade * 0.52);
            nebula(c, x + r * 0.25, y + r * 0.19, r * 0.54, "rgba(28,145,205,0.14)", fade * 0.48);
            nebula(c, x - r * 0.02, y + r * 0.38, r * 0.34, "rgba(80,115,220,0.10)", fade * 0.34);
        } else {
            c.globalAlpha = fade * .18;
            c.fillStyle = "rgba(78,75,210,0.3)";
            c.beginPath(); c.arc(x-r*.22,y-r*.1,r*.45,0,Math.PI*2); c.fill();
            c.fillStyle = "rgba(28,145,205,0.28)";
            c.beginPath(); c.arc(x+r*.2,y+r*.18,r*.36,0,Math.PI*2); c.fill();
        }
        var starCount = phone ? 12 : (compact ? 20 : 34);
        for (var i = 0; i < starCount; i++) {
            var a = i * 2.399963 + 0.7;
            var dist = Math.sqrt((i + 0.5) / starCount) * r * 0.9;
            var sx = x + Math.cos(a) * dist;
            var sy = y + Math.sin(a) * dist;
            var twinkle = 0.66 + 0.34 * Math.sin(t / 260 + i * 1.71);
            c.globalAlpha = fade * 0.58 * twinkle;
            c.fillStyle = i % 4 === 0 ? "#b9d9ff" : "#eaf7ff";
            c.beginPath();
            c.arc(sx, sy, i % 8 === 0 ? 1.25 : 0.72, 0, Math.PI * 2);
            c.fill();
            if (i % 8 === 0) {
                c.globalAlpha = fade * 0.25 * twinkle;
                c.fillRect(sx - 2.1, sy - 0.35, 4.2, 0.7);
                c.fillRect(sx - 0.35, sy - 2.1, 0.7, 4.2);
            }
        }

        // Тонкие рукава аккреционного диска. Они читаются как вихрь, а не как сетка.
        c.globalCompositeOperation = "lighter";
        c.lineCap = "round";
        var armSteps = phone ? 28 : (compact ? 48 : 86);
        for (var arm = 0; arm < 2; arm++) {
            c.beginPath();
            for (var step = 0; step <= armSteps; step++) {
                var q = step / armSteps;
                var spiralR = r * (0.13 + q * 0.76);
                var angle = q * Math.PI * 2.65 + arm * Math.PI + t / 1900;
                var px = x + Math.cos(angle) * spiralR;
                var py = y + Math.sin(angle) * spiralR * 0.78;
                if (step === 0) c.moveTo(px, py);
                else c.lineTo(px, py);
            }
            c.globalAlpha = fade * 0.48;
            c.strokeStyle = arm === 0 ? "rgba(122,151,255,0.62)" : "rgba(91,204,238,0.48)";
            c.lineWidth = Math.max(0.8, Math.min(1.7, r * 0.006));
            c.shadowColor = arm === 0 ? "#879cff" : "#66d9ff";
            c.shadowBlur = phone ? 0 : (compact ? 2 : 5);
            c.stroke();
        }
        c.shadowBlur = 0;

        // Тонкий вращающийся диск вокруг тёмного ядра.
        c.save();
        c.translate(x, y);
        c.rotate(t / 2600);
        c.globalAlpha = fade * 0.52;
        c.strokeStyle = "rgba(132,190,255,0.56)";
        c.lineWidth = Math.max(1, r * 0.008);
        c.beginPath();
        c.ellipse(0, 0, r * 0.25, r * 0.075, -0.18, 0, Math.PI * 2);
        c.stroke();
        c.globalAlpha = fade * 0.28;
        c.strokeStyle = "rgba(102,220,255,0.5)";
        c.lineWidth = 1;
        c.beginPath();
        c.ellipse(0, 0, r * 0.32, r * 0.10, 0.14, 0, Math.PI * 2);
        c.stroke();
        c.restore();

        // Компактная тёмная сердцевина.
        c.globalAlpha = fade;
        if (compact) c.fillStyle = "rgba(0,3,16,0.38)";
        else {
            var core = c.createRadialGradient(x, y, r * 0.025, x, y, r * 0.2);
            core.addColorStop(0, "rgba(0,2,12,0.54)");
            core.addColorStop(0.56, "rgba(2,7,24,0.34)");
            core.addColorStop(1, "rgba(3,10,30,0)");
            c.fillStyle = core;
        }
        c.beginPath();
        c.arc(x, y, r * 0.21, 0, Math.PI * 2);
        c.fill();
        c.restore();

        // Каждый луч падает сверху прямо на отдельный блок/снаряд,
        // а не в центр области. Анимация остаётся видимой за атакующими объектами.
        var impactAge = t - Number(f.impactStartedAt || 0);
        if (f.impactStartedAt && impactAge >= 0 && impactAge < 720) {
            var impactPower = Math.max(0.035, Math.min(1, Number(f.impactStrength) || 0));
            var descent = Math.max(0, Math.min(1, impactAge / 185));
            var easeDescent = 1 - Math.pow(1 - descent, 3);
            var hitList = Array.isArray(f.impactTargets) ? f.impactTargets : [];
            c.save();
            c.globalCompositeOperation = "lighter";
            for (var hitIndex = 0; hitIndex < hitList.length; hitIndex++) {
                var hit = hitList[hitIndex];
                if (!hit || !isFinite(hit.x) || !isFinite(hit.y)) continue;
                var hitY = Math.max(8, Math.min(492, hit.y));
                var tipY = Math.max(2, hitY * easeDescent);
                var hitSize = Math.max(4, Math.min(24, Number(hit.size) || 8));
                var beamOpacity = 0.12 + 0.76 * impactPower;
                if (impactAge < 220) {
                    var beam = c.createLinearGradient(hit.x, 0, hit.x, Math.max(1, tipY));
                    beam.addColorStop(0, "rgba(130,190,255,0)");
                    beam.addColorStop(0.42, "rgba(145,215,255," + (0.22 * beamOpacity) + ")");
                    beam.addColorStop(1, "rgba(255,255,255," + beamOpacity + ")");
                    c.strokeStyle = beam;
                    c.lineWidth = 1 + 4 * impactPower;
                    c.shadowColor = "#8bcaff";
                    c.shadowBlur = 5 + 15 * impactPower;
                    c.beginPath();
                    c.moveTo(hit.x, 0);
                    c.lineTo(hit.x, tipY);
                    c.stroke();
                    c.strokeStyle = "rgba(235,249,255," + (0.35 + 0.55 * impactPower) + ")";
                    c.lineWidth = 0.7 + 1.8 * impactPower;
                    c.shadowBlur = 3 + 8 * impactPower;
                    c.beginPath();
                    c.moveTo(hit.x, 0);
                    c.lineTo(hit.x, tipY);
                    c.stroke();
                }

                // Свет и кольцо появляются именно в точке попадания по блоку.
                var localAge = Math.max(0, impactAge - 115);
                if (localAge < 590) {
                    var ringProgress = localAge / 590;
                    var ringRadius = hitSize * 0.25 + ringProgress * (hitSize * 1.9 + 7);
                    c.globalAlpha = (1 - ringProgress) * beamOpacity;
                    c.strokeStyle = "#d9f5ff";
                    c.shadowColor = "#80caff";
                    c.shadowBlur = 5 + 12 * impactPower;
                    c.lineWidth = 0.8 + 2.8 * impactPower * (1 - ringProgress);
                    c.beginPath();
                    c.arc(hit.x, hitY, ringRadius, 0, Math.PI * 2);
                    c.stroke();
                }
                if (impactAge < 280) {
                    var flashRadius = hitSize * 0.45 + impactAge * 0.12;
                    var flash = c.createRadialGradient(hit.x, hitY, 0, hit.x, hitY, flashRadius);
                    flash.addColorStop(0, "rgba(245,252,255," + (0.48 * beamOpacity) + ")");
                    flash.addColorStop(0.38, "rgba(135,207,255," + (0.22 * beamOpacity) + ")");
                    flash.addColorStop(1, "rgba(90,145,255,0)");
                    c.globalAlpha = 1;
                    c.fillStyle = flash;
                    c.beginPath();
                    c.arc(hit.x, hitY, flashRadius, 0, Math.PI * 2);
                    c.fill();
                }
            }
            c.restore();
        }

        // Ненавязчивая граница зоны, без толстого неонового обода.
        c.save();
        c.globalAlpha = fade * 0.44;
        c.strokeStyle = "rgba(128,177,255,0.74)";
        c.lineWidth = 1.1;
        c.shadowColor = "#6b9cff";
        c.shadowBlur = isPhoneGraphics() ? 0 : (isCompactGraphics() ? 2 : 7);
        c.setLineDash([9, 13]);
        c.lineDashOffset = -t / 95;
        c.beginPath();
        c.arc(x, y, r - 1, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
        c.globalAlpha = fade * 0.2;
        c.lineWidth = 1;
        c.shadowBlur = 0;
        c.beginPath();
        c.arc(x, y, r * 0.94, 0, Math.PI * 2);
        c.stroke();
        c.restore();

    }

    window.MBDrawAntiSpiralVoidField = drawFieldOnArena;

    // Уникальные боссы рисуют свои арены отдельными render-циклами.
    // Все их циклы вызывают renderSuperVisuals(), поэтому подключаем поле
    // к этому общему слою, а обычную арену не дублируем (там уже есть свой hook).
    if (typeof window.renderSuperVisuals === "function" &&
        !window.renderSuperVisuals._mbVoidFieldWrapped) {
        var originalRenderSuperVisuals = window.renderSuperVisuals;
        var wrappedRenderSuperVisuals = function (renderContext) {
            var result = originalRenderSuperVisuals.apply(this, arguments);
            var bossCtx = context();
            var drawCtx = renderContext && typeof renderContext.drawImage === "function"
                ? renderContext
                : (typeof ctx !== "undefined" && ctx ? ctx : null);
            if (drawCtx && bossCtx) {
                try { drawAvoidanceZone(drawCtx, bossCtx, now()); } catch (e) {}
                if (field && bossCtx.type !== "arena") {
                    try { drawFieldOnArena(drawCtx, now()); } catch (e) {}
                }
            }
            return result;
        };
        wrappedRenderSuperVisuals._mbVoidFieldWrapped = true;
        window.renderSuperVisuals = wrappedRenderSuperVisuals;
    }

    function syncUseLimit(ctx) {
        // Не сбрасываем лимит из-за краткого промежутка между сценами/фазами,
        // когда getBossContext() на один кадр может вернуть null.
        if (!ctx) return;
        var nextType = ctx.type;
        if (nextType !== trackedBossType) {
            trackedBossType = nextType;
            usesThisFight = 0;
        }
    }

    function getRemainingUses(ctx) {
        // В обычных боях с боссами навык ограничен только перезарядкой.
        // Лимит в 5 применений оставлен только для уникальных боссов.
        if (ctx && ctx.type === "arena") return Infinity;
        return Math.max(0, MAX_USES_PER_FIGHT - usesThisFight);
    }

    // Единый источник состояния для шаблона иконок SUPER.
    // Возвращает те же значения, которые использует сама кнопка навыка.
    // Отдельное состояние только для второго навыка «БЕЗДНА».
    // Общий MBGetSuperIconRuntimeState остаётся в supers.js и обслуживает SUPER.
    window.MBGetAntiSpiralVoidSkillIconRuntimeState = function (characterName) {
        if (!CARD_NAMES[characterName] || !isCard()) return {};
        var ctx = context();
        if (!ctx) return {};

        syncUseLimit(ctx);
        var t = now();
        var cooldownRemainingMs = Math.max(0, cooldownUntil - t);
        var seconds = Math.ceil(cooldownRemainingMs / 1000);
        var remaining = getRemainingUses(ctx);

        return {
            cooldownSeconds: seconds,
            cooldownRemainingMs: cooldownRemainingMs,
            cooldownTotalMs: COOLDOWN,
            charges: Number.isFinite(remaining) ? remaining : null,
            maxCharges: ctx.type === "arena" ? null : MAX_USES_PER_FIGHT
        };
    };

    function updateButton() {
        var btn = document.getElementById("antiSpiralVoidSkillBtn");
        if (!btn) return;
        // Avoid resolving all boss globals on every poll for unrelated cards.
        if (!isCard()) {
            if (btn.style.display !== "none") btn.style.display = "none";
            return;
        }
        var ctx = context();
        syncUseLimit(ctx);
        var visible = !!ctx && !(window.__mbBossTestMode && window.__mbBossTestAbilityMode === "passive");
        var nextDisplay = visible ? "block" : "none";
        if (btn.style.display !== nextDisplay) btn.style.display = nextDisplay;
        if (!visible) return;

        var left = Math.max(0, cooldownUntil - now());
        var remainingUses = getRemainingUses(ctx);
        var isLimited = Number.isFinite(remainingUses);
        var useLimitReached = isLimited && remainingUses <= 0;
        var nextDisabled = left > 0 || useLimitReached || !!field;
        if (btn.disabled !== nextDisabled) btn.disabled = nextDisabled;

        var useCounter = isLimited ? " · " + remainingUses + "/" + MAX_USES_PER_FIGHT : "";
        var nextText = field
            ? "🌌 БЕЗДНА · " + Math.max(0, Math.ceil((field.endsAt - now()) / 1000)) + "с" + useCounter
            : (useLimitReached ? "⛔ БЕЗДНА (0/" + MAX_USES_PER_FIGHT + ")"
                : left > 0 ? "⏳ БЕЗДНА (" + Math.ceil(left / 1000) + "с)" + useCounter
                : "🌌 БЕЗДНА [R]" + useCounter);
        if (btn.textContent !== nextText) btn.textContent = nextText;

        var hint = document.getElementById("arenaSkillHint");
        var hintText = "⌨️ E: СЖАТИЕ ПРОСТРАНСТВА · R: БЕЗДНА";
        if (hint && hint.textContent !== hintText) hint.textContent = hintText;
    }

    function stopField(resetCooldown) {
        restoreAllSlowedAttacks(field);
        field = null;
        if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
        if (resetCooldown) cooldownUntil = 0;
        updateButton();
    }

    function tick() {
        if (!field) { stopField(false); return; }
        var ctx = context();
        if (!ctx || !isCard() || ctx.type !== field.contextType) { stopField(true); return; }
        var t = now();
        updateAttackSlow(ctx);
        // Поддерживаем тряску на всём протяжении удара, с плавным затуханием.
        // Вызов addShake повторяется, потому что сама арена гасит shake каждый кадр.
        if (field.impactStartedAt && t >= field.impactStartedAt) {
            var shakeAge = t - field.impactStartedAt;
            if (shakeAge < 420 && field.impactStrength > 0) {
                var shakeFade = 1 - shakeAge / 420;
                var shakePulse = Math.max(0.5, 22 * field.impactStrength * shakeFade);
                try { if (ctx.addShake) ctx.addShake(shakePulse); } catch (e) {}
            }
        }
        while (field.pulseCount < 8 && t >= field.nextPulseAt && field.nextPulseAt < field.endsAt) {
            pulse(ctx, field, field.nextPulseAt);
            field.nextPulseAt += PULSE;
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
        syncUseLimit(ctx);
        var remainingUses = getRemainingUses(ctx);
        if (Number.isFinite(remainingUses) && remainingUses <= 0) {
            if (typeof showFloatingText === "function") showFloatingText("⛔ БЕЗДНА: лимит 5 применений за бой доступен только в битвах с уникальными боссами.", "#ff7777");
            updateButton();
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
        if (ctx.type !== "arena") usesThisFight++;
        field = {
            x: x, y: y, radius: radius, startedAt: t, endsAt: t + DURATION,
            nextPulseAt: t + PULSE, pulseStartedAt: t, pulseCount: 0,
            lastAffectedCount: 0, contextType: ctx.type, slowedTargets: new Set(),
            impactStartedAt: 0, impactStrength: 1, impactTargetCount: 0,
            impactTargets: [], reductionToken: {}
        };

        // Первый удар сразу; ещё семь импульсов проходят через каждую следующую секунду.
        pulse(ctx, field, t);
        updateAttackSlow(ctx);
        try {
            if (ctx.spawnFloatingText) ctx.spawnFloatingText(x, y - radius - 12, "БЕЗДНА!", "#a8d7ff");
        } catch (e) {}

        if (!tickTimer) tickTimer = setInterval(tick, 35);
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
            usesThisFight = 0;
            trackedBossType = null;
            resetAvoidanceCounter();
            return originalReset.apply(this, arguments);
        };
        wrappedReset._mbVoidWrapped = true;
        window.resetAllSupers = wrappedReset;
    }

    setInterval(updateButton, 180);
    setInterval(updateAvoidanceCounter, 45);
    setInterval(updateAvoidanceHud, 180);
    if (document.readyState === "complete" || document.readyState === "interactive") {
        setTimeout(updateButton, 0);
        setTimeout(updateAvoidanceHud, 0);
    }
    else document.addEventListener("DOMContentLoaded", updateButton, { once: true });
})();