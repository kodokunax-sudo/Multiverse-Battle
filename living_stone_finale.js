/* Пост-боевая концовка Супер Живого Камня: «И это тоже жизнь». */
(function () {
    "use strict";

    var active = false;
    var root = null, canvas = null, ctx = null;
    var panel = null, speakerNode = null, textNode = null, nextButton = null;
    var skipButton = null, titleNode = null, subtitleNode = null, extraNode = null;
    var frameId = 0, frameUsesHybridFPS = false, currentIndex = -1, current = null, startedAt = 0;
    // Таймер реплики управляет автопереходами, а таймер сцены не сбрасывается
    // при смене текста внутри одной и той же сцены.
    var sceneStartedAt = 0, currentScene = null;
    var queue = [], spared = false, finishCallback = null;
    var music = null, musicRetry = false, keyHandler = null;
    var musicTargetVolume = 0.62, musicFadeStarted = 0;
    var oldOverflow = "", dpr = 1, viewW = 1000, viewH = 600;
    var lastNow = 0;
    var aftermathModelCanvas = null, aftermathModelCtx = null, aftermathShardLayouts = null;
    var aftermathBodyCanvas = null, aftermathBodyCtx = null, aftermathBodyDetachedKey = null;
    var finalStoneShardLayouts = null, finalCollapseSnapshot = null;
    var collapseStartedAt = 0, collapsePreProgress = 0;
    var riftStarfieldCanvas = null, riftPlanetCanvas = null;
    // Prime dialogue: render the detailed model into an offscreen cache at a lower cadence.
    var primeDialogueSourceCanvas = null, primeDialogueSourceCtx = null;
    var primeDialogueCanvas = null, primeDialogueCtx = null;
    var primeDialogueCacheAt = -Infinity, primeDialogueCacheExpression = "";
    var primeDialogueCacheReduced = null;
    // The cosmic arena background is static except for its star/dust layers.
    var arenaBackgroundCanvas = null, arenaBackgroundCtx = null;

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

        // Первая часть одинакова в обеих ветках концовки.
        addCut("aftermath", 22);
        addDialogue("Супер Живой Камень", "...\n\nХа.\n\nХА-ХА-ХА!");
        addDialogue("Супер Живой Камень", "Ты действительно это сделал.\n\nТы меня победил.");
        addDialogue("Супер Живой Камень", "Чёрт. А я ведь действительно хотел выиграть.");

        addCut("return", 1.8);
        addMusic();

        // Древний мир и 7,3 миллиарда лет до катастрофы.
        addCut("memory_world", 9.5);
        addDialogue("Супер Живой Камень", "Задолго до большинства цивилизаций существовала одна планета.\n\nСначала её поверхность была покрыта раскалённой магмой. Потом планета постепенно остыла. Появились океаны, реки и материки.", "memory_world");
        addDialogue("Супер Живой Камень", "На этой планете зарождалась жизнь. Возникали первые организмы, развивались целые виды, менялись климат и ландшафты.", "memory_world");
        addDialogue("Супер Живой Камень", "А на дне одной из рек лежал обычный камень.\n\nУ него не было сознания. Он не мог думать, наблюдать или понимать происходящее. Он просто существовал.", "memory_river");
        addDialogue("Супер Живой Камень", "Через него текла вода. Вокруг него появлялась и исчезала жизнь.\n\nТак прошло 7,3 миллиарда лет.", "memory_river");
        addDialogue("Супер Живой Камень", "Он пережил бесчисленные изменения планеты. Его поверхность становилась всё прочнее, но он оставался всего лишь частью речного дна.", "memory_river");

        // Столкновение карликовой планеты было началом конца, но не единственной причиной.
        addCut("dwarf_planet_impact", 10.5);
        addDialogue("Супер Живой Камень", "Но однажды на планету обрушилась карликовая планета.\n\nОдного такого столкновения хватило бы, чтобы превратить привычный мир в катастрофу.", "dwarf_aftermath");
        addDialogue("Супер Живой Камень", "Но столкновение было далеко не единственной причиной того, что произошло дальше.", "dwarf_aftermath");

        // Разлом Рика разрушает пространство и окончательно уничтожает мир.
        addCut("reality_rift", 12.5);
        addDialogue("Супер Живой Камень", "Из-за разлома Рика на планете возникло пространственное разрушение.\n\nРеальность начала искажаться. Привычные законы пространства перестали работать.", "rift_aftermath");
        addDialogue("Супер Живой Камень", "Мир оказался втянут в масштабные пространственные аномалии.\n\nНе осталось ни океанов, ни рек, ни существ, которые когда-то населяли эту планету.", "rift_aftermath");

        // Камень остаётся обычным неодушевлённым объектом даже после гибели планеты.
        addCut("rift_aftermath", 8.5);
        addDialogue("Супер Живой Камень", "Но один объект пережил катастрофу.\n\nТот самый обычный камень.", "rift_aftermath");
        addDialogue("Супер Живой Камень", "За 7,3 миллиарда лет он настолько окреп, что разлом, уничтоживший целую планету, не смог уничтожить его.\n\nОн прошёл сквозь пространственные искажения и измерения, хотя всё ещё не мог ни думать, ни чувствовать.", "rift_aftermath");

        // Энергия накапливается во время путешествия, а не падает на планету отдельной Звездой.
        addCut("stellar_absorption", 10);
        addDialogue("Супер Живой Камень", "Во время этого путешествия он впитал невероятное количество звёздной энергии.\n\nНастолько огромное, что представить её настоящий масштаб практически невозможно.", "stellar_absorption");
        addDialogue("Супер Живой Камень", "Он прошёл через события, которые невозможно описать обычными понятиями пространства и времени.", "stellar_absorption");

        // Теперь пробуждается именно первая форма: Живой Камень, а не Супер-форма.
        addCut("stone_awakening", 9);
        addDialogue("Супер Живой Камень", "И тогда произошло нечто совершенно необычное.\n\nОбычный камень обрёл сознание.", "stone_awakened");
        addDialogue("Супер Живой Камень", "Впервые за 7,3 миллиарда лет существования он смог мыслить, говорить, чувствовать и осознавать самого себя.", "stone_awakened");
        addDialogue("Супер Живой Камень", "Сначала он учился понимать собственную энергию, менять форму и управлять силами, которые раньше были ему недоступны.", "stone_awakened");
        addDialogue("Супер Живой Камень", "Поглощённая звёздная энергия продолжала менять его. Постепенно его возможности вышли далеко за пределы того, что когда-либо считалось возможным.", "stone_awakened");

        // Каждое измерение показывается отдельно, а смысл объясняет сам Камень.
        // Сцена остаётся на выбранном этапе, пока игрок читает реплику.
        addCut("geometry_1d", 1.7);
        addDialogue("Супер Живой Камень", "Сначала он научился менять само число измерений. В одном измерении остаётся только длина. Любое тело превращается в линию.", "geometry_1d");
        addCut("geometry_2d", 1.7);
        addDialogue("Супер Живой Камень", "В двух измерениях есть длина и ширина. Тело существует на плоскости, но глубины у него ещё нет.", "geometry_2d");
        addCut("geometry_3d", 1.7);
        addDialogue("Супер Живой Камень", "В трёх измерениях появляется глубина. Тело получает объём и может существовать в привычном для нас пространстве.", "geometry_3d");
        addCut("geometry_4d", 1.7);
        addDialogue("Супер Живой Камень", "Но он вышел и за пределы трёх измерений. Дополнительное направление позволило ему воспринимать сразу несколько трёхмерных срезов одной реальности.", "geometry_4d");

        addDialogue("Супер Живой Камень", "Его тело стало абсолютно неуничтожимым. Он обрёл бессмертие, которое уже не зависело от законов какой-либо одной вселенной.");

                addCut("return", 2.4);
        addDialogue("Супер Живой Камень", "Но вместе с этим он обнаружил одну проблему.\n\nПрактически ничто больше не могло его удивить.");
        addDialogue("Супер Живой Камень", "Он мог получить всё, чего пожелает. Мог навсегда избавиться от неприятных чувств и оставить только счастье и удовольствие.");
        addDialogue("Супер Живой Камень", "Но тогда он понял одну простую вещь.");
        addDialogue("Супер Живой Камень", "Когда ты обладаешь чем-то всегда, оно постепенно теряет свою ценность.");
        addDialogue("Супер Живой Камень", "Победа ничего не значит, если проигрыш невозможен.");
        addDialogue("Супер Живой Камень", "Радость теряет свою уникальность, если ты никогда не грустишь.");
        addDialogue("Супер Живой Камень", "Даже самые прекрасные мгновения становятся обыкновенными, если они никогда не заканчиваются.");
        addDialogue("Супер Живой Камень", "Поэтому он решил ограничить самого себя.\n\nНе потому, что кто-то мог его победить. Не потому, что ему не хватало силы.\n\nА потому, что он хотел снова испытывать настоящие эмоции.");
        addDialogue("Супер Живой Камень", "Он позволил себе злиться, ошибаться, проигрывать, удивляться и радоваться.");
        addDialogue("Супер Живой Камень", "Я не хотел быть счастливым вечно.");
        addDialogue("Супер Живой Камень", "Я хотел иметь возможность быть счастливым.");

        addDialogue("Супер Живой Камень", "И спустя бесчисленное количество времени я встретил тебя.");
        addDialogue("Супер Живой Камень", "Существо, которое смогло победить меня в тех ограничениях, которые я сам для себя установил.");
        addDialogue("Супер Живой Камень", "И впервые за очень долгое время я действительно разозлился.\n\nНе потому, что мне угрожала смерть.\n\nА потому, что я хотел победить.");

        // Камень признаёт настоящее поражение. Он не поддавался и не планировал проигрыш.
        addDialogue("Супер Живой Камень", "Я ведь действительно хотел тебя победить.");
        addDialogue("Супер Живой Камень", "Я старался. Придумывал новые способы тебя остановить.");
        addDialogue("Супер Живой Камень", "И всё равно проиграл.");
        addDialogue("Супер Живой Камень", "Я мог бы изменить исход этой битвы. Но тогда зачем я вообще ограничивал себя?");
        addDialogue("Супер Живой Камень", "Ты победил. И я не собираюсь отнимать у тебя эту победу.");

        if (!spared) {
            // В этой ветке рядом остаются только игрок и Камень.
            addDialogue("Супер Живой Камень", "Знаешь... я ведь давно не испытывал такого раздражения.");
            addDialogue("Супер Живой Камень", "И мне это нравится.");
            addDialogue("Супер Живой Камень", "У меня теперь есть ещё одно воспоминание.");
            addDialogue("Супер Живой Камень", "Может, однажды я снова найду какую-нибудь реку.");
            addDialogue("Супер Живой Камень", "Давненько не лежал на дне.");
            addDialogue("Супер Живой Камень", "На этот раз хотя бы почувствую, как течёт вода.");

            addDialogue("Супер Живой Камень", "Забавно... Вот так всё и закончилось.", "final_collapse");
            addDialogue("Супер Живой Камень", "Давно у меня не было настолько интересной битвы.", "final_collapse");
            addDialogue("Супер Живой Камень", "Пожалуй, я получил даже больше, чем рассчитывал.", "final_collapse");
            addDialogue("Супер Живой Камень", "Что ж... Спасибо за это.", "final_collapse");
            addDialogue("Супер Живой Камень", "Может, ещё увидимся. А может, и нет. Кто знает?", "final_collapse");
            addCut("final_collapse", 15.5);
        } else {
            // Звезда остаётся отдельным свидетелем этой ветки, но не влияет на Камень.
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

            addDialogue("Супер Живой Камень", "Забавно... Вот так всё и закончилось.", "final_collapse");
            addDialogue("Супер Живой Камень", "Давно у меня не было настолько интересной битвы.", "final_collapse");
            addDialogue("Супер Живой Камень", "Пожалуй, я получил даже больше, чем рассчитывал.", "final_collapse");
            addDialogue("Супер Живой Камень", "Что ж... Спасибо за это.", "final_collapse");
            addDialogue("Супер Живой Камень", "Может, ещё увидимся. А может, и нет. Кто знает?", "final_collapse");
            addCut("final_collapse", 15.5);
        }
    }


    function makeElement(tag, styles, parent) {
        var node = document.createElement(tag);
        if (styles) node.style.cssText = styles;
        if (parent) parent.appendChild(node);
        return node;
    }

    function startMusic() {
        if (window.__mbLS2BackstoryMusicActive === true && window.__mbLS2BackstoryMusicAudio) {
            stopMusic();
            return;
        }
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
        dpr = clamp(Number(window.devicePixelRatio) || 1, 1, finaleIsPhone() ? 1.15 : 1.5);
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

    function finaleFxReduced() {
        try {
            var phone = typeof window.MBIsPhoneGraphicsMode === "function" && window.MBIsPhoneGraphicsMode();
            return !!phone || !!(window.MBShouldReduceBossEffects && window.MBShouldReduceBossEffects());
        } catch (e) { return false; }
    }

    function finaleIsPhone() {
        try { return typeof window.MBIsPhoneGraphicsMode === "function" && window.MBIsPhoneGraphicsMode(); }
        catch (e) { return false; }
    }

    function finaleFxRing(c,x,y,rx,ry,rotation,alpha,color,width,time) {
        c.save(); c.translate(x,y); c.rotate(rotation); c.globalAlpha=alpha;
        c.strokeStyle=color; c.lineWidth=width||1.5;
        c.shadowColor=color; c.shadowBlur=finaleFxReduced()?2:10;
        c.beginPath(); c.ellipse(0,0,rx,ry,0,0,Math.PI*2); c.stroke();
        var a=time*.0012+rotation; c.fillStyle="#fff3d4";
        c.beginPath(); c.arc(Math.cos(a)*rx,Math.sin(a)*ry,2,0,Math.PI*2); c.fill();
        c.restore();
    }

    function drawFinaleCinematicFX(c,scene,elapsed,time) {
        if(scene==="reality_rift"||scene==="rift_aftermath") return;
        var reduced=finaleFxReduced();
        var quality=reduced?.55:1;
        var count=function(n){return Math.max(1,Math.floor(n*quality));};

        if(scene==="memory_river"){
            // Подводная жизнь: покачивающиеся водоросли, рыбы и взвесь в течении.
            for(var plant=0;plant<7;plant++){
                var px=70+plant*145,py=510+(plant%3)*18;
                c.save();c.globalAlpha=.16+(plant%3)*.035;c.strokeStyle="#8bc39b";
                c.lineWidth=3;c.lineCap="round";
                for(var leaf=0;leaf<3;leaf++){
                    var sway=Math.sin(time*.0015+plant+leaf)*12;
                    c.beginPath();c.moveTo(px,py);
                    c.quadraticCurveTo(px-18+sway,py-26-leaf*13,px+sway,py-52-leaf*15);
                    c.stroke();
                }
                c.restore();
            }
            for(var fish=0;fish<(reduced?2:4);fish++){
                var fp=(time*(.000045+(fish%2)*.000012)+fish*.27)%1;
                var fx=105+fp*820,fy=240+fish*66+Math.sin(time*.001+fish)*18;
                c.save();c.globalAlpha=.16;c.translate(fx,fy);c.scale(fish%2?-1:1,1);
                c.fillStyle="#d5e7d5";c.beginPath();c.ellipse(0,0,12,4,0,0,Math.PI*2);c.fill();
                c.beginPath();c.moveTo(-10,0);c.lineTo(-18,-5);c.lineTo(-18,5);c.closePath();c.fill();c.restore();
            }
            for(var silt=0;silt<(reduced?14:28);silt++){
                var sp=(time*(.000018+(silt%5)*.000006)+silt*.083)%1;
                var sx=(silt*97+sp*940)%1000,sy=115+(silt*71)%430-sp*42;
                c.save();c.globalAlpha=.12+(silt%4)*.035;c.fillStyle="#d5ead9";
                c.beginPath();c.arc(sx,sy,1+(silt%3)*.5,0,Math.PI*2);c.fill();c.restore();
            }
            return;
        }
        if(scene==="memory_world"){
            finaleFxRing(c,640,325,306,112,-.04,.24,"rgba(172,223,236,.56)",1.5,time);
            for(var m=0;m<count(5);m++){
                var mp=(time*.000025+m*.21)%1;
                var mx=40+mp*940,my=64+m*102+Math.sin(time*.0004+m)*12;
                c.save();c.globalAlpha=Math.sin(mp*Math.PI)*.34;
                c.strokeStyle="#d8eff1";c.lineWidth=1.3;c.shadowColor="#b5ecff";c.shadowBlur=8;
                c.beginPath();c.moveTo(mx-29,my-13);c.lineTo(mx,my);c.stroke();c.restore();
            }
            return;
        }

        if(scene==="dwarf_planet_impact"){
            var p=clamp(elapsed/10500,0,1);
            var pulse=Math.exp(-Math.pow((p-.535)/.105,2));
            if(pulse>.008){
                for(var w=0;w<5;w++){
                    var wp=clamp((p-.49)*1.8-w*.15,0,1);
                    finaleFxRing(c,475,166,22+wp*(250+w*35),14+wp*(165+w*22),-.25,
                        pulse*(1-wp)*.66,w%2?"rgba(255,230,202,.9)":"rgba(167,217,238,.86)",3-wp*1.7,time);
                }
                for(var d=0;d<count(34);d++){
                    var da=d*2.399+time*.0003;
                    var progress=clamp((p-.49)*2.1,0,1);
                    var rr=22+progress*(78+(d%6)*16);
                    c.save();c.globalAlpha=pulse*(.35+.5*(d%3)/3);
                    c.fillStyle=d%2?"#fff0d2":"#a8d7e8";c.shadowColor=c.fillStyle;c.shadowBlur=reduced?2:12;
                    c.beginPath();c.arc(475+Math.cos(da)*rr,166+Math.sin(da)*rr*.72,1.3+(d%3)*.65,0,Math.PI*2);
                    c.fill();c.restore();
                }
                if(!reduced&&pulse>.7){
                    c.save();c.globalAlpha=(pulse-.7)*.4;c.fillStyle="#fff8e9";c.fillRect(0,0,1000,600);c.restore();
                }
            }
            return;
        }

        if(scene==="reality_rift"){
            var rp=clamp(elapsed/12500,0,1);
            var tear=clamp((rp-.1)/.48,0,1);
            var cx=492,cy=288;
            for(var r=0;r<5;r++){
                var phase=(time*.00018+r*.2)%1;
                finaleFxRing(c,cx,cy,45+phase*225,24+phase*140,
                    time*(r%2?.0002:-.00016)+r*.7,
                    tear*(.2+.22*(1-phase)),r%2?"rgba(177,130,255,.82)":"rgba(106,222,247,.82)",2,time);
            }
            c.save();c.globalAlpha=tear*(.48+.2*Math.sin(time*.005));c.lineCap="round";
            for(var b=0;b<count(13);b++){
                var ba=b*2.399+.3,ex=cx+Math.cos(ba)*(115+tear*150),ey=cy+Math.sin(ba)*(90+tear*115);
                var bend=Math.sin(time*.008+b)*18;
                c.strokeStyle=b%2?"#b58aff":"#7deaff";c.lineWidth=b%4===0?2.8:1.35;
                c.shadowColor=c.strokeStyle;c.shadowBlur=reduced?2:15;
                c.beginPath();c.moveTo(cx+Math.cos(ba)*12,cy+Math.sin(ba)*12);
                c.lineTo(cx+Math.cos(ba)*54+bend,cy+Math.sin(ba)*43);
                c.lineTo(cx+Math.cos(ba+.13)*92,cy+Math.sin(ba+.13)*76+bend);
                c.lineTo(ex,ey);c.stroke();
            }
            c.restore();
            for(var mote=0;mote<count(26);mote++){
                var ma=mote*2.399+time*.00045,dist=100+(mote%6)*34;
                var pull=clamp((rp-.3)*1.45,0,1);
                c.save();c.globalAlpha=tear*(.18+(mote%4)*.1);
                c.fillStyle=mote%2?"#b99bff":"#8be8ff";c.shadowColor=c.fillStyle;c.shadowBlur=reduced?2:10;
                c.beginPath();c.arc(cx+Math.cos(ma)*dist*(1-pull*.55),cy+Math.sin(ma)*dist*.7*(1-pull*.55),
                    1.3+(mote%3)*.6,0,Math.PI*2);c.fill();c.restore();
            }
            return;
        }

        if(scene==="rift_aftermath"){
            var centerX=500,centerY=300;
            for(var i=0;i<count(42);i++){
                var phase2=(time*(.00014+(i%5)*.000025)+i*.071)%1;
                var angle=i*2.399,inner=16+phase2*510,outer=inner+42+(i%5)*18;
                c.save();c.globalAlpha=(.06+.24*(1-phase2))*(.6+.4*Math.sin(time*.002+i));
                c.strokeStyle=i%2?"#b39cff":"#8ae5f1";c.lineWidth=i%8===0?2:1;
                c.beginPath();
                c.moveTo(centerX+Math.cos(angle)*inner,centerY+Math.sin(angle)*inner*.62);
                c.lineTo(centerX+Math.cos(angle)*outer,centerY+Math.sin(angle)*outer*.62);
                c.stroke();c.restore();
            }
            for(var tr=0;tr<7;tr++){
                var q=(time*.0002+tr*.14)%1;
                finaleFxRing(c,500,300,40+q*480,24+q*280,
                    time*(tr%2?.0002:-.00017)+tr*.45,.12+(1-q)*.15,
                    tr%2?"rgba(179,151,255,.65)":"rgba(105,220,239,.62)",1.2,time);
            }
            return;
        }

        if(scene==="stellar_absorption"){
            var charge=clamp(elapsed/7500,0,1),x=500,y=325;
            for(var stream=0;stream<count(24);stream++){
                var sa=stream*Math.PI*2/count(24)+Math.sin(time*.0002+stream)*.08;
                var sx=x+Math.cos(sa)*475,sy=y+Math.sin(sa)*282;
                var bend=Math.sin(time*.0014+stream)*35;
                c.save();c.globalAlpha=(.16+.48*charge)*(.7+.3*Math.sin(time*.002+stream));
                c.strokeStyle=stream%2?"rgba(255,232,185,.82)":"rgba(172,188,255,.86)";
                c.lineWidth=1.1+(stream%3)*.5;c.shadowColor=c.strokeStyle;c.shadowBlur=reduced?2:12;
                c.beginPath();c.moveTo(sx,sy);
                c.bezierCurveTo((sx+x)*.5+bend,(sy+y)*.5,x+Math.cos(sa+1)*45,y+Math.sin(sa+1)*32,x,y);
                c.stroke();c.restore();
            }
            for(var orb=0;orb<4;orb++){
                var q2=(time*.00025+orb*.25)%1;
                finaleFxRing(c,x,y,24+q2*(135+charge*80),14+q2*(85+charge*54),
                    time*(orb%2?.0002:-.00016)+orb*.4,(1-q2)*(.16+charge*.22),
                    orb%2?"rgba(255,235,191,.82)":"rgba(179,188,255,.82)",1.7,time);
            }
            return;
        }

        if(scene==="stone_awakening"||scene==="stone_awakened"){
            var ap=scene==="stone_awakened"?1:clamp(elapsed/9000,0,1);
            var reveal=clamp((ap-.24)/.54,0,1);
            var climax=Math.exp(-Math.pow((ap-.72)/.1,2));
            var cx2=500,cy2=342;
            c.save();c.globalAlpha=.07+reveal*.17+climax*.13;
            var beam=c.createLinearGradient(cx2-70,0,cx2+70,0);
            beam.addColorStop(0,"rgba(155,174,255,0)");
            beam.addColorStop(.5,"rgba(255,245,219,.75)");
            beam.addColorStop(1,"rgba(155,174,255,0)");
            c.fillStyle=beam;c.beginPath();c.moveTo(cx2-12,cy2-25);
            c.lineTo(cx2-95,0);c.lineTo(cx2+95,0);c.lineTo(cx2+12,cy2-25);c.closePath();c.fill();c.restore();
            for(var wr=0;wr<5;wr++){
                var wp2=(time*.0003+wr*.2)%1;
                finaleFxRing(c,cx2,cy2,24+wp2*(260+reveal*90),14+wp2*(160+reveal*60),
                    wr*.24,(1-wp2)*(.12+reveal*.34+climax*.12),
                    wr%2?"rgba(209,199,255,.9)":"rgba(255,239,205,.9)",2.1-wp2,time);
            }
            for(var sp=0;sp<count(34);sp++){
                var ang=sp*2.399+time*.0005;
                var burst=clamp(reveal*1.8-(sp%6)*.04,0,1);
                var rad=24+burst*(42+(sp%7)*19);
                c.save();c.globalAlpha=(.12+reveal*.5)*(1-climax*.25);
                c.fillStyle=sp%2?"#fff0ca":"#bfc4ff";c.shadowColor=c.fillStyle;c.shadowBlur=reduced?2:11;
                c.beginPath();c.arc(cx2+Math.cos(ang)*rad,cy2+Math.sin(ang)*rad*.66,
                    1.3+(sp%3)*.7,0,Math.PI*2);c.fill();c.restore();
            }
            if(climax>.04&&!reduced){
                c.save();c.globalAlpha=climax*.16;c.fillStyle="#fff9ec";c.fillRect(0,0,1000,600);c.restore();
            }
        }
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

    function ensureArenaBackgroundCache() {
        if (arenaBackgroundCanvas && arenaBackgroundCtx) return true;
        try {
            arenaBackgroundCanvas = document.createElement("canvas");
            arenaBackgroundCanvas.width = 1000;
            arenaBackgroundCanvas.height = 600;
            arenaBackgroundCtx = arenaBackgroundCanvas.getContext("2d", { alpha: false });
            if (!arenaBackgroundCtx) throw new Error("2D context unavailable");

            var b = arenaBackgroundCtx;
            var bg = b.createLinearGradient(0, 0, 0, 600);
            bg.addColorStop(0, "#030713");
            bg.addColorStop(.48, "#080d25");
            bg.addColorStop(1, "#02040d");
            b.fillStyle = bg;
            b.fillRect(0, 0, 1000, 600);

            var nebulaA = b.createRadialGradient(185, 210, 8, 185, 210, 315);
            nebulaA.addColorStop(0, "rgba(47,94,190,.28)");
            nebulaA.addColorStop(.52, "rgba(40,48,135,.13)");
            nebulaA.addColorStop(1, "rgba(0,0,0,0)");
            b.fillStyle = nebulaA;
            b.fillRect(0, 0, 540, 510);

            var nebulaB = b.createRadialGradient(820, 390, 8, 820, 390, 270);
            nebulaB.addColorStop(0, "rgba(120,43,150,.17)");
            nebulaB.addColorStop(.55, "rgba(54,34,120,.09)");
            nebulaB.addColorStop(1, "rgba(0,0,0,0)");
            b.fillStyle = nebulaB;
            b.fillRect(520, 130, 480, 470);

            // The original planet drift is only a few pixels over many seconds.
            // Keep its detailed ring, atmosphere and surface as one reusable layer.
            b.save();
            b.translate(815, 150);
            b.rotate(0);
            b.strokeStyle = "rgba(156,190,255,.34)";
            b.lineWidth = 3;
            b.beginPath();
            b.ellipse(0, 0, 126, 34, -.28, 0, Math.PI * 2);
            b.stroke();
            var planet = b.createRadialGradient(-25, -31, 4, 0, 0, 88);
            planet.addColorStop(0, "#9ab5e8");
            planet.addColorStop(.35, "#425c9b");
            planet.addColorStop(.78, "#1c2a52");
            planet.addColorStop(1, "#080d20");
            b.fillStyle = planet;
            b.beginPath();
            b.arc(0, 0, 78, 0, Math.PI * 2);
            b.fill();
            b.save();
            b.beginPath();
            b.arc(0, 0, 78, 0, Math.PI * 2);
            b.clip();
            b.strokeStyle = "rgba(190,213,255,.22)";
            b.lineWidth = 4;
            b.beginPath();
            b.ellipse(-18, -8, 67, 20, -.35, -.8, 1.8);
            b.stroke();
            b.restore();
            b.restore();

            var vignette = b.createRadialGradient(500, 285, 120, 500, 285, 620);
            vignette.addColorStop(0, "rgba(0,0,0,0)");
            vignette.addColorStop(1, "rgba(0,0,0,.42)");
            b.fillStyle = vignette;
            b.fillRect(0, 0, 1000, 600);
            return true;
        } catch (e) {
            arenaBackgroundCanvas = null;
            arenaBackgroundCtx = null;
            return false;
        }
    }

    function drawArena(c, time) {
        if (ensureArenaBackgroundCache()) {
            c.drawImage(arenaBackgroundCanvas, 0, 0);
        } else {
            c.fillStyle = "#050919";
            c.fillRect(0, 0, 1000, 600);
        }

        var reduced = finaleFxReduced();
        var starCount = reduced ? 38 : 76;
        for (var i = 0; i < starCount; i++) {
            var depth = 0.12 + (i % 5) * 0.055;
            var x = ((i * 173.3 + 47 + time * depth * .012) % 1020 + 1020) % 1020 - 10;
            var y = ((i * 83.7 + 19 + time * depth * .003) % 575 + 575) % 575;
            var twinkle = .22 + .58 * (.5 + .5 * Math.sin(time * .0012 + i * 2.1));
            c.globalAlpha = twinkle;
            c.fillStyle = i % 9 === 0 ? "#a8d7ff" : (i % 7 === 0 ? "#d9c9ff" : "#d8d8d0");
            c.fillRect(x, y, i % 8 === 0 ? 2 : 1, i % 8 === 0 ? 2 : 1);
        }
        var dustCount = reduced ? 8 : 22;
        for (var dust = 0; dust < dustCount; dust++) {
            var phase = (time * (.000018 + (dust % 4) * .000006) + dust * .137) % 1;
            var dx = (dust * 97 + phase * 1120) % 1040 - 20;
            var dy = 35 + (dust * 61) % 510 + Math.sin(time * .0007 + dust) * 5;
            c.globalAlpha = .12 + (dust % 4) * .035;
            c.strokeStyle = dust % 5 === 0 ? "#9dcfff" : "#e5d9bb";
            c.lineWidth = dust % 6 === 0 ? 1.5 : .8;
            c.beginPath(); c.moveTo(dx - 5, dy - 2); c.lineTo(dx + 5, dy + 2); c.stroke();
        }
        var meteorCount = reduced ? 1 : 2;
        for (var meteor = 0; meteor < meteorCount; meteor++) {
            var mp = (time * .000035 + meteor * .53) % 1;
            var mx = ((meteor * 510 + mp * 1140) % 1120) - 60;
            var my = 75 + meteor * 165 + mp * 115;
            c.globalAlpha = Math.sin(mp * Math.PI) * .34;
            c.strokeStyle = "#b8dcff"; c.lineWidth = 1.2;
            c.beginPath(); c.moveTo(mx - 23, my - 12); c.lineTo(mx, my); c.stroke();
        }
        c.globalAlpha = 1;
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

    function drawGameStone(c, x, y, scale, alpha, time, broken, eyeFade, stretchX, stretchY, expressionOverride) {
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
                var expression = expressionOverride || getPrimeDialogueExpression(time);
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

    function ensureAftermathModelCanvas() {
        if (aftermathModelCanvas && aftermathModelCtx) return true;
        try {
            aftermathModelCanvas = document.createElement("canvas");
            aftermathModelCanvas.width = 400;
            aftermathModelCanvas.height = 500;
            aftermathModelCtx = aftermathModelCanvas.getContext("2d", { alpha: true });
            return !!aftermathModelCtx;
        } catch (e) {
            aftermathModelCanvas = null;
            aftermathModelCtx = null;
            return false;
        }
    }

    function getAftermathShardLayouts() {
        if (aftermathShardLayouts) return aftermathShardLayouts;
        var list = [];
        var centerPoints = [];
        for (var cp = 0; cp < 14; cp++) {
            var ca = cp / 14 * Math.PI * 2;
            var cr = 25 + Math.sin(cp * 2.17) * 2.1;
            centerPoints.push([Math.cos(ca) * cr, Math.sin(ca) * cr]);
        }
        list.push({
            points: centerPoints, cx: 0, cy: 0, index: 0, core: true,
            delay: 4150, duration: 2250, landX: 522, landY: 444,
            landingRotation: .24, rebuildDelay: .34, lift: 8
        });

        var count = 8;
        var sector = Math.PI * 2 / count;
        for (var i = 0; i < count; i++) {
            var a0 = i * sector - .012;
            var a1 = (i + 1) * sector + .012;
            var points = [];
            for (var outer = 0; outer <= 5; outer++) {
                var ot = outer / 5;
                var oa = a0 + (a1 - a0) * ot;
                var orad = 84 + Math.sin(ot * Math.PI * 2 + i * 1.31) * 3.4 + (i % 3) * 1.2;
                points.push([Math.cos(oa) * orad, Math.sin(oa) * orad]);
            }
            for (var inner = 5; inner >= 0; inner--) {
                var it = inner / 5;
                var ia = a0 + (a1 - a0) * it;
                var irad = 25 + Math.sin(it * Math.PI * 2 + i * 1.77) * 1.8;
                points.push([Math.cos(ia) * irad, Math.sin(ia) * irad]);
            }
            var sx = 0, sy = 0;
            for (var v = 0; v < points.length; v++) { sx += points[v][0]; sy += points[v][1]; }
            sx /= points.length; sy /= points.length;
            var middle = (a0 + a1) * .5;
            var dx = Math.cos(middle), dy = Math.sin(middle);
            var landDistance = 70 + (i % 4) * 21;
            list.push({
                points: points, cx: sx, cy: sy, index: i + 1, core: false,
                delay: 2700 + (i % 4) * 245 + (i % 2) * 90,
                duration: 2450 + (i % 3) * 330,
                landX: 500 + sx * 1.62 + dx * landDistance + ((i % 3) - 1) * 10,
                landY: 420 + (i % 4) * 13,
                landingRotation: (i % 2 ? 1 : -1) * (.36 + (i % 4) * .19),
                rebuildDelay: i % 3 === 0 ? 0 : (i % 3 === 1 ? .11 : .22),
                lift: 11 + (i % 4) * 7
            });
        }
        aftermathShardLayouts = list;
        return list;
    }

    function drawAftermathModelSnapshot(time, cracks, expression, eyeFade, reduced) {
        if (!ensureAftermathModelCanvas()) return null;
        var source = aftermathModelCtx;
        source.setTransform(1, 0, 0, 1, 0, 0);
        source.clearRect(0, 0, 400, 500);
        var rendered = false;
        try {
            rendered = typeof window.MBDrawLivingStoneSuperModel === "function" &&
                window.MBDrawLivingStoneSuperModel(source, time, reduced, expression, cracks, true) === true;
        } catch (e) {
            rendered = false;
        }
        if (!rendered) return null;
        if (eyeFade > 0) {
            source.save();
            source.translate(200, 128);
            drawGameStoneEyeFade(source, eyeFade);
            source.restore();
        }
        return aftermathModelCanvas;
    }

    function drawAftermathShard(c, source, shard, x, y, rotation, alpha, edgeAlpha, scale) {
        if (!source || alpha <= .001) return;
        c.save();
        c.translate(x, y);
        c.rotate(rotation);
        c.scale(scale, scale);
        c.translate(-200 - shard.cx, -128 - shard.cy);
        c.beginPath();
        for (var i = 0; i < shard.points.length; i++) {
            var px = 200 + shard.points[i][0], py = 128 + shard.points[i][1];
            if (i === 0) c.moveTo(px, py);
            else c.lineTo(px, py);
        }
        c.closePath();
        c.clip();
        c.globalAlpha *= alpha;
        c.drawImage(source, 0, 0);
        if (edgeAlpha > .002) {
            c.globalAlpha = edgeAlpha;
            c.strokeStyle = "rgba(255,218,160,.9)";
            c.lineWidth = 1.25 / scale;
            c.shadowColor = "#e9b86c";
            c.shadowBlur = finaleFxReduced() ? 1 : 5;
            c.stroke();
        }
        c.restore();
    }

    function ensureAftermathBodyCanvas() {
        if (aftermathBodyCanvas && aftermathBodyCtx) return true;
        try {
            aftermathBodyCanvas = document.createElement("canvas");
            aftermathBodyCanvas.width = 400;
            aftermathBodyCanvas.height = 500;
            aftermathBodyCtx = aftermathBodyCanvas.getContext("2d", { alpha: true });
            return !!aftermathBodyCtx;
        } catch (e) {
            aftermathBodyCanvas = null;
            aftermathBodyCtx = null;
            return false;
        }
    }

    function getFinalStoneShardLayouts() {
        if (finalStoneShardLayouts) return finalStoneShardLayouts;
        var seeds = [];
        var rings = [
            { count: 12, radius: 83, phase: -.13, spread: 5 },
            { count: 8, radius: 53, phase: .19, spread: 5 },
            { count: 4, radius: 25, phase: .43, spread: 3 }
        ];
        for (var ring = 0; ring < rings.length; ring++) {
            var cfg = rings[ring];
            for (var i = 0; i < cfg.count; i++) {
                var a = cfg.phase + i * Math.PI * 2 / cfg.count;
                var r = cfg.radius + Math.sin(i * 2.37 + ring * 1.9) * cfg.spread;
                seeds.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, ring: ring });
            }
        }
        seeds.push({ x: -3, y: 1, ring: 3 });

        function clipByHalfPlane(poly, nx, ny, limit) {
            var out = [];
            if (!poly.length) return out;
            for (var p = 0; p < poly.length; p++) {
                var a = poly[p], b = poly[(p + 1) % poly.length];
                var da = nx * a[0] + ny * a[1] - limit;
                var db = nx * b[0] + ny * b[1] - limit;
                var aInside = da <= 0.0001, bInside = db <= 0.0001;
                if (aInside && bInside) {
                    out.push([b[0], b[1]]);
                } else if (aInside && !bInside) {
                    var tOut = da / (da - db);
                    out.push([a[0] + (b[0] - a[0]) * tOut, a[1] + (b[1] - a[1]) * tOut]);
                } else if (!aInside && bInside) {
                    var tIn = da / (da - db);
                    out.push([a[0] + (b[0] - a[0]) * tIn, a[1] + (b[1] - a[1]) * tIn]);
                    out.push([b[0], b[1]]);
                }
            }
            return out;
        }

        var layouts = [];
        for (var s = 0; s < seeds.length; s++) {
            var seed = seeds[s];
            var poly = [[-108,-118],[108,-118],[108,118],[-108,118]];
            for (var other = 0; other < seeds.length && poly.length; other++) {
                if (other === s) continue;
                var competitor = seeds[other];
                var nx = 2 * (competitor.x - seed.x);
                var ny = 2 * (competitor.y - seed.y);
                var limit = competitor.x * competitor.x + competitor.y * competitor.y -
                    seed.x * seed.x - seed.y * seed.y;
                poly = clipByHalfPlane(poly, nx, ny, limit);
            }
            if (poly.length < 3) continue;
            var cx = 0, cy = 0;
            for (var v = 0; v < poly.length; v++) { cx += poly[v][0]; cy += poly[v][1]; }
            cx /= poly.length; cy /= poly.length;
            layouts.push({
                points: poly, cx: cx, cy: cy, index: s, ring: seed.ring,
                radial: Math.sqrt(cx * cx + cy * cy),
                delay: 1050 + (1 - clamp(Math.sqrt(cx * cx + cy * cy) / 118, 0, 1)) * 4300 + (s % 4) * 105,
                vx: Math.cos(Math.atan2(cy, cx) + (s % 2 ? .18 : -.18)) * (20 + (s % 5) * 8) + (s % 2 ? 10 : -10),
                vy: -66 - (s % 5) * 15,
                gravity: 250 + (s % 4) * 12,
                spin: (s % 2 ? 1 : -1) * (.46 + (s % 5) * .17),
                floorY: 492 + (s % 4) * 5
            });
        }
        finalStoneShardLayouts = layouts;
        return layouts;
    }

    function getInitialFinalDetachedShards(shards) {
        var selected = [];
        var outer = shards.filter(function (shard) { return shard.ring === 0; });
        outer.sort(function (a, b) { return b.radial - a.radial; });
        for (var i = 0; i < Math.min(4, outer.length); i++) selected.push(outer[i].index);
        return selected;
    }

    function isFinalShardDetached(index, detached) {
        for (var i = 0; i < detached.length; i++) if (detached[i] === index) return true;
        return false;
    }

    function buildFinalCollapsePieces(source, shards) {
        if (!source) return false;
        try {
            for (var i = 0; i < shards.length; i++) {
                var shard = shards[i];
                var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
                for (var p = 0; p < shard.points.length; p++) {
                    minX = Math.min(minX, shard.points[p][0]);
                    maxX = Math.max(maxX, shard.points[p][0]);
                    minY = Math.min(minY, shard.points[p][1]);
                    maxY = Math.max(maxY, shard.points[p][1]);
                }
                var pad = 2;
                var left = Math.floor(200 + minX - pad);
                var top = Math.floor(128 + minY - pad);
                var width = Math.max(2, Math.ceil(maxX - minX + pad * 2));
                var height = Math.max(2, Math.ceil(maxY - minY + pad * 2));
                var piece = document.createElement("canvas");
                piece.width = width;
                piece.height = height;
                var pc = piece.getContext("2d", { alpha: true });
                if (!pc) return false;
                pc.save();
                pc.beginPath();
                for (var v = 0; v < shard.points.length; v++) {
                    var px = 200 + shard.points[v][0] - left;
                    var py = 128 + shard.points[v][1] - top;
                    if (v === 0) pc.moveTo(px, py);
                    else pc.lineTo(px, py);
                }
                pc.closePath();
                pc.clip();
                pc.drawImage(source, -left, -top);
                pc.restore();
                shard.canvas = piece;
                shard.drawOffsetX = left - (200 + shard.cx);
                shard.drawOffsetY = top - (128 + shard.cy);
            }
            return true;
        } catch (e) {
            return false;
        }
    }

    function drawFinalStoneBody(c, source, shards, detached, x, y, scale, rotation, alpha, forceRefresh) {
        if (!source || !ensureAftermathBodyCanvas()) return false;
        var key = detached.slice().sort(function (a, b) { return a - b; }).join(",");
        if (forceRefresh || key !== aftermathBodyDetachedKey) {
            var b = aftermathBodyCtx;
            b.setTransform(1, 0, 0, 1, 0, 0);
            b.globalAlpha = 1;
            b.globalCompositeOperation = "source-over";
            b.clearRect(0, 0, 400, 500);
            b.drawImage(source, 0, 0);
            b.globalCompositeOperation = "destination-out";
            for (var i = 0; i < shards.length; i++) {
                if (!isFinalShardDetached(shards[i].index, detached)) continue;
                var points = shards[i].points;
                b.beginPath();
                for (var p = 0; p < points.length; p++) {
                    var px = 200 + points[p][0], py = 128 + points[p][1];
                    if (p === 0) b.moveTo(px, py);
                    else b.lineTo(px, py);
                }
                b.closePath();
                b.fill();
            }
            b.globalCompositeOperation = "source-over";
            aftermathBodyDetachedKey = key;
        }
        c.save();
        c.globalAlpha *= alpha == null ? 1 : alpha;
        c.translate(x, y);
        c.rotate(rotation || 0);
        c.scale(scale, scale);
        c.translate(-200, -128);
        c.drawImage(aftermathBodyCanvas, 0, 0);
        c.restore();
        return true;
    }

    function drawPreDetachedFinalShard(c, source, shard, x, y, scale, progress, time, alpha, bodyRotation) {
        var angle = Math.atan2(shard.cy, shard.cx);
        var gap = 2.5 + progress * 5.5;
        var px = x + shard.cx * scale + Math.cos(angle) * gap;
        var py = y + shard.cy * scale + Math.sin(angle) * gap + progress * 4.5;
        drawAftermathShard(c, source, shard, px, py, bodyRotation || 0, alpha == null ? 1 : alpha,
            finaleFxReduced() ? .22 : .42, scale);
    }

    function drawUnstablePrime(c, x, y, scale, time, elapsed, expression, rotation) {
        var reduced = finaleFxReduced();
        var shards = getFinalStoneShardLayouts();
        var initial = getInitialFinalDetachedShards(shards);
        var progress = clamp((Number(elapsed) || 0) / 9000, 0, 1);
        var cracks = .76 + progress * .18;
        var snapshot = drawAftermathModelSnapshot(time, cracks, expression || "talk", .035 + progress * .045, reduced);
        if (!snapshot) {
            drawGameStone(c, x, y, scale, 1, time, cracks, .04, 1 + Math.sin(time * .014) * .004,
                1 - Math.sin(time * .014) * .004, expression || "talk");
            return;
        }
        if (!drawFinalStoneBody(c, snapshot, shards, initial, x, y, scale, rotation || 0, 1, true)) {
            drawGameStone(c, x, y, scale, 1, time, cracks, .04, 1, 1, expression || "talk");
            return;
        }
        for (var i = 0; i < shards.length; i++) {
            if (isFinalShardDetached(shards[i].index, initial)) {
                drawPreDetachedFinalShard(c, snapshot, shards[i], x, y, scale, progress, time, 1, rotation);
            }
        }
    }

    function drawFinalFragmentMotion(c, shard, x, y, scale, elapsed, delay, preProgress) {
        var originX = x + shard.cx * scale;
        var originY = y + shard.cy * scale;
        var preAngle = Math.atan2(shard.cy, shard.cx);
        var preGap = 2.5 + preProgress * 5.5;
        var initialX = originX + Math.cos(preAngle) * preGap;
        var initialY = originY + Math.sin(preAngle) * preGap + preProgress * 4.5;
        var age = Math.max(0, (elapsed - delay) / 1000);
        var gravity = shard.gravity;
        var vx = shard.vx;
        var vy = shard.vy;
        var floorY = Math.max(shard.floorY, initialY + 5);
        var hitTime = 0;
        if (initialY < floorY) {
            hitTime = (-vy + Math.sqrt(vy * vy + 2 * gravity * (floorY - initialY))) / gravity;
        }
        var px, py, rotation;
        if (age <= hitTime) {
            px = initialX + vx * age;
            py = initialY + vy * age + .5 * gravity * age * age;
            rotation = shard.spin * age;
        } else {
            var hitVy = vy + gravity * hitTime;
            var bounceSpeed = Math.min(54, Math.max(15, hitVy * .16));
            var afterHit = age - hitTime;
            var bounceDuration = 2 * bounceSpeed / gravity;
            var xAtHit = initialX + vx * hitTime;
            if (afterHit < bounceDuration) {
                py = floorY - bounceSpeed * afterHit + .5 * gravity * afterHit * afterHit;
                px = xAtHit + vx * .28 * afterHit;
            } else {
                py = floorY;
                var bounceTravel = vx * .28 * bounceDuration;
                var rollTime = afterHit - bounceDuration;
                px = xAtHit + bounceTravel + vx * .08 * Math.min(rollTime, 1.2);
            }
            rotation = shard.spin * (hitTime + Math.min(afterHit, 1.8) * .24);
        }
        c.save();
        c.translate(px, py);
        c.rotate(rotation);
        c.scale(scale, scale);
        if (shard.canvas) c.drawImage(shard.canvas, shard.drawOffsetX, shard.drawOffsetY);
        else if (finalCollapseSnapshot) {
            c.restore();
            drawAftermathShard(c, finalCollapseSnapshot, shard, px, py, rotation, 1,
                finaleFxReduced() ? .2 : .36, scale);
            if (age > hitTime + .12) {
                c.save();
                c.globalAlpha = .12;
                c.fillStyle = "#020308";
                c.beginPath();
                c.ellipse(px, floorY + 7, 7 + (shard.ring === 0 ? 8 : 13), 2.1, rotation * .12, 0, Math.PI * 2);
                c.fill();
                c.restore();
            }
            return;
        }
        c.restore();
        if (age > hitTime + .12) {
            c.save();
            c.globalAlpha = .12;
            c.fillStyle = "#020308";
            c.beginPath();
            c.ellipse(px, floorY + 7, 7 + (shard.ring === 0 ? 8 : 13), 2.1, rotation * .12, 0, Math.PI * 2);
            c.fill();
            c.restore();
        }
    }

    function drawAftermath(c, elapsed, time) {
        var reduced = finaleFxReduced();
        var scale = 1.62;
        var shards = getAftermathShardLayouts();
        var seconds = Math.max(0, elapsed / 1000);
        var hitPulse = Math.exp(-Math.pow((elapsed - 330) / 185, 2));
        var cameraZoomIn = clamp(elapsed / 470, 0, 1);
        cameraZoomIn = cameraZoomIn * cameraZoomIn * (3 - 2 * cameraZoomIn);
        var cameraZoomOut = clamp((elapsed - 1050) / 1650, 0, 1);
        cameraZoomOut = cameraZoomOut * cameraZoomOut * (3 - 2 * cameraZoomOut);
        var zoom = 1 + .19 * cameraZoomIn * (1 - cameraZoomOut);
        var rebuildProgress = clamp((elapsed - 11500) / 8500, 0, 1);
        var rebuildEase = rebuildProgress < .5
            ? 2 * rebuildProgress * rebuildProgress
            : 1 - Math.pow(-2 * rebuildProgress + 2, 2) / 2;
        var breakProgress = clamp((elapsed - 1750) / 7100, 0, 1);
        var crackAmount = clamp(.025 + breakProgress * .975, 0, 1);
        // После восстановления швы не исчезают: Камень собрался обратно, но держится из последних сил.
        if (rebuildProgress > 0) crackAmount = 1 - rebuildEase * .22;
        var eyeFade = clamp((elapsed - 4650) / 4100, 0, 1) * (1 - clamp(rebuildEase * 1.18, 0, 1));
        var expression = elapsed < 930 ? "surprised" : "idle";
        var snapshot = drawAftermathModelSnapshot(time, crackAmount, expression, eyeFade, reduced);

        var landingShake = 0;
        if (elapsed > 5000 && elapsed < 11000) {
            for (var pulseIndex = 0; pulseIndex < shards.length; pulseIndex++) {
                var landingAt = shards[pulseIndex].delay + shards[pulseIndex].duration;
                var lp = Math.exp(-Math.pow((elapsed - landingAt) / 190, 2));
                landingShake += lp * (reduced ? .55 : 1.9);
            }
        }
        var restoredTremble = clamp((elapsed - 19000) / 3000, 0, 1);
        var shake = hitPulse * (reduced ? 3.8 : 8.5) + landingShake +
            Math.sin(time * .019) * restoredTremble * (reduced ? .55 : 2.1);
        var zoomRecoil = hitPulse * 7;
        c.save();
        c.translate(500, 330);
        c.scale(zoom, zoom);
        c.translate(-500, -330);
        c.translate(Math.sin(time * .061) * shake, Math.cos(time * .073) * shake * .58);
        drawArena(c, time);

        // A single heavy impact, followed by a held beat of silence.
        if (hitPulse > .012) {
            c.save();
            c.globalAlpha = hitPulse * .34;
            c.strokeStyle = "#ffe4b2";
            c.lineWidth = 3.2;
            c.shadowColor = "#ffd08b";
            c.shadowBlur = reduced ? 5 : 18;
            c.beginPath();
            c.ellipse(500, 330, 42 + (1 - hitPulse) * 125, 20 + (1 - hitPulse) * 62, -.08, 0, Math.PI * 2);
            c.stroke();
            c.restore();
            if (!reduced) {
                c.save();
                c.globalAlpha = hitPulse * .12;
                c.fillStyle = "#fff1d2";
                c.beginPath();
                c.arc(500, 330, 42 + (1 - hitPulse) * 24, 0, Math.PI * 2);
                c.fill();
                c.restore();
            }
        }

        // Camera follows the recoil, then settles before the shell begins to split.
        if (elapsed < 2650) {
            if (snapshot) {
                c.save();
                c.translate(500 - zoomRecoil, 330 - hitPulse * 5);
                c.scale(scale, scale);
                c.translate(-200, -128);
                c.drawImage(snapshot, 0, 0);
                c.restore();
            } else {
                drawGameStone(c, 500 - zoomRecoil, 330 - hitPulse * 5, scale, 1, time, crackAmount, eyeFade, 1, 1, expression);
            }
        } else if (snapshot) {
            for (var shardIndex = 0; shardIndex < shards.length; shardIndex++) {
                var shard = shards[shardIndex];
                var originX = 500 + shard.cx * scale;
                var originY = 330 + shard.cy * scale;
                var px, py, rotation, fallProgress = 0;

                if (elapsed < 11500) {
                    var flightTime = clamp((elapsed - shard.delay) / shard.duration, 0, 1);
                    fallProgress = flightTime;
                    var dx = shard.landX - originX;
                    var dy = shard.landY - originY;
                    px = originX + dx * flightTime * .24 + dx * .76 * flightTime * flightTime;
                    py = originY - shard.lift * flightTime + (dy + shard.lift) * flightTime * flightTime;
                    rotation = shard.landingRotation * flightTime +
                        Math.sin(flightTime * Math.PI) * .1;
                } else {
                    var localRebuild = clamp((rebuildProgress - shard.rebuildDelay) / (1 - shard.rebuildDelay), 0, 1);
                    var pieceEase = localRebuild < .5
                        ? 2 * localRebuild * localRebuild
                        : 1 - Math.pow(-2 * localRebuild + 2, 2) / 2;
                    px = shard.landX + (originX - shard.landX) * pieceEase;
                    py = shard.landY + (originY - shard.landY) * pieceEase -
                        Math.sin(pieceEase * Math.PI) * 15;
                    rotation = shard.landingRotation * (1 - pieceEase) +
                        Math.sin(pieceEase * Math.PI) * .08;
                }

                var seamAlpha = clamp((elapsed - 2550) / 700, 0, 1) *
                    (1 - clamp(rebuildEase * 1.35, 0, 1));
                drawAftermathShard(c, snapshot, shard, px, py, rotation, 1, seamAlpha * (reduced ? .36 : .7), scale);
            }
        }

        // The small original stone remains after the outer shell has fallen away.
        var remnantIn = clamp((elapsed - 6800) / 1150, 0, 1);
        var remnantOut = 1 - clamp((rebuildEase - .58) / .37, 0, 1);
        var coreY = 438 - rebuildEase * 105;
        if (remnantIn > 0 && remnantOut > 0 && elapsed >= 2650) {
            c.save();
            c.globalAlpha = remnantIn * remnantOut;
            c.fillStyle = "rgba(239,185,104,.14)";
            c.shadowColor = "#e9b65f";
            c.shadowBlur = reduced ? 7 : 20;
            c.beginPath();
            c.ellipse(500, coreY + 9, 29 + Math.sin(time * .003) * 2, 8, 0, 0, Math.PI * 2);
            c.fill();
            c.restore();
            drawOrdinaryPebble(c, 500, coreY, 19, .22 + Math.sin(time * .0035) * .035, time, remnantIn * remnantOut);
        }

        // Fine dust reveals the impact zone without filling the screen with particles.
        var dustCount = reduced ? 7 : 15;
        if (elapsed > 4300 && elapsed < 19000) {
            for (var dust = 0; dust < dustCount; dust++) {
                var phase = (time * (.000045 + (dust % 4) * .000012) + dust * .113) % 1;
                var dustX = 500 + Math.sin(dust * 2.17) * (40 + phase * 270);
                var dustY = 454 - phase * (75 + (dust % 5) * 18);
                c.save();
                c.globalAlpha = (1 - phase) * .28 * (1 - rebuildEase * .6);
                c.fillStyle = dust % 3 === 0 ? "#f0d7ac" : "#aaa59b";
                c.beginPath();
                c.arc(dustX, dustY, .8 + (dust % 3) * .55, 0, Math.PI * 2);
                c.fill();
                c.restore();
            }
        }

        // During reconstruction, the recovered fragments create one restrained energy halo.
        if (rebuildProgress > .2) {
            var assemblyPulse = Math.sin(rebuildProgress * Math.PI);
            c.save();
            c.globalAlpha = assemblyPulse * (reduced ? .12 : .2);
            c.strokeStyle = "#f4d8a2";
            c.lineWidth = 1.8;
            c.shadowColor = "#e4bd7a";
            c.shadowBlur = reduced ? 3 : 10;
            c.beginPath();
            c.ellipse(500, 345, 90 + rebuildProgress * 95, 27 + rebuildProgress * 28, 0, 0, Math.PI * 2);
            c.stroke();
            c.restore();
        }

        // The assembled model is already made of the same moving pieces; no ghost model is layered over rubble.
        if (rebuildProgress > .96 && hitPulse < .01) {
            c.save();
            c.globalAlpha = clamp((rebuildProgress - .96) * 22, 0, .22);
            c.strokeStyle = "#ffd995";
            c.lineWidth = 1.4;
            c.shadowColor = "#f1c77d";
            c.shadowBlur = reduced ? 2 : 8;
            c.beginPath();
            c.ellipse(500, 345, 135, 82, 0, 0, Math.PI * 2);
            c.stroke();
            c.restore();
        }
        c.restore();
        drawHeart(c, 500, 515, 20, .84 + Math.sin(time * .004) * .08);
    }



    function drawFlatStone2D(c, x, y, scale, alpha) {
        c.save();
        c.translate(x, y);
        c.scale(scale, scale);
        c.globalAlpha *= alpha;
        // A genuine flat silhouette: no side wall, depth shading or volume cues.
        c.fillStyle = "#80624b";
        c.strokeStyle = "#d0ad82";
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(-2, -105);
        c.lineTo(58, -88);
        c.lineTo(91, -37);
        c.lineTo(79, 45);
        c.lineTo(34, 94);
        c.lineTo(-42, 89);
        c.lineTo(-92, 42);
        c.lineTo(-84, -34);
        c.lineTo(-48, -83);
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = "#ff3c2b";
        c.beginPath();
        c.arc(-31, -15, 9, 0, Math.PI * 2);
        c.arc(31, -15, 9, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#170d0a";
        c.beginPath();
        c.arc(-31, -15, 3.2, 0, Math.PI * 2);
        c.arc(31, -15, 3.2, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = "rgba(33,15,10,.88)";
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(-26, 42);
        c.lineTo(-4, 54);
        c.lineTo(18, 38);
        c.stroke();
        c.restore();
    }

    function drawTesseract(c, cx, cy, time, scale) {
        var vertices = [];
        var angleA = time * .00042;
        var angleB = time * .00029 + .7;
        var angleC = time * .00021;
        function rotatePair(a, b, angle) {
            var ca = Math.cos(angle), sa = Math.sin(angle);
            return [a * ca - b * sa, a * sa + b * ca];
        }
        for (var mask = 0; mask < 16; mask++) {
            var x = mask & 1 ? 1 : -1;
            var y = mask & 2 ? 1 : -1;
            var z = mask & 4 ? 1 : -1;
            var w = mask & 8 ? 1 : -1;
            var pair = rotatePair(x, w, angleA);
            x = pair[0]; w = pair[1];
            pair = rotatePair(y, z, angleB);
            y = pair[0]; z = pair[1];
            pair = rotatePair(x, y, angleC);
            x = pair[0]; y = pair[1];
            // Perspective projection from four coordinates into the visible 2D screen.
            var perspective = 3.35 / (3.55 - w * .42);
            var px = (x * .79 + z * .2) * perspective;
            var py = (y * .77 - z * .16) * perspective;
            vertices.push([cx + px * scale, cy + py * scale * .78, w]);
        }
        c.save();
        c.lineWidth = 1.45;
        // 32 edges of a projected hypercube, separated into two depth layers.
        for (var layer = 0; layer < 2; layer++) {
            c.beginPath();
            for (var i = 0; i < 16; i++) {
                for (var bit = 0; bit < 4; bit++) {
                    var j = i ^ (1 << bit);
                    if (j <= i || ((vertices[i][2] > 0) ? 1 : 0) !== layer) continue;
                    c.moveTo(vertices[i][0], vertices[i][1]);
                    c.lineTo(vertices[j][0], vertices[j][1]);
                }
            }
            c.strokeStyle = layer ? "rgba(255,215,145,.88)" : "rgba(119,211,255,.92)";
            c.globalAlpha = layer ? .82 : .62;
            c.shadowColor = layer ? "#ffd58f" : "#71d4ff";
            c.shadowBlur = 8;
            c.stroke();
        }
        c.shadowBlur = 0;
        for (var v = 0; v < vertices.length; v++) {
            c.globalAlpha = .72;
            c.fillStyle = vertices[v][2] > 0 ? "#ffe0a6" : "#9deaff";
            c.beginPath();
            c.arc(vertices[v][0], vertices[v][1], 2.6, 0, Math.PI * 2);
            c.fill();
        }
        c.restore();
    }

    function drawGeometry(c, elapsed, time, forcedStage) {
        drawArena(c, time);
        var stage = clamp(Math.floor(Number(forcedStage) || 0), 0, 3);
        var local = clamp(elapsed / 1800, 0, 1);
        var smooth = local * local * (3 - 2 * local);
        var pulse = .5 + .5 * Math.sin(time * .0025);

        if (stage === 0) {
            // Одно измерение: от тела остаётся только линия.
            var length = 94 + smooth * 116;
            var centerX = 500, lineY = 350;
            c.save();
            c.globalAlpha = .18;
            c.strokeStyle = "#8bcfff";
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(170, lineY);
            c.lineTo(830, lineY);
            c.stroke();
            c.restore();

            c.save();
            c.strokeStyle = "#8fe6ff";
            c.lineWidth = 12;
            c.lineCap = "round";
            c.shadowColor = "#58cfff";
            c.shadowBlur = 18;
            c.beginPath();
            c.moveTo(centerX - length, lineY);
            c.lineTo(centerX + length, lineY);
            c.stroke();
            c.shadowBlur = 0;
            c.fillStyle = "#fff2ce";
            c.beginPath();
            c.arc(centerX + Math.sin(time * .002) * length * .82, lineY, 8, 0, Math.PI * 2);
            c.fill();
            c.restore();
            for (var tick = 0; tick < 13; tick++) {
                var tx = 200 + tick * 50;
                c.strokeStyle = "rgba(190,221,242,.5)";
                c.lineWidth = 1;
                c.beginPath();
                c.moveTo(tx, lineY - 9);
                c.lineTo(tx, lineY + 9);
                c.stroke();
            }
        } else if (stage === 1) {
            // Два измерения: плоский силуэт существует только на поверхности.
            var planeAlpha = .25 + smooth * .45;
            c.save();
            c.translate(500, 350);
            c.globalAlpha = planeAlpha;
            c.fillStyle = "rgba(73,139,177,.13)";
            c.strokeStyle = "rgba(116,210,245,.74)";
            c.lineWidth = 1.4;
            c.beginPath();
            c.moveTo(-260, 70);
            c.lineTo(205, 70);
            c.lineTo(260, -95);
            c.lineTo(-205, -95);
            c.closePath();
            c.fill();
            c.stroke();
            for (var row = 0; row < 7; row++) {
                var yy = -75 + row * 23;
                c.beginPath(); c.moveTo(-228 + row * 2.3, yy); c.lineTo(226 - row * 2.3, yy); c.stroke();
            }
            for (var column = 0; column < 13; column++) {
                var xx = -220 + column * 36;
                c.beginPath(); c.moveTo(xx, -91); c.lineTo(xx + 48, 67); c.stroke();
            }
            c.restore();
            drawFlatStone2D(c, 500, 312, 1.03 + smooth * .08, .96);
        } else if (stage === 2) {
            // Три измерения: возвращается полноценное объёмное тело.
            c.save();
            c.translate(500, 333);
            c.rotate(time * .00012);
            c.strokeStyle = "rgba(139,209,240,.48)";
            c.lineWidth = 1.5;
            c.beginPath();
            c.moveTo(-154, -150); c.lineTo(115, -150); c.lineTo(155, -95); c.lineTo(-112, -95); c.closePath();
            c.moveTo(-154, -150); c.lineTo(-154, 112); c.lineTo(115, 112); c.lineTo(115, -150);
            c.moveTo(-112, -95); c.lineTo(-112, 165); c.lineTo(155, 165); c.lineTo(155, -95);
            c.moveTo(-154, 112); c.lineTo(-112, 165);
            c.moveTo(115, 112); c.lineTo(155, 165);
            c.stroke();
            c.restore();
            drawGameStone(c, 500, 337, 1.42, 1, time, .15, .02);
        } else {
            // Четыре измерения: проекция гиперкуба и несколько срезов одной формы.
            drawTesseract(c, 500, 319, time, 126 + smooth * 20);
            c.save();
            c.globalAlpha = .2 + smooth * .08;
            drawFlatStone2D(c, 337, 324, .53, .78);
            drawFlatStone2D(c, 663, 324, .53, .78);
            c.restore();
            drawGameStone(c, 500, 337, 1.13, 1, time, .08, .01);
            c.save();
            c.strokeStyle = "rgba(255,218,156,.82)";
            c.lineWidth = 1.8;
            c.setLineDash([6, 6]);
            c.beginPath();
            c.moveTo(384, 325); c.lineTo(455, 325);
            c.moveTo(545, 325); c.lineTo(616, 325);
            c.stroke();
            c.setLineDash([]);
            c.restore();
        }

        // Едва заметная линия удерживает композицию, не превращая сцену в инфографику.
        c.save();
        c.globalAlpha = .18 + pulse * .08;
        c.strokeStyle = stage === 3 ? "#e4c28d" : "#90cde8";
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(90, 530); c.lineTo(910, 530);
        c.stroke();
        c.restore();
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

    function drawPlanetBirth(c, elapsed, time) {
        var p = clamp(elapsed / 9500, 0, 1);
        var reduced = finaleFxReduced();
        var cx = 638 + Math.sin(time * .00016) * 9;
        var cy = 326 + Math.cos(time * .00013) * 4;
        var radius = 142 + clamp(p / .2, 0, 1) * 93;
        var crust = clamp((p - .16) / .42, 0, 1);
        var cooling = clamp((p - .28) / .42, 0, 1);
        var oceans = clamp((p - .52) / .27, 0, 1);
        var mature = clamp((p - .72) / .28, 0, 1);
        var matureEase = mature * mature * (3 - 2 * mature);

        drawSky(c, time, false);
        var sunX = 230 + Math.sin(time * .00008) * 35;
        var sun = c.createRadialGradient(sunX, 115, 3, sunX, 115, 340);
        sun.addColorStop(0, "rgba(255,235,184,.25)");
        sun.addColorStop(.24, "rgba(255,216,154,.10)");
        sun.addColorStop(1, "rgba(255,216,154,0)");
        c.fillStyle = sun; c.fillRect(0, 0, 620, 520);

        // A young planet forms through accretion before it settles into a sphere.
        var gather = 1 - clamp(p / .22, 0, 1);
        for (var rock = 0; rock < (reduced ? 7 : 11); rock++) {
            var angle = rock * 2.399 + time * .000075 * (rock % 2 ? 1 : -1);
            var orbit = radius + 65 + (rock % 4) * 42;
            var pull = 1 - gather * .48;
            var rx = cx + Math.cos(angle) * orbit * pull;
            var ry = cy + Math.sin(angle) * orbit * .56 * pull;
            var size = 3 + (rock % 4) * 2.2;
            c.save();
            c.translate(rx, ry);
            c.rotate(angle + time * .0002);
            c.globalAlpha = .75 * (1 - matureEase * .6);
            c.fillStyle = rock % 2 ? "#99715b" : "#d08b52";
            c.beginPath();
            c.moveTo(-size, -size * .5); c.lineTo(size * .55, -size);
            c.lineTo(size * 1.15, size * .2); c.lineTo(size * .1, size);
            c.lineTo(-size * .8, size * .5); c.closePath();
            c.fill();
            c.restore();
        }

        c.save();
        c.translate(cx, cy);
        c.scale(radius / 235, radius / 235);
        c.beginPath();
        c.arc(0, 0, 235, 0, Math.PI * 2);
        c.clip();

        var molten = c.createRadialGradient(-74, -88, 8, 4, 12, 286);
        molten.addColorStop(0, "#ffe18a");
        molten.addColorStop(.18, "#f58a3d");
        molten.addColorStop(.46, "#b84025");
        molten.addColorStop(.76, "#57242a");
        molten.addColorStop(1, "#171b2b");
        c.fillStyle = molten;
        c.fillRect(-240, -240, 480, 480);

        // Broad rivers of lava make the first frame unmistakably incandescent.
        c.save();
        c.globalAlpha = 1 - cooling * .72;
        c.lineCap = "round";
        c.lineJoin = "round";
        c.shadowColor = "#ff6d28";
        c.shadowBlur = reduced ? 3 : 18;
        var lavaPaths = [
            [[-205,-105],[-148,-66],[-115,-12],[-64,8],[-34,74],[12,112]],
            [[-82,-225],[-55,-166],[-4,-132],[24,-72],[78,-37],[112,22]],
            [[176,-142],[132,-101],[143,-44],[93,9],[106,78],[64,154]],
            [[-210,82],[-159,56],[-115,92],[-78,150],[-22,174]]
        ];
        for (var lava = 0; lava < lavaPaths.length; lava++) {
            c.strokeStyle = lava % 2 ? "#ffb14f" : "#fff0a0";
            c.lineWidth = lava % 2 ? 11 : 4.5;
            c.beginPath();
            for (var lp = 0; lp < lavaPaths[lava].length; lp++) {
                var point = lavaPaths[lava][lp];
                if (lp === 0) c.moveTo(point[0], point[1]);
                else c.lineTo(point[0], point[1]);
            }
            c.stroke();
        }
        c.restore();

        // The crust spreads as dark basalt plates while molten cracks remain visible between them.
        if (crust > .01) {
            c.save();
            c.globalAlpha = crust * .96;
            c.fillStyle = "#34343a";
            var plates = [
                [[-235,-80],[-185,-166],[-115,-147],[-104,-80],[-156,-25],[-226,-19]],
                [[-88,-232],[-12,-222],[28,-164],[-20,-111],[-99,-135]],
                [[62,-210],[168,-191],[219,-125],[167,-59],[92,-92],[42,-145]],
                [[-224,48],[-145,10],[-82,75],[-97,160],[-178,194],[-237,134]],
                [[-64,55],[14,20],[96,74],[81,165],[2,221],[-68,159]],
                [[135,12],[218,-12],[240,72],[189,157],[109,115]]
            ];
            for (var plate = 0; plate < plates.length; plate++) {
                var pts = plates[plate];
                c.beginPath();
                for (var pp = 0; pp < pts.length; pp++) {
                    if (pp === 0) c.moveTo(pts[pp][0], pts[pp][1]);
                    else c.lineTo(pts[pp][0], pts[pp][1]);
                }
                c.closePath();
                c.fill();
            }
            c.restore();

            c.save();
            c.globalAlpha = crust * (1 - oceans * .72);
            c.strokeStyle = "#ff8139";
            c.lineWidth = 3.2;
            c.shadowColor = "#ff5928";
            c.shadowBlur = reduced ? 2 : 10;
            c.beginPath();
            c.moveTo(-179,-180); c.lineTo(-143,-112); c.lineTo(-164,-62); c.lineTo(-105,-4);
            c.moveTo(-22,-225); c.lineTo(18,-163); c.lineTo(-8,-105); c.lineTo(41,-61);
            c.moveTo(179,-166); c.lineTo(133,-111); c.lineTo(154,-55); c.lineTo(91,8);
            c.moveTo(-205,110); c.lineTo(-144,71); c.lineTo(-89,113); c.lineTo(-52,188);
            c.moveTo(68,62); c.lineTo(39,112); c.lineTo(71,165); c.lineTo(29,218);
            c.stroke();
            c.restore();
        }

        // Cooling vapor gathers into moving cloud banks.
        if (cooling > .01) {
            c.save();
            c.globalAlpha = cooling * .34 * (1 - matureEase * .45);
            c.strokeStyle = "rgba(229,234,225,.78)";
            c.lineCap = "round";
            for (var cloud = 0; cloud < 7; cloud++) {
                var y = -158 + cloud * 49;
                var drift = Math.sin(time * .00055 + cloud) * 12;
                c.lineWidth = 7 + (cloud % 3) * 3;
                c.beginPath();
                c.moveTo(-242, y);
                c.bezierCurveTo(-128 + drift, y - 28, 16, y + 22, 112, y - 4);
                c.bezierCurveTo(173, y - 18, 208, y - 5, 245, y - 22);
                c.stroke();
            }
            c.restore();
        }

        // Water collects in the cooled basins. It becomes a connected ocean only near the end.
        if (oceans > .01) {
            c.save();
            c.globalAlpha = oceans * .9;
            var water = c.createLinearGradient(-150, -80, 145, 130);
            water.addColorStop(0, "#87d1d0");
            water.addColorStop(.45, "#287d9e");
            water.addColorStop(1, "#103c68");
            c.fillStyle = water;
            var basins = [
                [[-196,-77],[-145,-110],[-86,-85],[-71,-31],[-118,4],[-175,-9]],
                [[36,-142],[106,-153],[176,-101],[158,-35],[96,-19],[42,-65]],
                [[-25,58],[38,23],[96,67],[86,128],[20,171],[-28,133]],
                [[144,45],[214,16],[238,86],[194,140],[132,115]]
            ];
            for (var basin = 0; basin < basins.length; basin++) {
                var shape = basins[basin];
                c.beginPath();
                for (var bp = 0; bp < shape.length; bp++) {
                    if (bp === 0) c.moveTo(shape[bp][0], shape[bp][1]);
                    else c.lineTo(shape[bp][0], shape[bp][1]);
                }
                c.closePath();
                c.fill();
            }
            c.restore();
        }

        c.restore();

        // The finished oceanic world fades in only after the molten and cooling stages.
        if (matureEase > 0) {
            c.save();
            c.globalAlpha = matureEase;
            drawMemoryPlanet(c, cx, cy, 235, time, clamp((p - .75) / .14, 0, 1), 0);
            c.restore();
        }

        // An atmospheric halo changes from fiery orange to a cool blue rim.
        c.save();
        c.globalAlpha = .48;
        c.strokeStyle = p < .55 ? "rgba(255,142,77,.55)" : "rgba(119,210,230,.48)";
        c.lineWidth = 5;
        c.shadowColor = c.strokeStyle;
        c.shadowBlur = reduced ? 3 : 15;
        c.beginPath();
        c.arc(cx, cy, radius + 4, -.92, 1.92);
        c.stroke();
        c.restore();

        // Steam and volcanic plumes rise above the young crust.
        if (p > .22 && p < .78) {
            var steamAlpha = clamp((p - .22) / .18, 0, 1) * (1 - clamp((p - .62) / .16, 0, 1));
            for (var plume = 0; plume < 5; plume++) {
                var phase = (time * .00016 + plume * .19) % 1;
                var px = cx - 155 + plume * 74 + Math.sin(time * .0005 + plume) * 7;
                var py = cy - 80 - phase * 135;
                c.save();
                c.globalAlpha = steamAlpha * (1 - phase) * .28;
                c.fillStyle = "#d3d5d0";
                c.beginPath();
                c.ellipse(px, py, 13 + phase * 18, 8 + phase * 13, -.15, 0, Math.PI * 2);
                c.fill();
                c.restore();
            }
        }

        // Accretion debris settles as the planet becomes stable.
        c.save();
        c.globalAlpha = .18 + gather * .52;
        c.strokeStyle = p < .42 ? "#e7a36d" : "#d6e5e3";
        c.lineWidth = 1.1;
        for (var orbit = 0; orbit < 2; orbit++) {
            c.beginPath();
            c.ellipse(cx, cy, radius + 75 + orbit * 34, (radius + 75 + orbit * 34) * .38,
                -.24 + time * .00003 * (orbit ? -1 : 1), 0, Math.PI * 2);
            c.stroke();
        }
        c.restore();

        // The sun remains a distant source of light, never a character falling onto the planet.
        c.save();
        c.globalAlpha = .22 + matureEase * .08;
        c.fillStyle = "#ffe4b2";
        c.beginPath();
        c.arc(sunX, 115, 4.5, 0, Math.PI * 2);
        c.fill();
        c.restore();
    }

    function drawDwarfPlanetBody(c, x, y, radius, time, damage) {
        damage=clamp(Number(damage)||0,0,1);
        c.save();
        c.translate(x,y);
        var fill=c.createRadialGradient(-radius*.3,-radius*.38,radius*.06,0,0,radius);
        fill.addColorStop(0,"#a69b8d");
        fill.addColorStop(.28,"#726f6d");
        fill.addColorStop(.68,"#454b51");
        fill.addColorStop(1,"#171f2b");
        c.fillStyle=fill;
        c.strokeStyle="rgba(202,194,177,.55)";
        c.lineWidth=Math.max(1.5,radius*.025);
        c.shadowColor="#8c9dad";
        c.shadowBlur=radius*.16;
        c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fill();c.stroke();
        c.save();
        c.beginPath();c.arc(0,0,radius*.985,0,Math.PI*2);c.clip();
        c.shadowBlur=0;
        for(var crater=0;crater<13;crater++){
            var a=crater*2.399+Math.sin(crater*7.1)*.12;
            var rr=radius*(.18+(crater%4)*.16);
            var cx=Math.cos(a)*rr,cy=Math.sin(a)*rr;
            var cr=radius*(.045+(crater%3)*.025);
            c.fillStyle="rgba(13,20,28,"+(.18+(crater%4)*.035)+")";
            c.beginPath();c.ellipse(cx,cy,cr*1.35,cr,.3*Math.sin(crater),0,Math.PI*2);c.fill();
            c.strokeStyle="rgba(206,195,174,.22)";c.lineWidth=Math.max(1,radius*.009);
            c.beginPath();c.ellipse(cx-cr*.12,cy-cr*.12,cr*1.1,cr*.82,.3*Math.sin(crater),Math.PI*1.05,Math.PI*1.95);c.stroke();
        }
        c.strokeStyle="rgba(196,177,154,.25)";
        c.lineWidth=Math.max(1,radius*.014);
        for(var ridge=0;ridge<5;ridge++){
            var yy=-radius*.6+ridge*radius*.28+Math.sin(time*.0003+ridge)*radius*.025;
            c.beginPath();c.moveTo(-radius,yy);c.quadraticCurveTo(-radius*.15,yy-radius*.12,radius,yy+radius*.05);c.stroke();
        }
        if(damage>0){
            c.globalAlpha=damage;
            c.strokeStyle="rgba(255,111,76,.9)";c.lineWidth=Math.max(1.5,radius*.018);
            c.shadowColor="#ff684e";c.shadowBlur=radius*.08;
            for(var crack=0;crack<7;crack++){
                var ca=crack*2.399+.3,ex=Math.cos(ca)*radius*.88,ey=Math.sin(ca)*radius*.88;
                c.beginPath();c.moveTo(Math.cos(ca)*radius*.12,Math.sin(ca)*radius*.12);
                c.lineTo(Math.cos(ca+.13)*radius*.4,Math.sin(ca+.13)*radius*.4);
                c.lineTo(ex,ey);c.stroke();
            }
        }
        c.restore();
        c.restore();
    }

    function drawDwarfPlanetImpact(c, elapsed, time) {
        var p=clamp(elapsed/10500,0,1);
        var approach=clamp(p/.5,0,1),ease=approach*approach*(3-2*approach);
        var contact=clamp((p-.47)/.07,0,1),ruin=clamp((p-.51)/.46,0,1);
        var pulse=Math.exp(-Math.pow((p-.505)/.075,2));
        var reduced=finaleFxReduced(),shake=reduced?1.8:6.5;
        var zoom=1+pulse*(reduced?.018:.052);
        drawSky(c,time,false);
        c.save();
        c.translate(500+Math.sin(time*.061)*shake*pulse,300+Math.cos(time*.073)*shake*pulse*.6);
        c.scale(zoom,zoom);c.translate(-500,-300);
        c.save();c.globalAlpha=1-ruin*.12;drawMemoryPlanet(c,640,325,235,time,1,ruin*.9);c.restore();
        var atmosphere=c.createRadialGradient(640,325,225,640,325,285);
        atmosphere.addColorStop(0,"rgba(102,202,223,0)");
        atmosphere.addColorStop(.48,"rgba(122,214,231,"+(.08+approach*.12)+")");
        atmosphere.addColorStop(.78,"rgba(255,184,124,"+(contact*.24)+")");
        atmosphere.addColorStop(1,"rgba(255,120,77,0)");
        c.fillStyle=atmosphere;c.fillRect(330,15,620,620);

        // Карликовая планета вращается и приближается по дуге, оставляя длинный хвост.
        var dwarfX=-70+ease*545,dwarfY=-170+ease*337,dwarfR=38+ease*55;
        if(p<.555){
            c.save();c.translate(dwarfX,dwarfY);c.rotate(time*.00042+ease*.9);
            c.globalAlpha=1-clamp((p-.47)/.085,0,1);
            c.strokeStyle="rgba(181,198,213,.28)";c.lineWidth=26;
            c.shadowColor="#c4d6e5";c.shadowBlur=reduced?4:32;
            c.beginPath();c.moveTo(-225,-150);c.quadraticCurveTo(-105,-82,0,0);c.stroke();
            for(var trail=0;trail<(reduced?7:15);trail++){
                c.globalAlpha=(1-trail/(reduced?7:15))*.48;c.fillStyle=trail%2?"#8e9299":"#d6cbb9";
                c.beginPath();c.arc(-trail*(12+ease*3),-trail*(8+ease*2),5.5-trail*.22,0,Math.PI*2);c.fill();
            }
            c.globalAlpha=1-clamp((p-.47)/.085,0,1);
            drawDwarfPlanetBody(c,0,0,dwarfR,time,contact*.9);c.restore();
        }

        // Обычный камень остаётся на речном дне и не пробуждается от столкновения.
        drawOrdinaryPebble(c,552,280,12.5,0,time,.98);
        if(contact>0){
            var hx=475,hy=166,flashR=65+ruin*260;
            c.save();c.globalAlpha=(1-ruin*.68)*(.72+pulse*.25);
            var flash=c.createRadialGradient(hx,hy,2,hx,hy,flashR);
            flash.addColorStop(0,"rgba(255,255,239,.99)");
            flash.addColorStop(.16,"rgba(255,227,187,.92)");
            flash.addColorStop(.4,"rgba(238,153,119,.44)");
            flash.addColorStop(1,"rgba(120,119,150,0)");
            c.fillStyle=flash;c.fillRect(hx-flashR,hy-flashR,flashR*2,flashR*2);c.restore();

            for(var wave=0;wave<6;wave++){
                var wp=clamp((p-.485)*2.1-wave*.115,0,1);
                if(wp<=0)continue;
                c.save();c.globalAlpha=(1-wp)*(.45+pulse*.32);
                c.strokeStyle=wave%2?"rgba(255,230,206,.92)":"rgba(159,216,237,.85)";
                c.lineWidth=4-wp*2;c.shadowColor=c.strokeStyle;c.shadowBlur=reduced?2:15;
                c.beginPath();c.ellipse(hx,hy,18+wp*(250+wave*38),12+wp*(170+wave*24),-.28,0,Math.PI*2);c.stroke();c.restore();
            }

            // Обломки летят по отдельным кривым, вращаются и падают под действием гравитации.
            for(var debris=0;debris<(reduced?28:68);debris++){
                var angle=debris*2.399+.2,delay=(debris%9)*.052;
                var flight=clamp((ruin-delay)/(1-delay),0,1);
                if(flight<=0)continue;
                var speed=72+(debris%7)*27,lateral=Math.sin(angle*2.1+time*.00015)*12*flight;
                var dx=hx+Math.cos(angle)*speed*flight+lateral;
                var dy=hy+Math.sin(angle)*speed*.74*flight+flight*flight*(22+(debris%5)*9);
                var sz=2.8+(debris%5)*1.75;
                c.save();c.globalAlpha=(1-flight*.42)*(.55+(debris%4)*.12);
                c.translate(dx,dy);c.rotate(angle+flight*2.5+time*.0003);
                c.fillStyle=debris%4===0?"#d6a187":(debris%2?"#707f88":"#aca394");
                c.strokeStyle="rgba(244,215,188,.42)";c.lineWidth=.8;
                c.beginPath();c.moveTo(-sz,-sz*.5);c.lineTo(sz*.45,-sz*1.15);
                c.lineTo(sz*1.25,sz*.1);c.lineTo(sz*.3,sz);c.lineTo(-sz*.9,sz*.45);
                c.closePath();c.fill();c.stroke();c.restore();
            }
            c.save();c.globalAlpha=(1-ruin*.54)*pulse*.62;c.strokeStyle="#f1cbb0";
            c.lineWidth=8;c.shadowColor="#ffba91";c.shadowBlur=reduced?3:28;
            c.beginPath();c.ellipse(640,325,250+ruin*210,92+ruin*130,-.18,0,Math.PI*2);c.stroke();c.restore();

            // Дымящиеся осколки коры выбрасываются над горизонтом.
            for(var plume=0;plume<(reduced?5:11);plume++){
                var pp=clamp(ruin*1.3-(plume%4)*.12,0,1);
                if(pp<=0)continue;
                var a=plume*2.399+.3,px=640+Math.cos(a)*190,py=325+Math.sin(a)*145;
                c.save();c.globalAlpha=(1-pp*.55)*.54;c.strokeStyle=plume%2?"#ffc18d":"#d9e6ed";
                c.lineWidth=2+(plume%3);c.shadowColor=c.strokeStyle;c.shadowBlur=reduced?2:12;
                c.beginPath();c.moveTo(px,py);
                c.quadraticCurveTo(px+Math.cos(a)*50,py+Math.sin(a)*70,px+Math.cos(a)*95,py+Math.sin(a)*135);
                c.stroke();c.restore();
            }
        }
        var vignette=c.createRadialGradient(500,300,155,500,300,620);
        vignette.addColorStop(0,"rgba(0,0,0,0)");vignette.addColorStop(1,"rgba(0,0,0,"+(pulse*.42)+")");
        c.fillStyle=vignette;c.fillRect(0,0,1000,600);
        var caption=clamp(Math.min(p*4,(1-p)*4+.12),0,1);
        c.save();c.globalAlpha=caption*.9;c.textAlign="center";c.font="900 18px Arial";
        c.fillStyle="#f0e7dc";c.shadowColor="#bacbda";c.shadowBlur=16;
        c.fillText(p<.47?"КАРЛИКОВАЯ ПЛАНЕТА ПРИБЛИЖАЕТСЯ":"СТОЛКНОВЕНИЕ СТАЛО ЛИШЬ НАЧАЛОМ",500,68);c.restore();
        if(pulse>.72&&!reduced){c.save();c.globalAlpha=(pulse-.72)*.44;c.fillStyle="#fff9ee";c.fillRect(0,0,1000,600);c.restore();}
        c.restore();
    }


    function appendRiftStar(c, x, y, outer, inner, points, rotation) {
        var count = points || 4, rot = rotation || 0;
        for (var i = 0; i < count * 2; i++) {
            var a = rot - Math.PI / 2 + i * Math.PI / count;
            var radius = i % 2 === 0 ? outer : inner;
            var px = x + Math.cos(a) * radius, py = y + Math.sin(a) * radius;
            if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.closePath();
    }

    function traceRiftStar(c, x, y, outer, inner, points, rotation) {
        c.beginPath();
        appendRiftStar(c, x, y, outer, inner, points, rotation);
    }

    function ensureRiftStarfield() {
        if (riftStarfieldCanvas) return true;
        try {
            var image = document.createElement("canvas");
            image.width = 1000; image.height = 600;
            var g = image.getContext("2d");
            if (!g) return false;
            var bg = g.createLinearGradient(0, 0, 0, 600);
            bg.addColorStop(0, "#02030d"); bg.addColorStop(.52, "#090d25"); bg.addColorStop(1, "#02040b");
            g.fillStyle = bg; g.fillRect(0, 0, 1000, 600);

            var nebulaA = g.createRadialGradient(220, 170, 5, 220, 170, 360);
            nebulaA.addColorStop(0, "rgba(91,70,173,.34)");
            nebulaA.addColorStop(.48, "rgba(36,75,142,.17)");
            nebulaA.addColorStop(1, "rgba(0,0,0,0)");
            g.fillStyle = nebulaA; g.fillRect(0, 0, 590, 530);
            var nebulaB = g.createRadialGradient(770, 390, 8, 770, 390, 330);
            nebulaB.addColorStop(0, "rgba(34,136,161,.2)");
            nebulaB.addColorStop(.5, "rgba(85,55,143,.12)");
            nebulaB.addColorStop(1, "rgba(0,0,0,0)");
            g.fillStyle = nebulaB; g.fillRect(440, 80, 560, 520);

            g.save();
            g.globalAlpha = .14; g.lineWidth = 28; g.lineCap = "round";
            g.strokeStyle = "#5265a7";
            g.beginPath(); g.moveTo(-50, 390); g.bezierCurveTo(180, 190, 340, 540, 610, 285); g.stroke();
            g.strokeStyle = "#387b93";
            g.beginPath(); g.moveTo(420, -40); g.bezierCurveTo(550, 170, 800, 140, 1070, 40); g.stroke();
            g.restore();

            for (var i = 0; i < 132; i++) {
                var rx = Math.sin((i + 1) * 127.1 + 19.7) * 43758.5453;
                var ry = Math.sin((i + 1) * 269.5 + 81.3) * 24634.6345;
                rx -= Math.floor(rx);
                ry -= Math.floor(ry);
                var x = 20 + rx * 960;
                var y = 16 + ry * 558;
                var sizeSeed = Math.sin((i + 3) * 73.17 + 5.2) * 19531.1357;
                sizeSeed -= Math.floor(sizeSeed);
                var tier = i % 12 === 0 ? 3 : (i % 4 === 0 ? 2 : 1);
                var radius = tier === 3 ? 2.8 + sizeSeed * 1.35
                    : (tier === 2 ? 1.75 + sizeSeed * .9 : .92 + sizeSeed * .42);
                var color = i % 11 === 0 ? "#e4d8ff"
                    : (i % 7 === 0 ? "#a5eaff" : (i % 5 === 0 ? "#fff0d4" : "#dce7f8"));
                if (tier === 3) {
                    var halo = g.createRadialGradient(x, y, .2, x, y, 17 + radius * 2);
                    halo.addColorStop(0, "rgba(224,235,255,.62)");
                    halo.addColorStop(.24, "rgba(155,190,255,.2)");
                    halo.addColorStop(1, "rgba(90,120,255,0)");
                    g.fillStyle = halo;
                    g.beginPath(); g.arc(x, y, 17 + radius * 2, 0, Math.PI * 2); g.fill();
                    g.globalAlpha = .96; g.fillStyle = color;
                    traceRiftStar(g, x, y, radius, radius * .44, 5, i * .618);
                    g.fill();
                    g.strokeStyle = "rgba(240,246,255,.72)";
                    g.lineWidth = .65;
                    g.beginPath();
                    g.moveTo(x - radius * 2.15, y); g.lineTo(x + radius * 2.15, y);
                    g.moveTo(x, y - radius * 2.15); g.lineTo(x, y + radius * 2.15);
                    g.stroke();
                    g.globalAlpha = 1;
                } else if (tier === 2) {
                    g.globalAlpha = .82 + sizeSeed * .14;
                    g.fillStyle = color;
                    traceRiftStar(g, x, y, radius, radius * .46, 5, i * .47);
                    g.fill();
                    g.globalAlpha = 1;
                } else {
                    g.globalAlpha = .52 + sizeSeed * .28;
                    g.fillStyle = color;
                    traceRiftStar(g, x, y, radius, radius * .48, 5, i * .73);
                    g.fill();
                    g.globalAlpha = 1;
                }
            }

            g.globalAlpha = 1;
            riftStarfieldCanvas = image;            g.globalAlpha = 1;
            riftStarfieldCanvas = image;
            return true;
        } catch (e) {
            riftStarfieldCanvas = null;
            return false;
        }
    }

    function ensureRiftPlanet() {
        if (riftPlanetCanvas) return true;
        try {
            var image = document.createElement("canvas");
            image.width = 470; image.height = 470;
            var g = image.getContext("2d");
            if (!g) return false;
            g.translate(235, 235);
            drawMemoryPlanet(g, 0, 0, 235, 0, 1, 0);
            riftPlanetCanvas = image;
            return true;
        } catch (e) {
            riftPlanetCanvas = null;
            return false;
        }
    }

    function drawRiftSpaceBackground(c, time) {
        if (ensureRiftStarfield()) c.drawImage(riftStarfieldCanvas, 0, 0);
        else {
            var bg = c.createLinearGradient(0, 0, 0, 600);
            bg.addColorStop(0, "#02030d"); bg.addColorStop(1, "#080d22");
            c.fillStyle = bg; c.fillRect(0, 0, 1000, 600);
        }
        var flares = [
            [118, 102, 4.2, "#c8ddff"], [292, 408, 3.1, "#b8a8ff"],
            [421, 76, 2.5, "#a9efff"], [706, 126, 4.7, "#e4dcff"],
            [885, 300, 3.5, "#9feaff"], [794, 512, 2.7, "#fff0d4"],
            [170, 538, 2.3, "#a9d8ff"]
        ];
        for (var i = 0; i < flares.length; i++) {
            var star = flares[i], pulse = .38 + .62 * (.5 + .5 * Math.sin(time * (.0011 + i * .00009) + i * 1.7));
            c.save();
            c.globalAlpha = pulse;
            c.fillStyle = star[3]; c.strokeStyle = star[3]; c.lineWidth = .8;
            c.shadowColor = star[3]; c.shadowBlur = 4 + pulse * 5;
            traceRiftStar(c, star[0], star[1], star[2] * (1 + pulse * .12), star[2] * .46, 5, time * .00003 + i * .17);
            c.fill();
            c.shadowBlur = 0;
            c.globalAlpha = pulse * .48;
            c.beginPath();
            c.moveTo(star[0] - star[2] * 2.2, star[1]); c.lineTo(star[0] + star[2] * 2.2, star[1]);
            c.moveTo(star[0], star[1] - star[2] * 2.2); c.lineTo(star[0], star[1] + star[2] * 2.2);
            c.stroke();
            c.restore();
        }
    }

    function drawRealityRift(c, elapsed, time) {
        var p = clamp(elapsed / 12500, 0, 1);
        var tear = clamp((p - .08) / .48, 0, 1);
        var collapse = clamp((p - .25) / .7, 0, 1);
        var reduced = finaleFxReduced(), cx = 492, cy = 288;
        drawRiftSpaceBackground(c, time);

        if (ensureRiftPlanet()) {
            var bend = Math.sin(time * .0008) * tear * .018;
            c.save(); c.translate(640, 325); c.rotate(bend);
            c.globalAlpha = 1 - collapse * .9;
            c.drawImage(riftPlanetCanvas, -235, -235);
            c.restore();
        } else {
            c.save(); c.globalAlpha = 1 - collapse * .9;
            c.fillStyle = "#1b5368"; c.beginPath(); c.arc(640, 325, 235, 0, Math.PI * 2); c.fill(); c.restore();
        }

        // Wide lensing bands bend the starfield toward the tear.
        c.save(); c.globalAlpha = .06 + tear * .2; c.strokeStyle = "#83c9e8"; c.lineWidth = 1.1;
        c.beginPath();
        for (var line = 0; line < 11; line++) {
            var y = 28 + line * 54;
            c.moveTo(0, y);
            c.bezierCurveTo(260, y + tear * 44, 366, cy + (y - cy) * .1, cx, cy + (y - cy) * .025);
            c.bezierCurveTo(640, cy + (y - cy) * .1, 770, y - tear * 42, 1000, y);
        }
        for (var vertical = 0; vertical < 11; vertical++) {
            var x = 20 + vertical * 96;
            c.moveTo(x, 0);
            c.bezierCurveTo(x + (cx - x) * tear * .52, 180, cx + (x - cx) * .08, cy, x, 600);
        }
        c.stroke(); c.restore();

        var aura = c.createRadialGradient(cx, cy, 8, cx, cy, 360);
        aura.addColorStop(0, "rgba(3,2,14,.82)");
        aura.addColorStop(.32, "rgba(25,10,57,.48)");
        aura.addColorStop(.68, "rgba(50,130,176,.14)");
        aura.addColorStop(1, "rgba(10,6,30,0)");
        c.fillStyle = aura; c.fillRect(cx - 360, cy - 360, 720, 720);

        c.save(); c.translate(cx, cy); c.rotate(Math.sin(time * .0008) * .035);
        c.scale(1 + tear * .17, 1 + tear * .08);
        var core = c.createLinearGradient(-55, 0, 55, 0);
        core.addColorStop(0, "rgba(92,59,160,.12)");
        core.addColorStop(.34, "rgba(4,3,14,.98)");
        core.addColorStop(.67, "rgba(1,1,8,1)");
        core.addColorStop(1, "rgba(76,51,145,.16)");
        c.fillStyle = core; c.beginPath();
        c.moveTo(-12, -300); c.lineTo(26, -218); c.lineTo(-22, -146); c.lineTo(18, -76);
        c.lineTo(-30, -4); c.lineTo(24, 66); c.lineTo(-14, 142); c.lineTo(21, 300);
        c.lineTo(-34, 207); c.lineTo(4, 130); c.lineTo(-39, 45); c.lineTo(5, -31);
        c.lineTo(-33, -110); c.lineTo(13, -190); c.closePath(); c.fill();

        c.lineJoin = "round"; c.lineCap = "round";
        c.strokeStyle = "rgba(98,222,255,.95)"; c.lineWidth = 2.2;
        c.shadowColor = "#62dfff"; c.shadowBlur = reduced ? 2 : 8;
        c.beginPath(); c.moveTo(-15, -292);
        for (var edge = 0; edge < 12; edge++) {
            var yy = -292 + edge * 49;
            var xx = Math.sin(time * .0017 + edge * 1.8) * 20 + (edge % 3 - 1) * 11;
            c.lineTo(xx, yy);
        }
        c.stroke();
        c.strokeStyle = "rgba(188,129,255,.92)"; c.lineWidth = 4;
        c.shadowColor = "#aa78ff"; c.shadowBlur = reduced ? 2 : 11;
        c.beginPath(); c.moveTo(12, -285);
        for (var edge2 = 0; edge2 < 12; edge2++) {
            var yy2 = -285 + edge2 * 48;
            c.lineTo(Math.sin(time * .0015 + edge2 * 1.65 + 1) * 22 + (edge2 % 3 - 1) * 10, yy2);
        }
        c.stroke(); c.shadowBlur = 0; c.restore();

        for (var ring = 0; ring < 5; ring++) {
            var phase = (time * .00013 + ring * .205) % 1;
            c.save(); c.translate(cx, cy);
            c.rotate(time * (ring % 2 ? .00019 : -.00016) + ring * .61);
            c.globalAlpha = (.12 + tear * .25) * (1 - phase * .24);
            c.strokeStyle = ring % 2 ? "#b59aff" : "#73ddf2";
            c.lineWidth = ring === 0 ? 2.1 : 1.15;
            c.beginPath(); c.ellipse(0, 0, 32 + phase * (80 + tear * 170), 18 + phase * (50 + tear * 90), 0, 0, Math.PI * 1.82);
            c.stroke(); c.restore();
        }

        c.save(); c.globalAlpha = tear * .58; c.lineCap = "round"; c.lineJoin = "round";
        c.strokeStyle = "#9cecff"; c.lineWidth = 1.6; c.beginPath();
        for (var bolt = 0; bolt < 8; bolt++) {
            var angle = bolt * 2.399 + .17;
            var length = 94 + tear * (100 + (bolt % 3) * 28);
            var ex = cx + Math.cos(angle) * length, ey = cy + Math.sin(angle) * length * .72;
            c.moveTo(cx + Math.cos(angle) * 10, cy + Math.sin(angle) * 8);
            c.lineTo(cx + Math.cos(angle + .14) * 42, cy + Math.sin(angle + .14) * 34);
            c.lineTo(cx + Math.cos(angle - .08) * length * .7, cy + Math.sin(angle - .08) * length * .53);
            c.lineTo(ex, ey);
        }
        c.stroke(); c.strokeStyle = "#c39aff"; c.lineWidth = .85; c.globalAlpha *= .7; c.stroke(); c.restore();

        // Planet fragments tumble inward in three batches rather than dozens of save/restore passes.
        for (var group = 0; group < 3; group++) {
            c.beginPath();
            for (var shard = group; shard < 36; shard += 3) {
                var angle2 = shard * 2.399 + .24;
                var pull = clamp(collapse * 1.2 - (shard % 7) * .035, 0, 1);
                var orbit = angle2 + time * .00015 * (shard % 2 ? 1 : -1);
                var radius = 205 - pull * (65 + (shard % 5) * 17);
                var sx = cx + Math.cos(orbit) * radius, sy = cy + Math.sin(orbit) * radius * .72;
                var size = 2.8 + (shard % 5) * 1.65, rot = orbit + time * .00025;
                var ca = Math.cos(rot), sa = Math.sin(rot);
                var x1 = sx + (-size * ca + size * .5 * sa), y1 = sy + (-size * sa - size * .5 * ca);
                var x2 = sx + (size * .55 * ca + size * 1.1 * sa), y2 = sy + (size * .55 * sa - size * 1.1 * ca);
                var x3 = sx + (size * 1.15 * ca - size * .2 * sa), y3 = sy + (size * 1.15 * sa + size * .2 * ca);
                var x4 = sx + (size * .25 * ca - size * sa), y4 = sy + (size * .25 * sa + size * ca);
                var x5 = sx + (-size * .8 * ca - size * .45 * sa), y5 = sy + (-size * .8 * sa + size * .45 * ca);
                c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.lineTo(x4, y4); c.lineTo(x5, y5); c.closePath();
            }
            c.fillStyle = group === 0 ? "#bd9b82" : (group === 1 ? "#637c89" : "#a8a18e");
            c.globalAlpha = .42 + tear * .36; c.fill();
            c.strokeStyle = "rgba(220,229,234,.3)"; c.lineWidth = .7; c.stroke();
        }

        c.save(); c.globalAlpha = tear * .48;
        for (var dustGroup = 0; dustGroup < 2; dustGroup++) {
            c.beginPath();
            for (var mote = dustGroup; mote < 24; mote += 2) {
                var ma = mote * 2.399 + time * .00029;
                var mr = 62 + (mote % 8) * 30;
                var pull2 = collapse * .42;
                var mx = cx + Math.cos(ma + collapse * 1.4) * mr * (1 - pull2);
                var my = cy + Math.sin(ma + collapse * 1.4) * mr * .68 * (1 - pull2);
                c.moveTo(mx + 2.2, my); c.arc(mx, my, .8 + (mote % 3) * .35, 0, Math.PI * 2);
            }
            c.fillStyle = dustGroup ? "#b99bff" : "#8be8ff"; c.fill();
        }
        c.restore();

        var darkness = clamp((collapse - .35) / .65, 0, 1);
        if (darkness > 0) {
            c.save(); c.globalAlpha = darkness * .29;
            var vignette = c.createRadialGradient(cx, cy, 70, cx, cy, 590);
            vignette.addColorStop(0, "rgba(0,0,0,0)"); vignette.addColorStop(1, "rgba(0,0,0,.95)");
            c.fillStyle = vignette; c.fillRect(0, 0, 1000, 600); c.restore();
        }
        c.save(); c.globalAlpha = .76 * tear; c.textAlign = "center"; c.font = "900 18px Arial";
        c.fillStyle = "#e0d6ff"; c.shadowColor = "#8f78ff"; c.shadowBlur = reduced ? 5 : 10;
        c.fillText("РАЗЛОМ РИКА РАЗРУШАЕТ САМО ПРОСТРАНСТВО", 500, 68); c.restore();
    }

    function drawRiftAftermath(c, elapsed, time) {
        var p = clamp(elapsed / 8500, 0, 1);
        var travel = p * p * (3 - 2 * p);
        var reduced = finaleFxReduced(), cx = 500, cy = 300;
        drawRiftSpaceBackground(c, time);

        var vanX = 510 - travel * 38, vanY = 292 + Math.sin(time * .0007) * 8;
        var tunnelGlow = c.createRadialGradient(vanX, vanY, 8, vanX, vanY, 450);
        tunnelGlow.addColorStop(0, "rgba(160,194,255,.23)");
        tunnelGlow.addColorStop(.35, "rgba(107,107,196,.1)");
        tunnelGlow.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = tunnelGlow; c.fillRect(0, 0, 1000, 600);

        for (var layer = 0; layer < 7; layer++) {
            var phase = (time * .00013 + layer / 7) % 1;
            var depth = 1 - phase;
            c.save(); c.translate(vanX, vanY);
            c.rotate(time * (layer % 2 ? .00012 : -.0001) + layer * .27);
            c.globalAlpha = .09 + .2 * depth;
            c.strokeStyle = layer % 2 ? "#aa96ff" : "#7bdff0";
            c.lineWidth = 1 + depth * 1.5;
            c.beginPath();
            c.ellipse(0, 0, 22 + phase * 470, 15 + phase * 265, 0, 0, Math.PI * 2);
            c.stroke(); c.restore();
        }

        for (var colorGroup = 0; colorGroup < 2; colorGroup++) {
            c.beginPath();
            for (var ray = colorGroup; ray < 30; ray += 2) {
                var angle = ray * 2.399 + .13;
                var phase2 = (time * (.00011 + (ray % 4) * .000018) + ray * .071) % 1;
                var inner = 8 + phase2 * 410;
                var outer = inner + (38 + (ray % 5) * 16) * (1 - phase2 * .18);
                c.moveTo(vanX + Math.cos(angle) * inner, vanY + Math.sin(angle) * inner * .62);
                c.lineTo(vanX + Math.cos(angle) * outer, vanY + Math.sin(angle) * outer * .62);
            }
            c.strokeStyle = colorGroup ? "rgba(181,156,255,.58)" : "rgba(123,226,240,.62)";
            c.globalAlpha = .75; c.lineWidth = colorGroup ? 1.1 : 1.5; c.stroke();
        }

        for (var portal = 0; portal < 4; portal++) {
            var orbit = time * .00012 + portal * Math.PI * .5;
            var px = cx + Math.cos(orbit) * (205 + portal * 17);
            var py = cy + Math.sin(orbit) * (116 + portal * 9);
            var pulse = .5 + .5 * Math.sin(time * .0015 + portal * 1.8);
            c.save(); c.translate(px, py); c.rotate(-orbit * .35);
            c.globalAlpha = .16 + pulse * .12;
            c.strokeStyle = portal % 2 ? "#bba5ff" : "#86e6f4"; c.lineWidth = 1.6;
            c.beginPath(); c.ellipse(0, 0, 23 + pulse * 8, 48 + pulse * 12, 0, 0, Math.PI * 2); c.stroke();
            c.beginPath(); c.ellipse(0, 0, 12 + pulse * 4, 30 + pulse * 6, 0, 0, Math.PI * 2); c.stroke();
            c.restore();
        }

        var stoneX = 105 + travel * 790;
        var stoneY = 340 + Math.sin(time * .0014) * 18 - travel * 44;
        for (var echo = 2; echo >= 1; echo--) {
            c.save(); c.globalAlpha = .07 + echo * .035;
            c.translate(stoneX - echo * (14 + travel * 6), stoneY + echo * 4);
            c.rotate(time * .0007 + echo * .16);
            drawOrdinaryPebble(c, 0, 0, 15 + travel * 2, 0, time, 1);
            c.restore();
        }
        c.save(); c.translate(stoneX, stoneY); c.rotate(time * .0011 + travel * 2.1);
        c.scale(.82 + travel * .37, .82 + travel * .37);
        drawOrdinaryPebble(c, 0, 0, 18, 0, time, 1); c.restore();

        for (var starGroup = 0; starGroup < 2; starGroup++) {
            c.beginPath();
            for (var starIndex = starGroup; starIndex < 22; starIndex += 2) {
                var angle2 = starIndex * 2.399 + time * .00047;
                var radius = 30 + (starIndex % 7) * 17 + Math.sin(time * .0012 + starIndex) * 6;
                var sx = stoneX + Math.cos(angle2) * radius;
                var sy = stoneY + Math.sin(angle2) * radius * .62;
                var size = 1.3 + (starIndex % 4) * .65;
                appendRiftStar(c, sx, sy, size, size * .22, starIndex % 3 === 0 ? 6 : 4, angle2);
            }
            c.fillStyle = starGroup ? "#bba6ff" : "#9de9f7";
            c.globalAlpha = .72; c.fill();
        }

        for (var streak = 0; streak < 12; streak++) {
            var lane = (time * (.00018 + (streak % 3) * .00005) + streak * .137) % 1;
            var sx2 = (streak * 89 + lane * 1150) % 1080 - 40;
            var sy2 = 55 + (streak * 67) % 500;
            var len = 10 + lane * 42;
            c.globalAlpha = .1 + lane * .36;
            c.strokeStyle = streak % 2 ? "#b9a2ff" : "#9eeaff";
            c.lineWidth = streak % 4 === 0 ? 1.8 : .9;
            c.beginPath(); c.moveTo(sx2 - len, sy2 - len * .24); c.lineTo(sx2, sy2); c.stroke();
        }
        c.globalAlpha = 1;

        c.save(); c.globalAlpha = .84; c.textAlign = "center"; c.font = "900 17px Arial";
        c.fillStyle = "#d8e5f0"; c.shadowColor = "#8299ed"; c.shadowBlur = reduced ? 5 : 9;
        c.fillText("КАМЕНЬ ПРОХОДИТ ЧЕРЕЗ НЕВОЗМОЖНЫЕ ИЗМЕРЕНИЯ", 500, 68); c.restore();
    }

    function drawAbsorptionCelestialStar(c, x, y, radius, rotation, color, alpha, time, reduced) {
        c.save();
        c.translate(x, y);
        c.rotate(rotation || 0);
        c.globalAlpha *= Math.max(0, Math.min(1, alpha == null ? 1 : alpha));

        // Большая мягкая корона отделяет звезду от фоновых пылинок.
        var corona = c.createRadialGradient(0, 0, radius * 0.06, 0, 0, radius * 3.25);
        corona.addColorStop(0, "rgba(255,255,255,.92)");
        corona.addColorStop(.16, color);
        corona.addColorStop(.48, color.replace(")", ",.28)").replace("rgb", "rgba"));
        corona.addColorStop(1, "rgba(40,55,100,0)");
        c.fillStyle = corona;
        c.beginPath();
        c.arc(0, 0, radius * 3.25, 0, Math.PI * 2);
        c.fill();

        // Четыре длинных луча дают звезде читаемый силуэт даже на маленьком экране.
        if (!reduced) {
            c.strokeStyle = color;
            c.lineWidth = Math.max(1.1, radius * .075);
            c.shadowColor = color;
            c.shadowBlur = 12;
            c.globalAlpha *= .56;
            c.beginPath();
            c.moveTo(-radius * 1.85, 0); c.lineTo(radius * 1.85, 0);
            c.moveTo(0, -radius * 1.85); c.lineTo(0, radius * 1.85);
            c.moveTo(-radius * 1.05, -radius * 1.05); c.lineTo(radius * 1.05, radius * 1.05);
            c.moveTo(radius * 1.05, -radius * 1.05); c.lineTo(-radius * 1.05, radius * 1.05);
            c.stroke();
            c.globalAlpha /= .56;
            c.shadowBlur = 0;
        }

        // Основная пятиконечная форма с белой окантовкой и цветной сердцевиной.
        var body = c.createRadialGradient(-radius * .24, -radius * .32, radius * .04,
            0, 0, radius * 1.08);
        body.addColorStop(0, "#ffffff");
        body.addColorStop(.28, "#fffdf2");
        body.addColorStop(.62, color);
        body.addColorStop(1, color);
        c.beginPath();
        for (var point = 0; point < 10; point++) {
            var angle = -Math.PI / 2 + point * Math.PI / 5;
            var pointRadius = point % 2 === 0 ? radius : radius * .46;
            var px = Math.cos(angle) * pointRadius;
            var py = Math.sin(angle) * pointRadius;
            if (point === 0) c.moveTo(px, py);
            else c.lineTo(px, py);
        }
        c.closePath();
        c.fillStyle = body;
        c.strokeStyle = "rgba(255,255,255,.96)";
        c.lineWidth = Math.max(1.3, radius * .095);
        c.shadowColor = color;
        c.shadowBlur = reduced ? 4 : 16;
        c.fill();
        c.stroke();

        // Маленькое белое ядро и внутренний блик делают это именно светящейся звездой.
        c.shadowBlur = reduced ? 2 : 10;
        c.fillStyle = "#ffffff";
        c.beginPath();
        c.arc(0, 0, radius * .2, 0, Math.PI * 2);
        c.fill();
        if (!reduced) {
            c.globalAlpha *= .78;
            c.strokeStyle = "rgba(255,255,255,.9)";
            c.lineWidth = Math.max(.8, radius * .045);
            c.beginPath();
            c.moveTo(-radius * .42, -radius * .13);
            c.lineTo(-radius * .13, -radius * .42);
            c.moveTo(radius * .16, radius * .34);
            c.lineTo(radius * .38, radius * .12);
            c.stroke();
        }
        c.restore();
    }

    function drawStellarAbsorption(c, elapsed, time) {
        var p=clamp(elapsed/10000,0,1),charge=clamp((p-.06)/.94,0,1);
        var reduced=finaleFxReduced(),cx=500,cy=325,pulse=.5+.5*Math.sin(time*.0042+charge*4);
        drawSky(c,time,true);
        var radius=180+charge*175+pulse*18;
        var aura=c.createRadialGradient(cx,cy,5,cx,cy,radius);
        aura.addColorStop(0,"rgba(255,239,197,"+(.16+charge*.38)+")");
        aura.addColorStop(.19,"rgba(194,177,255,"+(.14+charge*.22)+")");
        aura.addColorStop(.48,"rgba(78,123,193,.13)");aura.addColorStop(1,"rgba(24,22,58,0)");
        c.fillStyle=aura;c.fillRect(cx-radius-12,cy-radius-12,(radius+12)*2,(radius+12)*2);

        // Теперь это полноценные звёзды, а не крошечные точки на концах энергетических дуг.
        var absorptionStarCount = reduced ? 10 : 18;
        var absorptionStarColors = [
            "#78e5ff", "#b6a2ff", "#ffe29a", "#ff9fbd", "#9cebc9", "#d9d7ff"
        ];
        for (var source = 0; source < absorptionStarCount; source++) {
            var angle = source * (Math.PI * 2 / absorptionStarCount) -
                Math.PI / 2 + Math.sin(time * .00017 + source) * .045;
            var sx = cx + Math.cos(angle) * (405 + (source % 4) * 17);
            var sy = cy + Math.sin(angle) * (232 + (source % 3) * 15);
            var color = absorptionStarColors[source % absorptionStarColors.length];
            var sourcePulse = .78 + .22 * Math.sin(time * .0017 + source * 1.8);

            // Каждая звезда входит в сцену с края, изгибается вокруг Камня и постепенно исчезает в ядре.
            var delay = (source % 6) * .075;
            var pull = clamp(p * 1.16 - delay, 0, 1);
            var easedPull = pull * pull * (3 - 2 * pull);
            var bend = Math.sin(time * .0013 + source * 2) * 46;
            var tangent = Math.sin(easedPull * Math.PI) * bend;
            var bx = sx + (cx - sx) * easedPull + Math.cos(angle + Math.PI / 2) * tangent;
            var by = sy + (cy - sy) * easedPull + Math.sin(angle + Math.PI / 2) * tangent;
            var starRadius = (13 + (source % 4) * 2.2) * (1 - easedPull * .24);
            var starAlpha = sourcePulse * (1 - Math.max(0, easedPull - .78) * 3.6);

            // Длинный световой след идёт от самой звезды к точке её появления.
            if (pull > .025) {
                c.save();
                c.globalAlpha = (.18 + .62 * charge) * (1 - easedPull * .18);
                c.strokeStyle = color;
                c.lineWidth = 2.2 + (source % 3) * .6;
                c.shadowColor = color;
                c.shadowBlur = reduced ? 3 : 15;
                c.beginPath();
                c.moveTo(sx, sy);
                c.bezierCurveTo(
                    (sx + cx) * .5 + tangent,
                    (sy + cy) * .5 - tangent * .45,
                    cx + Math.cos(angle + 1.4) * 70,
                    cy + Math.sin(angle + 1.4) * 42,
                    bx, by
                );
                c.stroke();
                c.restore();
            }

            if (starAlpha > .025) {
                drawAbsorptionCelestialStar(
                    c, bx, by, starRadius,
                    time * (.00018 + (source % 4) * .000035) + source * .71,
                    color, starAlpha, time, reduced
                );
            }
        }

        // Энергетические пояса вращаются в разных плоскостях.
        for(var ring=0;ring<6;ring++){
            var phase=(time*.00014+ring*.17)%1;
            c.save();c.translate(cx,cy);c.rotate(time*(ring%2?.0002:-.00016)+ring*.47);
            c.globalAlpha=(.1+charge*.29)*(1-phase*.28);
            c.strokeStyle=ring%2?"#d2c5ff":"#fff0c4";c.lineWidth=ring%3===0?2.5:1.25;
            c.shadowColor=c.strokeStyle;c.shadowBlur=reduced?2:14;
            c.beginPath();c.ellipse(0,0,20+phase*(150+charge*125),12+phase*(88+charge*82),0,0,Math.PI*2);c.stroke();c.restore();
        }
        var core=clamp((charge-.08)/.92,0,1);
        c.save();c.translate(cx,cy);c.rotate(Math.sin(time*.0017)*.1+charge*.8);
        drawOrdinaryPebble(c,0,0,18+core*6,core,time,1);c.restore();

        // Энергия буквально пробегает по поверхности.
        for(var arc=0;arc<(reduced?5:12);arc++){
            var a=arc*2.399+time*.0006,r=23+Math.sin(time*.002+arc)*6+core*24;
            c.save();c.globalAlpha=core*(.24+.4*Math.sin(time*.003+arc));
            c.strokeStyle=arc%2?"#fff0c7":"#c4c6ff";c.lineWidth=1.5;
            c.shadowColor=c.strokeStyle;c.shadowBlur=reduced?2:11;
            c.beginPath();c.arc(cx,cy,r,a,a+1.25);c.stroke();c.restore();
        }
        if(charge>.68){
            var finalPulse=clamp((charge-.68)/.32,0,1)*(.35+.65*pulse);
            for(var wave=0;wave<3;wave++){
                var wp=clamp((charge-.68)*2.5-wave*.22,0,1);
                if(wp<=0)continue;
                c.save();c.globalAlpha=(1-wp)*finalPulse*.42;
                c.strokeStyle=wave%2?"#fff1d2":"#c7c7ff";c.lineWidth=3-wp;
                c.shadowColor=c.strokeStyle;c.shadowBlur=reduced?2:19;
                c.beginPath();c.ellipse(cx,cy,25+wp*450,18+wp*285,wave*.2,0,Math.PI*2);c.stroke();c.restore();
            }
        }
        c.save();c.globalAlpha=.84;c.textAlign="center";c.font="900 17px Arial";
        c.fillStyle="#fff0d0";c.shadowColor="#c9bbff";c.shadowBlur=18;
        c.fillText("КАМЕНЬ ВПИТЫВАЕТ ЭНЕРГИЮ ЗВЁЗДНЫХ МИРОВ",500,68);c.restore();
    }


    function drawOriginalLivingStone(c, x, y, scale, alpha, time) {
        if (typeof window.MBDrawLivingStoneBaseModel !== "function") return false;
        c.save();
        c.globalAlpha *= alpha == null ? 1 : alpha;
        c.translate(x, y);
        c.scale(scale, scale);
        c.translate(-200, -128);
        var rendered = false;
        try {
            rendered = window.MBDrawLivingStoneBaseModel(c, time, finaleFxReduced()) === true;
        } catch (e) {
            rendered = false;
        }
        c.restore();
        return rendered;
    }

    function drawStoneAwakening(c, elapsed, time) {
        var p=clamp(elapsed/9000,0,1),charge=clamp(p/.34,0,1);
        var crack=clamp((p-.16)/.23,0,1),reveal=clamp((p-.34)/.48,0,1);
        var ease=reveal*reveal*(3-2*reveal);
        var climax=Math.exp(-Math.pow((p-.73)/.095,2));
        var reduced=finaleFxReduced(),cx=500,cy=342;
        drawSky(c,time,true);
        var lightRadius=100+charge*230+ease*130;
        var radiance=c.createRadialGradient(cx,cy,3,cx,cy,lightRadius);
        radiance.addColorStop(0,"rgba(255,250,231,"+(.14+charge*.4+climax*.18)+")");
        radiance.addColorStop(.2,"rgba(255,226,183,"+(.1+crack*.27)+")");
        radiance.addColorStop(.48,"rgba(168,179,255,"+(.08+ease*.2)+")");
        radiance.addColorStop(1,"rgba(10,12,35,0)");
        c.fillStyle=radiance;c.fillRect(cx-lightRadius-15,cy-lightRadius-15,(lightRadius+15)*2,(lightRadius+15)*2);

        // Колонна света вытягивается к небу.
        c.save();c.globalAlpha=.05+charge*.13+ease*.16+climax*.17;
        var beam=c.createLinearGradient(cx-90,0,cx+90,0);
        beam.addColorStop(0,"rgba(155,174,255,0)");beam.addColorStop(.5,"rgba(255,245,219,.82)");
        beam.addColorStop(1,"rgba(155,174,255,0)");
        c.fillStyle=beam;c.beginPath();c.moveTo(cx-10,cy-25);c.lineTo(cx-100,0);
        c.lineTo(cx+100,0);c.lineTo(cx+10,cy-25);c.closePath();c.fill();c.restore();

        // Невзрачный камень начинает дрожать и приподнимается.
        var tremor=(1-crack)*Math.sin(time*.021)*3.2,lift=charge*7+ease*10;
        if(reveal<.98){
            c.save();c.translate(cx+tremor,cy+17-lift);c.rotate(Math.sin(time*.0024)*(.025+charge*.055));
            drawOrdinaryPebble(c,0,0,28*(1-ease*.12),charge,time,1-ease*.92);c.restore();
        }

        // Светящиеся трещины расползаются по старой оболочке.
        if(crack>.01){
            c.save();c.translate(cx,cy+17-lift);c.globalAlpha=crack;c.lineCap="round";c.lineJoin="round";
            for(var fracture=0;fracture<9;fracture++){
                var fa=fracture*2.399+.2,ex=Math.cos(fa)*26,ey=Math.sin(fa)*19;
                c.strokeStyle=fracture%2?"rgba(255,244,204,.96)":"rgba(160,177,255,.92)";
                c.lineWidth=1.2+(fracture%3)*.5;c.shadowColor=c.strokeStyle;c.shadowBlur=reduced?2:12;
                c.beginPath();c.moveTo(0,0);c.lineTo(ex*.42+Math.sin(time*.01+fracture)*2,ey*.45);
                c.lineTo(ex,ey);c.stroke();
            }
            c.restore();
        }

        // Осколки отделяются, на мгновение зависают и затем разлетаются.
        for(var shard=0;shard<(reduced?12:28);shard++){
            var angle=shard*2.399+.15,delay=(shard%7)*.055;
            var burst=clamp((reveal-delay)*1.65,0,1);
            if(burst<=0)continue;
            var pause=clamp((burst-.24)/.76,0,1);
            var dist=18+pause*(54+(shard%6)*23)+climax*(shard%4)*7;
            var sx=cx+Math.cos(angle)*dist,sy=cy+17+Math.sin(angle)*dist*.66-pause*15;
            var size=2.4+(shard%5)*1.7;
            c.save();c.globalAlpha=(.64-pause*.2)*(1-climax*.38);
            c.translate(sx,sy);c.rotate(angle+pause*2+time*.0003);
            c.fillStyle=shard%2?"#d4c7a8":"#a2a9bb";
            c.strokeStyle="rgba(255,244,215,.6)";c.lineWidth=.8;
            c.beginPath();c.moveTo(-size,-size*.5);c.lineTo(size*.5,-size*1.1);
            c.lineTo(size*1.15,size*.2);c.lineTo(size*.25,size);c.lineTo(-size*.85,size*.48);
            c.closePath();c.fill();c.stroke();c.restore();
        }

        // Сначала рождается именно первая форма Живого Камня с 200-й волны,
        // а не модель Супер-формы из финального боя.
        if(ease>.01){
            var emerge=clamp(ease*1.12,0,1),rise=(1-emerge)*24;
            var bob=Math.sin(time*.0032)*2.2*emerge;
            var sway=Math.sin(time*.0013)*.012*emerge;
            var tilt=(1-emerge)*Math.sin(time*.005)*.1+sway;
            var scale=.18+emerge*1.43;
            c.save();c.translate(cx,cy-rise+bob);c.rotate(tilt);c.translate(-cx,-cy);
            var baseDrawn=drawOriginalLivingStone(c,cx,cy-4,scale,emerge,time);
            if(!baseDrawn) drawOrdinaryPebble(c,cx,cy-4,28+emerge*10,.1,time,emerge);
            c.restore();
        }

        // Энергетические кольца сначала стягиваются к телу, затем расходятся по экрану.
        for(var ring=0;ring<6;ring++){
            var phase=(time*.00025+ring*.17)%1,expansion=clamp((p-.62)/.22,0,1);
            var radius=24+phase*(75+expansion*245);
            c.save();c.translate(cx,cy);c.rotate(time*(ring%2?.0002:-.00017)+ring*.47);
            c.globalAlpha=(.11+ease*.28+climax*.14)*(1-phase*.25);
            c.strokeStyle=ring%2?"#d0c4ff":"#fff0ca";c.lineWidth=ring%3===0?2.4:1.25;
            c.shadowColor=c.strokeStyle;c.shadowBlur=reduced?2:15;
            c.beginPath();c.ellipse(0,0,radius,radius*.61,0,0,Math.PI*2);c.stroke();c.restore();
        }

        // Пыль, искры и световые частицы поднимаются спиралью.
        for(var spark=0;spark<(reduced?17:40);spark++){
            var a=spark*2.399+time*.00055,orbit=35+(spark%8)*19+ease*45;
            var angle2=a+ease*1.6,sx2=cx+Math.cos(angle2)*orbit;
            var sy2=cy+Math.sin(angle2)*orbit*.62-Math.sin(time*.001+spark)*8;
            c.save();c.globalAlpha=.18+ease*.5;c.fillStyle=spark%2?"#fff0cd":"#c4c8ff";
            c.shadowColor=c.fillStyle;c.shadowBlur=reduced?2:11;
            c.beginPath();c.arc(sx2,sy2,1.2+(spark%3)*.7,0,Math.PI*2);c.fill();c.restore();
        }

        if(p>.57){
            var burstP=clamp((p-.57)/.25,0,1);
            for(var wave=0;wave<3;wave++){
                var wp=clamp(burstP-wave*.22,0,1);
                c.save();c.globalAlpha=(1-wp)*(.16+climax*.32);
                c.strokeStyle=wave%2?"#fff2d5":"#c8cbff";c.lineWidth=3-wp;
                c.shadowColor=c.strokeStyle;c.shadowBlur=reduced?2:20;
                c.beginPath();c.ellipse(cx,cy,20+wp*470,14+wp*285,0,0,Math.PI*2);c.stroke();c.restore();
            }
        }
        if(climax>.04&&!reduced){
            c.save();c.globalAlpha=climax*.2;c.fillStyle="#fffaf0";c.fillRect(0,0,1000,600);c.restore();
        }
        if(ease>.8){
            c.save();c.globalAlpha=(ease-.8)/.2*(.11+.045*Math.sin(time*.003));
            c.strokeStyle="#f7e8c5";c.lineWidth=2;c.shadowColor="#c8c0ff";c.shadowBlur=16;
            c.beginPath();c.ellipse(cx,cy-4,148,190,0,0,Math.PI*2);c.stroke();c.restore();
        }
        // Сцену пробуждения рассказывает персонаж в диалоге, без надписей поверх кадра.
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

        // Невзрачный камень на речном дне: пока он не живой и не осознаёт себя.
        drawOrdinaryPebble(c, 513, 529, 27, 0, time, 1);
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
    function drawStarArrival(c, elapsed, time) {
        drawArena(c, time);
        var p = clamp(elapsed / 3600, 0, 1);
        var approach = p * p * (3 - 2 * p);
        var starX = 620 + approach * 42;
        var starY = 382 + approach * 92 - Math.sin(p * Math.PI) * 22 + Math.sin(time * .0017) * 4;
        var sway = Math.sin(time * .00105) * 4;
        drawUnstablePrime(c, 500 + sway, 342 + Math.sin(time * .0016) * 1.5,
            1.58, time, elapsed, "talk", Math.sin(time * .0013) * .008);
        drawStarFigure(c, starX, starY, 32 + Math.sin(time * .004) * 2, time);
        drawHeart(c, 500, 515, 18, .66);
    }

    function drawFarewell(c, elapsed, time, includeStar) {
        drawArena(c, time);
        var sway = Math.sin(time * .00105) * 3.5;
        var bob = Math.sin(time * .0041) * 1.8;
        var tilt = Math.sin(time * .00125) * .009;
        drawUnstablePrime(c, 500 + sway, 342 + bob, 1.58, time, elapsed, "talk", tilt);
        if (includeStar) {
            drawStarFigure(c, 690 + Math.sin(time * .0015) * 2, 468 + Math.sin(time * .0022) * 2,
                30 + Math.sin(time * .004) * 1.3, time);
        }
        drawHeart(c, 500, 515, 18, .72);
    }

    function drawFinalCollapse(c, elapsed, time) {
        var reduced = finaleFxReduced();
        var shards = getFinalStoneShardLayouts();
        var initial = getInitialFinalDetachedShards(shards);
        var preProgress = collapsePreProgress;
        var pause = clamp(elapsed / 1350, 0, 1);
        var firstFallAt = 1350;
        var cameraImpact = Math.exp(-Math.pow((elapsed - 4650) / 650, 2));
        var shakeAmount = (reduced ? 1.1 : 2.8) * cameraImpact;
        var bodySway = Math.sin(time * .00105) * 3.5 * (1 - pause);
        var bodyBob = Math.sin(time * .0041) * 1.8 * (1 - pause);
        var bodyTilt = Math.sin(time * .00125) * .009 * (1 - pause);
        var cracks = .82 + clamp((elapsed - 900) / 7200, 0, 1) * .18;

        if (!finalCollapseSnapshot) {
            finalCollapseSnapshot = drawAftermathModelSnapshot(time, cracks, "idle", .08, reduced);
            if (finalCollapseSnapshot) buildFinalCollapsePieces(finalCollapseSnapshot, shards);
        }
        var snapshot = finalCollapseSnapshot;

        c.save();
        c.translate(Math.sin(time * .061) * shakeAmount, Math.cos(time * .073) * shakeAmount * .58);
        drawArena(c, time);

        var detached = initial.slice();
        for (var i = 0; i < shards.length; i++) {
            if (isFinalShardDetached(shards[i].index, initial)) continue;
            if (elapsed >= shards[i].delay) detached.push(shards[i].index);
        }
        if (snapshot && detached.length < shards.length) {
            drawFinalStoneBody(c, snapshot, shards, detached, 500 + bodySway, 342 + bodyBob,
                1.58, bodyTilt, 1, false);
        }

        if (snapshot) {
            for (var shardIndex = 0; shardIndex < shards.length; shardIndex++) {
                var shard = shards[shardIndex];
                var isInitial = isFinalShardDetached(shard.index, initial);
                var delay = isInitial ? firstFallAt : shard.delay;
                if (isInitial && elapsed < firstFallAt) {
                    drawPreDetachedFinalShard(c, snapshot, shard, 500 + bodySway,
                        342 + bodyBob, 1.58, preProgress, time, 1, bodyTilt);
                    continue;
                }
                if (!isInitial && elapsed < delay) continue;
                drawFinalFragmentMotion(c, shard, 500 + bodySway, 342 + bodyBob, 1.58,
                    elapsed, delay, preProgress);
            }
        } else if (elapsed < 1000) {
            drawUnstablePrime(c, 500 + bodySway, 342 + bodyBob, 1.58, time, elapsed, "idle", bodyTilt);
        }

        var playerRecoil = clamp((elapsed - 2650) / 1050, 0, 1);
        var playerSettle = clamp((elapsed - 5200) / 750, 0, 1);
        var playerX = 500 - playerRecoil * 150;
        var playerY = 515 + Math.sin(time * .027) * (1 - playerSettle) * (reduced ? .7 : 1.7);
        c.save();
        c.translate(playerX, playerY);
        c.rotate(-.08 * playerRecoil * (1 - playerSettle));
        drawHeart(c, 0, 0, 18 + Math.sin(time * .006) * (1 - playerSettle) * 1.1, .9);
        c.restore();

        if (spared) {
            var starRecoil = clamp((elapsed - 2750) / 900, 0, 1);
            var starSettle = clamp((elapsed - 5300) / 700, 0, 1);
            var starX = 690 + starRecoil * 96;
            var starY = 468 - starRecoil * 9 + Math.cos(time * .025) * (1 - starSettle) * (reduced ? .6 : 1.6);
            c.save();
            c.translate(starX, starY);
            c.rotate(.18 * starRecoil + Math.sin(time * .018) * .025 * (1 - starSettle));
            c.scale(1 - .055 * starRecoil, 1 - .055 * starRecoil);
            drawStarFigure(c, 0, 0, 30, time);
            c.restore();
        }

        var fade = clamp((elapsed - 13200) / 2300, 0, 1);
        if (fade > 0) {
            c.save();
            c.globalAlpha = fade;
            c.fillStyle = "#000";
            c.fillRect(0, 0, 1000, 600);
            c.restore();
        }
        c.restore();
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
        var particleCount = reduced ? 6 : 15;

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
        for (var mote = 0; mote < (reduced ? 5 : 12); mote++) {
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

    function ensurePrimeDialogueCache() {
        if (primeDialogueSourceCanvas && primeDialogueSourceCtx && primeDialogueCanvas && primeDialogueCtx) return true;
        try {
            primeDialogueSourceCanvas = document.createElement("canvas");
            primeDialogueSourceCanvas.width = 400;
            primeDialogueSourceCanvas.height = 500;
            primeDialogueSourceCtx = primeDialogueSourceCanvas.getContext("2d", { alpha: true });

            primeDialogueCanvas = document.createElement("canvas");
            primeDialogueCanvas.width = 400;
            primeDialogueCanvas.height = 500;
            primeDialogueCtx = primeDialogueCanvas.getContext("2d", { alpha: true });
            if (!primeDialogueSourceCtx || !primeDialogueCtx) throw new Error("Dialogue cache context unavailable");
            return true;
        } catch (e) {
            primeDialogueSourceCanvas = null; primeDialogueSourceCtx = null;
            primeDialogueCanvas = null; primeDialogueCtx = null;
            return false;
        }
    }

    function refreshPrimeDialogueCache(time, expression, reduced) {
        if (!ensurePrimeDialogueCache()) return false;
        var source = primeDialogueSourceCtx;
        source.setTransform(1, 0, 0, 1, 0, 0);
        source.globalAlpha = 1;
        source.globalCompositeOperation = "source-over";
        source.clearRect(0, 0, 400, 500);

        var rendered = false;
        try {
            rendered = typeof window.MBDrawLivingStoneSuperModel === "function" &&
                window.MBDrawLivingStoneSuperModel(source, time, reduced, expression, .76, true) === true;
        } catch (e) { rendered = false; }
        if (!rendered) return false;

        source.save();
        source.translate(200, 128);
        drawGameStoneEyeFade(source, .035);
        source.restore();

        // Assemble the slightly separated outer chips once per cache refresh.
        var composite = primeDialogueCtx;
        composite.setTransform(1, 0, 0, 1, 0, 0);
        composite.globalAlpha = 1;
        composite.globalCompositeOperation = "source-over";
        composite.clearRect(0, 0, 400, 500);
        composite.drawImage(primeDialogueSourceCanvas, 0, 0);

        var shards = getFinalStoneShardLayouts();
        var detached = getInitialFinalDetachedShards(shards);
        composite.globalCompositeOperation = "destination-out";
        for (var i = 0; i < shards.length; i++) {
            if (!isFinalShardDetached(shards[i].index, detached)) continue;
            var points = shards[i].points;
            composite.beginPath();
            for (var p = 0; p < points.length; p++) {
                var px = 200 + points[p][0], py = 128 + points[p][1];
                if (p === 0) composite.moveTo(px, py);
                else composite.lineTo(px, py);
            }
            composite.closePath();
            composite.fill();
        }
        composite.globalCompositeOperation = "source-over";
        for (var j = 0; j < shards.length; j++) {
            var shard = shards[j];
            if (!isFinalShardDetached(shard.index, detached)) continue;
            var angle = Math.atan2(shard.cy, shard.cx);
            var gap = 2.5;
            drawAftermathShard(composite, primeDialogueSourceCanvas, shard,
                200 + shard.cx + Math.cos(angle) * gap,
                128 + shard.cy + Math.sin(angle) * gap,
                0, 1, reduced ? .22 : .42, 1);
        }

        primeDialogueCacheAt = time;
        primeDialogueCacheExpression = expression;
        primeDialogueCacheReduced = reduced;
        return true;
    }

    function drawCachedPrimeDialogueModel(c, x, y, scale, time, expression, rotation) {
        var reduced = finaleFxReduced();
        var mobile = finaleIsPhone();
        var refreshInterval = mobile ? 70 : 50;
        var cacheMissing = !primeDialogueCanvas || primeDialogueCacheAt === -Infinity;
        var cacheExpired = time - primeDialogueCacheAt >= refreshInterval;
        var cacheChanged = expression !== primeDialogueCacheExpression || reduced !== primeDialogueCacheReduced;
        if ((cacheMissing || cacheExpired || cacheChanged) &&
            !refreshPrimeDialogueCache(time, expression, reduced)) {
            drawGameStone(c, x, y, scale, 1, time, .76, .035, 1, 1, expression);
            return;
        }

        c.save();
        c.translate(x, y);
        c.rotate(rotation || 0);
        c.scale(scale, scale);
        c.translate(-200, -128);
        c.drawImage(primeDialogueCanvas, 0, 0);
        c.restore();
    }

    function drawPrimeDialogue(c, time) {
        var expression = getPrimeDialogueExpression(time);
        var laughPulse = expression === "laugh" ? (.55 + .45 * Math.sin(time * .018)) : 0;
        var bob = Math.sin(time * .0041) * 2.5 + Math.sin(time * .016) * 1.25 +
            laughPulse * Math.sin(time * .025) * 3.8;
        var sway = Math.sin(time * .00105) * 5 + Math.sin(time * .014) * 2 +
            laughPulse * Math.sin(time * .012) * 2;
        var tilt = Math.sin(time * .00125) * .012 + Math.sin(time * .013) * .009 +
            laughPulse * Math.sin(time * .024) * .022;
        drawPrimeDialogueAura(c, time, .45, laughPulse * .55);
        c.save();
        c.translate(500 + sway, 342 + bob);
        c.rotate(tilt);
        c.translate(-500 - sway, -342 - bob);
        drawCachedPrimeDialogueModel(c, 500 + sway, 342 + bob, 1.62, time, expression, tilt);
        c.restore();
        drawHeart(c, 500, 515 + Math.sin(time * .004) * 1.5, 18, .72);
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
        var lowFx=finaleFxReduced();
        if(scene==="dwarf_planet_impact"){
            var hitPulse=Math.exp(-Math.pow((clamp(elapsed/10500,0,1)-.505)/.075,2));
            var hitShake=lowFx?1.4:5.8;
            ctx.translate(Math.sin(now*.071)*hitPulse*hitShake,Math.cos(now*.083)*hitPulse*hitShake*.62);
            ctx.translate(500,300);ctx.scale(1+hitPulse*(lowFx?.012:.035),1+hitPulse*(lowFx?.012:.035));ctx.translate(-500,-300);
        } else if(scene==="reality_rift"){
            var riftPulse=clamp((elapsed/12500-.08)/.48,0,1);
            var riftShake=lowFx?1:2.8;
            ctx.translate(Math.sin(now*.039)*riftPulse*riftShake,Math.cos(now*.047)*riftPulse*riftShake*.7);
            ctx.translate(500,300);ctx.scale(1+riftPulse*.012*Math.sin(now*.004),1-riftPulse*.009*Math.sin(now*.004));ctx.translate(-500,-300);
        } else if(scene==="stone_awakening"){
            var awakenPulse=Math.exp(-Math.pow((clamp(elapsed/9000,0,1)-.73)/.095,2));
            var awakenShake=lowFx?.7:2.6;
            ctx.translate(Math.sin(now*.052)*awakenPulse*awakenShake,Math.cos(now*.061)*awakenPulse*awakenShake*.6);
        }
        if(scene==="aftermath") drawAftermath(ctx,elapsed,now);
        else if(scene==="geometry_1d") drawGeometry(ctx,elapsed,now,0);
        else if(scene==="geometry_2d") drawGeometry(ctx,elapsed,now,1);
        else if(scene==="geometry_3d") drawGeometry(ctx,elapsed,now,2);
        else if(scene==="geometry_4d") drawGeometry(ctx,elapsed,now,3);
        else if(scene==="memory_world") drawPlanetBirth(ctx,elapsed,now);
        else if(scene==="memory_river") drawRiver(ctx,now);
        else if(scene==="dwarf_planet_impact") drawDwarfPlanetImpact(ctx,elapsed,now);
        else if(scene==="dwarf_aftermath") drawDwarfPlanetImpact(ctx,10500,now);
        else if(scene==="reality_rift") drawRealityRift(ctx,elapsed,now);
        else if(scene==="rift_aftermath") drawRiftAftermath(ctx,elapsed,now);
        else if(scene==="stellar_absorption") drawStellarAbsorption(ctx,elapsed,now);
        else if(scene==="stone_awakening") drawStoneAwakening(ctx,elapsed,now);
        else if(scene==="stone_awakened") drawStoneAwakening(ctx,9000,now);
        else if(scene==="return") drawReturn(ctx,elapsed,now);
        else if(scene==="ending_alone") drawEndingAlone(ctx,elapsed,now);
        else if(scene==="star_arrival") drawStarArrival(ctx,elapsed,now);
        else if(scene==="final_collapse") {
            if (current && current.kind === "cut") drawFinalCollapse(ctx, Math.max(0, now - collapseStartedAt), now);
            else drawFarewell(ctx, elapsed, now, spared);
        }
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
        drawFinaleCinematicFX(ctx,scene,elapsed,now);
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
        if (current.kind === "cut" && current.scene === "final_collapse") {
            collapsePreProgress = clamp((now - sceneStartedAt) / 9000, 0, 1);
            collapseStartedAt = now;
            finalCollapseSnapshot = null;
            aftermathBodyDetachedKey = null;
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
        if(frameId) {
            if(frameUsesHybridFPS && typeof window.MBStopHybridLoop === "function") window.MBStopHybridLoop(frameId);
            else cancelAnimationFrame(frameId);
        }
        frameId=0;
        frameUsesHybridFPS=false;
        stopMusic();
        if (typeof window.MBStopLivingStoneBackstoryMusic === "function") {
            try { window.MBStopLivingStoneBackstoryMusic(); } catch (e) {}
        }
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
        if (typeof window.MBIsLastFixedStep === "function" && !window.MBIsLastFixedStep()) {
            if(!frameUsesHybridFPS) frameId=requestAnimationFrame(frame);
            return;
        }
        render(now);
        if(!frameUsesHybridFPS) frameId=requestAnimationFrame(frame);
    }

    function start(options) {
        options=options||{};
        if(active) return false;
        active=true;
        spared=typeof options.starSpared==="boolean"?options.starSpared:wasWaystarSpared();
        finishCallback=typeof options.onComplete==="function"?options.onComplete:null;
        currentIndex=-1;current=null;lastNow=0;sceneStartedAt=0;currentScene=null;
        collapseStartedAt=0;collapsePreProgress=0;finalCollapseSnapshot=null;aftermathBodyDetachedKey=null;
        oldOverflow=document.body.style.overflow;
        document.body.style.overflow="hidden";
        try {
            if(typeof stopAllMusic==="function") stopAllMusic();
            if(typeof stopQTEMusic==="function") stopQTEMusic();
        } catch(e) {}
        makeOverlay();
        buildStory();
        setCurrent();
        frameUsesHybridFPS = typeof window.MBStartHybridLoop === "function";
        frameId = frameUsesHybridFPS ? window.MBStartHybridLoop(frame) : requestAnimationFrame(frame);
        return true;
    }

    window.MBLivingStoneFinaleStart=start;
    window.MBLivingStoneFinaleActive=function(){return active;};
})();
