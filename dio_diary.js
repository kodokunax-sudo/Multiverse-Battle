/* ============================================================
   ДНЕВНИК DIO — этап 1: первая страница «Доверие»
   ============================================================ */
(function () {
    "use strict";

    var firstPage = {
        number: 1,
        title: "Доверие",
        text: "Даже величайшая сила не позволит мне достичь всего в одиночку.\n\n" +
            "Мне необходим человек, которому я смогу доверить собственный замысел. Человек, чья преданность не будет зависеть от богатства, власти или страха.\n\n" +
            "Я должен найти такого человека.\n\n" +
            "Есть ещё одна вещь, которую я не могу объяснить. Число 666. Я не желаю иметь с ним ничего общего. Одно его упоминание вызывает во мне необъяснимое отвращение. Когда я там был.. Я не могу это объяснить... Там было очень страшно. Настолько, что я потерял вещи по дороге пока убегал.. Обоже...\n\n" +
            "Небеса должны быть достигнуты. И никто не сможет мне помешать."
    };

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

    function escapeHtml(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    window.MBGrantDioDiaryDrop = function (source) {
        if (hasDiary()) {
            ensureDiaryState();
            persistDiaryState();
            return false;
        }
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

    window.readDioDiary = function () {
        if (!hasDiary()) return false;
        var data = ensureDiaryState();
        if (data.discoveredPages.indexOf(firstPage.number) < 0) return false;
        persistDiaryState();

        var overlay = document.getElementById("modalOverlay");
        var content = document.getElementById("modalContent");
        if (!overlay || !content) return false;

        content.innerHTML =
            '<div style="max-height:78vh;overflow-y:auto;padding:8px 4px 4px;">' +
                '<div style="text-align:center;color:#e3c56f;font-size:11px;font-weight:900;letter-spacing:2px;margin-bottom:8px;">ДНЕВНИК DIO</div>' +
                '<div style="text-align:center;color:#f0d889;font-size:18px;font-weight:900;margin-bottom:4px;">Страница ' + firstPage.number + ' · «' + escapeHtml(firstPage.title) + '»</div>' +
                '<div style="text-align:center;color:#a89a75;font-size:10px;letter-spacing:1.5px;margin-bottom:14px;">ОБНАРУЖЕННАЯ ЗАПИСЬ</div>' +
                '<div style="padding:18px 16px;border:1px solid rgba(210,181,103,.55);border-radius:12px;background:linear-gradient(145deg,rgba(95,72,29,.28),rgba(22,18,12,.94));box-shadow:inset 0 0 24px rgba(205,170,84,.08);color:#e9dfc2;font-family:Georgia,serif;font-size:15px;line-height:1.8;white-space:pre-wrap;">' + escapeHtml(firstPage.text) + '</div>' +
                '<div style="text-align:center;color:#98895e;font-size:10px;margin-top:10px;">DIO · ЛИЧНЫЕ ЗАПИСИ</div>' +
                '<button type="button" class="btn" style="width:100%;margin-top:14px;padding:11px;background:#555;" onclick="closeModal()">Закрыть дневник</button>' +
            '</div>';
        overlay.style.display = "flex";
        return true;
    };

    window.MBGetDioDiaryState = function () {
        var data = ensureDiaryState();
        return {
            version: data.version,
            discoveredPages: data.discoveredPages.slice()
        };
    };
})();
