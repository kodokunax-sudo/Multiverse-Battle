/* ============================================================
   ДНЕВНИК DIO — этапы 1–3: страницы «Доверие», «Мультивселенная», «Достижение Небес» и «Одиночество»
   ============================================================ */
(function () {
    "use strict";

    var pages = [
        {
            number: 1,
            title: "Доверие",
            text: "Даже величайшая сила не позволит мне достичь всего в одиночку.\n\n" +
                "Мне необходим человек, которому я смогу доверить собственный замысел. Человек, чья преданность не будет зависеть от богатства, власти или страха.\n\n" +
                "Я должен найти такого человека.\n\n" +
                "Есть ещё одна вещь, которую я не могу объяснить. Число 666. Я не желаю иметь с ним ничего общего. Одно его упоминание вызывает во мне необъяснимое отвращение. Когда я там был.. Я не могу это объяснить... Там было очень страшно. Настолько, что я потерял вещи по дороге пока убегал.. Обоже...\n\n" +
                "Небеса должны быть достигнуты. И никто не сможет мне помешать."
        },
        {
            number: 2,
            title: "Мультивселенная",
            text: "Я узнал о человеке по имени Рик Санчез.\n\n" +
                "Он умудрился смешать множество вселенных, нарушить привычные границы реальности и устроить хаос, масштабы которого трудно представить.\n\n" +
                "Забавно.\n\n" +
                "То, что должно было стать угрозой для порядка миров, лишь расширило мои возможности.\n\n" +
                "Теперь передо мной открыто ещё больше миров, ещё больше существ и ещё больше возможностей для достижения абсолютной власти.\n\n" +
                "Но пусть эти измерения переплетаются сколько угодно.\n\n" +
                "Никто из существующих миров не способен сравниться со мной по силе.\n\n" +
                "Я не собираюсь делить власть с кем-либо."
        },
        {
            number: 3,
            title: "Достижение Небес",
            text: "Я долго искал путь к абсолютной силе.\n\n" +
                "Мне потребовалось изучить природу душ, найти человека, которому я мог доверять, и подготовить особый ритуал.\n\n" +
                "Тридцать шесть душ грешников. Четырнадцать фраз. Место, где границы между человеческим существованием и чем-то большим должны исчезнуть.\n\n" +
                "Мой стенд должен был стать частью этого процесса. Я должен был отказаться от прежней формы силы, чтобы обрести нечто совершенно иное.\n\n" +
                "Пуччи должен был стать тем, кто продолжит мой замысел, если я сам не смогу довести его до конца.\n\n" +
                "Но теперь я знаю: достижение Небес не является пределом.\n\n" +
                "Есть сила, позволяющая не просто управлять временем, а переписывать саму реальность.\n\n" +
                "И я её достиг."
        },
        {
            number: 4,
            title: "Одиночество",
            text: function (data) {
                var spell = Array.isArray(data.incantation) ? data.incantation.join(" ") : "";
                return "Я получил всё, чего желал.\n\n" +
                    "Мир принадлежит мне. Моя воля не встречает сопротивления. Никто не способен бросить мне настоящий вызов.\n\n" +
                    "И всё же...\n\n" +
                    "Скука.\n\n" +
                    "Я уже не помню, когда в последний раз встречал противника, который заставил бы меня использовать настоящую силу.\n\n" +
                    "Я нахожусь в своём особняке и практически никогда его не покидаю.\n\n" +
                    "Возможно, мне стоит отдохнуть. Возможно, однажды появится тот, кто сможет меня развлечь.\n\n" +
                    "Если я буду спать, не пытайтесь будить меня обычным способом.\n\n" +
                    "Произнесите следующие слова:\n\n" + spell;
            }
        }
    ];

    var runtimeDiaryState = { version: 1, discoveredPages: [] };

    function hasDiary() {
        return typeof window.getItemCount === "function" &&
            Number(window.getItemCount("dio_diary")) > 0;
    }

    function ensureDiaryState() {
        var data = runtimeDiaryState;
        if (typeof slotData !== "undefined" && slotData && typeof slotData === "object") {
            if (!slotData.dioDiary || typeof slotData.dioDiary !== "object" || Array.isArray(slotData.dioDiary)) {
                slotData.dioDiary = { version: 1, discoveredPages: [] };
            }
            data = slotData.dioDiary;
        }

        if (!Array.isArray(data.discoveredPages)) data.discoveredPages = [];
        data.discoveredPages = data.discoveredPages
            .map(function (value) { return Math.floor(Number(value)); })
            .filter(function (value, index, list) {
                return Number.isFinite(value) && value > 0 && list.indexOf(value) === index;
            });
        if (data.discoveredPages.indexOf(1) < 0) data.discoveredPages.push(1);
        data.version = 1;
        runtimeDiaryState = data;
        return data;
    }

    function persistDiaryState() {
        ensureDiaryState();
        if (typeof saveAll === "function") saveAll();
    }

    function getCurrentWave() {
        // Страница доступна только во время самой 666-й волны.
        // Highest-wave и сохранённый рекорд здесь намеренно не учитываются.
        return typeof wave !== "undefined" ? Math.floor(Number(wave) || 0) : 0;
    }

    function escapeHtml(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    var incantationWordPool = [
        "алый", "пепельный", "вечный", "безмолвный", "лунный", "забытый",
        "золотой", "чёрный", "дремлющий", "сумрачный", "пылающий", "седьмой",
        "предел", "порог", "рассвет", "вечность", "прах", "свет",
        "тень", "ключ", "сон", "час", "исток", "обет", "небеса", "бездна"
    ];

    function generateIncantation() {
        var pool = incantationWordPool.slice();
        var result = [];
        for (var i = 0; i < 6 && pool.length; i++) {
            var index = Math.floor(Math.random() * pool.length);
            result.push(pool.splice(index, 1)[0]);
        }
        return result;
    }

    function ensureIncantation(data) {
        if (!Array.isArray(data.incantation) || data.incantation.length !== 6 ||
            data.incantation.some(function (word) {
                return typeof word !== "string" || !word.trim();
            })) {
            data.incantation = generateIncantation();
        }
        return data.incantation;
    }

    window.MBGrantDioDiaryDrop = function (source) {
        if (hasDiary()) return false;
        if (Math.random() >= 0.5) return false;
        if (typeof window.addItem !== "function") return false;

        window.addItem("dio_diary", 1);
        if (!hasDiary()) return false;

        var data = ensureDiaryState();
        data.obtainedFrom = source === "waystar_2" ? "waystar_2" : "waystar";
        persistDiaryState();

        if (typeof window.showFloatingText === "function") {
            window.showFloatingText("📔 ПОЛУЧЕН ДНЕВНИК DIO!", "#e3c56f");
            setTimeout(function () {
                window.showFloatingText("📖 Внутри обнаружена первая страница: «Доверие».", "#e3c56f");
            }, 650);
        }
        return true;
    };

    window.MBGetDioDiaryQuestButtonHTML = function () {
        if (!hasDiary()) return "";
        var data = ensureDiaryState();
        if (data.discoveredPages.indexOf(1) < 0) return "";

        if (data.discoveredPages.indexOf(2) >= 0) {
            return '<div style="padding:13px;border:1px solid rgba(210,181,103,.38);border-radius:12px;background:linear-gradient(135deg,rgba(95,72,29,.22),rgba(22,18,12,.9));color:#e3c56f;text-align:center;font-size:12px;font-weight:900;">📖 ВТОРАЯ СТРАНИЦА НАЙДЕНА · «МУЛЬТИВСЕЛЕННАЯ»</div>';
        }

        if (getCurrentWave() !== 666) return "";

        return '<div style="padding:13px;border:1px solid rgba(210,181,103,.45);border-radius:12px;background:linear-gradient(135deg,rgba(95,72,29,.22),rgba(22,18,12,.9));">' +
            '<div style="color:#e3c56f;font-size:12px;font-weight:900;margin-bottom:6px;">📔 ДНЕВНИК DIO · НОВАЯ ЗАПИСЬ</div>' +
            '<div style="color:#c9bea0;font-size:11px;line-height:1.5;margin-bottom:10px;">На 666-й волне между страницами дневника обнаружилась ещё одна запись.</div>' +
            '<button type="button" class="btn" style="width:100%;padding:11px;background:linear-gradient(120deg,#88744d,#d0b77d);border:1px solid #e4d1a4;color:#171717;font-weight:900;" onclick="MBClaimDioDiarySecondPage()">📖 Забрать вторую страницу</button>' +
            '</div>';
    };

    window.MBRefreshDioDiaryQuestButton = function () {
        var entry = document.getElementById("mbDioDiaryQuestEntry");
        if (!entry) return false;
        entry.innerHTML = window.MBGetDioDiaryQuestButtonHTML();
        return true;
    };

    window.MBClaimDioDiarySecondPage = function () {
        if (!hasDiary()) return false;
        var data = ensureDiaryState();
        if (data.discoveredPages.indexOf(1) < 0 || getCurrentWave() !== 666) return false;
        if (data.discoveredPages.indexOf(2) >= 0) {
            window.MBRefreshDioDiaryQuestButton();
            return false;
        }

        data.discoveredPages.push(2);
        data.secondPageObtainedAtWave = getCurrentWave();
        persistDiaryState();
        window.MBRefreshDioDiaryQuestButton();

        if (typeof window.showFloatingText === "function") {
            window.showFloatingText("📖 ВТОРАЯ СТРАНИЦА ДНЕВНИКА DIO ПОЛУЧЕНА!", "#e3c56f");
            setTimeout(function () {
                window.showFloatingText("Новая запись: «Мультивселенная».", "#e3c56f");
            }, 650);
        }
        return true;
    };

    window.MBUnlockDioDiaryPages34 = function (defeatedWave) {
        if (Number(defeatedWave) !== 1000 || !hasDiary()) return false;
        var data = ensureDiaryState();
        if (data.discoveredPages.indexOf(2) < 0) return false;

        if (data.pages34Unlocked === true) {
            var hadSpell = Array.isArray(data.incantation) && data.incantation.length === 6;
            ensureIncantation(data);
            if (!hadSpell) persistDiaryState();
            window.MBRefreshDioDiaryBattleButton();
            return !hadSpell;
        }

        data.pages34Unlocked = true;
        data.pages34UnlockedAtWave = 1000;
        ensureIncantation(data);
        persistDiaryState();

        if (typeof window.showFloatingText === "function") {
            window.showFloatingText("📔 ДНЕВНИК DIO: ОБНАРУЖЕНЫ ДВЕ НОВЫЕ СТРАНИЦЫ!", "#e3c56f");
        }
        window.MBRefreshDioDiaryBattleButton();
        return true;
    };

    function getPendingBattlePage(data) {
        if (!hasDiary() || !data || data.pages34Unlocked !== true ||
            data.discoveredPages.indexOf(2) < 0) return 0;
        if (data.discoveredPages.indexOf(3) < 0) return 3;
        if (data.discoveredPages.indexOf(4) < 0) return 4;
        return 0;
    }

    window.MBRefreshDioDiaryBattleButton = function () {
        var area = document.getElementById("clickArea");
        if (!area) return false;

        var data = ensureDiaryState();
        var pendingPage = getPendingBattlePage(data);
        if (pendingPage === 3 || pendingPage === 4) {
            area.textContent = pendingPage === 3 ? "📖 ЗАБРАТЬ ТРЕТЬЮ СТРАНИЦУ" : "📖 ЗАБРАТЬ ЧЕТВЁРТУЮ СТРАНИЦУ";
            area.classList.add("mb-dio-diary-quest-active");
            area.setAttribute("role", "button");
            area.setAttribute("aria-label", pendingPage === 3 ? "Забрать третью страницу дневника DIO" : "Забрать четвёртую страницу дневника DIO");
            area.setAttribute("tabindex", "0");
        } else {
            area.textContent = "💥 НАЖМИ ДЛЯ АТАКИ! 💥";
            area.classList.remove("mb-dio-diary-quest-active");
            area.removeAttribute("aria-label");
            area.removeAttribute("tabindex");
            area.removeAttribute("role");
        }
        return true;
    };

    window.MBClaimDioDiaryPage3 = function () {
        if (!hasDiary()) return false;
        var data = ensureDiaryState();
        if (getPendingBattlePage(data) !== 3) return false;

        data.discoveredPages.push(3);
        data.thirdPageObtainedAtWave = typeof wave !== "undefined" ? Math.floor(Number(wave) || 0) : 1001;
        persistDiaryState();
        window.MBRefreshDioDiaryBattleButton();

        if (typeof window.showFloatingText === "function") {
            window.showFloatingText("📖 ТРЕТЬЯ СТРАНИЦА ДНЕВНИКА DIO ПОЛУЧЕНА!", "#e3c56f");
        }
        return true;
    };

    window.MBClaimDioDiaryPage4 = function () {
        if (!hasDiary()) return false;
        var data = ensureDiaryState();
        if (getPendingBattlePage(data) !== 4 || data.discoveredPages.indexOf(3) < 0) return false;

        ensureIncantation(data);
        data.discoveredPages.push(4);
        data.fourthPageObtainedAtWave = typeof wave !== "undefined" ? Math.floor(Number(wave) || 0) : 1001;
        persistDiaryState();
        window.MBRefreshDioDiaryBattleButton();

        if (typeof window.showFloatingText === "function") {
            window.showFloatingText("📖 ЧЕТВЁРТАЯ СТРАНИЦА ДНЕВНИКА DIO ПОЛУЧЕНА!", "#e3c56f");
        }
        return true;
    };

    window.MBHandleDioDiaryBattleButtonClick = function () {
        var data = ensureDiaryState();
        var pendingPage = getPendingBattlePage(data);
        if (pendingPage === 3) {
            window.MBClaimDioDiaryPage3();
            return true;
        }
        if (pendingPage === 4) {
            window.MBClaimDioDiaryPage4();
            return true;
        }
        return false;
    };

    window.readDioDiary = function () {
        if (!hasDiary()) return false;
        var data = ensureDiaryState();
        if (data.discoveredPages.indexOf(1) < 0) return false;

        var overlay = document.getElementById("modalOverlay");
        var content = document.getElementById("modalContent");
        if (!overlay || !content) return false;

        var html =
            '<div style="max-height:78vh;overflow-y:auto;padding:8px 4px 4px;">' +
                '<div style="text-align:center;color:#e3c56f;font-size:11px;font-weight:900;letter-spacing:2px;margin-bottom:8px;">ДНЕВНИК DIO</div>' +
                '<div style="text-align:center;color:#a89a75;font-size:10px;letter-spacing:1.5px;margin-bottom:14px;">ОБНАРУЖЕННЫЕ ЗАПИСИ · ' + data.discoveredPages.length + ' / ' + pages.length + '</div>';

        pages.forEach(function (page) {
            if (data.discoveredPages.indexOf(page.number) < 0) return;
            var pageText = typeof page.text === "function" ? page.text(data) : page.text;
            html +=
                '<section style="margin-bottom:14px;">' +
                    '<div style="text-align:center;color:#f0d889;font-size:18px;font-weight:900;margin-bottom:9px;">Страница ' + page.number + ' · «' + escapeHtml(page.title) + '»</div>' +
                    '<div style="padding:18px 16px;border:1px solid rgba(210,181,103,.55);border-radius:12px;background:linear-gradient(145deg,rgba(95,72,29,.28),rgba(22,18,12,.94));box-shadow:inset 0 0 24px rgba(205,170,84,.08);color:#e9dfc2;font-family:Georgia,serif;font-size:15px;line-height:1.8;white-space:pre-wrap;">' + escapeHtml(pageText) + '</div>' +
                '</section>';
        });

        html +=
                '<div style="text-align:center;color:#98895e;font-size:10px;margin-top:10px;">DIO · ЛИЧНЫЕ ЗАПИСИ</div>' +
                '<button type="button" class="btn" style="width:100%;margin-top:14px;padding:11px;background:#555;" onclick="closeModal()">Закрыть дневник</button>' +
            '</div>';
        content.innerHTML = html;
        overlay.style.display = "flex";
        return true;
    };

    window.MBGetDioDiaryState = function () {
        var data = ensureDiaryState();
        return {
            version: data.version,
            discoveredPages: data.discoveredPages.slice(),
            secondPageObtainedAtWave: Number(data.secondPageObtainedAtWave) || null,
            pages34Unlocked: data.pages34Unlocked === true,
            incantation: Array.isArray(data.incantation) ? data.incantation.slice() : [],
            thirdPageObtained: data.discoveredPages.indexOf(3) >= 0,
            fourthPageObtained: data.discoveredPages.indexOf(4) >= 0
        };
    };

    // DOMContentLoaded may fire before the player save is loaded.
    // Re-check after slot restoration and whenever the player returns to Battle -> Fight.
    window.addEventListener("mb:slot-ready", function () {
        window.MBRefreshDioDiaryQuestButton();
        window.MBRefreshDioDiaryBattleButton();
    });
    window.addEventListener("mb:tab-changed", function (event) {
        if (event && event.detail && event.detail.tab === "battle") {
            window.MBRefreshDioDiaryQuestButton();
            window.MBRefreshDioDiaryBattleButton();
        }
    });
    window.addEventListener("mb:subtab-changed", function (event) {
        if (event && event.detail &&
            event.detail.subtab === "fight" &&
            event.detail.parent === "battleTab") {
            window.MBRefreshDioDiaryQuestButton();
            window.MBRefreshDioDiaryBattleButton();
        }
    });

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", function () {
            window.MBRefreshDioDiaryQuestButton();
            window.MBRefreshDioDiaryBattleButton();
        });
    } else {
        window.MBRefreshDioDiaryQuestButton();
        window.MBRefreshDioDiaryBattleButton();
    }
})();
