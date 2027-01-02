// ============================================================
// LOADING SCREEN v4.0 — ЗАГРУЗКА МУЗЫКИ И ИЗОБРАЖЕНИЙ
// ============================================================
// ★ v3.0:
// - Экран НЕ исчезает сам (только по кнопке или после загрузки)
// - XMLHttpRequest (работает на file://)
// - Показывает ошибки явно
// - Cache API + IndexedDB fallback
// ============================================================

(function() {
    'use strict';

    if (window._loadingScreenLoaded) return;
    window._loadingScreenLoaded = true;


    // Register the offline image cache before card art and character images are displayed.
    // The same worker also handles the final cloud-save message used by clans.js.
    (function registerImageCacheWorkerEarly() {
        if (typeof navigator === "undefined" || !navigator.serviceWorker) return;
        if (!window.isSecureContext && window.location.protocol !== "https:" &&
            window.location.hostname !== "localhost") return;

        try {
            navigator.serviceWorker.register("./mb-cloud-save-sw.js?v=6", {
                scope: "./",
                updateViaCache: "none"
            }).then(function () {
                console.info("[LOADING] Image cache worker registered.");
            }).catch(function (error) {
                console.warn("[LOADING] Image cache worker unavailable:", error && error.message ? error.message : error);
            });
        } catch (error) {
            console.warn("[LOADING] Image cache worker registration failed:", error && error.message ? error.message : error);
        }
    })();

    // ============================================================
    // ★ СПИСОК МУЗЫКИ ★
    // ============================================================
    // Все аудиофайлы определяются автоматически по содержимому папок sound/ и music/.
    // Имена файлов больше не нужно добавлять вручную в загрузчик.
    const MUSIC_FILES = Object.create(null);
    const AUDIO_FILES = [];
    const AUDIO_FILE_BY_PATH = Object.create(null);
    const AUDIO_FILE_BY_KEY = Object.create(null);
    // Храним SHA контента: если MP3 загрузили заново под тем же именем,
    // прежний Cache API blob больше не должен считаться актуальным.
    const AUDIO_FILE_REVISION_BY_PATH = Object.create(null);
    const AUDIO_MANIFEST_CACHE_KEY = "mb_audio_folder_manifest_v3";
    const LAST_GAME_ENTRY_KEY = "mb_last_game_entry_at_v1";
    const RELOAD_AFTER_IDLE_MS = 6 * 60 * 60 * 1000;
    // Маленький статический JSON вместо GitHub Contents API: не расходует
    // общий анонимный API rate limit игроков и содержит SHA каждого ресурса.
    const AUDIO_MANIFEST_URL = "https://raw.githubusercontent.com/kodokunax-sudo/Multiverse-Battle/main/audio_manifest.json";
    const AUDIO_FILE_EXTENSIONS = /[.](?:mp3|wav|ogg|oga|m4a|aac|flac|opus|aiff?|wma|mp4|webm)$/i;
    const DEATH_SOUND_PATHS = [
        "meme_sound/fart-with-reverb.mp3",
        "meme_sound/huh-cat-meme.mp3",
        "meme_sound/lego-die.mp3",
        "meme_sound/movie_1.mp3",
        "meme_sound/perdezh_YQ5l54B.mp3",
        "meme_sound/wilhelmscream.mp3",
        "meme_sound/anime-ahh.mp3",
        "meme_sound/baby-laughing-meme_1.mp3",
        "meme_sound/dun-dun-dun-sound-effect-brass_8nFBccR.mp3",
        "meme_sound/notification_o14egLP.mp3",
        "meme_sound/perfect-fart.mp3",
        "meme_sound/reload-gun-sound_CpHCnmK.mp3",
        "meme_sound/roblox-death-sound-effect.mp3",
        "meme_sound/studio-audience-awwww-sound-fx.mp3",
        "meme_sound/undertakers-bell_2UwFCIe.mp3",
        "meme_sound/windows-xp-critical-error-full-version.mp3",
        "meme_sound/Dark Souls  You Died  Sound Effect.mp3"
    ];
    let audioDiscoveryPromise = null;

    // Эти ключи оставлены только как совместимые псевдонимы для игровых модулей.
    // Список скачиваемых файлов формируется отдельно и всегда включает все найденные аудиофайлы.
    const LEGACY_AUDIO_KEY_MATCHERS = [
        { key: "gurrenForm1", match: /^gurren!?[.]/i },
        { key: "gurrenForm2", match: /^laggan!?[.]/i },
        { key: "gurrenForm3", match: /^ark[-_ ]?gurren[-_ ]?laggan/i },
        { key: "gurrenForm4", match: /^сверхгалактический.*gurren.*laggan/i },
        { key: "menu", match: /^меню[.]/i },
        { key: "main", match: /^main[.]/i },
        { key: "menuFallenDown", match: /fallen\\s*down/i },
        { key: "menuMiceOnVenus", match: /mice\\s*on\\s*venus/i },
        { key: "menuSweden", match: /sweden/i },
        { key: "menuAriaMath", match: /aria\\s*math/i },
        { key: "menuCeleste", match: /celeste|first\\s*steps/i },
        { key: "waystar", match: /^звезда[.]/i },
        { key: "waystarHelp", match: /помощь.*звезд|звезд.*помощь/i },
        { key: "qte", match: /стендзи|standing.?here|qte/i },
        { key: "rwb", match: /ornstein|smough|dark.?souls/i },
        { key: "antispiral", match: /анти.?спираль|anti.?spiral/i },
        { key: "dioTimeStop", match: /za.?warudo|time.?stop.*louder/i },
        { key: "dioTeleport", match: /teleportation.*sound|dios?.*teleport/i },
        { key: "dioTimeResume", match: /time.?resumes/i },
        { key: "dioMuda", match: /dio.*muda.*muda/i },
        { key: "dioMudaVoice", match: /voicy.*dio.*muda/i },
        { key: "trap", match: /^trap[.]/i },
        { key: "susmanz", match: /^susmanz[.]/i },
        { key: "pucciOst", match: /ost.*пуччи/i },
        { key: "madeInHeaven", match: /майден.*хевен|made.?in.?heaven/i },
        { key: "superLivingStone", match: /супер.*живой.*камень.*ost/i }
    ];

    const PRIORITY_GURREN_SOUND_KEYS = [
        "gurrenForm1",
        "gurrenForm2",
        "gurrenForm3",
        "gurrenForm4"
    ];

    function getAudioFileName(path) {
        return String(path || "").split("/").pop() || String(path || "");
    }

    function registerAudioFile(path) {
        path = String(path || "").split("/").filter(Boolean).join("/");
        if (!path || !AUDIO_FILE_EXTENSIONS.test(path) || AUDIO_FILE_BY_PATH[path]) return null;

        var fileName = getAudioFileName(path);
        var safePath = path.toLowerCase()
            .replace(/[^a-z0-9а-яё_-]+/gi, "_")
            .replace(/^_+|_+$/g, "")
            .slice(0, 90) || "track";
        var key = "auto_" + safePath;
        var suffix = 2;
        while (Object.prototype.hasOwnProperty.call(AUDIO_FILE_BY_KEY, key)) {
            key = "auto_" + safePath + "_" + suffix++;
        }

        var descriptor = {
            key: key,
            primaryKey: key,
            path: path,
            revision: AUDIO_FILE_REVISION_BY_PATH[path] || "",
            aliases: [],
            priority: false
        };
        AUDIO_FILES.push(descriptor);
        AUDIO_FILE_BY_PATH[path] = descriptor;
        AUDIO_FILE_BY_KEY[key] = descriptor;
        MUSIC_FILES[key] = path;

        LEGACY_AUDIO_KEY_MATCHERS.forEach(function(alias) {
            if (!alias.match.test(fileName) || AUDIO_FILE_BY_KEY[alias.key]) return;
            descriptor.aliases.push(alias.key);
            AUDIO_FILE_BY_KEY[alias.key] = descriptor;
            MUSIC_FILES[alias.key] = path;
            if (descriptor.primaryKey === descriptor.key) descriptor.primaryKey = alias.key;
        });
        descriptor.priority = PRIORITY_GURREN_SOUND_KEYS.indexOf(descriptor.primaryKey) !== -1;
        return descriptor;
    }

    function readSavedAudioManifest() {
        try {
            var saved = JSON.parse(localStorage.getItem(AUDIO_MANIFEST_CACHE_KEY) || "null");
            if (saved && Array.isArray(saved.paths) && saved.paths.length) return saved;
        } catch (e) {}
        return null;
    }

    async function fetchAudioManifest() {
        var response = await fetch(AUDIO_MANIFEST_URL + "?t=" + Date.now(), {
            method: "GET",
            headers: { "Accept": "application/json" },
            cache: "no-store"
        });
        if (!response.ok) throw new Error("audio_manifest.json HTTP " + response.status);

        var manifest = await response.json();
        if (!manifest || !Array.isArray(manifest.paths) || !manifest.paths.length) {
            throw new Error("Некорректный audio_manifest.json");
        }

        var paths = Array.from(new Set(manifest.paths.filter(function(path) {
            return typeof path === "string" && path && AUDIO_FILE_EXTENSIONS.test(path);
        })));
        if (!paths.length) throw new Error("В audio_manifest.json нет аудиофайлов");

        var revisions = manifest.revisions && typeof manifest.revisions === "object"
            ? manifest.revisions : {};
        Object.keys(revisions).forEach(function(path) {
            if (revisions[path] && paths.indexOf(path) !== -1) {
                AUDIO_FILE_REVISION_BY_PATH[path] = String(revisions[path]);
            }
        });

        var saved = {
            updatedAt: Date.now(),
            version: String(manifest.version || ""),
            paths: paths,
            revisions: revisions
        };
        try {
            localStorage.setItem(AUDIO_MANIFEST_CACHE_KEY, JSON.stringify(saved));
        } catch (e) {}
        return saved;
    }

    async function discoverAudioFiles() {
        if (audioDiscoveryPromise) return audioDiscoveryPromise;
        audioDiscoveryPromise = (async function() {
            var saved = readSavedAudioManifest();
            var manifest = null;

            try {
                manifest = await fetchAudioManifest();
                addLog("📂 Список звуков и SHA загружен из статического манифеста.", "ok");
            } catch (error) {
                if (saved && Array.isArray(saved.paths) && saved.paths.length) {
                    manifest = saved;
                    addLog("⚠️ Не удалось обновить audio_manifest.json. Использую последний сохранённый список: " + error.message, "err");
                } else {
                    addLog("❌ Не удалось прочитать audio_manifest.json: " + error.message, "err");
                    addLog("Игровые звуки смогут запускаться напрямую, но предварительная загрузка аудио недоступна.", "err");
                    manifest = { paths: [], revisions: {} };
                }
            }

            var revisions = manifest.revisions && typeof manifest.revisions === "object"
                ? manifest.revisions : {};
            Object.keys(revisions).forEach(function(path) {
                if (revisions[path]) AUDIO_FILE_REVISION_BY_PATH[path] = String(revisions[path]);
            });

            manifest.paths.forEach(registerAudioFile);
            AUDIO_FILES.sort(function(a, b) {
                var aOrder = PRIORITY_GURREN_SOUND_KEYS.indexOf(a.primaryKey);
                var bOrder = PRIORITY_GURREN_SOUND_KEYS.indexOf(b.primaryKey);
                return (aOrder < 0 ? 999 : aOrder) - (bOrder < 0 ? 999 : bOrder);
            });
            window.__musicLoadProgress.total = AUDIO_FILES.length;
            return AUDIO_FILES;
        })();
        return audioDiscoveryPromise;
    }

    async function refreshAudioManifestForForcedDownload() {
        var manifest = await fetchAudioManifest();
        var revisions = manifest.revisions && typeof manifest.revisions === "object"
            ? manifest.revisions : {};

        manifest.paths.forEach(function(path) {
            var revision = revisions[path] ? String(revisions[path]) : "";
            AUDIO_FILE_REVISION_BY_PATH[path] = revision;
            var existing = AUDIO_FILE_BY_PATH[path];
            if (existing) {
                existing.revision = revision;
            } else {
                registerAudioFile(path);
            }
        });

        AUDIO_FILES.sort(function(a, b) {
            var aOrder = PRIORITY_GURREN_SOUND_KEYS.indexOf(a.primaryKey);
            var bOrder = PRIORITY_GURREN_SOUND_KEYS.indexOf(b.primaryKey);
            return (aOrder < 0 ? 999 : aOrder) - (bOrder < 0 ? 999 : bOrder);
        });
        window.__musicLoadProgress.total = AUDIO_FILES.length;
        return manifest;
    }

        // Пути берутся из images.js — единого реестра игровых изображений.
    const IMAGE_FILES = {
        "dio": window.getCharacterImage ? window.getCharacterImage("dio") : null,
        "dioOverHeavenModel": "Model/Без названия20_20261222192616.png",
        "dioOverHeavenStandModel": "Model/Без названия21_20261222200946.png",
        // Обе формы Tusk загружаются в общий кэш игровых моделей.
        "tuskAct3Model": "Model/Без названия29_20270101154329.png",
        "tuskAct4Model": "Model/Без названия29_20270101151713.png",
        "whitebeard": window.getCharacterImage ? window.getCharacterImage("whitebeard") : null,
        // Модели для боя с Роджером и Белоусом заранее загружаются на экране загрузки.
        "whitebeardBossModel": "Model/белоус.png",
        "rogerBossModel": "Model/роджер.png",
        "odenBossModel": "Model/оден.png",
        "rogerBossModelFlash": "Model/роджер белый.png",
        "whitebeardBossModelFlash": "Model/белоус белый.png",
        "odenBossModelFlash": "Model/оден белый.png",
        "swordSlashModel": "Model/20270101_153155.gif",
        // GIF бура входит в обязательный список стартовых моделей.
        "gurrenDrillModel": "Model/20261213_174022.gif",
        // Формы Гуррена заранее загружаются как отдельные боевые модели.
        "gurrenForm1Model": "Model/Gurren.png",
        "gurrenForm2Model": "Model/Lagann!.png",
        "gerCompanionModel": "Model/голден експириес рквием.jpg",
        "borosPlayerHeart": "Model/Без названия24_20261222234118.png",
        // Все визуальные ресурсы папки Kaido входят в очередь скачивания.
        "kaidoArtifact": "kaido/Артефакт.PNG",
        "kaidoPlayerAttack": "kaido/Атака игрока.PNG",
        "kaidoCrazyClubGif": "kaido/Булава сумасшедший.GIF",
        "kaidoClubUltimate": "kaido/Булава ульта.PNG",
        "kaidoClub": "kaido/Булава.PNG",
        "kaidoBoomGif": "kaido/Бум.GIF",
        "kaidoCrazySpin": "kaido/Вертушка крейзи.PNG",
        "kaidoSpin": "kaido/Вертушка.PNG",
        "kaidoCrazyVortex": "kaido/Вихрь крейзи.PNG",
        "kaidoVortex": "kaido/Вихрь.PNG",
        "kaidoCrazyHybridGif": "kaido/Гибрид сумасшедший.GIF",
        "kaidoHybridDamage": "kaido/Гибрид урон.PNG",
        "kaidoHybrid": "kaido/Гибрид.PNG",
        "kaidoDragon": "kaido/Дракон .PNG",
        "kaidoDragonDamage": "kaido/Дракон урон.PNG",
        "kaidoBase": "kaido/Кайдо база.PNG",
        "kaidoWounded": "kaido/Кайдо рана.PNG",
        "kaidoSword1": "kaido/Меч 1.PNG",
        "kaidoSword2": "kaido/Меч 2.PNG",
        "kaidoParryGif": "kaido/Парирование .GIF",
        "kaidoTransformGif": "kaido/Пердеж.GIF",
        "kaidoSlash": "kaido/Слеш .PNG",
        "kaidoCrazySlash2": "kaido/Слеш 2 крейзи .PNG",
        "kaidoSlash2": "kaido/Слеш 2.PNG",
        "kaidoCrazySlash": "kaido/Слеш крейзи.PNG",
        "kaidoCrack": "kaido/Треск.PNG",
        "kaidoBiteGif": "kaido/Укус.GIF"
    };

    // Все арты карт из images.js также скачиваются заранее.
    // Новую картинку достаточно добавить в реестр cardImages: загрузчик подхватит её сам.
    (function addRegisteredCardImagesToStartupQueue() {
        var knownPaths = Object.create(null);
        Object.keys(IMAGE_FILES).forEach(function (key) {
            var path = IMAGE_FILES[key];
            if (typeof path === "string" && path) knownPaths[path] = true;
        });

        var registeredCards = Array.isArray(window.MBAvatarOptions) ? window.MBAvatarOptions : [];
        registeredCards.forEach(function (entry, index) {
            if (!entry || typeof entry.path !== "string" || entry.path.slice(0, 7).toLowerCase() !== "images/") return;
            var path = entry.path;
            if (knownPaths[path]) return;

            var safeName = String(entry.name || index)
                .toLowerCase()
                .replace(/[^a-z0-9_-]+/g, "_")
                .replace(/^_+|_+$/g, "")
                .slice(0, 36) || String(index);
            var key = "card_" + safeName;
            var suffix = 2;
            while (Object.prototype.hasOwnProperty.call(IMAGE_FILES, key)) {
                key = "card_" + safeName + "_" + suffix++;
            }
            IMAGE_FILES[key] = path;
            knownPaths[path] = true;
        });
    })();

    const FETCH_TIMEOUT = 120000; // 2 минуты на один ресурс, чтобы не обрывать медленные загрузки
    let backgroundLoadingMode = false;
    let silentStartupMode = false;
    const activeLoadingRequests = new Set();
    const IMAGE_RETRY_BASE_DELAY_MS = 1500;
    const IMAGE_RETRY_MAX_DELAY_MS = 30000;
    const activeImageRetries = Object.create(null);

    // On phones, keep only the tracks needed for normal play and Antispiralshchik
    // as in-memory Blob URLs. Cache the remaining tracks on disk without keeping
    // every full MP3/GIF decoded or referenced in JavaScript memory.
    const LOW_MEMORY_MODE = (function() {
        try {
            var memory = Number(navigator.deviceMemory) || 0;
            var mobileUA = /Android|iPhone|iPad|iPod|IEMobile|Opera Mini/i.test(navigator.userAgent || "");
            var coarsePointer = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
            var smallScreen = Math.min(Number(screen.width) || 9999, Number(screen.height) || 9999) <= 900;
            return (memory > 0 && memory <= 4) || mobileUA || (coarsePointer && smallScreen);
        } catch (e) { return true; }
    })();

    function keepTrackInMemory(key) {
        return !LOW_MEMORY_MODE ||
            key === "main" || key === "menu" ||
            key === "menuFallenDown" || key === "menuMiceOnVenus" ||
            key === "menuSweden" || key === "menuAriaMath" || key === "menuCeleste" ||
            key === "antispiral" || key === "susmanz" || key === "superLivingStone" ||
            key === "gurrenForm1" || key === "gurrenForm2" ||
            key === "gurrenForm3" || key === "gurrenForm4" ||
            key.indexOf("auto_meme_sound_") === 0;
    }

    window.__loadedMusic = {};
    window.__loadedImages = {};
    window.__imageLoadFailed = {};
    window.__visualImageFallbacks = {};
    // Возвращает закешированное изображение или загружает путь напрямую как запасной вариант.
    // GIF остаётся настоящим Image-элементом, поэтому его кадры продолжают анимироваться на canvas.
    window.getPreloadedImage = function(key, path) {
        var entry = window.__loadedImages && window.__loadedImages[key];
        if (entry && entry.image && entry.image.complete && entry.image.naturalWidth > 0) return entry.image;
        if (entry && entry.cachedOnly && entry.path) {
            if (!entry.decodeStarted) {
                entry.decodeStarted = true;
                getFromCache(entry.path).then(function(blob) {
                    if (!blob || !blob.size) {
                        entry.cachedOnly = false;
                        entry.decodeStarted = false;
                        return;
                    }
                    var objectUrl = URL.createObjectURL(blob);
                    var cachedImage = new Image();
                    entry.image = cachedImage;
                    entry.url = objectUrl;
                    cachedImage.onload = function() {
                        entry.cachedOnly = false;
                        entry.blob = blob;
                        addLog("✅ " + key + " декодировано из стартового кэша.", "ok");
                    };
                    cachedImage.onerror = function() {
                        try { URL.revokeObjectURL(objectUrl); } catch(e) {}
                        entry.image = null;
                        entry.url = null;
                        entry.cachedOnly = false;
                        entry.decodeStarted = false;
                        addLog("❌ " + key + " — GIF не удалось декодировать из кэша.", "err");
                    };
                    cachedImage.src = objectUrl;
                }).catch(function() {
                    entry.cachedOnly = false;
                    entry.decodeStarted = false;
                });
            }
            return entry.image && entry.image.complete && entry.image.naturalWidth > 0 ? entry.image : null;
        }
        if (!path) return entry && entry.image ? entry.image : null;
        var fallback = window.__visualImageFallbacks[key];
        if (!fallback) {
            fallback = new Image();
            window.__visualImageFallbacks[key] = fallback;
            fallback.src = path;
        }
        return fallback;
    };
    window.__musicLoaded = false;
    window.__musicLoadFailed = {};
    window.__musicCacheFailed = {};
    window.__musicLoadProgress = { loaded: 0, total: 0, failed: 0 };

    window.getLoadedMusic = function(key) {
        var directEntry = window.__loadedMusic[key];
        if (directEntry) return directEntry;
        var descriptor = AUDIO_FILE_BY_KEY[key];
        if (!descriptor && MUSIC_FILES[key]) descriptor = AUDIO_FILE_BY_PATH[MUSIC_FILES[key]];
        return descriptor ? (window.__loadedMusic[descriptor.primaryKey] || null) : null;
    };
    // Returns either a preloaded Blob URL or a revisioned URL served from Cache Storage
    // by the service worker. This keeps low-memory phones from retaining every MP3 in RAM.
    window.MBGetAudioPlaybackSource = function(path) {
        return resolveAudioPlaybackSource(path);
    };
    window.onMusicLoaded = function(cb) {
        if (window.__musicLoaded) { cb(); return; }
        window.__musicLoadedCallbacks = window.__musicLoadedCallbacks || [];
        window.__musicLoadedCallbacks.push(cb);
    };

    // ============================================================
    // ★ CSS ★
    // ============================================================
    const css = document.createElement('style');
    css.textContent = `
        #loadingScreen {
            position: fixed;
            top: 0; left: 0;
            width: 100vw; height: 100vh;
            background: linear-gradient(-45deg, #0a0a14, #150a25, #0a1525, #1a0a20);
            background-size: 400% 400%;
            animation: lsBgShift 15s ease infinite;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            z-index: 999999;
            font-family: 'Nunito', sans-serif;
            transition: opacity 0.5s ease;
            padding: 20px;
            box-sizing: border-box;
        }
        #loadingScreen.hidden {
            opacity: 0;
            pointer-events: none;
        }
        @keyframes lsBgShift {
            0%, 100% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
        }
        #loadingLogo {
            font-size: 40px;
            font-weight: 900;
            background: linear-gradient(90deg, #fff 0%, #f5af19 50%, #fff 100%);
            background-size: 200% auto;
            -webkit-background-clip: text;
            background-clip: text;
            -webkit-text-fill-color: transparent;
            animation: lsTitleShine 3s linear infinite;
            margin-bottom: 6px;
            letter-spacing: 2px;
            text-align: center;
        }
        @keyframes lsTitleShine {
            to { background-position: 200% center; }
        }
        #loadingSubtitle {
            font-size: 12px;
            color: #888;
            letter-spacing: 4px;
            text-transform: uppercase;
            font-weight: 800;
            margin-bottom: 30px;
        }
        #loadingRingWrap {
            position: relative;
            width: 100px;
            height: 100px;
            margin-bottom: 20px;
        }
        #loadingRing {
            width: 100%;
            height: 100%;
            border-radius: 50%;
            border: 4px solid rgba(245, 175, 25, 0.15);
            border-top-color: #f5af19;
            border-right-color: #e056fd;
            animation: lsRingSpin 1.2s linear infinite;
        }
        @keyframes lsRingSpin { to { transform: rotate(360deg); } }
        #loadingRingCenter {
            position: absolute;
            top: 50%; left: 50%;
            transform: translate(-50%, -50%);
            font-size: 26px;
        }
        #loadingBarWrap {
            width: 320px;
            max-width: 90vw;
            height: 14px;
            background: rgba(0, 0, 0, 0.5);
            border-radius: 10px;
            border: 2px solid rgba(255, 255, 255, 0.08);
            overflow: hidden;
            margin-bottom: 12px;
            position: relative;
        }
        #loadingBar {
            height: 100%;
            width: 0%;
            background: linear-gradient(90deg, #f5af19, #f12711);
            border-radius: 10px;
            transition: width 0.3s ease;
            box-shadow: 0 0 15px rgba(245, 175, 25, 0.6);
        }
        #loadingPercent {
            font-size: 20px;
            color: #f5af19;
            font-weight: 900;
            margin-bottom: 8px;
            text-shadow: 0 0 12px rgba(245,175,25,0.6);
        }
        #loadingStatus {
            font-size: 12px;
            color: #aaa;
            font-weight: 700;
            min-height: 18px;
            text-align: center;
            margin-bottom: 20px;
            padding: 0 20px;
            max-width: 90vw;
            word-break: break-word;
        }
        #loadingLog {
            font-size: 10px;
            color: #666;
            font-family: monospace;
            max-width: 90vw;
            max-height: 100px;
            overflow-y: auto;
            text-align: center;
            margin-bottom: 15px;
            padding: 8px;
            background: rgba(0,0,0,0.3);
            border-radius: 8px;
            min-width: 320px;
            display: none;
        }
        #loadingLog.show { display: block; }
        #loadingLog .ok { color: #2ecc71; }
        #loadingLog .err { color: #e74c3c; }
        
        #continueBtn {
            padding: 14px 42px;
            font-family: 'Nunito', sans-serif;
            font-size: 16px;
            font-weight: 900;
            letter-spacing: 1.5px;
            color: #1a1a2e;
            background: linear-gradient(135deg, #f5af19, #f12711);
            border: 3px solid #fff;
            border-radius: 40px;
            cursor: pointer;
            box-shadow: 0 6px 25px rgba(245, 175, 25, 0.6);
            transition: all 0.2s;
            animation: continuePulse 2s ease-in-out infinite;
        }
        #continueBtn:hover { transform: translateY(-2px) scale(1.03); }
        #continueBtn:active { transform: scale(0.98); }
        @keyframes continuePulse {
            0%, 100% { box-shadow: 0 6px 25px rgba(245, 175, 25, 0.6); }
            50% { box-shadow: 0 6px 35px rgba(245, 175, 25, 1); }
        }
        
        #skipMusicBtn {
            margin-top: 12px;
            padding: 8px 20px;
            font-family: 'Nunito', sans-serif;
            font-size: 12px;
            font-weight: 700;
            color: #aaa;
            background: rgba(255,255,255,0.08);
            border: 1px solid rgba(255,255,255,0.15);
            border-radius: 20px;
            cursor: pointer;
            transition: all 0.2s;
        }
        #skipMusicBtn:hover {
            color: #fff;
            background: rgba(255,255,255,0.15);
        }
        
        
        
        
        
        
        #continueBtn { margin-top: 8px; display: inline-block; max-width: 94vw; white-space: normal; padding-left: 20px; padding-right: 20px; font-size: clamp(12px, 4vw, 16px); }
        #skipMusicBtn { display: none; }
        
        #loadingHint {
            margin-top: 15px;
            font-size: 11px;
            color: #555;
            font-weight: 600;
            text-align: center;
            max-width: 90vw;
        }
        
    `;
    document.head.appendChild(css);

    // ============================================================
    // ★ СОЗДАНИЕ ЭКРАНА ★
    // ============================================================
    let screenElement = null;
    let logElement = null;

    function createScreen() {
        if (document.getElementById('loadingScreen')) return;

        screenElement = document.createElement('div');
        screenElement.id = 'loadingScreen';
        screenElement.innerHTML = `
            <div id="loadingLogo">MULTIVERSE BATTLE</div>
            <div id="loadingSubtitle">BETA</div>
            <div id="loadingRingWrap">
                <div id="loadingRing"></div>
                <div id="loadingRingCenter">🎵</div>
            </div>
            <div id="loadingBarWrap">
                <div id="loadingBar"></div>
            </div>
            <div id="loadingPercent">0%</div>
            <div id="loadingStatus">Автоматически загружаю музыку и изображения...</div>
            <div id="loadingLog"></div>
            <button id="continueBtn" style="display:inline-block;">▶ ИГРАТЬ, ЗАГРУЗКА В ФОНЕ</button>
            <div id="loadingHint">🎵 Музыка и звуки игры настраиваются отдельно в параметрах.</div>
        `;

        if (document.body) document.body.insertBefore(screenElement, document.body.firstChild);
        else document.documentElement.appendChild(screenElement);

        logElement = document.getElementById('loadingLog');

        function dismissLoadingScreen(reason) {
            console.log("[LOADING] " + reason);
            window.__musicSkipped = true;
            hideScreen();
        }

        document.getElementById('continueBtn').addEventListener('click', function() {
            if (!loadingStarted) startLoading(true, true);
            else {
                enterBackgroundLoadingMode();
                hideScreen();
            }
            try {
                if (typeof window.MBUnlockGameAudio === "function") window.MBUnlockGameAudio();
                if (typeof window.startMainMusic === "function") window.startMainMusic();
            } catch (e) {}
        });

    }

    function addLog(msg, type) {
        if (!logElement) return;
        logElement.classList.add('show');
        let line = document.createElement('div');
        line.className = type || '';
        line.textContent = msg;
        logElement.appendChild(line);
        logElement.scrollTop = logElement.scrollHeight;
        console.log("[LOADING] " + msg);
    }

    function setProgress(loaded, total) {
        let percent = total > 0 ? Math.round((loaded / total) * 100) : 0;
        let bar = document.getElementById('loadingBar');
        let pct = document.getElementById('loadingPercent');
        if (bar) bar.style.width = percent + '%';
        if (pct) pct.textContent = percent + '%';
    }

    function setStatus(text) {
        let el = document.getElementById('loadingStatus');
        if (el) el.textContent = text;
    }

    function enterBackgroundLoadingMode() {
        if (backgroundLoadingMode) return;
        backgroundLoadingMode = true;
        window.__musicSkipped = true;
        window.__musicBackgroundLoading = true;

        // Stop the image burst immediately. The queue resumes one resource at a time later.
        activeLoadingRequests.forEach(function(request) {
            if (request.type !== "image" || !request.xhr || request.xhr.readyState === 4) return;
            request.backgroundAbort = true;
            try { request.xhr.abort(); } catch (e) {}
        });

        setStatus("Игра запускается. Музыка продолжит загружаться в фоне, изображения будут докачиваться постепенно.");
        addLog("Включён щадящий фоновый режим: активная загрузка изображений остановлена.", "ok");
    }

    function waitForBackgroundIdle() {
        return new Promise(function(resolve) {
            if (typeof window.requestIdleCallback === "function") {
                window.requestIdleCallback(function() { resolve(); }, { timeout: 3000 });
            } else {
                setTimeout(resolve, 1200);
            }
        });
    }

    // ============================================================
    // ★ ЗАГРУЗКА ЧЕРЕЗ XMLHttpRequest (надёжно, работает на file://) ★
    // ============================================================
    function loadViaXHR(path, onProgress, resourceType) {
        return new Promise(function(resolve, reject) {
            let xhr = new XMLHttpRequest();
            let request = { xhr: xhr, type: resourceType || "other", backgroundAbort: false };
            activeLoadingRequests.add(request);
            function releaseRequest() { activeLoadingRequests.delete(request); }

            xhr.open('GET', encodeAssetRequestPath(path), true);
            xhr.responseType = 'blob';
            xhr.timeout = FETCH_TIMEOUT;

            xhr.onload = function() {
                releaseRequest();
                if (xhr.status === 200 || xhr.status === 0) {
                    let blob = xhr.response;
                    if (blob && blob.size > 0) resolve(blob);
                    else reject(new Error("Пустой файл"));
                } else reject(new Error("HTTP " + xhr.status));
            };
            xhr.onerror = function() {
                releaseRequest();
                reject(new Error("Ошибка сети (возможно CORS/file://)"));
            };
            xhr.ontimeout = function() {
                releaseRequest();
                reject(new Error("Таймаут " + (FETCH_TIMEOUT/1000) + "с"));
            };
            xhr.onabort = function() {
                releaseRequest();
                let error = new Error(request.backgroundAbort ? "Отложено до фоновой загрузки" : "Загрузка отменена");
                error.backgroundDeferred = request.backgroundAbort;
                reject(error);
            };
            xhr.onprogress = function(e) {
                if (onProgress && e.lengthComputable) onProgress(e.loaded, e.total);
            };
            xhr.send();
        });
    }

    // ============================================================
    // ★ ПРОВЕРКА КЭША (Cache API) ★
    // ============================================================
    const CACHE_NAME = 'mv-music-v1';
    const IMAGE_CACHE_NAME = 'mb-image-assets-v1';

    function getAudioCachePath(file) {
        var revision = file && file.revision
            ? String(file.revision)
            : String(AUDIO_FILE_REVISION_BY_PATH[file.path] || "");
        return revision ? file.path + "?mbrev=" + encodeURIComponent(revision) : file.path;
    }

    function findAudioDescriptorForSource(source) {
        var value = String(source || "");
        if (!value || /^(?:blob:|data:)/i.test(value)) return null;
        var path = value.split("?")[0].replace(/^\.\//, "");
        var descriptor = AUDIO_FILE_BY_PATH[path] || null;
        if (descriptor) return descriptor;

        // Also resolve same-origin absolute URLs used by older sound helpers.
        try {
            var url = new URL(value, document.baseURI);
            var basePath = new URL("./", document.baseURI).pathname;
            if (url.origin === window.location.origin && url.pathname.indexOf(basePath) === 0) {
                var relativePath = decodeURIComponent(url.pathname.slice(basePath.length));
                descriptor = AUDIO_FILE_BY_PATH[relativePath] || null;
            }
        } catch (_error) {}
        return descriptor;
    }

    function resolveAudioPlaybackSource(source) {
        var value = String(source || "");
        if (!value || /^(?:blob:|data:)/i.test(value)) return value;
        var descriptor = findAudioDescriptorForSource(value);
        if (!descriptor) return value;
        var entry = window.__loadedMusic && window.__loadedMusic[descriptor.primaryKey];
        if (entry && entry.url) return entry.url;
        return getAudioCachePath(descriptor);
    }

    async function areAllAudioFilesCached() {
        if (!("caches" in window) || !AUDIO_FILES.length) return false;
        try {
            var cache = await caches.open(CACHE_NAME);
            for (var i = 0; i < AUDIO_FILES.length; i++) {
                var response = await cache.match(encodeAssetRequestPath(getAudioCachePath(AUDIO_FILES[i])));
                // Only entries written successfully by saveToCache count as downloaded.
                if (!response || !response.ok) return false;
            }
            return true;
        } catch (error) {
            return false;
        }
    }


    async function areAllImageFilesCached() {
        var imagePaths = Object.keys(IMAGE_FILES).map(function(key) {
            return IMAGE_FILES[key];
        }).filter(function(path, index, paths) {
            return typeof path === "string" && !!path && paths.indexOf(path) === index;
        });
        if (!imagePaths.length) return true;
        if (!("caches" in window)) return false;

        try {
            var legacyCache = await caches.open(CACHE_NAME);
            var imageCache = await caches.open(IMAGE_CACHE_NAME);
            for (var i = 0; i < imagePaths.length; i++) {
                var path = encodeAssetRequestPath(imagePaths[i]);
                var legacyResponse = await legacyCache.match(path);
                if (legacyResponse && legacyResponse.ok) continue;
                var imageResponse = await imageCache.match(path);
                if (!imageResponse || !imageResponse.ok) return false;
            }
            return true;
        } catch (error) {
            return false;
        }
    }

    function addLateRegisteredImageAssets() {
        var extraPaths = Array.isArray(window.MBSuperIconAssets) ? window.MBSuperIconAssets : [];
        var known = Object.create(null);
        Object.keys(IMAGE_FILES).forEach(function(key) {
            var path = IMAGE_FILES[key];
            if (typeof path === "string" && path) known[path] = true;
        });
        extraPaths.forEach(function(path, index) {
            if (typeof path !== "string" || !path || known[path]) return;
            var key = "superIcon_" + index;
            while (Object.prototype.hasOwnProperty.call(IMAGE_FILES, key)) key += "_";
            IMAGE_FILES[key] = path;
            known[path] = true;
        });
    }

    function encodeAssetRequestPath(path) {
        var value = String(path || "");
        var queryIndex = value.indexOf("?");
        var pathname = queryIndex >= 0 ? value.slice(0, queryIndex) : value;
        var query = queryIndex >= 0 ? value.slice(queryIndex) : "";
        return pathname.split("/").map(function(segment) {
            return encodeURIComponent(segment);
        }).join("/") + query;
    }

    async function getFromCache(path) {
        if (!('caches' in window)) return null;
        path = encodeAssetRequestPath(path);
        var cacheNames = [CACHE_NAME, IMAGE_CACHE_NAME];
        for (var i = 0; i < cacheNames.length; i++) {
            try {
                let cache = await caches.open(cacheNames[i]);
                let response = await cache.match(path);
                if (response && response.ok) {
                    let blob = await response.blob();
                    if (blob && blob.size > 0) return blob;
                }
            } catch(e) {}
        }
        return null;
    }

    async function deleteImageFromCache(path) {
        if (!("caches" in window)) return;
        path = encodeAssetRequestPath(path);
        var cacheNames = [CACHE_NAME, IMAGE_CACHE_NAME];
        for (var i = 0; i < cacheNames.length; i++) {
            try {
                var cache = await caches.open(cacheNames[i]);
                await cache.delete(path);
            } catch (e) {}
        }
    }

    function contentTypeForPath(path) {
        var lower = String(path || "").split("?")[0].toLowerCase();
        if (lower.endsWith(".gif")) return "image/gif";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".ogg") || lower.endsWith(".oga")) return "audio/ogg";
        if (lower.endsWith(".wav")) return "audio/wav";
        if (lower.endsWith(".m4a") || lower.endsWith(".aac")) return "audio/mp4";
        if (lower.endsWith(".flac")) return "audio/flac";
        if (lower.endsWith(".opus")) return "audio/opus";
        if (lower.endsWith(".aiff") || lower.endsWith(".aif")) return "audio/aiff";
        if (lower.endsWith(".wma")) return "audio/x-ms-wma";
        if (lower.endsWith(".webm")) return "audio/webm";
        return "audio/mpeg";
    }

    function localAudioPathFromCacheRequest(request) {
        try {
            var url = new URL(request.url);
            var basePath = new URL("./", document.baseURI).pathname;
            var pathname = url.pathname;
            if (pathname.indexOf(basePath) === 0) pathname = pathname.slice(basePath.length);
            return decodeURIComponent(pathname).replace(/^\/+/, "");
        } catch (_error) {
            return "";
        }
    }

    // Only obsolete audio revisions are removed. Images and every current manifest
    // revision remain untouched when Cache Storage approaches the browser quota.
    async function pruneObsoleteAudioCacheEntries() {
        var cache = await caches.open(CACHE_NAME);
        var requests = await cache.keys();
        var removed = 0;
        for (var i = 0; i < requests.length; i++) {
            var request = requests[i];
            var path = localAudioPathFromCacheRequest(request);
            if (!path || !AUDIO_FILE_EXTENSIONS.test(path)) continue;

            var descriptor = AUDIO_FILE_BY_PATH[path];
            if (!descriptor) {
                if (await cache.delete(request)) removed++;
                continue;
            }

            var activeRevision = String(descriptor.revision || AUDIO_FILE_REVISION_BY_PATH[path] || "");
            var cachedRevision = "";
            try { cachedRevision = new URL(request.url).searchParams.get("mbrev") || ""; }
            catch (_error) {}

            var isCurrent = activeRevision
                ? cachedRevision === activeRevision
                : !cachedRevision;
            if (!isCurrent && await cache.delete(request)) removed++;
        }
        if (removed) addLog("🧹 Удалено старых версий аудиофайлов из кэша: " + removed, "ok");
        return removed;
    }

    async function saveAudioToCache(path, blob) {
        if (!("caches" in window)) {
            var unavailable = new Error("Cache Storage недоступен в этом браузере.");
            unavailable.cacheWriteFailure = true;
            throw unavailable;
        }
        if (!blob || !Number(blob.size)) {
            var empty = new Error("Нельзя сохранить пустой аудиофайл.");
            empty.cacheWriteFailure = true;
            throw empty;
        }

        var cacheKey = encodeAssetRequestPath(path);
        var type = contentTypeForPath(path);

        async function putAndVerify() {
            var cache = await caches.open(CACHE_NAME);
            await cache.put(cacheKey, new Response(blob.slice(0, blob.size, type), {
                status: 200,
                headers: { "Content-Type": type }
            }));

            var storedResponse = await cache.match(cacheKey);
            if (!storedResponse || !storedResponse.ok) {
                throw new Error("Cache Storage не вернул сохранённый аудиофайл.");
            }
            var storedBlob = await storedResponse.blob();
            if (!storedBlob || storedBlob.size !== blob.size) {
                throw new Error("Размер аудиофайла в кэше не совпадает с исходным.");
            }
            return true;
        }

        try {
            return await putAndVerify();
        } catch (firstError) {
            try {
                await pruneObsoleteAudioCacheEntries();
                return await putAndVerify();
            } catch (retryError) {
                var failure = new Error(
                    "Не удалось записать аудио в Cache Storage: " +
                    String(retryError && retryError.message ? retryError.message : firstError.message || firstError)
                );
                failure.cacheWriteFailure = true;
                failure.cause = retryError || firstError;
                throw failure;
            }
        }
    }


    // Image caching stays best-effort. Lack of Cache Storage must not make
    // decoded images fail to load on file:// or older browsers.
    async function saveToCache(path, blob) {
        if (!("caches" in window)) return;
        path = encodeAssetRequestPath(path);
        try {
            var cache = await caches.open(CACHE_NAME);
            await cache.put(path, new Response(blob, {
                headers: { "Content-Type": contentTypeForPath(path) }
            }));
        } catch (error) {
            console.info("[LOADING] Не удалось сохранить изображение в кэш:", error && error.message ? error.message : error);
        }
    }
    // ============================================================
    // ★ ЗАГРУЗКА ОДНОГО ТРЕКА ★
    // ============================================================
    async function loadOneTrack(key, path) {
        var descriptor = AUDIO_FILE_BY_KEY[key] || AUDIO_FILE_BY_PATH[path] || null;
        var revision = descriptor && descriptor.revision
            ? String(descriptor.revision)
            : String(AUDIO_FILE_REVISION_BY_PATH[path] || "");
        var cachePath = getAudioCachePath(descriptor || { path: path, revision: revision });
        var cachedBlob = await getFromCache(cachePath);
        if (cachedBlob) {
            var keepCachedInMemory = keepTrackInMemory(key);
            var cachedEntry = {
                path: path,
                revision: revision,
                cachePath: cachePath,
                size: cachedBlob.size,
                fromCache: true,
                cacheSaved: true,
                cachedOnly: !keepCachedInMemory
            };
            if (keepCachedInMemory) {
                cachedEntry.blob = cachedBlob;
                cachedEntry.url = URL.createObjectURL(cachedBlob);
            }
            window.__loadedMusic[key] = cachedEntry;
            delete window.__musicLoadFailed[key];
            delete window.__musicCacheFailed[key];
            addLog("✅ " + key + " (из кэша SHA " + (revision ? revision.slice(0,7) : "legacy") + ", " + Math.round(cachedBlob.size/1024) + " КБ" +
                (keepCachedInMemory ? "" : ", без хранения в памяти") + ")", "ok");
            return { key: key, success: true, fromCache: true };
        }

        var blob = null;
        var lastError = null;
        var maxAttempts = 3;
        for (var attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                blob = await loadViaXHR(cachePath, null, "music");
                if (!blob || !blob.size) throw new Error("Получен пустой аудиофайл.");
                break;
            } catch (networkError) {
                lastError = networkError;
                if (attempt < maxAttempts) {
                    addLog("↻ " + key + ": загрузка, попытка " + attempt + " не удалась. Повторяю...", "");
                    await new Promise(function(resolve) {
                        setTimeout(resolve, attempt * 900);
                    });
                }
            }
        }

        if (!blob) {
            window.__musicLoadFailed[key] = lastError ? lastError.message : "Неизвестная ошибка";
            addLog("❌ " + key + " — не удалось скачать после " + maxAttempts +
                " попыток: " + window.__musicLoadFailed[key], "err");
            return { key: key, success: false, error: window.__musicLoadFailed[key] };
        }

        try {
            await saveAudioToCache(cachePath, blob);
            var keepInMemory = keepTrackInMemory(key);
            var loadedEntry = {
                path: path,
                revision: revision,
                cachePath: cachePath,
                size: blob.size,
                fromCache: false,
                cacheSaved: true,
                cachedOnly: !keepInMemory
            };
            if (keepInMemory) {
                loadedEntry.blob = blob;
                loadedEntry.url = URL.createObjectURL(blob);
            }
            window.__loadedMusic[key] = loadedEntry;
            delete window.__musicLoadFailed[key];
            delete window.__musicCacheFailed[key];
            addLog("✅ " + key + " (" + Math.round(blob.size/1024) + " КБ" +
                (keepInMemory ? "" : ", сохранено в постоянный кэш") + ")", "ok");
            return { key: key, success: true, fromCache: false };
        } catch (cacheError) {
            // Keep downloaded bytes playable for this session, but do not claim they're offline-ready.
            var fallbackUrl = URL.createObjectURL(blob);
            window.__loadedMusic[key] = {
                path: path,
                revision: revision,
                cachePath: cachePath,
                size: blob.size,
                fromCache: false,
                cacheSaved: false,
                cachedOnly: false,
                blob: blob,
                url: fallbackUrl,
                cacheError: cacheError.message
            };
            window.__musicCacheFailed[key] = cacheError.message;
            window.__musicLoadFailed[key] = "Скачано, но не сохранено в кэш: " + cacheError.message;
            addLog("⚠️ " + key + " скачано (" + Math.round(blob.size/1024) +
                " КБ), но запись в кэш не удалась: " + cacheError.message, "err");
            return { key: key, success: false, cacheFailed: true, error: cacheError.message };
        }
    }

    // ★ ЗАГРУЗКА ИЗОБРАЖЕНИЯ И ЕГО СОХРАНЕНИЕ В КЭШ ★
    // ============================================================
    async function loadOneImage(key, path, critical, isRetry) {
        let blob = await getFromCache(path);
        let fromCache = !!blob;

        if (!blob) {
            try {
                var requestPath = path;
                if (isRetry) {
                    requestPath += (requestPath.indexOf("?") === -1 ? "?" : "&") + "mbretry=" + Date.now();
                }
                blob = await loadViaXHR(requestPath, function(loaded, total) {
                    if (total > 0) setStatus("Скачивание изображения " + key + ": " + Math.round(loaded / total * 100) + "%");
                }, critical ? "critical-image" : "image");
            } catch (e) {
                if (backgroundLoadingMode && e && e.backgroundDeferred) {
                    return { key: key, success: false, skipped: true };
                }
                window.__imageLoadFailed[key] = e.message;
                if (!isRetry) addLog("❌ " + key + " — " + e.message + ". Буду автоматически повторять загрузку.", "err");
                return { key: key, success: false, error: e.message };
            }
        }

        let objectUrl = null;
        try {
            // Cache raw bytes without decoding images once the game is running.
            if (LOW_MEMORY_MODE || backgroundLoadingMode) {
                if (!fromCache) await saveToCache(path, blob);
                window.__loadedImages[key] = {
                    path: path,
                    size: blob.size,
                    fromCache: fromCache,
                    cachedOnly: true,
                    image: null,
                    url: null
                };
                delete window.__imageLoadFailed[key];
                addLog("✅ " + key + " (" + Math.round(blob.size / 1024) + " КБ, кэш без декодирования)", "ok");
                return { key: key, success: true, fromCache: fromCache };
            }

            objectUrl = URL.createObjectURL(blob);
            let image = new Image();
            await new Promise(function(resolve, reject) {
                image.onload = function() { resolve(); };
                image.onerror = function() { reject(new Error("Не удалось декодировать изображение")); };
                image.src = objectUrl;
            });

            window.__loadedImages[key] = {
                blob: blob,
                url: objectUrl,
                path: path,
                size: blob.size,
                fromCache: fromCache,
                image: image
            };
            if (!fromCache) await saveToCache(path, blob);
            delete window.__imageLoadFailed[key];
            addLog("✅ " + key + " (" + Math.round(blob.size / 1024) + " КБ" + (fromCache ? ", из кэша" : "") + ")", "ok");
            return { key: key, success: true, fromCache: fromCache };
        } catch (e) {
            if (objectUrl) {
                try { URL.revokeObjectURL(objectUrl); } catch (_revokeError) {}
            }
            if (fromCache) await deleteImageFromCache(path);
            window.__imageLoadFailed[key] = e.message;
            if (!isRetry) addLog("❌ " + key + " — " + e.message + ". Повреждённый кэш очищен, буду повторять загрузку.", "err");
            return { key: key, success: false, error: e.message };
        }
    }

    function isImageLoaded(key) {
        var entry = window.__loadedImages && window.__loadedImages[key];
        if (!entry) return false;
        if (entry.cachedOnly) return Number(entry.size) > 0;
        return !!(entry.image && entry.image.complete && entry.image.naturalWidth > 0);
    }

    function scheduleImageRetry(key, path, critical, onRecovered) {
        var existingJob = activeImageRetries[key];
        if (existingJob) {
            if (typeof onRecovered === "function") existingJob.callbacks.push(onRecovered);
            return existingJob;
        }

        var job = { attempt: 0, active: true, callbacks: [] };
        if (typeof onRecovered === "function") job.callbacks.push(onRecovered);
        activeImageRetries[key] = job;

        (async function() {
            while (job.active && !isImageLoaded(key)) {
                var delay = Math.min(
                    IMAGE_RETRY_MAX_DELAY_MS,
                    IMAGE_RETRY_BASE_DELAY_MS * Math.pow(2, Math.min(job.attempt, 5))
                );
                await new Promise(function(resolve) { setTimeout(resolve, delay); });
                if (!job.active || isImageLoaded(key)) break;

                if (backgroundLoadingMode) await waitForBackgroundIdle();
                job.attempt++;

                if (job.attempt === 1 || job.attempt % 5 === 0) {
                    addLog("↻ " + key + ": повторная попытка загрузки №" + job.attempt + ".", "");
                }

                var result;
                try {
                    result = await loadOneImage(key, path, critical, true);
                } catch (error) {
                    result = { key: key, success: false, error: error && error.message ? error.message : String(error) };
                    window.__imageLoadFailed[key] = result.error;
                }

                if (result && result.success) {
                    job.active = false;
                    delete activeImageRetries[key];
                    job.callbacks.forEach(function(callback) {
                        try { callback(result, job.attempt); } catch (callbackError) {
                            console.warn("[LOADING] Image retry callback failed:", callbackError);
                        }
                    });
                    return;
                }
            }

            if (activeImageRetries[key] === job) delete activeImageRetries[key];
        })().catch(function(error) {
            console.warn("[LOADING] Image retry loop failed:", key, error);
            if (activeImageRetries[key] === job) delete activeImageRetries[key];
        });

        return job;
    }

    // ============================================================
    // ★ ГЛАВНАЯ ФУНКЦИЯ ★
    // ============================================================
    async function runLoadAllMusic(includeMusic) {
        await discoverAudioFiles();

        const priorityMusicFiles = PRIORITY_GURREN_SOUND_KEYS
            .map(function(key) { return AUDIO_FILE_BY_KEY[key]; })
            .filter(function(file, index, list) { return !!file && list.indexOf(file) === index; });
        const priorityDeathSoundFiles = DEATH_SOUND_PATHS
            .map(function(path) { return AUDIO_FILE_BY_PATH[path]; })
            .filter(function(file, index, list) {
                return !!file && list.indexOf(file) === index && priorityMusicFiles.indexOf(file) === -1;
            });
        const criticalAudioFiles = priorityMusicFiles.concat(priorityDeathSoundFiles);
        const priorityFileSet = new Set(criticalAudioFiles);
        const regularMusicFiles = includeMusic
            ? AUDIO_FILES.filter(function(file) { return !priorityFileSet.has(file); })
            : [];
        // Критические звуки Гуррена и звуки поражения готовы до обычной музыки.
        const musicFiles = criticalAudioFiles.concat(regularMusicFiles);
        const musicKeys = musicFiles.map(function(file) { return file.primaryKey; });
        const PRIORITY_STARTUP_IMAGE_KEYS = ["gurrenDrillModel"];
        let imageKeys = Object.keys(IMAGE_FILES).filter(function(key) { return !!IMAGE_FILES[key]; });
        imageKeys.sort(function(a,b) {
            var ai=PRIORITY_STARTUP_IMAGE_KEYS.indexOf(a);
            var bi=PRIORITY_STARTUP_IMAGE_KEYS.indexOf(b);
            return (ai<0?999:ai)-(bi<0?999:bi);
        });
        let total = musicKeys.length + imageKeys.length;
        window.__musicLoadProgress.total = musicKeys.length;
        if (!includeMusic) addLog("Обычная музыка пропущена — обязательные звуки Гуррена всё равно загружаются.", "ok");

        let success = 0;
        let failed = 0;
        let fromCache = 0;
        let musicFailed = 0;
        let musicCompleted = 0;
        let imagesCompleted = 0;
        let musicCursor = 0;
        let imageCursor = 0;

        addLog("Сначала загружаю 4 звука трансформаций Гуррена, затем остальные ресурсы.");

        function updateOverallProgress() {
            setProgress(musicCompleted + imagesCompleted, total);
            window.__musicLoadProgress.loaded = musicCompleted;
            window.__musicLoadProgress.failed = musicFailed;
            setStatus("Музыка и звуки: " + musicCompleted + "/" + musicKeys.length +
                " · изображения: " + imagesCompleted + "/" + imageKeys.length);
        }

        function recordMusicResult(result) {
            if (result.success) {
                success++;
                if (result.fromCache) fromCache++;
            } else {
                failed++;
                musicFailed++;
            }
            musicCompleted++;
            updateOverallProgress();
        }

        async function musicWorker(workerIndex) {
            while (true) {
                // After entering the game, keep one worker and give the main thread idle gaps.
                if (backgroundLoadingMode && workerIndex > 0) return;
                let index = musicCursor++;
                if (index >= regularMusicFiles.length) return;
                let file = regularMusicFiles[index];
                let result = await loadOneTrack(file.primaryKey, file.path);
                recordMusicResult(result);
                if (backgroundLoadingMode && workerIndex === 0) await waitForBackgroundIdle();
            }
        }

        async function imageWorker(backgroundPass) {
            while (imageCursor < imageKeys.length) {
                if ((backgroundLoadingMode || silentStartupMode) && !backgroundPass && imageKeys[imageCursor] !== "gurrenDrillModel") return;
                let index = imageCursor++;
                let key = imageKeys[index];
                let imagePath = IMAGE_FILES[key];
                let result = await loadOneImage(key, imagePath, key === "gurrenDrillModel");
                if (result.skipped) {
                    imageCursor = Math.max(0, imageCursor - 1);
                    return;
                }
                if (result.success) {
                    success++;
                    if (result.fromCache) fromCache++;
                } else {
                    failed++;
                    scheduleImageRetry(key, imagePath, key === "gurrenDrillModel", function(retryResult, attempt) {
                        failed = Math.max(0, failed - 1);
                        success++;
                        if (retryResult.fromCache) fromCache++;
                        updateOverallProgress();
                        addLog("✅ " + key + " успешно загружено после " + attempt + " повторных попыток.", "ok");

                        if (loadingFinished) {
                            setStatus(failed === 0
                                ? "✅ Все ресурсы успешно загружены."
                                : "✅ " + key + " загружено. Осталось ошибок: " + failed);
                            if (success > 0 && !window.__musicSkipped) {
                                setTimeout(function() {
                                    if (document.getElementById("loadingScreen") && !window.__musicSkipped) hideScreen();
                                }, 2000);
                            }
                        }
                    });
                }
                imagesCompleted++;
                updateOverallProgress();
                if (backgroundPass) await waitForBackgroundIdle();
            }
        }

        // Критические звуки скачиваются до обычной музыки и изображений.
        // Этот этап не прерывается при переходе игрока в фоновый режим.
        for (let i = 0; i < criticalAudioFiles.length; i++) {
            const file = criticalAudioFiles[i];
            const result = await loadOneTrack(file.primaryKey, file.path);
            recordMusicResult(result);
        }

        // После критических звуков обычные треки и изображения загружаются параллельно.
        let concurrency = LOW_MEMORY_MODE ? 3 : 4;
        let musicWorkers = [];
        for (let i = 0; i < Math.min(concurrency, regularMusicFiles.length); i++) {
            musicWorkers.push(musicWorker(i));
        }

        let imageTask = imageWorker(false);

        // Release music callbacks immediately when the music queue finishes.
        await Promise.all(musicWorkers);
        window.__musicLoaded = true;
        if (window.__musicLoadedCallbacks) {
            for (let cb of window.__musicLoadedCallbacks) {
                try { cb(); } catch(e) {}
            }
            window.__musicLoadedCallbacks = [];
        }

        // Finish the remaining images after music. Background mode spaces them out.
        await imageTask;
        if (backgroundLoadingMode || silentStartupMode) await imageWorker(true);
        loadingFinished = true;
        if (playWhileLoadingTimer) {
            clearTimeout(playWhileLoadingTimer);
            playWhileLoadingTimer = null;
        }

        if (backgroundLoadingMode && failed === 0) {
            setStatus("✅ Фоновая загрузка завершена. Игра уже работала, изображения загружались постепенно.");
        } else if (failed === 0) {
            setStatus("✅ Музыка и изображения загружены!" +
                (fromCache > 0 ? " (из кэша: " + fromCache + ")" : ""));
        } else if (success > 0) {
            setStatus("⚠️ Загружено " + success + "/" + total + " ресурсов, ошибок: " + failed);
        } else {
            setStatus("❌ Не удалось загрузить ресурсы. Можно войти в игру и попробовать позже.");
        }

        if (success === 0) {
            let button = document.getElementById('continueBtn');
            if (button) {
                button.textContent = "▶ ИГРАТЬ, НЕ ЖДАТЬ ЗАГРУЗКУ";
                button.style.display = "inline-block";
            }
        }

        if ((failed === 0 || success > 0) && success > 0) {
            setTimeout(function() {
                if (!window.__musicSkipped && document.getElementById('loadingScreen')) {
                    addLog("Все ресурсы обработаны — скрываю экран через 2 сек...");
                    setTimeout(hideScreen, 2000);
                }
            }, 500);
        }
    }


    // Share the initial loader task so a manual download never starts a duplicate queue.
    let activeLoadAllMusicPromise = null;
    function loadAllMusic(includeMusic) {
        if (activeLoadAllMusicPromise) return activeLoadAllMusicPromise;
        activeLoadAllMusicPromise = Promise.resolve()
            .then(function() { return runLoadAllMusic(includeMusic); })
            .finally(function() { activeLoadAllMusicPromise = null; });
        return activeLoadAllMusicPromise;
    }

    let forcedDownloadPromise = null;
    async function downloadMissingAssets(onProgress) {
        if (forcedDownloadPromise) return forcedDownloadPromise;

        forcedDownloadPromise = (async function() {
            if (!("caches" in window)) {
                throw new Error("Cache Storage недоступен. Браузер не сможет сохранить файлы для офлайн-режима.");
            }

            function notify(message, completed, total, kind) {
                var progress = {
                    message: message,
                    completed: completed,
                    total: total,
                    percent: total > 0 ? Math.floor(completed / total * 100) : 0,
                    kind: kind || "check"
                };
                setStatus(message);
                if (typeof onProgress === "function") {
                    try { onProgress(progress); } catch (_callbackError) {}
                }
            }

            // Let the regular startup/background queue finish before checking the
            // exact cache keys. This avoids two requests racing for the same file.
            if (activeLoadAllMusicPromise) {
                notify("⏳ Дожидаюсь завершения текущей загрузки...", 0, 0, "wait");
                try {
                    await activeLoadAllMusicPromise;
                } catch (loadingError) {
                    addLog("⚠️ Обычная загрузка завершилась с ошибкой. Запускаю отдельную проверку недостающих файлов: " +
                        (loadingError && loadingError.message ? loadingError.message : loadingError), "err");
                }
            }

            notify("🔄 Обновляю список аудио и SHA файлов...", 0, 0, "check");
            await refreshAudioManifestForForcedDownload();
            addLateRegisteredImageAssets();

            var audioQueue = [];
            for (var a = 0; a < AUDIO_FILES.length; a++) {
                var audioFile = AUDIO_FILES[a];
                var audioCachePath = getAudioCachePath(audioFile);
                var audioBlob = await getFromCache(audioCachePath);
                if (!audioBlob || !audioBlob.size) audioQueue.push(audioFile);
            }

            var imageQueue = [];
            var seenImagePaths = Object.create(null);
            var imageKeys = Object.keys(IMAGE_FILES);
            for (var i = 0; i < imageKeys.length; i++) {
                var imageKey = imageKeys[i];
                var imagePath = IMAGE_FILES[imageKey];
                if (typeof imagePath !== "string" || !imagePath || seenImagePaths[imagePath]) continue;
                seenImagePaths[imagePath] = true;
                var imageBlob = await getFromCache(imagePath);
                if (!imageBlob || !imageBlob.size) {
                    imageQueue.push({ key: imageKey, path: imagePath });
                }
            }

            var totalMissing = audioQueue.length + imageQueue.length;
            var completed = 0;
            var downloadedAudio = 0;
            var downloadedImages = 0;
            var failed = [];

            if (!totalMissing) {
                notify("✅ Все актуальные звуки и изображения уже скачаны.", 0, 0, "done");
                addLog("DOWLOAND: кэш уже полный, повторная загрузка не требуется.", "ok");
                return {
                    total: 0,
                    completed: 0,
                    downloadedAudio: 0,
                    downloadedImages: 0,
                    failed: [],
                    alreadyComplete: true
                };
            }

            window.__musicLoadProgress.total = AUDIO_FILES.length;
            window.__musicLoadProgress.loaded = AUDIO_FILES.length - audioQueue.length;
            window.__musicLoadProgress.failed = 0;
            notify("📥 Не хватает файлов: аудио " + audioQueue.length + ", изображения " + imageQueue.length + ". Начинаю загрузку...", 0, totalMissing, "start");
            addLog("DOWLOAND: найдено отсутствующих файлов: аудио " + audioQueue.length + ", изображения " + imageQueue.length + ".", "ok");

            function advance(kind, key, success, error) {
                completed++;
                if (success) {
                    if (kind === "audio") downloadedAudio++;
                    else downloadedImages++;
                } else {
                    var failureMessage = error || "Не удалось подтвердить запись в кэш.";
                    failed.push({ type: kind, path: key, error: failureMessage });
                    addLog("❌ DOWLOAND: " + key + " — " + failureMessage, "err");
                }
                notify("📥 Загрузка отсутствующих файлов: " + completed + "/" + totalMissing +
                    " · ошибок: " + failed.length, completed, totalMissing, kind);
            }

            // Phones use one downloader at a time to keep memory and network
            // pressure low. Faster devices can process a small parallel batch.
            var audioCursor = 0;
            async function audioWorker() {
                while (audioCursor < audioQueue.length) {
                    var file = audioQueue[audioCursor++];
                    var result;
                    try {
                        result = await loadOneTrack(file.primaryKey, file.path);
                        var verified = result && result.success
                            ? await getFromCache(getAudioCachePath(file))
                            : null;
                        advance("audio", file.path, !!(verified && verified.size), result && result.error);
                    } catch (error) {
                        advance("audio", file.path, false, error && error.message ? error.message : String(error));
                    }
                    if (LOW_MEMORY_MODE) await waitForBackgroundIdle();
                }
            }

            var audioConcurrency = LOW_MEMORY_MODE ? 1 : 3;
            var audioWorkers = [];
            for (var aw = 0; aw < Math.min(audioConcurrency, audioQueue.length); aw++) {
                audioWorkers.push(audioWorker());
            }
            await Promise.all(audioWorkers);

            var imageCursor = 0;
            async function imageWorker() {
                while (imageCursor < imageQueue.length) {
                    var entry = imageQueue[imageCursor++];
                    var result;
                    try {
                        result = await loadOneImage(entry.key, entry.path, false, false);
                        var verified = result && result.success ? await getFromCache(entry.path) : null;
                        advance("image", entry.path, !!(verified && verified.size), result && result.error);
                    } catch (error) {
                        advance("image", entry.path, false, error && error.message ? error.message : String(error));
                    }
                    if (LOW_MEMORY_MODE) await waitForBackgroundIdle();
                }
            }

            var imageConcurrency = LOW_MEMORY_MODE ? 1 : 2;
            var imageWorkers = [];
            for (var iw = 0; iw < Math.min(imageConcurrency, imageQueue.length); iw++) {
                imageWorkers.push(imageWorker());
            }
            await Promise.all(imageWorkers);

            window.__musicLoadProgress.failed = failed.length;
            var summary = "DOWLOAND завершён: аудио " + downloadedAudio + "/" + audioQueue.length +
                ", изображения " + downloadedImages + "/" + imageQueue.length +
                ", ошибок " + failed.length + ".";
            notify((failed.length ? "⚠️ " : "✅ ") + summary, totalMissing, totalMissing, "done");
            addLog(summary, failed.length ? "err" : "ok");

            return {
                total: totalMissing,
                completed: completed,
                downloadedAudio: downloadedAudio,
                downloadedImages: downloadedImages,
                failed: failed,
                alreadyComplete: false
            };
        })().finally(function() {
            forcedDownloadPromise = null;
        });

        return forcedDownloadPromise;
    }

    let loadingStarted = false;
    let loadingFinished = false;
    let playWhileLoadingTimer = null;

    function startLoading(includeMusic, dismissImmediately) {
        if (loadingStarted) return;
        loadingStarted = true;
        loadingFinished = false;
        includeMusic = true;
        window.__disableGameMusic = window.__mbMusicDisabled === true;
        window.__musicSkipped = false;
        window.__musicBackgroundLoading = false;
        silentStartupMode = false;

        let continueButton = document.getElementById('continueBtn');
        if (continueButton) {
            continueButton.style.display = 'inline-block';
            continueButton.textContent = "▶ ИГРАТЬ, ЗАГРУЗКА В ФОНЕ";
        }
        setStatus(includeMusic ? 'Загружаю музыку и изображения...' : 'Загружаю изображения без музыки...');

        if (dismissImmediately) {
            enterBackgroundLoadingMode();
            hideScreen();
        } else {
            playWhileLoadingTimer = setTimeout(function() {
                if (loadingFinished || window.__musicSkipped ||
                    !document.getElementById('loadingScreen')) return;
                let button = document.getElementById('continueBtn');
                if (button) {
                    button.textContent = "▶ ИГРАТЬ, ЗАГРУЗКА В ФОНЕ";
                    button.style.display = "inline-block";
                }
                setStatus("Загрузка продолжается. Уже можно играть, песни докачаются в фоне.");
                addLog("Можно войти в игру: загрузка музыки и изображений продолжится в фоне.", "ok");
            }, 30000);
        }

        setTimeout(function() {
            loadAllMusic(includeMusic).catch(function(err) {
                console.error("[LOADING] Критическая ошибка:", err);
                loadingFinished = true;
                if (playWhileLoadingTimer) {
                    clearTimeout(playWhileLoadingTimer);
                    playWhileLoadingTimer = null;
                }
                addLog("💥 Критическая ошибка: " + err.message, "err");
                setStatus("Загрузка прервалась. Можно войти в игру.");
                let button = document.getElementById('continueBtn');
                if (button) {
                    button.textContent = "▶ ИГРАТЬ";
                    button.style.display = "inline-block";
                }
            });
        }, 0);
    }

    // ★ СКРЫТИЕ ЭКРАНА ★
    // ============================================================
    function hideScreen() {
        let screen = document.getElementById('loadingScreen');
        if (!screen) return;
        screen.classList.add('hidden');
        setTimeout(function() {
            if (screen.parentNode) screen.parentNode.removeChild(screen);
        }, 500);

    }

    // ============================================================
    // ★ ПАТЧ Audio() ★
    // ============================================================
    function patchAudio() {
        const OriginalAudio = window.Audio;
        const mediaPrototype = window.HTMLMediaElement && window.HTMLMediaElement.prototype;
        const volumeDescriptor = mediaPrototype && Object.getOwnPropertyDescriptor(mediaPrototype, "volume");
        const srcDescriptor = mediaPrototype && Object.getOwnPropertyDescriptor(mediaPrototype, "src");
        var savedMusicDisabled = false;
        try {
            var storedArenaSettings = JSON.parse(localStorage.getItem("arenaSettings") || "null");
            savedMusicDisabled = !!(storedArenaSettings && storedArenaSettings.musicDisabled === true);
        } catch (_error) {}
        window.__mbMusicDisabled = window.__mbMusicDisabled === true || savedMusicDisabled;
        window.__disableGameMusic = window.__mbMusicDisabled;
        const audioVolumeState = window.__mbAudioVolumeState = window.__mbAudioVolumeState || {
            music: 0.20, sounds: 1, musicDisabled: window.__mbMusicDisabled === true, instances: new Set()
        };
        audioVolumeState.musicDisabled = window.__mbMusicDisabled === true;
        function resolvePath(source) {
            var value = String(source || "");
            var loaded = window.__loadedMusic || {};
            for (var key in loaded) {
                var entry = loaded[key];
                if (entry && (entry.url === value || entry.path === value)) return entry.path || value;
            }
            return value;
        }
        function classify(source) {
            var path = resolvePath(source).toLowerCase();
            if (/^music\//i.test(path) ||
                path.indexOf("kaido/kaido dragon ost.mp3") !== -1 ||
                path.indexOf("супер-живой-камень-ost") !== -1) return "music";
            var musicPaths = [
                "music/main.mp3", "music/меню.mp3", "music/звезда.mp3",
                "music/помощь звезды.mp3", "music/стендзи хер ай реалзайз.mp3",
                "music/dark_souls_-_ornstein_smough_66400273.mp3",
                "music/анти спираль.mp3", "music/trap.mp3",
                "music/ost пуччи.mp3", "music/майден хевен.mp3",
                "супер-живой-камень-ost.mp4",
                "music/battle.mp3", "music/shop.mp3",
                "music/fallen down (reprise).mp3",
                "music/minecraft volume alpha - 11 - mice on venus.mp3",
                "music/c418 sweden minecraft volume alpha.mp3",
                "music/c418 aria math minecraft volume beta.mp3",
                "music/[official] celeste original soundtrack - 02 - first steps.mp3",
                "music/sneaky-adventure(chosic.com).mp3"
            ];
            return musicPaths.some(function(item) { return path.indexOf(item) !== -1; }) ? "music" : "sounds";
        }
        function decorate(audio, originalSource) {
            if (!audio || audio.__mbAudioVolumePatched) return audio;
            audio.__mbAudioVolumePatched = true;
            var source = originalSource || (audio.getAttribute && audio.getAttribute("src")) || audio.src || "";
            var category = classify(source);
            var baseVolume = volumeDescriptor ? volumeDescriptor.get.call(audio) : Number(audio.volume) || 1;
            function refreshCategory() {
                var currentSource = source || (audio.getAttribute && audio.getAttribute("src")) || audio.currentSrc || audio.src || "";
                category = (audio.__mbForceMusicCategory === true || audio.__mbBackgroundMusic === true)
                    ? "music" : classify(currentSource);
            }
            function applyVolume() {
                refreshCategory();
                var scale = category === "music"
                    ? (audioVolumeState.musicDisabled ? 0 : audioVolumeState.music)
                    : audioVolumeState.sounds;
                var effective = Math.max(0, Math.min(1, baseVolume * scale));
                if (volumeDescriptor) volumeDescriptor.set.call(audio, effective);
                else audio.volume = effective;
            }
            try {
                if (volumeDescriptor) Object.defineProperty(audio, "volume", {
                    configurable: true, enumerable: true,
                    get: function() { return baseVolume; },
                    set: function(value) {
                        var next = Number(value);
                        baseVolume = Number.isFinite(next) ? Math.max(0, Math.min(1, next)) : 1;
                        applyVolume();
                    }
                });
                if (srcDescriptor) Object.defineProperty(audio, "src", {
                    configurable: true, enumerable: true,
                    get: function() { return srcDescriptor.get.call(this); },
                    set: function(value) {
                        source = String(value || "");
                        srcDescriptor.set.call(this, resolveAudioPlaybackSource(value));
                        applyVolume();
                    }
                });
                audio.__mbApplyMasterVolume = applyVolume;
                audio.__mbGetAudioCategory = function() { refreshCategory(); return category; };
                audioVolumeState.instances.add(audio);
                applyVolume();
            } catch (e) { audio.__mbAudioVolumePatched = false; }
            return audio;
        }
        window.MBSetAudioVolumes = function(music, sounds) {
            var musicValue = Number(music), soundValue = Number(sounds);
            audioVolumeState.music = Number.isFinite(musicValue) ? Math.max(0, Math.min(1, musicValue)) : audioVolumeState.music;
            audioVolumeState.sounds = Number.isFinite(soundValue) ? Math.max(0, Math.min(1, soundValue)) : audioVolumeState.sounds;
            audioVolumeState.instances.forEach(function(audio) {
                try { if (audio && audio.__mbApplyMasterVolume) audio.__mbApplyMasterVolume(); }
                catch (e) { audioVolumeState.instances.delete(audio); }
            });
        };
        window.MBSetMusicDisabled = function(disabled) {
            audioVolumeState.musicDisabled = !!disabled;
            window.__mbMusicDisabled = !!disabled;
            window.__disableGameMusic = !!disabled;
            audioVolumeState.instances.forEach(function(audio) {
                if (!audio) return;
                try {
                    var category = audio.__mbGetAudioCategory
                        ? audio.__mbGetAudioCategory()
                        : classify(audio.currentSrc || audio.src || (audio.getAttribute && audio.getAttribute("src")) || "");
                    if (audio.__mbForceMusicCategory === true || audio.__mbBackgroundMusic === true) category = "music";
                    if (category === "music" && disabled) {
                        audio.__mbResumeAfterPageHidden = false;
                        try { audio.pause(); } catch (_pauseError) {}
                        try { audio.currentTime = 0; } catch (_timeError) {}
                    }
                    if (audio.__mbApplyMasterVolume) audio.__mbApplyMasterVolume();
                } catch (_error) {
                    audioVolumeState.instances.delete(audio);
                }
            });
            return audioVolumeState.musicDisabled;
        };
        window.MBMarkAudioAsMusic = function(audio) {
            if (!audio) return audio;
            audio.__mbForceMusicCategory = true;
            audioVolumeState.instances.add(audio);
            if (audio.__mbApplyMasterVolume) audio.__mbApplyMasterVolume();
            if (audioVolumeState.musicDisabled) {
                audio.__mbResumeAfterPageHidden = false;
                try { audio.pause(); } catch (_error) {}
                try { audio.currentTime = 0; } catch (_error) {}
            }
            return audio;
        };

        // Block every HTML media playback attempt when the user has muted music.
        if (mediaPrototype && !mediaPrototype.__mbMusicHardMuteInstalled) {
            var nativeMediaPlay = mediaPrototype.play;
            var nativeMediaPause = mediaPrototype.pause;
            mediaPrototype.play = function() {
                var category = this.__mbForceMusicCategory === true || this.__mbBackgroundMusic === true
                    ? "music"
                    : (this.__mbGetAudioCategory
                        ? this.__mbGetAudioCategory()
                        : classify(this.currentSrc || this.src || (this.getAttribute && this.getAttribute("src")) || ""));
                if (category === "music" &&
                    (audioVolumeState.musicDisabled === true || window.__mbMusicDisabled === true)) {
                    try { nativeMediaPause.call(this); } catch (_error) {}
                    try { this.currentTime = 0; } catch (_timeError) {}
                    return Promise.resolve();
                }
                return nativeMediaPlay.apply(this, arguments);
            };
            mediaPrototype.__mbMusicHardMuteInstalled = true;
        }
        window.Audio = function(src) {
            var resolvedSource = src;
            if (typeof src === "string") {
                resolvedSource = resolveAudioPlaybackSource(src);
                if (resolvedSource === src && window.__loadedMusic) {
                    var srcFile = src.split("/").pop();
                    for (var loadedKey in window.__loadedMusic) {
                        var loadedEntry = window.__loadedMusic[loadedKey];
                        if (loadedEntry && loadedEntry.path && loadedEntry.url &&
                            loadedEntry.path.split("/").pop() === srcFile) {
                            resolvedSource = loadedEntry.url;
                            break;
                        }
                    }
                }
            }
            return decorate(new OriginalAudio(resolvedSource), src || resolvedSource);
        };
        window.Audio.prototype = OriginalAudio.prototype;
        window.Audio.constructor = window.Audio;
        addLog("🔧 Audio() пропатчен: отдельная громкость музыки и звуков", "ok");
    }

    function patchFetch() {
        const originalFetch = window.fetch;
        window.fetch = function(url, options) {
            if (typeof url === 'string' && window.__loadedMusic) {
                for (let key in window.__loadedMusic) {
                    let entry = window.__loadedMusic[key];
                    if (entry && entry.blob && (entry.path === url || entry.path.split('/').pop() === url.split('/').pop())) {
                        return Promise.resolve(new Response(entry.blob, {
                            status: 200,
                            headers: { 'Content-Type': 'audio/mpeg' }
                        }));
                    }
                }
            }
            return originalFetch.apply(this, arguments);
        };
        addLog("🔧 fetch() пропатчен", "ok");
    }

    // ============================================================
    // ★ ИНИЦИАЛИЗАЦИЯ ★
    // ============================================================
    async function init() {
        // Патчи аудио должны быть готовы до запуска игры и до чтения файлов из кэша.
        patchAudio();
        patchFetch();

        var now = Date.now();
        var lastEntryAt = 0;
        try {
            lastEntryAt = Number(localStorage.getItem(LAST_GAME_ENTRY_KEY)) || 0;
        } catch (e) {}

        // Сначала обновляем manifest: новые или изменённые MP3 получают новый SHA-ключ.
        try {
            await discoverAudioFiles();
        } catch (error) {
            console.warn("[LOADING] Не удалось проверить аудиоманифест:", error);
        }

        // Новые арты/модели не должны пропускать экран загрузки, даже если аудио уже в кэше.
        addLateRegisteredImageAssets();
        var audioCacheComplete = await areAllAudioFilesCached();
        var imageCacheComplete = await areAllImageFilesCached();
        var enteredRecently = lastEntryAt > 0 &&
            now >= lastEntryAt &&
            now - lastEntryAt < RELOAD_AFTER_IDLE_MS;

        // Отметка ставится при каждом реальном открытии игры, независимо от ветки загрузки.
        try {
            localStorage.setItem(LAST_GAME_ENTRY_KEY, String(now));
        } catch (e) {}

        // Первый вход, неполный/устаревший аудиокэш или перерыв 6 часов и больше.
        if (enteredRecently && audioCacheComplete && imageCacheComplete) {
            // Весь текущий набор звуков и изображений уже сохранён на устройстве.
            // Игру запускаем без экрана, недостающие ресурсы при этом не блокируют вход.
            loadingStarted = true;
            loadingFinished = false;
            backgroundLoadingMode = false;
            silentStartupMode = true;
            window.__disableGameMusic = window.__mbMusicDisabled === true;
            window.__musicSkipped = false;
            window.__musicBackgroundLoading = true;

            console.log("[LOADING] ✅ Все актуальные аудио и изображения уже в кэше. Экран загрузки пропущен.");
            loadAllMusic(true).catch(function(error) {
                console.error("[LOADING] Ошибка тихой подготовки кэша:", error);
                window.__musicLoaded = false;
            });
            return;
        }

        if (document.body) {
            createScreen();
        } else {
            document.addEventListener("DOMContentLoaded", function() {
                createScreen();
            });
        }

        if (!("caches" in window)) {
            addLog("⚠️ Cache API недоступен (file:// или старый браузер)", "err");
            addLog("Кэш работать не будет; загрузка зависит от выбранного режима", "err");
        } else if (!audioCacheComplete) {
            addLog("📥 Не все аудиофайлы есть в кэше. Запускаю загрузку.", "ok");
        } else if (audioCacheComplete && !imageCacheComplete) {
            addLog("📥 Найдены новые изображения или модели. Загружаю отсутствующие файлы.", "ok");
        } else if (audioCacheComplete && enteredRecently) {
            addLog("✅ Аудиофайлы уже в кэше. Повторно скачивать их не нужно.", "ok");
        } else if (!enteredRecently) {
            addLog("⏱️ С прошлого входа прошло 6 часов или больше. Проверяю ресурсы.", "ok");
        }

        startLoading(true, false);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // Экспорт
    window.loadingScreen = {
        MUSIC_FILES: MUSIC_FILES,
        AUDIO_FILES: AUDIO_FILES,
        IMAGE_FILES: IMAGE_FILES,
        reload: function() {
            window.__loadedMusic = {};
            window.__musicLoaded = false;
            loadAllMusic(true);
        },
        clearCache: async function() {
            if ('caches' in window) {
                try {
                    await caches.delete(CACHE_NAME);
                    addLog("🗑️ Кэш очищен", "ok");
                } catch(e) {}
            }
        },
        downloadMissing: downloadMissingAssets,
        getLoadedList: function() {
            let list = [];
            AUDIO_FILES.forEach(function(file) {
                var e = window.__loadedMusic[file.primaryKey];
                if (e) list.push({
                    key: file.primaryKey,
                    path: e.path,
                    size: e.size,
                    fromCache: e.fromCache,
                    cacheSaved: e.cacheSaved !== false,
                    cacheError: e.cacheError || null
                });
                else list.push({ key: file.primaryKey, path: file.path, missing: true, error: window.__musicLoadFailed[file.primaryKey] });
            });
            return list;
        }
    };

    // ============================================================
// ★★★ ЭКСПОРТ ДЛЯ JOYSTICK.JS ★★★
// ============================================================
window.getLivingStoneActive = function() { return livingStoneActive; };
window.getLivingStoneState  = function() { return livingStoneState; };
    
    console.log("╔════════════════════════════════════════╗");
    console.log("║  🎵 LOADING SCREEN v4.0                ║");
    console.log("║  ✅ XMLHttpRequest (надёжно)           ║");
    console.log("║  ✅ Музыка и изображения кэшируются    ║");
    console.log("║  ✅ Логи загрузки видны                ║");
    console.log("╚════════════════════════════════════════╝");

})();
