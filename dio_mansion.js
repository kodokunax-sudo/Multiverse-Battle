/* ============================================================
   ЗАБРОШЕННЫЙ ОСОБНЯК DIO — исследовательская локация, волна 1350
   Отдельный прогресс в slotData.dioMansion, не зависит от дневника.
   ============================================================ */
(function () {
    "use strict";

    var runtimeState = {
        version: 1, unlocked: false, lastRoom: "hall",
        roomsVisited: ["hall"], examined: [], hiddenRoomFound: false,
        coffinInspected: false, coffinOpened: false, wrongSpellAttempts: 0
    };

    var roomDefs = {
        hall: {
            title: "Главный зал", subtitle: "Пыльный мрамор, тяжёлые шторы и лестница, уходящая в темноту.", symbol: "🏛️",
            description: "Ты стоишь в огромном главном зале. Над головой тускло мерцает люстра. В центре помещения возвышается широкая лестница с потемневшими перилами. В особняке непривычно тихо.",
            objects: [
                ["grand_staircase", "🪜 Большая лестница", "Лестница ведёт на второй этаж. На ступенях лежит толстый слой пыли, но возле перил заметны свежие следы."],
                ["chandelier", "🕯️ Люстра", "На старой люстре почти не осталось целых свечей. Несколько фитилей почему-то ещё тлеют."]
            ],
            exits: ["library", "corridor", "dining", "guest", "rest"]
        },
        library: {
            title: "Библиотека", subtitle: "Книги от пола до потолка. Воздух пахнет бумагой и старым деревом.", symbol: "📚",
            description: "Высокие книжные шкафы занимают почти все стены. Между рядами оставлены узкие проходы. Некоторые книги расставлены слишком аккуратно для давно заброшенного места.",
            objects: [
                ["library_shelves", "📚 Книжные полки", "Большинство книг посвящено истории, медицине и устройству человеческого тела. Несколько томов вырваны из переплётов."],
                ["library_desk", "🖋️ Письменный стол", "На столе лежат засохшие чернила, пустая чернильница и лист с оборванной строкой: «...после полуночи не открывать...»."],
                ["locked_cabinet", "🗄️ Закрытый шкаф", "Шкаф заперт. Сквозь щель виден край старой папки, но замка не за что ухватить."]
            ],
            exits: ["hall", "corridor"]
        },
        corridor: {
            title: "Коридор портретов", subtitle: "Длинная галерея. Взгляды с картин будто следят за каждым шагом.", symbol: "🖼️",
            description: "Коридор тянется дальше, чем кажется с порога. По обеим сторонам висят портреты в тяжёлых рамах. В конце коридора темнеет узкая дверь.",
            objects: [
                ["portraits", "🖼️ Портреты", "На большинстве портретов изображены незнакомые люди. Один портрет висит неровно, а его рама заметно отличается от остальных."],
                ["odd_portrait", "🕯️ Неровный портрет", "За портретом обнаруживается тонкая щель. Ты нажимаешь на скрытый механизм. Часть стены бесшумно отходит в сторону, открывая проход в потайную комнату."],
                ["end_door", "🚪 Дверь в конце коридора", "Дверь ведёт в небольшую гостевую комнату. Петли почти не скрипят."]
            ],
            exits: ["hall", "library", "guest", "music"]
        },
        dining: {
            title: "Столовая", subtitle: "Длинный стол накрыт на одного человека.", symbol: "🍽️",
            description: "На столе стоят потемневшие серебряные приборы. Кажется, здесь давно никто не ел, но один стул аккуратно отодвинут.",
            objects: [
                ["dining_table", "🍽️ Обеденный стол", "На серебряной тарелке лежит засохший лепесток. Рядом нет ни крошек, ни следов недавней еды."],
                ["sideboard", "🥂 Буфет", "В буфете стоят пустые бокалы. На одном выгравированы инициалы D.I.O."]
            ],
            exits: ["hall", "guest"]
        },
        guest: {
            title: "Боковая комната", subtitle: "Небольшое помещение с креслом и давно остывшим камином.", symbol: "🛋️",
            description: "Комната выглядит так, будто её готовили для гостя, который так и не приехал. На кресле лежит сложенное покрывало.",
            objects: [
                ["armchair", "🛋️ Кресло", "Кресло слегка повёрнуто к двери. На подлокотнике осталась тонкая царапина."],
                ["fireplace", "🔥 Камин", "В камине давно нет огня. Среди золы виднеется обугленный край письма, но прочитать его уже невозможно."]
            ],
            exits: ["hall", "corridor", "dining"]
        },
        music: {
            title: "Музыкальная комната", subtitle: "Старое пианино и ноты с пожелтевшими краями.", symbol: "🎹",
            description: "В комнате стоит рояль. Крышка приоткрыта, а на пюпитре осталась незаконченная мелодия.",
            objects: [
                ["piano", "🎹 Пианино", "Ты осторожно нажимаешь одну клавишу. Звук получается глухим и быстро растворяется в тишине."],
                ["sheet_music", "🎼 Ноты", "В нотах нет подписи автора. Последние страницы вырваны."]
            ],
            exits: ["corridor", "rest"]
        },
        rest: {
            title: "Комната отдыха", subtitle: "Самая тихая часть особняка. Здесь почти нет пыли.", symbol: "🛏️",
            description: "Комната обставлена скромнее остальных. У стены стоит кровать, рядом небольшой столик и тяжёлые шторы. Похоже, сюда иногда приходили отдохнуть.",
            objects: [
                ["bed", "🛏️ Кровать", "Покрывало аккуратно расправлено. На подушке нет ни единой пылинки."],
                ["nightstand", "🕰️ Прикроватный столик", "На столике стоят остановившиеся часы. Стрелки замерли на без пяти двенадцать."]
            ],
            exits: ["hall", "music"]
        },
        crypt: {
            title: "Скрытое помещение", subtitle: "За потайной дверью находится каменная комната. В центре стоит массивный гроб.", symbol: "⚰️",
            description: "Комната почти полностью лишена мебели. На полу выложен круг из тёмного камня. В центре возвышается большой гроб с металлическими накладками. Изнутри доносится едва различимое дыхание.",
            objects: [
                ["coffin", "⚰️ Гроб DIO", "Внутри кто-то спит. На крышке выгравированы странные символы."]
            ],
            exits: ["corridor"]
        }
    };

    function getState() {
        var data = runtimeState;
        if (typeof slotData !== "undefined" && slotData && typeof slotData === "object") {
            if (!slotData.dioMansion || typeof slotData.dioMansion !== "object" || Array.isArray(slotData.dioMansion)) {
                slotData.dioMansion = {
                    version: 1, unlocked: false, lastRoom: "hall",
                    roomsVisited: ["hall"], examined: [], hiddenRoomFound: false,
                    coffinInspected: false, coffinOpened: false, wrongSpellAttempts: 0
                };
            }
            data = slotData.dioMansion;
        }
        if (!Array.isArray(data.roomsVisited)) data.roomsVisited = ["hall"];
        if (!Array.isArray(data.examined)) data.examined = [];
        if (data.roomsVisited.indexOf("hall") < 0) data.roomsVisited.unshift("hall");
        if (!roomDefs[data.lastRoom] || (data.lastRoom === "crypt" && data.hiddenRoomFound !== true)) data.lastRoom = "hall";
        data.version = 1;
        runtimeState = data;
        return data;
    }

    function persist() {
        getState();
        if (typeof saveAll === "function") saveAll();
    }

    function getHighestReachedWave() {
        var current = typeof wave !== "undefined" ? Number(wave) || 0 : 0;
        var highest = typeof highestWaveReached !== "undefined" ? Number(highestWaveReached) || 0 : 0;
        var saved = typeof slotData !== "undefined" && slotData ? Number(slotData.highestWaveReached) || 0 : 0;
        return Math.max(current, highest, saved);
    }

    function hasFourthDiaryPage() {
        if (typeof window.MBGetDioDiaryState === "function") {
            var diary = window.MBGetDioDiaryState();
            return !!(diary && Array.isArray(diary.discoveredPages) && diary.discoveredPages.indexOf(4) >= 0);
        }
        var diaryData = typeof slotData !== "undefined" && slotData ? slotData.dioDiary : null;
        return !!(diaryData && Array.isArray(diaryData.discoveredPages) && diaryData.discoveredPages.indexOf(4) >= 0);
    }

    function escapeHtml(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;").replace(/</g, "&lt;")
            .replace(/>/g, "&gt;").replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function getRoomButtons(state) {
        var ids = state.roomsVisited.slice();
        if (state.hiddenRoomFound && ids.indexOf("crypt") < 0) ids.push("crypt");
        return ids.map(function (id) {
            var room = roomDefs[id];
            if (!room) return "";
            return '<button type="button" class="mb-mansion-room-btn' + (state.lastRoom === id ? ' active' : '') +
                '" onclick="MBMansionGoToRoom(\'' + id + '\')">' + room.symbol + ' ' + escapeHtml(room.title) + '</button>';
        }).join("");
    }

    function getObjectButtons(state, roomId) {
        var room = roomDefs[roomId];
        if (!room) return "";
        return room.objects.map(function (item) {
            var isCoffin = item[0] === "coffin";
            var found = state.examined.indexOf(item[0]) >= 0;
            var label = found ? "Осмотреть ещё раз" : "Осмотреть";
            if (isCoffin) label = state.coffinOpened ? "Осмотреть открытый гроб" :
                (hasFourthDiaryPage() ? "Взаимодействовать с гробом" : "Осмотреть гроб");
            return '<article class="mb-mansion-object">' +
                '<div class="mb-mansion-object-title">' + escapeHtml(item[1]) + '</div>' +
                '<div class="mb-mansion-object-description">' + escapeHtml(found ? item[2] : "Неизученный предмет. Осмотри его, чтобы узнать подробности.") + '</div>' +
                '<button type="button" class="mb-mansion-action" onclick="MBMansionExamine(\'' + item[0] + '\')">' + label + '</button>' +
                '</article>';
        }).join("");
    }

    function render() {
        var state = getState();
        var overlay = document.getElementById("mbDioMansionOverlay");
        if (!overlay) return false;
        var roomId = state.lastRoom;
        var room = roomDefs[roomId] || roomDefs.hall;
        var exits = room.exits.filter(function (id) { return id !== "crypt" || state.hiddenRoomFound === true; });
        var exitButtons = exits.map(function (id) {
            var target = roomDefs[id];
            return '<button type="button" class="mb-mansion-door" onclick="MBMansionGoToRoom(\'' + id + '\')">' +
                '<span>' + target.symbol + '</span><strong>' + escapeHtml(target.title) + '</strong><small>Перейти</small></button>';
        }).join("");
        var hiddenDoor = state.hiddenRoomFound && exits.indexOf("crypt") < 0
            ? '<button type="button" class="mb-mansion-door hidden" onclick="MBMansionGoToRoom(\'crypt\')"><span>⚰️</span><strong>Скрытое помещение</strong><small>Потайной проход найден</small></button>'
            : "";
        var coffinPanel = "";
        if (roomId === "crypt") {
            if (state.coffinOpened) {
                coffinPanel = '<div class="mb-mansion-coffin-panel success"><strong>⚰️ Гроб открыт</strong><p>Крышка сдвинулась. Внутри действительно кто-то спит. Дыхание остаётся ровным и спокойным.</p></div>';
            } else if (!hasFourthDiaryPage()) {
                coffinPanel = '<div class="mb-mansion-coffin-panel"><strong>⚰️ На крышке неизвестные символы</strong><p>Внутри кто-то спит. Гроб не поддаётся. Без понимания выгравированных слов открыть его невозможно.</p></div>';
            } else {
                coffinPanel = '<div class="mb-mansion-coffin-panel"><strong>⚰️ Замок с четырьмя печатями</strong><p>На крышке видны символы. Введи слова заклинания вручную. Дневник не заполнит поле за тебя.</p>' +
                    '<label class="mb-mansion-input-label" for="mbDioMansionSpell">Заклинание</label>' +
                    '<input id="mbDioMansionSpell" class="mb-mansion-spell-input" type="text" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Введи все слова по порядку">' +
                    '<button type="button" class="mb-mansion-action primary" onclick="MBMansionSubmitSpell()">Произнести заклинание</button>' +
                    '<div id="mbDioMansionNotice" class="mb-mansion-notice" style="display:none;"></div></div>';
            }
        }

        overlay.innerHTML =
            '<div class="mb-mansion-shell">' +
                '<header class="mb-mansion-header"><div><div class="mb-mansion-kicker">DIO\'S ABANDONED ESTATE</div><h2>🏚️ Заброшенный особняк</h2><p>Исследование · найдено комнат: ' + state.roomsVisited.length + (state.hiddenRoomFound ? ' + 1 скрытая' : '') + '</p></div>' +
                '<button type="button" class="mb-mansion-exit" onclick="MBMansionExit()">Выйти</button></header>' +
                '<div class="mb-mansion-body">' +
                    '<nav class="mb-mansion-nav">' + getRoomButtons(state) + '</nav>' +
                    '<section class="mb-mansion-scene"><div class="mb-mansion-scene-icon">' + room.symbol + '</div>' +
                        '<div class="mb-mansion-room-kicker">КОМНАТА · ' + state.roomsVisited.length + ' / ' + (Object.keys(roomDefs).length - (state.hiddenRoomFound ? 0 : 1)) + '</div>' +
                        '<h3>' + escapeHtml(room.title) + '</h3><div class="mb-mansion-subtitle">' + escapeHtml(room.subtitle) + '</div>' +
                        '<p class="mb-mansion-description">' + escapeHtml(room.description) + '</p></section>' +
                    '<section class="mb-mansion-section"><h3>Осмотреть предметы</h3><div class="mb-mansion-object-grid">' + getObjectButtons(state, roomId) + '</div></section>' +
                    coffinPanel +
                    '<section class="mb-mansion-section"><h3>Двери и проходы</h3><div class="mb-mansion-door-grid">' + exitButtons + hiddenDoor + '</div></section>' +
                    '<div class="mb-mansion-footer">Прогресс исследования сохраняется автоматически в текущем слоте.</div>' +
                '</div></div>';
        return true;
    }

    function ensureOverlay() {
        var overlay = document.getElementById("mbDioMansionOverlay");
        if (overlay) return overlay;
        overlay = document.createElement("div");
        overlay.id = "mbDioMansionOverlay";
        overlay.className = "mb-dio-mansion-overlay";
        overlay.style.display = "none";
        document.body.appendChild(overlay);
        return overlay;
    }

    window.MBUpdateDioMansionEntrance = function () {
        var button = document.getElementById("startMansionBtn");
        var state = getState();
        if (!state.unlocked && getHighestReachedWave() >= 1350) {
            state.unlocked = true;
            state.unlockedAtWave = 1350;
            persist();
        }
        if (!button) return false;
        button.style.display = state.unlocked ? "block" : "none";
        button.textContent = (typeof wave !== "undefined" && Number(wave) === 1350)
            ? "🏚️ ВОЙТИ В ОСОБНЯК"
            : "🏚️ ПОСЕТИТЬ ЗАБРОШЕННЫЙ ОСОБНЯК";
        return state.unlocked;
    };

    window.MBMansionEnter = function () {
        var state = getState();
        if (!state.unlocked && getHighestReachedWave() >= 1350) {
            state.unlocked = true;
            state.unlockedAtWave = 1350;
            persist();
        }
        if (!state.unlocked) return false;
        var overlay = ensureOverlay();
        if (!state.roomsVisited.length) state.roomsVisited = ["hall"];
        if (!roomDefs[state.lastRoom] || (state.lastRoom === "crypt" && !state.hiddenRoomFound)) state.lastRoom = "hall";
        if (state.roomsVisited.indexOf(state.lastRoom) < 0) state.roomsVisited.push(state.lastRoom);
        overlay.style.display = "block";
        render();
        persist();
        return true;
    };

    window.MBMansionExit = function () {
        var overlay = document.getElementById("mbDioMansionOverlay");
        if (overlay) overlay.style.display = "none";
        persist();
        return true;
    };

    window.MBMansionGoToRoom = function (roomId) {
        var state = getState();
        if (!roomDefs[roomId] || (roomId === "crypt" && !state.hiddenRoomFound)) return false;
        state.lastRoom = roomId;
        if (state.roomsVisited.indexOf(roomId) < 0) state.roomsVisited.push(roomId);
        persist();
        render();
        return true;
    };

    window.MBMansionExamine = function (objectId) {
        var state = getState();
        var currentRoom = roomDefs[state.lastRoom];
        if (!currentRoom) return false;
        var object = currentRoom.objects.filter(function (item) { return item[0] === objectId; })[0];
        if (!object) return false;
        if (objectId === "coffin") {
            state.coffinInspected = true;
            if (state.examined.indexOf("coffin") < 0) state.examined.push("coffin");
            persist();
            render();
            return true;
        }
        if (state.examined.indexOf(objectId) < 0) state.examined.push(objectId);
        if (objectId === "odd_portrait") state.hiddenRoomFound = true;
        persist();
        render();
        return true;
    };

    function normalizeSpell(value) {
        return String(value == null ? "" : value).toLocaleLowerCase("ru-RU")
            .replace(/ё/g, "е").trim().replace(/\s+/g, " ");
    }

    window.MBMansionSubmitSpell = function () {
        var state = getState();
        if (state.lastRoom !== "crypt" || state.coffinOpened || !hasFourthDiaryPage()) return false;
        var input = document.getElementById("mbDioMansionSpell");
        var typed = input ? input.value : "";
        var diary = typeof window.MBGetDioDiaryState === "function" ? window.MBGetDioDiaryState() : null;
        var target = diary && Array.isArray(diary.incantation) ? diary.incantation.join(" ") : "";
        if (!target) {
            render();
            return false;
        }
        if (normalizeSpell(typed) !== normalizeSpell(target)) {
            state.wrongSpellAttempts = Math.max(0, Number(state.wrongSpellAttempts) || 0) + 1;
            persist();
            render();
            var notice = document.getElementById("mbDioMansionNotice");
            if (notice) {
                notice.textContent = "Неверная последовательность. Символы на гробе не изменились. Попробуй ещё раз.";
                notice.style.color = "#ffaaa5";
                notice.style.display = "block";
            }
            return false;
        }
        state.coffinOpened = true;
        state.coffinOpenedAt = Date.now();
        persist();
        render();
        return true;
    };

    window.MBGetDioMansionState = function () {
        var state = getState();
        return {
            unlocked: state.unlocked === true,
            lastRoom: state.lastRoom,
            roomsVisited: state.roomsVisited.slice(),
            examined: state.examined.slice(),
            hiddenRoomFound: state.hiddenRoomFound === true,
            coffinInspected: state.coffinInspected === true,
            coffinOpened: state.coffinOpened === true,
            wrongSpellAttempts: Number(state.wrongSpellAttempts) || 0
        };
    };

    var style = document.createElement("style");
    style.textContent = "\n.mb-dio-mansion-overlay{position:fixed;inset:0;z-index:10050;display:none;overflow-y:auto;background:radial-gradient(ellipse at 50% 0%,#51404a 0%,#19151d 48%,#08090d 100%);color:#eee1d4;font-family:Arial,sans-serif;overscroll-behavior:contain;padding:max(12px,env(safe-area-inset-top)) 12px max(16px,env(safe-area-inset-bottom));box-sizing:border-box}\n.mb-mansion-shell{width:min(940px,100%);min-height:100%;margin:0 auto;border:1px solid rgba(208,177,154,.35);border-radius:20px;overflow:hidden;background:linear-gradient(180deg,rgba(33,27,34,.97),rgba(12,13,19,.98));box-shadow:0 24px 70px #000b}\n.mb-mansion-header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:18px;background:linear-gradient(120deg,#302630,#60434a 55%,#29202c);border-bottom:1px solid #b4938538}\n.mb-mansion-kicker{color:#d5b29f;font-size:9px;font-weight:900;letter-spacing:2.4px}\n.mb-mansion-header h2{margin:5px 0 4px;color:#f3dfd1;font-size:clamp(20px,4vw,27px)}\n.mb-mansion-header p{margin:0;color:#c0aeb0;font-size:11px}\n.mb-mansion-exit{flex:0 0 auto;border:1px solid #c39b93;border-radius:10px;padding:10px 13px;background:#251b22;color:#f5ded7;font-weight:900}\n.mb-mansion-body{padding:14px}\n.mb-mansion-nav{display:flex;gap:7px;overflow-x:auto;padding:2px 0 12px;margin-bottom:12px;scrollbar-width:thin}\n.mb-mansion-room-btn{flex:0 0 auto;border:1px solid #8a7378;border-radius:10px;padding:9px 11px;background:#211d27;color:#d8c6c2;font-size:11px;font-weight:800}\n.mb-mansion-room-btn.active{border-color:#e0bf9d;background:linear-gradient(135deg,#5b4149,#332a36);color:#fff0dd}\n.mb-mansion-scene{min-height:180px;padding:18px;border:1px solid #b79b8c55;border-radius:16px;background:radial-gradient(ellipse at 50% 0%,#6a505344,transparent 70%),linear-gradient(145deg,#29232d,#12131a);text-align:center}\n.mb-mansion-scene-icon{font-size:50px;line-height:1.2;filter:drop-shadow(0 8px 13px #0009)}\n.mb-mansion-room-kicker{margin-top:8px;color:#bd9c8c;font-size:9px;font-weight:900;letter-spacing:2px}\n.mb-mansion-scene h3{margin:7px 0 5px;font-size:23px;color:#f0d7c6}\n.mb-mansion-subtitle{color:#c0a6a4;font-size:12px;font-style:italic}\n.mb-mansion-description{max-width:650px;margin:12px auto 0;color:#e0d4cb;font-size:13px;line-height:1.65}\n.mb-mansion-section{margin-top:15px}\n.mb-mansion-section h3{margin:0 0 9px;color:#dcb9a6;font-size:13px;letter-spacing:.4px;text-align:left}\n.mb-mansion-object-grid,.mb-mansion-door-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:9px}\n.mb-mansion-object{padding:12px;border:1px solid #9a818044;border-radius:13px;background:linear-gradient(145deg,#28222c,#17171f);text-align:left}\n.mb-mansion-object-title{color:#f0ded0;font-weight:900;font-size:13px}\n.mb-mansion-object-description{min-height:30px;margin-top:5px;color:#ad9fa1;font-size:11px;line-height:1.45}\n.mb-mansion-action,.mb-mansion-door{width:100%;border:1px solid #a68a7b;border-radius:10px;padding:10px;background:linear-gradient(135deg,#47353d,#2b2731);color:#f4e4d7;font-weight:900;font-size:12px;margin-top:9px}\n.mb-mansion-action.primary{border-color:#d6b48f;background:linear-gradient(120deg,#7a514b,#564054)}\n.mb-mansion-door{display:grid;grid-template-columns:32px 1fr;grid-template-rows:auto auto;align-items:center;gap:2px 8px;margin:0;text-align:left}\n.mb-mansion-door span{grid-row:1/3;font-size:24px;text-align:center}\n.mb-mansion-door strong{font-size:12px}\n.mb-mansion-door small{color:#b9a2a3;font-size:10px}\n.mb-mansion-door.hidden{border-style:dashed;border-color:#c4a46f;background:linear-gradient(120deg,#392d2b,#211d26)}\n.mb-mansion-coffin-panel{margin-top:15px;padding:15px;border:1px solid #b89a7655;border-radius:14px;background:linear-gradient(145deg,#28211f,#15151a);text-align:left}\n.mb-mansion-coffin-panel strong{color:#e6c6a5;font-size:14px}\n.mb-mansion-coffin-panel p{margin:7px 0 0;color:#d0c0b5;font-size:12px;line-height:1.6}\n.mb-mansion-coffin-panel.success{border-color:#b8a16b99;background:linear-gradient(145deg,#373026,#17171b)}\n.mb-mansion-input-label{display:block;margin-top:13px;color:#e2c6ac;font-size:11px;font-weight:900}\n.mb-mansion-spell-input{box-sizing:border-box;width:100%;margin-top:6px;padding:13px;border:1px solid #a88b85;border-radius:10px;outline:none;background:#0d0e14;color:#fff0df;font-size:14px}\n.mb-mansion-spell-input:focus{border-color:#e1bd8d;box-shadow:0 0 0 2px #c9a47733}\n.mb-mansion-notice{margin-top:9px;font-size:12px;font-weight:800;line-height:1.5}\n.mb-mansion-footer{padding:14px 2px 4px;color:#8f8186;font-size:10px;text-align:center}\n@media(max-width:520px){.mb-mansion-header{padding:14px}.mb-mansion-body{padding:10px}.mb-mansion-scene{min-height:155px;padding:14px}.mb-mansion-scene-icon{font-size:42px}.mb-mansion-scene h3{font-size:20px}}\n";
    document.head.appendChild(style);

    window.addEventListener("mb:slot-ready", function () {
        window.MBUpdateDioMansionEntrance();
    });
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", function () {
            ensureOverlay();
            window.MBUpdateDioMansionEntrance();
        });
    } else {
        ensureOverlay();
        window.MBUpdateDioMansionEntrance();
    }
})();