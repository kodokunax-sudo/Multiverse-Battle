// ============================================================
// ЖИВОЙ КАМЕНЬ ПРАЙМ — БОСС 2000 ВОЛНЫ
// Зелёная фаза: серия направленных атак с разными правилами щита.
// ============================================================
(function () {
    "use strict";

    var ls2Active = false, ls2ChoicePending = false;
    var ls2Canvas = null, ls2Ctx = null, ls2Frame = 0, ls2LastTime = 0, ls2UsesHybridFPS = false;
    var ls2Elapsed = 0, ls2BossHp = 0, ls2BossMaxHp = 0, ls2Phase2MaxHp = 0;
    var ls2PlayerHp = 180, ls2PlayerMaxHp = 180, ls2PlayerBaseMaxHp = 180;
    var ls2MaxHpCutHits = 0;
    var ls2Invulnerable = 0, ls2HitFlash = 0, ls2ShieldFlash = 0;
    var ls2ShieldDir = 0; // 0 вверх, 1 вправо, 2 вниз, 3 влево
    var ls2Bullets = [], ls2Sparks = [];
    var ls2AttackTimer = 54, ls2WarningTimer = 0, ls2NextAttackDir = 0, ls2AttackCount = 0;
    var ls2FloatingText = "", ls2FloatingTimer = 0;
    var ls2ExitButton = null, ls2Pad = null, ls2PreviousArenaActive = false;
    var ls2KeyHandler = null, ls2PointerHandler = null, ls2ReduceEffects = false;
    var ls2BossMusic = null, ls2BossMusicRetryBound = false, ls2BossMusicFade = null;
    var ls2BackstoryMusic = null, ls2BackstoryMusicFade = null, ls2BackstoryMusicRetryBound = false;
    var ls2RageMusic = null, ls2RageMusicRetryBound = false, ls2RageFinale = null, ls2RagePointerHandler = null;
    var ls2SkinStripCinematic = null;

    var LS2_CENTER_X = 200, LS2_CENTER_Y = 366;
    var LS2_HEART_X = LS2_CENTER_X, LS2_HEART_Y = LS2_CENTER_Y;
    var ls2Phase = "intro", ls2PhaseTimer = 0, ls2NormalDuration = 1200, ls2GreenCount = 0;
    var ls2NativeMode = false;
    var ls2GravityDuration = 150, ls2GravityStartX = LS2_CENTER_X, ls2GravityStartY = LS2_CENTER_Y;
    var ls2PlayerAttackCooldown = 0, ls2BossStrikeFlash = 0, ls2HeldKeys = {}, ls2KeyUpHandler = null;
    var LS2_BOX = { x: 38, y: 242, w: 324, h: 222 };
    var LS2_DIR_NAMES = ["↑ ВВЕРХ", "→ ВПРАВО", "↓ ВНИЗ", "← ВЛЕВО"];
    var LS2_DIR_KEYS = {
        arrowup: 0, w: 0, arrowright: 1, d: 1,
        arrowdown: 2, s: 2, arrowleft: 3, a: 3
    };
    var LS2_ATTACK_SEQUENCE = [0, 3, 0, 1, 2, 3, 1, 0, 2, 1, 3, 2];

    function ls2SetShield(direction) {
        if (!ls2Active) return;
        direction = ((direction % 4) + 4) % 4;
        if (ls2NativeMode) {
            var phaseNow=window.__mbLS2GreenPhase||"normal";
            if (phaseNow==="green") {
                window.__mbLS2ShieldDir=direction;
                if (typeof window.MBPlayLivingStoneSuperShieldSound==="function") window.MBPlayLivingStoneSuperShieldSound();
            } else if (phaseNow==="chase") {
                if (direction===3) ls2MoveChaseLane(-1);
                else if (direction===1) ls2MoveChaseLane(1);
                else if (direction===0) { ls2ChaseJumpTimer=Math.max(ls2ChaseJumpTimer,28); window.__mbLS2ChaseJumpTimer=ls2ChaseJumpTimer; }
                else if (direction===2) { ls2ChaseSlideTimer=Math.max(ls2ChaseSlideTimer,28); window.__mbLS2ChaseSlideTimer=ls2ChaseSlideTimer; }
            }
            return;
        }
        if (ls2Phase === "normal") {
            var step = 28;
            if (direction === 0) LS2_HEART_Y -= step;
            else if (direction === 1) LS2_HEART_X += step;
            else if (direction === 2) LS2_HEART_Y += step;
            else LS2_HEART_X -= step;
            LS2_HEART_X = Math.max(LS2_BOX.x + 18, Math.min(LS2_BOX.x + LS2_BOX.w - 18, LS2_HEART_X));
            LS2_HEART_Y = Math.max(LS2_BOX.y + 18, Math.min(LS2_BOX.y + LS2_BOX.h - 18, LS2_HEART_Y));
            return;
        }
        if (ls2Phase !== "green") return;
        ls2ShieldDir = direction;
        ls2ShieldFlash = 8;
    }
    function ls2SetMessage(message, frames) {
        ls2FloatingText = message;
        ls2FloatingTimer = frames || 55;
    }
    function ls2PlayTone(freq, type, duration, volume) {
        if (typeof playArenaSound === "function") {
            try { playArenaSound(freq, type || "triangle", duration || 0.08, volume || 0.035); } catch (e) {}
        }
    }
    function ls2HideMainButtons() {
        ["superBtn", "superBtn2", "superBtnDeactivate", "startArenaBtn", "startLivingStoneBtn",
         "startLivingStoneSuperBtn", "startWaystarBtn", "startRogerWB", "startAntiSpiralBossBtn",
         "skipArenaBtn", "skipBossBtn", "spareBtn"].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.style.display = "none";
        });
    }

    function ls2CreateControls() {
        ls2ExitButton = document.createElement("button");
        ls2ExitButton.type = "button";
        ls2ExitButton.textContent = "← ВЫЙТИ";
        ls2ExitButton.style.cssText = [
            "position:fixed", "top:calc(10px + env(safe-area-inset-top))", "right:12px",
            "z-index:100005", "padding:9px 13px", "border-radius:10px",
            "border:1px solid rgba(255,115,95,.75)", "background:rgba(18,8,10,.94)",
            "color:#fff", "font:900 12px Arial,sans-serif", "touch-action:manipulation"
        ].join(";");
        ls2ExitButton.addEventListener("pointerdown", function (ev) {
            ev.preventDefault(); ev.stopPropagation();
            if (typeof window!=="undefined" && window.__mbBossTestMode && window.__mbBossTestMode.kind==="unique" && Number(window.__mbBossTestMode.bossWave)===2000) {
                ls2Stop(false);
                if(typeof window.MBBossTestFinish==="function")window.MBBossTestFinish("exit",true);
            } else ls2Stop(true);
        });
        document.body.appendChild(ls2ExitButton);

        ls2Pad = document.createElement("div");
        ls2Pad.style.cssText = [
            "position:fixed", "z-index:100004", "bottom:calc(9px + env(safe-area-inset-bottom))",
            "left:50%", "transform:translateX(-50%)", "display:grid",
            "grid-template-columns:repeat(3,46px)", "grid-template-rows:repeat(2,39px)",
            "gap:4px", "padding:5px", "border-radius:14px",
            "border:1px solid rgba(93,255,142,.48)", "background:rgba(0,12,8,.86)",
            "touch-action:manipulation", "user-select:none", "-webkit-user-select:none"
        ].join(";");
        function addPadButton(label, direction, column, row) {
            var btn = document.createElement("button");
            btn.type = "button"; btn.textContent = label;
            btn.style.cssText = [
                "grid-column:" + column, "grid-row:" + row, "padding:0",
                "border:1px solid rgba(105,255,152,.8)", "border-radius:9px",
                "background:linear-gradient(180deg,#155c36,#08291c)",
                "color:#e2ffe9", "font:900 18px Arial,sans-serif",
                "touch-action:manipulation"
            ].join(";");
            btn.addEventListener("pointerdown", function (ev) {
                ev.preventDefault(); ev.stopPropagation(); ls2SetShield(direction);
            });
            ls2Pad.appendChild(btn);
        }
        addPadButton("▲", 0, 2, 1);
        addPadButton("◀", 3, 1, 2);
        addPadButton("▼", 2, 2, 2);
        addPadButton("▶", 1, 3, 2);
        document.body.appendChild(ls2Pad);
    }
    function ls2RemoveControls() {
        if (ls2ExitButton && ls2ExitButton.parentNode) ls2ExitButton.parentNode.removeChild(ls2ExitButton);
        if (ls2Pad && ls2Pad.parentNode) ls2Pad.parentNode.removeChild(ls2Pad);
        ls2ExitButton = null; ls2Pad = null;
    }
    function ls2ChooseFromPointer(ev) {
        if (!ls2Active || !ls2Canvas || ls2Phase === "intro" || ls2Phase === "gravity") return;
        var rect = ls2Canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var x = (ev.clientX - rect.left) * 400 / rect.width;
        var y = (ev.clientY - rect.top) * 500 / rect.height;
        if (ls2Phase === "normal") {
            if (y < 230 && x > 72 && x < 328) {
                if (ls2PlayerAttackCooldown <= 0) {
                    var rawDamage = Number(typeof window !== "undefined" ? window.playerFinalDamage : 1) || 1;
                    var attackDamage = Math.max(1, Math.min(9000, Math.floor(rawDamage)));
                    ls2PlayerAttackCooldown = 17;
                    ls2BossStrikeFlash = 17;
                    ls2SpawnSparks(Math.max(95, Math.min(305, x)), Math.max(72, Math.min(205, y)), "#ff6b4f", 12);
                    ls2PlayTone(145, "sawtooth", 0.11, 0.055);
                    ls2SetMessage("УДАР ПО ЖИВОМУ КАМНЮ  -" + attackDamage, 36);
                    ls2DamageBoss(attackDamage);
                }
                return;
            }
            LS2_HEART_X = Math.max(LS2_BOX.x + 18, Math.min(LS2_BOX.x + LS2_BOX.w - 18, x));
            LS2_HEART_Y = Math.max(LS2_BOX.y + 18, Math.min(LS2_BOX.y + LS2_BOX.h - 18, y));
            return;
        }
        var dx = x - LS2_HEART_X, dy = y - LS2_HEART_Y;
        if (Math.abs(dx) > Math.abs(dy)) ls2SetShield(dx >= 0 ? 1 : 3);
        else ls2SetShield(dy >= 0 ? 2 : 0);
    }

    function ls2OnKeyDown(ev) {
        if (!ls2Active) return;
        var key = typeof window.MBGetPhysicalKey === "function" ? window.MBGetPhysicalKey(ev) : String(ev.key || "").toLowerCase();
        if (key === "escape") {
            ev.preventDefault(); ev.stopPropagation();
            if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
            ls2Stop(true); return;
        }
        var direction = Object.prototype.hasOwnProperty.call(LS2_DIR_KEYS, key) ? LS2_DIR_KEYS[key] : null;
        if (direction !== null) {
            ev.preventDefault(); ev.stopPropagation();
            if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
            if (ls2Phase === "green") ls2SetShield(direction);
            else if (ls2Phase === "normal") ls2HeldKeys[key] = true;
        }
    }
    function ls2OnKeyUp(ev) {
        var key = typeof window.MBGetPhysicalKey === "function" ? window.MBGetPhysicalKey(ev) : String(ev && ev.key || "").toLowerCase();
        if (Object.prototype.hasOwnProperty.call(ls2HeldKeys, key)) delete ls2HeldKeys[key];
    }
    function ls2OnNativeKeyDown(ev) {
        if (!ls2NativeMode || !window.livingStoneSuperActive) return;
        var key = typeof window.MBGetPhysicalKey === "function" ? window.MBGetPhysicalKey(ev) : String(ev.key || "").toLowerCase();
        if (key === "escape") {
            ev.preventDefault(); ev.stopPropagation();
            if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
            ls2Stop(true); return;
        }
        var nativePhase=window.__mbLS2GreenPhase||"normal";
        if (nativePhase==="escape" && ["puzzle","collapseRun"].indexOf(window.__mbLS2EscapeStage||"")>=0) {
            var escapeStageNow=window.__mbLS2EscapeStage||"";
            if (["arrowup","arrowdown","arrowleft","arrowright","w","W","a","A","s","S","d","D"].indexOf(key)>=0) {
                ls2PuzzleKeys[key]=true;
                ev.preventDefault(); ev.stopPropagation();
                if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
                return;
            }
            if (escapeStageNow==="puzzle" && (key===" " || key==="Spacebar" || key==="x" || key==="X") && !ev.repeat) {
                ev.preventDefault(); ev.stopPropagation();
                if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
                ls2TogglePuzzlePolarity();
                return;
            }
            return;
        }
        if (nativePhase==="chase" && window.__mbLS2RunnerActive) return;
        if (nativePhase!=="green" && nativePhase!=="chase") return;
        var map = { arrowup:0, w:0, arrowright:1, d:1,
            arrowdown:2, s:2, arrowleft:3, a:3 };
        if (!Object.prototype.hasOwnProperty.call(map,key)) return;
        ev.preventDefault(); ev.stopPropagation();
        if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
        if (nativePhase==="green") { window.__mbLS2ShieldDir=map[key]; ls2SetShield(map[key]); }
        else if (map[key]===3) ls2MoveChaseLane(-1);
        else if (map[key]===1) ls2MoveChaseLane(1);
        else if (map[key]===0) { ls2ChaseJumpTimer=Math.max(ls2ChaseJumpTimer,28); window.__mbLS2ChaseJumpTimer=ls2ChaseJumpTimer; }
        else { ls2ChaseSlideTimer=Math.max(ls2ChaseSlideTimer,28); window.__mbLS2ChaseSlideTimer=ls2ChaseSlideTimer; }
    }
    function ls2OnNativeKeyUp(ev) {
        var key=typeof window.MBGetPhysicalKey === "function" ? window.MBGetPhysicalKey(ev) : String(ev && ev.key || "").toLowerCase();
        if (Object.prototype.hasOwnProperty.call(ls2PuzzleKeys,key)) delete ls2PuzzleKeys[key];
    }
    function ls2SetControlVisibility() {
        if (!ls2Pad) return;
        if (ls2NativeMode) ls2Pad.style.display = window.__mbLS2GreenPhase === "green" ? "grid" : "none";
        else ls2Pad.style.display = (ls2Phase === "normal" || ls2Phase === "green") ? "grid" : "none";
    }
    function ls2EnterNormal(afterGreen) {
        ls2Phase = "normal"; ls2PhaseTimer = 0;
        ls2NormalDuration = afterGreen ? 900 : 1200;
        LS2_HEART_X = LS2_CENTER_X; LS2_HEART_Y = LS2_CENTER_Y;
        ls2Bullets = []; ls2WarningTimer = 0; ls2AttackTimer = 44;
        ls2FloatingText = afterGreen ? "КРАСНАЯ ДУША ВЕРНУЛАСЬ: УВОРАЧИВАЙСЯ И БЕЙ" : "ДВИГАЙСЯ И АТАКУЙ: ЖМИ НА КАМЕНЬ";
        ls2FloatingTimer = 100;
        ls2SetControlVisibility();
    }
    function ls2BeginGravity() {
        ls2Phase = "gravity"; ls2PhaseTimer = 0;
        ls2GravityDuration = ls2GreenCount === 0 ? 150 : 82;
        ls2GravityStartX = LS2_HEART_X; ls2GravityStartY = LS2_HEART_Y;
        ls2Bullets = []; ls2WarningTimer = 0; ls2Sparks = [];
        ls2SetMessage("ТЕПЕРЬ ТЫ НЕ СДВИНЕШЬСЯ С МЕСТА", 110);
        ls2PlayTone(58, "sawtooth", 0.28, 0.06);
        ls2SetControlVisibility();
    }
    function ls2EnterGreen() {
        ls2Phase = "green"; ls2PhaseTimer = 0; ls2GreenCount++;
        LS2_HEART_X = LS2_CENTER_X; LS2_HEART_Y = LS2_CENTER_Y;
        ls2ShieldDir = (ls2GreenCount % 4);
        ls2Invulnerable = Math.max(ls2Invulnerable, 35);
        ls2Bullets = []; ls2WarningTimer = 0; ls2AttackTimer = 34;
        ls2SetMessage("ЗЕЛЁНАЯ ДУША! ЩИТ ДОЛЖЕН СМОТРЕТЬ НА АТАКУ", 115);
        ls2PlayTone(410, "triangle", 0.18, 0.05);
        ls2SetControlVisibility();
    }

    function ls2SpawnAttackWave(side) {
        if (typeof window.MBIsZenoEraseActive === "function" &&
            window.MBIsZenoEraseActive("stoneSuper")) return;
        var box = LS2_BOX, offsets = ls2AttackCount > 5 ? [-18, 0, 18] : [-12, 0, 12];
        for (var i = 0; i < offsets.length; i++) {
            var offset = offsets[i];
            var b = { x: 0, y: 0, vx: 0, vy: 0, r: 7 + (i === 1 ? 1 : 0),
                      side: side, spin: Math.random() * 6.28, life: 150 };
            if (side === 0) {
                b.x = LS2_HEART_X + offset; b.y = box.y + 8;
                b.vx = (LS2_HEART_X - b.x) * 0.024; b.vy = 2.75 + Math.random() * 0.25;
            } else if (side === 1) {
                b.x = box.x + box.w - 8; b.y = LS2_HEART_Y + offset;
                b.vx = -2.85 - Math.random() * 0.25; b.vy = (LS2_HEART_Y - b.y) * 0.026;
            } else if (side === 2) {
                b.x = LS2_HEART_X + offset; b.y = box.y + box.h - 8;
                b.vx = (LS2_HEART_X - b.x) * 0.024; b.vy = -2.8 - Math.random() * 0.2;
            } else {
                b.x = box.x + 8; b.y = LS2_HEART_Y + offset;
                b.vx = 2.85 + Math.random() * 0.25; b.vy = (LS2_HEART_Y - b.y) * 0.026;
            }
            ls2Bullets.push(b);
        }
        if (ls2ReduceEffects && ls2Bullets.length > 12) ls2Bullets.splice(0, ls2Bullets.length - 12);
        else if (ls2Bullets.length > 36) ls2Bullets.splice(0, ls2Bullets.length - 36);
        ls2AttackCount++;
        ls2PlayTone(side === 0 ? 245 : side === 1 ? 190 : side === 2 ? 160 : 220, "square", 0.07, 0.025);
    }
    function ls2SpawnSparks(x, y, color, count) {
        var amount = ls2ReduceEffects ? Math.min(3, count || 4) : (count || 7);
        for (var i = 0; i < amount; i++) {
            var a = Math.random() * Math.PI * 2, speed = 1 + Math.random() * 3;
            ls2Sparks.push({ x: x, y: y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
                life: 12 + Math.random() * 12, maxLife: 24, color: color || "#72ff9b",
                r: 1 + Math.random() * 2 });
        }
        if (ls2Sparks.length > 70) ls2Sparks.splice(0, ls2Sparks.length - 70);
    }
    function ls2HandleHit(sourceAction, damageOverride) {
        if (ls2Invulnerable > 0) return;
        var incoming=Math.max(1,Math.floor(Number(damageOverride)||16));
        if(typeof window!=="undefined" && window.__mbBossTestMode && typeof window.MBBossTestModifyIncomingDamage==="function") {
            incoming=window.MBBossTestModifyIncomingDamage(incoming,"stoneSuper");
            if(incoming<=0){ls2SetMessage("ПАССИВКА ЗАЩИТИЛА СЕРДЦЕ",35);return;}
n        }
        if (typeof window.MBGurrenBlockSourceAttack === "function" && window.MBGurrenBlockSourceAttack(sourceAction)) return;
        if (typeof window.MBGurrenReduceIncomingDamage === "function") incoming = window.MBGurrenReduceIncomingDamage(incoming);
        if (typeof _superState !== "undefined" && _superState.markBuffActive &&
            Number(_superState.markDmgReduction) > 1) {
            incoming = Math.max(1, Math.floor(incoming / _superState.markDmgReduction));
        }
        if (typeof window.MBWaystarTryProtect==="function" && window.MBWaystarTryProtect(incoming)) {
            ls2Invulnerable = 52; ls2HitFlash = 12;
            if (typeof livingStoneInvulnTimer!=="undefined") livingStoneInvulnTimer=52;
            ls2SetMessage("ПУТЕВОДНАЯ ЗВЕЗДА ПРИНЯЛА УДАР!", 58);
            return;
        }
        if (typeof window.MBKarsProcessIncomingDamage === "function") incoming = window.MBKarsProcessIncomingDamage(incoming);
        if (typeof window.MBGERTryNullifyDamage === "function" &&
            window.MBGERTryNullifyDamage(incoming, sourceAction, "combat")) {
            ls2Invulnerable = 52; ls2HitFlash = 8;
            ls2SetMessage("ВОЗВРАЩЕНИЕ К НУЛЮ!", 48);
            ls2SpawnSparks(LS2_HEART_X, LS2_HEART_Y, "#ffe27a", 14);
            return;
        }
        // Ровно 1% исходного максимума за каждое попадание. Урон и текущее HP не влияют на срез.
        var baseMaxForCut = Math.max(0, Number(ls2PlayerBaseMaxHp) || 180);
        ls2MaxHpCutHits++;
        var fixedCut = baseMaxForCut * 0.01 * ls2MaxHpCutHits;
        ls2PlayerMaxHp = Math.max(0, Math.round((baseMaxForCut - fixedCut) * 100) / 100);
        // Current HP loses only the incoming damage. The reduced max is a healing cap, not extra damage.
        var avoidanceHpBefore = Math.max(0, Number(ls2PlayerHp) || 0);
        ls2PlayerHp = Math.max(0, ls2PlayerHp - incoming);
        var takabaLs2HpLost = Math.max(0, avoidanceHpBefore - Math.max(0, Number(ls2PlayerHp) || 0));
        if (takabaLs2HpLost > 0 && typeof window.onTakabaDamageTaken === "function") {
            try { window.onTakabaDamageTaken(takabaLs2HpLost); } catch (e) {}
        }
        if (sourceAction && ls2PlayerHp < avoidanceHpBefore &&
            typeof window.MBAntiSpiralMarkAvoidanceZoneHit === "function") {
            window.MBAntiSpiralMarkAvoidanceZoneHit(sourceAction);
        }
        if (typeof livingStonePlayerMaxHp !== "undefined") livingStonePlayerMaxHp = ls2PlayerMaxHp;
        if (typeof livingStonePlayerHp !== "undefined") livingStonePlayerHp = ls2PlayerHp;
        ls2Invulnerable = 52; ls2HitFlash = 12;
        ls2SetMessage(ls2Phase === "green" ? "ЩИТ НЕ С ТОЙ СТОРОНЫ!" : "СНАРЯД ПОПАЛ! УВОРАЧИВАЙСЯ", 48);
        ls2SpawnSparks(LS2_HEART_X, LS2_HEART_Y, "#ff4545", 10);
        ls2PlayTone(90, "sawtooth", 0.18, 0.075);
        var hpEl = document.getElementById("arenaHP");
        if (hpEl) hpEl.textContent = ls2PlayerHp;
        if (ls2PlayerHp <= 0 && typeof window.MBTryMarkResurrection === "function") {
            var markRestoredHp = window.MBTryMarkResurrection(ls2PlayerMaxHp);
            if (markRestoredHp > 0) {
                ls2PlayerHp = markRestoredHp;
                ls2Invulnerable = 90;
                ls2HitFlash = 10;
                ls2SetMessage("МАРК НЕ ДАЛ ТЕБЕ УПАСТЬ!", 80);
                if (hpEl) hpEl.textContent = Math.ceil(ls2PlayerHp);
                ls2SpawnSparks(LS2_HEART_X, LS2_HEART_Y, "#ffe08a", 24);
                if (typeof livingStonePlayerHp !== "undefined") livingStonePlayerHp = ls2PlayerHp;
                if (typeof livingStoneInvulnTimer !== "undefined") livingStoneInvulnTimer = 90;
                return;
            }
        }
        if (ls2PlayerHp <= 0) {
            if(typeof window!=="undefined" && window.__mbBossTestMode && window.__mbBossTestMode.kind==="unique" && Number(window.__mbBossTestMode.bossWave)===2000) {
                ls2Stop(false);
                if(typeof window.MBBossTestFinish==="function")window.MBBossTestFinish("loss",true);
                return;
            }
            if (typeof window.MBPreserveGarouChargesForUniqueBossRetry === "function") {
                window.MBPreserveGarouChargesForUniqueBossRetry("stoneSuper");
            }
            ls2Stop(false);
            if (typeof playerHp !== "undefined") playerHp = 0;
            if (typeof defeat === "function") defeat();
            if (typeof playerHp !== "undefined" && playerHp > 0 &&
                Number(typeof wave !== "undefined" ? wave : 0) === 2000 &&
                typeof generateEnemy === "function") generateEnemy();
        }
    }
    function ls2BoxEdgeMinX() { return LS2_BOX.x; }
    function ls2BoxEdgeMaxX() { return LS2_BOX.x + LS2_BOX.w; }
    function ls2BoxEdgeMinY() { return LS2_BOX.y; }
    function ls2BoxEdgeMaxY() { return LS2_BOX.y + LS2_BOX.h; }
    window.__mbLS2TrainingSkipIntro = function () {
        if (!window.__mbGERTrainingMode || !ls2Active || ls2NativeMode) return;
        if (ls2Phase === "intro") {
            ls2PhaseTimer = 270;
            ls2StartNativeGameplay();
        }
    };

    function ls2Update(dt) {
        if (window.MBPucciIsMadeInHeavenActive && window.MBPucciIsMadeInHeavenActive()) dt *= window.MBPucciGetWorldTimeMultiplier();
        var zenoEraseActive = typeof window.MBIsZenoEraseActive === "function" &&
            window.MBIsZenoEraseActive("stoneSuper");
        if (zenoEraseActive) {
            ls2Bullets.length = 0;
            ls2WarningTimer = 0;
            ls2AttackTimer = Math.max(90, Number(ls2AttackTimer) || 0);
        }
        ls2Elapsed += dt;
        if (window.livingStoneSuperActive && typeof window.MBKarsAdaptationTick === "function") {
            try { window.MBKarsAdaptationTick(typeof getBossContext === "function" ? getBossContext() : null); } catch (e) {}
        }
        if (ls2Invulnerable > 0) ls2Invulnerable = Math.max(0, ls2Invulnerable - dt);
        if (ls2HitFlash > 0) ls2HitFlash = Math.max(0, ls2HitFlash - dt);
        if (ls2ShieldFlash > 0) ls2ShieldFlash = Math.max(0, ls2ShieldFlash - dt);
        if (ls2FloatingTimer > 0) ls2FloatingTimer = Math.max(0, ls2FloatingTimer - dt);
        if (ls2PlayerAttackCooldown > 0) {
            var pucciAttackRate = (typeof window.MBPucciGetAttackSpeedMultiplier === "function") ? window.MBPucciGetAttackSpeedMultiplier() : 1;
            ls2PlayerAttackCooldown = Math.max(0, ls2PlayerAttackCooldown - dt * pucciAttackRate);
        }
        if (ls2BossStrikeFlash > 0) ls2BossStrikeFlash = Math.max(0, ls2BossStrikeFlash - dt);
        ls2PhaseTimer += dt;
        if (ls2Phase === "intro") {
            var approach = Math.min(1, ls2PhaseTimer / 108);
            LS2_HEART_X = LS2_CENTER_X;
            LS2_HEART_Y = 446 - 80 * (1 - Math.pow(1 - approach, 3));
            if (ls2PhaseTimer >= 270) ls2StartNativeGameplay();
            return;
        }
        if (ls2Phase === "gravity") {
            var gp = Math.min(1, ls2PhaseTimer / Math.max(1, ls2GravityDuration));
            var ease = gp * gp * (3 - 2 * gp);
            LS2_HEART_X = ls2GravityStartX + (LS2_CENTER_X - ls2GravityStartX) * ease;
            LS2_HEART_Y = ls2GravityStartY + (446 - ls2GravityStartY) * ease;
            if (Math.random() < (ls2ReduceEffects ? 0.05 : 0.18)) {
                ls2SpawnSparks(LS2_HEART_X + (Math.random() - .5) * 80, 425 + Math.random() * 35, "#c8ffd5", 2);
            }
            if (ls2PhaseTimer >= ls2GravityDuration) ls2EnterGreen();
            return;
        }
        if (ls2Phase === "normal") {
            var mx = 0, my = 0;
            if (ls2HeldKeys.arrowleft || ls2HeldKeys.a || ls2HeldKeys.A) mx--;
            if (ls2HeldKeys.arrowright || ls2HeldKeys.d || ls2HeldKeys.D) mx++;
            if (ls2HeldKeys.arrowup || ls2HeldKeys.w || ls2HeldKeys.W) my--;
            if (ls2HeldKeys.arrowdown || ls2HeldKeys.s || ls2HeldKeys.S) my++;
            if (mx && my) { mx *= 0.7071; my *= 0.7071; }
            LS2_HEART_X += mx * 3.3 * dt;
            LS2_HEART_Y += my * 3.3 * dt;
            LS2_HEART_X = Math.max(LS2_BOX.x + 18, Math.min(LS2_BOX.x + LS2_BOX.w - 18, LS2_HEART_X));
            LS2_HEART_Y = Math.max(LS2_BOX.y + 18, Math.min(LS2_BOX.y + LS2_BOX.h - 18, LS2_HEART_Y));
            if (ls2PhaseTimer >= ls2NormalDuration) { ls2BeginGravity(); return; }
        } else if (ls2Phase === "green" && ls2PhaseTimer >= 420) {
            ls2EnterNormal(true); return;
        }
        if (zenoEraseActive) {
            ls2Bullets.length = 0;
        } else if (ls2WarningTimer > 0) {
            ls2WarningTimer -= dt;
            if (ls2WarningTimer <= 0) {
                ls2SpawnAttackWave(ls2NextAttackDir);
                if (ls2Phase === "green") ls2AttackTimer = Math.max(42, 82 - Math.min(34, ls2AttackCount * 2.2));
                else ls2AttackTimer = Math.max(52, 102 - Math.min(28, ls2AttackCount * 0.65));
            }
        } else {
            ls2AttackTimer -= dt;
            if (ls2AttackTimer <= 0) {
                ls2NextAttackDir = LS2_ATTACK_SEQUENCE[ls2AttackCount % LS2_ATTACK_SEQUENCE.length];
                ls2WarningTimer = ls2Phase === "green" ? 25 : 20;
            }
        }
        for (var i = ls2Bullets.length - 1; i >= 0; i--) {
            var b = ls2Bullets[i];
            b.x += b.vx * dt; b.y += b.vy * dt; b.spin += 0.07 * dt; b.life -= dt;
            var dx = b.x - LS2_HEART_X, dy = b.y - LS2_HEART_Y;
            var distance = Math.sqrt(dx * dx + dy * dy);
            var ls2StandCtx=typeof getBossContext==="function"?getBossContext():null;
            if (typeof window.dioAttackTouchesStand==="function" && ls2StandCtx &&
                window.dioAttackTouchesStand(ls2StandCtx,b)) {
                b.dioStandHitOnce=true;
                var standDamage=typeof window.scaleStandBlockedDamage==="function"?window.scaleStandBlockedDamage(16):8;
                ls2Bullets.splice(i,1);
                ls2HandleHit(b,standDamage);
                if (!ls2Active) return;
                continue;
            }
            if (ls2Phase === "green" && distance <= 27 && b.side === ls2ShieldDir) {
                ls2SpawnSparks(b.x, b.y, "#73ff9b", 7);
                ls2ShieldFlash = 12; ls2PlayTone(520, "triangle", 0.045, 0.025);
                ls2Bullets.splice(i, 1); continue;
            }
            if (distance <= (ls2Phase === "green" ? 13 : 16)) {
                ls2Bullets.splice(i, 1); ls2HandleHit(b,16);
                if (!ls2Active) return;
                continue;
            }
            if (b.life <= 0 || b.x < ls2BoxEdgeMinX() - 30 || b.x > ls2BoxEdgeMaxX() + 30 ||
                b.y < ls2BoxEdgeMinY() - 30 || b.y > ls2BoxEdgeMaxY() + 30) {
                ls2Bullets.splice(i, 1);
            }
        }
        for (var s = ls2Sparks.length - 1; s >= 0; s--) {
            var p = ls2Sparks[s];
            p.x += p.vx * dt; p.y += p.vy * dt;
            p.vx *= Math.pow(0.96, dt); p.vy *= Math.pow(0.96, dt); p.life -= dt;
            if (p.life <= 0) ls2Sparks.splice(s, 1);
        }
    }

    function ls2DrawBackground(c, now) {
        var bg = c.createLinearGradient(0, 0, 0, 500);
        bg.addColorStop(0, "#020716"); bg.addColorStop(0.5, "#08112b"); bg.addColorStop(1, "#03040d");
        c.fillStyle = bg; c.fillRect(0, 0, 400, 500);
        if (!ls2ReduceEffects) {
            var nebula = c.createRadialGradient(95, 155, 3, 95, 155, 220);
            nebula.addColorStop(0, "rgba(52,104,210,.32)");
            nebula.addColorStop(0.55, "rgba(49,54,151,.14)");
            nebula.addColorStop(1, "rgba(0,0,0,0)");
            c.fillStyle = nebula; c.fillRect(0, 0, 310, 380);
            var violetCloud = c.createRadialGradient(320, 300, 2, 320, 300, 175);
            violetCloud.addColorStop(0, "rgba(145,55,180,.20)");
            violetCloud.addColorStop(1, "rgba(0,0,0,0)");
            c.fillStyle = violetCloud; c.fillRect(150, 120, 250, 380);
        }
        // Далёкая голубая планета и тонкое кольцо.
        c.save(); c.translate(320, 128);
        if (!ls2ReduceEffects) {
            c.strokeStyle = "rgba(167,203,255,.42)"; c.lineWidth = 3;
            c.beginPath(); c.ellipse(0, 0, 57, 15, -.25, 0, Math.PI * 2); c.stroke();
        }
        var planet = c.createRadialGradient(-14, -17, 2, 0, 0, 43);
        planet.addColorStop(0, "#a6c8f4"); planet.addColorStop(.4, "#4868a5");
        planet.addColorStop(.82, "#1a2b56"); planet.addColorStop(1, "#080d20");
        c.fillStyle = planet; c.beginPath(); c.arc(0, 0, 36, 0, Math.PI * 2); c.fill();
        c.restore();

        var starCount = ls2ReduceEffects ? 11 : 26;
        for (var i = 0; i < starCount; i++) {
            var px = (i * 83 + Math.sin(now / 950 + i) * 8 + 400) % 400;
            var py = (i * 59 + now * (0.012 + (i % 3) * 0.003)) % 455;
            c.globalAlpha = 0.24 + Math.abs(Math.sin(now / 700 + i)) * 0.52;
            c.fillStyle = i % 4 === 0 ? "#a8d7ff" : (i % 4 === 1 ? "#e5d7ff" : "#ffffff");
            c.beginPath(); c.arc(px, py, i % 5 === 0 ? 1.7 : 1, 0, Math.PI * 2); c.fill();
            if (!ls2ReduceEffects && i % 5 === 0) {
                c.globalAlpha *= .55;
                c.fillRect(px - 3, py - .45, 6, .9);
                c.fillRect(px - .45, py - 3, .9, 6);
            }
        }
        c.globalAlpha = 1;
        // Край парящего астероида заменяет земной пол.
        c.fillStyle = "#10182b"; c.fillRect(0, 466, 400, 34);
        c.strokeStyle = "rgba(111,157,230,.38)"; c.lineWidth = 1.5; c.beginPath();
        c.moveTo(0,476); c.lineTo(70,469); c.lineTo(120,486);
        c.moveTo(236,478); c.lineTo(301,469); c.lineTo(400,483); c.stroke();
    }
    function ls2DrawJaggedSpikes(c, now, bossY) {
        c.save(); c.translate(200, typeof bossY === "number" ? bossY : 128);
        if (!ls2ReduceEffects) { c.shadowColor = "#fa2d22"; c.shadowBlur = 22; }
        var count = ls2ReduceEffects ? 10 : 14;
        for (var i = 0; i < count; i++) {
            var angle = i / count * Math.PI * 2 + Math.sin(now / 430) * 0.018;
            var base = 48 + (i % 3) * 3, tip = 82 + (i % 4) * 5;
            var leftA = angle - 0.16, rightA = angle + 0.16;
            c.beginPath();
            c.moveTo(Math.cos(leftA) * base, Math.sin(leftA) * base);
            c.lineTo(Math.cos(angle) * tip, Math.sin(angle) * tip);
            c.lineTo(Math.cos(rightA) * base, Math.sin(rightA) * base);
            c.closePath();
            c.fillStyle = i % 2 ? "#21110f" : "#32201a";
            c.strokeStyle = i % 2 ? "#a92a22" : "#57231c";
            c.lineWidth = i % 3 === 0 ? 2.5 : 1.4; c.fill(); c.stroke();
            c.strokeStyle = "rgba(255,76,52,.72)"; c.lineWidth = 1;
            c.beginPath(); c.moveTo(Math.cos(angle) * (tip - 2), Math.sin(angle) * (tip - 2));
            c.lineTo(Math.cos(angle) * (base + 4), Math.sin(angle) * (base + 4)); c.stroke();
        }
        c.restore();
    }
    function ls2DrawStoneFallback(c, bossY) {
        c.save(); c.translate(200, typeof bossY === "number" ? bossY : 128);
        var g = c.createRadialGradient(-18, -20, 3, 0, 0, 65);
        g.addColorStop(0, "#c09070"); g.addColorStop(0.45, "#7a3a28"); g.addColorStop(1, "#27100d");
        c.fillStyle = g; c.beginPath();
        for (var i = 0; i < 12; i++) {
            var a = i / 12 * Math.PI * 2, r = 56 + (i % 3) * 4;
            if (!i) c.moveTo(Math.cos(a) * r, Math.sin(a) * r); else c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        c.closePath(); c.fill();
        c.fillStyle = "#ff1c18"; c.shadowColor = "#ff0000"; c.shadowBlur = 15;
        c.beginPath(); c.ellipse(-18,-7,6,4,-0.2,0,Math.PI*2); c.fill();
        c.beginPath(); c.ellipse(18,-7,6,4,0.2,0,Math.PI*2); c.fill();
        c.shadowBlur = 0; c.fillStyle = "#100604"; c.beginPath();
        c.ellipse(0,22,26,15,0,0,Math.PI*2); c.fill();
        c.fillStyle = "#fff"; for (var t=0;t<7;t++) c.fillRect(-21+t*7,10,4,8);
        c.restore();
    }
    function ls2DrawStoneMonster(c, now, finaleExpression, finaleCrackAmount, progressiveCracks) {
        var approach = ls2Phase === "intro" ? Math.min(1, ls2PhaseTimer / 108) : 1;
        var stoneY = 128;
        if (ls2Phase === "intro") stoneY = -34 + 162 * (approach * approach * (3 - 2 * approach));
        else if (ls2Phase === "gravity") stoneY = 120 + Math.sin(ls2PhaseTimer * 0.55) * 3;
        ls2DrawJaggedSpikes(c, now, stoneY);
        if (typeof drawLivingStoneBoss === "function" && typeof livingStoneBoss !== "undefined" &&
            typeof livingStoneState !== "undefined") {
            var oldBoss = livingStoneBoss, oldState = livingStoneState, oldFlash = livingStoneBossFlash;
            var oldFinalActive = finalSceneActive, oldFinalPhase = finalScenePhase;
            var oldCracks = finalCracksLevel, oldTimer = finalSceneTimer, oldLaugh = finalLaughOffset;
            var oldQteShake = qteBossShake, oldQteDamage = qteBossDamageLevel;
            try {
                livingStoneBoss = { x: 200, y: stoneY, size: ls2Phase === "intro" ? 43 + approach * 2 : 45, vx: 0, rotation: Math.sin(now / 900) * 0.035 };
                livingStoneState = "phase2"; livingStoneBossFlash = 0;
                finalSceneActive = true;
                var requestedExpression = ["idle", "talk", "laugh", "surprised"].indexOf(finaleExpression) >= 0
                    ? finaleExpression : "laugh";
                finalScenePhase = requestedExpression;
                var requestedCracks = Number(finaleCrackAmount);
                if (progressiveCracks === true && isFinite(requestedCracks)) {
                    finalCracksLevel = Math.max(0, Math.min(1, requestedCracks)) * (ls2ReduceEffects ? 0.3 : 0.95);
                } else {
                    finalCracksLevel = ls2ReduceEffects ? 0.3 :
                        (isFinite(requestedCracks) ? Math.max(0.82, Math.min(0.95, 0.82 + Math.max(0, Math.min(1, requestedCracks)) * 0.13)) : 0.95);
                }
                finalSceneTimer = now / 16;
                finalLaughOffset = requestedExpression === "laugh" ? Math.sin(now / 120) * 1.6 : 0;
                qteBossShake = ls2Phase === "gravity" ? 4 : 0; qteBossDamageLevel = 0;
                drawLivingStoneBoss();
            } catch (e) {
                ls2DrawStoneFallback(c, stoneY);
            } finally {
                livingStoneBoss = oldBoss; livingStoneState = oldState; livingStoneBossFlash = oldFlash;
                finalSceneActive = oldFinalActive; finalScenePhase = oldFinalPhase;
                finalCracksLevel = oldCracks; finalSceneTimer = oldTimer; finalLaughOffset = oldLaugh;
                qteBossShake = oldQteShake; qteBossDamageLevel = oldQteDamage;
            }
        } else ls2DrawStoneFallback(c, stoneY);
        // Внешние трещины больше не рисуются поверх глаз и рта.
        // Основные трещины уже входят в drawLivingStoneBoss и находятся под чертами лица.
        if (ls2BossStrikeFlash > 0) {
            c.save();
            c.translate(200, stoneY);
            c.globalAlpha = Math.min(0.9, ls2BossStrikeFlash / 17);
            c.fillStyle = "#fff6dd";
            c.beginPath();
            c.arc(0, 0, 88 + (17 - ls2BossStrikeFlash) * 2, 0, Math.PI * 2);
            c.fill();
            c.restore();
        }
    }

    function ls2DrawBullet(c, b) {
        c.save(); c.translate(b.x,b.y); c.rotate(b.spin);
        if (!ls2ReduceEffects) { c.shadowColor = "#ff4936"; c.shadowBlur = 8; }
        c.fillStyle = "#30221c"; c.strokeStyle = "#bb3c2d"; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(-b.r,-b.r*.25); c.lineTo(-b.r*.35,-b.r);
        c.lineTo(b.r*.45,-b.r*.8); c.lineTo(b.r,b.r*.1); c.lineTo(b.r*.35,b.r);
        c.lineTo(-b.r*.75,b.r*.55); c.closePath(); c.fill(); c.stroke();
        c.strokeStyle="#ff775b"; c.lineWidth=1.2; c.beginPath();
        c.moveTo(-b.r*.45,0); c.lineTo(0,-b.r*.25); c.lineTo(b.r*.45,b.r*.35); c.stroke();
        c.restore();
    }
    function ls2DrawShield(c) {
        c.save(); c.translate(LS2_HEART_X,LS2_HEART_Y); c.rotate(ls2ShieldDir*Math.PI/2);
        c.globalAlpha = ls2ShieldFlash > 0 ? 1 : 0.95;
        c.fillStyle = ls2ShieldFlash > 0 ? "#d8ffe2" : "#22bd60";
        c.strokeStyle = "#9affb5"; c.lineWidth = 2.5;
        if (!ls2ReduceEffects) { c.shadowColor="#45ff88"; c.shadowBlur=ls2ShieldFlash>0?22:12; }
        c.beginPath(); c.moveTo(-20,4); c.lineTo(-18,-5); c.lineTo(-10,-13);
        c.lineTo(10,-13); c.lineTo(18,-5); c.lineTo(20,4); c.lineTo(0,14); c.closePath();
        c.fill(); c.stroke(); c.shadowBlur=0;
        c.strokeStyle="rgba(235,255,240,.75)"; c.lineWidth=1.2;
        c.beginPath(); c.moveTo(-10,-7); c.lineTo(0,-10); c.lineTo(10,-7); c.stroke();
        c.restore();
    }
    function ls2DrawHeart(c, now) {
        if (window.__mbGERTrainingMode) return;
        if (ls2Invulnerable > 0 && Math.floor(now / 60) % 2 === 0) return;
        var greenSoul = ls2Phase === "green" || (ls2Phase === "gravity" && ls2PhaseTimer > ls2GravityDuration * 0.55);
        c.save(); c.translate(LS2_HEART_X, LS2_HEART_Y);
        if (typeof _superState !== "undefined" && _superState.gurrenTransformed) {
            var gurrenScale = typeof window.MBGurrenGetTransformScale === "function" ? window.MBGurrenGetTransformScale() : 1.5;
            var gurrenLevel = typeof window.MBGurrenGetActiveLevel === "function" ? window.MBGurrenGetActiveLevel() : 1;
            if (gurrenLevel === 2) {
                if (typeof window.MBDrawGurrenForm2Model === "function")
                    window.MBDrawGurrenForm2Model(c,0,0,13,gurrenScale,0);
                c.restore();
                return;
            }
            if (gurrenLevel === 1 && typeof window.MBDrawGurrenForm1Model === "function" &&
                window.MBDrawGurrenForm1Model(c,0,0,13,gurrenScale,0)) {
                c.restore();
                return;
            }
            c.scale(gurrenScale, gurrenScale);
        }
        var markCardName = typeof window.getSecretHeartMainCardName === "function" ? window.getSecretHeartMainCardName() : "";
        if ((markCardName === "Император Марк" || markCardName === "Антиспиральщик" || markCardName === "Анти-спираль" || markCardName === "Такаба" || markCardName === "Бог Усопп" || markCardName === "Деку (100%)") && typeof window.drawSecretHeartTexture === "function" &&
            window.drawSecretHeartTexture(c, 0, 0, 13, markCardName, {rotation:0, damaged: ls2HitFlash > 0})) {
            if (typeof window.MBDrawGurrenHeadDrill === "function") window.MBDrawGurrenHeadDrill(c, 0, 0, 1);
            c.restore();
            return;
        }
        if (ls2Phase === "gravity") {
            c.translate(0, Math.sin(ls2PhaseTimer * 0.8) * 1.5);
            c.scale(1 + Math.min(0.18, ls2PhaseTimer / ls2GravityDuration * 0.18), 0.72);
        }
        if (!ls2ReduceEffects) {
            var glow=c.createRadialGradient(0,0,2,0,0,30);
            glow.addColorStop(0,ls2HitFlash>0?"rgba(255,50,50,.65)":(greenSoul?"rgba(65,255,125,.42)":"rgba(255,55,55,.42)"));
            glow.addColorStop(1,"rgba(0,0,0,0)");
            c.fillStyle=glow; c.beginPath(); c.arc(0,0,30,0,Math.PI*2); c.fill();
        }
        var hg=c.createLinearGradient(-11,-13,11,13);
        hg.addColorStop(0,ls2HitFlash>0?"#ff8b87":(greenSoul?"#d6ffdc":"#ffd1d1"));
        hg.addColorStop(.42,ls2HitFlash>0?"#ff2828":(greenSoul?"#45ff78":"#ff4545"));
        hg.addColorStop(1,ls2HitFlash>0?"#9e0000":(greenSoul?"#07943a":"#9e0000"));
        c.fillStyle=hg; c.strokeStyle=greenSoul?"#e3ffe9":"#ffe0e0"; c.lineWidth=1.4;
        if (!ls2ReduceEffects) { c.shadowColor=ls2HitFlash>0?"#ff2222":(greenSoul?"#46ff82":"#ff2828"); c.shadowBlur=14; }
        c.beginPath(); c.moveTo(0,13); c.bezierCurveTo(-3,10,-15,1,-13,-7);
        c.bezierCurveTo(-12,-16,-3,-17,0,-9); c.bezierCurveTo(4,-17,13,-15,13,-7);
        c.bezierCurveTo(15,1,4,10,0,13); c.closePath(); c.fill(); c.stroke();
        c.shadowBlur=0; c.fillStyle="rgba(255,255,255,.92)";
        c.beginPath(); c.ellipse(-5,-8,2.2,3.3,-.35,0,Math.PI*2); c.fill();
        if (typeof window.MBDrawGurrenHeadDrill === "function") window.MBDrawGurrenHeadDrill(c, 0, 0, 1);
        c.restore();
    }

    function ls2DrawWarnings(c) {
        if (ls2WarningTimer <= 0) return;
        var box=LS2_BOX;
        var p=[
            {x:200,y:box.y+15,tx:200,ty:box.y+35,angle:0},
            {x:box.x+box.w-15,y:LS2_HEART_Y,tx:box.x+box.w-35,ty:LS2_HEART_Y,angle:Math.PI/2},
            {x:200,y:box.y+box.h-15,tx:200,ty:box.y+box.h-35,angle:Math.PI},
            {x:box.x+15,y:LS2_HEART_Y,tx:box.x+35,ty:LS2_HEART_Y,angle:-Math.PI/2}
        ][ls2NextAttackDir];
        c.save(); c.globalAlpha=.55+Math.abs(Math.sin(ls2Elapsed*.35))*.4;
        c.strokeStyle="#ff6853"; c.fillStyle="#ffb19f"; c.lineWidth=2.8;
        if (!ls2ReduceEffects) { c.shadowColor="#ff3020"; c.shadowBlur=12; }
        c.beginPath(); c.moveTo(p.x,p.y); c.lineTo(p.tx,p.ty); c.stroke();
        c.translate(p.tx,p.ty); c.rotate(p.angle);
        c.beginPath(); c.moveTo(-6,-5); c.lineTo(0,5); c.lineTo(6,-5); c.stroke();
        c.restore();
    }
    function ls2DrawUI(c) {
        c.save(); c.fillStyle="#f2fff5"; c.textAlign="center";
        c.font="900 13px Arial,sans-serif"; c.fillText("ЖИВОЙ КАМЕНЬ ПРАЙМ",200,17);
        c.fillStyle="rgba(0,0,0,.72)"; c.fillRect(44,27,312,13);
        c.fillStyle="#28110f"; c.fillRect(48,30,304,7);
        var ratio=ls2BossMaxHp>0?Math.max(0,ls2BossHp/ls2BossMaxHp):1;
        var hpG=c.createLinearGradient(48,0,352,0);
        hpG.addColorStop(0,"#7a110e"); hpG.addColorStop(.55,"#e12b20"); hpG.addColorStop(1,"#ff7660");
        c.fillStyle=hpG; c.fillRect(48,30,304*ratio,7);
        c.strokeStyle="rgba(255,110,85,.75)"; c.lineWidth=1; c.strokeRect(48,30,304,7);
        var isGreen = ls2Phase === "green";
        c.fillStyle=isGreen?"#d7ffe1":"#ffdada"; c.font="bold 10px Arial,sans-serif";
        c.fillText((isGreen ? "ЗЕЛЁНАЯ ДУША" : "КРАСНАЯ ДУША")+" · HP "+Math.ceil(ls2PlayerHp)+"/"+ls2PlayerMaxHp,200,222);
        c.fillStyle=isGreen?"#9affb5":"#ffb5b5"; c.font="bold 11px Arial,sans-serif";
        if (ls2Phase === "intro") {
            var line = ls2PhaseTimer < 90 ? "ТЫ СНОВА ВЕРНУЛСЯ..." : (ls2PhaseTimer < 180 ? "Я ПОМНЮ НАШУ ПРОШЛУЮ ВСТРЕЧУ." : "ПОКАЖИ, ЧТО В ЭТОТ РАЗ ТЫ СИЛЬНЕЕ.");
            c.fillStyle="#fff0e9"; c.font="900 13px Arial,sans-serif";
            c.fillText(line,200,405);
            c.fillStyle="#ffb8a7"; c.font="bold 10px Arial,sans-serif";
            c.fillText(ls2PhaseTimer < 150 ? "ЖИВОЙ КАМЕНЬ" : "ПЕРВАЯ ФАЗА · 20 СЕКУНД",200,425);
        } else if (ls2Phase === "gravity") {
            c.fillStyle="#e4ffe9"; c.font="900 12px Arial,sans-serif";
            c.fillText(ls2PhaseTimer < ls2GravityDuration * .55 ? "ГРАВИТАЦИЯ ПРИДАВЛИВАЕТ ТЕБЯ К ЗЕМЛЕ" : "ТВОЯ ДУША МЕНЯЕТ ЦВЕТ...",200,405);
        } else if (isGreen) {
            c.fillText("ЩИТ: "+LS2_DIR_NAMES[ls2ShieldDir],200,235);
        } else {
            c.fillText("WASD / СТРЕЛКИ · БОЙ "+Math.max(0,Math.ceil((ls2NormalDuration-ls2PhaseTimer)/60))+" СЕК.",200,235);
        }
        c.fillStyle="rgba(0,0,0,.70)"; c.fillRect(35,466,330,22);
        c.fillStyle="#e4ffeb"; c.font="bold 9px Arial,sans-serif";
        if (ls2Phase === "intro") c.fillText("ОН СНОВА ПЕРЕД ТОБОЙ",200,480);
        else if (ls2Phase === "gravity") c.fillText("СОПРОТИВЛЕНИЕ БЕСПОЛЕЗНО...",200,480);
        else if (isGreen) c.fillText("ПОВЕРНИ ЩИТ К СТОРОНЕ АТАКИ",200,480);
        else c.fillText("КЛИКНИ ПО КАМНЮ, ЧТОБЫ АТАКОВАТЬ · УКЛОНЯЙСЯ ОТ СНАРЯДОВ",200,480);
        if (ls2FloatingTimer>0 && ls2Phase !== "intro") {
            c.fillStyle=ls2HitFlash>0?"#ff8d82":"#caffd5"; c.font="900 11px Arial,sans-serif";
            c.fillText(ls2FloatingText,200,210);
        }
        c.restore();
    }
    function ls2DrawGravityCinematic(c, now) {
        var progress = Math.min(1, ls2PhaseTimer / Math.max(1, ls2GravityDuration));
        c.save();
        c.fillStyle="rgba(0,0,0," + (0.12 + progress * 0.38) + ")"; c.fillRect(0,0,400,500);
        var count = ls2ReduceEffects ? 7 : 18;
        c.strokeStyle="rgba(167,255,192,.50)"; c.lineWidth=ls2ReduceEffects?1:1.6;
        for (var i=0;i<count;i++) {
            var x=(i*47+Math.sin(now/160+i)*11)%400;
            var len=20+(i%4)*13;
            c.beginPath(); c.moveTo(x, (now*.32+i*57)%480); c.lineTo(x+Math.sin(now/240+i)*4, (now*.32+i*57)%480+len); c.stroke();
        }
        c.fillStyle="#080b08"; c.fillRect(0,445,400,55);
        c.strokeStyle="#a0ffb1"; c.lineWidth=2; c.beginPath();
        c.moveTo(0,446); c.lineTo(78,443); c.lineTo(112,450); c.lineTo(160,445); c.lineTo(200,448); c.lineTo(245,442); c.lineTo(304,450); c.lineTo(350,444); c.lineTo(400,447); c.stroke();
        if (!ls2ReduceEffects) {
            c.strokeStyle="rgba(202,255,213,"+(0.25+progress*.55)+")"; c.lineWidth=3;
            for (var k=0;k<5;k++) { c.beginPath(); c.moveTo(55+k*72,85); c.lineTo(200+(k-2)*12,430); c.stroke(); }
        }
        c.restore();
    }

    function ls2Render(now) {
        if (!ls2Active || !ls2Ctx) return;
        var hybridLoopActive = ls2UsesHybridFPS && typeof window.MBIsHybridSimulationStep === "function";
        var simulationStep = !hybridLoopActive || window.MBIsHybridSimulationStep();
  if (simulationStep && typeof window.MBJohnnyTuskShouldSkipSimulationFrame === "function" &&
      window.MBJohnnyTuskShouldSkipSimulationFrame()) simulationStep = false;
        // ls2Update uses 60-Hz frame units. Rendering can run at the selected display cap.
        if (simulationStep) {
            ls2LastTime=now;
            var dt=1;
            if (typeof _superState !== "undefined" && _superState.takabaTimeStop === true) dt=0;
            ls2Update(dt);
        }
        if (!ls2Active || !ls2Ctx || ls2NativeMode) return;
        if (simulationStep && typeof tickSupers === "function") {
            try { tickSupers(1 / 60); } catch (e) {}
        }
        if (hybridLoopActive && simulationStep &&
            typeof window.MBIsLastFixedStep === "function" && !window.MBIsLastFixedStep()) return;
        var c=ls2Ctx; c.save(); c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,400,500);
        ls2DrawBackground(c,now);
        ls2DrawStoneMonster(c,now);
        if (ls2Phase === "intro") {
            ls2DrawHeart(c,now);
        } else if (ls2Phase === "gravity") {
            ls2DrawGravityCinematic(c,now);
            ls2DrawHeart(c,now);
        } else {
            var box=LS2_BOX;
            c.fillStyle=ls2Phase==="green"?"rgba(0,7,5,.80)":"rgba(12,3,4,.78)"; c.fillRect(box.x,box.y,box.w,box.h);
            if (!ls2ReduceEffects) {
                var fieldGlow=c.createRadialGradient(LS2_HEART_X,LS2_HEART_Y,8,LS2_HEART_X,LS2_HEART_Y,185);
                fieldGlow.addColorStop(0,ls2Phase==="green"?"rgba(17,122,61,.10)":"rgba(150,20,20,.10)"); fieldGlow.addColorStop(1,"rgba(0,0,0,0)");
                c.fillStyle=fieldGlow; c.fillRect(box.x,box.y,box.w,box.h);
            }
            c.strokeStyle=ls2Phase==="green"?"#2f9d56":"#a93c42"; c.lineWidth=5; c.strokeRect(box.x,box.y,box.w,box.h);
            c.strokeStyle=ls2Phase==="green"?"rgba(174,255,192,.75)":"rgba(255,180,180,.62)"; c.lineWidth=1.2;
            c.strokeRect(box.x+5,box.y+5,box.w-10,box.h-10);
            ls2DrawWarnings(c);
            for (var i=0;i<ls2Bullets.length;i++) ls2DrawBullet(c,ls2Bullets[i]);
            for (var j=0;j<ls2Sparks.length;j++) {
                var p=ls2Sparks[j]; c.save(); c.globalAlpha=Math.max(0,p.life/p.maxLife);
                c.fillStyle=p.color; if (!ls2ReduceEffects) { c.shadowColor=p.color; c.shadowBlur=7; }
                c.beginPath(); c.arc(p.x,p.y,p.r,0,Math.PI*2); c.fill(); c.restore();
            }
            if (ls2Phase === "green") ls2DrawShield(c);
            ls2DrawHeart(c,now);
        }
        ls2DrawUI(c);
        c.restore();
        if(typeof renderSuperVisuals==="function"){try{renderSuperVisuals(c);}catch(e){}}
        if (typeof window.MBHitboxDebugIsEnabled === "function" && window.MBHitboxDebugIsEnabled()) {
            window.MBDrawHitboxOverlay(c);
        }
        if (!hybridLoopActive) ls2Frame=requestAnimationFrame(ls2Render);
    }

    function ls2StopRenderLoop() {
        if (!ls2Frame) return;
        if (ls2UsesHybridFPS && typeof window.MBStopHybridLoop === "function") window.MBStopHybridLoop(ls2Frame);
        else cancelAnimationFrame(ls2Frame);
        ls2Frame = 0;
        ls2UsesHybridFPS = false;
    }

    function ls2StartNativeGameplay() {
        if (!ls2Active || ls2NativeMode) return;
        ls2StopRenderLoop();
        if (ls2Canvas && ls2PointerHandler) ls2Canvas.removeEventListener("pointerdown",ls2PointerHandler);
        ls2PointerHandler = null;
        if (ls2KeyHandler) window.removeEventListener("keydown",ls2KeyHandler,true);
        if (ls2KeyUpHandler) window.removeEventListener("keyup",ls2KeyUpHandler,true);
        ls2KeyHandler = null; ls2KeyUpHandler = null; ls2HeldKeys = {};
        ls2NativeMode = true;
        if (typeof lsHealDrops !== "undefined") lsHealDrops = [];
        if (typeof lsHealNextSpawnAt !== "undefined") {
            lsHealNextSpawnAt = (typeof performance !== "undefined" ? performance.now() : Date.now()) + 10000;
        }
        if (typeof window.MBUniqueBossFightStart === "function") window.MBUniqueBossFightStart("living_stone_super");
        ls2KeyHandler = ls2OnNativeKeyDown;
        ls2KeyUpHandler = ls2OnNativeKeyUp;
        window.addEventListener("keydown", ls2KeyHandler, true);
        window.addEventListener("keyup", ls2KeyUpHandler, true);
        ls2Phase = "native";
        window.livingStoneSuperActive = true;
        window.__mbLS2GreenPhase = "normal";
        window.__mbLS2PhaseFrames = 0;
        window.__mbLS2LastPhaseTime = typeof performance !== "undefined" ? performance.now() : Date.now();
        window.__mbLS2ShieldDir = 0;
        window.__mbLS2GravityFromX = 200;
        window.__mbLS2GravityFromY = 400;
        window.__mbLS2GreenEventCount = 0;
        ls2UniqueFrame = 0; ls2UniqueAttackTimer = 260;
        ls2PrimeSpikeCooldown = 210;
        ls2StoneShield = null; ls2StoneShieldCooldown = 360;
        ls2UniqueAttacks = []; ls2UniqueDecoys = []; ls2UniqueCracks = [];
        ls2BossDash = null; ls2BossStun = 0; ls2DodgeCooldown = 0;
        ls2DodgeStamina = ls2DodgeStaminaMax; ls2DodgeStaminaRegenDelay = 0; ls2StaminaEmptyWarnCooldown = 0;
        ls2DodgeStreak = 0; ls2BossHitCount = 0; ls2ShellBreak = null;
        ls2GreenStrikeTimer = 24; ls2GreenStrikeIndex = 0; ls2GreenBlockStreak = 0;
        ls2GreenWaveIndex = 0; ls2GreenCurrentPattern = 0; ls2GreenBurstCount = 0; ls2GreenBurstTimer = 0;
        ls2GreenIntroPatternsBootstrapped = false;
        ls2GreenPatternHistory = [];
        ls2PrimePhase2AttackSequenceIndex = 0;
        ls2OpenWindowPending = false; ls2LastAttackName = "Ты промахнулся";
        ls2LastPlayerX = 200; ls2LastPlayerY = 400;
        ls2PlayerVx = 0; ls2PlayerVy = 0; ls2PlayerStillFrames = 0;
        ls2PlayerLane = 1; ls2PlayerLaneFrames = 0; ls2AttackRepeatCount = 0;
        ls2ResetAdaptiveBrain();
        if (typeof livingStoneActive !== "undefined") livingStoneActive = true;
        if (typeof livingStoneState !== "undefined") livingStoneState = "phase2";
        if (typeof livingStoneBossMaxHp !== "undefined") livingStoneBossMaxHp = ls2BossMaxHp;
        if (typeof livingStoneBossHp !== "undefined") livingStoneBossHp = ls2BossHp;
        if (typeof livingStoneBoss !== "undefined") livingStoneBoss = { x: 200, y: 112, size: 44, vx: 0, rotation: 0 };
        ls2BossMovementAimX = 200;
        if (typeof livingStonePlayer !== "undefined") livingStonePlayer = { x: 200, y: 400 };
        if (typeof livingStonePlayerMaxHp !== "undefined") livingStonePlayerMaxHp = ls2PlayerMaxHp;
        if (typeof livingStonePlayerHp !== "undefined") livingStonePlayerHp = ls2PlayerHp;
        if (typeof livingStoneAttacks !== "undefined") livingStoneAttacks = [];
        if (typeof livingStoneBullets !== "undefined") livingStoneBullets = [];
        if (typeof livingStoneParticles !== "undefined") livingStoneParticles = [];
        if (typeof livingStoneTexts !== "undefined") livingStoneTexts = [];
        if (typeof livingStoneAttackTimer !== "undefined") livingStoneAttackTimer = 0;
        if (typeof livingStoneAttackType !== "undefined") livingStoneAttackType = 0;
        if (typeof livingStoneTypeTimer !== "undefined") livingStoneTypeTimer = 160;
        if (typeof livingStoneShootTimer !== "undefined") livingStoneShootTimer = 0;
        if (typeof livingStoneInvulnTimer !== "undefined") livingStoneInvulnTimer = 0;
        if (typeof livingStoneBossFlash !== "undefined") livingStoneBossFlash = 0;
        if (typeof livingStoneRestoreCount !== "undefined") livingStoneRestoreCount = 1;
        if (typeof livingStoneRestoring !== "undefined") livingStoneRestoring = false;
        if (typeof finalSceneActive !== "undefined") finalSceneActive = false;
        if (typeof finalScenePhase !== "undefined") finalScenePhase = "idle";
        if (typeof finalSceneTimer !== "undefined") finalSceneTimer = 0;
        if (typeof finalBlackHole !== "undefined") finalBlackHole = null;
        if (typeof finalHeartVisible !== "undefined") finalHeartVisible = true;
        if (typeof qteCinematicActive !== "undefined") qteCinematicActive = false;
        if (typeof qteActive !== "undefined") qteActive = false;
        if (typeof lsMobileMode !== "undefined") lsMobileMode = !!ls2ReduceEffects;
        if (typeof lsPerfMult !== "undefined") lsPerfMult = ls2ReduceEffects ? 0.12 : 1;
        if (typeof lsSpeedMult !== "undefined") lsSpeedMult = 0.5;
        if (typeof activeGravityWell !== "undefined") activeGravityWell = false;
        if (typeof lsModCapsules !== "undefined") lsModCapsules = [];
        if (typeof lsModSpawnTimer !== "undefined") lsModSpawnTimer = 0;
        if (typeof lsActiveMod !== "undefined") lsActiveMod = null;
        if (typeof lsModSpawnInterval !== "undefined") lsModSpawnInterval = 1500;
        if (typeof lsModDuration !== "undefined") lsModDuration = 600;
        if (typeof lsPlayerVelocity !== "undefined") lsPlayerVelocity = { x: 0, y: 0 };
        if (typeof lsShotgunSkip !== "undefined") lsShotgunSkip = 0;
        if (typeof initLivingStoneBgParticles === "function") initLivingStoneBgParticles();
        if (typeof initLSSupers === "function") {
            try { initLSSupers("stoneSuper"); } catch(e) {}
        } else if (typeof window.MBEnsureUniqueSuperChargesForBoss === "function") {
            window.MBEnsureUniqueSuperChargesForBoss("stoneSuper");
        } else {
            window._uniqueSuperBossId = "stoneSuper";
        }
        if (typeof canvas !== "undefined" && canvas) {
            if (typeof handleQTEClick === "function") canvas.addEventListener("click", handleQTEClick);
            if (typeof handleLSTouchStart === "function") {
                canvas.addEventListener("touchstart", handleLSTouchStart, { passive:false });
                canvas.addEventListener("touchmove", handleLSTouchMove, { passive:false });
                canvas.addEventListener("touchend", handleLSTouchEnd);
                canvas.addEventListener("touchcancel", handleLSTouchEnd);
            }
        }
        if (typeof document !== "undefined") {
            var hpEl = document.getElementById("arenaHP");
            if (hpEl) hpEl.textContent = String(livingStonePlayerHp);
            var bossName = document.getElementById("arenaBossName");
            if (bossName) bossName.textContent = "🪨 ЖИВОЙ КАМЕНЬ ПРАЙМ";
        }
        ls2SetControlVisibility();
        if (typeof livingStoneRenderLoop === "function") livingStoneAnimFrame = requestAnimationFrame(livingStoneRenderLoop);
    }

    var ls2UniqueFrame = 0, ls2UniqueAttackTimer = 300;
    var ls2PrimeSpikeCooldown = 210;
    var ls2PrimePhase2AttackSequenceIndex = 0;
    var ls2PrimePhase2AttackSchedule = [
        "КОЛЬЦА ЗАТМЕНИЯ", null,
        "СМЕЩАЮЩИЙСЯ КАМНЕПАД", null,
        "МЕТЕОРНЫЙ КРЕСТ", null,
        "ДВИЖУЩИЙСЯ РАЗЛОМ", null,
        "ОХОТНИКИ С КРАЁВ"
    ];
    var ls2UniqueAttacks = [], ls2UniqueDecoys = [], ls2UniqueCracks = [];
    var ls2BossDash = null, ls2BossStun = 0, ls2DodgeCooldown = 0;
    var ls2DodgeStamina = 100, ls2DodgeStaminaMax = 100, ls2DodgeStaminaRegenDelay = 0;
    var ls2StaminaEmptyWarnCooldown = 0;
    var LS2_DODGE_STAMINA_COST = 35;
    var ls2DodgeStreak = 0, ls2BossHitCount = 0, ls2ShellBreak = null;
    var ls2GreenStrikeTimer = 25, ls2GreenStrikeIndex = 0, ls2GreenBlockStreak = 0;
    var ls2GreenWaveIndex = 0, ls2GreenCurrentPattern = 0, ls2GreenBurstCount = 0, ls2GreenBurstTimer = 0;
    var ls2GreenIntroPatternsBootstrapped = false;
    var ls2GreenPatternHistory = [];
    var LS2_GREEN_ARENA = { x: 112, y: 325, w: 176, h: 145 };
    var ls2ChaseTriggered=false, ls2ChaseFrames=0, ls2ChaseDuration=840;
    var ls2ChaseLane=1, ls2ChaseObstacles=[], ls2ChaseSpawnTimer=28;
    var ls2ChaseStarAid=false, ls2ChaseGuard=0, ls2ChaseGuardTimer=0;
    var ls2ChaseLives=3, ls2ChaseFailed=false, ls2ChaseFailTimer=0;
    var ls2ChaseJumpTimer=0, ls2ChaseSlideTimer=0, ls2ChaseMusic=null;
    var ls2ChaseMusicRetryBound=false;
    var ls2EscapeTriggered=false, ls2EscapeFrame=0, ls2EscapePlayerStart={x:200,y:400};
    var ls2EscapeBossStart={x:200,y:110}, ls2EscapeHole={x:200,y:466,radius:0,maxRadius:76};
    var ls2EscapeBurstDone=false, ls2EscapeStage="idle", ls2EscapePrisonHp=9, ls2EscapePrisonMaxHp=9;
    var ls2EscapePrisonCenter={x:200,y:410}, ls2EscapePrisonStart={x:200,y:410}, ls2EscapeRunStart={x:200,y:410};
    var ls2EscapeShotFlash=0, ls2EscapeShotPoint={x:200,y:300}, ls2EscapeLastShotSound=0;
    var ls2GravityPuzzle=null, ls2PuzzleKeys=Object.create(null), ls2PuzzlePolarityButton=null;
    var ls2StarAssistActive=false, ls2StarAssistCooldown=480, ls2StarAssistFlash=0;
    var LS2_CHASE_LANES=[70,200,330];
    var ls2OpenWindowPending = false;
    var ls2LastPlayerX = 200, ls2LastPlayerY = 400, ls2LastAttackName = "Ты промахнулся";
    var ls2PlayerVx = 0, ls2PlayerVy = 0, ls2PlayerStillFrames = 0;
    var ls2PlayerLane = 1, ls2PlayerLaneFrames = 0, ls2AttackRepeatCount = 0;
    var ls2BossWobble = 0;
    var ls2BossMovementAimX = 200;
    var ls2BossPredictionCache = null;
    // Адаптивная память Прайма: краткосрочные привычки игрока, а не один снимок позиции.
    var ls2AdaptiveBrain = null;
    var ls2RecentAttackNames = [];
    var ls2AdaptiveCombo = null;
    var ls2AdaptiveComboCooldown = 0;
    function ls2ResetAdaptiveBrain() {
        ls2AdaptiveBrain = {
            left:0,right:0,up:0,down:0,
            lanes:[0,0,0],edgeLeft:0,edgeRight:0,still:0,
            reversals:0,lastMoveX:0,bulletPressure:0,speed:0,
            accelX:0,accelY:0,lastDx:0,lastDy:0,
            heat:[0,0,0,0,0,0,0,0,0],
            shieldDirs:[0,0,0,0]
        };
        ls2RecentAttackNames = [];
        ls2AdaptiveCombo = null;
        ls2AdaptiveComboCooldown = 0;
        ls2GreenPatternHistory = [];
    }
    function ls2ObserveAdaptivePlayer(player, dx, dy) {
        if (!player) return;
        if (!ls2AdaptiveBrain) ls2ResetAdaptiveBrain();
        var brain=ls2AdaptiveBrain,fade=0.991;
        brain.left*=fade; brain.right*=fade; brain.up*=fade; brain.down*=fade;
        var moveX=Number(dx)||0,moveY=Number(dy)||0;
        brain.accelX=brain.accelX*0.76+(moveX-brain.lastDx)*0.24;
        brain.accelY=brain.accelY*0.76+(moveY-brain.lastDy)*0.24;
        brain.lastDx=moveX; brain.lastDy=moveY;
        if(moveX < -0.55) brain.left=Math.min(4,brain.left+Math.min(0.12,(-moveX)*0.025));
        if(moveX > 0.55) brain.right=Math.min(4,brain.right+Math.min(0.12,moveX*0.025));
        if(moveY < -0.55) brain.up=Math.min(4,brain.up+Math.min(0.12,(-moveY)*0.025));
        if(moveY > 0.55) brain.down=Math.min(4,brain.down+Math.min(0.12,moveY*0.025));
        var lane=player.x<135?0:(player.x>265?2:1);
        for(var li=0;li<3;li++) brain.lanes[li]*=0.994;
        brain.lanes[lane]=Math.min(8,brain.lanes[lane]+0.035);
        brain.edgeLeft=Math.max(0,Math.min(1,brain.edgeLeft*0.994+(player.x<96?0.014:0)));
        brain.edgeRight=Math.max(0,Math.min(1,brain.edgeRight*0.994+(player.x>304?0.014:0)));
        if(Math.abs(moveX)+Math.abs(moveY)<0.55) brain.still=Math.min(1,brain.still*0.992+0.018);
        else brain.still*=0.986;
        var moveSign=Math.abs(moveX)>0.8?(moveX<0?-1:1):0;
        if(moveSign && brain.lastMoveX && moveSign!==brain.lastMoveX)
            brain.reversals=Math.min(1,brain.reversals*0.985+0.075);
        else brain.reversals*=0.994;
        if(moveSign) brain.lastMoveX=moveSign;
        brain.speed=brain.speed*0.86+Math.hypot(moveX,moveY)*0.14;
        // 3x3 heat map: remembers where the player repeatedly tries to stay safe.
        for(var hi=0;hi<9;hi++) brain.heat[hi]*=0.997;
        var hx=Math.max(0,Math.min(2,Math.floor((Number(player.x)||200)/134)));
        var hy=Math.max(0,Math.min(2,Math.floor(((Number(player.y)||400)-242)/75)));
        var cell=hy*3+hx;
        brain.heat[cell]=Math.min(8,(brain.heat[cell]||0)+0.026);
        var activeShots=typeof livingStoneBullets!=="undefined"&&Array.isArray(livingStoneBullets)
            ?livingStoneBullets.length:0;
        brain.bulletPressure=brain.bulletPressure*0.94+Math.min(1,activeShots/5)*0.06;
    }
    function ls2GetAdaptiveRead() {
        if(!ls2AdaptiveBrain) ls2ResetAdaptiveBrain();
        var b=ls2AdaptiveBrain,xTotal=b.left+b.right,yTotal=b.up+b.down;
        var laneTotal=b.lanes[0]+b.lanes[1]+b.lanes[2]+0.001;
        var preferredLane=b.lanes[0]>b.lanes[1]?(b.lanes[0]>b.lanes[2]?0:2):(b.lanes[1]>b.lanes[2]?1:2);
        var hotCell=0,hotValue=0,totalHeat=0;
        for(var hi=0;hi<9;hi++){totalHeat+=b.heat[hi]||0;if((b.heat[hi]||0)>hotValue){hotValue=b.heat[hi];hotCell=hi;}}
        var shieldTotal=0,dominantShield=0,dominantShieldValue=-1,weakShield=0,weakShieldValue=Infinity;
        for(var si=0;si<4;si++){
            var sv=Number(b.shieldDirs[si])||0;shieldTotal+=sv;
            if(sv>dominantShieldValue){dominantShieldValue=sv;dominantShield=si;}
            if(sv<weakShieldValue){weakShieldValue=sv;weakShield=si;}
        }
        var hotX=(hotCell%3+0.5)*(400/3);
        var hotY=242+(Math.floor(hotCell/3)+0.5)*74;
        return {
            leftBias:xTotal>0.02?b.left/xTotal:0.5,
            rightBias:xTotal>0.02?b.right/xTotal:0.5,
            horizontal:xTotal/(xTotal+yTotal+0.01),
            vertical:yTotal/(xTotal+yTotal+0.01),
            edge:Math.max(b.edgeLeft,b.edgeRight),
            edgeLeft:b.edgeLeft,edgeRight:b.edgeRight,
            still:b.still,reversals:b.reversals,
            laneCamping:Math.max(b.lanes[0],b.lanes[1],b.lanes[2])/laneTotal,
            preferredLane:preferredLane,
            bulletPressure:b.bulletPressure,
            speed:b.speed,accelX:b.accelX,accelY:b.accelY,
            hotX:hotX,hotY:hotY,hotCell:hotCell,
            hotStrength:Math.min(1,hotValue/2.2),
            shieldBias:shieldTotal>0.01?dominantShieldValue/shieldTotal:0.25,
            dominantShield:dominantShield,weakShield:weakShield
        };
    }

    function ls2PredictAdaptiveTarget(leadFrames) {
        var p=livingStonePlayer||{x:200,y:400},brain=ls2AdaptiveBrain||{};
        var read=ls2GetAdaptiveRead();
        var lead=ls2Clamp(Number(leadFrames)||8,2,16);
        if(read.reversals>0.45) lead=Math.min(lead,6);
        var x=Number(p.x)+ls2PlayerVx*lead+(Number(brain.accelX)||0)*lead*lead*0.13;
        var y=Number(p.y)+ls2PlayerVy*lead+(Number(brain.accelY)||0)*lead*lead*0.11;
        var memoryWeight=read.hotStrength*0.24;
        x=x*(1-memoryWeight)+read.hotX*memoryWeight;
        y=y*(1-memoryWeight)+read.hotY*memoryWeight;
        return {x:ls2Clamp(x,38,362),y:ls2Clamp(y,255,460),lead:lead};
    }

    function ls2ObserveShieldHabit() {
        if(!ls2AdaptiveBrain) ls2ResetAdaptiveBrain();
        var dir=((Number(window.__mbLS2ShieldDir)||0)%4+4)%4;
        for(var i=0;i<4;i++) ls2AdaptiveBrain.shieldDirs[i]*=0.997;
        ls2AdaptiveBrain.shieldDirs[dir]=Math.min(8,ls2AdaptiveBrain.shieldDirs[dir]+0.025);
    }

    function ls2ChooseAdaptiveGreenPattern() {
        var read=ls2GetAdaptiveRead(),dirs=[
            [3],[3,1],[0],[3,1,0],[3,1],[2],[1,0,3,2],[1,3],[0],[0,1,2,3],[0,2],[3,1]
        ];
        var scores=[];
        for(var pattern=0;pattern<12;pattern++){
            var score=0.9,coverage=0;
            for(var di=0;di<dirs[pattern].length;di++){
                var dir=dirs[pattern][di],share=read.shieldBias;
                if(ls2AdaptiveBrain && ls2AdaptiveBrain.shieldDirs){
                    var total=ls2AdaptiveBrain.shieldDirs.reduce(function(a,v){return a+(Number(v)||0);},0)+0.001;
                    share=(Number(ls2AdaptiveBrain.shieldDirs[dir])||0)/total;
                }
                coverage+=1-share;
            }
            score+=coverage/dirs[pattern].length*1.9;
            if(read.hotY>390 && (pattern===5||pattern===10||pattern===11)) score+=0.85;
            if(read.hotY<315 && (pattern===0||pattern===2||pattern===8)) score+=0.7;
            if(read.edge>0.3 && (pattern===7||pattern===9||pattern===11)) score+=0.7;
            if(read.reversals>0.25 && (pattern===6||pattern===9||pattern===10)) score+=0.65;
            if(read.laneCamping>0.62 && (pattern===5||pattern===7||pattern===11)) score+=0.55;
            var recent=ls2GreenPatternHistory.lastIndexOf(pattern);
            if(recent===ls2GreenPatternHistory.length-1) score*=0.18;
            else if(recent===ls2GreenPatternHistory.length-2) score*=0.42;
            else if(recent===ls2GreenPatternHistory.length-3) score*=0.72;
            scores.push(Math.max(0.08,score));
        }
        var totalScore=scores.reduce(function(sum,v){return sum+v;},0);
        var roll=Math.random()*totalScore,chosen=0;
        for(var i=0;i<scores.length;i++){roll-=scores[i];if(roll<=0){chosen=i;break;}}
        ls2GreenPatternHistory.push(chosen);
        if(ls2GreenPatternHistory.length>5) ls2GreenPatternHistory.shift();
        return chosen;
    }
    // Разрушаемые каменные плиты Прайма. Обычный Живой Камень их не использует.
    var ls2StoneShield = null;
    var ls2StoneShieldCooldown = 360;

    function ls2Clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
    function ls2UpdateDodgeStamina() {
        if (ls2StaminaEmptyWarnCooldown > 0) ls2StaminaEmptyWarnCooldown--;
        if (ls2DodgeStaminaRegenDelay > 0) {
            ls2DodgeStaminaRegenDelay--;
            return;
        }
        if (ls2BossDash && ls2BossDash.type === "evasive") return;
        // 0.30 за кадр: стамина восстанавливается быстрее, но требует паузы между уклонениями.
        ls2DodgeStamina = Math.min(ls2DodgeStaminaMax, ls2DodgeStamina + 0.30);
    }
    function ls2UpdateStoneShield() {
        if (!ls2Live() || (window.__mbLS2GreenPhase || "normal") !== "normal") {
            if (ls2StoneShield) {
                ls2StoneShield = null;
                ls2StoneShieldCooldown = Math.max(ls2StoneShieldCooldown, 360);
            }
            return;
        }
        var shieldTarget=ls2PredictAdaptiveTarget(8);
        var shieldAngle=Math.atan2(
            shieldTarget.y-livingStoneBoss.y,
            shieldTarget.x-livingStoneBoss.x
        );
        if (ls2StoneShield) {
            ls2StoneShield.life--;
            var angleDelta=Math.atan2(Math.sin(shieldAngle-ls2StoneShield.angle),Math.cos(shieldAngle-ls2StoneShield.angle));
            ls2StoneShield.angle+=ls2Clamp(angleDelta,-0.085,0.085);
            if (ls2StoneShield.life <= 0) {
                ls2StoneShield = null;
                ls2StoneShieldCooldown = 520 + Math.floor(Math.random() * 220);
            }
            return;
        }
        if (ls2StoneShieldCooldown > 0) {
            ls2StoneShieldCooldown--;
            return;
        }
        var shieldHp = 560;
        ls2StoneShield = {
            life: 210,
            maxLife: 210,
            angle: shieldAngle,
            plates: [
                { offset: -0.56, hp: shieldHp, maxHp: shieldHp },
                { offset: 0, hp: shieldHp, maxHp: shieldHp },
                { offset: 0.56, hp: shieldHp, maxHp: shieldHp }
            ]
        };
        if (typeof spawnLivingStoneText === "function") {
            spawnLivingStoneText(livingStoneBoss.x, livingStoneBoss.y - 58,
                "КАМЕННЫЙ ЩИТ", "#c9b18f", 58);
        }
    }
    function ls2AbsorbStoneShieldBullet(b) {
        if (!ls2Live() || !b) return false;
        var activePhase = window.__mbLS2GreenPhase || "normal";
        if (activePhase === "escape") {
            var escapeStage = ls2EscapeStage || window.__mbLS2EscapeStage || "stoneBarrier";
            var boss = typeof livingStoneBoss !== "undefined" ? livingStoneBoss : null;
            if (escapeStage === "stoneBarrier" || escapeStage === "blackHole" ||
                escapeStage === "prison" || escapeStage === "dialogue" || escapeStage === "flee") {
                if (!boss) return true;
                var bossDistance = Math.hypot(Number(b.x)-boss.x,Number(b.y)-boss.y);
                if (bossDistance <= 127) {
                    ls2EscapeShotFlash = 12;
                    var impactDx = Number(b.x)-boss.x, impactDy = Number(b.y)-boss.y;
                    var impactLength = Math.hypot(impactDx,impactDy) || 1;
                    ls2EscapeShotPoint = {
                        x: boss.x + impactDx/impactLength*96,
                        y: boss.y + impactDy/impactLength*76
                    };
                    if (typeof spawnLivingStoneParticles === "function")
                        spawnLivingStoneParticles(ls2EscapeShotPoint.x,ls2EscapeShotPoint.y,5,"#e8d7b8",2.5);
                    var nowShot = typeof performance !== "undefined" ? performance.now() : Date.now();
                    if (nowShot-ls2EscapeLastShotSound>220 && typeof playArenaSound === "function") {
                        ls2EscapeLastShotSound=nowShot;
                        playArenaSound(210,"triangle",.045,.025);
                    }
                    return true;
                }
                return false;
            }
            if (escapeStage === "breakBarrier") {
                var prisonCenter = ls2EscapePrisonCenter;
                var pdx = Number(b.x)-prisonCenter.x, pdy = Number(b.y)-prisonCenter.y;
                var distance = Math.hypot(pdx,pdy);
                var radius = 52;
                if (Math.abs(distance-radius) <= 23) {
                    ls2EscapePrisonHp = Math.max(0,ls2EscapePrisonHp-1);
                    window.__mbLS2EscapePrisonHp = ls2EscapePrisonHp;
                    ls2EscapeShotFlash = 12;
                    ls2EscapeShotPoint = {x:Number(b.x),y:Number(b.y)};
                    if (typeof spawnLivingStoneParticles === "function")
                        spawnLivingStoneParticles(b.x,b.y,8,ls2EscapePrisonHp%2?"#d3c2a1":"#ff8a72",3.1);
                    if (typeof playArenaSound === "function") playArenaSound(125+ls2EscapePrisonHp*9,"square",.065,.045);
                    if (ls2EscapePrisonHp<=0) ls2StartEscapeRun();
                    return true;
                }
                // Do not let stray shots pass the cage and damage the escaped boss.
                if (distance > radius+24) return true;
                return false;
            }
            if (escapeStage === "runForward") return true;
            return false;
        }
        if (activePhase !== "normal" || !ls2StoneShield || !ls2StoneShield.plates.length) return false;
        var shield = ls2StoneShield;
        var bulletRadius = Math.max(3, Number(b.size) || 4);
        for (var i = shield.plates.length - 1; i >= 0; i--) {
            var plate = shield.plates[i];
            var angle = shield.angle + plate.offset;
            var plateX = livingStoneBoss.x + Math.cos(angle) * 51;
            var plateY = livingStoneBoss.y + Math.sin(angle) * 51;
            var dx = b.x - plateX, dy = b.y - plateY;
            if (dx * dx + dy * dy > (17 + bulletRadius) * (17 + bulletRadius)) continue;
            var bulletDamage = Math.max(1, Number(b.damage) || 120);
            plate.hp -= Math.max(55, Math.min(240, Math.floor(bulletDamage * 0.55)));
            if (typeof spawnLivingStoneParticles === "function") {
                spawnLivingStoneParticles(plateX, plateY, 5, "#c2aa86", 2.8);
            }
            if (plate.hp <= 0) {
                shield.plates.splice(i, 1);
                if (typeof spawnLivingStoneParticles === "function") {
                    spawnLivingStoneParticles(plateX, plateY, 9, "#a58a68", 3.5);
                }
                if (shield.plates.length > 0 && typeof spawnLivingStoneText === "function") {
                    spawnLivingStoneText(plateX, plateY - 18, "ПЛИТА РАЗРУШЕНА", "#c9b18f", 42);
                }
            }
            if (shield.plates.length === 0) {
                ls2StoneShield = null;
                ls2StoneShieldCooldown = 560 + Math.floor(Math.random() * 220);
                if (typeof spawnLivingStoneText === "function") {
                    spawnLivingStoneText(livingStoneBoss.x, livingStoneBoss.y - 62,
                        "ЩИТ РАЗБИТ", "#ffcf98", 68);
                }
                if (typeof spawnLivingStoneParticles === "function") {
                    spawnLivingStoneParticles(livingStoneBoss.x, livingStoneBoss.y, 16, "#b99a72", 4);
                }
            }
            return true;
        }
        return false;
    }
    function ls2HasWaystarAid() {
        if (typeof window === "undefined") return false;
        var hasSlot = typeof slotData !== "undefined" && slotData;
        // The live decision is authoritative during this run. A stale slotData
        // snapshot must not erase a spare choice made moments earlier.
        if (window.waystarOwesDebt === true) return true;
        var hasExplicitMercy = hasSlot &&
            Object.prototype.hasOwnProperty.call(slotData, "waystarOwesDebt");
        var savedValue = hasSlot ? slotData.waystarOwesDebt : false;
        // A current save's explicit false still means the player chose to kill her.
        if (hasExplicitMercy) {
            return savedValue === true || savedValue === 1 || savedValue === "true";
        }
        // Legacy saves without an explicit decision are migrated by game.js.
        var legacyValue = hasSlot ? slotData.waystarDefeatedThisRun : false;
        return window.waystarDefeatedThisRun === true || legacyValue === true ||
            legacyValue === 1 || legacyValue === "true";
    }

    function ls2RemoveBossMusicRetry() {
        if (!ls2BossMusicRetryBound) return;
        window.removeEventListener("pointerdown", ls2RetryBossMusic, true);
        window.removeEventListener("keydown", ls2RetryBossMusic, true);
        window.removeEventListener("touchstart", ls2RetryBossMusic, true);
        ls2BossMusicRetryBound = false;
    }
    function ls2RetryBossMusic() {
        if (!ls2Active || !ls2BossMusic) return;
        try {
            var p = ls2BossMusic.play();
            if (p && typeof p.then === "function") {
                p.then(ls2RemoveBossMusicRetry).catch(function () {});
            } else {
                ls2RemoveBossMusicRetry();
            }
        } catch (e) {}
    }
    function ls2StopBossMusic() {
        ls2BossMusicFade = null;
        ls2RemoveBossMusicRetry();
        if (!ls2BossMusic) return;
        try {
            ls2BossMusic.pause();
            ls2BossMusic.currentTime = 0;
            ls2BossMusic.removeAttribute("src");
            ls2BossMusic.load();
        } catch (e) {}
        ls2BossMusic = null;
    }
    function ls2BeginBossMusicFadeOut(durationMs) {
        if (!ls2BossMusic) return;
        ls2RemoveBossMusicRetry();
        var currentVolume = Number(ls2BossMusic.volume);
        if (!Number.isFinite(currentVolume) || currentVolume < 0) currentVolume = 0.78;
        ls2BossMusicFade = {
            audio: ls2BossMusic,
            startVolume: currentVolume,
            startedAt: typeof performance !== "undefined" ? performance.now() : Date.now(),
            duration: Math.max(1, Number(durationMs) || 10000)
        };
    }
    function ls2UpdateBossMusicFade(step) {
        var fade = ls2BossMusicFade;
        if (!fade) return;
        if (!ls2BossMusic || fade.audio !== ls2BossMusic) {
            ls2BossMusicFade = null;
            return;
        }
        var now = typeof performance !== "undefined" ? performance.now() : Date.now();
        var elapsed = Math.max(0, now - fade.startedAt);
        var progress = ls2Clamp(elapsed / fade.duration, 0, 1);
        var eased = progress * progress * (3 - 2 * progress);
        try { ls2BossMusic.volume = Math.max(0, fade.startVolume * (1 - eased)); } catch (e) {}
        if (progress >= 1) ls2StopBossMusic();
    }
    function ls2StartBossMusic() {
        ls2StopBossMusic();
        // Эксклюзивный OST Прайма: общий плейлист не должен запускаться поверх него.
        window.__mbExclusiveBossMusicOwner = "living_stone_super";
        if (typeof stopAllMusic === "function") { try { stopAllMusic(); } catch (e) {} }
        if (typeof stopQTEMusic === "function") { try { stopQTEMusic(); } catch (e) {} }
        if (typeof window.MBStopLivingStoneChaseMusic === "function") {
            try { window.MBStopLivingStoneChaseMusic(); } catch (e) {}
        }
        if (typeof window.MBStopWaystarCompanion === "function") {
            try { window.MBStopWaystarCompanion(); } catch (e) {}
        }
        if (typeof Audio === "undefined") return;
        try {
            var trackPath = "СУПЕР-ЖИВОЙ-КАМЕНЬ-OST.mp4";
            var loadedTrack = typeof window.getLoadedMusic === "function"
                ? window.getLoadedMusic("superLivingStone") : null;
            var trackSource = loadedTrack && loadedTrack.url ? loadedTrack.url : trackPath;
            ls2BossMusic = new Audio(trackSource);
            ls2BossMusic.preload = "auto";
            ls2BossMusic.loop = true;
            ls2BossMusic.volume = 0.78;
            ls2BossMusic.playsInline = true;
            ls2BossMusic.onerror = function () {
                console.error("[LS2 MUSIC] Не удалось загрузить OST Супер Живого Камня:", trackPath);
            };
            var playPromise = ls2BossMusic.play();
            if (playPromise && typeof playPromise.catch === "function") {
                playPromise.catch(function () {
                    if (!ls2Active || !ls2BossMusic || ls2BossMusicRetryBound) return;
                    ls2BossMusicRetryBound = true;
                    window.addEventListener("pointerdown", ls2RetryBossMusic, true);
                    window.addEventListener("keydown", ls2RetryBossMusic, true);
                    window.addEventListener("touchstart", ls2RetryBossMusic, { capture: true, passive: true });
                });
            }
        } catch (e) {
            console.error("[LS2 MUSIC] Ошибка запуска OST Супер Живого Камня:", e);
            ls2BossMusic = null;
        }
    }


    function ls2RemoveRageMusicRetry() {
        if (!ls2RageMusicRetryBound) return;
        window.removeEventListener("pointerdown", ls2RetryRageMusic, true);
        window.removeEventListener("keydown", ls2RetryRageMusic, true);
        window.removeEventListener("touchstart", ls2RetryRageMusic, true);
        ls2RageMusicRetryBound = false;
    }
    function ls2QueueRageMusicRetry() {
        if (!ls2RageFinale || !ls2RageFinale.active || ls2RageMusicRetryBound) return;
        ls2RageMusicRetryBound = true;
        window.addEventListener("pointerdown", ls2RetryRageMusic, true);
        window.addEventListener("keydown", ls2RetryRageMusic, true);
        window.addEventListener("touchstart", ls2RetryRageMusic, { capture: true, passive: true });
    }
    function ls2RetryRageMusic() {
        if (!ls2RageFinale || !ls2RageFinale.active || !ls2RageMusic) {
            ls2RemoveRageMusicRetry();
            return;
        }
        try {
            var expectedTime = Math.max(0, Number(ls2RageFinale.elapsedFrames) || 0) / 60;
            if (expectedTime > 0.5) {
                try { ls2RageMusic.currentTime = expectedTime; } catch (seekError) {}
            }
            var promise = ls2RageMusic.play();
            if (promise && typeof promise.then === "function") {
                promise.then(function () {
                    ls2RageFinale.musicStarted = true;
                    ls2RemoveRageMusicRetry();
                }).catch(function () {});
            } else {
                ls2RageFinale.musicStarted = true;
                ls2RemoveRageMusicRetry();
            }
        } catch (e) {}
    }
    function ls2StopRageMusic() {
        ls2RemoveRageMusicRetry();
        if (ls2RageMusic) {
            try {
                ls2RageMusic.pause();
                ls2RageMusic.currentTime = 0;
                ls2RageMusic.removeAttribute("src");
                ls2RageMusic.load();
            } catch (e) {}
        }
        ls2RageMusic = null;
        if (window.__mbExclusiveBossMusicOwner === "living_stone_rage_finale") {
            window.__mbExclusiveBossMusicOwner = null;
        }
    }
    function ls2StartRageMusic(startMuted) {
        ls2StopRageMusic();
        if (typeof Audio === "undefined") {
            if (ls2RageFinale) ls2RageFinale.musicUnavailable = true;
            return;
        }
        var trackPath = "music/стендзи хер ай реалзайз.mp3";
        var loadedTrack = typeof window.getLoadedMusic === "function" ? window.getLoadedMusic("qte") : null;
        var candidates = [];
        if (loadedTrack && loadedTrack.url) candidates.push(loadedTrack.url);
        var preferredSource = trackPath;
        try {
            if (typeof window.MBGetAudioPlaybackSource === "function") {
                preferredSource = window.MBGetAudioPlaybackSource(trackPath) || trackPath;
            }
        } catch (e) {}
        if (candidates.indexOf(preferredSource) < 0) candidates.push(preferredSource);
        ["music/standing_here_i_realize.mp3", "music/standing_here.mp3", "music/qte.mp3"].forEach(function (source) {
            if (candidates.indexOf(source) < 0) candidates.push(source);
        });
        window.__mbExclusiveBossMusicOwner = "living_stone_rage_finale";
        if (typeof stopAllMusic === "function") { try { stopAllMusic(); } catch (e) {} }
        if (typeof stopQTEMusic === "function") { try { stopQTEMusic(); } catch (e) {} }

        function trySource(index) {
            if (!ls2RageFinale || !ls2RageFinale.active) return;
            if (index >= candidates.length) {
                ls2RageFinale.musicUnavailable = true;
                return;
            }
            var audio = null;
            try {
                audio = new Audio(candidates[index]);
                ls2RageMusic = audio;
                audio.preload = "auto";
                audio.loop = false;
                audio.volume = startMuted === true ? 0 : 0.84;
                audio.playsInline = true;
                audio.onerror = function () {
                    if (audio !== ls2RageMusic) return;
                    try { audio.pause(); audio.removeAttribute("src"); audio.load(); } catch (e) {}
                    ls2RageMusic = null;
                    trySource(index + 1);
                };
                if (typeof window.MBRegisterBackgroundMusic === "function") {
                    try { window.MBRegisterBackgroundMusic(audio); } catch (e) {}
                }
                var promise = audio.play();
                if (promise && typeof promise.then === "function") {
                    promise.then(function () {
                        if (audio === ls2RageMusic && ls2RageFinale) {
                            var elapsedTrackTime = Math.max(0, Number(ls2RageFinale.elapsedFrames) || 0) / 60;
                            if (elapsedTrackTime > 0.5) {
                                try { audio.currentTime = elapsedTrackTime; } catch (seekError) {}
                            }
                            ls2RageFinale.musicStarted = true;
                            ls2RemoveRageMusicRetry();
                        }
                    }).catch(function () {
                        if (audio === ls2RageMusic) ls2QueueRageMusicRetry();
                    });
                } else if (ls2RageFinale) {
                    ls2RageFinale.musicStarted = true;
                }
            } catch (e) {
                if (audio === ls2RageMusic) ls2RageMusic = null;
                trySource(index + 1);
            }
        }
        trySource(0);
    }

    function ls2SpawnRageTarget(rage, slot) {
        if (!rage || rage.clicks >= rage.clickTarget) return;
        var target = null;
        // Пока длинный диалог виден поверх QTE, не размещаем цели под его окном.
        var dialogueVisible = Array.isArray(rage.dialogueLines) &&
            rage.dialogueIndex < rage.dialogueLines.length;
        for (var attempt = 0; attempt < 72; attempt++) {
            var targetY = dialogueVisible
                ? (Math.random() < 0.5 ? 164 + Math.random() * 54 : 390 + Math.random() * 44)
                : 164 + Math.random() * 254;
            var candidate = {
                x: 43 + Math.random() * 314,
                y: targetY,
                radius: 19,
                pulse: Math.random() * Math.PI * 2,
                slot: Math.max(0, Math.min(2, Number(slot) || 0)),
                id: ++rage.targetSequence
            };
            var separated = true;
            for (var i = 0; i < rage.targets.length; i++) {
                if (Math.hypot(candidate.x - rage.targets[i].x, candidate.y - rage.targets[i].y) < 57) {
                    separated = false;
                    break;
                }
            }
            if (separated) { target = candidate; break; }
        }
        if (!target) {
            var fallbacks = dialogueVisible ? [
                { x: 66, y: 195 }, { x: 334, y: 195 }, { x: 200, y: 420 },
                { x: 76, y: 420 }, { x: 324, y: 420 }
            ] : [
                { x: 66, y: 195 }, { x: 334, y: 195 }, { x: 200, y: 398 },
                { x: 76, y: 395 }, { x: 324, y: 395 }, { x: 200, y: 260 }
            ];
            for (var fi = 0; fi < fallbacks.length; fi++) {
                var fallback = fallbacks[fi], free = true;
                for (var ti = 0; ti < rage.targets.length; ti++) {
                    if (Math.hypot(fallback.x - rage.targets[ti].x, fallback.y - rage.targets[ti].y) < 57) {
                        free = false; break;
                    }
                }
                if (free) {
                    target = {
                        x: fallback.x, y: fallback.y, radius: 19,
                        pulse: Math.random() * Math.PI * 2,
                        slot: Math.max(0, Math.min(2, Number(slot) || 0)),
                        id: ++rage.targetSequence
                    };
                    break;
                }
            }
        }
        if (target) rage.targets.push(target);
    }
    function ls2SeedRageTargets(rage) {
        rage.targets = [];
        rage.targetSequence = 0;
        for (var i = 0; i < 3; i++) ls2SpawnRageTarget(rage, i);
    }
    function ls2SpawnRageAbsorption(rage, x, y, size) {
        if (!rage) return;
        rage.absorptionEffects.push({
            x: Number(x) || 200,
            y: Number(y) || 108,
            radius: Number(size) || 18,
            life: 26,
            maxLife: 26,
            angle: Math.random() * Math.PI * 2
        });
        if (rage.absorptionEffects.length > 18) {
            rage.absorptionEffects.splice(0, rage.absorptionEffects.length - 18);
        }
        rage.bossAbsorbPulse = Math.min(1.8, (Number(rage.bossAbsorbPulse) || 0) + 0.34);
    }
    function ls2SpawnRageFxRing(rage, x, y, maxRadius, color, life, width) {
        if (!rage) return;
        rage.fxRings.push({
            x: Number(x) || 200, y: Number(y) || 108,
            radius: 4, maxRadius: Number(maxRadius) || 80,
            color: color || "#fff0d2", life: life || 24,
            maxLife: life || 24, width: width || 3
        });
        if (rage.fxRings.length > 18) rage.fxRings.splice(0, rage.fxRings.length - 18);
    }
    function ls2SpawnRageFxParticles(rage, x, y, count, colors, speedMin, speedMax, life, size, gravity) {
        if (!rage) return;
        var reduced = ls2ReduceEffects;
        var amount = reduced ? Math.min(5, Math.ceil(count * 0.32)) : count;
        for (var i = 0; i < amount; i++) {
            var angle = Math.random() * Math.PI * 2;
            var speed = speedMin + Math.random() * (speedMax - speedMin);
            rage.fxParticles.push({
                x: x, y: y, vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: life * (0.72 + Math.random() * 0.55),
                maxLife: life, color: colors[i % colors.length],
                size: size * (0.65 + Math.random() * 0.75),
                gravity: gravity || 0.08, drag: 0.975
            });
        }
        var cap = reduced ? 42 : 150;
        if (rage.fxParticles.length > cap) rage.fxParticles.splice(0, rage.fxParticles.length - cap);
    }
    function ls2UpdateRageFx(rage, step) {
        for (var i = rage.fxParticles.length - 1; i >= 0; i--) {
            var p = rage.fxParticles[i];
            p.life -= step;
            p.x += p.vx * step; p.y += p.vy * step;
            p.vx *= Math.pow(p.drag, step);
            p.vy = p.vy * Math.pow(p.drag, step) + p.gravity * step;
            if (p.life <= 0) rage.fxParticles.splice(i, 1);
        }
        for (var ri = rage.fxRings.length - 1; ri >= 0; ri--) {
            var ring = rage.fxRings[ri];
            ring.life -= step;
            ring.radius += (ring.maxRadius - ring.radius) * Math.min(1, 0.16 * step);
            if (ring.life <= 0) rage.fxRings.splice(ri, 1);
        }
        for (var si = rage.fxSlashes.length - 1; si >= 0; si--) {
            rage.fxSlashes[si].life -= step;
            if (rage.fxSlashes[si].life <= 0) rage.fxSlashes.splice(si, 1);
        }
        for (var di = rage.meteorDebris.length - 1; di >= 0; di--) {
            var d = rage.meteorDebris[di];
            d.life -= step; d.x += d.vx * step; d.y += d.vy * step;
            d.vy += 0.24 * step; d.vx *= Math.pow(0.992, step);
            d.rotation += d.spin * step;
            if (d.y > 530 || d.life <= 0) rage.meteorDebris.splice(di, 1);
        }
        if (!Array.isArray(rage.meteorTrailParticles)) rage.meteorTrailParticles = [];
        for (var mt = rage.meteorTrailParticles.length - 1; mt >= 0; mt--) {
            var trailParticle = rage.meteorTrailParticles[mt];
            trailParticle.life -= step;
            trailParticle.x += trailParticle.vx * step;
            trailParticle.y += trailParticle.vy * step;
            trailParticle.vx *= Math.pow(0.982, step);
            trailParticle.vy *= Math.pow(trailParticle.kind === "smoke" ? 0.986 : 0.96, step);
            trailParticle.size *= Math.pow(trailParticle.kind === "smoke" ? 1.006 : 0.992, step);
            if (trailParticle.life <= 0) rage.meteorTrailParticles.splice(mt, 1);
        }
        if (rage.impactFlashFrames > 0) rage.impactFlashFrames = Math.max(0, rage.impactFlashFrames - step);
    }
    function ls2DrawRageFx(c, rage, reduced) {
        c.save();
        for (var i = 0; i < rage.fxRings.length; i++) {
            var ring = rage.fxRings[i];
            c.globalAlpha = Math.max(0, ring.life / ring.maxLife) * 0.9;
            c.strokeStyle = ring.color; c.lineWidth = ring.width * (0.45 + ring.life / ring.maxLife);
            c.beginPath(); c.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2); c.stroke();
        }
        for (var si = 0; si < rage.fxSlashes.length; si++) {
            var slash = rage.fxSlashes[si], progress = 1 - slash.life / slash.maxLife;
            c.save(); c.translate(slash.x, slash.y); c.rotate(slash.angle);
            c.globalAlpha = Math.max(0, slash.life / slash.maxLife) * 0.95;
            c.shadowColor = "#fff1cf"; c.shadowBlur = reduced ? 0 : 12;
            c.strokeStyle = "#fff5dd"; c.lineWidth = 4 * (1 - progress * 0.55);
            c.beginPath(); c.moveTo(-slash.length * 0.5, 7); c.quadraticCurveTo(0, -13, slash.length * 0.5, -4); c.stroke();
            c.strokeStyle = "#ff744e"; c.lineWidth = 1.7;
            c.beginPath(); c.moveTo(-slash.length * 0.42, 11); c.quadraticCurveTo(0, -7, slash.length * 0.42, 1); c.stroke();
            c.restore();
        }
        for (var pi = 0; pi < rage.fxParticles.length; pi++) {
            var particle = rage.fxParticles[pi];
            c.globalAlpha = Math.max(0, particle.life / particle.maxLife);
            c.fillStyle = particle.color;
            c.shadowColor = particle.color; c.shadowBlur = reduced ? 0 : 7;
            c.beginPath(); c.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2); c.fill();
        }
        c.shadowBlur = 0; c.globalAlpha = 1;
        if (Array.isArray(rage.meteorTrailParticles)) {
            for (var mt = 0; mt < rage.meteorTrailParticles.length; mt++) {
                var trailParticle = rage.meteorTrailParticles[mt];
                var trailLife = Math.max(0, trailParticle.life / trailParticle.maxLife);
                c.save();
                if (trailParticle.kind === "smoke") {
                    c.globalAlpha = trailLife * (reduced ? 0.22 : 0.42);
                    c.fillStyle = trailParticle.color;
                    c.beginPath();
                    c.ellipse(trailParticle.x, trailParticle.y,
                        trailParticle.size * 1.2, trailParticle.size * 0.82,
                        trailParticle.vx * 0.08, 0, Math.PI * 2);
                    c.fill();
                } else {
                    c.globalAlpha = trailLife * 0.94;
                    c.shadowColor = trailParticle.color;
                    c.shadowBlur = reduced ? 0 : 12;
                    c.fillStyle = trailParticle.color;
                    c.beginPath();
                    c.arc(trailParticle.x, trailParticle.y, trailParticle.size, 0, Math.PI * 2);
                    c.fill();
                    if (!reduced) {
                        c.strokeStyle = "rgba(255,226,173," + (trailLife * 0.7) + ")";
                        c.lineWidth = Math.max(0.7, trailParticle.size * 0.3);
                        c.beginPath();
                        c.moveTo(trailParticle.x, trailParticle.y);
                        c.lineTo(trailParticle.x - trailParticle.vx * 3,
                            trailParticle.y - trailParticle.vy * 3);
                        c.stroke();
                    }
                }
                c.restore();
            }
        }
        c.shadowBlur = 0; c.globalAlpha = 1;
        for (var di = 0; di < rage.meteorDebris.length; di++) {
            var debris = rage.meteorDebris[di];
            c.save(); c.translate(debris.x, debris.y); c.rotate(debris.rotation);
            c.globalAlpha = Math.max(0, debris.life / debris.maxLife);
            c.fillStyle = debris.color; c.strokeStyle = "#e6b995"; c.lineWidth = 1;
            c.beginPath(); c.moveTo(-debris.size, -debris.size * 0.35);
            c.lineTo(-debris.size * 0.25, -debris.size);
            c.lineTo(debris.size, -debris.size * 0.45);
            c.lineTo(debris.size * 0.65, debris.size * 0.8);
            c.lineTo(-debris.size * 0.65, debris.size * 0.62);
            c.closePath(); c.fill(); c.stroke(); c.restore();
        }
        if (rage.meteorImpacted && rage.impactFlashFrames > 0) {
            var flashAlpha = Math.min(0.42, rage.impactFlashFrames / 48);
            c.globalAlpha = flashAlpha;
            var flash = c.createRadialGradient(rage.meteorImpactX, 414, 8, rage.meteorImpactX, 414, 190);
            flash.addColorStop(0, "rgba(255,244,205,.72)");
            flash.addColorStop(0.35, "rgba(255,133,64,.28)");
            flash.addColorStop(1, "rgba(255,74,34,0)");
            c.fillStyle = flash; c.fillRect(0, 240, 400, 260);
        }
        var impactGroundAlpha = rage.meteorImpacted
            ? Math.max(0, 1 - (Number(rage.meteorImpactAgeFrames) || 0) /
                Math.max(1, Number(rage.meteorImpactFadeFrames) || 420)) : 0;
        if (impactGroundAlpha > 0.01 && rage.meteorCracks && rage.meteorCracks.length) {
            c.globalAlpha = 0.72 * impactGroundAlpha; c.strokeStyle = "#3c241d"; c.lineWidth = 3;
            for (var ci = 0; ci < rage.meteorCracks.length; ci++) {
                var crack = rage.meteorCracks[ci];
                c.beginPath(); c.moveTo(crack.x1, crack.y1); c.lineTo(crack.mx, crack.my); c.lineTo(crack.x2, crack.y2); c.stroke();
            }
            c.globalAlpha = 0.5 * impactGroundAlpha; c.strokeStyle = "#ff9a60"; c.lineWidth = 1;
            for (var cj = 0; cj < rage.meteorCracks.length; cj++) {
                var crackGlow = rage.meteorCracks[cj];
                c.beginPath(); c.moveTo(crackGlow.x1, crackGlow.y1 - 2); c.lineTo(crackGlow.mx, crackGlow.my - 2); c.lineTo(crackGlow.x2, crackGlow.y2 - 2); c.stroke();
            }
        }
        c.restore();
    }
    function ls2UpdateRageHeartCombo(rage, step) {
        if (!rage || !rage.qteStarted || typeof livingStonePlayer === "undefined") return;

        // Сердце один раз плавно подбегает к Прайму, затем остаётся рядом и бьёт без рывков назад.
        rage.heartComboFrame = Math.max(0, Number(rage.heartComboFrame) || 0) + step;
        var approachFrames = 30;
        var startX = Number.isFinite(Number(rage.heartComboStartX)) ? Number(rage.heartComboStartX) : 200;
        var startY = Number.isFinite(Number(rage.heartComboStartY)) ? Number(rage.heartComboStartY) : 397;
        var approachX = 200, approachY = 164;

        if (rage.heartComboFrame < approachFrames) {
            var runT = Math.max(0, Math.min(1, rage.heartComboFrame / approachFrames));
            var runEase = runT * runT * (3 - 2 * runT);
            livingStonePlayer.x = startX + (approachX - startX) * runEase;
            livingStonePlayer.y = startY + (approachY - startY) * runEase;
            rage.heartAttackPose = "approach";
            rage.heartComboCycle = -1;
            return;
        }

        // Быстрая серия из пяти ударов. Смещение между ударами интерполируется,
        // поэтому сердечко не телепортируется из стороны в сторону и не отступает после каждого цикла.
        var strikeOffsets = [-10, -4, 4, 10, 1];
        var strikeFrames = 9;
        var strikesPerCycle = strikeOffsets.length;
        var cycleLength = strikeFrames * strikesPerCycle;
        var attackElapsed = rage.heartComboFrame - approachFrames;
        var cycle = Math.floor(attackElapsed / cycleLength);
        var cycleFrame = attackElapsed % cycleLength;
        var beat = Math.min(strikesPerCycle - 1, Math.floor(cycleFrame / strikeFrames));
        var beatFrame = cycleFrame - beat * strikeFrames;
        var nextBeat = (beat + 1) % strikesPerCycle;
        var moveT = Math.max(0, Math.min(1, beatFrame / strikeFrames));
        var moveEase = moveT * moveT * (3 - 2 * moveT);
        var offset = strikeOffsets[beat] +
            (strikeOffsets[nextBeat] - strikeOffsets[beat]) * moveEase;
        var punchArc = Math.sin(moveT * Math.PI);

        livingStonePlayer.x = approachX + offset;
        livingStonePlayer.y = approachY - punchArc * 16;
        rage.heartAttackPose = "punch";
        rage.heartComboCycle = cycle;

        var beatKey = cycle * strikesPerCycle + beat;
        if (beatFrame >= 3 && rage.lastHeartBeatKey !== beatKey) {
            rage.lastHeartBeatKey = beatKey;
            rage.heartComboCount++;
            var impactX = 200 + offset * 0.58;
            var impactY = 125 + (beat % 2) * 6;
            var finisher = beat === strikesPerCycle - 1;
            ls2SpawnRageAbsorption(rage, impactX, impactY, finisher ? 38 : 27);
            ls2SpawnRageFxRing(rage, impactX, impactY,
                finisher ? 108 : 66 + beat * 5,
                finisher ? "#fff4cf" : (beat % 2 ? "#fff0ca" : "#ff7650"),
                finisher ? 30 : 21, finisher ? 5.2 : 3.8);
            ls2SpawnRageFxParticles(rage, impactX, impactY,
                finisher ? 38 : 26,
                ["#fff8df", "#ffc18d", "#ff704f", "#d8b9a0", "#fff0c9"],
                2.1, finisher ? 9.2 : 7.2, finisher ? 28 : 23,
                finisher ? 3.2 : 2.8, 0.035);

            rage.fxSlashes.push({
                x: impactX, y: impactY,
                angle: -0.9 + beat * 0.36 + (Math.random() - 0.5) * 0.28,
                length: finisher ? 98 : 62 + beat * 4,
                life: finisher ? 17 : 13, maxLife: finisher ? 17 : 13
            });
            if (finisher) {
                rage.fxSlashes.push({
                    x: impactX + 5, y: impactY + 3,
                    angle: 0.72 + (Math.random() - 0.5) * 0.2,
                    length: 76, life: 15, maxLife: 15
                });
            }
            if (rage.fxSlashes.length > 16) rage.fxSlashes.splice(0, rage.fxSlashes.length - 16);

            rage.bossHitTimer = finisher ? 13 : 10;
            rage.bossHitOffsetX = (beat % 2 ? 1 : -1) * (finisher ? 17 : 10 + beat);
            rage.bossHitOffsetY = finisher ? 12 : 5 + (beat % 3) * 2;
            rage.bossHitAngle = (beat % 2 ? 1 : -1) * (finisher ? 0.24 : 0.12);

            if (typeof qtePunches !== "undefined") {
                qtePunches.push({
                    x: impactX + (Math.random() - 0.5) * 12,
                    y: impactY - 4,
                    life: finisher ? 22 : 18, maxLife: finisher ? 22 : 18,
                    size: finisher ? 56 : 34 + beat * 5,
                    angle: Math.random() * Math.PI * 2
                });
                if (finisher) {
                    qtePunches.push({
                        x: impactX + (Math.random() - 0.5) * 18,
                        y: impactY + 5,
                        life: 16, maxLife: 16, size: 42,
                        angle: Math.random() * Math.PI * 2
                    });
                }
                if (qtePunches.length > 36) qtePunches.splice(0, qtePunches.length - 36);
            }
            if (typeof livingStoneBossFlash !== "undefined") {
                livingStoneBossFlash = Math.max(livingStoneBossFlash, finisher ? 11 : 7);
            }
            if (typeof livingStoneShake !== "undefined") {
                livingStoneShake = Math.max(livingStoneShake, finisher ? 8 : 5);
            }
            if (typeof playArenaSound === "function") {
                playArenaSound(finisher ? 245 : 112 + beat * 29, "triangle",
                    finisher ? 0.12 : 0.085, finisher ? 0.095 : 0.07);
            }
        }
    }
    function ls2RemoveRagePointer() {
        if (ls2RagePointerHandler && ls2Canvas) {
            ls2Canvas.removeEventListener("pointerdown", ls2RagePointerHandler);
        }
        ls2RagePointerHandler = null;
    }
    function ls2FinishRageQte(success) {
        var rage = ls2RageFinale;
        if (!rage || rage.finished) return;
        rage.finished = true;
        rage.active = false;
        rage.phase = success ? "won" : "failed";
        window.__mbLS2RageFinaleActive = false;
        window.__mbLS2RageDialogueActive = false;
        window.__mbLS2RageDialogueText = "";
        window.__mbLS2RageDialogueSpeaker = "";
        window.__mbLS2RagePhase = success ? "won" : "failed";
        ls2RemoveRagePointer();
        if (success) {
            // Adaimura's Decorator belongs to the post-QTE victory sequence.
            // Start it only after the 100-hit QTE has been completed.
            ls2StartBackstoryMusic(10000);
            ls2StopRageMusic();
            if (typeof window.MBLivingStoneSuperNativeVictory === "function") {
                window.MBLivingStoneSuperNativeVictory();
            }
        } else if (typeof window.MBLivingStoneSuperNativeDefeat === "function") {
            window.MBLivingStoneSuperNativeDefeat();
        }
    }
    function ls2HandleRagePointer(ev) {
        var rage = ls2RageFinale;
        if (!rage || !rage.active || rage.phase !== "qte" || !ev || !ls2Canvas ||
            typeof ls2Canvas.getBoundingClientRect !== "function") return false;
        var rect = ls2Canvas.getBoundingClientRect();
        if (!(rect.width > 0 && rect.height > 0)) return false;
        var x = (ev.clientX - rect.left) * 400 / rect.width;
        var y = (ev.clientY - rect.top) * 500 / rect.height;
        var targetIndex = -1, targetDistance = Infinity;
        for (var targetCheck = 0; targetCheck < rage.targets.length; targetCheck++) {
            var candidateTarget = rage.targets[targetCheck];
            var candidateDistance = Math.hypot(x - candidateTarget.x, y - candidateTarget.y);
            if (candidateDistance <= candidateTarget.radius + 9 && candidateDistance < targetDistance) {
                targetIndex = targetCheck;
                targetDistance = candidateDistance;
            }
        }
        if (targetIndex < 0) return false;
        var target = rage.targets.splice(targetIndex, 1)[0];
        if (ev.cancelable) ev.preventDefault();
        if (typeof ev.stopPropagation === "function") ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
        rage.clicks++;
        // Reuse the game's established punch streaks, impact stars and boss shake,
        // without switching the entire encounter into the ordinary 100-click QTE.
        if (typeof qteBossShake !== "undefined") qteBossShake = Math.max(qteBossShake, 6);
        if (typeof livingStoneShake !== "undefined") livingStoneShake = Math.max(livingStoneShake, 6);
        if (typeof qtePunches !== "undefined") {
            qtePunches.push({
                x: livingStoneBoss.x + (Math.random() - 0.5) * 80,
                y: livingStoneBoss.y + (Math.random() - 0.5) * 80,
                life: 12, maxLife: 12,
                size: 20 + Math.random() * 25,
                angle: Math.random() * Math.PI * 2
            });
            if (qtePunches.length > 32) qtePunches.splice(0, qtePunches.length - 32);
        }
        if (typeof livingStoneBossFlash !== "undefined") livingStoneBossFlash = Math.max(livingStoneBossFlash, 2);
        ls2SpawnRageAbsorption(rage,
            livingStoneBoss.x + (Math.random() - 0.5) * 48,
            livingStoneBoss.y + 12 + (Math.random() - 0.5) * 30,
            16 + Math.random() * 10);
        rage.hitEffects.push({
            x: target.x, y: target.y, life: 18, maxLife: 18,
            angle: Math.random() * Math.PI * 2
        });
        ls2SpawnRageFxRing(rage, target.x, target.y, 52, "#fff0d2", 20, 3);
        ls2SpawnRageFxParticles(rage, target.x, target.y, 12,
            ["#fff0d2", "#ffb58d", "#ff684b"], 1.4, 5.2, 18, 2.2, 0.02);
        if (rage.hitEffects.length > 24) rage.hitEffects.splice(0, rage.hitEffects.length - 24);
        if (typeof spawnLivingStoneParticles === "function") {
            spawnLivingStoneParticles(target.x, target.y, ls2ReduceEffects ? 3 : 7, "#ffbd91", 3);
        }
        if (typeof playArenaSound === "function") playArenaSound(260 + Math.random() * 220, "square", 0.045, 0.055);
        var qteBarks = [
            { at: 1, text: "ХА! Я ВПИТЫВАЮ КАЖДЫЙ ТВОЙ УДАР!" },
            { at: 10, text: "СИЛЬНЕЕ! ЭТИ УДАРЫ ДЕЛАЮТ МЕНЯ ТОЛЬКО ТВЁРЖЕ!" },
            { at: 25, text: "МОЯ ОБОЛОЧКА ПОГЛОЩАЕТ ВСЮ ТВОЮ СИЛУ!" },
            { at: 40, text: "ТЫ ДАЖЕ НЕ МОЖЕШЬ ОСТАВИТЬ НА МНЕ ЦАРАПИНУ!" },
            { at: 55, text: "ПОЧЕМУ ТЫ НЕ ОСТАНАВЛИВАЕШЬСЯ?!" },
            { at: 70, text: "НЕТ... СТОЛЬКО УДАРОВ Я НЕ ДОЛЖЕН ВПИТЫВАТЬ!" },
            { at: 85, text: "МОЯ ОБОЛОЧКА... ОНА НАЧИНАЕТ ТРЕЩАТЬ!" },
            { at: 99, text: "НЕ МОЖЕТ БЫТЬ! ЕЩЁ ОДИН?!" }
        ];
        for (var barkIndex = 0; barkIndex < qteBarks.length; barkIndex++) {
            if (rage.clicks === qteBarks[barkIndex].at) {
                rage.qteDialogue = qteBarks[barkIndex].text;
                rage.qteDialogueTimer = 132;
                break;
            }
        }
        if (rage.clicks >= rage.clickTarget) {
            ls2FinishRageQte(true);
        } else {
            ls2SpawnRageTarget(rage, target.slot);
        }
        return true;
    }
    function ls2StartRageQte(rage) {
        if (!rage || rage.qteStarted) return;
        rage.qteStarted = true;
        rage.phase = "qte";
        rage.qteFramesLeft = 29 * 60;
        rage.clicks = 0;
        rage.clickTarget = 100;
        rage.targets = [];
        rage.targetSequence = 0;
        rage.hitEffects = [];
        rage.absorptionEffects = [];
        rage.heartComboFrame = 0;
        rage.heartComboCycle = -1;
        rage.lastHeartBeatKey = -1;
        rage.heartComboCount = 0;
        rage.heartAttackPose = "approach";
        rage.playerReactionPending = false;
        rage.playerReactionActive = false;
        rage.bossAbsorbPulse = 0;
        rage.qteDialogue = "СЕРДЦЕ! ТВОИ УДАРЫ НЕ МОГУТ МЕНЯ СЛОМАТЬ!";
        rage.qteDialogueTimer = 170;
        if (typeof livingStonePlayer !== "undefined") {
            livingStonePlayer.x = 200;
            livingStonePlayer.y = 397;
            rage.heartComboStartX = livingStonePlayer.x;
            rage.heartComboStartY = livingStonePlayer.y;
        }
        if (typeof qtePunches !== "undefined") qtePunches.length = 0;
        if (typeof qteBullets !== "undefined") qteBullets.length = 0;
        ls2SeedRageTargets(rage);
        if (ls2Canvas) {
            ls2RagePointerHandler = function (ev) { ls2HandleRagePointer(ev); };
            ls2Canvas.addEventListener("pointerdown", ls2RagePointerHandler, { passive: false });
        }
        if (typeof spawnLivingStoneText === "function") {
            spawnLivingStoneText(200, 325, "400 УДАРОВ! НЕ ДАЙ ЕМУ ВСТАТЬ!", "#ffb28f", 115);
        }
        if (typeof playArenaSound === "function") playArenaSound(72, "sawtooth", 0.3, 0.14);
    }
    function ls2BeginRageFinale() {
        if (!ls2Active || !ls2NativeMode || ls2RageFinale || window.__mbLS2AfterChase !== true) return false;
        var rageWaystarState = null;
        try {
            if (typeof window.MBWaystarAllyState === "function") rageWaystarState = window.MBWaystarAllyState();
        } catch (waystarStateError) {}
        // Rescue is latched by the chase; participation and survival are latched
        // by the companion controller so stopping its normal renderer cannot erase them.
        var rageWaystarRescued = window.__mbLS2ChaseStarAid === true ||
            (typeof window.MBHasWaystarCompanion === "function" && window.MBHasWaystarCompanion() === true) ||
            (typeof window.MBHasLivingStoneWaystarAid === "function" && window.MBHasLivingStoneWaystarAid() === true) ||
            ls2HasWaystarAid();
        var rageWaystarParticipated = window.__mbLS2WaystarJoinedPrime === true ||
            (!!rageWaystarState && rageWaystarState.participating === true);
        var rageWaystarAlive = rageWaystarParticipated &&
            window.__mbLS2WaystarSurvivedPrime === true &&
            (!rageWaystarState ||
                (rageWaystarState.alive === true && Number(rageWaystarState.hp) > 0));
        var rageWaystarAvailable = !!rageWaystarRescued && !!rageWaystarAlive;
        // Enter from just outside the right edge so the appearance is an actual
        // animated arrival, not a tiny idle sprite hidden beside the player.
        var rageWaystarStartX = 430;
        var rageWaystarStartY = 250;
        ls2RageFinale = {
            active: true,
            phase: "dialogue",
            elapsedFrames: 0,
            songElapsedMs: 0,
            fallbackSongElapsedMs: 0,
            musicStarted: false,
            musicUnavailable: false,
            dialogueIndex: 0,
            dialogueFrames: 0,
            dialogueLines: [
                "ЧТО?! НЕТ... ЭТОГО НЕ МОЖЕТ БЫТЬ! ТЫ ДЕЙСТВИТЕЛЬНО ДОБРАЛСЯ ДО МОЕГО ПОСЛЕДНЕГО РУБЕЖА!",
                "Я ЖИВОЙ КАМЕНЬ! Я СУЩЕСТВУЮ МИЛЛИАРДЫ ЛЕТ, ПЕРЕЖИЛ СМЕНУ ЭПОХ И ЦЕЛЫХ МИРОВ. ТАКОЙ, КАК ТЫ, НЕ МОЖЕТ МЕНЯ ПОБЕДИТЬ!",
                "Я ВПИТЫВАЛ КАЖДЫЙ ТВОЙ УДАР И ПРЕВРАЩАЛ ЕГО В СОБСТВЕННУЮ СИЛУ. МОЯ ОБОЛОЧКА ДОЛЖНА БЫТЬ НЕПРОБИВАЕМОЙ!",
                "НО ПОЧЕМУ ЖЕ... ПОЧЕМУ МОЯ ЗАЩИТА ТРЕЩИТ?! МОЯ НОВАЯ ТАКТИКА ДОЛЖНА БЫЛА СРАБОТАТЬ! Я ВСЁ РАССЧИТАЛ!",
                "НЕ СМЕЙ СМОТРЕТЬ НА МЕНЯ СВЫСОКА! Я НЕ ПРОИГРЫВАЛ ТЕБЕ, Я ПРОСТО ЕЩЁ НЕ ПОКАЗАЛ ВСЮ СВОЮ СИЛУ!",
                "ХВАТИТ! Я БОЛЬШЕ НЕ БУДУ СДЕРЖИВАТЬСЯ. ЕСЛИ МОЯ ОБОЛОЧКА НЕ МОЖЕТ ТЕБЯ ОСТАНОВИТЬ, Я СОБЕРУ ВСЮ СИЛУ В ОДИН УДАР!",
                "СЛЫШИШЬ ЭТОТ ГУЛ? ЭТО НЕ ЗЕМЛЯ ДРОЖИТ ОТ СТРАХА. ЭТО Я... Я СЕЙЧАС РАЗНЕСУ ВСЁ ВОКРУГ!",
                "ДАВАЙ ЖЕ! НАПАДАЙ! ПОСМОТРИМ, СКОЛЬКО ЕЩЁ ТВОЁ СЕРДЦЕ ПРОДЕРЖИТСЯ ПРОТИВ МЕНЯ!",
                ...(rageWaystarAvailable ? [
                    "ХА, ЧЁРТ... ВСЁ-ТАКИ ЭТО СЛУЧИЛОСЬ?",
                    "ПУТЕВОДНАЯ ЗВЕЗДА, СТОЙ!",
                    "НЕ ГРУСТИ. МОЖЕТ, У ТЕБЯ ОТОБРАЛИ ОРУЖИЕ, СПОСОБНОСТЬ ТВОЕЙ ГЛАВНОЙ КАРТОЧКИ И НАДЕЖДУ, НО ТВОЁ ПЛАМЕННОЕ ЖЕЛАНИЕ ДОСТИЧЬ СВОЕЙ ЦЕЛИ — НЕТ.",
                    "ДАВАЙ, ЧЕГО ЖЕ ТЫ ЖДЁШЬ!!???"
                ] : [])
            ],
            dialogueSpeakers: [
                "СУПЕР ЖИВОЙ КАМЕНЬ ПРАЙМ", "СУПЕР ЖИВОЙ КАМЕНЬ ПРАЙМ",
                "СУПЕР ЖИВОЙ КАМЕНЬ ПРАЙМ", "СУПЕР ЖИВОЙ КАМЕНЬ ПРАЙМ",
                "СУПЕР ЖИВОЙ КАМЕНЬ ПРАЙМ", "СУПЕР ЖИВОЙ КАМЕНЬ ПРАЙМ",
                "СУПЕР ЖИВОЙ КАМЕНЬ ПРАЙМ", "СУПЕР ЖИВОЙ КАМЕНЬ ПРАЙМ",
                ...(rageWaystarAvailable ? [
                    "СУПЕР ЖИВОЙ КАМЕНЬ ПРАЙМ", "ГЕРОЙ",
                    "ПУТЕВОДНАЯ ЗВЕЗДА", "ПУТЕВОДНАЯ ЗВЕЗДА"
                ] : [])
            ],
            dialogueDurations: [
                341, 390, 390, 390, 342, 390, 341, 341,
                ...(rageWaystarAvailable ? [145, 110, 300, 110] : [])
            ],
            baseDialogueTotalFrames: 2925,
            dialogueTotalFrames: rageWaystarAvailable ? 3590 : 2925,
            rageStarted: false,
            meteor: null,
            meteorImpacted: false,
            meteorAbsorbing: false,
            meteorAbsorbed: false,
            meteorAbsorbFrame: 0,
            meteorImpactAgeFrames: 0,
            meteorImpactX: 200,
            meteorImpactFadeFrames: 420,
            meteorDustFrames: 0,
            meteorDustParticles: [],
            waystarSaved: rageWaystarAvailable,
            waystarVisible: rageWaystarAvailable,
            waystarPhase: rageWaystarAvailable ? "entrance" : "absent",
            waystarX: rageWaystarStartX,
            waystarY: rageWaystarStartY,
            waystarStartX: rageWaystarStartX,
            waystarStartY: rageWaystarStartY,
            waystarEntryX: rageWaystarStartX,
            waystarEntryY: rageWaystarStartY,
            waystarEntranceFrame: 0,
            waystarEntranceDuration: 72,
            waystarAlpha: rageWaystarAvailable ? 1 : 0,
            waystarInterceptFrame: 0,
            waystarVanishFrame: 0,
            waystarHoldFrame: 0,
            waystarHoldStartY: 0,
            waystarCrackLevel: 0,
            waystarCrackStage: 0,
            waystarBreakFrame: 0,
            waystarBreakDuration: 54,
            waystarBreakStarted: false,
            waystarBreakFinished: false,
            waystarFragments: [],
            meteorHeld: false,
            meteorHoldFrame: 0,
            meteorHoldStartY: 0,
            meteorReleaseFrame: 0,
            meteorReleaseStartY: 0,
            meteorReleased: false,
            meteorReleaseImpactDone: false,
            lastHoldFxFrame: -1,
            lastAbsorbBurst: -1,
            playerReactionPending: false,
            playerReactionDelay: 0,
            playerReactionActive: false,
            playerReactionFrames: 0,
            playerReactionDuration: 300,
            playerReactionText: "",
            playerReactionX: 200,
            playerReactionY: 397,
            knockbackX: 0,
            knockbackY: 0,
            qteStarted: false,
            qteFramesLeft: 0,
            clicks: 0,
            clickTarget: 100,
            targets: [],
            targetSequence: 0,
            hitEffects: [],
            absorptionEffects: [],
            heartComboFrame: 0,
            heartComboCycle: -1,
            lastHeartBeatKey: -1,
            heartComboCount: 0,
            heartAttackPose: "approach",
            bossAbsorbPulse: 0,
            qteDialogue: "",
            qteDialogueTimer: 0,
            fxParticles: [],
            fxRings: [],
            fxSlashes: [],
            meteorDebris: [],
            meteorTrailParticles: [],
            meteorFragments: [],
            meteorCracks: [],
            impactFlashFrames: 0,
            bossHitTimer: 0,
            bossHitOffsetX: 0,
            bossHitOffsetY: 0,
            bossHitAngle: 0,
            previousCracks: typeof finalCracksLevel !== "undefined" ? finalCracksLevel : 0,
            finished: false
        };
        window.__mbLS2RageFinaleActive = true;
        window.__mbLS2RageDialogueActive = true;
        window.__mbLS2RageDialogueText = ls2RageFinale.dialogueLines[0] || "";
        window.__mbLS2RageDialogueSpeaker = ls2RageFinale.dialogueSpeakers[0] || "СУПЕР ЖИВОЙ КАМЕНЬ ПРАЙМ";
        window.__mbLS2RageDialogueIndex = 0;
        window.__mbLS2RageElapsedFrames = 0;
        window.__mbLS2RagePhase = "dialogue";
        window.__mbLS2RageWaystarRescued = !!rageWaystarRescued;
        window.__mbLS2RageWaystarJoined = !!rageWaystarParticipated;
        window.__mbLS2RageWaystarAlive = !!rageWaystarAlive;
        window.__mbLS2RageWaystarParticipated = !!rageWaystarParticipated;
        window.__mbLS2RageWaystarAvailable = !!rageWaystarAvailable;
        window.__mbLS2RageWaystarHp = rageWaystarState ? Number(rageWaystarState.hp) || 0 : 0;
        window.__mbLS2RageWaystarReason = !rageWaystarRescued ? "not-rescued" :
            !rageWaystarParticipated ? "not-in-fight" :
            !rageWaystarAlive ? "defeated" : "ready";
        window.livingStoneSuperActive = true;
        if (typeof livingStoneActive !== "undefined") livingStoneActive = true;
        ls2StarAssistActive = false;
        ls2StarAssistFlash = 0;
        ls2StarAssistCooldown = 999999;
        ls2BossDash = null;
        ls2BossStun = 0;
        ls2AdaptiveCombo = null;
        ls2AdaptiveComboCooldown = 999999;
        ls2UniqueAttackTimer = 999999;
        ls2UniqueAttacks = [];
        ls2UniqueCracks = [];
        ls2UniqueDecoys = [];
        ls2ShellBreak = null;
        ls2Bullets.length = 0;
        if (typeof livingStoneAttacks !== "undefined") livingStoneAttacks.length = 0;
        if (typeof livingStoneBoss !== "undefined") {
            livingStoneBoss.x = 200;
            livingStoneBoss.y = 108;
            livingStoneBoss.vx = 0;
            livingStoneBoss.rotation = 0;
        }
        if (typeof livingStonePlayer !== "undefined") {
            livingStonePlayer.x = 200;
            livingStonePlayer.y = 400;
        }
        if (typeof livingStoneBullets !== "undefined") {
            for (var bi = 0; bi < livingStoneBullets.length; bi++) {
                if (livingStoneBullets[bi]) {
                    livingStoneBullets[bi].__mbLS2RageBounceCount = 0;
                    livingStoneBullets[bi].__mbLS2RageBounceCooldown = 0;
                }
            }
        }
        if (typeof livingStoneParticles !== "undefined") livingStoneParticles.length = 0;
        ls2BossHp = Math.max(1, Math.round(ls2BossMaxHp * 0.05));
        if (typeof livingStoneBossHp !== "undefined") livingStoneBossHp = ls2BossHp;
        if (typeof livingStoneBossMaxHp !== "undefined") livingStoneBossMaxHp = ls2BossMaxHp;
        if (typeof currentEnemy !== "undefined" && currentEnemy) {
            currentEnemy.maxHp = ls2BossMaxHp;
            currentEnemy.hp = ls2BossHp;
        }
        if (typeof window.MBStopWaystarCompanion === "function") {
            try { window.MBStopWaystarCompanion(); } catch (e) {}
        }
        // Standing Here I Realize returns at the 5% HP reveal and carries the narration and QTE.
        // Adaimura's Decorator is reserved for the post-QTE victory sequence.
        ls2BeginBossMusicFadeOut(10000);
        ls2StopBackstoryMusic();
        ls2StartRageMusic(false);
        if (typeof livingStoneShake !== "undefined") livingStoneShake = 18;
        if (typeof livingStoneScreenFlash !== "undefined") {
            livingStoneScreenFlash = 16;
            livingStoneScreenFlashColor = "#ff4b27";
        }
        if (typeof spawnLivingStoneParticles === "function") {
            spawnLivingStoneParticles(200, 108, ls2ReduceEffects ? 14 : 34, "#ff6a36", 6);
            spawnLivingStoneParticles(200, 108, ls2ReduceEffects ? 10 : 24, "#ffd0a0", 4);
        }
        if (typeof spawnLivingStoneText === "function") {
            spawnLivingStoneText(200, 305,
                rageWaystarAvailable ? "ПУТЕВОДНАЯ ЗВЕЗДА НЕ ОТСТУПАЕТ..." : "ПРАЙМ СОБИРАЕТ ПОСЛЕДНЮЮ СИЛУ...",
                rageWaystarAvailable ? "#c8f3ff" : "#ffb39a", 110);
        }
        return true;
    }
    function ls2BeginRagePlayerReaction(rage) {
        if (!rage || rage.playerReactionActive) return;
        rage.playerReactionPending = false;
        rage.playerReactionDelay = 0;
        rage.playerReactionActive = true;
        rage.playerReactionFrames = 0;
        rage.playerReactionX = typeof livingStonePlayer !== "undefined" ? livingStonePlayer.x : 200;
        rage.playerReactionY = typeof livingStonePlayer !== "undefined" ? livingStonePlayer.y : 397;
        rage.playerReactionText = rage.waystarSaved
            ? "ПУТЕВОДНАЯ ЗВЕЗДА... ТЫ ПОГЛОТИЛА ЭТО?!"
            : "ЧТО... ЭТО СЕЙЧАС БЫЛО?!";
        ls2SpawnRageFxRing(rage, rage.playerReactionX, rage.playerReactionY - 12, 48, "#d8f6ff", 34, 3.5);
        ls2SpawnRageFxRing(rage, rage.playerReactionX, rage.playerReactionY - 12, 76, "#fff2d5", 42, 2.5);
        ls2SpawnRageFxParticles(rage, rage.playerReactionX, rage.playerReactionY - 12,
            ls2ReduceEffects ? 8 : 24, ["#effcff", "#bceeff", "#fff3d3", "#ffe09a"],
            1.2, 4.8, 34, 2.2, 0.015);
        if (typeof playArenaSound === "function") playArenaSound(520, "sine", 0.28, 0.09);
        if (typeof spawnLivingStoneText === "function") {
            spawnLivingStoneText(200, 330, rage.playerReactionText, "#d9f7ff", 135);
        }
    }

    function ls2ImpactRageMeteor(rage) {
        if (!rage || rage.meteorImpacted || rage.meteorAbsorbed) return;
        rage.meteorImpacted = true;
        rage.meteorImpactAgeFrames = 0;
        rage.meteorImpactX = rage.meteor ? rage.meteor.x : 200;
        rage.impactFlashFrames = 54;
        rage.meteorCracks = [];
        for (var crackIndex = 0; crackIndex < 14; crackIndex++) {
            var crackDirection = crackIndex / 14 * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
            var crackLength = 34 + Math.random() * 106;
            rage.meteorCracks.push({
                x1: rage.meteorImpactX + Math.cos(crackDirection) * 10,
                y1: 425 + Math.sin(crackDirection) * 4,
                mx: rage.meteorImpactX + Math.cos(crackDirection + 0.12) * crackLength * 0.55,
                my: 425 + Math.sin(crackDirection + 0.12) * 21,
                x2: rage.meteorImpactX + Math.cos(crackDirection + 0.2) * crackLength,
                y2: 425 + Math.sin(crackDirection + 0.2) * 12
            });
        }
        ls2SpawnRageFxRing(rage, rage.meteorImpactX, 420, 286, "#fff6d5", 52, 7.5);
        ls2SpawnRageFxRing(rage, rage.meteorImpactX, 420, 224, "#ff8b50", 60, 5.5);
        ls2SpawnRageFxRing(rage, rage.meteorImpactX, 420, 164, "#d8c0a9", 66, 8);
        ls2SpawnRageFxRing(rage, rage.meteorImpactX, 420, 112, "#ff5a32", 48, 3.8);
        ls2SpawnRageFxParticles(rage, rage.meteorImpactX, 420, 148,
            ["#fff7d9", "#ffd09a", "#ff8b45", "#ff5634", "#8f7160", "#d7c1ab"],
            1.4, 12, 68, 4.2, 0.12);
        var debrisCount = ls2ReduceEffects ? 9 : 34;
        for (var debrisIndex = 0; debrisIndex < debrisCount; debrisIndex++) {
            var debrisAngle = -Math.PI * (0.12 + Math.random() * 0.76);
            var debrisSpeed = 2.2 + Math.random() * 8.2;
            rage.meteorDebris.push({
                x: rage.meteorImpactX + (Math.random() - 0.5) * 40,
                y: 414 + Math.random() * 15,
                vx: Math.cos(debrisAngle) * debrisSpeed,
                vy: Math.sin(debrisAngle) * debrisSpeed - 1.5,
                size: 4 + Math.random() * 13,
                rotation: Math.random() * 6.28,
                spin: (Math.random() - 0.5) * 0.24,
                life: 54 + Math.random() * 42,
                maxLife: 96,
                color: Math.random() < 0.5 ? "#665044" : "#b08a6d"
            });
        }
        rage.meteorDustFrames = 108;
        if (typeof livingStoneShake !== "undefined") livingStoneShake = Math.max(livingStoneShake, 62);
        if (typeof livingStoneScreenFlash !== "undefined") {
            livingStoneScreenFlash = 24;
            livingStoneScreenFlashColor = "#fff0d2";
        }
        if (typeof spawnLivingStoneParticles === "function") {
            spawnLivingStoneParticles(rage.meteorImpactX, 425, ls2ReduceEffects ? 20 : 68, "#ff8a43", 9);
            spawnLivingStoneParticles(rage.meteorImpactX, 425, ls2ReduceEffects ? 14 : 48, "#d5b59a", 7);
        }
        if (typeof playArenaSound === "function") {
            playArenaSound(42, "sawtooth", 0.8, 0.36);
            setTimeout(function () {
                if (ls2RageFinale && ls2RageFinale.active && typeof playArenaSound === "function") {
                    playArenaSound(58, "square", 0.58, 0.24);
                }
            }, 140);
        }
        if (typeof livingStonePlayer !== "undefined") {
            var direction = livingStonePlayer.x >= rage.meteorImpactX ? 1 : -1;
            if (Math.abs(livingStonePlayer.x - rage.meteorImpactX) < 20) direction = Math.random() < 0.5 ? -1 : 1;
            rage.knockbackX = direction * 22;
            rage.knockbackY = -8;
        }
        rage.playerReactionPending = true;
        rage.playerReactionDelay = 46;
    }

    function ls2StartRageMeteorAbsorption(rage, meteor) {
        if (!rage || !meteor || rage.meteorAbsorbing) return;
        rage.meteorAbsorbing = true;
        rage.meteorAbsorbFrame = 0;
        rage.lastAbsorbBurst = -1;
        rage.meteorFragments = [];
        meteor.absorbProgress = 0;
        meteor.breakupStarted = true;

        var meteorProgress = Math.max(0, Math.min(1, meteor.frame / Math.max(1, meteor.duration)));
        var meteorScale = 0.5 + meteorProgress * 1.8;
        var fragmentCount = ls2ReduceEffects ? 6 : 11;
        for (var fragmentIndex = 0; fragmentIndex < fragmentCount; fragmentIndex++) {
            var angle = (Math.PI * 2 * fragmentIndex / fragmentCount) +
                (Math.random() - 0.5) * 0.42;
            var radiusX = (43 + Math.random() * 15) * meteorScale;
            var radiusY = (37 + Math.random() * 17) * meteorScale;
            var targetAngle = angle + (Math.random() - 0.5) * 0.75;
            rage.meteorFragments.push({
                x: meteor.x + Math.cos(angle) * radiusX,
                y: meteor.y + Math.sin(angle) * radiusY,
                startX: meteor.x + Math.cos(angle) * radiusX,
                startY: meteor.y + Math.sin(angle) * radiusY,
                targetAngle: targetAngle,
                targetRadius: 5 + Math.random() * 12,
                arc: (Math.random() - 0.5) * 74,
                size: (10 + Math.random() * 8) * Math.max(1, Math.min(1.55, meteorScale * 0.72)),
                frame: 0,
                duration: 38 + Math.random() * 14,
                rotation: Math.random() * Math.PI * 2,
                spin: (Math.random() < 0.5 ? -1 : 1) * (0.08 + Math.random() * 0.16),
                shape: fragmentIndex % 4,
                color: ["#80533f", "#a87352", "#5b3b31", "#bb8960"][fragmentIndex % 4],
                alpha: 1,
                absorbedFx: false
            });
        }

        ls2SpawnRageFxRing(rage, meteor.x, meteor.y, 116, "#fff0ce", 44, 5.5);
        ls2SpawnRageFxRing(rage, meteor.x, meteor.y, 82, "#ff9c58", 38, 4);
        ls2SpawnRageFxParticles(rage, meteor.x, meteor.y,
            ls2ReduceEffects ? 12 : 28,
            ["#fff5d8", "#ffd09a", "#ff8a4c", "#6d493b"],
            2, 8, 34, 3.5, 0.05);
        if (typeof playArenaSound === "function") playArenaSound(880, "sine", 0.3, 0.11);
    }

    function ls2BeginRageWaystarBreak(rage) {
        if (!rage || rage.waystarBreakStarted || !rage.waystarSaved) return;
        rage.waystarBreakStarted = true;
        rage.waystarBreakFinished = false;
        rage.waystarBreakFrame = 0;
        rage.waystarBreakDuration = 54;
        rage.waystarPhase = "breaking";
        rage.waystarAlpha = 1;
        rage.waystarFragments = [];
        var sx = Number(rage.waystarX) || 200;
        var sy = Number(rage.waystarY) || 300;
        var count = ls2ReduceEffects ? 8 : 15;
        var colors = ["#f4fdff", "#c8f2ff", "#93dcf6", "#e7faff", "#7bc9ec"];
        for (var i = 0; i < count; i++) {
            var angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.36;
            var speed = 2.2 + Math.random() * 4.8;
            rage.waystarFragments.push({
                x: sx + Math.cos(angle) * (4 + Math.random() * 14),
                y: sy + Math.sin(angle) * (4 + Math.random() * 14),
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 1.8 - Math.random() * 1.7,
                size: 4 + Math.random() * 8,
                rotation: Math.random() * Math.PI * 2,
                spin: (Math.random() < 0.5 ? -1 : 1) * (0.08 + Math.random() * 0.18),
                life: 45 + Math.random() * 28,
                maxLife: 73,
                shape: i % 4,
                color: colors[i % colors.length]
            });
        }
        rage.meteorReleased = !!(rage.meteor && !rage.meteorImpacted);
        rage.meteorReleaseFrame = 0;
        rage.meteorReleaseStartY = rage.meteor ? Number(rage.meteor.y) || 220 : 220;
        rage.meteorReleaseImpactDone = false;
        if (rage.meteor) rage.meteorTrailParticles.length = Math.min(rage.meteorTrailParticles.length, ls2ReduceEffects ? 12 : 40);
        ls2SpawnRageFxRing(rage, sx, sy, 76, "#e4faff", 46, 4.5);
        ls2SpawnRageFxRing(rage, sx, sy, 118, "#9fe4ff", 54, 3.2);
        ls2SpawnRageFxParticles(rage, sx, sy, ls2ReduceEffects ? 16 : 42,
            ["#ffffff", "#d9f7ff", "#a9eaff", "#fff3c9"], 1.8, 8.5, 48, 3.2, 0.025);
        if (typeof livingStoneScreenFlash !== "undefined") {
            livingStoneScreenFlash = Math.max(livingStoneScreenFlash, 18);
            livingStoneScreenFlashColor = "#d9f7ff";
        }
        if (typeof livingStoneShake !== "undefined") livingStoneShake = Math.max(livingStoneShake, 24);
        if (typeof playArenaSound === "function") {
            playArenaSound(118, "sawtooth", 0.42, 0.2);
            setTimeout(function () {
                if (ls2RageFinale && ls2RageFinale.active && typeof playArenaSound === "function")
                    playArenaSound(920, "sine", 0.34, 0.11);
            }, 120);
        }
    }

    function ls2UpdateRageWaystarBreak(rage, step) {
        if (!rage || !rage.waystarBreakStarted || rage.waystarBreakFinished) return;
        rage.waystarBreakFrame += step;
        var t = Math.max(0, Math.min(1, rage.waystarBreakFrame / Math.max(1, rage.waystarBreakDuration)));
        rage.waystarAlpha = Math.max(0, 1 - t);
        for (var i = rage.waystarFragments.length - 1; i >= 0; i--) {
            var piece = rage.waystarFragments[i];
            piece.x += piece.vx * step;
            piece.y += piece.vy * step;
            piece.vx *= Math.pow(0.985, step);
            piece.vy = piece.vy * Math.pow(0.99, step) + 0.11 * step;
            piece.rotation += piece.spin * step;
            piece.life -= step;
            if (piece.life <= 0) rage.waystarFragments.splice(i, 1);
        }
        if (rage.meteorReleased && rage.meteor && !rage.meteorReleaseImpactDone) {
            rage.meteorReleaseFrame += step;
            var releaseT = Math.max(0, Math.min(1, rage.meteorReleaseFrame / 25));
            rage.meteor.y = rage.meteorReleaseStartY + (408 - rage.meteorReleaseStartY) * releaseT * releaseT;
            rage.meteor.rotation += step * 0.075;
            if (rage.meteorReleaseFrame >= 25) {
                rage.meteor.y = 408;
                ls2ImpactRageMeteor(rage);
                rage.meteorReleaseImpactDone = true;
                rage.playerReactionPending = false;
                rage.playerReactionActive = false;
                rage.knockbackX = 0;
                rage.knockbackY = 0;
            }
        }
        if (rage.waystarBreakFrame >= rage.waystarBreakDuration &&
            (!rage.meteorReleased || rage.meteorReleaseImpactDone || !rage.meteor)) {
            rage.waystarVisible = false;
            rage.waystarPhase = "gone";
            rage.waystarAlpha = 0;
            rage.waystarBreakFinished = true;
            rage.starCinematicComplete = true;
            rage.playerReactionPending = false;
            rage.playerReactionActive = false;
            rage.knockbackX = 0;
            rage.knockbackY = 0;
            if (typeof livingStoneShake !== "undefined") livingStoneShake = Math.max(livingStoneShake, 30);
        }
    }

    function ls2UpdateRageMeteorSequence(rage, step) {
        if (!rage) return;
        if (rage.waystarVisible && rage.waystarPhase === "entrance") {
            rage.waystarEntranceFrame = Math.min(rage.waystarEntranceDuration, rage.waystarEntranceFrame + step);
            var entranceT = Math.max(0, Math.min(1, rage.waystarEntranceFrame / Math.max(1, rage.waystarEntranceDuration)));
            var entranceEase = 1 - Math.pow(1 - entranceT, 3);
            var entranceTargetX = typeof livingStonePlayer !== "undefined"
                ? Math.max(42, Math.min(358, livingStonePlayer.x + 38)) : 238;
            var entranceTargetY = typeof livingStonePlayer !== "undefined"
                ? Math.max(78, Math.min(420, livingStonePlayer.y - 24)) : 376;
            rage.waystarX = rage.waystarEntryX + (entranceTargetX - rage.waystarEntryX) * entranceEase;
            rage.waystarY = rage.waystarEntryY + (entranceTargetY - rage.waystarEntryY) * entranceEase;
            if (entranceT >= 1) {
                rage.waystarPhase = "guard";
                ls2SpawnRageFxRing(rage, rage.waystarX, rage.waystarY, 72, "#c9f3ff", 34, 2.8);
                ls2SpawnRageFxParticles(rage, rage.waystarX, rage.waystarY,
                    ls2ReduceEffects ? 8 : 18, ["#ffffff", "#d5f6ff", "#9edfff"], 1, 4, 28, 2.2, 0.01);
                if (typeof playArenaSound === "function") playArenaSound(760, "sine", 0.22, 0.055);
            }
        }
        if (rage.waystarVisible && rage.waystarPhase === "guard" && !rage.meteor &&
            typeof livingStonePlayer !== "undefined") {
            var guardX = livingStonePlayer.x + 38, guardY = livingStonePlayer.y - 24;
            rage.waystarX += (guardX - rage.waystarX) * Math.min(1, 0.07 * step);
            rage.waystarY += (guardY - rage.waystarY) * Math.min(1, 0.07 * step);
        }
        if (rage.meteor && !rage.meteorImpacted && !rage.meteorAbsorbed &&
            !rage.meteorReleased && !rage.meteorHeld) {
            var meteor = rage.meteor;
            meteor.frame += step;
            var progress = Math.min(1, meteor.frame / meteor.duration);
            var ease = Math.pow(progress, 2.15);
            meteor.y = meteor.startY + (meteor.targetY - meteor.startY) * ease;
            meteor.rotation += step * (0.014 + progress * 0.05);
            var meteorScale = 0.5 + progress * 1.8;
            if (!Array.isArray(rage.meteorTrailParticles)) rage.meteorTrailParticles = [];
            var trailCount = ls2ReduceEffects ? 1 : 4;
            for (var ti = 0; ti < trailCount; ti++) {
                var kind = Math.random() < 0.42 ? "smoke" : "ember";
                var size = kind === "smoke" ? (4 + Math.random() * 6) * Math.sqrt(meteorScale) :
                    (1.4 + Math.random() * 2.8) * Math.sqrt(meteorScale);
                rage.meteorTrailParticles.push({
                    x: meteor.x + (Math.random() - 0.5) * 38 * meteorScale,
                    y: meteor.y - (17 + Math.random() * 38) * meteorScale,
                    vx: (Math.random() - 0.5) * (kind === "smoke" ? 1.1 : 2.8),
                    vy: kind === "smoke" ? -0.6 - Math.random() * 1.5 : -1.2 - Math.random() * 3,
                    life: kind === "smoke" ? 34 + Math.random() * 22 : 17 + Math.random() * 17,
                    maxLife: kind === "smoke" ? 56 : 34,
                    size: size, kind: kind,
                    color: kind === "smoke" ?
                        (Math.random() < 0.5 ? "rgba(55,43,39,.72)" : "rgba(113,78,59,.66)") :
                        (Math.random() < 0.5 ? "#ff6a35" : "#ffd08a")
                });
            }
            var cap = ls2ReduceEffects ? 30 : 150;
            if (rage.meteorTrailParticles.length > cap)
                rage.meteorTrailParticles.splice(0, rage.meteorTrailParticles.length - cap);

            if (rage.waystarSaved && rage.waystarVisible) {
                if (progress >= 0.5 && rage.waystarPhase === "guard") {
                    rage.waystarPhase = "intercept";
                    rage.waystarInterceptFrame = 0;
                    rage.waystarStartX = rage.waystarX;
                    rage.waystarStartY = rage.waystarY;
                }
                if (rage.waystarPhase === "intercept") {
                    rage.waystarInterceptFrame += step;
                    var it = Math.max(0, Math.min(1, rage.waystarInterceptFrame / 42));
                    var ie = it * it * (3 - 2 * it);
                    rage.waystarX = rage.waystarStartX + (meteor.x + 5 - rage.waystarStartX) * ie;
                    rage.waystarY = rage.waystarStartY + (meteor.y + 34 * meteorScale - rage.waystarStartY) * ie;
                }
                if (progress >= 0.84 && (rage.waystarPhase === "intercept" || rage.waystarPhase === "guard")) {
                    rage.meteorHeld = true;
                    rage.meteorHoldFrame = 0;
                    rage.meteorHoldStartY = meteor.y;
                    rage.waystarHoldStartY = meteor.y + 34 * meteorScale;
                    rage.waystarPhase = "holding";
                    rage.waystarCrackLevel = 0;
                    rage.waystarCrackStage = 0;
                    rage.waystarX = meteor.x + 5;
                    rage.waystarY = rage.waystarHoldStartY;
                    rage.lastHoldFxFrame = -1;
                    ls2SpawnRageFxRing(rage, rage.waystarX, rage.waystarY - 18, 68, "#e5faff", 34, 3.4);
                    ls2SpawnRageFxParticles(rage, rage.waystarX, rage.waystarY - 18,
                        ls2ReduceEffects ? 10 : 24, ["#ffffff", "#c8f2ff", "#91dcff"], 1.4, 5.2, 30, 2.4, 0.015);
                    if (typeof playArenaSound === "function") {
                        playArenaSound(96, "sawtooth", 0.34, 0.13);
                        playArenaSound(620, "sine", 0.3, 0.075);
                    }
                }
            } else if (progress >= 1) {
                ls2ImpactRageMeteor(rage);
            }
        }

        if (rage.meteorHeld && rage.meteor && !rage.meteorImpacted) {
            rage.meteorHoldFrame += step;
            var hf = rage.meteorHoldFrame;
            var hp = Math.max(0, Math.min(1, hf / 265));
            var wobble = Math.sin(hf * 0.31);
            rage.meteor.y = rage.meteorHoldStartY + hp * 13 + wobble * (0.7 + hp * 1.2);
            rage.meteor.rotation += Math.sin(hf * 0.37) * 0.0025 * step;
            rage.waystarX = rage.meteor.x + 5 + Math.sin(hf * 0.42) * (1.2 + hp * 2.8);
            rage.waystarY = rage.waystarHoldStartY + hp * 13 + Math.sin(hf * 0.48) * (1.4 + hp * 3.6);
            rage.waystarCrackLevel = Math.max(rage.waystarCrackLevel, Math.max(0, Math.min(1, (hf - 42) / 178)));
            var stage = rage.waystarCrackLevel >= 0.92 ? 3 :
                (rage.waystarCrackLevel >= 0.62 ? 2 : (rage.waystarCrackLevel >= 0.28 ? 1 : 0));
            if (stage > rage.waystarCrackStage) {
                rage.waystarCrackStage = stage;
                ls2SpawnRageFxRing(rage, rage.waystarX, rage.waystarY, 44 + stage * 18,
                    "#c8f2ff", 42, 2.8 + stage * 0.55);
                ls2SpawnRageFxParticles(rage, rage.waystarX, rage.waystarY,
                    ls2ReduceEffects ? 5 : 14, ["#ffffff", "#d9f7ff", "#8bdfff"], 0.8, 4.4, 28, 2.1, 0.01);
                if (typeof playArenaSound === "function") playArenaSound(420 - stage * 45, "triangle", 0.16, 0.07);
            }
            if (Math.floor(hf / 28) !== rage.lastHoldFxFrame) {
                rage.lastHoldFxFrame = Math.floor(hf / 28);
                ls2SpawnRageFxRing(rage, rage.waystarX, rage.waystarY - 14,
                    36 + hp * 30, "#e7fbff", 30, 2.2);
                if (typeof livingStoneShake !== "undefined" && !ls2ReduceEffects)
                    livingStoneShake = Math.max(livingStoneShake, 2.2 + hp * 3.5);
            }
        }
        if (rage.waystarBreakStarted) ls2UpdateRageWaystarBreak(rage, step);
        if (rage.waystarVisible && rage.waystarPhase === "vanish") {
            rage.waystarVanishFrame += step;
            rage.waystarAlpha = Math.max(0, 1 - rage.waystarVanishFrame / 48);
            if (rage.waystarVanishFrame >= 48) {
                rage.waystarVisible = false;
                rage.waystarPhase = "gone";
                ls2BeginRagePlayerReaction(rage);
            }
        }
        if (rage.playerReactionPending) {
            rage.playerReactionDelay = Math.max(0, rage.playerReactionDelay - step);
            if (rage.playerReactionDelay <= 0) ls2BeginRagePlayerReaction(rage);
        }
        if (rage.playerReactionActive) {
            rage.playerReactionFrames += step;
            if (typeof livingStonePlayer !== "undefined") {
                livingStonePlayer.x = rage.playerReactionX + Math.sin(rage.playerReactionFrames * 0.38) * 1.8;
                livingStonePlayer.y = rage.playerReactionY + Math.sin(rage.playerReactionFrames * 0.23) * 1.2;
            }
            if (rage.playerReactionFrames >= rage.playerReactionDuration) rage.playerReactionActive = false;
        }
    }
    function ls2UpdateRageFinale(frameStep) {
        var rage = ls2RageFinale;
        if (!rage || !rage.active) return;
        // Keep the finale resilient if a stale page restores a partial encounter object.
        if (!Array.isArray(rage.fxParticles)) rage.fxParticles = [];
        if (!Array.isArray(rage.fxRings)) rage.fxRings = [];
        if (!Array.isArray(rage.fxSlashes)) rage.fxSlashes = [];
        if (!Array.isArray(rage.meteorDebris)) rage.meteorDebris = [];
        if (!Array.isArray(rage.meteorCracks)) rage.meteorCracks = [];
        if (!Array.isArray(rage.waystarFragments)) rage.waystarFragments = [];
        if (!Array.isArray(rage.hitEffects)) rage.hitEffects = [];
        if (!Array.isArray(rage.absorptionEffects)) rage.absorptionEffects = [];
        if (!Array.isArray(rage.targets)) rage.targets = [];
        var step = Math.max(0.2, Math.min(4, Number(frameStep) || 1));
        rage.elapsedFrames += step;
        window.__mbLS2RageFinaleActive = true;
        window.__mbLS2RageElapsedFrames = rage.elapsedFrames;
        window.__mbLS2RagePhase = rage.phase;
        // Advance a monotonic fallback clock as well. Some browsers keep an Audio
        // element alive after play() was rejected, which otherwise froze the QTE forever.
        rage.fallbackSongElapsedMs += step * (1000 / 60);
        rage.songElapsedMs = Math.max(rage.songElapsedMs, rage.fallbackSongElapsedMs);
        if (ls2RageMusic && rage.musicStarted) {
            var audioTime = Number(ls2RageMusic.currentTime);
            if (Number.isFinite(audioTime) && audioTime >= 0) {
                rage.songElapsedMs = Math.max(rage.songElapsedMs, audioTime * 1000);
            }
        }
        if (rage.musicFadeIn && ls2RageMusic) {
            rage.musicFadeIn.elapsedMs += step * (1000 / 60);
            var rageFadeProgress = ls2Clamp(
                rage.musicFadeIn.elapsedMs / Math.max(1, rage.musicFadeIn.durationMs), 0, 1);
            var rageFadeEase = rageFadeProgress * rageFadeProgress * (3 - 2 * rageFadeProgress);
            try { ls2RageMusic.volume = rage.musicFadeIn.targetVolume * rageFadeEase; } catch (e) {}
            if (rageFadeProgress >= 1) rage.musicFadeIn = null;
        }
        rage.auraPulse += step * 0.12;
        if (typeof finalCracksLevel !== "undefined") {
            finalCracksLevel = Math.min(0.98, 0.84 + rage.elapsedFrames / 900);
        }
        if (typeof finalSceneTimer !== "undefined") finalSceneTimer = rage.elapsedFrames;
        if (typeof livingStoneBoss !== "undefined") {
            livingStoneBoss.x = 200;
            livingStoneBoss.y = 108;
            livingStoneBoss.vx = 0;
            livingStoneBoss.rotation = 0.08 + Math.sin(rage.elapsedFrames * 0.19) * 0.055;
        }
        if (rage.dialogueIndex < rage.dialogueLines.length) {
            rage.dialogueFrames += step;
            window.__mbLS2RageDialogueActive = true;
            window.__mbLS2RageDialogueIndex = rage.dialogueIndex;
            window.__mbLS2RageDialogueText = rage.dialogueLines[rage.dialogueIndex] || "";
            window.__mbLS2RageDialogueSpeaker = rage.dialogueSpeakers[rage.dialogueIndex] || "СУПЕР ЖИВОЙ КАМЕНЬ ПРАЙМ";
            rage.phase = rage.waystarSaved && rage.dialogueIndex >= 8 ? "waystar_cinematic" : "dialogue";
            if (rage.dialogueFrames >= rage.dialogueDurations[rage.dialogueIndex]) {
                rage.dialogueFrames = 0;
                rage.dialogueIndex++;
            }
        } else {
            window.__mbLS2RageDialogueActive = false;
            window.__mbLS2RageDialogueText = "";
            window.__mbLS2RageDialogueSpeaker = "";
            if (rage.waystarSaved && !rage.waystarBreakFinished) {
                rage.phase = "waystar_break";
                if (!rage.waystarBreakStarted) ls2BeginRageWaystarBreak(rage);
            } else if (!rage.rageStarted) {
                rage.rageStarted = true;
                window.__mbExclusiveBossMusicOwner = "living_stone_rage_finale";
                rage.phase = rage.qteStarted ? "qte" : "rage";
                if (typeof livingStoneShake !== "undefined") livingStoneShake = Math.max(livingStoneShake, 34);
                if (typeof livingStoneScreenFlash !== "undefined") {
                    livingStoneScreenFlash = 20;
                    livingStoneScreenFlashColor = "#ff4b27";
                }
                if (typeof spawnLivingStoneParticles === "function") {
                    spawnLivingStoneParticles(200, 108, ls2ReduceEffects ? 16 : 42, "#ff6035", 7);
                    spawnLivingStoneParticles(200, 108, ls2ReduceEffects ? 12 : 30, "#ffd0a0", 5);
                }
                if (typeof playArenaSound === "function") playArenaSound(72, "sawtooth", 0.55, 0.18);
            }
        }
        // Астероид появляется за 7 секунд до кульминации.
        var meteorLaunchFrame = (Number(rage.baseDialogueTotalFrames) || 2925) - 420;
        if (rage.elapsedFrames >= meteorLaunchFrame && !rage.meteor &&
            !rage.meteorImpacted && !rage.meteorAbsorbed) {
            var meteorPlayerX = typeof livingStonePlayer !== "undefined"
                ? Math.max(18, Math.min(382, Number(livingStonePlayer.x) || 200)) : 200;
            var meteorSide = meteorPlayerX <= 200 ? 1 : -1;
            var meteorTargetX = meteorPlayerX + meteorSide * 138;
            if (meteorTargetX < 76 || meteorTargetX > 324) {
                meteorTargetX = meteorPlayerX - meteorSide * 138;
            }
            meteorTargetX = Math.max(76, Math.min(324, meteorTargetX));
            rage.meteor = {
                x: meteorTargetX, targetX: meteorTargetX,
                y: -150, startY: -150, targetY: 408,
                frame: 0, duration: 120, rotation: -0.25, absorbProgress: 0
            };
            if (rage.waystarSaved && rage.waystarVisible) {
                rage.waystarPhase = "guard";
                rage.waystarAlpha = 1;
            }
        }
        ls2UpdateRageMeteorSequence(rage, step);
        // Publish a renderer-independent snapshot so the emergency canvas path
        // can still show the Star and absorption beam if a cinematic effect fails.
        window.__mbLS2RageWaystar = {
            visible: !!rage.waystarVisible,
            phase: rage.waystarPhase || "absent",
            x: Number(rage.waystarX) || 200,
            y: Number(rage.waystarY) || 350,
            alpha: (rage.waystarPhase === "vanish" || rage.waystarPhase === "breaking")
                ? Math.max(0, Number(rage.waystarAlpha) || 0) : 1,
            meteorX: rage.meteor ? Number(rage.meteor.x) || 200 : null,
            meteorY: rage.meteor ? Number(rage.meteor.y) || 0 : null,
            entranceFrame: Number(rage.waystarEntranceFrame) || 0,
            entranceDuration: Number(rage.waystarEntranceDuration) || 72,
            absorbFrame: Number(rage.meteorAbsorbFrame) || 0,
            crackLevel: Number(rage.waystarCrackLevel) || 0,
            holdFrame: Number(rage.meteorHoldFrame) || 0,
            fragments: rage.waystarFragments.map(function (piece) {
                return { x: piece.x, y: piece.y, size: piece.size, rotation: piece.rotation,
                    life: piece.life, maxLife: piece.maxLife, color: piece.color, shape: piece.shape };
            })
        };
        if (rage.meteorImpacted) {
            rage.meteorImpactAgeFrames = Math.max(0, rage.meteorImpactAgeFrames + step);
            if (rage.meteorImpactAgeFrames >= rage.meteorImpactFadeFrames) {
                rage.meteorCracks = [];
            }
        }
        if (Math.abs(rage.knockbackX) + Math.abs(rage.knockbackY) > 0.2 &&
            typeof livingStonePlayer !== "undefined") {
            livingStonePlayer.x = Math.max(18, Math.min(382, livingStonePlayer.x + rage.knockbackX * step));
            livingStonePlayer.y = Math.max(76, Math.min(480, livingStonePlayer.y + rage.knockbackY * step));
            rage.knockbackX *= Math.pow(0.91, step);
            rage.knockbackY = rage.knockbackY * Math.pow(0.91, step) + 0.18 * step;
        }
        ls2UpdateRageFx(rage, step);
        if (rage.bossHitTimer > 0 && typeof livingStoneBoss !== "undefined") {
            var hitProgress = rage.bossHitTimer / 11;
            livingStoneBoss.x = 200 + rage.bossHitOffsetX * hitProgress;
            livingStoneBoss.y = 108 + rage.bossHitOffsetY * hitProgress;
            livingStoneBoss.rotation += rage.bossHitAngle * hitProgress;
            rage.bossHitTimer = Math.max(0, rage.bossHitTimer - step);
        }
        if (rage.meteorDustFrames > 0) rage.meteorDustFrames = Math.max(0, rage.meteorDustFrames - step);
        for (var hi = rage.hitEffects.length - 1; hi >= 0; hi--) {
            rage.hitEffects[hi].life -= step;
            if (rage.hitEffects[hi].life <= 0) rage.hitEffects.splice(hi, 1);
        }
        for (var absorptionIndex = rage.absorptionEffects.length - 1; absorptionIndex >= 0; absorptionIndex--) {
            rage.absorptionEffects[absorptionIndex].life -= step;
            if (rage.absorptionEffects[absorptionIndex].life <= 0) rage.absorptionEffects.splice(absorptionIndex, 1);
        }
        if (rage.bossAbsorbPulse > 0) rage.bossAbsorbPulse = Math.max(0, rage.bossAbsorbPulse - 0.035 * step);
        if (rage.qteDialogueTimer > 0) rage.qteDialogueTimer = Math.max(0, rage.qteDialogueTimer - step);
        if (rage.phase === "qte") ls2UpdateRageHeartCombo(rage, step);
        if (rage.rageStarted && rage.elapsedFrames > rage.dialogueTotalFrames + 0 && Math.floor(rage.elapsedFrames / 16) !== rage.lastAuraBurst) {
            rage.lastAuraBurst = Math.floor(rage.elapsedFrames / 16);
            if (typeof spawnLivingStoneParticles === "function") {
                spawnLivingStoneParticles(
                    200 + (Math.random() - 0.5) * 78,
                    108 + (Math.random() - 0.5) * 78,
                    ls2ReduceEffects ? 2 : 5, "#ff6035", 4
                );
            }
        }
        var qteJustStarted = false;
        if (!rage.qteStarted && rage.rageStarted &&
            (!rage.waystarSaved || rage.waystarBreakFinished) && rage.songElapsedMs >= 51000) {
            ls2StartRageQte(rage);
            qteJustStarted = true;
        }
        if (rage.phase === "qte" && !qteJustStarted) {
            rage.qteFramesLeft -= step;
            if (rage.qteFramesLeft <= 0) ls2FinishRageQte(false);
        }
        window.__mbLS2RagePhase = rage.phase;
        window.__mbLS2RageTargets = rage.targets;
        window.__mbLS2RageClicks = rage.clicks;
        window.__mbLS2RageQteFramesLeft = rage.qteFramesLeft;
        window.__mbLS2RageMeteor = rage.meteor ? {
            x: rage.meteor.x, y: rage.meteor.y, frame: rage.meteor.frame,
            duration: rage.meteor.duration, rotation: rage.meteor.rotation,
            absorbProgress: Number(rage.meteor.absorbProgress) || 0,
            absorbing: !!rage.meteorAbsorbing
        } : null;
        window.__mbLS2RageMeteorFragments = Array.isArray(rage.meteorFragments)
            ? rage.meteorFragments.map(function (fragment) {
                return {
                    x: fragment.x, y: fragment.y, size: fragment.size,
                    rotation: fragment.rotation, alpha: fragment.alpha,
                    color: fragment.color, shape: fragment.shape
                };
            }) : [];
        window.__mbLS2RageMeteorImpacted = !!rage.meteorImpacted;
        window.__mbLS2RageMeteorImpactX = rage.meteorImpactX;
        window.__mbLS2RageAuraPulse = rage.auraPulse;
    }
    function ls2DrawRageMeteor(c, rage, reduced) {
        if (!rage.meteor || rage.meteorImpacted || rage.meteorAbsorbed) return;
        var meteor = rage.meteor;
        var t = ls2Clamp(meteor.frame / Math.max(1, meteor.duration), 0, 1);
        var absorbProgress = rage.meteorAbsorbing
            ? ls2Clamp(Number(meteor.absorbProgress) || 0, 0, 1) : 0;
        var shellBreak = rage.meteorAbsorbing ? absorbProgress : 0;
        var scale = (0.5 + t * 1.8) * (1 - shellBreak * 0.78);
        var flicker = 0.82 + Math.sin(meteor.frame * 0.43) * 0.09 +
            Math.sin(meteor.frame * 0.19) * 0.07;

        c.save();
        c.globalAlpha *= Math.max(0, 1 - shellBreak * 1.08);
        if (!reduced && !rage.meteorAbsorbing) {
            var groundPulse = 0.42 + Math.abs(Math.sin(meteor.frame * 0.14)) * 0.58;
            var heat = c.createRadialGradient(meteor.x, 420, 2, meteor.x, 420, 104 + t * 42);
            heat.addColorStop(0, "rgba(255,91,42," + (0.16 + groundPulse * 0.15) + ")");
            heat.addColorStop(0.55, "rgba(255,65,28,.10)");
            heat.addColorStop(1, "rgba(255,65,28,0)");
            c.fillStyle = heat;
            c.fillRect(meteor.x - 150, 300, 300, 190);
            c.globalAlpha = 0.3 + groundPulse * 0.38;
            c.strokeStyle = "#ff9a56"; c.lineWidth = 2.5;
            c.beginPath();
            c.ellipse(meteor.x, 425, 34 + groundPulse * 32, 7 + groundPulse * 7,
                0, 0, Math.PI * 2);
            c.stroke();
            c.globalAlpha = 1;
        }

        c.translate(meteor.x, meteor.y);
        c.rotate(meteor.rotation || 0);

        if (!reduced) {
            // Длинный плазменный хвост с бело-жёлтым ядром и несколькими языками пламени.
            var trail = c.createLinearGradient(0, -238 * scale, 0, 28 * scale);
            trail.addColorStop(0, "rgba(255,66,24,0)");
            trail.addColorStop(0.28, "rgba(255,73,25,.12)");
            trail.addColorStop(0.58, "rgba(255,83,26,.32)");
            trail.addColorStop(0.82, "rgba(255,119,42,.78)");
            trail.addColorStop(1, "rgba(255,238,190,.98)");
            c.fillStyle = trail;
            c.beginPath();
            c.moveTo(-58 * scale, 4 * scale);
            c.quadraticCurveTo(-35 * scale, -102 * scale, -56 * scale, -222 * scale);
            c.quadraticCurveTo(-15 * scale, -183 * scale, 0, -250 * scale);
            c.quadraticCurveTo(20 * scale, -184 * scale, 55 * scale, -222 * scale);
            c.quadraticCurveTo(35 * scale, -88 * scale, 61 * scale, 8 * scale);
            c.closePath();
            c.fill();

            c.strokeStyle = "rgba(255,235,184,.9)";
            c.lineWidth = 3.2 * scale;
            for (var flame = 0; flame < 4; flame++) {
                var flameX = (flame - 1.5) * 19 * scale;
                var flameWave = Math.sin(meteor.frame * 0.31 + flame * 1.7) * 13 * scale;
                c.beginPath();
                c.moveTo(flameX * 0.35, 12 * scale);
                c.quadraticCurveTo(flameX + flameWave, -70 * scale,
                    flameX * 1.3 - flameWave, -184 * scale - (flame % 2) * 24 * scale);
                c.stroke();
            }
            c.strokeStyle = "rgba(255,111,45,.8)";
            c.lineWidth = 7 * scale;
            c.beginPath();
            c.moveTo(-12 * scale, -16 * scale);
            c.quadraticCurveTo(9 * scale, -100 * scale, 2 * scale, -216 * scale);
            c.stroke();
            c.strokeStyle = "rgba(255,249,218,.92)";
            c.lineWidth = 2.2 * scale;
            c.beginPath();
            c.moveTo(-4 * scale, -4 * scale);
            c.quadraticCurveTo(4 * scale, -94 * scale, 2 * scale, -184 * scale);
            c.stroke();

            // Осколки, отрывающиеся от основного астероида в потоке воздуха.
            for (var fragment = 0; fragment < 3; fragment++) {
                var fragmentAngle = meteor.frame * (0.045 + fragment * 0.012) + fragment * 2.1;
                var fragmentX = Math.cos(fragmentAngle) * (50 + fragment * 8) * scale;
                var fragmentY = -30 * scale - (fragment % 2) * 38 * scale;
                var fragmentSize = (5 + (fragment % 2) * 3) * scale;
                c.save();
                c.translate(fragmentX, fragmentY);
                c.rotate(-meteor.rotation * 1.8 + fragmentAngle);
                c.fillStyle = fragment % 2 ? "#8d5942" : "#c17b4d";
                c.shadowColor = "#ff793e"; c.shadowBlur = 10 * scale;
                c.beginPath();
                c.moveTo(-fragmentSize, -fragmentSize * 0.5);
                c.lineTo(-fragmentSize * 0.1, -fragmentSize);
                c.lineTo(fragmentSize, -fragmentSize * 0.25);
                c.lineTo(fragmentSize * 0.45, fragmentSize);
                c.lineTo(-fragmentSize * 0.7, fragmentSize * 0.55);
                c.closePath(); c.fill();
                c.restore();
            }
        }

        // Раскалённая корона вокруг камня.
        if (!reduced) {
            var corona = c.createRadialGradient(-8 * scale, -8 * scale, 12 * scale,
                0, 0, 93 * scale);
            corona.addColorStop(0, "rgba(255,229,173,.24)");
            corona.addColorStop(0.52, "rgba(255,111,47,.22)");
            corona.addColorStop(1, "rgba(255,59,22,0)");
            c.fillStyle = corona;
            c.beginPath(); c.arc(0, 0, 94 * scale, 0, Math.PI * 2); c.fill();
        }

        // Неровный каменный корпус с выраженными гранями.
        var rock = c.createRadialGradient(-24 * scale, -29 * scale, 2,
            2 * scale, 0, 70 * scale);
        rock.addColorStop(0, "#e3c5a0");
        rock.addColorStop(0.22, "#a77c5b");
        rock.addColorStop(0.55, "#6b493a");
        rock.addColorStop(0.82, "#342522");
        rock.addColorStop(1, "#100e12");
        c.fillStyle = rock;
        c.strokeStyle = "#f9d1a0";
        c.lineWidth = Math.max(1.6, 3 * scale);
        c.shadowColor = "#ff6434";
        c.shadowBlur = reduced ? 0 : 36 * scale;
        c.beginPath();
        c.moveTo(-48 * scale, -18 * scale);
        c.lineTo(-51 * scale, -43 * scale);
        c.lineTo(-29 * scale, -57 * scale);
        c.lineTo(-8 * scale, -70 * scale);
        c.lineTo(17 * scale, -64 * scale);
        c.lineTo(37 * scale, -48 * scale);
        c.lineTo(57 * scale, -22 * scale);
        c.lineTo(61 * scale, 5 * scale);
        c.lineTo(47 * scale, 30 * scale);
        c.lineTo(25 * scale, 52 * scale);
        c.lineTo(-1 * scale, 58 * scale);
        c.lineTo(-27 * scale, 48 * scale);
        c.lineTo(-50 * scale, 29 * scale);
        c.lineTo(-61 * scale, 5 * scale);
        c.closePath();
        c.fill(); c.stroke();
        c.shadowBlur = 0;

        // Тёмные сколы и кратеры на поверхности.
        c.fillStyle = "rgba(28,18,17,.55)";
        c.strokeStyle = "rgba(238,190,145,.52)";
        c.lineWidth = Math.max(0.8, 1.3 * scale);
        c.beginPath(); c.ellipse(-21 * scale, -23 * scale, 13 * scale, 8 * scale, -0.42, 0, Math.PI * 2); c.fill(); c.stroke();
        c.beginPath(); c.ellipse(23 * scale, 17 * scale, 10 * scale, 7 * scale, 0.35, 0, Math.PI * 2); c.fill(); c.stroke();
        c.beginPath(); c.ellipse(-9 * scale, 35 * scale, 7 * scale, 5 * scale, -0.2, 0, Math.PI * 2); c.fill(); c.stroke();

        // Крупные сколотые грани, чтобы астероид читался как объёмная глыба, а не плоская клякса.
        c.save();
        c.globalAlpha *= reduced ? 0.34 : 0.78;
        c.fillStyle = "#a67b5d";
        c.beginPath();
        c.moveTo(-48 * scale, -18 * scale);
        c.lineTo(-29 * scale, -57 * scale);
        c.lineTo(-8 * scale, -70 * scale);
        c.lineTo(-2 * scale, -31 * scale);
        c.lineTo(-24 * scale, -6 * scale);
        c.closePath(); c.fill();
        c.fillStyle = "#4b332b";
        c.beginPath();
        c.moveTo(-2 * scale, -31 * scale);
        c.lineTo(-8 * scale, -70 * scale);
        c.lineTo(17 * scale, -64 * scale);
        c.lineTo(37 * scale, -48 * scale);
        c.lineTo(19 * scale, -12 * scale);
        c.closePath(); c.fill();
        c.fillStyle = "#87604a";
        c.beginPath();
        c.moveTo(19 * scale, -12 * scale);
        c.lineTo(37 * scale, -48 * scale);
        c.lineTo(57 * scale, -22 * scale);
        c.lineTo(61 * scale, 5 * scale);
        c.lineTo(25 * scale, 22 * scale);
        c.closePath(); c.fill();
        c.fillStyle = "#30221f";
        c.beginPath();
        c.moveTo(-24 * scale, -6 * scale);
        c.lineTo(19 * scale, -12 * scale);
        c.lineTo(25 * scale, 22 * scale);
        c.lineTo(-1 * scale, 58 * scale);
        c.lineTo(-27 * scale, 48 * scale);
        c.closePath(); c.fill();
        c.fillStyle = "#6a493b";
        c.beginPath();
        c.moveTo(25 * scale, 22 * scale);
        c.lineTo(61 * scale, 5 * scale);
        c.lineTo(47 * scale, 30 * scale);
        c.lineTo(25 * scale, 52 * scale);
        c.lineTo(-1 * scale, 58 * scale);
        c.closePath(); c.fill();
        c.strokeStyle = "rgba(255,218,170,.42)";
        c.lineWidth = Math.max(0.8, 1.2 * scale);
        c.beginPath();
        c.moveTo(-29 * scale, -57 * scale); c.lineTo(-24 * scale, -6 * scale); c.lineTo(-27 * scale, 48 * scale);
        c.moveTo(-8 * scale, -70 * scale); c.lineTo(-2 * scale, -31 * scale); c.lineTo(19 * scale, -12 * scale);
        c.moveTo(37 * scale, -48 * scale); c.lineTo(19 * scale, -12 * scale); c.lineTo(25 * scale, 22 * scale);
        c.stroke();
        c.restore();

        // Раскалённые трещины, будто порода начинает плавиться от входа в атмосферу.
        c.lineCap = "round";
        c.strokeStyle = "rgba(255,83,38," + (0.72 * flicker) + ")";
        c.lineWidth = 4.2 * scale;
        c.beginPath();
        c.moveTo(-31 * scale, -49 * scale);
        c.lineTo(-15 * scale, -20 * scale);
        c.lineTo(-28 * scale, 4 * scale);
        c.lineTo(-5 * scale, 18 * scale);
        c.lineTo(3 * scale, 46 * scale);
        c.moveTo(12 * scale, -56 * scale);
        c.lineTo(23 * scale, -31 * scale);
        c.lineTo(13 * scale, -9 * scale);
        c.lineTo(35 * scale, 7 * scale);
        c.stroke();
        c.strokeStyle = "rgba(255,222,154," + (0.88 * flicker) + ")";
        c.lineWidth = 1.35 * scale;
        c.beginPath();
        c.moveTo(-31 * scale, -49 * scale);
        c.lineTo(-15 * scale, -20 * scale);
        c.lineTo(-28 * scale, 4 * scale);
        c.lineTo(-5 * scale, 18 * scale);
        c.lineTo(3 * scale, 46 * scale);
        c.moveTo(12 * scale, -56 * scale);
        c.lineTo(23 * scale, -31 * scale);
        c.lineTo(13 * scale, -9 * scale);
        c.lineTo(35 * scale, 7 * scale);
        c.stroke();

        if (rage.meteorAbsorbing && absorbProgress > 0.015) {
            var crackAlpha = Math.max(0, Math.min(1, absorbProgress * 1.65));
            c.globalAlpha *= crackAlpha;
            c.strokeStyle = "rgba(255,250,224,.98)";
            c.shadowColor = "#d9f7ff";
            c.shadowBlur = reduced ? 0 : 18 * scale;
            c.lineWidth = Math.max(1.6, 2.8 * scale);
            c.beginPath();
            c.moveTo(-45 * scale, -24 * scale);
            c.lineTo(-15 * scale, -8 * scale);
            c.lineTo(-5 * scale, 14 * scale);
            c.lineTo(18 * scale, 28 * scale);
            c.moveTo(9 * scale, -62 * scale);
            c.lineTo(4 * scale, -28 * scale);
            c.lineTo(28 * scale, -5 * scale);
            c.lineTo(49 * scale, 8 * scale);
            c.moveTo(-48 * scale, 17 * scale);
            c.lineTo(-18 * scale, 30 * scale);
            c.lineTo(-8 * scale, 57 * scale);
            c.stroke();
            c.shadowBlur = 0;
        }

        c.restore();
    }
    function ls2DrawRageMeteorFragments(c, rage, reduced) {
        if (!rage || !Array.isArray(rage.meteorFragments) || !rage.meteorFragments.length) return;
        for (var i = 0; i < rage.meteorFragments.length; i++) {
            var fragment = rage.meteorFragments[i];
            var alpha = Math.max(0, Math.min(1, Number(fragment.alpha)));
            if (alpha <= 0.015) continue;
            var size = Math.max(2, Number(fragment.size) || 8);
            c.save();
            c.translate(fragment.x, fragment.y);
            c.rotate(fragment.rotation || 0);
            c.globalAlpha *= alpha;
            c.shadowColor = "#ff9b5b";
            c.shadowBlur = reduced ? 0 : 13;
            c.fillStyle = fragment.color || "#80533f";
            c.strokeStyle = "rgba(255,220,176,.82)";
            c.lineWidth = Math.max(1.1, size * 0.09);
            c.beginPath();
            if (fragment.shape === 0) {
                c.moveTo(-size, -size * 0.28);
                c.lineTo(-size * 0.42, -size);
                c.lineTo(size * 0.62, -size * 0.72);
                c.lineTo(size, size * 0.18);
                c.lineTo(size * 0.12, size);
                c.lineTo(-size * 0.82, size * 0.48);
            } else if (fragment.shape === 1) {
                c.moveTo(-size * 0.92, -size * 0.12);
                c.lineTo(-size * 0.12, -size);
                c.lineTo(size, -size * 0.38);
                c.lineTo(size * 0.72, size * 0.68);
                c.lineTo(-size * 0.35, size * 0.9);
            } else if (fragment.shape === 2) {
                c.moveTo(-size * 0.78, -size * 0.58);
                c.lineTo(size * 0.05, -size);
                c.lineTo(size, -size * 0.08);
                c.lineTo(size * 0.45, size);
                c.lineTo(-size, size * 0.36);
            } else {
                c.moveTo(-size, -size * 0.05);
                c.lineTo(-size * 0.3, -size * 0.92);
                c.lineTo(size * 0.8, -size * 0.52);
                c.lineTo(size, size * 0.42);
                c.lineTo(-size * 0.12, size);
                c.closePath();
            }
            c.closePath();
            c.fill();
            c.stroke();
            c.shadowBlur = 0;
            c.fillStyle = "rgba(255,213,162,.42)";
            c.beginPath();
            c.moveTo(-size * 0.45, -size * 0.22);
            c.lineTo(-size * 0.08, -size * 0.7);
            c.lineTo(size * 0.58, -size * 0.42);
            c.lineTo(size * 0.08, size * 0.12);
            c.closePath();
            c.fill();
            if (!reduced) {
                c.strokeStyle = "rgba(255,143,76,.92)";
                c.lineWidth = Math.max(1, size * 0.07);
                c.beginPath();
                c.moveTo(-size * 0.18, size * 0.35);
                c.lineTo(size * 0.08, size * 0.08);
                c.lineTo(size * 0.42, -size * 0.24);
                c.stroke();
            }
            c.restore();
        }
    }

    function ls2DrawRageWaystarCracks(c, x, y, size, level, frame, reduced) {
        var amount = Math.max(0, Math.min(1, Number(level) || 0));
        if (amount <= 0.015) return;
        var scale = Math.max(0.65, size / 28);
        var paths = [
            [[-3,-8],[-8,-3],[-5,2],[-12,9]], [[2,-5],[6,-10],[11,-7],[13,-13]],
            [[1,0],[7,4],[5,10],[11,14]], [[-7,1],[-2,5],[-4,11],[1,15]],
            [[-1,-1],[-5,-5],[-10,-7],[-14,-12]], [[3,2],[0,7],[4,11],[3,16]]
        ];
        c.save(); c.translate(x,y);
        c.rotate(Math.sin(frame * 0.41) * (amount > 0.7 ? 0.055 : 0.018));
        c.scale(scale,scale);
        var shown = Math.max(1,Math.ceil(paths.length * amount));
        for (var i=0;i<shown;i++) {
            c.beginPath(); c.moveTo(paths[i][0][0],paths[i][0][1]);
            for(var p=1;p<paths[i].length;p++) c.lineTo(paths[i][p][0],paths[i][p][1]);
            c.strokeStyle="rgba(13,54,83,.92)"; c.lineWidth=4.2;
            c.lineCap="round"; c.lineJoin="round"; c.shadowColor="#a8eaff";
            c.shadowBlur=reduced?0:10+amount*8; c.stroke();
            c.strokeStyle=i%2?"#f5fdff":"#c5f0ff"; c.lineWidth=1.65+amount*.65;
            c.shadowBlur=reduced?0:5; c.stroke();
        }
        c.restore();
    }

    function ls2DrawRageWaystarFragments(c, rage, reduced) {
        if (!rage || !Array.isArray(rage.waystarFragments)) return;
        for(var i=0;i<rage.waystarFragments.length;i++){
            var piece=rage.waystarFragments[i];
            var alpha=Math.max(0,Math.min(1,piece.life/Math.max(1,piece.maxLife)));
            if(alpha<=.01)continue;
            var size=Math.max(2,Number(piece.size)||5);
            c.save(); c.translate(piece.x,piece.y); c.rotate(piece.rotation||0);
            c.globalAlpha*=alpha; c.shadowColor="#9ce5ff"; c.shadowBlur=reduced?0:12;
            c.fillStyle=piece.color||"#d9f7ff"; c.strokeStyle="rgba(255,255,255,.92)";
            c.lineWidth=Math.max(.8,size*.13); c.beginPath();
            if(piece.shape===0){c.moveTo(0,-size);c.lineTo(size*.82,size*.2);c.lineTo(size*.14,size*.78);c.lineTo(-size*.38,size*.12);}
            else if(piece.shape===1){c.moveTo(-size,-size*.18);c.lineTo(size*.12,-size);c.lineTo(size,size*.28);c.lineTo(-size*.22,size*.72);}
            else if(piece.shape===2){c.moveTo(-size*.8,-size*.5);c.lineTo(size,-size*.2);c.lineTo(size*.28,size);c.lineTo(-size*.35,size*.42);}
            else{c.moveTo(0,-size);c.lineTo(size*.7,0);c.lineTo(0,size);c.lineTo(-size*.7,0);}
            c.closePath();c.fill();c.stroke();c.restore();
        }
    }

    function ls2DrawRageWaystar(c, rage, reduced) {
        if (!rage || !rage.waystarVisible || rage.waystarPhase === "absent" ||
            rage.waystarPhase === "gone") return;
        var x=Number(rage.waystarX)||200, y=Number(rage.waystarY)||350;
        var breaking=rage.waystarPhase==="breaking";
        var holding=rage.waystarPhase==="holding"||rage.waystarPhase==="absorbing";
        var breakProgress=breaking?Math.max(0,Math.min(1,rage.waystarBreakFrame/Math.max(1,rage.waystarBreakDuration))):0;
        var alpha=breaking?Math.max(0,1-breakProgress):
            (rage.waystarPhase==="vanish"?Math.max(0,Number(rage.waystarAlpha)||0):1);
        if(alpha<=.01)return;
        var pulse=1+Math.sin(rage.elapsedFrames*(holding?.22:.16))*(holding?.13:.08);
        var entering=rage.waystarPhase==="entrance";
        var entranceProgress=entering?Math.max(0,Math.min(1,rage.waystarEntranceFrame/Math.max(1,rage.waystarEntranceDuration))):1;
        var vanishProgress=rage.waystarPhase==="vanish"?Math.max(0,Math.min(1,rage.waystarVanishFrame/48)):0;
        var size=breaking?30-breakProgress*5:(holding?31+Math.sin(rage.meteorHoldFrame*.34)*3.4:
            (rage.waystarPhase==="vanish"?Math.max(10,23*(1-vanishProgress*.58)):(entering?29+entranceProgress*3:28)));
        var shakeX=holding?Math.sin(rage.meteorHoldFrame*.42)*(1+rage.waystarCrackLevel*2.8):0;
        var shakeY=holding?Math.cos(rage.meteorHoldFrame*.48)*(1+rage.waystarCrackLevel*3.4):0;
        c.save(); c.globalAlpha*=alpha;
        if(entering){
            var tx=rage.waystarEntryX+(x-rage.waystarEntryX)*.58;
            var ty=rage.waystarEntryY+(y-rage.waystarEntryY)*.58;
            c.globalAlpha*=.82;c.strokeStyle="rgba(203,244,255,"+(.65-entranceProgress*.23)+")";
            c.lineWidth=3.5;c.shadowColor="#8bdfff";c.shadowBlur=reduced?0:18;
            c.beginPath();c.moveTo(rage.waystarEntryX,rage.waystarEntryY);
            c.quadraticCurveTo(tx-18,ty-28,x,y);c.stroke();c.shadowBlur=0;c.globalAlpha/=.82;
        }
        var ar=holding?125:(breaking?96:82);
        var aura=c.createRadialGradient(x,y,2,x,y,ar*pulse);
        aura.addColorStop(0,holding?"rgba(255,255,255,.96)":(breaking?"rgba(234,250,255,.88)":(entering?"rgba(220,249,255,.82)":"rgba(179,237,255,.62)")));
        aura.addColorStop(.42,holding?"rgba(125,220,255,.58)":"rgba(85,187,255,.24)");
        aura.addColorStop(1,"rgba(85,187,255,0)");
        c.fillStyle=aura;c.beginPath();c.arc(x,y,ar*pulse,0,Math.PI*2);c.fill();
        c.strokeStyle=holding?"rgba(239,252,255,.96)":"rgba(185,238,255,.58)";
        c.lineWidth=holding?2.8:1.5;
        for(var orbit=0;orbit<(reduced?1:3);orbit++){
            c.save();c.translate(x,y);c.rotate(rage.elapsedFrames*(orbit%2?-.025:.022)+orbit*.9);
            c.beginPath();c.ellipse(0,0,size*(1.8+orbit*.42),size*(.72+orbit*.17),orbit*.42,0,Math.PI*2);
            c.stroke();c.restore();
        }
        if((rage.waystarPhase==="intercept"||holding)&&rage.meteor){
            c.globalAlpha*=holding?.96:.54;c.strokeStyle=holding?"#f2fdff":"#b8ecff";
            c.lineWidth=holding?3.6:2.2;c.shadowColor="#8bdfff";c.shadowBlur=reduced?0:(holding?24:12);
            var beams=reduced?2:7;
            for(var beam=0;beam<beams;beam++){
                var off=(beam-(beams-1)*.5)*(holding?12:17);
                var wave=Math.sin(rage.elapsedFrames*.12+beam)*(holding?42:28);
                c.beginPath();c.moveTo(rage.meteor.x+off,rage.meteor.y+off*.3);
                c.quadraticCurveTo((rage.meteor.x+x)*.5+wave,(rage.meteor.y+y)*.5-32-beam*7,x+off*.22,y);
                c.stroke();
            }
            if(holding){
                c.strokeStyle="rgba(255,255,255,.96)";c.lineWidth=2.2;
                c.beginPath();c.ellipse(x,y-25,45+Math.sin(rage.meteorHoldFrame*.2)*8,12+Math.sin(rage.meteorHoldFrame*.17)*3,0,0,Math.PI*2);c.stroke();
                c.strokeStyle="rgba(135,220,255,.78)";c.lineWidth=1.3;
                c.beginPath();c.ellipse(x,y-25,62+Math.cos(rage.meteorHoldFrame*.15)*7,17,0,0,Math.PI*2);c.stroke();
            }
            c.shadowBlur=0;
        }
        c.restore();
        // Draw the existing in-game Waystar model, not a replacement sprite.
        c.save();c.translate(x+shakeX,y+shakeY);
        c.rotate(holding?Math.sin(rage.meteorHoldFrame*.34)*(.025+rage.waystarCrackLevel*.075):(breaking?Math.sin(rage.waystarBreakFrame*.7)*.11:0));
        c.translate(-(x+shakeX),-(y+shakeY));
        var drawn=false;
        if(typeof window.MBDrawWaystarCompanion==="function"){
            try{drawn=window.MBDrawWaystarCompanion(x+shakeX,y+shakeY,size,c,alpha)!==false;}
            catch(e){console.error("[LS PRIME RAGE] Waystar draw error:",e);}
        }
        if(!drawn){
            c.save();c.translate(x+shakeX,y+shakeY);c.rotate(rage.elapsedFrames*(holding?.035:.012));
            c.shadowColor="#a8eaff";c.shadowBlur=reduced?0:22;c.fillStyle=holding?"#f5fdff":"#bceeff";
            c.strokeStyle="#fff";c.lineWidth=2.5;c.beginPath();
            for(var p=0;p<16;p++){var a=-Math.PI/2+p*Math.PI/8,rr=p%2===0?size:size*.38,px=Math.cos(a)*rr,py=Math.sin(a)*rr;if(!p)c.moveTo(px,py);else c.lineTo(px,py);}
            c.closePath();c.fill();c.stroke();c.shadowBlur=0;c.fillStyle="#fff";c.beginPath();c.arc(0,0,size*.28,0,Math.PI*2);c.fill();c.restore();
        }
        if(rage.waystarCrackLevel>.015&&!breaking)
            ls2DrawRageWaystarCracks(c,x+shakeX,y+shakeY,size,rage.waystarCrackLevel,rage.meteorHoldFrame,reduced);
        else if(breaking) ls2DrawRageWaystarCracks(c,x+shakeX,y+shakeY,size,1,rage.waystarBreakFrame,reduced);
        c.restore();
    }
    function ls2DrawRagePlayerReaction(c, rage, reduced) {
        if (!rage || !rage.playerReactionActive) return;
        var x = Number(rage.playerReactionX) || 200;
        var y = Number(rage.playerReactionY) || 397;
        var phase = Math.min(1, rage.playerReactionFrames / 24);
        var fade = Math.min(1, (rage.playerReactionDuration - rage.playerReactionFrames) / 22);
        var pulse = 1 + Math.sin(rage.playerReactionFrames * 0.32) * 0.12;
        c.save();
        c.globalAlpha = Math.max(0, fade);
        c.strokeStyle = "rgba(219,248,255,.86)";
        c.lineWidth = 2.2;
        c.beginPath();
        c.arc(x, y - 25, 22 + phase * 32 * pulse, 0, Math.PI * 2);
        c.stroke();
        if (!reduced) {
            for (var ray = 0; ray < 8; ray++) {
                var angle = ray * Math.PI / 4 + rage.playerReactionFrames * 0.025;
                var inner = 27 + phase * 17;
                var outer = inner + 13 + (ray % 3) * 5;
                c.beginPath();
                c.moveTo(x + Math.cos(angle) * inner, y - 25 + Math.sin(angle) * inner);
                c.lineTo(x + Math.cos(angle) * outer, y - 25 + Math.sin(angle) * outer);
                c.stroke();
            }
        }
        c.fillStyle = "rgba(4,13,22,.9)";
        c.strokeStyle = "rgba(190,238,255,.88)";
        c.lineWidth = 1.5;
        c.fillRect(17, 447, 366, 36);
        c.strokeRect(17, 447, 366, 36);
        c.fillStyle = "#effcff";
        c.font = "900 11px Arial,sans-serif";
        c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText(rage.playerReactionText || "ЧТО?!", 200, 465, 348);
        c.restore();
    }

    window.MBLivingStoneSuperRageReflectBullet = function (bullet) {
        if (!ls2RageFinale || !ls2RageFinale.active || !bullet ||
            typeof livingStoneBoss === "undefined") return false;
        var dx = Number(bullet.x) - livingStoneBoss.x;
        var dy = Number(bullet.y) - livingStoneBoss.y;
        var distance = Math.hypot(dx, dy);
        var radius = (Number(livingStoneBoss.size) || 44) + Math.max(3, Number(bullet.size) || 4) + 7;
        if (!(distance < radius)) return false;
        var nx = distance > 0.001 ? dx / distance : 0;
        var ny = distance > 0.001 ? dy / distance : -1;
        var vx = Number(bullet.vx) || 0;
        var vy = Number(bullet.vy) || 0;
        var dot = vx * nx + vy * ny;
        if (dot < 0) {
            bullet.vx = vx - 2 * dot * nx;
            bullet.vy = vy - 2 * dot * ny;
        } else if (Math.hypot(vx, vy) < 0.01) {
            bullet.vx = nx * 9;
            bullet.vy = ny * 9;
        }
        bullet.x = livingStoneBoss.x + nx * (radius + 3);
        bullet.y = livingStoneBoss.y + ny * (radius + 3);
        bullet.homing = false;
        bullet.homingSpeed = 0;
        bullet.__mbLS2RageBounceCount = (Number(bullet.__mbLS2RageBounceCount) || 0) + 1;
        if (typeof spawnLivingStoneParticles === "function") {
            spawnLivingStoneParticles(bullet.x, bullet.y, ls2ReduceEffects ? 2 : 6, "#ffb18c", 3);
        }
        if (typeof playArenaSound === "function") playArenaSound(180, "triangle", 0.035, 0.035);
        return true;
    };
    window.MBDrawLivingStoneSuperRageFinale = function (c) {
        var rage = ls2RageFinale;
        if (!rage || !rage.active || !c) return;
        var reduced = ls2ReduceEffects;
        var pulse = 1 + Math.sin(rage.auraPulse) * 0.08;
        c.save();
        var aura = c.createRadialGradient(200, 108, 4, 200, 108, 170 * pulse);
        aura.addColorStop(0, "rgba(255,95,45,.38)");
        aura.addColorStop(0.38, "rgba(220,35,24,.20)");
        aura.addColorStop(1, "rgba(100,5,4,0)");
        c.fillStyle = aura;
        c.beginPath();
        c.arc(200, 108, 170 * pulse, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = "rgba(255,100,58,.72)";
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(200, 108, 77 + Math.sin(rage.auraPulse * 0.7) * 7 +
            (Number(rage.bossAbsorbPulse) || 0) * 8, 0, Math.PI * 2);
        c.stroke();
        if ((Number(rage.bossAbsorbPulse) || 0) > 0.08) {
            c.strokeStyle = "rgba(255,226,181," + Math.min(0.8, rage.bossAbsorbPulse * 0.48) + ")";
            c.lineWidth = 3;
            c.beginPath();
            c.arc(200, 108, 52 + rage.bossAbsorbPulse * 16, 0, Math.PI * 2);
            c.stroke();
        }
        if (!reduced) {
            c.strokeStyle = "rgba(255,72,40,.56)";
            c.lineWidth = 2;
            for (var ray = 0; ray < 14; ray++) {
                var angle = rage.auraPulse * 0.18 + ray * Math.PI * 2 / 14;
                var inner = 60 + Math.sin(rage.auraPulse + ray) * 10;
                var outer = 112 + (ray % 4) * 16;
                c.beginPath();
                c.moveTo(200 + Math.cos(angle) * inner, 108 + Math.sin(angle) * inner);
                c.lineTo(200 + Math.cos(angle + 0.035) * outer, 108 + Math.sin(angle + 0.035) * outer);
                c.stroke();
            }
        }
        c.restore();

        if (rage.phase === "waystar_cinematic" || rage.phase === "waystar_break") {
            c.save();
            c.fillStyle = "rgba(0,7,18,.16)"; c.fillRect(0,0,400,500);
            var fx = Number(rage.waystarX) || 200, fy = Number(rage.waystarY) || 300;
            var focus = c.createRadialGradient(fx,fy,14,fx,fy,190);
            focus.addColorStop(0,"rgba(110,205,255,.10)");
            focus.addColorStop(1,"rgba(0,0,0,0)");
            c.fillStyle=focus;c.fillRect(0,0,400,500);c.restore();
        }

        if (rage.meteor && !rage.meteorImpacted && !reduced) {
            var warningPulse = 0.5 + Math.abs(Math.sin(rage.meteor.frame * 0.19)) * 0.5;
            c.save(); c.globalAlpha = 0.22 + warningPulse * 0.25;
            c.strokeStyle = "#ff7047"; c.lineWidth = 2;
            c.setLineDash([7, 7]); c.beginPath(); c.moveTo(rage.meteor.x, 212); c.lineTo(rage.meteor.x, 420); c.stroke(); c.setLineDash([]);
            c.fillStyle = "rgba(255,88,48,.1)"; c.beginPath(); c.ellipse(rage.meteor.x, 420, 54 + warningPulse * 12, 18, 0, 0, Math.PI * 2); c.fill();
            c.restore();
        }
        ls2DrawRageMeteor(c, rage, reduced);
        ls2DrawRageMeteorFragments(c, rage, reduced);
        ls2DrawRageFx(c, rage, reduced);
        ls2DrawRageWaystar(c, rage, reduced);
        ls2DrawRageWaystarFragments(c, rage, reduced);
        ls2DrawRagePlayerReaction(c, rage, reduced);
        if (rage.meteorDustFrames > 0 && rage.meteorImpacted) {
            var dustProgress = 1 - rage.meteorDustFrames / 108;
            c.save();
            c.globalAlpha = (rage.meteorDustFrames / 108) * (reduced ? 0.2 : 0.38);
            c.fillStyle = "#9d7c68";
            var dustCloudCount = reduced ? 2 : 6;
            for (var dustCloud = 0; dustCloud < dustCloudCount; dustCloud++) {
                var dustSide = dustCloud - (dustCloudCount - 1) * 0.5;
                var dustWave = Math.sin(dustProgress * 2.7 + dustCloud * 1.6);
                c.beginPath();
                c.ellipse(rage.meteorImpactX + dustSide * (12 + dustProgress * 24) + dustWave * 7,
                    416 - dustProgress * (22 + (dustCloud % 3) * 8),
                    18 + dustProgress * 28, 9 + dustProgress * 13,
                    dustSide * 0.12, 0, Math.PI * 2);
                c.fill();
            }
            c.restore();
        }
        var craterFade = rage.meteorImpacted
            ? Math.max(0, 1 - (Number(rage.meteorImpactAgeFrames) || 0) /
                Math.max(1, Number(rage.meteorImpactFadeFrames) || 420)) : 0;
        if (craterFade > 0.01) {
            c.save();
            c.globalAlpha = craterFade;
            var craterGlow = c.createRadialGradient(rage.meteorImpactX, 422, 3,
                rage.meteorImpactX, 422, 88);
            craterGlow.addColorStop(0, "rgba(255,111,47,.28)");
            craterGlow.addColorStop(0.58, "rgba(98,40,27,.34)");
            craterGlow.addColorStop(1, "rgba(20,13,14,0)");
            c.fillStyle = craterGlow;
            c.fillRect(rage.meteorImpactX - 95, 390, 190, 70);
            c.fillStyle = "rgba(20,14,15,.86)";
            c.beginPath(); c.ellipse(rage.meteorImpactX, 425, 60, 13, 0, 0, Math.PI * 2); c.fill();
            c.strokeStyle = "rgba(255,125,67,.84)"; c.lineWidth = 2.2;
            c.beginPath(); c.ellipse(rage.meteorImpactX, 421, 68, 15, 0, 0, Math.PI * 2); c.stroke();
            c.strokeStyle = "rgba(255,210,147,.48)"; c.lineWidth = 1;
            c.beginPath(); c.ellipse(rage.meteorImpactX, 424, 46, 8, 0, 0, Math.PI * 2); c.stroke();
            c.restore();
        }
        if (rage.dialogueIndex < rage.dialogueLines.length) {
            var dialogue = rage.dialogueLines[rage.dialogueIndex] || "";
            window.__mbLS2RageDialogueCanvasDrawn = true;
            c.save();
            var wrappedLines = [], dialogueWords = dialogue.split(/\s+/), dialogueLine = "";
            c.font = "900 11px Arial,sans-serif";
            for (var wi = 0; wi < dialogueWords.length; wi++) {
                var candidate = dialogueLine ? dialogueLine + " " + dialogueWords[wi] : dialogueWords[wi];
                if (dialogueLine && c.measureText(candidate).width > 338) {
                    wrappedLines.push(dialogueLine);
                    dialogueLine = dialogueWords[wi];
                } else dialogueLine = candidate;
            }
            if (dialogueLine) wrappedLines.push(dialogueLine);
            // The dialogue box grows to fit long lines instead of clipping them.
            var lineHeight = 15;
            var boxHeight = Math.min(126, 27 + wrappedLines.length * lineHeight);
            var boxY = 245;
            c.fillStyle = "rgba(10,3,5,.96)";
            c.fillRect(13, boxY, 374, boxHeight);
            c.strokeStyle = "#ff704c"; c.lineWidth = 2;
            c.strokeRect(13, boxY, 374, boxHeight);
            c.fillStyle = "rgba(255,110,74,.18)";
            c.fillRect(15, boxY + 2, 370, 17);
            var rageSpeaker = String(rage.dialogueSpeakers[rage.dialogueIndex] || "СУПЕР ЖИВОЙ КАМЕНЬ ПРАЙМ");
            c.fillStyle = rageSpeaker.indexOf("ЗВЕЗДА") >= 0 ? "#bfeeff" :
                (rageSpeaker === "ГЕРОЙ" ? "#ffe39b" : "#ffb18f");
            c.font = "900 9px Arial,sans-serif";
            c.textAlign = "left"; c.textBaseline = "middle";
            c.fillText(rageSpeaker, 22, boxY + 10);
            c.textAlign = "right";
            c.fillText((rage.dialogueIndex + 1) + " / " + rage.dialogueLines.length, 378, boxY + 10);
            c.fillStyle = "#fff0e7";
            c.font = "900 11px Arial,sans-serif";
            c.textAlign = "center";
            var textBlockHeight = wrappedLines.length * lineHeight;
            var textStartY = boxY + 22 + Math.max(0, (boxHeight - 22 - textBlockHeight) / 2) + lineHeight * 0.5;
            for (var li = 0; li < wrappedLines.length; li++) {
                c.fillText(wrappedLines[li], 200, textStartY + li * lineHeight);
            }
            c.restore();
        }
        if (rage.phase === "qte") {
            var seconds = Math.max(0, rage.qteFramesLeft / 60);
            var progressRatio = Math.max(0, Math.min(1, rage.clicks / 100));
            c.save();
            c.fillStyle = "rgba(9,4,7,.94)";
            c.fillRect(15, 16, 370, 56);
            c.strokeStyle = "#ff704d";
            c.lineWidth = 1.8;
            c.strokeRect(15, 16, 370, 56);
            c.fillStyle = "#fff0e8";
            c.font = "900 14px Arial,sans-serif";
            c.textAlign = "center";
            c.textBaseline = "middle";
            c.fillText("ПОПАДАНИЯ: " + rage.clicks + " / 100", 200, 34);
            c.fillStyle = "#ffb39a";
            c.font = "900 12px Arial,sans-serif";
            c.fillText("ВРЕМЯ: " + seconds.toFixed(1) + "с", 200, 55);
            c.fillStyle = "rgba(255,255,255,.15)";
            c.fillRect(28, 78, 344, 6);
            c.fillStyle = "#ff6545";
            c.fillRect(28, 78, 344 * progressRatio, 6);
            if (rage.heartAttackPose === "punch") {
                var heartX = typeof livingStonePlayer !== "undefined" ? livingStonePlayer.x : 200;
                var heartY = typeof livingStonePlayer !== "undefined" ? livingStonePlayer.y : 164;
                var swooshAlpha = 0.35 + Math.abs(Math.sin(rage.heartComboFrame * 0.75)) * 0.4;
                c.save();
                c.globalAlpha = swooshAlpha;
                c.strokeStyle = "#fff0d2";
                c.lineWidth = 2.2;
                for (var swoosh = 0; swoosh < 3; swoosh++) {
                    var sx = heartX + (swoosh - 1) * 5;
                    c.beginPath();
                    c.moveTo(sx, heartY - 5);
                    c.quadraticCurveTo(200 + (swoosh - 1) * 9, 150, 200 + (swoosh - 1) * 10, 137);
                    c.stroke();
                }
                c.restore();
            }
            for (var absorptionIndex = 0; absorptionIndex < rage.absorptionEffects.length; absorptionIndex++) {
                var absorbed = rage.absorptionEffects[absorptionIndex];
                var absorptionProgress = 1 - absorbed.life / absorbed.maxLife;
                var absorptionRadius = absorbed.radius + absorptionProgress * 43;
                c.save();
                c.globalAlpha = Math.max(0, absorbed.life / absorbed.maxLife) * 0.92;
                c.strokeStyle = absorptionIndex % 2 === 0 ? "#ffe2aa" : "#ff7651";
                c.lineWidth = 2.5 - absorptionProgress * 1.4;
                c.beginPath();
                c.arc(absorbed.x, absorbed.y, absorptionRadius, 0, Math.PI * 2);
                c.stroke();
                c.strokeStyle = "rgba(255,236,197,.75)";
                c.lineWidth = 1.1;
                c.beginPath();
                c.arc(absorbed.x, absorbed.y, absorptionRadius * 0.62,
                    absorbed.angle, absorbed.angle + Math.PI * 1.45);
                c.stroke();
                c.restore();
            }
            for (var targetIndex = 0; targetIndex < rage.targets.length; targetIndex++) {
                var target = rage.targets[targetIndex];
                var targetPulse = 1 + Math.sin(rage.elapsedFrames * 0.22 + target.pulse) * 0.12;
                c.save();
                c.translate(target.x, target.y);
                c.shadowColor = "#ff704c";
                c.shadowBlur = reduced ? 0 : 16;
                c.strokeStyle = "#fff0e7";
                c.lineWidth = 2.2;
                c.beginPath();
                c.arc(0, 0, target.radius * 1.55 * targetPulse, 0, Math.PI * 2);
                c.stroke();
                c.fillStyle = "rgba(255,86,56,.22)";
                c.beginPath();
                c.arc(0, 0, target.radius * targetPulse, 0, Math.PI * 2);
                c.fill();
                c.strokeStyle = "#ffb28e";
                c.lineWidth = 1.7;
                c.beginPath();
                c.moveTo(-target.radius * 0.72, 0);
                c.lineTo(target.radius * 0.72, 0);
                c.moveTo(0, -target.radius * 0.72);
                c.lineTo(0, target.radius * 0.72);
                c.stroke();
                c.fillStyle = "#ffffff";
                c.font = "900 13px Arial,sans-serif";
                c.textAlign = "center";
                c.textBaseline = "middle";
                c.fillText(String(target.slot + 1), 0, 0.5);
                c.restore();
            }
            for (var hi = 0; hi < rage.hitEffects.length; hi++) {
                var hit = rage.hitEffects[hi];
                var hitProgress = 1 - hit.life / hit.maxLife;
                c.save();
                c.globalAlpha = Math.max(0, hit.life / hit.maxLife);
                c.strokeStyle = "#fff1dc";
                c.lineWidth = 2;
                for (var hs = 0; hs < 8; hs++) {
                    var ha = hit.angle + hs * Math.PI / 4;
                    c.beginPath();
                    c.moveTo(hit.x + Math.cos(ha) * (5 + hitProgress * 3),
                        hit.y + Math.sin(ha) * (5 + hitProgress * 3));
                    c.lineTo(hit.x + Math.cos(ha) * (17 + hitProgress * 15),
                        hit.y + Math.sin(ha) * (17 + hitProgress * 15));
                    c.stroke();
                }
                c.restore();
            }
            if (rage.qteDialogueTimer > 0 && rage.qteDialogue) {
                c.save();
                c.fillStyle = "rgba(16,5,7,.9)";
                c.fillRect(17, 431, 366, 48);
                c.strokeStyle = "#ff805e";
                c.lineWidth = 1.3;
                c.strokeRect(17, 431, 366, 48);
                c.fillStyle = "#ffe5d8";
                c.font = "900 11px Arial,sans-serif";
                c.textAlign = "center";
                c.textBaseline = "middle";
                var barkWords = rage.qteDialogue.split(" "), barkLines = [], barkLine = "";
                for (var barkWord = 0; barkWord < barkWords.length; barkWord++) {
                    var barkCandidate = barkLine ? barkLine + " " + barkWords[barkWord] : barkWords[barkWord];
                    if (barkLine && c.measureText(barkCandidate).width > 340) {
                        barkLines.push(barkLine);
                        barkLine = barkWords[barkWord];
                    } else barkLine = barkCandidate;
                }
                if (barkLine) barkLines.push(barkLine);
                for (var barkLineIndex = 0; barkLineIndex < Math.min(2, barkLines.length); barkLineIndex++) {
                    c.fillText(barkLines[barkLineIndex], 200, barkLines.length > 1 ? 446 + barkLineIndex * 16 : 455);
                }
                c.restore();
            } else {
                c.fillStyle = "#ffe0d4";
                c.font = "900 11px Arial,sans-serif";
                c.textAlign = "center";
                c.fillText("СЕРДЦЕ АТАКУЕТ · ПОГЛОЩЕНО УДАРОВ: " + rage.heartComboCount, 200, 455);
            }
            c.restore();
        } else if (!rage.qteStarted) {
            c.save();
            c.fillStyle = "rgba(20,5,7,.78)";
            c.fillRect(16, 18, 368, 31);
            c.strokeStyle = "rgba(255,104,73,.75)";
            c.strokeRect(16, 18, 368, 31);
            c.fillStyle = "#ffd5c2";
            c.font = "900 11px Arial,sans-serif";
            c.textAlign = "center";
            c.textBaseline = "middle";
            c.fillText("ПРАЙМ В ЯРОСТИ · " +
                Math.max(0, 51 - rage.songElapsedMs / 1000).toFixed(1) + "с ДО АТАКИ", 200, 34);
            c.restore();
        }
        window.__mbLS2RageEffectsCanvasDrawn = true;
    };

    function ls2RemoveBackstoryMusicRetry() {
        if (!ls2BackstoryMusicRetryBound) return;
        window.removeEventListener("pointerdown", ls2RetryBackstoryMusic, true);
        window.removeEventListener("keydown", ls2RetryBackstoryMusic, true);
        window.removeEventListener("touchstart", ls2RetryBackstoryMusic, true);
        ls2BackstoryMusicRetryBound = false;
    }
    function ls2QueueBackstoryMusicRetry() {
        if (ls2BackstoryMusicRetryBound || !ls2BackstoryMusic) return;
        ls2BackstoryMusicRetryBound = true;
        window.addEventListener("pointerdown", ls2RetryBackstoryMusic, true);
        window.addEventListener("keydown", ls2RetryBackstoryMusic, true);
        window.addEventListener("touchstart", ls2RetryBackstoryMusic, { capture: true, passive: true });
    }
    function ls2RetryBackstoryMusic() {
        if (!ls2BackstoryMusic || window.__mbLS2BackstoryMusicActive !== true) {
            ls2RemoveBackstoryMusicRetry();
            return;
        }
        try {
            var playPromise = ls2BackstoryMusic.play();
            if (playPromise && typeof playPromise.then === "function") {
                playPromise.then(ls2RemoveBackstoryMusicRetry).catch(function () {});
            } else {
                ls2RemoveBackstoryMusicRetry();
            }
        } catch (e) {}
    }
    function ls2StopBackstoryMusic() {
        ls2BackstoryMusicFade = null;
        ls2RemoveBackstoryMusicRetry();
        if (ls2BackstoryMusic) {
            try {
                ls2BackstoryMusic.pause();
                ls2BackstoryMusic.currentTime = 0;
                ls2BackstoryMusic.removeAttribute("src");
                ls2BackstoryMusic.load();
            } catch (e) {}
        }
        ls2BackstoryMusic = null;
        window.__mbLS2BackstoryMusicAudio = null;
        window.__mbLS2BackstoryMusicActive = false;
        if (window.__mbExclusiveBossMusicOwner === "living_stone_backstory") {
            window.__mbExclusiveBossMusicOwner = null;
        }
    }
    function ls2StartBackstoryMusic(durationMs) {
        if (ls2BackstoryMusic) return;
        if (typeof Audio === "undefined") return;
        var trackPath = "music/2-14. Adaimura's Decorator.mp3";
        var trackSource = trackPath;
        try {
            if (typeof window.MBGetAudioPlaybackSource === "function") {
                trackSource = window.MBGetAudioPlaybackSource(trackPath) || trackPath;
            }
        } catch (e) { trackSource = trackPath; }
        try {
            var audio = new Audio(trackSource);
            ls2BackstoryMusic = audio;
            audio.preload = "auto";
            audio.loop = true;
            audio.playsInline = true;
            audio.volume = 0;
            var targetVolume = .72;
            try {
                if (typeof arenaSettings !== "undefined" && arenaSettings &&
                    Number.isFinite(Number(arenaSettings.musicVolume))) {
                    targetVolume = ls2Clamp(Number(arenaSettings.musicVolume), 0, 1);
                }
            } catch (e) {}
            ls2BackstoryMusicFade = {
                audio: audio,
                startedAt: typeof performance !== "undefined" ? performance.now() : Date.now(),
                duration: Math.max(1000, Number(durationMs) || 10000),
                startVolume: 0,
                targetVolume: targetVolume
            };
            window.__mbLS2BackstoryMusicAudio = audio;
            window.__mbLS2BackstoryMusicActive = true;
            window.__mbExclusiveBossMusicOwner = "living_stone_backstory";
            var usingManifestSource = trackSource !== trackPath;
            audio.onerror = function () {
                if (audio !== ls2BackstoryMusic) return;
                if (usingManifestSource) {
                    usingManifestSource = false;
                    try {
                        audio.src = trackPath;
                        audio.load();
                        var fallbackPromise = audio.play();
                        if (fallbackPromise && typeof fallbackPromise.catch === "function") {
                            fallbackPromise.catch(ls2QueueBackstoryMusicRetry);
                        }
                    } catch (e) { ls2QueueBackstoryMusicRetry(); }
                } else {
                    console.warn("[LS2 MUSIC] Не удалось загрузить музыку предыстории:", trackPath);
                }
            };
            var playPromise = audio.play();
            if (playPromise && typeof playPromise.catch === "function") {
                playPromise.catch(ls2QueueBackstoryMusicRetry);
            }
        } catch (e) {
            ls2BackstoryMusic = null;
            window.__mbLS2BackstoryMusicAudio = null;
            window.__mbLS2BackstoryMusicActive = false;
            console.warn("[LS2 MUSIC] Не удалось запустить музыку предыстории:", e);
        }
    }
    function ls2BeginBackstoryMusicFadeOut(durationMs) {
        if (!ls2BackstoryMusic) return;
        var volume = Number(ls2BackstoryMusic.volume);
        if (!Number.isFinite(volume) || volume < 0) volume = 0.72;
        ls2BackstoryMusicFade = {
            audio: ls2BackstoryMusic,
            startedAt: typeof performance !== "undefined" ? performance.now() : Date.now(),
            duration: Math.max(1, Number(durationMs) || 900),
            startVolume: volume,
            targetVolume: 0,
            stopOnComplete: true
        };
    }
    function ls2UpdateBackstoryMusicFade() {
        var fade = ls2BackstoryMusicFade;
        if (!fade || !ls2BackstoryMusic || fade.audio !== ls2BackstoryMusic) return;
        var now = typeof performance !== "undefined" ? performance.now() : Date.now();
        var progress = ls2Clamp((now - fade.startedAt) / fade.duration, 0, 1);
        var eased = progress * progress * (3 - 2 * progress);
        var fromVolume = Number.isFinite(Number(fade.startVolume)) ? Number(fade.startVolume) : 0;
        var targetVolume = Number.isFinite(Number(fade.targetVolume)) ? Number(fade.targetVolume) : 0;
        try { ls2BackstoryMusic.volume = fromVolume + (targetVolume - fromVolume) * eased; } catch (e) {}
        if (progress >= 1) {
            ls2BackstoryMusicFade = null;
            if (fade.stopOnComplete && fade.audio === ls2BackstoryMusic) ls2StopBackstoryMusic();
        }
    }

    function ls2RemoveChaseMusicRetry() {
        if (!ls2ChaseMusicRetryBound) return;
        window.removeEventListener("pointerdown", ls2RetryChaseMusic, true);
        window.removeEventListener("keydown", ls2RetryChaseMusic, true);
        window.removeEventListener("touchstart", ls2RetryChaseMusic, true);
        ls2ChaseMusicRetryBound = false;
    }
    function ls2QueueChaseMusicRetry() {
        if (ls2ChaseMusicRetryBound) return;
        ls2ChaseMusicRetryBound = true;
        window.addEventListener("pointerdown", ls2RetryChaseMusic, true);
        window.addEventListener("keydown", ls2RetryChaseMusic, true);
        window.addEventListener("touchstart", ls2RetryChaseMusic, {capture:true, passive:true});
    }
    function ls2RetryChaseMusic() {
        if (!ls2Active || !ls2ChaseMusic ||
            (window.__mbLS2GreenPhase || "normal") !== "chase" ||
            window.__mbChaseMusicMuted === true) {
            ls2RemoveChaseMusicRetry();
            return;
        }
        try {
            var p = ls2ChaseMusic.play();
            if (p && typeof p.then === "function") {
                p.then(ls2RemoveChaseMusicRetry).catch(function(){});
            } else {
                ls2RemoveChaseMusicRetry();
            }
        } catch(e) {}
    }
    function ls2StopChaseMusic() {
        ls2RemoveChaseMusicRetry();
        if (!ls2ChaseMusic) return;
        try {
            ls2ChaseMusic.pause();
            ls2ChaseMusic.currentTime=0;
            ls2ChaseMusic.removeAttribute("src");
            ls2ChaseMusic.load();
        } catch(e) {}
        ls2ChaseMusic=null;
    }
    function ls2StartChaseMusic() {
        // The prehistory theme owns the soundtrack from the 5% escape through the finale.
        if (window.__mbLS2BackstoryMusicActive === true && ls2BackstoryMusic) return;
        // Prime's chase owns its own story track when no prehistory theme is active.
        if (ls2BossMusic || window.__mbExclusiveBossMusicOwner === "living_stone_super") return;
        ls2StopChaseMusic();
        if (typeof Audio==="undefined" || window.__mbChaseMusicMuted === true) return;
        var chaseTrack = ls2ChaseStarAid ? "music/помощь звезды.mp3" : "music/Trap.mp3";
        var trackKey = ls2ChaseStarAid ? "waystarHelp" : "trap";
        var loadedTrack = typeof window.getLoadedMusic === "function" ? window.getLoadedMusic(trackKey) : null;
        var chaseSource = loadedTrack && loadedTrack.url ? loadedTrack.url : chaseTrack;
        var usingDirectFallback = chaseSource === chaseTrack;
        try {
            ls2ChaseMusic = new Audio(chaseSource);
            ls2ChaseMusic.preload = "auto";
            ls2ChaseMusic.volume = 0.78;
            ls2ChaseMusic.loop = true;
            ls2ChaseMusic.playsInline = true;
            ls2ChaseMusic.onerror = function() {
                if (!ls2ChaseMusic || usingDirectFallback ||
                    (window.__mbLS2GreenPhase || "normal") !== "chase") return;
                // A stale/unavailable preload Blob must not silence the chase.
                usingDirectFallback = true;
                try {
                    ls2ChaseMusic.src = chaseTrack;
                    ls2ChaseMusic.load();
                    var fallbackPromise = ls2ChaseMusic.play();
                    if (fallbackPromise && typeof fallbackPromise.catch === "function") {
                        fallbackPromise.catch(ls2QueueChaseMusicRetry);
                    }
                } catch(e) {
                    ls2QueueChaseMusicRetry();
                }
            };
            var playPromise = ls2ChaseMusic.play();
            if (playPromise && typeof playPromise.catch === "function") {
                // Browsers may reject playback after the long escape cinematic.
                // Retry from the next real player input instead of silently abandoning the track.
                playPromise.catch(ls2QueueChaseMusicRetry);
            }
        } catch(e) {
            ls2ChaseMusic = null;
            console.warn("[LS2 MUSIC] Не удалось запустить музыку погони:", chaseTrack, e);
        }
    }
    function ls2MoveChaseLane(delta) {
        if ((window.__mbLS2GreenPhase||"normal")!=="chase") return;
        ls2ChaseLane=ls2Clamp(ls2ChaseLane+delta,0,2);
        window.__mbLS2ChaseLane=ls2ChaseLane;
        if (typeof playArenaSound==="function") playArenaSound(360,"triangle",0.035,0.025);
    }
    function ls2SetEscapeStage(stage) {
        ls2EscapeStage = stage;
        ls2EscapeFrame = 0;
        window.__mbLS2EscapeStage = stage;
        window.__mbLS2PhaseFrames = 0;
    }

    function ls2BeginEscapeScene() {
        if (!ls2Live() || !ls2NativeMode || ls2EscapeTriggered || ls2ChaseTriggered) return;
        ls2EscapeTriggered = true;

        // Moderators do not have to replay the long escape set-piece at 5% HP:
        // skip the prison, dialogue, gravity puzzle, collapsing-dimension run and chase,
        // but preserve the normal transition into Prime's full second-phase HP pool.
        var moderatorSkip = false;
        try {
            moderatorSkip = typeof window.MBIsModeratorModeActive === "function" &&
                window.MBIsModeratorModeActive() === true;
        } catch (moderatorCheckError) {}
        if (moderatorSkip) {
            ls2ChaseTriggered = true;
            ls2ChaseStarAid = ls2HasWaystarAid();
            ls2StarAssistActive = ls2ChaseStarAid;
            ls2EscapeFrame = 0;
            ls2EscapeStage = "skipped";
            window.__mbLS2EscapeStage = "skipped";
            window.__mbLS2EscapeControls = false;
            window.__mbLS2RunnerActive = false;
            window.__mbLS2GreenPhase = "chase";
            window.__mbLS2PhaseFrames = 0;
            ls2RemovePuzzlePolarityButton();
            if (typeof window.MBStopLivingStoneChase === "function") {
                try { window.MBStopLivingStoneChase(); } catch (stopRunnerError) {}
            }
            if (typeof window.MBStopLivingStoneChaseMusic === "function") {
                try { window.MBStopLivingStoneChaseMusic(); } catch (stopRunnerMusicError) {}
            }
            ls2EndChase();
            if (typeof spawnLivingStoneText === "function") {
                spawnLivingStoneText(200, 310, "МОДЕРАТОР ПРОПУСТИЛ ПОБЕГ И ПОГОНЮ", "#aeeaff", 105);
            }
            return;
        }

        // Keep the Prime battle OST through the escape set-piece and the full chase.
        // The origin-story theme starts only after the runner returns to phase two.
        ls2EscapeFrame = 0;
        ls2EscapeBurstDone = false;
        ls2EscapeShotFlash = 0;
        ls2EscapePrisonHp = ls2EscapePrisonMaxHp;
        ls2EscapePlayerStart = {
            x: typeof livingStonePlayer !== "undefined" ? Number(livingStonePlayer.x)||200 : 200,
            y: typeof livingStonePlayer !== "undefined" ? Number(livingStonePlayer.y)||400 : 400
        };
        ls2EscapeBossStart = {
            x: typeof livingStoneBoss !== "undefined" ? Number(livingStoneBoss.x)||200 : 200,
            y: typeof livingStoneBoss !== "undefined" ? Number(livingStoneBoss.y)||110 : 110
        };
        ls2EscapePrisonCenter = {x:200,y:410};
        ls2EscapePrisonStart = {x:ls2EscapePlayerStart.x,y:ls2EscapePlayerStart.y};
        ls2EscapeHole = {x:ls2EscapePlayerStart.x,y:Math.min(484,ls2EscapePlayerStart.y+120),radius:0,maxRadius:76};
        window.__mbLS2GreenPhase = "escape";
        window.__mbLS2EscapeControls = true;
        window.__mbLS2EscapeStage = "stoneBarrier";
        window.__mbLS2EscapePrisonCenter = {x:200,y:410};
        window.__mbLS2EscapePrisonHp = ls2EscapePrisonHp;
        window.__mbLS2PhaseFrames = 0;
        window.__mbLS2LastPhaseTime = typeof performance !== "undefined" ? performance.now() : Date.now();
        window.__mbLS2EscapeHeartPos = {x:ls2EscapePlayerStart.x,y:ls2EscapePlayerStart.y};
        ls2EscapeStage = "stoneBarrier";
        ls2UniqueAttacks=[];ls2UniqueCracks=[];ls2UniqueDecoys=[];ls2BossDash=null;ls2ShellBreak=null;
        ls2StoneShield=null;ls2BossStun=0;ls2Bullets=[];
        if(typeof livingStoneAttacks!=="undefined")livingStoneAttacks.length=0;
        if(typeof livingStoneBullets!=="undefined")livingStoneBullets.length=0;
        if(typeof livingStoneBoss!=="undefined")livingStoneBoss.vx=0;
        if(typeof spawnLivingStoneParticles==="function")spawnLivingStoneParticles(ls2EscapeBossStart.x,ls2EscapeBossStart.y,34,"#d1c2a5",5);
        if(typeof livingStoneScreenFlash!=="undefined"){livingStoneScreenFlash=16;livingStoneScreenFlashColor="#e7d9be";}
        if(typeof playArenaSound==="function"){
            playArenaSound(78,"sawtooth",.7,.2);
            setTimeout(function(){if(ls2Active&&ls2EscapeTriggered&&(window.__mbLS2GreenPhase||"")==="escape")playArenaSound(48,"sawtooth",.9,.16);},360);
        }
        ls2SetMessage("СУПЕР ЖИВОЙ КАМЕНЬ СОЗДАЁТ КАМЕННУЮ ЗАЩИТУ!",110);
        ls2SetControlVisibility();
    }

    function ls2CreatePuzzlePolarityButton() {
        if (ls2PuzzlePolarityButton || typeof document === "undefined" || !document.body) return;
        var btn=document.createElement("button");
        btn.type="button";
        btn.textContent="ГРАВИТАЦИЯ: ПРИТЯЖЕНИЕ";
        btn.setAttribute("aria-label","Переключить полярность гравитации");
        btn.style.cssText=[
            "position:fixed","right:14px","bottom:calc(18px + env(safe-area-inset-bottom))",
            "z-index:200010","min-width:190px","max-width:min(48vw,230px)",
            "padding:12px 14px","border:2px solid rgba(208,177,255,.9)",
            "border-radius:13px","background:linear-gradient(180deg,rgba(71,35,111,.96),rgba(22,12,43,.98))",
            "color:#fff","font:900 12px Arial,sans-serif","letter-spacing:.3px",
            "box-shadow:0 0 20px rgba(173,104,255,.42)","touch-action:manipulation",
            "user-select:none","-webkit-user-select:none"
        ].join(";");
        btn.addEventListener("pointerdown",function(ev){
            ev.preventDefault();ev.stopPropagation();ls2TogglePuzzlePolarity();
        });
        document.body.appendChild(btn);
        ls2PuzzlePolarityButton=btn;
        ls2RefreshPuzzleButton();
    }

    function ls2RemovePuzzlePolarityButton() {
        if(ls2PuzzlePolarityButton&&ls2PuzzlePolarityButton.parentNode)
            ls2PuzzlePolarityButton.parentNode.removeChild(ls2PuzzlePolarityButton);
        ls2PuzzlePolarityButton=null;
    }

    function ls2RefreshPuzzleButton() {
        if(!ls2PuzzlePolarityButton||!ls2GravityPuzzle)return;
        var mode=ls2GravityPuzzle.polarity>0?"ПРИТЯЖЕНИЕ":"ОТТАЛКИВАНИЕ";
        ls2PuzzlePolarityButton.textContent="ГРАВИТАЦИЯ: "+mode;
        ls2PuzzlePolarityButton.style.borderColor=ls2GravityPuzzle.polarity>0?"rgba(208,177,255,.95)":"rgba(255,154,125,.95)";
        ls2PuzzlePolarityButton.style.boxShadow=ls2GravityPuzzle.polarity>0
            ?"0 0 20px rgba(173,104,255,.42)":"0 0 20px rgba(255,112,89,.38)";
    }

    function ls2TogglePuzzlePolarity() {
        if(!ls2GravityPuzzle||ls2EscapeStage!=="puzzle")return;
        ls2GravityPuzzle.polarity*=-1;
        ls2RefreshPuzzleButton();
        if(typeof playArenaSound==="function")
            playArenaSound(ls2GravityPuzzle.polarity>0?570:310,"triangle",.1,.055);
        ls2GravityPuzzle.polarityFlash=16;
    }

    function ls2InitGravityPuzzle() {
        ls2PuzzleKeys=Object.create(null);
        ls2GravityPuzzle={
            frames:0,polarity:1,polarityFlash:0,locked:0,solved:false,
            player:{x:200,y:444},
            sockets:[
                {x:65,y:132,r:22,index:0},
                {x:335,y:132,r:22,index:1},
                {x:200,y:390,r:22,index:2}
            ],
            cores:[
                {x:125,y:224,vx:.25,vy:-.12,r:20,index:0,kind:"heavy",name:"ТЯЖЁЛОЕ",color:"#c8a47a",mass:1.75,dock:0,locked:false,spin:0,portalCooldown:0},
                {x:275,y:224,vx:-.22,vy:.13,r:17,index:1,kind:"unstable",name:"НЕСТАБИЛЬНОЕ",color:"#8fffbc",mass:.9,dock:0,locked:false,spin:1.9,pulseCooldown:190,pulseWarning:0,pulseFlash:0,portalCooldown:0},
                {x:200,y:315,vx:.12,vy:-.2,r:18,index:2,kind:"reflect",name:"ОТРАЖЕНИЯ",color:"#a8eaff",mass:1,dock:0,locked:false,spin:3.8,portalCooldown:0}
            ],
            platforms:[
                {x:200,y:164,w:84,h:18,phase:0,period:230,on:142,fall:0},
                {x:104,y:315,w:64,h:16,phase:74,period:205,on:122,fall:0},
                {x:296,y:315,w:64,h:16,phase:145,period:215,on:128,fall:0}
            ],
            portals:[
                {x:42,y:257,r:17,angle:0,flash:0},
                {x:358,y:355,r:17,angle:Math.PI,flash:0}
            ],
            anchor:{x:200,y:164,r:30,hold:0},
            wave:{timer:320,phase:"idle",warning:0,radius:0,hitPlayer:false,hitCores:[]},
            echo:{timer:480,phase:"idle",warning:0,active:0,x:200,y:250,polarityFlip:0,deflected:false,falsePlatform:null},
            lastTide:0,exitRun:null
        };
        if(typeof livingStonePlayer!=="undefined"&&livingStonePlayer){
            livingStonePlayer.x=200;livingStonePlayer.y=444;
        }
        window.__mbLS2EscapeHeartPos={x:200,y:444};
        window.__mbLS2EscapePuzzleProgress=0;
        ls2CreatePuzzlePolarityButton();
    }

    function ls2UpdateGravityPuzzle(step) {
        var puzzle=ls2GravityPuzzle;
        if(!puzzle||puzzle.solved)return;
        puzzle.frames+=step;
        if(puzzle.polarityFlash>0)puzzle.polarityFlash=Math.max(0,puzzle.polarityFlash-step);
        var player=puzzle.player;
        var mx=0,my=0;
        if(ls2PuzzleKeys.arrowleft||ls2PuzzleKeys.a||ls2PuzzleKeys.A)mx--;
        if(ls2PuzzleKeys.arrowright||ls2PuzzleKeys.d||ls2PuzzleKeys.D)mx++;
        if(ls2PuzzleKeys.arrowup||ls2PuzzleKeys.w||ls2PuzzleKeys.W)my--;
        if(ls2PuzzleKeys.arrowdown||ls2PuzzleKeys.s||ls2PuzzleKeys.S)my++;
        if(mx&&my){mx*=.7071;my*=.7071;}
        if(typeof lsTouchActive!=="undefined"&&lsTouchActive&&
            typeof lsTouchX!=="undefined"&&typeof lsTouchY!=="undefined"){
            var joyX=(Number(lsTouchX)-player.x)/100;
            var joyY=(Number(lsTouchY)-player.y)/100;
            var joyLength=Math.hypot(joyX,joyY);
            if(joyLength>.13){
                mx=joyX/Math.max(1,joyLength);
                my=joyY/Math.max(1,joyLength);
            }
        }
        player.x=ls2Clamp(player.x+mx*3.35*step,24,376);
        player.y=ls2Clamp(player.y+my*3.35*step,102,462);
        if(typeof livingStonePlayer!=="undefined"&&livingStonePlayer){
            livingStonePlayer.x=player.x;livingStonePlayer.y=player.y;
        }
        window.__mbLS2EscapeHeartPos={x:player.x,y:player.y};

        var tideStep=Math.floor(puzzle.frames/480);
        var tideSign=(tideStep%2===0)?1:-1;
        if(tideStep!==puzzle.lastTide){
            puzzle.lastTide=tideStep;
            if(typeof playArenaSound==="function")playArenaSound(tideSign>0?240:440,"sine",.2,.045);
        }

        var heavyCore=puzzle.cores[0],anchor=puzzle.anchor;
        if(anchor&&heavyCore&&!heavyCore.locked){
            var anchorDistance=Math.hypot(heavyCore.x-anchor.x,heavyCore.y-anchor.y);
            if(anchorDistance<anchor.r+heavyCore.r+9)anchor.hold=Math.min(180,anchor.hold+step*1.6);
            else anchor.hold=Math.max(0,anchor.hold-step*.8);
        }else if(anchor)anchor.hold=Math.max(0,anchor.hold-step);

        var wave=puzzle.wave;
        if(wave){
            if(wave.phase==="idle"){
                wave.timer-=step;
                if(wave.timer<=0){
                    wave.phase="warning";wave.warning=42;wave.radius=24;
                    wave.hitPlayer=false;wave.hitCores=[];
                    if(typeof playArenaSound==="function")playArenaSound(118,"sawtooth",.22,.065);
                }
            }else if(wave.phase==="warning"){
                wave.warning=Math.max(0,wave.warning-step);
                if(wave.warning<=0){
                    wave.phase="pulse";wave.radius=24;
                    if(typeof playArenaSound==="function")playArenaSound(74,"square",.24,.075);
                }
            }else if(wave.phase==="pulse"){
                wave.radius+=7.2*step;
                if(!wave.hitPlayer){
                    var playerWaveDist=Math.hypot(player.x-200,player.y-250);
                    if(Math.abs(playerWaveDist-wave.radius)<18+step*5){
                        var pwx=player.x-200,pwy=player.y-250,pwl=Math.hypot(pwx,pwy)||1;
                        player.x=ls2Clamp(player.x+pwx/pwl*25,22,378);
                        player.y=ls2Clamp(player.y+pwy/pwl*25,100,464);
                        wave.hitPlayer=true;puzzle.waveFlash=16;
                    }
                }
                for(var wi=0;wi<puzzle.cores.length;wi++){
                    var waveCore=puzzle.cores[wi];
                    if(waveCore.locked||wave.hitCores[wi])continue;
                    var cwx=waveCore.x-200,cwy=waveCore.y-250,cwd=Math.hypot(cwx,cwy)||1;
                    if(Math.abs(cwd-wave.radius)<18+step*5){
                        waveCore.vx+=(cwx/cwd)*1.8;waveCore.vy+=(cwy/cwd)*1.8;
                        wave.hitCores[wi]=true;
                    }
                }
                if(wave.radius>222){wave.phase="idle";wave.timer=300;wave.radius=0;}
            }
        }

        var echo=puzzle.echo;
        if(echo){
            if(echo.phase==="idle"){
                echo.timer-=step;
                if(echo.timer<=0){
                    echo.phase="warning";echo.warning=48;
                    echo.x=echo.x<200?300:100;echo.y=180+(puzzle.frames%3)*55;
                    echo.falsePlatform={x:echo.x,y:echo.y+42,w:82,h:13};
                    if(typeof playArenaSound==="function")playArenaSound(205,"triangle",.25,.06);
                }
            }else if(echo.phase==="warning"){
                echo.warning=Math.max(0,echo.warning-step);
                if(echo.warning<=0&&!echo.deflected){
                    var nearestEchoCore=null,nearestEchoDist=Infinity;
                    for(var ei=0;ei<puzzle.cores.length;ei++){
                        var echoCore=puzzle.cores[ei];
                        if(echoCore.locked)continue;
                        var echoDist=Math.hypot(echoCore.x-echo.x,echoCore.y-echo.y);
                        if(echoDist<nearestEchoDist){nearestEchoDist=echoDist;nearestEchoCore=echoCore;}
                    }
                    if(nearestEchoCore){
                        var ex=nearestEchoCore.x-echo.x,ey=nearestEchoCore.y-echo.y,el=Math.hypot(ex,ey)||1;
                        nearestEchoCore.vx+=(ex/el)*2.7;nearestEchoCore.vy+=(ey/el)*2.7;
                        echo.polarityFlip=90;
                    }
                    echo.deflected=true;echo.phase="active";echo.active=72;
                    if(typeof playArenaSound==="function")playArenaSound(92,"sawtooth",.28,.07);
                }
            }else if(echo.phase==="active"){
                echo.active=Math.max(0,echo.active-step);
                echo.polarityFlip=Math.max(0,echo.polarityFlip-step);
                if(echo.active<=0){echo.phase="idle";echo.timer=440;echo.falsePlatform=null;echo.deflected=false;}
            }
        }
        if(puzzle.portals){
            var portalsClosed=echo&&(echo.phase==="warning"||echo.phase==="active");
            for(var portalState=0;portalState<puzzle.portals.length;portalState++)
                puzzle.portals[portalState].disabled=!!portalsClosed;
        }
        if(puzzle.waveFlash>0)puzzle.waveFlash=Math.max(0,puzzle.waveFlash-step);
        window.__mbLS2EscapeHeartPos={x:player.x,y:player.y};
        var effectiveSign=puzzle.polarity*tideSign*((puzzle.echo&&puzzle.echo.polarityFlip>0)?-1:1);
        for(var i=0;i<puzzle.cores.length;i++){
            var core=puzzle.cores[i];
            if(core.locked)continue;
            core.spin+=.025*step;
            var dx=player.x-core.x,dy=player.y-core.y;
            var dist=Math.hypot(dx,dy)||1;
            var influence=ls2Clamp(1-dist/255,0,1);
            var force=.205*influence*effectiveSign/(Number(core.mass)||1);
            core.vx+=(dx/dist)*force*step;
            core.vy+=(dy/dist)*force*step;

            if(core.kind==="unstable"){
                if(core.pulseFlash>0)core.pulseFlash=Math.max(0,core.pulseFlash-step);
                if(core.pulseWarning>0){
                    core.pulseWarning=Math.max(0,core.pulseWarning-step);
                    if(core.pulseWarning<=0){
                        core.pulseFlash=24;core.pulseCooldown=260;
                        var udx=player.x-core.x,udy=player.y-core.y,ud=Math.hypot(udx,udy)||1;
                        if(ud<138){
                            player.x=ls2Clamp(player.x+udx/ud*22,22,378);
                            player.y=ls2Clamp(player.y+udy/ud*22,100,464);
                        }
                        for(var uj=0;uj<puzzle.cores.length;uj++){
                            var uc=puzzle.cores[uj];
                            if(uc===core||uc.locked)continue;
                            var ux=uc.x-core.x,uy=uc.y-core.y,ul=Math.hypot(ux,uy)||1;
                            if(ul<150){uc.vx+=ux/ul*1.35;uc.vy+=uy/ul*1.35;}
                        }
                        if(typeof playArenaSound==="function")playArenaSound(82,"square",.18,.065);
                    }
                }else{
                    core.pulseCooldown-=step;
                    if(core.pulseCooldown<=0)core.pulseWarning=38;
                }
            }
            if(core.portalCooldown>0)core.portalCooldown=Math.max(0,core.portalCooldown-step);
            var cx=200-core.x,cy=250-core.y,centerDist=Math.hypot(cx,cy)||1;
            core.vx+=(cx/centerDist)*.018*tideSign*step;
            core.vy+=(cy/centerDist)*.018*tideSign*step;
            core.vx+=(-cy/centerDist)*.006*step;
            core.vy+=(cx/centerDist)*.006*step;
            var drag=core.kind==="heavy"?.995:(core.kind==="unstable"?.989:.992);
            core.vx*=Math.pow(drag,step);
            core.vy*=Math.pow(drag,step);
            var speed=Math.hypot(core.vx,core.vy);
            var speedCap=core.kind==="heavy"?3.8:(core.kind==="unstable"?5.5:5.1);
            if(speed>speedCap){core.vx=core.vx/speed*speedCap;core.vy=core.vy/speed*speedCap;}
            core.x+=core.vx*step;core.y+=core.vy*step;
            if(core.x<25+core.r){core.x=25+core.r;core.vx=Math.abs(core.vx)*.72;}
            if(core.x>375-core.r){core.x=375-core.r;core.vx=-Math.abs(core.vx)*.72;}
            if(core.y<102+core.r){core.y=102+core.r;core.vy=Math.abs(core.vy)*.72;}
            if(core.y>462-core.r){core.y=462-core.r;core.vy=-Math.abs(core.vy)*.72;}

            if(core.kind==="reflect"&&core.portalCooldown<=0&&puzzle.portals){
                for(var portalIndex=0;portalIndex<puzzle.portals.length;portalIndex++){
                    var entryPortal=puzzle.portals[portalIndex];
                    if(!entryPortal.disabled&&Math.hypot(core.x-entryPortal.x,core.y-entryPortal.y)<entryPortal.r+core.r*.55){
                        var exitPortal=puzzle.portals[1-portalIndex];
                        var oldVx=core.vx,oldVy=core.vy;
                        core.x=exitPortal.x+(portalIndex===0?-23:23);core.y=exitPortal.y;
                        core.vx=portalIndex===0?-oldVy*.94:oldVy*.94;
                        core.vy=portalIndex===0?oldVx*.94:-oldVx*.94;
                        core.portalCooldown=76;entryPortal.flash=18;exitPortal.flash=18;
                        if(typeof playArenaSound==="function")playArenaSound(520,"sine",.18,.055);
                        if(typeof spawnLivingStoneParticles==="function")
                            spawnLivingStoneParticles(exitPortal.x,exitPortal.y,12,"#a8eaff",3.1);
                        break;
                    }
                }
            }

            for(var p=0;p<puzzle.platforms.length;p++){
                var platform=puzzle.platforms[p];
                var platformCycle=(puzzle.frames+platform.phase)%platform.period;
                platform.active=platformCycle<platform.on;
                platform.warning=platformCycle>=platform.on&&platformCycle<platform.on+24;
                platform.fall=platformCycle>=platform.on+24?ls2Clamp((platformCycle-platform.on-24)/60,0,1):0;
                if(p===0&&puzzle.anchor&&puzzle.anchor.hold>0){platform.active=true;platform.warning=false;platform.fall=0;}
                if(!platform.active)continue;
                var ox=core.x-platform.x,oy=core.y-platform.y;
                var overlapX=platform.w/2+core.r-Math.abs(ox);
                var overlapY=platform.h/2+core.r-Math.abs(oy);
                if(overlapX>0&&overlapY>0){
                    if(overlapX<overlapY){
                        core.x+=Math.sign(ox||1)*overlapX;core.vx=-core.vx*.72;
                    }else{
                        core.y+=Math.sign(oy||1)*overlapY;core.vy=-core.vy*.72;
                    }
                }
            }

            var socket=puzzle.sockets[core.index];
            var socketDistance=Math.hypot(core.x-socket.x,core.y-socket.y);
            var coreSpeed=Math.hypot(core.vx,core.vy);
            if(socketDistance<socket.r+core.r*.35&&coreSpeed<2.65){
                core.dock+=step;
                if(core.dock>=22){
                    core.locked=true;core.x=socket.x;core.y=socket.y;core.vx=0;core.vy=0;
                    puzzle.locked++;
                    if(typeof spawnLivingStoneParticles==="function")
                        spawnLivingStoneParticles(socket.x,socket.y,24,"#c8a9ff",4);
                    if(typeof playArenaSound==="function")playArenaSound(680+core.index*100,"triangle",.24,.08);
                    window.__mbLS2EscapePuzzleProgress=puzzle.locked;
                }
            }else core.dock=Math.max(0,core.dock-step*1.5);
        }
        for(var a=0;a<puzzle.cores.length;a++){
            for(var b=a+1;b<puzzle.cores.length;b++){
                var one=puzzle.cores[a],two=puzzle.cores[b];
                if(one.locked||two.locked)continue;
                var sx=two.x-one.x,sy=two.y-one.y,sd=Math.hypot(sx,sy)||1;
                var minDistance=one.r+two.r+2;
                if(sd<minDistance){
                    var overlap=(minDistance-sd)*.5,nx=sx/sd,ny=sy/sd;
                    one.x-=nx*overlap;one.y-=ny*overlap;
                    two.x+=nx*overlap;two.y+=ny*overlap;
                    var av=(one.vx-two.vx)*nx+(one.vy-two.vy)*ny;
                    if(av>0){
                        one.vx-=av*nx*.62;one.vy-=av*ny*.62;
                        two.vx+=av*nx*.62;two.vy+=av*ny*.62;
                    }
                }
            }
        }
        if(puzzle.locked>=3){
            puzzle.solved=true;ls2PuzzleKeys=Object.create(null);
            ls2RemovePuzzlePolarityButton();ls2SetEscapeStage("puzzleSolved");
            if(typeof livingStoneScreenFlash!=="undefined"){
                livingStoneScreenFlash=18;livingStoneScreenFlashColor="#ddc3ff";
            }
            if(typeof playArenaSound==="function")playArenaSound(920,"sine",.55,.12);
        }
    }

    function ls2StartEscapeRun() {
        if (ls2EscapeStage !== "puzzleSolved" || !ls2GravityPuzzle || !ls2GravityPuzzle.solved) return;
        ls2PuzzleKeys=Object.create(null);ls2RemovePuzzlePolarityButton();
        if (typeof lsTouchActive !== "undefined") { lsTouchActive = false; lsTouchId = null; }
        if (typeof livingStoneBullets !== "undefined") livingStoneBullets.length = 0;
        ls2EscapeRunStart={x:200,y:444};
        ls2GravityPuzzle.player.x=200;ls2GravityPuzzle.player.y=444;
        if(typeof livingStonePlayer!=="undefined"&&livingStonePlayer){livingStonePlayer.x=200;livingStonePlayer.y=444;}
        ls2GravityPuzzle.exitRun={
            frames:0,timeLeft:660,spawnTimer:24,rocks:[],hitCooldown:0,holeCooldown:0,
            portal:{x:200,y:112,r:34,flash:0},compression:0,rockIndex:0
        };
        window.__mbLS2EscapeControls=false;
        window.__mbLS2EscapeHeartPos={x:200,y:444};
        ls2SetEscapeStage("collapseRun");
        if(typeof livingStoneScreenFlash!=="undefined"){livingStoneScreenFlash=18;livingStoneScreenFlashColor="#fff0d5";}
        if(typeof spawnLivingStoneParticles==="function"){
            spawnLivingStoneParticles(200,250,54,"#c5b99f",5);
            spawnLivingStoneParticles(200,112,30,"#caa4ff",4);
        }
        if(typeof playArenaSound==="function"){
            playArenaSound(118,"square",.32,.18);
            setTimeout(function(){if(ls2Active&&ls2EscapeStage==="collapseRun")playArenaSound(74,"sawtooth",.55,.14);},150);
        }
        ls2SetMessage("ИЗМЕРЕНИЕ РУШИТСЯ! ДОБЕРИСЬ ДО ПОРТАЛА!",140);
    }

    function ls2UpdateCollapseRun(step) {
        var puzzle=ls2GravityPuzzle,run=puzzle&&puzzle.exitRun;
        if(!puzzle||!run||!puzzle.player)return;
        run.frames+=step;
        if(run.fatalHit){
            run.defeatTimer=Math.max(0,run.defeatTimer-step);
            if(run.defeatTimer<=0){
                if(typeof window.MBLivingStoneSuperNativeDefeat==="function")window.MBLivingStoneSuperNativeDefeat(true);
            }
            return;
        }
        run.timeLeft-=step;
        var player=puzzle.player,mx=0,my=0;
        if(ls2PuzzleKeys.arrowleft||ls2PuzzleKeys.a||ls2PuzzleKeys.A)mx--;
        if(ls2PuzzleKeys.arrowright||ls2PuzzleKeys.d||ls2PuzzleKeys.D)mx++;
        if(ls2PuzzleKeys.arrowup||ls2PuzzleKeys.w||ls2PuzzleKeys.W)my--;
        if(ls2PuzzleKeys.arrowdown||ls2PuzzleKeys.s||ls2PuzzleKeys.S)my++;
        if(mx&&my){mx*=.7071;my*=.7071;}
        if(typeof lsTouchActive!=="undefined"&&lsTouchActive&&
            typeof lsTouchX!=="undefined"&&typeof lsTouchY!=="undefined"){
            var tx=(Number(lsTouchX)-player.x)/100,ty=(Number(lsTouchY)-player.y)/100;
            var tl=Math.hypot(tx,ty);
            if(tl>.13){mx=tx/Math.max(1,tl);my=ty/Math.max(1,tl);}
        }
        run.compression=ls2Clamp(run.frames/660,0,1);
        var edge=24+run.compression*22;
        player.x=ls2Clamp(player.x+mx*3.65*step,edge,400-edge);
        player.y=ls2Clamp(player.y+my*3.65*step,98+run.compression*14,466-run.compression*18);
        if(run.hitCooldown>0)run.hitCooldown=Math.max(0,run.hitCooldown-step);
        run.spawnTimer-=step;
        if(run.spawnTimer<=0&&run.rocks.length<5){
            var lanes=[68,132,200,268,332],lane=lanes[run.rockIndex%lanes.length];
            run.rockIndex++;
            run.rocks.push({x:lane,y:86,warning:24,speed:2.9+(run.rockIndex%3)*.28,
                r:16+(run.rockIndex%2)*3,spin:run.rockIndex*.7,hit:false});
            run.spawnTimer=62;
        }
        for(var ri=run.rocks.length-1;ri>=0;ri--){
            var rock=run.rocks[ri];
            if(rock.warning>0)rock.warning=Math.max(0,rock.warning-step);
            else{
                rock.y+=rock.speed*step;rock.spin+=.045*step;
                if(!rock.hit&&run.hitCooldown<=0&&Math.hypot(player.x-rock.x,player.y-rock.y)<rock.r+12){
                    rock.hit=true;
                    run.fatalHit=true;run.defeatTimer=27;run.hitFlash=27;
                    run.rocks=[];
                    window.__mbLS2EscapeControls=false;
                    ls2PuzzleKeys=Object.create(null);
                    if(typeof lsTouchActive!=="undefined"){lsTouchActive=false;lsTouchId=null;}
                    if(typeof livingStoneScreenFlash!=="undefined"){
                        livingStoneScreenFlash=24;livingStoneScreenFlashColor="#ff2525";
                    }
                    if(typeof spawnLivingStoneParticles==="function")
                        spawnLivingStoneParticles(player.x,player.y,28,"#ff4a42",5);
                    ls2SetMessage("ТЕБЯ РАЗДАВИЛО КАМНЕМ! БОЙ ПРОИГРАН",90);
                    if(typeof playArenaSound==="function")playArenaSound(48,"sawtooth",.42,.16);
                    return;
                }
            }
            if(rock.y>520)run.rocks.splice(ri,1);
        }
        if(run.hitFlash>0)run.hitFlash=Math.max(0,run.hitFlash-step);
        if(run.portal.flash>0)run.portal.flash=Math.max(0,run.portal.flash-step);
        else run.portal.flash=Math.max(0,8+Math.sin(run.frames*.12)*8);
        window.__mbLS2EscapeHeartPos={x:player.x,y:player.y};
        if(typeof livingStonePlayer!=="undefined"&&livingStonePlayer){livingStonePlayer.x=player.x;livingStonePlayer.y=player.y;}
        if(Math.hypot(player.x-run.portal.x,player.y-run.portal.y)<run.portal.r+12){
            ls2EscapeRunStart={x:player.x,y:player.y};
            window.__mbLS2EscapeControls=false;ls2PuzzleKeys=Object.create(null);
            ls2SetEscapeStage("runForward");
            if(typeof playArenaSound==="function")playArenaSound(920,"sine",.35,.1);
            if(typeof livingStoneScreenFlash!=="undefined"){livingStoneScreenFlash=16;livingStoneScreenFlashColor="#d8c1ff";}
            return;
        }
        if(run.timeLeft<=0){
            player.x=200;player.y=444;run.timeLeft=480;run.rocks=[];
            run.spawnTimer=30;run.hitCooldown=65;
            ls2SetMessage("ОБВАЛ ОТБРОСИЛ ТЕБЯ! ЕЩЁ ОДНА ПОПЫТКА!",105);
            if(typeof playArenaSound==="function")playArenaSound(66,"sawtooth",.32,.07);
        }
    }

    function ls2UpdateEscapeScene(step) {
        ls2EscapeFrame += step;
        var f = ls2EscapeFrame;
        var boss = typeof livingStoneBoss !== "undefined" ? livingStoneBoss : null;
        var player = typeof livingStonePlayer !== "undefined" ? livingStonePlayer : null;
        var stage = ls2EscapeStage || window.__mbLS2EscapeStage || "stoneBarrier";
        if (ls2EscapeShotFlash > 0) ls2EscapeShotFlash = Math.max(0,ls2EscapeShotFlash-step);

        if (stage === "stoneBarrier") {
            if (boss) {
                boss.x = ls2EscapeBossStart.x + Math.sin(f*.018)*2;
                boss.y = ls2EscapeBossStart.y + Math.sin(f*.035)*1.5;
                boss.vx = 0; boss.rotation += .002;
            }
            if (player) window.__mbLS2EscapeHeartPos = {x:player.x,y:player.y};
            if (f >= 210) {
                if (player) {
                    ls2EscapeHole.x = Math.max(42,Math.min(358,Number(player.x)||200));
                    ls2EscapeHole.y = Math.max(125,Math.min(484,(Number(player.y)||400)+120));
                }
                ls2EscapeHole.radius = 0;
                ls2SetEscapeStage("blackHole");
                if (typeof playArenaSound === "function") {
                    playArenaSound(58,"sawtooth",.85,.22);
                    setTimeout(function(){if(ls2Active&&ls2EscapeStage==="blackHole")playArenaSound(42,"sawtooth",1.0,.2);},260);
                }
                ls2SetMessage("ЗА ТВОЕЙ СПИНОЙ ОТКРЫВАЕТСЯ ЧЁРНАЯ ДЫРА!",110);
                return;
            }
        } else if (stage === "blackHole") {
            ls2EscapeHole.radius = ls2EscapeHole.maxRadius * ls2Clamp(f/74,0,1);
            if (player) {
                var dx = ls2EscapeHole.x - player.x;
                var dy = ls2EscapeHole.y - player.y;
                var dist = Math.hypot(dx,dy) || 1;
                // Сила всасывания увеличивается ступенчато каждую секунду.
                var elapsedSeconds = Math.floor(f/60);
                var pullStrength = .32 + Math.min(9,elapsedSeconds)*.62;
                var pullRange = 82 + f*.62;
                var falloff = .28 + .72*ls2Clamp(1-dist/pullRange,0,1);
                var vortex = Math.sin(f*.11)*.16;
                player.x += (dx/dist + vortex) * pullStrength * falloff * step;
                player.y += (dy/dist) * pullStrength * falloff * step;
                player.x = Math.max(16,Math.min(384,player.x));
                player.y = Math.max(80,Math.min(484,player.y));
                window.__mbLS2EscapeHeartPos = {x:player.x,y:player.y};
                if (dist < 42 || f >= 660) {
                    ls2EscapePrisonStart = {x:player.x,y:player.y};
                    ls2EscapePrisonCenter = {x:200,y:410};
                    window.__mbLS2EscapePrisonCenter = {x:200,y:410};
                    window.__mbLS2EscapeControls = false;
                    if (typeof lsTouchActive !== "undefined") { lsTouchActive = false; lsTouchId = null; }
                    if (typeof livingStoneBullets !== "undefined") livingStoneBullets.length = 0;
                    ls2EscapeHole.radius = ls2EscapeHole.maxRadius;
                    ls2SetEscapeStage("prison");
                    if (typeof livingStoneScreenFlash !== "undefined") {
                        livingStoneScreenFlash = 20;
                        livingStoneScreenFlashColor = "#b58cff";
                    }
                    if (typeof playArenaSound === "function") playArenaSound(92,"square",.4,.2);
                    return;
                }
            }
        } else if (stage === "prison") {
            if (player) {
                var capture = ls2Clamp(f/60,0,1);
                capture = capture*capture*(3-2*capture);
                player.x = ls2EscapePrisonStart.x + (ls2EscapePrisonCenter.x-ls2EscapePrisonStart.x)*capture;
                player.y = ls2EscapePrisonStart.y + (ls2EscapePrisonCenter.y-ls2EscapePrisonStart.y)*capture;
                if (f > 60) { player.x = ls2EscapePrisonCenter.x; player.y = ls2EscapePrisonCenter.y; }
                window.__mbLS2EscapeHeartPos = {x:player.x,y:player.y};
            }
            ls2EscapeHole.radius = Math.max(0,ls2EscapeHole.maxRadius*(1-ls2Clamp(f/55,0,1)));
            if (f >= 110) {
                if (player) { player.x=ls2EscapePrisonCenter.x; player.y=ls2EscapePrisonCenter.y; }
                window.__mbLS2EscapeHeartPos = {x:ls2EscapePrisonCenter.x,y:ls2EscapePrisonCenter.y};
                ls2SetEscapeStage("dialogue");
                return;
            }
        } else if (stage === "dialogue") {
            if (player) {
                player.x = ls2EscapePrisonCenter.x; player.y = ls2EscapePrisonCenter.y;
                window.__mbLS2EscapeHeartPos = {x:player.x,y:player.y};
            }
            if (boss) {
                boss.x = ls2EscapeBossStart.x + Math.sin(f*.018)*1.4;
                boss.y = ls2EscapeBossStart.y + Math.sin(f*.025)*1.2;
                boss.vx = 0; boss.rotation += .001;
            }
            // Каждая из трёх реплик остаётся на экране не меньше четырёх секунд.
            if (f >= 720) {
                ls2SetEscapeStage("flee");
                if (typeof playArenaSound === "function") playArenaSound(160,"square",.22,.13);
                return;
            }
        } else if (stage === "flee") {
            if (player) {
                player.x = ls2EscapePrisonCenter.x; player.y = ls2EscapePrisonCenter.y;
                window.__mbLS2EscapeHeartPos = {x:player.x,y:player.y};
            }
            if (boss) {
                var flee = ls2Clamp(f/125,0,1);
                var ease = flee*flee*(3-2*flee);
                boss.x = ls2EscapeBossStart.x + 125*ease;
                boss.y = ls2EscapeBossStart.y - 250*ease;
                boss.size = 44 - 16*ease;
                boss.rotation += .07 + ease*.04;
                boss.vx = 0;
            }
            if (f >= 125) {
                window.__mbLS2EscapeControls = false;
                if (typeof lsTouchActive !== "undefined") { lsTouchActive = false; lsTouchId = null; }
                if (typeof livingStoneBullets !== "undefined") livingStoneBullets.length = 0;
                ls2SetEscapeStage("puzzleIntro");
                ls2SetMessage("ОН УБЕЖАЛ... НО ВЫХОД ЗАПЕРТ!",125);
                return;
            }
        } else if (stage === "puzzleIntro") {
            if (player) { player.x=200;player.y=444;window.__mbLS2EscapeHeartPos={x:200,y:444}; }
            if(f>=108){
                ls2InitGravityPuzzle();
                ls2SetEscapeStage("puzzle");
                ls2SetMessage("ИЗНАНКА КАМНЯ: НАЙДИ ТРИ ГНЕЗДА",120);
                return;
            }
        } else if (stage === "puzzle") {
            ls2UpdateGravityPuzzle(step);
            if(player&&ls2GravityPuzzle){player.x=ls2GravityPuzzle.player.x;player.y=ls2GravityPuzzle.player.y;}
            if(ls2GravityPuzzle)window.__mbLS2EscapeHeartPos={x:ls2GravityPuzzle.player.x,y:ls2GravityPuzzle.player.y};
        } else if (stage === "puzzleSolved") {
            if(player&&ls2GravityPuzzle){
                player.x=ls2GravityPuzzle.player.x;player.y=ls2GravityPuzzle.player.y;
                window.__mbLS2EscapeHeartPos={x:player.x,y:player.y};
            }
            if(f>=105){ls2StartEscapeRun();return;}
        } else if (stage === "collapseRun") {
            ls2UpdateCollapseRun(step);
            if(player&&ls2GravityPuzzle){player.x=ls2GravityPuzzle.player.x;player.y=ls2GravityPuzzle.player.y;}
        } else if (stage === "runForward") {
            if (player) {
                var runProgress = ls2Clamp(f/108,0,1);
                var runEase = runProgress*runProgress*(3-2*runProgress);
                player.x = ls2EscapeRunStart.x + Math.sin(f*.18)*5*(1-runProgress);
                player.y = ls2EscapeRunStart.y + (82-ls2EscapeRunStart.y)*runEase;
                window.__mbLS2EscapeHeartPos = {x:player.x,y:player.y};
            }
            if (f >= 108) {
                if (player) { player.x=200; player.y=410; }
                window.__mbLS2EscapeHeartPos = {x:200,y:410};
                ls2BeginChase();
                return;
            }
        }
        window.__mbLS2PhaseFrames = ls2EscapeFrame;
    }

    function ls2DrawEscapeBoulder(c,x,y,size,angle,alpha,cracked) {
        c.save();c.translate(x,y);c.rotate(angle||0);c.globalAlpha=alpha==null?1:alpha;
        var s=size;c.shadowColor="#8b806d";c.shadowBlur=ls2ReduceEffects?1:12;
        c.fillStyle="#62594c";c.strokeStyle="#c6b99e";c.lineWidth=2.2;
        c.beginPath();c.moveTo(-s*.92,-s*.18);c.lineTo(-s*.68,-s*.72);c.lineTo(-s*.16,-s);
        c.lineTo(s*.56,-s*.78);c.lineTo(s,-s*.12);c.lineTo(s*.72,s*.66);c.lineTo(s*.04,s);c.lineTo(-s*.72,s*.58);c.closePath();c.fill();c.stroke();
        c.shadowBlur=0;c.fillStyle="rgba(210,197,170,.20)";
        c.beginPath();c.moveTo(-s*.68,-s*.72);c.lineTo(-s*.16,-s);c.lineTo(s*.56,-s*.78);c.lineTo(s*.12,-s*.24);c.closePath();c.fill();
        c.strokeStyle=cracked?"#ff4a3e":"rgba(38,30,25,.86)";c.lineWidth=cracked?2.4:1.6;
        c.beginPath();c.moveTo(-s*.23,-s*.62);c.lineTo(-s*.04,-s*.1);c.lineTo(-s*.34,s*.26);c.moveTo(-s*.04,-s*.1);c.lineTo(s*.42,s*.2);
        if(cracked){c.moveTo(s*.12,-s*.24);c.lineTo(s*.52,-s*.58);c.lineTo(s*.68,-s*.18);}c.stroke();c.restore();
    }

    function ls2DrawEscapeBlackHole(c,now) {
        var h=ls2EscapeHole,r=Math.max(0,h.radius);if(r<1)return;
        c.save();
        var glow=c.createRadialGradient(h.x,h.y,Math.max(1,r*.14),h.x,h.y,r*1.9);
        glow.addColorStop(0,"rgba(0,0,0,1)");glow.addColorStop(.38,"rgba(3,0,12,.98)");
        glow.addColorStop(.62,"rgba(35,12,62,.82)");glow.addColorStop(.83,"rgba(112,38,151,.24)");glow.addColorStop(1,"rgba(112,38,151,0)");
        c.fillStyle=glow;c.beginPath();c.arc(h.x,h.y,r*1.9,0,Math.PI*2);c.fill();
        c.shadowColor="#a24cff";c.shadowBlur=ls2ReduceEffects?2:24;c.strokeStyle="rgba(186,119,255,.92)";c.lineWidth=2.6;
        c.beginPath();c.ellipse(h.x,h.y,r*1.12,r*.43,now*.0008,0,Math.PI*2);c.stroke();
        c.strokeStyle="rgba(230,194,255,.62)";c.lineWidth=1.1;c.beginPath();c.ellipse(h.x,h.y,r*.86,r*.31,-now*.0011,0,Math.PI*2);c.stroke();
        c.shadowBlur=0;c.fillStyle="#000";c.beginPath();c.arc(h.x,h.y,r*.68,0,Math.PI*2);c.fill();
        c.strokeStyle="rgba(255,255,255,.35)";c.lineWidth=1;c.beginPath();c.arc(h.x,h.y,r*.68,0,Math.PI*2);c.stroke();
        for(var i=0;i<7;i++){var a=now*.0014+i*Math.PI*2/7;c.strokeStyle=i%2?"rgba(183,112,255,.55)":"rgba(255,255,255,.36)";c.lineWidth=1.2;c.beginPath();c.moveTo(h.x+Math.cos(a)*r*.76,h.y+Math.sin(a)*r*.76);c.lineTo(h.x+Math.cos(a+1.1)*r*1.05,h.y+Math.sin(a+1.1)*r*.52);c.stroke();}
        c.restore();
    }

    function ls2DrawGravityPuzzle(c,now,stage) {
        var puzzle=ls2GravityPuzzle,t=now*.001;
        c.save();
        var bg=c.createLinearGradient(0,0,0,500);
        bg.addColorStop(0,"#090616");bg.addColorStop(.55,"#100923");bg.addColorStop(1,"#03030a");
        c.fillStyle=bg;c.fillRect(0,0,400,500);
        var nebula=c.createRadialGradient(200,250,10,200,250,255);
        nebula.addColorStop(0,"rgba(125,69,178,.24)");nebula.addColorStop(.52,"rgba(49,31,86,.18)");nebula.addColorStop(1,"rgba(0,0,0,0)");
        c.fillStyle=nebula;c.fillRect(0,70,400,430);
        for(var star=0;star<20;star++){
            var sx=(star*71+Math.sin(t*.7+star)*18)%400;
            var sy=(star*47+t*(8+star%4))%500;
            c.globalAlpha=.2+(star%4)*.12;c.fillStyle="#e9ddff";c.fillRect(sx,sy,1.3+(star%2),1.3+(star%2));
        }
        c.globalAlpha=1;
        var holeR=34+Math.sin(t*2.2)*3;
        var holeGlow=c.createRadialGradient(200,250,2,200,250,92);
        holeGlow.addColorStop(0,"rgba(0,0,0,1)");holeGlow.addColorStop(.38,"rgba(10,4,22,.95)");
        holeGlow.addColorStop(.65,"rgba(127,69,185,.24)");holeGlow.addColorStop(1,"rgba(127,69,185,0)");
        c.fillStyle=holeGlow;c.beginPath();c.arc(200,250,92,0,Math.PI*2);c.fill();
        c.strokeStyle="rgba(191,137,255,.62)";c.lineWidth=2;
        c.beginPath();c.ellipse(200,250,holeR*1.48,holeR*.52,t*.55,0,Math.PI*2);c.stroke();
        c.beginPath();c.ellipse(200,250,holeR*1.18,holeR*.39,-t*.7,0,Math.PI*2);c.stroke();
        c.fillStyle="#000";c.beginPath();c.arc(200,250,holeR,0,Math.PI*2);c.fill();

        if(puzzle&&puzzle.portals){
            for(var portalDraw=0;portalDraw<puzzle.portals.length;portalDraw++){
                var gate=puzzle.portals[portalDraw],gateSpin=t*1.5+portalDraw*Math.PI;
                c.save();c.translate(gate.x,gate.y);c.rotate(gateSpin);
                c.strokeStyle=gate.disabled?"#8b738f":"#8feaff";c.lineWidth=3;c.shadowColor=gate.disabled?"#5c455f":"#69ddff";c.shadowBlur=ls2ReduceEffects?1:16;
                c.beginPath();c.ellipse(0,0,gate.r+5,gate.r+11,0,0,Math.PI*2);c.stroke();
                c.strokeStyle="rgba(215,250,255,.72)";c.lineWidth=1.2;
                c.beginPath();c.ellipse(0,0,gate.r-2,gate.r+3,0,0,Math.PI*2);c.stroke();
                c.fillStyle=gate.disabled?"rgba(75,48,78,.32)":"rgba(85,201,255,.22)";c.beginPath();c.arc(0,0,gate.r,0,Math.PI*2);c.fill();
                c.fillStyle="#e9fbff";c.font="900 9px Arial,sans-serif";c.textAlign="center";c.fillText(portalDraw===0?"A":"B",0,3);
                c.restore();
            }
        }
        if(puzzle&&puzzle.anchor){
            var an=puzzle.anchor,anchorPower=ls2Clamp(an.hold/180,0,1);
            c.save();c.translate(an.x,an.y);
            c.strokeStyle=anchorPower>.05?"#e6c18e":"rgba(188,156,122,.48)";
            c.lineWidth=2;c.shadowColor="#e9bd7a";c.shadowBlur=anchorPower>0?14:3;
            c.beginPath();c.arc(0,0,an.r,0,Math.PI*2);c.stroke();
            c.beginPath();c.moveTo(-12,0);c.lineTo(12,0);c.moveTo(0,-12);c.lineTo(0,12);c.stroke();
            c.globalAlpha=.16+anchorPower*.45;c.fillStyle="#eac18a";c.beginPath();c.arc(0,0,an.r-4,0,Math.PI*2);c.fill();
            c.restore();
        }
        if(puzzle&&puzzle.wave&&puzzle.wave.phase!=="idle"){
            var waveRadius=puzzle.wave.phase==="warning"?24+(42-puzzle.wave.warning)*.5:puzzle.wave.radius;
            c.save();c.globalAlpha=puzzle.wave.phase==="warning"?.35+Math.sin(t*13)*.25:.72;
            c.strokeStyle="#d7a4ff";c.lineWidth=puzzle.wave.phase==="warning"?2:3;
            c.shadowColor="#bd79ff";c.shadowBlur=ls2ReduceEffects?1:14;
            c.beginPath();c.arc(200,250,waveRadius,0,Math.PI*2);c.stroke();c.restore();
        }
        if(puzzle&&puzzle.echo&&puzzle.echo.phase!=="idle"){
            var echo=puzzle.echo,echoAlpha=echo.phase==="warning"?.28+.18*Math.sin(t*12):.52;
            c.save();c.globalAlpha=echoAlpha;c.translate(echo.x,echo.y);
            c.shadowColor="#a77aff";c.shadowBlur=ls2ReduceEffects?1:20;c.strokeStyle="#b99aff";c.lineWidth=2;c.setLineDash([5,4]);
            c.beginPath();c.arc(0,0,28+Math.sin(t*4)*4,0,Math.PI*2);c.stroke();c.setLineDash([]);
            c.fillStyle="rgba(126,91,167,.22)";c.beginPath();c.moveTo(-22,-7);c.lineTo(-13,-24);c.lineTo(10,-27);c.lineTo(25,-5);c.lineTo(17,17);c.lineTo(-12,21);c.closePath();c.fill();
            c.strokeStyle="#d8c4ff";c.beginPath();c.moveTo(-9,-5);c.lineTo(-3,-8);c.moveTo(8,-5);c.lineTo(14,-8);c.stroke();
            if(echo.falsePlatform){
                c.globalAlpha=.25+.18*Math.sin(t*9);c.strokeStyle="#c8aaff";c.lineWidth=2;
                c.beginPath();c.moveTo(echo.falsePlatform.x-echo.falsePlatform.w/2,echo.falsePlatform.y);
                c.lineTo(echo.falsePlatform.x+echo.falsePlatform.w/2,echo.falsePlatform.y);c.stroke();
            }
            c.restore();
        }

        if(stage==="puzzleIntro"){
            var reveal=ls2Clamp((Number(window.__mbLS2PhaseFrames)||0)/108,0,1);
            c.save();c.globalAlpha=.45+reveal*.55;c.fillStyle="rgba(3,3,10,.64)";c.fillRect(25,175,350,145);
            c.strokeStyle="#b991e8";c.lineWidth=2;c.strokeRect(25,175,350,145);
            c.fillStyle="#fff";c.font="900 22px Arial,sans-serif";c.textAlign="center";c.fillText("ИЗНАНКА КАМНЯ",200,220);
            c.font="bold 13px Arial,sans-serif";c.fillStyle="#dfcaff";c.fillText("ТРИ ЯДРА. ТРИ ГНЕЗДА. ОДИН ВЫХОД.",200,250);
            c.font="bold 11px Arial,sans-serif";c.fillStyle="#fff";c.fillText("УПРАВЛЯЙ ГРАВИТАЦИЕЙ, ЧТОБЫ ОСВОБОДИТЬСЯ",200,278);
            c.restore();c.restore();return;
        }
        if(!puzzle){c.restore();return;}

        var heart=puzzle.player;
        var tide=Math.floor(puzzle.frames/480)%2===0?"ПРИТЯЖЕНИЕ":"ОТТАЛКИВАНИЕ";
        // Show the force direction so the player can read how each core will move.
        for(var forceIndex=0;forceIndex<puzzle.cores.length;forceIndex++){
            var forceCore=puzzle.cores[forceIndex];
            if(forceCore.locked)continue;
            var fx=puzzle.polarity>0?heart.x-forceCore.x:forceCore.x-heart.x;
            var fy=puzzle.polarity>0?heart.y-forceCore.y:forceCore.y-heart.y;
            var forceLength=Math.hypot(fx,fy)||1;
            var ux=fx/forceLength,uy=fy/forceLength;
            var lineStart=puzzle.polarity>0?{x:forceCore.x,y:forceCore.y}:{x:heart.x,y:heart.y};
            var lineEnd=puzzle.polarity>0?{x:heart.x,y:heart.y}:{x:forceCore.x,y:forceCore.y};
            c.save();c.globalAlpha=.24;c.strokeStyle=puzzle.polarity>0?"#cba5ff":"#ff9b83";
            c.lineWidth=1.5;c.setLineDash([4,5]);c.beginPath();c.moveTo(lineStart.x,lineStart.y);
            c.lineTo(lineEnd.x,lineEnd.y);c.stroke();c.setLineDash([]);
            c.globalAlpha=.58;c.fillStyle=puzzle.polarity>0?"#d7bdff":"#ffb19a";
            c.beginPath();c.moveTo(lineEnd.x,lineEnd.y);
            c.lineTo(lineEnd.x-ux*10-uy*4,lineEnd.y-uy*10+ux*4);
            c.lineTo(lineEnd.x-ux*10+uy*4,lineEnd.y-uy*10-ux*4);c.closePath();c.fill();c.restore();
        }
        for(var i=0;i<puzzle.platforms.length;i++){
            var pl=puzzle.platforms[i],cycle=(puzzle.frames+pl.phase)%pl.period;
            pl.active=cycle<pl.on||(i===0&&puzzle.anchor&&puzzle.anchor.hold>0);
            pl.warning=!pl.active&&cycle>=pl.on&&cycle<pl.on+24;
            var floatY=pl.y+Math.sin(t*.8+i*2)*4;
            c.save();c.globalAlpha=pl.active?.78:(pl.warning?.38:.12);c.translate(pl.x,floatY);
            c.globalAlpha*=pl.fall>0?Math.max(.05,1-pl.fall):1;
            c.fillStyle=pl.active?"#554865":"#392b4b";c.strokeStyle=pl.warning?"#f2b5ff":"#a88abe";
            c.shadowColor=pl.warning?"#d39bff":"#805fa6";c.shadowBlur=pl.warning?15:7;
            c.beginPath();c.moveTo(-pl.w/2,0);c.lineTo(-pl.w*.34,-pl.h/2);c.lineTo(pl.w*.33,-pl.h/2);
            c.lineTo(pl.w/2,0);c.lineTo(pl.w*.32,pl.h/2);c.lineTo(-pl.w*.32,pl.h/2);c.closePath();c.fill();c.stroke();
            if(pl.warning||pl.fall>0){
                c.strokeStyle="#efb2ff";c.lineWidth=1.5;c.beginPath();c.moveTo(-pl.w*.12,-pl.h*.35);
                c.lineTo(-pl.w*.02,0);c.lineTo(-pl.w*.28,pl.h*.34);c.moveTo(-pl.w*.02,0);
                c.lineTo(pl.w*.2,pl.h*.22);c.stroke();
            }
            c.restore();
        }
        for(var s=0;s<puzzle.sockets.length;s++){
            var socket=puzzle.sockets[s],core=puzzle.cores[s],pulse=1+Math.sin(t*2+s)*.08;
            c.save();c.translate(socket.x,socket.y);c.scale(pulse,pulse);
            c.strokeStyle=core.locked?"#c8a9ff":"rgba(190,157,224,.78)";
            c.lineWidth=core.locked?4:2;c.shadowColor=core.locked?"#cba5ff":"#9973c7";c.shadowBlur=core.locked?18:8;
            c.beginPath();c.arc(0,0,socket.r,0,Math.PI*2);c.stroke();
            c.setLineDash([5,4]);c.lineWidth=1.2;c.beginPath();c.arc(0,0,socket.r+8,0,Math.PI*2);c.stroke();c.setLineDash([]);
            if(core.dock>0&&!core.locked){
                c.strokeStyle="#fff";c.lineWidth=3;c.beginPath();
                c.arc(0,0,socket.r+12,-Math.PI/2,-Math.PI/2+Math.PI*2*ls2Clamp(core.dock/22,0,1));c.stroke();
            }
            if(core.locked){c.fillStyle="rgba(189,151,255,.18)";c.beginPath();c.arc(0,0,13,0,Math.PI*2);c.fill();}
            c.restore();
        }
        for(var k=0;k<puzzle.cores.length;k++){
            var stone=puzzle.cores[k];
            c.save();c.translate(stone.x,stone.y);c.rotate(stone.spin);
            var stoneColor=stone.locked?"#b69bd6":stone.color||"#9d79c7";
            c.shadowColor=stoneColor;c.shadowBlur=stone.locked?17:10;
            c.fillStyle=stone.locked?"#8b6ea9":(stone.kind==="heavy"?"#66533f":(stone.kind==="unstable"?"#375f50":"#3e5e70"));
            c.strokeStyle=stone.locked?"#f0dfff":stoneColor;c.lineWidth=2;
            c.beginPath();c.moveTo(-stone.r*.9,-stone.r*.2);c.lineTo(-stone.r*.58,-stone.r*.9);
            c.lineTo(stone.r*.12,-stone.r);c.lineTo(stone.r*.92,-stone.r*.4);
            c.lineTo(stone.r*.8,stone.r*.58);c.lineTo(stone.r*.08,stone.r);
            c.lineTo(-stone.r*.86,stone.r*.48);c.closePath();c.fill();c.stroke();
            c.shadowBlur=0;c.strokeStyle="rgba(236,215,255,.7)";c.lineWidth=1.2;
            c.beginPath();c.moveTo(-stone.r*.36,-stone.r*.55);c.lineTo(-stone.r*.08,-stone.r*.08);
            c.lineTo(-stone.r*.32,stone.r*.48);c.moveTo(-stone.r*.08,-stone.r*.08);
            c.lineTo(stone.r*.46,stone.r*.27);c.stroke();
            c.fillStyle="#f1ddff";c.font="900 10px Arial,sans-serif";c.textAlign="center";c.fillText(String(stone.index+1),0,4);c.restore();
            if(!stone.locked){
                c.save();c.globalAlpha=.38+Math.sin(t*4+k)*.14;c.strokeStyle="#d3b1ff";c.lineWidth=1;
                c.beginPath();c.arc(stone.x,stone.y,stone.r+7+Math.sin(t*3+k)*2,0,Math.PI*2);c.stroke();c.restore();
            }

            c.save();c.fillStyle=stoneColor;c.font="900 8px Arial,sans-serif";c.textAlign="center";
            c.fillText(stone.kind==="heavy"?"ТЯЖ":(stone.kind==="unstable"?"ИСКР":"ОТР"),stone.x,stone.y+stone.r+13);c.restore();
            if(stone.kind==="unstable"&&!stone.locked&&stone.pulseWarning>0){
                c.save();c.globalAlpha=.35+Math.sin(t*14)*.2;c.strokeStyle="#9cffc4";c.lineWidth=2;
                c.beginPath();c.arc(stone.x,stone.y,stone.r+14+(38-stone.pulseWarning)*1.2,0,Math.PI*2);c.stroke();c.restore();
            }else if(stone.kind==="unstable"&&stone.pulseFlash>0){
                c.save();c.globalAlpha=stone.pulseFlash/24*.6;c.strokeStyle="#b1ffd0";c.lineWidth=4;
                c.beginPath();c.arc(stone.x,stone.y,stone.r+stone.pulseFlash*4,0,Math.PI*2);c.stroke();c.restore();
            }
        }
        c.save();c.globalAlpha=.18;c.fillStyle="#ff3445";c.beginPath();c.arc(heart.x,heart.y,27,0,Math.PI*2);c.fill();c.restore();
        ls2DrawChaseHeart(c,heart.x,heart.y,1.08);

        c.save();c.fillStyle="rgba(3,3,11,.88)";c.fillRect(17,12,366,66);c.strokeStyle="#aa86ce";c.lineWidth=1.5;c.strokeRect(17,12,366,66);
        c.fillStyle="#fff";c.font="900 15px Arial,sans-serif";c.textAlign="center";c.fillText("ИЗНАНКА КАМНЯ",200,32);
        c.fillStyle="#e4d3ff";c.font="bold 10px Arial,sans-serif";c.fillText("ТРИ ЯДРА: ТЯЖЕСТЬ · ИМПУЛЬС · ПОРТАЛЫ",200,49);
        c.fillStyle="#f1e7ff";c.font="900 11px Arial,sans-serif";
        c.fillText("ЗАМКИ: "+puzzle.locked+"/3   ·   ПРИЛИВ: "+tide,200,66);c.restore();
        c.save();c.fillStyle="rgba(12,7,23,.72)";c.fillRect(30,84,340,23);
        c.fillStyle="#f0e2ff";c.font="bold 9px Arial,sans-serif";c.textAlign="center";
        c.fillText("A/B: ПОРТАЛЫ ОТРАЖАЮЩЕГО ЯДРА · ЯКОРЬ: ТЯЖЁЛОЕ ЯДРО",200,99);c.restore();
        if(stage==="puzzleSolved"){
            var solvedProgress=ls2Clamp((Number(window.__mbLS2PhaseFrames)||0)/105,0,1);
            c.save();c.globalAlpha=.35+solvedProgress*.55;c.strokeStyle="#ead8ff";c.lineWidth=2.5;
            c.shadowColor="#c99dff";c.shadowBlur=ls2ReduceEffects?1:18;
            for(var ray=0;ray<puzzle.sockets.length;ray++){
                c.beginPath();c.moveTo(puzzle.sockets[ray].x,puzzle.sockets[ray].y);c.lineTo(200,250);c.stroke();
            }
            c.lineWidth=3+solvedProgress*4;c.beginPath();c.ellipse(200,250,35+solvedProgress*44,18+solvedProgress*24,t*.3,0,Math.PI*2);c.stroke();
            c.fillStyle="rgba(207,166,255,"+(.08+solvedProgress*.18)+")";c.beginPath();c.arc(200,250,18+solvedProgress*34,0,Math.PI*2);c.fill();
            c.restore();
            c.save();c.fillStyle="rgba(5,3,14,.91)";c.fillRect(45,190,310,64);
            c.strokeStyle="#d8b4ff";c.lineWidth=2;c.strokeRect(45,190,310,64);
            c.fillStyle="#fff";c.font="900 16px Arial,sans-serif";c.textAlign="center";
            c.fillText("ТРИ ЗАМКА СИНХРОНИЗИРОВАНЫ",200,216);
            c.fillStyle="#e1c7ff";c.font="bold 12px Arial,sans-serif";c.fillText("ПОРТАЛ ОТКРЫТ!",200,238);c.restore();
        }else{
            c.save();c.fillStyle="rgba(3,3,10,.84)";c.fillRect(10,466,380,25);
            c.strokeStyle="rgba(186,155,220,.65)";c.strokeRect(10,466,380,25);
            c.fillStyle="#f1e8ff";c.font="bold 10px Arial,sans-serif";c.textAlign="center";
            c.fillText("ДЖОЙСТИК / WASD: ДВИЖЕНИЕ   ·   КНОПКА / SPACE: СМЕНА ПОЛЯРНОСТИ",200,482);c.restore();
        }
        if(puzzle.polarityFlash>0){c.save();c.globalAlpha=puzzle.polarityFlash/16*.32;c.fillStyle=puzzle.polarity>0?"#ba8dff":"#ff8b72";c.fillRect(0,80,400,420);c.restore();}
        c.restore();
    }

    function ls2DrawCollapseRun(c,now) {
        var puzzle=ls2GravityPuzzle,run=puzzle&&puzzle.exitRun;
        if(!puzzle||!run){c.fillStyle="#05040a";c.fillRect(0,0,400,500);return;}
        var player=puzzle.player,t=now*.001,progress=ls2Clamp(run.frames/660,0,1);
        c.save();
        var bg=c.createLinearGradient(0,0,0,500);
        bg.addColorStop(0,"#080511");bg.addColorStop(.55,"#170b25");bg.addColorStop(1,"#030309");
        c.fillStyle=bg;c.fillRect(0,0,400,500);
        var glow=c.createRadialGradient(200,250,20,200,250,230);
        glow.addColorStop(0,"rgba(125,69,178,.18)");glow.addColorStop(1,"rgba(0,0,0,0)");
        c.fillStyle=glow;c.fillRect(0,70,400,430);
        var wall=progress*24;
        c.fillStyle="rgba(11,7,18,.92)";c.fillRect(0,80,17+wall,420);c.fillRect(383-wall,80,17+wall,420);
        c.strokeStyle="rgba(181,125,218,.5)";c.lineWidth=2;
        c.beginPath();c.moveTo(17+wall,80);c.lineTo(17+wall,500);c.moveTo(383-wall,80);c.lineTo(383-wall,500);c.stroke();
        for(var crack=0;crack<6;crack++){
            var cy=(crack*83+run.frames*1.8)%470+30;
            c.strokeStyle="rgba(198,151,231,.16)";c.beginPath();
            c.moveTo(18+wall,cy);c.lineTo(31+wall,cy+13);c.lineTo(23+wall,cy+28);c.stroke();
            c.beginPath();c.moveTo(382-wall,cy+14);c.lineTo(365-wall,cy+24);c.lineTo(374-wall,cy+39);c.stroke();
        }
        var portal=run.portal;
        c.save();c.translate(portal.x,portal.y);c.rotate(t*1.3);
        c.shadowColor="#d6a5ff";c.shadowBlur=ls2ReduceEffects?2:24;
        c.strokeStyle="#e3c2ff";c.lineWidth=4+portal.flash*.12;
        c.beginPath();c.ellipse(0,0,portal.r+9+Math.sin(t*5)*3,portal.r+18+Math.cos(t*4)*3,.1,0,Math.PI*2);c.stroke();
        c.strokeStyle="rgba(151,214,255,.86)";c.lineWidth=2;
        c.beginPath();c.ellipse(0,0,portal.r-3,portal.r+7,-.2,0,Math.PI*2);c.stroke();
        c.fillStyle="rgba(93,39,139,.55)";c.beginPath();c.arc(0,0,portal.r-4,0,Math.PI*2);c.fill();
        c.fillStyle="#fff";c.font="900 10px Arial,sans-serif";c.textAlign="center";c.fillText("ВЫХОД",0,4);c.restore();
        for(var ri=0;ri<run.rocks.length;ri++){
            var rock=run.rocks[ri];
            if(rock.warning>0){
                c.save();c.globalAlpha=.3+Math.sin(t*15+ri)*.22;c.strokeStyle="#ff8b79";c.lineWidth=2;
                c.beginPath();c.arc(rock.x,rock.y,rock.r+10,0,Math.PI*2);c.stroke();
                c.fillStyle="rgba(255,81,69,.12)";c.fillRect(rock.x-8,86,16,390);c.restore();
            }else ls2DrawEscapeBoulder(c,rock.x,rock.y,rock.r,rock.spin,.95,false);
        }
        c.save();c.globalAlpha=.13+.08*Math.sin(t*4);c.fillStyle="#c3a0e9";
        c.beginPath();c.moveTo(42,180);c.lineTo(54,145);c.lineTo(83,137);c.lineTo(101,167);c.lineTo(91,205);c.lineTo(57,207);c.closePath();c.fill();c.restore();
        if(run.hitFlash>0){c.save();c.globalAlpha=run.hitFlash/27*.32;c.fillStyle="#ff2424";c.fillRect(17,80,366,420);c.restore();}
        c.save();c.globalAlpha=.2;c.fillStyle="#ff3445";c.beginPath();c.arc(player.x,player.y,29,0,Math.PI*2);c.fill();c.restore();
        if(run.fatalHit){
            c.save();c.fillStyle="rgba(20,0,0,.84)";c.fillRect(38,205,324,82);
            c.strokeStyle="#ff3939";c.lineWidth=2;c.strokeRect(38,205,324,82);
            c.fillStyle="#fff";c.font="900 22px Arial,sans-serif";c.textAlign="center";
            c.fillText("ТЫ ПОГИБ",200,238);
            c.fillStyle="#ffb5b5";c.font="900 12px Arial,sans-serif";
            c.fillText("КАМЕНЬ РАЗДАВИЛ СЕРДЦЕ",200,262);
            c.restore();
        }
        ls2DrawChaseHeart(c,player.x,player.y,1.08);
        c.save();c.fillStyle="rgba(4,3,11,.9)";c.fillRect(15,12,370,61);c.strokeStyle="#d1a7ef";c.lineWidth=1.5;c.strokeRect(15,12,370,61);
        c.fillStyle="#fff";c.font="900 15px Arial,sans-serif";c.textAlign="center";c.fillText("ОБВАЛ ИЗНАНКИ",200,33);
        c.fillStyle="#f2dfff";c.font="900 13px Arial,sans-serif";c.fillText("ДОБЕРИСЬ ДО ПОРТАЛА",200,53);
        c.fillStyle=run.timeLeft<150?"#ff8b79":"#e6d3ff";c.font="900 12px Arial,sans-serif";
        c.fillText("ВРЕМЯ: "+Math.ceil(run.timeLeft/60)+" СЕК.",200,67);c.restore();
        c.save();c.fillStyle="rgba(4,3,10,.82)";c.fillRect(30,468,340,23);
        c.strokeStyle="rgba(203,164,230,.55)";c.strokeRect(30,468,340,23);
        c.fillStyle="#fff";c.font="bold 9px Arial,sans-serif";c.textAlign="center";
        c.fillText(run.fatalHit?"ПОРАЖЕНИЕ":"WASD / СТРЕЛКИ / ДЖОЙСТИК: УКЛОНЯЙСЯ ОТ КАМНЕЙ",200,483);c.restore();
        c.restore();
    }

    function ls2DrawEscapeScene(c) {
        var f=ls2EscapeFrame,stage=ls2EscapeStage||"stoneBarrier";
        var now=typeof performance!=="undefined"?performance.now():Date.now();
        if(stage==="collapseRun"){ls2DrawCollapseRun(c,now);return;}
        if(stage==="puzzleIntro"||stage==="puzzle"||stage==="puzzleSolved"){
            ls2DrawGravityPuzzle(c,now,stage);return;
        }
        var boss=typeof livingStoneBoss!=="undefined"?livingStoneBoss:null;
        var player=typeof livingStonePlayer!=="undefined"?livingStonePlayer:null;
        var heartX=player?Number(player.x)||200:200,heartY=player?Number(player.y)||410:410;
        var center=ls2EscapePrisonCenter;
        c.save();
        c.fillStyle="rgba(3,4,9,.20)";c.fillRect(0,65,400,435);

        // First the Prime seals himself inside a ring of enormous boulders.
        var bossShieldAlpha=0;
        if(stage==="stoneBarrier"||stage==="blackHole"||stage==="prison") bossShieldAlpha=1;
        else if(stage==="dialogue") bossShieldAlpha=1-ls2Clamp(f/58,0,1);
        else if(stage==="flee") bossShieldAlpha=1-ls2Clamp((f+58)/92,0,1);
        if(bossShieldAlpha>.015){
            var formation=stage==="stoneBarrier"?ls2Clamp(f/92,0,1):1;
            formation=formation*formation*(3-2*formation);
            var bossX=boss?boss.x:ls2EscapeBossStart.x;
            var bossY=boss?boss.y:ls2EscapeBossStart.y;
            for(var i=0;i<9;i++){
                var a=-Math.PI/2+i*Math.PI*2/9;
                var spread=154-57*formation;
                var bx=bossX+Math.cos(a)*spread;
                var by=bossY+Math.sin(a)*(spread*.77);
                var size=35+(i%3)*7;
                ls2DrawEscapeBoulder(c,bx,by,size,a*.18+Math.sin(now/500+i)*.04,bossShieldAlpha,false);
            }
            c.save();c.globalAlpha=.85*bossShieldAlpha;c.strokeStyle="#d1c2a5";c.lineWidth=3;
            c.shadowColor="#b9a17c";c.shadowBlur=ls2ReduceEffects?1:13;
            c.beginPath();c.ellipse(bossX,bossY,101,80,0,0,Math.PI*2);c.stroke();
            c.setLineDash([8,6]);c.lineWidth=1.2;c.strokeStyle="rgba(239,225,199,.8)";
            c.beginPath();c.ellipse(bossX,bossY,115,91,0,0,Math.PI*2);c.stroke();c.restore();
        }

        if(stage==="blackHole"){
            c.save();ls2DrawEscapeBlackHole(c,now);c.restore();
            c.save();c.globalAlpha=.8;c.strokeStyle="rgba(185,126,255,.62)";c.lineWidth=1.4;
            for(var v=0;v<8;v++){
                var va=now*.001+v*Math.PI/4;
                c.beginPath();c.moveTo(ls2EscapeHole.x+Math.cos(va)*ls2EscapeHole.radius*.7,ls2EscapeHole.y+Math.sin(va)*ls2EscapeHole.radius*.7);
                c.lineTo(ls2EscapeHole.x+Math.cos(va+1.1)*ls2EscapeHole.radius*1.8,ls2EscapeHole.y+Math.sin(va+1.1)*ls2EscapeHole.radius*1.8);c.stroke();
            }
            c.restore();
        } else if(stage==="prison" && ls2EscapeHole.radius>1){
            c.save();c.globalAlpha=1-ls2Clamp(f/55,0,1);ls2DrawEscapeBlackHole(c,now);c.restore();
        }

        // The second ring is the prison that closes around the heart.
        var cageVisible=stage==="prison"||stage==="dialogue"||stage==="flee"||stage==="breakBarrier"||stage==="runForward";
        if(cageVisible && stage!=="runForward"){
            var cageProgress=stage==="prison"?ls2Clamp(f/60,0,1):1;
            var cageFade=stage==="flee"?1:1;
            if(stage==="prison") cageProgress=cageProgress*cageProgress*(3-2*cageProgress);
            c.save();c.globalAlpha=cageFade;
            c.strokeStyle="#c8b99a";c.lineWidth=stage==="breakBarrier"?4:5;
            c.shadowColor="#a99271";c.shadowBlur=ls2ReduceEffects?1:12;
            c.beginPath();c.ellipse(center.x,center.y,108*cageProgress,86*cageProgress,0,0,Math.PI*2);c.stroke();
            c.strokeStyle="rgba(225,213,190,.72)";c.lineWidth=1.4;
            c.beginPath();c.ellipse(center.x,center.y,92*cageProgress,70*cageProgress,0,0,Math.PI*2);c.stroke();
            c.restore();
            for(var k=0;k<8;k++){
                var ka=-Math.PI/2+k*Math.PI/4;
                var px=center.x+Math.cos(ka)*108*cageProgress;
                var py=center.y+Math.sin(ka)*86*cageProgress;
                ls2DrawEscapeBoulder(c,px,py,(52+(k%3)*8)*(.3+.7*cageProgress),ka*.22,
                    stage==="prison"?.45+cageProgress*.55:1,false);
            }
            if(stage==="breakBarrier"){
                c.save();c.fillStyle="rgba(4,5,10,.88)";c.fillRect(45,76,310,47);
                c.strokeStyle="#d0bea0";c.lineWidth=1.5;c.strokeRect(45,76,310,47);
                c.fillStyle="#fff1d2";c.font="900 12px Arial,sans-serif";c.textAlign="center";
                c.fillText("РАЗРУШЬ КАМЕННУЮ ТЮРЬМУ",200,95);
                c.fillStyle="rgba(255,255,255,.18)";c.fillRect(82,104,236,7);
                c.fillStyle="#e1b987";c.fillRect(82,104,236*(ls2EscapePrisonHp/ls2EscapePrisonMaxHp),7);
                c.font="bold 9px Arial,sans-serif";c.fillStyle="#fff";c.fillText("ОСТАЛОСЬ: "+ls2EscapePrisonHp,200,119);
                c.restore();
            }
        }

        if(stage!=="runForward"){
            c.save();c.globalAlpha=.17;c.fillStyle="#ff2228";c.shadowColor="#ff1717";c.shadowBlur=ls2ReduceEffects?1:17;
            c.beginPath();c.arc(heartX,heartY,28+Math.sin(now/85)*3,0,Math.PI*2);c.fill();c.restore();
            ls2DrawChaseHeart(c,heartX,heartY,stage==="blackHole"?1+Math.sin(now/70)*.035:1.06);
        } else {
            var runP=ls2Clamp(f/108,0,1);
            for(var trail=0;trail<9;trail++){
                var tx=heartX+(trail-4)*9+Math.sin(now/45+trail)*3;
                var ty=heartY+24+trail*8+(now*.16+trail*24)%34;
                c.save();c.globalAlpha=(1-trail/10)*.45;c.strokeStyle=trail%2?"#ff8b79":"#fff0d5";c.lineWidth=1.5+(1-trail/9)*2;
                c.beginPath();c.moveTo(tx,ty);c.lineTo(tx+(trail-4)*3,ty+18+runP*12);c.stroke();c.restore();
            }
            c.save();c.translate(heartX,heartY);c.rotate(-.08+Math.sin(now/34)*.1);c.scale(1.14+Math.sin(now/31)*.08,.88+Math.cos(now/31)*.08);
            ls2DrawChaseHeart(c,0,0,1.15);c.restore();
            c.save();c.fillStyle="rgba(4,5,10,.72)";c.fillRect(30,72,340,36);
            c.strokeStyle="#ff8a72";c.strokeRect(30,72,340,36);c.fillStyle="#fff";c.font="900 14px Arial,sans-serif";c.textAlign="center";
            c.fillText("СЕРДЦЕ БЕЖИТ ЗА НИМ!",200,95);c.restore();
        }

        if(stage==="stoneBarrier"){
            c.save();c.fillStyle="rgba(5,6,9,.88)";c.fillRect(34,80,332,42);
            c.strokeStyle="#d3c3a6";c.strokeRect(34,80,332,42);c.fillStyle="#fff0d6";
            c.font="900 12px Arial,sans-serif";c.textAlign="center";
            c.fillText(f<92?"СУПЕР ЖИВОЙ КАМЕНЬ СОЗДАЁТ БАРЬЕР":"ПУЛИ НЕ ПРОХОДЯТ СКВОЗЬ КАМНИ",200,105);
            c.restore();
        } else if(stage==="blackHole"){
            var seconds=Math.floor(f/60)+1;
            c.save();c.fillStyle="rgba(5,4,12,.88)";c.fillRect(26,77,348,43);
            c.strokeStyle="#a979df";c.strokeRect(26,77,348,43);c.fillStyle="#f1ddff";
            c.font="900 12px Arial,sans-serif";c.textAlign="center";
            c.fillText("СОПРОТИВЛЯЙСЯ! ПРИТЯЖЕНИЕ УСИЛИВАЕТСЯ",200,95);
            c.font="bold 10px Arial,sans-serif";c.fillText("СИЛА ЧЁРНОЙ ДЫРЫ: "+seconds,200,111);c.restore();
        } else if(stage==="prison"){
            c.save();c.fillStyle="rgba(5,5,9,.88)";c.fillRect(58,78,284,38);
            c.strokeStyle="#d0bea0";c.strokeRect(58,78,284,38);c.fillStyle="#fff0d5";
            c.font="900 12px Arial,sans-serif";c.textAlign="center";c.fillText("КАМЕННАЯ ТЮРЬМА ЗАМКНУЛАСЬ!",200,102);c.restore();
        } else if(stage==="dialogue"){
            var line=Math.min(2,Math.floor(f/240));
            c.save();c.fillStyle="rgba(3,5,9,.96)";c.fillRect(15,295,370,91);
            c.strokeStyle="#c2b092";c.lineWidth=2;c.strokeRect(15,295,370,91);
            c.fillStyle="#d8c8aa";c.font="900 11px Arial,sans-serif";c.textAlign="left";
            c.fillText("СУПЕР ЖИВОЙ КАМЕНЬ",29,315);
            c.fillStyle="#fff";c.textAlign="center";
            if(line===0){c.font="bold 14px Arial,sans-serif";c.fillText("Мне придется сделать очень плохое дело....",200,352);}
            else if(line===1){c.font="bold 14px Arial,sans-serif";c.fillText("Я не подозревал, что придется",200,345);c.fillText("использовать этот план.",200,365);}
            else{c.font="900 22px Arial,sans-serif";c.fillText("ДОСВИДАНИЯ!!!!",200,355);}
            c.fillStyle="rgba(255,255,255,.28)";c.fillRect(29,374,342,3);
            c.fillStyle="#d2bda0";c.fillRect(29,374,342*((f%240)/240),3);
            c.restore();
            if(f<64){
                c.save();c.globalAlpha=1-f/64;c.fillStyle="#d9c6a7";c.font="900 10px Arial,sans-serif";c.textAlign="center";
                c.fillText("КАМЕНЬ УБИРАЕТ ЗАЩИТНЫЙ БАРЬЕР...",200,265);c.restore();
            }
        } else if(stage==="flee"){
            c.save();c.fillStyle="rgba(4,5,9,.84)";c.fillRect(42,78,316,43);
            c.strokeStyle="#e4d1ad";c.strokeRect(42,78,316,43);c.fillStyle="#fff";
            c.font="900 16px Arial,sans-serif";c.textAlign="center";c.fillText("ПРАЙМ УБЕГАЕТ!",200,106);c.restore();
        }
        if(ls2EscapeShotFlash>0 && stage==="stoneBarrier"){
            c.save();c.globalAlpha=Math.min(1,ls2EscapeShotFlash/12);c.strokeStyle="#fff0c8";c.lineWidth=3;
            c.shadowColor="#fff0c8";c.shadowBlur=15;c.beginPath();c.arc(ls2EscapeShotPoint.x,ls2EscapeShotPoint.y,10+(12-ls2EscapeShotFlash)*1.4,0,Math.PI*2);c.stroke();c.restore();
        }
        c.restore();
    }

    function ls2BeginChase() {
        if (!ls2Live() || ls2ChaseTriggered) return;
        ls2ChaseTriggered=true; ls2ChaseStarAid=ls2HasWaystarAid();
        ls2StarAssistActive=ls2ChaseStarAid;
        ls2ChaseFrames=0; ls2ChaseDuration=6960;
        ls2ChaseLane=1; ls2ChaseObstacles=[]; ls2ChaseSpawnTimer=90;
        ls2ChaseGuard=ls2ChaseStarAid?1:0; ls2ChaseGuardTimer=240;
        ls2ChaseLives=3; ls2ChaseFailed=false; ls2ChaseFailTimer=0;
        ls2ChaseJumpTimer=0; ls2ChaseSlideTimer=0;
        ls2StarAssistCooldown=480; ls2StarAssistFlash=0;
        window.__mbLS2GreenPhase="chase"; window.__mbLS2PhaseFrames=0;
        window.__mbLS2ChaseLane=1; window.__mbLS2ChaseStarAid=ls2ChaseStarAid;
        window.__mbLS2RunnerActive=true;
        window.__mbLS2ChaseJumpTimer=0; window.__mbLS2ChaseSlideTimer=0;
        ls2UniqueAttacks=[]; ls2UniqueCracks=[]; ls2UniqueDecoys=[]; ls2BossDash=null; ls2ShellBreak=null;
        if (typeof livingStoneAttacks!=="undefined") livingStoneAttacks.length=0;
        if (typeof livingStoneBullets!=="undefined") livingStoneBullets.length=0;
        if (typeof livingStoneParticles!=="undefined") livingStoneParticles.length=0;
        if (typeof livingStonePlayer!=="undefined") { livingStonePlayer.x=200; livingStonePlayer.y=410; }
        if (typeof livingStoneBoss!=="undefined") { livingStoneBoss.x=200; livingStoneBoss.y=95; livingStoneBoss.vx=0; }
        ls2BossStun=0;
        ls2StopChaseMusic();
        // The 10-second cinematic fade may already have completed; stop any remaining tail
        // before switching to the Star or standard chase theme.
        ls2StopBossMusic();
        window.__mbExclusiveBossMusicOwner = window.__mbLS2BackstoryMusicActive === true
            ? "living_stone_backstory" : "living_stone_super_chase";
        var sharedRunnerStarted = false;
        if (typeof window.MBStartLivingStoneChase === "function") {
            sharedRunnerStarted = window.MBStartLivingStoneChase({
                superMode: true,
                starAid: ls2ChaseStarAid,
                onComplete: function () {
                    window.__mbLS2RunnerActive = false;
                    ls2EndChase();
                }
            }) === true;
        }
        if (!sharedRunnerStarted) {
            window.__mbLS2RunnerActive = false;
            if (ls2ChaseStarAid) {
                if (typeof spawnLivingStoneText==="function") spawnLivingStoneText(200,320,"ПУТЕВОДНАЯ ЗВЕЗДА: Я ПРИШЛА ВЕРНУТЬ ДОЛГ!","#aeeaff",120);
            } else {
                if (typeof spawnLivingStoneText==="function") spawnLivingStoneText(200,320,"ТЕБЕ ПРИДЁТСЯ БЕЖАТЬ САМОМУ!","#ff967d",100);
            }
        }
        // The shared runner intentionally skips music in super mode. Start the selected
        // theme here so both the shared and native fallback runners receive the same track.
        ls2StartChaseMusic();
        if (typeof livingStoneScreenFlash!=="undefined") {
            livingStoneScreenFlash=14; livingStoneScreenFlashColor=ls2ChaseStarAid?"#9deaff":"#ff4c37";
        }
        if (typeof playArenaSound==="function") playArenaSound(64,"sawtooth",0.55,0.16);
    }
    function ls2SpawnChaseObstacle() {
        if (ls2ChaseObstacles.length>=4) return;
        ls2ChaseObstacles.push({lane:Math.floor(Math.random()*3),
            kind:Math.random()<0.62?"rubble":"overhang",y:90,warning:27,
            speed:(ls2ChaseStarAid?4.15:4.55)+Math.min(1,ls2ChaseFrames/950),
            spin:Math.random()*Math.PI*2,done:false});
    }
    function ls2UpdateChase(step) {
        if (ls2ChaseFailed) {
            ls2ChaseFailTimer -= step;
            if (ls2ChaseFailTimer <= 0) {
                ls2ChaseFailed = false;
                if (typeof window.MBLivingStoneSuperNativeDefeat === "function")
                    window.MBLivingStoneSuperNativeDefeat();
            }
            return;
        }
        ls2ChaseFrames+=step; ls2ChaseSpawnTimer-=step;
        ls2ChaseJumpTimer=Math.max(0,ls2ChaseJumpTimer-step);
        ls2ChaseSlideTimer=Math.max(0,ls2ChaseSlideTimer-step);
        window.__mbLS2ChaseJumpTimer=ls2ChaseJumpTimer;
        window.__mbLS2ChaseSlideTimer=ls2ChaseSlideTimer;
        if (ls2ChaseGuardTimer>0) ls2ChaseGuardTimer-=step;
        if (ls2ChaseStarAid && ls2ChaseGuard<=0 && ls2ChaseGuardTimer<=0) {
            ls2ChaseGuard=1; ls2ChaseGuardTimer=240;
            if (typeof spawnLivingStoneText==="function") spawnLivingStoneText(200,370,"ПУТЕВОДНАЯ ЗВЕЗДА СНОВА ПРИКРЫВАЕТ ТЕБЯ","#aeeaff",55);
        } else if (ls2ChaseGuardTimer<=0) ls2ChaseGuardTimer=240;
        if (ls2ChaseSpawnTimer<=0) {
            ls2SpawnChaseObstacle(); ls2ChaseSpawnTimer=(ls2ChaseStarAid?58:49)+Math.random()*13;
        }
        var hitY=405;
        for (var i=ls2ChaseObstacles.length-1;i>=0;i--) {
            var o=ls2ChaseObstacles[i];
            if (o.warning>0) o.warning=Math.max(0,o.warning-step);
            else {
                var oldY=o.y; o.y+=o.speed*step; o.spin+=0.07*step;
                if (!o.done && o.lane===ls2ChaseLane && oldY<hitY && o.y>=hitY) {
                    o.done=true;
                    var avoided=(o.kind==="rubble" && ls2ChaseJumpTimer>0)||(o.kind==="overhang" && ls2ChaseSlideTimer>0);
                    if (avoided) {
                        if (typeof spawnLivingStoneParticles==="function") spawnLivingStoneParticles(LS2_CHASE_LANES[o.lane],hitY,7,"#b7f4ff",3);
                    } else {
                        if (ls2ChaseStarAid && ls2ChaseGuard>0) {
                            ls2ChaseGuard=0; ls2ChaseGuardTimer=240;
                            if (typeof spawnLivingStoneParticles==="function") spawnLivingStoneParticles(LS2_CHASE_LANES[o.lane],hitY,14,"#9deaff",4);
                            if (typeof spawnLivingStoneText==="function") spawnLivingStoneText(200,365,"ПУТЕВОДНАЯ ЗВЕЗДА ОТРАЗИЛА УДАР! ЖИЗНИ СОХРАНЕНЫ","#aeeaff",65);
                        } else {
                            ls2ChaseLives=Math.max(0,ls2ChaseLives-1);
                            if (typeof spawnLivingStoneText==="function")
                                spawnLivingStoneText(200,365,"СТОЛКНОВЕНИЕ! ЖИЗНЕЙ: "+ls2ChaseLives,"#ff967d",65);
                            if (ls2ChaseLives<=0) {
                                ls2ChaseFailed=true; ls2ChaseFailTimer=36;
                                if (typeof spawnLivingStoneText==="function") spawnLivingStoneText(200,320,"ТРЕТЬЕ ПОПАДАНИЕ! ПОГОНЯ ПРОВАЛЕНА!","#ff514b",90);
                            }
                        }
                    }
                }
            }
            if (o.y>535) ls2ChaseObstacles.splice(i,1);
        }
    }
    function ls2BeginSkinStripCinematic() {
        var cardName = "";
        try {
            if (typeof getSecretHeartMainCardName === "function") {
                cardName = String(getSecretHeartMainCardName() || "");
            }
        } catch (e) {}
        ls2SkinStripCinematic = {
            active: true,
            frame: 0,
            duration: 318,
            cardName: cardName,
            playerX: 112,
            playerY: 392,
            grinderX: 307,
            grinderY: 389
        };
        window.__mbLS2SkinStripActive = true;
        window.__mbLS2SecretSkinStripped = false;
        window.__mbLS2SkinStripCardName = cardName;
        window.__mbLS2SkinStripFrame = 0;
        window.__mbLS2GreenPhase = "skinStrip";
        window.__mbLS2PhaseFrames = 0;
        if (typeof livingStonePlayer !== "undefined" && livingStonePlayer) {
            livingStonePlayer.x = 112;
            livingStonePlayer.y = 392;
        }
        if (typeof livingStoneState !== "undefined") livingStoneState = "skin_strip";
        if (typeof livingStoneAttacks !== "undefined") livingStoneAttacks.length = 0;
        if (typeof livingStoneBullets !== "undefined") livingStoneBullets.length = 0;
        if (typeof livingStoneParticles !== "undefined") livingStoneParticles.length = 0;
        if (typeof livingStoneTexts !== "undefined") livingStoneTexts.length = 0;
        if (typeof qteBullets !== "undefined") qteBullets.length = 0;
        if (typeof qtePunches !== "undefined") qtePunches.length = 0;
        if (typeof livingStoneShootTimer !== "undefined") livingStoneShootTimer = 0;
    }

    function ls2UpdateSkinStripCinematic() {
        var scene = ls2SkinStripCinematic;
        if (!scene || !scene.active) return;
        scene.frame = Math.min(scene.duration, scene.frame + 1);
        window.__mbLS2SkinStripFrame = scene.frame;
        if (scene.frame >= 49 && window.__mbLS2SecretSkinStripped !== true) {
            window.__mbLS2SecretSkinStripped = true;
            if (typeof spawnLivingStoneParticles === "function") {
                spawnLivingStoneParticles(scene.playerX, scene.playerY, ls2ReduceEffects ? 5 : 14, "#ffbd91", 3);
            }
        }
        if (scene.frame < scene.duration) return;

        scene.active = false;
        ls2SkinStripCinematic = null;
        window.__mbLS2SkinStripActive = false;
        window.__mbLS2SkinStripCardName = "";
        window.__mbLS2SkinStripFrame = 0;
        window.__mbLS2GreenPhase = "normal";
        window.__mbLS2PhaseFrames = 0;
        window.__mbLS2LastPhaseTime = typeof performance !== "undefined" ? performance.now() : Date.now();
        if (typeof livingStoneState !== "undefined") livingStoneState = "phase2";
        if (typeof livingStonePlayer !== "undefined" && livingStonePlayer) {
            livingStonePlayer.x = 200;
            livingStonePlayer.y = 400;
        }
        if (typeof livingStoneAttackTimer !== "undefined") livingStoneAttackTimer = 0;
        if (typeof livingStoneTypeTimer !== "undefined") livingStoneTypeTimer = 150;
        if (typeof livingStoneShootTimer !== "undefined") livingStoneShootTimer = 0;
        if (typeof livingStoneInvulnTimer !== "undefined") livingStoneInvulnTimer = 45;
        if (typeof livingStoneAttacks !== "undefined") livingStoneAttacks.length = 0;
        if (typeof livingStoneBullets !== "undefined") livingStoneBullets.length = 0;
        if (typeof livingStoneParticles !== "undefined") livingStoneParticles.length = 0;
        ls2BossStun = Math.max(ls2BossStun, 80);
        if (typeof spawnLivingStoneText === "function") {
            spawnLivingStoneText(200, 320, "ТЕПЕРЬ ТЫ БЕЗ СВОЕЙ ОБОЛОЧКИ.", "#ffbd91", 105);
        }
    }

    function ls2DrawSkinStripGrinder(c, x, y, progress, rotation, reduced) {
        if (progress <= 0) return;
        c.save();
        c.translate(x, y + (1 - progress) * 65);
        c.scale(progress, progress);
        c.globalAlpha *= Math.min(1, progress * 1.35);
        if (!reduced) {
            var glow = c.createRadialGradient(0, 0, 8, 0, 0, 76);
            glow.addColorStop(0, "rgba(255,104,57,.28)");
            glow.addColorStop(.58, "rgba(180,58,37,.12)");
            glow.addColorStop(1, "rgba(20,5,8,0)");
            c.fillStyle = glow;
            c.beginPath(); c.ellipse(0, 2, 78, 60, 0, 0, Math.PI * 2); c.fill();
        }

        // Каменно-металлическая опора и корпус.
        c.fillStyle = "#19191e"; c.strokeStyle = "#8b7565"; c.lineWidth = 3;
        c.beginPath();
        c.moveTo(-42, 16); c.lineTo(-34, -27); c.lineTo(-22, -39);
        c.lineTo(22, -39); c.lineTo(36, -22); c.lineTo(43, 18);
        c.lineTo(32, 35); c.lineTo(-32, 35); c.closePath();
        c.fill(); c.stroke();

        c.fillStyle = "#574536"; c.strokeStyle = "#d1b18d"; c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-31, -42); c.lineTo(-40, -67); c.lineTo(-27, -77);
        c.lineTo(27, -77); c.lineTo(40, -67); c.lineTo(31, -42); c.closePath();
        c.fill(); c.stroke();
        c.fillStyle = "#08090d"; c.beginPath(); c.ellipse(0, -70, 32, 8, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = "#f4d0a6"; c.lineWidth = 2;
        c.beginPath(); c.ellipse(0, -70, 27, 5.5, 0, 0, Math.PI * 2); c.stroke();

        // Круглая камера с зубчатым режущим диском, без каких-либо графичных деталей.
        c.fillStyle = "#07090d"; c.strokeStyle = "#bba18a"; c.lineWidth = 4;
        c.beginPath(); c.arc(0, -5, 28, 0, Math.PI * 2); c.fill(); c.stroke();
        c.save();
        c.rotate(rotation);
        for (var blade = 0; blade < 4; blade++) {
            c.save(); c.rotate(blade * Math.PI / 2);
            c.fillStyle = blade % 2 ? "#b9a58f" : "#e2c39e";
            c.strokeStyle = "#3e3029"; c.lineWidth = 1.5;
            c.beginPath(); c.moveTo(-5, -25); c.lineTo(7, -13); c.lineTo(2, -2);
            c.lineTo(-8, -8); c.closePath(); c.fill(); c.stroke();
            c.restore();
        }
        c.restore();
        c.fillStyle = "#1a1110"; c.strokeStyle = "#f0c89d"; c.lineWidth = 2;
        c.beginPath(); c.arc(0, -5, 8, 0, Math.PI * 2); c.fill(); c.stroke();

        // Болты и боковые пластины.
        for (var bolt = 0; bolt < 4; bolt++) {
            var ba = bolt * Math.PI / 2 + Math.PI / 4;
            c.fillStyle = "#f2d8b7";
            c.beginPath(); c.arc(Math.cos(ba) * 35, -5 + Math.sin(ba) * 35, 2.4, 0, Math.PI * 2); c.fill();
        }
        c.fillStyle = "#33251f"; c.strokeStyle = "#9e8065"; c.lineWidth = 2;
        c.fillRect(-28, 31, 56, 13); c.strokeRect(-28, 31, 56, 13);
        c.fillStyle = "#ff744b";
        c.fillRect(-14, 35, 28, 3);

        if (!reduced) {
            c.strokeStyle = "rgba(255,153,95,.82)"; c.lineWidth = 2;
            for (var spark = 0; spark < 3; spark++) {
                var a = rotation * 1.4 + spark * 2.1;
                c.beginPath();
                c.moveTo(Math.cos(a) * 39, -5 + Math.sin(a) * 39);
                c.lineTo(Math.cos(a) * 48, -5 + Math.sin(a) * 48 - 5);
                c.stroke();
            }
        }
        c.restore();
    }

    function ls2DrawSkinStripArm(c, handX, handY, frame) {
        var bendX = 201 + (handX - 201) * 0.48;
        var bendY = 162 + (handY - 162) * 0.42 - 22;
        c.save();
        c.lineCap = "round";
        c.lineJoin = "round";
        c.strokeStyle = "#241916"; c.lineWidth = 28;
        c.beginPath(); c.moveTo(222, 138); c.quadraticCurveTo(bendX, bendY, handX, handY); c.stroke();
        c.strokeStyle = "#76523d"; c.lineWidth = 20;
        c.beginPath(); c.moveTo(222, 136); c.quadraticCurveTo(bendX - 2, bendY - 3, handX, handY); c.stroke();
        c.strokeStyle = "rgba(225,183,141,.72)"; c.lineWidth = 3;
        c.beginPath(); c.moveTo(218, 132); c.quadraticCurveTo(bendX - 3, bendY - 6, handX - 3, handY - 3); c.stroke();

        c.translate(handX, handY);
        c.rotate(Math.atan2(handY - bendY, handX - bendX) + Math.PI / 2);
        c.fillStyle = "#8a6348"; c.strokeStyle = "#241916"; c.lineWidth = 3;
        c.beginPath();
        c.moveTo(-14, -8); c.lineTo(-18, 3); c.lineTo(-10, 13);
        c.lineTo(9, 14); c.lineTo(18, 3); c.lineTo(13, -10);
        c.lineTo(3, -15); c.lineTo(-8, -14); c.closePath();
        c.fill(); c.stroke();
        for (var finger = -1; finger <= 1; finger++) {
            c.fillStyle = "#a47b5b"; c.strokeStyle = "#302018"; c.lineWidth = 2;
            c.beginPath();
            c.roundRect(finger * 8 - 4, 3, 8, 17 + (finger === 0 ? 3 : 0), 4);
            c.fill(); c.stroke();
        }
        c.restore();
    }

    function ls2DrawSkinStripDefaultHeart(c, x, y, size, alpha) {
        if (typeof window.MBDrawLivingStoneDefaultHeart === "function") {
            window.MBDrawLivingStoneDefaultHeart(c, x, y, size, alpha);
            return;
        }
        c.save(); c.translate(x, y); c.scale(size / 11, size / 11); c.globalAlpha *= alpha == null ? 1 : alpha;
        c.fillStyle = "#ec1d2c"; c.strokeStyle = "#ffd1d1"; c.lineWidth = 1.5;
        c.shadowColor = "#ff1b35"; c.shadowBlur = ls2ReduceEffects ? 0 : 14;
        c.beginPath(); c.moveTo(0, 13);
        c.bezierCurveTo(-3, 10, -15, 1, -13, -7);
        c.bezierCurveTo(-12, -16, -3, -17, 0, -9);
        c.bezierCurveTo(4, -17, 13, -15, 13, -7);
        c.bezierCurveTo(15, 1, 4, 10, 0, 13);
        c.closePath(); c.fill(); c.stroke(); c.restore();
    }

    function ls2DrawSkinStripShell(c, x, y, cardName, scale, rotation, alpha) {
        c.save();
        c.translate(x, y);
        c.rotate(rotation || 0);
        c.scale(scale || 1, scale || 1);
        c.globalAlpha *= alpha == null ? 1 : alpha;
        var rendered = false;
        try {
            if (cardName && typeof drawSecretHeartTexture === "function") {
                rendered = !!drawSecretHeartTexture(c, 0, 0, 23, cardName, { rotation: 0, damaged: false });
            }
        } catch (e) {}
        if (!rendered) {
            c.fillStyle = "#624231"; c.strokeStyle = "#ffcf9c"; c.lineWidth = 2.5;
            c.shadowColor = "#ff874b"; c.shadowBlur = ls2ReduceEffects ? 0 : 14;
            c.beginPath(); c.moveTo(0, 24);
            c.bezierCurveTo(-6, 18, -27, 3, -24, -12);
            c.bezierCurveTo(-21, -28, -5, -29, 0, -15);
            c.bezierCurveTo(6, -29, 22, -27, 24, -12);
            c.bezierCurveTo(27, 3, 6, 18, 0, 24);
            c.closePath(); c.fill(); c.stroke();
            c.shadowBlur = 0;
            c.fillStyle = "#f7e0c3"; c.font = "900 8px Arial,sans-serif";
            c.textAlign = "center"; c.textBaseline = "middle";
            c.fillText(cardName ? cardName.slice(0, 13) : "SECRET", 0, 1);
        }
        c.restore();
    }

    function ls2DrawSkinStripCinematic(c) {
        var scene = ls2SkinStripCinematic;
        if (!scene || !scene.active || !c) return;
        var frame = scene.frame;
        var reduced = ls2ReduceEffects;
        var now = typeof performance !== "undefined" ? performance.now() : Date.now();
        var ease = function (t) {
            t = ls2Clamp(t, 0, 1);
            return t * t * (3 - 2 * t);
        };

        c.save();
        if (typeof c.setTransform === "function") c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalAlpha = 1;
        c.globalCompositeOperation = "source-over";
        c.shadowBlur = 0;
        c.fillStyle = "rgba(2,4,10,.91)";
        c.fillRect(0, 0, 400, 500);

        var bg = c.createRadialGradient(205, 250, 12, 205, 250, 310);
        bg.addColorStop(0, "rgba(84,43,35,.30)");
        bg.addColorStop(.6, "rgba(20,17,28,.26)");
        bg.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = bg; c.fillRect(0, 0, 400, 500);
        for (var star = 0; star < 18; star++) {
            var sx = (star * 73 + 19) % 400;
            var sy = (star * 127 + 31) % 420;
            c.globalAlpha = .25 + .22 * (0.5 + 0.5 * Math.sin(frame * .035 + star));
            c.fillStyle = star % 3 === 0 ? "#ffc28e" : "#b7c8e8";
            c.fillRect(sx, sy, star % 4 === 0 ? 2 : 1, star % 4 === 0 ? 2 : 1);
        }
        c.globalAlpha = 1;

        var floor = c.createLinearGradient(0, 438, 0, 500);
        floor.addColorStop(0, "#211917"); floor.addColorStop(.35, "#100e12"); floor.addColorStop(1, "#05060b");
        c.fillStyle = floor; c.fillRect(0, 438, 400, 62);
        c.strokeStyle = "rgba(196,123,83,.52)"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(0, 442); c.lineTo(400, 442); c.stroke();
        c.strokeStyle = "rgba(255,111,65,.4)"; c.lineWidth = 1;
        c.beginPath(); c.moveTo(190, 440); c.lineTo(170, 462); c.lineTo(145, 470);
        c.moveTo(214, 440); c.lineTo(236, 460); c.lineTo(258, 468); c.stroke();

        c.save();
        c.translate(0, Math.sin(frame * .045) * 1.5);
        try {
            ls2DrawStoneMonster(c, now, frame < 142 ? "laugh" : "idle", .9, false);
        } catch (stoneDrawError) {
            ls2DrawStoneFallback(c, 128);
        }
        c.restore();

        var handX = 230, handY = 154;
        if (frame < 54) {
            var reach = ease(frame / 54);
            handX = 230 - 108 * reach;
            handY = 154 + 214 * reach;
        } else if (frame < 112) {
            var lift = ease((frame - 54) / 58);
            handX = 122 + 94 * lift;
            handY = 368 - 118 * lift;
        } else {
            handX = 216 + Math.sin(frame * .08) * 1.5;
            handY = 250 + Math.sin(frame * .07) * 1.2;
        }
        var machineProgress = ease((frame - 88) / 42);
        if (machineProgress > 0) {
            c.save();
            c.strokeStyle = "rgba(255,116,69," + (1 - machineProgress) * .65 + ")";
            c.lineWidth = 3;
            c.beginPath();
            c.ellipse(scene.grinderX, 446, 18 + machineProgress * 61, 4 + machineProgress * 11,
                0, 0, Math.PI * 2);
            c.stroke();
            c.restore();
        }
        ls2DrawSkinStripGrinder(c, scene.grinderX, scene.grinderY, machineProgress,
            frame * (reduced ? .11 : .22), reduced);

        // Default red heart stays behind the lifted secret-card shell.
        ls2DrawSkinStripDefaultHeart(c, scene.playerX, scene.playerY, 22, 1);

        var skinX, skinY, skinScale = 1.06, skinRotation = Math.sin(frame * .08) * .07, skinAlpha = 1;
        if (frame < 54) {
            var pull = ease(frame / 54);
            skinX = scene.playerX + (handX - scene.playerX) * pull;
            skinY = scene.playerY + (handY - 25 - scene.playerY) * pull;
        } else if (frame < 128) {
            skinX = handX + 2;
            skinY = handY - 28;
            skinRotation = Math.sin(frame * .09) * .09;
        } else {
            var throwT = ease((frame - 128) / 58);
            skinX = 218 + (scene.grinderX - 218) * throwT;
            skinY = 222 + (scene.grinderY - 70 - 222) * throwT - Math.sin(throwT * Math.PI) * 66;
            skinScale = 1.06 - throwT * .22;
            skinRotation = throwT * Math.PI * 5.5;
            if (frame > 174) skinAlpha = 1 - ease((frame - 174) / 22);
        }
        if (frame < 201) {
            ls2DrawSkinStripShell(c, skinX, skinY, scene.cardName, skinScale, skinRotation, skinAlpha);
        }
        // Fingers sit in front of the shell so the grab reads clearly.
        ls2DrawSkinStripArm(c, handX, handY, frame);

        if (frame >= 194 && frame < 255) {
            var burstT = (frame - 194) / 61;
            for (var chip = 0; chip < (reduced ? 4 : 9); chip++) {
                var chipAngle = chip * 2.399 + frame * .09;
                var chipDistance = 10 + burstT * (22 + (chip % 3) * 8);
                var chipX = scene.grinderX + Math.cos(chipAngle) * chipDistance;
                var chipY = scene.grinderY - 42 + Math.sin(chipAngle) * chipDistance * .58;
                c.save();
                c.globalAlpha = (1 - burstT) * .85;
                c.translate(chipX, chipY); c.rotate(chipAngle + frame * .06);
                c.fillStyle = chip % 2 ? "#ffb27b" : "#e9d8bd";
                c.fillRect(-2.2, -2.2, 4.4, 4.4);
                c.restore();
            }
        }

        // The caption is part of the cutscene only; it does not change the player's equipped card.
        c.fillStyle = "rgba(0,0,0,.72)";
        c.fillRect(18, 18, 364, 28);
        c.strokeStyle = "rgba(255,160,105,.72)"; c.lineWidth = 1.5;
        c.strokeRect(18, 18, 364, 28);
        c.fillStyle = "#ffe5d0"; c.font = "900 11px Arial,sans-serif";
        c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText(frame < 90 ? "ПРАЙМ СНИМАЕТ С ТЕБЯ СЕКРЕТНУЮ ОБОЛОЧКУ" :
            frame < 190 ? "ОН СОЗДАЁТ МЯСОРУБКУ..." : "ОБОЛОЧКА БОЛЬШЕ НЕ ТВОЯ", 200, 32);

        c.fillStyle = "rgba(0,0,0,.58)";
        c.fillRect(0, 472, 400, 28);
        c.restore();
    }

    function ls2EndChase() {
        ls2StopChaseMusic(); ls2ChaseObstacles=[];
        ls2ChaseJumpTimer=0; ls2ChaseSlideTimer=0;
        window.__mbLS2ChaseJumpTimer=0; window.__mbLS2ChaseSlideTimer=0;
        window.__mbLS2GreenPhase="normal"; window.__mbLS2PhaseFrames=0;
        window.__mbLS2LastPhaseTime=typeof performance!=="undefined"?performance.now():Date.now();
        if (typeof livingStoneAttacks!=="undefined") livingStoneAttacks.length=0;
        if (typeof livingStoneBullets!=="undefined") livingStoneBullets.length=0;
        ls2UniqueAttacks=[]; ls2UniqueCracks=[]; ls2UniqueDecoys=[]; ls2BossDash=null;
        ls2UniqueAttackTimer=190; ls2DodgeCooldown=120; ls2DodgeStreak=0;
        ls2PrimePhase2AttackSequenceIndex=0;
        ls2PrimeSpikeCooldown = 210;
        // Забег не должен портить модель привычек: Прайм заново изучает игрока во второй фазе.
        ls2ResetAdaptiveBrain();
        ls2BossMovementAimX = typeof livingStoneBoss !== "undefined" ? (Number(livingStoneBoss.x) || 200) : 200;
        // Phase one uses the reduced HP pool. After the chase, restore the
        // original phase-two reserve as its own full bar, so only phase one is nerfed.
        ls2BossMaxHp = Math.max(1, Number(ls2Phase2MaxHp) || Math.floor(ls2BossMaxHp * 0.24));
        ls2BossHp = ls2BossMaxHp;
        if (typeof livingStoneBossMaxHp !== "undefined") livingStoneBossMaxHp = ls2BossMaxHp;
        if (typeof livingStoneBossHp !== "undefined") livingStoneBossHp = ls2BossHp;
        if (typeof currentEnemy !== "undefined" && currentEnemy) {
            currentEnemy.maxHp = ls2BossMaxHp;
            currentEnemy.hp = ls2BossHp;
        }
        ls2BossStun=ls2ChaseStarAid?175:85;
        if (typeof livingStoneBoss!=="undefined") {
            livingStoneBoss.x=200; livingStoneBoss.y=108; livingStoneBoss.vx=ls2ChaseStarAid?-1.25:1.15;
        }
        window.__mbLS2AfterChase = true;
        // The prehistory theme is triggered later, when phase two itself reaches 5% HP.
        // The spared Waystar returns as a full ally for Prime's second phase.
        if (ls2ChaseStarAid && typeof window.MBStartWaystarCompanionSupport === "function") {
            var waystarSupportStarted = false;
            try {
                waystarSupportStarted = window.MBStartWaystarCompanionSupport() === true;
            } catch (waystarStartError) {}
            window.__mbLS2WaystarJoinedPrime = waystarSupportStarted;
            window.__mbLS2WaystarSurvivedPrime = waystarSupportStarted;
            if (waystarSupportStarted && typeof window.MBUpdateWaystarCompanion === "function") {
                try { window.MBUpdateWaystarCompanion(); } catch (e) {}
            }
        } else {
            window.__mbLS2WaystarJoinedPrime = false;
            window.__mbLS2WaystarSurvivedPrime = false;
        }
        ls2StarAssistActive = false;
        if (ls2ChaseStarAid) {
            ls2StarAssistActive = false; ls2StarAssistCooldown=300; ls2StarAssistFlash=40;
            if (typeof spawnLivingStoneParticles==="function") spawnLivingStoneParticles(200,108,24,"#9deaff",5);
            if (typeof spawnLivingStoneText==="function") spawnLivingStoneText(200,310,"ПУТЕВОДНАЯ ЗВЕЗДА: ТЕПЕРЬ ОН НЕ УЙДЁТ!","#aeeaff",110);
        } else if (typeof spawnLivingStoneText==="function") spawnLivingStoneText(200,310,"ТЫ ЗАГНАЛ МЕНЯ В УГОЛ!","#ff967d",100);
        ls2CombatText(ls2ChaseStarAid?"ПУТЕВОДНАЯ ЗВЕЗДА РАСКОЛОЛА ЕГО БРОНЮ!":"ТЕПЕРЬ ТЕБЕ НЕ СБЕЖАТЬ!",ls2ChaseStarAid?"#aeeaff":"#ffb39d",100);
        ls2BeginSkinStripCinematic();
    }
    function ls2DoStarAssistStrike() {
        if (!ls2Active || !ls2NativeMode || !ls2StarAssistActive ||
            (window.__mbLS2GreenPhase||"normal")!=="normal") return;
        var dmg=Math.max(1,Math.floor(ls2BossMaxHp*0.012));
        dmg=Math.min(dmg,Math.max(0,ls2BossHp-1));
        ls2BossHp=Math.max(1,ls2BossHp-dmg);
        if (typeof livingStoneBossHp!=="undefined") livingStoneBossHp=ls2BossHp;
        if (typeof currentEnemy!=="undefined" && currentEnemy) currentEnemy.hp=ls2BossHp;
        ls2BossStun=Math.max(ls2BossStun,55); ls2StarAssistFlash=36;
        if (typeof livingStoneBoss!=="undefined" && typeof spawnLivingStoneParticles==="function")
            spawnLivingStoneParticles(livingStoneBoss.x,livingStoneBoss.y,18,"#9deaff",4);
        if (typeof spawnLivingStoneText==="function") spawnLivingStoneText(200,78,"УДАР ПУТЕВОДНОЙ ЗВЕЗДЫ!","#aeeaff",48);
        if (typeof playArenaSound==="function") playArenaSound(980,"sine",0.18,0.065);
    }
    function ls2RegisterGreenBlock(a) {
        if (a && a.__mbLS2BlockRegistered) return false;
        if (a) a.__mbLS2BlockRegistered = true;
        ls2GreenBlockStreak++;
        if (typeof spawnLivingStoneParticles === "function")
            spawnLivingStoneParticles(a && Number(a.x) || livingStonePlayer.x,
                a && Number(a.y) || livingStonePlayer.y, 8, "#73ff9b", 3);
        var waystarConstellationReady = false;
        if (typeof window.MBWaystarOnGreenBlock === "function") {
            try { waystarConstellationReady = window.MBWaystarOnGreenBlock() === true; } catch (e) {}
        }
        if (ls2GreenBlockStreak === 1)
            ls2CombatText("ЩИТ ПОГЛОТИЛ УДАР", "#9affb7", 30);
        if (ls2GreenBlockStreak >= 3) {
            ls2GreenBlockStreak = 0;
            ls2BossStun = Math.max(ls2BossStun, waystarConstellationReady ? 145 : 95);
            ls2OpenWindowPending = true;
            ls2CombatText(waystarConstellationReady ? "СОЗВЕЗДИЕ ПУТЕВОДНОЙ ЗВЕЗДЫ! БЕЙ!" : "ЩИТ СЛОМАЛ ЕГО РИТМ! БЕЙ!",
                waystarConstellationReady ? "#d8f5ff" : "#fff1ae", 90);
            if (waystarConstellationReady) {
                var bonus = Math.min(Math.max(1, Math.floor(ls2BossMaxHp * 0.0025)), Math.max(0, ls2BossHp - 1));
                if (bonus > 0) ls2DamageBoss(bonus);
                if (typeof livingStoneBoss !== "undefined" && typeof spawnLivingStoneParticles === "function")
                    spawnLivingStoneParticles(livingStoneBoss.x, livingStoneBoss.y, 22, "#c8f3ff", 4);
            }
        }
        return true;
    }
    function ls2Live() {
        return ls2NativeMode && !!window.livingStoneSuperActive &&
            typeof livingStoneBoss !== "undefined" && typeof livingStonePlayer !== "undefined";
    }
    function ls2CombatText(text, color, life) {
        if (typeof spawnLivingStoneText === "function" && typeof livingStoneBoss !== "undefined")
            spawnLivingStoneText(livingStoneBoss.x, Math.max(55, livingStoneBoss.y - 45), text, color || "#9affb9", life || 70);
    }
    function ls2SpawnOrbBurst(x, y, count, speed, color, damage) {
        if (typeof livingStoneAttacks === "undefined") return;
        for (var i = 0; i < count; i++) {
            var angle = i / count * Math.PI * 2;
            livingStoneAttacks.push({
                type: "orb", x: x, y: y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                size: 7, damage: damage || 7, life: 180, color: color || "#85ffae",
                superStoneAttack: true
            });
        }
    }
    function ls2SpawnCrack(x, y, delay) {
        ls2UniqueCracks.push({x:ls2Clamp(x,28,372),y:ls2Clamp(y,430,485),timer:delay||52,life:(delay||52)+75});
    }
    function ls2SpawnSpecial(name) {
        if (!ls2Live()) return;
        var b = livingStoneBoss, p = livingStonePlayer;
        var px = p.x, py = p.y;
        var read=ls2GetAdaptiveRead();
        var aimFrames=ls2Clamp(5+read.speed*2.3+read.horizontal*3-read.reversals*3,3,15);
        var predictedPlayer=ls2PredictAdaptiveTarget(aimFrames);
        var predictedPlayerX=predictedPlayer.x, predictedPlayerY=predictedPlayer.y;
        if (name === ls2LastAttackName) ls2AttackRepeatCount++;
        else ls2AttackRepeatCount = 0;
        ls2LastAttackName = name;
        if(name) {
            ls2RecentAttackNames.push(name);
            if(ls2RecentAttackNames.length>5) ls2RecentAttackNames.shift();
        }
        if (name === "Бег по лезвию") {
            ls2BossDash = {type:"blade", step:0, timer:0, fromX:b.x, fromY:b.y,
                targets:[{x:75,y:145},{x:328,y:185},{x:145,y:108}]};
            ls2CombatText("БЕГ ПО ЛЕЗВИЮ", "#91ffb0", 95);
        } else if (name === "Я уже знаю, куда ты побежишь") {
            var vx = ls2Clamp(ls2PlayerVx, -6, 6), vy = ls2Clamp(ls2PlayerVy, -6, 6);
            var playerSpeed = Math.sqrt(vx * vx + vy * vy);
            var leadFrames = playerSpeed < 0.7 ? 3 : ls2Clamp(aimFrames + playerSpeed*0.35,4,14);
            var tx = ls2Clamp(px + vx * leadFrames, 38, 362), ty = ls2Clamp(py + vy * leadFrames, 255, 460);
            ls2UniqueAttacks.push({type:"predict",x:tx,y:ty,radius:27,timer:0,life:76,sourceDir:0,damage:15,active:false});
            ls2CombatText("Я УЖЕ ЗНАЮ, КУДА ТЫ ПОБЕЖИШЬ", "#ffbd78", 100);
        } else if (name === "Поймай меня, если сможешь") {
            ls2BossDash = {type:"chase",step:0,timer:0,fromX:b.x,fromY:b.y,
                targets:[{x:predictedPlayerX<200?350:50,y:110+Math.random()*100}],playerX:predictedPlayerX,playerY:predictedPlayerY};
            ls2UniqueAttacks.push({type:"boulder",x:b.x,y:b.y,vx:(px-b.x)/45,vy:(py-b.y)/45,
                timer:0,delay:20,life:240,bounces:0,size:17,damage:14,sourceDir:2,trail:[]});
            ls2CombatText("ПОЙМАЙ МЕНЯ, ЕСЛИ СМОЖЕШЬ", "#ffc0a0", 100);
        } else if (name === "Пустая оболочка") {
            var cloneCount = ls2BossHitCount > 10 ? 2 : 1;
            for (var ci=0; ci<cloneCount; ci++) {
                var cx = ls2Clamp(b.x + (ci ? -95 : 95), 50, 350);
                var cy = ls2Clamp(b.y + (ci ? 35 : -15), 85, 220);
                ls2UniqueDecoys.push({x:cx,y:cy,timer:230,kind:"shell",hits:0,core:0,flash:0});
            }
            // Ложные оболочки отвлекают, а настоящий босс уходит по рассчитанному безопасному маршруту.
            ls2StartEvasiveDodge(null, true);
            ls2CombatText("ПУСТАЯ ОБОЛОЧКА: ИЩИ ЗЕЛЁНОЕ ЯДРО", "#8dffb1", 110);
        } else if (name === "Рикошетное уклонение") {
            for (var pi=0;pi<3;pi++) {
                var dx=px-b.x, dy=py-b.y, base=Math.atan2(dy,dx)+(pi-1)*0.24, speed=3.3+pi*0.35;
                ls2UniqueAttacks.push({type:"plate",x:b.x,y:b.y,vx:Math.cos(base)*speed,vy:Math.sin(base)*speed,
                    timer:0,life:240,bounces:0,size:10,damage:10,trail:[],angle:base});
            }
            ls2StartEvasiveDodge(null, true);
            ls2CombatText("РИКОШЕТНОЕ УКЛОНЕНИЕ", "#a8eaff", 90);
        } else if (name === "Гравитационный бумеранг") {
            var angle=Math.atan2(py-b.y,px-b.x), speed=4.0;
            angle=Math.atan2(predictedPlayerY-b.y,predictedPlayerX-b.x);
            ls2UniqueAttacks.push({type:"boomerang",x:b.x,y:b.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
                timer:0,life:185,turnAt:56,stage:"out",size:15,damage:13,originX:b.x,originY:b.y,trail:[]});
            ls2CombatText("ГРАВИТАЦИОННЫЙ БУМЕРАНГ", "#d6a5ff", 90);
        } else if (name === "Ты гонишься за мной") {
            ls2BossDash = {type:"hunt",step:0,timer:0,fromX:b.x,fromY:b.y,
                targets:[{x:ls2Clamp(b.x+(px<b.x?125:-125),45,355),y:Math.max(95,b.y-25)},
                         {x:ls2Clamp(px,45,355),y:ls2Clamp(py-90,75,240)}],
                playerX:px,playerY:py};
            ls2CombatText("НЕ ГОНЯЙСЯ ЗА МНОЙ!", "#ff9b78", 90);
        } else if (name === "КОЛЬЦА ЗАТМЕНИЯ") {
            // Два расширяющихся кольца расходятся от разных центров и перекрывают безопасные зоны.
            var ringOffset = predictedPlayerX < 200 ? -1 : 1;
            livingStoneAttacks.push({
                type:"ring",x:200-ringOffset*82,y:242,radius:12,maxRadius:310,
                growth:2.65*lsSpeedMult,damage:13,thickness:15,color:"#b9d8e6",superStoneAttack:true
            });
            livingStoneAttacks.push({
                type:"ring",x:200+ringOffset*82,y:258,radius:12,maxRadius:310,
                growth:3.05*lsSpeedMult,damage:13,thickness:15,color:"#d8b7ed",superStoneAttack:true
            });
            ls2CombatText("КОЛЬЦА ЗАТМЕНИЯ", "#c5eaff", 82);
        } else if (name === "СМЕЩАЮЩИЙСЯ КАМНЕПАД") {
            // Две каменные стены проходят навстречу друг другу, а безопасный проход смещается.
            var firstWallGap = ls2Clamp(predictedPlayerY,92,408);
            for (var wallY=40; wallY<=460; wallY+=44) {
                if (Math.abs(wallY-firstWallGap)<58) continue;
                livingStoneAttacks.push({
                    type:"rock",x:-28,y:wallY,vx:4.35*lsSpeedMult,vy:0,
                    size:17,rotation:0,rotSpeed:0.065,damage:13,superStoneAttack:true
                });
            }
            var secondWallGap = ls2Clamp(firstWallGap+(py<250?118:-118),92,408);
            var wallEncounterToken = typeof livingStoneEncounterGeneration==="number" ? livingStoneEncounterGeneration : 0;
            setTimeout(function() {
                if (!ls2Live() || wallEncounterToken !== livingStoneEncounterGeneration ||
                    !window.__mbLS2AfterChase || livingStoneState!=="phase2" ||
                    (window.__mbLS2GreenPhase||"normal")!=="normal") return;
                for (var secondRow=40;secondRow<=460;secondRow+=44) {
                    if (Math.abs(secondRow-secondWallGap)<58) continue;
                    livingStoneAttacks.push({
                        type:"rock",x:428,y:secondRow,vx:-4.65*lsSpeedMult,vy:0,
                        size:15,rotation:0,rotSpeed:-0.07,damage:13,superStoneAttack:true
                    });
                }
            },560);
            ls2CombatText("СМЕЩАЮЩИЙСЯ КАМНЕПАД", "#b8eaff", 82);
        } else if (name === "МЕТЕОРНЫЙ КРЕСТ") {
            // Шесть метеоров сходятся на точке, куда игрок движется, а не на его старой позиции.
            var meteorTargetX=ls2Clamp(predictedPlayerX,42,358);
            var meteorTargetY=ls2Clamp(predictedPlayerY,115,435);
            for (var comet=0;comet<6;comet++) {
                var fromLeftComet=comet%2===0;
                var cometX=fromLeftComet?-22-Math.floor(comet/2)*18:422+Math.floor(comet/2)*18;
                var cometY=-30-Math.floor(comet/2)*34;
                var cometAimX=meteorTargetX+(comet-2.5)*13;
                var cometAimY=meteorTargetY+(comet-2.5)*7;
                var cometDx=cometAimX-cometX,cometDy=cometAimY-cometY;
                var cometLen=Math.hypot(cometDx,cometDy)||1;
                var cometSpeed=(4.0+(comet%3)*0.22)*lsSpeedMult;
                livingStoneAttacks.push({
                    type:"falling_star",x:cometX,y:cometY,
                    vx:cometDx/cometLen*cometSpeed,vy:cometDy/cometLen*cometSpeed,
                    size:11+(comet%2)*2,rotation:Math.random()*Math.PI*2,
                    rotSpeed:fromLeftComet?0.09:-0.09,damage:12,life:290,trail:[],
                    color:comet%2?"#b9f4ff":"#ffd8a1",superStoneAttack:true
                });
            }
            ls2CombatText("МЕТЕОРНЫЙ КРЕСТ", "#ffe1a8", 82);
        } else if (name === "ДВИЖУЩИЙСЯ РАЗЛОМ") {
            // Три ряда шипов поднимаются по очереди, каждый раз смещая безопасный коридор.
            var baseFaultGap=Math.max(0,Math.min(5,Math.round(predictedPlayerX/80)));
            for (var faultRow=0;faultRow<3;faultRow++) {
                var faultGap=Math.max(0,Math.min(5,
                    baseFaultGap+(faultRow===0?0:(px<200?faultRow:-faultRow))));
                for (var faultCol=0;faultCol<6;faultCol++) {
                    if (faultCol===faultGap) continue;
                    livingStoneAttacks.push({
                        type:"spike",x:42+faultCol*63,y:500,height:0,
                        maxHeight:58+Math.random()*22,
                        warningTimer:Math.floor((18+faultRow*34)/Math.max(0.1,lsSpeedMult)),
                        damage:13,color:faultRow===1?"#b17c5c":"#6e5445",superStoneAttack:true
                    });
                }
            }
            // Боковые шипы выходят из левой и правой стен. Между двумя рядами
            // каждой стены остаётся читаемый коридор для уклонения.
            var wallSpikeCenterY=ls2Clamp(predictedPlayerY,180,340);
            var wallSpikeOffsets=[-58,58];
            for(var wallIndex=0;wallIndex<2;wallIndex++){
                var wallSide=wallIndex===0?"left":"right";
                for(var wallRow=0;wallRow<wallSpikeOffsets.length;wallRow++){
                    livingStoneAttacks.push({
                        type:"spike",wallSide:wallSide,
                        x:wallIndex===0?0:400,
                        y:ls2Clamp(wallSpikeCenterY+wallSpikeOffsets[wallRow],105,430),
                        height:0,maxHeight:76,
                        warningTimer:Math.floor((28+wallRow*28+wallIndex*7)/Math.max(0.1,lsSpeedMult)),
                        damage:12,color:wallRow===0?"#8b674c":"#aa7654",superStoneAttack:true
                    });
                }
            }
            ls2CombatText("РАЗЛОМ СНИЗУ И СТЕН!", "#ffd7a4", 82);
        } else if (name === "ОХОТНИКИ С КРАЁВ") {
            // Самонаводящиеся осколки появляются со всех четырёх сторон арены.
            var hunterTargetX=ls2Clamp(predictedPlayerX,40,360);
            var hunterTargetY=ls2Clamp(predictedPlayerY,100,440);
            var hunterStarts=[
                {x:-18,y:hunterTargetY-52},{x:418,y:hunterTargetY+52},
                {x:hunterTargetX-58,y:-24},{x:hunterTargetX+58,y:524},
                {x:-18,y:hunterTargetY+52},{x:418,y:hunterTargetY-52}
            ];
            for (var hunter=0;hunter<hunterStarts.length;hunter++) {
                var hs=hunterStarts[hunter];
                var hdx=hunterTargetX-hs.x,hdy=hunterTargetY-hs.y,hlen=Math.hypot(hdx,hdy)||1;
                var hunterSpeed=(2.25+(hunter%2)*0.25)*lsSpeedMult;
                livingStoneAttacks.push({
                    type:"homing",x:hs.x,y:hs.y,vx:hdx/hlen*hunterSpeed,vy:hdy/hlen*hunterSpeed,
                    size:10,damage:12,life:330,color:"#c5eaff",superStoneAttack:true
                });
            }
            ls2CombatText("ОХОТНИКИ С КРАЁВ", "#c5eaff", 82);
        } else if (name === "Камень не промахивается дважды") {
            ls2ShellBreak = {x:b.x,y:b.y,timer:20,life:45};
            ls2BossStun = Math.max(ls2BossStun,25);
            b.vx *= -1;
            ls2CombatText("Я НЕ ПРОМАХИВАЮСЬ ДВАЖДЫ", "#fff0b1", 90);
        } else if (name === "Ты промахнулся") {
            // Выбирает безопасную траекторию по всем пулям, а не только уходит от позиции сердца.
            ls2StartEvasiveDodge(null, true);
        }
        if (typeof playArenaSound === "function") playArenaSound(180 + Math.random()*90,"sawtooth",0.13,0.07);
    }

    // Босс запоминает темп, направление и привычную полосу игрока, чтобы выбирать контр-атаки.
    function ls2ChooseSmartAttack(hpRatio) {
        var p = livingStonePlayer, b = livingStoneBoss;
        if (window.__mbLS2AfterChase === true &&
            ls2PrimePhase2AttackSequenceIndex < ls2PrimePhase2AttackSchedule.length) {
            var scheduledPrimeAttack = ls2PrimePhase2AttackSchedule[ls2PrimePhase2AttackSequenceIndex++];
            if (scheduledPrimeAttack) return scheduledPrimeAttack;
        }
        var speed = Math.sqrt(ls2PlayerVx * ls2PlayerVx + ls2PlayerVy * ls2PlayerVy);
        var movesSideways = Math.abs(ls2PlayerVx) > Math.abs(ls2PlayerVy) * 1.15;
        var campsOnEdge = p.x < 88 || p.x > 312;
        var staysStill = ls2PlayerStillFrames > 38;
        var campsInLane = ls2PlayerLaneFrames > 70;
        var read=ls2GetAdaptiveRead();
        var choices = [
            { name: "Бег по лезвию", w: 0.72 + (staysStill ? 0.45 : 0) + (campsOnEdge ? 0.45 : 0) },
            { name: "Я уже знаю, куда ты побежишь", w: 0.88 + Math.min(1.2, speed * 0.38) + (movesSideways ? 0.35 : 0) },
            { name: "Поймай меня, если сможешь", w: 0.82 + (campsOnEdge ? 0.55 : 0) + (Math.abs(p.x - b.x) > 145 ? 0.25 : 0) },
            { name: "Пустая оболочка", w: 0.68 + (ls2BossHitCount > 8 ? 0.52 : 0) + (ls2DodgeStreak > 0 ? 0.25 : 0) },
            { name: "Рикошетное уклонение", w: 0.82 + (staysStill ? 0.62 : 0) + (movesSideways ? 0.22 : 0) },
            { name: "Гравитационный бумеранг", w: 0.86 + (speed < 0.8 ? 0.5 : 0) + (campsInLane ? 0.3 : 0) },
            { name: "Ты гонишься за мной", w: (hpRatio < 0.22 ? 2.15 : 0.52) + (speed > 2.4 ? 0.3 : 0) }
        ];
        if (window.__mbLS2AfterChase === true &&
            ls2PrimePhase2AttackSequenceIndex >= ls2PrimePhase2AttackSchedule.length) {
            choices.push(
                { name: "КОЛЬЦА ЗАТМЕНИЯ", w: 0.72 + (campsOnEdge ? 0.2 : 0) },
                { name: "СМЕЩАЮЩИЙСЯ КАМНЕПАД", w: 0.78 + (staysStill ? 0.3 : 0) },
                { name: "МЕТЕОРНЫЙ КРЕСТ", w: 0.8 + (speed > 1.5 ? 0.25 : 0) },
                { name: "ДВИЖУЩИЙСЯ РАЗЛОМ", w: 0.72 + (campsInLane ? 0.25 : 0) },
                { name: "ОХОТНИКИ С КРАЁВ", w: 0.82 + (movesSideways ? 0.2 : 0) }
            );
        }
        // Контрстратегии: босс не просто смотрит на координаты, а учитывает привычки за последние секунды.
        function boost(name,value) {
            for(var wi=0;wi<choices.length;wi++) if(choices[wi].name===name) choices[wi].w+=value;
        }
        if(read.still>0.28) {
            boost("Я уже знаю, куда ты побежишь",1.25);
            boost("СМЕЩАЮЩИЙСЯ КАМНЕПАД",0.72);
            boost("ДВИЖУЩИЙСЯ РАЗЛОМ",0.55);
        }
        if(read.edge>0.28) {
            boost("ОХОТНИКИ С КРАЁВ",1.35);
            boost("МЕТЕОРНЫЙ КРЕСТ",0.7);
            boost("ДВИЖУЩИЙСЯ РАЗЛОМ",0.55);
            boost("Поймай меня, если сможешь",0.35);
        }
        if(read.horizontal>0.52) {
            boost("Я уже знаю, куда ты побежишь",0.65);
            boost("МЕТЕОРНЫЙ КРЕСТ",0.95);
            boost("КОЛЬЦА ЗАТМЕНИЯ",0.42);
        }
        if(read.vertical>0.48) {
            boost("Гравитационный бумеранг",0.82);
            boost("ОХОТНИКИ С КРАЁВ",0.48);
        }
        if(read.reversals>0.2) {
            boost("ОХОТНИКИ С КРАЁВ",0.85);
            boost("КОЛЬЦА ЗАТМЕНИЯ",0.72);
            boost("Я уже знаю, куда ты побежишь",0.35);
        }
        if(read.laneCamping>0.57) {
            boost("ДВИЖУЩИЙСЯ РАЗЛОМ",0.78);
            boost("СМЕЩАЮЩИЙСЯ КАМНЕПАД",0.72);
        }
        if(read.bulletPressure>0.22 || ls2BossHitCount>10) {
            boost("Пустая оболочка",1.05);
            boost("Рикошетное уклонение",1.2);
        }
        if(ls2DodgeStreak>=3) {
            boost("Ты гонишься за мной",0.75);
            boost("ОХОТНИКИ С КРАЁВ",0.55);
        }
        if(hpRatio<0.22) {
            boost("Ты гонишься за мной",1.0);
            boost("МЕТЕОРНЫЙ КРЕСТ",0.52);
            boost("ОХОТНИКИ С КРАЁВ",0.62);
        }
        choices.forEach(function (choice) {
            var recentIndex=ls2RecentAttackNames.lastIndexOf(choice.name);
            if(recentIndex===ls2RecentAttackNames.length-1) choice.w*=0.055;
            else if(recentIndex===ls2RecentAttackNames.length-2) choice.w*=0.28;
            else if(recentIndex===ls2RecentAttackNames.length-3) choice.w*=0.58;
            if(choice.name===ls2LastAttackName && ls2AttackRepeatCount>0)
                choice.w*=0.5;
        });
        var total = 0;
        choices.forEach(function (choice) { total += Math.max(0.01,choice.w); });
        var roll = Math.random() * total;
        for (var i = 0; i < choices.length; i++) {
            roll -= Math.max(0.01,choices[i].w);
            if (roll <= 0) return choices[i].name;
        }
        return choices[choices.length - 1].name;
    }

    function ls2QueueAdaptiveCombo(primary,hpRatio) {
        if(window.__mbLS2AfterChase!==true ||
            ls2PrimePhase2AttackSequenceIndex<ls2PrimePhase2AttackSchedule.length ||
            ls2AdaptiveCombo || ls2AdaptiveComboCooldown>0) return;
        var read=ls2GetAdaptiveRead(),first="",second="";
        if(primary==="КОЛЬЦА ЗАТМЕНИЯ") first="ОХОТНИКИ С КРАЁВ";
        else if(primary==="СМЕЩАЮЩИЙСЯ КАМНЕПАД") first="МЕТЕОРНЫЙ КРЕСТ";
        else if(primary==="МЕТЕОРНЫЙ КРЕСТ") first="ДВИЖУЩИЙСЯ РАЗЛОМ";
        else if(primary==="ДВИЖУЩИЙСЯ РАЗЛОМ") first="ОХОТНИКИ С КРАЁВ";
        else if(primary==="ОХОТНИКИ С КРАЁВ") first="КОЛЬЦА ЗАТМЕНИЯ";
        else if(primary==="Я уже знаю, куда ты побежишь") first="МЕТЕОРНЫЙ КРЕСТ";
        else if(primary==="Поймай меня, если сможешь") first="ДВИЖУЩИЙСЯ РАЗЛОМ";
        else if(primary==="Гравитационный бумеранг") first="СМЕЩАЮЩИЙСЯ КАМНЕПАД";
        else if(primary==="Пустая оболочка") first="ОХОТНИКИ С КРАЁВ";
        else if(primary==="Рикошетное уклонение") first="МЕТЕОРНЫЙ КРЕСТ";
        if(read.edge>0.56) first="ОХОТНИКИ С КРАЁВ";
        else if(read.still>0.68 || read.laneCamping>0.7) first="ДВИЖУЩИЙСЯ РАЗЛОМ";
        else if(read.bulletPressure>0.52) first="Рикошетное уклонение";
        else if(read.reversals>0.38) first="МЕТЕОРНЫЙ КРЕСТ";
        if(!first || first===primary) first="КОЛЬЦА ЗАТМЕНИЯ";
        if(read.edge>0.5) second="МЕТЕОРНЫЙ КРЕСТ";
        else if(read.still>0.6) second="ОХОТНИКИ С КРАЁВ";
        else if(read.bulletPressure>0.42) second="Пустая оболочка";
        else if(read.reversals>0.28) second="КОЛЬЦА ЗАТМЕНИЯ";
        else second="СМЕЩАЮЩИЙСЯ КАМНЕПАД";
        if(second===first || second===primary) second="ОХОТНИКИ С КРАЁВ";
        ls2AdaptiveCombo={attacks:[first,second],index:0,timer:hpRatio<0.22?58:72,source:primary};
        ls2AdaptiveComboCooldown=300;
        ls2CombatText("ПРАЙМ СТРОИТ ДВОЙНУЮ КОМБИНАЦИЮ...", "#c8f2ff", 58);
    }
    window.MBUpdateLivingStoneSuperBossMovement = function() {
        if (!ls2Live()) return false;
        var b = livingStoneBoss, p = livingStonePlayer;
        if (ls2RageFinale && ls2RageFinale.active) {
            b.x = 200;
            b.y = 108;
            b.vx = 0;
            b.rotation = 0.08 + Math.sin(ls2RageFinale.elapsedFrames * 0.19) * 0.055;
            return true;
        }
        ls2UniqueFrame++;
        ls2UpdateStoneShield();
        ls2UpdateDodgeStamina();
        if (ls2DodgeCooldown > 0) ls2DodgeCooldown--;
        if ((window.__mbLS2GreenPhase||"normal")==="escape") { b.vx=0; return true; }
        if ((window.__mbLS2GreenPhase||"normal")==="chase") {
            b.x=200; b.y=95-Math.min(28,ls2ChaseFrames*0.035); b.rotation+=0.025; b.vx=0;
            return true;
        }
        // Проверяем все летящие пули заранее; случайного отказа от уклонения больше нет.
        if (!ls2BossDash && ls2BossStun<=0 && ls2DodgeCooldown<=0 &&
            (window.__mbLS2GreenPhase||"normal")==="normal") {
            var incomingThreat = ls2FindImminentBulletThreat(b);
            // The all-bullet scan above has already confirmed this threat.
            if (incomingThreat) ls2StartEvasiveDodge(incomingThreat.bullet, false, true);
        }
        if (ls2BossDash) {
            var d=ls2BossDash; d.timer++;
            var target=d.targets[d.step];
            var duration=d.type==="evasive"?(Number(d.duration)||42):(d.type==="hunt"?23:27);
            var t=ls2Clamp(d.timer/duration,0,1), ease=t*t*(3-2*t);
            b.x=d.fromX+(target.x-d.fromX)*ease;
            b.y=d.fromY+(target.y-d.fromY)*ease;
            b.rotation += d.type==="evasive" ? .018 : .035;
            if (t>=1) {
                if (d.type==="blade") {
                    ls2SpawnCrack(b.x,470,120);
                    if (typeof spawnLivingStoneParticles==="function") spawnLivingStoneParticles(b.x,b.y,7,"#63ff91",4);
                }
                d.step++;
                if (d.step>=d.targets.length) {
                    ls2BossDash=null;
                    if (d.type==="blade") {
                        ls2UniqueCracks.slice(-3).forEach(function(cr) { cr.timer = Math.min(cr.timer, 15); });
                        ls2CombatText("ТРЕЩИНЫ РАСКРЫВАЮТСЯ!", "#70ff9a", 65);
                    } else if (d.type==="chase") {
                        ls2UniqueAttacks.push({type:"boulder",x:d.fromX,y:d.fromY,vx:(d.playerX-d.fromX)/34,
                            vy:(d.playerY-d.fromY)/34,timer:12,life:230,bounces:0,size:18,damage:15,trail:[]});
                        ls2SpawnCrack(b.x,470,36);
                    } else if (d.type==="hunt") {
                        ls2SpawnCrack(d.playerX,470,42);
                        ls2BossStun=Math.max(ls2BossStun,28);
                    } else if (d.type==="evasive") {
                        ls2CombatText("ПОПРОБУЙ ЕЩЁ РАЗ!", "#d1ffdd", 48);
                    }
                } else {
                    d.fromX=b.x; d.fromY=b.y; d.timer=0;
                }
            }
            return true;
        }
        if (ls2BossStun > 0) {
            ls2BossStun--;
            b.rotation += Math.sin(ls2UniqueFrame*.55)*.04;
            b.x += Math.sin(ls2UniqueFrame*.3)*.15;
            return true;
        }
        if ((window.__mbLS2GreenPhase||"normal") !== "normal") {
            b.x += b.vx * 0.45;
            if (b.x < 55) { b.x=55; b.vx=Math.abs(b.vx); }
            if (b.x > 345) { b.x=345; b.vx=-Math.abs(b.vx); }
            b.y = 112 + Math.sin(ls2UniqueFrame*.035)*25;
            b.rotation += .01;
            return true;
        }
        // Шипы теперь являются реакцией Прайма на близость игрока, а не случайной атакой.
        // Проверка включается только после погони, то есть во второй фазе.
        if (window.__mbLS2AfterChase === true) {
            if (ls2PrimeSpikeCooldown > 0) ls2PrimeSpikeCooldown--;
            var spikeDistance = Math.hypot(p.x - b.x, p.y - b.y);
            var activeSurfaceSpikes = false;
            for (var spi = 0; spi < livingStoneAttacks.length; spi++) {
                if (livingStoneAttacks[spi] && livingStoneAttacks[spi].type === "surface_spike") {
                    activeSurfaceSpikes = true;
                    break;
                }
            }
            if (spikeDistance < 215 && ls2PrimeSpikeCooldown <= 0 && !activeSurfaceSpikes) {
                var spikeAim = Math.atan2(p.y - b.y, p.x - b.x);
                var spikeCount = 7;
                for (var spikeIndex = 0; spikeIndex < spikeCount; spikeIndex++) {
                    var spread = (spikeIndex - (spikeCount - 1) / 2) * 0.31;
                    livingStoneAttacks.push({
                        type: "surface_spike",
                        angle: spikeAim + spread,
                        height: 0,
                        maxHeight: 58 + (spikeIndex % 3) * 9,
                        warningTimer: 24 + (spikeIndex % 3) * 4,
                        stayTimer: 0,
                        hitCooldown: 0,
                        damage: 16,
                        superStoneAttack: true
                    });
                }
                ls2PrimeSpikeCooldown = 330;
                if (typeof playArenaSound === "function") playArenaSound(82, "sawtooth", 0.38, 0.11);
                ls2CombatText("ПРАЙМ: ТЫ ПОДОШЁЛ СЛИШКОМ БЛИЗКО", "#e7b99b", 88);
            }
        }
        var hpRatio = typeof livingStoneBossHp==="number" && typeof livingStoneBossMaxHp==="number" && livingStoneBossMaxHp>0
            ? livingStoneBossHp/livingStoneBossMaxHp : 1;
        if(ls2AdaptiveComboCooldown>0) ls2AdaptiveComboCooldown--;
        if(ls2AdaptiveCombo) {
            ls2AdaptiveCombo.timer--;
            if(ls2AdaptiveCombo.timer<=0) {
                var followup=ls2AdaptiveCombo.attacks[ls2AdaptiveCombo.index++];
                var comboHasNext=ls2AdaptiveCombo.index<ls2AdaptiveCombo.attacks.length;
                if(comboHasNext) ls2AdaptiveCombo.timer=hpRatio<0.22?64:82;
                else {
                    ls2AdaptiveCombo=null;
                    ls2AdaptiveComboCooldown=Math.max(ls2AdaptiveComboCooldown,330);
                }
                ls2UniqueAttackTimer=Math.max(ls2UniqueAttackTimer,105);
                ls2CombatText("КОМБИНАЦИЯ: "+followup, "#d9efff", 72);
                ls2SpawnSpecial(followup);
                return true;
            }
        }
        ls2UniqueAttackTimer--;
        if (ls2UniqueAttackTimer <= 0) {
            var tacticalRead=ls2GetAdaptiveRead();
            var masteryPressure=Math.min(0.24,
                tacticalRead.reversals*0.08+tacticalRead.edge*0.08+
                tacticalRead.laneCamping*0.04+tacticalRead.bulletPressure*0.06);
            var baseAttackDelay=ls2ChaseTriggered
                ? (hpRatio<0.22?94+Math.floor(Math.random()*22):150+Math.floor(Math.random()*38))
                : (hpRatio<0.22?112+Math.floor(Math.random()*26):220+Math.floor(Math.random()*45));
            ls2UniqueAttackTimer=Math.max(72,Math.floor(baseAttackDelay*(1-masteryPressure)));
            var plannedAttack=ls2ChooseSmartAttack(hpRatio);
            ls2SpawnSpecial(plannedAttack);
            ls2QueueAdaptiveCombo(plannedAttack,hpRatio);
        }
        var movementRead=ls2GetAdaptiveRead();
        var movementTarget=ls2PredictAdaptiveTarget(9);
        // Позиция-цель сглаживается, поэтому смена направления игроком не дёргает босса мгновенно.
        ls2BossMovementAimX += (movementTarget.x-ls2BossMovementAimX)*0.035;
        var movementError=ls2BossMovementAimX-b.x;
        var desiredVx=ls2Clamp(movementError*0.008,-1.05,1.05);
        desiredVx*=0.82+Math.min(0.18,movementRead.bulletPressure*0.12+movementRead.horizontal*0.08);
        b.vx += (desiredVx-b.vx)*0.055;
        b.vx=ls2Clamp(b.vx,-1.05,1.05);
        b.x += b.vx * (hpRatio<.22?1.18:1.0);
        if (b.x < 55) { b.x=55; b.vx=Math.abs(b.vx)*0.55; }
        if (b.x > 345) { b.x=345; b.vx=-Math.abs(b.vx)*0.55; }
        b.y = 105 + Math.sin(ls2UniqueFrame*.025)*30 + (hpRatio<.22?Math.sin(ls2UniqueFrame*.14)*6:0);
        b.rotation += (hpRatio<.22?.035:.012);
        return true;
    };

    function ls2GetActivePlayerBullets(extraBullet, onlyExtraBullet) {
        var shots;
        // A per-projectile collision check must inspect that projectile only.
        // Passing it through the old helper accidentally copied the entire array,
        // repeating a full all-bullet threat scan once for every active projectile.
        if (onlyExtraBullet) {
            shots = extraBullet ? [extraBullet] : [];
        } else {
            shots = typeof livingStoneBullets !== "undefined" && Array.isArray(livingStoneBullets)
                ? livingStoneBullets.slice() : [];
            if (extraBullet && shots.indexOf(extraBullet) < 0) shots.push(extraBullet);
        }
        shots = shots.filter(function (shot) {
            return shot && typeof shot === "object" &&
                Number.isFinite(Number(shot.x)) && Number.isFinite(Number(shot.y)) &&
                (!Number.isFinite(Number(shot.life)) || Number(shot.life) > 0);
        });
        if (!onlyExtraBullet && shots.length > 36) {
            var bx = Number(livingStoneBoss && livingStoneBoss.x) || 200;
            var by = Number(livingStoneBoss && livingStoneBoss.y) || 110;
            var nearby = [];
            for (var si = 0; si < shots.length; si++) {
                var shot = shots[si];
                var dx = Number(shot.x) - bx, dy = Number(shot.y) - by;
                var d2 = dx * dx + dy * dy;
                if (d2 > 440 * 440) continue;
                nearby.push({ shot: shot, distance: d2 });
            }
            nearby.sort(function (a, b) { return a.distance - b.distance; });
            shots = nearby.slice(0, 36).map(function (entry) { return entry.shot; });
        }
        return shots;
    }

    // Build the boss forecast in one linear pass. The previous version restarted
    // the simulation from frame zero for every future frame (990 movement steps
    // for a 44-frame forecast). Cache it while the boss state stays unchanged.
    function ls2BuildBossPredictionPath(boss, hpRatio, maxFrames) {
        var startX=Number(boss.x)||200;
        var startY=Number(boss.y)||110;
        var startVx=Number(boss.vx)||0;
        var targetX=Number.isFinite(ls2BossMovementAimX)?ls2BossMovementAimX:200;
        var frameKey=ls2UniqueFrame;
        var speedFactor=hpRatio<0.22?1.18:1.0;
        var cached=ls2BossPredictionCache;
        if(cached && cached.frame===frameKey && cached.x===startX &&
            cached.y===startY && cached.vx===startVx && cached.targetX===targetX &&
            cached.hpRatio===hpRatio && cached.maxFrames===maxFrames) {
            return cached.path;
        }

        var path=new Array(maxFrames+1);
        var x=startX,y=startY,vx=startVx;
        path[0]={x:x,y:y};
        for(var step=1;step<=maxFrames;step++) {
            var frame=frameKey+step;
            var desiredVx=ls2Clamp((targetX-x)*0.008,-1.05,1.05);
            vx+=(desiredVx-vx)*0.055;
            vx=ls2Clamp(vx,-1.05,1.05);
            x+=vx*speedFactor;
            if(x<55){x=55;vx=Math.abs(vx)*0.55;}
            if(x>345){x=345;vx=-Math.abs(vx)*0.55;}
            y=105+Math.sin(frame*0.025)*30+(hpRatio<0.22?Math.sin(frame*0.14)*6:0);
            path[step]={x:x,y:y};
        }
        ls2BossPredictionCache={
            frame:frameKey,x:startX,y:startY,vx:startVx,targetX:targetX,
            hpRatio:hpRatio,maxFrames:maxFrames,path:path
        };
        return path;
    }

    function ls2FindImminentBulletThreat(boss, onlyBullet) {
        var hpRatio=typeof livingStoneBossHp==="number"&&typeof livingStoneBossMaxHp==="number"&&livingStoneBossMaxHp>0
            ?livingStoneBossHp/livingStoneBossMaxHp:1;
        var hasSpecificBullet=!!onlyBullet;
        var shots=ls2GetActivePlayerBullets(onlyBullet,hasSpecificBullet);
        if(!shots.length)return null;
        var bossPath=ls2BuildBossPredictionPath(boss,hpRatio,44);
        var best=null,bestScore=-Infinity;
        for(var i=0;i<shots.length;i++){
            var shot=shots[i],vx=Number(shot.vx)||0,vy=Number(shot.vy)||0;
            var shotX=Number(shot.x),shotY=Number(shot.y);
            var radius=(Number(boss.size)||44)+(Number(shot.size)||4)+42+(shot.homing?18:0);
            var life=Number(shot.life);
            for(var t=0;t<=34;t++){
                if(Number.isFinite(life)&&t>life)break;
                var point=bossPath[t];
                var dx=shotX+vx*t-point.x,dy=shotY+vy*t-point.y;
                var distance=Math.hypot(dx,dy);
                var clearance=radius-distance;
                if(clearance>0){
                    var score=clearance+(34-t)*0.12;
                    if(score>bestScore){bestScore=score;best={bullet:shot,time:t,distance:distance,clearance:clearance};}
                }
            }
        }
        return best;
    }

    function ls2ChooseDodgeTarget(bullet,boss) {
        var fromX=Number(boss.x)||200,fromY=Number(boss.y)||110,p=livingStonePlayer||{x:200,y:400};
        var hpRatio=typeof livingStoneBossHp==="number"&&typeof livingStoneBossMaxHp==="number"&&livingStoneBossMaxHp>0
            ?livingStoneBossHp/livingStoneBossMaxHp:1;
        var read=ls2GetAdaptiveRead();
        var playerLead=read.reversals>0.42?5:11;
        var predictedPlayerX=ls2Clamp(p.x+ls2PlayerVx*playerLead,38,362);
        var predictedPlayerY=ls2Clamp(p.y+ls2PlayerVy*playerLead,255,460);
        var shots=ls2GetActivePlayerBullets(bullet),candidates=[];
        function addCandidate(x,y){
            x=ls2Clamp(x,58,342);y=ls2Clamp(y,64,242);
            for(var n=0;n<candidates.length;n++)if(Math.hypot(candidates[n].x-x,candidates[n].y-y)<12)return;
            candidates.push({x:x,y:y});
        }
        for(var ring=0;ring<2;ring++){
            var radius=ring===0?68:96;
            for(var dir=0;dir<16;dir++){
                var angle=dir*Math.PI*2/16;
                addCandidate(fromX+Math.cos(angle)*radius,fromY+Math.sin(angle)*radius);
            }
        }
        for(var gx=62;gx<=338;gx+=46)for(var gy=72;gy<=234;gy+=27)addCandidate(gx,gy);

        var dashDuration=56,forecastFrames=60,best=null,bestScore=-Infinity;
        for(var ci=0;ci<candidates.length;ci++){
            var target=candidates[ci],travelDistance=Math.hypot(target.x-fromX,target.y-fromY);
            if(travelDistance<26)continue;
            var minimumClearance=shots.length?Infinity:0,dangerPenalty=0;
            for(var si=0;si<shots.length;si++){
                var shot=shots[si],sx=Number(shot.x),sy=Number(shot.y);
                var svx=Number(shot.vx)||0,svy=Number(shot.vy)||0;
                var homing=shot.homing===true&&Number(shot.homingSpeed)>0;
                var homingPower=homing?Number(shot.homingSpeed):0;
                var maxShotSpeed=Math.max(2,9*(typeof lsSpeedMult==="number"?lsSpeedMult:0.5));
                var shotLife=Number(shot.life);
                var collisionRadius=(Number(boss.size)||44)+(Number(shot.size)||4)+9;
                for(var frame=1;frame<=forecastFrames;frame++){
                    if(Number.isFinite(shotLife)&&frame>shotLife)break;
                    var progress=ls2Clamp(frame/dashDuration,0,1);
                    var ease=1-Math.pow(1-progress,2);
                    var bossX=fromX+(target.x-fromX)*ease;
                    var bossY=fromY+(target.y-fromY)*ease;
                    if(homing){
                        var aimX=bossX-sx,aimY=bossY-sy,aimLength=Math.hypot(aimX,aimY)||1;
                        svx+=(aimX/aimLength)*homingPower;svy+=(aimY/aimLength)*homingPower;
                        var shotSpeed=Math.hypot(svx,svy)||1;
                        if(shotSpeed>maxShotSpeed){svx=svx/shotSpeed*maxShotSpeed;svy=svy/shotSpeed*maxShotSpeed;}
                    }
                    sx+=svx;sy+=svy;
                    var clearance=Math.hypot(bossX-sx,bossY-sy)-collisionRadius;
                    if(clearance<minimumClearance)minimumClearance=clearance;
                    if(clearance<30){var risk=30-clearance;dangerPenalty+=(risk*risk)/(frame+5)*0.12;}
                }
            }
            var edgeRoom=Math.min(target.x-58,342-target.x)*0.16+Math.min(target.y-64,242-target.y)*0.11;
            var distanceFromPlayer=Math.hypot(target.x-p.x,target.y-p.y);
            var distanceFromPredictedPlayer=Math.hypot(target.x-predictedPlayerX,target.y-predictedPlayerY);
            var heatCellY=Math.max(0,Math.min(2,Math.floor((target.y-64)/60)));
            var heatCellX=Math.max(0,Math.min(2,Math.floor(target.x/134)));
            var heatPenalty=(Number(ls2AdaptiveBrain.heat[heatCellY*3+heatCellX])||0)*7.5;
            var predictedLinePenalty=Math.max(0,120-distanceFromPredictedPlayer)*0.055;
            var score=(shots.length?minimumClearance:0)-dangerPenalty+edgeRoom*0.3-
                heatPenalty-predictedLinePenalty+
                Math.min(180,distanceFromPlayer)*0.035+Math.min(210,distanceFromPredictedPlayer)*0.13-
                travelDistance*0.075;
            if(score>bestScore){bestScore=score;best={x:target.x,y:target.y,score:score};}
        }
        return best||{x:ls2Clamp(fromX+(fromX<200?90:-90),58,342),y:ls2Clamp(fromY-55,64,242)};
    }

    function ls2StartEvasiveDodge(bullet,forced,threatAlreadyConfirmed) {
        if(!ls2Live()||ls2BossDash||ls2BossStun>0||(!forced&&ls2DodgeCooldown>0)||
            (window.__mbLS2GreenPhase||"normal")!=="normal")return false;
        // Специальные уклонения тоже тратят стамину: обойти можно только проверку угрозы/КД.
        if(ls2DodgeStamina + 0.0001 < LS2_DODGE_STAMINA_COST) {
            if(ls2StaminaEmptyWarnCooldown<=0) {
                ls2CombatText("СТАМИНЫ НЕДОСТАТОЧНО", "#f0c58d", 36);
                ls2StaminaEmptyWarnCooldown=90;
            }
            return false;
        }
        if(!forced&&!threatAlreadyConfirmed&&!ls2FindImminentBulletThreat(livingStoneBoss,bullet))return false;
        var boss=livingStoneBoss,fromX=boss.x,fromY=boss.y,target=ls2ChooseDodgeTarget(bullet,boss);
        if(!target)return false;
        if(typeof window.MBWaystarOnDodgePrediction==="function"){
            try{window.MBWaystarOnDodgePrediction({x:fromX,y:fromY},target);}catch(e){}
        }
        for(var i=ls2UniqueDecoys.length-1;i>=0;i--){
            if(ls2UniqueDecoys[i].kind==="afterimage")ls2UniqueDecoys.splice(i,1);
        }
        ls2UniqueDecoys.push({x:fromX,y:fromY,timer:20,kind:"afterimage",hits:0,core:0,flash:0});
        ls2BossDash={type:"evasive",step:0,timer:0,fromX:fromX,fromY:fromY,duration:56,
            targets:[{x:target.x,y:target.y}]};
        ls2DodgeStamina=Math.max(0,ls2DodgeStamina-LS2_DODGE_STAMINA_COST);
        ls2DodgeStaminaRegenDelay=75;
        var dodgeHpRatio=typeof livingStoneBossHp==="number"&&typeof livingStoneBossMaxHp==="number"&&livingStoneBossMaxHp>0?livingStoneBossHp/livingStoneBossMaxHp:1;
        ls2DodgeCooldown=dodgeHpRatio<0.22?70:84;
        ls2DodgeStreak=Math.min(12,ls2DodgeStreak+1);
        if(!forced)ls2CombatText("УКЛОНЕНИЕ: РАСЧЁТ ТРАЕКТОРИЙ","#c4ad8e",30);
        return true;
    }

    window.MBLivingStoneSuperTryDodgeBullet=function(bullet){
        if (ls2RageFinale && ls2RageFinale.active) return false;
        if(!ls2Live()||!bullet || (window.__mbLS2GreenPhase||"normal")==="escape")return false;
        var b=livingStoneBoss;
        for(var i=ls2UniqueDecoys.length-1;i>=0;i--){
            var decoy=ls2UniqueDecoys[i],dx=bullet.x-decoy.x,dy=bullet.y-decoy.y;
            if(dx*dx+dy*dy<Math.pow((bullet.size||4)+28,2)){
                decoy.flash=12;
                var impactColor=decoy.kind==="afterimage"?"#bca487":"#8dffb1";
                if(decoy.kind==="shell"&&typeof livingStoneAttacks!=="undefined")ls2SpawnOrbBurst(decoy.x,decoy.y,4,2.5,impactColor,5);
                if(typeof spawnLivingStoneParticles==="function")
                    spawnLivingStoneParticles(decoy.x,decoy.y,decoy.kind==="shell"?9:5,impactColor,3);
                ls2UniqueDecoys.splice(i,1);
                ls2CombatText(decoy.kind==="afterimage"?"КАМЕННЫЙ ФАНТОМ!":"ЛОЖНАЯ ОБОЛОЧКА!",
                    decoy.kind==="afterimage"?"#c4ad8e":"#93ffba",52);
                return true;
            }
        }
        return ls2StartEvasiveDodge(bullet,false);
    };

    window.MBLivingStoneSuperAbsorbStoneShieldBullet = function(b) {
        return ls2AbsorbStoneShieldBullet(b);
    };
    window.MBDrawLivingStoneSuperStoneShield = function(c) {
        if (!ls2Live() || (window.__mbLS2GreenPhase || "normal") !== "normal" ||
            !ls2StoneShield || !ls2StoneShield.plates.length || !c) return;
        var shield = ls2StoneShield;
        c.save();
        for (var i = 0; i < shield.plates.length; i++) {
            var plate = shield.plates[i];
            var angle = shield.angle + plate.offset;
            var px = livingStoneBoss.x + Math.cos(angle) * 51;
            var py = livingStoneBoss.y + Math.sin(angle) * 51;
            var strength = Math.max(0.25, plate.hp / plate.maxHp);
            c.save();
            c.translate(px, py);
            c.rotate(angle + Math.PI / 4);
            c.globalAlpha = 0.72 + strength * 0.25;
            c.fillStyle = strength < 0.45 ? "#75604b" : "#aa9270";
            c.strokeStyle = strength < 0.45 ? "#e6a06b" : "#e0c7a1";
            c.lineWidth = 2;
            c.beginPath();
            c.moveTo(-13, -11);
            c.lineTo(8, -15);
            c.lineTo(16, -2);
            c.lineTo(7, 14);
            c.lineTo(-12, 10);
            c.lineTo(-17, -2);
            c.closePath();
            c.fill();
            c.stroke();
            if (strength < 0.72) {
                c.strokeStyle = "#39291d";
                c.lineWidth = 1.5;
                c.beginPath();
                c.moveTo(-3, -9);
                c.lineTo(1, -1);
                c.lineTo(-5, 5);
                c.lineTo(5, 11);
                c.stroke();
            }
            c.restore();
        }
        c.globalAlpha = 0.28 * (shield.life / shield.maxLife);
        c.strokeStyle = "#d1b891";
        c.lineWidth = 2;
        c.beginPath();
        c.arc(livingStoneBoss.x, livingStoneBoss.y, 51,
            shield.angle - 0.88, shield.angle + 0.88);
        c.stroke();
        c.restore();
    };

    window.MBLivingStoneSuperOnBossHit = function(bullet) {
        if (ls2RageFinale && ls2RageFinale.active) return;
        if (!ls2Live()) return;
        ls2BossHitCount++;
        ls2DodgeStreak=0;
        var routeHit = false;
        if (typeof window.MBWaystarTryRouteHit === "function") {
            try { routeHit = window.MBWaystarTryRouteHit(bullet, livingStoneBoss) === true; } catch (e) {}
        }
        if (routeHit) {
            ls2BossStun = Math.max(ls2BossStun, 105);
            ls2DodgeCooldown = Math.max(ls2DodgeCooldown, 165);
            var routeBonus = Math.min(Math.max(1, Math.floor(ls2BossMaxHp * 0.006)), Math.max(0, ls2BossHp - 1));
            if (routeBonus > 0) ls2DamageBoss(routeBonus);
            ls2CombatText("МАРШРУТ ПУТЕВОДНОЙ ЗВЕЗДЫ! ЯДРО ОТКРЫТО!", "#d8f5ff", 78);
            if (typeof spawnLivingStoneParticles === "function")
                spawnLivingStoneParticles(livingStoneBoss.x, livingStoneBoss.y, 20, "#b8efff", 4);
        }
        if (ls2BossStun>0) return;
        if (ls2BossHitCount%7===0 && (window.__mbLS2GreenPhase||"normal")==="normal") {
            ls2ShellBreak={x:livingStoneBoss.x,y:livingStoneBoss.y,timer:18,life:45};
            ls2CombatText("ОБОЛОЧКА ТРЕСКАЕТСЯ!", "#fff0bd", 55);
        }
    };

    window.MBUpdateLivingStoneSuperAttacks = function() {
        if (!ls2Live()) return;
        if (ls2UniqueAttacks.length > 22) ls2UniqueAttacks.splice(0, ls2UniqueAttacks.length - 22);
        if (ls2UniqueDecoys.length > 3) ls2UniqueDecoys.splice(0, ls2UniqueDecoys.length - 3);
        if (ls2UniqueCracks.length > 12) ls2UniqueCracks.splice(0, ls2UniqueCracks.length - 12);
        var p=livingStonePlayer, b=livingStoneBoss, phase=window.__mbLS2GreenPhase||"normal";
        if(phase==="green") ls2ObserveShieldHabit();
        if(phase==="escape") { ls2UniqueAttacks=[]; ls2UniqueCracks=[]; ls2UniqueDecoys=[]; ls2ShellBreak=null; return; }
        // The swarm auto-solves the green-shield QTE by reading the native attack
        // direction and facing the shield toward the next incoming strike.
        if (window.__mbGERTrainingMode && phase === "green") {
            var closestEta = Infinity, chosenShield = Number(window.__mbLS2ShieldDir)||0;
            for (var qi=0; qi<ls2UniqueAttacks.length; qi++) {
                var qa=ls2UniqueAttacks[qi];
                if (!qa || qa.type!=="greenStrike" || (Number(qa.delay)||0)>1) continue;
                var qSpeed=Math.max(0.1,Math.hypot(Number(qa.vx)||0,Number(qa.vy)||0));
                var qEta=Math.hypot((Number(qa.x)||0)-p.x,(Number(qa.y)||0)-p.y)/qSpeed;
                if (qEta<closestEta) { closestEta=qEta; chosenShield=((Number(qa.sourceDir)||0)%4+4)%4; }
            }
            window.__mbLS2ShieldDir=chosenShield;
        }
        if (phase === "normal") {
            var frameDx = ls2Clamp(p.x - ls2LastPlayerX, -8, 8);
            var frameDy = ls2Clamp(p.y - ls2LastPlayerY, -8, 8);
            ls2PlayerVx = ls2PlayerVx * 0.55 + frameDx * 0.45;
            ls2PlayerVy = ls2PlayerVy * 0.55 + frameDy * 0.45;
            if (Math.abs(frameDx) + Math.abs(frameDy) < 0.45) ls2PlayerStillFrames++;
            else ls2PlayerStillFrames = 0;
            var currentLane = p.x < 135 ? 0 : (p.x > 265 ? 2 : 1);
            if (currentLane === ls2PlayerLane) ls2PlayerLaneFrames++;
            else { ls2PlayerLane = currentLane; ls2PlayerLaneFrames = 0; }
        } else {
            ls2PlayerVx *= 0.65; ls2PlayerVy *= 0.65;
            ls2PlayerStillFrames = 0; ls2PlayerLaneFrames = 0;
        }
        ls2LastPlayerX = p.x; ls2LastPlayerY = p.y;
        if(phase==="normal") ls2ObserveAdaptivePlayer(p,frameDx,frameDy);
        if (phase==="chase") { ls2UniqueAttacks=[]; ls2UniqueCracks=[]; ls2UniqueDecoys=[]; ls2ShellBreak=null; return; }
        if (ls2ShellBreak) {
            ls2ShellBreak.timer--;
            if (ls2ShellBreak.timer<=0) {
                ls2SpawnOrbBurst(ls2ShellBreak.x,ls2ShellBreak.y,12,3.4,"#9bffb5",9);
                if (typeof spawnLivingStoneParticles==="function") spawnLivingStoneParticles(ls2ShellBreak.x,ls2ShellBreak.y,24,"#aaffc2",6);
                ls2ShellBreak=null;
            }
        }
        for (var i=ls2UniqueDecoys.length-1;i>=0;i--) {
            var d=ls2UniqueDecoys[i];
            d.timer--; if (d.flash>0) d.flash--;
            if (d.kind==="afterimage" && d.timer<=0) {
                if (typeof spawnLivingStoneParticles==="function") spawnLivingStoneParticles(d.x,d.y,3,"#c5ad8c",2);
                ls2UniqueDecoys.splice(i,1); continue;
            }
            if (d.timer<=0) { ls2UniqueDecoys.splice(i,1); }
        }
        for (var ci=ls2UniqueCracks.length-1;ci>=0;ci--) {
            var cr=ls2UniqueCracks[ci]; cr.timer--; cr.life--;
            if (cr.timer===0 && typeof livingStoneAttacks!=="undefined") {
                livingStoneAttacks.push({type:"spike",x:cr.x,y:500,height:0,maxHeight:78,warningTimer:14,
                    damage:13,color:"#5aff8a",superStoneAttack:true});
            }
            if (cr.life<=0) ls2UniqueCracks.splice(ci,1);
        }
        if (phase==="gravity") {
            ls2UniqueAttacks = [];
            return;
        }
        if (phase==="green") {
            // Двенадцать читаемых паттернов: телеграф, направление щита и короткая пауза.
            ls2GreenStrikeTimer--;
            ls2GreenBurstTimer--;
            if (ls2GreenStrikeTimer<=0) {
                ls2GreenCurrentPattern = ls2ChooseAdaptiveGreenPattern();
                ls2GreenWaveIndex++;
                ls2GreenStrikeTimer = 92;
                ls2GreenBurstCount = 0;
                ls2GreenBurstTimer = 0;

                if (ls2GreenCurrentPattern === 0) {
                    // Много медленных камней сходятся веером слева. Щит держать влево.
                    for (var fan=0;fan<3;fan++) {
                        var fy=LS2_GREEN_ARENA.y+24+fan*48;
                        ls2UniqueAttacks.push({type:"greenStrike",greenStyle:"slow",
                            x:LS2_GREEN_ARENA.x+3,y:fy,vx:2.55,
                            vy:(398-fy)/40,delay:20,timer:0,life:100,size:10,damage:10,sourceDir:3});
                    }
                } else if (ls2GreenCurrentPattern === 1) {
                    // Четыре быстрых копья: игрок должен вовремя менять сторону щита.
                    ls2GreenBurstCount=3;
                    ls2GreenBurstTimer=1;
                } else if (ls2GreenCurrentPattern === 2) {
                    // Медленный плотный дождь сверху, все снаряды блокируются верхним щитом.
                    for (var rain=0;rain<3;rain++) {
                        var rx=LS2_GREEN_ARENA.x+18+rain*70;
                        ls2UniqueAttacks.push({type:"greenStrike",greenStyle:"slow",
                            x:rx,y:LS2_GREEN_ARENA.y+3,vx:(200-rx)/32,vy:2.3,
                            delay:20,timer:0,life:94,size:10,damage:10,sourceDir:0});
                    }
                } else if (ls2GreenCurrentPattern === 3) {
                    // Короткая серия быстрых выпадов слева, справа и сверху.
                    ls2GreenBurstCount=4;
                    ls2GreenBurstTimer=1;
                } else if (ls2GreenCurrentPattern === 4) {
                    // Four helix hits are now launched one at a time, alternating sides.
                    ls2GreenBurstCount = 4;
                    ls2GreenBurstTimer = 1;
                    ls2GreenStrikeIndex = 0;
                    ls2GreenStrikeTimer = 120;
                } else if (ls2GreenCurrentPattern === 5) {
                    // ПОДЗЕМНЫЕ ШИПЫ: три каменных копья вырываются из пола под разными углами.
                    for (var burrow=0;burrow<3;burrow++) {
                        var bx=ls2Clamp(p.x+(burrow-1)*32,LS2_GREEN_ARENA.x+12,LS2_GREEN_ARENA.x+LS2_GREEN_ARENA.w-12);
                        var by=LS2_GREEN_ARENA.y+LS2_GREEN_ARENA.h-3;
                        var aimX=ls2Clamp(p.x+(burrow-1)*13,LS2_GREEN_ARENA.x+12,LS2_GREEN_ARENA.x+LS2_GREEN_ARENA.w-12);
                        ls2UniqueAttacks.push({type:"greenStrike",greenStyle:"burrow",
                            x:bx,y:by,vx:(aimX-bx)/22,vy:-3.35,
                            delay:27+burrow*4,timer:0,life:105,size:11,damage:13,sourceDir:2});
                    }
                } else if (ls2GreenCurrentPattern === 6) {
                    // Eight single shots: right, top, left, bottom, then repeat.
                    // Each new projectile is launched 30 frames (0.5 seconds) after the previous one.
                    ls2GreenBurstCount = 8;
                    ls2GreenBurstTimer = 1;
                    ls2GreenStrikeIndex = 0;
                    ls2GreenStrikeTimer = 240;
                } else if (ls2GreenCurrentPattern === 7) {
                    // РИКОШЕТ: две горизонтальные плиты меняют направление от стен арены.
                    ls2UniqueAttacks.push({type:"greenStrike",greenStyle:"ricochet",
                        x:LS2_GREEN_ARENA.x+8,y:ls2Clamp(p.y-25,LS2_GREEN_ARENA.y+12,LS2_GREEN_ARENA.y+LS2_GREEN_ARENA.h-12),
                        vx:4.35,vy:0,delay:20,timer:0,life:112,size:11,damage:13,sourceDir:3,bounces:0});
                    ls2UniqueAttacks.push({type:"greenStrike",greenStyle:"ricochet",
                        x:LS2_GREEN_ARENA.x+LS2_GREEN_ARENA.w-8,y:ls2Clamp(p.y+25,LS2_GREEN_ARENA.y+12,LS2_GREEN_ARENA.y+LS2_GREEN_ARENA.h-12),
                        vx:-4.35,vy:0,delay:31,timer:0,life:112,size:11,damage:13,sourceDir:1,bounces:0});
                } else if (ls2GreenCurrentPattern === 8) {
                    // ЭХО-ПРИЦЕЛ: три снаряда летят в запомненную точку движения игрока.
                    var echoBase=ls2Clamp(p.x+ls2PlayerVx*5,LS2_GREEN_ARENA.x+18,LS2_GREEN_ARENA.x+LS2_GREEN_ARENA.w-18);
                    for (var echo=0;echo<3;echo++) {
                        var ex=ls2Clamp(echoBase+(echo-1)*24,LS2_GREEN_ARENA.x+8,LS2_GREEN_ARENA.x+LS2_GREEN_ARENA.w-8);
                        var ey=LS2_GREEN_ARENA.y+3;
                        var edx=echoBase-ex,edy=p.y-ey,elen=Math.hypot(edx,edy)||1;
                        ls2UniqueAttacks.push({type:"greenStrike",greenStyle:"echo",
                            x:ex,y:ey,vx:edx/elen*3.65,vy:edy/elen*3.65,
                            delay:28+echo*5,timer:0,life:112,size:10,damage:12,sourceDir:0});
                    }
                } else if (ls2GreenCurrentPattern === 9) {
                    // КРЕСТОВОЙ ЗАЛП: удары приходят с четырёх направлений по предсказанной точке игрока.
                    var crossX=ls2Clamp(p.x+ls2PlayerVx*7,LS2_GREEN_ARENA.x+18,LS2_GREEN_ARENA.x+LS2_GREEN_ARENA.w-18);
                    var crossY=ls2Clamp(p.y+ls2PlayerVy*7,LS2_GREEN_ARENA.y+18,LS2_GREEN_ARENA.y+LS2_GREEN_ARENA.h-18);
                    var crossStarts=[
                        {x:crossX-25,y:LS2_GREEN_ARENA.y+3,dir:0},
                        {x:LS2_GREEN_ARENA.x+LS2_GREEN_ARENA.w-3,y:crossY-22,dir:1},
                        {x:crossX+25,y:LS2_GREEN_ARENA.y+LS2_GREEN_ARENA.h-3,dir:2},
                        {x:LS2_GREEN_ARENA.x+3,y:crossY+22,dir:3}
                    ];
                    for(var cross=0;cross<crossStarts.length;cross++){
                        var cs=crossStarts[cross],cdx=crossX-cs.x,cdy=crossY-cs.y,clen=Math.hypot(cdx,cdy)||1;
                        ls2UniqueAttacks.push({type:"greenStrike",greenStyle:"cross",
                            x:cs.x,y:cs.y,vx:cdx/clen*4.15,vy:cdy/clen*4.15,
                            delay:17+cross*13,timer:0,life:118,size:11,damage:12,sourceDir:cs.dir});
                    }
                } else if (ls2GreenCurrentPattern === 10) {
                    // ВЕРТИКАЛЬНЫЙ РИКОШЕТ: два тяжёлых осколка несколько раз меняют направление.
                    var ricochetX=ls2Clamp(p.x,LS2_GREEN_ARENA.x+24,LS2_GREEN_ARENA.x+LS2_GREEN_ARENA.w-24);
                    ls2UniqueAttacks.push({type:"greenStrike",greenStyle:"verticalRicochet",
                        x:ricochetX-28,y:LS2_GREEN_ARENA.y+4,vx:0.18,vy:4.25,
                        delay:18,timer:0,life:142,size:12,damage:13,sourceDir:0,bounces:0});
                    ls2UniqueAttacks.push({type:"greenStrike",greenStyle:"verticalRicochet",
                        x:ricochetX+28,y:LS2_GREEN_ARENA.y+LS2_GREEN_ARENA.h-4,vx:-0.18,vy:-4.25,
                        delay:34,timer:0,life:142,size:12,damage:13,sourceDir:2,bounces:0});
                } else if (ls2GreenCurrentPattern === 11) {
                    // РАЗДЕЛЯЮЩИЙСЯ ВЕЕР: две очереди летят навстречу друг другу с разными углами.
                    var fanTargetX=ls2Clamp(p.x+ls2PlayerVx*6,LS2_GREEN_ARENA.x+22,LS2_GREEN_ARENA.x+LS2_GREEN_ARENA.w-22);
                    var fanTargetY=ls2Clamp(p.y+ls2PlayerVy*6,LS2_GREEN_ARENA.y+20,LS2_GREEN_ARENA.y+LS2_GREEN_ARENA.h-20);
                    for(var fanSide=0;fanSide<2;fanSide++){
                        var fanSourceX=fanSide===0?LS2_GREEN_ARENA.x+3:LS2_GREEN_ARENA.x+LS2_GREEN_ARENA.w-3;
                        for(var fanShot=0;fanShot<3;fanShot++){
                            var fanSourceY=fanTargetY+(fanShot-1)*28;
                            var fdx=fanTargetX-fanSourceX,fdy=fanTargetY-fanSourceY,flen=Math.hypot(fdx,fdy)||1;
                            ls2UniqueAttacks.push({type:"greenStrike",greenStyle:"fan",
                                x:fanSourceX,y:ls2Clamp(fanSourceY,LS2_GREEN_ARENA.y+10,LS2_GREEN_ARENA.y+LS2_GREEN_ARENA.h-10),
                                vx:fdx/flen*4.05,vy:fdy/flen*4.05,
                                delay:18+fanSide*38+fanShot*8,timer:0,life:118,size:11,damage:12,sourceDir:fanSide===0?3:1});
                        }
                    }
                }
            }
            if (ls2GreenBurstCount>0 && ls2GreenBurstTimer<=0) {
                var shotIndex = ls2GreenStrikeIndex++;
                var side, sx, sy, svx, svy, sdir;
                var burstStyle = "fast", burstLife = 92, burstSize = 9, burstDamage = 12;

                if (ls2GreenCurrentPattern===4) {
                    var fromLeftHelix = (shotIndex % 2) === 0;
                    var helixLane = shotIndex < 2 ? -1 : 1;
                    sx = fromLeftHelix ? LS2_GREEN_ARENA.x+3 : LS2_GREEN_ARENA.x+LS2_GREEN_ARENA.w-3;
                    sy = ls2Clamp(p.y + helixLane*26,
                        LS2_GREEN_ARENA.y+18, LS2_GREEN_ARENA.y+LS2_GREEN_ARENA.h-12);
                    var hdx = p.x - sx, hdy = p.y - sy, hlen = Math.hypot(hdx,hdy) || 1;
                    svx = hdx/hlen*4.05; svy = hdy/hlen*4.05;
                    sdir = fromLeftHelix ? 3 : 1;
                    burstStyle = "helix"; burstLife = 112; burstSize = 10; burstDamage = 12;
                    ls2GreenBurstTimer = 30;
                } else if (ls2GreenCurrentPattern===6) {
                    var compassOrder = [1,0,3,2,1,0,3,2];
                    sdir = compassOrder[shotIndex % compassOrder.length];
                    if (sdir === 1) {
                        sx = LS2_GREEN_ARENA.x+LS2_GREEN_ARENA.w-2; sy = p.y;
                        svx = -5.0; svy = 0;
                    } else if (sdir === 0) {
                        sx = p.x; sy = LS2_GREEN_ARENA.y+2;
                        svx = 0; svy = 5.0;
                    } else if (sdir === 3) {
                        sx = LS2_GREEN_ARENA.x+2; sy = p.y;
                        svx = 5.0; svy = 0;
                    } else {
                        sx = p.x; sy = LS2_GREEN_ARENA.y+LS2_GREEN_ARENA.h-2;
                        svx = 0; svy = -5.0;
                    }
                    burstStyle = "compass"; burstLife = 105; burstSize = 10; burstDamage = 12;
                    ls2GreenBurstTimer = 30;
                } else if (ls2GreenCurrentPattern===1) {
                    side = shotIndex % 2;
                    sdir = side===0 ? 3 : 1;
                    sx = side===0 ? LS2_GREEN_ARENA.x+2 : LS2_GREEN_ARENA.x+LS2_GREEN_ARENA.w-2;
                    sy = 398 + ((shotIndex % 4)-1.5)*13;
                    svx = side===0 ? 5.3 : -5.3;
                    svy = (398-sy)/19;
                    ls2GreenBurstTimer=28;
                } else {
                    var kind = shotIndex % 3;
                    if (kind===2) {
                        sdir=0; sx=200 + ((shotIndex%2)===0 ? -24 : 24);
                        sy=LS2_GREEN_ARENA.y+2; svx=(200-sx)/14; svy=5.1;
                    } else {
                        var fromLeft = kind===0;
                        sdir=fromLeft ? 3 : 1;
                        sx=fromLeft ? LS2_GREEN_ARENA.x+2 : LS2_GREEN_ARENA.x+LS2_GREEN_ARENA.w-2;
                        sy=398 + (shotIndex%2===0 ? -19 : 19);
                        svx=fromLeft ? 4.7 : -4.7;
                        svy=(398-sy)/18;
                    }
                    ls2GreenBurstTimer=22;
                }
                ls2UniqueAttacks.push({type:"greenStrike",greenStyle:burstStyle,
                    x:sx,y:sy,vx:svx,vy:svy,delay:18,timer:0,life:burstLife,
                    size:burstSize,damage:burstDamage,sourceDir:sdir});
                ls2GreenBurstCount--;
            }
        } else {
            // Keep the pattern index between green phases so all twelve attacks appear
            // during a long encounter; only reset the active burst machinery.
            ls2GreenStrikeTimer=22; ls2GreenStrikeIndex=0;
            ls2GreenBurstCount=0; ls2GreenBurstTimer=0;
        }
        for (var ai=ls2UniqueAttacks.length-1;ai>=0;ai--) {
            var a=ls2UniqueAttacks[ai];
            var ls2UsoppProjectileType = String(a.type || a.kind || "");
            var ls2UsoppProjectile = ["plate","greenStrike","boulder","boomerang","falling_star","homing","orb","rock","shell","blade","heavy","unstable"].indexOf(ls2UsoppProjectileType) >= 0;
            if (ls2UsoppProjectile && Number(a.delay || 0) <= 0 &&
                typeof _superState !== "undefined" && _superState.usoppInvuln &&
                typeof window.MBUsoppBounceAttack === "function") {
                var usoppLs2Vx = Number(a.vx !== undefined ? a.vx : a.spd) || 0;
                var usoppLs2Vy = Number(a.vy !== undefined ? a.vy : a.spdY) || 0;
                var usoppLs2Speed = Math.hypot(usoppLs2Vx, usoppLs2Vy);
                if (usoppLs2Speed > 0.01 && Number.isFinite(Number(a.x)) && Number.isFinite(Number(a.y))) {
                    var usoppLs2NextX = Number(a.x) + usoppLs2Vx;
                    var usoppLs2NextY = Number(a.y) + usoppLs2Vy;
                    var usoppLs2PlayerRadius = 9;
                    var usoppLs2AttackRadius = Math.max(3, Number(a.size) || Number(a.radius) || 8);
                    var usoppLs2Reach = usoppLs2PlayerRadius + usoppLs2AttackRadius + usoppLs2Speed + 2;
                    if (Math.hypot(usoppLs2NextX - p.x, usoppLs2NextY - p.y) <= usoppLs2Reach &&
                        window.MBUsoppBounceAttack(a, usoppLs2NextX, usoppLs2NextY,
                            p.x, p.y, usoppLs2PlayerRadius,
                            usoppLs2AttackRadius + usoppLs2Speed)) {
                        continue;
                    }
                }
            }
            var ls2AuraProjectile = ["plate","greenStrike","boulder","boomerang","falling_star","homing","orb","rock","stone_spike","shell","blade","spike","heavy","unstable","ring"].indexOf(a.type) >= 0;
            if (ls2AuraProjectile && livingStoneInvulnTimer <= 0 &&
                typeof window.MBImAuraTryDestroyAttack === "function" &&
                window.MBImAuraTryDestroyAttack(a, a.x, a.y, p.x, p.y)) {
                if (typeof spawnLivingStoneParticles === "function") spawnLivingStoneParticles(a.x, a.y, 10, "#c77dff", 5);
                ls2UniqueAttacks.splice(ai,1);
                continue;
            }
            a.timer++; a.life--;
            if (a.type==="predict") {
                if (a.timer>=58 && !a.active) {
                    a.active=true;
                    if ((typeof window.MBGurrenHitboxTouchesCircle==="function" ? window.MBGurrenHitboxTouchesCircle(p.x,p.y,a.x,a.y,a.radius,14) : Math.hypot(p.x-a.x,p.y-a.y)<a.radius+14) && livingStoneInvulnTimer<=0) {
                        damageLivingStonePlayer(a.damage, a);
                    }
                    ls2SpawnOrbBurst(a.x,a.y,5,2.5,"#ffcf8c",7);
                    a.life=0;
                }
            } else if (a.type==="plate" || a.type==="greenStrike" || a.type==="boulder") {
                if ((a.type==="greenStrike" || a.type==="boulder") && a.delay>0) {
                    a.delay--;
                } else {
                    a.x += a.vx; a.y += a.vy;
                }
                if (a.type==="greenStrike" && a.greenStyle==="ricochet" && a.delay<=0) {
                    var minRicochetX=LS2_GREEN_ARENA.x+5, maxRicochetX=LS2_GREEN_ARENA.x+LS2_GREEN_ARENA.w-5;
                    if (a.x>=maxRicochetX && a.vx>0 && a.bounces<1) {
                        a.x=maxRicochetX; a.vx=-Math.abs(a.vx); a.sourceDir=1; a.bounces++;
                    } else if (a.x<=minRicochetX && a.vx<0 && a.bounces<1) {
                        a.x=minRicochetX; a.vx=Math.abs(a.vx); a.sourceDir=3; a.bounces++;
                    } else if ((a.x>=maxRicochetX || a.x<=minRicochetX) && a.bounces>=1) {
                        a.life=0;
                    }
                } else if (a.type==="greenStrike" && a.greenStyle==="verticalRicochet" && a.delay<=0) {
                    var minRicochetY=LS2_GREEN_ARENA.y+6, maxRicochetY=LS2_GREEN_ARENA.y+LS2_GREEN_ARENA.h-6;
                    if (a.y>=maxRicochetY && a.vy>0 && a.bounces<3) {
                        a.y=maxRicochetY; a.vy=-Math.abs(a.vy); a.sourceDir=2; a.bounces++;
                    } else if (a.y<=minRicochetY && a.vy<0 && a.bounces<3) {
                        a.y=minRicochetY; a.vy=Math.abs(a.vy); a.sourceDir=0; a.bounces++;
                    } else if ((a.y>=maxRicochetY || a.y<=minRicochetY) && a.bounces>=3) {
                        a.life=0;
                    }
                }
                if (a.trail) { a.trail.push({x:a.x,y:a.y}); if(a.trail.length>10)a.trail.shift(); }
                if (a.type==="plate") {
                    if(a.x<15||a.x>385){a.vx*=-1;a.x=ls2Clamp(a.x,15,385);a.bounces++;}
                    if(a.y<75||a.y>475){a.vy*=-1;a.y=ls2Clamp(a.y,75,475);a.bounces++;}
                    if(a.bounces>=3){ls2SpawnOrbBurst(a.x,a.y,6,2.6,"#afffce",6);a.life=0;}
                } else if (a.type==="boulder") {
                    if (a.delay <= 0) {
                        if(a.x<15||a.x>385){a.vx*=-1;a.x=ls2Clamp(a.x,15,385);a.bounces++;}
                        if(a.y<70||a.y>478){a.vy*=-1;a.y=ls2Clamp(a.y,70,478);a.bounces++;}
                        if(a.bounces>=2){ls2SpawnOrbBurst(a.x,a.y,8,2.9,"#b3ffcb",8);a.life=0;}
                    }
                }
                if (a.life>0 && (!a.delay || a.delay<=0)) {
                    var shieldDirs = [{x:0,y:-1},{x:1,y:0},{x:0,y:1},{x:-1,y:0}];
                    var shieldDirNow = ((Number(window.__mbLS2ShieldDir)||0)%4+4)%4;
                    var shieldVec = shieldDirs[shieldDirNow];
                    var shieldX = p.x + shieldVec.x*19, shieldY = p.y + shieldVec.y*19;
                    var shieldTouch = phase==="green" && a.type==="greenStrike" &&
                        a.sourceDir===shieldDirNow &&
                        Math.hypot(shieldX-a.x,shieldY-a.y) <= (a.size||9)+12;
                    if (shieldTouch) {
                        ls2RegisterGreenBlock(a);
                        a.life=0;
                    } else if ((typeof window.MBGurrenHitboxTouchesCircle==="function" ? window.MBGurrenHitboxTouchesCircle(p.x,p.y,a.x,a.y,(a.size||12),9) : Math.hypot(p.x-a.x,p.y-a.y)<(a.size||12)+9)) {
                        if (typeof window.MBUsoppBounceAttack === "function" &&
                            window.MBUsoppBounceAttack(a,a.x,a.y,p.x,p.y,9,Math.max(3,Number(a.size)||12))) continue;
                        // Fallback handles a fast projectile that crosses the shield between frames.
                        var blocked=phase==="green" && a.type==="greenStrike" && shieldDirNow===a.sourceDir;
                        if (blocked) {
                            ls2RegisterGreenBlock(a);
                        } else if (livingStoneInvulnTimer<=0) {
                            ls2GreenBlockStreak=0;
                            if (typeof window.MBWaystarResetGreenBlocks === "function") window.MBWaystarResetGreenBlocks();
                            damageLivingStonePlayer(a.damage||10, a);
                        } else {
                            ls2GreenBlockStreak=0;
                            if (typeof window.MBWaystarResetGreenBlocks === "function") window.MBWaystarResetGreenBlocks();
                        }
                        a.life=0;
                    }
                }
            } else if (a.type==="boomerang") {
                if (a.trail) { a.trail.push({x:a.x,y:a.y}); if(a.trail.length>12)a.trail.shift(); }
                if (a.timer>=a.turnAt) a.stage="return";
                if (a.stage==="return") {
                    var rx=b.x-a.x, ry=b.y-a.y, rl=Math.hypot(rx,ry)||1;
                    a.vx += rx/rl*.28; a.vy += ry/rl*.28;
                    var sp=Math.hypot(a.vx,a.vy)||1; if(sp>5.2){a.vx=a.vx/sp*5.2;a.vy=a.vy/sp*5.2;}
                }
                a.x+=a.vx; a.y+=a.vy;
                var ls2BoomerangTouchesPlayer = typeof window.MBGurrenHitboxTouchesCircle==="function"
                    ? window.MBGurrenHitboxTouchesCircle(p.x,p.y,a.x,a.y,a.size,9)
                    : Math.hypot(p.x-a.x,p.y-a.y)<a.size+9;
                if (ls2BoomerangTouchesPlayer && typeof window.MBUsoppBounceAttack === "function" &&
                    window.MBUsoppBounceAttack(a,a.x,a.y,p.x,p.y,9,Math.max(3,Number(a.size)||12))) continue;
                if (ls2BoomerangTouchesPlayer && livingStoneInvulnTimer<=0) {
                    if (phase==="green" && Math.hypot(p.x-a.x,p.y-a.y)<28 &&
                        ((Math.abs(a.x-p.x)>Math.abs(a.y-p.y)) ? (a.x>p.x?1:3):(a.y>p.y?2:0)) === (Number(window.__mbLS2ShieldDir)||0)) {
                        ls2RegisterGreenBlock(a);
                        ls2CombatText("БУМЕРАНГ ОТБИТ!", "#9affb7", 42);
                    } else {
                        ls2GreenBlockStreak=0;
                        if (typeof window.MBWaystarResetGreenBlocks === "function") window.MBWaystarResetGreenBlocks();
                        damageLivingStonePlayer(a.damage||12, a);
                    }
                    a.life=0;
                }
                if (Math.hypot(b.x-a.x,b.y-a.y)<b.size+10 && a.stage==="return") a.life=0;
            }
            if (a.life<=0 || a.x < -70 || a.x > 470 || a.y < -90 || a.y > 570) ls2UniqueAttacks.splice(ai,1);
        }
        if (phase==="green" && ls2GreenBlockStreak>=3) {
            ls2GreenBlockStreak=0; ls2BossStun=Math.max(ls2BossStun,95);
        }
    };

    window.MBDrawLivingStoneSuperAttacks = function(c) {
        if (!ls2Live() || !c) return;
        var now=performance.now(), phase=window.__mbLS2GreenPhase||"normal";
        c.save();
        for (var i=0;i<ls2UniqueCracks.length;i++) {
            var cr=ls2UniqueCracks[i], pulse=1+Math.sin(now/65)*.12;
            c.save(); c.globalAlpha=cr.timer>0?.9:Math.max(.1,cr.life/75);
            c.strokeStyle="#58ff8b"; c.lineWidth=2.5*pulse; c.shadowColor="#45ff7b"; c.shadowBlur=9;
            c.beginPath(); c.moveTo(cr.x-27,cr.y-4); c.lineTo(cr.x-10,cr.y+3); c.lineTo(cr.x-3,cr.y-13);
            c.lineTo(cr.x+4,cr.y+9); c.lineTo(cr.x+18,cr.y-2); c.lineTo(cr.x+30,cr.y+4); c.stroke();
            if(cr.timer<24){c.fillStyle="rgba(100,255,147,.16)";c.beginPath();c.ellipse(cr.x,cr.y,34,17,0,0,Math.PI*2);c.fill();}
            c.restore();
        }
        for (var d=0;d<ls2UniqueDecoys.length;d++) {
            var dec=ls2UniqueDecoys[d];
            c.save(); c.translate(dec.x,dec.y);
            var alpha=dec.kind==="afterimage"?Math.max(.08,dec.timer/24*.6):.78;
            c.globalAlpha=alpha;
            c.fillStyle="#57432f";c.strokeStyle="#b08d66";c.lineWidth=3;
            c.shadowColor=dec.kind==="shell"?"#73ff98":"#c7a77e";c.shadowBlur=dec.kind==="shell"?12:7;
            c.beginPath();c.moveTo(-35,11);c.lineTo(-30,-18);c.lineTo(-12,-36);c.lineTo(16,-33);c.lineTo(35,-12);c.lineTo(31,19);c.lineTo(8,32);c.lineTo(-22,27);c.closePath();c.fill();c.stroke();
            c.shadowBlur=0;c.fillStyle=dec.kind==="shell"?"#544b3c":"#bda182";
            c.beginPath();c.arc(0,0,dec.core?8:4,0,Math.PI*2);c.fill();
            if(dec.kind==="shell"){c.strokeStyle="#8d826f";c.lineWidth=1.5;c.beginPath();c.moveTo(-16,-18);c.lineTo(-4,-4);c.lineTo(12,-17);c.stroke();}
            c.restore();
        }
        for (var j=0;j<ls2UniqueAttacks.length;j++) {
            var a=ls2UniqueAttacks[j];
            c.save();
            if(a.trail && a.trail.length>1){
                c.strokeStyle=a.type==="boomerang"?"rgba(204,157,255,.58)":"rgba(142,255,179,.55)";
                c.lineWidth=a.type==="boulder"?5:2;c.beginPath();c.moveTo(a.trail[0].x,a.trail[0].y);
                for(var t=1;t<a.trail.length;t++)c.lineTo(a.trail[t].x,a.trail[t].y);c.stroke();
            }
            if(a.type==="predict"){
                var prog=ls2Clamp(a.timer/58,0,1);
                c.globalAlpha=.45+Math.sin(now/80)*.22;c.strokeStyle="#ffbb74";c.lineWidth=2.5;
                c.setLineDash([6,5]);c.beginPath();c.arc(a.x,a.y,a.radius*(.65+.4*prog),0,Math.PI*2);c.stroke();c.setLineDash([]);
                c.fillStyle="rgba(255,130,80,.11)";c.beginPath();c.arc(a.x,a.y,a.radius,0,Math.PI*2);c.fill();
                c.fillStyle="#ffdfb5";c.font="bold 10px Arial";c.textAlign="center";c.fillText("ПРЕДСКАЗАНИЕ",a.x,a.y-a.radius-7);
            } else if(a.type==="greenStrike"){
                c.translate(a.x,a.y);c.rotate(Math.atan2(a.vy,a.vx));
                if(a.delay>0){
                    c.globalAlpha=0.55+Math.sin(now/65)*0.30;
                    c.strokeStyle="#fff1a6";c.fillStyle="#fff1a6";c.lineWidth=2;
                    c.setLineDash([4,3]);c.beginPath();c.moveTo(-23,0);c.lineTo(8,0);c.stroke();c.setLineDash([]);
                    c.beginPath();c.moveTo(3,-5);c.lineTo(10,0);c.lineTo(3,5);c.stroke();
                    c.beginPath();c.arc(-23,0,3,0,Math.PI*2);c.fill();
                    if(a.greenStyle==="burrow"){
                        c.strokeStyle="rgba(106,255,155,.9)";c.lineWidth=2.2;
                        c.beginPath();c.moveTo(-14,8);c.lineTo(0,-10);c.lineTo(14,8);c.stroke();
                    } else if(a.greenStyle==="echo"){
                        c.setLineDash([2,4]);c.beginPath();c.arc(0,0,15+Math.sin(now/45)*3,0,Math.PI*2);c.stroke();c.setLineDash([]);
                    }
                } else {
                    c.fillStyle=a.greenStyle==="slow"?"#63d982":"#76ffa0";
                    c.strokeStyle="#e4ffeb";c.lineWidth=a.greenStyle==="slow"?1.4:1.8;
                    c.shadowColor="#5dff8f";c.shadowBlur=a.greenStyle==="slow"?7:13;
                    if(a.greenStyle==="slow"){
                        c.beginPath();c.arc(0,0,a.size||10,0,Math.PI*2);c.fill();c.stroke();
                        c.strokeStyle="rgba(235,255,240,.75)";c.lineWidth=1;
                        c.beginPath();c.arc(0,0,(a.size||10)*.52,0,Math.PI*2);c.stroke();
                    } else if(a.greenStyle==="burrow"){
                        c.beginPath();c.moveTo(-11,9);c.lineTo(-6,-5);c.lineTo(0,-14);c.lineTo(6,-5);c.lineTo(11,9);c.closePath();c.fill();c.stroke();
                        c.strokeStyle="rgba(236,255,241,.8)";c.lineWidth=1;c.beginPath();c.moveTo(0,-10);c.lineTo(0,7);c.stroke();
                    } else if(a.greenStyle==="compass"){
                        c.beginPath();c.moveTo(0,-15);c.lineTo(6,-5);c.lineTo(15,0);c.lineTo(6,5);c.lineTo(0,15);c.lineTo(-6,5);c.lineTo(-15,0);c.lineTo(-6,-5);c.closePath();c.fill();c.stroke();
                    } else if(a.greenStyle==="ricochet"){
                        c.beginPath();c.moveTo(-17,-8);c.lineTo(6,-8);c.lineTo(16,0);c.lineTo(6,8);c.lineTo(-17,8);c.lineTo(-9,0);c.closePath();c.fill();c.stroke();
                    } else if(a.greenStyle==="echo"){
                        c.beginPath();c.arc(0,0,9,0,Math.PI*2);c.fill();c.stroke();
                        c.strokeStyle="rgba(239,255,243,.9)";c.lineWidth=1.5;
                        c.beginPath();c.arc(0,0,15,0,Math.PI*2);c.stroke();
                    } else if(a.greenStyle==="helix"){
                        c.beginPath();c.arc(0,0,8,0,Math.PI*2);c.fill();c.stroke();
                        c.strokeStyle="rgba(238,255,243,.95)";c.lineWidth=2;
                        c.beginPath();c.ellipse(0,0,17,5,Math.sin(now/110)*.7,0,Math.PI*2);c.stroke();
                    } else if(a.greenStyle==="verticalRicochet"){
                        c.beginPath();c.moveTo(-7,-17);c.lineTo(7,-17);c.lineTo(12,0);c.lineTo(7,17);c.lineTo(-7,17);c.lineTo(-12,0);c.closePath();c.fill();c.stroke();
                        c.strokeStyle="rgba(238,255,243,.95)";c.lineWidth=1.5;
                        c.beginPath();c.moveTo(0,-12);c.lineTo(0,12);c.moveTo(-4,-7);c.lineTo(0,-12);c.lineTo(4,-7);c.stroke();
                    } else if(a.greenStyle==="cross"){
                        c.beginPath();c.moveTo(-15,-6);c.lineTo(-6,-6);c.lineTo(-6,-15);c.lineTo(6,-15);c.lineTo(6,-6);c.lineTo(15,-6);c.lineTo(15,6);c.lineTo(6,6);c.lineTo(6,15);c.lineTo(-6,15);c.lineTo(-6,6);c.lineTo(-15,6);c.closePath();c.fill();c.stroke();
                    } else if(a.greenStyle==="fan"){
                        c.beginPath();c.moveTo(-18,0);c.lineTo(-5,-10);c.lineTo(17,0);c.lineTo(-5,10);c.closePath();c.fill();c.stroke();
                        c.strokeStyle="rgba(238,255,243,.9)";c.lineWidth=1;
                        c.beginPath();c.moveTo(-12,0);c.lineTo(8,-5);c.moveTo(-12,0);c.lineTo(8,0);c.moveTo(-12,0);c.lineTo(8,5);c.stroke();
                    } else {
                        c.beginPath();c.moveTo(-16,-5);c.lineTo(4,-9);c.lineTo(16,0);c.lineTo(4,9);c.lineTo(-16,5);c.closePath();c.fill();c.stroke();
                    }
                }
            } else if(a.type==="plate"){
                c.translate(a.x,a.y);c.rotate(a.angle||0);c.fillStyle="#a9ffca";c.strokeStyle="#edfff3";c.lineWidth=1.2;c.shadowColor="#5dff8f";c.shadowBlur=10;
                c.beginPath();c.moveTo(-15,0);c.lineTo(-2,-7);c.lineTo(15,0);c.lineTo(-2,7);c.closePath();c.fill();c.stroke();
            } else if(a.type==="boulder"){
                c.translate(a.x,a.y);c.rotate(a.timer*.05);c.fillStyle="#6c563f";c.strokeStyle="#b2ffca";c.lineWidth=2;c.shadowColor="#73ff99";c.shadowBlur=12;
                c.beginPath();c.moveTo(-16,-12);c.lineTo(-6,-22);c.lineTo(13,-15);c.lineTo(20,3);c.lineTo(6,18);c.lineTo(-15,12);c.closePath();c.fill();c.stroke();
            } else if(a.type==="boomerang"){
                c.translate(a.x,a.y);c.rotate(Math.atan2(a.vy,a.vx));c.fillStyle="#bca1ff";c.strokeStyle="#f3ecff";c.lineWidth=2;c.shadowColor="#a583ff";c.shadowBlur=13;
                c.beginPath();c.moveTo(-17,-9);c.lineTo(16,0);c.lineTo(-17,9);c.lineTo(-8,0);c.closePath();c.fill();c.stroke();
            }
            c.restore();
        }
        if(ls2ShellBreak){
            c.save();c.globalAlpha=Math.min(1,ls2ShellBreak.timer/18);
            c.strokeStyle="#efffd8";c.lineWidth=2;c.shadowColor="#aaffb9";c.shadowBlur=14;
            c.beginPath();c.arc(ls2ShellBreak.x,ls2ShellBreak.y,32+(18-ls2ShellBreak.timer),0,Math.PI*2);c.stroke();c.restore();
        }
        c.restore();
    };

    window.MBLivingStoneSuperDamage = function(amount) { return ls2DamageBoss(amount); };
    window.MBGetLivingStoneSuperCompanionThreats = function() {
        var threats = ls2UniqueAttacks.slice();
        // Keep projectile bounce limits and the exact green-arena bounds in the
        // live attack records. These private fields are read-only to combat logic.
        for (var attackIndex = 0; attackIndex < threats.length; attackIndex++) {
            var attack = threats[attackIndex];
            if (!attack) continue;
            var kind = String(attack.type || "").toLowerCase();
            var bounceCount = Math.max(0, Number(attack.bounces) || 0);
            if (kind === "plate") {
                attack.bouncesLeft = Math.max(0, 3 - bounceCount);
                attack._mbGEBounceMinX = 15; attack._mbGEBounceMaxX = 385;
                attack._mbGEBounceMinY = 75; attack._mbGEBounceMaxY = 475;
            } else if (kind === "boulder") {
                attack.bouncesLeft = Math.max(0, 2 - bounceCount);
                attack._mbGEBounceMinX = 15; attack._mbGEBounceMaxX = 385;
                attack._mbGEBounceMinY = 70; attack._mbGEBounceMaxY = 478;
            } else if (kind === "greenstrike" && attack.greenStyle === "ricochet") {
                attack.bouncesLeft = Math.max(0, 1 - bounceCount);
                attack._mbGEBounceMinX = LS2_GREEN_ARENA.x + 5;
                attack._mbGEBounceMaxX = LS2_GREEN_ARENA.x + LS2_GREEN_ARENA.w - 5;
                attack._mbGEBounceMinY = 4; attack._mbGEBounceMaxY = 496;
            } else if (kind === "greenstrike" && attack.greenStyle === "verticalRicochet") {
                attack.bouncesLeft = Math.max(0, 3 - bounceCount);
                attack._mbGEBounceMinX = 4; attack._mbGEBounceMaxX = 396;
                attack._mbGEBounceMinY = LS2_GREEN_ARENA.y + 6;
                attack._mbGEBounceMaxY = LS2_GREEN_ARENA.y + LS2_GREEN_ARENA.h - 6;
            }
        }

        // A boss dash is movement-only and never collides with the player. The
        // dangerous follow-up is the delayed floor spike, exposed below instead.
        for (var crackIndex = 0; crackIndex < ls2UniqueCracks.length; crackIndex++) {
            var crack = ls2UniqueCracks[crackIndex];
            if (!crack || !(Number(crack.timer) > 0)) continue;
            var descriptor = crack._mbGEPreSpikeThreat;
            if (!descriptor) {
                descriptor = { _mbGESourceAction: crack, _mbGEThreatPart: "pre-spike" };
                crack._mbGEPreSpikeThreat = descriptor;
            }
            descriptor.type = "spike";
            descriptor.x = Number(crack.x) || 200;
            descriptor.y = 500;
            descriptor.height = 0;
            descriptor.maxHeight = 78;
            descriptor.width = 20;
            descriptor.warningTimer = Math.max(0, Number(crack.timer) || 0) + 14;
            descriptor.damage = 13;
            descriptor.state = "warning";
            threats.push(descriptor);
        }
        return threats;
    };
    window.MBLivingStoneSuperCompanionStun = function(frames) {
        if (!ls2Active || !ls2NativeMode || (window.__mbLS2GreenPhase || "normal") !== "normal") return false;
        var duration = ls2Clamp(Number(frames) || 42, 20, 70);
        ls2BossStun = Math.max(ls2BossStun, duration);
        ls2BossDash = null;
        if (typeof livingStoneBoss !== "undefined" && typeof spawnLivingStoneParticles === "function")
            spawnLivingStoneParticles(livingStoneBoss.x, livingStoneBoss.y, 14, "#efdfff", 4);
        ls2CombatText("ПУТЕВОДНАЯ ЗВЕЗДА ОСЛЕПИЛА ЕГО!", "#f4eaff", 55);
        return true;
    };
    window.MBLivingStoneSuperIsGERAnimation = function() {
        if (!ls2Active) return false;
        var phase = String(window.__mbLS2GreenPhase || "normal");
        return ls2Phase === "intro" || phase === "chase" || phase === "escape";
    };

    window.MBUpdateLivingStoneSuperPhase = function() {
        if (!window.livingStoneSuperActive || !ls2NativeMode) return;
        if (window.__mbLS2SkinStripActive === true) return;
        var phase = window.__mbLS2GreenPhase || "normal";
        var frame = Number(window.__mbLS2PhaseFrames) || 0;
        var now = typeof performance !== "undefined" ? performance.now() : Date.now();
        var last = Number(window.__mbLS2LastPhaseTime) || now;
        var frameStep = Math.max(0.2, Math.min(4, (now - last) / (1000 / 60)));
        window.__mbLS2LastPhaseTime = now;
        ls2UpdateBossMusicFade(frameStep);
        ls2UpdateBackstoryMusicFade();

        // Safety net: some card/super damage routes update the shared boss HP
        // without entering ls2DamageBoss. Detect the post-chase 5% threshold here too.
        if (!ls2RageFinale && window.__mbLS2AfterChase === true && ls2BossMaxHp > 0) {
            var trackedHp = typeof livingStoneBossHp !== "undefined"
                ? Math.max(0, Number(livingStoneBossHp) || 0)
                : Math.max(0, Number(ls2BossHp) || 0);
            if (trackedHp <= ls2BossMaxHp * 0.05) {
                ls2BossHp = Math.max(1, Math.round(ls2BossMaxHp * 0.05));
                if (typeof livingStoneBossHp !== "undefined") livingStoneBossHp = ls2BossHp;
                if (typeof livingStoneBossMaxHp !== "undefined") livingStoneBossMaxHp = ls2BossMaxHp;
                if (typeof currentEnemy !== "undefined" && currentEnemy) {
                    currentEnemy.maxHp = ls2BossMaxHp;
                    currentEnemy.hp = ls2BossHp;
                }
                ls2BeginRageFinale();
            }
        }
        if (ls2RageFinale && ls2RageFinale.active) {
            ls2UpdateRageFinale(frameStep);
            window.__mbLS2PhaseFrames = frame;
            ls2SetControlVisibility();
            return;
        }
        if (phase === "escape") {
            ls2UpdateEscapeScene(frameStep);
            frame = window.__mbLS2GreenPhase === "escape" ? ls2EscapeFrame : 0;
        } else if (phase === "chase") {
            if (window.__mbLS2RunnerActive) {
                frame = Number(window.__mbLS2PhaseFrames) || 0;
            } else {
                frame += frameStep;
                ls2UpdateChase(frameStep);
                if (ls2ChaseFrames>=ls2ChaseDuration) { ls2EndChase(); frame=0; }
            }
        } else if (phase === "normal") {
            frame += frameStep;
            if (ls2StarAssistActive) {
                ls2StarAssistCooldown-=frameStep;
                if (ls2StarAssistCooldown<=0) { ls2StarAssistCooldown=480; ls2DoStarAssistStrike(); }
            }
            if (ls2StarAssistFlash>0) ls2StarAssistFlash=Math.max(0,ls2StarAssistFlash-frameStep);
            if (frame >= 1200) {
                frame = 0;
                if (Math.random() < 0.5) {
                    window.__mbLS2GreenPhase = "gravity";
                    ls2UniqueAttacks = []; ls2UniqueCracks = []; ls2UniqueDecoys = [];
                    ls2ShellBreak = null; ls2BossDash = null;
                    ls2GreenBlockStreak = 0;
                    if (typeof window.MBWaystarResetGreenBlocks === "function") window.MBWaystarResetGreenBlocks();
                    ls2GreenCurrentPattern = 0; ls2GreenBurstCount = 0; ls2GreenBurstTimer = 0;
                    ls2GreenStrikeTimer = 24;
                    if (typeof livingStoneAttacks !== "undefined") livingStoneAttacks.length = 0;
                    if (typeof livingStoneBullets !== "undefined") livingStoneBullets.length = 0;
                    if (typeof livingStoneParticles !== "undefined") livingStoneParticles.length = 0;
                    window.__mbLS2GravityFromX = typeof livingStonePlayer !== "undefined" ? livingStonePlayer.x : 200;
                    window.__mbLS2GravityFromY = typeof livingStonePlayer !== "undefined" ? livingStonePlayer.y : 400;
                    window.__mbLS2GreenEventCount = (Number(window.__mbLS2GreenEventCount) || 0) + 1;
                    if (typeof spawnLivingStoneText === "function") spawnLivingStoneText(200, 255, "ГРАВИТАЦИЯ! ТЕБЯ ПРИЖИМАЕТ К ЗЕМЛЕ", "#8dffb1", 100);
                    if (typeof livingStoneScreenFlash !== "undefined") { livingStoneScreenFlash = 12; livingStoneScreenFlashColor = "#76ff9a"; }
                    if (typeof playArenaSound === "function") playArenaSound(62, "sawtooth", 0.55, 0.15);
                }
            }
        } else if (phase === "gravity") {
            frame += frameStep;
            if (frame >= 95) {
                frame = 0; window.__mbLS2GreenPhase = "green";
                ls2UniqueAttacks = [];
                // Показываем три новых зелёных паттерна уже в первой зелёной фазе.
                // Затем индекс продолжает цикл, возвращая остальные старые атаки.
                if (!ls2GreenIntroPatternsBootstrapped) {
                    ls2GreenWaveIndex = 7;
                    ls2GreenIntroPatternsBootstrapped = true;
                }
                ls2GreenStrikeTimer = 20; ls2GreenStrikeIndex = 0; ls2GreenBlockStreak = 0;
                ls2GreenCurrentPattern = 0; ls2GreenBurstCount = 0; ls2GreenBurstTimer = 0;
                if (typeof livingStoneAttacks !== "undefined") livingStoneAttacks.length = 0;
                if (typeof livingStoneBullets !== "undefined") livingStoneBullets.length = 0;
                if (typeof livingStoneParticles !== "undefined") livingStoneParticles.length = 0;
                if (typeof livingStonePlayer !== "undefined") { livingStonePlayer.x = 200; livingStonePlayer.y = 398; }
                if (typeof spawnLivingStoneText === "function") spawnLivingStoneText(200, 350, "ЗЕЛЁНАЯ ДУША! ЗАЩИЩАЙСЯ ЩИТОМ", "#63ff91", 125);
                if (typeof playArenaSound === "function") playArenaSound(430, "triangle", 0.2, 0.08);
            }
        } else if (phase === "green") {
            frame += frameStep;
            if (frame >= 480) {
                frame = 0; window.__mbLS2GreenPhase = "normal";
                ls2UniqueAttacks = [];
                if (typeof window.MBWaystarResetGreenBlocks === "function") window.MBWaystarResetGreenBlocks();
                ls2GreenBurstCount = 0; ls2GreenBurstTimer = 0;
                if (typeof livingStoneAttacks !== "undefined") livingStoneAttacks.length = 0;
                if (typeof livingStoneBullets !== "undefined") livingStoneBullets.length = 0;
                if (ls2OpenWindowPending) {
                    ls2BossStun = Math.max(ls2BossStun, 95);
                    ls2OpenWindowPending = false;
                    ls2CombatText("ТЫ СЛОМАЛ ЕГО ЗАЩИТУ! БЕЙ!", "#fff0a8", 95);
                }
                if (typeof spawnLivingStoneText === "function") spawnLivingStoneText(200, 350, "ГРАВИТАЦИЯ ОТПУСТИЛА ТЕБЯ", "#ffb1b1", 80);
                if (typeof playArenaSound === "function") playArenaSound(240, "triangle", 0.16, 0.05);
            }
        }
        window.__mbLS2PhaseFrames = frame;
        ls2SetControlVisibility();
    };
    window.MBLivingStoneSuperSyncPlayerVitals = function(hp, maxHp, baseMaxHp) {
        if (!ls2Active || !ls2NativeMode || !window.livingStoneSuperActive) return false;
        var safeMax = Math.max(0, Number(maxHp) || 0);
        var safeHp = Math.max(0, Number(hp) || 0);
        // Keep the most restrictive maximum; stale sync data cannot restore a cut.
        ls2PlayerMaxHp = Math.min(Math.max(0, Number(ls2PlayerMaxHp) || safeMax), safeMax);
        ls2PlayerHp = safeHp;
        if (typeof livingStonePlayerMaxHp !== "undefined") livingStonePlayerMaxHp = safeMax;
        if (typeof livingStonePlayerHp !== "undefined") livingStonePlayerHp = ls2PlayerHp;
        // The Prime fight's original max HP is immutable after encounter start.
        var hpEl = document.getElementById("arenaHP");
        if (hpEl) hpEl.textContent = Math.ceil(ls2PlayerHp);
        return true;
    };
    window.MBLivingStoneSuperHealPlayer = function(amount) {
        if (!ls2Active || !ls2NativeMode || !window.livingStoneSuperActive) return null;

        // Native arena damage updates livingStonePlayerHp. Read it before healing
        // so the Prime's private value cannot remain stale at 100%.
        var sharedMaxHp = typeof livingStonePlayerMaxHp !== "undefined"
            ? Number(livingStonePlayerMaxHp) : NaN;
        if (Number.isFinite(sharedMaxHp) && sharedMaxHp > 0) {
            ls2PlayerMaxHp = Math.min(ls2PlayerMaxHp, sharedMaxHp);
        }
        var sharedHp = typeof livingStonePlayerHp !== "undefined"
            ? Number(livingStonePlayerHp) : NaN;
        if (Number.isFinite(sharedHp)) {
            ls2PlayerHp = Math.max(0, sharedHp);
        } else {
            ls2PlayerHp = Math.max(0, Number(ls2PlayerHp) || 0);
        }

        // The requested heal only adds to current HP; reduced max HP is only the upper limit.
        var requested = Math.max(0, Math.ceil(Number(amount) || 0));
        if (!requested || ls2PlayerHp >= ls2PlayerMaxHp) return 0;
        var before = ls2PlayerHp;
        ls2PlayerHp = Math.min(ls2PlayerMaxHp, ls2PlayerHp + requested);
        var healed = Math.max(0, Math.ceil(ls2PlayerHp - before));
        if (typeof livingStonePlayerHp !== "undefined") livingStonePlayerHp = ls2PlayerHp;
        var hpEl = document.getElementById("arenaHP");
        if (hpEl) hpEl.textContent = Math.ceil(ls2PlayerHp);
        if (healed > 0) {
            ls2SetMessage("ВОССТАНОВЛЕНО +" + healed + " HP", 60);
            if (typeof livingStonePlayer !== "undefined")
                ls2SpawnSparks(livingStonePlayer.x, livingStonePlayer.y, "#75ffc0", ls2ReduceEffects ? 6 : 14);
            ls2PlayTone(620, "sine", 0.13, 0.06);
        }
        return healed;
    };
    window.getLivingStoneSuperDodgeStamina = function() {
        return { current: ls2DodgeStamina, max: ls2DodgeStaminaMax,
            regenDelay: ls2DodgeStaminaRegenDelay, cooldown: ls2DodgeCooldown };
    };
    window.MBDrawLivingStoneSuperDodgeStamina = function(c) {
        if (!ls2Live() || !ls2NativeMode || !window.livingStoneSuperActive || !c || !livingStoneBoss) return;
        var b = livingStoneBoss, ratio = ls2DodgeStaminaMax > 0 ? ls2DodgeStamina / ls2DodgeStaminaMax : 0;
        var width = 76, height = 6, x = Number(b.x) - width / 2;
        var y = Number(b.y) + (Number(b.size) || 44) + 13;
        c.save();
        c.globalAlpha = 0.92;
        c.fillStyle = "rgba(8,12,16,.82)"; c.fillRect(x - 3, y - 11, width + 6, 22);
        c.fillStyle = "#e9d8bd"; c.font = "bold 8px Arial,sans-serif"; c.textAlign = "center";
        c.fillText("СТАМИНА " + Math.ceil(ls2DodgeStamina) + "/" + ls2DodgeStaminaMax, Number(b.x), y - 3);
        c.fillStyle = "rgba(255,255,255,.16)"; c.fillRect(x, y, width, height);
        c.fillStyle = ratio > 0.45 ? "#83d6aa" : (ratio > 0.18 ? "#e5bd70" : "#c56b62");
        c.fillRect(x, y, width * ls2Clamp(ratio, 0, 1), height);
        c.strokeStyle = "rgba(235,226,207,.8)"; c.lineWidth = 0.8; c.strokeRect(x, y, width, height);
        c.restore();
    };
    window.MBGetLivingStoneSuperPhase = function() {
        return { phase: window.__mbLS2GreenPhase || "normal", frames: Number(window.__mbLS2PhaseFrames)||0,
            shieldDir: Number(window.__mbLS2ShieldDir)||0 };
    };
    window.MBPlayLivingStoneSuperShieldSound = function() {
        if (typeof playArenaSound === "function") playArenaSound(520, "triangle", 0.04, 0.035);
    };
    window.MBDrawLivingStoneSuperPhaseHud = function(c) {
        if (!window.livingStoneSuperActive || !c) return;
        var phase = window.__mbLS2GreenPhase || "normal";
        if (phase === "escape") return;
        var frames = Number(window.__mbLS2PhaseFrames) || 0;
        var label = "ЖИВОЙ КАМЕНЬ ПРАЙМ";
        var color = "#ffd5c9";
        if (phase === "normal") {
            label = "ГРАВИТАЦИЯ: шанс 50% через " + Math.ceil(Math.max(0,1200-frames)/60) + " сек.";
        } else if (phase === "gravity") {
            label = "ГРАВИТАЦИЯ СЖИМАЕТ ТЕБЯ...";
            color = "#a5ffc0";
        } else {
            var dirs = ["↑ ВВЕРХ","→ ВПРАВО","↓ ВНИЗ","← ВЛЕВО"];
            label = "ЗЕЛЁНАЯ ДУША · ЩИТ " + dirs[((Number(window.__mbLS2ShieldDir)||0)%4+4)%4] +
                " · БЛОКИ " + ls2GreenBlockStreak + "/3 · " + Math.ceil(Math.max(0,480-frames)/60) + "с";
            color = "#86ffac";
        }
        c.save();
        c.fillStyle = "rgba(0,0,0,.72)";
        c.fillRect(66,35,268,22);
        c.strokeStyle = phase === "green" ? "rgba(111,255,155,.8)" : "rgba(255,120,95,.55)";
        c.lineWidth = 1.2; c.strokeRect(66,35,268,22);
        c.fillStyle = color; c.font = "bold 10px Arial,sans-serif"; c.textAlign = "center";
        c.fillText(label,200,49);
        if (phase === "gravity") {
            c.fillStyle = "rgba(70,255,130,.18)"; c.fillRect(70,59,260,3);
            c.fillStyle = "#62ff91"; c.fillRect(70,59,260*Math.min(1,frames/95),3);
        } else if (phase === "green") {
            var greenGuides = [
                "ВЕЕР: ЩИТ ←",
                "КОПЬЯ: ЧЕРЕДУЙ ← →",
                "ДОЖДЬ: ЩИТ ↑",
                "ЗАЛП: СЛЕДИ ЗА СТОРОНАМИ",
                "СПИРАЛЬ: ОТРАЖАЙ ПО ОДНОМУ ← →",
                "ПОДЗЕМНЫЕ ШИПЫ: ЩИТ ↓",
                "КОМПАС: ПРАВО → ВЕРХ → ЛЕВО → НИЗ",
                "РИКОШЕТ: СЛЕДИ ЗА ОТСКОКОМ",
                "ЭХО-ПРИЦЕЛ: ЩИТ ↑",
                "КРЕСТОВОЙ ЗАЛП: ПОВОРАЧИВАЙ ЩИТ",
                "ВЕРТИКАЛЬНЫЙ РИКОШЕТ: СЛЕДИ ЗА ВЫСОТОЙ",
                "РАЗДЕЛЯЮЩИЙСЯ ВЕЕР: ЩИТ ↔"
            ];
            c.fillStyle = "#fff0b1"; c.font = "bold 10px Arial,sans-serif"; c.textAlign = "center";
            c.fillText(greenGuides[((ls2GreenCurrentPattern%12)+12)%12], 200, 70);
        }
        c.restore();
    };
    function ls2DrawChaseStar(c,x,y,r) {
        c.save(); c.translate(x,y); c.rotate(Math.sin(ls2ChaseFrames*0.035)*0.08);
        c.shadowColor="#9deaff"; c.shadowBlur=ls2ReduceEffects?0:16;
        var g=c.createLinearGradient(-r,-r,r,r); g.addColorStop(0,"#fff"); g.addColorStop(.5,"#aeeeff"); g.addColorStop(1,"#4b9dff");
        c.fillStyle=g; c.strokeStyle="#e7fcff"; c.lineWidth=2; c.beginPath();
        for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,rr=i%2===0?r:r*.46,px=Math.cos(a)*rr,py=Math.sin(a)*rr;if(i===0)c.moveTo(px,py);else c.lineTo(px,py);}
        c.closePath(); c.fill(); c.stroke(); c.shadowBlur=0; c.fillStyle="#143b5d";
        c.beginPath(); c.arc(-r*.2,-r*.05,Math.max(1.5,r*.075),0,Math.PI*2); c.fill();
        c.beginPath(); c.arc(r*.2,-r*.05,Math.max(1.5,r*.075),0,Math.PI*2); c.fill();
        c.strokeStyle="#143b5d"; c.lineWidth=Math.max(1.3,r*.065); c.beginPath(); c.arc(0,r*.04,r*.2,.22,Math.PI-.22); c.stroke(); c.restore();
    }
    window.MBDrawLivingStoneSuperRunnerBoss = function(c,x,y,scale) {
        if (!c || !window.livingStoneSuperActive) return;
        scale = Number(scale) || 1;
        if (typeof drawLivingStoneBoss === "function" &&
            typeof livingStoneBoss !== "undefined" && livingStoneBoss) {
            var oldX = livingStoneBoss.x, oldY = livingStoneBoss.y, oldSize = livingStoneBoss.size;
            livingStoneBoss.x = x;
            livingStoneBoss.y = y;
            livingStoneBoss.size = 43 * Math.max(0.65, scale);
            c.save();
            try { drawLivingStoneBoss(); }
            finally {
                c.restore();
                livingStoneBoss.x = oldX;
                livingStoneBoss.y = oldY;
                livingStoneBoss.size = oldSize;
            }
            return;
        }
        c.save(); c.translate(x,y); c.scale(scale,scale);
        c.shadowColor = "#120605"; c.shadowBlur = ls2ReduceEffects ? 0 : 18;
        c.fillStyle = "#51483f"; c.strokeStyle = "#c2ad95"; c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(-43,15); c.lineTo(-49,-13); c.lineTo(-29,-37); c.lineTo(-8,-30);
        c.lineTo(8,-44); c.lineTo(32,-29); c.lineTo(47,-7); c.lineTo(38,24);
        c.lineTo(12,37); c.lineTo(-16,33); c.closePath(); c.fill(); c.stroke();
        c.shadowBlur = 0;
        c.strokeStyle = "#ff4938"; c.lineWidth = 3;
        c.beginPath(); c.moveTo(-27,-17); c.lineTo(-10,-2); c.lineTo(-18,15);
        c.moveTo(18,-18); c.lineTo(8,-2); c.lineTo(22,14); c.stroke();
        c.fillStyle = "#ff2d24"; c.shadowColor = "#ff2d24"; c.shadowBlur = ls2ReduceEffects ? 0 : 12;
        c.beginPath(); c.ellipse(-16,-5,5,3,0,0,Math.PI*2); c.fill();
        c.beginPath(); c.ellipse(17,-5,5,3,0,0,Math.PI*2); c.fill();
        c.restore();
    };
    function ls2DrawChaseHeart(c,x,y,sc) {
        c.save(); c.translate(x,y); c.scale(sc,sc); c.shadowColor="#ff3d36"; c.shadowBlur=ls2ReduceEffects?0:10;
        c.fillStyle="#ed292d"; c.strokeStyle="#ffe6e6"; c.lineWidth=1.4; c.beginPath();
        c.moveTo(0,11); c.bezierCurveTo(-4,7,-13,1,-12,-6); c.bezierCurveTo(-11,-14,-3,-14,0,-7);
        c.bezierCurveTo(4,-14,12,-13,12,-6); c.bezierCurveTo(13,1,4,8,0,11); c.closePath(); c.fill(); c.stroke(); c.restore();
    }
    window.MBDrawLivingStoneSuperChase=function(c) {
        if(!window.livingStoneSuperActive || !c) return;
        var currentPhase=window.__mbLS2GreenPhase||"normal";
        if(currentPhase==="escape") { ls2DrawEscapeScene(c); return; }
        if(currentPhase!=="chase" || window.__mbLS2RunnerActive) return;
        var progress=ls2Clamp(ls2ChaseFrames/Math.max(1,ls2ChaseDuration),0,1), now=performance.now();
        c.save(); c.fillStyle="#050914"; c.fillRect(0,0,400,500);
        var sky=c.createLinearGradient(0,0,0,250); sky.addColorStop(0,"#030710"); sky.addColorStop(1,ls2ChaseStarAid?"#18324f":"#321610"); c.fillStyle=sky;c.fillRect(0,0,400,250);
        for(var si=0;si<(ls2ReduceEffects?8:18);si++){var sx=(si*71+Math.sin(now/420+si)*14)%400,sy=(si*43+now*.055*(1+si%3))%260;c.globalAlpha=.25+(si%4)*.14;c.strokeStyle=ls2ChaseStarAid?"#b9e9ff":"#ffb7a1";c.beginPath();c.moveTo(sx,sy);c.lineTo(sx,sy+12+(si%3)*5);c.stroke();}
        c.globalAlpha=1;c.fillStyle="#111722";c.beginPath();c.moveTo(146,92);c.lineTo(254,92);c.lineTo(430,500);c.lineTo(-30,500);c.closePath();c.fill();
        c.strokeStyle=ls2ChaseStarAid?"rgba(144,220,255,.6)":"rgba(255,123,91,.55)";c.lineWidth=3;c.beginPath();c.moveTo(146,92);c.lineTo(-30,500);c.moveTo(254,92);c.lineTo(430,500);c.stroke();
        c.setLineDash([18,15]);c.strokeStyle="rgba(225,235,255,.42)";c.lineWidth=2;c.beginPath();c.moveTo(186,92);c.lineTo(120,500);c.moveTo(214,92);c.lineTo(280,500);c.stroke();c.setLineDash([]);
        var rs=1-progress*.23;
        window.MBDrawLivingStoneSuperRunnerBoss(c,200,128-progress*11,rs);
        for(var oi=0;oi<ls2ChaseObstacles.length;oi++){var o=ls2ChaseObstacles[oi],x=LS2_CHASE_LANES[o.lane],y=o.y;
            if(o.warning>0){c.globalAlpha=.4+Math.abs(Math.sin(now/65))*.45;c.strokeStyle=o.kind==="rubble"?"#ffe79c":"#ffb5a0";c.lineWidth=2.5;c.setLineDash([6,6]);c.beginPath();c.moveTo(x,150);c.lineTo(x,438);c.stroke();c.setLineDash([]);c.fillStyle="#fff0b0";c.font="bold 10px Arial,sans-serif";c.textAlign="center";c.fillText(o.kind==="rubble"?"ПРЫГАЙ ИЛИ УХОДИ":"ПРИГНИСЬ ИЛИ УХОДИ",x,Math.max(185,y-20));c.globalAlpha=1;}
            else if(o.kind==="rubble"){var sz=15+Math.max(0,y-160)*.035;c.save();c.translate(x,y);c.rotate(o.spin);c.fillStyle="#665b50";c.strokeStyle="#c1b5a7";c.lineWidth=2;c.beginPath();c.moveTo(-sz,-sz*.35);c.lineTo(-sz*.4,-sz);c.lineTo(sz*.5,-sz*.75);c.lineTo(sz,sz*.1);c.lineTo(sz*.35,sz);c.lineTo(-sz*.7,sz*.7);c.closePath();c.fill();c.stroke();c.restore();}
            else {var wide=32+Math.max(0,y-160)*.045;c.fillStyle="#6d3b32";c.strokeStyle="#ff9e7e";c.lineWidth=2;c.fillRect(x-wide,y-8,wide*2,16);c.strokeRect(x-wide,y-8,wide*2,16);}}
        var lx=LS2_CHASE_LANES[ls2ChaseLane],jump=ls2ChaseJumpTimer>0?Math.sin((1-ls2ChaseJumpTimer/28)*Math.PI)*25:0,py=414-jump;
        var starArrival=ls2Clamp(ls2ChaseFrames/90,0,1);
        if(ls2ChaseStarAid){ls2DrawChaseStar(c,lx,py+24-(1-starArrival)*128,26);ls2DrawChaseHeart(c,lx,py-9,.72);if(ls2ChaseGuard>0){c.strokeStyle="rgba(184,242,255,.75)";c.lineWidth=2;c.beginPath();c.arc(lx,py+20,39+Math.sin(now/80)*3,0,Math.PI*2);c.stroke();}}
        else ls2DrawChaseHeart(c,lx,py,1.05);
        c.fillStyle="rgba(0,0,0,.8)";c.fillRect(22,16,356,48);c.strokeStyle=ls2ChaseStarAid?"#96e1ff":"#ff9170";c.strokeRect(22,16,356,48);
        c.fillStyle=ls2ChaseStarAid?"#c9f1ff":"#ffd1c3";c.font="900 14px Arial,sans-serif";c.textAlign="center";c.fillText(ls2ChaseStarAid?"ПОГОНЯ С ПУТЕВОДНОЙ ЗВЕЗДОЙ":"ПОГОНЯ ЗА ЖИВЫМ КАМНЕМ",200,35);
        c.fillStyle="#d8e0eb";c.font="bold 10px Arial,sans-serif";c.fillText("Дистанция: "+Math.floor(progress*100)+"%  ·  ЖИЗНИ: "+("♥".repeat(ls2ChaseLives))+("♡".repeat(3-ls2ChaseLives)),200,52);
        c.fillStyle="rgba(255,255,255,.16)";c.fillRect(35,72,330,4);c.fillStyle=ls2ChaseStarAid?"#9deaff":"#ff8c70";c.fillRect(35,72,330*progress,4);
        if(ls2ChaseFrames<260){c.save();c.fillStyle="rgba(4,10,18,.86)";c.fillRect(42,91,316,48);c.strokeStyle=ls2ChaseStarAid?"#9deaff":"#ee8056";c.lineWidth=1.5;c.strokeRect(42,91,316,48);c.fillStyle=ls2ChaseStarAid?"#c9f1ff":"#ffd1c3";c.font="bold 10px Arial,sans-serif";c.textAlign="center";c.fillText(ls2ChaseStarAid?"ПУТЕВОДНАЯ ЗВЕЗДА":"КАМЕНЬ УБЕГАЕТ!",200,105);c.fillStyle="#ffffff";c.font="bold 13px Arial,sans-serif";c.fillText(ls2ChaseStarAid?"Я ПРИШЛА ВЕРНУТЬ ДОЛГ!":"ТЕБЕ ПРИДЁТСЯ БЕЖАТЬ САМОМУ!",200,125);c.restore();}
        if(ls2ChaseStarAid){c.fillStyle="#aeeaff";c.font="bold 10px Arial,sans-serif";c.fillText("ПУТЕВОДНАЯ ЗВЕЗДА ПОМОЖЕТ ВО ВТОРОЙ ФАЗЕ",200,447);}
        c.fillStyle="rgba(0,0,0,.82)";c.fillRect(12,462,376,28);c.fillStyle="#f3f6ff";c.font="bold 10px Arial,sans-serif";c.fillText("A/D ИЛИ ←/→: ПОЛОСА   ·   W/↑: ПРЫЖОК   ·   S/↓: ПРИГНУТЬСЯ",200,479);
        c.restore();
    };
    window.MBDrawLivingStoneSuperStarAid=function(c) {
        if(!window.livingStoneSuperActive || !ls2StarAssistActive || (window.__mbLS2GreenPhase||"normal")==="chase" || !c) return;
        if(!ls2StarAssistFlash && (window.__mbLS2GreenPhase||"normal")!=="normal") return;
        var x=356,y=118+(Math.sin(performance.now()/240)*5);
        if(ls2StarAssistFlash>0){c.save();c.strokeStyle="rgba(158,234,255,.85)";c.lineWidth=3;c.beginPath();c.moveTo(x-12,y+12);c.lineTo(livingStoneBoss.x,livingStoneBoss.y);c.stroke();c.restore();}
        ls2DrawChaseStar(c,x,y,13);
    }
    window.MBUpdateLivingStoneSuperSkinStrip = ls2UpdateSkinStripCinematic;
    window.MBDrawLivingStoneSuperSkinStrip = ls2DrawSkinStripCinematic;
    window.MBDrawLivingStoneSuperArena = function(c) {
        if (!window.livingStoneSuperActive || !c) return;
        var phase = window.__mbLS2GreenPhase || "normal";
        if (phase !== "gravity" && phase !== "green") return;
        var progress = phase === "green" ? 1 : ls2Clamp((Number(window.__mbLS2PhaseFrames)||0) / 95, 0, 1);
        progress = progress * progress * (3 - 2 * progress);
        var outer = {x:28,y:232,w:344,h:246}, inner = LS2_GREEN_ARENA;
        var box = {
            x: outer.x + (inner.x-outer.x)*progress,
            y: outer.y + (inner.y-outer.y)*progress,
            w: outer.w + (inner.w-outer.w)*progress,
            h: outer.h + (inner.h-outer.h)*progress
        };
        c.save();
        c.fillStyle = phase === "green" ? "rgba(0,0,0,.72)" : "rgba(0,0,0,.58)";
        c.fillRect(0,78,400,Math.max(0,box.y-78));
        c.fillRect(0,box.y,Math.max(0,box.x),box.h);
        c.fillRect(box.x+box.w,box.y,Math.max(0,400-box.x-box.w),box.h);
        c.fillRect(0,box.y+box.h,400,Math.max(0,500-box.y-box.h));
        c.fillStyle = "rgba(24,58,35,.16)";
        c.fillRect(box.x+1,box.y+1,Math.max(0,box.w-2),Math.max(0,box.h-2));
        c.strokeStyle = phase === "green" ? "rgba(178,255,196,.98)" : "rgba(114,255,157,.75)";
        c.lineWidth = phase === "green" ? 3 : 2;
        c.shadowColor = "#4dff89"; c.shadowBlur = phase === "green" ? 10 : 5;
        c.strokeRect(box.x+1.5,box.y+1.5,box.w-3,box.h-3);
        c.shadowBlur = 0;
        if (phase === "green") {
            c.strokeStyle = "rgba(105,255,148,.28)"; c.lineWidth = 1;
            c.strokeRect(box.x+7,box.y+7,box.w-14,box.h-14);
        }
        c.restore();
    };
    window.MBDrawLivingStoneSuperBossCore = function(c) {
        if (!ls2Live() || !c || !ls2UniqueDecoys.some(function(d){return d.kind==="shell";})) return;
        var b=livingStoneBoss, pulse=1+Math.sin(performance.now()/75)*.16;
        c.save();
        var glow=c.createRadialGradient(b.x,b.y,2,b.x,b.y,30*pulse);
        glow.addColorStop(0,"rgba(103,255,151,.95)");
        glow.addColorStop(.35,"rgba(62,255,121,.38)");
        glow.addColorStop(1,"rgba(62,255,121,0)");
        c.fillStyle=glow;c.beginPath();c.arc(b.x,b.y,30*pulse,0,Math.PI*2);c.fill();
        c.fillStyle="#b6ffca";c.strokeStyle="#effff2";c.lineWidth=1.5;
        c.shadowColor="#55ff8b";c.shadowBlur=13;
        c.beginPath();c.arc(b.x,b.y,8*pulse,0,Math.PI*2);c.fill();c.stroke();
        c.shadowBlur=0;c.fillStyle="#ffffff";c.beginPath();c.arc(b.x-2,b.y-2,2.4,0,Math.PI*2);c.fill();
        c.restore();
    };
    window.MBDrawLivingStoneSuperShield = function(c) {
        if (!window.livingStoneSuperActive || window.__mbLS2GreenPhase !== "green" || !c ||
            typeof livingStonePlayer === "undefined") return;
        var dirs = [{x:0,y:-1,a:0},{x:1,y:0,a:Math.PI/2},{x:0,y:1,a:Math.PI},{x:-1,y:0,a:-Math.PI/2}];
        var dir = dirs[((Number(window.__mbLS2ShieldDir)||0)%4+4)%4];
        var p = livingStonePlayer;
        var pulse = 1 + Math.sin(performance.now()/95)*0.045;
        c.save();
        c.translate(p.x + dir.x*19, p.y + dir.y*19);
        c.rotate(dir.a);
        c.scale(pulse,pulse);
        var grad = c.createLinearGradient(-13,-10,13,12);
        grad.addColorStop(0,"#f2fff5"); grad.addColorStop(.35,"#69ff9a"); grad.addColorStop(1,"#087b36");
        c.shadowColor = "#3dff82"; c.shadowBlur = 18;
        c.fillStyle = grad; c.strokeStyle = "#d6ffe2"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(0,-17); c.lineTo(12,-10); c.lineTo(11,5); c.lineTo(0,14); c.lineTo(-11,5); c.lineTo(-12,-10); c.closePath();
        c.fill(); c.stroke();
        c.shadowBlur = 0; c.strokeStyle="rgba(255,255,255,.82)"; c.lineWidth=1.3;
        c.beginPath(); c.moveTo(-5,-7); c.lineTo(0,-10); c.lineTo(5,-7); c.stroke();
        c.restore();
    };
    window.MBLivingStoneSuperResetGreenBlocks = function() {
        if ((window.__mbLS2GreenPhase || "normal") !== "green") return;
        ls2GreenBlockStreak = 0;
        if (typeof window.MBWaystarResetGreenBlocks === "function") {
            window.MBWaystarResetGreenBlocks();
        }
    };
    window.MBLivingStoneSuperShieldBlocks = function(a, px, py) {
        if (!window.livingStoneSuperActive || window.__mbLS2GreenPhase !== "green" || !a ||
            a.type === "gravity_well" || a.type === "laser_warning") return false;
        var ax = Number(a.x), ay = Number(a.y);
        if (!Number.isFinite(ax)) ax = px;
        if (!Number.isFinite(ay)) ay = py;
        var sourceX=ax, sourceY=ay, maxReach=36+(Number(a.size)||Number(a.radius)||0);
        if (a.type === "laser" || a.type === "laser_warning") { sourceY = py - 80; maxReach = 38; }
        if (a.type === "spike") {
            if (a.wallSide === "left" || a.wallSide === "right") {
                sourceX = a.wallSide === "left" ? 0 : 400;
                sourceY = Number(a.y)||py;
                maxReach = 44;
            } else {
                sourceY = py + 40;
                sourceX = Number(a.x)||px;
                maxReach = 44;
            }
        }
        var dx=sourceX-px, dy=sourceY-py;
        var distance=Math.sqrt(dx*dx+dy*dy);
        if (a.type === "stone_spike") {
            if (Number(a.delay) > 0 || distance > maxReach) return false;
        } else if (a.type === "ring") {
            if (Math.abs(distance-(Number(a.radius)||0)) > (Number(a.thickness)||18)/2+24) return false;
        } else if (a.type === "laser" || a.type === "laser_warning") {
            if (Math.abs(px-ax) > (Number(a.width)||40)/2+18 || a.type !== "laser") return false;
        } else if (a.type === "spike") {
            if (a.warningTimer > 0 || a.height < 5) return false;
            if (a.wallSide === "left") {
                if (px > (Number(a.height)||0)+12 || Math.abs(py-(Number(a.y)||py))>38) return false;
            } else if (a.wallSide === "right") {
                if (px < 400-(Number(a.height)||0)-12 || Math.abs(py-(Number(a.y)||py))>38) return false;
            } else if (Math.abs(px-ax)>42 || py < 500-(Number(a.height)||0)-12) return false;
        } else {
            if (distance > maxReach) return false;
        }
        var dir;
        if (Math.abs(dx)>Math.abs(dy)) dir=dx>=0?1:3;
        else dir=dy>=0?2:0;
        var blocked = dir === ((Number(window.__mbLS2ShieldDir)||0)%4);
        if (blocked && !a.__mbLS2BlockRegistered) ls2RegisterGreenBlock(a);
        return blocked;
    };

    window.MBLivingStoneSuperWaystarFinalLock = function(frames) {
        if (!ls2Live() || !ls2ChaseTriggered || window.__mbLS2AfterChase !== true ||
            (window.__mbLS2GreenPhase || "normal") !== "normal") return false;
        var duration = ls2Clamp(Number(frames) || 165, 90, 210);
        ls2BossDash = null;
        ls2BossStun = Math.max(ls2BossStun, duration);
        ls2DodgeCooldown = Math.max(ls2DodgeCooldown, duration + 35);
        ls2UniqueAttackTimer = Math.max(ls2UniqueAttackTimer, duration + 35);
        ls2UniqueAttacks = [];
        ls2UniqueCracks = [];
        ls2UniqueDecoys = [];
        ls2ShellBreak = null;
        if (typeof livingStoneAttacks !== "undefined") livingStoneAttacks.length = 0;
        if (typeof livingStoneBullets !== "undefined") livingStoneBullets.length = 0;
        if (typeof livingStoneBoss !== "undefined" && typeof spawnLivingStoneParticles === "function")
            spawnLivingStoneParticles(livingStoneBoss.x, livingStoneBoss.y, 30, "#b8efff", 5);
        ls2CombatText("СОЗВЕЗДИЕ ПУТЕВОДНОЙ ЗВЕЗДЫ ЗАФИКСИРОВАЛО КАМЕНЬ!", "#d8f5ff", 100);
        return true;
    };

    window.MBLivingStoneSuperNativeVictory = function() {
        if (!window.livingStoneSuperActive) return;
        if (window.__mbBossTestMode && window.__mbBossTestMode.kind==="unique" && Number(window.__mbBossTestMode.bossWave)===2000) {
            ls2Stop(false);
            if (typeof window.MBBossTestFinish==="function") window.MBBossTestFinish("win",true);
            return;
        }
        if (typeof window.MBUniqueBossFightFinish === "function") window.MBUniqueBossFightFinish("living_stone_super", "win");
        if (typeof currentEnemy !== "undefined" && currentEnemy) currentEnemy.hp = 0;
        if (typeof defeatedBosses !== "undefined" && Array.isArray(defeatedBosses) && !defeatedBosses.includes(2000)) defeatedBosses.push(2000);

        // Keep the unique-boss result as a win while the normal arena is cleaned up.
        window.__mbLS2FinalVictoryInProgress = typeof window.MBLivingStoneFinaleStart === "function";
        ls2Stop(false);
        var continueVictory = function() {
            window.__mbLS2FinalVictoryInProgress = false;
            ls2StopBackstoryMusic();
            if (typeof victory === "function") victory();
        };
        if (typeof window.MBLivingStoneFinaleStart === "function") {
            try {
                if (window.MBLivingStoneFinaleStart({ onComplete: continueVictory }) === true) return;
            } catch (finaleError) {
                console.error("[LS FINALE] Не удалось запустить концовку:", finaleError);
            }
        }
        continueVictory();
    };
    window.MBLivingStoneSuperNativeDefeat = function(forceDefeat) {
        if (!window.livingStoneSuperActive) return;
        if (window.__mbBossTestMode && window.__mbBossTestMode.kind==="unique" && Number(window.__mbBossTestMode.bossWave)===2000) {
            ls2Stop(false);
            if (typeof window.MBBossTestFinish==="function") window.MBBossTestFinish("loss",true);
            return;
        }
        if (!forceDefeat && !window.__mbPucciCollapseForcedDeath && typeof window.MBTryMarkResurrection === "function") {
            var markRestoredHp = window.MBTryMarkResurrection(
                typeof livingStonePlayerMaxHp !== "undefined" ? livingStonePlayerMaxHp : 180);
            if (markRestoredHp > 0) {
                if (typeof livingStonePlayerHp !== "undefined") livingStonePlayerHp = markRestoredHp;
                if (typeof livingStoneInvulnTimer !== "undefined") livingStoneInvulnTimer = 90;
                var markHpEl = document.getElementById("arenaHP");
                if (markHpEl) markHpEl.textContent = Math.ceil(markRestoredHp);
                if (typeof spawnLivingStoneText === "function") spawnLivingStoneText(
                    typeof livingStonePlayer !== "undefined" && livingStonePlayer ? livingStonePlayer.x : 200,
                    typeof livingStonePlayer !== "undefined" && livingStonePlayer ? livingStonePlayer.y - 28 : 390,
                    "МАРК НЕ ДАЛ ТЕБЕ УПАСТЬ!", "#ffd966", 80);
                return;
            }
        }
        if (typeof window.MBUniqueBossFightFinish === "function") window.MBUniqueBossFightFinish("living_stone_super", "death");
        if (typeof window.MBPreserveGarouChargesForUniqueBossRetry === "function") window.MBPreserveGarouChargesForUniqueBossRetry("stoneSuper");
        ls2Stop(false);
        if (typeof playerHp !== "undefined") playerHp = 0;
        if (typeof window.MBMarkBossDeathForCinematic === "function") window.MBMarkBossDeathForCinematic();
        if (typeof defeat === "function") defeat();
    };

    function ls2Stop(restoreMainScreen) {
        if (!ls2Active && !ls2ChoicePending) return;
        ls2RemoveRagePointer();
        ls2StopRageMusic();
        if (ls2RageFinale && typeof finalCracksLevel !== "undefined") {
            finalCracksLevel = Number(ls2RageFinale.previousCracks) || 0;
        }
        ls2RageFinale = null;
        window.__mbLS2RageFinaleActive = false;
        window.__mbLS2RageDialogueActive = false;
        window.__mbLS2RageDialogueText = "";
        window.__mbLS2RageDialogueSpeaker = "";
        window.__mbLS2RagePhase = "stopped";
        ls2SkinStripCinematic = null;
        window.__mbLS2SkinStripActive = false;
        window.__mbLS2SecretSkinStripped = false;
        window.__mbLS2SkinStripCardName = "";
        window.__mbLS2SkinStripFrame = 0;
        var preserveBackstoryMusic = window.__mbLS2FinalVictoryInProgress === true;
        if (!preserveBackstoryMusic) ls2StopBackstoryMusic();
        ls2StoneShield = null;
        ls2StoneShieldCooldown = 360;
        if (window.__mbLS2RunnerActive && typeof window.MBStopLivingStoneChase === "function") {
            try { window.MBStopLivingStoneChase(); } catch(e) {}
        }
        window.__mbLS2RunnerActive = false;
        window.__mbLS2EscapeControls = false;
        window.__mbLS2EscapeStage = "idle";
        window.__mbLS2EscapePrisonHp = 0;
        ls2EscapeStage = "idle";
        ls2RemovePuzzlePolarityButton();
        ls2GravityPuzzle = null;
        ls2PuzzleKeys = Object.create(null);
        ls2StopChaseMusic();
        ls2StopBossMusic();
        if (window.__mbExclusiveBossMusicOwner === "living_stone_super" ||
            window.__mbExclusiveBossMusicOwner === "living_stone_super_chase") {
            window.__mbExclusiveBossMusicOwner = null;
        }
        if (typeof window.MBStopLivingStoneChaseMusic === "function") {
            try { window.MBStopLivingStoneChaseMusic(); } catch(e) {}
        }
        if (typeof window.MBStopWaystarCompanion === "function") {
            try { window.MBStopWaystarCompanion(); } catch(e) {}
        }
        window.__mbLS2AfterChase = false;
        if (typeof window.MBUniqueBossFightFinish === "function" && window.__mbLS2FinalVictoryInProgress !== true) {
            window.MBUniqueBossFightFinish("living_stone_super", "abandoned");
        }
        if (ls2NativeMode) {
            ls2NativeMode = false;
            ls2Active = false; ls2ChoicePending = false;
            window.livingStoneSuperActive = false;
            if (window._uniqueSuperBossId === "stoneSuper") window._uniqueSuperBossId = null;
            window.__mbLS2GreenPhase = "normal";
            window.__mbLS2PhaseFrames = 0;
            window.__mbLS2ShieldDir = 0;
            ls2StopRenderLoop();
            if (ls2Canvas && ls2PointerHandler) ls2Canvas.removeEventListener("pointerdown", ls2PointerHandler);
            ls2PointerHandler = null;
            if (ls2KeyHandler) window.removeEventListener("keydown", ls2KeyHandler, true);
            if (ls2KeyUpHandler) window.removeEventListener("keyup", ls2KeyUpHandler, true);
            ls2KeyHandler = null; ls2KeyUpHandler = null; ls2HeldKeys = {};
            ls2RemoveControls();
            var didNativeStop = false;
            if (typeof livingStoneActive !== "undefined" && livingStoneActive && typeof stopLivingStoneFight === "function") {
                try { stopLivingStoneFight(); didNativeStop = true; } catch (e) { livingStoneActive = false; }
            }
            var nativeOverlay = document.getElementById("arenaOverlay");
            if (nativeOverlay) { nativeOverlay.classList.remove("living-stone-super-arena"); nativeOverlay.style.display = "none"; }
            if (!didNativeStop && typeof window.MBEndBossGraphicsModeForFight === "function") {
                try { window.MBEndBossGraphicsModeForFight(); } catch(e) {}
            }
            ls2Canvas = null; ls2Ctx = null; ls2Bullets = []; ls2Sparks = [];
            if (restoreMainScreen && Number(typeof wave!=="undefined"?wave:0)===2000 &&
                typeof currentEnemy!=="undefined" && currentEnemy && currentEnemy.hp>0 &&
                typeof generateEnemy==="function") generateEnemy();
            return;
        }
        ls2Active=false; ls2ChoicePending=false; window.livingStoneSuperActive=false;
        if (window._uniqueSuperBossId === "stoneSuper") window._uniqueSuperBossId = null;
        ls2StopRenderLoop();
        if (ls2Canvas && ls2PointerHandler) ls2Canvas.removeEventListener("pointerdown",ls2PointerHandler);
        ls2PointerHandler=null;
        if (ls2KeyHandler) window.removeEventListener("keydown",ls2KeyHandler,true);
        if (ls2KeyUpHandler) window.removeEventListener("keyup",ls2KeyUpHandler,true);
        ls2KeyHandler=null; ls2KeyUpHandler=null; ls2HeldKeys={}; ls2RemoveControls();
        var overlay=document.getElementById("arenaOverlay");
        if (overlay) { overlay.classList.remove("living-stone-super-arena"); overlay.style.display="none"; }
        if (typeof arenaActive!=="undefined") arenaActive=ls2PreviousArenaActive;
        if (typeof window.MBEndBossGraphicsModeForFight==="function") {
            try { window.MBEndBossGraphicsModeForFight(); } catch(e) {}
        }
        ls2Canvas=null; ls2Ctx=null; ls2Bullets=[]; ls2Sparks=[];
        if (restoreMainScreen && typeof startBattleMusic === "function") {
            try { startBattleMusic(); } catch (e) {}
        }
        if (restoreMainScreen && Number(typeof wave!=="undefined"?wave:0)===2000 &&
            typeof currentEnemy!=="undefined" && currentEnemy && currentEnemy.hp>0 &&
            typeof generateEnemy==="function") generateEnemy();
    }

    function startLivingStoneSuperFight(graphicsModeChoice) {
        if (ls2Active || ls2ChoicePending) return;
        ls2NativeMode = false;
        window.__mbLS2GreenPhase = "normal";
        window.__mbLS2PhaseFrames = 0;
        window.__mbLS2LastPhaseTime = 0;
        window.__mbLS2ShieldDir = 0;
        if (Number(typeof wave!=="undefined"?wave:0)!==2000) return;
        if (typeof currentEnemy==="undefined" || !currentEnemy || currentEnemy.hp<=0) return;
        if (typeof defeatedBosses!=="undefined" && Array.isArray(defeatedBosses) && defeatedBosses.includes(2000)) {
            if (typeof showFloatingText==="function") showFloatingText("⏭️ Живой Камень Прайм уже побеждён!","#ffb34d");
            return;
        }
        if (graphicsModeChoice!=="full" && graphicsModeChoice!=="light" &&
            typeof window.MBChooseBossGraphicsMode==="function") {
            ls2ChoicePending=true;
            window.MBChooseBossGraphicsMode("Живой Камень Прайм",function(mode) {
                ls2ChoicePending=false; startLivingStoneSuperFight(mode);
            });
            return;
        }
        ls2ChoicePending=false;
        if ((graphicsModeChoice==="full" || graphicsModeChoice==="light") &&
            typeof window.MBSetBossGraphicsModeForFight==="function") {
            window.MBSetBossGraphicsModeForFight(graphicsModeChoice);
        }
        ls2StopChaseMusic();
        // The spared Star is summoned by the chase runner only.
        window.__mbLS2RunnerActive = false;
        window.__mbLS2WaystarJoinedPrime = false;
        window.__mbLS2WaystarSurvivedPrime = false;
        window.__mbLS2RageWaystarReason = "not-started";
        ls2RemoveRagePointer();
        ls2StopRageMusic();
        ls2RageFinale = null;
        window.__mbLS2RageFinaleActive = false;
        window.__mbLS2RageDialogueActive = false;
        ls2ChaseTriggered=false; ls2ChaseFrames=0; ls2ChaseDuration=6960; ls2ChaseLane=1;
        ls2EscapeTriggered=false; ls2EscapeFrame=0; ls2EscapeBurstDone=false;
        window.__mbLS2EscapeHeartPos=null;
        window.__mbLS2AfterChase=false;
        ls2SkinStripCinematic = null;
        window.__mbLS2SkinStripActive = false;
        window.__mbLS2SecretSkinStripped = false;
        window.__mbLS2SkinStripCardName = "";
        window.__mbLS2SkinStripFrame = 0;
        ls2ChaseObstacles=[]; ls2ChaseSpawnTimer=28; ls2ChaseStarAid=false;
        ls2ChaseGuard=0; ls2ChaseGuardTimer=0; ls2ChaseJumpTimer=0; ls2ChaseSlideTimer=0;
        ls2StarAssistActive=false; ls2StarAssistCooldown=480; ls2StarAssistFlash=0;
        window.__mbLS2ChaseLane=1; window.__mbLS2ChaseStarAid=false;
        window.__mbLS2ChaseJumpTimer=0; window.__mbLS2ChaseSlideTimer=0;
        ls2PreviousArenaActive=typeof arenaActive!=="undefined"?arenaActive:false;
        ls2ReduceEffects=!!(window.MBShouldReduceBossEffects && window.MBShouldReduceBossEffects());
        ls2Active=true; window.livingStoneSuperActive=true;
        var enemyMaxBeforePhaseNerf = Number(currentEnemy.maxHp) || 1250000;
        var originalPhaseOneMaxHp = Math.max(250000, Math.floor(enemyMaxBeforePhaseNerf * 0.225));
        ls2Phase2MaxHp = Math.max(1, Math.floor(originalPhaseOneMaxHp * 0.72)); // second-phase reserve is unchanged
        var originalPrimePhaseOneHp = Math.max(200000, Math.floor(enemyMaxBeforePhaseNerf * 0.18));
        // Первая фаза получает ровно в 1.5 раза меньше HP; резерв второй фазы не меняется.
        ls2BossMaxHp = Math.max(1, Math.floor(originalPrimePhaseOneHp / 1.5));
        ls2BossHp=ls2BossMaxHp; ls2PlayerMaxHp=180; ls2PlayerHp=ls2PlayerMaxHp;
        ls2PlayerBaseMaxHp = ls2PlayerMaxHp;
        ls2MaxHpCutHits = 0;
        if (typeof window.MBResetLivingStoneSuperMaxHpCut === "function") window.MBResetLivingStoneSuperMaxHpCut();
        if (typeof livingStonePlayerHp !== "undefined") livingStonePlayerHp = ls2PlayerHp;
        if (typeof livingStonePlayerMaxHp !== "undefined") livingStonePlayerMaxHp = ls2PlayerMaxHp;
        if (typeof livingStonePlayerBaseMaxHp !== "undefined") livingStonePlayerBaseMaxHp = ls2PlayerMaxHp;
        currentEnemy.maxHp=ls2BossMaxHp; currentEnemy.hp=ls2BossHp;
        ls2Invulnerable=0; ls2HitFlash=0; ls2ShieldFlash=0; ls2ShieldDir=0;
        ls2Bullets=[]; ls2Sparks=[]; ls2Elapsed=0; ls2AttackTimer=54;
        ls2WarningTimer=0; ls2NextAttackDir=0; ls2AttackCount=0;
        ls2Phase="intro"; ls2PhaseTimer=0; ls2NormalDuration=1200; ls2GreenCount=0;
        ls2GravityDuration=150; ls2GravityStartX=LS2_CENTER_X; ls2GravityStartY=LS2_CENTER_Y;
        ls2PlayerAttackCooldown=0; ls2BossStrikeFlash=0; ls2HeldKeys={};
        LS2_HEART_X=LS2_CENTER_X; LS2_HEART_Y=446;
        ls2FloatingText="ТЫ СНОВА ВЕРНУЛСЯ..."; ls2FloatingTimer=100; ls2LastTime=0;
        if (typeof hpDecayInterval !== "undefined" && hpDecayInterval) {
            clearInterval(hpDecayInterval); hpDecayInterval = null;
        }
        if (typeof fireInterval !== "undefined" && fireInterval) {
            clearInterval(fireInterval); fireInterval = null;
        }
        if (typeof initArena==="function") { try { initArena(); } catch(e) {} }
        if (typeof canvas==="undefined" || !canvas) {
            ls2Active=false; window.livingStoneSuperActive=false;
            if (typeof window.MBEndBossGraphicsModeForFight==="function") window.MBEndBossGraphicsModeForFight();
            return;
        }
        ls2Canvas=canvas; ls2Ctx=ls2Canvas.getContext("2d");
        if (!ls2Ctx) {
            ls2Active=false; window.livingStoneSuperActive=false;
            if (typeof window.MBEndBossGraphicsModeForFight==="function") window.MBEndBossGraphicsModeForFight();
            return;
        }
        ls2Canvas.width=400; ls2Canvas.height=500;
        if (typeof arenaActive!=="undefined") arenaActive=false;
        ls2HideMainButtons();
        var overlay=document.getElementById("arenaOverlay");
        if (overlay) {
            overlay.classList.remove("anti-spiral-arena");
            overlay.classList.add("living-stone-super-arena");
            overlay.style.display="flex";
        }
        var nameEl=document.getElementById("arenaBossName");
        if (nameEl) nameEl.textContent="🪨 ЖИВОЙ КАМЕНЬ ПРАЙМ";
        var hpEl=document.getElementById("arenaHP"); if (hpEl) hpEl.textContent=ls2PlayerHp;
        var timerEl=document.getElementById("arenaTimer"); if (timerEl) timerEl.textContent="∞";
        ls2CreateControls();
        ls2KeyHandler=ls2OnKeyDown; window.addEventListener("keydown",ls2KeyHandler,true);
        ls2KeyUpHandler=ls2OnKeyUp; window.addEventListener("keyup",ls2KeyUpHandler,true);
        ls2SetControlVisibility();
        ls2PointerHandler=function(ev) {
            if (!ls2Active) return;
            ev.preventDefault(); ev.stopPropagation(); ls2ChooseFromPointer(ev);
        };
        ls2Canvas.addEventListener("pointerdown",ls2PointerHandler,{passive:false});
        if(typeof initSuperState==="function"){try{initSuperState();}catch(e){}}
        if(typeof updateSuperButton==="function"){try{updateSuperButton();}catch(e){}}
        if(typeof window!=="undefined" && window.__mbBossTestMode && window.__mbBossTestAbilityMode==="ultimate") {
            var testSuperButton=document.getElementById("superBtn"); if(testSuperButton)testSuperButton.style.display="block";
        }
        ls2StartBossMusic();
        ls2UsesHybridFPS = typeof window.MBStartHybridLoop === "function";
        if (ls2UsesHybridFPS) ls2Frame = window.MBStartHybridLoop(ls2Render);
        else ls2Render(performance.now());
    }

    // Exported now so the next stage's player-bullet system can damage this boss.
    function ls2DamageBoss(amount) {
        if (!ls2Active || !(Number(amount)>0)) return false;
        if (window.__mbJohnnyTuskExactBossDamage !== true) {
            if (typeof window.MBKarsApplyDamageBonus === "function") amount = window.MBKarsApplyDamageBonus(amount);
            if (typeof window.MBGurrenBoostOutgoingDamage === "function") amount = window.MBGurrenBoostOutgoingDamage(amount);
        }
        if (ls2NativeMode) {
            if ((window.__mbLS2GreenPhase || "normal") === "escape") return true;
            if (ls2RageFinale && ls2RageFinale.active) return true;
            amount = Number(amount);
            if (window.__mbJohnnyTuskExactBossDamage !== true &&
                typeof window!=="undefined" && window.__mbBossTestMode && typeof window.MBBossTestModifyOutgoingDamage==="function") {
                amount = window.MBBossTestModifyOutgoingDamage(amount, 1);
            }
            if (!(amount > 0)) return true;
            var nativeHpBefore = typeof livingStoneBossHp !== "undefined"
                ? Math.max(0, Number(livingStoneBossHp) || 0)
                : Math.max(0, Number(ls2BossHp) || 0);
            if (typeof livingStoneBossHp !== "undefined") livingStoneBossHp = Math.max(0, livingStoneBossHp - amount);
            ls2BossHp = typeof livingStoneBossHp !== "undefined" ? livingStoneBossHp : Math.max(0, ls2BossHp - amount);
            var nativeAppliedDamage = Math.max(0, nativeHpBefore - Math.max(0, Number(ls2BossHp) || 0));
            if (nativeAppliedDamage > 0 && typeof window.MBTakabaRegisterUniqueBossHit === "function") {
                window.MBTakabaRegisterUniqueBossHit(nativeAppliedDamage, "stoneSuper");
            }
            if (typeof livingStoneBossFlash !== "undefined") livingStoneBossFlash = 7;
            if (typeof currentEnemy !== "undefined" && currentEnemy) currentEnemy.hp = ls2BossHp;
            if (window.__mbLS2AfterChase === true && !ls2RageFinale &&
                ls2BossHp <= ls2BossMaxHp * 0.05) {
                ls2BossHp = Math.max(1, Math.round(ls2BossMaxHp * 0.05));
                if (typeof livingStoneBossHp !== "undefined") livingStoneBossHp = ls2BossHp;
                if (typeof livingStoneBossMaxHp !== "undefined") livingStoneBossMaxHp = ls2BossMaxHp;
                if (typeof currentEnemy !== "undefined" && currentEnemy) {
                    currentEnemy.maxHp = ls2BossMaxHp;
                    currentEnemy.hp = ls2BossHp;
                }
                ls2BeginRageFinale();
                return true;
            }
            if (!ls2ChaseTriggered && !ls2EscapeTriggered && ls2BossHp <= ls2BossMaxHp * 0.05) {
                ls2BossHp=Math.max(1,Math.round(ls2BossMaxHp*0.05));
                if (typeof livingStoneBossHp!=="undefined") livingStoneBossHp=ls2BossHp;
                if (typeof livingStoneBossMaxHp!=="undefined") livingStoneBossMaxHp=ls2BossMaxHp;
                if (typeof currentEnemy!=="undefined" && currentEnemy) currentEnemy.hp=ls2BossHp;
                ls2BeginEscapeScene();
                return true;
            }
            if (ls2BossHp <= 0 && typeof window.MBLivingStoneSuperNativeVictory === "function") window.MBLivingStoneSuperNativeVictory();
            return true;
        }
        if (typeof window!=="undefined" && window.__mbBossTestMode && typeof window.MBBossTestModifyOutgoingDamage==="function") {
            amount=window.MBBossTestModifyOutgoingDamage(amount,1);
        }
        var standaloneHpBefore = Math.max(0, Number(ls2BossHp) || 0);
        ls2BossHp=Math.max(0,ls2BossHp-Number(amount));
        var standaloneAppliedDamage = Math.max(0, standaloneHpBefore - Math.max(0, Number(ls2BossHp) || 0));
        if (standaloneAppliedDamage > 0 && typeof window.MBTakabaRegisterUniqueBossHit === "function") {
            window.MBTakabaRegisterUniqueBossHit(standaloneAppliedDamage, "stoneSuper");
        }
        if (ls2BossHp<=0) {
            if (typeof window!=="undefined" && window.__mbBossTestMode && window.__mbBossTestMode.kind==="unique" && Number(window.__mbBossTestMode.bossWave)===2000) {
                ls2Stop(false);
                if(typeof window.MBBossTestFinish==="function")window.MBBossTestFinish("win",true);
                return true;
            }
            if (typeof currentEnemy!=="undefined" && currentEnemy) currentEnemy.hp=0;
            if (typeof defeatedBosses!=="undefined" && Array.isArray(defeatedBosses) &&
                !defeatedBosses.includes(2000)) {
                defeatedBosses.push(2000);
            }
            window.__mbLS2FinalVictoryInProgress = typeof window.MBLivingStoneFinaleStart === "function";
            ls2Stop(false);
            var continueStandaloneVictory = function() {
                window.__mbLS2FinalVictoryInProgress = false;
                if (typeof victory==="function") victory();
            };
            if (typeof window.MBLivingStoneFinaleStart === "function") {
                try {
                    if (window.MBLivingStoneFinaleStart({ onComplete: continueStandaloneVictory }) === true) return true;
                } catch (finaleError) {
                    console.error("[LS FINALE] Не удалось запустить концовку:", finaleError);
                }
            }
            continueStandaloneVictory();
        }
        return true;
    }

    // Отдаём финальной кат-сцене тот же рендер Супер Живого Камня,
    // который используется в настоящем бою. Локальное состояние боя не меняется.
    window.MBDrawLivingStoneSuperModel = function (targetCtx, now, reduced, expression, crackAmount, progressiveCracks) {
        if (!targetCtx || typeof ls2DrawStoneMonster !== "function") return false;
        var oldPhase = ls2Phase;
        var oldPhaseTimer = ls2PhaseTimer;
        var oldReduce = ls2ReduceEffects;
        var oldStrikeFlash = ls2BossStrikeFlash;
        var oldCtx = typeof ctx !== "undefined" ? ctx : null;
        var oldLock = window.MBGurrenGetBossLockPosition;
        var oldRunner = window.__mbLS2RunnerActive;
        var oldGreenPhase = window.__mbLS2GreenPhase;
        try {
            if (typeof ctx !== "undefined") ctx = targetCtx;
            if (typeof oldLock === "function") window.MBGurrenGetBossLockPosition = null;
            window.__mbLS2RunnerActive = false;
            window.__mbLS2GreenPhase = "normal";
            ls2Phase = "normal";
            ls2PhaseTimer = Math.max(0, Number(now) || 0) / 16.6667;
            ls2ReduceEffects = reduced === true;
            ls2BossStrikeFlash = 0;
            ls2DrawStoneMonster(targetCtx, Number(now) || 0, expression || "idle", crackAmount, progressiveCracks === true);
            return true;
        } catch (e) {
            console.error("[LS FINALE] Не удалось отрисовать модель Прайма:", e);
            return false;
        } finally {
            if (typeof ctx !== "undefined") ctx = oldCtx;
            if (typeof oldLock === "function") window.MBGurrenGetBossLockPosition = oldLock;
            window.__mbLS2RunnerActive = oldRunner;
            window.__mbLS2GreenPhase = oldGreenPhase;
            ls2Phase = oldPhase;
            ls2PhaseTimer = oldPhaseTimer;
            ls2ReduceEffects = oldReduce;
            ls2BossStrikeFlash = oldStrikeFlash;
        }
    };

    window.MBStopLivingStoneBackstoryMusic = ls2StopBackstoryMusic;
    window.startLivingStoneSuperFight=startLivingStoneSuperFight;
    window.stopLivingStoneSuperFight=function(){ls2Stop(!(window.__mbBossTestMode && window.__mbBossTestMode.kind==="unique" && Number(window.__mbBossTestMode.bossWave)===2000));};
    window.damageLivingStoneSuperBoss=ls2DamageBoss;
    window.setLivingStoneSuperHeartPosition=function(x,y){
        x=Number(x); y=Number(y);
        if(!isFinite(x))x=LS2_CENTER_X;
        if(!isFinite(y))y=LS2_CENTER_Y;
        if(ls2NativeMode && typeof livingStonePlayer!=="undefined" && livingStonePlayer){
            livingStonePlayer.x=Math.max(20,Math.min(380,x));
            livingStonePlayer.y=Math.max(35,Math.min(480,y));
        } else {
            LS2_HEART_X=Math.max(LS2_BOX.x+18,Math.min(LS2_BOX.x+LS2_BOX.w-18,x));
            LS2_HEART_Y=Math.max(LS2_BOX.y+18,Math.min(LS2_BOX.y+LS2_BOX.h-18,y));
        }
    };
    window.getLivingStoneSuperBossTarget=function(){
        var b=(ls2NativeMode && typeof livingStoneBoss!=="undefined" && livingStoneBoss)?livingStoneBoss:null;
        return {type:"stoneSuper",id:"stoneSuper",
            x:b&&isFinite(Number(b.x))?Number(b.x):200,
            y:b&&isFinite(Number(b.y))?Number(b.y):112,
            size:b&&Number(b.size)>0?Number(b.size):54,
            hp:window.getLivingStoneSuperBossHp(),
            maxHp:window.getLivingStoneSuperBossMaxHp(),ref:b};
    };
    window.getLivingStoneSuperHeart=function(){
        if(ls2NativeMode && typeof livingStonePlayer!=="undefined") {
            return {x:livingStonePlayer.x,y:livingStonePlayer.y,shieldDir:Number(window.__mbLS2ShieldDir)||0,
                hp:livingStonePlayerHp,maxHp:livingStonePlayerMaxHp,phase:window.__mbLS2GreenPhase||"normal"};
        }
        return {x:LS2_HEART_X,y:LS2_HEART_Y,shieldDir:ls2ShieldDir,hp:ls2PlayerHp,maxHp:ls2PlayerMaxHp};
    };
    window.getLivingStoneSuperBossPosition=function(){return {x:Number(livingStoneBoss&&livingStoneBoss.x)||200,y:Number(livingStoneBoss&&livingStoneBoss.y)||130};};
    window.MBLivingStoneSuperDamageBoss=function(amount){return ls2DamageBoss(amount);};
    window.getLivingStoneSuperBossHp=function(){return ls2NativeMode && typeof livingStoneBossHp!=="undefined" ? livingStoneBossHp : ls2BossHp;};
    window.getLivingStoneSuperBossMaxHp=function(){return ls2NativeMode && typeof livingStoneBossMaxHp!=="undefined" ? livingStoneBossMaxHp : ls2BossMaxHp;};
    window.setLivingStoneSuperBossHp=function(v){
        ls2BossHp=Math.max(1,Math.min(ls2BossMaxHp,Number(v)||1));
        if(ls2NativeMode && typeof livingStoneBossHp!=="undefined") livingStoneBossHp=ls2BossHp;
    };
    window.setLivingStoneSuperPlayerHp=function(v){
        ls2PlayerHp=Math.max(1,Math.min(ls2PlayerMaxHp,Number(v)||1));
        if(ls2NativeMode && typeof livingStonePlayerHp!=="undefined") livingStonePlayerHp=ls2PlayerHp;
    };
    window.getLivingStoneSuperAttacks=function(){return ls2NativeMode && typeof ls2UniqueAttacks!=="undefined" ? ls2UniqueAttacks : ls2Bullets;};
    window.getLivingStoneSuperBossBullets=function(){return ls2Bullets;};
    window.getLivingStoneSuperBossUniqueAttacks=function(){return typeof ls2UniqueAttacks!=="undefined" ? ls2UniqueAttacks : [];};
    window.getLivingStoneSuperParticles=function(){return ls2NativeMode && typeof livingStoneParticles!=="undefined" ? livingStoneParticles : ls2Sparks;};
    window.isLivingStoneSuperActive=function(){return ls2Active;};
})();