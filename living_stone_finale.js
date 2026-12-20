/* Пост-боевая концовка Супер Живого Камня: «И это тоже жизнь». */
(function () {
    "use strict";

    var active = false;
    var root = null, canvas = null, ctx = null;
    var panel = null, speakerNode = null, textNode = null, nextButton = null;
    var skipButton = null, titleNode = null, subtitleNode = null, extraNode = null;
    var frameId = 0, currentIndex = -1, current = null, startedAt = 0;
    // Таймер реплики управляет автопереходами, а таймер сцены не сбрасывается
    // при смене текста внутри одной и той же сцены.
    var sceneStartedAt = 0, currentScene = null;
    var queue = [], spared = false, finishCallback = null;
    var music = null, musicRetry = false, keyHandler = null;
    var musicTargetVolume = 0.62, musicFadeStarted = 0;
    var oldOverflow = "", dpr = 1, viewW = 1000, viewH = 600;
    var lastNow = 0;

    function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
    function hasOwn(o, key) { return !!o && Object.prototype.hasOwnProperty.call(o, key); }

    function wasWaystarSpared() {
        try {
            var data = typeof slotData !== "undefined" && slotData ? slotData : null;
            var hasExplicitMercy = data && hasOwn(data, "waystarOwesDebt");
            var savedValue = data ? data.waystarOwesDebt : false;
            // An explicit false is a kill decision and must override the generic
            // "defeated this run" marker, which is true for both outcomes.
            if (hasExplicitMercy) {
                return savedValue === true || savedValue === 1 || savedValue === "true";
            }
            if (window.waystarOwesDebt === true) return true;
            // Legacy saves are migrated by game.js when the explicit field is absent.
            var legacy = data ? data.waystarDefeatedThisRun : false;
            return window.waystarDefeatedThisRun === true ||
                legacy === true || legacy === 1 || legacy === "true";
        } catch (e) {
            return false;
        }
    }


    function addDialogue(speaker, text, scene) {
        queue.push({ kind: "dialogue", speaker: speaker, text: text, scene: scene || "arena" });
    }
    function addCut(scene, duration) {
        queue.push({ kind: "cut", scene: scene, duration: duration });
    }
    function addMusic() { queue.push({ kind: "music" }); }

    function buildStory() {
        queue = [];

        // Первая часть одинакова в обеих ветках: признание победы, история и философия Камня.
        addCut("aftermath", 17.5);
        addDialogue("Супер Живой Камень", "...\n\nХа.\n\nХА-ХА-ХА!");
        addDialogue("Супер Живой Камень", "Ты действительно это сделал.\n\nТы меня победил.");
        addDialogue("Супер Живой Камень", "Чёрт. А я ведь действительно хотел выиграть.");

        addCut("return", 1.8);
        addMusic();
        addDialogue("Супер Живой Камень", "Я могу быть линией. Могу быть плоскостью. Могу существовать в трёх измерениях, четырёх, девяносто девяти...\n\nМогу находиться в каждой реальности одновременно.\n\nИ меня невозможно уничтожить.");
        addCut("geometry", 4.5);
        addDialogue("Супер Живой Камень", "Но я не хочу постоянно пользоваться всеми своими возможностями.\n\nЯ сам ограничиваю себя, чтобы по-настоящему переживать то, что со мной происходит.");

        addCut("memory_world", 7.5);
        addDialogue("Супер Живой Камень", "Когда-то я был самым обычным камнем.\n\nНикаких способностей. Никакого разума. Никакой великой судьбы.\n\nЯ лежал на дне реки.", "memory_river");
        addDialogue("Супер Живой Камень", "Миллионы лет. Возможно, миллиарды.\n\nЯ видел, как рождалась жизнь. Как менялись целые виды. Как мир вокруг меня становился совершенно другим.\n\nИ мне было... ничего.", "memory_river");

        // Здесь показана только обычная космическая Звезда. Путеводная Звезда
        // не участвует во флешбэке и не связана с происхождением Камня.
        addCut("star_impact", 7.4);
        addDialogue("Супер Живой Камень", "А потом появилась одна обычная Звезда.\n\nОна уничтожила всё, что я когда-либо видел.\n\nЦелый мир исчез за считаные мгновения.\n\nНо один её фрагмент попал прямо в меня.\n\nИ именно тогда я впервые почувствовал... что существую.\n\nЯ получил жизнь благодаря гибели целой планеты.", "star_aftermath");
        addCut("return", 2.4);

        addDialogue("Супер Живой Камень", "Я мог бы сделать себя счастливым навечно.");
        addDialogue("Супер Живой Камень", "Мог бы навсегда убрать страх, злость, грусть и разочарование.");
        addDialogue("Супер Живой Камень", "Но когда ты обладаешь чем-то всегда, оно перестаёт быть особенным.");
        addDialogue("Супер Живой Камень", "Победа не имеет смысла, если проигрыш невозможен.");
        addDialogue("Супер Живой Камень", "Радость теряет свою ценность, если ты никогда не грустишь.");
        addDialogue("Супер Живой Камень", "Я не хочу быть счастливым вечно.");
        addDialogue("Супер Живой Камень", "Я хочу иметь возможность быть счастливым.");
        addDialogue("Супер Живой Камень", "Именно поэтому я ограничил свои возможности.\n\nЯ хочу испытывать настоящие эмоции, а не наблюдать за ними со стороны.");

        // Камень признаёт настоящее поражение. Он не поддавался и не планировал проигрыш.
        addDialogue("Супер Живой Камень", "Я ведь действительно хотел тебя победить.");
        addDialogue("Супер Живой Камень", "Я старался. Придумывал новые способы тебя остановить.");
        addDialogue("Супер Живой Камень", "И всё равно проиграл.");
        addDialogue("Супер Живой Камень", "Я мог бы изменить исход этой битвы. Но тогда зачем я вообще ограничивал себя?");
        addDialogue("Супер Живой Камень", "Ты победил. И я не собираюсь отнимать у тебя эту победу.");

        if (!spared) {
            // Без помощи Путеводной Звезды в концовке присутствуют только игрок и Камень.
            addDialogue("Супер Живой Камень", "Знаешь... я ведь давно не испытывал такого раздражения.");
            addDialogue("Супер Живой Камень", "И мне это нравится.");
            addDialogue("Супер Живой Камень", "У меня теперь есть ещё одно воспоминание.");
            addDialogue("Супер Живой Камень", "Может, однажды я снова найду какую-нибудь реку.");
            addDialogue("Супер Живой Камень", "Давненько не лежал на дне.");
            addDialogue("Супер Живой Камень", "На этот раз хотя бы почувствую, как течёт вода.");
            addDialogue("Супер Живой Камень", "Ты меня не убил.");
            addDialogue("Супер Живой Камень", "Ты просто стал частью моей истории.");
            addCut("ending_alone", 7.2);
            addCut("final_remnant", 3.4);
            queue.push({ kind: "title", duration: 9, scene: "title" });
        } else {
            // Путеводная Звезда появляется только после признания поражения и
            // только потому, что действительно помогала игроку во время погони.
            addCut("star_arrival", 3.6);
            addDialogue("Путеводная Звезда", "Ну надо же. Вы всё-таки закончили.", "star_arrival");
            addDialogue("Супер Живой Камень", "О, а вот и ты.", "star_arrival");
            addDialogue("Путеводная Звезда", "Я пришла вернуть долг. И, похоже, успела к самому концу.", "star_arrival");
            addDialogue("Супер Живой Камень", "Так это ты помогала ему во время погони?", "star_arrival");
            addDialogue("Путеводная Звезда", "Да. Я обещала помочь ему.", "star_arrival");
            addDialogue("Супер Живой Камень", "Тогда всё честно. Это была его победа.", "star_arrival");
            addDialogue("Путеводная Звезда", "И ты действительно признаёшь поражение?", "star_arrival");
            addDialogue("Супер Живой Камень", "Конечно. Я проиграл. Разве это не прекрасно?", "star_arrival");
            addDialogue("Путеводная Звезда", "Ты странный.", "star_arrival");
            addDialogue("Супер Живой Камень", "Ты даже не представляешь насколько.", "star_arrival");

            addDialogue("Супер Живой Камень", "У меня теперь есть ещё одно воспоминание.", "star_arrival");
            addDialogue("Супер Живой Камень", "Может, однажды я снова найду какую-нибудь реку.", "star_arrival");
            addDialogue("Супер Живой Камень", "Давненько не лежал на дне.", "star_arrival");
            addDialogue("Супер Живой Камень", "На этот раз хотя бы почувствую, как течёт вода.", "star_arrival");
            addDialogue("Супер Живой Камень", "Ты меня не убил.", "star_arrival");
            addDialogue("Супер Живой Камень", "Ты просто стал частью моей истории.", "star_arrival");

            addDialogue("Путеводная Звезда", "Долг возвращён. Пойдём, кажется, мы заслужили отдых.", "portal");
            addCut("portal", 4.5);
            addCut("final_remnant", 3.4);
            queue.push({ kind: "title", duration: 10, scene: "title" });
        }
    }
    function makeElement(tag, styles, parent) {
        var node = document.createElement(tag);
        if (styles) node.style.cssText = styles;
        if (parent) parent.appendChild(node);
        return node;
    }

    function startMusic() {
        stopMusic();
        if (typeof Audio === "undefined") return;
        try {
            music = new Audio("music/Fallen Down (Reprise).mp3");
            music.preload = "auto";
            music.loop = true;
            music.playsInline = true;
            var volume = 0.62;
            try {
                if (typeof arenaSettings !== "undefined" && arenaSettings &&
                    Number.isFinite(Number(arenaSettings.musicVolume))) {
                    volume = clamp(Number(arenaSettings.musicVolume), 0, 1);
                }
            } catch (e) {}
            musicTargetVolume = volume;
            music.volume = 0;
            musicFadeStarted = typeof performance !== "undefined" ? performance.now() : Date.now();
            if (typeof window.MBGetAudioPlaybackSource === "function") {
                var source = window.MBGetAudioPlaybackSource("music/Fallen Down (Reprise).mp3");
                if (source) music.src = source;
            }
            var p = music.play();
            if (p && typeof p.catch === "function") {
                p.catch(function () {
                    if (!active || musicRetry) return;
                    musicRetry = true;
                    if (root) root.addEventListener("pointerdown", retryMusic, true);
                });
            }
        } catch (e) {
            music = null;
        }
    }

    function retryMusic() {
        if (!active || !music) return;
        try {
            var p = music.play();
            if (p && typeof p.then === "function") {
                p.then(function () {
                    musicRetry = false;
                    if (root) root.removeEventListener("pointerdown", retryMusic, true);
                }).catch(function () {});
            }
        } catch (e) {}
    }

    function updateMusicFade(now) {
        if (!music) return;
        var progress = clamp((now - musicFadeStarted) / 4800, 0, 1);
        try { music.volume = musicTargetVolume * progress; } catch (e) {}
    }

    function stopMusic() {
        if (root) root.removeEventListener("pointerdown", retryMusic, true);
        musicRetry = false;
        if (!music) return;
        try {
            music.pause();
            music.currentTime = 0;
            music.removeAttribute("src");
            music.load();
        } catch (e) {}
        music = null;
    }

    function resize() {
        if (!canvas || !ctx) return;
        var width = Math.max(1, window.innerWidth || 1);
        var height = Math.max(1, window.innerHeight || 1);
        dpr = clamp(Number(window.devicePixelRatio) || 1, 1, 1.5);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        viewW = 1000;
        viewH = 600;
    }

    function makeOverlay() {
        root = makeElement("div",
            "position:fixed;inset:0;z-index:2147483600;background:#020305;color:#fff;" +
            "overflow:hidden;isolation:isolate;opacity:1;touch-action:manipulation;" +
            "font-family:Arial,Helvetica,sans-serif;",
            document.body);
        canvas = makeElement("canvas",
            "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;",
            root);
        ctx = canvas.getContext("2d", { alpha: false });
        var vignette = makeElement("div",
            "position:absolute;inset:0;pointer-events:none;background:" +
            "radial-gradient(ellipse at center,transparent 35%,rgba(0,0,0,.52) 100%);",
            root);
        var topLine = makeElement("div",
            "position:absolute;top:calc(16px + env(safe-area-inset-top));left:20px;" +
            "font-size:10px;font-weight:900;letter-spacing:3px;color:rgba(226,219,201,.45);" +
            "text-transform:uppercase;pointer-events:none;",
            root);
        topLine.textContent = "MULTIVERSE BATTLE  /  ПОСЛЕДНЯЯ ВСТРЕЧА";
        skipButton = makeElement("button",
            "position:absolute;top:calc(12px + env(safe-area-inset-top));right:14px;" +
            "z-index:5;padding:9px 13px;border:1px solid rgba(255,255,255,.2);" +
            "border-radius:8px;background:rgba(0,0,0,.42);color:rgba(255,255,255,.7);" +
            "font:800 10px Arial,sans-serif;letter-spacing:1px;cursor:pointer;",
            root);
        skipButton.type = "button";
        skipButton.textContent = "ПРОПУСТИТЬ";
        skipButton.addEventListener("click", finish);

        panel = makeElement("div",
            "position:absolute;left:50%;bottom:calc(9px + env(safe-area-inset-bottom));" +
            "transform:translateX(-50%);width:min(690px,calc(100% - 22px));" +
            "max-height:min(205px,27vh);overflow:hidden;" +
            "padding:9px clamp(12px,1.7vw,18px) 8px;" +
            "box-sizing:border-box;border:1px solid rgba(220,205,172,.17);" +
            "border-radius:11px;background:linear-gradient(180deg,rgba(8,10,14,.76),rgba(3,4,7,.91));" +
            "box-shadow:0 8px 28px rgba(0,0,0,.38);backdrop-filter:blur(5px);" +
            "z-index:4;display:none;",
            root);
        speakerNode = makeElement("div",
            "font-size:9px;font-weight:900;letter-spacing:1.4px;text-transform:uppercase;" +
            "color:#e5c98d;margin-bottom:4px;",
            panel);
        textNode = makeElement("div",
            "max-height:min(130px,18vh);overflow-y:auto;overscroll-behavior:contain;" +
            "padding-right:3px;font-size:clamp(12px,1.35vw,15px);line-height:1.32;font-weight:500;" +
            "white-space:pre-line;color:#f3f0e9;text-shadow:0 1px 4px rgba(0,0,0,.5);",
            panel);
        var actions = makeElement("div",
            "display:flex;justify-content:flex-end;margin-top:6px;",
            panel);
        nextButton = makeElement("button",
            "min-width:104px;padding:7px 12px;border:1px solid rgba(229,201,141,.42);" +
            "border-radius:7px;background:linear-gradient(180deg,rgba(99,75,39,.78),rgba(48,35,23,.90));" +
            "color:#fff3d4;font:900 10px Arial,sans-serif;letter-spacing:.8px;cursor:pointer;" +
            "touch-action:manipulation;",
            actions);
        nextButton.type = "button";
        nextButton.textContent = "ПРОДОЛЖИТЬ";
        nextButton.addEventListener("click", next);

        titleNode = makeElement("div",
            "position:absolute;left:20px;right:20px;top:36%;text-align:center;" +
            "font-size:clamp(29px,6.2vw,66px);font-weight:1000;letter-spacing:clamp(2px,.7vw,8px);" +
            "color:#eee4cb;text-shadow:0 0 24px rgba(215,182,119,.25);opacity:0;" +
            "pointer-events:none;",
            root);
        subtitleNode = makeElement("div",
            "position:absolute;left:20px;right:20px;top:49%;text-align:center;" +
            "font-size:clamp(12px,2.4vw,19px);font-weight:800;letter-spacing:2px;" +
            "color:#d2c5a9;opacity:0;pointer-events:none;",
            root);
        extraNode = makeElement("div",
            "position:absolute;left:20px;right:20px;top:57%;text-align:center;" +
            "font-size:clamp(11px,1.8vw,15px);font-weight:600;letter-spacing:1px;" +
            "color:rgba(219,204,173,.76);opacity:0;pointer-events:none;",
            root);

        keyHandler = function (ev) {
            if (!active) return;
            if (ev.key === "Escape") {
                ev.preventDefault();
                finish();
                return;
            }
            if (ev.key === " " || ev.key === "Enter") {
                if (current && current.kind === "dialogue") {
                    ev.preventDefault();
                    next();
                }
            }
        };
        window.addEventListener("keydown", keyHandler, true);
        window.addEventListener("resize", resize, { passive: true });
        resize();
    }

    function polygon(c, points, fill, stroke, lineWidth) {
        c.beginPath();
        for (var i = 0; i < points.length; i++) {
            if (i === 0) c.moveTo(points[i][0], points[i][1]);
            else c.lineTo(points[i][0], points[i][1]);
        }
        c.closePath();
        if (fill) { c.fillStyle = fill; c.fill(); }
        if (stroke) { c.strokeStyle = stroke; c.lineWidth = lineWidth || 1; c.stroke(); }
    }

    function drawStar(c, x, y, radius, rotation, color, glow) {
        c.save();
        c.translate(x, y);
        c.rotate(rotation || 0);
        if (glow) { c.shadowColor = color; c.shadowBlur = glow; }
        c.beginPath();
        for (var i = 0; i < 10; i++) {
            var angle = -Math.PI / 2 + i * Math.PI / 5;
            var r = i % 2 === 0 ? radius : radius * 0.43;
            var px = Math.cos(angle) * r;
            var py = Math.sin(angle) * r;
            if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.closePath();
        c.fillStyle = color;
        c.fill();
        c.restore();
    }

    function drawOrdinaryStar(c, x, y, size, time, alpha) {
        c.save();
        c.translate(x, y);
        c.globalAlpha *= alpha == null ? 1 : alpha;
        var pulse = 1 + Math.sin(time * .004) * .045;
        var radius = size * pulse;

        var corona = c.createRadialGradient(0, 0, radius * .15, 0, 0, radius * 3.25);
        corona.addColorStop(0, "rgba(255,244,190,.9)");
        corona.addColorStop(.22, "rgba(255,187,86,.48)");
        corona.addColorStop(.58, "rgba(255,106,52,.16)");
        corona.addColorStop(1, "rgba(255,88,45,0)");
        c.fillStyle = corona;
        c.fillRect(-radius * 3.3, -radius * 3.3, radius * 6.6, radius * 6.6);

        c.lineCap = "round";
        for (var ray = 0; ray < 14; ray++) {
            var a = ray * Math.PI * 2 / 14 + time * .00018;
            var inner = radius * (1.05 + (ray % 3) * .08);
            var outer = radius * (1.55 + (ray % 4) * .2) + Math.sin(time * .006 + ray) * 2;
            c.globalAlpha *= .985;
            c.strokeStyle = ray % 3 === 0 ? "rgba(255,241,185,.92)" : "rgba(255,151,72,.72)";
            c.lineWidth = Math.max(1.2, radius * (ray % 3 === 0 ? .12 : .075));
            c.shadowColor = "#ff9d50";
            c.shadowBlur = radius * .55;
            c.beginPath();
            c.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
            c.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
            c.stroke();
        }

        c.globalAlpha = alpha == null ? 1 : alpha;
        var body = c.createRadialGradient(-radius * .28, -radius * .34, radius * .05, 0, 0, radius);
        body.addColorStop(0, "#fffce2");
        body.addColorStop(.22, "#ffe9a6");
        body.addColorStop(.52, "#ffb94e");
        body.addColorStop(.82, "#f47736");
        body.addColorStop(1, "#bd452e");
        c.fillStyle = body;
        c.shadowColor = "#ff9a45";
        c.shadowBlur = radius * 1.05;
        c.beginPath();
        c.arc(0, 0, radius, 0, Math.PI * 2);
        c.fill();

        c.save();
        c.beginPath();
        c.arc(0, 0, radius * .96, 0, Math.PI * 2);
        c.clip();
        c.globalAlpha = (alpha == null ? 1 : alpha) * .32;
        c.strokeStyle = "#fff0bc";
        c.lineWidth = Math.max(1, radius * .12);
        for (var arc = 0; arc < 4; arc++) {
            c.beginPath();
            c.ellipse(-radius * .12, arc * radius * .28 - radius * .4,
                radius * (.62 + arc * .08), radius * .13, -.22, .1, Math.PI - .12);
            c.stroke();
        }
        c.restore();
        c.restore();
    }

    function drawOrdinaryPebble(c, x, y, size, coreAmount, time, alpha) {
        coreAmount = clamp(Number(coreAmount) || 0, 0, 1);
        c.save();
        c.translate(x, y);
        c.scale(size / 24, size / 24);
        c.globalAlpha *= alpha == null ? 1 : alpha;

        c.fillStyle = "rgba(0,0,0,.35)";
        c.beginPath();
        c.ellipse(0, 11, 22, 6, 0, 0, Math.PI * 2);
        c.fill();

        var stoneFill = c.createLinearGradient(-18, -15, 17, 15);
        stoneFill.addColorStop(0, "#b2aa98");
        stoneFill.addColorStop(.38, "#77766f");
        stoneFill.addColorStop(1, "#343a3b");
        c.fillStyle = stoneFill;
        c.strokeStyle = "rgba(220,211,187,.7)";
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(-20, 5);
        c.lineTo(-16, -9);
        c.lineTo(-5, -17);
        c.lineTo(9, -15);
        c.lineTo(20, -4);
        c.lineTo(17, 10);
        c.lineTo(4, 17);
        c.lineTo(-12, 14);
        c.closePath();
        c.fill();
        c.stroke();

        c.fillStyle = "rgba(235,226,204,.18)";
        c.beginPath();
        c.moveTo(-14, -8);
        c.lineTo(-5, -15);
        c.lineTo(7, -13);
        c.lineTo(1, -3);
        c.lineTo(-10, 1);
        c.closePath();
        c.fill();

        if (coreAmount > 0) {
            var coreGlow = c.createRadialGradient(3, -1, 1, 3, -1, 16 * coreAmount);
            coreGlow.addColorStop(0, "rgba(255,250,205," + (.98 * coreAmount) + ")");
            coreGlow.addColorStop(.24, "rgba(255,190,84," + (.82 * coreAmount) + ")");
            coreGlow.addColorStop(1, "rgba(255,105,42,0)");
            c.fillStyle = coreGlow;
            c.shadowColor = "#ffb34e";
            c.shadowBlur = 17 * coreAmount;
            c.beginPath();
            c.arc(3, -1, 16 * coreAmount, 0, Math.PI * 2);
            c.fill();

            c.shadowBlur = 0;
            c.strokeStyle = "rgba(255,193,96," + (.9 * coreAmount) + ")";
            c.lineWidth = 1.7;
            c.beginPath();
            c.moveTo(-9, -6);
            c.lineTo(-3, -1);
            c.lineTo(3, -3);
            c.lineTo(9, 3);
            c.stroke();
            c.fillStyle = "rgba(255,247,193," + coreAmount + ")";
            c.beginPath();
            c.arc(3, -1, 2.5 + Math.sin(time * .004) * .6, 0, Math.PI * 2);
            c.fill();
        }
        c.restore();
    }

    function drawStone(c, x, y, scale, alpha, glow, small) {
        c.save();
        c.globalAlpha = alpha == null ? 1 : alpha;
        c.translate(x, y);
        c.scale(scale, scale);
        if (glow) { c.shadowColor = "#e9c778"; c.shadowBlur = 24 * glow; }
        polygon(c, [[-82,-20],[-70,-82],[-31,-118],[22,-111],[68,-77],[88,-13],[67,54],[28,92],[-35,86],[-78,45]],
            "#77756e", "#aaa18c", 3);
        c.shadowBlur = 0;
        polygon(c, [[-62,-34],[-50,-75],[-18,-98],[14,-89],[42,-61],[50,-8],[27,38],[-27,51],[-61,19]],
            "#a19a86", "rgba(235,220,184,.35)", 1.5);
        polygon(c, [[-52,-37],[-20,-72],[8,-57],[1,-10],[-34,2]], "rgba(57,57,55,.6)");
        polygon(c, [[9,-45],[35,-26],[24,13],[5,26],[-1,-5]], "rgba(66,63,58,.65)");
        c.strokeStyle = "rgba(89,35,31,.85)";
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(-44,-52); c.lineTo(-27,-22); c.lineTo(-38,7);
        c.moveTo(37,-34); c.lineTo(18,-7); c.lineTo(31,22);
        c.stroke();
        c.fillStyle = "#f4d6a0";
        c.shadowColor = "#f4c778";
        c.shadowBlur = 9;
        c.beginPath(); c.ellipse(-23,-24,7,3,-.15,0,Math.PI*2); c.fill();
        c.beginPath(); c.ellipse(26,-25,7,3,.15,0,Math.PI*2); c.fill();
        c.restore();
    }

    function drawHeart(c, x, y, size, alpha) {
        c.save();
        c.globalAlpha = alpha == null ? 1 : alpha;
        c.translate(x, y);
        c.scale(size / 18, size / 18);
        c.shadowColor = "#ff3b4e";
        c.shadowBlur = 14;
        c.fillStyle = "#ff4056";
        c.beginPath();
        c.moveTo(0, 14);
        c.bezierCurveTo(-31,-5,-19,-25,-2,-13);
        c.bezierCurveTo(10,-27,30,-7,0,14);
        c.fill();
        c.restore();
    }

    function drawStarFigure(c, x, y, size, time) {
        c.save();
        var pulse = 1 + Math.sin(time * 0.0025) * 0.055;
        c.translate(x, y);
        c.scale(pulse, pulse);
        var usedGameModel = false;
        if (typeof window.MBDrawWaystarCompanion === "function") {
            try {
                // Передаём Canvas кат-сцены прямо в renderer Путеводной Звезды.
                // Благодаря этому рисуется настоящая боевая модель, а не копия и не игровой фон.
                var oldBossLock = window.MBGurrenGetBossLockPosition;
                if (typeof oldBossLock === "function") window.MBGurrenGetBossLockPosition = null;
                usedGameModel = window.MBDrawWaystarCompanion(
                    0, 0, Math.min(34, Math.max(10, size * .92)), c
                ) === true;
                if (typeof oldBossLock === "function") window.MBGurrenGetBossLockPosition = oldBossLock;
            } catch (e) {
                try { if (typeof oldBossLock === "function") window.MBGurrenGetBossLockPosition = oldBossLock; } catch (restoreError) {}
                usedGameModel = false;
            }
        }
        if (!usedGameModel) {
            c.globalAlpha = .9;
            c.shadowColor = "#79dfff";
            c.shadowBlur = 34;
            drawStar(c, 0, 0, size * 1.2, time * .00012, "#8bdfff", 28);
            c.shadowColor = "#b8c9ff";
            c.shadowBlur = 22;
            drawStar(c, 0, 0, size * .82, -time * .00016, "#c8d5ff", 18);
        }
        c.restore();
    }

    function drawSky(c, time, dark) {
        var g = c.createLinearGradient(0, 0, 0, 600);
        g.addColorStop(0, dark ? "#02040a" : "#101c2a");
        g.addColorStop(.64, dark ? "#080b13" : "#172532");
        g.addColorStop(1, "#08090d");
        c.fillStyle = g;
        c.fillRect(0, 0, 1000, 600);
        for (var i = 0; i < 58; i++) {
            var x = (i * 173.3 + 47) % 1000;
            var y = (i * 83.7 + 19) % 430;
            var twinkle = .25 + .5 * (0.5 + .5 * Math.sin(time * .0012 + i * 2.1));
            c.globalAlpha = twinkle;
            c.fillStyle = "#d8d8d0";
            c.fillRect(x, y, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
        }
        c.globalAlpha = 1;
    }

    function drawArena(c, time) {
        // Широкая версия космического фона штатной арены Живого Камня.
        var bg = c.createLinearGradient(0, 0, 0, 600);
        bg.addColorStop(0, "#030713");
        bg.addColorStop(.48, "#080d25");
        bg.addColorStop(1, "#02040d");
        c.fillStyle = bg;
        c.fillRect(0, 0, 1000, 600);

        var nebulaA = c.createRadialGradient(185, 210, 8, 185, 210, 315);
        nebulaA.addColorStop(0, "rgba(47,94,190,.28)");
        nebulaA.addColorStop(.52, "rgba(40,48,135,.13)");
        nebulaA.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = nebulaA;
        c.fillRect(0, 0, 540, 510);

        var nebulaB = c.createRadialGradient(820, 390, 8, 820, 390, 270);
        nebulaB.addColorStop(0, "rgba(120,43,150,.17)");
        nebulaB.addColorStop(.55, "rgba(54,34,120,.09)");
        nebulaB.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = nebulaB;
        c.fillRect(520, 130, 480, 470);

        // Далёкая голубая планета и тонкое кольцо, как в боевом фоне.
        c.save();
        c.translate(815 + Math.sin(time * .00011) * 7, 150 + Math.cos(time * .00009) * 5);
        c.rotate(Math.sin(time * .00008) * .018);
        c.strokeStyle = "rgba(156,190,255,.34)";
        c.lineWidth = 3;
        c.beginPath();
        c.ellipse(0, 0, 126, 34, -.28, 0, Math.PI * 2);
        c.stroke();
        var planet = c.createRadialGradient(-25, -31, 4, 0, 0, 88);
        planet.addColorStop(0, "#9ab5e8");
        planet.addColorStop(.35, "#425c9b");
        planet.addColorStop(.78, "#1c2a52");
        planet.addColorStop(1, "#080d20");
        c.fillStyle = planet;
        c.beginPath();
        c.arc(0, 0, 78, 0, Math.PI * 2);
        c.fill();
        c.save();
        c.beginPath();
        c.arc(0, 0, 78, 0, Math.PI * 2);
        c.clip();
        c.strokeStyle = "rgba(190,213,255,.22)";
        c.lineWidth = 4;
        c.beginPath();
        c.ellipse(-18, -8, 67, 20, -.35, -.8, 1.8);
        c.stroke();
        c.restore();
        c.restore();

        for (var i = 0; i < 76; i++) {
            var depth = 0.12 + (i % 5) * 0.055;
            var x = ((i * 173.3 + 47 + time * depth * .012) % 1020 + 1020) % 1020 - 10;
            var y = ((i * 83.7 + 19 + time * depth * .003) % 575 + 575) % 575;
            var twinkle = .22 + .58 * (.5 + .5 * Math.sin(time * .0012 + i * 2.1));
            c.globalAlpha = twinkle;
            c.fillStyle = i % 9 === 0 ? "#a8d7ff" : (i % 7 === 0 ? "#d9c9ff" : "#d8d8d0");
            c.fillRect(x, y, i % 8 === 0 ? 2 : 1, i % 8 === 0 ? 2 : 1);
        }
        for (var dust = 0; dust < 22; dust++) {
            var phase = (time * (.000018 + (dust % 4) * .000006) + dust * .137) % 1;
            var dx = (dust * 97 + phase * 1120) % 1040 - 20;
            var dy = 35 + (dust * 61) % 510 + Math.sin(time * .0007 + dust) * 5;
            c.globalAlpha = .12 + (dust % 4) * .035;
            c.strokeStyle = dust % 5 === 0 ? "#9dcfff" : "#e5d9bb";
            c.lineWidth = dust % 6 === 0 ? 1.5 : .8;
            c.beginPath(); c.moveTo(dx - 5, dy - 2); c.lineTo(dx + 5, dy + 2); c.stroke();
        }
        for (var meteor = 0; meteor < 2; meteor++) {
            var mp = (time * .000035 + meteor * .53) % 1;
            var mx = ((meteor * 510 + mp * 1140) % 1120) - 60;
            var my = 75 + meteor * 165 + mp * 115;
            c.globalAlpha = Math.sin(mp * Math.PI) * .34;
            c.strokeStyle = "#b8dcff"; c.lineWidth = 1.2;
            c.beginPath(); c.moveTo(mx - 23, my - 12); c.lineTo(mx, my); c.stroke();
        }
        c.globalAlpha = 1;
        var vignette = c.createRadialGradient(500, 285, 120, 500, 285, 620);
        vignette.addColorStop(0, "rgba(0,0,0,0)");
        vignette.addColorStop(1, "rgba(0,0,0,.42)");
        c.fillStyle = vignette;
        c.fillRect(0, 0, 1000, 600);
    }

    function drawRockPile(c, x, y, scale, alpha, time) {
        c.save();
        c.globalAlpha = alpha;
        c.translate(x, y);
        c.scale(scale, scale);
        var rocks = [
            [-72,0,47,24],[-35,-21,42,30],[10,-12,49,32],[56,1,39,23],
            [-9,-44,32,28],[39,-39,25,22],[-54,-39,24,21]
        ];
        for (var i = 0; i < rocks.length; i++) {
            var r = rocks[i];
            c.fillStyle = i % 2 ? "#716d64" : "#918979";
            c.strokeStyle = "rgba(206,193,166,.38)";
            c.lineWidth = 2;
            c.beginPath();
            c.ellipse(r[0], r[1], r[2], r[3], Math.sin(time*.0003+i)*.08, 0, Math.PI*2);
            c.fill(); c.stroke();
        }
        c.restore();
    }

    // Та же модель, что рисуется в бою, с детерминированными сколами для концовки.
    function drawGameStoneEyeFade(c, eyeFade) {
        eyeFade = clamp(Number(eyeFade) || 0, 0, 1);
        if (eyeFade <= 0) return;
        c.save();
        c.globalAlpha *= eyeFade;
        c.fillStyle = "#1b100d";
        c.beginPath(); c.ellipse(-13.2, -6.6, 6.1, 5.4, -.08, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.ellipse(13.2, -6.6, 6.1, 5.4, .08, 0, Math.PI * 2); c.fill();
        c.restore();
    }

    function getPrimeDialogueExpression(time) {
        if (!current || current.kind !== "dialogue" || current.speaker !== "Супер Живой Камень") return "idle";
        var line = current.text || "";
        var laughing = line.indexOf("ХА-ХА") >= 0 || line.indexOf("Ха.") >= 0 ||
            line.indexOf("Я ВСЁ СЛЫШУ") >= 0 || line.indexOf("мне это даже понравилось") >= 0 ||
            line.indexOf("Ничего не обещаю") >= 0;
        if (laughing) return "laugh";
        return "talk";
    }

    function drawGameStone(c, x, y, scale, alpha, time, broken, eyeFade, stretchX, stretchY) {
        c.save();
        c.translate(x, y);
        stretchX = Number.isFinite(Number(stretchX)) ? Number(stretchX) : 1;
        stretchY = Number.isFinite(Number(stretchY)) ? Number(stretchY) : 1;
        c.scale(scale * stretchX, scale * stretchY);
        // Прайм рендерится в родной системе координат арены 400x500.
        // Переносим её центр (200,128) в точку сцены и вызываем боевой renderer.
        c.translate(-200, -128);

        var reduced = false;
        try {
            reduced = !!(window.MBShouldReduceBossEffects &&
                window.MBShouldReduceBossEffects());
        } catch (e) {}

        var rendered = false;
        if (typeof window.MBDrawLivingStoneSuperModel === "function") {
            try {
                var expression = getPrimeDialogueExpression(time);
                rendered = window.MBDrawLivingStoneSuperModel(c, time, reduced, expression, broken) === true;
            } catch (e) {
                rendered = false;
            }
        }

        if (rendered) {
            // Трещины уже нарисованы внутри модели под глазами и ртом.
            // Сверху остаётся только затемнение глаз в сценах, где Прайм теряет силы.
            if ((Number(eyeFade) || 0) > 0) {
                c.save();
                c.translate(200, 128);
                drawGameStoneEyeFade(c, eyeFade);
                c.restore();
            }
            c.restore();
            return;
        }

        // Не подменяем Прайма старой моделью обычного Живого Камня.
        // При отсутствии боевого renderer оставляем кадр без неверного силуэта
        // и пишем понятную ошибку в консоль.
        try { console.error("[LS FINALE] Не загружен боевой renderer Супер Живого Камня."); } catch (e) {}
        c.restore();
    }

    function drawAftermath(c, elapsed, time) {
        drawArena(c, time);
        var p=clamp(elapsed/17500,0,1),glow=clamp((p-.54)/.25,0,1);
        var collapse=clamp((p-.12)/.42,0,1),rebuild=clamp((p-.68)/.31,0,1);
        var impact=clamp((collapse-.08)/.42,0,1),shake=impact*(1-impact)*12;
        c.save();c.translate(Math.sin(time*.041)*shake,Math.cos(time*.047)*shake*.58);
        if(collapse<1){
            var bodyScale=1.15*(1-collapse*.48),damage=clamp((p-.025)/.38,0,1);
            var eyeDarkness=clamp((p-.08)/.52,0,1),idle=Math.sin(time*.0022)*(1-collapse)*3;
            drawGameStone(c,500,330+idle,1.62*bodyScale,1-collapse*.58,time,damage,eyeDarkness);
        }
        drawRockPile(c,500,465,.9+collapse*.12,clamp(collapse+.12,0,1)*(1-rebuild*.85),time);
        for(var i=0;i<20;i++){
            var angle=i*2.399+time*.00016,drift=(1-collapse)*80+25;
            var sx=500+Math.cos(angle)*drift,sy=315+Math.sin(angle)*drift*.74;
            if(rebuild>0){sx=sx*(1-rebuild)+500*rebuild;sy=sy*(1-rebuild)+330*rebuild;}
            c.save();c.globalAlpha=.25+.65*glow;c.fillStyle=i%3===0?"#f5d992":"#a8a39a";c.shadowColor="#f3ca79";c.shadowBlur=glow*13;
            c.beginPath();c.arc(sx,sy,2+(i%4),0,Math.PI*2);c.fill();c.restore();
        }
        for(var shard=0;shard<13;shard++){
            var delay=1.8+(shard%5)*.19,flight=clamp((elapsed-delay*1000)/(2700+(shard%4)*180),0,1);
            if(flight<=0||flight>=1)continue;
            var a=shard*2.399,distance=25+flight*(75+(shard%4)*16);
            var px=500+Math.cos(a)*distance,py=300+Math.sin(a)*distance*.66+flight*flight*66;
            c.save();c.translate(px,py);c.rotate(time*(.001+shard*.00008)+shard);c.globalAlpha=(1-flight)*.86;
            c.fillStyle=shard%3===0?"#b5aa92":"#706d66";c.strokeStyle="rgba(240,202,143,.35)";c.lineWidth=1;
            c.beginPath();c.moveTo(-5,-4);c.lineTo(3,-7);c.lineTo(7,1);c.lineTo(1,6);c.lineTo(-6,3);c.closePath();c.fill();c.stroke();c.restore();
        }
        for(var ring=0;ring<3;ring++){
            var rp=(elapsed*.00017+ring*.34)%1;
            c.save();c.globalAlpha=(1-rp)*.18*impact;c.strokeStyle=ring===0?"#f2d69a":"#9bc5d5";c.lineWidth=1.5+(1-rp);
            c.beginPath();c.ellipse(500,350,45+rp*210,14+rp*58,0,0,Math.PI*2);c.stroke();c.restore();
        }
        if(glow>0){c.save();c.globalAlpha=glow*.48;c.fillStyle="#e8c77d";c.shadowColor="#e8c77d";c.shadowBlur=30;c.beginPath();c.arc(500,320,90+glow*60,0,Math.PI*2);c.fill();c.restore();}
        if(rebuild>.72)drawGameStone(c,500,330,1.62,clamp((rebuild-.72)*3.5,0,1),time,clamp(1-rebuild,0,1),0);
        if(p>.92){c.save();c.globalAlpha=clamp((p-.92)*12,0,1);c.fillStyle="#f6d79a";c.shadowColor="#f2c56f";c.shadowBlur=12;
            c.beginPath();c.ellipse(479,304,4,2,-.1,0,Math.PI*2);c.fill();c.beginPath();c.ellipse(521,304,4,2,.1,0,Math.PI*2);c.fill();c.restore();}
        c.restore();drawHeart(c,500,515,20,.84+Math.sin(time*.004)*.08);
    }



    function drawGeometry(c,elapsed,time){
        drawArena(c,time);
        var p=clamp(elapsed/4500,0,1),sx=1,sy=1;
        if(p>=.22&&p<.42)sx=1-clamp((p-.22)/.20,0,1)*.985;
        else if(p>=.42&&p<.66){sx=.015+clamp((p-.42)/.24,0,1)*.985;sy=1-clamp((p-.42)/.24,0,1)*.9;}
        else if(p>=.66)sy=.1+clamp((p-.66)/.28,0,1)*.9;
        c.save();c.translate(Math.sin(time*.006)*(1-p)*3,Math.cos(time*.005)*(1-p)*2);
        drawGameStone(c,500,342,1.58,1,time,1,.08,sx,sy);c.restore();
        c.save();c.translate(500,310);c.strokeStyle="rgba(180,204,221,"+(.22+p*.35)+")";c.lineWidth=2;
        c.rotate(time*.00018);c.strokeRect(-155,-95,310,190);
        c.rotate(-time*.00036);c.beginPath();c.ellipse(0,0,190,78,Math.PI/3,0,Math.PI*2);c.stroke();
        c.rotate(time*.00025);c.beginPath();c.ellipse(0,0,110,175,-Math.PI/5,0,Math.PI*2);c.stroke();
        for(var i=0;i<8;i++){var a=i*Math.PI/4+time*.0001,x=Math.cos(a)*220,y=Math.sin(a)*135;c.fillStyle="rgba(198,220,233,.5)";c.fillRect(x-2,y-2,4,4);}
        for(var mote=0;mote<12;mote++){var orbit=time*.00055+mote*Math.PI/6,ox=Math.cos(orbit)*(150+(mote%3)*26),oy=Math.sin(orbit)*(54+(mote%3)*15);
            c.globalAlpha=.3+.3*(.5+.5*Math.sin(time*.003+mote));c.fillStyle=mote%2?"#b8d7eb":"#f1d49a";c.shadowColor=c.fillStyle;c.shadowBlur=8;
            c.beginPath();c.arc(ox,oy,1.8+(mote%3)*.65,0,Math.PI*2);c.fill();}
        c.globalAlpha=1;c.shadowBlur=0;c.restore();
    }



    function drawMemoryPlanet(c, x, y, radius, time, riverAmount, damage) {
        var scale = radius / 235;
        damage = clamp(Number(damage) || 0, 0, 1);
        c.save();
        c.translate(x, y);
        c.scale(scale, scale);

        var moonAngle = time * .000085;
        var moonX = Math.cos(moonAngle) * 306, moonY = Math.sin(moonAngle) * 112;
        c.save();
        c.strokeStyle = "rgba(177,221,226,.18)"; c.lineWidth = 1.4;
        c.beginPath(); c.ellipse(0, 0, 306, 112, 0, 0, Math.PI * 2); c.stroke();
        c.fillStyle = "#8799a0"; c.shadowColor = "rgba(166,220,229,.5)"; c.shadowBlur = 12;
        c.beginPath(); c.arc(moonX, moonY, 8, 0, Math.PI * 2); c.fill();
        c.fillStyle = "rgba(223,238,230,.38)";
        c.beginPath(); c.arc(moonX - 2, moonY - 2, 2.2, 0, Math.PI * 2); c.fill();
        c.restore();

        c.save();
        c.shadowColor = "rgba(89,190,216,.55)";
        c.shadowBlur = 42;
        c.strokeStyle = "rgba(112,211,226,.36)";
        c.lineWidth = 8;
        c.beginPath(); c.arc(0, 0, 235, -.92, 1.92); c.stroke();
        c.restore();

        var ocean = c.createRadialGradient(-77, -91, 12, 8, 8, 285);
        ocean.addColorStop(0, "#76bdc2");
        ocean.addColorStop(.24, "#347f91");
        ocean.addColorStop(.62, "#174c68");
        ocean.addColorStop(1, "#07192e");
        c.fillStyle = ocean;
        c.beginPath(); c.arc(0, 0, 235, 0, Math.PI * 2); c.fill();

        c.save();
        c.beginPath(); c.arc(0, 0, 235, 0, Math.PI * 2); c.clip();
        c.rotate(time * .000018);

        c.fillStyle = "#39764f";
        c.beginPath();
        c.moveTo(-225,-92);
        c.bezierCurveTo(-190,-145,-142,-155,-112,-132);
        c.bezierCurveTo(-84,-112,-91,-84,-62,-71);
        c.bezierCurveTo(-35,-57,-34,-22,-55,-2);
        c.bezierCurveTo(-74,18,-62,43,-88,68);
        c.bezierCurveTo(-113,91,-122,128,-157,126);
        c.bezierCurveTo(-190,124,-206,83,-226,48);
        c.closePath(); c.fill();

        c.fillStyle = "#4b8555";
        c.beginPath();
        c.moveTo(-36,-215);
        c.bezierCurveTo(8,-228,54,-201,76,-177);
        c.bezierCurveTo(101,-153,87,-125,120,-107);
        c.bezierCurveTo(157,-87,191,-111,220,-80);
        c.bezierCurveTo(243,-54,221,-13,195,7);
        c.bezierCurveTo(170,25,154,50,123,44);
        c.bezierCurveTo(94,38,81,12,52,15);
        c.bezierCurveTo(20,18,4,-8,18,-35);
        c.bezierCurveTo(32,-62,5,-84,-17,-103);
        c.bezierCurveTo(-43,-125,-74,-181,-36,-215);
        c.closePath(); c.fill();

        c.fillStyle = "#326c49";
        c.beginPath();
        c.moveTo(-17,88);
        c.bezierCurveTo(15,62,54,76,76,93);
        c.bezierCurveTo(98,112,123,112,139,145);
        c.bezierCurveTo(155,177,128,214,92,229);
        c.bezierCurveTo(47,249,8,221,-8,188);
        c.bezierCurveTo(-23,158,-54,120,-17,88);
        c.closePath(); c.fill();

        c.fillStyle = "rgba(151,168,103,.56)";
        c.beginPath();
        c.moveTo(-185,-95); c.bezierCurveTo(-160,-128,-127,-133,-111,-112);
        c.bezierCurveTo(-126,-82,-150,-61,-181,-57); c.closePath(); c.fill();
        c.beginPath();
        c.moveTo(45,-184); c.bezierCurveTo(79,-192,112,-157,111,-137);
        c.bezierCurveTo(89,-120,65,-128,45,-184); c.closePath(); c.fill();
        c.beginPath();
        c.moveTo(50,121); c.bezierCurveTo(81,118,112,147,118,171);
        c.bezierCurveTo(86,190,63,167,50,121); c.closePath(); c.fill();

        c.strokeStyle = "rgba(151,220,188,.30)";
        c.lineWidth = 2.2;
        c.beginPath();
        c.moveTo(-208,-83); c.bezierCurveTo(-158,-111,-130,-77,-103,-48);
        c.stroke();
        c.beginPath();
        c.moveTo(37,-177); c.bezierCurveTo(89,-157,111,-112,173,-85);
        c.stroke();

        var riverAlpha = clamp(Number(riverAmount) || 0, 0, 1);
        if (riverAlpha > 0) {
            c.save();
            c.globalAlpha = riverAlpha;
            c.lineCap = "round";
            c.strokeStyle = "rgba(9,53,70,.74)";
            c.lineWidth = 9;
            c.beginPath();
            c.moveTo(-166,-99);
            c.bezierCurveTo(-137,-77,-106,-81,-89,-48);
            c.bezierCurveTo(-73,-17,-110,7,-90,35);
            c.bezierCurveTo(-70,62,-41,72,-25,111);
            c.stroke();
            c.strokeStyle = "rgba(114,220,215,.88)";
            c.lineWidth = 3.2;
            c.beginPath();
            c.moveTo(-166,-99);
            c.bezierCurveTo(-137,-77,-106,-81,-89,-48);
            c.bezierCurveTo(-73,-17,-110,7,-90,35);
            c.bezierCurveTo(-70,62,-41,72,-25,111);
            c.stroke();
            c.restore();
        }

        c.fillStyle = "rgba(206,232,224,.62)";
        c.beginPath();
        c.ellipse(-4,-214,70,17,-.08,0,Math.PI*2);
        c.ellipse(18,211,59,13,.08,0,Math.PI*2);
        c.fill();
        c.save();
        c.translate(Math.sin(time * .000045) * 8, Math.cos(time * .000035) * 3);
        c.strokeStyle = "rgba(226,242,241,.27)";
        c.lineCap = "round";
        for (var cloud = 0; cloud < 7; cloud++) {
            var cy = -156 + cloud * 49;
            c.lineWidth = 5 + (cloud % 3) * 2;
            c.beginPath();
            c.moveTo(-220, cy + Math.sin(cloud) * 10);
            c.bezierCurveTo(-110, cy - 23, 8, cy + 22, 118, cy - 3);
            c.bezierCurveTo(164, cy - 14, 199, cy - 9, 225, cy - 19);
            c.stroke();
        }
        c.restore();
        c.save();
        c.globalAlpha = .2 + .08 * Math.sin(time * .001);
        c.strokeStyle = "rgba(213,250,242,.6)"; c.lineWidth = 2;
        for (var glint = 0; glint < 5; glint++) {
            var gx = -135 + ((time * (.018 + glint * .002) + glint * 54) % 270);
            var gy = -95 + glint * 45;
            c.beginPath(); c.moveTo(gx - 13, gy); c.lineTo(gx + 13, gy - 3); c.stroke();
        }
        c.restore();

        var shade = c.createLinearGradient(-230, 0, 230, 0);
        shade.addColorStop(0, "rgba(0,0,0,0)");
        shade.addColorStop(.38, "rgba(0,0,0,.04)");
        shade.addColorStop(.72, "rgba(0,0,0,.28)");
        shade.addColorStop(1, "rgba(0,0,0,.68)");
        c.fillStyle = shade;
        c.fillRect(-240, -240, 480, 480);

        if (damage > 0) {
            var impactGlow = c.createRadialGradient(-164,-160,2,-164,-160,245);
            impactGlow.addColorStop(0, "rgba(255,213,151," + (.75 * damage) + ")");
            impactGlow.addColorStop(.22, "rgba(181,67,39," + (.5 * damage) + ")");
            impactGlow.addColorStop(1, "rgba(31,12,18,0)");
            c.fillStyle = impactGlow;
            c.fillRect(-235,-235,470,470);
            var fissures = [
                [[-165,-160],[-145,-139],[-153,-110],[-120,-87],[-113,-51],[-83,-24]],
                [[-165,-160],[-185,-135],[-181,-106],[-207,-82],[-215,-51]],
                [[-165,-160],[-130,-181],[-105,-190],[-84,-216]],
                [[-165,-160],[-191,-177],[-205,-204]],
                [[-165,-160],[-155,-121],[-168,-95],[-150,-66]]
            ];
            c.save();
            c.globalAlpha = damage;
            c.lineJoin = "round";
            c.strokeStyle = "rgba(39,12,15,.95)";
            c.lineWidth = 6;
            for (var f = 0; f < fissures.length; f++) {
                c.beginPath(); c.moveTo(fissures[f][0][0], fissures[f][0][1]);
                for (var q = 1; q < fissures[f].length; q++) c.lineTo(fissures[f][q][0], fissures[f][q][1]);
                c.stroke();
            }
            c.strokeStyle = "rgba(255,166,91,.74)";
            c.lineWidth = 1.5;
            for (var f2 = 0; f2 < fissures.length; f2++) {
                c.beginPath(); c.moveTo(fissures[f2][0][0], fissures[f2][0][1]);
                for (var q2 = 1; q2 < fissures[f2].length; q2++) c.lineTo(fissures[f2][q2][0], fissures[f2][q2][1]);
                c.stroke();
            }
            c.restore();
        }
        c.restore();

        c.strokeStyle = "rgba(165,229,235,.48)";
        c.lineWidth = 2.3;
        c.beginPath(); c.arc(0,0,234,-1.23,1.4); c.stroke();
        c.restore();
    }

    function drawMemoryWorld(c, elapsed, time) {
        drawSky(c, time, false);
        var p = clamp(elapsed / 7500, 0, 1);
        drawMemoryPlanet(c, 640, 325, 235, time, clamp((p - .12) / .48, 0, 1), 0);
        var sun = c.createRadialGradient(250,110,5,250,110,250);
        sun.addColorStop(0,"rgba(242,220,168,.14)");
        sun.addColorStop(1,"rgba(242,220,168,0)");
        c.fillStyle = sun;
        c.fillRect(0,0,500,390);
    }


    function drawImpactFireAndCrust(c, impact, destruction, time) {
        if (impact <= 0) return;
        // Выброс раскалённой атмосферы: струи огня поднимаются от места удара.
        for (var flame = 0; flame < 7; flame++) {
            var fp = clamp(destruction * 1.55 - flame * .11, 0, 1);
            if (fp <= 0) continue;
            var baseX = 475 + (flame - 3) * 13;
            var baseY = 166 + Math.abs(flame - 3) * 5;
            var sway = Math.sin(time * .006 + flame * 1.7) * (5 + fp * 13);
            var height = 28 + fp * (72 + (flame % 3) * 28);
            c.save();
            c.globalAlpha = (1 - fp * .45) * .78;
            c.lineCap = "round";
            c.strokeStyle = flame % 2 ? "rgba(255,172,87,.48)" : "rgba(255,224,153,.56)";
            c.lineWidth = 3 + (flame % 3) * 1.4;
            c.shadowColor = "#ff693c";
            c.shadowBlur = 16;
            c.beginPath();
            c.moveTo(baseX, baseY);
            c.bezierCurveTo(baseX - sway, baseY - height * .35,
                baseX + sway * 1.8, baseY - height * .72,
                baseX + sway, baseY - height);
            c.stroke();
            c.restore();
        }

        // Большие плиты коры отделяются от шара и летят по отдельным траекториям.
        for (var slab = 0; slab < 13; slab++) {
            var delay = .08 + (slab % 5) * .035;
            var sp = clamp((destruction - delay) / (1 - delay), 0, 1);
            if (sp <= 0) continue;
            var angle = slab * 2.399 + .27;
            var startX = 640 + Math.cos(angle) * 185;
            var startY = 325 + Math.sin(angle) * 150;
            var travel = 24 + sp * (92 + (slab % 4) * 34);
            var sx = startX + Math.cos(angle) * travel;
            var sy = startY + Math.sin(angle) * travel + sp * sp * (22 + (slab % 3) * 13);
            var size = 8 + (slab % 4) * 3;
            c.save();
            c.translate(sx, sy);
            c.rotate(angle + time * (.00045 + (slab % 3) * .00016));
            c.globalAlpha = (1 - sp * .42) * .9;
            c.fillStyle = slab % 3 === 0 ? "#a77b60" : (slab % 2 ? "#526d67" : "#877d6d");
            c.strokeStyle = "rgba(255,183,112,.65)";
            c.lineWidth = 1.4;
            c.shadowColor = "#ff7a42";
            c.shadowBlur = 8;
            c.beginPath();
            c.moveTo(-size, -size * .72);
            c.lineTo(-size * .12, -size * 1.35);
            c.lineTo(size * 1.18, -size * .48);
            c.lineTo(size, size * .72);
            c.lineTo(-size * .55, size);
            c.closePath();
            c.fill();
            c.stroke();
            c.restore();
        }

        // Метеоритные искры пронзают кадр, оставляя короткие светящиеся хвосты.
        for (var ember = 0; ember < 18; ember++) {
            var ep = (destruction * 1.2 + ember * .071 + (time * .00016 * (1 + ember % 4))) % 1;
            var ea = ember * 2.399 + .8;
            var er = 40 + ep * (260 + (ember % 4) * 44);
            var ex = 475 + Math.cos(ea) * er;
            var ey = 166 + Math.sin(ea) * er * .62 + ep * ep * 32;
            var tailX = ex - Math.cos(ea) * (9 + ember % 5 * 3);
            var tailY = ey - Math.sin(ea) * (7 + ember % 4 * 3);
            c.save();
            c.globalAlpha = (1 - ep * .65) * (.28 + impact * .5);
            c.strokeStyle = ember % 3 === 0 ? "#fff0bc" : "#ff9b59";
            c.lineWidth = 1 + (ember % 3) * .7;
            c.shadowColor = "#ff7142";
            c.shadowBlur = 11;
            c.beginPath();
            c.moveTo(tailX, tailY);
            c.lineTo(ex, ey);
            c.stroke();
            c.restore();
        }

        // Пылающий обод атмосферы расширяется вокруг разрушающейся планеты.
        var ringProgress = clamp(destruction * 1.48, 0, 1);
        if (ringProgress > 0) {
            c.save();
            c.globalAlpha = (1 - ringProgress) * .5;
            c.strokeStyle = "rgba(255,157,83,.92)";
            c.lineWidth = 8 - ringProgress * 5;
            c.shadowColor = "#ff633c";
            c.shadowBlur = 26;
            c.beginPath();
            c.ellipse(640, 325, 235 + ringProgress * 160,
                86 + ringProgress * 68, -.18, 0, Math.PI * 2);
            c.stroke();
            c.restore();
        }

        // В месте попадания остаётся раскалённая впадина с пульсирующим краем.
        var craterPulse = .5 + .5 * Math.sin(time * .012);
        c.save();
        c.globalAlpha = impact * (.22 + destruction * .28);
        c.fillStyle = "rgba(25,12,16,.68)";
        c.beginPath();
        c.ellipse(475, 166, 11 + destruction * 35, 7 + destruction * 23, -.28, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = "rgba(255,166,91,.88)";
        c.lineWidth = 2 + craterPulse;
        c.shadowColor = "#ff6238";
        c.shadowBlur = 16;
        c.beginPath();
        c.ellipse(475, 166, 17 + destruction * 39 + craterPulse * 3,
            11 + destruction * 25 + craterPulse * 2, -.28, 0, Math.PI * 2);
        c.stroke();
        c.restore();
    }

    function drawAftermathFireRain(c, time) {
        // Мир продолжает разрушаться: крупные осколки вращаются по разным орбитам.
        for (var chunk = 0; chunk < 10; chunk++) {
            var orbit = time * (.00009 + (chunk % 4) * .000035) + chunk * 2.399;
            var radius = 145 + (chunk % 5) * 31 + Math.sin(time * .001 + chunk) * 13;
            var x = 640 + Math.cos(orbit) * radius;
            var y = 325 + Math.sin(orbit) * radius * .43;
            var size = 7 + (chunk % 4) * 3;
            c.save();
            c.translate(x, y);
            c.rotate(orbit * .7 + time * .0006);
            c.fillStyle = chunk % 2 ? "#626d65" : "#927965";
            c.strokeStyle = "rgba(255,173,104,.48)";
            c.lineWidth = 1.3;
            c.shadowColor = "#ff7548";
            c.shadowBlur = 7;
            c.beginPath();
            c.moveTo(-size, -size * .5);
            c.lineTo(-size * .2, -size * 1.1);
            c.lineTo(size * 1.2, -size * .3);
            c.lineTo(size * .55, size);
            c.lineTo(-size * .7, size * .65);
            c.closePath();
            c.fill();
            c.stroke();
            c.restore();
        }

        // Отдельные горящие частицы пересекают поле зрения, словно дождь из обломков.
        for (var rain = 0; rain < 16; rain++) {
            var phase = (time * (.000055 + (rain % 5) * .000013) + rain * .137) % 1;
            var x = (rain * 113 + phase * 1160) % 1120 - 60;
            var y = -25 + phase * 680;
            c.save();
            c.globalAlpha = (1 - phase * .55) * (.3 + (rain % 3) * .12);
            c.strokeStyle = rain % 3 === 0 ? "#ffe2a6" : "#ff8b55";
            c.lineWidth = 1.2 + (rain % 3) * .55;
            c.shadowColor = "#ff5e39";
            c.shadowBlur = 10;
            c.beginPath();
            c.moveTo(x - 9, y - 15);
            c.lineTo(x + 2, y + 3);
            c.stroke();
            c.restore();
        }

        // Тонкие разряды проходят сквозь пепельное облако.
        for (var arc = 0; arc < 3; arc++) {
            var ax = 480 + arc * 145 + Math.sin(time * .0015 + arc) * 28;
            var ay = 110 + arc * 70;
            var pulse = .5 + .5 * Math.sin(time * .004 + arc * 2);
            c.save();
            c.globalAlpha = .12 + pulse * .16;
            c.strokeStyle = "#ffb17a";
            c.lineWidth = 1.4;
            c.shadowColor = "#ff784b";
            c.shadowBlur = 9;
            c.beginPath();
            c.moveTo(ax, ay);
            c.lineTo(ax + 11, ay + 15);
            c.lineTo(ax - 4, ay + 28);
            c.lineTo(ax + 15, ay + 43);
            c.stroke();
            c.restore();
        }
    }

    function drawStarImpact(c, elapsed, time) {
        var p = clamp(elapsed / 7400, 0, 1);
        var flight = clamp(p / .52, 0, 1);
        var ease = 1 - Math.pow(1 - flight, 3);
        var impact = clamp((p - .48) / .075, 0, 1);
        var destruction = clamp((p - .54) / .42, 0, 1);
        var impactX = 475, impactY = 166;
        var starX = 112 + 363 * ease;
        var starY = -150 + 316 * ease;
        var shake = impact * (1 - destruction * .35) * (8 + 5 * Math.sin(time * .055));

        drawSky(c, time, false);
        c.save();
        c.translate(Math.sin(time * .047) * shake, Math.cos(time * .053) * shake * .58);

        // Планета постепенно теряет свет и покрывается разломами.
        c.save();
        c.globalAlpha = 1 - destruction * .63;
        drawMemoryPlanet(c, 640, 325, 235, time, 1, Math.max(impact * .85, destruction));
        c.restore();

        // Маленький обычный камень лежит прямо у русла древней реки.
        // Фрагмент падающей Звезды направляется именно в него.
        var originPebbleX = 552, originPebbleY = 280;
        var fragmentProgress = clamp((p - .555) / .28, 0, 1);
        drawOrdinaryPebble(c, originPebbleX, originPebbleY, 12.5,
            clamp((fragmentProgress - .68) / .32, 0, 1), time, .98);

        // До столкновения звезда видна издалека, затем резко ускоряется к поверхности.
        if (flight < 1) {
            var tailFade = 1 - clamp((p - .45) / .075, 0, 1);
            c.save();
            c.globalAlpha = tailFade;
            c.lineCap = "round";
            c.strokeStyle = "rgba(255,221,157,.28)";
            c.lineWidth = 28;
            c.shadowColor = "#ffb75d";
            c.shadowBlur = 35;
            c.beginPath();
            c.moveTo(starX - 185, starY - 235);
            c.lineTo(starX, starY);
            c.stroke();

            for (var tail = 0; tail < 9; tail++) {
                var tx = starX - tail * (13 + ease * 4);
                var ty = starY - tail * (18 + ease * 5);
                c.globalAlpha = tailFade * (1 - tail / 10) * .78;
                c.fillStyle = tail % 3 === 0 ? "#fff6d8" : (tail % 2 ? "#ffc16b" : "#ff784f");
                c.shadowColor = c.fillStyle;
                c.shadowBlur = 18;
                c.beginPath();
                c.arc(tx, ty, 8 - tail * .55, 0, Math.PI * 2);
                c.fill();
            }
            c.globalAlpha = tailFade;
            drawOrdinaryStar(c, starX, starY, 15 + ease * 23, time, tailFade);
            c.restore();
        }

        // Один раскалённый осколок отделяется от обычной Звезды и входит в камень.
        if (fragmentProgress > 0 && fragmentProgress < 1) {
            var fragmentEase = fragmentProgress * fragmentProgress * (3 - 2 * fragmentProgress);
            var fragmentX = impactX + 8 + (originPebbleX - impactX - 8) * fragmentEase;
            var fragmentY = impactY + 10 + (originPebbleY - impactY - 10) * fragmentEase;
            c.save();
            c.translate(fragmentX, fragmentY);
            c.rotate(-.7 + fragmentProgress * 1.1);
            c.globalAlpha = 1 - fragmentProgress * .18;
            c.shadowColor = "#ffbf62";
            c.shadowBlur = 18;
            c.fillStyle = "#fff0ad";
            c.beginPath();
            c.moveTo(-3, 8);
            c.lineTo(-1, -9);
            c.lineTo(4, -2);
            c.lineTo(3, 8);
            c.closePath();
            c.fill();
            c.restore();
        }

        // При ударе возникает ослепительное ядро, но вспышка короткая.
        if (impact > 0) {
            var blastRadius = 34 + destruction * 330;
            c.save();
            c.globalAlpha = (1 - destruction * .38) * .82;
            var blast = c.createRadialGradient(impactX, impactY, 2, impactX, impactY, blastRadius);
            blast.addColorStop(0, "rgba(255,250,218,.98)");
            blast.addColorStop(.12, "rgba(255,204,117,.88)");
            blast.addColorStop(.38, "rgba(238,91,48,.46)");
            blast.addColorStop(1, "rgba(210,53,38,0)");
            c.fillStyle = blast;
            c.fillRect(impactX - blastRadius, impactY - blastRadius, blastRadius * 2, blastRadius * 2);
            c.restore();

            // Несколько ударных волн проходят по поверхности и за пределы планеты.
            for (var wave = 0; wave < 6; wave++) {
                var wp = clamp(destruction * 1.35 - wave * .13, 0, 1);
                if (wp <= 0) continue;
                c.save();
                c.globalAlpha = (1 - wp) * .72;
                c.strokeStyle = wave % 2 ? "rgba(255,218,156,.78)" : "rgba(255,111,68,.86)";
                c.lineWidth = 5 - wp * 3;
                c.shadowColor = "#ff8b4e";
                c.shadowBlur = 24 * (1 - wp);
                c.beginPath();
                c.ellipse(impactX, impactY, 18 + wp * (250 + wave * 28),
                    12 + wp * (142 + wave * 15), -.27, 0, Math.PI * 2);
                c.stroke();
                c.restore();
            }

            // Сеть глубоких трещин расползается от точки попадания по всей планете.
            var cracks = [
                [[-165,-159],[-132,-137],[-140,-105],[-104,-80],[-96,-43],[-63,-17],[-45,20]],
                [[-165,-159],[-196,-130],[-188,-96],[-222,-68],[-226,-29]],
                [[-165,-159],[-129,-187],[-95,-192],[-73,-225]],
                [[-165,-159],[-187,-183],[-214,-207],[-230,-239]],
                [[-165,-159],[-159,-117],[-178,-91],[-164,-57],[-190,-28]],
                [[-165,-159],[-110,-148],[-79,-125],[-39,-132],[2,-111]],
                [[-165,-159],[-137,-111],[-109,-89],[-85,-53],[-46,-40]],
                [[-165,-159],[-202,-151],[-232,-128],[-252,-98]],
                [[-165,-159],[-151,-193],[-136,-218],[-119,-246]],
                [[-165,-159],[-118,-171],[-87,-177],[-54,-202]]
            ];
            c.save();
            c.globalAlpha = impact * (.55 + destruction * .45);
            c.lineJoin = "round";
            c.lineCap = "round";
            c.strokeStyle = "rgba(30,10,12,.98)";
            c.lineWidth = 8;
            for (var crack = 0; crack < cracks.length; crack++) {
                c.beginPath();
                c.moveTo(640 + cracks[crack][0][0], 325 + cracks[crack][0][1]);
                for (var part = 1; part < cracks[crack].length; part++) {
                    c.lineTo(640 + cracks[crack][part][0], 325 + cracks[crack][part][1]);
                }
                c.stroke();
            }
            c.strokeStyle = "rgba(255,145,78,.82)";
            c.lineWidth = 2.1;
            c.shadowColor = "#ff693e";
            c.shadowBlur = 12;
            for (var hot = 0; hot < cracks.length; hot++) {
                c.beginPath();
                c.moveTo(640 + cracks[hot][0][0], 325 + cracks[hot][0][1]);
                for (var hotPart = 1; hotPart < cracks[hot].length; hotPart++) {
                    c.lineTo(640 + cracks[hot][hotPart][0], 325 + cracks[hot][hotPart][1]);
                }
                c.stroke();
            }
            c.restore();

            // Целые фрагменты коры вырывает наружу, а мелкая пыль расходится кольцом.
            for (var debris = 0; debris < 34; debris++) {
                var delay = (debris % 7) * .045;
                var dp = clamp((destruction - delay) / (1 - delay), 0, 1);
                if (dp <= 0) continue;
                var angle = debris * 2.399 + .4;
                var distance = 28 + dp * (105 + (debris % 6) * 25);
                var dx = 640 + Math.cos(angle) * distance;
                var dy = 325 + Math.sin(angle) * distance * .72;
                var size = 3 + (debris % 5) * 1.7;
                c.save();
                c.translate(dx, dy);
                c.rotate(angle + time * (.00035 + (debris % 4) * .00012));
                c.globalAlpha = (1 - dp * .62) * (.8 - (debris % 3) * .12);
                c.fillStyle = debris % 4 === 0 ? "#e5aa73" : (debris % 2 ? "#667d71" : "#9c927d");
                c.strokeStyle = "rgba(255,210,151,.55)";
                c.lineWidth = 1.2;
                c.beginPath();
                c.moveTo(-size, -size * .55);
                c.lineTo(size * .25, -size * 1.2);
                c.lineTo(size * 1.25, -size * .2);
                c.lineTo(size * .5, size);
                c.lineTo(-size * .8, size * .5);
                c.closePath();
                c.fill();
                c.stroke();
                c.restore();
            }

            // Дополнительные слои: огонь в атмосфере, крупные плиты коры и метеоритный дождь.
            drawImpactFireAndCrust(c, impact, destruction, time);

            // Волна разрушения уходит за пределы кадра.
            var worldWave = clamp(destruction * 1.6, 0, 1);
            if (worldWave > 0) {
                c.save();
                c.globalAlpha = (1 - worldWave) * .48;
                c.strokeStyle = "rgba(255,190,126,.86)";
                c.lineWidth = 7 - worldWave * 4;
                c.shadowColor = "#ff7547";
                c.shadowBlur = 25;
                c.beginPath();
                c.arc(impactX, impactY, 35 + worldWave * 760, 0, Math.PI * 2);
                c.stroke();
                c.restore();
            }
        }

        // Короткое бело-золотое свечение в момент контакта.
        var flash = clamp(1 - Math.abs(p - .525) * 24, 0, 1);
        if (flash > 0) {
            c.save();
            c.globalAlpha = flash * .7;
            c.fillStyle = "#fff0c8";
            c.fillRect(0, 0, 1000, 600);
            c.restore();
        }

        // Кинематографические подписи подчеркивают момент падения и его последствия.
        var captionAlpha = p < .48 ? clamp(p * 4, 0, 1) : clamp((1 - p) * 4.5, 0, 1);
        if (captionAlpha > 0) {
            c.save();
            c.globalAlpha = captionAlpha * .9;
            c.textAlign = "center";
            c.font = "900 19px Arial";
            c.fillStyle = "#f3e7c9";
            c.shadowColor = "#f2b66f";
            c.shadowBlur = 16;
            c.fillText(p < .48 ? "А ПОТОМ ПОЯВИЛАСЬ ЗВЕЗДА..." : "ОДИН УДАР. ЦЕЛЫЙ МИР.", 500, 70);
            c.restore();
        }
        c.restore();
    }

    function drawStarAftermath(c, elapsed, time) {
        drawSky(c, time, true);
        // От планеты осталась обожжённая, тусклая масса и пояс разлетающихся обломков.
        c.save();
        c.globalAlpha = .28;
        drawMemoryPlanet(c, 640, 325, 235, time, .45, 1);
        c.restore();

        var pulse = .5 + .5 * Math.sin(time * .0014);
        var haze = c.createRadialGradient(475, 166, 12, 475, 166, 390);
        haze.addColorStop(0, "rgba(255,151,82," + (.22 + pulse * .08) + ")");
        haze.addColorStop(.35, "rgba(172,67,48,.12)");
        haze.addColorStop(1, "rgba(20,15,22,0)");
        c.fillStyle = haze;
        c.fillRect(65, 0, 820, 600);

        // После гибели планеты остался тот самый камень с фрагментом внутри.
        // Тёплое ядро принадлежит обычной Звезде, а не Путеводной Звезде.
        drawOrdinaryPebble(c, 552, 280, 17, 1, time, 1);

        for (var i = 0; i < 42; i++) {
            var orbit = time * (.000035 + (i % 5) * .000009) + i * 2.399;
            var radiusX = 88 + (i % 7) * 29 + Math.sin(time * .0007 + i) * 7;
            var radiusY = 48 + (i % 6) * 18;
            var x = 640 + Math.cos(orbit) * radiusX;
            var y = 325 + Math.sin(orbit) * radiusY;
            var size = 1.5 + (i % 5) * 1.15;
            c.save();
            c.translate(x, y);
            c.rotate(orbit + time * .0002);
            c.globalAlpha = .35 + .35 * (.5 + .5 * Math.sin(time * .0018 + i));
            c.fillStyle = i % 4 === 0 ? "#e7a36a" : (i % 2 ? "#667c78" : "#b29a7a");
            c.beginPath();
            c.moveTo(-size, -size * .5);
            c.lineTo(size * .8, -size);
            c.lineTo(size * 1.2, size * .45);
            c.lineTo(-size * .4, size);
            c.closePath();
            c.fill();
            c.restore();
        }
        drawAftermathFireRain(c, time);
        c.save();
        c.globalAlpha = .22 + pulse * .12;
        c.strokeStyle = "#ff9a61";
        c.lineWidth = 2;
        c.shadowColor = "#ff603d";
        c.shadowBlur = 13;
        c.beginPath();
        c.ellipse(640, 325, 250 + pulse * 8, 92 + pulse * 5, -.18, 0, Math.PI * 2);
        c.stroke();
        c.restore();
    }


    function drawRiver(c, time) {
        // Камера находится под водой: видны течение, речное дно и окатанная галька.
        var water = c.createLinearGradient(0, 0, 0, 600);
        water.addColorStop(0, "#5ba7a6");
        water.addColorStop(.32, "#286d7c");
        water.addColorStop(1, "#092b3c");
        c.fillStyle = water;
        c.fillRect(0, 0, 1000, 600);

        for (var ray = 0; ray < 7; ray++) {
            var x = 70 + ray * 145;
            c.save();
            c.globalAlpha = .08 + .025 * Math.sin(time * .0006 + ray);
            var beam = c.createLinearGradient(x, 0, x + 120, 470);
            beam.addColorStop(0, "rgba(220,255,231,.72)");
            beam.addColorStop(1, "rgba(220,255,231,0)");
            c.fillStyle = beam;
            c.beginPath();
            c.moveTo(x, 0); c.lineTo(x + 54, 0);
            c.lineTo(x + 180, 465); c.lineTo(x + 72, 465);
            c.closePath(); c.fill();
            c.restore();
        }

        c.save();
        c.lineCap = "round";
        for (var flow = 0; flow < 18; flow++) {
            var fx = (flow * 71 + time * (.012 + (flow % 3) * .003)) % 1100 - 50;
            var fy = 95 + (flow * 37) % 390;
            c.strokeStyle = "rgba(191,239,224," + (.09 + (flow % 4) * .025) + ")";
            c.lineWidth = flow % 5 === 0 ? 3 : 1.4;
            c.beginPath();
            c.moveTo(fx, fy);
            c.bezierCurveTo(fx + 25, fy + 13, fx - 17, fy + 31, fx + 29, fy + 48);
            c.stroke();
        }
        c.restore();

        var bed = c.createLinearGradient(0, 450, 0, 600);
        bed.addColorStop(0, "rgba(83,93,76,0)");
        bed.addColorStop(.28, "#556451");
        bed.addColorStop(1, "#283b34");
        c.fillStyle = bed;
        c.beginPath();
        c.moveTo(0, 495);
        c.bezierCurveTo(180, 466, 275, 526, 430, 493);
        c.bezierCurveTo(625, 454, 775, 530, 1000, 482);
        c.lineTo(1000, 600); c.lineTo(0, 600); c.closePath();
        c.fill();
        for(var bubble=0;bubble<24;bubble++){
            var bp=(time*(.000025+(bubble%5)*.000006)+bubble*.071)%1;
            var bx=(bubble*83+Math.sin(time*.001+bubble)*18)%1000,by=570-bp*560;
            c.save();c.globalAlpha=(1-bp)*.28;c.strokeStyle="rgba(206,246,237,.78)";c.lineWidth=1+(bubble%3)*.45;
            c.beginPath();c.arc(bx,by,2+(bubble%3),0,Math.PI*2);c.stroke();c.restore();
        }
        for(var caustic=0;caustic<8;caustic++){var cx=(caustic*151+time*.025)%1120-60,cy=120+caustic*43+Math.sin(time*.001+caustic)*9;
            c.strokeStyle="rgba(207,248,231,.12)";c.lineWidth=2;c.beginPath();c.moveTo(cx-28,cy);c.quadraticCurveTo(cx,cy-9,cx+32,cy+2);c.stroke();}

        for (var rock = 0; rock < 18; rock++) {
            var rx = (rock * 137 + 29) % 1000;
            var ry = 515 + (rock * 19) % 79;
            var rw = 9 + (rock % 5) * 5;
            c.fillStyle = rock % 2 ? "rgba(111,116,94,.85)" : "rgba(77,91,78,.9)";
            c.beginPath();
            c.ellipse(rx, ry, rw, rw * .45, (rock % 3 - 1) * .12, 0, Math.PI * 2);
            c.fill();
            c.strokeStyle = "rgba(203,218,183,.13)";
            c.lineWidth = 1;
            c.stroke();
        }

        c.save();
        c.shadowColor = "rgba(0,0,0,.6)";
        c.shadowBlur = 18;
        c.fillStyle = "#706f63";
        c.strokeStyle = "rgba(210,205,177,.55)";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(486, 535); c.lineTo(496, 514); c.lineTo(520, 508);
        c.lineTo(540, 523); c.lineTo(536, 543); c.lineTo(506, 549);
        c.closePath(); c.fill(); c.stroke();
        c.restore();
        c.fillStyle = "rgba(211,238,218,.36)";
        c.beginPath(); c.ellipse(506, 520, 8, 3, -.35, 0, Math.PI * 2); c.fill();
    }

    function drawReturn(c, elapsed, time) {
        drawArena(c,time);
        var p=clamp(elapsed/2400,0,1);
        drawGameStone(c,500,340,1.62,1,time,.65*(1-p),.22*(1-p));
        c.save();
        c.globalAlpha=p*.25;
        c.fillStyle="#e5c781";
        c.shadowColor="#e5c781"; c.shadowBlur=30;
        c.beginPath();c.arc(500,330,90+p*65,0,Math.PI*2);c.fill();
        c.restore();
        drawHeart(c,500,515,20,.8);
    }

    function drawEndingAlone(c, elapsed, time) {
        drawArena(c,time);
        var p=clamp(elapsed/7200,0,1);
        var morph=clamp(p/.46,0,1);
        var bodyAlpha=1-morph;
        if(bodyAlpha>.01){
            drawGameStone(c,500+p*12,340-p*70,1.62*(1-morph*.82),bodyAlpha,time,1-morph,clamp(morph,0,1));
        }

        // Прайм плавно сжимается до обычного маленького камня, а не исчезает телепортацией.
        var travel=clamp((p-.34)/.66,0,1);
        var pebbleX=500+travel*530;
        var pebbleY=340-travel*215+Math.sin(time*.004)*(1-travel)*4;
        var pebbleAlpha=clamp((p-.34)/.18,0,1)*(1-clamp((travel-.76)/.24,0,1));
        var pebbleSize=22*(1-travel*.84);
        drawOrdinaryPebble(c,pebbleX,pebbleY,pebbleSize,.24,time,pebbleAlpha);

        if(pebbleAlpha>.02){
            c.save();
            c.globalAlpha=pebbleAlpha*.36;
            c.strokeStyle="rgba(238,204,143,.85)";
            c.lineWidth=1.5;
            c.beginPath();
            c.moveTo(pebbleX-44*(1-travel*.35),pebbleY+17);
            c.quadraticCurveTo(pebbleX-20,pebbleY+5,pebbleX-5,pebbleY);
            c.stroke();
            for(var ring=0;ring<2;ring++){
                var rp=(travel+ring*.24)%1;
                c.globalAlpha=pebbleAlpha*(1-rp)*.2;
                c.beginPath();
                c.ellipse(pebbleX,pebbleY,12+rp*34,7+rp*19,0,0,Math.PI*2);
                c.stroke();
            }
            c.restore();
        }
        for(var i=0;i<12;i++){
            var a=i*2.399+time*.00012;
            var radius=30+p*90;
            c.fillStyle="rgba(211,192,145,"+(1-p)*.6+")";
            c.beginPath();c.arc(500+Math.cos(a)*radius,340+Math.sin(a)*radius*.7,2,0,Math.PI*2);c.fill();
        }
        drawHeart(c,500,515,18,.65);
    }
    function drawStarArrival(c,elapsed,time){
        drawArena(c,time);
        var p=clamp(elapsed/3600,0,1),approach=p*p*(3-2*p);
        // Путеводная Звезда входит со стороны арены и останавливается рядом с сердцем игрока.
        var curve=Math.sin(p*Math.PI)*22,starX=620+approach*42,starY=382+approach*92-curve+Math.sin(time*.0017)*4;
        var stoneReact=Math.sin(time*.0021)*2.5+approach*3;
        c.save();
        c.translate(500,342);
        c.rotate(-.014*approach+Math.sin(time*.0013)*.008);
        c.translate(-500,-342);
        drawGameStone(c,500+stoneReact,342+Math.sin(time*.0016)*2,1.58,1,time,.58,.12,
            1+.004*Math.sin(time*.002),1-.006*Math.sin(time*.002));
        c.restore();

        // Свет Звезды постепенно окрашивает Прайма и пространство вокруг них.
        var starGlow=c.createRadialGradient(starX,starY,2,starX,starY,190);
        starGlow.addColorStop(0,"rgba(125,215,255,.22)");
        starGlow.addColorStop(1,"rgba(125,215,255,0)");
        c.fillStyle=starGlow;c.fillRect(starX-195,starY-195,390,390);

        for(var trail=0;trail<9;trail++){
            c.save();c.globalAlpha=(1-trail/9)*.42;c.fillStyle=trail%2?"#8bdfff":"#cbbfff";
            c.shadowColor=c.fillStyle;c.shadowBlur=14;
            c.beginPath();c.arc(starX-trail*12,starY+trail*6,4.5-trail*.34,0,Math.PI*2);c.fill();c.restore();
        }
        drawStarFigure(c,starX,starY,32+Math.sin(time*.004)*2.2,time);

        // Два тонких кольца вращаются вокруг Звезды в разных направлениях.
        for(var orbit=0;orbit<2;orbit++){
            c.save();c.translate(starX,starY);c.rotate(time*(orbit?-.0008:.00055));
            c.globalAlpha=.23+approach*.16;c.strokeStyle=orbit?"#cbbfff":"#8bdfff";
            c.lineWidth=orbit?1:1.8;c.beginPath();
            c.ellipse(0,0,55+orbit*13,24+orbit*8,0,0,Math.PI*2);c.stroke();c.restore();
        }
        for(var spark=0;spark<8;spark++){
            var a=time*.0012+spark*Math.PI/4,rad=42+Math.sin(time*.003+spark)*8;
            c.globalAlpha=.4;c.fillStyle=spark%2?"#c7efff":"#c7caff";
            c.beginPath();c.arc(starX+Math.cos(a)*rad,starY+Math.sin(a)*rad*.58,1.8+(spark%3)*.5,0,Math.PI*2);c.fill();
        }
        c.globalAlpha=1;
        drawHeart(c,500,515,18*(1+Math.sin(time*.008)*.06),.66);
    }



    function drawEndingTogether(c, elapsed, time) {
        drawArena(c,time);
        var p=clamp(elapsed/5400,0,1);
        var stoneX=492+Math.sin(p*Math.PI)*9;
        var stoneY=340+Math.sin(time*.003)*2.5;
        var starX=650+Math.sin(time*.0015)*5;
        var starY=470+Math.sin(time*.0022)*4;

        // Это прощание, а не исчезновение: Камень остаётся на месте до начала ухода.
        c.save();
        c.translate(stoneX,stoneY);
        c.rotate(.018+Math.sin(time*.0011)*.012);
        c.translate(-stoneX,-stoneY);
        drawGameStone(c,stoneX,stoneY,1.58,1,time,.35,.08);
        c.restore();
        drawStarFigure(c,starX,starY,30+Math.sin(time*.006)*2,time);

        // Между ними остаётся мягкая связь из света.
        c.save();
        c.globalAlpha=.18+.08*Math.sin(time*.002);
        c.strokeStyle="rgba(176,218,237,.74)";c.lineWidth=1.5;
        c.setLineDash([6,10]);
        c.beginPath();c.moveTo(stoneX+70,stoneY-8);c.quadraticCurveTo(575,250,starX-35,starY+2);c.stroke();
        c.setLineDash([]);
        c.restore();

        for(var spark=0;spark<12;spark++){
            var a=time*.0008+spark*2.399,dist=34+((time*.028+spark*19)%72);
            c.globalAlpha=.28;c.fillStyle=spark%2?"#9de2ff":"#c8c9ff";
            c.beginPath();c.arc(570+Math.cos(a)*dist,310+Math.sin(a)*dist*.7,1.5+(spark%3)*.55,0,Math.PI*2);c.fill();
        }
        c.globalAlpha=1;
        drawHeart(c,500,515,18*(1+Math.sin(time*.008)*.06),.65);
    }

    function drawStarLaugh(c, elapsed, time) {
        drawArena(c,time);
        var pulse=1+Math.sin(time*.008)*.12,centerX=650,centerY=470;
        for(var ring=0;ring<3;ring++){
            var rp=(time*.00135+ring*.34)%1;
            c.save();c.globalAlpha=(1-rp)*.32;c.strokeStyle=ring===1?"#c9c1ff":"#9de4ff";
            c.lineWidth=2-rp*.7;c.shadowColor="#8bdfff";c.shadowBlur=9;
            c.beginPath();c.ellipse(centerX,centerY,34+rp*130,20+rp*76,0,0,Math.PI*2);c.stroke();c.restore();
        }
        drawStarFigure(c,centerX+Math.sin(time*.004)*3,centerY+Math.sin(time*.009)*5,30*pulse,time);
        for(var i=0;i<10;i++){
            var a=i*Math.PI/5+time*.0014,rad=54+Math.sin(time*.004+i)*8;
            c.save();c.globalAlpha=.38+.25*Math.sin(time*.005+i);
            c.fillStyle=i%2?"#b5eaff":"#c9c5ff";c.shadowColor=c.fillStyle;c.shadowBlur=10;
            c.beginPath();c.arc(centerX+Math.cos(a)*rad,centerY+Math.sin(a)*rad*.62,2.1+(i%3)*.45,0,Math.PI*2);c.fill();c.restore();
        }
        // Короткие световые штрихи подчёркивают смех, не превращая кадр во вспышку.
        for(var ray=0;ray<8;ray++){
            var a=ray*Math.PI/4+time*.0005;
            c.globalAlpha=.18+.12*(.5+.5*Math.sin(time*.012+ray));
            c.strokeStyle="#d8f3ff";c.lineWidth=1.2;
            c.beginPath();c.moveTo(centerX+Math.cos(a)*70,centerY+Math.sin(a)*40);
            c.lineTo(centerX+Math.cos(a)*90,centerY+Math.sin(a)*54);c.stroke();
        }
        c.globalAlpha=1;
    }

    function drawFinalRemnant(c, elapsed, time) {
        var p=clamp(elapsed/3400,0,1);
        if(!spared){
            // В одиночной концовке маленький камень продолжает путь через другие измерения.
            drawSky(c,time,true);
            var x=180+p*1080;
            var y=500-p*430+Math.sin(time*.002)*5;
            var alpha=1-clamp((p-.62)/.38,0,1);
            drawOrdinaryPebble(c,x,y,18*(1-p*.82),.18,time,alpha);
            c.save();
            c.globalAlpha=alpha*.48;
            c.strokeStyle="rgba(239,204,143,.78)";
            c.lineWidth=1.4;
            c.beginPath();c.moveTo(x-72*(1-p*.35),y+28);c.quadraticCurveTo(x-26,y+8,x-5,y);c.stroke();
            for(var ring=0;ring<3;ring++){
                var rp=(p+ring*.29)%1;
                c.globalAlpha=alpha*(1-rp)*.24;
                c.beginPath();c.ellipse(x,y,18+rp*68,10+rp*38,0,0,Math.PI*2);c.stroke();
            }
            c.restore();
        }else{
            // В ветке с помощью Звезды Камень уходит отдельно, оставляя короткий последний кадр.
            drawArena(c,time);
            var x2=850-p*560;
            var y2=210+p*210;
            var alpha2=1-p;
            drawOrdinaryPebble(c,x2,y2,18*(1-p*.58),.16,time,alpha2);
            c.save();
            c.globalAlpha=alpha2*.28;
            c.strokeStyle="rgba(229,198,142,.75)";
            c.lineWidth=1.2;
            c.beginPath();c.moveTo(x2+42,y2-15);c.lineTo(x2+8,y2);c.stroke();
            c.restore();
        }
        if(p>.82){
            c.save();
            c.globalAlpha=clamp((p-.82)*5.5,0,1);
            c.fillStyle="#000";
            c.fillRect(0,0,1000,600);
            c.restore();
        }
    }
    function drawPortal(c, elapsed, time) {
        drawArena(c,time);
        var isDepartureCut = !!(current && current.kind==="cut");
        // На реплике портал уже открыт, но герои ещё не начали уходить.
        // Таймер самого ухода начинается с момента перехода от реплики к кат-сцене.
        // Время, потраченное игроком на чтение диалога, не должно пропускать анимацию портала.
        var departureElapsed = isDepartureCut ? Math.max(0, time - startedAt) : 0;
        var p = isDepartureCut ? clamp(departureElapsed/4500,0,1) : 0;
        var open = isDepartureCut ? (.32 + .68*clamp(p/.42,0,1)) : 1;
        var r = 28 + open*152;

        // Портал рисуется позади персонажей.
        c.save();
        c.translate(650,300);
        c.rotate(time*.00016);
        c.strokeStyle="rgba(105,203,255,.82)";c.lineWidth=5;
        c.shadowColor="#70d8ff";c.shadowBlur=24;
        c.beginPath();c.ellipse(0,0,r*.58,r,0,0,Math.PI*2);c.stroke();
        c.strokeStyle="rgba(190,190,255,.78)";c.lineWidth=2;
        c.beginPath();c.ellipse(0,0,r*.43,r*.84,0,0,Math.PI*2);c.stroke();
        c.strokeStyle="rgba(196,235,255,.45)";c.lineWidth=1.4;
        for(var rune=0;rune<12;rune++){
            var ra=rune*Math.PI/6+time*.0008,rx=Math.cos(ra)*r*.77,ry=Math.sin(ra)*r*.88;
            c.beginPath();c.moveTo(rx-4,ry);c.lineTo(rx+4,ry);c.stroke();
        }
        c.restore();

        // Путеводная Звезда и игрок плавно входят в портал с правой стороны.
        var travel = p*p*(3-2*p);
        var starX = 662 - travel*12;
        var starY = 470 - travel*172 + Math.sin(time*.006)*2;
        var heartX = 555 + travel*95;
        var heartY = 498 - travel*194;
        if(p < .96){
            drawStarFigure(c,starX,starY,22+Math.sin(time*.005)*1.5,time);
            drawHeart(c,heartX,heartY,17*(1-travel*.28),1-travel*.78);
        }

        // А Камень уходит в противоположную сторону: он не телепортируется и не исчезает на месте.
        var leave = travel;
        var stoneX = 492 - leave*760;
        var stoneY = 342 + leave*72 + Math.sin(time*.009)*3.2*(1-leave*.45);
        var turn = clamp(p/.18,0,1);
        var fade = clamp((p-.78)/.22,0,1);
        var stoneAlpha = 1-fade;
        var stoneScale = 1.55*(1-leave*.12);
        if(stoneX > -170 && stoneAlpha > .01){
            // Тень отделяется от тела по мере удаления от камеры.
            c.save();
            c.globalAlpha=stoneAlpha*(1-leave)*.36;
            c.fillStyle="#05070c";
            c.beginPath();c.ellipse(stoneX,474-leave*45,72*(1-leave*.35),13*(1-leave*.45),0,0,Math.PI*2);c.fill();
            c.restore();

            // Короткое покачивание и наклон создают ощущение тяжёлого шага/скольжения.
            c.save();
            c.translate(stoneX,stoneY);
            c.rotate(.035 + turn*.09 + Math.sin(time*.012)*.018*(1-leave));
            c.translate(-stoneX,-stoneY);
            drawGameStone(c,stoneX,stoneY,stoneScale,stoneAlpha,time,.18*(1-leave),.08*(1-leave));
            c.restore();

            // Пыль и небольшие камешки остаются за ним, постепенно оседая.
            for(var dust=0;dust<12;dust++){
                var dp=(time*.00042+dust*.083)%1;
                var dx=stoneX+35+dp*92;
                var dy=stoneY+55+Math.sin(time*.006+dust)*8+dp*dp*30;
                c.save();c.globalAlpha=(1-dp)*stoneAlpha*.4;
                c.fillStyle=dust%3===0?"#e0bd88":"#888579";
                c.beginPath();c.arc(dx,dy,1.5+(dust%3)*.7,0,Math.PI*2);c.fill();
                c.restore();
            }
        }

        // Световые потоки затягивают Путеводную Звезду и сердце внутрь портала.
        for(var portalSpark=0;portalSpark<18;portalSpark++){
            var pa=portalSpark*Math.PI/9+time*.0014;
            var pr=34+open*112+Math.sin(time*.003+portalSpark)*7;
            c.save();c.globalAlpha=.22+.2*(.5+.5*Math.sin(time*.004+portalSpark));
            c.fillStyle=portalSpark%2?"#a4e7ff":"#c8caff";
            c.shadowColor=c.fillStyle;c.shadowBlur=8;
            c.beginPath();c.arc(650+Math.cos(pa)*pr*.58,300+Math.sin(pa)*pr,1.8+(portalSpark%3)*.45,0,Math.PI*2);c.fill();
            c.restore();
        }
        // Кольцо портала слегка сжимается, когда Путеводная Звезда и сердце проходят сквозь него.
        if(p>.48){
            c.save();c.globalAlpha=(p-.48)*.35;c.strokeStyle="#d8f4ff";c.lineWidth=2;
            c.beginPath();c.ellipse(650,300,r*.48,r*.82,0,0,Math.PI*2);c.stroke();c.restore();
        }
    }


    // Усиленная анимация Прайма во время диалогов.
    // Частицы и свечение рисуются отдельно от боевой модели, поэтому силуэт
    // остаётся тем же самым, что и во второй фазе босса.
    function drawPrimeDialogueAura(c, time, intensity, laughPulse) {
        var reduced = false;
        try {
            reduced = !!(window.MBShouldReduceBossEffects && window.MBShouldReduceBossEffects());
        } catch (e) {}
        var particleCount = reduced ? 8 : 15;

        // Свет от трещин на земле и медленно вращающиеся энергетические орбиты.
        c.save();
        var floorPulse = .5 + .5 * Math.sin(time * .0028);
        c.globalAlpha = .12 + floorPulse * .08;
        c.fillStyle = "#d94e39";
        c.shadowColor = "#ff593a";
        c.shadowBlur = reduced ? 12 : 22;
        c.beginPath();
        c.ellipse(500, 493, 116 + floorPulse * 15, 17 + floorPulse * 3, 0, 0, Math.PI * 2);
        c.fill();
        c.shadowBlur = 0;

        for (var ring = 0; ring < 3; ring++) {
            var phase = (time * (.00012 + ring * .000035) + ring * .34) % 1;
            c.save();
            c.translate(500, 350 + ring * 3);
            c.rotate(time * (.00016 * (ring % 2 ? -1 : 1)) + ring * .8);
            c.globalAlpha = (.12 + intensity * .12) * (1 - phase);
            c.strokeStyle = ring === 1 ? "rgba(255,111,75,.72)" : "rgba(210,179,128,.58)";
            c.lineWidth = ring === 0 ? 1.8 : 1.1;
            c.setLineDash(ring === 2 ? [7, 11] : [18, 12]);
            c.beginPath();
            c.ellipse(0, 0, 92 + phase * 120, 27 + phase * 34, 0, 0, Math.PI * 2);
            c.stroke();
            c.setLineDash([]);
            c.restore();
        }

        // Небольшие обломки медленно вращаются вокруг Прайма.
        for (var i = 0; i < particleCount; i++) {
            var angle = time * (.00022 + (i % 4) * .000045) + i * 2.399;
            var radius = 112 + (i % 4) * 22 + Math.sin(time * .0014 + i) * 7;
            var px = 500 + Math.cos(angle) * radius;
            var py = 337 + Math.sin(angle) * radius * .57;
            var size = 2.4 + (i % 3) * 1.35;
            c.save();
            c.translate(px, py);
            c.rotate(angle + time * .0005);
            c.globalAlpha = .38 + .24 * (.5 + .5 * Math.sin(time * .003 + i));
            c.fillStyle = i % 3 === 0 ? "#d96a4a" : (i % 2 ? "#8f8b80" : "#c2a77e");
            c.strokeStyle = "rgba(255,190,128,.36)";
            c.lineWidth = .8;
            c.shadowColor = i % 3 === 0 ? "#ff633f" : "#d9bd88";
            c.shadowBlur = reduced ? 3 : 7;
            c.beginPath();
            c.moveTo(-size, -size * .55);
            c.lineTo(size * .65, -size);
            c.lineTo(size, size * .35);
            c.lineTo(-size * .25, size);
            c.closePath();
            c.fill();
            c.stroke();
            c.restore();
        }

        // Искры идут вверх от корпуса, словно трещины продолжают отдавать энергию.
        for (var mote = 0; mote < (reduced ? 7 : 12); mote++) {
            var progress = (time * (.00016 + (mote % 3) * .000035) + mote * .091) % 1;
            var mx = 418 + (mote * 37) % 164 + Math.sin(time * .001 + mote) * 9;
            var my = 454 - progress * (105 + (mote % 4) * 15);
            c.globalAlpha = (1 - progress) * (.2 + intensity * .22);
            c.fillStyle = mote % 3 === 0 ? "#ffb36b" : "#e4c990";
            c.shadowColor = c.fillStyle;
            c.shadowBlur = reduced ? 4 : 9;
            c.beginPath();
            c.arc(mx, my, 1.2 + (mote % 3) * .6, 0, Math.PI * 2);
            c.fill();
        }
        c.globalAlpha = 1;
        c.restore();

        // Смех даёт отдельные расходящиеся волны, но не закрывает лицо модели.
        if (laughPulse > .08) {
            for (var wave = 0; wave < 3; wave++) {
                var wp = (time * .00165 + wave * .34) % 1;
                c.save();
                c.globalAlpha = (1 - wp) * laughPulse * .25;
                c.strokeStyle = wave === 1 ? "#ffb06e" : "#f2d5a0";
                c.lineWidth = 2 - wp * .8;
                c.shadowColor = "#ff6848";
                c.shadowBlur = reduced ? 4 : 10;
                c.beginPath();
                c.ellipse(500, 322, 58 + wp * 112, 23 + wp * 57, 0, 0, Math.PI * 2);
                c.stroke();
                c.restore();
            }
        }
    }

    function drawPrimeDialogue(c, time) {
        var expression = getPrimeDialogueExpression(time);
        var laughPulse = expression === "laugh" ? (.55 + .45 * Math.sin(time * .018)) : 0;
        var breath = Math.sin(time * .00215);
        var bob = Math.sin(time * .0041) * 2.5 + laughPulse * Math.sin(time * .025) * 3.8;
        var sway = Math.sin(time * .00105) * 5 + laughPulse * Math.sin(time * .012) * 2;
        var tilt = Math.sin(time * .00125) * .012 + laughPulse * Math.sin(time * .024) * .022;
        var pulseX = 1 + breath * .008 + laughPulse * .004;
        var pulseY = 1 - breath * .011 + laughPulse * .007;

        drawPrimeDialogueAura(c, time, .8, laughPulse);
        c.save();
        c.translate(500 + sway, 342 + bob);
        c.rotate(tilt);
        c.translate(-500 - sway, -342 - bob);
        drawGameStone(c, 500 + sway, 342 + bob, 1.62, 1, time, 0, 0, pulseX, pulseY);
        c.restore();

        // Контурная подсветка шипов и красных разломов пульсирует в ритме энергии.
        c.save();
        c.globalAlpha = .08 + .055 * (.5 + .5 * Math.sin(time * .0034));
        c.strokeStyle = "#ff7551";
        c.lineWidth = 2;
        c.shadowColor = "#f44c35";
        c.shadowBlur = 15;
        c.beginPath();
        c.ellipse(500 + sway, 345 + bob, 137, 176, tilt, 0, Math.PI * 2);
        c.stroke();
        c.restore();

        var heartPulse = 1 + Math.sin(time * .008) * .075;
        drawHeart(c, 500, 515 + Math.sin(time * .004) * 1.5, 18 * heartPulse, .72);
    }

    function render(now) {
        if(!ctx || !canvas) return;
        var w=canvas.width, h=canvas.height;
        var scale=Math.min(w/1000,h/600);
        var ox=(w-1000*scale)/2, oy=(h-600*scale)/2;
        ctx.setTransform(1,0,0,1,0,0);
        ctx.fillStyle="#020305";ctx.fillRect(0,0,w,h);
        ctx.setTransform(scale,0,0,scale,ox,oy);
        var elapsed=Math.max(0,now-sceneStartedAt);
        var scene=current && current.scene ? current.scene : "arena";
        if(scene==="aftermath") drawAftermath(ctx,elapsed,now);
        else if(scene==="geometry") drawGeometry(ctx,elapsed,now);
        else if(scene==="memory_world") drawMemoryWorld(ctx,elapsed,now);
        else if(scene==="memory_river") drawRiver(ctx,now);
        else if(scene==="star_impact") drawStarImpact(ctx,elapsed,now);
        else if(scene==="star_aftermath") drawStarAftermath(ctx,elapsed,now);
        else if(scene==="return") drawReturn(ctx,elapsed,now);
        else if(scene==="ending_alone") drawEndingAlone(ctx,elapsed,now);
        else if(scene==="star_arrival") drawStarArrival(ctx,elapsed,now);
        else if(scene==="ending_together") drawEndingTogether(ctx,elapsed,now);
        else if(scene==="portal") drawPortal(ctx,elapsed,now);
        else if(scene==="star_laugh") drawStarLaugh(ctx,elapsed,now);
        else if(scene==="final_remnant") drawFinalRemnant(ctx,elapsed,now);
        else if(scene==="title") {
            drawSky(ctx,now,true);
            var g=ctx.createRadialGradient(500,300,5,500,300,300);
            g.addColorStop(0,"rgba(185,147,83,.16)");g.addColorStop(1,"rgba(0,0,0,0)");
            ctx.fillStyle=g;ctx.fillRect(0,0,1000,600);
            // Финальный знак медленно вращается и собирается из золотой пыли.
            ctx.save();
            ctx.translate(500,310);
            ctx.rotate(now*.00008);
            ctx.strokeStyle="rgba(224,201,155,.24)";ctx.lineWidth=1.3;
            ctx.beginPath();ctx.ellipse(0,0,214,105,0,0,Math.PI*2);ctx.stroke();
            ctx.rotate(-now*.00016);
            ctx.strokeStyle="rgba(133,188,216,.2)";
            ctx.beginPath();ctx.ellipse(0,0,155,72,Math.PI/3,0,Math.PI*2);ctx.stroke();
            ctx.restore();
            for(var i=0;i<18;i++){
                var a=i*Math.PI*2/18+now*.00005;
                var orbit=190+Math.sin(now*.0018+i)*8;
                var alpha=.24+.27*(.5+.5*Math.sin(now*.002+i*1.7));
                ctx.globalAlpha=alpha;
                ctx.fillStyle=i%3===0?"#a9d8e9":"#e6ce9b";
                ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=5;
                ctx.beginPath();ctx.arc(500+Math.cos(a)*orbit,310+Math.sin(a)*95,1.5+(i%3)*.55,0,Math.PI*2);ctx.fill();
            }
            ctx.globalAlpha=1;ctx.shadowBlur=0;
        } else {
            drawArena(ctx,now);
            // Диалог использует боевую модель фазы 2 и отдельную анимацию дыхания,
            // смеха, энергетических колец и обломков вокруг Прайма.
            drawPrimeDialogue(ctx, now);
        }
        ctx.setTransform(1,0,0,1,0,0);
    }

    function setCurrent() {
        currentIndex++;
        current=queue[currentIndex] || null;
        var now = typeof performance!=="undefined" ? performance.now() : Date.now();
        startedAt=now;
        if(!current){ complete(); return; }
        var nextScene = current.scene || "arena";
        if (nextScene !== currentScene) {
            currentScene = nextScene;
            sceneStartedAt = now;
        }
        if(current.kind==="dialogue"){
            panel.style.display="block";
            speakerNode.textContent=current.speaker || "";
            speakerNode.style.color=current.speaker==="Путеводная Звезда" ? "#8fddff" : "#e5c98d";
            textNode.textContent=current.text || "";
            nextButton.textContent="ПРОДОЛЖИТЬ";
            titleNode.style.opacity="0";
            subtitleNode.style.opacity="0";
            extraNode.style.opacity="0";
        } else if(current.kind==="music"){
            startMusic();
            setCurrent();
            return;
        } else if(current.kind==="title"){
            panel.style.display="none";
            titleNode.textContent="И ЭТО ТОЖЕ ЖИЗНЬ";
            subtitleNode.textContent="СУПЕР ЖИВОЙ КАМЕНЬ ПОБЕЖДЁН";
            extraNode.textContent=spared
                ? "«Ты стал частью моей истории»\nПутеводная Звезда вернула свой долг."
                : "«Я хочу иметь возможность быть счастливым»";
            titleNode.style.opacity="1";
            subtitleNode.style.opacity="1";
            extraNode.style.opacity="1";
        } else {
            panel.style.display="none";
            titleNode.style.opacity="0";
            subtitleNode.style.opacity="0";
            extraNode.style.opacity="0";
        }
    }

    function next() {
        if(!active || !current || current.kind!=="dialogue") return;
        setCurrent();
    }

    function finish() {
        if(!active) return;
        complete();
    }

    function complete() {
        if(!active) return;
        active=false;
        if(frameId) cancelAnimationFrame(frameId);
        frameId=0;
        stopMusic();
        if(keyHandler) window.removeEventListener("keydown",keyHandler,true);
        keyHandler=null;
        window.removeEventListener("resize",resize);
        if(root && root.parentNode) root.parentNode.removeChild(root);
        root=null;canvas=null;ctx=null;panel=null;
        speakerNode=null;textNode=null;nextButton=null;skipButton=null;
        titleNode=null;subtitleNode=null;extraNode=null;
        document.body.style.overflow=oldOverflow;
        var done=finishCallback;finishCallback=null;
        window.__mbLS2FinalVictoryInProgress=false;
        if(typeof done==="function"){
            try{done();}catch(e){console.error("[LS FINALE] completion callback failed",e);}
        }
    }

    function frame(now) {
        if(!active) return;
        if(!lastNow) lastNow=now;
        if(current && (current.kind==="cut" || current.kind==="title")) {
            var elapsed=now-startedAt;
            if(elapsed >= (Number(current.duration)||1)*1000) {
                if(current.kind==="title") { complete(); return; }
                setCurrent();
            }
        }
        updateMusicFade(now);
        render(now);
        frameId=requestAnimationFrame(frame);
    }

    function start(options) {
        options=options||{};
        if(active) return false;
        active=true;
        spared=typeof options.starSpared==="boolean"?options.starSpared:wasWaystarSpared();
        finishCallback=typeof options.onComplete==="function"?options.onComplete:null;
        currentIndex=-1;current=null;lastNow=0;sceneStartedAt=0;currentScene=null;
        oldOverflow=document.body.style.overflow;
        document.body.style.overflow="hidden";
        try {
            if(typeof stopAllMusic==="function") stopAllMusic();
            if(typeof stopQTEMusic==="function") stopQTEMusic();
        } catch(e) {}
        makeOverlay();
        buildStory();
        setCurrent();
        frameId=requestAnimationFrame(frame);
        return true;
    }

    window.MBLivingStoneFinaleStart=start;
    window.MBLivingStoneFinaleActive=function(){return active;};
})();
