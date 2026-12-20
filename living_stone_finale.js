/* Пост-боевая концовка Супер Живого Камня: «И это тоже жизнь». */
(function () {
    "use strict";

    var active = false;
    var root = null, canvas = null, ctx = null;
    var panel = null, speakerNode = null, textNode = null, nextButton = null;
    var skipButton = null, titleNode = null, subtitleNode = null, extraNode = null;
    var frameId = 0, currentIndex = -1, current = null, startedAt = 0;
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
            if (data && hasOwn(data, "waystarOwesDebt")) {
                var value = data.waystarOwesDebt;
                return value === true || value === 1 || value === "true";
            }
            if (window.waystarOwesDebt === true) return true;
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

        // Первые 15–20 секунд одинаковы в обеих версиях концовки.
        addCut("aftermath", 17.5);
        addDialogue("Супер Живой Камень", "...\n\nХа.\n\nХА-ХА-ХА!");
        addDialogue("Супер Живой Камень", "Ты действительно это сделал.\n\nТы меня победил.");
        addDialogue("Супер Живой Камень", "Чёрт. А я ведь действительно хотел выиграть.");
        addDialogue("Супер Живой Камень", "Знаешь... я давно не испытывал такого раздражения.\n\nМне нравится.");

        addCut("return", 1.8);
        addMusic();
        addDialogue("Супер Живой Камень", "Наверное, ты всё ещё думаешь, что победил меня благодаря невероятной силе.\n\nНо нет. Ты победил меня потому, что я позволил себе проиграть.");
        addCut("geometry", 4.5);
        addDialogue("Супер Живой Камень", "Я могу быть линией. Могу быть плоскостью. Могу существовать в трёх измерениях, четырёх, девяносто девяти...\n\nМогу находиться в каждой реальности одновременно.\n\nИ меня невозможно уничтожить.");
        addDialogue("Супер Живой Камень", "Но я не хочу постоянно пользоваться всем этим.\n\nПотому что тогда мне было бы... нечего делать.");

        addCut("memory_world", 7.5);
        addDialogue("Супер Живой Камень", "Когда-то я был самым обычным камнем.\n\nНикаких способностей. Никакого разума. Никакой великой судьбы.\n\nЯ лежал на дне реки.", "memory_river");
        addDialogue("Супер Живой Камень", "Миллионы лет. Возможно, миллиарды.\n\nЯ видел, как рождалась жизнь. Как менялись целые виды. Как мир вокруг меня становился совершенно другим.\n\nИ мне было... ничего.", "memory_river");
        addDialogue("Супер Живой Камень", "А потом появилась Звезда.\n\nОна уничтожила всё, что я когда-либо видел.\n\nИ одновременно подарила мне нечто, чего у меня никогда не было.\n\nЖизнь.", "star_impact");
        addCut("return", 2.4);

        addDialogue("Супер Живой Камень", "Я мог бы сделать себя счастливым навечно.\n\nМог бы навсегда убрать страх. Злость. Грусть. Разочарование.\n\nМог бы каждую секунду испытывать только самые прекрасные чувства.\n\nНо подумай... что произошло бы тогда?");
        addDialogue("Супер Живой Камень", "Когда ты обладаешь чем-то всегда, оно перестаёт быть особенным.\n\nПобеда не имеет смысла, если проигрыш невозможен.\n\nРадость теряет свою ценность, если ты никогда не грустишь.\n\nДаже самые прекрасные мгновения становятся обыкновенными, если они никогда не заканчиваются.");
        addDialogue("Супер Живой Камень", "Я не хочу быть счастливым вечно.\n\nЯ хочу иметь возможность быть счастливым.");
        addDialogue("Супер Живой Камень", "Именно поэтому я ограничил себя.\n\nИменно поэтому я позволил себе испытывать боль, злость, страх, поражение.\n\nЯ не хочу знать заранее, что произойдёт дальше.\n\nЯ хочу это узнать.");

        // После общего рассказа судьба Звезды определяет только вторую половину сцены.
        if (!spared) {
            addDialogue("Супер Живой Камень", "Знаешь, что меня больше всего раздражает?\n\nЯ ведь действительно старался тебя победить.\n\nЯ использовал свои приёмы. Менял тактику. Придумывал новые способы тебя остановить.\n\nИ всё равно проиграл.");
            addDialogue("Супер Живой Камень", "Я мог бы просто изменить прошлое.\n\nМог бы сделать так, чтобы твой последний удар никогда не достиг меня.\n\nМог бы переписать саму эту битву.\n\nНо тогда я бы потерял единственное, ради чего вообще устроил это сражение.");
            addDialogue("Супер Живой Камень", "Ты победил. И я признаю это.");
            addDialogue("Супер Живой Камень", "Не думай, что теперь я стану другим.\n\nЯ всё ещё могу быть ужасно упрямым. Всё ещё могу злиться. И, скорее всего, однажды опять проиграю.\n\nНо теперь у меня есть ещё одно воспоминание.");
            addDialogue("Супер Живой Камень", "Кстати... я ведь помню, как лежал на дне реки.\n\nКажется, я давно там не был.");
            addDialogue("Супер Живой Камень", "Может, найду какую-нибудь реку.\n\nПолежу там немного.\n\nНа этот раз хотя бы почувствую, как течёт вода.");
            addDialogue("Супер Живой Камень", "Ты меня не убил.\n\nТы просто стал частью моей истории.");
            addCut("ending_alone", 7.2);
            addCut("final_remnant", 3.4);
            queue.push({ kind: "title", duration: 9, scene: "title" });
        } else {
            addDialogue("Супер Живой Камень", "Знаешь, что меня больше всего раздражает?\n\nЯ ведь действительно старался тебя победить.\n\nЯ использовал свои приёмы. Менял тактику. Придумывал новые способы тебя остановить.\n\nИ всё равно проиграл.");
            addDialogue("Супер Живой Камень", "Я мог бы просто изменить прошлое.\n\nМог бы сделать так, чтобы твой последний удар никогда не достиг меня.\n\nМог бы переписать саму эту битву.\n\nНо тогда я бы потерял единственное, ради чего вообще устроил это сражение.");
            addDialogue("Супер Живой Камень", "Ты победил. И я признаю это.");

            addCut("star_arrival", 3.6);
            addDialogue("Путеводная Звезда", "Ну надо же.\n\nВы всё-таки закончили.", "star_arrival");
            addDialogue("Супер Живой Камень", "О, а вот и ты.\n\nРешила проверить, не умер ли я?", "star_arrival");
            addDialogue("Путеводная Звезда", "Я вообще-то знаю, что тебя невозможно убить.", "star_arrival");
            addDialogue("Супер Живой Камень", "Тогда зачем спрашивать?", "star_arrival");
            addDialogue("Путеводная Звезда", "Потому что ты иногда ведёшь себя так, будто тебя всё-таки можно.", "star_arrival");
            addDialogue("Супер Живой Камень", "Ха. Справедливо.", "star_arrival");

            addDialogue("Путеводная Звезда", "Я обещала вернуть долг.\n\nИ, кажется, сегодня действительно смогла помочь.", "star_arrival");
            addDialogue("Супер Живой Камень", "Так это ты помогала ему во время нашей маленькой игры?", "star_arrival");
            addDialogue("Путеводная Звезда", "Маленькой? Ты чуть не разрушил всё измерение.", "star_arrival");
            addDialogue("Супер Живой Камень", "Ну, я увлёкся.", "star_arrival");
            addDialogue("Путеводная Звезда", "И всё-таки проиграл.", "star_arrival");
            addDialogue("Супер Живой Камень", "Да. Представляешь?\n\nИ знаешь, мне это даже понравилось.", "star_arrival");
            addDialogue("Путеводная Звезда", "Ты странный.", "star_arrival");
            addDialogue("Супер Живой Камень", "Ты не представляешь насколько.", "star_arrival");
            addDialogue("Путеводная Звезда", "Что ж. Долг возвращён.\n\nА ты постарайся в следующий раз не превращать целую битву в катастрофу.", "star_arrival");
            addDialogue("Супер Живой Камень", "Не обещаю.", "star_arrival");

            addDialogue("Супер Живой Камень", "Знаешь, я ведь мог бы оставить вас здесь.\n\nМог бы продолжить эту битву ещё миллиард лет.\n\nНо думаю, на сегодня хватит.", "star_arrival");
            addDialogue("Супер Живой Камень", "Ты возвращаешься с ним?", "star_arrival");
            addDialogue("Путеводная Звезда", "Да. Я ещё не закончила свои дела.", "star_arrival");
            addDialogue("Супер Живой Камень", "Тогда передай ему кое-что.\n\nЯ запомню тебя.\n\nНе как врага. Не как угрозу.\n\nА как того, кто заставил меня по-настоящему постараться.\n\nИ в следующий раз я попробую победить.", "star_arrival");
            addDialogue("Путеводная Звезда", "Только не начинай опять с разрушения измерений.", "star_arrival");
            addDialogue("Супер Живой Камень", "Ничего не обещаю!", "star_arrival");

            addDialogue("Супер Живой Камень", "Кстати...\n\nЯ, наверное, найду себе какую-нибудь реку.\n\nДавненько не лежал на дне.", "star_arrival");
            addDialogue("Путеводная Звезда", "...Он действительно невыносим.", "star_arrival");
            addDialogue("Супер Живой Камень", "Я ВСЁ СЛЫШУ!", "star_arrival");
            addCut("star_laugh", 1.5);
            addCut("ending_together", 5.4);
            addDialogue("Путеводная Звезда", "Пойдём. Кажется, мы заслужили отдых.", "portal");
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
            "position:absolute;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));" +
            "transform:translateX(-50%);width:min(920px,calc(100% - 32px));" +
            "padding:clamp(16px,2.4vw,26px) clamp(18px,3vw,34px);" +
            "box-sizing:border-box;border:1px solid rgba(220,205,172,.2);" +
            "border-radius:15px;background:linear-gradient(180deg,rgba(8,10,14,.86),rgba(3,4,7,.96));" +
            "box-shadow:0 12px 55px rgba(0,0,0,.55);backdrop-filter:blur(8px);" +
            "z-index:4;display:none;",
            root);
        speakerNode = makeElement("div",
            "font-size:11px;font-weight:900;letter-spacing:2px;text-transform:uppercase;" +
            "color:#e5c98d;margin-bottom:12px;",
            panel);
        textNode = makeElement("div",
            "font-size:clamp(15px,2vw,22px);line-height:1.55;font-weight:500;" +
            "white-space:pre-line;color:#f3f0e9;text-shadow:0 1px 5px rgba(0,0,0,.5);",
            panel);
        var actions = makeElement("div",
            "display:flex;justify-content:flex-end;margin-top:18px;",
            panel);
        nextButton = makeElement("button",
            "min-width:142px;padding:12px 18px;border:1px solid rgba(229,201,141,.55);" +
            "border-radius:9px;background:linear-gradient(180deg,rgba(99,75,39,.85),rgba(48,35,23,.95));" +
            "color:#fff3d4;font:900 12px Arial,sans-serif;letter-spacing:1px;cursor:pointer;" +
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
        c.globalAlpha = .9;
        c.shadowColor = "#79dfff";
        c.shadowBlur = 34;
        drawStar(c, 0, 0, size * 1.2, time * .00012, "#8bdfff", 28);
        c.shadowColor = "#ffdf85";
        c.shadowBlur = 22;
        drawStar(c, 0, 0, size * .82, -time * .00016, "#ffe4a0", 18);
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
        drawSky(c, time, true);
        var glow = c.createRadialGradient(500, 410, 8, 500, 410, 430);
        glow.addColorStop(0, "rgba(119,87,54,.18)");
        glow.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = glow; c.fillRect(0,0,1000,600);
        c.fillStyle = "#151719";
        c.beginPath(); c.moveTo(0,450); c.lineTo(120,420); c.lineTo(245,450);
        c.lineTo(430,417); c.lineTo(600,452); c.lineTo(780,425); c.lineTo(1000,456);
        c.lineTo(1000,600); c.lineTo(0,600); c.closePath(); c.fill();
        c.strokeStyle = "rgba(198,166,115,.13)"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(0,466); c.lineTo(1000,466); c.stroke();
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

    function drawAftermath(c, elapsed, time) {
        drawArena(c, time);
        var p = clamp(elapsed / 17.5, 0, 1);
        var glow = clamp((p - .54) / .25, 0, 1);
        var collapse = clamp((p - .12) / .42, 0, 1);
        var rebuild = clamp((p - .68) / .31, 0, 1);
        if (collapse < 1) {
            var bodyScale = 1.15 * (1 - collapse * .48);
            drawStone(c, 500, 330, bodyScale, 1 - collapse * .66, 0, false);
            var eyeDarkness = clamp(1 - p / .82, 0, 1);
            if (eyeDarkness > 0) {
                c.save();
                c.globalAlpha = eyeDarkness;
                c.fillStyle = "#292722";
                c.beginPath(); c.ellipse(500 - 23 * bodyScale, 330 - 24 * bodyScale, 9 * bodyScale, 4 * bodyScale, -.1, 0, Math.PI * 2); c.fill();
                c.beginPath(); c.ellipse(500 + 26 * bodyScale, 330 - 25 * bodyScale, 9 * bodyScale, 4 * bodyScale, .1, 0, Math.PI * 2); c.fill();
                c.restore();
            }
        }
        drawRockPile(c, 500, 465, .9 + collapse*.12, clamp(collapse + .12,0,1) * (1-rebuild*.85), time);
        for (var i = 0; i < 20; i++) {
            var angle = i * 2.399;
            var drift = (1 - collapse) * 80 + 25;
            var sx = 500 + Math.cos(angle) * drift;
            var sy = 315 + Math.sin(angle) * drift * .74;
            if (rebuild > 0) {
                sx = sx * (1 - rebuild) + 500 * rebuild;
                sy = sy * (1 - rebuild) + 330 * rebuild;
            }
            c.save();
            c.globalAlpha = .25 + .65 * glow;
            c.fillStyle = i%3===0 ? "#f5d992" : "#a8a39a";
            c.shadowColor = "#f3ca79"; c.shadowBlur = glow*13;
            c.beginPath(); c.arc(sx,sy,2+(i%4),0,Math.PI*2); c.fill();
            c.restore();
        }
        if (glow > 0) {
            c.save();
            c.globalAlpha = glow*.48;
            c.fillStyle = "#e8c77d";
            c.beginPath(); c.arc(500,320,90+glow*60,0,Math.PI*2); c.fill();
            c.restore();
        }
        if (rebuild > .72) {
            drawStone(c, 500, 330, .95, clamp((rebuild-.72)*3.5,0,1), .5, false);
        }
        if (p > .92) {
            c.globalAlpha = clamp((p-.92)*12,0,1);
            c.fillStyle = "#f6d79a";
            c.shadowColor = "#f2c56f"; c.shadowBlur = 12;
            c.beginPath(); c.ellipse(477,304,8,3,-.1,0,Math.PI*2); c.fill();
            c.beginPath(); c.ellipse(523,304,8,3,.1,0,Math.PI*2); c.fill();
            c.globalAlpha = 1;
        }
        drawHeart(c, 500, 515, 20, .84);
    }

    function drawGeometry(c, elapsed, time) {
        drawArena(c, time);
        var p = clamp(elapsed/4.5,0,1);
        var sx = 1, sy = 1;
        if (p >= .22 && p < .42) sx = 1 - clamp((p - .22) / .20, 0, 1) * .985;
        else if (p >= .42 && p < .66) { sx = .015 + clamp((p - .42) / .24, 0, 1) * .985; sy = 1 - clamp((p - .42) / .24, 0, 1) * .9; }
        else if (p >= .66) sy = .1 + clamp((p - .66) / .28, 0, 1) * .9;
        c.save();
        c.translate(500, 342);
        c.scale(sx, sy);
        drawStone(c, 0, 0, .94, 1, .2, false);
        c.restore();
        c.save();
        c.translate(500,310);
        c.strokeStyle = "rgba(180,204,221,"+(0.22+p*.35)+")";
        c.lineWidth = 2;
        c.rotate(time*.00018);
        c.strokeRect(-155,-95,310,190);
        c.rotate(-time*.00036);
        c.beginPath(); c.ellipse(0,0,190,78,Math.PI/3,0,Math.PI*2); c.stroke();
        c.rotate(time*.00025);
        c.beginPath(); c.ellipse(0,0,110,175,-Math.PI/5,0,Math.PI*2); c.stroke();
        for (var i=0;i<8;i++) {
            var a=i*Math.PI/4+time*.0001;
            var x=Math.cos(a)*220, y=Math.sin(a)*135;
            c.fillStyle="rgba(198,220,233,.5)";
            c.fillRect(x-2,y-2,4,4);
        }
        c.restore();
    }

    function drawMemoryWorld(c, elapsed, time) {
        drawSky(c, time, false);
        var p=clamp(elapsed/7.5,0,1);
        var radius=235;
        var x=640,y=325;
        var grad=c.createRadialGradient(x-78,y-92,16,x,y,radius);
        grad.addColorStop(0,p<.45?"#ed9a4f":"#75a9a0");
        grad.addColorStop(.48,p<.45?"#a74727":"#286e76");
        grad.addColorStop(1,"#071522");
        c.save();
        c.shadowColor=p<.45?"#ee7141":"#6cb6bd";
        c.shadowBlur=36;
        c.fillStyle=grad;c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.fill();
        c.restore();
        c.save();
        c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.clip();
        if(p<.55){
            for(var i=0;i<12;i++){
                c.strokeStyle="rgba(255,191,102,"+(0.12+(i%3)*.06)+")";
                c.lineWidth=7+i%4*3;
                c.beginPath();
                c.moveTo(410+i*23,180);
                c.bezierCurveTo(490+i*7,250,560+i*18,330,820+i*4,470);
                c.stroke();
            }
        }else{
            c.fillStyle="rgba(51,123,82,.6)";
            c.beginPath();c.moveTo(395,180);c.lineTo(560,190);c.lineTo(580,310);c.lineTo(485,450);c.lineTo(390,400);c.fill();
            c.fillStyle="rgba(45,133,91,.58)";
            c.beginPath();c.moveTo(740,170);c.lineTo(900,260);c.lineTo(880,455);c.lineTo(760,470);c.lineTo(680,330);c.fill();
            c.strokeStyle="rgba(174,217,222,.85)";c.lineWidth=22;
            c.beginPath();c.moveTo(535,160);c.bezierCurveTo(680,250,480,330,635,500);c.stroke();
            c.strokeStyle="rgba(217,243,235,.35)";c.lineWidth=3;
            c.beginPath();c.moveTo(535,160);c.bezierCurveTo(680,250,480,330,635,500);c.stroke();
        }
        c.restore();
        c.fillStyle="rgba(222,224,210,.15)";
        c.beginPath();c.ellipse(640,557,280,32,0,0,Math.PI*2);c.fill();
        if(p>.56){
            c.fillStyle="#746e61";c.beginPath();c.ellipse(622,493,9,5,-.15,0,Math.PI*2);c.fill();
            c.strokeStyle="rgba(242,218,156,.72)";c.lineWidth=1.5;
            c.beginPath();c.moveTo(622,488);c.lineTo(624,480);c.stroke();
        }
    }

    function drawStarImpact(c, elapsed, time) {
        drawMemoryWorld(c, 7.4, time);
        var p=clamp(elapsed/5.2,0,1);
        var sx=640-(p*95), sy=-100+p*590;
        c.save();
        c.globalAlpha=clamp((1-p)*2.1,0,1);
        c.strokeStyle="rgba(255,222,154,.75)";c.lineWidth=8;
        c.beginPath();c.moveTo(sx-65,sy-120);c.lineTo(sx,sy);c.stroke();
        drawStar(c,sx,sy,55, time*.0003,"#fff0bb",45);
        c.restore();
        var flash=clamp(1-Math.abs(p-.74)*6,0,1);
        if(flash>0){
            c.fillStyle="rgba(255,237,189,"+(flash*.78)+")";c.fillRect(0,0,1000,600);
        }
        c.save();
        c.globalAlpha=clamp((p-.72)*3.5,0,1);
        c.shadowColor="#f8ce74";c.shadowBlur=24;
        c.fillStyle="#f5d98d";c.beginPath();c.arc(622,493,7,0,Math.PI*2);c.fill();
        c.restore();
    }

    function drawRiver(c, time) {
        drawSky(c,time,false);
        c.fillStyle="#233b32";
        c.beginPath();c.moveTo(0,310);c.lineTo(280,280);c.lineTo(400,370);c.lineTo(0,600);c.fill();
        c.beginPath();c.moveTo(1000,260);c.lineTo(780,290);c.lineTo(655,382);c.lineTo(1000,600);c.fill();
        var g=c.createLinearGradient(0,330,0,600);
        g.addColorStop(0,"#4f9298");g.addColorStop(1,"#102d40");
        c.fillStyle=g;c.beginPath();c.moveTo(350,330);c.bezierCurveTo(480,380,500,425,660,600);
        c.lineTo(850,600);c.bezierCurveTo(665,435,620,340,520,290);c.closePath();c.fill();
        c.strokeStyle="rgba(197,235,220,.4)";c.lineWidth=3;
        c.beginPath();c.moveTo(435,356);c.bezierCurveTo(540,405,565,460,735,592);c.stroke();
        c.fillStyle="#777267";c.beginPath();c.ellipse(520,465,13,7,-.2,0,Math.PI*2);c.fill();
        c.fillStyle="rgba(220,213,181,.25)";c.beginPath();c.ellipse(520,463,7,3,-.2,0,Math.PI*2);c.fill();
        for(var i=0;i<14;i++){
            var x=(i*89+time*.018)%1000;
            var y=330+(i*47)%240;
            c.strokeStyle="rgba(225,242,224,.13)";c.lineWidth=1;
            c.beginPath();c.moveTo(x,y);c.lineTo(x+20,y+2);c.stroke();
        }
    }

    function drawReturn(c, elapsed, time) {
        drawArena(c,time);
        var p=clamp(elapsed/2.4,0,1);
        drawStone(c,500,340,.95,1,.25,false);
        c.globalAlpha=p*.4;
        c.fillStyle="#e5c781";c.beginPath();c.arc(500,330,100+p*70,0,Math.PI*2);c.fill();
        c.globalAlpha=1;
        drawHeart(c,500,515,20,.8);
    }

    function drawEndingAlone(c, elapsed, time) {
        drawArena(c,time);
        var p=clamp(elapsed/7.2,0,1);
        var scale=1-p*.87;
        var x=500+p*185, y=340-p*165;
        drawStone(c,x,y,Math.max(.13,scale),1-p*.42,.4*(1-p),false);
        if(p>.8){
            c.save();c.globalAlpha=(p-.8)*4;
            drawStar(c,x,y,5,0,"#e8c979",16);c.restore();
        }
        for(var i=0;i<16;i++){
            var a=i*2.399+time*.00012;
            var radius=30+p*90;
            c.fillStyle="rgba(211,192,145,"+(1-p)*.6+")";
            c.beginPath();c.arc(x+Math.cos(a)*radius,y+Math.sin(a)*radius,2,0,Math.PI*2);c.fill();
        }
        drawHeart(c,500,515,18,.65);
    }

    function drawStarArrival(c, elapsed, time) {
        drawArena(c,time);
        drawStone(c,500,342,.92,1,.2,false);
        var p=clamp(elapsed/3.6,0,1);
        drawStarFigure(c,120+p*250,205+Math.sin(time*.001)*8,32,time);
        drawHeart(c,500,515,18,.66);
    }

    function drawEndingTogether(c, elapsed, time) {
        drawArena(c,time);
        var p=clamp(elapsed/5.4,0,1);
        drawStone(c,500,340,1-p*.82,1,.35,false);
        drawStarFigure(c,655,300,30,time);
        c.save();
        c.globalAlpha=p*.8;
        c.strokeStyle="rgba(115,205,255,.7)";c.lineWidth=4;
        c.beginPath();c.ellipse(660,310,70+p*75,105+p*90,time*.00012,0,Math.PI*2);c.stroke();
        c.restore();
        drawHeart(c,500,515,18,.65);
    }

    function drawStarLaugh(c, elapsed, time) {
        drawArena(c,time);
        var pulse=1+Math.sin(time*.008)*.11;
        drawStarFigure(c,650,300,30*pulse,time);
        for(var i=0;i<6;i++){
            var a=i*Math.PI/3+time*.001;
            c.fillStyle="rgba(178,226,255,.62)";
            c.beginPath();c.arc(650+Math.cos(a)*58,300+Math.sin(a)*58,2.4,0,Math.PI*2);c.fill();
        }
    }

    function drawFinalRemnant(c, elapsed, time) {
        drawArena(c,time);
        var p=clamp(elapsed/3.4,0,1);
        c.save();
        c.globalAlpha=clamp(1-p*.55,0,1);
        c.fillStyle="#777267";
        c.strokeStyle="rgba(207,195,166,.55)";
        c.lineWidth=1.5;
        c.beginPath();
        c.moveTo(478,475);c.lineTo(486,463);c.lineTo(500,460);
        c.lineTo(512,470);c.lineTo(508,481);c.lineTo(488,484);
        c.closePath();c.fill();c.stroke();
        var pulse=clamp(1-Math.abs(elapsed-1.6)/.7,0,1);
        if(pulse>0){
            c.globalAlpha=pulse*.8;
            c.shadowColor="#f1cd7b";c.shadowBlur=22;
            c.fillStyle="#f1cd7b";
            c.beginPath();c.arc(499,472,3+pulse*3,0,Math.PI*2);c.fill();
        }
        c.restore();
        if(p>.82){
            c.fillStyle="rgba(0,0,0,"+clamp((p-.82)*5.5,0,1)+")";
            c.fillRect(0,0,1000,600);
        }
    }

    function drawPortal(c, elapsed, time) {
        drawArena(c,time);
        var p=clamp(elapsed/4.5,0,1);
        var r=18+p*180;
        c.save();
        c.translate(650,300);
        c.rotate(time*.00016);
        c.strokeStyle="rgba(105,203,255,.82)";c.lineWidth=5;
        c.shadowColor="#70d8ff";c.shadowBlur=24;
        c.beginPath();c.ellipse(0,0,r*.58,r,0,0,Math.PI*2);c.stroke();
        c.strokeStyle="rgba(255,222,156,.78)";c.lineWidth=2;
        c.beginPath();c.ellipse(0,0,r*.43,r*.84,0,0,Math.PI*2);c.stroke();
        c.restore();
        drawStarFigure(c,500,300,22,time);
        drawHeart(c,555+p*90,500-p*140,17,1-p*.5);
    }

    function render(now) {
        if(!ctx || !canvas) return;
        var w=canvas.width, h=canvas.height;
        var scale=Math.min(w/1000,h/600);
        var ox=(w-1000*scale)/2, oy=(h-600*scale)/2;
        ctx.setTransform(1,0,0,1,0,0);
        ctx.fillStyle="#020305";ctx.fillRect(0,0,w,h);
        ctx.setTransform(scale,0,0,scale,ox,oy);
        var elapsed=Math.max(0,now-startedAt);
        var scene=current && current.scene ? current.scene : "arena";
        if(scene==="aftermath") drawAftermath(ctx,elapsed,now);
        else if(scene==="geometry") drawGeometry(ctx,elapsed,now);
        else if(scene==="memory_world") drawMemoryWorld(ctx,elapsed,now);
        else if(scene==="memory_river") drawRiver(ctx,now);
        else if(scene==="star_impact") drawStarImpact(ctx,elapsed,now);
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
            for(var i=0;i<9;i++){
                var a=i*Math.PI*2/9+now*.00005;
                ctx.fillStyle="rgba(220,199,155,.45)";
                ctx.beginPath();ctx.arc(500+Math.cos(a)*190,310+Math.sin(a)*95,2,0,Math.PI*2);ctx.fill();
            }
        } else {
            drawArena(ctx,now);
            drawStone(ctx,500,340,.95,1,.2,false);
            drawHeart(ctx,500,515,18,.7);
        }
        ctx.setTransform(1,0,0,1,0,0);
    }

    function setCurrent() {
        currentIndex++;
        current=queue[currentIndex] || null;
        startedAt=typeof performance!=="undefined"?performance.now():Date.now();
        if(!current){ complete(); return; }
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
        currentIndex=-1;current=null;lastNow=0;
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
