/* ============================================================
   КВЕСТ «СТАЛЬНОЙ ШАР» v1
   Persistent two-stage Jeppe / Young Kaido quest.
   ============================================================ */
(function () {
    "use strict";

    function freshState() {
        return {
            version: 1,
            letterPurchased: false,
            stage: "unstarted",
            firstDialogStep: 0,
            secondDialogStep: 0,
            keyConsumed: false,
            rewardGranted: false,
            completed: false
        };
    }

    var state = freshState();
    var dialogOpen = false;

    var firstDialog = [
        { speaker: "Джеппели", text: "Наконец-то! Я уже начал думать, что моё письмо никто не найдёт" },
        { speaker: "Игрок", text: "Так, а ты вообще кто? И почему тебя здесь заперли?" },
        { speaker: "Джеппели", text: "Моё имя Джеппели. И, поверь, я сам хотел бы знать ответ на второй вопрос" },
        { speaker: "Игрок", text: "Что произошло?" },
        { speaker: "Джеппели", text: "Я встретил одного крайне странного человека. Молодого Кайдо" },
        { speaker: "Джеппели", text: "Во время нашей схватки мне удалось пробить его защиту благодаря Золотому вращению" },
        { speaker: "Джеппели", text: "Похоже, это одновременно заинтересовало его и ужасно разозлило. Он решил, что будет разумнее запереть меня здесь" },
        { speaker: "Игрок", text: "И он просто взял и посадил тебя в тюрьму?" },
        { speaker: "Джеппели", text: "Именно. Самое странное, что он до сих пор не объяснил, чего вообще добивается" },
        { speaker: "Игрок", text: "Ладно. И как тебя отсюда вытащить?" },
        { speaker: "Джеппели", text: "Замок требует особый ключ. Он находится у самого Кайдо. Без него выбраться отсюда не получится" },
        { speaker: "Игрок", text: "Понятно. Значит, мне придётся снова встретиться с ним" },
        { speaker: "Джеппели", text: "Буду ждать. И постарайся не потерять этот шанс" }
    ];

    var secondDialog = [
        { speaker: "Игрок", text: "Кажется, я нашёл твою штуку" },
        { speaker: "Джеппели", text: "Это он! Наконец-то! Давай быстрее, пока этот ненормальный снова не появился" },
        { speaker: "Джеппели", text: "Вот теперь я свободен! Даже не представляешь, как долго я здесь просидел" },
        { speaker: "Игрок", text: "Честно говоря, я уже начинаю сомневаться, стоило ли оно того" },
        { speaker: "Джеппели", text: "Ха-ха! Не переживай. Я не собираюсь оставлять тебя без благодарности" },
        { speaker: "Джеппели", text: "Возьми. Это не просто металлический шар. В нём заключена сила Золотого вращения. Возможно, однажды он тебе пригодится", reward: true },
        { speaker: "Игрок", text: "Спасибо. Думаю, я найду ему применение" },
        { speaker: "Игрок", text: "Стоп..." },
        { speaker: "Игрок", text: "Я буквально дерусь с существами, способными уничтожать целые измерения..." },
        { speaker: "Игрок", text: "Так почему я просто не сломал этот чёртов замок?!" },
        { speaker: "Джеппели", text: "..." },
        { speaker: "Джеппели", text: "Ты сейчас серьёзно?" },
        { speaker: "Игрок", text: "К сожалению, да" }
    ];

    function hasActiveSlot() {
        return typeof currentSlot !== "undefined" &&
            Number.isInteger(Number(currentSlot)) &&
            Number(currentSlot) >= 0 &&
            typeof slotData !== "undefined" && !!slotData;
    }

    function cloneState() {
        return JSON.parse(JSON.stringify(state));
    }

    function normalizeState(raw) {
        var normalized = freshState();
        if (raw && typeof raw === "object" && !Array.isArray(raw)) {
            Object.keys(normalized).forEach(function (key) {
                if (Object.prototype.hasOwnProperty.call(raw, key)) normalized[key] = raw[key];
            });
        }
        normalized.version = 1;
        normalized.letterPurchased = normalized.letterPurchased === true;
        normalized.keyConsumed = normalized.keyConsumed === true;
        normalized.rewardGranted = normalized.rewardGranted === true;
        normalized.completed = normalized.completed === true;
        normalized.firstDialogStep = Math.max(0, Math.min(firstDialog.length, Math.floor(Number(normalized.firstDialogStep) || 0)));
        normalized.secondDialogStep = Math.max(0, Math.min(secondDialog.length, Math.floor(Number(normalized.secondDialogStep) || 0)));
        var stages = ["unstarted", "letter_owned", "awaiting_key", "key_obtained", "release_dialogue", "final_dialogue", "completed"];
        if (stages.indexOf(normalized.stage) < 0) normalized.stage = normalized.letterPurchased ? "letter_owned" : "unstarted";
        if (normalized.completed) normalized.stage = "completed";
        if (!normalized.letterPurchased && normalized.stage !== "unstarted") {
            normalized.letterPurchased = true;
        }
        if (normalized.rewardGranted && normalized.stage !== "completed") normalized.stage = "final_dialogue";
        if (normalized.keyConsumed && normalized.stage === "key_obtained") normalized.stage = "release_dialogue";
        return normalized;
    }

    function prepareSave() {
        if (hasActiveSlot()) slotData.steelBallQuest = cloneState();
    }

    function persist() {
        prepareSave();
        if (hasActiveSlot() && typeof saveAll === "function") saveAll();
        renderQuestArea();
    }

    function closeQuestDialog() {
        var overlay = document.getElementById("modalOverlay");
        if (overlay) overlay.style.display = "none";
        dialogOpen = false;
    }

    function escapeHtml(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function showDialog(title, speaker, message, buttonLabel, onNext) {
        var overlay = document.getElementById("modalOverlay");
        var content = document.getElementById("modalContent");
        if (!overlay || !content) return;

        content.innerHTML =
            '<div style="max-height:78vh;overflow-y:auto;padding:6px 2px 2px;">' +
                '<div style="text-align:center;margin:0 0 15px;color:#d9c99f;font-size:11px;font-weight:900;letter-spacing:1.5px;text-transform:uppercase;">' + escapeHtml(title) + '</div>' +
                '<div style="padding:16px;border:1px solid rgba(198,180,132,.35);border-radius:14px;background:linear-gradient(145deg,rgba(198,180,132,.10),rgba(0,0,0,.24));">' +
                    '<div style="font-size:15px;font-weight:900;color:' + (speaker === "Игрок" ? "#8fd5ff" : "#e8d9b4") + ';margin-bottom:8px;">' + escapeHtml(speaker) + '</div>' +
                    '<div style="font-size:15px;line-height:1.65;color:#f0eee8;white-space:normal;">«' + escapeHtml(message) + '»</div>' +
                '</div>' +
                '<button type="button" id="mbJeppeDialogNext" class="btn btn-primary" style="width:100%;margin-top:15px;padding:12px;font-weight:900;background:linear-gradient(120deg,#88744d,#d0b77d);border:1px solid #e4d1a4;color:#171717;">' + escapeHtml(buttonLabel) + '</button>' +
            '</div>';
        overlay.style.display = "flex";
        dialogOpen = true;
        var next = document.getElementById("mbJeppeDialogNext");
        if (next) next.addEventListener("click", onNext);
    }

    function reachedMeetingWave() {
        var reached = Math.max(
            Number(typeof wave !== "undefined" ? wave : 0) || 0,
            Number(typeof highestWaveReached !== "undefined" ? highestWaveReached : 0) || 0,
            Number(slotData && slotData.highestWaveReached) || 0
        );
        return reached >= 1650;
    }

    function renderQuestArea() {
        var area = document.getElementById("mbJeppeQuestArea");
        var status = document.getElementById("mbJeppeQuestStatus");
        var button = document.getElementById("mbJeppeQuestButton");
        if (!area || !status || !button) return;

        var shouldShow = state.letterPurchased && !state.completed &&
            (state.stage !== "letter_owned" || reachedMeetingWave());
        area.style.display = shouldShow ? "block" : "none";
        if (!shouldShow) return;

        button.style.display = "none";
        button.disabled = false;
        if (state.stage === "letter_owned") {
            status.textContent = "Письмо привело тебя к странной встрече. Похоже, на 1650-й волне кто-то ждёт помощи.";
            button.textContent = "Найти Джеппели";
            button.style.display = "block";
        } else if (state.stage === "awaiting_key") {
            status.textContent = "Джеппели заперт в камере. Чтобы освободить его, нужно выбить особый ключ с победы над уникальным боссом «Молодой Кайдо». Шанс выпадения: 5%.";
        } else if (state.stage === "key_obtained") {
            status.textContent = "У тебя есть Вонючий ключ от замка. Джеппели ждёт, когда ты вернёшься.";
            button.textContent = "Вернуться к Джеппели";
            button.style.display = "block";
        } else if (state.stage === "release_dialogue" || state.stage === "final_dialogue") {
            status.textContent = state.rewardGranted
                ? "Джеппели освобождён. Разговор ещё не закончен."
                : "Ты открыл замок. Джеппели наконец-то свободен.";
            button.textContent = "Продолжить разговор";
            button.style.display = "block";
        }
    }

    function finishFirstDialog() {
        state.stage = "awaiting_key";
        state.firstDialogStep = 0;
        persist();
        closeQuestDialog();
        if (typeof showFloatingText === "function") showFloatingText("🔑 Джеппели попросил найти ключ Молодого Кайдо.", "#d9c99f");
    }

    function renderFirstDialogLine() {
        var step = state.firstDialogStep;
        if (step >= firstDialog.length) {
            finishFirstDialog();
            return;
        }
        var line = firstDialog[step];
        var label = step === firstDialog.length - 1 ? "Завершить разговор" : "Далее";
        showDialog("Встреча с Джеппели", line.speaker, line.text, label, function () {
            state.firstDialogStep += 1;
            if (state.firstDialogStep >= firstDialog.length) {
                finishFirstDialog();
                return;
            }
            persist();
            renderFirstDialogLine();
        });
    }

    function grantSteelBallOnce() {
        if (state.rewardGranted) return;
        state.rewardGranted = true;
        state.stage = "final_dialogue";
        if (typeof getItemCount === "function" && getItemCount("steel_ball") <= 0 &&
            typeof addItem === "function") {
            addItem("steel_ball", 1);
        }
        persist();
        if (typeof showFloatingText === "function") showFloatingText("⚙️ Джеппели вручил тебе Стальной шар!", "#d9c99f");
    }

    function finishQuest() {
        if (!state.rewardGranted) grantSteelBallOnce();
        state.completed = true;
        state.stage = "completed";
        state.secondDialogStep = secondDialog.length;
        persist();
        closeQuestDialog();
        if (typeof showFloatingText === "function") showFloatingText("✅ Квест «Стальной шар» завершён!", "#d9c99f");
    }

    function renderKeyUsePrompt() {
        var overlay = document.getElementById("modalOverlay");
        var content = document.getElementById("modalContent");
        if (!overlay || !content) return;
        content.innerHTML =
            '<div style="padding:6px 2px 2px;text-align:center;">' +
                '<div style="font-size:11px;color:#d9c99f;font-weight:900;letter-spacing:1.5px;margin-bottom:12px;">ОСВОБОЖДЕНИЕ ДЖЕППЕЛИ</div>' +
                '<div style="font-size:15px;line-height:1.6;color:#eee;padding:14px;border:1px solid rgba(198,180,132,.35);border-radius:14px;background:rgba(198,180,132,.08);">Джеппели смотрит на ключ. Пора открыть замок и освободить его.</div>' +
                '<button type="button" id="mbJeppeUseKey" class="btn btn-primary" style="width:100%;margin-top:14px;padding:12px;background:linear-gradient(120deg,#88744d,#d0b77d);color:#171717;font-weight:900;">🔓 Использовать ключ</button>' +
            '</div>';
        overlay.style.display = "flex";
        dialogOpen = true;
        var useButton = document.getElementById("mbJeppeUseKey");
        if (useButton) useButton.addEventListener("click", useJeppeKey);
    }

    function useJeppeKey() {
        if (state.stage !== "key_obtained" || state.keyConsumed) return;
        if (typeof getItemCount !== "function" || getItemCount("jeppe_key") < 1) {
            closeQuestDialog();
            if (typeof showFloatingText === "function") showFloatingText("Ключ не найден в инвентаре.", "#ff7777");
            return;
        }
        if (typeof removeItem !== "function" || !removeItem("jeppe_key", 1)) return;
        state.keyConsumed = true;
        state.stage = "release_dialogue";
        state.secondDialogStep = 2;
        persist();
        renderSecondDialogLine();
    }

    function renderSecondDialogLine() {
        var step = state.secondDialogStep;
        if (state.stage === "key_obtained" && step >= 2 && !state.keyConsumed) {
            renderKeyUsePrompt();
            return;
        }
        if (step >= secondDialog.length) {
            finishQuest();
            return;
        }
        var line = secondDialog[step];
        if (line.reward) grantSteelBallOnce();
        var label = step === secondDialog.length - 1
            ? "Завершить квест"
            : (state.stage === "key_obtained" && step === 1 ? "Далее" : "Далее");
        showDialog("Освобождение Джеппели", line.speaker, line.text, label, function () {
            state.secondDialogStep += 1;
            if (state.secondDialogStep >= secondDialog.length) {
                finishQuest();
                return;
            }
            persist();
            if (state.stage === "key_obtained" && state.secondDialogStep >= 2) {
                renderKeyUsePrompt();
                return;
            }
            renderSecondDialogLine();
        });
    }

    function openFirstDialog() {
        if (state.stage !== "letter_owned" || !reachedMeetingWave()) return;
        renderFirstDialogLine();
    }

    function openSecondDialog() {
        if (state.stage !== "key_obtained" &&
            state.stage !== "release_dialogue" &&
            state.stage !== "final_dialogue") return;
        if (state.stage === "key_obtained" && typeof getItemCount === "function" &&
            getItemCount("jeppe_key") <= 0) {
            if (typeof showFloatingText === "function") showFloatingText("Нужен Вонючий ключ от замка.", "#ff7777");
            return;
        }
        renderSecondDialogLine();
    }

    function onQuestButtonClick() {
        if (state.stage === "letter_owned") openFirstDialog();
        else if (state.stage === "key_obtained" ||
            state.stage === "release_dialogue" ||
            state.stage === "final_dialogue") openSecondDialog();
    }

    function canOfferLetter() {
        if (!hasActiveSlot() || state.letterPurchased || state.completed) return false;
        if (typeof getItemCount === "function" && getItemCount("jeppe_letter") > 0) return false;
        if (Array.isArray(shopItems) && shopItems.some(function (item) { return item && item.type === "jeppeLetter"; })) return false;
        return true;
    }

    function purchaseLetter(shopIndex) {
        var offer = Array.isArray(shopItems) ? shopItems[Number(shopIndex)] : null;
        if (!hasActiveSlot() || !offer || offer.type !== "jeppeLetter" ||
            state.letterPurchased || state.completed ||
            (typeof getItemCount === "function" && getItemCount("jeppe_letter") > 0)) return false;

        var cost = 20000;
        if (mode !== "moder" && Number(points) < cost) {
            if (typeof showFloatingText === "function") showFloatingText("Для письма нужно 20 000 ⭐.", "#ff7777");
            return false;
        }
        if (!window.ITEMS || !window.ITEMS.jeppe_letter || typeof addItem !== "function") {
            console.error("[Jeppe quest] Не найден предмет письма в инвентаре.");
            return false;
        }

        state.letterPurchased = true;
        state.stage = "letter_owned";
        if (mode !== "moder") points -= cost;
        var before = getItemCount("jeppe_letter");
        addItem("jeppe_letter", 1);
        if (getItemCount("jeppe_letter") !== before + 1) {
            state = freshState();
            if (mode !== "moder") points += cost;
            if (typeof showFloatingText === "function") showFloatingText("Не удалось добавить письмо в инвентарь. Покупка отменена.", "#ff7777");
            return false;
        }

        shopItems[Number(shopIndex)] = null;
        persist();
        if (typeof renderShop === "function") renderShop();
        if (typeof renderPoints === "function") renderPoints();
        if (typeof renderInventory === "function") renderInventory();
        if (typeof sfxUIBuy === "function") sfxUIBuy();
        if (typeof showFloatingText === "function") showFloatingText("✉️ Получено странное письмо от Джеппели!", "#d9c99f");
        return true;
    }

    function onYoungKaidoVictory() {
        if (!hasActiveSlot() || window.__mbBossTestMode === true ||
            state.stage !== "awaiting_key" || state.completed) return false;

        if (typeof getItemCount === "function" && getItemCount("jeppe_key") > 0) {
            state.stage = "key_obtained";
            persist();
            return true;
        }

        if (Math.random() < 0.05) {
            state.stage = "key_obtained";
            if (typeof addItem === "function") addItem("jeppe_key", 1);
            persist();
            if (typeof showFloatingText === "function") showFloatingText("🗝️ Выпал Вонючий ключ от замка! (5%)", "#d9c99f");
            return true;
        }

        if (typeof showFloatingText === "function") showFloatingText("Ключ не выпал. Шанс при следующей победе: 5%.", "#bdb5a3");
        return false;
    }

    window.MBJeppeQuestLoad = function (savedState) {
        state = normalizeState(savedState);
        renderQuestArea();
    };
    window.MBJeppeQuestPrepareSave = prepareSave;
    window.MBJeppeQuestCanOfferLetter = canOfferLetter;
    window.MBJeppeQuestPurchaseLetter = purchaseLetter;
    window.MBJeppeQuestOnYoungKaidoVictory = onYoungKaidoVictory;
    window.MBJeppeQuestRender = renderQuestArea;
    window.MBJeppeQuestGetState = cloneState;

    var questButton = document.getElementById("mbJeppeQuestButton");
    if (questButton) questButton.addEventListener("click", onQuestButtonClick);

    window.addEventListener("mb:slot-changing", function () {
        if (dialogOpen) closeQuestDialog();
        state = freshState();
        renderQuestArea();
    });
    window.addEventListener("mb:slot-ready", renderQuestArea);

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", renderQuestArea, { once: true });
    } else {
        renderQuestArea();
    }

    window.setInterval(renderQuestArea, 1000);
})();